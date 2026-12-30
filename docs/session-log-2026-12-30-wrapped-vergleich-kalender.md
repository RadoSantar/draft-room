# Session-Log 30.12.2026: Wrapped, Vergleich, perfekte Aufstellung, Kalender

Aus Andis zweiter Ideenliste: A, B, C, I, J, L, M. Mit Andis Freigabe am 30.12. live (PR 20).

- **Saison-Wrapped** (`wrapped.html`, `wrapped.js`): Karten je Team als Canvas 1080×1350. Dieselbe
  Zeichnung wird angezeigt und geteilt. Fehlt eine Angabe in den Daten, fällt die Karte weg. Vor dem
  Finale heisst es «Zwischenstand», danach kommen Endplatz und Awards dazu.
- **Als Bild teilen** für Tabelle (Conference oder Liga, je nach offener Ansicht) und Awards:
  `share.js` zeichnet neu auch Tabellen (`groups`/`cols`) und Listen (`items`). Eine Seite meldet
  ihre Daten mit `PlaybookShare.register(name, fn)` an, der Knopf kommt aus `buttonHtml(name, …)`.
- **Perfekte Aufstellung** (Spielplan, unter «Was wäre wenn?»): `lineups.js` `perfectSeason()`.
  Regel von Andi: pro Woche nur das Kader dieser Woche (`weekly-lineups.json`), nie das letzte
  Kader auf alle Wochen. Gegen eine unabhängige Optimumsrechnung geprüft, Wochen 1–16.
- **Team der Woche** (in jeder gespielten Woche): `best()` ohne Team, also über alle Kader der Woche.
- **Team-Vergleich** (`vergleich.html?a=…&b=…`): Duelle, Saisonwerte, Punkte je Position.
- **Kalender** (`kalender.html`, `calendar.js`, `scripts/build-calendar.mjs`): Knopf je Termin
  (Android/Computer: Google Kalender, iPhone: Kalender-Datei) und Abo über `data/liga.ics`. Die Datei
  entsteht im ESPN-Sync neu. Google nimmt Abos per Link nur am Computer an, nicht in der App.
  Nach einer Änderung an `WEEK_DATES` oder `SEASON_EVENTS`: `node scripts/build-calendar.mjs`.
- **Als App**: Anleitung im Profil, dazu ein wegklickbarer Hinweis auf der Startseite (nur Handy,
  nur im Browser). Schritte nach Apple- und Google-Hilfe.

Geprüft: Playwright 320/390/1100, mit und ohne Team, simuliertes Saisonende und simulierter
Draft-Termin. Nicht geprüft: Teilen-Menü, Installieren und Kalender-Abo auf echten Handys.

**Nachtrag 30.12.2026 (Andi):** Der Kalender-Knopf auf der Countdown-Kachel brauchte zu viel Platz.
Neu ist die ganze Kachel antippbar (kleines Kalender-Symbol neben dem Titel) und fragt in einem
Pop-up «In Kalender eintragen?».

**Nachtrag 30.12.2026 (Andi): Bankpunkte.** Wrapped zeigte nur die Liga-Phase (Tackleberry Finn 435.5),
die Bank-Krone alle gespielten Wochen (485.0). Wrapped nutzt jetzt dieselbe Saisonsumme
(`season-stats.json`, `benchGapTotal`). Diese Summe liess bisher Wochen unter 3 Punkten Unterschied
weg; sie ist neu exakt (`minGap = 0` im Sync) und für die Wochen 1–16 aus `weekly-lineups.json`
nachgerechnet. Der Titel ändert sich nicht. Die Tabelle «Perfekte Aufstellung» bleibt bei der Liga-Phase.

**Nachtrag 30.12.2026 (Andi): Anleitungen für Android und iPhone.** Jede Anleitung auf der Seite deckt
beide Systeme ab, mit Umschalter: `DraftRoomShared.osGuideHtml(androidHtml, iphoneHtml)` in shared.js,
Stil `.os-guide` in theme.css. Das eigene Gerät ist vorgewählt. Genutzt im Profil («Als App») und beim
Kalender-Abo. Neue Anleitungen immer damit bauen. Wortlaut nach Apple- und Google-Hilfe.

## Nachtrag: Wrapped erst nach dem letzten Spieltag (30.12.2026)
- Andi: Wrapped soll erst nach dem letzten Spieltag sichtbar sein. Menü, Startseite und Team-Seite zeigen es erst, wenn das Finale in `data/playoff-bracket.json` einen Sieger hat (`data-after-season` in `shared.js`). Direkt aufgerufen zeigt `wrapped.html` bis dahin einen Hinweis. In der neuen Saison verschwindet es von selbst.
