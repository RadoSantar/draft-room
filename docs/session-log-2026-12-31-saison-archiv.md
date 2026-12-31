# Saison-Archiv und Jahreswahl (31.12.2026, Nummern 52 und 53)

Vorbereitet auf einem Branch. Livegang erst nach dem Finale-Sync vom 5.1.2027 und mit Andis OK. Es ist noch nichts archiviert, der Wechsel
selbst folgt erst zum Saisonstart 2027 (Ablauf: saisonwechsel.md).

- `season-config.js`: einzige Stelle mit Jahr, Terminen und Conferences, für Browser und Skripte.
- `scripts/new-season.mjs`: der Wechsel. Jahreswahl, Hinweise und Archiv-Links in `shared.js`.
- Der fest eingetragene Spielplan 2026 in `schedule.html` ist weg, er kommt aus `scoreboard.json`. Paarungen identisch, bei einzelnen
  Spielen stehen Heim und Auswärts nun wie bei ESPN.

## Geprüft (alles mit simuliertem Finale, ESPN war nachgestellt)
- Seite vor und nach dem Umbau: gleicher Text auf allen Seiten, heute, im Februar und im August 2027, ausser der Reihenfolge im Spielplan.
- Finale-Sync mit altem und neuem Code: alle Dateien byteweise gleich.
- Wechsel auf 2027: Archivseiten zeigen denselben Text wie vorher, alle 155 News-Artikel identisch.
- Sync 2027 in Woche 0, 1 und 2 läuft, das Archiv bleibt unverändert. Ohne Archiv bricht er ab.

## Offen
- Nach dem 5.1.2027 `main` hineinmergen und mit den echten Finaldaten nochmals prüfen.
- Texte von Claude für 2027 und echte ESPN-Antworten für 2027 liessen sich nicht testen.
