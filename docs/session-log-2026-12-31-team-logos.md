# 31.12.2026: Eigene Team-Logos (Nummer 24)

- Zehn gezeichnete Logos in `icons/teams/`: `<team>.svg` (gross) und `<team>-klein.svg` (Listen, dünnerer Rand). Goldrand wie beim App-Icon.
- Andi hat neun Entwürfe direkt gutgeheissen, für Buhaaner das Piraten-Logo mit dem Spitznamen «die Freibeuterin» gewählt (der Spitzname kommt mit PR 32).
- Einbau über `teamLogoHtml(name, big)` und `teamLogoUrl(name, big)` in `shared.js`; `teamLinkHtml` zeigt das Logo automatisch. Wo: Tabelle, Duelle, Turnierbaum, Startseite, Power Rankings, Teamseiten, Vergleich, Hall of Fame, Wrapped-Titelbild.
- Noch ohne Logo: geteilte Bilder (ausser Wrapped-Titelbild) und die News-Seite.
- Wird ein Logo geändert: `LOGO_VERSION` in `shared.js` hochzählen.
- Handy bis 480px: Teamnamen bleiben in Tabelle, Duellen, Turnierbaum und Startseite auf einer Zeile (Schrift 11.5–14px). Dafür stehen Resultat, «vs» und Conference in den Duellen unter den Namen. Umbruch nur noch unter 345px und wenn im Turnierbaum nur ein Abschnitt offen ist (grosse Darstellung).
- Das Schweizerkreuz steht absichtlich auf dem Apfel und nicht direkt auf dem Schild (Kreuz im Schild wäre das Schweizerwappen).
- Vorlagen zum Neuzeichnen: Projektdateien, Ordner `team-logos`.
- Tabelle: statt der Schildchen «Playoffs»/«raus» steht unter der Rangzahl ein Haken oder ein Kreuz (Wunsch von Andi), mit Legende über der Tabelle.
