// @vitest-environment happy-dom
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { freshIndexedDb } from '../test-idb'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Shell } from '../app/shell'
import { AppProvider } from '../app/state'
import { DexieProgressRepository } from '../storage/dexie-repository'
import { defaultSettings } from '../storage/types'
import { HomePage } from './Home'

beforeEach(() => {
  freshIndexedDb()
})

afterEach(() => {
  cleanup()
})

function stubNavigator(languages: unknown, language: unknown): void {
  Object.defineProperty(window.navigator, 'languages', { configurable: true, get: () => languages })
  Object.defineProperty(window.navigator, 'language', { configurable: true, get: () => language })
}

function renderHome(): void {
  render(
    <AppProvider>
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Shell />}>
            <Route index element={<HomePage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AppProvider>,
  )
}

function pickIn(board: HTMLElement, group: string, language: string): void {
  fireEvent.click(within(within(board).getByRole('group', { name: group })).getByRole('button', { name: language }))
}

async function continueAppLanguage(name: string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name }))
}

describe('home onboarding', () => {
  it('stores the preselected app language, then asks for a different learning language', async () => {
    stubNavigator(['de-CH'], 'de-CH')
    renderHome()
    const first = await screen.findByTestId('app-language')
    expect(within(first).queryByRole('group', { name: 'Sprache, die du lernen willst' })).toBeNull()
    expect(within(first).getByRole('button', { name: 'Deutsch' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(first).getByRole('button', { name: 'Englisch' }).getAttribute('aria-pressed')).toBe('false')
    const savedBefore = await new DexieProgressRepository('travel-talk').load()
    expect(savedBefore.settings.appLang).toBeNull()
    expect(savedBefore.settings.targetLang).toBeNull()
    await continueAppLanguage('Weiter')
    expect(await screen.findByTestId('name-ask')).toBeTruthy()
    expect(screen.queryByTestId('app-language')).toBeNull()
    fireEvent.change(screen.getByLabelText('Wie sollen wir dich nennen?'), { target: { value: 'A' } })
    fireEvent.click(screen.getByRole('button', { name: 'Weiter' }))
    const board = await screen.findByTestId('onboarding')
    const groups = within(board).getAllByRole('group')
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(['Sprache, die du lernen willst'])
    expect(within(board).queryByRole('group', { name: 'Sprache der App' })).toBeNull()
    expect(within(board).getByText('Die Sprache, die du lernen willst. Das ist nicht die Sprache der Seiten.')).toBeTruthy()
    expect(within(board).queryByText(/oben/)).toBeNull()
    const next = within(board).getByRole('button', { name: 'Weiter zu Heute lernen' })
    expect((next as HTMLButtonElement).disabled).toBe(true)
    for (const language of ['Deutsch', 'Englisch', 'Portugiesisch (Brasilien)', 'Vietnamesisch']) {
      expect(within(within(board).getByRole('group', { name: 'Sprache, die du lernen willst' })).getByRole('button', { name: language }).getAttribute('aria-pressed')).toBe('false')
    }
    expect(screen.queryByRole('button', { name: /^Sprache, die du lernen willst/ })).toBeNull()
    pickIn(board, 'Sprache, die du lernen willst', 'Deutsch')
    expect((next as HTMLButtonElement).disabled).toBe(true)
    expect(within(within(board).getByRole('group', { name: 'Sprache, die du lernen willst' })).getByRole('button', { name: 'Deutsch' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(board).getByText('Das ist dieselbe Sprache. Wähl eine andere.')).toBeTruthy()
    await waitFor(async () => {
      const saved = await new DexieProgressRepository('travel-talk').load()
      expect(saved.settings.appLang).toBe('de')
      expect(saved.settings.targetLang).not.toBe('vi')
      expect(saved.settings.onboarded).toBe(false)
    })
    pickIn(board, 'Sprache, die du lernen willst', 'Vietnamesisch')
    await waitFor(() => expect((next as HTMLButtonElement).disabled).toBe(false))
    await waitFor(async () => {
      const saved = await new DexieProgressRepository('travel-talk').load()
      expect(saved.settings.appLang).toBe('de')
      expect(saved.settings.targetLang).toBe('vi')
      expect(saved.settings.onboarded).toBe(false)
    })
    expect(screen.queryByRole('button', { name: /^Sprache, die du lernen willst/ })).toBeNull()
    fireEvent.click(next)
    expect(await screen.findByRole('heading', { name: 'Heute lernen' })).toBeTruthy()
    expect(screen.queryByTestId('onboarding')).toBeNull()
    expect(screen.queryByTestId('app-language')).toBeNull()
    expect(screen.getByRole('button', { name: 'Wer lernt?: A' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sprache, die du lernen willst: Vietnamesisch, Süd, Standard' }).textContent).toBe(
      'Vietnamesisch · Süd, Standard',
    )
  })

  it('keeps onboarding across a reload until Continue, and stores the default voices', async () => {
    stubNavigator(['de-CH'], 'de-CH')
    const tree = (
      <AppProvider>
        <MemoryRouter>
          <Routes>
            <Route path="/" element={<Shell />}>
              <Route index element={<HomePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AppProvider>
    )
    const first = render(tree)
    await continueAppLanguage('Weiter')
    expect(await screen.findByTestId('name-ask')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Wie sollen wir dich nennen?'), { target: { value: 'A' } })
    fireEvent.click(screen.getByRole('button', { name: 'Weiter' }))
    const board = await screen.findByTestId('onboarding')
    pickIn(board, 'Sprache, die du lernen willst', 'Vietnamesisch')
    await waitFor(() => expect((screen.getByRole('button', { name: 'Weiter zu Heute lernen' }) as HTMLButtonElement).disabled).toBe(false))
    await waitFor(async () => {
      const saved = await new DexieProgressRepository('travel-talk').load()
      expect(saved.settings.voices).toEqual({ de: 'thorsten-high', vi: 'vivos-22' })
      expect(saved.settings.voiceHintSeen).toBe(true)
      expect(saved.settings.onboarded).toBe(false)
    })
    first.unmount()
    render(tree)
    expect(screen.queryByTestId('app-language')).toBeNull()
    const again = await screen.findByTestId('onboarding')
    expect(screen.queryByRole('heading', { name: 'Heute lernen' })).toBeNull()
    const resume = within(again).getByRole('button', { name: 'Weiter zu Heute lernen' })
    await waitFor(() => expect((resume as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(resume)
    expect(await screen.findByRole('heading', { name: 'Heute lernen' })).toBeTruthy()
    expect(screen.queryByTestId('onboarding')).toBeNull()
    await waitFor(async () => {
      const saved = await new DexieProgressRepository('travel-talk').load()
      expect(saved.settings.onboarded).toBe(true)
    })
    cleanup()
    render(tree)
    expect(await screen.findByRole('heading', { name: 'Heute lernen' })).toBeTruthy()
    expect(screen.queryByTestId('onboarding')).toBeNull()
    expect(screen.queryByTestId('app-language')).toBeNull()
    expect(screen.queryByText(/Männerstimmen/)).toBeNull()
  })

  it('treats an older person with both languages and no flag as already onboarded', async () => {
    stubNavigator(['fr-FR'], 'fr-FR')
    const repo = new DexieProgressRepository('travel-talk')
    const id = (await repo.load()).activePersonId ?? ''
    await repo.renamePerson(id, 'A')
    await repo.saveSettings(id, { ...defaultSettings, appLang: 'de', targetLang: 'vi' })
    renderHome()
    expect(await screen.findByRole('heading', { name: 'Heute lernen' })).toBeTruthy()
    expect(screen.queryByTestId('onboarding')).toBeNull()
    expect(screen.queryByTestId('app-language')).toBeNull()
    expect(screen.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeTruthy()
  })

  it('skips the app-language screen when a legacy pairId already names both languages', async () => {
    stubNavigator(['en-US'], 'en-US')
    const repo = new DexieProgressRepository('travel-talk')
    const id = (await repo.load()).activePersonId ?? ''
    await repo.renamePerson(id, 'A')
    const raw = new Dexie('travel-talk')
    raw.version(3).stores({
      people: 'id',
      device: 'id',
      personCards: '[personId+cardId], personId',
    })
    await raw.table('people').update(id, {
      settings: {
        pairId: 'de-vi',
        uiLang: 'en',
        viRegion: 'south',
        addressVi: 'anh',
        addressPt: 'voce',
        addressDe: 'sie',
        ptSpeaker: 'obrigado',
        viContact: 'phone',
        retention: 0.9,
        personalNote: '',
        speed: 'auto',
      },
    })
    raw.close()
    renderHome()
    expect(await screen.findByRole('heading', { name: 'Heute lernen' })).toBeTruthy()
    expect(screen.queryByTestId('app-language')).toBeNull()
    expect(screen.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeTruthy()
  })

  it('preselects English for an unsupported locale, keeps the switch local until Continue, and does not guess the learning language', async () => {
    stubNavigator(['fr-FR'], 'fr-FR')
    renderHome()
    const first = await screen.findByTestId('app-language')
    expect(within(first).getByRole('heading', { name: 'App language' })).toBeTruthy()
    expect(within(first).getByRole('button', { name: 'English' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(within(first).getByRole('button', { name: 'German' }))
    expect(within(first).getByRole('heading', { name: 'Sprache der App' })).toBeTruthy()
    expect(within(first).getByRole('button', { name: 'Deutsch' }).getAttribute('aria-pressed')).toBe('true')
    const untouched = await new DexieProgressRepository('travel-talk').load()
    expect(untouched.settings.appLang).toBeNull()
    fireEvent.click(within(first).getByRole('button', { name: 'Weiter' }))
    await waitFor(async () => {
      const saved = await new DexieProgressRepository('travel-talk').load()
      expect(saved.settings.appLang).toBe('de')
      expect(saved.settings.targetLang).toBeNull()
      expect(saved.settings.onboarded).toBeUndefined()
    })
    expect(await screen.findByLabelText('Wie sollen wir dich nennen?')).toBeTruthy()
  })

  it('preselects English when navigator.languages is empty', async () => {
    stubNavigator([], '')
    renderHome()
    const empty = await screen.findByTestId('app-language')
    expect(within(empty).getByRole('button', { name: 'English' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('preselects English when navigator.languages is missing', async () => {
    stubNavigator(undefined, undefined)
    renderHome()
    const missing = await screen.findByTestId('app-language')
    expect(within(missing).getByRole('button', { name: 'English' }).getAttribute('aria-pressed')).toBe('true')
  })
})
