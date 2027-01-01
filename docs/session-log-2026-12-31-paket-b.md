# 31.12.2026: Paket B, bessere Texte (Vorschläge 3, 4, 6, 11–17, 25)

Alles, was Texte prüft oder steuert, steht neu in `scripts/text-tools.mjs` (reine Rechnung, keine Claude-Aufrufe) und hängt in
`callClaude()`. Es gilt damit für Spiel-Recaps, Rückblicke, Vorschauen, Transfer-Texte, Kronen und Saison-Rückblicke.

- **3 Faktencheck**: `findIssues()` vergleicht jeden neuen Text mit dem Prompt, aus dem er entstand: Zahlen, Resultate, Bilanzen, Sieger,
  Highscorer, «ungeschlagen», «Serienmeister», Managerin oder Manager. Treffer gehen mit genauer Angabe an Claude zurück, höchstens
  zweimal. Danach werden falsche Sätze gestrichen. Geht das nicht, bleibt der Text weg, und der nächste Sync versucht es neu.
  Ganze Zahlen bis 20 prüft das Skript nicht (Redensarten).
- **4 Sprache**: Regeln je Team in `teamRulesNote()`. Bestehende Texte nur sprachlich korrigiert (Einzahl, weibliche Formen, «ss»).
  Recaps, Rückblicke, Vorschauen und Kolumnen ganz gelesen, Transfer-Texte per Skript nach falschen Formen durchsucht.
- **Spitznamen**: `TEAM_NICKNAMES`, Andis Wahl vom 31.12. Nur in neuen Texten.
- **6 Zahlen**: keine Kaderstärke, Projektion oder Schwankung mehr in den Prompts, «verdiente Siege» als ganze Zahl.
- **11 Ausblick**: Teaser auf die nächste Woche entfernt, auch der Code dafür.
- **12/13 Formen und Länge**: `assignForms()` gibt jedem Spiel der Woche eine andere Form. Bis 5 Punkte Abstand und Titelspiele: 160 bis
  200 Wörter. Ab 50 Punkten: zwei Sätze. Sonst 80 bis 130 Wörter.
- **14 Schlagzeilen**: `headline` je Spiel-Recap. Die 80 bestehenden Recaps haben von Hand eine bekommen.
- **15 Sperrliste**: `bannedPhrases()` zählt Floskeln und Wortgruppen der letzten Texte.
- **16 Nachbewertungen**: bei Claims und Pickups nur, wenn das Urteil kippt (Grenze 10 Punkte) oder der Spieler ein Spiel
  entschieden hat. Mit den Daten dieser Saison nachgerechnet: 131 statt 491. Trades unverändert.
- **17 Running Gags**: `data/running-gags.json`, je Team mit den Wochen, in denen der Gag vorkam. Startbestand aus der Saison,
  mit den Aufstellungen nachgeprüft. Claude ergänzt über eine `MERKEN:`-Zeile, die nicht veröffentlicht wird.
- **25 Lesbarkeit**: `articleHtml()` und `recapHtml()` in shared.js. Ältere Texte werden beim Anzeigen in Absätze geteilt. Die Zahl des
  Spiels kommt aus den Daten (`numberOfGame()`), bei älteren Texten ist es der Vorsprung.

Geprüft: Erzeugen, Überarbeiten und Abbrechen mit nachgestellter Claude-Antwort, Saisonende mit simulierter Woche 17, Seiten mit
Playwright bei 360 und 390 Pixeln. Nicht geprüft: echter Sync (ESPN und Claude sind von hier nicht erreichbar), also auch nicht, wie gut
die ersten echten Texte in den neuen Formen werden.

## Nachtrag: Champions Ring statt Pokal
Andi: Es gibt keinen Pokal, sondern den Champions Ring. Vier alte Texte sind korrigiert (zwei Recaps,
ein Running Gag, eine Team-Einschätzung). `teamRulesNote` nennt den Ring als Preis, `findIssues` lehnt
«Pokal», «Trophäe» und «Cup» in neuen Texten ab. «Trophäe» als Redewendung in alten Transfer-Texten
bleibt. Symbole und Zeichnungen zeigen weiter den Pokal, bis Andi die Beispiele mit Ring gesehen hat.
