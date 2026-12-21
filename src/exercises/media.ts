import type { Concept } from '../../content/phrase'
import { resolvePlayback, voiceFile } from '../content/resolve'
import { spokenFile, spokenWordFile } from '../audio/voices'
import { melodyReferenceVoices } from '../domain/voices'
import { storedLearnTempo, tempoFile, type SpeedStep } from '../domain/speed'
import type { LearnStep } from '../srs/session'
import type { Settings } from '../storage/types'
import { sourceLang, type Lang } from '../domain/languages'
import { regionFromSettings } from '../storage/types'

export function practiceRate(step: LearnStep | undefined, tempo: SpeedStep): SpeedStep {
  return step === 'slow' || step === 'repeat' ? tempo : 1
}

export function phraseMedia(input: {
  concept: Concept
  settings: Settings
  app: Lang
  target: Lang
  step: LearnStep | undefined
  tags: (lang: string) => string[]
  voiceId: string
}) {
  const { concept, settings, app, target, step, tags, voiceId } = input
  const region = regionFromSettings(settings, settings.targetLang ?? 'de')
  const source = resolvePlayback(concept, sourceLang(app), region, tags(sourceLang(app)))
  const targetLine = resolvePlayback(concept, target, region, tags(target))
  const tempo = storedLearnTempo(settings.learnTempo)
  const rate = practiceRate(step, tempo)
  const practiceFile = targetLine ? tempoFile(spokenFile(settings, target, targetLine.file), rate) : ''
  const modelFile = targetLine ? tempoFile(spokenFile(settings, target, targetLine.file), tempo) : ''
  const referenceFiles = targetLine
    ? melodyReferenceVoices(target, voiceId).map((voice) => tempoFile(voiceFile(targetLine.file, voice.id, voice.legacy), tempo))
    : []
  return { source, targetLine, tempo, practiceFile, modelFile, referenceFiles }
}

/** The file and the rate `playClip` receives. A word file keeps rate 1. The tempo is in the file name. */
export function heardFile(
  settings: Settings,
  target: Lang,
  file: string,
  rate: SpeedStep,
  wordSpeed: SpeedStep,
): { played: string; clipRate: SpeedStep } {
  const bare = file.slice(file.lastIndexOf('/') + 1)
  const wordClip = bare.startsWith('w.')
  const resolved = wordClip ? spokenWordFile(settings, target, file) : spokenFile(settings, target, file)
  return { played: tempoFile(resolved, wordClip ? wordSpeed : rate), clipRate: wordClip ? 1 : rate }
}
