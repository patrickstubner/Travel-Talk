import { useEffect, useState } from 'react'
import { voiceProgress } from '../audio/offline'
import { selectedVoice, voicesFor, voicesKeptByOthers } from '../audio/voices'
import { LANG_LABEL } from '../app/labels'
import { useProfiles, useSaveSettings } from '../app/providers'
import { useCopy, useSettings } from '../app/use-copy'
import { VoiceOfflineButton } from './VoiceOffline'

/** Offers the previous voice when it is already on the device. */
export function OfflineOffer() {
  const { people, activePersonId, ready } = useProfiles()
  const saveSettings = useSaveSettings()
  const settings = useSettings()
  const copy = useCopy()
  const lang = settings.targetLang
  const current = lang ? selectedVoice(settings, lang) : null
  const [previousId, setPreviousId] = useState<string | null>(null)
  useEffect(() => {
    if (!lang || !current) return
    let live = true
    const others = voicesFor(lang).filter((voice) => voice.id !== current.id)
    void (async () => {
      const ready: string[] = []
      let legacy: string | null = null
      for (const voice of others) {
        const progress = await voiceProgress(lang, voice)
        if (progress.total > 0 && progress.have === progress.total) {
          ready.push(voice.id)
          if (voice.legacy) legacy = voice.id
        }
      }
      if (live) setPreviousId(legacy ?? ready[0] ?? null)
    })()
    return () => {
      live = false
    }
  }, [lang, current])
  if (!ready || !lang || !current) return null
  const ui = settings.appLang ?? 'de'
  const retainIds = voicesKeptByOthers(people, activePersonId, lang)
  return (
    <section className="stack" aria-label={copy.offlineLoad}>
      <p className="hint">{LANG_LABEL[lang][ui]}</p>
      <VoiceOfflineButton
        lang={lang}
        voice={current}
        copy={copy}
        dropOnSuccess
        pendingNote={copy.offlineReload}
        retainIds={retainIds}
        helpLang={settings.appLang ?? undefined}
        onKeepPrevious={
          previousId
            ? () => {
                void saveSettings({ ...settings, voices: { ...settings.voices, [lang]: previousId } })
              }
            : undefined
        }
      />
    </section>
  )
}
