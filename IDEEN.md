# Ideenliste

Was im Prototyp einmal da war oder gewünscht ist, aber zurzeit nicht in der Oberfläche steht.

## Zukunft

### Grundriss-Vorschläge (stillgelegt 17.12.2026)
- **Was es tat:** Register Ändern › KI › «Grundriss-Vorschläge» (auch rechts im KI-Verlauf, Befehl «Grundriss Vorschläge 4.5 Zimmer» und Claude-Werkzeug `grundriss_vorschlaege`): aus dem Fussabdruck (Aussenwände des Geschosses oder Rechteck) und einem Raumprogramm («4.5 Zimmer, 2 Bäder, offene Küche») erzeugte ein Regelwerk, im Artifact ergänzt durch Claude, 3 bis 5 Grundriss-Varianten mit Wänden, Türen und Fenstern; «Übernehmen» legte sie als neue Variante an.
- **Warum weg:** Christian, 17.12.2026: «Vorschläge, das bringt gar nichts. Das kannst du auch ausstreichen. … Nimm es mal einfach auf eine Ideenliste für die Zukunft.»
- **Stand:** Der Code liegt weiter in `mod/ki.js` (Abschnitt «Grundriss-Vorschläge»: `grOpen`, `generate`, `grTake`), ist aber nicht mehr erreichbar. Wieder einschalten: Eintrag im Haken `pb`, Befehl und Claude-Werkzeug in `mod/ki.js` zurückholen (siehe Commit «mod:btypen»).

### Wandhöhe an Fussboden/Decke gebunden (Christian 21.12.2026, aus der Tab-Runde)
- **Idee:** Die Wandhöhe hängt an Fussboden und Decke (wie Revit «Abhängigkeit oben/unten»): ändert sich Deckenstärke oder Bodenaufbau, läuft die Wand von selbst mit.
- **Stand:** nicht gebaut, gehört dem Grundlagen-Strang (mod/decken.js).

### Sockeldämmung XPS bis 60 cm über Terrain (Christian 21.12.2026)
- **Idee:** Aussenwand im Sockelbereich automatisch mit XPS statt Fassadendämmung, bis 60 cm über Terrain (Spritzwasser), im Schnitt und in den Mengen.
- **Stand:** nicht gebaut, gehört dem Grundlagen-Strang.

### Installationswand beidseitig (Christian 21.12.2026)
- **Idee:** Im Baukasten (Wand zusammenstellen) ein Knopf «Installationswand beidseitig»: Mittelwand mit Installationsebene auf beiden Seiten (z. B. Bad an Bad), Vorwände und Apparate hängen beidseitig daran.
- **Offen:** Stärke der Mittelwand bei Christian erfragen (Backstein 12.5 oder Beton 15/18? je Seite Installationsebene 10 oder 15 cm?).
- **Stand:** nicht gebaut (mod:ug6 nur notiert).
