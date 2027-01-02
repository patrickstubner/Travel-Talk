import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { resolvePlayback, voiceFile } from '../content/resolve'
import { directionId } from '../domain/direction'
import { sourceLang } from '../domain/languages'
import { melodyReferenceVoices } from '../domain/voices'
import { SPEED_STEPS, speedPercent, tempoFile, tempoOfFile } from '../domain/speed'
import { interfaceLang } from '../app/labels'
import { useCards, useCatalog } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { fixedPart, lineContext, pairPart, speedPart, voiceCaption } from '../hooks/explain-parts'
import { useModelClip } from '../hooks/use-model-clip'
import { usePhrasePlayback } from '../hooks/use-phrase-playback'
import { usePlaybackPrefs } from '../hooks/use-playback-prefs'
import { useRepeatTake } from '../hooks/use-repeat-take'
import { RepeatFeedback } from '../components/RepeatFeedback'
import { AutoText, TargetText } from '../components/TargetText'
import { SpeechModelStatus } from '../speech/SpeechModelStatus'
import { KaraokeLine } from '../components/KaraokeLine'
import { LearnCard } from '../components/LearnCard'
import { RichText } from '../components/RichText'
import { linksFor } from '../content/word-links'
import { cardIdFor } from '../srs/session'
import { regionFromSettings } from '../domain/lang-options'
import { uiText } from '../content/ui-text'

export function PhrasePage() {
  const { conceptId = '' } = useParams()
  const catalog = useCatalog()
  const cards = useCards()
  const settings = useSettings()
  const copy = useCopy()
  const prefs = usePlaybackPrefs()
  const app = settings.appLang
  const targetLang = settings.targetLang
  const direction = app && targetLang ? directionId(sourceLang(app), targetLang) : null
  const concept = catalog?.concepts.find((item) => item.id === conceptId)
  const ui = interfaceLang(settings)
  const stored = direction && concept ? cards.find((card) => card.cardId === cardIdFor(direction, concept.id)) : undefined
  const playback = usePhrasePlayback(concept, { card: stored })
  const mic = useRepeatTake({ resetKey: conceptId })
  const recording = mic.state === 'recording'
  const micStarting = mic.state === 'starting'
  const micError = mic.state === 'denied' || mic.state === 'unsupported'
  const mineUrl = mic.take?.url ?? null
  const userAudio = mic.take?.samples && mic.take.sampleRate ? { samples: mic.take.samples, sampleRate: mic.take.sampleRate } : null
  const target = concept && targetLang ? resolvePlayback(concept, targetLang, regionFromSettings(settings, targetLang), prefs.tags(targetLang)) : undefined
  const source = concept && app ? resolvePlayback(concept, sourceLang(app), regionFromSettings(settings, sourceLang(app)), prefs.tags(sourceLang(app))) : undefined
  const followWords = prefs.highlightWords
  const referenceFiles = useMemo(() => {
    if (!target || !targetLang || !prefs.voice) return []
    return melodyReferenceVoices(targetLang, prefs.voice.id).map((voice) => tempoFile(voiceFile(target.file, voice.id, voice.legacy), playback.speed))
  }, [playback.speed, prefs.voice, target, targetLang])
  const model = useModelClip({
    enabled: Boolean(userAudio && playback.file && target?.speech),
    file: playback.file,
    speech: target?.speech ?? '',
    lang: targetLang ?? undefined,
    referenceFiles,
  })
  const links = useMemo(() => {
    if (!concept || !target || !source || !app || !targetLang || !followWords) return []
    return linksFor(concept.id, targetLang, sourceLang(app), target.speech, source.speech, settings)
  }, [app, concept, followWords, settings, source, target, targetLang])

  if (!catalog || !concept || !direction || !app || !targetLang || !target || !source) {
    return <p>{direction ? copy.noResults : copy.needPair}</p>
  }

  const pairNotes = catalog.pairNotes.filter(
    (note) => note.sourceLang === app && note.targetLang === targetLang && (!note.conceptId || note.conceptId === concept.id),
  )
  const percent = speedPercent(playback.speed)
  const playing = playback.playing

  return (
    <article className="stack learn phrase" data-testid="phrase">
      <p className="back-row">
        <Link to={`/situation/${concept.situationIds[0] ?? ''}`}>{copy.back}</Link>
      </p>
      <LearnCard
        parts={[
          fixedPart(ui, 'ui.example', copy.exampleAudio),
          lineContext(copy, ui, concept.id, uiText(concept.context, ui)),
          voiceCaption(copy, ui, targetLang, settings),
          ...(followWords ? [fixedPart(ui, 'ui.gloss', copy.glossUnchecked), { text: copy.wordDots, clip: null }] : []),
          speedPart(copy, ui, settings.speed, percent),
          ...pairNotes.map((note) => pairPart(copy, ui, note.id, uiText(note.text, ui))),
          fixedPart(ui, 'ui.mic', copy.micHint),
          fixedPart(ui, 'ui.unchecked', copy.uncheckedCalm),
        ]}
      >
        {followWords ? (
          <KaraokeLine
            heading
            lang={targetLang}
            glossLang={sourceLang(app)}
            speech={target.speech}
            gloss={source.speech}
            links={links}
            times={playback.times}
            seconds={playing ? playback.seconds : null}
            template={target.text}
          />
        ) : (
          <>
            <TargetText lang={targetLang} as="h1" testId="target-line">
              <RichText text={target.text} />
            </TargetText>
            <p className="gloss">
              <AutoText>
                <RichText text={source.text} />
              </AutoText>
            </p>
          </>
        )}
      </LearnCard>
      {playback.offline ? (
        <p className="warn" role="status">
          {copy.audioOffline}
        </p>
      ) : null}
      <div className="learn-actions" data-testid="learn-actions">
        <p className="speed-now" data-testid="speed-now">
          {copy.speedShown(percent)}
        </p>
        <fieldset className="speed" data-testid="speed-control">
          <legend>{copy.speedTitle}</legend>
          <div className="row" role="group" aria-label={copy.speedTitle}>
            <button type="button" aria-pressed={settings.speed === 'auto'} onClick={() => prefs.setSpeed('auto')}>
              {copy.speedAuto}
            </button>
            {SPEED_STEPS.map((option) => (
              <button key={option} type="button" aria-pressed={settings.speed === option} onClick={() => prefs.setSpeed(option)}>
                {option === 0.7 ? copy.speed70 : option === 0.85 ? copy.speed85 : copy.speed100}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="row">
          <button
            type="button"
            className="play-row"
            aria-pressed={playing}
            disabled={recording || micStarting}
            onClick={() => void playback.play()}
          >
            <span className="play-mark" aria-hidden="true" />
            {playing ? copy.playing : copy.play}
          </button>
          <Link className="button" to={`/show/${concept.id}`}>
            {copy.showThis}
          </Link>
        </div>
      </div>
      <div className="learn-speak" data-testid="learn-record">
        <SpeechModelStatus copy={copy} lang={targetLang} uiLang={settings.appLang ?? 'de'} />
        {micError ? <p role="alert">{copy.micDenied}</p> : null}
        <div className="row">
          {recording ? (
            <button type="button" onClick={() => mic.stop()}>
              {copy.stop}
            </button>
          ) : (
            <button
              type="button"
              className="button accent"
              disabled={micStarting}
              onClick={() => {
                playback.stop()
                void mic.start()
              }}
            >
              {userAudio ? copy.repeatFeedback.again : copy.record}
            </button>
          )}
          {mineUrl ? (
            <button type="button" disabled={recording || micStarting} onClick={() => void mic.playBack()}>
              {copy.playMine}
            </button>
          ) : null}
        </div>
        {userAudio && !recording && !micStarting ? (
          <RepeatFeedback
            copy={copy}
            lang={targetLang}
            uiLang={settings.appLang ?? 'de'}
            region={regionFromSettings(settings, targetLang)}
            speech={target.speech}
            words={model.times}
            modelSamples={model.model?.samples ?? null}
            modelRate={model.model?.sampleRate ?? 0}
            modelTempo={tempoOfFile(playback.file)}
            userSamples={userAudio.samples}
            userRate={userAudio.sampleRate}
            modelMissing={model.missing}
            timingsPending={model.pending}
            voiceId={prefs.voice?.id ?? ''}
            referenceClips={model.references}
          />
        ) : null}
        {!userAudio && mineUrl ? <p role="status">{copy.pitchEmpty}</p> : null}
      </div>
    </article>
  )
}
