# Backlog – offene Folgeaufträge

Vom Nutzer am 8.12.2026 als Folgeaufträge notiert. Erledigte Punkte abhaken oder entfernen.

## Erledigt (8.12.2026)
- [x] **Schlagzeilen auf der Willkommensseite** (start.html): Spieltag-Recap, Trade-/Transfer-Kolumne
  und Recap des eigenen Spiels der aktuellen Woche, aufklappbar, mit Deep-Link
  (`schedule.html#week-recap-N`, `schedule.html#game-recap-KEY`, `power-rankings.html#tx-col-N`;
  Aufklappen + Hinscrollen über `DraftRoomShared.openHashTarget()`).
- [x] **Team/Design** als zwei kompakte Buttons nebeneinander, Beschriftung nur „Team“/„Design“.
- [x] **Consolation Bracket**: Platzierungsspiele 5 vs. 6, 7 vs. 8, 9 vs. 10.
  Seit 29.12.2026 zwei Runden: Woche 16 die Duelle, Woche 17 die Spiele um Platz 5/6, 7/8, 9/10
  (siehe session-log-2026-12-29-turnierbaum.md).
- [x] **Saison-Rückblick** nach Saisonende (`scripts/season-recap.mjs` → `data/season-recap.json`):
  startet im Dienstags-Sync, sobald das Finale entschieden ist; Kapitel mit Rekorden, Bank-Dramen,
  Transfermarkt, Chronik. Grosszügiges Limit (16k Tokens, gestreamt). Anzeige oben im Spielplan und
  als Schlagzeile auf der Startseite.
- [x] **Team-Recaps** nach Saisonende (gleiche Datei, `teams`), mit Managerin/Manager-Angabe;
  Anzeige im Spielplan unter dem Saison-Rückblick und „Deine Saison“ auf der Startseite.
  Prompts mit aktuellen Daten ansehen: `ESPN_S2=x ESPN_SWID=x node scripts/season-recap.mjs --print-prompts <teamId>`.
  Neu erzeugen: `VERSION` in season-recap.mjs erhöhen oder `SEASON_RECAP_FORCE=1`.
- [x] **Mein Team**: Track-Record vergangener Tipps komplett einklappbar.
- [x] **Watchdog**: prüft jetzt halbstündlich von Dienstag 05:23 bis Mittwoch 11:53 UTC, ob seit
  Dienstag 05:00 UTC ein erfolgreicher Sync lief, und startet keinen zweiten, wenn gerade einer läuft.

## Offen
- **Tippspiel (30.12.2026)**: Entwurf nur auf der Testseite, nicht freigegeben (siehe session-log-2026-12-30-tippspiel.md).
- **MVP (1.1.2027)**: nach dem Sync vom 5.1.2027 MVP und Finals-MVP in der Hall of Fame prüfen (siehe session-log-2027-01-01-mvp.md).
- **Automatische Prüfung (1.1.2027)**: vor jedem Livegang `node scripts/check-site.mjs` laufen lassen (siehe automatische-pruefung.md).
- **Tägliche Kontrolle (31.12.2026)**: hält den Speicher wach und meldet Fehlendes per GitHub-Issue. Kommt eine neue Textart dazu,
  in `findMissing()` (scripts/daily-check.mjs) ergänzen (siehe session-log-2026-12-31-taegliche-kontrolle.md).
- **News-Seite (31.12.2026)**: `SEASON` in news-artikel.js
  mit dem Saison-Archiv (Vorschlag 52) umstellen. Nach dem 5.1.2027 die ersten Verweise gegenlesen (siehe session-log-2026-12-31-news-seite.md).
- **Saisonreisen (31.12.2026)**: Geschichte pro Team aus `data/season-stories.json`, erscheint nach dem Finale. Nach dem
  Sync vom 5.1.2027 die Enden gegenlesen, für 2027 neu schreiben (siehe session-log-2026-12-31-saisonreisen.md).
- **Liga-Rückblick und Reise des Meisters (31.12.2026)**: ebenfalls in `data/season-stories.json`, erscheinen nach dem Finale.
  Nach dem Sync vom 5.1.2027 gegenlesen, für 2027 neu schreiben (siehe session-log-2026-12-31-liga-rueckblick.md).
- **Paket A zum Saisonende (31.12.2026)**: Nr. 1, 2, 5, 23, 32 aus der Vorschlagsliste
  (siehe session-log-2026-12-31-paket-a.md). Nach dem Sync vom 5.1.2027 Meister-Feier und
  Draft-Reihenfolge mit den echten Resultaten prüfen.
- **Wrapped, Vergleich, perfekte Aufstellung, Team der Woche, Kalender, App-Hinweis (30.12.2026)**:
  mit Andis Freigabe am 30.12. live (siehe session-log-2026-12-30-wrapped-vergleich-kalender.md).
  Wrapped am 31.12. um Zahlen, Rekorde, Medaillen und Saisonreise erweitert (wartet auf Andis OK).
  Für 2027 `data/wrapped-story.json` neu schreiben sowie das Jahr in `wrapped.html` (YEAR) und den Titelzähler in `vergleich.html` nachführen.
- **Offline lesbar (30.12.2026)**: live, Offline-Lesen auf Andis Handy bestätigt
  (siehe session-log-2026-12-30-offline.md).
- **Aufstellungen, Team-Seiten, Regeln & Guide als Kapitel (30.12.2026)**: mit Andis Freigabe
  am 30.12. live (siehe session-log-2026-12-30-team-seiten.md).
- **Bedienung (18.12.2026)**: Vorschläge 1–8, 11, 12 umgesetzt und seit 18.12. live
  (siehe session-log-2026-12-18-bedienung.md). Offen aus der Liste: 9 Verlaufs-Tabellen, 10 Power Ranking.
- 12 der 536 Transfer-Texte enthalten noch die Wörter „Netto“/„Bilanz“ – bei Bedarf einzeln prüfen.
- **Neue Textformen (31.12.2026)**: Nach dem Sync vom 5.1.2027 die ersten Texte gegenlesen und im Protokoll nach «Textprüfung» suchen. Vor
  Saisonstart 2027 in `running-gags.json` die Wochen zurücksetzen, sie sind ohne Saison abgelegt.
- **Saisonstart 2027 (22.12.2026)**: `week-recaps.json`, `week-previews.json` und `season-stats.json` sind nur nach
  Woche abgelegt, ohne Saison. Vor Woche 1 müssen die 2026er-Daten archiviert und geleert werden, sonst überspringt der
  Sync alle neuen Wochentexte ("gibt es schon"). Dazu `ESPN_SEASON`/`SEASON` und `TEAM_CONF` prüfen.
- **Playoff-Chancen in den Texten**: eingebaut am 22.12.2026, greift erst ab Saison 2027. Den ersten Text nach Woche 4
  und den ersten nach Woche 10 gegenlesen (siehe session-log-2026-12-22-playoff-chancen.md).
- **Countdown (30.12.2026)**: Draft-Termin 2027 in `SEASON_EVENTS.draft` (shared.js) eintragen, sobald er feststeht. Zum
  Saisonstart 2027 dort auch `finalKickoff` ersetzen. Bis dahin zeigt die Startseite nach dem Finale «Termin steht noch nicht fest».
- **Nach dem Finale 2026 prüfen**: Hall of Fame (Meister, Awards) und «Mein Team» (Rückblick) schalten selbst um.
- **Playoff-Rechner (30.12.2026)**: mit Andis Freigabe live (siehe session-log-2026-12-30-playoff-rechner.md).
- **Winterserie (1.1.2027)**: Texte 2 bis 9 in `data/winter-series.json` ergänzen. Mit PR 56 `winter-series` in
  `scripts/new-season.mjs` zu `empty` nehmen (siehe session-log-2027-01-01-winterserie.md).
