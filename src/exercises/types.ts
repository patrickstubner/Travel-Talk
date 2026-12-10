import type { ReactNode } from 'react'
import type { ZodType } from 'zod'
import type { Dictionary } from '../i18n/dictionary'
import type { PlaybackClip, PhrasePlaybackApi } from '../hooks/use-phrase-playback'
import type { PlaybackPrefs } from '../hooks/use-playback-prefs'
import type { RepeatScoreApi } from '../hooks/use-repeat-score'
import type { RepeatTakeApi } from '../hooks/use-repeat-take'
import type { Lang } from '../domain/languages'
import type { Catalog } from '../domain/schema'
import type { Grade } from '../srs/scheduler'
import type { SessionKind } from '../srs/session'
import type { Settings, StoredCard } from '../storage/types'

/**
 * The catalog the modules read. Query helpers are R6. This alias is the
 * validated catalog the app already loads.
 */
export type CatalogQueries = Catalog

export type Stars = 1 | 2 | 3 | 4 | 5

export type ExerciseItem = {
  exerciseType: string
  id: string
  isNew: boolean
}

export type ExerciseResult =
  | { kind: 'graded'; cardIds: string[]; grade: Grade }
  | { kind: 'practised'; cardIds: string[]; stars?: Stars }
  | { kind: 'skipped' }

export type BottomAction = {
  id: string
  label: string
  onClick: () => void
  primary?: boolean
  disabled?: boolean
}

/** What `plan` needs in order to call the existing day and session rules. */
export type PlanInput = {
  catalog: CatalogQueries
  cards: readonly StoredCard[]
  direction: string
  now: Date
  budget: number
  kind: SessionKind
  app: Lang
  target: Lang
  region: 'south' | 'north'
  skipWords: boolean
}

export type ExerciseContext = {
  catalog: CatalogQueries
  app: Lang
  target: Lang
  region: 'south' | 'north'
  settings: Settings
  prefs: PlaybackPrefs
  playback: PhrasePlaybackApi
  take: RepeatTakeApi
  /**
   * Reserved for a module that wants the score object.
   * The five stars on the repeat step still come from `RepeatFeedback`,
   * which calls `useRepeatScore` itself.
   */
  score: RepeatScoreApi | null
  copy: Dictionary
  cards: readonly StoredCard[]
  direction: string
  /** Position in the day's queue, starting at 0. */
  index: number
  total: number
  /** New word ids already in this sitting. Meaning choices prefer this block. */
  wordBlockIds: readonly string[]
  chrome: ReactNode
  setClip: (clip: PlaybackClip | null) => void
  saveSettings: (next: Settings) => Promise<void>
  /**
   * Writes a grade and leaves the item on screen.
   * A later `onDone` for the same item does not grade it again.
   */
  commit: (result: ExerciseResult) => Promise<void>
  skipWordBlock: () => void
}

export type ExerciseModule<Data = unknown> = {
  type: string
  version: 1
  label: (copy: Dictionary) => string
  /** Name in the icon set. No external file. */
  icon: string
  dataSchema: ZodType<Data>
  /** Sample that `dataSchema` accepts. The contract test parses it. */
  example: Data
  available: (ctx: Pick<ExerciseContext, 'catalog' | 'app' | 'target'>) => boolean
  plan: (input: PlanInput) => ExerciseItem[]
  View: React.ComponentType<{
    item: ExerciseItem
    ctx: ExerciseContext
    onDone: (result: ExerciseResult) => void
  }>
  actions?: (state: unknown) => BottomAction[]
}
