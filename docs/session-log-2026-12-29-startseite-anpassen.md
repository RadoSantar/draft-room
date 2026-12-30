# Session-Log 29.12.2026 – Startseite anpassen und Lieblingsrivale

Andi wählte aus den Vorschlägen fürs Profil: Benachrichtigungen (eigener Thread), Lieblingsrivale, Startseite anpassen.
Dunkelmodus, Schriftgrösse und «Abschnitte merken» will er nicht.

- `profil.html`: neuer Abschnitt «Startseite» mit Rivalen-Auswahl (ohne eigenes Team) und Schaltern für
  Duell der Woche, Playoffs und Tabelle, Schlagzeilen, Alle Bereiche.
- Ausblenden: `draftroom-home-hidden` (localStorage, nur die ausgeblendeten Blöcke). `start.html` schreibt die Liste
  ganz oben als `data-hide` an `<html>`, CSS blendet aus. Neuer Block: `HOME_BLOCKS` in shared.js und CSS-Regel in start.html.
- Lieblingsrivale: `draftroom-rival` (localStorage). `loadRivalry()` in shared.js liest alle Duelle der Saison aus
  `scoreboard.json`, mit Live-Stand und Playoff-Bezeichnung. Ohne gewählten Rivalen fehlt der Block ganz.
- Der Live-Stand kommt für Duell der Woche und Rivale aus derselben Funktion `liveScore()`.
- Beides gilt nur auf dem Gerät, in Supabase wurde nichts geändert.
- Cache-Busting: theme.css/shared.js auf `?v=20261229b`.

Geprüft mit Playwright bei 320, 390 und 1100 px, dazu ein simulierter Live-Stand im Finale.
