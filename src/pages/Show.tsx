import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { conceptsForSituation, resolvePlayback } from '../content/resolve'
import { directionId } from '../domain/direction'
import { sourceLang } from '../domain/languages'
import { speedPercent } from '../domain/speed'
import { useCards, useCatalog } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { fixedPart } from '../hooks/explain-parts'
import { usePhrasePlayback } from '../hooks/use-phrase-playback'
import { usePlaybackPrefs } from '../hooks/use-playback-prefs'
import { InfoButton } from '../components/InfoButton'
import { KaraokeLine } from '../components/KaraokeLine'
import { RichText } from '../components/RichText'
import { TargetText } from '../components/TargetText'
import { linksFor } from '../content/word-links'
import { cardIdFor } from '../srs/session'
import { regionFromSettings } from '../domain/lang-options'

export function ShowPage() {
  const { conceptId } = useParams()
  const catalog = useCatalog()
  const cards = useCards()
  const settings = useSettings()
  const copy = useCopy()
  const prefs = usePlaybackPrefs()
  const app = settings.appLang
  const targetLang = settings.targetLang
  const direction = app && targetLang ? directionId(sourceLang(app), targetLang) : null
  const [gloss, setGloss] = useState(false)
  const [note, setNote] = useState(false)
  const list = useMemo(() => {
    if (!catalog) return []
    if (!conceptId) return conceptsForSituation(catalog, 'emergency')
    const concept = catalog.concepts.find((item) => item.id === conceptId)
    const situationId = concept?.situationIds[0]
    return situationId ? conceptsForSituation(catalog, situationId) : conceptsForSituation(catalog, 'emergency')
  }, [catalog, conceptId])
  const initial = Math.max(0, list.findIndex((item) => item.id === conceptId))
  const [index, setIndex] = useState(initial)
  const concept = list[index] ?? list[0]
  const stored = direction && concept ? cards.find((card) => card.cardId === cardIdFor(direction, concept.id)) : undefined
  const playback = usePhrasePlayback(concept, { card: stored })
  const target = concept && targetLang ? resolvePlayback(concept, targetLang, regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(targetLang)) : undefined
  const source = concept && app ? resolvePlayback(concept, sourceLang(app), regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(sourceLang(app))) : undefined
  const followWords = prefs.highlightWords
  const links = useMemo(() => {
    if (!followWords || !concept || !target || !source || !app || !targetLang) return []
    return linksFor(concept.id, targetLang, sourceLang(app), target.speech, source.speech, settings)
  }, [app, concept, followWords, settings, source, target, targetLang])
  if (!catalog) return null
  if (!direction || !app || !targetLang) return <p>{copy.needPair}</p>
  if (!concept) return <p>{copy.noResults}</p>
  const percent = speedPercent(playback.speed)
  const playing = playback.playing

  return (
    <section className="stack show" data-testid="show">
      <div className="for-other-row">
        <p className="for-other">{copy.forOther}</p>
        {app ? (
          <InfoButton
            label={copy.infoOpen}
            title={copy.aboutLine}
            closeLabel={copy.infoClose}
            readLabel={copy.readAloud}
            stopLabel={copy.readAloudStop}
            lang={app}
            parts={[fixedPart(app, 'ui.show', copy.showPurpose), ...(followWords ? [{ text: copy.wordDots, clip: null }] : [])]}
          />
        ) : null}
      </div>
      {playback.offline ? (
        <p className="warn" role="status">
          {copy.audioOffline}
        </p>
      ) : null}
      {followWords && target ? (
        <KaraokeLine
          heading
          lang={targetLang}
          speech={target.speech}
          gloss={gloss && source ? source.speech : null}
          links={gloss ? links : []}
          times={playback.times}
          seconds={playing ? playback.seconds : null}
          note={gloss ? copy.glossUnchecked : undefined}
          template={target.text}
        />
      ) : (
        <>
          <h1>
            <TargetText lang={targetLang} as="span" className="target-line" testId="target-line">
              <RichText text={target?.text ?? ''} />
            </TargetText>
          </h1>
          {gloss && source ? (
            <p className="gloss">
              <RichText text={source.text} />
            </p>
          ) : null}
        </>
      )}
      {note && settings.personalNote ? <p className="note">{settings.personalNote}</p> : null}
      <div className="row">
        <button type="button" onClick={() => setIndex((value) => (value - 1 + list.length) % list.length)}>
          {copy.back}
        </button>
        <button type="button" onClick={() => setIndex((value) => (value + 1) % list.length)}>
          {copy.next}
        </button>
        <button type="button" className="play-row" aria-pressed={playing} onClick={() => void playback.play()}>
          <span className="play-mark" aria-hidden="true" />
          {playing ? copy.playing : copy.play}
        </button>
        <p className="speed-now">{copy.speedShown(percent)}</p>
        <button type="button" onClick={() => setGloss((value) => !value)}>
          {gloss ? copy.hideGloss : copy.showGloss}
        </button>
        {settings.personalNote ? (
          <button type="button" onClick={() => setNote((value) => !value)}>
            {note ? copy.hideNote : copy.showNote}
          </button>
        ) : null}
      </div>
      <label>
        {copy.situations}
        <select value={concept.id} onChange={(event) => setIndex(list.findIndex((item) => item.id === event.target.value))}>
          {list.map((item) => {
            const line = resolvePlayback(item, targetLang, regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(targetLang))
            return (
              <option key={item.id} value={item.id}>
                {line?.text ?? item.id}
              </option>
            )
          })}
        </select>
      </label>
      <p>
        <Link to={`/phrase/${concept.id}`}>{copy.back}</Link>
      </p>
    </section>
  )
}
