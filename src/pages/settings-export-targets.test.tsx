// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { AppProviders } from '../app/providers'
import { DexieProgressRepository } from '../storage/dexie-repository'
import { defaultSettings, type StoredCard } from '../storage/types'
import { SettingsPage } from './Settings'

type Saved = { name: string; body: Promise<string> }

function card(cardId: string): StoredCard {
  return {
    cardId,
    due: '2026-10-11T00:00:00.000Z',
    stability: 2,
    difficulty: 5,
    elapsed_days: 1,
    scheduled_days: 1,
    learning_steps: 0,
    reps: 2,
    lapses: 0,
    state: 2,
    last_review: '2026-10-10T00:00:00.000Z',
  }
}

function spyDownloads(): Saved[] {
  const saved: Saved[] = []
  rs.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    const body = blob instanceof Blob ? blob.text() : Promise.resolve('')
    saved.push({ name: '', body })
    return `blob:${saved.length}`
  })
  rs.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  rs.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(this: HTMLAnchorElement) {
    const last = saved.at(-1)
    if (last) last.name = this.download
  })
  return saved
}

beforeEach(() => {
  freshIndexedDb()
})

afterEach(() => {
  cleanup()
  rs.restoreAllMocks()
})

describe('person export', () => {
  it('includes every learning language, including the backup before a reset', async () => {
    const repo = new DexieProgressRepository('travel-talk')
    const first = await repo.load()
    const personId = first.activePersonId ?? ''
    await repo.renamePerson(personId, 'A')
    await repo.saveSettings(personId, { ...defaultSettings, appLang: 'de', targetLang: 'vi', moreTargets: ['pt-BR'] })
    await repo.saveCard(personId, card('vi:emergency.help'))
    await repo.saveCard(personId, card('pt:emergency.help'))

    const saved = spyDownloads()
    render(
      <AppProviders>
        <SettingsPage />
      </AppProviders>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Fortschritt exportieren' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lernstand dieser Person löschen' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sicherung herunterladen' }))

    expect(saved.map((file) => file.name)).toEqual(['travel-talk.json', 'travel-talk-sicherung.json'])
    for (const file of saved) {
      const pack = JSON.parse(await file.body) as { people: { cards: { cardId: string }[] }[] }
      expect(pack.people[0]?.cards.map((item) => item.cardId).sort()).toEqual(['pt:emergency.help', 'vi:emergency.help'])
    }
  })
})
