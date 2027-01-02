import { useCallback, useEffect, useRef, useState } from 'react'
import type { Concept } from '../../content/phrase'
import { splitWords } from '../../content/gloss'
import { resolvePlayback } from '../content/resolve'
import { alignmentFitsDuration, alignmentScale, currentWordIndex, loadAlignment, type WordTime } from '../audio/align'
import { playClip, stopClip } from '../audio/player'
import { deviceListenVoice } from '../domain/lang-options'
import { speakWithDeviceVoice, stopDeviceVoice } from '../audio/device-voices'
import { stopSlices } from '../audio/slice'
import { effectiveSpeed, tempoFile, type SpeedStep } from '../audio/speed'
import { spokenFile } from '../audio/voices'
import { useCards } from '../app/providers'
import { useSettings } from '../app/use-copy'
import { directionId } from '../domain/direction'
import { sourceLang } from '../domain/languages'
import { cardIdFor } from '../srs/session'
import { prefsFromSettings, type StoredCard } from '../storage/types'
import { regionFromSettings } from '../storage/types'

export type PlaybackClip = {
  file: string
  speech: string
  lang: string
}

export type PhrasePlayOptions = {
  /** Play the resolved line at this step instead of the effective speed. */
  speed?: SpeedStep
  /**
   * Accepted so the signature matches the plan.
   * The generated clips have no start offset, so playback still starts at the beginning.
   */
  from?: number
  /** A file that is already the tempo file. Practice uses this for words and for a chosen step. */
  file?: string
  speech?: string
  lang?: string
  /** Fourth argument of `playClip`. Defaults to the step of `file`, or to the effective speed. */
  rate?: SpeedStep
}

export type PhrasePlaybackApi = {
  status: 'idle' | 'loading' | 'playing' | 'missing' | 'error'
  /** True only while this hook's clip is the one the button calls «Läuft». */
  playing: boolean
  play(opts?: PhrasePlayOptions): Promise<void>
  stop(): void
  /**
   * Drops a late stop callback without stopping the element.
   * Practice uses this when a step effect cleans up and the next step starts the next clip.
   */
  forget(): void
  /** Stops the element and ignores its stop callback. Does not clear the button state. */
  halt(): void
  /** Clears the button and the offline note without stopping a clip that the next step replaces. */
  yield(): void
  speed: SpeedStep
  words: string[]
  times: WordTime[] | null
  activeWord: number | null
  duration: number | null
  offline: boolean
  seconds: number | null
  /** Tempo file for the current speed, or the explicit clip. Empty when the line is missing. */
  file: string
}

type PlaybackOptions = {
  card?: StoredCard
  variant?: string
  /** When set, this file is what idle karaoke and `play()` use. The resolved line is not loaded as well. */
  clip?: PlaybackClip | null
  followWords?: boolean
}

export function usePhrasePlayback(concept: Concept | undefined, opts?: PlaybackOptions): PhrasePlaybackApi {
  const cards = useCards()
  const settings = useSettings()
  const app = settings.appLang
  const target = settings.targetLang
  const direction = app && target ? directionId(sourceLang(app), target) : null
  const stored =
    opts?.card ??
    (direction && concept ? cards.find((card) => card.cardId === cardIdFor(direction, concept.id)) : undefined)
  const speed = effectiveSpeed(settings.speed, stored)
  const tags = target ? prefsFromSettings(target, settings) : []
  const variantTags = opts?.variant ? [...tags, opts.variant] : tags
  const resolved = concept && target ? resolvePlayback(concept, target, regionFromSettings(settings, target), variantTags) : undefined
  const spoken = resolved && target ? spokenFile(settings, target, resolved.file) : ''
  const resolvedFile = spoken ? tempoFile(spoken, speed) : ''
  const clip = opts?.clip
  const idleFile = clip?.file ?? resolvedFile
  const idleSpeech = clip?.speech ?? resolved?.speech ?? ''
  const followWords = opts?.followWords ?? settings.highlightWords !== false
  const [playing, setPlaying] = useState(false)
  const [seconds, setSeconds] = useState<number | null>(null)
  const [rawTimes, setRawTimes] = useState<WordTime[] | null>(null)
  const [duration, setDuration] = useState<number | null>(null)
  const [offline, setOffline] = useState(false)
  const [failed, setFailed] = useState(false)
  const [aligning, setAligning] = useState(false)
  const lockedRef = useRef('')
  const tokenRef = useRef(0)
  const aliveRef = useRef(true)
  const latest = useRef({ file: idleFile, speech: idleSpeech, lang: clip?.lang ?? target ?? 'de', rate: speed })
  latest.current = { file: idleFile, speech: idleSpeech, lang: clip?.lang ?? target ?? 'de', rate: speed }
  const timingFile = playing && lockedRef.current ? lockedRef.current : idleFile

  const forget = useCallback(() => {
    tokenRef.current += 1
  }, [])

  const halt = useCallback(() => {
    tokenRef.current += 1
    stopClip()
    stopDeviceVoice()
  }, [])

  const stop = useCallback(() => {
    tokenRef.current += 1
    lockedRef.current = ''
    stopClip()
    stopDeviceVoice()
    setPlaying(false)
    setSeconds(null)
    setOffline(false)
  }, [])

  const yieldPlayback = useCallback(() => {
    tokenRef.current += 1
    lockedRef.current = ''
    setPlaying(false)
    setSeconds(null)
    setOffline(false)
  }, [])

  const play = useCallback(async (playOpts?: PhrasePlayOptions) => {
    const token = ++tokenRef.current
    const current = latest.current
    const file = playOpts?.file ?? current.file
    const speech = playOpts?.speech ?? current.speech
    const lang = playOpts?.lang ?? current.lang
    const rate = playOpts?.rate ?? playOpts?.speed ?? (playOpts?.file ? 1 : current.rate)
    stopDeviceVoice()
    const deviceVoice = lang === 'de' && !/(^|\/)w\./.test(file) ? deviceListenVoice(settings.langOptions) : ''
    if (deviceVoice && speech) {
      stopClip()
      lockedRef.current = file
      setFailed(false)
      setPlaying(true)
      setSeconds(null)
      setDuration(null)
      setOffline(false)
      const spoken = await speakWithDeviceVoice(speech, deviceVoice, file.endsWith('.r70.m4a') ? 0.7 : file.endsWith('.r85.m4a') ? 0.85 : rate, () => {
        if (!aliveRef.current || token !== tokenRef.current) return
        lockedRef.current = ''
        setPlaying(false)
        setSeconds(null)
      })
      if (spoken !== 'missing') {
        if (aliveRef.current && token === tokenRef.current && spoken === 'stopped') {
          lockedRef.current = ''
          setPlaying(false)
        }
        return
      }
      // The stored device voice is not on this device: play the bundled clip.
    }
    if (!file) {
      setFailed(true)
      setPlaying(false)
      return
    }
    lockedRef.current = file
    setFailed(false)
    setPlaying(true)
    setSeconds(0)
    setDuration(null)
    setOffline(false)
    const release = (): void => {
      if (!aliveRef.current || token !== tokenRef.current) return
      lockedRef.current = ''
      setPlaying(false)
      setSeconds(null)
    }
    try {
      const result = await playClip(
        file,
        speech,
        lang,
        rate,
        release,
        (time) => {
          if (aliveRef.current && token === tokenRef.current) setSeconds(time)
        },
        (next) => {
          if (aliveRef.current && token === tokenRef.current) setDuration(next)
        },
        release,
      )
      if (!aliveRef.current || token !== tokenRef.current) return
      if (result === 'offline') {
        lockedRef.current = ''
        setPlaying(false)
        setSeconds(null)
        setOffline(true)
      }
    } catch {
      if (!aliveRef.current || token !== tokenRef.current) return
      lockedRef.current = ''
      setPlaying(false)
      setSeconds(null)
      setFailed(true)
    }
  }, [settings.langOptions])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      tokenRef.current += 1
      lockedRef.current = ''
      stopClip()
      stopDeviceVoice()
      stopSlices()
    }
  }, [])

  useEffect(() => {
    if (!followWords || !timingFile || !idleSpeech) {
      setRawTimes(null)
      setAligning(false)
      return
    }
    let live = true
    setAligning(true)
    void loadAlignment(timingFile, idleSpeech, target ?? undefined).then((value) => {
      if (!live) return
      setRawTimes(value)
      setAligning(false)
    })
    return () => {
      live = false
    }
  }, [followWords, idleSpeech, target, timingFile])

  const times =
    rawTimes && (duration == null || alignmentFitsDuration(rawTimes, duration, alignmentScale(timingFile))) ? rawTimes : null
  const words = idleSpeech ? splitWords(idleSpeech, target ?? undefined) : []
  let status: PhrasePlaybackApi['status'] = 'idle'
  if (failed) status = 'error'
  else if (playing) status = 'playing'
  else if (aligning && !rawTimes) status = 'loading'
  else if (concept && !clip && !resolved) status = 'missing'

  return {
    status,
    playing,
    play,
    stop,
    forget,
    halt,
    yield: yieldPlayback,
    speed,
    words,
    times,
    activeWord: currentWordIndex(times, playing ? seconds : null),
    duration,
    offline,
    seconds,
    file: idleFile,
  }
}
