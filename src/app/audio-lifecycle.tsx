import { useEffect } from 'react'
import { forgetVoiceIfUnused } from '../audio/offline'
import { stopClip } from '../audio/player'
import { useAudioBus } from './audio-bus'

/**
 * Stops playback when the profile or the learning language changes,
 * and drops a voice nobody else on the device still uses.
 * This is the only module under `src/app` that calls those audio helpers.
 */
export function AudioLifecycle() {
  const bus = useAudioBus()
  useEffect(() => {
    return bus.subscribe((event) => {
      stopClip()
      if (event.type === 'removed') void forgetVoiceIfUnused(event.removed, event.rest)
    })
  }, [bus])
  return null
}
