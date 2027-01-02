# Changelog

## 1.2.3 — 2027-01-02

- Settings offer an optional device voice for listening to German lesson sentences, for example a Swiss German voice installed on the phone. Only voices installed on the device (localService) are listed, Swiss German first, then Austrian German, then other German. The option is hidden when German is not a learning language or the device has no such voice. It is stored per profile in Settings.langOptions.de. A preview speaks the sample sentence. Scoring still uses the bundled reference audio. The bundled German voices are unchanged.

## 1.2.2 — 2027-01-02

- German stars are fairer (approved by the project owner on 2 Jan 2027, fairWordStars in the German language config; English, Portuguese and Vietnamese unchanged). When speech recognition hears every word, the take gets at least 3 stars, and melody and rhythm decide between 3, 4 and 5. Partly recognised words give 2 stars. Unrecognised or wrong words, a wrong sentence and a reversed take stay at 1 star.
- German word matching is more tolerant: ß and ss count as the same, a compound recognised as two words still matches, and a character error of at most 25 % counts as the sentence on lines of two or more words. A restricted-grammar confirmation pass only counts when the free transcript is already close, so other sentences stay at 1 star.
- The browser recogniser joins all Vosk result segments of a take. Before, a pause inside the sentence kept only the last segment. This applies to all languages.
- German rhythm: when the learner heard the slow reference (70 % or 85 %), the tempo is also compared with normal speed, and the better result counts. German melody bands are somewhat wider (2 and 4 semitones instead of 1.5 and 3).
- The star help text explains the German rule in all app languages.

## 1.2.1 — 2026-12-06

- The first screen asks for the app language with one dropdown instead of a button per language. Each option is the language's own name: Deutsch, English, Português (Brasil), Tiếng Việt. The list follows the supported UI languages, so a later language shows up once it has an endonym. Preselection from the browser is unchanged. Continue stays the green primary button.
- On the name step, the question is only the field label. It is no longer a green button, and the chip above the card does not repeat it. Continue on that step is the green primary button, with space between the field and the button.

## 1.2.0 — 2026-12-05

- The first screen asks only for the app language. It is preselected from the browser: `de-*` is German, `en-*` is English, `pt-*` (including `pt-PT`) is Brazilian Portuguese, `vi-*` is Vietnamese. Anything else, and an empty or missing language list, preselects English. Continue stores that choice. The learning language is not guessed.
- After Continue, onboarding asks for the name (when it is still empty), then the learning language and the voice, in the chosen app language. The app-language group is not repeated there. Settings can still change the app language.
- Someone who already finished onboarding does not see the screen. IndexedDB stays on schema versions 1–3. Export format stays 4.

## 1.1.0 — 2026-11-29

- Scheduling now uses ts-fsrs 6.0.1 on the FSRS-6 model (`defineScheduler` with `FSRS6Model` and the same default 21 weights as 5.4.2). FSRS-7 is not used: it would need a replay of review history and must not reuse these weights.
- IndexedDB stays on schema versions 1–3 and on the card field names from 1.0.1 (`due`, `last_review`, `elapsed_days`, `scheduled_days`, `learning_steps`). The v6 card exists only in memory, at the scheduler. Export format stays 4. Formats 1–4 still import. A row written by 1.1.0 still passes the 1.0.1 card schema, so a rollback or an open tab on the old build does not reset the card.
- `elapsed_days` stays on the stored card. The library no longer keeps elapsed days; the app writes the same UTC calendar-day gap as ts-fsrs 5.4.2. That keeps "introduced today" and "reviewed today".
- Stability, difficulty, state, reps, lapses and the learning step match 5.4.2. Two due dates do not. Hard while the card is still on the 1-minute and 10-minute learning steps is due after 5 minutes 30 seconds; 5.4.2 rounded that average up to 6 minutes. Easy on a weak card that is just leaving those steps is due one day later when 5.4.2 put Good and Easy on the same day, because version 6 always places Easy after Good.
- Node.js 24 is required (`engines` and every CI job). `@types/node` is 24.19.2.

## 1.0.1 — 2026-11-27

- Follow-up to the 1.0.0 review (findings L1–L6).
- L1: the Vosk worker no longer needs `'unsafe-eval'`. The build patches Embind's `createNamedFunction`, `craftInvokerFunction` and `__emval_get_method_caller` so they do not use `new Function`. The worker policy is now `script-src 'wasm-unsafe-eval'` only, still with `connect-src 'none'`.
- L2: a Playwright test with an active service worker checks the `Content-Security-Policy` header on `vosk-worker.js` and that the German model still loads under that policy.
- L3: a model download can be cancelled, is aborted when the practised language changes, stops if more bytes arrive than the pinned size, and times out after five minutes.
- L4: AGENTS.md now describes how `vosk-worker.js` is generated and how to pin a replacement model.
- L5: `public/models/NOTICE.txt` includes the vosk-browser 0.0.8 notices for Kaldi, OpenFst, CLAPACK/f2c, zlib and the other bundled WASM components.
- L6: the security note now states that Embind used `new Function` to create JS wrappers; that is no longer required after the worker patch.
- The landscape Playwright check for the record and next buttons waits for the sticky row to settle and reads both buttons from the action bar.


## 1.0.0 — 2026-11-27

- Speech recognition on the device for the repeat check. Vosk (`vosk-browser` 0.0.8) runs in its own worker. Models for German, English, Brazilian Portuguese and Vietnamese (31–45 MB each) load only after the learner asks for them, with the size shown first. Each download is checked against a pinned SHA-256 before use and kept in the cache `travel-talk-vosk`. Settings can delete a stored model. Nothing is uploaded.
- Five stars instead of three, after `docs/architektur/gui-konzept.md`: melody, rhythm and a new "Words" bar. All three fit = 5. Without recognition (model not loaded, failed) the maximum is 4. Portuguese uses a grammar of the expected words, as in the closed draft #42.
- Vietnamese: words are shown as information only and the maximum stays 4, because the small Vosk model misses too many words with the northern default voice. A browser spike with sherpa-onnx is documented in `docs/analysis-speech-recognition.md`; it is a follow-up.
- Scoring moved into the hook `useRepeatScore` (analyser and recogniser can be injected for tests). New `src/pitch/stars.ts` holds the five-star mapping.
- Sticky action bars on the practice page also in landscape (from the closed draft #43).
- Dependency: `vosk-browser` 0.0.8 (Apache-2.0). pnpm override `uuid` 11.1.1 for GHSA-w5hq-g745-h8pq.

## 0.10.2 — 2026-10-15

- Ein neues Wort beginnt bei «Was bedeutet das Wort?». Die drei Seiten «Hören · n von 3» entfallen. Das Wort spielt einmal beim Öffnen, wenn der Browser es erlaubt. Schrift, Umschrift, Tempo, «Noch einmal hören» und «Wörter überspringen» stehen auf derselben Seite.

## 0.10.1 — 2026-10-15

- In der Wortrunde liegen «Noch einmal hören» und «Weiter» in derselben Leiste. Die Leiste bleibt unten, die beiden Knöpfe liegen nebeneinander und decken sich nicht. Ein Tipp auf «Weiter» geht zum nächsten Schritt, auch quer und hoch. Vorher lag der klebende Knopf über «Noch einmal hören», und der Tipp spielte das Wort noch einmal ab.

## 0.10.0 — 2026-10-15

- Auf der Übungsseite bleibt der Hauptknopf unten kleben, sobald er bedienbar ist. Das gilt auf einem schmalen Bildschirm und auf einem kurzen, auch quer (Höhe bis 500 px). Liegt die Leiste unten, sitzt der Knopf darüber. Liegt die Leiste seitlich, zählt nur die sichere Zone. Auf dem Nachsprechen teilen sich «Aufnehmen» und «Weiter» diese Leiste, damit «Weiter» das Aufnehmen nicht verdeckt. Ein ausgeschalteter Knopf und «Fertig» bleiben im Text. Während das Mikrofon startet, bleibt die Leiste im Text. Der zusätzliche Abstand unten gilt nur auf der Übungsseite, damit der Knopf den Text nicht zudeckt. Ein fokussiertes Element scrollt über Knopf und Leiste. Auf einem schmalen Bildschirm sind die Abstände und die Schrift der Lernzeile etwas enger.

## 0.9.15 — 2026-10-15

- Zu Beginn stehen beide Sprachen im Text, untereinander. Zuerst die Sprache der App, deine Sprache. Danach die Sprache, die du lernen willst. Weiter bleibt aus, bis beide gewählt sind und sich unterscheiden. Dieselbe Sprache zweimal ist keine Richtung. Danach zeigt die Leiste oben dieselben Werte. Die Texte trennen «deine Sprache» und «die Sprache, die du lernen willst», auf Deutsch, Englisch, Portugiesisch (Brasilien) und Vietnamesisch. In allen vier Sprachen bleibt es bei «du», «you», «você» oder «bạn». Ohne Wahl sagt die Leiste «nicht gewählt».
- Wählt man die Sprache der App noch einmal als Lernsprache, bleibt die Sprache der App. Es wird nicht getauscht. Weiter bleibt aus, und ein kurzer Satz sagt, dass es dieselbe Sprache ist.
- `onboarded` wird erst bei Weiter auf wahr gesetzt. Ein Neuladen davor zeigt die Seite wieder. Eine Person, die beide Sprachen schon hat und das Feld nicht führt, gilt als fertig. Das Feld bleibt auf dem Gerät und geht nicht in den Export. Während dieser Seite fehlt die Lernsprache in der Leiste oben.

## 0.9.14 — 2026-10-14

- Schlägt `prompt()` fehl, bleibt das gemerkte Ereignis. Erst nach Erfolg wird es verworfen, damit ein zweiter Tipp noch geht.
- Chrome, Edge und Firefox auf iOS 16.4 und neuer zeigen denselben kurzen Satz wie Safari: Teilen, dann Zum Home-Bildschirm. Ältere Versionen dieser Browser bleiben ohne Eintrag. Safari bleibt auf jeder iOS-Version. Es wird nichts gespeichert.

## 0.9.13 — 2026-10-14

- In den Einstellungen steht «Zum Home-Bildschirm». Auf Chromium und Android merkt sich die Seite `beforeinstallprompt` und öffnet die Nachfrage beim Tippen. Auf iOS Safari steht ein kurzer Satz: Teilen, dann Zum Home-Bildschirm. Läuft die App schon allein (`display-mode: standalone` oder `navigator.standalone`), fehlt der Eintrag. Dieselbe Beschriftung gibt es auf Deutsch, Englisch, Portugiesisch (Brasilien) und Vietnamesisch. Es wird nichts gespeichert.

## 0.9.12 — 2026-10-14

- Ein Test hält fest, dass auf Deutsch zwei Sterne bleiben, wenn die Vorlage bei 280 Hz liegt und die Aufnahme bei 110 Hz. Der Abstand zählt in beide Richtungen. Liegt er über 4 Halbtönen, bleibt «teilweise» bei zwei.
- «Ich hätte gern eine Flasche Wasser, bitte.» von thorsten-high und mls-4576 liegt etwa 9 Halbtöne auseinander. Dafür gilt V2, also zwei Sterne. Ein nachgebauter Worker gibt den Median der Antwort an die Seite weiter. Die Grenze und die Speicherung bleiben, wie sie sind.

## 0.9.11 — 2026-10-14

- Die Grenze für die nahe Tonhöhe auf Deutsch ist 4 Halbtöne, nicht mehr 6. Liegt der Median der Aufnahme weiter weg, bleiben «passt» und «teilweise» bei zwei Sternen. Ein grüner Balken gibt weiter zwei, drei Sterne bleiben an «passt» und beiden grünen Balken. Die Zahl wird nicht gespeichert. Es kommt kein Profilfeld dazu.
- Ein Test auf der Seite gibt bei 120 Hz gegen 140 Hz einen Stern und bei 110 Hz gegen 280 Hz zwei. Die Antwort des Workers behält den Median. Ein Test mit zwei echten Dateien liegt auf beiden Seiten der Grenze: «Können Sie das bitte wiederholen?» von thorsten und thorsten-high darunter, «Können wir Telefonnummern tauschen?» darüber.
- Die Chrome-Prüfung der Aufnahme startet vor den langen Dateitests. Sie wartet 60 Sekunden über die Aufnahmedauer hinaus, damit ein langsamer Start nicht als «nicht rechtzeitig» zählt.

## 0.9.10 — 2026-10-14

- Die Erklärung zu den Sternen nennt nur noch die Regel, die in der App gilt. Sie spricht nicht von einem Geschlecht, weil die App danach nicht fragt. Liegt die mittlere Tonhöhe der Aufnahme nahe an der Datei, gilt auf Deutsch bei «passt» und «teilweise» Regel S3: zwei Sterne nur mit einem grünen Balken, sonst einer. Sonst bleiben es zwei. Drei Sterne, «daneben» und rückwärts bleiben, wie sie sind. Die Nähe ist der Abstand der beiden Mediane in Halbtönen, nach derselben Tonhöhenrechnung wie die Kurve. Die Grenze ist 6 Halbtöne. Auf der Kalibrierungshälfte, mit Stille und Opus, bleibt jedes Paar der beiden Männerstimmen darunter, höchstens 5,98. mls-4576 liegt meist darüber, der Median der Abstände bei etwa 9. Die Zahl wird nicht gespeichert, nicht exportiert, und es kommt kein Profilfeld dazu. Ein Test hält fest, dass die Seite ohne gesetztes Geschlecht und bei weit auseinanderliegender Tonhöhe bei zwei Sternen bleibt. Eine Mutante, die das Geschlecht still auf männlich setzt, fällt durch, weil die Vorlage thorsten-high männlich ist und die Tonhöhen in dem Test weit auseinanderliegen.

## 0.9.9 — 2026-10-14

- Bei «passt» und «teilweise» gibt Deutsch zwei Sterne nur, wenn ein Balken passt, sonst einen. Das ist Regel S3, und sie gilt nur, wenn die Vorlage und die sprechende Person dasselbe bekannte Geschlecht haben. Ein anderes Geschlecht oder ein fehlendes bleibt bei zwei, wie Portugiesisch, Englisch und Vietnamesisch in diesem Fall. Drei Sterne bleiben an «passt» und beiden grünen Balken. Bei «daneben» gibt es zwei nur mit einem grünen Balken, einen, wenn der bessere Balken teilweise ist, sonst keinen. Rückwärts bleibt ohne Stern. Die Sterne werden weiter nicht gespeichert. Das Profil speichert kein Geschlecht, deshalb bleibt eine Aufnahme in der App bei zwei, solange das Geschlecht fehlt. Die gewählte Stimme liefert das Geschlecht der Vorlage.
- Vietnamesisch ist «daneben», sobald die Tonhöhe über den Satz unter 0,2 liegt. Deutsch und Portugiesisch bleiben bei 0, Englisch bei −0,4. «passt» braucht weiter mindestens 0,2, deshalb gibt es auf Vietnamesisch zwischen 0 und 0,2 kein «teilweise» mehr aus der Tonhöhe allein. Auf der Kalibrierungshälfte liegen damit 48 von 235 richtigen fremden Stimmen bei höchstens einem Stern, und vais1000 39 von 117. Die Decke im Test ist 23 % der Sprache und 36 % einer Stimme. Englisch bleibt bei 20 % und 25 %. Deutsch auch: thorsten liegt bei 9 von 68, unter 20 % und unter 25 %.
- Die Kalibrierungshälfte für Portugiesisch hält 20 % und 25 % nicht. Die Decke im Test ist 28 % der Sprache und 35 % einer Stimme. Das sind 95 von 375 und bei Claribel 24 von 75. Das ist die gemessene Grenze, keine zweite Sternregel.
- Ein Test fängt die Mutante, die Vietnamesisch unter 0,2 noch «teilweise» lässt. Ein Test fängt die Mutante, die bei «teilweise» und zwei gelben Balken in Deutsch zwei Sterne vergibt, wenn das Geschlecht gleich ist. Ein Test fängt die Mutante, die den Rückwärts-Check vor der Frequenzverschiebung abschaltet: «Hallo.» von thorsten-high, rückwärts, mit Stille und Opus, gilt nur deshalb als rückwärts, weil die unverschobene Klangfolge stehen bleibt.
- «Dạ.» ist kürzer als 0,3 Sekunden. Die Satzdistanz will weiter acht Frames. Die Rückwärts-Sperre liest sechs Frames nur, wenn beide Seiten zu kurz für acht sind. Sonst gilt eine richtige «Dạ.» von vais1000 gegen vivos-32 als rückwärts. Rückwärts, mit Stille davor und danach und einem Opus-Durchgang, bleibt die Aufnahme unter zwei Sternen. Ist ein Urteil da, gilt sie als rückwärts.
- Zwei grüne Balken und nur zwei Sterne kommen daher, dass der Satz noch nicht «passt» ist. Die Sterne werden deshalb nicht auf drei angehoben. Darunter steht ein kurzer Satz: die Balken passen, der Satz noch nicht ganz.
- Die drei Zahlen des Lernstands haben ein sichtbares Wort: Gelernt, Heute, Behalten, und dasselbe in den anderen App-Sprachen. Die längere Erklärung bleibt hinter dem Info-Knopf.

## 0.9.8 — 2026-10-14

- Ein neues Wort kommt dreimal ohne Frage: Ton, Schrift, lesbare Umschrift in der App-Sprache, IPA und die Bedeutung. Danach erst «Was bedeutet das Wort?». Die FSRS-Karte entsteht bei der Antwort, nicht beim Hören. Eine Wiederholung überspringt die Einführung.
- Jedes geprüfte Wort hat eine Umschrift für Deutsch, Englisch, Portugiesisch (Brasilien) und Vietnamesisch. Am vietnamesischen Wort steht der Ton der Schreibung. không, đâu und đây bleiben in dieser Schreibung. Die IPA dieser drei Wörter trägt den ebenen Ton ˧.
- Einzelne Wörter starten bei 100 %. Diese Person kann 70 %, 85 % oder 100 % wählen. Die Wahl bleibt in ihrem Profil und geht in den Export, sobald sie gesetzt ist. Sätze behalten ihr Tempo. `playbackRate` bleibt 1.
- Die Hörprobe einer Piper-Stimme ist ein Gruss und eine kurze Vorstellung im normalen Tempo, mindestens zwei Sekunden, Datei `voice.sample__any__base.m4a`. Die vier XTTS-Stimmen behalten die Satzprobe. Ihre Lizenz ist nur nicht kommerziell, deshalb kommt keine neue Datei dazu.
- Deutsch hat eine optionale Frau: Piper `mls-4576`, Sprecherin 4576 aus Multilingual LibriSpeech (OpenSLR 94, CC BY 4.0), von Grund auf trainiert. Neue Nutzer bleiben bei der Männerstimme. Faber bleibt der Mann aus 0.9.6. Die Bezeichnung aus der Datensatzbeschreibung wird nicht ersetzt. Acht kurze Wörter dieser Stimme kommen aus einem Trägersatz, weil das Wort allein etwa 0,2 s Rauschen war. `manifest.json` hat 9888 Einträge.
- Auf Vietnamesisch nennt der Zweck von Đưa das Verb: «Chế độ Đưa hiển thị một câu lớn trên màn hình để bạn đưa cho người khác xem, …». Die Datei heisst `vi/help/ui.show__any__base.v2.m4a`, weil der Hilfe-Cache den Dateinamen als Schlüssel nimmt.

## 0.9.7 — 2026-10-13

- Ein neuer Satz hat die Tempo-Wahl direkt neben «Anhören»: Langsam, 85 % und Normal. Langsam ist der Anfang. Die Wahl bleibt für diese Person, auch beim nächsten Satz und nach einem Neuladen. «Anhören» spielt immer das gewählte Tempo, so oft man will. «Weiter» steht da, auch während der Wiedergabe und unabhängig vom Tempo. Nur während einer laufenden Aufnahme ist «Weiter» ausgeblendet.
- Der frühere Schritt «normal» fällt weg, weil die Tempo-Wahl ihn ersetzt. Nach «Normal» kann man wieder «Langsam» wählen. Pfeiltasten bewegen die Wahl. Der Schalter ist eine Gruppe mit `aria-pressed`.
- Die Wahl liegt nur auf dem Gerät, in den Einstellungen dieser Person. Sie geht nicht in den Export. Ein anderer Wert als 70 %, 85 % oder 100 % wird verworfen, dann gilt Langsam. Es entsteht keine Adresse, und `playbackRate` bleibt 1.
- Zieltext, Übersetzung, Anhören mit Tempo, dann Aufnahme. Erklärungen bleiben hinter dem Info-Knopf.
- Nach dem Nachsprechen stehen bis zu drei Sterne. Sie lesen die Satzprüfung aus 0.9.6 und die Balken Melodie und Rhythmus. Drei nur, wenn der Satz passt und beide Balken passen. Passt und teilweise bleiben bei zwei, auch wenn ein Balken daneben ist. Bei daneben gibt es zwei nur, wenn ein Balken passt, einen, wenn der bessere Balken teilweise ist, sonst keinen. Eine Aufnahme rückwärts bleibt ohne Stern. Ein falscher Satz bekommt nie drei. Ohne Balken keine Sterne. Die Sterne werden nicht gespeichert. Die Erklärung steht hinter dem Info-Knopf. Die spätere Spracherkennung bleibt eine andere Fassung.
- Während die Aufnahme läuft, ist «Weiter» weg, weil Stopp sonst zu nah daran liegt. Nach Stopp kommt «Weiter» wieder. Sonst bleibt «Weiter» sichtbar. Stopp liegt in der Aufnahmezeile, «Weiter» darunter mit Abstand.
- Der Lernstand dieser Person steht als kleiner Balken auf der Lernseite und etwas grösser auf der Startseite: gelernte Sätze und Wörter, heute wiederholt, behalten. Die Erklärung steht hinter dem Info-Knopf. Die Zahlen bleiben auf dem Gerät.
- Vor den Sätzen gibt es «Wörter überspringen». Die Wortkarten bleiben, wie sie sind: nicht gelernt und nicht falsch. Ein Satz, der so ein Wort braucht, bleibt zu. «Für mich merken» und die Einstellung speichern das für diese Person, nur auf dem Gerät.
- Wörter im Satz, die zur Übersetzung darunter gehören, haben eine feine punktierte Linie. Ein Wort ohne Zuordnung hat keine Linie. Die Erklärung steht hinter dem Info-Knopf. Im Zeigen-Modus bleibt die Linie hell auf dunklem Grund.

## 0.9.6 — 2026-10-13

- Beim Nachsprechen auf Portugiesisch (Brasilien) wird ein Wort seltener rot, wenn die Melodie nur etwas anders ist als die Vorlage. Unter 2,5 Halbtönen bleibt es grün, bis 5 gelb, darüber rot. Vietnamesisch, Deutsch und Englisch bleiben bei 1,5 und 3.
- Auf Portugiesisch wird ein Wort nur noch rot, wenn die Melodie klar in die andere Richtung läuft und das Wort in der Vorlage hörbar steigt oder fällt. Eine kleine Abweichung bleibt höchstens gelb. Die Richtung wird dort gelesen, wo die Wörter zeitlich zusammengehören, nicht stur von vorn nach hinten. Deutsch, Englisch und Vietnamesisch bleiben bei der bisherigen Regel: unter −0,15 auf der geraden Zeitachse wird das Wort rot.
- Die Satzprüfung sagt «passt», «teilweise» oder «daneben». Sie liest die Tonhöhe über den ganzen Satz, den Anteil der Wörter, die in die andere Richtung laufen, den Abstand der Klangfolge und die Wortreihenfolge aus der zeitlichen Zuordnung. «passt» braucht vorgeschlagen eine Tonhöhe ab 0,2, höchstens die Hälfte der Wörter gegenläufig, den Klangabstand höchstens 0,20 und keine umklappende Wortfolge. «daneben» bei einer Aufnahme rückwärts, bei einer Wortfolge unter 0,5, bei einer Tonhöhe unter 0 (Englisch unter −0,4) oder ab 0,67 gegenläufigen Wörtern. Sonst «teilweise». Stille am Anfang und am Ende wird vor diesem Abstand abgeschnitten. Liegt der ungeschnittene Abstand niedriger, gilt der. Eine Pause um die eigene Aufnahme zieht den Abstand damit nicht über 0,20, und ein Opus-Durchgang auf der Kalibrierungshälfte bleibt darunter. Die Schwellen sind Vorschläge. Ein falscher Satz und eine rückwärts gespielte Aufnahme bekommen damit nie «passt». Der nächste falsche Satz auf der Kalibrierungshälfte ist eine Anrede-Variante von vais1000 bei etwa 0,224. Der portugiesische Melodiebalken bleibt zusätzlich streng und sagt «passt» nur, wenn die Klangfolge noch die Datei ist, Abstand höchstens 0,26. Liegt sie knapp darüber, bis 0,37, sagt der Balken «daneben». Eine andere Stimme behält die lockereren Wortfarben und verliert «passt» auf diesem Balken. Deutsch, Englisch und Vietnamesisch bilden den Balken weiter aus den Wortfarben. Sterne zeigt diese Fassung nicht. Die spätere Ableitung gibt 3 nur bei «passt» und beiden Balken «passt». «passt» und «teilweise» bleiben bei 2. Bei «daneben» gibt es 2 nur, wenn ein Balken «passt» ist, 1 wenn der bessere Balken gelb ist, sonst 0. Eine rückwärts gespielte Aufnahme bleibt bei 0, auch nach einem Opus-Durchgang: die Frequenzverschiebung lässt eine rückwärts nähere Form unverschoben. Eine richtige Aufnahme in einer anderen Stimme soll höchstens in 20 % der Fälle bei 0 oder 1 Stern landen, keine einzelne Stimme über 25 %. Auf der Kalibrierungshälfte halten Deutsch, Englisch und Vietnamesisch das. Portugiesisch nicht: der Pool und Claribel liegen darüber. Ein falscher Satz darf dabei 2 Sterne bekommen. «passt» und 3 Sterne bleiben ihm verwehrt, ebenso 2 oder 3 Sterne einer rückwärts gespielten Aufnahme. Die eigene Datei behält 3 Sterne.
- Die Stimme faber ist ein Mann, nicht eine Frau. Die Modellkarte nennt das Geschlecht nicht. Die Datensatzseite widerspricht sich: die Beschreibung nennt einen männlichen Sprecher, der Demografie-Absatz sagt, Alter und Geschlecht seien nicht angegeben. Die App folgt der Beschreibung. Die veröffentlichte Hörprobe bei etwa 202 Hz entscheidet das nicht.

## 0.9.5 — 2026-10-12

- Portugiesisch (Brasilien) hat vier zusätzliche Frauenstimmen: Daisy Studious, Gracie Wise, Tammie Ema und, als Versuch, Claribel Dervla. Die Dateien sind offline mit Coqui XTTS-v2 erzeugt, Sprache `pt`. Der Standard für neue Nutzer bleibt cadu. Wer schon eine Stimme gewählt hat, behält sie. Claribel bleibt, bis `SHIP_CLARIBEL` in `src/audio/voices.ts` auf falsch steht. Pull Request 24 behält 0.9.1.
- Die Lizenz ist die Coqui Public Model License 1.0.0. Sie erlaubt nur nicht kommerzielle Nutzung. Das gilt für das Modell und für das erzeugte Audio. Der Text steht in `LICENSE.txt` im Stimmordner, in `docs/samples/LICENSE.txt` und in NOTICE.txt. Die App bleibt für die Familie und ist nicht kommerziell.
- Die Revision ist `6c2b0d75eae4b7047358e3b6bd9325f857d43f77`. Die SHA-256 der Gewichte steht in `tools/generate_xtts.py` und wird vor der Synthese geprüft. Die Gewichte liegen nicht im Repo. `coqui-tts` 0.27.2 ist nur das Erzeugungswerkzeug.
- Dieselben Stufen wie bei Piper: 150 Sätze in drei Tempi, Basis, 70 % und 85 %, vier Stimmen, zusammen 1800 m4a, plus die `align.json` aus `tools/align_clips.py`. Die Wortzeiten kommen aus der Phonemuhr von cadu und liegen auf der XTTS-Datei. Eine Datei unter 0,3 Sekunden oder eine kurze Datei mit zu wenig stimmhaften Frames wird nicht übernommen.
- XTTS spricht manchmal das Satzzeichen mit. Jeder Satz und jedes Wort wird ohne Satzzeichen am Ende gesprochen. `faster-whisper` small, Sprache `pt`, Temperatur 0, prüft die Basisdatei. Ein zusätzliches `ponto`, `vírgula`, `interrogação`, `exclamação` oder `reticências`, das nicht schon im Text steht, wird verworfen. Mehr als ein Wort über dem Text ebenfalls. Ein Wort darüber bleibt, weil der Erkenner ein Wort manchmal spaltet. Die Dauergrenze `Wörter × 0,72 + 0,85` Sekunden plus 0,03 bleibt zusätzlich. Dieselbe Dauerformel steht in `src/pitch/clip-plausible.ts`. Der Spracherkenner ist nur das Erzeugungswerkzeug, nicht Teil der App. 149 der 150 Sätze enden im Text mit einem Satzzeichen und sind deshalb neu gesprochen, in allen drei Tempi, und die Zeitdateien dazu neu gelegt.
- Dieselben neunzehn Wörter wie in 0.9.0, in der Zitierform, je Basis, 70 % und 85 %, ohne Zeitdatei, wie die Piper-Wörter. Vier Stimmen, 228 Dateien. Dieselbe Prüfung auf Dauer, stimmhafte Frames und die Längengrenze gilt für diese Wörter.
- `manifest.json` hat 9278 Einträge, 7358 Audio und 1920 Zeiten. 117 Sätze bleiben ohne Zeitdatei: Daisy 22, Gracie 32, Tammie 30, Claribel 33. Tammie «O senhor pode me dizer a regra atual?» bleibt ohne Zeitdatei: «O» liegt auf 17 ms, mitten im Vokal, und der Rhythmus gegen die eigene Datei ist gelb. Der Audio-Cache lässt 12000 Einträge.

## 0.9.4 — 2026-10-12

- Auf der Satzseite, in Heute lernen und bei der Wortvorstellung steht zuerst der Satz oder das Wort in der Lernsprache, gross, auf einer Karte. Direkt darunter die Übersetzung. Dann Anhören mit dem Tempo, dann Aufnehmen. Sobald eine Aufnahme bewertet ist, stehen die Wörter, die Balken und der Hinweis direkt darunter, nicht unter den Erklärungen.
- Erklärungen, Kulturhinweise zum Satz, Aussprache- und Stimmenhinweise und die übrigen Hilfetexte stehen hinter einem Info-Knopf (i). Ein Tippen öffnet ein Blatt. Escape, Tippen daneben und «Schliessen» machen es zu. Die Seite selbst zeigt den Lerninhalt.
- «Vorlesen» im Blatt spricht die Erklärung in der Sprache der App. Zuerst die mitgelieferte Piper-Datei unter `public/audio/{sprache}/help/`. Fehlt sie oder ist sie offline nicht da, spricht `speechSynthesis` denselben Satz. Satz-Audio geht weiter nicht über `speechSynthesis`.
- Die Karten und Knöpfe sind heller und kräftiger. Der Text bleibt dunkel auf hellem Grund, im Zeigen-Modus hell auf dunklem Grund.
- «Vorlesen» geht nach einem Abbruch, einer Pause oder anderem Audio von «Stopp» zurück auf «Vorlesen». Der nächste Absatz startet dann nicht.
- Eine geänderte Erklärung behält die alte Datei nicht: `tools/help_audio.py` vergleicht den SHA-256 des Textes.
- Die Hilfedateien liegen im Precache. Satz-Audio bleibt draussen.
- Die App-Sprache Englisch steht im Dokument und in `speechSynthesis` als `en-US`.
- Bei 375 px bleiben die Sprachwahl und die Navigation in der Breite.

## 0.9.1 — 2026-10-12

- Nach dem Nachsprechen stehen die Wörter immer da. Jedes Wort zeigt Melodie und Rhythmus, nicht nur die schlechtere Farbe. Grün, gelb und rot bleiben. Ein Wort ohne bewertbare Stimme bleibt grau.
- Was sich nicht bewerten lässt, sagt einen Satz mit dem nächsten Schritt, in allen vier Sprachen, mit `role="status"`. Das gilt für zu kurz, zu leise, fehlende Wortzeiten, eine Aufnahme, die sich nicht zuordnen lässt, und eine Zeile, von der nur ein Teil eine Farbe hat. Die Balken bleiben nicht als leere Spur stehen. Im Zeigen-Modus ist dieser Satz hell auf dunklem Grund.
- Die gehörte Datei und eine andere gebündelte Stimme desselben Satzes behalten Wortfarben und beide Balken. Ein grosser Tonhöhenabstand und eine gegenläufige Lautstärke nehmen die Balken nicht mehr weg. Dieselbe Prüfung hatte die andere Stimme des richtigen Satzes mitgetroffen.
- Eine Aufnahme, die rückwärts näher an der Datei liegt, bleibt «unklar», ohne Balken und ohne Farben. Der Abstand der Klangfolge muss dafür über 0,12 liegen. Eine andere Stimme desselben Satzes bleibt darunter. Fehlt die Klangfolge, gilt weiter die Tonhöhe. «Das lässt sich nicht zuordnen» steht nur, wenn keine Balken da sind.
- Ein Hinweis auf einen anderen Satz steht in dieser Fassung nicht. Die Klangfolge trifft die richtige Zeile in einer anderen Stimme zu oft.
- Hat die Datei selbst zu wenig Stimme, steht das, nicht «Zu leise». joe bei «Help!» und «I cannot breathe.» bleibt so. Ein Wort mit zu wenig Stimme in der Datei wird mit seinem Text genannt. Der Rhythmus eines Wortes ist, wie lange es in der Aufnahme klingt, gelesen aus dem Zuordnungspfad der Klangfolge, geteilt durch die Dauer desselben Wortes in der Datei und durch das Tempo der ganzen Aufnahme. Die laute Spanne in einem linear abgebildeten Fenster ist nur der Ersatz, wenn die Klangfolge fehlt: bei durchgehender Rede wäre das Verhältnis sonst nahe 1. Die lokale Dehnung ist nur der Ersatz, wenn auch keine Lautstärke da ist. Ein gleichmässig langsameres Nachsprechen bei 70 % bleibt auf den Wörtern grün. Der Rhythmusbalken bleibt dabei unvollständig. Gegen die eigene Datei bleibt der Rhythmus grün, auch mit Vorlauf. Eine andere Stimme desselben Satzes kann gelb oder rot sein. Bei «Können Sie das bitte aufschreiben?» ist «Sie» in der anderen Stimme gelb.
- Die Tonhöhe eines Fensters gilt für seine Mitte, nicht für seinen Anfang. Sonst liegt die Stimme etwa 64 ms vor dem Wort, und bei cadu «Você pode escrever isso, por favor?» bleiben «Você» und «isso» grau. Die Zeitdatei kommt wieder aus `tools/align_clips.py`. Gegen die eigene Datei ist jedes Wort grün.
- Eine fast stille Stelle am Ende kann noch eine Tonhöhe tragen. Leiser als 8 % der lautesten Stelle verlängert sie die Spanne nicht über sechs Fenster hinaus, und ein einzelnes lauteres Fenster danach auch nicht. Ohne diese sechs Fenster wird ein ausklingender Vokal zu kurz. Sonst zieht die Zuordnung die späteren Wörter auseinander. Ein leiser Anlauf vor dem Einsatz, kürzer als elf Hundertstelsekunden und spürbar leiser als der Satz danach, zählt nicht als Anfang. Die Datei bekommt dieselben frühen Fenster wie die Aufnahme, sonst bleibt der Anlauf nur auf der Aufnahme. Sonst läuft das Tempo der ganzen Aufnahme zu lang, sobald das Mikrofon einen Vorlauf hat.
- Bei cadu liegt «isso,» nur am Anfang über der Klarheit 0,6, der Rest der Zeit darunter. «favor?» trackt den Vokal oft bei etwa 616 Hz, über der Obergrenze von 450 Hz und unter der Klarheit 0,6. Der Kern um 2,3 Sekunden bleibt stimmhaft. Gegen die eigene Datei, mit Vorlauf, Nachlauf, einem Opus-Durchgang und dem Chrome-Mikrofonweg, sind «isso,» und «favor?» grün, und drei Takes bleiben gleich. Dasselbe gilt für joe «down,». Ein Wort ohne Melodie behält die Rhythmusfarbe nur, wenn der Pfad in der grünen Spanne liegt und an der Stelle Stimme ist. Sonst bleibt das Wort grau.
- Vier Clips bleiben ohne Farbe gegen sich selbst und sind im Clip-Test genannt: joe bei «Help!» und «I cannot breathe.», und vais1000 bei «Dạ.» und «Vâng.». Dort fehlt die Stimme in der Datei, oder die Datei ist kürzer als 0,3 Sekunden. «It hurts here.» und «Where is the hospital?» haben jetzt genug Stimme, und jedes bewertbare Wort bleibt grün.
- `tools/align_clips.py` zieht fünf fehlende Zeitdateien nach, alle vivos-32: «Xin viết ra giúp tôi.», «Chào anh.», «Chào cô.», «Chào ông.» und «Ngon quá.». Das Längenverhältnis darf bis 2,05 reichen, und das Band der Zuordnung ist 0,22 statt 0,18. Die Wortzahl stimmt, die Grenzen liegen unter einer Zehntelsekunde. Die anderen 40 Basisclips bleiben ohne Zeitdatei: der Phonemisierer zieht Funktionswörter zusammen («Es ist», «I am», «for an»), die Wortzahl passt nicht, und die Seite sagt das.

## 0.9.0 — 2026-10-12

- Vor den neuen Sätzen kommen höchstens sechs Wörter. Jedes Wort ist eine eigene Karte, zum Beispiel `de-vi:w.water`, pro Person. Wörter und Sätze teilen sich die 15 neuen Karten am Tag, über alle Richtungen. Wiederholungen bleiben vorn, höchstens acht. Ab 20 fälligen Karten gibt es keine neuen Wörter und keine neuen Sätze.
- Ein neues Wort: einmal langsam hören, die Schrift bleibt sichtbar, vier Bedeutungen in der App-Sprache. Richtig zählt als «Gut», falsch zeigt die Bedeutung und zählt als «Nochmal». Kein Mikrofon und kein Schreiben. Bei einer späteren Wiederholung kommen nach der richtigen Bedeutung die vier Abstände.
- Ein Satz geht erst auf, wenn jedes geprüfte Schlüsselwort mindestens einmal «Gut» oder «Leicht» war. Ein Satz ohne geprüftes Schlüsselwort ist sofort offen. Freie Satzplätze gehen zuerst an die Sätze, deren Wörter heute richtig waren. Fällige Sätze verbrauchen diese Plätze nicht. Die Wörter kommen aus den nächsten Sätzen, die noch ein Wort ohne Karte haben, auch wenn der Satz selbst noch zu ist. Füllwörter sind keine Schlüsselwörter. Die Startseite nennt das fehlende Wort und die Sätze, die heute noch auf die Wörter warten. Steht noch keiner in der Liste, steht dort «Bis zu N neue Sätze nach den Wörtern». Stehen schon welche da, ist die Zahl die volle. Ist alles gelernt, bleibt sie bei 0. Höchstens sechs neue Wörter am Tag, auch über mehrere Sitzungen.
- Geprüft sind die Handliste (ich, ja, bitte, danke, nicht, wo, hier, Wasser, Hilfe!) und die Visum-Gruppen (Tage, bleiben, Dokumente, E-Visum, Visum, verlängern, Gesuch, aktuell, Regel, Passfoto). «nein» ist keine eigene Karte: auf Portugiesisch und Vietnamesisch wäre es dieselbe Form wie «nicht». Zahlen sind noch nicht geprüft. Neunzehn Wörter, Piper-Zitierform der Männerstimmen, 70 %, 85 % und 100 %. 291 Dateien, Median 6254 Bytes, zusammen 2'038'931 Bytes. Eine ältere Stimme spielt das Wort mit der Standardstimme dieser Sprache.
- Die Sterne und die Spracherkennung kommen in einer späteren Fassung, 0.10.0 oder danach. Diese Fassung bewertet den gesprochenen Satz weiter nicht.

## 0.8.1 — 2026-10-12

- Im Zeigen-Modus sind Karten, Knöpfe, Chips, Karaoke-Wörter, Hinweise, Statusfelder und Details dunkel, mit heller Schrift. Das gilt auch für die obere Leiste und die Navigation. Der Text erreicht WCAG AA (4,5:1, grosse Schrift 3:1).
- Unter «Für die andere Person» steht, wozu Zeigen da ist: ein Satz gross auf dem Bildschirm, zum Hinhalt an jemand anderen, zum Beispiel im Notfall oder in der Apotheke, und das Audio lässt sich abspielen. Derselbe Satz steht auf Englisch, Portugiesisch (Brasilien) und Vietnamesisch.
- Kurve, Wortfarben und Balken aus 0.8.0 bleiben auf der Satzseite und in der Übung. Im Zeigen-Modus sind dieselben Flächen dunkel: Wort-Chips, Tonkacheln, Balken und die gezeichnete Kurve. Grün, gelb und rot bleiben unterscheidbar, und der Text bleibt bei WCAG AA.

## 0.8.0 — 2026-10-12

- Nach jeder Aufnahme, beim Nachsprechen in der Übung und auf der Satzseite, liegt die eigene Tonhöhe über der Kurve der gehörten Datei. Die Wörter stehen darunter. Grün, gelb oder rot ist das schlechtere von Melodie und Rhythmus. Zu wenig stimmhafte Frames im Modell bleiben ungefärbt.
- Diese Fassung zeigt keine Sterne und sagt nicht, ob der Satz der richtige war. Kurve, Wortfarben und die Balken für Melodie und Rhythmus bleiben. Die Sterne kommen mit der Spracherkennung in 0.10.0 oder danach. Die vier Bewertungen bleiben der Weg durch den Planer. Die Rückmeldung ändert den Lernstand nicht.
- Ein Tippen auf ein Wort spielt zuerst das Modell, dann die eigene Stelle. Beide laufen nicht zugleich. Im Detail hat Modell und Du je einen Knopf «Hören». «Nochmal» nimmt neu auf und ersetzt die Aufnahme. «Weiter» bleibt «Weiter» und gibt das Mikrofon frei.
- Zwei Balken, Melodie und Rhythmus. Keine Prozentzahl.
- Ein gleichmässig langsameres Nachsprechen färbt die Wörter nicht rot. Die lokale Dehnung bleibt etwa bei 0,75 bis 1,33. Der Rhythmusbalken folgt dem Tempo der ganzen Aufnahme gegen die Datei, die gerade gehört wurde, auch bei 70 % und 85 %.
- Die Balken bleiben leer, wenn weniger als etwa 60 % der bewertbaren Wörter eine Farbe haben. Der Text sagt dann nicht «passt». Eine Aufnahme ist «unklar», wenn sie deutlich flacher ist als die gehörte Datei, wenn sie rückwärts besser passt als vorwärts, oder wenn ein Dauerton auf eine gesprochene Lautstärke trifft. Eine kurze ebene Phrase gegen sich selbst bleibt klar. Eine einzelne gespiegelte Silbe bleibt eine Teilbewertung.
- Fehlen die Wortzeiten für die gehörte Stimme, steht das unter den Kurven. Die Klarheit der Tonhöhe liegt bei 0,6, damit die tiefe englische Stimme nicht an der Schwelle hängen bleibt. Die untere Grenze bleibt 70 Hz.
- `npm run test:clips` prüft die mitgelieferten Aufnahmen. Dafür braucht es ffmpeg. `npm test` nicht.
- Vietnamesisch kann einen Satz pro Silbe zeigen, etwa «Du bist gestiegen. Der Ton sollte fallen.» Im Süden bleiben hỏi und ngã ohne solchen Satz. Der Hinweis «Nördliche Stimme» erscheint nur bei der Stimme vais1000. Portugiesisch, Englisch und Deutsch haben keinen Tonhinweis.
- Zu wenig Stimme, eine Aufnahme unter 0,3 Sekunden oder eine unklare Zuordnung zeigen die Kurven ohne Farben. Fehlt die Zeitdatei oder passt sie nicht, bleiben die Farben weg. Die eigene Aufnahme wird linear auf die Modellzeit gelegt.
- Die Aufnahme stoppt von selbst nach etwa 15 Sekunden. Das Mikrofon wird mit Echounterdrückung gefragt, ohne Rauschunterdrückung und ohne automatische Lautstärke. Rauschunterdrückung und die automatische Lautstärke bleiben aus. Die Echounterdrückung bleibt an und hält den Lautsprecher draussen. Beim Start der Aufnahme stoppt die gehörte Datei, auch ein Wort aus der Rückmeldung. Die Rückmeldung ist während der Aufnahme weg. «Anhören» ist schon aus, während das Mikrofon noch startet. «Meine Aufnahme» ist während der Aufnahme aus. Läuft sie schon, stoppt sie und geht an den Anfang, sobald eine neue Aufnahme startet. Versteckt sich der Tab, während die Mikrofonfreigabe noch offen ist, sind die Knöpfe auf der Satzseite wieder frei. Tonhöhe und Klangfolge laufen in einem Worker, nach einem Heruntersampeln auf 16 kHz, damit die Seite dabei nicht stehen bleibt. Die Merkmale der gehörten Datei bleiben für die nächste Aufnahme im Speicher. Die Frequenzverschiebung läuft nur, wenn die Form noch nicht passt. Ein Satzwechsel verwirft die vorige Aufnahme. Die Samples bleiben nicht im Worker, nicht in IndexedDB und nicht im Netz.
- Ohne Mikrofon oder bei verweigerter Erlaubnis bleibt der bisherige Hinweis, und die Sitzung geht weiter. Die Aufnahme verlässt das Gerät nicht, steht nicht in IndexedDB und nicht im Export.
- In Transport heissen drei Zeilen neu: «Ich bin seekrank.», «Cho tôi một chiếc taxi.» und «phà ra đảo». Sân ga steht im Hinweis und im Gloss. Auf Portugiesisch steht VLT für Rio und die Baixada Santista, und für die Metro «estação». Die drei Sätze dazu sind Kontext, nicht gesprochener Text, deshalb gibt es dafür keine neuen Clips. Der Vietnam-Hinweis verlinkt das Công báo. «oder über die App» steht beim vereinbarten Preis. GrabCar wird nicht als Vertragswagen bezeichnet. Der Audio-Cache lässt 8000 Einträge, mit Abstand zur Manifestlänge.
- Die Klangfolge wird je Koeffizient auf Mittelwert und Streuung normiert, und die Mel-Filter werden in Schritten von 4 % bis etwa ±20 % verschoben. Liegt der Abstand über der Grenze der Sprache, bleiben die Balken leer. Das sagt nicht, ob der Satz der richtige war. Ein Wort, dessen gehörte Kurve sich bewegt, braucht dieselbe Richtung, sonst bleibt es höchstens gelb.
- «Keine Wortzeiten für diese Stimme.» erscheint erst, wenn die Zeitdatei fehlt. Solange sie noch lädt, bleibt der Satz weg.
- Die drei neu gesprochenen Zeilen (seekrank, Taxi, Fähre) heissen im Dateinamen `.v2`, samt 70 %, 85 % und den Zeitdateien. Ein Gerät, das die alten Namen aus 0.7.0 im Audio-Cache hat, verwirft genau diese 32 Einträge beim Start. Offline fehlen sie, bis die neuen Dateien geladen sind. Der Cache wird dafür nur einmal je Versionsmarke durchgesehen, nicht bei jedem Start.
- Nach dem Speichern zeigt das Namensfeld den bereinigten Namen. Fehlt die Person, sagt das Menü das. Scheitert das Hinzufügen, weil schon zehn Personen da sind, nennt es dieses Limit. Die Meldung über eine ungültige Exportdatei erscheint dabei nicht.

## 0.7.1 — 2026-10-12

- Tippt man den Namen, bevor der gespeicherte Stand ankommt, bleibt der getippte Text. «Weiter» speichert diesen Namen. Wechselt die aktive Person, übernimmt das Feld den Namen dieser Person.
- Ein leerer oder unsichtbarer Name sagt: «Der Name braucht ein sichtbares Zeichen.» Die Meldung über eine ungültige Exportdatei erscheint dabei nicht.

## 0.7.0 — 2026-10-11

- Neue Situation Transport, nach den bisherigen neun. Zwanzig kurze Sätze, vom kurzen zum längeren: Taxi und Ziel, Preis und Taxameter, Halt, Kennzeichen, Bestellung in der App, Ticket, Haltestelle, Aussteigen, Linie, Gleis, Dauer, Gate, Verspätung, verpasster Anschluss, Fähre und Übelkeit auf dem Schiff. Dieselben vier Sprachen und dieselben Stimmen wie bisher, mit 70 %, 85 % und 100 %, Wortzeiten wo die Zuordnung trägt, und der Wort-für-Wort-Gloss. Der Kann-Satz der Situation sagt, dass man nach Weg, Preis und Ticket fragen kann.
- Vier Kulturhinweise, ungeprüft wie die übrigen: Vietnam (Taxameter und App nach Nghị định 158/2024/NĐ-CP, Grab, Einzelticket der Hà Nội Metro), São Paulo und Brasilien (Taxameter nach dem Gemeindegesetz, 99 und Uber), ZVV (Ticket vor der Abfahrt, Schiff, Kurzstrecke), London (Pay as you go, antippen). Was nicht belegt ist, steht als «noch nicht geprüft». Philippinen, Paraguay, Thailand und Portugal als Land haben keinen eigenen Ländercode in den Hinweisen.
- Wer beide Sprachen wählt und die Seite verlässt, ohne «Weiter» zu tippen, hat trotzdem die Männerstimme als Standard. Der Hinweis auf Männerstimmen erscheint dann nicht.
- Ein Personenname im Import muss sichtbar sein. Ein unsichtbarer Name lehnt die ganze Datei ab. «Alle ersetzen» lässt niemanden aus. Ein ZWJ zwischen zwei Emoji bleibt im Namen. Ein Speichern für eine gerade gelöschte Person schreibt keine Zeile.

## 0.6.0 — 2026-10-11

- Mehrere Personen können auf einem Gerät lernen, bis zu zehn. Jede Person hat einen eigenen Namen, eine eigene App-Sprache, eine eigene Lernsprache, eine eigene Stimme und einen eigenen Lernstand. Geladene Stimmen und Audiodateien bleiben gemeinsam und werden nicht pro Person kopiert.
- Oben in der Mitte stehen immer die aktuelle Person und die gewählte Lernsprache, mit der Variante, wenn es eine gibt. Ein Tippen wechselt die Person oder die Lernsprache an dieser Stelle. Das ist der einzige Schalter für beides. Hinzufügen, Umbenennen und Löschen sitzen in demselben Menü. Löschen fragt nach und entfernt nur den Lernstand dieser Person.
- Ein bestehendes Gerät wird zur ersten Person. Karten, Notiz und Stimme bleiben. Der Name ist leer, bis er eingegeben ist. Exportformat 4 speichert eine Person oder alle Personen. Formate 1 bis 3 werden als eine Person gelesen und ersetzen die anderen nicht still. Alle Personen ersetzen braucht eine eigene Bestätigung. Eine abgelehnte Datei zeigt ihren Inhalt nicht.
- Wechselt eine Person die Stimme, bleibt eine Stimme, die eine andere Person noch benutzt. «Bisherige Stimme behalten» erscheint in den Einstellungen nur, wenn die vorige Stimme vollständig geladen ist.
- Während eine Datei spielt, bleiben ihre Wortzeiten, auch wenn das Tempo wechselt. Die Markierung folgt `requestAnimationFrame`. Eine fehlende Zeitdatei wird nicht für den Rest der Sitzung gemerkt. `onnx` 1.17.0 ist nur für das Erzeugen der Zeiten festgelegt, nicht als Abhängigkeit der App. Fehlt das Paket, endet das Skript mit einem Satz.
- Die Sprachwahl zu Beginn speichert jede Wahl sofort. «Weiter» wird frei, sobald beide Sprachen stehen, auch wenn die Lernsprache oben gewählt wird. Die Seite bleibt bis zu diesem Knopf, damit die Standardstimme gesetzt wird.
- Ein Personenwechsel setzt die offene Seite neu, stoppt laufendes Audio und schreibt den Lernstand auf die Person, die beim Tippen aktiv war.
- «Alle Personen ersetzen» sichert vorher alle Personen, sagt bei einer leeren Notiz, dass alle Notizen überschrieben werden, und fragt in einem zweiten Schritt nach. Ersetzen einer einzelnen Person benennt sie nicht um.
- Zehn Personen bleiben das Maximum, auch bei einem zweiten Klick. Ein Name braucht ein sichtbares Zeichen. In der Leiste steht er so, dass eine fremde Schreibrichtung den Rest nicht mitzieht. Im Zeigen-Modus steht der Name nicht oben.
- Eine Stimme, die nach dem Löschen niemand mehr benutzt, verlässt den Offline-Speicher. «Alle Personen exportieren» sagt, warum der Knopf aus ist, solange eine Person unvollständig ist. Die Texte nennen Stimmen und Audiodateien, nicht Bilder.

## 0.5.0 — 2026-10-11

- Während eine Stimme spielt, wird das gesprochene Wort markiert. Vietnamesisch läuft Silbe für Silbe, weil die Schrift die Silben mit Leerzeichen trennt. Unter der Zeile steht die andere Sprache Wort für Wort. Ein Tippen markiert die verbundenen Wörter auf beiden Seiten, auch wenn mehrere Wörter auf beiden Seiten zusammengehören. Die Zuordnung ist nicht geprüft. Das steht unter der Zeile.
- Die Markierung lässt sich in den Einstellungen abstellen, an derselben Stelle wie die Sprachen. Sie geht nicht in den Export. Fehlt eine Zeitdatei oder passt sie nicht zur Zeile, bleibt die Markierung aus.
- Die Zeiten kommen aus den Phonemlängen von Piper, mit `noise_scale` 0, und werden mit dynamischer Zeitverzerrung auf die vorhandene Datei gelegt. Montreal Forced Aligner ist hier nicht installiert. Eine Datei, deren Wörter nicht zur Aufnahme passen, bekommt keine Zeitdatei. 70 % und 85 % strecken dieselben Zeiten gleichmässig.
- «Für offline laden» holt die Zeitdateien der Stimme mit. Der Fortschritt zählt sie mit, bei der vietnamesischen Standardstimme 796 Dateien, 597 Audio und 199 Zeiten. Eine 404 zählt wie bei einer Audiodatei. Wird eine andere Stimme gelöscht, gehen ihre Zeitdateien mit. Sie bleiben aus dem Precache.
- Im Schritt Hören bleibt die Wortzuordnung verborgen, bis die Bedeutung gewählt ist. Eine Zeile mit einem Platzhalter, etwa `[tên]`, bleibt neben der gesprochenen Zeile sichtbar.
- Auf der Startseite erscheint «Bisherige Stimme behalten» nur, wenn eine andere Stimme dieser Sprache vollständig im Cache liegt. Der Knopf wählt diese Stimme.
- Eine Zeitdatei über 16 KB oder ein Name ausserhalb von `manifest.json` ergibt keine Markierung. Das letzte Wort darf höchstens 0,1 Sekunden nach der Audiodauer enden, multipliziert mit dem Tempofaktor. Beim Nachschlagen laden 70 % und 85 % die Zeiten der Datei, die gerade spielt.
- Die Startseite sagt «Für offline noch nicht vollständig geladen», solange die Lernsprache nicht vollständig im Cache liegt. Der Satz nennt kein Update, weil er auch bei einer neuen Installation stimmt.
- Die Prüfsummen gelten auch für die `.onnx.json`-Dateien und für die vier älteren Modelle.

## 0.4.0 — 2026-10-11

- Jede Lernsprache hat eine Stimmenwahl, an derselben Stelle wie die Sprachen. Eine neue Installation startet mit einer Männerstimme. Wer die App schon benutzt, behält die bisherige Stimme und sieht einmal den Hinweis, dass Männerstimmen da sind.
- Deutsch thorsten (hoch und mittel), Englisch joe, Portugiesisch cadu und faber: der Datensatz ist CC0, die Stimme nicht. Die Modelle sind von lessac feinjustiert, und lessac gilt nur für Forschung. LJSpeech bleibt gemeinfrei. Vietnamesisch: zwei Sprecher aus vivos (`x_low`, CC BY-NC-SA 4.0, das Material ist verändert), zusätzlich zu vais1000 (Datensatz CC BY 4.0, ebenfalls verändert). Der Akzent der Männerstimmen ist nicht dokumentiert, die Qualität ist niedrig. Links auf die beiden Creative-Commons-Lizenzen stehen in der App und in NOTICE.txt. In beiden vivos-Ordnern liegt eine LICENSE. Die Hörproben haben eine Lizenznotiz.
- Langsam und normal bleiben eigene Dateien (`ffmpeg atempo`), mit derselben Lautstärke-Normalisierung. Piper liefert für diese Modelle keine Wortzeiten. Es gibt keine Zeitstempel-Dateien. `piper-tts` 1.8.0 und die Prüfsummen der vier Modelle stehen im Erzeugungsskript.
- Jede Stimme hat «Für offline laden», mit Fortschritt, «offline bereit», einem erneuten Versuch und einem Hinweis, wenn der Speicher voll ist. Ein Update löscht alte Audiodateien aus dem Precache. Die App kopiert sie nicht, damit wenig Speicher das Update nicht blockiert. Danach ist man online. Die Startseite sagt «Offline-Audio nach dem Update neu laden» für die Lernsprache, solange deren Audio nicht vollständig im Cache liegt. Ein Tippen holt die Stimme neu. Eine 404 lässt die übrige Stimme durch und sagt, wie viele Dateien fehlen. «Speicher voll» bietet «Erneut versuchen» und «Bisherige Stimme behalten». Der Fortschritt bleibt nach einem Neuladen sichtbar. Ein fehlender Satz sagt «Stimme offline nicht geladen». Es gibt keine Browserstimme.
- Ein Import ohne Stimmenfeld behält die Stimme auf dem Gerät. Eine unbekannte Stimmen-ID wird weggelassen. Nach dem vollständigen Laden löscht der Cache die anderen Stimmen dieser Sprache. Gespeichert wird nur Status 200. Der Cache fasst alle Audiodateien.
- Ein `due` später als `last_review` (oder jetzt) plus 36'500 Tage wird gekürzt, beim Import, beim Lesen aus IndexedDB und bei der Bewertung. `exportedAt` muss ein ISO-Zeitstempel sein. Eine Karte, die beim Lesen ersetzt wird, kann auf der Startseite als «n Karten zurückgesetzt» erscheinen.

## 0.3.1 — 2026-10-11

- Ein `last_review` kurz nach dem Export bleibt in der Datei. Er wird auf den früheren Zeitpunkt von Lernzeit, Export und jetzt gekürzt. Liegt `exportedAt` mehr als einen Tag in der Zukunft, gibt es einen eigenen Satz, die Datei wird nicht importiert.
- Eine Bewertung einer Karte mit `last_review` in der Zukunft speichert den Lernzeitpunkt als jetzt. Die Karte verschwindet nicht für Jahre.
- Karten aus IndexedDB laufen durch dasselbe Schema wie der Import. Eine ungültige Karte, etwa `stability` NaN oder ein kaputter `difficulty`- oder `state`-Wert, wird eine neue Karte und in derselben Fehlerbehandlung gespeichert. Der Planer setzt eine unleserliche Karte auf neu, nicht einen Tag weiter.

## 0.3.0 — 2026-10-11

- Sprache der App und Lernsprache sind getrennt. Dieselbe Wahl steht zu Beginn und in den Einstellungen. Die feste Paarliste und der Schalter für die Oberflächensprache sind weg. Alle zwölf Richtungen laufen aus den vorhandenen Sätzen. Fehlt eine Zeile, wird sie ausgelassen.
- Heute lernen ist eine kurze Sitzung: fällige Wiederholungen und wenige neue Sätze. Unbekannte Sätze sind nicht fällig. Höchstens 15 neue Sätze am Tag, über alle Richtungen zusammen. In einer Sitzung etwa vier, weniger wenn viele Wiederholungen warten.
- Jeder neue Satz: langsam hören, normales Tempo, nachsprechen, Bedeutung wählen, selbst sagen, dann vier Abstände vom Planer. Die Schrift der Lernsprache bleibt bei einem neuen Satz sichtbar und kommt nach der Antwort wieder, wenn sie verdeckt war. Tippen ist nicht Teil des Wegs.
- Am Ende stehen die Anzahl, ein Satz aus der Situation und was morgen kommt. Keine Punkte.
- Die fünf festen Tonbögen sind von der Satzseite weg. Die Tonhöhenkurve kommt nur nach einer Aufnahme. Eine Stimme pro Sprache, ehrlich benannt. Ein optionales `voices`-Feld bleibt für eine spätere Wahl.
- Exportformat 3 speichert `appLang` und `targetLang`. `pairId` und `uiLang` sind keine Felder mehr. Format 1 und 2 werden gelesen. Die App-Sprache wird die bisherige Ausgangssprache, die Lernsprache die bisherige Zielsprache. Karten und Lernstand bleiben. War die Oberfläche Deutsch und die Ausgangssprache eine andere, bleiben die Aufgaben bei dieser Ausgangssprache.
- Das Mikrofon stoppt, wenn der Tab versteckt wird oder die Seite zugeht, in der Übung und auf der Satzseite. «Weiter» wartet, bis die Aufnahme steht. Ein Start, der erst nach dem Schrittwechsel ankommt, gibt die Tracks sofort frei.
- Ein `last_review` in der Zukunft bringt «Heute lernen» nicht mehr zum Absturz. Der Import lehnt eine Karte ab, deren letzter Lernzeitpunkt nach dem Export liegt.
- Export und Sicherung bleiben aus, bis beide Sprachen gewählt sind. Eine Stimmen-ID ist `^[a-z0-9_-]{1,40}$`. Eine Notiz aus IndexedDB verliert Steuerzeichen ausser Zeilenumbruch und Tabulator.

## 0.2.2 — 2026-10-10

- Der Hinweis auf eine neuere Datei erscheint nur, wenn `format` eine sichere ganze Zahl über 2 ist. 2.5, `1e308`, `1e400` und der Text `"3"` bleiben ein normaler Ablehnungsfehler.
- Format 1 bleibt wie bisher. Format 2 verlangt `speed` und lehnt `slow` ab.
- `@types/react` 19.3.0 und `@types/react-dom` 19.3.0.

## 0.2.1 — 2026-10-10

- Der Export schreibt `format` 2. Der Import nimmt 1 und 2 und liest 1 wie bisher. Eine höhere Nummer sagt, die Datei stamme aus einer neueren Version, und bittet darum, die App zu aktualisieren. Unbekannte Felder bei einem bekannten Format lehnen die Datei weiter ab.

## 0.2.0 — 2026-10-10

Tempo fürs Hören, in drei festen Stufen.

- 70 %, 85 % und 100 % direkt am Player jedes Satzes. Die Wahl gilt für alles Audio und bleibt lokal, bis wieder Automatisch gewählt wird. Automatisch startet neue und unsichere Sätze bei 70 % und steigt mit dem FSRS-Zustand bis 100 %. Eine feste Stufe setzt das aus. Ein altes `slow: false` wird Automatisch, nur `slow: true` wird fest 85 %.
- Die Stufen sind eigene Dateien (`ffmpeg atempo`). Die Tonhöhe bleibt erhalten. `playbackRate` wird nicht benutzt, weil sie auf manchen Geräten, besonders iOS, die vietnamesischen Töne verbiegen kann.
- Die Hörübung prüft bekannte Karten bei Automatisch mit 100 %.
- Import: der Dialog sagt, ob die lokale Notiz bleibt oder ersetzt wird. Eine Datei ohne das Feld `personalNote` wird ganz abgelehnt.
- Dependabot prüft npm und GitHub Actions wöchentlich und wartet sieben Tage, bevor eine neue Version einen Pull Request bekommt.

## 0.1.0 — 2026-10-10

Erste Fassung für eine Familie, offline, ohne Konto.

- Sprachpaare: Deutsch nach Vietnamesisch, Portugiesisch (Brasilien) in beide Richtungen mit Deutsch, Englisch und Vietnamesisch.
- Situationen für die ganze Reise. Ausgearbeitet: Notfall und Menschen treffen. Kleinere Sätze: Ankunft und Restaurant. Kurze Anfänge: Visum, Unterkunft, Einkaufen, Sehenswürdigkeiten, Alltag.
- Üben mit FSRS, Hören, Abrufen, eigener Aufnahme und Tonhöhenkurve für Vietnamesisch.
- Zeigen-Modus für den Notfall, grosse Schrift, offline nach dem ersten Laden.
- Kulturhinweise mit Quellen, noch nicht muttersprachlich geprüft.
- Lernstand lokal, Export und Import als geprüftes JSON.
- Audio: Piper-Dateien im Repo, Browserstimme nur als Ausweg. Vietnamesisch ist eine nördliche Stimme.
- Vor dem Merge: Mikrofon stoppt beim Verlassen der Satzseite. Import und Löschen fragen nach. Unbekannte Karten werden ausgelassen. Die Notiz kommt nur mit Haken in den Export. Einstellungen nennen Stimmen und Lizenzen.
- Build mit Rsbuild statt Vite. Offline-Cache über Workbox (`workbox-build`), Scope `/Travel-Talk/`. Tests bleiben bei Vitest.
