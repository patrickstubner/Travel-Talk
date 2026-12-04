import { expect, type Page } from '@playwright/test'

/** German UI, which is the fallback until a person picks an app language. */
export async function openOnboarding(page: Page, name: string): Promise<void> {
  await page.goto('#/')
  await expect(page.getByRole('textbox', { name: 'Wie sollen wir dich nennen?' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Wie sollen wir dich nennen?' }).fill(name)
  await page.getByRole('button', { name: 'Weiter', exact: true }).click()
  await expect(page.getByTestId('onboarding')).toBeVisible()
}

export async function chooseGermanPair(page: Page, target = 'Vietnamesisch'): Promise<void> {
  const board = page.getByTestId('onboarding')
  await board.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Deutsch', exact: true }).click()
  await board.getByRole('group', { name: 'Sprache, die du lernen willst' }).getByRole('button', { name: target, exact: true }).click()
}

export async function finishGermanOnboarding(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Weiter zu Heute lernen' }).click()
  await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
  await waitForStoredPerson(page, { onboarded: true })
}

/** The language buttons update before IndexedDB. Reload only after the row is stored. */
export async function waitForStoredPerson(
  page: Page,
  expected: { appLang?: string; targetLang?: string; onboarded?: boolean },
): Promise<void> {
  await page.waitForFunction(async (want) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('travel-talk')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
    try {
      const people = await new Promise<Array<{ settings?: { appLang?: string; targetLang?: string; onboarded?: boolean } }>>(
        (resolve, reject) => {
          const request = database.transaction('people', 'readonly').objectStore('people').getAll()
          request.onerror = () => reject(request.error)
          request.onsuccess = () => resolve(request.result)
        },
      )
      return people.some((person) => {
        const settings = person.settings
        if (!settings) return false
        if (want.appLang && settings.appLang !== want.appLang) return false
        if (want.targetLang && settings.targetLang !== want.targetLang) return false
        if (want.onboarded === true && settings.onboarded !== true) return false
        return true
      })
    } finally {
      database.close()
    }
  }, expected)
}

export async function onboardGerman(page: Page, name: string, target = 'Vietnamesisch'): Promise<void> {
  await openOnboarding(page, name)
  await chooseGermanPair(page, target)
  await finishGermanOnboarding(page)
}
