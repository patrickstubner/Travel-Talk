import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { deMicWav } from '../fake-mic'

/**
 * Playwright's Chromium build does not always decode the shipped AAC clips.
 * The sentence wav from global setup stands in, so play() can reach `playing`.
 */
export async function serveClipWav(page: Page): Promise<void> {
  const body = Buffer.from(readFileSync(deMicWav))
  await page.route('**/*.m4a', async (route) => {
    await route.fulfill({ status: 200, contentType: 'audio/wav', body })
  })
}

/** Marks documentElement when the next clip fires `playing` or `ended`. */
export async function armAudioPlayback(page: Page): Promise<void> {
  await page.evaluate(() => {
    const root = document.documentElement
    delete root.dataset.audioPlayed
    const proto = HTMLAudioElement.prototype as HTMLAudioElement & { __ttAudioArmed?: boolean }
    if (proto.__ttAudioArmed) return
    const play = proto.play
    proto.play = function armed(this: HTMLAudioElement, ...args: Parameters<HTMLMediaElement['play']>) {
      const mark = (): void => {
        document.documentElement.dataset.audioPlayed = 'yes'
      }
      this.addEventListener('playing', mark)
      this.addEventListener('ended', mark)
      return play.apply(this, args)
    }
    proto.__ttAudioArmed = true
  })
}

export async function expectAudioPlayed(page: Page): Promise<void> {
  await page.waitForFunction(() => document.documentElement.dataset.audioPlayed === 'yes')
}
