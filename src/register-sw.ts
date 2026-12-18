import { publicUrl } from './public-url'

/**
 * Rsbuild replaces this with a boolean. The test runner maps `import.meta.env` onto
 * `process.env`, which can only hold the string `"true"`.
 */
function productionBuild(): boolean {
  const flag: unknown = import.meta.env.PROD
  return flag === true || flag === 'true'
}

export function startServiceWorker(): void {
  if (!productionBuild() || !('serviceWorker' in navigator)) return
  void navigator.serviceWorker.register(publicUrl('sw.js'), { scope: publicUrl('') }).catch((error: unknown) => {
    console.error(error)
  })
}
