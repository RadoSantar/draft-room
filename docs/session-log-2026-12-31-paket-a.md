# 31.12.2026: Paket A zum Saisonende (Vorschläge 1, 2, 5, 23, 32)

- **1 Fehlende Spiel-Recaps**: 10-6-8 und 11-10-7 von Hand nachgeschrieben, nur mit Fakten aus `weekly-lineups.json`,
  `scoreboard.json` und den Transaktionen. Ursache laut Sync-Protokoll: Antwort bei 900 Tokens abgeschnitten. Das Limit ist
  jetzt 4000. Neu holt `backfillRecaps()` (sync-espn.mjs) fehlende Spiel-Recaps und Wochenüberblicke früherer Wochen nach,
  höchstens rund 5 Spiele pro Lauf. Alle Fakten auf dem Stand der jeweiligen Woche; Werte, die es nur als
  heutigen Saisonstand gibt, bleiben weg.
- **2 Rückblick Woche 10**: Highscorer ist Hopp Schwiiz (206), nicht TM06. «Tabellennachbar» entfernt. Ursache: Der Fakt
  «war schon 2x Highscorer» meinte frühere Wochen, Claude las ihn als diese Woche. Er sagt es jetzt ausdrücklich, und der
  Wochen-Prompt nennt Höchst- und Tiefstwert der Woche. Dazu Rückblick Woche 11: drei statt vier Siege der schlechteren Bilanz
  (TM06 und Queen of Chaos standen beide bei 7-3).
- **5 Duell-Karte**: direkter Vergleich der Saison statt Schlagzeile der Wochenvorschau (`duelsText()` in shared.js,
  auch in «Mein Team»).
- **23 Meister-Feier**: Karte auf der Startseite, sobald `champBracket.final.winner` gesetzt ist. Konfetti einmal pro Sitzung
  und beim Antippen des Pokals, nie bei «weniger Bewegung». Verschwindet mit dem Bracket der neuen Saison.
- **32 Draft-Reihenfolge**: `draft-reihenfolge.html`, im Menü unter «Tools». Umgekehrte Endplatzierung, Snake-Draft wie 2026.
  Offene Platzierungsspiele zeigen, um welche zwei Picks gespielt wird. Fest von Andi: Letzter zuerst, Champion zuletzt.
  Dazwischen ist es eine Annahme.

Geprüft: Playwright 320/390 mit heutigem Stand, simuliertem Finale und leerem Bracket; Nachholen mit gelöschten Texten und
nachgestellter Claude-Antwort. Nicht geprüft: echter Sync-Lauf (ESPN und Claude sind von hier nicht erreichbar).
