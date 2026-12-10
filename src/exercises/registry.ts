import { phraseExercise } from './phrase'
import type { ExerciseModule } from './types'
import { wordExercise } from './word'

/** Phrase and word. A dialogue module is R8 and is not registered here. */
export const EXERCISES = [phraseExercise, wordExercise] as const satisfies readonly ExerciseModule[]
