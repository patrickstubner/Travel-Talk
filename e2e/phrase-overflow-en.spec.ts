import { test } from '@playwright/test'
import { enMicWav } from './fake-mic'
import { micArgs } from './mic-args'
import { PHRASE, expectCompactResult, openPhrase, record, serveSentence, shotDir } from './phrase-overflow-shared'

test.use({ launchOptions: { args: micArgs(enMicWav) } })

test('English ten-word sentence stays compact at 375 px', async ({ page }) => {
  await serveSentence(page, enMicWav)
  await openPhrase(page)
  const englishBoard = page.getByTestId('onboarding')
  await englishBoard.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Deutsch', exact: true }).click()
  await englishBoard.getByRole('group', { name: 'Sprache, die du lernen willst' }).getByRole('button', { name: 'Englisch', exact: true }).click()
  await page.getByRole('button', { name: 'Weiter zu Heute lernen' }).click()
  await page.goto(PHRASE)
  await record(page, 'Aufnehmen', 'Stopp')
  await expectCompactResult(page, `${shotDir()}/phrase-en-375.png`)
})
