import { describe, expect, it } from '@rstest/core'
import { heardSegments } from './vosk-client'

describe('heardSegments', () => {
  it('joins every segment of a take with pauses', () => {
    expect(heardSegments(['ich brauche ein', 'passfoto'], 1.8, 2).text).toBe('ich brauche ein passfoto')
  })
  it('drops empty segments', () => {
    expect(heardSegments(['', ' die rechnung bitte ', ''], 0, 0)).toEqual({ text: 'die rechnung bitte', confidence: null })
  })
  it('averages the confidence over all words', () => {
    expect(heardSegments(['a', 'b'], 2.4, 3).confidence).toBeCloseTo(0.8)
  })
  it('returns an empty text when nothing was heard', () => {
    expect(heardSegments([], 0, 0).text).toBe('')
  })
})
