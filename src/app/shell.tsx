import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { Lang } from '../../content/phrase'
import { AppLanguageScreen } from '../components/AppLanguageScreen'
import { TopBar } from '../components/TopBar'
import { isOnboarded } from '../storage/types'
import { readNavigatorUiLang } from './initial-ui-lang'
import { htmlLang } from './labels'
import { useApp } from './state'
import { UiLangOverride, useCopy, useInterfaceLang, useSettings } from './use-copy'

export function Shell() {
  const { snapshot } = useApp()
  const settings = useSettings()
  const personId = snapshot?.activePersonId
  const [picked, setPicked] = useState<{ personId: string; lang: Lang } | null>(null)
  const needsAppLanguage = Boolean(snapshot && personId) && !isOnboarded(settings) && settings.appLang == null
  const browserLang = readNavigatorUiLang(typeof navigator === 'undefined' ? undefined : navigator)
  const draftLang = picked && personId && picked.personId === personId ? picked.lang : browserLang
  return (
    <UiLangOverride.Provider value={needsAppLanguage ? draftLang : null}>
      <ShellFrame
        needsAppLanguage={needsAppLanguage}
        draftLang={draftLang}
        onDraftLang={(lang) => {
          if (!personId) return
          setPicked({ personId, lang })
        }}
      />
    </UiLangOverride.Provider>
  )
}

function ShellFrame({
  needsAppLanguage,
  draftLang,
  onDraftLang,
}: {
  needsAppLanguage: boolean
  draftLang: Lang
  onDraftLang: (lang: Lang) => void
}) {
  const { catalogOk, snapshot, storageError, saveSettings } = useApp()
  const settings = useSettings()
  const copy = useCopy()
  const ui = useInterfaceLang()
  const location = useLocation()
  const showMode = location.pathname.startsWith('/show')
  const active = snapshot?.people?.find((person) => person.id === snapshot.activePersonId)
  const needsName = Boolean(active && active.name === '') && !needsAppLanguage

  useEffect(() => {
    document.documentElement.lang = htmlLang(ui)
  }, [ui])

  if (!catalogOk) {
    return (
      <p className="banner" role="alert">
        Katalog
      </p>
    )
  }
  if (storageError) {
    return (
      <p className="banner" role="alert">
        {copy.storageError}
      </p>
    )
  }
  if (!snapshot || !active) return <p className="banner">{copy.loading}</p>

  return (
    <div className={showMode ? 'app show-mode' : 'app'}>
      <a className="skip" href="#inhalt">
        {copy.skip}
      </a>
      <header className="top">
        <p className="brand">{copy.appName}</p>
        <p className="version">{copy.version}</p>
      </header>
      <TopBar askName={needsName} hidePerson={showMode && !needsName} hideLang={!isOnboarded(settings)} />
      <div className="layout">
        <nav className="nav" aria-label={copy.appName}>
          <NavLink to="/" end>
            {copy.nav.today}
          </NavLink>
          <NavLink to="/lookup">{copy.nav.lookup}</NavLink>
          <NavLink to="/show">{copy.nav.show}</NavLink>
          <NavLink to="/settings">{copy.nav.settings}</NavLink>
        </nav>
        <main id="inhalt">
          {needsAppLanguage ? (
            <AppLanguageScreen
              lang={draftLang}
              onSelect={onDraftLang}
              onContinue={() => {
                void saveSettings({ ...settings, appLang: draftLang })
              }}
            />
          ) : needsName ? (
            <p className="hint" data-testid="name-ask">
              {copy.personNameHint}
            </p>
          ) : (
            <Outlet key={snapshot.activePersonId} />
          )}
        </main>
      </div>
    </div>
  )
}
