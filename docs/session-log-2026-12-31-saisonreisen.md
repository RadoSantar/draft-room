# Saisonreisen: eine Geschichte pro Team (31.12.2026)

Vorschlag Nr. 58. Jedes Team bekommt nach dem Finale neben dem Wrapped eine ausgeschmückte Geschichte
«Reise durch die Saison» auf der News-Seite (`news.html#2026-saison-team-<ID>`).

- Texte: `data/season-stories.json`, von Hand geschrieben, je `title`, `motif` (Bild aus news-bilder.js),
  `text` und `end` = [Sieg, Niederlage] im letzten Spiel. `{eigene}`/`{gegner}` werden durch die Punkte ersetzt.
- `scripts/season-recap.mjs` setzt nach dem Finale das passende Ende ein (`finishStory`) und schreibt alles nach
  `data/season-recap.json`. Das braucht keinen API-Key. Claude schreibt nur Teams, für die keine Geschichte da ist,
  und den Liga-Rückblick.
- Spiele, Punkte und Transfers sind gegen `data/` geprüft, die Fankurven sind erfunden (die Seite sagt das dazu).
- Wunsch von Andi: bei den Saints keine Bilder aus echten Religionen, dafür Paladine und Drache.
- Getestet mit simuliertem Finale, beide Ausgänge für alle zehn Teams.

## Offen
- Nach dem Sync vom 5.1.2027 die eingesetzten Enden und Endplätze gegenlesen.
- Für 2027 neue Geschichten schreiben und `season` in der Datei erhöhen. Passt die Saison nicht, schreibt Claude.
