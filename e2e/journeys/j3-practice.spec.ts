import { expect, test } from '@playwright/test'
import { serveClipWav } from './audio'
import { onboardGerman } from './onboard'
import { finishPractice } from './session'

test('J3 finishes today and stores the rated lines', async ({ page }) => {
  test.setTimeout(180_000)
  await serveClipWav(page)
  await onboardGerman(page, 'A')
  await finishPractice(page)
  await page.getByRole('link', { name: 'Fertig' }).click()
  await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
  // A line rated just now is due in about a minute, so the review pile can still say none today.
  // The learned meter is the stored card.
  await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', /(?:[1-9]\d* Sätze|1 Satz)/)
  await expect(page.getByRole('link', { name: /Wiederholen/ })).toBeVisible()
})
