# Session-Log 18.12.2026: Bedienung vereinfacht (Testumgebung)

Umgesetzt auf dem Testbranch `claude/project-thread-4gud58`, sichtbar auf https://fantasy-playbook-test.netlify.app
(Netlify deployt jeden Push auf diesen Branch). Am 18.12.2026 mit Andis OK auf main und live.

Vorschläge aus der UX-Prüfung (Nummern wie in der Vorschlagsliste):
1. Tab-Leiste unten auf allen Seiten (Start, Mein Team, Spielplan, Transfers, Mehr), gebaut in
   `shared.js` `initHeaderNav()`. Hamburger-Menü und `.tool-nav` entfernt. "Mehr"-Blatt: Power Rankings,
   Hall of Fame, Regeln & Guide, Draft Board, Design.
2. Design-Auswahl nur noch auf der Startseite und im "Mehr"-Blatt (gleiche IDs `themeSelect` usw.).
3. Transfermarkt: `power-rankings.html?view=transfers` (oder `#tx-...`) zeigt nur die Transaktionen,
   ohne Parameter nur die Rankings. `DraftRoomShared.isTransfersView()`.
4. Startseite: "Diese Woche" mit Duell (`loadMatchup`/`matchupHtml` in shared.js, Live-Stand aus
   live-snapshots.json) und Playoff-Rennen bzw. Bracket; Kacheln "Alle Bereiche" neu beschrieben.
5. Spielplan öffnet ab Ende der Liga-Phase (bracket.throughWeek >= 15) automatisch den Reiter Playoffs;
   Deep-Link `schedule.html#playoffs`.
6. Mein Team: Duell der Woche zuoberst, Saison-Statistik und Playoff-Chancen nach unten.
7. Eine Teamwahl: `getMyTeam()`/`setMyTeam()` in shared.js; der alte Spielplan-Wert
   `draftroom-my-team` wird einmalig übernommen. Teamwahl funktioniert auch ohne Supabase lokal.
8. Spielplan: Sprungleiste Playoffs/W1–W15; AFC/NFC-Legende auf hellem Grund sichtbar.
11. index.html heisst jetzt "Regeln & Guide", Draft-Kapitel nach hinten verschoben.
12. Draft Board nur noch unter "Mehr" und als letzte Kachel auf der Startseite.

Cache-Busting: theme.css/shared.js auf `?v=20261218`.
Live schalten: Testbranch auf main mergen (vorher main hineinmergen, da main laufend Daten-Commits bekommt).

## Nachtrag: Navigation (18.12.2026, abends)
Andi fand die Tab-Leiste übersichtlich, aber zu "standard". Getestet wurden drei Varianten in
`shared.js` (`NAV_STYLE`): 'tabs' (Leiste unten), 'play' (Spielzug-Button: Football unten rechts,
Seiten fächern als Routen auf), 'board' (Header als Anzeigetafel mit Live-Stand + Ticker-Reiter).
Andi hat sich für 'play' entschieden, live seit 18.12.2026. Die anderen beiden bleiben im Code.
