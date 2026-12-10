import { builtDay } from '../day-plan'
import type { ExerciseItem, PlanInput } from '../types'

export function planWord(input: PlanInput): ExerciseItem[] {
  if (input.budget <= 0 || input.skipWords) return []
  return builtDay(input)
    .items.filter((item) => item.kind === 'word')
    .slice(0, input.budget)
    .map((item) => ({ exerciseType: 'word', id: item.id, isNew: item.isNew }))
}
