import { expect, type Page } from '@playwright/test'

async function answerWord(page: Page): Promise<void> {
  const word = page.getByTestId('practice-word')
  await expect(word.getByRole('heading', { name: 'Was bedeutet das Wort?' })).toBeVisible()
  await word.getByRole('list').getByRole('button').first().click()
  await word.getByRole('button', { name: 'Weiter', exact: true }).click()
}

/**
 * Skips the word block, records one line with the fake microphone, answers the
 * listening check, and rates through to the end of the session.
 */
export async function finishPractice(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Heute lernen' }).click()
  await expect(page.getByTestId('practice-word').or(page.getByTestId('practice'))).toBeVisible()
  const skip = page.getByTestId('skip-words')
  if (await skip.isVisible()) await skip.click()
  await expect(page.getByTestId('practice')).toBeVisible()
  let recorded = false
  let understood = false
  for (let step = 0; step < 48; step += 1) {
    const done = page.getByRole('heading', { name: 'Heute geschafft' })
    await expect(done.or(page.getByTestId('practice-word')).or(page.getByTestId('practice'))).toBeVisible()
    if ((await done.count()) > 0) break
    if (await page.getByTestId('practice-word').isVisible()) {
      await answerWord(page)
      continue
    }
    const practice = page.getByTestId('practice')
    const record = practice.getByRole('button', { name: 'Aufnehmen', exact: true })
    const meaning = practice.getByText('Was bedeutet der Satz?', { exact: true })
    const next = practice.getByRole('button', { name: 'Weiter', exact: true })
    const said = practice.getByRole('button', { name: 'Ich habe es gesagt' })
    let kind = ''
    await expect
      .poll(async () => {
        if ((await done.count()) > 0) kind = 'done'
        else if (!recorded && (await record.isVisible())) kind = 'record'
        else if ((await said.isVisible())) kind = 'said'
        else if ((await meaning.isVisible()) && !(await next.isVisible())) kind = 'meaning'
        else if (await next.isVisible()) kind = 'next'
        else kind = ''
        return kind
      })
      .not.toBe('')
    if (kind === 'done') break
    if (kind === 'record') {
      await record.click()
      const stop = practice.getByRole('button', { name: 'Stopp', exact: true })
      await expect(stop).toBeVisible()
      await page.waitForTimeout(2_000)
      await stop.click()
      const stars = page.getByTestId('repeat-stars')
      await expect(stars).toBeVisible()
      await expect(stars.getByRole('img')).toHaveAttribute('aria-label', /^[1-5] von 5 Sternen$/)
      recorded = true
      await next.click()
      continue
    }
    if (kind === 'meaning') {
      await practice.getByRole('list').last().getByRole('button').first().click()
      understood = true
      await next.click()
      continue
    }
    if (kind === 'said') {
      await said.click()
      await practice.getByRole('button', { name: /Später wieder/ }).click()
      continue
    }
    await next.click()
  }
  expect(recorded).toBe(true)
  expect(understood).toBe(true)
  await expect(page.getByRole('heading', { name: 'Heute geschafft' })).toBeVisible()
}
