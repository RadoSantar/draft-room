# Generalprobe des Saisonabschlusses (1.1.2027)

Nur auf dem Testbranch, nie nach main. Vier vollständige Kopien der Seite in `generalprobe/`, oben mit einer Leiste zum Umschalten:
`1-finale` (5.1.), `2-archiv` (6.1., Code aus PR 56), `3-zwischensaison` (12.1.), `4-saison-2027` (1.8.2027, nach `new-season.mjs 2027`).

- Neu bauen: `scripts/generalprobe/bauen.sh`, wenige Sekunden. Nimmt `origin/main` und den Branch von PR 56.
  Mit `PROBE_BASIS=BRANCH` läuft ein Entwurf mit, der noch nicht auf main ist.
- Der echte Sync läuft mit allen Nebenschritten durch, nur ESPN und Claude sind ersetzt (`espn-attrappe.mjs`). Kein Zugriff aufs Netz.
- Erfunden: Resultate und Zwischenstände (`resultate.mjs`), Texte der Woche 17 (`texte.mjs`), Draft-Termin und Wochen 2027 (`saison-2027.mjs`).
  Saisonreisen, Liga-Rückblick und Reise des Meisters sind die echten Texte mit eingesetzten Resultaten.
- `leiste.js` täuscht das Datum im Browser vor. `draftroom-offseason` und das Konfetti merkt sich der Browser pro Schritt.
- Einstieg: Knopf oben auf der Startseite der Test-App. `testseite/bauen.mjs` setzt ihn beim Deploy ein, solange es `generalprobe/` gibt. Zurück über «Generalprobe beenden» in der Leiste.
- Abbauen: den Merge auf dem Testbranch mit `git revert -m 1` zurücknehmen. Der Rest der Testseite ist nicht berührt.
