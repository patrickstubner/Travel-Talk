import { publicUrl } from '../public-url'
import type { Lang } from '../../content/phrase'
import { languageDef } from '../domain/languages'
import { de } from '../domain/languages/de'
import { en } from '../domain/languages/en'
import { ptBR } from '../domain/languages/pt-BR'
import { vi } from '../domain/languages/vi'
import {
  fetchVerifiedBytes,
  isCancelOrSwitchAbort,
  mayFetchModel,
  sha256Hex,
  type ModelCache,
} from './model-bytes'
import { CONTENT_WER_CORRECT, CONTENT_WER_PARTIAL, confirmedPortuguese, germanContentRate, germanGrammar, portugueseContentRate, portugueseGrammar } from './text-match'
import { VoskModel } from './vosk-client'

/**
 * Small Vosk models from https://alphacephei.com/vosk/models, each Apache 2.0.
 * The page serves a tar.gz, which is what the worker reads. The archive is
 * the upstream zip repacked with the same files and one top folder. It is not
 * rearranged. SHA-256 is of that tar.gz.
 */
export type SpeechModelFile = {
  readonly file: string
  readonly sha256: string
  readonly bytes: number
  readonly zipSha256: string
  readonly zipBytes: number
}

export const SPEECH_MODELS: Partial<Record<Lang, SpeechModelFile>> = {
  [de.code]: {
    file: 'models/vosk-model-small-de-0.15.tar.gz',
    sha256: '96239a97c3ea21a5e10dc98a64ca90b33b321174fdaf1bf23330100cee318eae',
    bytes: 46501380,
    zipSha256: 'b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43',
    zipBytes: 46499967,
  },
  [en.code]: {
    file: 'models/vosk-model-small-en-us-0.15.tar.gz',
    sha256: 'c047d1aadfde789344ba10c5b7eb05665f77bdbc71e14fa17d138d66ae2bb6d6',
    bytes: 41206105,
    zipSha256: '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498',
    zipBytes: 41205931,
  },
  [ptBR.code]: {
    file: 'models/vosk-model-small-pt-0.3.tar.gz',
    sha256: 'b0dba777c534e3adfce4c72340225182962dfc62d6dc4b4bf67dccd1bb4694dd',
    bytes: 32454947,
    zipSha256: '6e1ce909032e1afa7a88e68a3d628ecafff302bdf195befab308826c395e93b7',
    zipBytes: 32453112,
  },
  [vi.code]: {
    file: 'models/vosk-model-small-vn-0.4.tar.gz',
    sha256: '28942c7bb5cc1ec7acc8937f56817ed08a6f935c0d9adfb68804e72736932d40',
    bytes: 33657483,
    zipSha256: 'efe5c8494212110471a79befc48c79da679e5b1fc52a4ffb500222ff86d622e5',
    zipBytes: 33656337,
  },
}

const CACHE = 'travel-talk-vosk'

export type SpeechPhase = 'idle' | 'loading' | 'ready' | 'failed'

export type SpeechState = {
  phase: SpeechPhase
  progress: number
}

type Listener = (state: SpeechState) => void

type Slot = {
  state: SpeechState
  listeners: Set<Listener>
  loading: Promise<VoskModel | null> | null
  model: VoskModel | null
  abort: AbortController | null
}

const slots = new Map<Lang, Slot>()
const accepted = new Set<Lang>()
let active: Lang | null = null

function slotFor(lang: Lang): Slot {
  const found = slots.get(lang)
  if (found) return found
  const created: Slot = { state: { phase: 'idle', progress: 0 }, listeners: new Set(), loading: null, model: null, abort: null }
  slots.set(lang, created)
  return created
}

export function speechState(lang: Lang): SpeechState {
  return slotFor(lang).state
}

export function subscribeSpeech(lang: Lang, listener: Listener): () => void {
  const slot = slotFor(lang)
  slot.listeners.add(listener)
  listener(slot.state)
  return () => slot.listeners.delete(listener)
}

function publish(lang: Lang, next: SpeechState): void {
  const slot = slotFor(lang)
  slot.state = next
  for (const listener of slot.listeners) listener(next)
}

/** Unit tests must not fetch a model or start the WASM worker. */
export function speechModelsInThisRun(): boolean {
  const mode: string = import.meta.env.MODE
  return mode !== 'test'
}

export function connectionSavesData(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return connection?.saveData === true
}

function modelUrl(file: string): string {
  return new URL(publicUrl(file), window.location.href).href
}

async function browserCache(): Promise<ModelCache | null> {
  if (!('caches' in window)) return null
  try {
    const cache = await caches.open(CACHE)
    return {
      async match(url) {
        const hit = await cache.match(url)
        return hit ? hit.arrayBuffer() : null
      },
      async put(url, body) {
        await cache.put(
          url,
          new Response(body, { headers: { 'Content-Type': 'application/gzip', 'Content-Length': String(body.byteLength) } }),
        )
      },
      async drop(url) {
        await cache.delete(url)
      },
    }
  } catch {
    return null
  }
}

/** Megabytes shown before a download and again next to a stored model. */
export function speechMegabytes(bytes: number): number {
  return Math.max(1, Math.round(bytes / 1_000_000))
}

function speechModelSpec(lang: Lang): SpeechModelFile | undefined {
  return SPEECH_MODELS[lang]
}

/** Checked archives already on the device. This does not fetch. */
export async function cachedSpeechModels(): Promise<Array<{ lang: Lang; bytes: number }>> {
  const found: Array<{ lang: Lang; bytes: number }> = []
  for (const lang of Object.keys(SPEECH_MODELS) as Lang[]) {
    const spec = speechModelSpec(lang)
    if (spec && (await speechModelCached(lang))) found.push({ lang, bytes: spec.bytes })
  }
  return found
}

/** Drops one stored archive and the worker that was reading it. This does not fetch. */
export async function deleteSpeechModel(lang: Lang): Promise<void> {
  const spec = speechModelSpec(lang)
  const cache = await browserCache()
  if (cache && spec) await cache.drop(modelUrl(spec.file))
  accepted.delete(lang)
  abortSlot(lang, 'cancel')
  if (active === lang) active = null
  release(lang)
}

/** True when the checked archive for this language is already on the device. This does not fetch. */
export async function speechModelCached(lang: Lang): Promise<boolean> {
  const spec = speechModelSpec(lang)
  const cache = await browserCache()
  if (!cache || !spec) return false
  const url = modelUrl(spec.file)
  const hit = await cache.match(url)
  if (!hit) return false
  if ((await sha256Hex(hit)) === spec.sha256) return true
  await cache.drop(url)
  return false
}

function abortSlot(lang: Lang, reason: 'cancel' | 'switch'): void {
  const slot = slots.get(lang)
  slot?.abort?.abort(reason)
}

function release(lang: Lang): void {
  const slot = slots.get(lang)
  if (!slot) return
  try {
    slot.model?.terminate()
  } catch {
    // The worker may already be gone.
  }
  slot.model = null
  slot.loading = null
  slot.abort = null
  slot.state = { phase: 'idle', progress: 0 }
}

/** Stops an in-flight download and returns to the offer. Does not fetch. */
export function cancelSpeechModel(lang: Lang): void {
  accepted.delete(lang)
  abortSlot(lang, 'cancel')
  if (active === lang) active = null
  release(lang)
  publish(lang, { phase: 'idle', progress: 0 })
}

async function loadModel(lang: Lang): Promise<VoskModel | null> {
  const spec = speechModelSpec(lang)
  if (!spec) return null
  const url = modelUrl(spec.file)
  const slot = slotFor(lang)
  const controller = new AbortController()
  slot.abort = controller
  try {
    const bytes = await fetchVerifiedBytes(
      { url, sha256: spec.sha256, bytes: spec.bytes },
      {
        fetch: (input, init) => fetch(input, init),
        openCache: browserCache,
        signal: controller.signal,
        onProgress: (progress) => {
          if (active === lang) publish(lang, { phase: 'loading', progress })
        },
      },
    )
    if (!bytes || active !== lang) return null
    publish(lang, { phase: 'loading', progress: 100 })
    return VoskModel.open(url, bytes)
  } finally {
    if (slot.abort === controller) slot.abort = null
  }
}

/**
 * Start the download after the person asks, or from a checked cache.
 * A later language replaces the worker. Without a yes, this does not fetch.
 */
export function ensureSpeechModel(lang: Lang): Promise<VoskModel | null> {
  if (!speechModelsInThisRun()) return Promise.resolve(null)
  if (active && active !== lang) {
    abortSlot(active, 'switch')
    release(active)
  }
  active = lang
  if (!accepted.has(lang)) return Promise.resolve(null)
  const slot = slotFor(lang)
  if (slot.model) return Promise.resolve(slot.model)
  if (!slot.loading) {
    publish(lang, { phase: 'loading', progress: slot.state.progress })
    const pending = loadModel(lang)
      .then((next) => {
        if (slot.loading !== pending || active !== lang) {
          next?.terminate()
          return null
        }
        slot.model = next
        publish(lang, next ? { phase: 'ready', progress: 100 } : { phase: 'failed', progress: 0 })
        return next
      })
      .catch((error: unknown) => {
        if (isCancelOrSwitchAbort(error)) return null
        if (slot.loading === pending && active === lang) publish(lang, { phase: 'failed', progress: 0 })
        return null
      })
    slot.loading = pending
  }
  return slot.loading
}

/** Use the checked cache when it is there. Otherwise wait for a tap. Never fetches by itself. */
export async function prepareSpeechModel(lang: Lang): Promise<'cached' | 'offer'> {
  if (!speechModelsInThisRun()) return 'offer'
  if (await speechModelCached(lang)) {
    accepted.add(lang)
    void ensureSpeechModel(lang)
    return 'cached'
  }
  return 'offer'
}

/** The tap that allows the download for this language. saveData does not add a silent fetch. */
export function acceptSpeechModel(lang: Lang): void {
  accepted.add(lang)
  if (!mayFetchModel({ cached: false, accepted: true })) return
  void ensureSpeechModel(lang)
}

export type HeardSpeech = {
  text: string
  confidence: number | null
  /** Restricted-grammar pass, only when the German confirmation ran. */
  grammar?: { text: string; confidence: number | null } | null
}

/**
 * Recognised words, or null when the model is missing, declined, or the worker fails.
 * An empty string is a real result: the model heard no words.
 * A timeout is null, so the page keeps the rating without the words.
 */
/**
 * German confirmation pass. The free transcript is kept when the tolerant
 * German match already counts it as the sentence, or when the line has fewer
 * than two words. Otherwise a recogniser restricted to the expected words and
 * [unk] runs once. The caller scores the free text with germanContentRate and
 * the grammar result, so a grammar hit alone never confirms a sentence whose
 * free transcript is far away.
 */
async function confirmGerman(
  ready: VoskModel,
  samples: Float32Array,
  sampleRate: number,
  expected: string,
  free: HeardSpeech,
): Promise<HeardSpeech> {
  const grammarText = germanGrammar(expected)
  if (!grammarText || germanContentRate(expected, free.text) <= CONTENT_WER_CORRECT) return free
  const checked = await ready.recognize(samples, sampleRate, grammarText)
  if (!checked) return free
  return { ...free, grammar: checked }
}

export async function recognizeSpeech(
  lang: Lang,
  samples: Float32Array,
  sampleRate: number,
  expected = '',
): Promise<HeardSpeech | null> {
  if (!speechModelsInThisRun() || sampleRate <= 0 || samples.length === 0) return null
  const ready = await ensureSpeechModel(lang)
  if (!ready) return null
  const free = await ready.recognize(samples, sampleRate, null)
  if (!free) return free
  if (languageDef(lang).fairWordStars) return confirmGerman(ready, samples, sampleRate, expected, free)
  if (!languageDef(lang).portugueseSpeech) return free
  const grammarText = portugueseGrammar(expected)
  const rate = portugueseContentRate(expected, free.text, free.confidence)
  const partial = Math.abs(rate - CONTENT_WER_PARTIAL) < 1e-9
  if (!grammarText || rate <= CONTENT_WER_CORRECT || partial) return free
  const checked = await ready.recognize(samples, sampleRate, grammarText)
  return confirmedPortuguese(expected, free, checked)
}
