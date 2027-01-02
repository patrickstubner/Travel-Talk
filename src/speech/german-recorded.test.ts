import { describe, expect, it } from '@rstest/core'
import { fiveStars, wordsBar } from '../pitch/stars'
import { germanContentRate } from './text-match'

type Grammar = { text: string; confidence: number | null } | null

/** Transcripts from the offline German measurement (Vosk small-de-0.15, free pass and restricted grammar pass). */
const recorded: Array<{ name: string; target: string; heard: string; grammar: Grammar; words: string }> = [
  { name: 'Leni, Swiss accent', target: 'Die Rechnung, bitte.', heard: 'die rachen nick bitte', grammar: { text: 'die rechnung bitte', confidence: 1 }, words: 'passt' },
  { name: 'Leni, dropped ending', target: 'Was machen Sie beruflich?', heard: 'was mache sie beruflich', grammar: null, words: 'passt' },
  { name: 'pause, compound split by the recogniser', target: 'Ich brauche ein Passfoto.', heard: 'ich brauche ein passfoto', grammar: null, words: 'passt' },
  { name: 'pause, small error', target: 'Bitte rufen Sie meine Angehörigen an.', heard: 'bitte rufen sie meiner angehörigen an', grammar: null, words: 'passt' },
  { name: 'pause, missing word', target: 'Es gibt ein Problem im Zimmer.', heard: 'es gibt ein problem zimmer', grammar: null, words: 'passt' },
  { name: 'other sentence', target: 'Die Rechnung, bitte.', heard: 'was machen sie beruflich', grammar: { text: 'rechnung', confidence: 0.8 }, words: 'daneben' },
  { name: 'other sentence, grammar close but not confident', target: 'Was machen Sie beruflich?', heard: 'mir ist schwindelig', grammar: { text: 'machen sie beruflich', confidence: 0.86 }, words: 'daneben' },
  { name: 'other sentence, grammar unknown', target: 'Mir ist schwindlig.', heard: 'was empfehlen sie', grammar: { text: '[unk]', confidence: 0.85 }, words: 'daneben' },
  { name: 'other sentence by Leni', target: 'Mir ist schwindlig.', heard: 'was empfehlt sie', grammar: null, words: 'daneben' },
]

describe('German recorded transcripts', () => {
  for (const row of recorded) {
    it(row.name + ': ' + row.target, () => {
      expect(wordsBar(germanContentRate(row.target, row.heard, row.grammar))).toBe(row.words)
    })
  }

  it('gives a recognised recorded sentence at least 3 stars even when a bar is off', () => {
    const words = wordsBar(germanContentRate('Die Rechnung, bitte.', 'die rachen nick bitte', { text: 'die rechnung bitte', confidence: 1 }))
    expect(fiveStars({ melody: 'daneben', rhythm: 'teilweise', words, verdict: 'teilweise', lang: 'de' })).toBe(4)
  })

  it('keeps a recorded other sentence at 1 star', () => {
    const words = wordsBar(germanContentRate('Die Rechnung, bitte.', 'was machen sie beruflich', { text: 'rechnung', confidence: 0.8 }))
    expect(fiveStars({ melody: 'passt', rhythm: 'passt', words, verdict: 'passt', lang: 'de' })).toBe(1)
  })
})
