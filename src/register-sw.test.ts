// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { publicUrl } from './public-url'

afterEach(() => {
  rs.unstubAllEnvs()
  rs.restoreAllMocks()
  rs.resetModules()
})

async function loadStarter(): Promise<typeof import('./register-sw')> {
  rs.resetModules()
  return import('./register-sw')
}

function setServiceWorker(value: { register: ReturnType<typeof rs.fn> } | undefined): void {
  if (value) {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value })
    return
  }
  Reflect.deleteProperty(navigator, 'serviceWorker')
}

describe('startServiceWorker', () => {
  it('does not register outside production', async () => {
    rs.stubEnv('PROD', 'false')
    const register = rs.fn()
    setServiceWorker({ register })
    const { startServiceWorker } = await loadStarter()
    startServiceWorker()
    expect(register).not.toHaveBeenCalled()
  })

  it('does nothing when the browser has no service worker', async () => {
    rs.stubEnv('PROD', 'true')
    setServiceWorker(undefined)
    const { startServiceWorker } = await loadStarter()
    expect(() => startServiceWorker()).not.toThrow()
  })

  it('registers the built worker at the app scope in production', async () => {
    rs.stubEnv('PROD', 'true')
    const register = rs.fn(async () => undefined)
    setServiceWorker({ register })
    const { startServiceWorker } = await loadStarter()
    startServiceWorker()
    expect(register).toHaveBeenCalledWith(publicUrl('sw.js'), { scope: publicUrl('') })
  })

  it('logs a registration failure and does not throw', async () => {
    rs.stubEnv('PROD', 'true')
    const failure = new Error('register failed')
    const register = rs.fn(async () => {
      throw failure
    })
    setServiceWorker({ register })
    const logged = rs.spyOn(console, 'error').mockImplementation(() => undefined)
    const { startServiceWorker } = await loadStarter()
    expect(() => startServiceWorker()).not.toThrow()
    await rs.waitFor(() => expect(logged).toHaveBeenCalledWith(failure))
  })
})
