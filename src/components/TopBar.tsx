import { useEffect, useId, useRef, useState } from 'react'
import type { Lang } from '../domain/languages'
import { LANG_LABEL, interfaceLang } from '../app/labels'
import { useActiveTarget, useProfiles, useSaveSettings } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { APP_LANGS } from '../domain/direction'
import { contentLang, languageDef, shortLang } from '../domain/languages'
import { optionValue, regionFor, withOption } from '../domain/lang-options'
import { PERSON_LIMIT, cleanPersonName, type Settings } from '../storage/types'

export function withTarget(settings: Settings, lang: Lang): Settings {
  let appLang = settings.appLang
  let targetLang = lang
  if (lang === settings.appLang && settings.targetLang) {
    appLang = settings.targetLang
    targetLang = lang
  }
  const more = new Set(settings.moreTargets ?? [])
  if (settings.targetLang && settings.targetLang !== targetLang) more.add(settings.targetLang)
  more.delete(targetLang)
  if (appLang) more.delete(appLang)
  const next: Settings = { ...settings, appLang, targetLang }
  if (more.size > 0) next.moreTargets = [...more]
  else delete next.moreTargets
  return next
}

export function TopBar({
  askName = false,
  hidePerson = false,
  hideLang = false,
}: {
  askName?: boolean
  hidePerson?: boolean
  hideLang?: boolean
}) {
  const { people, activePersonId, add, rename, remove, switchTo } = useProfiles()
  const { addTarget } = useActiveTarget()
  const saveSettings = useSaveSettings()
  const settings = useSettings()
  const copy = useCopy()
  const ui = interfaceLang(settings)
  const active = people.find((person) => person.id === activePersonId)
  const [open, setOpen] = useState<'person' | 'lang' | null>(askName ? 'person' : null)
  const [draft, setDraft] = useState('')
  const [renameDraft, setRenameDraft] = useState(active?.name ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [nameFailure, setNameFailure] = useState<'gone' | 'full' | null>(null)
  const [nameInvalid, setNameInvalid] = useState(false)
  const [adding, setAdding] = useState(false)
  const [addingLang, setAddingLang] = useState(false)
  const addingRef = useRef(false)
  const renameTouched = useRef(false)
  const seenPersonId = useRef(active?.id)
  const personMenu = useId()
  const langMenu = useId()
  const personButton = useRef<HTMLButtonElement>(null)
  const langButton = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const unnamed = (active?.name ?? '') === ''
  const unnamedRef = useRef(unnamed)
  unnamedRef.current = unnamed

  useEffect(() => {
    const nextId = active?.id
    const switchedPerson = seenPersonId.current !== undefined && nextId !== seenPersonId.current
    if (switchedPerson) renameTouched.current = false
    if (switchedPerson || !renameTouched.current) setRenameDraft(active?.name ?? '')
    seenPersonId.current = nextId
  }, [active?.id, active?.name])

  useEffect(() => {
    if (askName) setOpen('person')
  }, [askName])

  useEffect(() => {
    if (!open) return
    const node = menuRef.current?.querySelector<HTMLElement>(unnamedRef.current ? 'input' : 'button, input')
    node?.focus()
    function onKey(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return
      renameTouched.current = false
      setRenameDraft(active?.name ?? '')
      setNameFailure(null)
      setNameInvalid(false)
      setOpen(null)
      setConfirmDelete(false)
      const back = open === 'person' ? personButton.current : langButton.current
      back?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, active?.id, active?.name, unnamed])

  const target = settings.targetLang
  const regionLang = [target, settings.appLang].find((lang) => lang && languageDef(lang).regions) ?? null
  const regionId = regionLang ? regionFor(settings.langOptions, regionLang) : ''
  const variant = regionLang
    ? (languageDef(regionLang).regions?.find((region) => region.id === regionId)?.label[contentLang(ui)] ?? '')
    : ''
  const targetText = target ? LANG_LABEL[target][ui] : copy.notSelected
  const personName = active?.name ?? ''
  const personText = personName || copy.whoTitle
  const personButtonLabel = personName ? `${copy.whoTitle}: ${personName}` : copy.whoTitle
  const showRegion = regionLang != null

  function close(): void {
    setOpen(null)
    setConfirmDelete(false)
    setAddingLang(false)
    setNameFailure(null)
    setNameInvalid(false)
    renameTouched.current = false
    setRenameDraft(active?.name ?? '')
  }

  function editRename(value: string): void {
    renameTouched.current = true
    setNameInvalid(false)
    setRenameDraft(value)
  }

  async function saveName(value: string, id: string | undefined, mode: 'rename' | 'add'): Promise<void> {
    if (!cleanPersonName(value)) {
      setNameInvalid(true)
      setNameFailure(null)
      return
    }
    setNameInvalid(false)
    setNameFailure(null)
    if (mode === 'add') {
      if (addingRef.current) return
      addingRef.current = true
      setAdding(true)
      try {
        const added = await add(value)
        if (!added) setNameFailure('full')
        else {
          setDraft('')
          close()
        }
      } finally {
        addingRef.current = false
        setAdding(false)
      }
      return
    }
    if (!id) return
    const ok = await rename(id, value)
    if (!ok) setNameFailure('gone')
    else {
      const cleaned = cleanPersonName(value) ?? ''
      close()
      renameTouched.current = false
      setRenameDraft(cleaned)
    }
  }

  return (
    <div className="top-switch" data-testid="top-switch">
      {hidePerson ? null : (
        <button
          ref={personButton}
          type="button"
          className="top-trigger"
          aria-expanded={open === 'person'}
          aria-controls={personMenu}
          aria-label={personButtonLabel}
          onClick={() => {
            if (open === 'person') close()
            else setOpen('person')
          }}
        >
          <bdi>{personText}</bdi>
        </button>
      )}
      {hideLang || !target ? null : (
        <button
          type="button"
          className="lang-chip"
          data-testid="lang-chip"
          aria-label={shortLang(target).toUpperCase()}
          onClick={() => setOpen((value) => (value === 'lang' ? null : 'lang'))}
        >
          {shortLang(target).toUpperCase()}
        </button>
      )}
      {hideLang ? null : (
        <button
          ref={langButton}
          type="button"
          className="top-trigger"
          aria-expanded={open === 'lang'}
          aria-controls={langMenu}
          aria-label={variant ? `${copy.targetLangTitle}: ${targetText}, ${variant}` : `${copy.targetLangTitle}: ${targetText}`}
          onClick={() => setOpen((value) => (value === 'lang' ? null : 'lang'))}
        >
          {variant ? `${targetText} · ${variant}` : targetText}
        </button>
      )}
      {!hidePerson && open === 'person' ? (
        <div ref={menuRef} id={personMenu} className="top-menu" role="group" aria-label={copy.whoTitle}>
          {people.map((person) =>
            person.name ? (
              <button
                key={person.id}
                type="button"
                aria-pressed={person.id === active?.id}
                onClick={() => {
                  void switchTo(person.id)
                  close()
                }}
              >
                <bdi>{person.name}</bdi>
              </button>
            ) : null,
          )}
          {active && active.name === '' ? (
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                void saveName(renameDraft, active.id, 'rename')
              }}
            >
              <label>
                {copy.personNameAsk}
                <input value={renameDraft} maxLength={40} onChange={(event) => editRename(event.target.value)} />
              </label>
              <button type="submit" className="button primary">
                {copy.personSave}
              </button>
            </form>
          ) : active ? (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void saveName(renameDraft, active.id, 'rename')
              }}
            >
              <label>
                {copy.personRename}
                <input value={renameDraft} maxLength={40} onChange={(event) => editRename(event.target.value)} />
              </label>
              <button type="submit">{copy.personRename}</button>
            </form>
          ) : null}
          {active?.name && people.length < PERSON_LIMIT ? (
            <form
              data-testid="add-person"
              onSubmit={(event) => {
                event.preventDefault()
                void saveName(draft, undefined, 'add')
              }}
            >
              <label>
                {copy.personAdd}
                <input value={draft} maxLength={40} onChange={(event) => setDraft(event.target.value)} />
              </label>
              <button type="submit" disabled={adding}>
                {copy.personAdd}
              </button>
            </form>
          ) : null}
          {active?.name && people.length >= PERSON_LIMIT ? <p>{copy.personLimit}</p> : null}
          {nameInvalid ? <p role="alert">{copy.personNameEmpty}</p> : null}
          {nameFailure === 'gone' ? <p role="alert">{copy.personGone}</p> : null}
          {nameFailure === 'full' ? <p role="alert">{copy.personLimit}</p> : null}
          {active?.name ? (
            confirmDelete ? (
              <div>
                <p>{copy.personDeleteAsk}</p>
                <button
                  type="button"
                  className="button clay"
                  onClick={() => {
                    const id = active.id
                    close()
                    void remove(id)
                  }}
                >
                  {copy.personDelete}
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)}>
                {copy.personDelete}
              </button>
            )
          ) : null}
          <p className="hint">{copy.whoCount(people.length)}</p>
          <p className="hint person-shared">{copy.whoShared}</p>
        </div>
      ) : null}
      {!hideLang && open === 'lang' ? (
        <div ref={menuRef} id={langMenu} className="top-menu" role="group" aria-label={copy.targetLangTitle}>
          <div className="choice-grid" role="group" aria-label={copy.targetLangTitle}>
            {APP_LANGS.map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={target === lang}
                onClick={() => {
                  void saveSettings(withTarget(settings, lang))
                  close()
                }}
              >
                {LANG_LABEL[lang][ui]}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setAddingLang((value) => !value)}>
            {copy.addLanguage}
          </button>
          {addingLang ? (
            <div className="choice-grid" role="group" aria-label={copy.addLanguage}>
              {APP_LANGS.filter((lang) => lang !== settings.appLang && lang !== target && !(settings.moreTargets ?? []).includes(lang)).map(
                (lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      void addTarget(lang)
                      close()
                    }}
                  >
                    {LANG_LABEL[lang][ui]}
                  </button>
                ),
              )}
            </div>
          ) : null}
          {showRegion && regionLang ? (
            <div className="choice-grid" role="group" aria-label={copy.viRegion}>
              {(languageDef(regionLang).regions ?? []).map((region) => (
                <button
                  key={region.id}
                  type="button"
                  aria-pressed={optionValue(settings.langOptions, regionLang, 'region') === region.id}
                  onClick={() =>
                    void saveSettings({
                      ...settings,
                      langOptions: withOption(settings.langOptions, regionLang, 'region', region.id),
                    })
                  }
                >
                  {region.label[contentLang(ui)] ?? region.id}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
