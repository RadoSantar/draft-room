# Session-Log 29.12.2026 – Paarungen sauber ausgerichtet

Andi: Das Playoff-Bracket auf der Startseite soll geordnet aussehen, "vs" und Namen sauber untereinander.
Gilt als Grundsatz auch für ähnliche Listen.

- `start.html` `bracketLine()`: Raster mit drei festen Spalten (Name | vs | Name) statt `space-between`.
  Punkte stehen unter dem Namen, der Sieger ist fett. Platzhalter gekürzt ("Sieger A" statt "Sieger Halbfinale A"),
  damit sie auf dem Handy in eine Zeile passen.
- `index.html` (Regeln & Guide): gleiches Raster für `.bracket-match`, Spielbezeichnung immer oben, zwei statt drei Spalten.
- `schedule.html`: Seed-Kästchen gleich breit (Seed 10 verschob den Namen), Platzhalter auf dunklem Grund lesbar.
- Spielplan-Wochen geprüft: "vs"/Resultat stand dort schon mittig, unverändert.

Geprüft mit Playwright bei 320, 360, 412 und 1100 px, dazu ein Szenario mit gespielten Halbfinals und Finale.
