import { rs } from '@rstest/core'

export type AudioFake = {
  /** Files passed to play, in order. A failed play is not recorded. */
  played: string[]
  /** How often playback was stopped. */
  readonly stopped: number
  /** The next play reports offline and is not recorded. */
  failNext: () => void
  playClip: (file: string, ...rest: unknown[]) => Promise<'file' | 'offline'>
  stopClip: () => void
  decodeContourFile: () => Promise<null>
  loadManifest: () => Promise<Set<string>>
  clearManifestCache: () => void
}

type SharedAudio = AudioFake & { reset: () => void }

/**
 * One fake for the test file. `rs.mock` has to live in the test file; point it at
 * {@link audioPlayerMock}. AppProvider does not take an audio port yet (R3).
 */
const shared: SharedAudio = rs.hoisted(() => {
  const played: string[] = []
  let stopped = 0
  let fail = false
  const playClip = rs.fn(async (file: string) => {
    if (fail) {
      fail = false
      return 'offline' as const
    }
    played.push(file)
    return 'file' as const
  })
  const stopClip = rs.fn(() => {
    stopped += 1
  })
  const decodeContourFile = rs.fn(async () => null)
  const loadManifest = rs.fn(async () => new Set<string>())
  const clearManifestCache = rs.fn()
  const api: SharedAudio = {
    played,
    get stopped() {
      return stopped
    },
    failNext() {
      fail = true
    },
    playClip,
    stopClip,
    decodeContourFile,
    loadManifest,
    clearManifestCache,
    reset() {
      played.length = 0
      stopped = 0
      fail = false
      playClip.mockClear()
      stopClip.mockClear()
      decodeContourFile.mockClear()
      loadManifest.mockClear()
      clearManifestCache.mockClear()
    },
  }
  return api
})

export function fakeAudio(): AudioFake {
  shared.reset()
  return shared
}

/** Module shape for `rs.mock('../audio/player', () => audioPlayerMock())`. */
export function audioPlayerMock(): Pick<AudioFake, 'playClip' | 'stopClip' | 'decodeContourFile' | 'loadManifest' | 'clearManifestCache'> {
  return {
    playClip: shared.playClip,
    stopClip: shared.stopClip,
    decodeContourFile: shared.decodeContourFile,
    loadManifest: shared.loadManifest,
    clearManifestCache: shared.clearManifestCache,
  }
}
