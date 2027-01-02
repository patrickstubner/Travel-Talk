import { useEffect, useLayoutEffect, useState } from 'react'
import type { Concept } from '../../domain/schema'
import { linksFor } from '../../content/word-links'
import { KaraokeLine } from '../../components/KaraokeLine'
import { LearnCard } from '../../components/LearnCard'
import { RepeatFeedback } from '../../components/RepeatFeedback'
import { RichText } from '../../components/RichText'
import { TempoSwitch } from '../../components/TempoSwitch'
import { fixedPart, lineContext } from '../../hooks/explain-parts'
import { useModelClip } from '../../hooks/use-model-clip'
import { storedLearnTempo, tempoOfFile, type SpeedStep } from '../../domain/speed'
import { uiText } from '../../content/ui-text'
import { Rating, emptyCard, fromStored, previewDue, type Grade } from '../../srs/scheduler'
import { cardIdFor, distractorConcepts, gapLabel, stepsFor, targetTextVisible, type LearnStep } from '../../srs/session'
import { SpeechModelStatus } from '../../speech/SpeechModelStatus'
import { heardFile, phraseMedia, practiceRate } from '../media'
import { sourceLang } from '../../domain/languages'
import type { ExerciseContext, ExerciseItem, ExerciseResult } from '../types'

type Props = {
  item: ExerciseItem
  ctx: ExerciseContext
  onDone: (result: ExerciseResult) => void
}

export function PhraseView({ item, ctx, onDone }: Props) {
  const [stepIndex, setStepIndex] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [choices, setChoices] = useState<Concept[]>([])
  const steps = stepsFor(item.isNew)
  const step = steps[stepIndex]
  const concept = ctx.catalog.concepts.find((entry) => entry.id === item.id)
  const voiceId = ctx.prefs.voice?.id ?? ''
  const media = concept ? phraseMedia({ concept, settings: ctx.settings, app: ctx.app, target: ctx.target, step, tags: ctx.prefs.tags, voiceId }) : null
  const practiceFile = media?.practiceFile ?? ''
  const practiceSpeech = media?.targetLine?.speech ?? ''
  const take = ctx.take.take
  const recording = ctx.take.state === 'recording'
  const micStarting = ctx.take.state === 'starting'
  const micNote = ctx.take.state === 'denied' || ctx.take.state === 'unsupported'
  const model = useModelClip({
    enabled: step === 'repeat' && Boolean(take?.samples) && Boolean(media?.targetLine),
    file: media?.modelFile ?? '',
    speech: practiceSpeech,
    lang: ctx.target,
    referenceFiles: media?.referenceFiles ?? [],
  })
  const { play, forget, stop, yield: yieldPlayback } = ctx.playback
  const setClip = ctx.setClip
  const targetLang = ctx.target
  const tempo = media?.tempo

  useLayoutEffect(() => {
    if (!practiceFile || !practiceSpeech) {
      setClip(null)
      return
    }
    setClip({ file: practiceFile, speech: practiceSpeech, lang: targetLang })
  }, [practiceFile, practiceSpeech, setClip, targetLang])

  useEffect(() => {
    if (!concept || !practiceSpeech || !practiceFile || tempo == null) return
    if (step !== 'slow' && step !== 'normal' && step !== 'understand') return
    const rate = practiceRate(step, tempo)
    void play({ file: practiceFile, speech: practiceSpeech, lang: targetLang, rate })
    return () => {
      forget()
    }
  }, [concept, ctx.settings, forget, play, practiceFile, practiceSpeech, step, targetLang, tempo])

  useEffect(() => {
    if (!concept || step !== 'understand') return
    const mixed = [
      concept,
      ...distractorConcepts(concept.id, ctx.catalog.concepts, 3)
        .map((entry) => ctx.catalog.concepts.find((item) => item.id === entry.id))
        .filter((entry): entry is Concept => entry != null),
    ]
    for (let i = mixed.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      const left = mixed[i]
      const right = mixed[j]
      if (left && right) {
        mixed[i] = right
        mixed[j] = left
      }
    }
    setChoices(mixed)
    setPicked(null)
    setAnswered(false)
  }, [concept, ctx.catalog, step])

  function nextStep(): void {
    ctx.take.reset()
    yieldPlayback()
    setAnswered(false)
    setPicked(null)
    if (stepIndex + 1 < steps.length) setStepIndex((value) => value + 1)
  }

  function chooseTempo(next: SpeedStep): void {
    if (next === storedLearnTempo(ctx.settings.learnTempo)) return
    void ctx.saveSettings({ ...ctx.settings, learnTempo: next })
  }

  async function hear(file: string, speech: string, rate: SpeedStep): Promise<void> {
    const heard = heardFile(ctx.settings, ctx.target, file, rate, ctx.prefs.wordSpeed)
    await play({ file: heard.played, speech, lang: ctx.target, rate: heard.clipRate })
  }

  if (!concept || !step || step === 'word') {
    return (
      <section className="stack" data-testid="practice">
        {ctx.chrome}
      </section>
    )
  }
  const current = concept

  const source = media?.source
  const target = media?.targetLine
  if (!source || !target || !media) {
    return (
      <section className="stack">
        {ctx.chrome}
        <p>{ctx.copy.missingLine}</p>
        <button type="button" className="button" onClick={nextStep}>
          {ctx.copy.next}
        </button>
      </section>
    )
  }

  const playing = ctx.playback.playing
  const showTarget = targetTextVisible(step, item.isNew, answered)
  const followWords = ctx.settings.highlightWords !== false
  const revealGloss = step !== 'understand' || answered
  const appContent = sourceLang(ctx.app)
  const links = followWords && revealGloss ? linksFor(concept.id, ctx.target, appContent, target.speech, source.speech, ctx.settings) : []
  const chosen = media.tempo
  const spoken = followWords ? (
    <KaraokeLine
      lang={ctx.target}
      glossLang={appContent}
      speech={target.speech}
      gloss={revealGloss ? source.speech : null}
      links={links}
      times={ctx.playback.times}
      seconds={playing ? ctx.playback.seconds : null}
      template={target.text}
    />
  ) : null
  const stored = ctx.cards.find((card) => card.cardId === cardIdFor(ctx.direction, concept.id))
  const now = new Date()
  const dues = step === 'recall' && answered ? previewDue(stored ? fromStored(stored) : emptyCard(now), now, ctx.settings.retention) : null

  function gap(grade: Grade): string {
    if (!dues) return ''
    const label = gapLabel(dues[grade], now)
    if (label.kind === 'tomorrow') return ctx.copy.tomorrow
    if (label.kind === 'minutes') return ctx.copy.inMinutes(label.count)
    if (label.kind === 'hours') return ctx.copy.inHours(label.count)
    return ctx.copy.inDays(label.count)
  }

  const heading: Record<LearnStep, string> = {
    slow: ctx.copy.stepSlow(ctx.index + 1, ctx.total),
    normal: ctx.copy.stepNormal(ctx.index + 1, ctx.total),
    repeat: ctx.copy.stepRepeat(ctx.index + 1, ctx.total),
    understand: ctx.copy.stepUnderstand(ctx.index + 1, ctx.total),
    recall: ctx.copy.stepRecall(ctx.index + 1, ctx.total),
    rate: ctx.copy.stepRecall(ctx.index + 1, ctx.total),
    word: ctx.copy.wordsFirst,
  }

  const sentence = showTarget ? (
    followWords && spoken ? (
      spoken
    ) : (
      <p className={playing ? 'target-line playing' : 'target-line'} data-testid="target-line" lang={ctx.target}>
        <RichText text={target.text} />
      </p>
    )
  ) : null
  const glossLine =
    revealGloss && !(followWords && spoken) ? (
      <p className="gloss">
        <RichText text={source.text} />
      </p>
    ) : null
  const contextNote = lineContext(ctx.copy, ctx.app, current.id, uiText(current.context, ctx.app))
  const glossNote = followWords ? [fixedPart(ctx.app, 'ui.gloss', ctx.copy.glossUnchecked), { text: ctx.copy.wordDots, clip: null }] : []
  const sentenceNotes =
    step === 'slow' || step === 'normal'
      ? [contextNote, ...glossNote]
      : step === 'repeat'
        ? [contextNote, fixedPart(ctx.app, 'ui.mic', ctx.copy.micHint), ...glossNote]
        : step === 'understand'
          ? [contextNote, ...(item.isNew ? [fixedPart(ctx.app, 'ui.new', ctx.copy.newStays)] : []), ...(answered ? glossNote : [])]
          : step === 'recall' && answered
            ? [fixedPart(ctx.app, 'ui.rate', ctx.copy.rateHint), contextNote]
            : []

  function rate(grade: Grade): void {
    void onDone({ kind: 'graded', cardIds: [cardIdFor(ctx.direction, current.id)], grade })
  }

  return (
    <section className="stack learn practice" data-testid="practice">
      {ctx.chrome}
      <h2 className="eyebrow">{heading[step]}</h2>
      {ctx.playback.offline ? (
        <p className="warn" role="status">
          {ctx.copy.audioOffline}
        </p>
      ) : null}
      {step === 'slow' || step === 'normal' ? (
        <>
          <LearnCard parts={sentenceNotes}>
            {sentence}
            {glossLine}
          </LearnCard>
          <div className="speak-actions session-action tempo-with-actions" data-testid="learn-actions">
            <div className="tempo-bar">
              <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(target.file, target.speech, chosen)}>
                <span className="play-mark" aria-hidden="true" />
                {playing ? ctx.copy.playing : ctx.copy.play}
              </button>
              <TempoSwitch value={chosen} onChange={chooseTempo} label={ctx.copy.speedTitle} slow={ctx.copy.tempoSlow} mid={ctx.copy.speed85} normal={ctx.copy.tempoNormal} />
            </div>
            <button type="button" className="button primary" onClick={nextStep}>
              {ctx.copy.next}
            </button>
          </div>
        </>
      ) : null}
      {step === 'repeat' ? (
        <>
          <LearnCard parts={sentenceNotes}>
            {sentence}
            {glossLine}
          </LearnCard>
          <SpeechModelStatus copy={ctx.copy} lang={ctx.target} uiLang={ctx.app} />
          <div className="learn-speak" data-testid="learn-record">
            {micNote ? <p className="voice-note">{ctx.copy.micSkipped}</p> : null}
            {take?.samples && !recording && !micStarting ? (
              <RepeatFeedback
                copy={ctx.copy}
                lang={ctx.target}
                uiLang={ctx.app}
                region={ctx.region}
                speech={target.speech}
                words={model.times}
                modelSamples={model.model?.samples ?? null}
                modelRate={model.model?.sampleRate ?? 0}
            modelTempo={tempoOfFile(media?.modelFile ?? '')}
                userSamples={take.samples}
                userRate={take.sampleRate}
                modelMissing={model.missing}
                timingsPending={model.pending}
                voiceId={voiceId}
                referenceClips={model.references}
              />
            ) : null}
            {take && !take.samples && !recording ? <p role="status">{ctx.copy.pitchEmpty}</p> : null}
          </div>
          <div className={recording || !micStarting ? 'speak-actions session-action tempo-with-actions' : 'speak-actions tempo-with-actions'} data-testid="speak-actions">
            <div className="tempo-bar" data-testid="learn-actions">
              <button type="button" className="play-row" aria-pressed={playing} disabled={recording || micStarting} onClick={() => void hear(target.file, target.speech, chosen)}>
                <span className="play-mark" aria-hidden="true" />
                {playing ? ctx.copy.playing : ctx.copy.play}
              </button>
              <TempoSwitch value={chosen} onChange={chooseTempo} label={ctx.copy.speedTitle} slow={ctx.copy.tempoSlow} mid={ctx.copy.speed85} normal={ctx.copy.tempoNormal} />
            </div>
            <div className="action-row">
              {recording ? (
                <button type="button" className="button accent learn-stop" onClick={() => ctx.take.stop()}>
                  {ctx.copy.stop}
                </button>
              ) : (
                <button
                  type="button"
                  className="button accent"
                  disabled={micStarting}
                  onClick={() => {
                    stop()
                    void ctx.take.start()
                  }}
                >
                  {take ? ctx.copy.repeatFeedback.again : ctx.copy.record}
                </button>
              )}
              {recording ? null : (
                <button type="button" className="button primary learn-next" disabled={micStarting} onClick={nextStep}>
                  {ctx.copy.next}
                </button>
              )}
            </div>
          </div>
        </>
      ) : null}
      {step === 'understand' ? (
        <>
          <LearnCard parts={sentenceNotes}>
            {sentence}
            {glossLine}
          </LearnCard>
          <h2>{item.isNew ? ctx.copy.visibleTitle : ctx.copy.meaningPrompt}</h2>
          {item.isNew ? <p>{ctx.copy.meaningPrompt}</p> : null}
          {answered ? null : (
            <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(target.file, target.speech, 1)}>
              <span className="play-mark" aria-hidden="true" />
              {playing ? ctx.copy.playingNormal : ctx.copy.play}
            </button>
          )}
          <ul className="choices">
            {choices.map((choice) => {
              const line = phraseMedia({
                concept: choice,
                settings: ctx.settings,
                app: ctx.app,
                target: ctx.target,
                step,
                tags: ctx.prefs.tags,
                voiceId,
              }).source
              return (
                <li key={choice.id}>
                  <button
                    type="button"
                    disabled={picked != null}
                    onClick={() => {
                      setPicked(choice.id)
                      setAnswered(true)
                      void hear(target.file, target.speech, 1)
                    }}
                  >
                    <RichText text={line?.text ?? choice.id} />
                  </button>
                </li>
              )
            })}
          </ul>
          {answered ? <p className="hint">{ctx.copy.afterChoice}</p> : null}
          {answered ? (
            <div className="speak-actions session-action" data-testid="meaning-actions">
              <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(target.file, target.speech, 1)}>
                <span className="play-mark" aria-hidden="true" />
                {playing ? ctx.copy.playingNormal : ctx.copy.play}
              </button>
              <button type="button" className="button primary" onClick={nextStep}>
                {ctx.copy.next}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
      {step === 'recall' ? (
        <>
          <h2>{ctx.copy.recallTitle}</h2>
          {!answered ? (
            <>
              <p className="gloss">
                <RichText text={source.text} />
              </p>
              <button
                type="button"
                className="button wide"
                onClick={() => {
                  setAnswered(true)
                  void hear(target.file, target.speech, 1)
                }}
              >
                {ctx.copy.saidIt}
              </button>
            </>
          ) : (
            <>
              <LearnCard parts={sentenceNotes}>
                {sentence}
                {glossLine}
              </LearnCard>
              <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(target.file, target.speech, 1)}>
                <span className="play-mark" aria-hidden="true" />
                {playing ? ctx.copy.playingNormal : ctx.copy.play}
              </button>
            </>
          )}
          {answered ? (
            <div className="rate-grid">
              {(
                [
                  [Rating.Again, ctx.copy.rateAgain],
                  [Rating.Hard, ctx.copy.rateSoon],
                  [Rating.Good, ctx.copy.rateLater],
                  [Rating.Easy, ctx.copy.rateMuchLater],
                ] as const
              ).map(([grade, label]) => (
                <button key={grade} type="button" onClick={() => rate(grade)}>
                  <strong>{label}</strong>
                  <span>{gap(grade)}</span>
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
