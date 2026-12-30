# Session-Log 30.12.2026 – Neun Verbesserungen

Andi wählte aus einer Ideenliste: Teilen, Suche, Hall of Fame aufteilen, Mein Team nach der Saison, Saison-Awards,
«Was wäre wenn»-Tabelle, Draft-Rückschau, Countdown, Gleichstände korrigieren. Regeln & Guide kürzen, Spiel-Details und
Team-Seiten sind erst erklärt, noch nicht gebaut.

- `season.js` (neu): alle Saison-Auswertungen ohne DOM. Endplatzierung wie `finalPlacements()` in `season-recap.mjs`.
- **Teilen**: `shareButtonHtml(title, url)` in shared.js. Der Text kommt beim Antippen aus dem umgebenden `.details-content`.
  Ohne Teilen-Menü des Geräts wird kopiert. Transfers haben neu die Sprungmarke `#tx-item-ID`.
- **Suche**: `suche.html`, Lupe im Header (aus `initHeaderNav()`). `schedule.html?team=NAME` setzt den Filter; Links auf einen
  Spiel-Recap zeigen immer alle Teams, sonst blendet der eigene Filter das Spiel aus. Die langen Transfer-Analysen sind nicht im Index.
- **Hall of Fame**: Reiter «Diese Saison» und «Ewig» (`#ewig`). Nach dem Finale gilt die Saison automatisch als abgeschlossen
  (`closeSeason()`), ein Eintrag in `league-history.json` hat Vorrang. Gleichstände nennen alle Teams (`topAll()`).
- **Awards**: bis zum Finale als Zwischenstand. Titel neutral formuliert, weil sie an Managerinnen und Manager gehen.
- **Was wäre wenn**: Wochen 1–15 gegen alle neun, im Spielplan unter der Tabelle.
- **Draft-Rückschau**: Punkte gegenüber dem Draft-Rang je Position, auf der Seite Power Rankings.
- **Mein Team**: schaltet nach dem Finale auf den Rückblick um. Vorher ansehen mit `my-team.html?saisonende`.
- **Countdown**: neuer Startseiten-Block, im Profil ausblendbar. Kickoff Woche 17 laut NFL: 31.12.2026, 20:15 ET.
- Die Aufklapp-Buttons (`.fold-btn`) liegen jetzt in theme.css. Cache-Busting `?v=20261230b`.

Geprüft mit Playwright bei 320, 390 und 1100 px, mit und ohne Team, dazu ein simuliertes Saisonende.
