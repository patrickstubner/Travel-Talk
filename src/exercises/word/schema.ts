import { z } from 'zod'
import '../../zod-setup'

/** Identity of one word item. Word rows join the catalog schema in R6. */
export const wordDataSchema = z.strictObject({
  id: z.string().regex(/^w\.[a-z0-9.-]+$/),
})

export type WordData = z.infer<typeof wordDataSchema>

export const wordExample: WordData = { id: 'w.days' }
