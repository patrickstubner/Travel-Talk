import { expect, test } from '@playwright/test'
import { armAudioPlayback, expectAudioPlayed, serveClipWav } from './audio'
import { chooseGermanPair, fillPersonName, finishGermanOnboarding, waitForStoredPerson } from './onboard'

/**
 * The first screen preselects the app language with `resolveInitialUiLang`.
 * de-* -> de, en-* -> en, pt-* (including pt-PT) -> pt-BR, vi-* -> vi.
 * Anything else, and an empty or missing list, preselects en.
 */
test.describe('J1 first start', () => {
  test.use({ locale: 'de-CH' })

  test('a German locale preselects German, then keeps the name, the voice and the learning language', async ({ page }) => {
    await serveClipWav(page)
    await page.goto('#/')
    const first = page.getByTestId('app-language')
    const german = first.getByRole('button', { name: 'Deutsch', exact: true })
    await expect(german).toHaveAttribute('aria-pressed', 'true')
    await expect(first.getByRole('button', { name: 'Englisch', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await expect(first.getByRole('group', { name: 'Sprache, die du lernen willst' })).toHaveCount(0)
    await first.getByRole('button', { name: 'Weiter', exact: true }).click()
    await expect(first).toBeHidden()
    await fillPersonName(page, 'A', 'de')
    const board = page.getByTestId('onboarding')
    await expect(board).toBeVisible()
    await expect(board.getByRole('group', { name: 'Sprache der App' })).toHaveCount(0)
    const learning = board.getByRole('group', { name: 'Sprache, die du lernen willst' })
    for (const name of ['Deutsch', 'Englisch', 'Portugiesisch (Brasilien)', 'Vietnamesisch']) {
      await expect(learning.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'false')
    }
    await chooseGermanPair(page)
    const voices = board.getByRole('group', { name: 'Stimme' })
    await voices.getByRole('button', { name: 'Mann 2', exact: true }).click()
    await armAudioPlayback(page)
    await voices.getByRole('button', { name: 'Hörprobe: Mann 2' }).click()
    await expectAudioPlayed(page)
    await finishGermanOnboarding(page)
    await expect(page.getByRole('link', { name: 'Heute lernen' })).toBeVisible()

    await page.reload()
    await expect(page.getByTestId('app-language')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Wer lernt?: A' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeVisible()
    await page.getByRole('link', { name: 'Einstellungen' }).click()
    await expect(page.getByRole('button', { name: 'Mann 2', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Deutsch', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

test.describe('J1 first start from an unsupported locale', () => {
  test.use({ locale: 'fr-FR' })

  test('a French locale preselects English and the choice can be switched', async ({ page }) => {
    await page.goto('#/')
    const first = page.getByTestId('app-language')
    await expect(first.getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(first.getByRole('button', { name: 'German', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await first.getByRole('button', { name: 'German', exact: true }).click()
    await expect(first.getByRole('heading', { name: 'Sprache der App' })).toBeVisible()
    await expect(first.getByRole('button', { name: 'Deutsch', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await first.getByRole('button', { name: 'Weiter', exact: true }).click()
    await waitForStoredPerson(page, { appLang: 'de' })
    await fillPersonName(page, 'A', 'de')
    const board = page.getByTestId('onboarding')
    const learning = board.getByRole('group', { name: 'Sprache, die du lernen willst' })
    await expect(learning.getByRole('button', { name: 'Vietnamesisch', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await learning.getByRole('button', { name: 'Vietnamesisch', exact: true }).click()
    await waitForStoredPerson(page, { appLang: 'de', targetLang: 'vi' })
    await page.getByRole('button', { name: 'Weiter zu Heute lernen' }).click()
    await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
    await waitForStoredPerson(page, { appLang: 'de', onboarded: true })
    await page.reload()
    await expect(page.getByTestId('app-language')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Wer lernt?: A' })).toBeVisible()
  })
})

test.describe('J1 pt-PT preselects Brazilian Portuguese', () => {
  test.use({ locale: 'pt-PT' })

  test('pt-PT presses português (Brasil)', async ({ page }) => {
    await page.goto('#/')
    const first = page.getByTestId('app-language')
    await expect(first.getByRole('button', { name: 'português (Brasil)', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await first.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Como devemos chamar você?' })).toBeVisible()
    await waitForStoredPerson(page, { appLang: 'pt-BR' })
  })
})

test.describe('J1 vi-VN preselects Vietnamese', () => {
  test.use({ locale: 'vi-VN' })

  test('vi-VN presses tiếng Việt', async ({ page }) => {
    await page.goto('#/')
    const first = page.getByTestId('app-language')
    await expect(first.getByRole('button', { name: 'tiếng Việt', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await first.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Chúng tôi nên gọi bạn là gì?' })).toBeVisible()
    await waitForStoredPerson(page, { appLang: 'vi' })
  })
})

test.describe('J1 empty or missing navigator.languages', () => {
  test('an empty list preselects English', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', { configurable: true, get: () => [] })
      Object.defineProperty(Navigator.prototype, 'language', { configurable: true, get: () => 'fr-FR' })
    })
    await page.goto('#/')
    const first = page.getByTestId('app-language')
    await expect(first.getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('body')).not.toContainText('fr-FR')
  })

  test('a missing list preselects English', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', { configurable: true, get: () => undefined })
      Object.defineProperty(Navigator.prototype, 'language', { configurable: true, get: () => '' })
    })
    await page.goto('#/')
    await expect(page.getByTestId('app-language').getByRole('button', { name: 'English', exact: true })).toHaveAttribute('aria-pressed', 'true')
  })

  test('junk in the list is not shown and the next real tag wins', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', {
        configurable: true,
        get: () => ['<img src=x onerror=alert(1)>', 'pt-PT'],
      })
      Object.defineProperty(Navigator.prototype, 'language', { configurable: true, get: () => 'fr-FR' })
    })
    await page.goto('#/')
    const first = page.getByTestId('app-language')
    await expect(first.getByRole('button', { name: 'português (Brasil)', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('body')).not.toContainText('onerror')
    await expect(page.locator('body')).not.toContainText('<img')
  })
})
