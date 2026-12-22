#!/bin/sh
# Bringt den aktuellen Stand auf main, aber nur, wenn genau dieser Commit auf GitHub grün geprüft ist (README «Auf main bringen»).
# sh tests/auf-main.sh        prüfen und pushen
# sh tests/auf-main.sh nur-pruefen   nur das Ergebnis zeigen (grün, rot mit den roten Tests, läuft noch)
# Der Lauf im Ganzen ist auf GitHub immer «success», auch mit roten Tests (keine Mail an Christian). Darum zählt hier jeder Teil einzeln:
# alle Teile 1/n bis n/n müssen da und «success» sein UND im Protokoll «GRUEN:» melden. Fehlt etwas, geht nichts auf main.
cd "$(dirname "$0")/.." || exit 1; R=${GH_REPO:-fueglistallerag/faag-cad}
nein(){ echo "NICHT auf main: $1"; exit 1; }
[ -z "$(git status --porcelain)" ] || nein "es gibt nicht eingecheckte Änderungen"
sha=$(git rev-parse HEAD); kurz=$(git rev-parse --short HEAD)
lauf=$(gh api "repos/$R/actions/workflows/test.yml/runs?head_sha=$sha&per_page=20" --jq '[.workflow_runs[]|select(.conclusion!="skipped")][0]|if .==null then "kein -" else "\(.id) \(.conclusion//.status)" end') || nein "GitHub antwortet nicht"
id=${lauf% *}; st=${lauf#* }
[ "$id" != kein ] || nein "für $kurz gibt es keinen GitHub-Lauf ([pruefen] im letzten Commit?)"
case $st in success|failure) ;; *) nein "der GitHub-Lauf für $kurz ist «$st» ($id)";; esac
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
gh api "repos/$R/actions/runs/$id/jobs?per_page=100" --jq '.jobs[]|select(.name|startswith("Klicktests Teil "))|"\(.id) \(.name|ltrimstr("Klicktests Teil ")) \(.conclusion)"' > "$T/teile" || nein "GitHub antwortet nicht"
n=$(sed -n '1s/^[0-9]* [0-9]*\/\([0-9]*\) .*/\1/p' "$T/teile"); [ "${n:-0}" -ge 1 ] || nein "der Lauf $id hat keine Testteile"
rot=""; offen=""; i=1
while [ $i -le "$n" ]; do z=$(grep " $i/$n " "$T/teile"); j=${z%% *}; c=${z##* }
 if [ -z "$z" ]; then rot="$rot
  Teil $i/$n fehlt"; else
  gh api "repos/$R/actions/jobs/$j/logs" > "$T/log" 2>/dev/null || nein "Protokoll von Teil $i/$n nicht lesbar"
  r=$(sed 's/^[^ ]* //' "$T/log" | grep -a '^ROT:' | tail -1); g=$(sed 's/^[^ ]* //' "$T/log" | grep -ac '^GRUEN: [1-9]')
  offen="$offen$(sed 's/^[^ ]* //' "$T/log" | grep -a '^OFFEN:' | tail -1 | cut -c7-)"
  [ "$c" = success ] && [ -z "$r" ] && [ "$g" -ge 1 ] || rot="$rot
  Teil $i/$n: ${r:-ohne Testergebnis, $c} (Protokoll: gh api repos/$R/actions/jobs/$j/logs)"; fi
 i=$((i+1)); done
[ -z "$offen" ] || echo "OFFEN (Altlasten aus tests/offen.txt, noch rot):$offen"
[ -z "$rot" ] || nein "$kurz ist ROT$rot"
echo "$kurz ist grün ($n Teile, Lauf $id)"; [ "$1" = nur-pruefen ] && exit 0
git fetch -q origin main || nein "origin/main nicht erreichbar"
git merge-base --is-ancestor origin/main HEAD || nein "der neueste main fehlt, zuerst hereinmergen und nochmals prüfen"
git push origin "$sha:refs/heads/main"
