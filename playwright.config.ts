import { defineConfig, devices } from '@playwright/test'
import { deMicWav } from './e2e/fake-mic'
import { micArgs } from './e2e/mic-args'

const phone = { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, deviceScaleFactor: 1 }

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4173/Travel-Talk/',
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 1,
    permissions: ['microphone'],
    // Layout and journey specs replace AAC with wav. A service worker would keep serving the m4a.
    serviceWorkers: 'block',
  },
  webServer: {
    command: 'pnpm exec rsbuild preview --port 4173 --host 127.0.0.1',
    url: 'http://127.0.0.1:4173/Travel-Talk/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'journeys',
      testDir: 'e2e/journeys',
      testIgnore: '**/j6-*.spec.ts',
      use: { ...phone, serviceWorkers: 'block', launchOptions: { args: micArgs(deMicWav) } },
    },
    {
      name: 'layout',
      testIgnore: ['**/journeys/**', '**/vosk-worker-csp-844x390.spec.ts'],
      use: { ...phone, serviceWorkers: 'block' },
    },
    {
      name: 'offline',
      testMatch: ['**/journeys/j6-*.spec.ts', '**/vosk-worker-csp-844x390.spec.ts'],
      use: { ...phone, serviceWorkers: 'allow', launchOptions: { args: micArgs(deMicWav) } },
    },
  ],
})
