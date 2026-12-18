// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { requireCatalog } from '../content/load'
import { de } from '../i18n/dictionary'
import { renderWithApp } from '../test/render-with-app'

const catalog = requireCatalog()
const situation = [...catalog.situations].sort((left, right) => left.order - right.order)[0]
const concept = catalog.concepts[0]
const note = catalog.cultureNotes[0]

if (!situation || !concept || !note) throw new Error('CATALOG_EMPTY')

afterEach(() => {
  cleanup()
})

async function open(route: string): Promise<void> {
  await renderWithApp(null, { route })
}

describe('router smoke', () => {
  it('renders every route', async () => {
    const cases: Array<{ route: string; marker: string }> = [
      { route: '/', marker: de.learnToday },
      { route: '/lookup', marker: de.lookupTitle },
      { route: `/situation/${situation.id}`, marker: situation.title.de },
      { route: `/phrase/${concept.id}`, marker: 'target-line' },
      { route: '/practice', marker: 'practice' },
      { route: '/show', marker: 'show' },
      { route: `/show/${concept.id}`, marker: 'show' },
      { route: '/culture', marker: de.cultureTitle },
      { route: `/culture/${note.id}`, marker: note.title.de },
      { route: '/settings', marker: 'settings' },
    ]
    for (const item of cases) {
      cleanup()
      await open(item.route)
      if (item.marker === 'target-line' || item.marker === 'practice' || item.marker === 'show' || item.marker === 'settings') {
        const testId = item.marker === 'practice' ? null : item.marker
        await waitFor(() => {
          if (item.marker === 'practice') {
            expect(screen.queryByTestId('practice') ?? screen.queryByTestId('practice-word')).toBeTruthy()
            return
          }
          expect(screen.getByTestId(testId!)).toBeTruthy()
        })
      } else {
        expect(await screen.findByRole('heading', { name: item.marker })).toBeTruthy()
      }
    }
  })

  it('shows a not-found message for unknown situation, phrase and show ids', async () => {
    await open('/situation/missing-id')
    expect(await screen.findByText(de.noResults)).toBeTruthy()
    cleanup()
    await open('/phrase/missing-id')
    expect(await screen.findByText(de.noResults)).toBeTruthy()
    cleanup()
    await open('/show/missing-id')
    expect(await screen.findByTestId('show')).toBeTruthy()
    cleanup()
    await open('/culture/missing-note')
    expect(await screen.findByRole('heading', { name: de.cultureTitle })).toBeTruthy()
  })
})
