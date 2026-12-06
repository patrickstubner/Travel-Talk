import { useId } from 'react'
import type { Lang } from '../../content/phrase'
import { UI_LANG_ENDONYM } from '../app/labels'
import { APP_LANGS, isLang } from '../domain/direction'
import { dictionaries } from '../i18n/dictionary'

/** The first screen. One language is always selected. Continue stores that language and nothing else. */
export function AppLanguageScreen({
  lang,
  onSelect,
  onContinue,
}: {
  lang: Lang
  onSelect: (lang: Lang) => void
  onContinue: () => void
}) {
  const copy = dictionaries[lang]
  const selectId = useId()
  return (
    <div className="stack" data-testid="app-language">
      <div className="app-lang-field">
        <h1>
          <label htmlFor={selectId}>{copy.appLangTitle}</label>
        </h1>
        <p className="hint" id={`${selectId}-hint`}>
          {copy.appLangHint}
        </p>
        <select
          id={selectId}
          className="app-lang-select"
          value={lang}
          aria-describedby={`${selectId}-hint`}
          onChange={(event) => {
            const next = event.target.value
            if (isLang(next)) onSelect(next)
          }}
        >
          {APP_LANGS.map((option) => {
            const endonym = UI_LANG_ENDONYM[option]
            return (
              <option key={option} value={option} lang={endonym.lang}>
                {endonym.name}
              </option>
            )
          })}
        </select>
      </div>
      <button type="button" className="button primary" onClick={onContinue}>
        {copy.appLangContinue}
      </button>
    </div>
  )
}
