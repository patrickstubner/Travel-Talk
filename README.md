# Travel Talk

**Live:** [patrickstubner.github.io/Travel-Talk](https://patrickstubner.github.io/Travel-Talk/)

Reise-Sprachhilfe für eine Familie. Version 1.2.1. Auf den Übungsseiten bleibt der Hauptknopf unten sichtbar, ohne den Text zu verdecken. In der Wortrunde teilen sich «Noch einmal hören» und «Weiter» diese Leiste. In den Einstellungen steht «Zum Home-Bildschirm»: auf Chromium und Android die Nachfrage des Browsers, auf iOS Safari und ab iOS 16.4 auch in Chrome, Edge und Firefox der Weg über Teilen. Schlägt die Nachfrage fehl, bleibt sie für einen weiteren Tipp. Läuft die App schon für sich, fehlt der Eintrag. Ohne Konto, ohne Tracking. Mehrere Personen können auf einem Gerät lernen. Lernstand und Sätze bleiben auf dem Gerät. Eine Stimme ist lokal, nachdem sie geladen wurde. Stimmen und Audiodateien sind gemeinsam. Nach dem Nachsprechen liegen die eigene Tonhöhe und die der gehörten Datei auf einer Achse, mit Farben an den Wörtern und Balken für Melodie und Rhythmus. Der Lernstand nennt die Zahlen mit einem kurzen Wort.

Speech recognition (1.0.0): after a take, up to five stars read melody, rhythm and the words heard. The words come from Vosk, running on the device in a worker. A model (32–47 MB per language, as shown in the UI) loads only when the learner asks for it, is checked against a pinned SHA-256 and can be deleted in the settings. Without a model the maximum is four stars. For Vietnamese the words are shown as information only (maximum four). Details: `docs/analysis-speech-recognition.md`.

Die App hilft beim Üben kurzer Sätze entlang einer Reise: Notfall, Menschen treffen, Ankunft, Restaurant, Transport und ein Anfang für Visum, Unterkunft, Einkaufen, Sehenswürdigkeiten und Alltag. Die Sprache der App und die Sprache, die du lernen willst, sind zwei getrennte Wahlen. Ganz am Anfang steht nur die Sprache der App, vorausgewählt aus der Sprache des Browsers, in einer Auswahlliste, und ein Weiter. Danach kommt die Sprache, die du lernen willst. Sie bleibt leer, bis du sie wählst. Weiter geht erst, wenn sie gewählt ist und sich von der Sprache der App unterscheidet. Ein Neuladen davor zeigt diese Seite wieder. Währenddessen fehlt die Lernsprache in der Leiste oben. Danach zeigt sie denselben Wert. In den Einstellungen bleibt die Sprache der App änderbar. Hören, Verstehen und Sprechen kommen zuerst. Lesen stützt das Hören. Schreiben ist nicht der Weg durch die Sitzung. Vor den neuen Sätzen kommen höchstens sechs Wörter am Tag, auch über mehrere Sitzungen. Ein neues Wort beginnt bei der Frage, mit Schrift, Umschrift, Tempo, «Noch einmal hören» und «Wörter überspringen». Es spielt einmal, wenn der Browser es erlaubt. Einzelne Wörter starten bei 100 %. Diese Person kann 70 %, 85 % oder 100 % wählen, und die Wahl bleibt bei ihr. Ein Satz ohne geprüftes Wort ist sofort offen. Sonst geht er auf, wenn jedes geprüfte Wort einmal richtig war. Freie Satzplätze gehen zuerst an die Sätze, deren Wörter heute richtig waren. Höchstens 15 neue Karten am Tag, Wörter und Sätze zusammen, über alle Richtungen.

Die Sätze auf Vietnamesisch und Portugiesisch (Brasilien) sind noch nicht von einer muttersprachlichen Person geprüft. Dasselbe gilt für Deutsch und Englisch. Im UI steht das an den Sätzen.

## Zwei Sprachen

Deutsch, Englisch, Portugiesisch (Brasilien) und Vietnamesisch. Jede Richtung aus zwei verschiedenen Sprachen läuft aus denselben 123 Konzepten. Eine fehlende Zeile wird ausgelassen, und der Start sagt das. Die Zahlen pro Situation stehen unten. Ein Konzept kann in zwei Situationen hängen, zum Beispiel die Allergie im Notfall und im Restaurant. Deshalb ist die Summe der Situationen grösser als 123.

| Situation | Stand | Konzepte |
| --- | --- | --- |
| Notfall | ausgearbeitet | 20 |
| Menschen treffen | ausgearbeitet | 29 |
| Ankunft und Einreise | kleiner Satz | 11 |
| Restaurant, Essen, Trinken | kleiner Satz | 14 |
| Visum vor der Reise | Anfang | 8 |
| Unterkunft | Anfang | 8 |
| Alltag | Anfang | 8 |
| Einkaufen | Anfang | 7 |
| Sehenswürdigkeiten | Anfang | 6 |
| Transport | kleiner Satz | 20 |

Vietnamesisch ist im Text südlich voreingestellt. Nord ist eine Variante, zum Beispiel `đậu phộng` und `lạc`. Eine neue Installation spricht mit einer Männerstimme. Die nördliche Frauenstimme bleibt wählbar. Deutsch hat zusätzlich eine optionale Frau, mls 4576, aus Multilingual LibriSpeech (CC BY 4.0). Die Hörprobe einer Piper-Stimme ist ein Gruss und eine kurze Vorstellung im normalen Tempo. Der Akzent der Männerstimmen ist nicht dokumentiert. Das Tempo hat drei Stufen, 70 %, 85 % und 100 %, als eigene Dateien, damit die Tonhöhe gleich bleibt. Die Wahl sitzt nur am Player. Details in [docs/audio.md](docs/audio.md).

## Lokal entwickeln

Voraussetzung: Node 24.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

Die App liegt unter `http://127.0.0.1:5173/Travel-Talk/`. Der Build ist Rsbuild. Der Service Worker entsteht nach dem Build mit `workbox-build`. Er speichert die Oberfläche. Audiodateien gehören nicht zum Installieren, und ein Update übernimmt sie nicht aus dem alten Cache. Die Startseite sagt «Für offline noch nicht vollständig geladen», solange die Lernsprache nicht vollständig geladen ist. Eine Stimme wird mit «Für offline laden» geholt. Ein Rspack-Plugin sähe nur die kompilierten Assets. Die Tests laufen mit Vitest, getrennt vom Build. Weitere Befehle:

```bash
pnpm test
pnpm run test:clips
pnpm run typecheck
pnpm run lint
pnpm run build
```

`pnpm test` braucht kein ffmpeg. `pnpm run test:clips` dekodiert die mitgelieferten Aufnahmen und rechnet die Melodie. Dafür wird ffmpeg benötigt. Ohne ffmpeg bricht der Lauf lokal mit einem Hinweis ab und wird übersprungen. In CI wird ffmpeg verlangt.

Der Build schreibt die App nach `dist/` und kopiert `index.html` nach `404.html`, weil GitHub Pages kein SPA-Fallback hat. Die Navigation läuft über den Hash. Die Basis ist `/Travel-Talk/`.

Lernstand, Aufnahmen und die persönliche Notiz bleiben im Browser. Export und Import sind JSON. Der Export wartet, bis beide Sprachen gewählt sind. Die Notiz kommt nur in den Export, wenn der Haken gesetzt ist, weil sie Gesundheitsangaben enthalten kann. Der Import prüft die Datei, zeigt eine Zusammenfassung und lehnt Unpassendes ab, ohne den Inhalt anzuzeigen. Eine Aufnahme stoppt, wenn der Tab versteckt wird oder die Seite zugeht.

## Inhalt ergänzen

Die Daten sind konzept-zentriert. Ein Konzept hat pro Sprache eine Realisierung. Die Seiten lesen diese Realisierung, sie enthalten keine eigenen Sätze.

**Situation.** Eine Datei `content/situations/<id>.ts` mit `id`, Reihenfolge, Tiefe (`core`, `sample` oder `starter`) und Titel plus Kurztext in `de`, `en`, `pt-BR` und `vi`. Die Navigation nimmt jede Situation aus dem generierten Katalog.

**Sätze.** Eine Datei unter `content/phrases/`. `tools/gen-content-index.ts` schreibt `content/index.generated.ts` bei `predev`, `prebuild` und `pretest`. Die erzeugte Datei nicht von Hand ändern. `pnpm run check:content` meldet Schema-, Referenz- und Dateinamenfehler. `phrase()` setzt `geprueft` auf `false`. Vietnamesisch mit allen Zeichen. Portugiesisch in brasilianischer Verwendung: `você`, nicht das europäische `tu`. Beispielnamen sind erfunden. Wo die Anrede die Grammatik nicht bricht, steht `{addr}` oder `{Addr}`. Deutsch mit wechselndem Verb bekommt volle Varianten (`Sie` und `du`), keine Token. Tests in `src/content/catalog.test.ts` prüfen das Schema.

**Kulturhinweis.** Ein Eintrag in `content/culture.ts` mit Situationen, Regionen (`VN`, `BR`, `DE-CH`, `EN`), Text in vier Sprachen, mindestens einer `https`-Quelle und dem Lesedatum. Im Text «häufig» oder «vielerorts», keine Regel für alle Menschen. Die Quelle erscheint in der Oberfläche.

**Sprache.** Eine weitere Sprache ist eine weitere Realisierung pro Konzept, kein neues Layout. Die Liste der Sprachen in `content/phrase.ts` und im Schema ist geschlossen, weil nur diese vier vorkommen. Sprache der App und Lernsprache sind zwei Wahlen. Die Richtung entsteht daraus, in `src/domain/direction.ts`. Für eine fünfte Sprache kommt der Code dort dazu und, wenn Audio mitgeliefert wird, eine Stimme in `tools/generate_audio.py` und `docs/audio.md`. Die Seiten bleiben dieselben.

Audio neu bauen steht in [docs/audio.md](docs/audio.md). Die Prüfung der Abhängigkeiten und der Eingaben steht in [docs/SECURITY.md](docs/SECURITY.md).

## Veröffentlichung

GitHub Pages baut über die Action in `.github/workflows/ci.yml`, nur beim Push auf `main`. Lint, Typprüfung, Tests, Build und `pnpm audit` laufen auch auf Pull Requests. Der Audit bricht ab der Stufe moderate ab.

## Mit Agents arbeiten (Cursor, Google Antigravity)

1. `AGENTS.md`, `ARCHITECTURE.md` und `STATUS.md` lesen. Antigravity lädt `AGENTS.md` automatisch.
2. Ein Branch pro Aufgabe und Agent, Änderungen nur per Pull Request, nach jeder Änderung Sicherheitsprüfung, am Ende `STATUS.md` mit Commit nachführen.
3. Keine Secrets ins Repo, keine kostenpflichtigen Dienste ohne Ja des Projektinhabers.
