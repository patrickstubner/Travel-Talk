import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Concept } from '../../content/phrase'
import { selectedVoice, spokenFile, spokenWordFile } from '../audio/voices'
import { resolvePlayback, voiceFile } from '../content/resolve'
import { linksFor } from '../content/word-links'
import { melodyReferenceVoices } from '../domain/voices'
import { storedLearnTempo, tempoFile, type SpeedStep } from '../domain/speed'
import { wordTempo } from '../audio/word-tempo'
import { useCards, useCatalog, useProfiles, useSaveCard, useSaveSettings } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import type { ExplainPart } from '../audio/explain'
import { fixedPart, lineContext } from '../hooks/explain-parts'
import { useModelClip } from '../hooks/use-model-clip'
import { usePhrasePlayback } from '../hooks/use-phrase-playback'
import { usePlaybackPrefs } from '../hooks/use-playback-prefs'
import { useRepeatTake } from '../hooks/use-repeat-take'
import { KaraokeLine } from '../components/KaraokeLine'
import { InfoButton } from '../components/InfoButton'
import { LearnCard } from '../components/LearnCard'
import { TempoSwitch } from '../components/TempoSwitch'
import { WordTempoControl } from '../components/WordTempo'
import { RepeatFeedback } from '../components/RepeatFeedback'
import { SpeechModelStatus } from '../speech/SpeechModelStatus'
import { StudyProgress } from '../components/StudyProgress'
import { RichText } from '../components/RichText'
import { wordSound } from '../../content/word-sounds'
import { spokenCitation, wordAudioFile, wordById } from '../../content/words'
import { Rating, emptyCard, fromStored, previewDue, reviewCard, toStored, type Grade } from '../srs/scheduler'
import { buildDay, meaningChoices, newSentenceIds, newlyOpenSentences, type DayItem } from '../srs/day'
import {
  cardIdFor,
  currentDirection,
  distractorConcepts,
  gapLabel,
  orderedConcepts,
  sessionCanDo,
  stepsFor,
  targetTextVisible,
  usableConcepts,
  type LearnStep,
  type SessionKind,
} from '../srs/session'
import { wordSteps } from '../srs/word-steps'

function practiceRate(step: LearnStep | undefined, tempo: SpeedStep): SpeedStep {
  return step === 'slow' || step === 'repeat' ? tempo : 1
}

function kindFrom(value: string | null): SessionKind {
  if (value === 'review' || value === 'new') return value
  return 'mix'
}

export function PracticePage() {
  const catalog = useCatalog()
  const cards = useCards()
  const saveCard = useSaveCard()
  const saveSettings = useSaveSettings()
  const { activePersonId, ready } = useProfiles()
  const settings = useSettings()
  const copy = useCopy()
  const [params] = useSearchParams()
  const kind = kindFrom(params.get('kind'))
  const direction = currentDirection(settings.appLang, settings.targetLang)
  const [run, setRun] = useState(0)
  const [queue, setQueue] = useState<DayItem[]>([])
  const [wordOptions, setWordOptions] = useState<string[]>([])
  const sentenceSlots = useRef(0)
  const queueRef = useRef(queue)
  queueRef.current = queue
  const [index, setIndex] = useState(0)
  const [stepIndex, setStepIndex] = useState(0)
  const [answered, setAnswered] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [choices, setChoices] = useState<Concept[]>([])
  const [finished, setFinished] = useState(false)
  const [readyFor, setReadyFor] = useState('')
  const prefs = usePlaybackPrefs()
  const mic = useRepeatTake({ clearOnHide: true })

  useEffect(() => {
    if (!catalog || !ready || !direction || !settings.appLang || !settings.targetLang) return
    const personId = activePersonId
    const key = `${personId}:${direction}:${kind}:${run}`
    if (readyFor === key) return
    const usable = usableConcepts(orderedConcepts(catalog), settings.appLang, settings.targetLang, settings.viRegion)
    const plan = buildDay(usable, cards, direction, new Date(), kind, settings.skipWords === true)
    sentenceSlots.current = plan.sentenceSlots
    setQueue(plan.items)
    setIndex(0)
    setStepIndex(0)
    setAnswered(false)
    setPicked(null)
    setFinished(false)
    mic.reset()
    setReadyFor(key)
    // `mic` is a fresh object each render. `reset` only drops a take when the plan is rebuilt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePersonId, cards, catalog, direction, kind, ready, readyFor, run, settings.appLang, settings.skipWords, settings.targetLang, settings.viRegion])

  const item = queue[index]
  const steps: LearnStep[] = item ? (item.kind === 'word' ? wordSteps(item.isNew) : stepsFor(item.isNew)) : []
  const step = steps[stepIndex]
  const concept = catalog?.concepts.find((entry) => entry.id === item?.id)
  const practiceLine =
    concept && settings.targetLang
      ? resolvePlayback(concept, settings.targetLang, settings.viRegion, prefs.tags(settings.targetLang))
      : undefined
  const practiceTempo = storedLearnTempo(settings.learnTempo)
  const practiceFile =
    practiceLine && settings.targetLang ? tempoFile(spokenFile(settings, settings.targetLang, practiceLine.file), practiceRate(step, practiceTempo)) : ''
  const playback = usePhrasePlayback(concept, {
    clip: practiceLine && settings.targetLang && practiceFile ? { file: practiceFile, speech: practiceLine.speech, lang: settings.targetLang } : null,
  })
  const modelFile =
    practiceLine && settings.targetLang ? tempoFile(spokenFile(settings, settings.targetLang, practiceLine.file), practiceTempo) : ''
  const referenceFiles =
    practiceLine && settings.targetLang
      ? melodyReferenceVoices(settings.targetLang, selectedVoice(settings, settings.targetLang).id).map((voice) =>
          tempoFile(voiceFile(practiceLine.file, voice.id, voice.legacy), practiceTempo),
        )
      : []
  const model = useModelClip({
    enabled: step === 'repeat' && Boolean(mic.take?.samples) && Boolean(practiceLine),
    file: modelFile,
    speech: practiceLine?.speech ?? '',
    referenceFiles,
  })
  const playing = playback.playing
  const recording = mic.state === 'recording'
  const micStarting = mic.state === 'starting'
  const micNote = mic.state === 'denied' || mic.state === 'unsupported'
  const take = mic.take

  useEffect(() => {
    if (!concept || !settings.targetLang || !practiceLine) return
    if (step !== 'slow' && step !== 'normal' && step !== 'understand') return
    const rate = practiceRate(step, practiceTempo)
    const file = tempoFile(spokenFile(settings, settings.targetLang, practiceLine.file), rate)
    void playback.play({ file, speech: practiceLine.speech, lang: settings.targetLang, rate })
    return () => {
      playback.forget()
    }
    // `play` and `forget` are stable. The line object is a fresh value each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concept, practiceLine?.file, practiceLine?.speech, practiceTempo, settings, step])

  useEffect(() => {
    if (item?.kind !== 'word' || !settings.targetLang) return
    const word = wordById(item.id)
    if (!word) return
    const file = tempoFile(
      spokenWordFile(settings, settings.targetLang, wordAudioFile(word, settings.targetLang, settings.viRegion)),
      wordTempo(settings),
    )
    const speech = spokenCitation(word, settings.targetLang, settings.viRegion)
    void playback.play({ file, speech, lang: settings.targetLang, rate: 1 })
    return () => {
      playback.halt()
    }
    // `play` and `halt` are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, item?.kind, settings, step, stepIndex])

  useEffect(() => {
    if (item?.kind !== 'word') return
    const block = queueRef.current.filter((entry) => entry.kind === 'word' && entry.isNew).map((entry) => entry.id)
    if (!settings.appLang) return
    setWordOptions(meaningChoices(item.id, block, settings.appLang, settings.viRegion))
    setPicked(null)
    setAnswered(false)
  }, [item?.id, item?.kind, settings.appLang, settings.viRegion])

  useEffect(() => {
    if (!catalog || !concept || step !== 'understand') return
    const mixed = [concept, ...distractorConcepts(concept.id, catalog.concepts, 3).map((entry) => catalog.concepts.find((item) => item.id === entry.id)).filter((entry): entry is Concept => entry != null)]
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
  }, [catalog, concept, step])

  if (!catalog || !ready) return null
  if (!direction || !settings.appLang || !settings.targetLang) return <p>{copy.needPair}</p>

  const app = settings.appLang
  const targetLang = settings.targetLang
  const activeDirection = direction
  const study = <StudyProgress cards={cards} copy={copy} variant="compact" lang={app} />

  function goNext(): void {
    mic.reset()
    playback.yield()
    setAnswered(false)
    setPicked(null)
    if (stepIndex + 1 < steps.length) {
      setStepIndex((value) => value + 1)
      return
    }
    if (index + 1 < queue.length) {
      setIndex((value) => value + 1)
      setStepIndex(0)
      return
    }
    setFinished(true)
  }

  function skipWordBlock(): void {
    if (!catalog || !ready) return
    playback.stop()
    mic.reset()
    const usable = usableConcepts(orderedConcepts(catalog), app, targetLang, settings.viRegion)
    const plan = buildDay(usable, cards, activeDirection, new Date(), kind, true)
    sentenceSlots.current = plan.sentenceSlots
    const done = queue.slice(0, index)
    const seen = new Set(done.map((entry) => `${entry.kind}:${entry.id}`))
    const upcoming = plan.items.filter((entry) => !seen.has(`${entry.kind}:${entry.id}`))
    const next = [...done, ...upcoming]
    setQueue(next)
    setStepIndex(0)
    setAnswered(false)
    setPicked(null)
    if (index >= next.length) setFinished(true)
    else setIndex(index)
  }

  function chooseTempo(next: SpeedStep): void {
    if (next === storedLearnTempo(settings.learnTempo)) return
    void saveSettings({ ...settings, learnTempo: next })
  }

  async function hear(file: string, speech: string, rate: SpeedStep): Promise<void> {
    if (!targetLang) return
    const bare = file.slice(file.lastIndexOf('/') + 1)
    const wordClip = bare.startsWith('w.')
    const resolved = wordClip ? spokenWordFile(settings, targetLang, file) : spokenFile(settings, targetLang, file)
    const played = tempoFile(resolved, wordClip ? wordTempo(settings) : rate)
    const clipRate = wordClip ? 1 : rate
    await playback.play({ file: played, speech, lang: targetLang, rate: clipRate })
  }

  async function rate(grade: Grade): Promise<void> {
    if (!concept) return
    const cardId = cardIdFor(activeDirection, concept.id)
    const stored = cards.find((card) => card.cardId === cardId)
    const now = new Date()
    const card = stored ? fromStored(stored) : emptyCard(now)
    const next = reviewCard(card, grade, now, settings.retention ?? 0.9, false)
    await saveCard(toStored(cardId, next))
    goNext()
  }

  if (finished) {
    const canDo = sessionCanDo(catalog, queue.map((entry) => entry.id), app)
    return (
      <section className="stack" data-testid="session-end">
        {study}
        <p className="eyebrow">{copy.sessionKicker}</p>
        <h1>{copy.sessionDone}</h1>
        <div className="card pad">
          <p>{queue.every((entry) => entry.isNew) ? copy.sessionNewCount(queue.length) : copy.sessionCount(queue.length)}</p>
          {canDo ? <p>{canDo}</p> : null}
          {queue.every((entry) => entry.isNew) ? <p>{copy.noReviewWasDue}</p> : null}
          <p>{copy.tomorrowReviews}</p>
        </div>
        <Link className="button primary" to="/">
          {copy.done}
        </Link>
        <button type="button" className="button wide" onClick={() => setRun((value) => value + 1)}>
          {copy.anotherSession}
        </button>
      </section>
    )
  }

  const word = item?.kind === 'word' ? wordById(item.id) : undefined
  if (item?.kind === 'word' && word && step === 'word') {
    const speech = spokenCitation(word, targetLang, settings.viRegion)
    const file = wordAudioFile(word, targetLang, settings.viRegion)
    const meaning = spokenCitation(word, app, settings.viRegion)
    const sound = wordSound(word, targetLang, app, settings.viRegion)
    const currentWord = word
    const book = catalog
    const cardsNow = cards
    const retention = settings.retention ?? 0.9
    async function gradeWord(correct: boolean): Promise<void> {
      if (!item || !book) return
      const review = !item.isNew && correct
      setPicked(correct ? currentWord.id : 'wrong')
      setAnswered(true)
      if (review) return
      const grade = correct ? Rating.Good : Rating.Again
      const cardId = cardIdFor(activeDirection, item.id)
      const stored = cardsNow.find((card) => card.cardId === cardId)
      const now = new Date()
      const next = toStored(cardId, reviewCard(stored ? fromStored(stored) : emptyCard(now), grade, now, retention, false))
      await saveCard(next)
      const cards = [...cardsNow.filter((card) => card.cardId !== cardId), next]
      const usable = usableConcepts(orderedConcepts(book), app, targetLang, settings.viRegion)
      const queued = newSentenceIds(queueRef.current)
      const open = newlyOpenSentences(usable, cards, activeDirection, queued, sentenceSlots.current, now)
      if (open.length > 0) {
        setQueue((current) => [...current, ...open.map((id) => ({ id, isNew: true, kind: 'sentence' as const }))])
      }
    }
    const wordTempoControl = (
      <WordTempoControl
        chosen={wordTempo(settings)}
        title={copy.wordSpeedTitle}
        hint={copy.wordSpeedHint}
        slow={copy.speed70}
        mid={copy.speed85}
        full={copy.speed100}
        onPick={(option) => {
          if (wordTempo(settings) === option) return
          void saveSettings({ ...settings, wordSpeed: option })
        }}
      />
    )
    return (
      <section className="stack learn practice" data-testid="practice-word">
        {study}
        <h2 className="eyebrow">{copy.wordsFirst}</h2>
        <div className="skip-row">
          <button type="button" className="button wide" data-testid="skip-words" onClick={skipWordBlock}>
            {copy.skipWords}
          </button>
          <InfoButton
            label={copy.skipWordsInfo}
            title={copy.skipWordsTitle}
            closeLabel={copy.infoClose}
            readLabel={copy.readAloud}
            stopLabel={copy.readAloudStop}
            lang={app}
            parts={[{ text: copy.skipWordsHint, clip: null }]}
          />
        </div>
        <label className="choice">
          <input
            type="checkbox"
            checked={settings.skipWords === true}
            onChange={(event) => {
              const next = { ...settings }
              if (event.target.checked) next.skipWords = true
              else delete next.skipWords
              void saveSettings(next)
            }}
          />
          {copy.skipWordsRemember}
        </label>
        {playback.offline ? (
          <p className="warn" role="status">
            {copy.audioOffline}
          </p>
        ) : null}
        <LearnCard>
          <p className="target-line" data-testid="target-line" lang={targetLang}>
            {speech}
          </p>
          <p className="word-read" data-testid="word-read">
            {sound.read}
          </p>
          <p className="hint" data-testid="word-ipa">
            {copy.wordIpa} {sound.ipa}
          </p>
          {answered ? <p className="gloss">{meaning}</p> : null}
        </LearnCard>
        {answered && (item.isNew || picked !== word.id) ? null : wordTempoControl}
        {answered && (item.isNew || picked !== word.id) ? null : (
          <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(file, speech, 1)}>
            <span className="play-mark" aria-hidden="true" />
            {playing ? copy.playingNormal : copy.wordReplay}
          </button>
        )}
        <h2>{copy.wordPrompt}</h2>
        <ul className="choices">
          {wordOptions.map((id) => {
            const choice = wordById(id)
            const label = choice ? spokenCitation(choice, app, settings.viRegion) : id
            return (
              <li key={id}>
                <button type="button" disabled={answered} onClick={() => void gradeWord(id === word.id)}>
                  {label}
                </button>
              </li>
            )
          })}
        </ul>
        {answered && picked === word.id ? <p className="hint">{copy.wordRight}</p> : null}
        {answered && picked !== word.id ? <p className="hint">{copy.wordWrong(meaning)}</p> : null}
        {answered && (item.isNew || picked !== word.id) ? (
          <div className="speak-actions session-action tempo-with-actions" data-testid="word-actions">
            {wordTempoControl}
            <div className="action-row">
              <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(file, speech, 1)}>
                <span className="play-mark" aria-hidden="true" />
                {playing ? copy.playingNormal : copy.wordReplay}
              </button>
              <button type="button" className="button primary" onClick={goNext}>
                {copy.next}
              </button>
            </div>
          </div>
        ) : null}
        {answered && !item.isNew && picked === word.id ? (
          <div className="rate-grid">
            {(
              [
                [Rating.Again, copy.rateAgain],
                [Rating.Hard, copy.rateSoon],
                [Rating.Good, copy.rateLater],
                [Rating.Easy, copy.rateMuchLater],
              ] as const
            ).map(([grade, label]) => (
              <button
                key={grade}
                type="button"
                onClick={() => {
                  const cardId = cardIdFor(activeDirection, item.id)
                  const stored = cards.find((card) => card.cardId === cardId)
                  const now = new Date()
                  const next = toStored(cardId, reviewCard(stored ? fromStored(stored) : emptyCard(now), grade, now, settings.retention ?? 0.9, false))
                  void saveCard(next).then(() => goNext())
                }}
              >
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        ) : null}
      </section>
    )
  }

  if (!item || !concept || !step || step === 'word') {
    return (
      <section className="stack" data-testid="practice">
        {study}
        <h1>{copy.learnToday}</h1>
        <p>{kind === 'review' ? copy.noReviews : copy.noNewToday}</p>
        <Link to="/">{copy.back}</Link>
      </section>
    )
  }

  const source = resolvePlayback(concept, app, settings.viRegion, prefs.tags(app))
  const target = resolvePlayback(concept, targetLang, settings.viRegion, prefs.tags(targetLang))
  if (!source || !target) {
    return (
      <section className="stack">
        {study}
        <p>{copy.missingLine}</p>
        <button type="button" className="button" onClick={goNext}>
          {copy.next}
        </button>
      </section>
    )
  }

  const showTarget = targetTextVisible(step, item.isNew, answered)
  const followWords = settings.highlightWords !== false
  const revealGloss = step !== 'understand' || answered
  const links = followWords && revealGloss ? linksFor(concept.id, targetLang, app, target.speech, source.speech, settings) : []
  const chosen = storedLearnTempo(settings.learnTempo)
  const spoken = followWords ? (
    <KaraokeLine
      lang={targetLang}
      speech={target.speech}
      gloss={revealGloss ? source.speech : null}
      links={links}
      times={playback.times}
      seconds={playing ? playback.seconds : null}
      template={target.text}
    />
  ) : null
  const stored = cards.find((card) => card.cardId === cardIdFor(activeDirection, concept.id))
  const now = new Date()
  const dues = step === 'recall' && answered ? previewDue(stored ? fromStored(stored) : emptyCard(now), now, settings.retention) : null

  function gap(grade: Grade): string {
    if (!dues) return ''
    const label = gapLabel(dues[grade], now)
    if (label.kind === 'tomorrow') return copy.tomorrow
    if (label.kind === 'minutes') return copy.inMinutes(label.count)
    if (label.kind === 'hours') return copy.inHours(label.count)
    return copy.inDays(label.count)
  }

  const heading: Record<LearnStep, string> = {
    slow: copy.stepSlow(index + 1, queue.length),
    normal: copy.stepNormal(index + 1, queue.length),
    repeat: copy.stepRepeat(index + 1, queue.length),
    understand: copy.stepUnderstand(index + 1, queue.length),
    recall: copy.stepRecall(index + 1, queue.length),
    rate: copy.stepRecall(index + 1, queue.length),
    word: copy.wordsFirst,
  }

  const sentence = showTarget ? (
    followWords && spoken ? (
      spoken
    ) : (
      <p className={playing ? 'target-line playing' : 'target-line'} data-testid="target-line" lang={targetLang}>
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
  const contextNote = lineContext(copy, app, concept.id, concept.context[app])
  const glossNote = followWords
    ? [fixedPart(app, 'ui.gloss', copy.glossUnchecked), { text: copy.wordDots, clip: null }]
    : []
  const sentenceNotes: ExplainPart[] =
    step === 'slow' || step === 'normal'
      ? [contextNote, ...glossNote]
      : step === 'repeat'
        ? [contextNote, fixedPart(app, 'ui.mic', copy.micHint), ...glossNote]
        : step === 'understand'
          ? [contextNote, ...(item.isNew ? [fixedPart(app, 'ui.new', copy.newStays)] : []), ...(answered ? glossNote : [])]
          : step === 'recall' && answered
            ? [fixedPart(app, 'ui.rate', copy.rateHint), contextNote]
            : []

  return (
    <section className="stack learn practice" data-testid="practice">
      {study}
      <h2 className="eyebrow">{heading[step]}</h2>
      {playback.offline ? (
        <p className="warn" role="status">
          {copy.audioOffline}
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
                {playing ? copy.playing : copy.play}
              </button>
              <TempoSwitch value={chosen} onChange={chooseTempo} label={copy.speedTitle} slow={copy.tempoSlow} mid={copy.speed85} normal={copy.tempoNormal} />
            </div>
            <button type="button" className="button primary" onClick={goNext}>
              {copy.next}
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
          <SpeechModelStatus copy={copy} lang={targetLang} uiLang={app} />
          <div className="learn-speak" data-testid="learn-record">
            {micNote ? <p className="voice-note">{copy.micSkipped}</p> : null}
            {take?.samples && !recording && !micStarting ? (
              <RepeatFeedback
                copy={copy}
                lang={targetLang}
                uiLang={app}
                region={settings.viRegion}
                speech={target.speech}
                words={model.times}
                modelSamples={model.model?.samples ?? null}
                modelRate={model.model?.sampleRate ?? 0}
                userSamples={take.samples}
                userRate={take.sampleRate}
                modelMissing={model.missing}
                timingsPending={model.pending}
                voiceId={selectedVoice(settings, targetLang).id}
                referenceClips={model.references}
              />
            ) : null}
            {take && !take.samples && !recording ? <p role="status">{copy.pitchEmpty}</p> : null}
          </div>
          <div className={recording || !micStarting ? 'speak-actions session-action tempo-with-actions' : 'speak-actions tempo-with-actions'} data-testid="speak-actions">
            <div className="tempo-bar" data-testid="learn-actions">
              <button
                type="button"
                className="play-row"
                aria-pressed={playing}
                disabled={recording || micStarting}
                onClick={() => void hear(target.file, target.speech, chosen)}
              >
                <span className="play-mark" aria-hidden="true" />
                {playing ? copy.playing : copy.play}
              </button>
              <TempoSwitch value={chosen} onChange={chooseTempo} label={copy.speedTitle} slow={copy.tempoSlow} mid={copy.speed85} normal={copy.tempoNormal} />
            </div>
            <div className="action-row">
            {recording ? (
              <button type="button" className="button accent learn-stop" onClick={() => mic.stop()}>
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
                {take ? copy.repeatFeedback.again : copy.record}
              </button>
            )}
            {recording ? null : (
              <button type="button" className="button primary learn-next" disabled={micStarting} onClick={goNext}>
                {copy.next}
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
          <h2>{item.isNew ? copy.visibleTitle : copy.meaningPrompt}</h2>
          {item.isNew ? <p>{copy.meaningPrompt}</p> : null}
          {answered ? null : (
            <button
              type="button"
              className="play-row"
              aria-pressed={playing}
              onClick={() => void hear(target.file, target.speech, 1)}
            >
              <span className="play-mark" aria-hidden="true" />
              {playing ? copy.playingNormal : copy.play}
            </button>
          )}
          <ul className="choices">
            {choices.map((choice) => {
              const line = resolvePlayback(choice, app, settings.viRegion, prefs.tags(app))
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
          {answered ? <p className="hint">{copy.afterChoice}</p> : null}
          {answered ? (
            <div className="speak-actions session-action" data-testid="meaning-actions">
              <button
                type="button"
                className="play-row"
                aria-pressed={playing}
                onClick={() => void hear(target.file, target.speech, 1)}
              >
                <span className="play-mark" aria-hidden="true" />
                {playing ? copy.playingNormal : copy.play}
              </button>
              <button type="button" className="button primary" onClick={goNext}>
                {copy.next}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
      {step === 'recall' ? (
        <>
          <h2>{copy.recallTitle}</h2>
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
                {copy.saidIt}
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
                {playing ? copy.playingNormal : copy.play}
              </button>
            </>
          )}
          {answered ? (
            <>
              <div className="rate-grid">
                {(
                  [
                    [Rating.Again, copy.rateAgain],
                    [Rating.Hard, copy.rateSoon],
                    [Rating.Good, copy.rateLater],
                    [Rating.Easy, copy.rateMuchLater],
                  ] as const
                ).map(([grade, label]) => (
                  <button key={grade} type="button" onClick={() => void rate(grade)}>
                    <strong>{label}</strong>
                    <span>{gap(grade)}</span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
