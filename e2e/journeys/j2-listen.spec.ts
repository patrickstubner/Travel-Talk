import { expect, test } from '@playwright/test'
import { armAudioPlayback, expectAudioPlayed, serveClipWav } from './audio'
import { onboardGerman } from './onboard'

/**
 * A stored speed of 100% for every new person is G1.
 * Today the stored default is automatic, and a new sentence is heard at 70%.
 */
test('J2 listens to the first emergency line and keeps 70 percent', async ({ page, browser, baseURL }) => {
  await serveClipWav(page)
  await onboardGerman(page, 'A')
  await page.getByRole('link', { name: 'Nachschlagen', exact: true }).click()
  await page.getByRole('link', { name: /Notfall/ }).click()
  await expect(page.getByRole('heading', { name: 'Notfall' })).toBeVisible()
  await page.getByRole('link', { name: /Cứu với/ }).first().click()
  await expect(page.getByTestId('phrase')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Automatisch', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('speed-now')).toHaveText('Tempo 70 %')

  await page.getByRole('group', { name: 'Tempo' }).getByRole('button', { name: '70 %', exact: true }).click()
  await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await armAudioPlayback(page)
  await page.getByRole('button', { name: 'Anhören' }).click()
  await expectAudioPlayed(page)

  await page.reload()
  await expect(page.getByRole('button', { name: '70 %', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('speed-now')).toHaveText('Tempo 70 %')
  await armAudioPlayback(page)
  await page.getByRole('button', { name: 'Anhören' }).click()
  await expectAudioPlayed(page)

  const fresh = await browser.newContext({
    baseURL,
    locale: 'de-CH',
    viewport: { width: 375, height: 812 },
    permissions: ['microphone'],
    serviceWorkers: 'block',
  })
  const page2 = await fresh.newPage()
  await serveClipWav(page2)
  await onboardGerman(page2, 'A')
  await page2.goto('#/phrase/emergency.help')
  await expect(page2.getByRole('button', { name: 'Automatisch', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page2.getByRole('button', { name: '100 %', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await expect(page2.getByTestId('speed-now')).toHaveText('Tempo 70 %')
  await fresh.close()
})
