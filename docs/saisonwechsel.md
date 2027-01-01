# Saisonwechsel

Die Seite zeigt immer eine laufende Saison. Der Wechsel legt sie ins Archiv (`data/archiv/2026/`) und beginnt die neue leer.
Er läuft nie von selbst. Bis dahin bleibt alles stehen, auch nach dem Finale.

## Wann
Einen Monat vor dem Draft der neuen Saison (Andis Wunsch vom 31.12.2026). Früher blockiert das Skript, ausser mit `--frueh`.
Nicht an einem Dienstag und nicht, während ein Sync läuft. Den Pull Request am selben Tag mergen.

Bis zum Draft (`events.drafted`) gilt `PlaybookConfig.beforeDraft`: Die Syncs holen nichts, die Startseite zeigt Countdown,
Endstand und Draft-Picks der letzten Saison. Spielplan, Rankings, Transfers, News und Vergleich nennen den Draft-Termin und
führen zum Rückblick in der Hall of Fame. Danach schaltet alles von selbst um.

## Vorher
1. In `season-config.js` den Block für die neue Saison anlegen: 17 Wochen laut NFL-Spielplan, `finalKickoff`, `offseasonFrom`,
   `drafted` (Termin des Drafts dieser Saison), `draft: null`, Conferences mit den genauen Teamnamen. Das geht jederzeit und ändert auf der Seite noch nichts.
   `schedule` ist freiwillig: nur nötig, wenn eine andere Reihenfolge als bei ESPN links und rechts stehen soll.
   Den Termin des nächsten Drafts zusätzlich in `draft` der laufenden Saison eintragen, sobald er feststeht, dann läuft der Countdown.
2. Die Liga muss bei ESPN für das neue Jahr aktiviert sein, mit derselben Liga-ID (`LEAGUE_ID` in `scripts/espn-client.mjs`).

## Wechseln
1. Branch vom aktuellen `main`, dann `node scripts/new-season.mjs 2027 --check`. Das prüft nur.
2. `node scripts/new-season.mjs 2027`. Es kopiert alle Saisondateien ins Archiv, vergleicht sie Byte für Byte, übernimmt Meister und
   Endstand in `league-history.json`, leert die laufenden Dateien und stellt `CURRENT` um.
3. Seite lokal ansehen, mergen (Andis OK).
4. Kommt vor dem Merge noch ein Transaktions-Sync dazwischen und gibt es Konflikte in `data/`: Branch verwerfen, neu von `main`, Skript nochmals laufen lassen.

## Nach dem Draft
Den Workflow «ESPN Sync» von Hand starten. Er füllt Tabelle, Kader und Spielplan. Sonst kommt das erst am nächsten Dienstag.

## Von Hand neu anlegen
- `power-rankings-history.json`: die Schnappschüsse «Nach dem Draft» und «Vor dem 1. Spieltag»
- `team-content.json`, später `season-stories.json` und `wrapped-story.json`
- `running-gags.json` behält die Gags, die Wochen sind zurückgesetzt

## Sicherungen
- Der Sync einer neuen Saison bricht ab, wenn die alte nicht archiviert ist (`checkSeasonChange()` in `espn-client.mjs`).
- Die tägliche Kontrolle meldet einen Monat vor dem Draft, dass der Wechsel ansteht, und ab dem 15. Juli, wenn der Termin noch fehlt.
- Steht eine unbekannte Datei in `data/`, wird sie archiviert, aber nicht geleert, und das Skript warnt.

## Alte Saisons auf der Seite
- Hall of Fame, Tab «Ewig»: jede frühere Saison aufklappbar, neueste zuoberst (`hall-of-fame.html#saison-2026`).
- Team-Seite, Kapitel «Frühere Saisons»: Resultate pro Jahr und Bilanz gegen jeden Gegner (ab 2026, davor nur Endstand und Playoffs).
- Texte: Vorschau und Spielberichte bekommen die Duelle der letzten Saison (`findLastSeasonFact`), Verweise auf Spielberichte der
  letzten Saison (`article-refs.mjs`) und Rekorde über alle Jahre (`findArchiveRecordFact`).
- Artikel von 2026 stehen in keiner Liste mehr, bleiben aber über ihre Adresse lesbar. Dazu gibt es `?saison=2026` auf Spielplan,
  Power Rankings/Transfermarkt, News, Team, Vergleich, Wrapped, Hall of Fame und Suche. Eine Jahreswahl gibt es bewusst nicht.
- Alte Links ohne Jahr (`schedule.html#week-recap-5`) führen ins Archiv, solange es diese Woche in der neuen Saison noch nicht gibt.
  Danach zeigen sie auf die neue Saison. Neu geteilte Links tragen das Jahr.
- Neue Seiten: Daten immer über `PlaybookConfig.file(name)` laden, Links in JavaScript über `PlaybookConfig.link(url)`.
