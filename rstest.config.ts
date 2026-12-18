import { pluginReact } from '@rsbuild/plugin-react'
import { defineConfig } from '@rstest/core'

/**
 * Unit tests. DOM files opt in with `@rstest-environment happy-dom`.
 * `MODE` stays `test` so speech setup does not fetch a model.
 * `BASE_URL` stays `/`, matching the previous runner. The app build still uses `/Travel-Talk/`.
 */
export default defineConfig({
  plugins: [pluginReact()],
  testEnvironment: 'node',
  setupFiles: ['src/test-setup.ts'],
  include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'content/**/*.test.ts'],
  exclude: ['**/node_modules/**', '**/dist/**', 'src/pitch/clips.test.ts'],
  env: {
    MODE: 'test',
    BASE_URL: '/',
  },
})
