import { expect, test } from '@playwright/test'
import { serveClipWav } from './audio'
import { onboardGerman, waitForStoredPerson } from './onboard'

async function setUiLang(page: import('@playwright/test').Page, lang: string): Promise<void> {
  await page.evaluate(async (next) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('travel-talk')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
    try {
      const people = await new Promise<Array<{ id: string; settings: Record<string, unknown> }>>((resolve, reject) => {
        const request = database.transaction('people', 'readonly').objectStore('people').getAll()
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
      })
      const person = people[0]
      if (!person) throw new Error('NO_PERSON')
      person.settings = { ...person.settings, appLang: next, appLangSource: 'manual' }
      await new Promise<void>((resolve, reject) => {
        const tx = database.transaction('people', 'readwrite')
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error)
        tx.objectStore('people').put(person)
      })
    } finally {
      database.close()
    }
  }, lang)
}

test('J9 mirrors the RTL pseudo language and keeps learning text LTR', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 360, height: 640 })
  await serveClipWav(page)
  await onboardGerman(page, 'A')
  await setUiLang(page, 'ar-XB')
  await page.reload()
  await waitForStoredPerson(page, { appLang: 'ar-XB', onboarded: true })

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar-XB')

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
  expect(overflow).toBe(true)

  await page.goto('#/situation/emergency')
  const target = page.getByTestId('target-line').first()
  if (await target.count()) {
    await expect(target).toHaveAttribute('dir', 'ltr')
  } else {
    const bdi = page.locator('bdi[dir="ltr"]').first()
    await expect(bdi).toBeVisible()
  }

  await page.goto('#/phrase/emergency.help')
  await expect(page.getByTestId('phrase')).toBeVisible()
  await expect(page.getByTestId('target-line')).toHaveAttribute('dir', 'ltr')
  const play = page.locator('.play-mark').first()
  await expect(play).toBeVisible()
  const transform = await play.evaluate((node) => getComputedStyle(node).transform)
  expect(transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)').toBe(true)

  await page.goto('#/settings')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  await setUiLang(page, 'de')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de-CH')
})
