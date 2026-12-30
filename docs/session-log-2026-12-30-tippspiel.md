# Session-Log 30.12.2026: Tippspiel (Entwurf)

Auftrag von Andi: ein mögliches Tippspiel auf die Testseite. Nicht live, nicht freigegeben.

- **Seite** `tippspiel.html`: Woche wählen, pro Duell den Sieger antippen, ein Joker pro Woche, Rangliste für Saison
  und Woche. Im Menü über `MORE_LINKS` (shared.js) und als Karte auf der Startseite.
- **Regeln** (Vorschlag von Claude): Sieger 1 Punkt, Joker-Duell 2 Punkte, Tippschluss beim ersten Kickoff der Woche,
  Tipps der anderen erst danach sichtbar, Unentschieden zählt für alle, gleiche Punkte teilen sich den Rang.
- **Keine echten Daten**: Eigene Tipps liegen nur in localStorage (`draftroom-tips-entwurf`), nichts geht an Supabase.
  Die Tipps der anderen und die eigenen aus früheren Wochen sind erfunden (`sampleTip`), auf der Seite so beschriftet.
- **Probelauf**: Die letzte gespielte Woche lässt sich nochmals tippen und auswerten. Nur im Speicher der Seite.

## Gemeinsamer Speicher (vorbereitet, noch nirgends ausgeführt)
- `supabase/tippspiel.sql` setzt auf `supabase/liga.sql` (Liga-Code, PR 19) auf. Tabellen `liga_tip_weeks` (Tippschlüsse)
  und `liga_tips` (ein Tipp pro Team, Woche und site). Der Server lehnt Tipps nach dem Tippschluss ab und gibt fremde
  Tipps erst danach heraus. Die Punkte rechnet die Seite.
- `tippspiel.html` nimmt den Speicher, sobald für die Saison Tippschlüsse eingetragen sind. Die Saison ist
  `SEASON_EVENTS.draftYear - 1`. Vorher zeigt die Testseite den Entwurf und die Live-Seite «startet mit der neuen Saison».
- Der Liga-Code wird beim ersten Tipp verlangt. Vorhandene Tipps werden geladen, bevor etwas gespeichert wird, damit
  ein zweites Gerät nichts überschreibt.

## Vor dem Saisonstart 2027
- Andis Freigabe, PR 19 live, dann diesen Branch mergen.
- Sobald der NFL-Spielplan 2027 da ist: Tippschlüsse in `supabase/tippspiel.sql` eintragen, Andi führt die Datei aus.
- `SEASON_EVENTS` in shared.js auf die neue Saison stellen (draftYear 2028) und die Daten 2026 archivieren.
- Entwurf (`draft`, `sampleTip`, Probelauf) kann danach weg.

Geprüft mit Playwright bei 320, 390 und 1100 px: tippen, Joker umsetzen, neu laden, Probelauf, Tippschluss vorbei, ohne
Team. Keine Skriptfehler, kein seitliches Überlaufen, beim Antippen verschiebt sich nichts.
Speicher geprüft mit lokalem Postgres 16 und der Seite im Browser: falscher Code, fremdes Team, ungültige Tipps, schnelles
Tippen hintereinander, Neuladen, Netzausfall, Tippschluss. Nicht gegen das echte Supabase geprüft.
