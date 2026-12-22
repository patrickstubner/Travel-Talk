# Adding a new language

A new language is content, audio, and one registry entry. Pages, components, hooks, and services stay unchanged. If a page needs an edit, that is an architecture bug.

## Checklist

1. Choose the BCP 47 code, for example `es`, and a short token without a hyphen (`short`).
2. Add `src/domain/languages/es.ts`: roles, `dir` (`ltr` or `rtl`, required), script, regions, tonal flag, melody bands, fallback, options, fillers. Start with `status: 'hidden'`.
3. Register the language in `LANGUAGES` and `LANG_CODES` in `src/domain/languages.ts`. If it is a listed language, add it to `LISTED_LANG_CODES`. If it owns catalog text, keep it out of the `ContentLangCode` exclusion of `arXB.code`. Add its dictionary to the `FILES` map in `src/i18n/dictionary.ts`.
4. If it is an app language, add `src/i18n/es.ts` with `satisfies Dictionary`. The compiler reports every missing key. `resolveInitialUiLang` then picks it up with no extra detection code.
5. Add content. The compiler and `pnpm run check:content` report every gap.
   - Every `Record` of catalog text needs the new key (situations, culture, phrase context, words, option notes).
   - If it is a target language, add realizations in `content/phrases/*.ts`.
6. If it is a target language, add voices.
   - Entry in `src/domain/voices.ts`.
   - Generate audio at three tempos.
   - Align clips.
   - Preview of one or two natural sentences.
   - `pnpm run test:clips`.
7. Language-specific behaviour belongs on the registry record: word segmentation, tone display, melody references, Portuguese speech scoring.
   - RTL: set `dir: 'rtl'`, check `fontStack` and line height, run J9 with the real language, and have a native reader review screenshots. No page or component change is required.
8. These commands must pass: `pnpm run typecheck`, `pnpm run lint`, `pnpm run lint:css`, `pnpm test`, `pnpm run check:content`, `pnpm run test:overflow`, and J9.
9. Set `status: 'beta'`, review with a native speaker, then `live`.
10. Security review: no new dependency, no external URL except `source.url` (`https`), audio names match `AUDIO_FILE`. `langOptions` values must be declared choice ids.

## Pseudo-language

`ar-XB` is hidden, RTL, and generated from German. It exists for development and tests. Browser language detection never selects it.

## Settings

Language-specific choices live in `Settings.langOptions`. The Settings page renders `LanguageDef.options`. Values are validated against the declared choices. Free text is dropped on load and rejected on import.
