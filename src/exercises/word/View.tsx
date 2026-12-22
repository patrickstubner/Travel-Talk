import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { InfoButton } from '../../components/InfoButton'
import { LearnCard } from '../../components/LearnCard'
import { WordTempoControl } from '../../components/WordTempo'
import type { SpeedStep } from '../../domain/speed'
import { Rating, type Grade } from '../../srs/scheduler'
import { meaningChoices } from '../../srs/day'
import { cardIdFor } from '../../srs/session'
import { wordSteps } from '../../srs/word-steps'
import { heardFile } from '../media'
import { sourceLang } from '../../domain/languages'
import type { ExerciseContext, ExerciseItem, ExerciseResult } from '../types'

type Props = {
  item: ExerciseItem
  ctx: ExerciseContext
  onDone: (result: ExerciseResult) => void
}

export function WordView({ item, ctx, onDone }: Props) {
  const [answered, setAnswered] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [wordOptions, setWordOptions] = useState<string[]>([])
  const blockRef = useRef(ctx.wordBlockIds)
  blockRef.current = ctx.wordBlockIds
  const word = ctx.catalog.word(item.id)
  const steps = wordSteps(item.isNew)
  const step = steps[0]
  const { play, halt } = ctx.playback
  const setClip = ctx.setClip
  const speech = word ? ctx.catalog.spokenCitation(word, ctx.target, ctx.region) : ''
  const sourceFile = word ? ctx.catalog.wordAudioFile(word, ctx.target, ctx.region) : ''

  useLayoutEffect(() => {
    setClip(null)
  }, [setClip])

  useEffect(() => {
    if (!word || step !== 'word') return
    const heard = heardFile(ctx.settings, ctx.target, sourceFile, 1, ctx.prefs.wordSpeed)
    void play({ file: heard.played, speech, lang: ctx.target, rate: 1 })
    return () => {
      halt()
    }
  }, [ctx.prefs.wordSpeed, ctx.settings, ctx.target, halt, play, sourceFile, speech, step, word])

  useEffect(() => {
    if (step !== 'word') return
    setWordOptions(meaningChoices(item.id, blockRef.current, sourceLang(ctx.app), ctx.region, ctx.catalog))
    setPicked(null)
    setAnswered(false)
  }, [ctx.app, ctx.catalog, ctx.region, item.id, step])

  async function hear(file: string, line: string, rate: SpeedStep): Promise<void> {
    const heard = heardFile(ctx.settings, ctx.target, file, rate, ctx.prefs.wordSpeed)
    await play({ file: heard.played, speech: line, lang: ctx.target, rate: heard.clipRate })
  }

  if (!word || step !== 'word') {
    return (
      <section className="stack" data-testid="practice-word">
        {ctx.chrome}
      </section>
    )
  }

  const entry = word
  const meaning = ctx.catalog.spokenCitation(entry, sourceLang(ctx.app), ctx.region)
  const sound = ctx.catalog.wordSound(entry, ctx.target, sourceLang(ctx.app), ctx.region)
  const playing = ctx.playback.playing
  const cardId = cardIdFor(ctx.direction, item.id)

  async function gradeWord(correct: boolean): Promise<void> {
    const review = !item.isNew && correct
    setPicked(correct ? entry.id : 'wrong')
    setAnswered(true)
    if (review) return
    const grade = correct ? Rating.Good : Rating.Again
    await ctx.commit({ kind: 'graded', cardIds: [cardId], grade })
  }

  function rate(grade: Grade): void {
    void onDone({ kind: 'graded', cardIds: [cardId], grade })
  }

  const wordTempoControl = (
    <WordTempoControl
      chosen={ctx.prefs.wordSpeed}
      title={ctx.copy.wordSpeedTitle}
      hint={ctx.copy.wordSpeedHint}
      slow={ctx.copy.speed70}
      mid={ctx.copy.speed85}
      full={ctx.copy.speed100}
      onPick={(option) => {
        if (ctx.prefs.wordSpeed === option) return
        void ctx.saveSettings({ ...ctx.settings, wordSpeed: option })
      }}
    />
  )

  return (
    <section className="stack learn practice" data-testid="practice-word">
      {ctx.chrome}
      <h2 className="eyebrow">{ctx.copy.wordsFirst}</h2>
      <div className="skip-row">
        <button type="button" className="button wide" data-testid="skip-words" onClick={() => ctx.skipWordBlock()}>
          {ctx.copy.skipWords}
        </button>
        <InfoButton
          label={ctx.copy.skipWordsInfo}
          title={ctx.copy.skipWordsTitle}
          closeLabel={ctx.copy.infoClose}
          readLabel={ctx.copy.readAloud}
          stopLabel={ctx.copy.readAloudStop}
          lang={ctx.app}
          parts={[{ text: ctx.copy.skipWordsHint, clip: null }]}
        />
      </div>
      <label className="choice">
        <input
          type="checkbox"
          checked={ctx.settings.skipWords === true}
          onChange={(event) => {
            const next = { ...ctx.settings }
            if (event.target.checked) next.skipWords = true
            else delete next.skipWords
            void ctx.saveSettings(next)
          }}
        />
        {ctx.copy.skipWordsRemember}
      </label>
      {ctx.playback.offline ? (
        <p className="warn" role="status">
          {ctx.copy.audioOffline}
        </p>
      ) : null}
      <LearnCard>
        <p className="target-line" data-testid="target-line" lang={ctx.target}>
          {speech}
        </p>
        <p className="word-read" data-testid="word-read">
          {sound.read}
        </p>
        <p className="hint" data-testid="word-ipa">
          {ctx.copy.wordIpa} {sound.ipa}
        </p>
        {answered ? <p className="gloss">{meaning}</p> : null}
      </LearnCard>
      {answered && (item.isNew || picked !== word.id) ? null : wordTempoControl}
      {answered && (item.isNew || picked !== word.id) ? null : (
        <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(sourceFile, speech, 1)}>
          <span className="play-mark" aria-hidden="true" />
          {playing ? ctx.copy.playingNormal : ctx.copy.wordReplay}
        </button>
      )}
      <h2>{ctx.copy.wordPrompt}</h2>
      <ul className="choices">
        {wordOptions.map((id) => {
          const choice = ctx.catalog.word(id)
          const label = choice ? ctx.catalog.spokenCitation(choice, sourceLang(ctx.app), ctx.region) : id
          return (
            <li key={id}>
              <button type="button" disabled={answered} onClick={() => void gradeWord(id === word.id)}>
                {label}
              </button>
            </li>
          )
        })}
      </ul>
      {answered && picked === word.id ? <p className="hint">{ctx.copy.wordRight}</p> : null}
      {answered && picked !== word.id ? <p className="hint">{ctx.copy.wordWrong(meaning)}</p> : null}
      {answered && (item.isNew || picked !== word.id) ? (
        <div className="speak-actions session-action tempo-with-actions" data-testid="word-actions">
          {wordTempoControl}
          <div className="action-row">
            <button type="button" className="play-row" aria-pressed={playing} onClick={() => void hear(sourceFile, speech, 1)}>
              <span className="play-mark" aria-hidden="true" />
              {playing ? ctx.copy.playingNormal : ctx.copy.wordReplay}
            </button>
            <button type="button" className="button primary" onClick={() => void onDone({ kind: 'practised', cardIds: [cardId] })}>
              {ctx.copy.next}
            </button>
          </div>
        </div>
      ) : null}
      {answered && !item.isNew && picked === word.id ? (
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
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
