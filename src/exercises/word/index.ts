import { WORDS } from '../../../content/words'
import { nextAction } from '../actions'
import type { ExerciseModule } from '../types'
import { planWord } from './plan'
import { wordDataSchema, wordExample, type WordData } from './schema'
import { WordView } from './View'

export const wordExercise: ExerciseModule<WordData> = {
  type: 'word',
  version: 1,
  label: (copy) => copy.wordsFirst,
  icon: 'word',
  dataSchema: wordDataSchema,
  example: wordExample,
  available: () => WORDS.length > 0,
  plan: planWord,
  View: WordView,
  actions: nextAction,
}
