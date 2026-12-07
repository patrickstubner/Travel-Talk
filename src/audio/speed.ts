import { State } from 'ts-fsrs'
import { type SpeedChoice, type SpeedStep } from '../domain/speed'

export {
  SPEED_STEPS,
  isSpeedStep,
  speedPercent,
  storedLearnTempo,
  tempoFile,
  type SpeedChoice,
  type SpeedStep,
} from '../domain/speed'

/**
 * Review cards at or above this FSRS stability play at 100 %.
 * With the default scheduler and fuzz off, a new card reaches it on the fourth Good.
 */
export const FULL_SPEED_STABILITY = 21

/**
 * Suggested tempo from the stored FSRS card.
 *
 * A Good-streak is not stored, so the rule uses `state` and `stability`:
 * - no card, New, Learning, or Relearning: 70 %
 * - Review with stability below {@link FULL_SPEED_STABILITY}: 85 %
 * - Review with stability at or above that: 100 %
 *
 * Listening practice uses the same function, so a well-known card is heard at 100 %
 * unless the learner has chosen a fixed step.
 */
export function suggestedSpeed(card: { state: number; stability: number } | null | undefined): SpeedStep {
  if (card == null || card.state !== State.Review) return 0.7
  if (card.stability < FULL_SPEED_STABILITY) return 0.85
  return 1
}

/** A fixed choice wins for every phrase, including a listening exercise at 100 %. */
export function effectiveSpeed(
  choice: SpeedChoice,
  card: { state: number; stability: number } | null | undefined,
): SpeedStep {
  if (choice === 'auto') return suggestedSpeed(card)
  return choice
}
