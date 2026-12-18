// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { renderWithApp } from '../test/render-with-app'
import { DexieProgressRepository } from '../storage/dexie-repository'
import { defaultSettings } from '../storage/types'

rs.mock('../audio/player', () => ({
  playClip: rs.fn(async () => 'file'),
  stopClip: rs.fn(),
}))

beforeEach(() => {
  freshIndexedDb()
})

afterEach(() => {
  cleanup()
})

describe('rating buttons', () => {
  it('shows a capped gap and saves the card from now', async () => {
    const now = Date.now()
    const far = new Date(now + 400 * 86_400_000).toISOString()
    const repo = new DexieProgressRepository('travel-talk')
    const personId = (await repo.load()).activePersonId ?? ''
    await repo.renamePerson(personId, 'A')
    await repo.saveSettings(personId, { ...defaultSettings, appLang: 'de', targetLang: 'vi' })
    await repo.saveCard(personId, {
      cardId: 'de-vi:emergency.help',
      due: new Date(now - 86_400_000).toISOString(),
      stability: 2,
      difficulty: 5,
      elapsed_days: 1,
      scheduled_days: 1,
      learning_steps: 0,
      reps: 3,
      lapses: 0,
      state: 2,
      last_review: far,
    })
    await renderWithApp(null, { route: '/practice?kind=review', fresh: false })
    fireEvent.click(await screen.findByRole('button', { name: 'Hilfe!' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Weiter' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ich habe es gesagt' }))
    const again = await screen.findByRole('button', { name: /Gleich noch einmal/ })
    const later = screen.getByRole('button', { name: /Später wieder/ })
    expect(again.textContent ?? '').not.toMatch(/\b\d{3,}\b/)
    expect(later.textContent ?? '').not.toMatch(/\b\d{3,}\b/)
    expect(screen.getByRole('button', { name: /Viel später/ }).textContent ?? '').not.toMatch(/\b\d{3,}\b/)
    fireEvent.click(again)
    await waitFor(async () => {
      const saved = (await repo.load()).cards.find((card) => card.cardId === 'vi:emergency.help')
      expect(saved?.last_review).not.toBe(far)
      expect(Math.abs(Date.parse(saved?.last_review ?? '') - Date.now())).toBeLessThan(15_000)
    })
  })
})
