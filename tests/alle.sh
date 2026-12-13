#!/bin/sh
# Alle Klicktests: sh tests/alle.sh (oder npm test). Playwright aus NODE_PATH, sonst global: NODE_PATH=$(npm root -g)
# Einzelne Tests: sh tests/alle.sh 22 41   (Anfang des Dateinamens)
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; rc=0
if [ $# -gt 0 ]; then L=""; for a in "$@"; do L="$L $(ls $a*.cjs)"; done; else L=$(ls [0-9]*.cjs); fi
for t in $L; do out=$(timeout 240 node "$t" 2>&1); r=$(printf '%s\n' "$out" | tail -1); echo "$t: $r"; case "$r" in "errs []") ;; *) rc=1; printf '%s\n' "$out" | tail -25 | sed 's/^/    /';; esac; done; exit $rc
