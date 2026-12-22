import { useEffect, useState } from 'react'
import { alignmentFitsDuration, alignmentScale, loadAlignment, type WordTime } from '../audio/align'
import { decodeContourFile } from '../audio/player'

export type ModelTake = { samples: Float32Array; sampleRate: number }

export type ModelReference = { samples: Float32Array; sampleRate: number; words: WordTime[] | null }

export type ModelClip = {
  model: ModelTake | null
  missing: boolean
  times: WordTime[] | null
  references: ModelReference[]
  pending: boolean
}

const EMPTY: ModelClip = { model: null, missing: false, times: null, references: [], pending: false }

/**
 * Decodes the model clip and the other voices of the same line.
 * Samples stay in memory. Nothing is stored or uploaded.
 */
export function useModelClip(input: { enabled: boolean; file: string; speech: string; lang?: string; referenceFiles: readonly string[] }): ModelClip {
  const { enabled, file, speech, lang, referenceFiles } = input
  const [clip, setClip] = useState<ModelClip>(EMPTY)
  const referenceKey = referenceFiles.join('\n')

  useEffect(() => {
    if (!enabled || !file || !speech) {
      setClip(EMPTY)
      return
    }
    let live = true
    const names = referenceKey ? referenceKey.split('\n') : []
    setClip((current) => ({ ...current, pending: true }))
    void decodeContourFile(file).then(async (decoded) => {
      if (!live) return
      const aligned = await loadAlignment(file, speech, lang)
      if (!live) return
      const length = decoded ? decoded.samples.length / decoded.sampleRate : 0
      const times = decoded && aligned && alignmentFitsDuration(aligned, length, alignmentScale(file)) ? aligned : null
      const loaded = await Promise.all(
        names.map(async (name) => {
          const reference = await decodeContourFile(name)
          if (!reference) return null
          const referenceAligned = await loadAlignment(name, speech, lang)
          const referenceLength = reference.samples.length / reference.sampleRate
          const words = referenceAligned && alignmentFitsDuration(referenceAligned, referenceLength, alignmentScale(name)) ? referenceAligned : null
          return { samples: reference.samples, sampleRate: reference.sampleRate, words }
        }),
      )
      if (!live) return
      setClip({
        model: decoded,
        missing: !decoded,
        times,
        references: loaded.filter((item): item is ModelReference => item != null),
        pending: false,
      })
    })
    return () => {
      live = false
    }
  }, [enabled, file, lang, referenceKey, speech])

  return clip
}
