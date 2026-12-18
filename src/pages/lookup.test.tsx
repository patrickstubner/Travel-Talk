// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { de } from '../i18n/dictionary'
import { renderWithApp } from '../test/render-with-app'

afterEach(() => {
  cleanup()
})

describe('Lookup page', () => {
  it('lists situations and finds a phrase by the app-language text', async () => {
    const view = await renderWithApp(null, { route: '/lookup' })
    expect(await screen.findByRole('heading', { name: de.lookupTitle })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Notfall/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: de.cultureTitle }).getAttribute('href')).toMatch(/\/culture$/)
    view.user.type(screen.getByRole('textbox', { name: de.search }), 'Hilfe')
    expect(await screen.findByRole('link', { name: /Cứu với/ })).toBeTruthy()
  }, 20_000)
})
