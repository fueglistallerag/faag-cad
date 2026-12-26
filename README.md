# faag-cad – Web-CAD der Füglistaller Architekten AG

Eigenes Repo seit 13.12.2026. Vorher in `fueglistallerag/faag-automate`
(`werkzeuge/cad-prototyp/`, Zweig `claude/project-thread-cdljd1`, und
`werkzeuge/cad-probe/`, Zweig `claude/project-thread-6d447p`); die Git-Historie
beider Ordner ist hier enthalten.

## Aufbau

```
index.html        Kern des Web-CAD (eine Seite, läuft auch als claude.ai-Artifact)
mod/*.js          Erweiterungen (werden von index.html geladen bzw. eingebaut)
tests/*.cjs       Playwright-Klicktests, tests/hilfe.cjs startet Server und Browser
tests/fixtures/   Testdateien (IFC, PDF, Bilder)
probe/            Probe E0 (Python): IFC lesen, Grundriss, Fassaden, Schnitte, BNO-Prüfung
```

## Arbeiten

```
npm install       einmal (Playwright)
npm test          holt die CDN-Bibliotheken über npm nach /tmp/cdn und startet alle Klicktests
node tests/22-waende.cjs   ein einzelner Test (letzte Zeile «errs []» = OK)
```

Regeln: Schweizer Normen und Recht (SIA, BauG/BauV AG, VKF). Leitbild und
Entscheide des Inhabers stehen im Projekt «CAD» (Projektgedächtnis). Arbeit
zuerst auf einem eigenen Zweig, `main` = geprüfter Stand, alle Tests grün.

### Auf main bringen (Christian 21.12.2026)

1. Neuesten `main` hereinmergen. Lokal die betroffenen Tests grün (`sh tests/alle.sh 22 41`), Geändertes im Browser angeschaut.
2. Auf den eigenen Zweig pushen. Zwischenstände lösen keine Prüfung aus. Ist die Runde fertig, steht im letzten Commit
   `[pruefen]`: dann läuft die ganze Reihe einmal auf GitHub (8 Teile parallel).
   Der Lauf im Ganzen steht auf GitHub immer auf «success», auch mit roten Tests, damit keine Mail an Christian geht
   (22.12.2026). Das Ergebnis zeigt nur `sh tests/auf-main.sh nur-pruefen`: grün, oder ROT mit den Namen der roten Tests.
3. `sh tests/auf-main.sh` bringt den Stand auf `main`, aber nur, wenn genau dieser Commit auf GitHub grün war und den
   neuesten `main` enthält. Nie von Hand auf `main` pushen.

Die ganze Reihe lokal (nur bei Bedarf): `ZUGLEICH=4 sh tests/alle.sh`.

Tests nie auf Zeit bauen («kurz warten, dann prüfen»): auf GitHub ist der Rechner langsamer (Software-3D).
Immer auf das Ergebnis warten (`waitForFunction` auf den neuen Zustand, nicht auf irgendeinen). Die roten
Läufe vom 19.12.2026 waren genau das: Leiste erst im nächsten Bild berechnet (Test 50), automatische
Erkennung statt der angeforderten gelesen (Test 26), ein überlanger 3D-Test brachte den Browser zum Absturz (109).
Test 108/109 «Browser abgestürzt» war in Wahrheit unsere Grenze von 240 s je Test (jetzt 600 s, im Protokoll «Zeitgrenze»).
`tests/hilfe.cjs` wartet für alle Tests mindestens 30 s auf ein Ergebnis und lässt die Seite nach einer Pause fertig zeichnen.
Wird ein Test nur manchmal rot, zuerst einen Fehler im CAD suchen, nicht die Wartezeit verlängern: Test 76 war ein echter
Fehler (Cursor sprang in den Projektdaten ins falsche Feld). Neue Bibliotheken vom CDN auch in `tests/cdn-holen.sh` eintragen.
- mod/treppenloch.js (Christian 26.12.2026): Treppenloch im oberen Geschoss. Klick auf die Stufen wählt die Treppe von unten, Klick in den leeren Teil das Loch (C.treppenloch.an()), Länge am Griff oder als Zahl. Prüfung SIA 358 am Lochrand (offen(st)): Wand, Brüstung oder Geländer nötig ab 1.00 m Absturzhöhe, Austritt ausgenommen; Geländer nur über «Beheben». Test 114.
