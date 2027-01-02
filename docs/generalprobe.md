# Generalprobe des Saisonabschlusses (1.1.2027)

Nur auf dem Testbranch, nie nach main. Fünf vollständige Kopien der Seite in `generalprobe/`, oben mit einer Leiste zum Umschalten:
`1-finale` (5.1.), `2-archiv` (6.1., Code aus PR 56), `3-zwischensaison` (12.1.), `4-saison-2027` (1.8.2027, nach `new-season.mjs 2027`),
`5-spieltag-3` (28.9.2027, drei erfundene Spieltage mit den Kadern von 2026).

- Neu bauen: zuerst die Entwürfe auf den Testbranch mergen und pushen, `git fetch`, dann `scripts/generalprobe/bauen.sh`, wenige Sekunden. Grundlage
  ist der Testbranch mit allen Entwürfen ausser dem Tippspiel, dazu der Branch von PR 56. Andere Grundlage: `PROBE_BASIS=BRANCH`.
- Der echte Sync läuft mit allen Nebenschritten durch, nur ESPN und Claude sind ersetzt (`espn-attrappe.mjs`). Kein Zugriff aufs Netz.
- Erfunden: Resultate und Zwischenstände (`resultate.mjs`), Texte der Woche 17 (`texte.mjs`), Draft-Termin und Wochen 2027 (`saison-2027.mjs`).
  Saisonreisen, Liga-Rückblick und Reise des Meisters sind die echten Texte mit eingesetzten Resultaten.
- Schritt 5: `attrappe-2027.mjs` würfelt Resultate fest aus und spielt ESPN für 2027, `texte-2027.mjs` baut einfache Texte aus den Zahlen. Draft-Picks sind aus den Kadern abgeleitet, zwei kleine Transfers sind erfunden.
- `leiste.js` täuscht das Datum im Browser vor. `draftroom-offseason` und das Konfetti merkt sich der Browser pro Schritt.
- Einstieg: Knopf oben auf der Startseite der Test-App. `testseite/bauen.mjs` setzt ihn beim Deploy ein, solange es `generalprobe/` gibt. Zurück über «Generalprobe beenden» in der Leiste.
- Abbauen: den Merge auf dem Testbranch mit `git revert -m 1` zurücknehmen. Der Rest der Testseite ist nicht berührt.
