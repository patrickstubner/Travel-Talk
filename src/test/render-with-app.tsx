import 'fake-indexeddb/auto'
import { fireEvent, render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { RouterProvider, createMemoryRouter, type RouteObject } from 'react-router-dom'
import { rs } from '@rstest/core'
import { router as hashRouter } from '../app/router'
import { AppProviders } from '../app/providers'
import type { Catalog } from '../domain/schema'
import { vi } from '../domain/languages/vi'
import { freshIndexedDb } from '../test-idb'
import { DexieProgressRepository } from '../storage/dexie-repository'
import { defaultSettings, type ProgressRepository, type Settings, type StoredCard } from '../storage/types'
import { fakeAudio, type AudioFake } from './audio-fake'

export { fakeAudio, type AudioFake } from './audio-fake'

export type TestUser = {
  click: (element: Element) => void
  type: (element: Element, text: string) => void
}

export type RenderWithAppOptions = {
  /** `#/practice` or `/practice`. Default `/`. */
  route?: string
  /** Default: the real hash-router routes, driven by a memory router. */
  routes?: RouteObject[]
  /** Default: a memory repository seeded with `people`. Pass Dexie to test IndexedDB. */
  repository?: ProgressRepository
  /** People written into IndexedDB before the provider loads. Default: one onboarded learner. */
  people?: Array<{ name: string; settings?: Partial<Settings>; cards?: StoredCard[] }>
  /** Omit to load the real catalog. `null` renders the catalog-failed state. */
  catalog?: Catalog | null
  /** Recorder returned to the test. Playback is wired only when the test mocks `audio/player`. */
  audio?: AudioFake
  /** Accepted for the plan. The repeat hook does not take an analyzer yet (R3). */
  analyzer?: unknown
  /** Fixes `Date` for SRS. Restored by the test with `rs.useRealTimers()`. */
  now?: Date
  /** Default true. Pass false to render again against the database the previous call left. */
  fresh?: boolean
  /** Runs after seeding and before render. Use it for `seedPassedWords`. */
  prepare?: (repository: ProgressRepository) => Promise<void> | void
}

const onboardedLearner = {
  name: 'A',
  settings: { appLang: 'de' as const, targetLang: vi.code, onboarded: true },
}

function routeEntry(route: string | undefined): string {
  if (!route || route === '#/' || route === '/') return '/'
  const withoutHash = route.startsWith('#') ? route.slice(1) : route
  if (!withoutHash.startsWith('/')) return `/${withoutHash}`
  return withoutHash
}

export function card(cardId: string, patch: Partial<StoredCard> = {}): StoredCard {
  const stamp = '2026-10-10T00:00:00.000Z'
  return {
    cardId,
    due: stamp,
    stability: 2,
    difficulty: 5,
    elapsed_days: 1,
    scheduled_days: 1,
    learning_steps: 0,
    reps: 1,
    lapses: 0,
    state: 2,
    last_review: stamp,
    ...patch,
  }
}

const user: TestUser = {
  click(element) {
    fireEvent.click(element)
  },
  type(element, text) {
    fireEvent.change(element, { target: { value: text } })
  },
}

async function seedPeople(
  repository: ProgressRepository,
  people: Array<{ name: string; settings?: Partial<Settings>; cards?: StoredCard[] }>,
): Promise<void> {
  if (people.length === 0) return
  const loaded = await repository.load()
  const firstId = loaded.activePersonId ?? ''
  const first = people[0]
  if (!first || !firstId) return
  if (first.name) await repository.renamePerson(firstId, first.name)
  if (first.settings) await repository.saveSettings(firstId, { ...defaultSettings, ...first.settings })
  for (const item of first.cards ?? []) await repository.saveCard(firstId, item)
  for (const extra of people.slice(1)) {
    const added = await repository.addPerson(extra.name)
    if (!added) throw new Error('PERSON_NOT_ADDED')
    const activeId = (await repository.load()).activePersonId ?? ''
    if (extra.settings) await repository.saveSettings(activeId, { ...defaultSettings, ...extra.settings })
    for (const item of extra.cards ?? []) await repository.saveCard(activeId, item)
  }
  if (people.length > 1) await repository.switchPerson(firstId)
}

/**
 * Renders the app the way a learner opens it: the real provider, the real routes,
 * and the split providers. The default repository is in memory.
 */
export async function renderWithApp(
  ui: ReactElement | null,
  opts: RenderWithAppOptions = {},
): Promise<RenderResult & { repository: ProgressRepository; audio: AudioFake; user: TestUser }> {
  if (opts.analyzer) throw new Error('analyzer injection waits for the repeat hook to take one (R3).')
  if (opts.now) rs.useFakeTimers({ now: opts.now, toFake: ['Date'] })

  let repository: ProgressRepository
  if (opts.repository) {
    repository = opts.repository
  } else if (opts.fresh === false) {
    repository = new DexieProgressRepository('travel-talk')
  } else {
    freshIndexedDb()
    repository = new DexieProgressRepository('travel-talk')
    await seedPeople(repository, opts.people ?? [onboardedLearner])
  }
  if (opts.prepare) await opts.prepare(repository)

  const audio = opts.audio ?? fakeAudio()
  const routes = opts.routes ?? (ui ? [{ path: '*', element: ui }] : (hashRouter.routes as RouteObject[]))
  const memory = createMemoryRouter(routes, { initialEntries: [routeEntry(opts.route)] })
  const view = render(
    <AppProviders repository={repository} catalog={opts.catalog}>
      <RouterProvider router={memory} />
    </AppProviders>,
  )
  return { ...view, repository, audio, user }
}
