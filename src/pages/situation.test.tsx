// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { requireCatalog } from '../content/load'
import { de } from '../i18n/dictionary'
import { renderWithApp } from '../test/render-with-app'

const catalog = requireCatalog()
const first = [...catalog.situations].sort((left, right) => left.order - right.order)[0]
if (!first) throw new Error('CATALOG_EMPTY')

afterEach(() => {
  cleanup()
})

describe('Situation page', () => {
  it('shows the first situation, its search field and a way back', async () => {
    await renderWithApp(null, { route: `/situation/${first.id}` })
    expect(await screen.findByRole('heading', { name: first.title.de })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: de.search })).toBeTruthy()
    expect(screen.getByRole('link', { name: de.back }).getAttribute('href')).toMatch(/\/lookup$/)
  })

  it('says there are no results for an unknown situation', async () => {
    await renderWithApp(null, { route: '/situation/missing-id' })
    expect(await screen.findByText(de.noResults)).toBeTruthy()
  })
})
