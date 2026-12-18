// @rstest-environment happy-dom
// @rstest-environment-options {"url":"about:blank"}
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { useRepeatTake } from './use-repeat-take'

class FakeRecorder {
  static last: FakeRecorder | null = null
  state = 'inactive'
  mimeType = 'audio/webm'
  stream = { getTracks: () => [{ stop: rs.fn() }] }
  private listeners = new Map<string, Array<() => void>>()

  constructor() {
    FakeRecorder.last = this
  }

  addEventListener(type: string, listener: () => void): void {
    const list = this.listeners.get(type) ?? []
    list.push(listener)
    this.listeners.set(type, list)
  }

  start(): void {
    this.state = 'recording'
  }

  stop = rs.fn(() => {
    if (this.state === 'inactive') return
    this.state = 'inactive'
    for (const listener of this.listeners.get('stop') ?? []) listener()
  })
}

function Harness({ clearOnHide, resetKey }: { clearOnHide?: boolean; resetKey?: string }) {
  const take = useRepeatTake({ clearOnHide, resetKey })
  return (
    <div>
      <span data-testid="state">{take.state}</span>
      <span data-testid="url">{take.take?.url ?? ''}</span>
      <button type="button" onClick={() => void take.start()}>
        start
      </button>
      <button type="button" onClick={() => take.reset()}>
        reset
      </button>
      <button type="button" onClick={() => void take.playBack()}>
        play
      </button>
    </div>
  )
}

function installMicrophone(): void {
  FakeRecorder.last = null
  rs.stubGlobal('MediaRecorder', FakeRecorder)
  rs.stubGlobal(
    'AudioContext',
    class {
      decodeAudioData = rs.fn(async () => ({
        numberOfChannels: 1,
        length: 16,
        sampleRate: 16000,
        getChannelData: () => new Float32Array(16),
      }))
      close = rs.fn(async () => undefined)
    },
  )
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: rs.fn(async () => ({ getTracks: () => [{ stop: rs.fn() }] })) },
  })
}

afterEach(() => {
  cleanup()
  rs.useRealTimers()
  rs.unstubAllGlobals()
  rs.restoreAllMocks()
})

describe('useRepeatTake', () => {
  it('reports denied when the microphone permission fails', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: rs.fn(async () => {
          throw new Error('denied')
        }),
      },
    })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('denied'))
  })

  it('reports unsupported when the browser has no microphone', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('unsupported'))
  })

  it('stops the take after 15 seconds', async () => {
    rs.useFakeTimers()
    installMicrophone()
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(screen.getByTestId('state').textContent).toBe('recording')
    await rs.advanceTimersByTimeAsync(14_999)
    expect(FakeRecorder.last?.stop).not.toHaveBeenCalled()
    await rs.advanceTimersByTimeAsync(1)
    expect(FakeRecorder.last?.stop).toHaveBeenCalledOnce()
  })

  it('revokes the object URL on reset', async () => {
    installMicrophone()
    const revoke = rs.fn()
    rs.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    rs.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke)
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('recording'))
    FakeRecorder.last?.stop()
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('blob:take'))
    fireEvent.click(screen.getByRole('button', { name: 'reset' }))
    expect(revoke).toHaveBeenCalledWith('blob:take')
    expect(screen.getByTestId('url').textContent).toBe('')
    expect(screen.getByTestId('state').textContent).toBe('idle')
  })

  async function finishTake(): Promise<void> {
    fireEvent.click(screen.getByRole('button', { name: 'start' }))
    await waitFor(() => expect(screen.getByTestId('state').textContent).toBe('recording'))
    FakeRecorder.last?.stop()
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe('blob:take'))
  }

  it('keeps a finished take playable when the tab hides', async () => {
    installMicrophone()
    const revoke = rs.fn()
    rs.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    rs.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke)
    render(<Harness />)
    await finishTake()
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(revoke).not.toHaveBeenCalled()
    expect(screen.getByTestId('url').textContent).toBe('blob:take')
    const play = rs.fn(async () => undefined)
    rs.stubGlobal('Audio', class {
      play = play
      pause(): void {}
    })
    fireEvent.click(screen.getByRole('button', { name: 'play' }))
    await waitFor(() => expect(play).toHaveBeenCalled())
  })

  it('drops a finished take when practice hides the tab', async () => {
    installMicrophone()
    const revoke = rs.fn()
    rs.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    rs.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke)
    render(<Harness clearOnHide />)
    await finishTake()
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
    await waitFor(() => expect(screen.getByTestId('url').textContent).toBe(''))
    expect(revoke).toHaveBeenCalledWith('blob:take')
  })

  it('revokes the object URL when the hook unmounts', async () => {
    installMicrophone()
    const revoke = rs.fn()
    rs.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    rs.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke)
    const view = render(<Harness />)
    await finishTake()
    view.unmount()
    expect(revoke).toHaveBeenCalledWith('blob:take')
  })

  it('revokes the object URL when the phrase changes', async () => {
    installMicrophone()
    const revoke = rs.fn()
    rs.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    rs.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke)
    const view = render(<Harness resetKey="a" />)
    await finishTake()
    view.rerender(<Harness resetKey="b" />)
    await waitFor(() => expect(revoke).toHaveBeenCalledWith('blob:take'))
    expect(screen.getByTestId('url').textContent).toBe('')
  })

  it('swallows a failed playback of the take', async () => {
    installMicrophone()
    rs.spyOn(URL, 'createObjectURL').mockReturnValue('blob:take')
    rs.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const play = rs.fn(async () => {
      throw new Error('revoked')
    })
    rs.stubGlobal('Audio', class {
      play = play
      pause(): void {}
    })
    render(<Harness />)
    await finishTake()
    fireEvent.click(screen.getByRole('button', { name: 'play' }))
    await waitFor(() => expect(play).toHaveBeenCalled())
    expect(screen.getByTestId('url').textContent).toBe('blob:take')
  })
})
