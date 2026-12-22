#!/bin/sh
# Alle Klicktests: sh tests/alle.sh (oder npm test). Playwright aus NODE_PATH, sonst global: NODE_PATH=$(npm root -g)
# Einzelne Tests: sh tests/alle.sh 22 41   (Anfang des Dateinamens)
# Lokal gleichzeitig: ZUGLEICH=4 sh tests/alle.sh   (vier Teile nebeneinander, Protokolle in /tmp/cadtest-teil-*.log)
# Aufgeteilt (GitHub, parallel): TEIL=2 TEILE=8 sh tests/alle.sh  → nach Dauer (tests/dauer.txt) gleichmässig verteilt
# Stürzt der Browser selbst ab («browser has been closed»), läuft dieser eine Test einmal neu; das steht im Protokoll.
# Grün ist ein Test nur mit letzter Zeile «errs []» und Exit 0: viele Tests melden einen Fehler nur über process.exitCode.
# Ausnahme nur für die Altlasten in offen.txt: sie stehen als «OFFEN» im Ergebnis.
# Ein falsches Ergebnis wird nie wiederholt. Dauert ein Test länger als GRENZE Sekunden, steht «Zeitgrenze» da: das ist
# kein Browser-Absturz (die roten Läufe von Test 108/109 im Dezember 2026 waren alle die frühere Grenze von 240 s).
cd "$(dirname "$0")"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; rc=0; GRENZE=${GRENZE:-600}
if [ -n "$ZUGLEICH" ]; then n=$ZUGLEICH; unset ZUGLEICH; i=1; P=""
 while [ $i -le "$n" ]; do TEIL=$i TEILE=$n sh ./alle.sh "$@" >/tmp/cadtest-teil-$i.log 2>&1 & P="$P $!"; i=$((i+1)); done
 for p in $P; do wait "$p" || rc=1; done
 i=1; while [ $i -le "$n" ]; do cat /tmp/cadtest-teil-$i.log; i=$((i+1)); done; exit $rc; fi
if [ $# -gt 0 ]; then L=""; for a in "$@"; do L="$L $(ls $a*.cjs)"; done; else L=$(ls [0-9]*.cjs); fi
# Längster Test zuerst, jeweils in den Teil mit der kleinsten Summe; ohne Eintrag in dauer.txt gelten 30 s
if [ -n "$TEIL" ]; then L=$(printf '%s\n' $L | awk 'NR==FNR{d[$1]=$2;next}{print ($1 in d)?d[$1]:30,$1}' dauer.txt - | sort -k1,1nr -k2,2 |
 awk -v t="$TEIL" -v n="${TEILE:-8}" '{k=1;for(i=2;i<=n;i++)if(s[i]+0<s[k]+0)k=i;s[k]+=$1;if(k==t)print $2}'); fi
lauf(){ t0=$(date +%s); out=$(timeout -k 10 "$GRENZE" node "$1" 2>&1); code=$?; r=$(printf '%s\n' "$out" | tail -1); sek=$(($(date +%s)-t0))
 case $code in 124|137) r="Zeitgrenze: nach $GRENZE s abgebrochen";; esac
 [ $code -eq 0 ] || case "$r" in "errs []") r="FEHLER trotz «errs []» (Exit $code)";; esac; }
rot=""; offen=""
for t in $L; do lauf "$t"
 case "$r" in "errs []"|Zeitgrenze*) ;; *) if printf '%s\n' "$out" | grep -q "has been closed\|Target crashed\|Page crashed"; then echo "$t: Browser abgestürzt, neuer Versuch"; printf '%s\n' "$out" | grep -m3 "closed\|crash" | sed 's/^/    /'; lauf "$t"; fi;; esac
 echo "$t: $r ($sek s)"; case "$r" in "errs []") ;; *) if grep -qxF "$t" offen.txt && [ $code -ne 124 ] && [ $code -ne 137 ] && [ "$r" = "FEHLER trotz «errs []» (Exit $code)" ]; then offen="$offen $t"; else rc=1; rot="$rot $t"; fi; printf '%s\n' "$out" | tail -25 | sed 's/^/    /';; esac; done
[ -z "$offen" ] || echo "OFFEN:$offen"
[ -z "$rot" ] && echo "GRUEN: $(printf '%s\n' $L | grep -c .) Tests" || echo "ROT:$rot"; exit $rc
