import { expect, type Page } from '@playwright/test'

export type AppLang = 'de' | 'en' | 'pt-BR' | 'vi'

/** Button text in whichever language the first screen is currently showing. */
const APP_BUTTON: Record<AppLang, RegExp> = {
  de: /^(Deutsch|German|alemão|tiếng Đức)$/,
  en: /^(Englisch|English|inglês|tiếng Anh)$/,
  'pt-BR': /^(Portugiesisch \(Brasilien\)|Portuguese \(Brazil\)|português \(Brasil\)|tiếng Bồ Đào Nha \(Brasil\))$/,
  vi: /^(Vietnamesisch|Vietnamese|vietnamita|tiếng Việt)$/,
}

const APP_CONTINUE: Record<AppLang, string> = {
  de: 'Weiter',
  en: 'Continue',
  'pt-BR': 'Continuar',
  vi: 'Tiếp tục',
}

const NAME_LABEL: Record<AppLang, string> = {
  de: 'Wie sollen wir dich nennen?',
  en: 'What should we call you?',
  'pt-BR': 'Como devemos chamar você?',
  vi: 'Chúng tôi nên gọi bạn là gì?',
}

const NAME_NEXT: Record<AppLang, string> = {
  de: 'Weiter',
  en: 'Continue',
  'pt-BR': 'Continuar',
  vi: 'Tiếp',
}

const TARGET_GROUP: Record<AppLang, string> = {
  de: 'Sprache, die du lernen willst',
  en: 'Language you want to learn',
  'pt-BR': 'Língua que você quer aprender',
  vi: 'Ngôn ngữ bạn muốn học',
}

const FINISH: Record<AppLang, string> = {
  de: 'Weiter zu Heute lernen',
  en: 'Continue to Learn today',
  'pt-BR': 'Seguir para Aprender hoje',
  vi: 'Tiếp tục tới Học hôm nay',
}

/** Presses one app language and Continue. The screen is already open. */
export async function confirmAppLanguage(page: Page, lang: AppLang): Promise<void> {
  const screen = page.getByTestId('app-language')
  await expect(screen).toBeVisible()
  await screen.getByRole('button', { name: APP_BUTTON[lang] }).click()
  await screen.getByRole('button', { name: APP_CONTINUE[lang], exact: true }).click()
  await expect(screen).toBeHidden()
}

export async function fillPersonName(page: Page, name: string, lang: AppLang): Promise<void> {
  const field = page.getByRole('textbox', { name: NAME_LABEL[lang] })
  await expect(field).toBeVisible()
  await field.fill(name)
  await page.getByRole('button', { name: NAME_NEXT[lang], exact: true }).click()
}

/** App language, then the name, then the learning-language screen. */
export async function openOnboarding(page: Page, name: string, lang: AppLang = 'de'): Promise<void> {
  await page.goto('#/')
  await confirmAppLanguage(page, lang)
  await fillPersonName(page, name, lang)
  await expect(page.getByTestId('onboarding')).toBeVisible()
}

export async function chooseLearningLanguage(page: Page, lang: AppLang, target: string): Promise<void> {
  const board = page.getByTestId('onboarding')
  await expect(board.getByRole('group', { name: 'Sprache der App' })).toHaveCount(0)
  await expect(board.getByRole('group', { name: 'App language' })).toHaveCount(0)
  await board.getByRole('group', { name: TARGET_GROUP[lang] }).getByRole('button', { name: target, exact: true }).click()
}

export async function chooseGermanPair(page: Page, target = 'Vietnamesisch'): Promise<void> {
  await chooseLearningLanguage(page, 'de', target)
}

export async function finishOnboarding(page: Page, lang: AppLang): Promise<void> {
  await page.getByRole('button', { name: FINISH[lang] }).click()
  await waitForStoredPerson(page, { onboarded: true })
}

export async function finishGermanOnboarding(page: Page): Promise<void> {
  await finishOnboarding(page, 'de')
  await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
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

export async function onboard(page: Page, name: string, lang: AppLang, target: string): Promise<void> {
  await openOnboarding(page, name, lang)
  await chooseLearningLanguage(page, lang, target)
  await finishOnboarding(page, lang)
}

export async function onboardGerman(page: Page, name: string, target = 'Vietnamesisch'): Promise<void> {
  await onboard(page, name, 'de', target)
  await expect(page.getByRole('heading', { name: 'Heute lernen' })).toBeVisible()
}
