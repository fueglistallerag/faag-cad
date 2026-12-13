#!/bin/sh
# Alle Klicktests: cd werkzeuge/cad-prototyp && sh tests/alle.sh   (braucht playwright global: NODE_PATH=$(npm root -g))
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; rc=0
for t in [0-9]*.cjs; do r=$(timeout 240 node "$t" 2>&1 | tail -1); echo "$t: $r"; case "$r" in "errs []") ;; *) rc=1;; esac; done; exit $rc
