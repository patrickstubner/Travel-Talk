// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { Profiler, useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { TopBar } from '../components/TopBar'
import { defaultSettings } from '../domain/settings'
import { stopClip } from '../audio/player'
import { MemoryProgressRepository } from '../storage/memory-repository'
import { card } from './render-with-app'
import { AppProviders, useSaveCard } from '../app/providers'

rs.mock('../audio/player', () => ({
  stopClip: rs.fn(),
}))

rs.mock('../audio/offline', () => ({
  forgetVoiceIfUnused: rs.fn(async () => undefined),
  voiceProgress: rs.fn(async () => ({ total: 0, have: 0 })),
}))

afterEach(() => {
  cleanup()
  rs.clearAllMocks()
})

async function seed(repository: MemoryProgressRepository): Promise<void> {
  const loaded = await repository.load()
  const id = loaded.activePersonId ?? ''
  await repository.renamePerson(id, 'A')
  await repository.saveSettings(id, { ...defaultSettings, appLang: 'de', targetLang: 'vi', onboarded: true })
}

function Saver() {
  const saveCard = useSaveCard()
  const [done, setDone] = useState(0)
  return (
    <button
      type="button"
      onClick={() => {
        void saveCard(card('vi:emergency.help')).then(() => setDone((value) => value + 1))
      }}
    >
      save {done}
    </button>
  )
}

describe('providers', () => {
  it('does not re-render TopBar when a card is saved', async () => {
    const repository = new MemoryProgressRepository()
    await seed(repository)
    let renders = 0
    render(
      <AppProviders repository={repository}>
        <Profiler id="top" onRender={() => { renders += 1 }}>
          <TopBar />
        </Profiler>
        <Saver />
      </AppProviders>,
    )
    await screen.findByRole('button', { name: 'Wer lernt?: A' })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    const afterLoad = renders
    fireEvent.click(screen.getByRole('button', { name: /^save/ }))
    await screen.findByRole('button', { name: 'save 1' })
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(renders).toBe(afterLoad)
  })

  it('stops playback when the active profile changes', async () => {
    const repository = new MemoryProgressRepository()
    await seed(repository)
    expect(await repository.addPerson('B')).toBe(true)
    const loaded = await repository.load()
    const personA = loaded.people?.find((person) => person.name === 'A')
    if (!personA) throw new Error('A')
    await repository.switchPerson(personA.id)
    render(
      <AppProviders repository={repository}>
        <TopBar />
      </AppProviders>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Wer lernt?: A' }))
    fireEvent.click(screen.getByRole('button', { name: /^B$/ }))
    await waitFor(() => expect(stopClip).toHaveBeenCalled())
    expect(await screen.findByRole('button', { name: 'Wer lernt?: B' })).toBeTruthy()
  })
})
