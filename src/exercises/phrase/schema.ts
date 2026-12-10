import { z } from 'zod'
import '../../zod-setup'

/** Identity of one phrase item. The catalog schema still checks the full concept. */
export const phraseDataSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9.-]+$/),
})

export type PhraseData = z.infer<typeof phraseDataSchema>

export const phraseExample: PhraseData = { id: 'emergency.help' }
