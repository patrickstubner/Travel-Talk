import { createContext, useContext, useMemo, useRef, type ReactNode } from 'react'
import type { Settings } from '../domain/settings'

export type ProfileAudioEvent =
  | { type: 'stop' }
  | { type: 'removed'; removed: Settings; rest: readonly { id: string; settings: Settings }[] }

type AudioBus = {
  subscribe: (listener: (event: ProfileAudioEvent) => void) => () => void
  emit: (event: ProfileAudioEvent) => void
}

const AudioBusContext = createContext<AudioBus | null>(null)

export function AudioBusProvider({ children }: { children: ReactNode }) {
  const listeners = useRef(new Set<(event: ProfileAudioEvent) => void>())
  const bus = useMemo<AudioBus>(
    () => ({
      subscribe(listener) {
        listeners.current.add(listener)
        return () => listeners.current.delete(listener)
      },
      emit(event) {
        for (const listener of listeners.current) listener(event)
      },
    }),
    [],
  )
  return <AudioBusContext.Provider value={bus}>{children}</AudioBusContext.Provider>
}

export function useAudioBus(): AudioBus {
  const bus = useContext(AudioBusContext)
  if (!bus) throw new Error('AUDIO_BUS')
  return bus
}
