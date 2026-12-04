import { expect, test, type Page } from '@playwright/test'
import { armAudioPlayback, expectAudioPlayed } from './audio'
import { onboardGerman } from './onboard'

async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(async () => {
    if (!('serviceWorker' in navigator)) return false
    const ready = await navigator.serviceWorker.ready
    return Boolean(ready.active)
  })
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload()
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  }
}

/**
 * The audio element asks for a byte range. That 206 response is not stored.
 * A full fetch of the same clip is what the service worker keeps, and what
 * playback looks up before it will start offline.
 */
async function cacheClip(page: Page, url: string): Promise<void> {
  await page.evaluate(async (href) => {
    const response = await fetch(href)
    if (!response.ok) throw new Error(`clip ${response.status}`)
    await response.arrayBuffer()
  }, url)
  await page.waitForFunction(async (href) => {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      if (await cache.match(href)) return true
    }
    return false
  }, url)
}

test('J6 starts offline and plays a cached line', async ({ page }) => {
  test.setTimeout(180_000)
  await page.goto('#/')
  await waitForServiceWorker(page)
  await onboardGerman(page, 'A')
  await page.goto('#/phrase/emergency.help')
  await expect(page.getByRole('button', { name: 'Anhören' })).toBeVisible()

  const firstClip = page.waitForResponse((response) => response.url().includes('.m4a') && response.ok())
  await armAudioPlayback(page)
  await page.getByRole('button', { name: 'Anhören' }).click()
  const cached = await firstClip
  expect(cached.fromServiceWorker()).toBe(true)
  await expectAudioPlayed(page)
  await cacheClip(page, cached.url())

  await page.context().setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Anhören' })).toBeVisible()

  const offlineClip = page.waitForResponse((response) => response.url().includes('.m4a') && response.ok())
  await armAudioPlayback(page)
  await page.getByRole('button', { name: 'Anhören' }).click()
  const played = await offlineClip
  expect(played.fromServiceWorker()).toBe(true)
  expect(played.ok()).toBe(true)
  await expectAudioPlayed(page)
  await expect(page.getByText('Stimme offline nicht geladen')).toHaveCount(0)
})
