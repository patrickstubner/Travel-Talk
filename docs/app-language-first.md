# App language, first screen

Owner decision 5 December 2026. This is the first slice of issue #65. The rest of R7 stays open.

## Screen

The first view of the app, before the name and before the learning language, is a screen that asks only for the app language.

It shows the app-language heading, the short hint, one dropdown, and a Continue button. The heading is the label of the dropdown. One language is always selected. The person can choose another. Continue is always available, because a language is always selected. Continue is the green primary button, with the same space under the control as the other onboarding steps.

Each option is that language's own name: Deutsch, English, Português (Brasil), Tiếng Việt. The `lang` attribute on the option is the language of that name. The options come from `APP_LANGS` and `UI_LANG_ENDONYM`. A language added to that list shows up here once it has an endonym. The closed control does not turn the heading into a button.

The labels on that screen use the language that is currently selected, including the shell around it. Continue stores the choice and leaves the screen.

After Continue, today's onboarding follows in that language: the name (when it is still empty), then the learning language and the voice. The name question is the label of that field. It is not a button, and the chip above the card does not repeat it. Continue on the name step is the green primary button, with space between the field and the button. The learning-language buttons start unpressed.

The app-language group is not repeated on that onboarding screen. Settings still has it, and a person can change the app language there later.

There is no new hash route. The shell shows this screen on every route until the choice is stored, the same way it already holds the name.

## Mapping

`resolveInitialUiLang` reads the list, then a single fallback tag.

Walk the list in order. The first tag that matches wins:

| Tag | Preselected app language |
|---|---|
| `de` and `de-*` | `de` |
| `en` and `en-*` | `en` |
| `pt` and `pt-*`, including `pt-PT` and `pt-BR` | `pt-BR` |
| `vi` and `vi-*` | `vi` |

Matching is case-insensitive. Only a short language tag is considered: two or three letters, then hyphenated subtags of letters and digits. Anything else is junk and is skipped (not a string, empty, too long, control characters, markup). The list itself is capped at 32 entries.

The fallback tag is used only when the list is missing, not an array (or a short array-like), empty, or contains nothing but junk. A real tag that simply is not one of the four languages does not use the fallback. If that fallback is also missing or does not match, the preselection is `en`.

The screen calls this with `navigator.languages` and `navigator.language`. A missing `navigator`, a missing `languages`, or a getter that throws is the same as a missing list.

## Persistence

Continue writes `settings.appLang` through the existing `saveSettings` path. The value is one of `de`, `en`, `pt-BR`, `vi`. The raw navigator string is not stored, not put into the document language, and not rendered.

`targetLang` stays unset. `onboarded` stays unset. A reload before Continue shows the screen again and preselects from the browser again; an unconfirmed choice is not stored.

A reload after Continue does not show the screen. The rest of onboarding continues in the stored language.

Someone who is already onboarded does not see the screen. That includes a row with `onboarded: true`, and an older row that has both languages and no flag (`isOnboarded`). A legacy `pairId` still becomes `appLang` and `targetLang` in `coerceSettings`, so that person is already onboarded and skips the screen. IndexedDB stays on schema versions 1–3. Export format stays 4. No new settings field.

A new person on the same device has no `appLang`, so they see the screen. The preselection comes from the browser again, not from the previous person. Deleting this person's progress writes the default settings, which have no `appLang`, so the screen is shown again. The preselection is read from the browser, not from the deleted choice.

## Learning language

The learning language is not taken from the browser. The same-language rule is unchanged: Continue on the onboarding screen stays off while the learning language is missing or equal to the app language, and the existing hint is shown. No further restriction is added.

## Out of scope

Issue #65 stays open. This screen does not do the rest of R7:

- `langOptions` and the settings migration described there
- one i18n file per language
- RTL (`dir` on `html`, logical CSS, `ar-XB`, journey J9)
- `appLangSource`
- a language registry, and Spanish

The German fallback in `interfaceLang` (`appLang ?? 'de'`) stays for any view that is not this screen and has no stored app language.
