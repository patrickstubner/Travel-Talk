import { afterEach, describe, expect, it, rs } from '@rstest/core'
import { clearManifestCache, playClip, stopClip } from './player'

class FakeAudio {
  playbackRate = 1
  constructor(public src: string) {}
  pause(): void {}
  play(): Promise<void> {
    return Promise.resolve()
  }
}

afterEach(() => {
  rs.unstubAllGlobals()
})

describe('playClip', () => {
  it('keeps playbackRate at 1 when the file is already slowed', async () => {
    const created: FakeAudio[] = []
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        constructor(src: string) {
          super(src)
          created.push(this)
        }
      },
    )
    rs.stubGlobal(
      'fetch',
      rs.fn(async () => ({
        ok: true,
        json: async () => ['vi/emergency.help__any__base.r70.m4a'],
      })),
    )
    const result = await playClip('vi/emergency.help__any__base.r70.m4a', 'Giúp tôi với', 'vi', 0.7)
    expect(result).toBe('file')
    expect(created[0]?.src).toContain('emergency.help__any__base.r70.m4a')
    expect(created[0]?.playbackRate).toBe(1)
  })

  it('stays quiet offline when the file is not cached and does not use a browser voice', async () => {
    const created: FakeAudio[] = []
    const speak = rs.fn()
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        constructor(src: string) {
          super(src)
          created.push(this)
        }
      },
    )
    rs.stubGlobal('speechSynthesis', { speak, cancel: rs.fn() })
    rs.stubGlobal('navigator', { onLine: false })
    rs.stubGlobal('caches', {
      keys: async () => [],
      open: async () => ({ match: async () => undefined }),
    })
    rs.stubGlobal(
      'fetch',
      rs.fn(async () => ({
        ok: true,
        json: async () => ['vi/emergency.help__any__base.r70.m4a'],
      })),
    )
    const result = await playClip('vi/emergency.help__any__base.r70.m4a', 'Giúp tôi với', 'vi', 0.7)
    expect(result).toBe('offline')
    expect(created).toHaveLength(0)
    expect(speak).not.toHaveBeenCalled()
  })

  it('moves the highlight from requestAnimationFrame', async () => {
    clearManifestCache()
    let tick: FrameRequestCallback | undefined
    rs.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      tick = callback
      return 7
    })
    rs.stubGlobal('cancelAnimationFrame', rs.fn())
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        currentTime = 0.4
        paused = false
        ended = false
      },
    )
    rs.stubGlobal(
      'fetch',
      rs.fn(async () => ({
        ok: true,
        json: async () => ['vi/emergency.help__any__base.m4a'],
      })),
    )
    const onTime = rs.fn()
    const result = await playClip('vi/emergency.help__any__base.m4a', 'Hilfe', 'vi', 1, undefined, onTime)
    expect(result).toBe('file')
    tick?.(0)
    expect(onTime).toHaveBeenCalledWith(0.4)
  })

  it('does not start audio after stopClip', async () => {
    clearManifestCache()
    const created: FakeAudio[] = []
    let release: (value: { ok: boolean; json: () => Promise<string[]> }) => void = () => undefined
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        constructor(src: string) {
          super(src)
          created.push(this)
        }
      },
    )
    rs.stubGlobal(
      'fetch',
      rs.fn(
        () =>
          new Promise((resolve) => {
            release = resolve
          }),
      ),
    )
    const pending = playClip('vi/emergency.help__any__base.r70.m4a', 'Hilfe', 'vi', 0.7)
    stopClip()
    release({ ok: true, json: async () => ['vi/emergency.help__any__base.r70.m4a'] })
    await expect(pending).resolves.toBe('file')
    expect(created).toHaveLength(0)
  })

  it('pauses again when stopClip wins while play() is still starting', async () => {
    clearManifestCache()
    const created: Array<FakeAudio & { pauses: number; paused: boolean }> = []
    let releasePlay: () => void = () => undefined
    const frame = rs.fn()
    rs.stubGlobal('requestAnimationFrame', frame)
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        pauses = 0
        paused = true
        constructor(src: string) {
          super(src)
          created.push(this)
        }
        override pause(): void {
          this.paused = true
          this.pauses += 1
        }
        override play(): Promise<void> {
          return new Promise((resolve) => {
            releasePlay = () => {
              this.paused = false
              resolve()
            }
          })
        }
      },
    )
    rs.stubGlobal(
      'fetch',
      rs.fn(async () => ({
        ok: true,
        json: async () => ['vi/emergency.help__any__base.m4a'],
      })),
    )
    const onEnd = rs.fn()
    const onTime = rs.fn()
    const pending = playClip('vi/emergency.help__any__base.m4a', 'Hilfe', 'vi', 1, onEnd, onTime)
    for (let step = 0; step < 12 && created.length === 0; step += 1) await Promise.resolve()
    expect(created).toHaveLength(1)
    stopClip()
    releasePlay()
    await expect(pending).resolves.toBe('file')
    expect(created[0]?.pauses).toBe(2)
    expect(created[0]?.paused).toBe(true)
    expect(onEnd).not.toHaveBeenCalled()
    expect(onTime).not.toHaveBeenCalled()
    expect(frame).not.toHaveBeenCalled()
  })

  it('ends the clip on error, pause, or a newer playback', async () => {
    clearManifestCache()
    const created: Array<FakeAudio & { onerror: (() => void) | null; onpause: (() => void) | null }> = []
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        onerror: (() => void) | null = null
        onpause: (() => void) | null = null
        constructor(src: string) {
          super(src)
          created.push(this)
        }
        override pause(): void {
          this.onpause?.()
        }
      },
    )
    rs.stubGlobal(
      'fetch',
      rs.fn(async () => ({
        ok: true,
        json: async () => ['vi/emergency.help__any__base.m4a', 'vi/emergency.help__any__base.r70.m4a'],
      })),
    )
    const onEnd = rs.fn()
    const onStop = rs.fn()
    await playClip('vi/emergency.help__any__base.m4a', 'Hilfe', 'vi', 1, onEnd, undefined, undefined, onStop)
    created[0]?.onerror?.()
    expect(onStop).toHaveBeenCalledOnce()
    expect(onEnd).toHaveBeenCalledOnce()

    clearManifestCache()
    onStop.mockClear()
    onEnd.mockClear()
    created.length = 0
    await playClip('vi/emergency.help__any__base.m4a', 'Hilfe', 'vi', 1, onEnd, undefined, undefined, onStop)
    await playClip('vi/emergency.help__any__base.r70.m4a', 'Hilfe', 'vi', 0.7)
    expect(onStop).toHaveBeenCalled()
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('resets through the end and stop signals when a cached play() is refused', async () => {
    clearManifestCache()
    const created: Array<FakeAudio & { onerror: (() => void) | null }> = []
    rs.stubGlobal(
      'Audio',
      class extends FakeAudio {
        onerror: (() => void) | null = null
        constructor(src: string) {
          super(src)
          created.push(this)
        }
        override play(): Promise<void> {
          return Promise.reject(new DOMException('not allowed', 'NotAllowedError'))
        }
      },
    )
    rs.stubGlobal('caches', {
      keys: async () => ['travel-talk-audio'],
      open: async () => ({ match: async () => new Response('audio') }),
    })
    rs.stubGlobal(
      'fetch',
      rs.fn(async () => ({
        ok: true,
        json: async () => ['vi/emergency.help__any__base.m4a'],
      })),
    )
    const onEnd = rs.fn()
    const onStop = rs.fn()
    const result = await playClip('vi/emergency.help__any__base.m4a', 'Hilfe', 'vi', 1, onEnd, undefined, undefined, onStop)
    expect(result).toBe('file')
    expect(created).toHaveLength(1)
    expect(onStop).toHaveBeenCalledOnce()
    expect(onEnd).toHaveBeenCalledOnce()

    clearManifestCache()
    onEnd.mockClear()
    created.length = 0
    const onlyEnd = await playClip('vi/emergency.help__any__base.m4a', 'Hilfe', 'vi', 1, onEnd)
    expect(onlyEnd).toBe('file')
    expect(onEnd).toHaveBeenCalledOnce()
  })
})
