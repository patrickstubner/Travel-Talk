// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { requireCatalog } from '../content/load'
import { de } from '../i18n/dictionary'
import { renderWithApp } from '../test/render-with-app'

const catalog = requireCatalog()
const note = catalog.cultureNotes[0]
if (!note) throw new Error('CATALOG_EMPTY')

afterEach(() => {
  cleanup()
})

describe('Culture page', () => {
  it('opens a note from the list', async () => {
    const view = await renderWithApp(null, { route: '/culture' })
    expect(await screen.findByRole('heading', { name: de.cultureTitle })).toBeTruthy()
    expect(screen.getByText(de.cultureLead)).toBeTruthy()
    view.user.click(screen.getByRole('link', { name: `${note.title.de} ${note.regions.join(', ')}` }))
    expect(await screen.findByRole('heading', { name: note.title.de })).toBeTruthy()
    expect(screen.getByRole('link', { name: note.sources[0]?.title ?? '' })).toBeTruthy()
  })

  it('keeps the list on screen for an unknown note id', async () => {
    await renderWithApp(null, { route: '/culture/missing-note' })
    expect(await screen.findByRole('heading', { name: de.cultureTitle })).toBeTruthy()
    expect(screen.getByRole('link', { name: `${note.title.de} ${note.regions.join(', ')}` })).toBeTruthy()
  })
})
