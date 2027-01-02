# Automatische Prüfung vor dem Livegang (Nummer 55)

`scripts/check-site.mjs` öffnet alle Seiten in 390 und 320 Pixel Breite, ohne und mit gewähltem Team, dazu jedes Team, jeden
Reiter, alles Aufklappbare, das Menü und die neuesten Artikel. Neue `.html`-Dateien sind automatisch dabei. Dauert rund eine Minute.

Gemeldet werden: Skriptfehler, fehlende Dateien, tote interne Links, kaputte Bilder, Texte wie «undefined» oder «konnte nicht
geladen werden», leere Kästen, Überschriften ohne Inhalt, grosse Lücken, überlappende und abgeschnittene Texte.
Dazu jede Seite ohne den Eintrag, der sie vor Google versteckt (`<meta name="robots" content="noindex">`).

## Wann sie läuft
- Auf GitHub bei jedem Pull Request auf main und jedem Push auf den Testbranch (`.github/workflows/site-check.yml`).
  Bericht auf der Seite des Laufs, Bilder unter «Artifacts». Ein roter Lauf sperrt das Mergen nicht.
- Von Hand: `node scripts/check-site.mjs`, Bericht und Bilder in `pruefung/` (nicht im Git).

## Generalprobe mit anderen Daten und anderem Datum
    node scripts/check-site.mjs --daten ORDNER --datum 2027-01-13
In ORDNER liegen nur die Dateien, die jene in `data/` ersetzen, z.B. `playoff-bracket.json` und `scoreboard.json`.
`--url https://fantasy-playbook-test.andreas-waechter.workers.dev` prüft die Testseite statt der lokalen Dateien, auch mit
Datum und Daten zusammen. Weitere Schalter stehen oben im Skript.

## Gut zu wissen
- Supabase und Besucherstatistik sind gesperrt, die Prüfung speichert und zählt nichts. Abgleich über den Online-Speicher ist
  darum nicht geprüft, ebenso wenig der Service Worker und der Inhalt gezeichneter Bilder (nur, ob sie leer sind).
- ESPN wird nur gelesen. Antwortet ESPN nicht, erscheint ein Hinweis statt ein Fund.
- Eine Datei darf anfangs fehlen: in `MAY_BE_MISSING` eintragen. Keine anderen Ausnahmen, lieber den Fund beheben.
- Ersetzt das Gegenlesen nicht: falsche Zahlen und Texte erkennt sie nicht.

## Beim ersten Lauf gefunden und behoben (1.1.2027)
- Draft-Board in den Power Rankings: Spalte ADP auf normalen Handys abgeschnitten.
- Draft-Board: Knopf «Vergeben» auf Handys abgeschnitten, jetzt zwei Zeilen pro Spieler.
- Auf schmalen Handys (320 px): letzte Spalte in mehreren Tabellen (Draft-Rückschau, «Gegen alle», «Perfekte Aufstellung»),
  «Tackleberry» in den Rivalitäten der Hall of Fame und der Hinweis in der Saisonkurve.
