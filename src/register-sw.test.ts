// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicUrl } from './public-url'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

async function loadStarter(): Promise<typeof import('./register-sw')> {
  vi.resetModules()
  return import('./register-sw')
}

function setServiceWorker(value: { register: ReturnType<typeof vi.fn> } | undefined): void {
  if (value) {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value })
    return
  }
  Reflect.deleteProperty(navigator, 'serviceWorker')
}

describe('startServiceWorker', () => {
  it('does not register outside production', async () => {
    vi.stubEnv('PROD', false)
    const register = vi.fn()
    setServiceWorker({ register })
    const { startServiceWorker } = await loadStarter()
    startServiceWorker()
    expect(register).not.toHaveBeenCalled()
  })

  it('does nothing when the browser has no service worker', async () => {
    vi.stubEnv('PROD', true)
    setServiceWorker(undefined)
    const { startServiceWorker } = await loadStarter()
    expect(() => startServiceWorker()).not.toThrow()
  })

  it('registers the built worker at the app scope in production', async () => {
    vi.stubEnv('PROD', true)
    const register = vi.fn(async () => undefined)
    setServiceWorker({ register })
    const { startServiceWorker } = await loadStarter()
    startServiceWorker()
    expect(register).toHaveBeenCalledWith(publicUrl('sw.js'), { scope: publicUrl('') })
  })

  it('logs a registration failure and does not throw', async () => {
    vi.stubEnv('PROD', true)
    const failure = new Error('register failed')
    const register = vi.fn(async () => {
      throw failure
    })
    setServiceWorker({ register })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { startServiceWorker } = await loadStarter()
    expect(() => startServiceWorker()).not.toThrow()
    await vi.waitFor(() => expect(logged).toHaveBeenCalledWith(failure))
  })
})
