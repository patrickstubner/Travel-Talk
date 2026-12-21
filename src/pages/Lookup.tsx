import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { resolvePlayback } from '../content/resolve'
import { interfaceLang } from '../app/labels'
import { useCatalog } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { usePlaybackPrefs } from '../hooks/use-playback-prefs'
import { currentDirection } from '../srs/session'
import { sourceLang } from '../domain/languages'
import { RichText } from '../components/RichText'
import { AutoText, TargetText } from '../components/TargetText'
import { regionFromSettings } from '../domain/lang-options'
import { uiText } from '../content/ui-text'

export function LookupPage() {
  const catalog = useCatalog()
  const settings = useSettings()
  const prefs = usePlaybackPrefs()
  const copy = useCopy()
  const ui = interfaceLang(settings)
  const [query, setQuery] = useState('')
  const direction = currentDirection(settings.appLang, settings.targetLang)
  const hits = useMemo(() => {
    if (!catalog || !settings.appLang || !settings.targetLang || !query.trim()) return []
    const needle = query.trim().toLocaleLowerCase()
    return catalog.concepts.filter((concept) => {
      const source = resolvePlayback(concept, sourceLang(settings.appLang ?? 'de'), regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(sourceLang(settings.appLang ?? 'de')))
      const target = resolvePlayback(concept, settings.targetLang ?? settings.appLang ?? 'de', regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(settings.targetLang ?? settings.appLang ?? 'de'))
      const blob = `${source?.text ?? ''} ${target?.text ?? ''} ${uiText(concept.context, ui)}`.toLocaleLowerCase()
      return blob.includes(needle)
    })
    // `prefs.tags` reads the same settings object this memo already depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, query, settings, ui])
  if (!catalog) return null
  if (!direction || !settings.appLang || !settings.targetLang) return <p>{copy.needPair}</p>
  const app = settings.appLang
  const targetLang = settings.targetLang

  return (
    <div className="stack" data-testid="lookup">
      <h1>{copy.lookupTitle}</h1>
      <p>{copy.lookupHint}</p>
      <label>
        {copy.search}
        <input dir="auto" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {query.trim() && hits.length === 0 ? <p>{copy.noResults}</p> : null}
      {hits.length > 0 ? (
        <ul className="phrase-list">
          {hits.map((concept) => {
            const target = resolvePlayback(concept, targetLang, regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(targetLang))
            const source = resolvePlayback(concept, sourceLang(app), regionFromSettings(settings, settings.targetLang ?? 'de'), prefs.tags(sourceLang(app)))
            return (
              <li key={concept.id}>
                <Link to={`/phrase/${concept.id}`}>
                  <strong>
                    <TargetText lang={targetLang}>
                      <RichText text={target?.text ?? concept.id} />
                    </TargetText>
                  </strong>
                  <span>
                    <AutoText>
                      <RichText text={source?.text ?? ''} />
                    </AutoText>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
      <ul className="cards">
        {catalog.situations.map((situation) => (
          <li key={situation.id} className="card">
            <Link to={`/situation/${situation.id}`}>
              <strong>{uiText(situation.title, ui)}</strong>
              <span>{uiText(situation.summary, ui)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p>
        <Link to="/culture">{copy.cultureTitle}</Link>
      </p>
      <p className="hint">{copy.uncheckedCalm}</p>
    </div>
  )
}
