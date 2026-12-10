import { conceptsFor } from '../day-plan'
import { nextAction } from '../actions'
import type { ExerciseModule } from '../types'
import { planPhrase } from './plan'
import { phraseDataSchema, phraseExample, type PhraseData } from './schema'
import { PhraseView } from './View'

export const phraseExercise: ExerciseModule<PhraseData> = {
  type: 'phrase',
  version: 1,
  label: (copy) => copy.learnToday,
  icon: 'phrase',
  dataSchema: phraseDataSchema,
  example: phraseExample,
  available: ({ catalog, app, target }) =>
    conceptsFor(catalog, app, target, 'south').length > 0 || conceptsFor(catalog, app, target, 'north').length > 0,
  plan: planPhrase,
  View: PhraseView,
  actions: nextAction,
}
