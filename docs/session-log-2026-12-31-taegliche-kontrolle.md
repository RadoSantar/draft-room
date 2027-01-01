# 31.12.2026: Tägliche Kontrolle (Vorschläge 50 und 51)

Von Andi am 31.12. in Auftrag gegeben. Eigener Workflow `daily-check.yml` mit `scripts/daily-check.mjs`. Er läuft zweimal täglich und
nach jedem ESPN-Sync, committet nichts und ruft weder ESPN noch Claude auf. Der ESPN-Sync selbst ist unverändert.

- **Speicher wach halten (50)**: Laut Supabase reichen «einige Anfragen pro Tag» gegen die Pause, einmal anklopfen ist also knapp. Darum
  je Lauf drei kleine Abfragen auf `draftroom_settings`. Die Antwort kommt nie ins Protokoll, das ist öffentlich. Schweigt der Speicher, steht das in der Meldung.
- **Meldung (51)**: ein GitHub-Issue «Auf der Seite fehlt etwas», Andi zugewiesen, darum schickt GitHub eine E-Mail. Es gibt immer nur eine
  offene Meldung. Sie wird nachgeführt und schliesst sich, wenn alles da ist. Eine neue E-Mail gibt es nur, wenn etwas dazukommt oder alles wieder da ist.
- **Geprüft wird** (`findMissing()`): Spiel-Recaps, Wochenrückblicke, Vorschau, Transfer-Texte und Kolumnen, nach dem Finale die
  Rückblicke, Krönungen und das Saison-Archiv. Dazu ausgebliebener Wochen-Sync (September bis Januar, ab Mittwoch 12:00 UTC), eine nicht
  ausgewertete Woche und ein seit drei Tagen stiller Transaktions-Sync.
- **Warum der Transaktions-Sync zählt**: Er committet täglich. Ohne Commits schaltet GitHub in öffentlichen Repos nach 60 Tagen alle Zeitpläne
  ab, auch diese Kontrolle. Wer ihn im Winter abstellt, muss dafür einen Ersatz haben.
- **Ausprobieren**: `node scripts/daily-check.mjs --dry-run`. Ob die E-Mail ankommt: Workflow «Tägliche Kontrolle» von Hand starten und «Testmeldung» ankreuzen.
- **Grenze**: Texte liegen nur nach Woche ab, ohne Saison. Werden sie vor 2027 nicht geleert (Vorschlag 52), hält die Kontrolle alte Texte für neue.
