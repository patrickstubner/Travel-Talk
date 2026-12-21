import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCards, useCatalog, useProfiles, useSaveCard, useSaveSettings } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { emptyQueries } from '../content/queries'
import { conceptsFor } from '../exercises/day-plan'
import { planDay, sentenceSlotsFor, type PlanDayInput } from '../exercises/plan-day'
import { EXERCISES } from '../exercises/registry'
import type { ExerciseContext, ExerciseItem, ExerciseModule, ExerciseResult } from '../exercises/types'
import { newSentenceIds, newlyOpenSentences, type DayItem } from '../srs/day'
import { Rating, emptyCard, fromStored, reviewCard, toStored, type Grade } from '../srs/scheduler'
import { cardIdFor, currentDirection, sessionCanDo, type SessionKind } from '../srs/session'
import { regionFromSettings, type StoredCard } from '../storage/types'
import { usePhrasePlayback, type PlaybackClip } from './use-phrase-playback'
import { usePlaybackPrefs } from './use-playback-prefs'
import { useRepeatTake } from './use-repeat-take'

export type StudyStatus = 'loading' | 'running' | 'finished' | 'empty' | 'need-pair'

export type StudySession = {
  status: StudyStatus
  kind: SessionKind
  item: ExerciseItem | null
  module: ExerciseModule | null
  progress: { done: number; total: number }
  ctx: ExerciseContext
  summary: { count: number; allNew: boolean; canDo: string }
  cards: readonly StoredCard[]
  copy: ExerciseContext['copy']
  app: ExerciseContext['app'] | null
  complete: (result: ExerciseResult) => Promise<void>
  restart: () => void
}

function kindFrom(value: string | null): SessionKind {
  if (value === 'review' || value === 'new') return value
  return 'mix'
}

function allowedGrade(grade: Grade): boolean {
  return grade === Rating.Again || grade === Rating.Hard || grade === Rating.Good || grade === Rating.Easy
}

function asDay(items: readonly ExerciseItem[]): DayItem[] {
  return items.map((item) => ({
    id: item.id,
    isNew: item.isNew,
    kind: item.exerciseType === 'word' ? 'word' : 'sentence',
  }))
}

/**
 * The day's queue and the only writer of practice cards.
 * Phrase and word steps stay inside their modules.
 */
export function useStudySession(): StudySession {
  const catalog = useCatalog()
  const cards = useCards()
  const saveCard = useSaveCard()
  const saveSettings = useSaveSettings()
  const { activePersonId, ready } = useProfiles()
  const settings = useSettings()
  const copy = useCopy()
  const [params] = useSearchParams()
  const kind = kindFrom(params.get('kind'))
  const direction = currentDirection(settings.appLang, settings.targetLang)
  const [run, setRun] = useState(0)
  const [queue, setQueue] = useState<ExerciseItem[]>([])
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [readyFor, setReadyFor] = useState('')
  const [clip, setClipState] = useState<PlaybackClip | null>(null)
  const sentenceSlots = useRef(0)
  const queueRef = useRef(queue)
  const indexRef = useRef(index)
  const cardsRef = useRef(cards)
  const committed = useRef<string | null>(null)
  const writing = useRef(false)
  queueRef.current = queue
  indexRef.current = index
  cardsRef.current = cards

  const item = queue[index] ?? null
  const concept = item?.exerciseType === 'phrase' ? catalog?.concepts.find((entry) => entry.id === item.id) : undefined
  const setClip = useCallback((next: PlaybackClip | null) => {
    setClipState((current) => {
      if (next == null) return current == null ? current : null
      if (current && current.file === next.file && current.speech === next.speech && current.lang === next.lang) return current
      return next
    })
  }, [])
  const playback = usePhrasePlayback(concept, { clip })
  const take = useRepeatTake({ clearOnHide: true })
  const prefs = usePlaybackPrefs()
  const { yield: yieldPlayback, stop } = playback
  const { reset } = take

  const planInput = useMemo((): PlanDayInput | null => {
    if (!catalog || !direction) return null
    return { modules: EXERCISES, catalog, cards, direction, now: new Date(), settings, kind }
  }, [cards, catalog, direction, kind, settings])

  useEffect(() => {
    if (!planInput || !ready || !settings.appLang || !settings.targetLang) return
    const key = `${activePersonId}:${planInput.direction}:${kind}:${run}`
    if (readyFor === key) return
    const items = planDay({ ...planInput, now: new Date() })
    sentenceSlots.current = sentenceSlotsFor({ ...planInput, now: new Date() })
    setQueue(items)
    setIndex(0)
    setFinished(false)
    committed.current = null
    reset()
    setReadyFor(key)
  }, [activePersonId, kind, planInput, ready, readyFor, reset, run, settings.appLang, settings.targetLang])

  const settingsRef = useRef(settings)
  const catalogRef = useRef(catalog)
  const directionRef = useRef(direction)
  settingsRef.current = settings
  catalogRef.current = catalog
  directionRef.current = direction

  const writeResult = useCallback(
    async (result: ExerciseResult, append: boolean): Promise<void> => {
      if (result.kind !== 'graded' || !allowedGrade(result.grade)) return
      const current = queueRef.current[indexRef.current]
      const activeDirection = directionRef.current
      if (!current || !activeDirection) return
      const key = `${indexRef.current}:${current.id}`
      if (committed.current === key || writing.current) return
      const expected = cardIdFor(activeDirection, current.id)
      if (!result.cardIds.includes(expected)) return
      writing.current = true
      try {
        const now = new Date()
        const retention = settingsRef.current.retention ?? 0.9
        const stored = cardsRef.current.find((card) => card.cardId === expected)
        const next = toStored(expected, reviewCard(stored ? fromStored(stored) : emptyCard(now), result.grade, now, retention, false))
        await saveCard(next)
        committed.current = key
        const book = catalogRef.current
        const app = settingsRef.current.appLang
        const target = settingsRef.current.targetLang
        if (!append || current.exerciseType !== 'word' || !book || !app || !target) return
        const cardsNow = [...cardsRef.current.filter((card) => card.cardId !== expected), next]
        const usable = conceptsFor(book, app, target, regionFromSettings(settingsRef.current, settingsRef.current.targetLang ?? 'de'))
        const queued = newSentenceIds(asDay(queueRef.current))
        const open = newlyOpenSentences(usable, cardsNow, activeDirection, queued, sentenceSlots.current, now)
        if (open.length === 0) return
        setQueue((currentQueue) => [...currentQueue, ...open.map((id) => ({ exerciseType: 'phrase', id, isNew: true }))])
      } finally {
        writing.current = false
      }
    },
    [saveCard],
  )

  const advance = useCallback(() => {
    reset()
    yieldPlayback()
    const next = indexRef.current + 1
    committed.current = null
    if (next < queueRef.current.length) setIndex(next)
    else setFinished(true)
  }, [reset, yieldPlayback])

  const complete = useCallback(
    async (result: ExerciseResult) => {
      await writeResult(result, false)
      advance()
    },
    [advance, writeResult],
  )

  const commit = useCallback(
    async (result: ExerciseResult) => {
      await writeResult(result, true)
    },
    [writeResult],
  )

  const skipWordBlock = useCallback(() => {
    if (!catalog || !direction || !settings.appLang || !settings.targetLang) return
    stop()
    reset()
    const forced = { ...settings, skipWords: true as const }
    const input: PlanDayInput = { modules: EXERCISES, catalog, cards, direction, now: new Date(), settings: forced, kind }
    const items = planDay(input)
    sentenceSlots.current = sentenceSlotsFor(input)
    const at = indexRef.current
    const done = queueRef.current.slice(0, at)
    const seen = new Set(done.map((entry) => `${entry.exerciseType}:${entry.id}`))
    const upcoming = items.filter((entry) => !seen.has(`${entry.exerciseType}:${entry.id}`))
    const next = [...done, ...upcoming]
    setQueue(next)
    committed.current = null
    if (at >= next.length) setFinished(true)
  }, [cards, catalog, direction, kind, reset, settings, stop])

  const restart = useCallback(() => {
    setRun((value) => value + 1)
  }, [])

  const wordBlockIds = useMemo(
    () => queue.filter((entry) => entry.exerciseType === 'word' && entry.isNew).map((entry) => entry.id),
    [queue],
  )

  const module = item ? (EXERCISES.find((entry) => entry.type === item.exerciseType) ?? null) : null
  const app = settings.appLang
  const target = settings.targetLang
  let status: StudyStatus = 'loading'
  if (catalog && ready) {
    if (!direction || !app || !target) status = 'need-pair'
    else if (!readyFor) status = 'loading'
    else if (finished) status = 'finished'
    else if (!item || !module) status = 'empty'
    else status = 'running'
  }

  const ctx: ExerciseContext = {
    catalog: catalog ?? emptyQueries(),
    app: app ?? 'en',
    target: target ?? 'en',
    region: regionFromSettings(settings, settings.targetLang ?? 'de'),
    settings,
    prefs,
    playback,
    take,
    score: null,
    copy,
    cards,
    direction: direction ?? '',
    index,
    total: queue.length,
    wordBlockIds,
    chrome: null,
    setClip,
    saveSettings,
    commit,
    skipWordBlock,
  }

  const summary = {
    count: queue.length,
    allNew: queue.length > 0 && queue.every((entry) => entry.isNew),
    canDo: catalog && app ? sessionCanDo(catalog, queue.map((entry) => entry.id), app) : '',
  }

  return {
    status,
    kind,
    item,
    module,
    progress: { done: finished ? queue.length : index, total: queue.length },
    ctx,
    summary,
    cards,
    copy,
    app,
    complete,
    restart,
  }
}
