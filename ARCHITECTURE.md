# ARCHITECTURE.md – Travel Talk

Stand 11.12.2026, current app version 1.2.1, base `main` `41d3e5d73d8c9cca0c4145041ca2960b0b047a77`. The body below was derived from `main` = `8ae1686` (then 0.10.2) with codebase-memory-mcp, ast-grep and rg, and checked again on 11 Dec 2026. IndexedDB schema is versions 1–4. Version 4 rewrites progress keys from a direction (`de-vi:…`) to the target language (`vi:…`) and copies the previous rows into `personCardsV3` for one release. That table is removed in the next schema version after the release that ships version 4, not in a patch of that release. Unrecognised rows stay in `personCards`. The ts-fsrs 6 card is built in memory; stored rows keep the 1.0.1 field names. R1 (journeys, `renderWithApp`) is on main as `5b7eebf`. R2 (#60, merged as #93) puts the language registry in `src/domain` and makes that folder a leaf. R3 (#61, merged as #94) adds `usePlaybackPrefs`, `usePhrasePlayback` and `useRepeatTake`. R4 (#62) replaces `AppProvider` with Catalog, Profiles, Settings and Progress. R5 (#63) splits Practice into `useStudySession` and the phrase and word exercise modules. R6 (#64) puts words and word sounds on `catalogSchema`, generates `content/index.generated.ts`, and reads them through `createQueries`. `dependency-cruiser` reports 0 cycles and 0 errors. `pages-use-hooks` and `ui-no-content-data` are errors. `components-are-dumb` stays a warning.

The shell shows an app-language screen before the name and before onboarding when the active person has no `appLang` and is not onboarded (`src/app/shell.tsx`, `src/components/AppLanguageScreen.tsx`). The selected language comes from `resolveInitialUiLang` (`src/app/initial-ui-lang.ts`): `navigator.languages` in order, then `navigator.language`, otherwise English. The screen is one native dropdown. Options are the endonyms in `UI_LANG_ENDONYM`, listed from `APP_LANGS`. Continue writes `settings.appLang` through `saveSettings`. It does not set `targetLang` or `onboarded`. An onboarded person, including an older row with both languages and no flag and a legacy `pairId`, never sees that screen. The learning-language screen no longer repeats the app-language group. Settings still does, as buttons. The name step is the person menu in `TopBar`: the question is the field label, and Continue is the primary button. Spec: `docs/app-language-first.md`. R7 (#65) stores language-specific choices in `Settings.langOptions`, splits UI strings into `src/i18n/<code>.ts`, and requires `dir` on every registry language. Hidden `ar-XB` is the RTL pseudo-language for tests.

## Überblick
```
content/ (Daten: Situationen, Sätze, Wörter, Kultur, Glossar)      public/audio/<lang>/ (m4a-Clips, manifest.json)
        │                                                                  │
        ▼                                                                  ▼
src/content (load, resolve, word-links) ──► src/app/providers.tsx  Catalog, Profiles, Settings, Progress ◄── repository
src/domain (registry, settings, voices, speed, profile) │  useCatalog / useProfiles / useSettings / useCards   │
src/app/audio-lifecycle.tsx  stopClip, forgetVoiceIfUnused ◄── profile events
src/storage (Dexie-Repository, Import)  ◄─────┤                                              src/pitch (Analyse im Worker)
src/srs (FSRS-Planung, Sitzung, Wortschritte)  ▼
                         src/pages (Routen) + src/components (Darstellung)
                         src/pwa (Service Worker, Home-Bildschirm), src/i18n (UI-Texte)
```

## Module (src/)
| Ordner | Inhalt |
|---|---|
| `app/` | `router.tsx` (Hash-Router), `shell.tsx`, `providers.tsx` (Catalog, Profiles, Settings, Progress), `audio-lifecycle.tsx`, `use-copy.ts` (`useCopy`), `labels.ts` |
| `pages/` | Home, Lookup, Situation, Phrase, Practice, Show, Culture, Settings |
| `components/` | TopBar, LearnCard, RepeatFeedback, KaraokeLine, TempoSwitch, WordTempo, LanguageChoice, VoiceOffline, AddToHomeScreen u. a. |
| `content/` | Katalog laden, prüfen und abfragen (`load.ts`, `resolve.ts`, `queries.ts`, `word-links.ts`, `report.ts`) |
| `domain/` | Language registry (`languages.ts`, `languages/<code>.ts`), schema, settings, speed steps, voice list, clip revision, pairs, direction. Imports nothing outside `src/domain` except zod. |
| `storage/` | `ProgressRepository` mit `DexieProgressRepository` (Dexie-DB `TravelDB`, Schema-Versionen 1–3) und `MemoryProgressRepository`, Import/Migration (`import.ts`), Typen und `coerceSettings` (`types.ts`) |
| `srs/` | Planung mit ts-fsrs, Tagesgrenzen, Sitzung, Wortschritte |
| `audio/` | Wiedergabe, Tempo, Offline-Laden der Stimmen, Aufnahme, Ausrichtung |
| `pitch/` | Tonhöhe und Satzbewertung (Web Worker `analyze.worker.ts`) |
| `speech/` | (1.0.0) On-device speech recognition: Vosk worker client, model download with SHA-256 check and cache, word matching (`text-match.ts`), model status |
| `hooks/` | `usePlaybackPrefs`, `usePhrasePlayback`, `useRepeatTake`, `useModelClip` (R3). `useStudySession` (R5) plans the day and writes practice cards. `useRepeatScore` (1.0.0): pitch analysis plus speech recognition to bars and five stars |
| `exercises/` | Plug-ins `phrase` and `word` (`EXERCISES`). `planDay` is pure and calls `srs/day.ts`. A new type is a folder plus one registry entry. Dialogue is R8. |
| `pwa/` | Cache-Regeln, Home-Bildschirm |
| `i18n/` | UI-Wörterbuch |

Ausserhalb von `src/`: `content/` (Inhalte als TS-Daten), `public/audio/` (Clips), `tools/` (Python/TS-Werkzeuge für Audio, nicht im Bundle), `e2e/` (Playwright), `docs/` (audio.md, SECURITY.md, Screenshots).

Unit tests run with Rstest (`@rstest/core`) and happy-dom. Playwright covers journeys, layout, and offline. The app build stays on Rsbuild.

## Routen (`src/app/router.tsx`)
`/`, `lookup`, `situation/:situationId`, `phrase/:conceptId`, `practice`, `show`, `show/:conceptId`, `culture`, `culture/:noteId`, `settings`.

## Datenfluss
- **Inhalte:** `content/situations/`, `content/phrases/`, `content/words/` and the other content modules → `tools/gen-content-index.ts` → `content/index.generated.ts` → `src/content/load.ts` (`tryLoadCatalog`) → `createQueries` → `CatalogProvider` → Seiten (`useCatalog`). Pages, components, and exercise views do not import the `content/` data folder.
- **Lernstand und Einstellungen:** Seiten → `useSettings` / `useCards` / `useProfiles` → `DexieProgressRepository` (IndexedDB). Cards for the active person are loaded, then the active target language is what `useCards` returns. Settings export and backup read `useAllCards()`, which is not filtered by target. Reading still goes through `coerceSettings` (allowlist), including `perTarget`.
- **Audio:** Phrase, Show and the practice modules call `usePhrasePlayback`, which calls `src/audio/player.ts` → `public/audio/<lang>/…` (Tempo 70/85/100 % als eigene Dateien). A new person still starts on `auto`, so a new line is heard at 70 %. Stimmen werden mit «Für offline laden» in den Cache geholt, nicht beim Installieren.
- **Üben:** `PracticePage` reads `useStudySession`. The session calls `planDay`, which calls `buildDay`. The phrase module owns slow, repeat, understand, recall and rate. The word module owns the word step. Only the session writes a card. Card ids stay `cardIdFor`. The five stars stay in `RepeatFeedback` via `useRepeatScore`.
- **Nachsprechen:** The record button calls `useRepeatTake`. The microphone starts only then → `src/audio/recorder.ts` → `src/pitch` (Worker) → `RepeatFeedback`. The object URL is revoked when the take is dropped. Nichts verlässt das Gerät.
- **Offline:** `workbox-build` erzeugt den Service Worker nach dem Build. Er cacht die Oberfläche, Audio nur auf Anforderung.

## Bekannte Strukturprobleme (Grundlage der Issues #59–#70)
- The single `AppProvider` / `useApp` context is gone (R4, #62). Catalog, profiles, settings and cards are separate contexts. Saving a card does not render the top bar again.
- The `storage` ↔ `audio` cycle is gone. Settings, speed steps, the voice list, and `isBundledVoiceId` live in `src/domain`. `storage` imports those instead of `audio`. `audio/explain.ts` reads `htmlLang` from the registry, not from `app/labels`. `dependency-cruiser` (`pnpm run depcheck`) reports 0 cycles and 0 errors. A type-only cycle between `content/gloss.ts` and `content/gloss-transport.ts` was broken by `content/gloss-side.ts`.
- `Lang` comes from the registry. `content/phrase.ts` re-exports it for this release. R7 (#65) adds `langOptions`, one i18n file per language, RTL, and J9.
- `pages-use-hooks` is an error for every page, including Practice (R5, #63). `ui-no-content-data` is an error (R6, #64): no page, component, or `src/exercises/*/View.tsx` imports the `content/` data folder. Exercise modules other than the view may still import services. Components may still import services (`components-are-dumb` stays a warning). `hooks/explain-parts.ts` stays, because Phrase, Show and Situation still use it. `src/content/settings-lists.ts` is gone. Settings reads language options from the registry (`LanguageDef.options`).

## Weitere Doku
- `docs/audio.md` (Audio bauen, Stimmen, Lizenzen), `docs/SECURITY.md` (Abhängigkeiten, Eingaben), `README.md` (Inhalte, Regeln für neue Sätze und Sprachen).
- The architecture plan from 13 Nov 2026 (ADR-001 to ADR-004, bausteine, test plan, schedule from 27 Nov) is in `docs/architektur/` (merged in #72). Issues #59–#70 summarise it.
