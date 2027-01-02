import { describe, expect, it } from '@rstest/core'
import { wordsBar } from '../pitch/stars'
import { CONTENT_WER_CORRECT, foldGerman, germanCharError, germanContentRate, germanGrammar, wordErrorRate } from './text-match'

const bar = (expected: string, heard: string, grammar?: { text: string; confidence: number | null } | null) =>
  wordsBar(germanContentRate(expected, heard, grammar))

describe('German tolerant matching', () => {
  it('treats ß and ss as the same', () => {
    expect(foldGerman('Straße')).toBe('strasse')
    expect(germanCharError('Wo ist die Straße?', 'wo ist die strasse')).toBe(0)
    expect(bar('Wo ist die Straße?', 'wo ist die strasse')).toBe('passt')
  })

  it('ignores compound word boundaries', () => {
    expect(germanCharError('Ich brauche ein Passfoto.', 'ich brauche ein pass foto')).toBe(0)
    expect(bar('Ich brauche ein Passfoto.', 'ich brauche ein pass foto')).toBe('passt')
    expect(bar('Der Krankenwagen kommt.', 'der kranken wagen kommt')).toBe('passt')
  })

  it('accepts a small character error on a line of two or more words', () => {
    // Recorded take: «Bitte rufen Sie meine Angehörigen an.» heard as «bitte rufen sie meiner angehörigen an».
    expect(bar('Bitte rufen Sie meine Angehörigen an.', 'bitte rufen sie meiner angehörigen an')).toBe('passt')
  })

  it('keeps short one-word lines strict', () => {
    expect(wordErrorRate('Danke', 'bank')).toBeGreaterThan(CONTENT_WER_CORRECT)
    expect(bar('Danke', 'bank')).not.toBe('passt')
  })

  it('marks a partly recognised sentence as partial', () => {
    // Recorded take with a pause: character error about 0.14, so it still counts as the sentence.
    expect(bar('Ich möchte ein E-Visum beantragen.', 'ich möchte ein e visum beachten tragen')).toBe('passt')
    // A larger gap is partial, not wrong.
    expect(bar('Wo ist die Haltestelle?', 'wo halte stelle')).toBe('teilweise')
  })

  it('keeps a different sentence wrong', () => {
    expect(bar('Wo ist die Haltestelle?', 'ich hätte gern eine flasche wasser bitte')).toBe('daneben')
    expect(bar('Die Rechnung, bitte.', 'guten tag wie geht es ihnen')).toBe('daneben')
  })

  it('lets the grammar pass confirm only when the free pass is already close', () => {
    const confirmed = { text: 'wo ist die haltestelle', confidence: 0.95 }
    expect(bar('Wo ist die Haltestelle?', 'wo halte stelle', confirmed)).toBe('passt')
    // Free transcript far away: a grammar hit does not confirm it.
    expect(bar('Wo ist die Haltestelle?', 'ich hätte gern eine flasche wasser', confirmed)).not.toBe('passt')
    // Low confidence or [unk] does not confirm.
    expect(bar('Wo ist die Haltestelle?', 'wo halte stelle', { text: 'wo ist die haltestelle', confidence: 0.5 })).toBe('teilweise')
    expect(bar('Wo ist die Haltestelle?', 'wo halte stelle', { text: '[unk] haltestelle', confidence: 0.99 })).toBe('teilweise')
  })

  it('builds a grammar only for lines of two or more words', () => {
    expect(germanGrammar('Danke')).toBeNull()
    expect(JSON.parse(germanGrammar('Wo ist die Haltestelle?') ?? '[]')).toEqual(['[unk]', 'wo ist die haltestelle'])
  })
})
