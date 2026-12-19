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

### Auf main bringen (Christian 19.12.2026)

1. Lokal die betroffenen Tests grün, Geändertes im Browser angeschaut.
2. Auf den eigenen Zweig pushen (z. B. `claude/…`). Dort läuft die GitHub-Prüfung (3 Teile parallel, rund 20 Min.).
3. Erst wenn dieser Lauf grün ist: neuesten `main` hereinmergen und auf `main` pushen. Auf `main` läuft keine
   Prüfung mehr; jeder rote Lauf dort schickt dem Inhaber eine Mail.

Tests nie auf Zeit bauen («kurz warten, dann prüfen»): auf GitHub ist der Rechner langsamer (Software-3D).
Immer auf das Ergebnis warten (`waitForFunction` auf den neuen Zustand, nicht auf irgendeinen). Die roten
Läufe vom 19.12.2026 waren genau das: Leiste erst im nächsten Bild berechnet (Test 50), automatische
Erkennung statt der angeforderten gelesen (Test 26), ein überlanger 3D-Test brachte den Browser zum Absturz (109).
