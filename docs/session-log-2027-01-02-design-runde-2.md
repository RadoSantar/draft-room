# Design-Runde 2 (2.1.2027)

Auftrag Andi: News immer in der Zeitungsschrift, alle anderen Texte in einer anderen Schrift, Rest der Design-Liste
(D3 bis D5, D8, D10 bis D20, D22, D23) auf die Testseite. Noch nicht live.

## Regeln für neue Seiten
- Schriften in theme.css: `--font-news` (Source Serif 4) nur für Artikel und ihre Schlagzeilen (`.article`, `.news-head`),
  `--font-text` (IBM Plex Sans) für alles andere. Titel Anton, Zahlen und Beschriftungen IBM Plex Mono, auch Platznummern.
  Geteilte Bilder im Zeitungslook (share.js, titelseite.js) bleiben in der Zeitungsschrift, das Wrapped nicht.
- Abschnittstitel `h2.section-head` 22px. Aufklappen: grosser Knopf `.fold-btn`, in Karten die Liste SM in theme.css
  (`.how-fold` für «So wird gerechnet»). Der runde Pfeil kommt aus dem CSS, kein eigenes Element.
- Karte oder Zeile mit Teams: `.tap`, bei genau einem Team zusätzlich `.is-one`, dann ist die ganze Fläche der Link.
- `shared.weekDates(w)` für Wochendaten, `shared.standText(iso)` für «Stand …». Resultate «132.5 – 131.0», Serien «5 S» / «1 N».

## Gebaut
- Pfeile, Resultate, Daten, Serien, «Transfermarkt» und «Finale» überall gleich.
- Neue Knöpfe: «Recap lesen» bei den Team-Resultaten, «Team wählen» ohne Team, «Nächster Artikel», Vorschläge in der Suche
  (Spieler führen zum Kader ihres Teams), Sprungknöpfe in der Hall of Fame.
- Gekürzt: Draft Board (zwei Sätze, Kader eingeklappt), Transfermarkt (ein Satz pro Transfer), Guide «Basics» (Beispiel
  eingeklappt, Bilanzen auf 15 Spiele korrigiert), Profil, Erklärungen hinter «So wird gerechnet».
- Spielplan-Filter als drei Knöpfe, grössere Wochenknöpfe. Power Rankings mit Spaltentitel. Farben mia, jax, chi, car lesbarer.
  Schatten zeigt, dass die Verlaufstabellen seitlich weitergehen.
