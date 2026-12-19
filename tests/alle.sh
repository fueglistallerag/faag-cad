#!/bin/sh
# Alle Klicktests: sh tests/alle.sh (oder npm test). Playwright aus NODE_PATH, sonst global: NODE_PATH=$(npm root -g)
# Einzelne Tests: sh tests/alle.sh 22 41   (Anfang des Dateinamens)
# Aufgeteilt (GitHub, parallel): TEIL=2 TEILE=3 sh tests/alle.sh  → jeder dritte Test ab dem zweiten
# Stürzt der Browser selbst ab («browser has been closed», kommt auf GitHub mit Software-3D vor),
# läuft dieser eine Test einmal neu; das steht im Protokoll. Ein falsches Ergebnis wird nie wiederholt.
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; rc=0
if [ $# -gt 0 ]; then L=""; for a in "$@"; do L="$L $(ls $a*.cjs)"; done; else L=$(ls [0-9]*.cjs); fi
if [ -n "$TEIL" ]; then L=$(printf '%s\n' $L | awk -v t="$TEIL" -v n="${TEILE:-3}" '(NR-1)%n==t-1'); fi
lauf(){ out=$(timeout 240 node "$1" 2>&1); r=$(printf '%s\n' "$out" | tail -1); }
for t in $L; do lauf "$t"
 case "$r" in "errs []") ;; *) if printf '%s\n' "$out" | grep -q "has been closed\|Target crashed\|Page crashed"; then echo "$t: Browser abgestürzt, neuer Versuch"; printf '%s\n' "$out" | grep -m3 "closed\|crash" | sed 's/^/    /'; lauf "$t"; fi;; esac
 echo "$t: $r"; case "$r" in "errs []") ;; *) rc=1; printf '%s\n' "$out" | tail -25 | sed 's/^/    /';; esac; done; exit $rc
