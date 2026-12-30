# Session-Log 30.12.2026: Tippspiel (Entwurf)

Auftrag von Andi: ein mögliches Tippspiel auf die Testseite. Nicht live, nicht freigegeben.

- **Seite** `tippspiel.html`: Woche wählen, pro Duell den Sieger antippen, ein Joker pro Woche, Rangliste für Saison
  und Woche. Im Menü über `MORE_LINKS` (shared.js) und als Karte auf der Startseite.
- **Regeln** (Vorschlag von Claude): Sieger 1 Punkt, Joker-Duell 2 Punkte, Tippschluss beim ersten Kickoff der Woche,
  Tipps der anderen erst danach sichtbar, Unentschieden zählt für alle, gleiche Punkte teilen sich den Rang.
- **Keine echten Daten**: Eigene Tipps liegen nur in localStorage (`draftroom-tips-entwurf`), nichts geht an Supabase.
  Die Tipps der anderen und die eigenen aus früheren Wochen sind erfunden (`sampleTip`), auf der Seite so beschriftet.
- **Probelauf**: Die letzte gespielte Woche lässt sich nochmals tippen und auswerten. Nur im Speicher der Seite.

## Vor dem Livegang nötig
- Gemeinsamer Speicher: eigene Supabase-Tabelle. Tippschluss und das Verbergen fremder Tipps müssen dort geprüft
  werden, nicht nur im Browser.
- Die Seite kennt kein Login: Jeder kann im Profil jedes Team wählen und könnte für andere tippen. Entscheid nötig,
  z.B. ein persönlicher Code pro Team.
- Kickoff-Zeit pro Woche: Bekannt ist nur Woche 17 (`SEASON_EVENTS.finalKickoff`). Für andere Wochen gilt im Entwurf
  der erste Spieltag um 00:00 Uhr.
- `sampleTip`, Probelauf und Entwurf-Hinweis entfernen.

Geprüft mit Playwright bei 320, 390 und 1100 px: tippen, Joker umsetzen, neu laden, Probelauf, Tippschluss vorbei, ohne
Team. Keine Skriptfehler, kein seitliches Überlaufen, beim Antippen verschiebt sich nichts.
