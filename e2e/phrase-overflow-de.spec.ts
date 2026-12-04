import { test } from '@playwright/test'
import { deMicWav } from './fake-mic'
import { micArgs } from './mic-args'
import { PHRASE, expectCompactResult, openPhrase, record, serveSentence, shotDir } from './phrase-overflow-shared'

test.use({ launchOptions: { args: micArgs(deMicWav) } })

test('German ten-word sentence stays compact at 375 px', async ({ page }) => {
  await serveSentence(page, deMicWav)
  await openPhrase(page)
  const germanBoard = page.getByTestId('onboarding')
  await germanBoard.getByRole('group', { name: 'Sprache der App' }).getByRole('button', { name: 'Englisch', exact: true }).click()
  await germanBoard.getByRole('group', { name: 'Language you want to learn' }).getByRole('button', { name: 'German', exact: true }).click()
  await page.getByRole('button', { name: 'Continue to Learn today' }).click()
  await page.goto(PHRASE)
  await record(page, 'Record', 'Stop')
  await expectCompactResult(page, `${shotDir()}/phrase-de-375.png`)
})
