# 2.1.2027: Seite vor Google verstecken (Nummer 56)

Andi will, dass die Seite nicht in Suchmaschinen auftaucht. Wer den Link hat, kommt weiterhin drauf.

- Alle 16 HTML-Seiten haben direkt nach dem Zeichensatz `<meta name="robots" content="noindex">`. In index.html und
  my-team.html steht der Eintrag bewusst vor dem Skript, das weiterleitet. Neue Seiten brauchen ihn auch, die automatische
  Prüfung meldet, wenn er fehlt.
- Keine robots.txt: Sie würde auf GitHub Pages unter /draft-room/ gar nicht gelesen (nur ganz oben auf der Domain zählt sie).
  Und gesperrte Seiten könnte Google nicht mehr lesen, sähe also auch `noindex` nicht.
- `_config.yml` nimmt docs/, scripts/ und supabase/ von der veröffentlichten Seite. Bisher machte GitHub Pages aus jeder
  .md-Datei eine öffentliche Seite, z.B. /draft-room/docs/automatische-pruefung.html. Im Repo bleibt alles.
- Die og-Angaben und Bilder in vorschau/ sind unverändert, die Vorschau beim Teilen liest diese und nicht `noindex`.

Grenzen: Das Repo selbst ist öffentlich und kann auf github.com weiterhin gefunden werden. Bereits aufgenommene Seiten
verschwinden erst, wenn Google sie neu liest, das kann laut Google Monate dauern.
