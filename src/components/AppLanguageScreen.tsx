import type { Lang } from '../../content/phrase'
import { LANG_LABEL } from '../app/labels'
import { APP_LANGS } from '../domain/direction'
import { dictionaries } from '../i18n/dictionary'

/** The first screen. One language is always pressed. Continue stores that language and nothing else. */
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
  return (
    <div className="stack" data-testid="app-language">
      <h1>{copy.appLangTitle}</h1>
      <p className="hint">{copy.appLangHint}</p>
      <div className="choice-grid" role="group" aria-label={copy.appLangTitle}>
        {APP_LANGS.map((option) => (
          <button key={option} type="button" aria-pressed={lang === option} onClick={() => onSelect(option)}>
            {LANG_LABEL[option][lang]}
          </button>
        ))}
      </div>
      <button type="button" className="button primary" onClick={onContinue}>
        {copy.appLangContinue}
      </button>
    </div>
  )
}
