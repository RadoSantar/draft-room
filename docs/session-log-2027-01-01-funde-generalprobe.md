# Session-Log 1.1.2027: Funde aus der Generalprobe

Die Generalprobe des Saisonabschlusses (nur Testseite) hat vier Fehler gezeigt, die auch das echte Finale am 5.1.2027 treffen würden.

- **Saisonrückblick:** `{held}` ist der beste Starter des Siegers. Die Texte in `data/season-stories.json` sagten «Beste Kraft im Finale» und «auf dem Feld», was falsch ist, wenn der Verlierer den besten Spieler hatte. Jetzt «Beste Kraft bei …» und «im Team».
- **Trade-Wirkung:** `findTradeImpactFact` in `scripts/sync-espn.mjs` zählt nur noch Starter.
- **Pfeile der Power Rankings:** `previousRank` kommt aus dem letzten Wochen-Snapshot vor der abgeschlossenen Woche (`power-rankings-history.json`) statt aus dem letzten Sync-Lauf. Der Sync läuft dienstags bis zu fünfmal, ab dem zweiten Lauf waren die Pfeile weg.
- **News:** Mit dem Reiter «Saison» war die Seite bei 320 px Breite 36 px zu breit.
