#!/bin/bash
# Baut die vier Stände der Generalprobe nach generalprobe/. Nichts davon gehört auf main. Anleitung: docs/generalprobe.md
# Aufruf: scripts/generalprobe/bauen.sh [ARBEITSORDNER]
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); W=${1:-$(mktemp -d)}; P="$ROOT/scripts/generalprobe"
# PROBE_BASIS: Branch, der vor dem Livegang mitgeprobt wird. Die Archiv-Technik bekommt ihn ebenfalls.
MAIN=${PROBE_BASIS:-origin/main}; ARCHIV=$(git -C "$ROOT" merge-tree --write-tree --no-messages --name-only origin/claude/project-thread-ki0w0l "$MAIN" | head -1) || true
holen() { rm -rf "$W/$1"; mkdir -p "$W/$1"; git -C "$ROOT" archive "$2" | tar x -C "$W/$1"; node "$P/versionen.mjs" "$W/$1"; cp -r "$P" "$W/$1/scripts/"
  # Transfers holt sonst der tägliche Lauf bei ESPN, hier bleiben sie, wie sie sind
  sed -i 's/const txData = buildTrans/const txData = globalThis.__probeTx || buildTrans/' "$W/$1/scripts/sync-espn.mjs"; grep -q __probeTx "$W/$1/scripts/sync-espn.mjs"; }
am() { (cd "$W/$1"; shift; export PROBE_DATUM=$1 ESPN_S2=x ESPN_SWID=x ANTHROPIC_API_KEY=x; shift; node --import ./scripts/generalprobe/datum.mjs "$@"); }
# Gleiche Schritte wie in .github/workflows/espn-sync.yml
synchen() { local A=./scripts/generalprobe/espn-attrappe.mjs s; for s in sync-espn build-calendar draft-points archive-season; do am "$1" "$2" --import $A scripts/$s.mjs; done; }

holen vorher $MAIN & holen 1 $MAIN & holen 2 $ARCHIV & wait
(PROBE_VORHER=1 synchen vorher 2026-12-29T13:00:00Z) > "$W/vorher.log" 2>&1 & synchen 1 2027-01-05T07:10:00Z > "$W/1.log" 2>&1 & wait
node "$P/nachbearbeiten.mjs" "$W/1" "$W/vorher"
am 1 2027-01-05T08:00:00Z scripts/archive-season.mjs

# 6. Januar: Code aus dem Archiv-Entwurf, Daten vom 5. Januar
cp "$W"/1/data/* "$W/2/data/"

# 12. Januar: der nächste Dienstags-Sync läuft mit der Archiv-Technik
rm -rf "$W/3"; cp -r "$W/2" "$W/3"
synchen 3 2027-01-12T07:10:00Z > "$W/3.log" 2>&1
cp "$W/1/data/transaction-analyses.json" "$W/3/data/"
am 3 2027-01-12T08:00:00Z scripts/archive-season.mjs

# 1. August: Wechsel auf 2027, ohne --frueh, damit auch die Terminprüfung mitläuft
rm -rf "$W/4"; cp -r "$W/3" "$W/4"
node "$P/saison-2027.mjs" "$W/4"
am 4 2027-08-01T10:00:00Z scripts/new-season.mjs 2027 --check
am 4 2027-08-01T10:00:00Z scripts/new-season.mjs 2027

rm -rf "$ROOT/generalprobe"
i=1; for n in 1-finale 2-archiv 3-zwischensaison 4-saison-2027; do node "$P/exportieren.mjs" "$W/$i" $n $i; i=$((i+1)); done
echo "Arbeitsordner: $W"
