import { expect, test } from '@playwright/test'
import { armAudioPlayback, expectAudioPlayed, serveClipWav } from './audio'
import { finishGermanOnboarding, openOnboarding } from './onboard'

async function answerOneWord(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('link', { name: 'Heute lernen' }).click()
  const word = page.getByTestId('practice-word')
  await expect(word.getByRole('heading', { name: 'Was bedeutet das Wort?' })).toBeVisible()
  await word.getByRole('list').getByRole('button').first().click()
  await word.getByRole('button', { name: 'Weiter', exact: true }).click()
}

test('J4 keeps two people apart and stops audio on the switch', async ({ page }) => {
  test.setTimeout(120_000)
  await serveClipWav(page)
  await openOnboarding(page, 'A')
  const board = page.getByTestId('onboarding')
  await board.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Deutsch', exact: true }).click()
  await board.getByRole('group', { name: 'Sprache, die du lernen willst' }).getByRole('button', { name: 'Vietnamesisch', exact: true }).click()
  await finishGermanOnboarding(page)

  await page.goto('#/phrase/emergency.help')
  await page.getByRole('group', { name: 'Tempo' }).getByRole('button', { name: '70 %', exact: true }).click()
  await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('link', { name: 'Heute', exact: true }).click()
  await answerOneWord(page)
  await page.getByRole('link', { name: 'Heute', exact: true }).click()
  await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')

  await page.getByRole('button', { name: 'Wer lernt?: A' }).click()
  const add = page.getByTestId('add-person')
  await add.getByRole('textbox', { name: 'Person hinzufügen' }).fill('B')
  await add.getByRole('button', { name: 'Person hinzufügen' }).click()
  await expect(page.getByTestId('onboarding')).toBeVisible()
  const second = page.getByTestId('onboarding')
  await second.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Englisch', exact: true }).click()
  await second.getByRole('group', { name: 'Language you want to learn' }).getByRole('button', { name: 'Portuguese (Brazil)', exact: true }).click()
  await page.getByRole('button', { name: 'Continue to Learn today' }).click()
  await expect(page.getByRole('heading', { name: 'Learn today' })).toBeVisible()
  await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', '0 sentences and 0 words learned')

  await page.getByRole('button', { name: 'Who is learning?: B' }).click()
  await page.getByRole('button', { name: 'A', exact: true }).click()
  await expect(page.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeVisible()
  await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')
  await page.goto('#/phrase/emergency.help')
  await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await armAudioPlayback(page)
  await page.getByRole('button', { name: 'Anhören' }).click()
  await expectAudioPlayed(page)
  await page.getByRole('button', { name: 'Wer lernt?: A' }).click()
  await page.getByRole('button', { name: 'B', exact: true }).click()
  await expect(page.getByRole('button', { name: /Language you want to learn: Portuguese \(Brazil\)/ })).toBeVisible()
  const stillPlaying = await page.evaluate(() => [...document.querySelectorAll('audio')].some((node) => !node.paused && !node.ended))
  expect(stillPlaying).toBe(false)

  await page.getByRole('button', { name: 'Who is learning?: B' }).click()
  await page.getByRole('button', { name: 'A', exact: true }).click()
  await expect(page.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeVisible()
  await page.goto('#/phrase/emergency.help')
  await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')
})
