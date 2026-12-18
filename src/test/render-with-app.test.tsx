// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { de } from '../i18n/dictionary'
import { card, fakeAudio, renderWithApp } from './render-with-app'

afterEach(() => {
  cleanup()
})

describe('renderWithApp', () => {
  it('builds a stored card and records playback on the fake', async () => {
    const stored = card('de-vi:emergency.help', { reps: 2 })
    expect(stored.cardId).toBe('de-vi:emergency.help')
    expect(stored.reps).toBe(2)
    expect(stored.state).toBe(2)
    const audio = fakeAudio()
    await audio.playClip('vi/emergency.help__south__base.r70.m4a')
    expect(audio.played).toEqual(['vi/emergency.help__south__base.r70.m4a'])
    audio.failNext()
    await expect(audio.playClip('vi/emergency.help__south__base.m4a')).resolves.toBe('offline')
    expect(audio.played).toHaveLength(1)
    audio.stopClip()
    expect(audio.stopped).toBe(1)
  })

  it('opens the home page for a seeded learner', async () => {
    await renderWithApp(null, { route: '/' })
    expect(await screen.findByRole('heading', { name: de.learnToday })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Wer lernt?: A' })).toBeTruthy()
  })
})
