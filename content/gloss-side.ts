/** One side of a gloss group. `pt` is Brazilian Portuguese. `viN` is the northern wording. */
export type GlossSide = Partial<Record<'de' | 'en' | 'pt' | 'vi' | 'viN', readonly string[]>>

export type WordLink = { target: number[]; gloss: number[] }
