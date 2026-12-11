import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { tryLoadCatalog } from '../content/load'
import { createQueries, type CatalogQueries } from '../content/queries'
import type { Lang } from '../domain/languages'
import { isLang } from '../domain/languages'
import { canonicalCardId, cardTarget, commitSettings, learningTargets, presentSettings } from '../domain/profile'
import type { Catalog } from '../domain/schema'
import { DexieProgressRepository } from '../storage/dexie-repository'
import {
  defaultSettings,
  type ImportedPerson,
  type PersonRecord,
  type ProgressRepository,
  type ProgressSnapshot,
  type Settings,
  type StoredCard,
} from '../storage/types'
import { AudioBusProvider, useAudioBus } from './audio-bus'
import { AudioLifecycle } from './audio-lifecycle'

type CatalogStatus = { ok: boolean }

const CatalogContext = createContext<CatalogQueries | null>(null)
const CatalogStatusContext = createContext<CatalogStatus>({ ok: false })

export function CatalogProvider({ catalog, children }: { catalog?: Catalog | null; children: ReactNode }) {
  const result = useMemo(() => {
    if (catalog) return { ok: true as const, catalog }
    if (catalog === null) return { ok: false as const, catalog: null }
    return tryLoadCatalog()
  }, [catalog])
  const value = useMemo(() => (result.ok ? createQueries(result.catalog) : null), [result])
  const status = useMemo<CatalogStatus>(() => ({ ok: result.ok }), [result.ok])
  return (
    <CatalogContext.Provider value={value}>
      <CatalogStatusContext.Provider value={status}>{children}</CatalogStatusContext.Provider>
    </CatalogContext.Provider>
  )
}

export function useCatalog(): CatalogQueries | null {
  return useContext(CatalogContext)
}

export function useCatalogStatus(): CatalogStatus {
  return useContext(CatalogStatusContext)
}

type ProfileActions = {
  people: PersonRecord[]
  activePersonId: string
  storageError: boolean
  /** False until the first read finishes. */
  ready: boolean
  add: (name: string) => Promise<boolean>
  rename: (id: string, name: string) => Promise<boolean>
  remove: (id: string) => Promise<void>
  switchTo: (id: string) => Promise<void>
  switchTarget: (lang: Lang) => Promise<void>
  addTarget: (lang: Lang) => Promise<void>
}

type TransferActions = {
  importPerson: (mode: 'replace' | 'add', person: ImportedPerson) => Promise<'ok' | 'full'>
  importAll: (people: readonly ImportedPerson[]) => Promise<void>
  replaceAll: (snapshot: ProgressSnapshot) => Promise<void>
  everyone: () => Promise<ImportedPerson[]>
}

const ProfilesContext = createContext<ProfileActions | null>(null)
const TransferContext = createContext<TransferActions | null>(null)
const SettingsContext = createContext<Settings | null>(null)
const SaveSettingsContext = createContext<((settings: Settings) => Promise<void>) | null>(null)
const CardsContext = createContext<{ cards: readonly StoredCard[]; allCards: readonly StoredCard[]; repaired: number } | null>(null)
const SaveCardContext = createContext<((card: StoredCard) => Promise<void>) | null>(null)

function cardsForTarget(cards: readonly StoredCard[], target: Lang | null): readonly StoredCard[] {
  if (!target) return cards
  return cards.filter((card) => cardTarget(card.cardId) === target)
}

function ProfilesState({ repository, children }: { repository: ProgressRepository; children: ReactNode }) {
  const bus = useAudioBus()
  const [snapshot, setSnapshot] = useState<ProgressSnapshot | null>(null)
  const [storageError, setStorageError] = useState(false)
  const [ready, setReady] = useState(false)
  const snapshotRef = useRef(snapshot)
  snapshotRef.current = snapshot

  const reload = useCallback(async () => {
    try {
      const loaded = await repository.load()
      setSnapshot(loaded)
      setStorageError(false)
      setReady(true)
      return loaded
    } catch {
      setStorageError(true)
      setReady(true)
      return null
    }
  }, [repository])

  useEffect(() => {
    let active = true
    repository
      .load()
      .then((loaded) => {
        if (!active) return
        setSnapshot(loaded)
        setStorageError(false)
        setReady(true)
      })
      .catch(() => {
        if (!active) return
        setStorageError(true)
        setReady(true)
      })
    return () => {
      active = false
    }
  }, [repository])

  const saveSettings = useCallback(
    async (incoming: Settings) => {
      const current = snapshotRef.current
      const personId = current?.activePersonId
      if (!current || !personId) return
      const next = commitSettings(current.settings, incoming)
      setSnapshot((prev) => {
        if (!prev || prev.activePersonId !== personId) return prev
        const people = (prev.people ?? []).map((person) => (person.id === personId ? { ...person, settings: next } : person))
        return { ...prev, settings: next, people }
      })
      await repository.saveSettings(personId, next)
    },
    [repository],
  )

  const saveCard = useCallback(
    async (card: StoredCard) => {
      const personId = snapshotRef.current?.activePersonId
      if (!personId) return
      const cardId = canonicalCardId(card.cardId)
      if (!cardId) return
      const stored = cardId === card.cardId ? card : { ...card, cardId }
      setSnapshot((prev) => {
        if (!prev || prev.activePersonId !== personId) return prev
        const cards = prev.cards.filter((item) => canonicalCardId(item.cardId) !== stored.cardId)
        return { ...prev, cards: [...cards, stored] }
      })
      await repository.saveCard(personId, stored)
    },
    [repository],
  )

  const replaceAll = useCallback(
    async (next: ProgressSnapshot) => {
      const personId = snapshotRef.current?.activePersonId
      if (!personId) return
      await repository.replaceAll(personId, next)
      await reload()
    },
    [reload, repository],
  )

  const add = useCallback(
    async (name: string) => {
      const added = await repository.addPerson(name)
      if (added) await reload()
      return added
    },
    [reload, repository],
  )

  const rename = useCallback(
    async (id: string, name: string) => {
      const renamed = await repository.renamePerson(id, name)
      if (renamed) await reload()
      return renamed
    },
    [reload, repository],
  )

  const remove = useCallback(
    async (id: string) => {
      const current = snapshotRef.current
      const people = current?.people ?? []
      const gone = people.find((person) => person.id === id)
      const rest = people.filter((person) => person.id !== id)
      bus.emit({ type: 'stop' })
      await repository.deletePerson(id)
      await reload()
      if (gone) bus.emit({ type: 'removed', removed: gone.settings, rest })
    },
    [bus, reload, repository],
  )

  const switchTo = useCallback(
    async (id: string) => {
      if (snapshotRef.current?.activePersonId === id) return
      bus.emit({ type: 'stop' })
      await repository.switchPerson(id)
      await reload()
    },
    [bus, reload, repository],
  )

  const switchTarget = useCallback(
    async (lang: Lang) => {
      const current = snapshotRef.current
      if (!current?.activePersonId || !isLang(lang)) return
      if (current.settings.appLang === lang || current.settings.targetLang === lang) return
      bus.emit({ type: 'stop' })
      await saveSettings({ ...current.settings, targetLang: lang })
    },
    [bus, saveSettings],
  )

  const addTarget = switchTarget

  const importPerson = useCallback(
    async (mode: 'replace' | 'add', person: ImportedPerson) => {
      bus.emit({ type: 'stop' })
      const current = snapshotRef.current
      const local = mode === 'replace' ? current?.settings : undefined
      const result = await repository.importPerson(mode, person, local, mode === 'replace' ? current?.activePersonId : undefined)
      if (result === 'ok') await reload()
      return result
    },
    [bus, reload, repository],
  )

  const importAll = useCallback(
    async (people: readonly ImportedPerson[]) => {
      bus.emit({ type: 'stop' })
      await repository.importAll(people)
      await reload()
    },
    [bus, reload, repository],
  )

  const everyone = useCallback(() => repository.everyone(), [repository])

  const profileValue = useMemo<ProfileActions>(
    () => ({
      people: snapshot?.people ?? [],
      activePersonId: snapshot?.activePersonId ?? '',
      storageError,
      ready,
      add,
      rename,
      remove,
      switchTo,
      switchTarget,
      addTarget,
    }),
    [snapshot?.people, snapshot?.activePersonId, storageError, ready, add, rename, remove, switchTo, switchTarget, addTarget],
  )
  const transferValue = useMemo<TransferActions>(
    () => ({ importPerson, importAll, replaceAll, everyone }),
    [importPerson, importAll, replaceAll, everyone],
  )
  const settingsValue = useMemo(() => presentSettings(snapshot?.settings ?? defaultSettings), [snapshot?.settings])
  const visibleCards = useMemo(
    () => cardsForTarget(snapshot?.cards ?? [], snapshot?.settings.targetLang ?? null),
    [snapshot?.cards, snapshot?.settings.targetLang],
  )
  const cardsValue = useMemo(
    () => ({ cards: visibleCards, allCards: snapshot?.cards ?? [], repaired: snapshot?.repaired ?? 0 }),
    [visibleCards, snapshot?.cards, snapshot?.repaired],
  )

  return (
    <ProfilesContext.Provider value={profileValue}>
      <TransferContext.Provider value={transferValue}>
        <SettingsContext.Provider value={settingsValue}>
          <SaveSettingsContext.Provider value={saveSettings}>
            <CardsContext.Provider value={cardsValue}>
              <SaveCardContext.Provider value={saveCard}>{children}</SaveCardContext.Provider>
            </CardsContext.Provider>
          </SaveSettingsContext.Provider>
        </SettingsContext.Provider>
      </TransferContext.Provider>
    </ProfilesContext.Provider>
  )
}

export function ProfilesProvider({ repository, children }: { repository: ProgressRepository; children: ReactNode }) {
  return <ProfilesState repository={repository}>{children}</ProfilesState>
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  return children
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  return children
}

export function useProfiles(): ProfileActions {
  const value = useContext(ProfilesContext)
  if (!value) throw new Error('PROFILES_CONTEXT')
  return value
}

export function useActivePerson(): PersonRecord | null {
  const { people, activePersonId } = useProfiles()
  return people.find((person) => person.id === activePersonId) ?? null
}

export function useActiveTarget(): {
  target: Lang | null
  targets: Lang[]
  switchTarget: (lang: Lang) => Promise<void>
  addTarget: (lang: Lang) => Promise<void>
} {
  const settings = useSettings()
  const { switchTarget, addTarget } = useProfiles()
  return {
    target: settings.targetLang,
    targets: learningTargets(settings),
    switchTarget,
    addTarget,
  }
}

/** Import, export and replace. Settings is the only screen that should call this. */
export function useProfileTransfer(): TransferActions {
  const value = useContext(TransferContext)
  if (!value) throw new Error('TRANSFER_CONTEXT')
  return value
}

export function useEveryone(): () => Promise<ImportedPerson[]> {
  return useProfileTransfer().everyone
}

export function useSettings(): Settings {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('SETTINGS_CONTEXT')
  return value
}

export function useSaveSettings(): (settings: Settings) => Promise<void> {
  const value = useContext(SaveSettingsContext)
  if (!value) throw new Error('SETTINGS_CONTEXT')
  return value
}

export function useCards(): readonly StoredCard[] {
  const value = useContext(CardsContext)
  if (!value) throw new Error('CARDS_CONTEXT')
  return value.cards
}

/** Every stored card of the active person, including other learning languages. Export and backup use this. */
export function useAllCards(): readonly StoredCard[] {
  const value = useContext(CardsContext)
  if (!value) throw new Error('CARDS_CONTEXT')
  return value.allCards
}

export function useCard(id: string): StoredCard | undefined {
  return useCards().find((card) => card.cardId === id)
}

export function useProgressMeta(): { repaired: number } {
  const value = useContext(CardsContext)
  if (!value) throw new Error('CARDS_CONTEXT')
  return { repaired: value.repaired }
}

export function useSaveCard(): (card: StoredCard) => Promise<void> {
  const value = useContext(SaveCardContext)
  if (!value) throw new Error('CARDS_CONTEXT')
  return value
}

export function AppProviders({
  repository,
  catalog,
  children,
}: {
  repository?: ProgressRepository
  /** Pass null to render without a catalog. Omit it to load the bundled catalog. */
  catalog?: Catalog | null
  children: ReactNode
}) {
  const owned = useMemo(() => repository ?? new DexieProgressRepository(), [repository])
  return (
    <AudioBusProvider>
      <CatalogProvider catalog={catalog}>
        <ProfilesProvider repository={owned}>
          <SettingsProvider>
            <ProgressProvider>
              <AudioLifecycle />
              {children}
            </ProgressProvider>
          </SettingsProvider>
        </ProfilesProvider>
      </CatalogProvider>
    </AudioBusProvider>
  )
}
