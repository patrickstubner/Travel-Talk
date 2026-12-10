import { useCallback, useEffect, useRef, useState } from 'react'
import { stopClip } from '../audio/player'
import { startMicrophone } from '../audio/recorder'
import { stopSlices } from '../audio/slice'

export type RepeatTakeState = 'idle' | 'starting' | 'recording' | 'done' | 'denied' | 'unsupported'

export type RepeatTake = {
  url: string
  samples: Float32Array | null
  sampleRate: number
}

export type RepeatTakeApi = {
  state: RepeatTakeState
  start(): Promise<void>
  stop(): void
  take: RepeatTake | null
  /** Drops the take and revokes its object URL. */
  reset(): void
  playBack(): Promise<void>
}

type RepeatTakeOptions = {
  /** Phrase changes this when the sentence changes, which drops the take. */
  resetKey?: string
  /**
   * Practice drops the take when the tab hides and revokes its object URL.
   * Phrase only stops the open microphone. A finished take stays playable.
   */
  clearOnHide?: boolean
}

function stopElement(audio: HTMLAudioElement | null): void {
  if (!audio) return
  audio.pause()
  try {
    audio.currentTime = 0
  } catch {
    // The element cannot seek until it has data. Pause already keeps it out of the take.
  }
}

/**
 * One microphone take. The microphone starts only from `start`, which the record button calls.
 * The object URL and the samples stay in memory. There is no upload.
 * `startMicrophone` stops the take at 15 seconds.
 */
export function useRepeatTake(options?: RepeatTakeOptions): RepeatTakeApi {
  const clearOnHide = options?.clearOnHide === true
  const resetKey = options?.resetKey
  const [state, setState] = useState<RepeatTakeState>('idle')
  const [take, setTake] = useState<RepeatTake | null>(null)
  const sessionRef = useRef<{ release: (url: string | null) => void; stop: () => void } | null>(null)
  const urlRef = useRef<string | null>(null)
  const mineRef = useRef<HTMLAudioElement | null>(null)
  const tokenRef = useRef(0)
  const aliveRef = useRef(true)
  const clearOnHideRef = useRef(clearOnHide)
  clearOnHideRef.current = clearOnHide

  const reset = useCallback(() => {
    tokenRef.current += 1
    sessionRef.current?.release(null)
    sessionRef.current = null
    const url = urlRef.current
    urlRef.current = null
    if (url) URL.revokeObjectURL(url)
    stopElement(mineRef.current)
    mineRef.current = null
    setTake(null)
    setState('idle')
  }, [])

  const abandon = useCallback(() => {
    tokenRef.current += 1
    const url = urlRef.current
    const drop = clearOnHideRef.current
    // Stop the microphone without revoking a take the page is still showing.
    sessionRef.current?.release(null)
    sessionRef.current = null
    if (drop) {
      if (url) URL.revokeObjectURL(url)
      urlRef.current = null
      setTake(null)
    }
    stopElement(mineRef.current)
    setState((current) => (current === 'recording' || current === 'starting' ? 'idle' : current))
  }, [])

  const handlers = useRef({ reset, abandon })
  handlers.current.reset = reset
  handlers.current.abandon = abandon

  useEffect(() => {
    aliveRef.current = true
    const api = handlers.current
    function onHidden(): void {
      if (document.visibilityState === 'hidden') api.abandon()
    }
    function onPageHide(): void {
      api.abandon()
    }
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      aliveRef.current = false
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', onPageHide)
      api.reset()
    }
  }, [resetKey])

  function stopMine(): void {
    stopElement(mineRef.current)
  }

  async function start(): Promise<void> {
    stopClip()
    stopSlices()
    stopMine()
    setState('starting')
    const token = tokenRef.current + 1
    tokenRef.current = token
    try {
      const next = await startMicrophone((taken) => {
        if (!aliveRef.current || token !== tokenRef.current) {
          if (taken.url) URL.revokeObjectURL(taken.url)
          return
        }
        if (urlRef.current && urlRef.current !== taken.url) URL.revokeObjectURL(urlRef.current)
        urlRef.current = taken.url
        setTake({ url: taken.url, samples: taken.samples, sampleRate: taken.sampleRate })
        setState('done')
      })
      if (!aliveRef.current || token !== tokenRef.current) {
        next?.release(null)
        return
      }
      if (!next) {
        setState('unsupported')
        return
      }
      sessionRef.current?.release(null)
      sessionRef.current = { release: (url) => next.release(url), stop: () => next.recorder.stop() }
      setState('recording')
    } catch {
      if (aliveRef.current && token === tokenRef.current) setState('denied')
    }
  }

  function stop(): void {
    sessionRef.current?.stop()
  }

  async function playBack(): Promise<void> {
    const url = take?.url
    if (!url) return
    stopMine()
    const audio = new Audio(url)
    mineRef.current = audio
    try {
      await audio.play()
    } catch {
      // A revoked URL or a blocked play stays on the device. The button remains.
    }
  }

  return { state, start, stop, take, reset, playBack }
}
