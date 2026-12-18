import { defineConfig } from '@rstest/core'

/** Shipped-clip regression. Kept out of `pnpm test` so the UI suite stays short. */
export default defineConfig({
  testEnvironment: 'node',
  include: ['src/pitch/clips.test.ts'],
  pool: { maxWorkers: 1 },
  env: {
    MODE: 'test',
    BASE_URL: '/',
  },
})
