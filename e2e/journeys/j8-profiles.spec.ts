import { expect, test } from '@playwright/test'
import { confirmAppLanguage, finishOnboarding, openOnboarding } from './onboard'

test.describe('J8 profiles and languages', () => {
  test.use({ locale: 'de-CH' })

  test('keeps progress, tempo and voice when the learning language changes', async ({ page }) => {
    test.setTimeout(120_000)
    await openOnboarding(page, 'A')
    const board = page.getByTestId('onboarding')
    await board.getByRole('group', { name: 'Sprache, die du lernen willst' }).getByRole('button', { name: 'Vietnamesisch', exact: true }).click()
    await board.getByRole('group', { name: 'Stimme' }).getByRole('button', { name: 'Mann 2', exact: true }).click()
    await finishOnboarding(page, 'de')

    await page.goto('#/phrase/emergency.help')
    await page.getByRole('group', { name: 'Tempo' }).getByRole('button', { name: '70 %', exact: true }).click()
    await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')

    await page.getByRole('link', { name: 'Heute', exact: true }).click()
    await page.getByRole('link', { name: 'Heute lernen' }).click()
    const word = page.getByTestId('practice-word')
    await expect(word.getByRole('heading', { name: 'Was bedeutet das Wort?' })).toBeVisible()
    await word.getByRole('list').getByRole('button').first().click()
    await word.getByRole('button', { name: 'Weiter', exact: true }).click()
    await page.getByRole('link', { name: 'Heute', exact: true }).click()
    const learned = page.getByTestId('study-learned')
    await expect(learned).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')

    await page.getByTestId('lang-chip').click()
    await page.getByRole('button', { name: '+ Sprache hinzufügen' }).click()
    await page.getByRole('group', { name: '+ Sprache hinzufügen' }).getByRole('button', { name: 'Portugiesisch (Brasilien)', exact: true }).click()
    await expect(page.getByTestId('lang-chip')).toHaveText('PT')
    await expect(learned).toHaveAttribute('aria-label', '0 Sätze und 0 Wörter gelernt')

    await page.getByTestId('lang-chip').click()
    await page.getByRole('button', { name: 'Vietnamesisch', exact: true }).click()
    await expect(page.getByTestId('lang-chip')).toHaveText('VI')
    await expect(learned).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')

    await page.goto('#/phrase/emergency.help')
    await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.goto('#/settings')
    await expect(page.getByRole('button', { name: 'Mann 2', exact: true })).toHaveAttribute('aria-pressed', 'true')

    await page.reload()
    await expect(page.getByTestId('lang-chip')).toHaveText('VI')
    await page.goto('#/')
    await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')
  })

  test('switches the interface and the learning language with the profile', async ({ page }) => {
    test.setTimeout(120_000)
    await openOnboarding(page, 'A')
    await page.getByTestId('onboarding').getByRole('button', { name: 'Vietnamesisch', exact: true }).click()
    await finishOnboarding(page, 'de')
    await expect(page.locator('html')).toHaveAttribute('lang', 'de-CH')

    await page.getByRole('button', { name: 'Wer lernt?: A' }).click()
    const add = page.getByTestId('add-person')
    await add.getByRole('textbox', { name: 'Person hinzufügen' }).fill('B')
    await add.getByRole('button', { name: 'Person hinzufügen' }).click()
    await confirmAppLanguage(page, 'en')
    const second = page.getByTestId('onboarding')
    await second.getByRole('button', { name: 'Portuguese (Brazil)', exact: true }).click()
    await page.getByRole('button', { name: 'Continue to Learn today' }).click()
    await expect(page.getByRole('heading', { name: 'Learn today' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await expect(page.getByRole('link', { name: 'Today', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Look up', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Show', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Settings', exact: true })).toBeVisible()
    await expect(page.getByTestId('lang-chip')).toHaveText('PT')

    await page.getByRole('button', { name: 'Who is learning?: B' }).click()
    await page.getByRole('button', { name: 'A', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'de-CH')
    await expect(page.getByRole('link', { name: 'Heute', exact: true })).toBeVisible()
    await expect(page.getByTestId('lang-chip')).toHaveText('VI')

    await page.getByRole('button', { name: 'Wer lernt?: A' }).click()
    const again = page.getByTestId('add-person')
    await again.getByRole('textbox', { name: 'Person hinzufügen' }).fill('C')
    await again.getByRole('button', { name: 'Person hinzufügen' }).click()
    await expect(page.getByTestId('app-language').getByRole('combobox')).toHaveValue('de')
  })
})

test('a new profile in an unknown locale starts in English', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'ja-JP' })
  const page = await context.newPage()
  try {
    await page.goto('#/')
    await expect(page.getByTestId('app-language').getByRole('combobox')).toHaveValue('en')
  } finally {
    await context.close()
  }
})
