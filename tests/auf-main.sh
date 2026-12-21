#!/bin/sh
# Bringt den aktuellen Stand auf main, aber nur, wenn genau dieser Commit auf GitHub grün geprüft ist (README «Auf main bringen»).
# sh tests/auf-main.sh        prüfen und pushen
# sh tests/auf-main.sh nur-pruefen   nur sagen, ob er dürfte
cd "$(dirname "$0")/.." || exit 1; R=${GH_REPO:-fueglistallerag/faag-cad}
nein(){ echo "NICHT auf main: $1"; exit 1; }
[ -z "$(git status --porcelain)" ] || nein "es gibt nicht eingecheckte Änderungen"
git fetch -q origin main || nein "origin/main nicht erreichbar"
git merge-base --is-ancestor origin/main HEAD || nein "der neueste main fehlt, zuerst hereinmergen und nochmals prüfen"
sha=$(git rev-parse HEAD)
r=$(gh api "repos/$R/actions/workflows/test.yml/runs?head_sha=$sha&per_page=20" --jq '[.workflow_runs[]|select(.conclusion!="skipped")][0]|if .==null then "kein" else (.conclusion//.status) end') || nein "GitHub antwortet nicht"
case $r in success) ;; kein) nein "für $(git rev-parse --short HEAD) gibt es keinen GitHub-Lauf ([pruefen] im letzten Commit?)";; *) nein "der GitHub-Lauf für $(git rev-parse --short HEAD) ist «$r»";; esac
echo "$(git rev-parse --short HEAD) ist grün"; [ "$1" = nur-pruefen ] && exit 0
git push origin "$sha:refs/heads/main"
