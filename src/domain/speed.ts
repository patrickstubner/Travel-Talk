/** Fixed steps. There is no slider. 100 % is the original file. */
export const SPEED_STEPS = [0.7, 0.85, 1] as const

export type SpeedStep = (typeof SPEED_STEPS)[number]

/** `auto` follows the card. A number is the learner's override for every clip. */
export type SpeedChoice = 'auto' | SpeedStep

export function isSpeedStep(value: unknown): value is SpeedStep {
  return value === 0.7 || value === 0.85 || value === 1
}

/** A new sentence starts slow. Anything else is ignored, so the value cannot name a file. */
export function storedLearnTempo(value: unknown): SpeedStep {
  return isSpeedStep(value) ? value : 0.7
}

export function speedPercent(step: SpeedStep): 70 | 85 | 100 {
  if (step === 0.7) return 70
  if (step === 0.85) return 85
  return 100
}

/** `vi/id__south__base.m4a` at 70 % is `vi/id__south__base.r70.m4a`. 100 % keeps the original name. */
export function tempoFile(file: string, step: SpeedStep): string {
  if (step === 1 || !file.endsWith('.m4a')) return file
  return `${file.slice(0, -4)}.${step === 0.7 ? 'r70' : 'r85'}.m4a`
}

/** Tempo of a clip from its file name: the r70 variant is 0.7, the r85 variant is 0.85, otherwise 1. */
export function tempoOfFile(file: string): SpeedStep {
  if (file.endsWith('.r70.m4a')) return 0.7
  if (file.endsWith('.r85.m4a')) return 0.85
  return 1
}
