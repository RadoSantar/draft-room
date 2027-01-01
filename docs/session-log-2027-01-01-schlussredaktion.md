# Schlussredaktion (Nummer 22), 1.1.2027

Jeder neue Text bekommt nach dem Faktencheck einen zweiten Durchgang: Feinschliff, ausdrücklich keine Kürzung (Andi, 1.1.2027).

- Auftrag an Claude und alle Sicherungen: `scripts/polish.mjs`. Aufruf: `polish()` in `generate-recaps.mjs`, am Ende von `callClaude()`.
- Claude liefert keine neue Fassung, sondern einzelne Ersetzungen (ALT/NEU). Alles andere bleibt Wort für Wort stehen.
- Jede Ersetzung wird einzeln geprüft und im Zweifel verworfen: gleiche Zahlen, Zahlwörter, Teams, Spitznamen, Spieler und
  Verweise, Verneinung bleibt, höchstens rund 15 Prozent kürzer, der ganze Text höchstens rund 5 Prozent. Dazu der normale Faktencheck.
  Schlagzeile und letzter Satz (die Pointe) sind tabu, der erste Absatz bleibt ein Satz.
- Ein einziger Versuch mit 120 Sekunden Limit. Bei Fehler, Abbruch oder Unsinn erscheint der ursprüngliche Text. Nach zwei Fehlern in
  Folge ist für den Rest des Laufs Schluss.
- Gilt für Spielberichte, Wochenüberblick, Vorschau, Transfer-Texte und Kolumnen. Nicht für `season-recap.mjs` (`polish: false`),
  Saisonreisen, Liga-Rückblick, Wrapped und bestehende Texte.
- Im Log des Syncs steht pro Text, wie viele Stellen geschliffen und warum welche abgelehnt wurden.
- Ausschalten: in `callClaude()` den Aufruf von `polish()` entfernen.

## Probelauf
18 neu geschriebene Texte aus den Wochen 13, 14 und 16 mit echten Daten: 27 Stellen geschliffen, 3 abgelehnt, bei den 17 geschliffenen
Texten zusammen 2426 Wörter vorher und 2425 nachher. Einmal brach die Antwort ab, der ursprüngliche Text blieb stehen, seither ist das
Token-Limit höher. Zusatzkosten rund 0.03 US-Dollar pro Text.
