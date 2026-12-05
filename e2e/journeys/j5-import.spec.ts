import { expect, test } from '@playwright/test'
import { serveClipWav } from './audio'
import { confirmAppLanguage, onboardGerman } from './onboard'

test('J5 restores an export and rejects a file that is not one', async ({ page }) => {
  test.setTimeout(120_000)
  await serveClipWav(page)
  await onboardGerman(page, 'A')
  await page.getByRole('link', { name: 'Heute lernen' }).click()
  const word = page.getByTestId('practice-word')
  await expect(word.getByRole('heading', { name: 'Was bedeutet das Wort?' })).toBeVisible()
  await word.getByRole('list').getByRole('button').first().click()
  await word.getByRole('button', { name: 'Weiter', exact: true }).click()
  await page.getByRole('link', { name: 'Heute', exact: true }).click()
  await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')

  await page.getByRole('link', { name: 'Einstellungen' }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Fortschritt exportieren' }).click()
  const download = await downloadPromise
  const file = await download.path()
  expect(file).toBeTruthy()

  await page.getByRole('button', { name: 'Lernstand dieser Person löschen' }).click()
  await page.getByRole('dialog', { name: 'Wirklich löschen' }).getByRole('button', { name: 'Wirklich löschen' }).click()
  await expect(page.getByTestId('app-language')).toBeVisible()
  await expect(page.getByRole('button', { name: /Sprache, die du lernen willst/ })).toHaveCount(0)
  await confirmAppLanguage(page, 'de')

  await page.getByLabel('Fortschritt importieren').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"not-travel-talk"}'),
  })
  await expect(page.getByRole('alert').filter({ hasText: 'Die Datei ist kein gültiger Travel-Talk-Export.' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sprache, die du lernen willst/ })).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Import gespeichert.' })).toHaveCount(0)

  await page.getByLabel('Fortschritt importieren').setInputFiles(file!)
  const dialog = page.getByRole('dialog', { name: 'Importieren' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Diese Person ersetzen' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Import gespeichert.' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sprache, die du lernen willst: Vietnamesisch/ })).toBeVisible()

  await page.getByRole('link', { name: 'Heute', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
  await expect(page.getByTestId('study-learned')).toHaveAttribute('aria-label', '0 Sätze und 1 Wort gelernt')
  await expect(page.getByRole('button', { name: 'Wer lernt?: A' })).toBeVisible()
})
