# Saison-Archiv (31.12.2026, Nummern 52 und 53)

Vorbereitet auf einem Branch. Livegang erst nach dem Finale-Sync vom 5.1.2027 und mit Andis OK. Es ist noch nichts archiviert, der Wechsel
selbst folgt einen Monat vor dem Draft 2027 (Ablauf: saisonwechsel.md).

- `season-config.js`: einzige Stelle mit Jahr, Terminen und Conferences, für Browser und Skripte.
- `scripts/new-season.mjs`: der Wechsel. Hinweise und Archiv-Links in `shared.js`.
- Umbau am selben Abend nach Andis Go: keine Jahreswahl, Wechsel vor dem Draft, frühere Saisons aufklappbar in der Hall of Fame,
  Kapitel «Frühere Saisons» auf der Team-Seite, Rückblick auf die letzte Saison in den Texten 2027.
- Der feste Spielplan 2026 steht neu als `schedule` in `season-config.js` und bestimmt auch im Archiv, wer links steht. Ohne `schedule` (2027)
  kommt der Spielplan aus `scoreboard.json`, mit der Reihenfolge von ESPN.

## Geprüft (alles mit simuliertem Finale, ESPN war nachgestellt)
- Seite vor und nach dem Umbau: gleicher Text auf allen Seiten, heute, im Februar und im August 2027.
- Finale-Sync mit altem und neuem Code: alle Dateien byteweise gleich.
- Wechsel auf 2027: Archivseiten zeigen denselben Text wie vorher, alle 155 News-Artikel identisch.
- Vor dem Draft: Syncs schreiben nichts, die tägliche Kontrolle bleibt ruhig, alle Seiten zeigen einen sinnvollen Stand.
- Texte 2027 ohne Claude: Prompts enthalten Rückblick und Verweise, Links auf Artikel von 2026 öffnen sich.
- Sync 2027 in Woche 0, 1 und 2 läuft, das Archiv bleibt unverändert. Ohne Archiv bricht er ab.

## Offen
- Der Draft-Termin 2027 fehlt noch.
- Nach dem 5.1.2027 `main` hineinmergen und mit den echten Finaldaten nochmals prüfen.
- Texte von Claude für 2027 und echte ESPN-Antworten für 2027 liessen sich nicht testen.

## Nachtrag 1.1.2027
`main` mit PR 57 bis 63 hineingemergt und alles nochmals geprüft: Finale-Sync byteweise gleich, Archivseiten und 155 Artikel identisch,
Titelseiten und Trades der letzten Saison funktionieren nach dem Wechsel.
