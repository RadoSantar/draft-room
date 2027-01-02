# Prognose gegen Wirklichkeit und Vorschau pro Duell (2.1.2027, Nummern 10 und 20)

## Vorschau pro Duell (20)
- `scripts/matchup-previews.mjs` schreibt im Dienstags-Sync (eigener Schritt nach `sync-espn.mjs`, darf ihn nie aufhalten) pro Team
  zwei bis drei Sätze zum nächsten Spiel. Ergebnis: `data/matchup-previews.json`, ein Eintrag pro Woche, Texte nach Team-ID.
- Ein Claude-Aufruf pro Duell für beide Teams, mit den Regeln und dem Faktencheck aller Texte (`callClaude`).
  Misslingt ein Duell, fehlt nur dieses, und der nächste Lauf holt es nach. Die tägliche Kontrolle meldet Lücken.
- Nach dem Schreiben liest ein zweiter Aufruf die zwei Texte gegen die Fakten (`PROOF_PROMPT`), dazu kommt `previewIssue` (fremde Spitznamen,
  falsches «Finale»). Fehler gehen mit dem alten Text zurück, höchstens vier Versuche. Alle Duelle laufen gleichzeitig, Schritt-Limit 15 Minuten.
- Vier Probeläufe am 2.1.2027 (Wochen 13 und 17): Ohne Gegenlesen standen falsche Aussagen im Text («Favorit» ohne Beleg, Punkte gegen den
  falschen Gegner, falsche Zahl verbleibender Spiele). Im letzten Lauf kamen alle zehn Duelle durch.
- `data/matchup-previews.json` enthält Woche 17 aus dem Probelauf. Fünf Texte unverändert, bei Queen und Finns nur ein, zwei Wörter,
  bei Buhaaner, Ravens und Hopp Schwiiz von Hand umgeschrieben.
- Fakten: Anlass, Bilanz, Schnitt, Serie, letztes Spiel, direkte Duelle, beste Starter, Verletzte und Spielfreie, Playoff-Stand.
- Anzeige ab Mittwoch wie die Wochen-Vorschau: eigener Text in der Duell-Karte (Startseite, Mein Team), beide Texte im Spielplan
  unter dem Knopf «Vorschau». Nach dem Spiel verschwinden sie, dann steht dort der Recap.
- Nachsehen ohne Kosten: `node scripts/matchup-previews.mjs --fakten --woche 13` (braucht beliebige Werte in ESPN_S2 und ESPN_SWID).

## Prognose gegen Wirklichkeit (10)
- Neues Kapitel in den Power Rankings (`prognose.js`): Tipp vor Woche 1 gegen den Platz nach der Liga-Phase, dazu pro Team drei
  Thesen mit Urteil und ein Kommentar. In den Team-Karten steht der Kommentar unter dem alten Saison-Ausblick.
- `data/forecast-review.json` ist von Hand geschrieben. Zitate stammen wörtlich aus `team-content.json`, Zahlen aus den Wochen 1 bis 15.
  Positionen zählen nur aufgestellte Spieler. Das Jahr muss zum Stand «pre-season» der Rangliste passen, sonst bleibt das Kapitel weg.
- Für 2027 braucht es nach der Liga-Phase einen neuen Rückblick. Beide Dateien beim Saisonwechsel leeren (`new-season.mjs`, PR 56).
