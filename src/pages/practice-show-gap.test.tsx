// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import 'fake-indexeddb/auto'
import { freshIndexedDb } from '../test-idb'
import type { ReactElement } from 'react'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core'
import { loadAlignment } from '../audio/align'
import { useSaveSettings, useSettings } from '../app/providers'
import { renderWithApp } from '../test/render-with-app'
import { seedNamedLearner } from '../test/seed-learner'
import { seedPassedWords } from '../test-words'
import { PracticePage } from './Practice'
import { ShowPage } from './Show'
import * as alignActual from '../audio/align' with { rstest: 'importActual' }

function renderScreen(route: string, element: ReactElement) {
  const practice = route.startsWith('/practice')
  return renderWithApp(null, {
    route,
    fresh: false,
    routes: [{ path: practice ? '/practice' : '/show/:conceptId', element }],
  })
}

rs.mock('../audio/player', () => ({
  playClip: rs.fn(async () => 'file'),
  stopClip: rs.fn(),
  decodeContourFile: rs.fn(async () => null),
  loadManifest: rs.fn(async () => new Set()),
  clearManifestCache: rs.fn(),
}))

rs.mock('../audio/align', () => ({
  ...alignActual,
  loadAlignment: rs.fn(async () => [{ start: 0.2, end: 0.5 }]),
}))

function SetTempo() {
  const settings = useSettings()
  const saveSettings = useSaveSettings()
  return (
    <button type="button" onClick={() => void saveSettings({ ...settings, speed: 1 })}>
      Tempo 100
    </button>
  )
}

beforeEach(async () => {
  freshIndexedDb()
  await seedNamedLearner()
  await seedPassedWords()
  rs.mocked(loadAlignment).mockClear()
})

afterEach(() => {
  cleanup()
})

describe('remembered file', () => {
  it('keeps the show timings of the file that already started', async () => {
    await renderScreen('/show/emergency.help', <><SetTempo /><ShowPage /></>)
    expect(await screen.findByText('Tempo 70 %')).toBeTruthy()
    await waitFor(() => expect(String(rs.mocked(loadAlignment).mock.calls.at(-1)?.[0])).toMatch(/\.r70\.m4a$/))
    fireEvent.click(screen.getByRole('button', { name: 'Anhören' }))
    expect(await screen.findByRole('button', { name: 'Läuft' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tempo 100' }))
    expect(await screen.findByText('Tempo 100 %')).toBeTruthy()
    expect(rs.mocked(loadAlignment).mock.calls.every(([file]) => String(file).endsWith('.r70.m4a'))).toBe(true)
  })

  it('keeps the practice timings of the file that already started', async () => {
    await renderScreen('/practice', <><SetTempo /><PracticePage /></>)
    expect(await screen.findByRole('button', { name: 'Läuft' })).toBeTruthy()
    await waitFor(() => expect(String(rs.mocked(loadAlignment).mock.calls.at(-1)?.[0])).toMatch(/\.r70\.m4a$/))
    fireEvent.click(screen.getByRole('button', { name: 'Tempo 100' }))
    await waitFor(() => expect(rs.mocked(loadAlignment).mock.calls.length).toBeGreaterThan(0))
    expect(rs.mocked(loadAlignment).mock.calls.every(([file]) => String(file).endsWith('.r70.m4a'))).toBe(true)
  })
})

describe('N15c-01', () => {
  it('keeps the written slot next to the spoken line in show mode', async () => {
    await renderScreen('/show/meet.name', <><SetTempo /><ShowPage /></>)
    expect((await screen.findByTestId('placeholder-line')).textContent).toContain('[tên]')
    expect(screen.getByTestId('karaoke')).toBeTruthy()
  })

  it('keeps the spoken line next to the words once the keywords are known', async () => {
    await renderScreen('/practice?kind=new', <><SetTempo /><PracticePage /></>)
    expect(await screen.findByTestId('karaoke')).toBeTruthy()
    expect(screen.queryByTestId('practice-word')).toBeNull()
  })
})
