# Session-Log 8.–11.12.2026: Transfer-Analysen, Startseite, Saison-Rückblick

Übergabe-Dokument, damit eine neue Session/ein neues Projekt ohne den alten Chat weitermachen kann.
Alles hier Beschriebene ist auf `main` und live.

## Was gebaut wurde

### Transfer-Analysen (power-rankings.html)
- `scripts/transaction-analyses.mjs` (aufgerufen aus `sync-espn.mjs` im Modus `full` und aus
  `sync-transactions.mjs` im Modus `daily`): Sofort-Analyse je Trade/Claim/Pickup, Nachbewertungen
  nach 1/3/5/10/15 Spieltagen und Saisonende, wöchentliche Trade- bzw. Transfer-Kolumne,
  Trade-Krone (nur Trades) und separate Waiver-Wire-Wertung. K und D/ST bei Claims/Pickups ausgenommen.
- Rechenregel: Punkte der Neuzugänge fürs eigene Team (inkl. Bank) minus Punkte der Abgänge im
  selben Zeitraum (egal wo). Erklärt im aufklappbaren „So wird gerechnet“.
- Daten: `data/transaction-analyses.json`, Lineup-Archiv `data/weekly-lineups.json`.
- Texte neu erzeugen: `textsVersion` bzw. `weeksVersion` in transaction-analyses.mjs erhöhen.
- Manuell ergänzte Trades (ESPN liefert sie nicht vollständig): `TRADE_OVERRIDES` in sync-espn.mjs.
- Managerinnen: Buhaaner, Queen of Chaos, Tackleberry Finn, Sherlock Mahomes, Run CMC
  (`MANAGER_GENDER` in transaction-analyses.mjs), die übrigen Teams haben Manager.

### Startseite (start.html)
- „Team“ und „Design“ als zwei kompakte Buttons nebeneinander.
- Schlagzeilen der aktuellen Woche: Spieltag-Recap, Trade-/Transfer-Kolumne, Recap des eigenen
  Spiels; nach Saisonende zusätzlich Saison-Rückblick und „Deine Saison“. Jeweils mit Deep-Link.
- Deep-Links: `schedule.html#week-recap-N`, `#game-recap-<key>`, `#season-recap-main`,
  `#season-recap-team-<id>`, `power-rankings.html#tx-col-N`. Aufklappen und Hinscrollen über
  `DraftRoomShared.openHashTarget()` in shared.js.
- „Willkommen Champ!“ im Bogen mit Pokal für den amtierenden Meister (Finalsieger dieser Saison,
  sonst Meister der letzten Saison aus `data/league-history.json`).

### Spielplan (schedule.html)
- Consolation Bracket: Platzierungsspiele 5 vs 6, 7 vs 8, 9 vs 10.
- Standings als festes Spaltenraster; Badges „✓ Playoffs“ / „raus“ aus
  `computeClinchStatus()` in sync-espn.mjs (alle Ausgänge der offenen Spiele durchgerechnet,
  Gleichstände konservativ) → `clinched`/`status` in `data/playoff-picture.json`.
- Saison-Rückblick oben, Team-Rückblicke aufklappbar (sobald `data/season-recap.json` existiert).

### Saison-Rückblick (nach Saisonende)
- `scripts/season-recap.mjs`: läuft im Dienstags-Sync, sobald das Finale entschieden ist.
  Ein langer Liga-Rückblick (Kapitel mit `### `) plus ein Rückblick je Team. Fehlende Teile holt
  der nächste Sync nach. Lange Claude-Antworten werden gestreamt (generate-recaps.mjs).
- Prompts mit aktuellen Daten ansehen:
  `ESPN_S2=x ESPN_SWID=x node scripts/season-recap.mjs --print-prompts <teamId>`
- Neu erzeugen: `VERSION` erhöhen oder `SEASON_RECAP_FORCE=1`.

### Sonstiges
- Mein Team: Track-Record vergangener Tipps komplett einklappbar.
- Claude-Antworten, die bei max_tokens abbrechen, werden automatisch kürzer neu angefragt.
- Watchdog (`.github/workflows/espn-sync-watchdog.yml`): halbstündlich Di 05:23 bis Mi 11:53 UTC,
  prüft „erfolgreicher Sync seit Dienstag 05:00 UTC“, kein Doppelstart bei laufendem Sync.

## Offen / nächste Schritte
Siehe `docs/backlog.md`. Zum Saisonende prüfen:
- Erscheinen Woche 16/17 im Scoreboard und füllt sich das Bracket korrekt?
- Wird nach dem Finale `data/season-recap.json` erzeugt (Liga + 10 Teams)?
- Wechselt „Willkommen Champ!“ auf den neuen Meister?

## Arbeitsweise
- Testen ohne Server: Playwright mit `page.route()` auf eine Kopie der Seite (Hintergrund-Server
  sind in der Cloud-Umgebung blockiert).
- Sync manuell anstossen: Workflow „ESPN Sync“ (`espn-sync.yml`) per workflow_dispatch.
