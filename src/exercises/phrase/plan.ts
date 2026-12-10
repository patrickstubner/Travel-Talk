import { builtDay } from '../day-plan'
import type { ExerciseItem, PlanInput } from '../types'

export function planPhrase(input: PlanInput): ExerciseItem[] {
  if (input.budget <= 0) return []
  return builtDay(input)
    .items.filter((item) => item.kind === 'sentence')
    .slice(0, input.budget)
    .map((item) => ({ exerciseType: 'phrase', id: item.id, isNew: item.isNew }))
}
