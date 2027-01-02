# STATUS.md – Stand 21.12.2026, app version 1.2.1. Older notes below keep their original dates.

## Addendum 2 January 2027: optional German device voice for listening (draft)
Branch `feat/device-german-voices`, based on main `4360366`. Version 1.2.3.
- Done: settings option for local German device voices (de-CH first), preview, stored in Settings.langOptions.de, docs/audio.md, i18n, tests.
- Open: CI and independent review by Stabschef; merge only after the owner's approval. The bundled female voice is not replaced.

## Addendum 2 January 2027: fairer German star rule (draft)
Branch `feat/german-fair-stars`, based on main `4360366`. Version 1.2.2.
- Done: German word-first stars behind `fairWordStars`, tolerant German word matching with the grammar safeguard, joined Vosk result segments, German rhythm against the better of the slow and normal reference, wider German melody bands, docs, help text, tests.
- Open: CI and independent review by Stabschef; merge only after the owner's approval.

## Addendum 1 January 2027: prompt cache stability
Branch `docs/prompt-cache-stability`, based on main `eaba3ed4cc574bbfa10c992ef4ccef1df603e85c`. Documentation only.
- Done: added the "Prompt cache stability (token saving)" section to `AGENTS.md`.
- Open: CI and independent review by Stabschef; merge only the exact approved head.
- Tools: Git, GitHub CLI (`gh`), ripgrep and gitleaks locally; no cloud agent.

## Addendum 21 Dec 2026: R7 generic languages (#65)

Based on main `5b5279aa26242823ace62713f8e7f57f308b2784`. Not merged from this note.

- `Settings.langOptions` replaces `addressVi`, `addressPt`, `addressDe`, `ptSpeaker`, `viContact`, and `viRegion`. Old rows and format 3 files migrate on load. Export format 4 writes `langOptions`. Format 3 stays importable. Older format 4 files with the previous fields still import. Values are checked against registry choices.
- UI strings live in `src/i18n/<code>.ts`. `dictionaries` follows the registry. Hidden `ar-XB` is generated from German for RTL tests and is never chosen from the browser.
- Every language has a required `dir`. The shell sets `<html lang dir>` from the active UI language. Target lines use `TargetText`. CSS uses logical properties. `pnpm run lint:css` runs in CI.
- `splitWords(text, lang)` uses `Intl.Segmenter` when that language sets `wordSplit: 'segmenter'`. `resolveInitialUiLang` still picks the first supported app language. `effectiveUiLang` keeps a manual choice.
- Vietnamese source lines use `langOptions.vi.region` when Vietnamese is the app language and the learning language has no regions.
- Format 3 and format 4 import accept only listed languages. Hidden `ar-XB` stays a local test activation.
- Content lookups map `ar-XB` through `contentLang`, so practice and word links read German forms instead of crashing.
- Checklist: `docs/new-language.md`. Security review: `docs/SECURITY.md` (section R7).
- Verification on Node 24: `pnpm run lint`, `pnpm run lint:css`, `pnpm run depcheck` (0 errors, 23 existing warnings), `pnpm run typecheck`, `pnpm test` (516 passed), `pnpm run check:index`, `pnpm run check:content`, `pnpm run build`, `pnpm run test:overflow` (27 passed, including J5 with a format 3 file and J9), `pnpm audit --audit-level=moderate` (no known vulnerabilities). The language-literal check returned 0 matches.

## Addendum 1 January 2027: dependency security fixes

Branch `fix/dependency-security-audit`, based on main `eaba3ed4cc574bbfa10c992ef4ccef1df603e85c`. Separate from the prompt cache documentation PR #127.

- Done: updated transitive dependencies to clear the dependency audit. Details: [docs/SECURITY.md](docs/SECURITY.md). No application code change and no app version bump.
- Checks: frozen-lockfile install, lint, CSS lint, dependency check (0 errors, 23 existing warnings), content index check, content check, typecheck, tests (516/516 in 92 files), and build passed. `pnpm audit --audit-level=moderate`: no known vulnerabilities.
- Open: CI and independent review by Stabschef; merge only the exact approved head. The project owner must also approve the major `glob` update before merging.
- Tools: Git, GitHub CLI (`gh`), ripgrep, pnpm, Python, and gitleaks locally; no cloud agent. Ripgrep located override references, and pnpm updated the lockfile and produced the audit results.

## Addendum 18 Dec 2026: Rstest and semver advisories

Based on main `efa55d17477378c93030d1cdc2b83f4fe2e5147d`. Not merged from this note.

- Unit tests run with `@rstest/core` 0.12.6. Vitest and `vite` are gone. `pnpm-lock.yaml` has no `vite` entry, which closes GHSA-p4f5-76q4-ffq7. Clip tests use `rstest.clips.config.ts` with one worker.
- `happy-dom` stays 21.0.4. The optional peer range on `@rstest/core` is `^20.8.3`. Rstest 0.12.6 prebundles happy-dom 20 and 21, and the unit suite passed, so 21.0.4 was kept. `pnpm.peerDependencyRules.allowedVersions` allows that major.
- semver overrides pin 6.3.2 and 7.8.6 (GHSA-rfgr-cjwv-66j6). `pnpm audit --audit-level=moderate` reports no known vulnerabilities. `minimumReleaseAge` stays 5760 minutes.
- `startServiceWorker` treats boolean `true` and the string `"true"` as a production build. Rsbuild still emits the boolean. The test runner stores the flag as a string.
- Security review in `docs/SECURITY.md` (section "Test runner and semver advisories"). No new runtime dependency. No package removed from the app bundle.
- Verification on Node 24: `pnpm run typecheck`, `pnpm run lint`, and `pnpm run depcheck` (0 errors, 31 existing warnings). `pnpm test`: 497 passed. `pnpm run test:clips`: 33 passed. `pnpm run build` succeeded. `pnpm run test:overflow`: 26 passed. `pnpm audit --audit-level=moderate`: no known vulnerabilities.
- Tools: `rg`, Rstest, `tsc`, ESLint, dependency-cruiser, Playwright, `pnpm audit`. No paid service.

## Addendum 11 Dec 2026: R6 data-driven content (#64)

Based on main `41d3e5d73d8c9cca0c4145041ca2960b0b047a77` (R5, merged as #106). Merged forward onto main `f8ecf4b8f211aea600a4122d0d29ee8c30a0fcec` (Rstest, #115). Not merged from this note.

- `createQueries` in `src/content/queries.ts` is the read API. `useCatalog()` returns it. Words and word sounds are on `catalogSchema`, with reference checks (duplicate ids, situation and concept links, every word sentence, every word pronunciation). `tools/gen-content-index.ts` writes `content/index.generated.ts`. It runs in `predev`, `prebuild`, and `pretest`. CI runs `pnpm run check:index` so a stale index fails. `pnpm run check:content` prints counts and schema, RichText, source, and audio-name failures.
- Situations are one file each under `content/situations/`. Words are `content/words/hand.ts` and `content/words/visa.ts`. Fillers stay in `content/words/fillers.ts`. A new phrase or word file is imported by the generator without a hand-written index entry. `content-index.test.ts` proves that with `tools/fixtures/content-index/`. Known phrase and word files keep today's order; any other file is appended by name.
- Home, the word exercise, Settings, RepeatFeedback, KaraokeLine, and `srs/day.ts` read through the queries. `src/content/settings-lists.ts` is gone. Address lists stay outside the catalog until R7. `ui-no-content-data` is an error. `pnpm run depcheck` reports 0 errors. `components-are-dumb` stays a warning.
- IndexedDB stays at schema versions 1–4. Export format stays 4. No new runtime dependency from this change. The unit tests use `@rstest/core`, the same runner as main.
- Security review in `docs/SECURITY.md` (section R6). `pnpm audit` reports no known vulnerabilities.
- Review follow-ups that stay open are not part of this change (#95–#107).
- Tools: `rg`, Rstest, `tsc`, ESLint, dependency-cruiser, Playwright, `pnpm audit`. Graphify listed the catalog load path; the call sites were read from the pages and `src/content`. No paid service.

## Addendum 10 Dec 2026: R5 practice split (#63)

Based on main `91deed5a337f44d1f8d1826a20e6c987cec9af2b` (R4, merged as #98). Not merged from this note.

- `PracticePage` renders progress, the active module view, and the finished or empty states. The queue, the grade write, and the skip-word rebuild live in `useStudySession`. `planDay` is pure. It calls each available module's `plan`, then keeps the order from `buildDay`. The rules in `srs/day.ts` and `srs/session.ts` are unchanged. Phrase owns slow, repeat, understand, recall and rate. Word owns the word step. Card ids still come from `cardIdFor`. The five stars still come from `RepeatFeedback` through `useRepeatScore`.
- A new exercise type is a folder plus one entry in the list passed to `planDay`. Production `EXERCISES` is phrase and word. Dialogue stays R8. The contract test adds a dummy module only in the test. `pages-use-hooks` is an error for Practice as well. `pnpm run depcheck` reports 0 errors. `components-are-dumb` stays a warning. `hooks/explain-parts.ts` stays, because Phrase, Show and Situation still use it. `src/content/settings-lists.ts` stays until R6.
- `useRepeatTake` keeps `reset` and `abandon` stable. Practice and the session hook add no `eslint-disable` for `react-hooks/exhaustive-deps`. The tab bar stays visible. No focus mode.
- IndexedDB stays at schema versions 1–4. Export format stays 4. No new dependency. No package removed.
- Security review in `docs/SECURITY.md` (section R5). `pnpm audit` reports no known vulnerabilities.
- Review follow-ups that stay open: #99 (old tab on schema 4), #100 (`versionchange` / `blocked`), #101 (detected UI language), #102 (per-language prefs on export), #103 (non-atomic heal), #104 (nits N1–N5). This change does not take #95–#105.
- Tools: `rg`, Vitest, `tsc`, ESLint, dependency-cruiser, Playwright journeys, `pnpm audit`. No paid service.

## Addendum 9 Dec 2026: R4 provider split (#62)

Based on main `6d06d7f8913e25cc75c8c03380d3c029dca271f4` (R3, merged as #94). Not merged from this note.

- `AppProvider` and `useApp` are gone. `AppProviders` injects the repository and composes Catalog, Profiles, Settings and Progress. `main.tsx` passes `DexieProgressRepository`. `everyone`, import and replace are on `useProfileTransfer`, which Settings is the only screen to call.
- `AudioLifecycle` is the only file under `src/app` that calls `stopClip` or `forgetVoiceIfUnused`. It runs on profile switch, learning-language switch, delete, and import.
- Each profile stores `appLang` (the UI language), `appLangSource` (`detected` or `manual`), `targetLang`, `moreTargets`, and `perTarget` (speed, tempo, voice, Vietnamese region). `switchTo` loads that profile's UI language and learning language. `switchTarget` and `addTarget` stay inside the active profile and keep the other language's tempo and voice. A language chip in the top bar shows the short code and can add a learning language.
- Progress cards are stored per target language (`vi:…`), not per direction (`de-vi:…`). IndexedDB schema version 4 rewrites old keys. Two directions that share a target merge: more reviews, then the later review, then the later due date, then higher stability, then the smaller source id. Reps and lapses keep the larger value. The same rule runs on import. A row that is not a string or not a known key stays stored. `personCardsV3` keeps a copy of the pre-migration rows for one release and is removed in the next schema version after the release that ships version 4, not in a patch of that release. A person export, and the backup before replace or reset, includes every learning language of that person. Export format stays 4. Old files still import. A file written here uses the target key, which this version accepts.
- `renderWithApp` renders the new providers. The `Ready*` test wrappers are gone. `providers.test.tsx` checks that saving a card does not render `TopBar` again.
- `pages-use-hooks` stays an error. `Practice.tsx` stays a warning until R5. `components-are-dumb` stays a warning. `pnpm run depcheck` reports 0 errors. The re-export `hooks/progress-transfer.ts` is gone. Settings reads import and export through `hooks/use-progress-file.ts`. `hooks/explain-parts.ts` and `src/content/settings-lists.ts` stay until R5 and R6.
- Hiding the tab no longer revokes a finished Phrase recording. Practice still drops its take. `playBack` catches a failed `play()`.
- Security review in `docs/SECURITY.md` (section R4). `pnpm audit` reports no known vulnerabilities. No new dependency. No package removed.
- Review follow-ups that stay open: #99 (old tab on schema 4), #100 (`versionchange` / `blocked`), #101 (detected UI language), #102 (per-language prefs on export), #103 (non-atomic heal), #104 (nits N1–N5).
- Tools: `rg`, Vitest, `tsc`, ESLint, dependency-cruiser, `pnpm audit`. No paid service.

## Addendum 8 Dec 2026: R3 playback hooks (#61)

Based on main `072204dc916df8498ce932e66de054ba7c5cb1eb` (R2, merged as #93). Not merged from this note.

- `usePlaybackPrefs`, `usePhrasePlayback` and `useRepeatTake` live in `src/hooks/`. Phrase, Show and Practice play and record through them. Lookup and Situation use `usePlaybackPrefs` for the line tags. The stored speed choice stays `auto` (a new line at 70 %). A fixed 100 % is still G1.
- Phrase, Show, Situation and Lookup import no `src/audio`. No page imports `audio/align`, `audio/player`, `audio/recorder` or `audio/speed`. Practice still imports voices, word tempo, explanations and content for the session flow.
- `pages-use-hooks` is an error except `Practice.tsx`, which stays a warning until R5. `pnpm run depcheck` reports 0 errors. The other layer rules stay warnings.
- Recordings stay in memory. `reset` revokes the object URL. The microphone still starts only from the record button.
- Security review in `docs/SECURITY.md` (section R3). `pnpm audit` reports no known vulnerabilities. No new dependency.
- Tools: `rg`, Vitest, `tsc`, ESLint, dependency-cruiser, `pnpm audit`. Graphify listed the repository; the call sites were read from the pages and `src/audio`. No paid service.

## Addendum 7 Dec 2026: R2 language registry (#60)

Based on main `359f7544c320aa2929ba0e0df12b8019f8f2683f`. Not merged from this note.

- `src/domain/languages.ts` and `src/domain/languages/{de,en,pt-BR,vi}.ts` are the language list. `Lang`, `APP_LANGS`, `TARGET_LANGS`, `isLang`, `shortLang`, `matchAppLang`, the zod enum, and `textAll` come from it. Melody bands and `SPECTRAL_DISTANCE_MAX` live on each language. `content/phrase.ts` re-exports `Lang` and `LANGS`.
- `domain/settings.ts` holds `Settings`, `defaultSettings`, `isOnboarded`, and `completeSettings` (the old `withDefaultVoices`). `domain/speed.ts` holds the speed steps. `domain/voices.ts` holds the voice list and `isBundledVoiceId`. `domain/clip-revision.ts` holds `reviseClip`. The old modules re-export those names.
- `storage` no longer imports `audio`. `src/domain` imports nothing from `src/` outside itself, and nothing from `content/`. IndexedDB stays at schema versions 1–3. Export format stays 4. The settings fields are unchanged (`addressVi`, `addressPt`, `addressDe`, `ptSpeaker`, `viContact`, `viRegion`). `langOptions`, per-file i18n, RTL, and J9 stay in #65.
- A type-only cycle between `content/gloss.ts` and `content/gloss-transport.ts` is broken by `content/gloss-side.ts`. `pnpm run depcheck` reports 0 cycles and 0 errors. 70 warnings remain for pages and components that still import services. Those rules become errors in R3–R6.
- `dependency-cruiser` 18.9.0 is a devDependency (MIT, published 2026-11-22). CI runs `pnpm run depcheck` in the lint job. It is not in the app bundle.
- Security review in `docs/SECURITY.md` (section R2). `pnpm audit` reports no known vulnerabilities.
- Tools: `rg`, Vitest, `tsc`, dependency-cruiser, `pnpm audit`. No paid service.



## Addendum 6 Dec 2026: name step and app-language dropdown (1.2.1)

Based on main `323f49ea343e07cba00c129bcd59a025279f114c`. Not merged from this note.

- Version 1.2.1. The name step showed "Wie sollen wir dich nennen?" three times. The person row was a pressed button, so the question looked like a green pill. The chip above the card repeated it, truncated. The field label was the third copy. Continue was a plain outline button, and the form gap was 0.3rem because `.top-menu form` beat `.stack`.
- The unnamed person is no longer a switch button. The chip shows "Wer lernt?" (and the same string in the other UI languages) until a name is stored. The question is only the field label. Continue on that step is `button primary`. The form uses `.stack`, and `.top-menu form.stack` keeps the 0.8rem gap. The learning-language step and the settings language buttons already use real choices with a pressed state and a primary Continue. They were left as they are. Rename and add stay outline actions in the same menu.
- The first screen (`AppLanguageScreen`) is one native `<select>`, driven by `APP_LANGS` and `UI_LANG_ENDONYM` (Deutsch, English, Português (Brasil), Tiếng Việt, each with a `lang` attribute). Preselection is still `resolveInitialUiLang`. A value that is not one of the four languages is ignored. Continue stays the primary button, under the field with the stack gap. Spec: `docs/app-language-first.md`.
- IndexedDB stays at schema versions 1–3. Export format stays 4. No new field and no new dependency.
- Security review in `docs/SECURITY.md` (section 1.2.1). `pnpm audit` result is recorded there.
- Tools: `rg`, Vitest, Playwright. Graphify listed the repository; the name step and the first screen were read from `TopBar`, `AppLanguageScreen`, and `shell`. No paid service.

## Addendum 5 Dec 2026: app language, first screen (part of #65)

Based on main `5b7eebf550edf83a9c4959ec83e336db11dcfc20`. Not merged from this note.

- Docs checked against that commit before the change. R1 is on main (`5b7eebf`, PR #90). The 4 Dec note below that says R1 was not merged, and that J1 does not preselect a language, describes that day. `docs/architektur/ablaufplan.md` now says R2 (#60) is next. The November sections that this file already marks as historical stay. `docs/architektur/testplan.md` and `bausteine.md` still describe the full R7 shape (`appLangSource`, registry, J9). That work is open.
- Version 1.2.0. The first screen asks only for the app language. `resolveInitialUiLang` reads `navigator.languages` in order, then `navigator.language`. `de-*` → de, `en-*` → en, `pt-*` (including `pt-PT`) → pt-BR, `vi-*` → vi. Junk is skipped. An empty or missing list uses the fallback tag. Otherwise, and when nothing matches, the preselection is en. Continue stores `appLang` through `saveSettings`. `targetLang` and `onboarded` stay unset. Spec: `docs/app-language-first.md`.
- Onboarding no longer shows the app-language group. Settings still does. The learning language stays unselected. The same-language rule is unchanged.
- An onboarded person does not see the screen. That includes `onboarded: true`, an older row with both languages and no flag, and a legacy `pairId` read by `coerceSettings`. IndexedDB stays at schema versions 1–3. Export format stays 4. No new field.
- Issue #65 stays open: `langOptions`, i18n per file, RTL, J9.
- Security review in `docs/SECURITY.md` (section 1.2.0). No new runtime dependency. `pnpm audit` on the lockfile from main reported one low dev advisory, GHSA-3924-r96c-gp9w in eslint's minimatch. The override pins 11.0.10 (published 2026-11-30). Audit is clean after that. No on-demand compute.
- Tools: `rg`, Vitest, Playwright. Graphify listed the repository; the call paths were read from the files the first screen touches (`shell`, `LanguageChoice`, `onboard.ts`). No paid service.

## Addendum 4 Dec 2026: R1 safety net (#59)

Based on main `95fc9651995466a2aeeb32aff738a409c48d331d`. Not merged from this note.

- `src/test/render-with-app.tsx`: `renderWithApp`, `fakeAudio`, `card` on the current `AppProvider` and Dexie. Repository, catalog, and analyzer injection throw until R3/R4.
- Playwright projects `journeys`, `layout`, and `offline`. J1–J6 live in `e2e/journeys/`. The CI overflow job runs all three.
- Unit tests for `direction.ts`, the router, and `register-sw.ts`. Situation, Lookup, and Culture have page tests. Phrase speed, phrase layout, show purpose, and the practice gloss test now use `renderWithApp`.
- J1 does not preselect a language from the browser locale. That is R7. The journey still covers name, voice preview, persistence, and a `fr-FR` context that chooses English.
- J2 locks today's default: automatic, and a new line is heard at 70%. A fixed 100% for every new person is G1.
- J3 skips the word block, records one line with the `day.numbers` fake microphone, answers the listening check, and stores the rated lines. A card rated just now is due in about a minute, so Home shows the learned meter rather than a due pile.
- J6 caches the clip with a full fetch. The audio element asks for a byte range (206), and the service worker does not store that.
- Security review in `docs/SECURITY.md` (section R1). `pnpm audit` was not clean on the lockfile from main: five transitive dev advisories, pinned to patched versions with overrides. Audit is clean after that.
- Tools: `rg`, Playwright, Vitest. No Graphify call was required beyond the repository list. No paid service.

## Addendum 4 Dec 2026: docs checked against main 95fc965

Checked `AGENTS.md`, `ARCHITECTURE.md`, `STATUS.md` and `docs/architektur/` against main `95fc9651995466a2aeeb32aff738a409c48d331d` before R1 (#59).

- `ARCHITECTURE.md` said the architecture plan was only on a local machine. It has been in `docs/architektur/` since #72. That sentence is corrected in this commit.
- Sections below from 16–22 Nov ("Aktuelles Ziel", plan item 1, "Offene PRs", and the "Bekannte Probleme" note that CI audit is red) describe that week. They are not the current tree. Audit #77, prototype #76, MCP allowlist #74, agent rules #75, cloud setup #73, speech 1.0.0/1.0.1 and ts-fsrs 6 (1.1.0) are on main.
- `docs/architektur/issues-entwuerfe.md` said the issues were not filed yet. They are #59–#70.
- `docs/architektur/ablaufplan.md`: V1, S1 and S2 from that plan are done. R1 (#59) is the next package. The dates in the table stay the original plan.
- ADRs, `bausteine.md` and `testplan.md` are dated proposals (repo stand `8ae1686` or 16 Nov). They are the plan, not a claim that the split providers or the language registry already exist.

## Addendum 29 Nov 2026: ts-fsrs 6, still FSRS-6

App version 1.1.0. Based on main `318ec3fc90a83744aea073aba8965fc0c4a43f57`. Supersedes the bump-only Dependabot PR #84. Not merged from this note.

- Scheduler: `defineScheduler` + `FSRS6Model` + `migrateFSRS6Parameters()` (the same 21 default weights as ts-fsrs 5.4.2). Fuzz off, learning steps `1m`/`10m`, relearning `10m`, `fractionalDays: false`, `maximumInterval` 36500, `clearStatsOnForget: false`. FSRS-7 is not imported. The v6 card is built in memory only.
- IndexedDB stays at schema versions 1–3. Stored cards keep the 1.0.1 names (`due`, `last_review`, `elapsed_days`, `scheduled_days`, `learning_steps`). Export format stays 4. Formats 1–4 still import. A row written here passes the 1.0.1 strict card schema, so a rollback or an old tab does not reset it. Invalid rows still become a new card.
- Compared with ts-fsrs 5.4.2. Stability, difficulty, state, reps, lapses, learning step and elapsed days match. Due dates differ in two places: Hard on the two learning steps is 5 minutes 30 seconds instead of the old rounded 6 minutes, and Easy on a weak card just leaving those steps is one day later when 5.4.2 put Good and Easy on the same day.
- Node 24 in `engines` and every CI job. `@types/node` 24.19.2. `minimumReleaseAge` unchanged; ts-fsrs 6.0.1 was published 2026-11-22.
- Security review in `docs/SECURITY.md` (section 1.1.0).
- Tools: `rg`, and a local Node script that scheduled the same cards with ts-fsrs 5.4.2 and 6.0.1 before the port. No FSRS-7 replay.

## Addendum 27 Nov 2026: open low/info items after 1.0.1
Docs-only list of residual items from the 1.0.0 and 1.0.1 reviews. None of these is blocking. Based on main 14e16013. No cloud agent, no on-demand usage.

- Low: until the service worker controls the page (first visit, a private window, or a browser without a service worker), `vosk-worker.js` has no Content-Security-Policy of its own. The page policy only limits which script may start as a worker. The header is set once the service worker is in control; that path is covered by e2e since 1.0.1.
- Low: `vosk-browser` 0.0.8 is unmaintained since 2022.
- Info: the 1.0.0 CHANGELOG entry still describes the models as 31–45 MB (the upstream list in MiB). The UI shows 32–47 MB. The 1.0.0 CHANGELOG text is left unchanged.
- Info: the Workbox runtime route for `/Travel-Talk/models/vosk-model-small-*.tar.gz` in `rsbuild.config.ts` and the app cache in `src/speech/vosk.ts` share the Cache Storage name `travel-talk-vosk`. The service worker may store the raw download, and the app also writes the SHA-256-checked bytes into the same cache. Functionally harmless: a cached copy is re-hashed before use and dropped on mismatch. Optional follow-up: drop the Workbox route or give it a distinct name.


## Addendum 27 Nov 2026: Travel Talk 1.0.1 (review follow-up L1–L6)
Merged as 1.0.1. No cloud agent, no on-demand usage.
- Version 1.0.1. Fixes the six low findings from the 1.0.0 review: worker without `'unsafe-eval'`, e2e coverage of the worker CSP with an active service worker, download cancel/timeout/size cap, AGENTS.md for the generated worker and model pins, vosk-browser notices in `public/models/NOTICE.txt`, and a corrected explanation of why eval was needed.
- Security review in `docs/SECURITY.md` (section 1.0.1). Residual low/info items are listed in the addendum above.


## Addendum 27 Nov 2026: Travel Talk 1.0.0 (speech recognition)
Branch `feat/speech-1.0`, base `main` `f6b61cb`. Merged as 1.0.0. No cloud agent, no on-demand usage.
- Template from closed draft #43 (`refs/pull/43/head`, `1d6e5bb`) taken over onto current `main`, wired through the new hook `useRepeatScore`.
- Vosk for de, en, pt-BR (pt with word grammar as in #42); five stars after `gui-konzept.md`. Vietnamese: Vosk with words as information only, at most 4 stars. sherpa-onnx was tested in the browser and deferred (needs cross-origin isolation, 512 MB wasm heap); details and measurements in `docs/analysis-speech-recognition.md`.
- Version 1.0.0. Security review in `docs/SECURITY.md` (section 1.0.0).
- Open: tests on real phones and with real learner voices; Vietnamese cross-voice false 1-star rate; German voice `mls-4576` is barely intelligible to recognisers.

## Nachtrag 22.11.2026 (Abend): Korrekturen nach Stabschef-Prüfung an #76
Commit `92057a6`. Draft, nicht mergen. Kein Cloud Agent.
- **M1 (mittel, behoben):** `prototype/**` steht in `eslint.config.js` unter `ignores`. `pnpm run lint` lokal grün.
- **N2 (niedrig, behoben):** Profil-IDs in `data-person` werden mit `esc()` ausgegeben. `learned` (auch in `per.*`) wird beim Laden aus localStorage als Array geprüft, sonst leeres Array.
- **N1** (`'unsafe-inline'`) bleibt für den lokalen Ein-Datei-Prototyp. In README, SECURITY.md und AGENTS.md steht: der Prototyp wird **nicht auf GitHub Pages** veröffentlicht (Pages liefert nur `dist/`).
- Rebase auf `main` nach #75: Produktregeln aus #75 und die Prototyp-Zeile unter `prototype/gui/` stehen beide in `AGENTS.md`. Der frühere Konfliktvermerk («Prototyp liegt nicht im Repo») entfällt.

## Nachtrag 22.11.2026: GUI-Prototyp im Repo
Branch `docs/gui-prototyp` (Draft-PR, nicht mergen bis Stabschef-Ok und Ja des Projektinhabers). Kein App-Code, kein Cloud Agent.
- Neu: `prototype/gui/` – klickbarer GUI-Prototyp (Stand 16.11.2026, 4 Tabs, Tab-Leiste immer sichtbar). Nur Design-Referenz. Quelle war lokal; bereinigt (keine Vornamen, keine lokalen Pfade). Acht Screenshots (ca. 1,2 MB).
- Docs angepasst, die bisher sagten, der Prototyp liege nicht im Repo: `AGENTS.md`, `docs/architektur/README.md`, `ablaufplan.md`, `gui-konzept.md`.
- `.cursorignore`: Screenshots des Prototyps (HTML und README bleiben lesbar).

## Nachtrag 22.11.2026 (Abend): Korrekturen nach Stabschef-Prüfung
Commit `facb7ba`. Nur Doku, kein App-Code, kein Cloud Agent.
- Abschnitt «Zusammenarbeit mehrerer Agents»: vor dem Merge geht der Head-SHA an Stabschef, auf dessen Ok warten, Merge erst nach dem Ja des Projektinhabers.
- Vornamen in `AGENTS.md` und `STATUS.md` durch «Projektinhaber» ersetzt.
- Dieser PR (#75) soll erst nach #74 (MCP-Allowlist) gemergt werden.
- Rebase auf `main` nach #77: pnpm-Regeln in `AGENTS.md` und `README.md` bleiben. Die frühere Formulierung, der GUI-Prototyp liege bewusst nicht im Repo, ist gestrichen (der Prototyp kommt in PR #76 unter `prototype/gui/`). Stabschef-Befund N1: Vorname durch «Projektinhaber» ersetzt.

## Nachtrag 22.11.2026: Vorbereitung für lokale Arbeit mit Google Antigravity
Branch `docs/antigravity-setup` (PR offen, nicht mergen bis Stabschef-Ok und Ja des Projektinhabers). Nur Doku, kein App-Code, kein Cloud Agent. Von der Doku-Änderung unberührt: `.cursor/`, `.cursorignore`, Code, `package*.json`.
- `AGENTS.md`: neuer Abschnitt «Zusammenarbeit mehrerer Agents» (ein Branch pro Aufgabe und Agent, nur PRs, Sicherheitsprüfung nach jeder Änderung, STATUS.md mit Commit, keine Secrets, keine Kosten ohne Ja, empfohlene lokale MCP-Server) und ergänzte Projektregeln (nur Frontend, Profile und Sprachen, GUI-Ziel; TTS-Stimmen/Rohdaten bleiben lokal). Antigravity liest `AGENTS.md` automatisch; keine zweite Regel-Datei.
- `README.md`: Abschnitt «Mit Agents arbeiten»; der lokale Start (`corepack enable`, `pnpm install --frozen-lockfile`, `pnpm run dev`, `pnpm test`) steht in der README. `.gitignore`: `.agents/mcp_config.json`.
- Nicht im Repo, bewusst: die TTS-Stimmen und Rohdaten (`tools/voices/`), nur bei Bedarf lokal beim Projektinhaber. Ein klickbarer GUI-Prototyp unter `prototype/gui/` folgt in PR #76.
- Audit: seit #77 (`pnpm audit`) 0 Funde. Nicht Teil dieses PRs.
- PR #74 (MCP-Allowlist) ändert ebenfalls `STATUS.md` und `AGENTS.md` und soll zuerst gemergt werden; danach kann ein kurzer Rebase von #75 nötig sein.

## Nachtrag 22.11.2026: Audit-Fix und pnpm
Branch `chore/pnpm-audit-fix` (PR #77, gemergt, Basis war main 15f2fec). Kein App-Code, kein Versionsbump.
- Mindestalter neuer Paketversionen 4 Tage: `pnpm-workspace.yaml` mit `minimumReleaseAge: 5760`, Regel in `AGENTS.md` und Sicherheitsnotiz, Dependabot-`cooldown` (mindestens 4 Tage). Lockfile geprüft: alle Pakete älter als 4 Tage (jüngstes: minimatch 11.0.9, 5,7 Tage). **Übergangsausnahmen in `minimumReleaseAgeExclude` (Kommentar «Übergang Einführung 4-Tage-Regel, entfernen ab 26.11.2026»): keine, weil kein bestehendes Paket jünger als 4 Tage ist.** Sicherheits-Ausnahmen: keine nötig.

## Nachtrag 20.11.2026: MCP-Allowlist für Cloud-Agent-Umgebung
Branch `chore/mcp-allowlist` (PR #74, Basis `main` nach #77, nicht mergen bis Stabschef-Ok und Ja des Projektinhabers). Kein Versionsbump.
- `.cursor/environment.json`: neu `mcpServerAllowlist` mit genau einem Eintrag, dem gehosteten Graphify-MCP (`https://api.graphify.com/mcp`). Alle anderen User- und Team-MCP-Server sind für Agents dieser Umgebung gesperrt, Cursor-eigene MCP-Server nicht. Feldnamen laut https://cursor.com/schemas/environment.schema.json; die Datei wurde gegen das Schema geprüft.
- AGENTS.md (Cloud-Abschnitt): Regel «MCP-Liste schlank halten; Serena nur nach positivem lokalem Test, dann ersetzt es codebase-memory-mcp».
- Die Datei wirkt nur, wenn «environment.json location» der Umgebung auf cursor.com auf dieses Repo zeigt. Sonst gleichen Eintrag im Dashboard von Hand setzen (Abschnitt «MCP servers» der Umgebung). Ungetestet: kein Cloud Agent gestartet (Kontingent bis 27.11.2026 erschöpft).
- Stabschef-Befund N1: Vorname durch «Projektinhaber» ersetzt.

## Nachtrag 16.11.2026: Cloud-Agent-Setup
Branch `chore/cloud-agent-setup` (Draft-PR, Basis jetzt `main` nach Merge von #71 und #72, nicht mergen bis Stabschef und Projektinhaber Ja sagen).
- `.cursor/environment.json` und `.cursor/install-dev-tools.sh`: ripgrep 14.1.1, ast-grep 0.51.2, codebase-memory-mcp 0.12.1, Versionen und SHA-256 gepinnt. Bei `package-lock.json`: `npm ci --ignore-scripts` (Node 22).
- `.cursorignore` für Lockfiles, Build, Audio, Modelle, Index-Ordner und die Wireframe-PNGs unter `docs/architektur/wireframes/` (Markdown und HTML bleiben im Kontext).
- Abschnitt «Cursor Cloud specific instructions» in AGENTS.md ergänzt.
- Der gehostete Graphify-MCP wird unter cursor.com/agents verbunden, nicht durch diesen PR.
- Nachzug CA-1/CA-2: Binaries nur unter `~/.local/bin` (kein `sudo`, kein `/usr/local/bin`); PATH setzt das Skript in `~/.profile` und `~/.bashrc`. `.codebase-memory/` steht in `.gitignore` und `.cursorignore`. corepack schreibt nach `~/.local/bin` und `COREPACK_HOME` im Home-Verzeichnis.

## Aktuelles Ziel
Audit-Fix und pnpm-Umstellung liegen im Draft-PR `chore/pnpm-audit-fix` (22.11.2026). Ab 27.11.2026: Vosk 1.0 mit 5 Sternen, danach der Umbau R1–R4.

## Erledigt
- 0.10.2 live auf GitHub Pages (Changelog 15.10.2026).
- Architektur-Review und Plan R1–R8, G1–G4 (13.11.2026), Issues #59–#70 angelegt.
- AGENTS.md, ARCHITECTURE.md, STATUS.md (PR #71 gemergt, live seit 16.11.2026).
- Architekturplan unter `docs/architektur/` (PR #72 gemergt, live seit 16.11.2026).

## Plan ab 27.11.2026 (Reihenfolge massgebend, Daten Richtwerte)
1. **Audit-Fix auf `main`:** erledigt im PR `chore/pnpm-audit-fix` (22.11.2026): 15 Funde (3 hoch) auf 0, zugleich Umstellung auf pnpm. Bis dieser PR gemergt ist, ist der CI-Job audit auf `main` und auf allen PRs rot.
2. **V1 Vosk 1.0:** Spracherkennung lokal im Browser, 5 Sterne, Bewertung als `useRepeatScore`. Version 1.0.0.
3. **Dependabot und Majors**, je Paket ein PR.
4. **Nur R1–R4** im Kontingent ab 27.11.: R1 #59 Sicherheitsnetz, R2 #60 Domäne und Sprach-Registry, R3 #61 Playback-Hooks, R4 #62 `AppProvider` aufteilen.
5. **Erst ab Januar-Kontingent:** R5 #63, R6 #64, R7 #65, G1 #66, G2 #67, G3 #68, G4 #69, R8 #70.
- Pause 24.12.2026–2.1.2027.
- Ein PR pro Issue, jeder mit Sicherheitsprüfung.

## Entscheide
- **Navigation (Projektinhaber, 16.11.2026):** genau 4 Tabs: Heute, Situationen, Zeigen, Ich. «Nachschlagen» liegt im Tab Situationen. Die Tab-Leiste ist immer sichtbar, auch in Übungen und auf der Phrasen-Seite. Kein Fokus-Modus. Der Navigationsentscheid ist kein Blocker mehr: G2 (#67) kann nach G1 (#66) und R6 (#64) starten.
- **5 Sterne (Projektinhaber, 16.11.2026):** Die Sterne-Bedingungen im GUI-Konzept sind die verbindliche Basis für die 5-Sterne-Kalibrierung in V1.

## Offen / Entscheide nötig (wer?)
- Spanisch als Sprache: nach Vosk 1.0, Umfang offen – Projektinhaber

## Offene PRs (16.11.2026)
- #53 happy-dom 20.14.6 → 21.0.4 (Dependabot, Major): durch `chore/pnpm-audit-fix` überholt, nach dessen Merge schliessen oder neu bauen lassen (npm-Lockfile entfällt).
- `chore/pnpm-audit-fix`: Audit-Fix und pnpm, Draft-PR, Basis `main`
- dieser Draft-PR: Cloud-Agent-Setup (`chore/cloud-agent-setup`), Basis `main`

## Bekannte Probleme / Risiken
- CI auf `main` rot (seit 9.11.2026, nicht durch Docs-PRs verursacht): audit (15 Funde, davon 3 hoch; behoben im PR `chore/pnpm-audit-fix`), dazu overflow (Playwright-Installation auf dem Runner) sowie clips (en) und clips (pt-BR). Lint, Typecheck, Test und Build sind grün. Der PR `chore/pnpm-audit-fix` pinnt clips und overflow versuchsweise auf `ubuntu-24.04`; ob das genügt, zeigt seine CI.
- Die Sätze sind noch nicht muttersprachlich geprüft (steht im UI).

## Genutzte lokale Tools & vermiedene Cloud-Agent-Nutzung
- codebase-memory-mcp: Architektur-Überblick, Aufrufer von `useApp` (12).
- rg und ast-grep: Import-Richtungen zwischen Ordnern (Zyklen), Routen, Dexie-Versionen.
- `pnpm audit` lokal gegen `pnpm-lock.yaml` (bis 22.11.2026 `npm audit` gegen `package-lock.json`).
- Geschätzt 1 kurzer Cloud-Agent-Lauf vermieden (Doku-Paket).
- 16.11. (Merge von main in diesen Branch, CA-1/CA-2): kein Cloud Agent, kein Rebase.
