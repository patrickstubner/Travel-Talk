// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from '@rstest/core'
import { requireCatalog } from '../content/load'
import { withOption } from '../domain/lang-options'
import { defaultSettings } from '../domain/settings'
import { de, vi } from '../i18n/dictionary'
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

  it('uses the northern Vietnamese source line when Vietnamese is the app language', async () => {
    await renderWithApp(null, {
      route: '/situation/emergency',
      people: [
        {
          name: 'A',
          settings: {
            appLang: 'vi',
            appLangSource: 'manual',
            targetLang: 'pt-BR',
            onboarded: true,
            langOptions: withOption(defaultSettings.langOptions, 'vi', 'region', 'north'),
          },
        },
      ],
    })
    expect(await screen.findByRole('heading', { name: 'Khẩn cấp' })).toBeTruthy()
    expect(screen.getByText('Tôi bị dị ứng với lạc.')).toBeTruthy()
    expect(screen.queryByText('Tôi bị dị ứng với đậu phộng.')).toBeNull()
    expect(screen.getByRole('textbox', { name: vi.search })).toBeTruthy()
  })
})
