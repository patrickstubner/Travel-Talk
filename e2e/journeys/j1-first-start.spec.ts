import { expect, test } from '@playwright/test'
import { armAudioPlayback, expectAudioPlayed, serveClipWav } from './audio'
import { chooseGermanPair, finishGermanOnboarding, openOnboarding, waitForStoredPerson } from './onboard'

/**
 * Browser-locale preselection is R7 (`resolveInitialUiLang`).
 * Today the UI stays German until the person picks a language, for every locale.
 * J1 still covers the first-run path that exists: name, languages, voice preview, persistence.
 */
test.describe('J1 first start', () => {
  test.use({ locale: 'de-CH' })

  test('a German locale names the person, previews a voice and keeps the choice', async ({ page }) => {
    await serveClipWav(page)
    await openOnboarding(page, 'A')
    const board = page.getByTestId('onboarding')
    const german = board.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Deutsch', exact: true })
    await expect(german).toHaveAttribute('aria-pressed', 'false')
    await chooseGermanPair(page)
    const voices = board.getByRole('group', { name: 'Stimme' })
    await voices.getByRole('button', { name: 'Mann 2', exact: true }).click()
    await armAudioPlayback(page)
    await voices.getByRole('button', { name: 'Hörprobe: Mann 2' }).click()
    await expectAudioPlayed(page)
    await finishGermanOnboarding(page)
    await expect(page.getByRole('link', { name: 'Heute lernen' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Wer lernt?: A' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeVisible()
    await page.getByRole('link', { name: 'Einstellungen' }).click()
    await expect(page.getByRole('button', { name: 'Mann 2', exact: true })).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('J1 first start from an unsupported locale', () => {
  test.use({ locale: 'fr-FR' })

  test('a French locale still starts in the German fallback and can choose English', async ({ page }) => {
    await openOnboarding(page, 'A')
    const board = page.getByTestId('onboarding')
    const appLanguage = board.getByRole('group', { name: 'Sprache der App' })
    await expect(appLanguage.getByRole('button', { name: 'Deutsch', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await expect(appLanguage.getByRole('button', { name: 'Englisch', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await appLanguage.getByRole('button', { name: 'Englisch', exact: true }).click()
    await board.getByRole('group', { name: 'Language you want to learn' }).getByRole('button', { name: 'Vietnamese', exact: true }).click()
    await waitForStoredPerson(page, { appLang: 'en', targetLang: 'vi' })
    await page.getByRole('button', { name: 'Continue to Learn today' }).click()
    await expect(page.getByRole('heading', { name: 'Learn today' })).toBeVisible()
    await waitForStoredPerson(page, { appLang: 'en', onboarded: true })
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Learn today' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Who is learning?: A' })).toBeVisible()
  })
})
