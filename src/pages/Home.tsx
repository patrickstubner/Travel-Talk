import { Link } from 'react-router-dom'
import { LanguageChoice } from '../components/LanguageChoice'
import { OfflineOffer } from '../components/OfflineOffer'
import { StudyProgress } from '../components/StudyProgress'
import { useCards, useCatalog, useProgressMeta, useSaveSettings } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { completeSettings, isOnboarded } from '../domain/settings'
import { sourceLang } from '../domain/languages'
import { buildDay, dueWordCount, missingKeyword } from '../srs/day'
import { currentDirection, dueConcepts, orderedConcepts, usableConcepts } from '../srs/session'
import { regionFromSettings } from '../domain/lang-options'

export function HomePage() {
  const catalog = useCatalog()
  const cards = useCards()
  const { repaired } = useProgressMeta()
  const saveSettings = useSaveSettings()
  const settings = useSettings()
  const copy = useCopy()
  if (!catalog) return null
  const direction = currentDirection(settings.appLang, settings.targetLang)
  const onboarded = isOnboarded(settings)

  if (!onboarded || !direction || !settings.appLang || !settings.targetLang) {
    return (
      <LanguageChoice
        settings={settings}
        copy={copy}
        ui={settings.appLang ?? 'de'}
        mode="onboarding"
        onChange={(patch) => {
          const next = { ...settings, ...patch, onboarded: false }
          void saveSettings(next.appLang && next.targetLang ? completeSettings(next) : next)
        }}
        onContinue={() => {
          if (!settings.appLang || !settings.targetLang || settings.appLang === settings.targetLang) return
          void saveSettings(completeSettings({ ...settings, onboarded: true }))
        }}
      />
    )
  }

  const usable = usableConcepts(orderedConcepts(catalog), settings.appLang, settings.targetLang, regionFromSettings(settings, settings.targetLang ?? 'de'))
  const now = new Date()
  const due = dueConcepts(usable, cards, direction, now).length + dueWordCount(cards, direction, now, catalog)
  const planned = buildDay(usable, cards, direction, now, 'new', settings.skipWords === true, catalog)
  const fresh = planned.items.filter((item) => item.kind === 'sentence').length
  const coming = fresh + planned.waiting
  const words = planned.items.filter((item) => item.kind === 'word').length
  const appLang = settings.appLang
  const waiting = appLang ? usable.find((concept) => missingKeyword(concept.id, cards, direction, sourceLang(appLang), regionFromSettings(settings, settings.targetLang ?? 'de'), catalog)) : undefined
  const missing = waiting && appLang ? missingKeyword(waiting.id, cards, direction, sourceLang(appLang), regionFromSettings(settings, settings.targetLang ?? 'de'), catalog) : null
  const skipped = catalog.concepts.length - usable.length

  return (
    <div className="stack" data-testid="start">
      <h1>{copy.learnToday}</h1>
      {repaired ? <p role="status">{copy.cardsReset(repaired)}</p> : null}
      {!settings.voiceHintSeen ? (
        <p className="voice-note" role="status">
          {copy.voiceHint}{' '}
          <button type="button" onClick={() => void saveSettings({ ...settings, voiceHintSeen: true })}>
            {copy.voiceHintClose}
          </button>
        </p>
      ) : null}
      <OfflineOffer />
      <StudyProgress cards={cards} copy={copy} variant="full" lang={appLang} now={now} />
      <p>{copy.startLead(fresh === 0 ? 0 : coming, due, fresh === 0 ? planned.waiting : 0)}</p>
      {words > 0 ? <p>{copy.todayWords(words)}</p> : null}
      {missing ? <p>{copy.missingWord(missing)}</p> : null}
      <Link className="button primary" to="/practice">
        {copy.learnToday}
      </Link>
      <p className="hint">{copy.sessionLength}</p>
      <Link className="menu-card" to="/practice?kind=review">
        <strong>{copy.reviewTitle}</strong>
        <span>{due === 0 ? copy.reviewNone : copy.reviewCard(due)}</span>
      </Link>
      <Link className="menu-card" to="/practice?kind=new">
        <strong>{copy.learnNew}</strong>
        <span>{fresh === 0 && planned.waiting > 0 ? copy.sentencesAfterWords(planned.waiting) : coming === 0 ? copy.noNewToday : copy.learnNewHint}</span>
      </Link>
      <Link className="menu-card" to="/lookup">
        <strong>{copy.lookupCard}</strong>
        <span>{copy.lookupHint}</span>
      </Link>
      <Link className="menu-card" to="/show">
        <strong>{copy.showCard}</strong>
        <span>{copy.showHint}</span>
      </Link>
      {skipped > 0 ? <p className="hint">{copy.missingLine}</p> : null}
      <p className="hint">{copy.uncheckedCalm}</p>
    </div>
  )
}
