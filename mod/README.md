# Erweiterungen des CAD-Prototyps

Der Kern steht in `index.html` (ein `<script type="module">`). Jede Erweiterung ist **eine eigene Datei** `mod/<name>.js`
und wird in `mod/index.js` mit einer Zeile `import './<name>.js';` geladen. Danach ruft die Seite `CAD.start()` auf
(Modell laden, erster Zeichenlauf). Erweiterungen dürfen also beim Laden nur registrieren, nicht zeichnen.

## Zugriff
`const C=window.CAD;` – alle Funktionen und Konstanten des Kerns (z.B. `C.W2S`, `C.S2W`, `C.P`, `C.PL`, `C.lw`, `C.T`,
`C.pm`, `C.info`, `C.joints`, `C.infC`, `C.wallPieces`, `C.pt`, `C.commit`, `C.renderPlan`, `C.refresh`, `C.say`,
`C.select`, `C.row`, `C.esc`, `C.nid`, `C.lvOf`, `C.extents`, `C.snapPoint`, `C.findAny`, `C.elevData`, `C.prism`,
`C.solid3`, `C.mat`, `C.THREE`, `C.scene` …). Zustand über Getter/Setter: `C.M`, `C.sel`, `C.hl`, `C.tool`, `C.scale`,
`C.viewMode`, `C.pv`, `C.preview`, `C.drawPts`, `C.cursor` … (z.B. `C.tool='linie'`).

Modell: `C.M.levels`, `C.M.walls`, `C.M.rooms`, `C.M.open`, `C.M.dims`, `C.M.texts`, `C.M.stairs`, `C.M.roof`,
`C.M.kamine`, `C.M.cur` (aktuelles Geschoss). Koordinaten in Metern, y nach Norden. Nach jeder Änderung `C.commit()`
(Rückgängig, Speichern, neu zeichnen).

## Eigene Bauteilarten
`C.KINDS.push('lines'); C.XK.push({k:'lines',pre:'L2',name:'Linien'});` vor dem Start. Elemente: `{id:'L2…',lv,…}`,
gespeichert in `C.M.lines`. Varianten/Phasen gelten automatisch, `findAny`, `kindOf`, `del` kennen sie.
In `HOOKS.start` fehlende Listen anlegen: `C.HOOKS.start.push(()=>{if(!C.M.store.lines)C.M.store.lines=[]})`.

## Haken (`C.HOOKS`)
| Haken | Aufruf | Rückgabe |
|---|---|---|
| `planDraw` | `(lv)` im Grundriss nach den Bauteilen | SVG-Text |
| `elevDraw` | `(D)` im Schnitt/in der Fassade (`D=elevData()`) | SVG-Text |
| `props` | `(el, selId)` beim Eigenschaftenfeld rechts | HTML oder nichts |
| `toolOpt` | `(tool)` Optionen des gewählten Werkzeugs | HTML |
| `down`/`move`/`up`/`dbl` | `(event, punktInMetern)` im Grundriss | `true` = erledigt, Kern macht nichts mehr |
| `keys` | `(event, taste)` | `true` = erledigt |
| `commands` | `(textKlein, textOriginal)` Befehlszeile | Antworttext oder nichts |
| `pb` | `({li,g,vm})` Projektbrowser | HTML-Gruppe `g(id,titel,li('x:wert','Name',aktiv))` |
| `pbClick` | `(k, v, element)` Klick auf `data-pb="k:v"` | `true` = erledigt |
| `build3` | `(model3,{B,li,pick})` nach dem 3D-Aufbau | – |
| `checks` | `()` Prüfung | Liste `[['f'|'w'|'i', text, id]]` |
| `refresh` | `()` nach jedem Neuzeichnen | – |
| `start` | `()` nach dem Laden des Modells | – |
| `dimPos` | `(kette, gezogeneKette\|null, punkt)` nach dem Berechnen der Lage einer neuen/gezogenen Masskette (mod/fehler.js: Fang) | – (darf `kette.base` ändern) |
| `dimSet` | `(kette)` nach dem Setzen/Verschieben einer Masskette, vor `commit` (mod/fehler.js: Ketten verschmelzen) | – |
| `ctxLeer` | `(punkt)` Rechtsklick in den leeren Plan (mod/kontext.js; mod:aufr «Plan drehen …») | Liste `[{t:'Name',f(){…}}]` |
| `run` | `(text)` Befehlszeile, vor `local()` (async, nicht in HOOKS vorbelegt: `C.HOOKS.run=C.HOOKS.run||[]`) | `true` = erledigt (mod/ki.js: Vorschau) |
| `rdpExtra` | `(panel)` Feld Visualisierung/Foto im 3D (`#rdp`, mod/render.js; mod:studie Prompt «Wie soll es aussehen?») | HTML |
| `jointsNach` | `()` am Ende von `joints()` (mod/waendezu.js: Ecken jeder Winkel, T mit Toleranz, mehrere Wände an einem Punkt; nicht in HOOKS vorbelegt) | – (ändert `C.J`) |
| `wzPiece` | eine Funktion (kein Array): `(cb,i,I,E,A,B,l,s0L,s1L,s1R,s0R)` aus `wallPieces`, nur wenn `J.get(id).zx` gesetzt ist (Aussparung `E.xl`, Knick `E[e].sp`) | `true` = Schicht selbst ausgegeben |
| `wtBox` | `(tool)` Werkzeug Wand/Raum: ersetzt die Typenliste in `#topt` (mod/baukasten.js, nicht in HOOKS vorbelegt: `C.HOOKS.wtBox=C.HOOKS.wtBox\|\|[]`) | HTML oder nichts |
| `raumDel` | `(raum)` in `del(id)` vor dem Löschen eines Raums (mod/raumfenster.js: Raum zwischen Wänden bleibt, nur Name weg; `C.del(id,true)` löscht wirklich; nicht in HOOKS vorbelegt) | `true` = erledigt, nicht löschen |
| `vorCommit` | `()` am Anfang von `commit()`, vor Speichern und Rückgängig-Stand (mod/raumfenster.js: Flügelzahl aus der Breite; nicht in HOOKS vorbelegt) | – |
| `hitPick` | `(event)` in `hitId(e)` vor `elementFromPoint` (mod/zargeklick.js: Durchklicken, kleine Elemente zuerst; nicht in HOOKS vorbelegt) | Id oder `undefined` = Kern entscheidet |
| `secSetup` | `(E, S)` in `elevSetup()` für den Schnitt S (mod/schnitt2.js: `E.tief` Sichttiefe, abgesetzter Schnitt `E.teile`/`E.Dp`/`E.knicke`; nicht in HOOKS vorbelegt) | – (ändert `E`) |
| `elevTeile` | eine Funktion (kein Array): `(E, run)` in `elevData()`, wenn `E.teile` gesetzt ist; `run(T)` rechnet ein gerades Teilstück (mod/schnitt2.js: zuschneiden und zusammensetzen) | `D` wie `elevData()` |
| `unterMaus` | `(liste, {cx,cy,p,vm})` in `C.unterMaus(clientX,clientY)`: Bauteile unter der Maus für Tab-Durchschalten (mod/tab5.js; nicht in HOOKS vorbelegt: `C.HOOKS.unterMaus=C.HOOKS.unterMaus\|\|[]`). Einträge `{id,name,umriss?()}` (umriss = SVG in Bildschirmkoordinaten, sonst werden die `[data-id]`-Formen nachgezeichnet) | – (Liste ändern: einfügen, umsortieren) |

Werkzeug: `C.TOOLS.push([id,'Name','Taste','<svg-pfad>']); C.toolsUI();` – Taste wird automatisch belegt.

## Leiste oben (Register, mod/oberflaeche.js)
Die Leiste oben baut sich selbst auf – neue Funktionen erscheinen ohne Änderung an mod/oberflaeche.js:
- **Werkzeuge** (`C.TOOLS`): Register über ein Feld am Eintrag, z.B. `const t=['raster','Achsraster','G','<path…>'];t.tab='Beschriften';t.group='Raster';C.TOOLS.push(t)`
  (oder als 5. Element `{tab,group}`). Ohne Angabe: bekannte Ids nach `C.RB.tools`, sonst nach Name (Mass/Text/Raster → Beschriften,
  Import/Punktwolke → Import, Export → Export, Schnitt/Ansicht → Ansicht, BCF/Team → Zusammenarbeit mit Externen), sonst «Zeichnen».
  Register: Zeichnen, Ändern, Beschriften, Import, Export, Zusammenarbeit mit Externen, Gelände (alte Namen «Einfügen»/«Ausgabe»/«Ansicht» werden umgedeutet; «Ansicht» → Beschriften, mod:aufr). Der Knopf trägt `class="tool" data-t="<id>"`.
- **Funktionseinträge über `HOOKS.pb`**: Gruppen, die keine Ansichten sind, wandern aus dem Projektbrowser in die Leiste (gleiches `data-pb`,
  Klick läuft wie bisher über `HOOKS.pbClick`). Einordnung: `C.RB.pb['k:v']=['Register','Gruppe']` (oder `'k:'` für alle), sonst Gruppentitel/Name.
  Links bleiben nur Pläne und Ansichten: Gruppen `gr sn fa d3 pl sit dt`, solche mit ziehbaren Einträgen (Ansicht fürs Blatt) und `C.RB.keep.add('id')`.
- **Export-Menü** `#expm`: jeder Knopf erscheint im Register Export › Export (mod:aufr: die Kopfzeile hat kein «Export ▾» mehr, `#expm` bleibt unsichtbar als Quelle). Ersatzknöpfe tragen `data-rbk="<Schlüssel>"`, z.B. `#rb [data-rbk="ex:svg"]`.
- Ort, Name und Titel einzelner Knöpfe: `ORT`/`LBL`/`TTL` in mod/oberflaeche.js, Schlüssel `t:<id>`, `pb:<k:v>`, `x:<Register>/<Name>` (RB.extra), `ex:<k>` (#expm); `ORT[k]=0` blendet aus (Weg bleibt über Befehl/Dialog).
- mod/register.js: «IFC importieren» mit Rückfrage Referenz/eigene Bauteile, Dialog «Listen» mit Reitern (`C.listenDialog`), Knopf «Beschriftung» je Ansicht/Blatt (`C.beschriftung`, `C.M.beschr`), angemeldeter Benutzer `C.benutzer` {name,kuerzel}, `C.einstellungen()`.
- Eigene Knöpfe ohne Werkzeug: `C.RB.extra.push(()=>({tab:'Ansicht',group:'Darstellung',icon:'<svg-pfad>',label:'Name',run(){…},on:()=>bool}))`.
- Rechtsklick im Projektbrowser: eigene Einträge mit `C.RB.ctx['k']=v=>({name,ren(neu){},dup(){},del(){},blatt:true})`.
- Rechte Spalte (`#side`): erscheint, wenn etwas gewählt ist, im Planblatt oder wenn `HOOKS.props` etwas liefert; sonst schmaler Streifen.
- Kopfzeile: Projektname (`pkGet().projekt`, Klick = Projektdaten), Speicherstand, Menü Datei (`C.RB.datei`: speichern, speichernUnter, neu, zuletzt).
- mod/bzspeicher.js (Christian 22.12.2026): offen im BAUZENTRO speichert es je Projekt von selbst (`CAD.bauzentro.stand`), zuerst im Browser (`bzcad-bz-<id>`, Merkzettel `bzcad-bz-m-<id>`), dann in BAUZENTRO; gibt den Text für `#pjst`. Vor einem Projektwechsel `await C.bzSpeicher.vorWechsel()`. Neue Felder im Modell gehen von selbst mit; reine Ansichtsfelder in `NUR_SICHT` eintragen, sonst gilt Anschauen als Änderung. Neue Ablagen in IndexedDB (Pläne, Bilder) in `anlagen()`/`anlagenSetzen()` ergänzen, sonst fehlen sie auf dem anderen PC.
- mod/zuletzt.js (Christian 25.12.2026: nach F5 dort bleiben, wo man war): merkt je Projekt im Browser Ansicht, Geschoss, Massstab, Ausschnitt, Kamera und geteilte Ansicht (`bzcad-sicht:<id>`, zuerst dieses Fenster, sonst das letzte). `mod/zeichnen3d.js` startet nur im 3D, wenn `C.zuletzt.ziel()` 3D sagt oder nichts gemerkt ist. Eingaben zählen erst, wenn die Oberfläche fertig ist. Neue Ansichten, die nicht in `EIGEN` stehen, öffnet ihr Eintrag links. Test 320.
- mod/verlaufpack.js (24.12.2026): Verlauf in Datei und Browser ohne Doppeltes: gleiche Teile einmal in `teile`, Einträge mit `st` statt `snap`. Lesen immer über `auspacken(d.verlauf,d.teile)`. Browser-Schlüssel je BAUZENTRO-Projekt `bzcad-verlauf-<id>`.
- mod/menue7.js (Christian 21.12.2026): Datei nur Neu, Öffnen, Speichern unter (showSaveFilePicker, sonst Dateiname in `C.frage`), Zuletzt geöffnet (Untermenü, Nummer + Name);
  Bürostandards/Bauteiltypen/Stifte/Einstellungen im Register Grundlagen › Büro; Gruppe «Listen» links (`data-pb="lst:<liste>"`, ziehbar aufs Blatt → `S.ltabs`);
  kein Knopf «Wählen» (Esc oder aktives Werkzeug nochmals anklicken; Tests: `p.waehlen()` aus tests/hilfe.cjs); ein Knopf «Geometer / DTM laden» (`C.menue7.route(file)`).
- Tests: `tests/hilfe.cjs` klickt bei `p.click/fill/selectOption…` zuerst das Register bzw. den Streifen, wenn das Ziel verdeckt ist (`C.rbReveal`).
  `p.locator(…).click()` tut das nicht.
Kameraansicht innen (mod/kamera.js, 22.12.2026): `C.M.kameras` (keine Bauteilart, gilt für alle Varianten), `C.kamera.an` = offene Kamera oder null. Sie bestimmt jedes Bild Blick und Ausschnitt (`stellen`, `rahmen`), Sonne (render.js liest Datum/Uhrzeit über `LI()`) und Belichtung; wer `C.cam` selbst bewegen will, ruft zuerst `C.kamera.zu()`. Felder stehen im Fenster «Visualisierung» (`felder()`/`eingabe()`). Test 177.

Feines Bild (mod/fein.js, 25.12.2026): zweite, schöne Stufe der Visualisierung. Viele Durchgänge mit wechselndem Licht (Sonne, Himmel, Fenster, zweimal zurückgeworfenes Licht) werden gemittelt. Am Bildschirm nur bei eingeschalteter Visualisierung und stillstehendem Blick (600 ms), das Zeichnen und das Arbeits-3D sind nicht betroffen. `C.fein.bild(cam,W,H,{ms,genug,n,fortschritt,halt,ab})` → Canvas; `C.fein.auftrag(cam,W,H)` nimmt die Szene sofort auf (eigene Hüllen, gleiche Netze) und rechnet mit `lauf(opt)` weiter, auch wenn das Modell schon wieder geändert wird; danach `frei()`. Materialien werden aus dem Modell abgeleitet (`fein()`), nur während eines Durchgangs getauscht und danach zurückgestellt: neue Materialien brauchen dort höchstens eine Rolle. Dielen folgen `C.verlege.vektor(raum)`, sonst der langen Raumseite. `C.fein.an=false` schaltet den Bildschirmteil ab (Tests, Messen).
Spiegelungen im feinen Bild (25.12.2026): je Durchgang eine der höchstens vier wichtigsten ebenen Flächen im Bild (Spiegel, Glas, Boden, Platten, glatte Fronten), Unschärfe nach Rauheit und Abstand. Rasenhalme und Blätter stehen nur, wo das Modell Rasen oder einen Baum hat. Langsamer Rechner unter 30 s Rechenzeit: nur echte Spiegel. Test 293.
Kanten (kanten(g) in mod/fein.js): Attribut fk = 1 + Abstand zur nächsten Aussenkante, der Shader rundet dort auf 3–4 mm. Bündig weiterlaufende Flächen und Innenecken bleiben frei. Wolken stehen nur im sichtbaren Himmel, nicht im Licht.

3D-Bild auf dem Planblatt (mod/bild3.js): Ansicht `vis:<id>` (Kamera `KA1` oder gespeicherter Standpunkt `SP1` aus `M.render.views`), Breite in mm in `vp.bb`. Jeder Export eines Blatts ruft zuerst `await C.bild3.vorExport([Blätter])` auf (false = abgebrochen, dann nichts ausgeben); wer einen neuen Exportweg baut, muss das auch tun. Der Schlüssel (`schluessel`) enthält Modell, Kamera, Sonne und Umgebung, nicht die Blätter: ein veraltetes Bild wird nie gedruckt. Bilder liegen nur im Arbeitsspeicher. Nicht verwechseln mit `b3:` (mod/blatt3d.js, 3D-Ausschnitt der Detailpläne).
Umgebung und Bilder (22.12.2026): `C.umwelt` (mod/umwelt3d.js, swissBUILDINGS3D + swissALTI3D + SWISSIMAGE im Umkreis 200 m, `deckt(poly)`, `hoehe([E,N])`), `C.vis` (mod/viz8.js, `aufnahme()` = Bild + Karte Wand/Öffnung/Dach/Nachbar, `durchgang(cam,W,H,art)`, `pruefen(blob,karte)` über mod/vizpruef.js), `C.fotoab` (mod/fotoab.js, eigenes Foto: EXIF, Ausgleichung an Hausecken, Montage). Google Maps/Street View nicht als Quelle nehmen (Nutzungsbedingungen 3.2.3).

Visualisierung/Foto (mod/render.js): `C.render.panel('viz'|'foto'|'sonne'|'')`, `C.render.sun()`, `C.render.savePic()`. Studie (mod/studie.js): `C.M.studie` (Volumen `{id,c,b,t,rot,h,gh,dach,dn}`), `C.studie.analyse(v)`.
Plan drehen (mod:aufr, mod/plankopf2.js): `C.planDrehen(grad)`, `C.planRot`; nur die Bildschirmansicht des Grundrisses, Nordpfeil und Würfel folgen.
Rückfrage ohne Browser-Dialog (prompt/confirm/alert sind im Artifact gesperrt): `C.frage({titel,text,wert,ok,abbr,gefahr})` → Promise (Text bzw. true/false, `null` = abgebrochen).
Claude-Werkzeug: `C.TOOLDEFS.push({name,description,inputSchema,execute(a){…;return C.ok?C.ok('…'):'…'}})`.
Export-Menü: Knopf in `#expm` einfügen.

## Tempo (mod:tempo, Christian 22.12.2026: «geht es extrem lang, bis ich zur nächsten Tür kann»)
- Beim Klick nur, was man sieht. Prüfungen, Mengen und Verlauf erst nach einer Pause (`C.tempo.ruhe(ms)` = so lange keine Maus/Taste), 3D erst beim Hinschauen.
- 3D: `refresh()` merkt nur vor; gebaut wird beim ersten Lesen von `C.model3`, `C.pick` oder `C.scene`. Diese Werte nie auf Vorrat lesen, sonst baut jede Tür das 3D neu. `C.tempo.n3` zählt die Aufbauten.
- Setzen und Anwählen in einem Zug: `C.commitSel(id)` statt `C.commit();C.select(id)` (sonst wird zweimal gezeichnet).
- Teures zwischenspeichern mit `C.tempo.geoKey()` (Geschosse, Wände, Räume samt Namen; ohne Öffnungen und Möbel). Türen und Fenster ändern den Umriss nie: `C.wallPieces(w,cb,{ganz:true})`.
- `C.gelP(t)`/`C.huelle.terrEx(t)`: Ringe aussen im Gegenuhrzeigersinn, Löcher im Uhrzeigersinn. Beim Zeichnen immer `fill-rule="evenodd"`, sonst deckt eine Terrasse rundum die Attika zu.
- Maus (Christian 25.12.2026 «die Maus stottert», «langsamer, als ich fahre»): Umfahren zeichnet nichts neu. Wer beim Bewegen etwas zeigen will, ruft im eigenen `HOOKS.move` selbst `C.renderPlan()`. Zoomen/Verschieben über `C.sichtNeu()` (Bild wandert per viewBox mit, sauber gezeichnet nach 90 ms Ruhe). Beim Zeichnen ersetzt `renderPlan()` nur die geänderten Stücke aus `HOOKS.planDraw` (Kommentare `<!--h12-->` im SVG); `HOOKS.planPost` läuft dann nicht. Vorschauen gehören darum nach `planDraw`, nie nach `planPost`.
- Anwählen: `C.select(id)` zeichnet einmal; beim Loslassen ohne Bewegung `C.losgelassen()` statt `C.refresh()` (zeichnet nur, wenn das Bild nicht mehr stimmt). Während des Anwählens ist `C.tempo.ruh.wahl` wahr: am Modell hat sich nichts geändert, Berechnungen nicht wiederholen.
- Der Zeiger im Plan ist ein echter Mauszeiger (CSS `cursor:url`), nie ausblenden und selber zeichnen: Selbst gezeichnetes läuft der Hand nach. Test 275. Aussehen fix (Christian 25.12.2026): durchgehende Linien, kleines Quadrat, am Fangpunkt orange, kein zweiter Zeiger. Zieht der Fang das Kreuz von der Maus weg (Klasse `bdxf`), wird das Quadrat gezeichnet und der Mauszeiger ist weg.
- Weit herausgezoomt blendet `mod/lesbar.js` am Bildschirm Texte und Masse aus (Christian 25.12.2026), gestuft nach `C.pv.s`; Planblatt, Druck und Export bleiben vollständig. Neue Massketten als eine Gruppe mit `data-ak` zeichnen, dann verschwinden sie als Ganzes. Test 277.
- Platzsuche für Texte (`mod/masszahl.js`): zuerst Kästen vergleichen, beim ersten Hindernis aufhören, `isPointInFill` nur in Flächen, deren Kasten den Punkt enthält. Am 25.12.2026 standen Schnitte sonst Sekunden still (Test 312).
- Was beim Anwählen Spalten auf- oder zuklappt, gehört in `HOOKS.vorWahl` (läuft vor dem Zeichnen), sonst wird der Plan zweimal gezeichnet.
- Test 313 misst jede Ansicht am grossen Testprojekt gegen eine feste Rechenaufgabe: Wer etwas ans Zeichnen hängt (`planPost`, `elevAfter`, `elevData` …), lässt ihn vor der Übergabe laufen.
- Test 197 zählt die Arbeit je Handgriff. Zeiten messen: `node tests/tempo-messen.cjs [Drosselung] [nur=Tür|Fenster]` am Testprojekt `tests/tempo-modell.cjs`.

## Regeln
- Deutsch (Schweiz), «ss», Schweizer Normen (SIA, BauG/BauV AG, VKF). Bedienung ohne Schulung verständlich.
- Kern nur ändern, wo ein Haken nicht reicht; dann klein und mit Kommentar `// mod:<name>`.
- Tests: `tests/NN-name.cjs` mit `tests/hilfe.cjs`, alle: `sh tests/alle.sh`.
Geometerplan/grosse Unterlagen (mod/unterlage3.js): `C.ul3` – `laden(file,base)` (DXF in Stücken, LV95 lagerichtig über `C.geo`), `avKat(layer)` (GEOBAU-DXF 01ttg → Art),
`ausrichten(winkelLinie,winkelZiel)` (Unterlagen/Umgebung drehen, `M.gel.rot`), `fitAnwenden(u,a1,b1,a2,b2)`, `baulPruef()` (`M.baul` Baulinien/Abstandslinien), `ausBild` (Wanderkennung im Worker),
`gesamtBox()`/`zMin()` (Zoom-Grenzen; `C.allesZeigen` nimmt sichtbare Unterlagen mit). Unterlage mit `u.g3` = Geometerplan (Daten kompakt in IndexedDB `bzcad-unterlage3`, Bild in Bildschirmauflösung).
Aussenketten (Kern autoDims, mod/masse3.js): Lage immer ab der Fassade des Geschosses, auch über Terrasse und Dachrand. `massAbst()` liefert die Abstände in mm auf dem Papier (Bürostandard `bzcad-buero`: `massWand` 15, `massLinie` 10), `kettenLage(lv,key,k)` den Abstand einer Kette (von Hand gezogen: `M.kettenLage['OG|a:s:0']`), `ketteSvg()` zeichnet sie. `C.masse3.frei()` sucht dem Terrassenstempel einen Platz ohne Masszahl.

Masszahlen (mod/masszahl.js): letzte Nachbearbeitung im Grundriss (`planPost`) und in Schnitt/Fassade (`elevAfter`). Texte mit `data-mz` (halbe Länge ihres Feldes in Bildpunkten, setzt `dimSeg`) rutschen der Masslinie entlang von Linien und Texten weg, sonst Seitenwechsel oder weisser Hof (`data-mzhof`). Türgrössen am Türblatt rücken als Ganzes, Kotenspalten waagrecht. Neue Masszahl: über `dimSeg` zeichnen, dann weicht sie von selbst aus.
Raumstempel (mod/ug6.js `stempelFrei`): Name, Tabelle und Flächen rücken als ein Block, mit denselben Hindernissen wie die Masszahlen (`C.masszahl.hindernisse`), 1 mm Luft auf dem Papier. Läuft vor den Innenmassen, die danach um den Stempel herum liegen. Übrige Texte mit Zahlen (Fensterkoten, Kamin, First) bleiben am Bauteil und bekommen auf einer Linie den Hof. `sheetMarkup` zeichnet immer in der Auflösung des Planblatts (`LK`), damit PDF und SVG nicht vom Zoom abhängen.
Verbindungslinie (mod/fahne.js): Passt der Stempel nicht in den Raum, setzt ihn `stempelFrei` neben das Haus (`C.fahne.aussen`, nur wenn die Schrift am Bildschirm nicht grösser ist als auf dem Papier); eine Zahl, die nicht in ihr Feld passt, setzt `ordnen` daneben. Beides mit Linie (`data-fahne`). Von Hand gezogen: `r.stpl=[dx,dy]` in Metern ab Raummitte, `M.zahl['Geschoss|Kette|Feld']=[dx,dy]` ab Mitte des Feldes; Rechtsklick «Lage automatisch» löscht den Eintrag. Kein Änderungsvermerk im Plan-Freeze (`sj` in mod/freeze.js lässt `stpl` weg).

Innenmasse (mod/innenmass.js): `C.innenmass` – `layout(lv)` rechnet die automatischen Innenketten und Winkel (`{art,keys,seg,a,b,u}` in Metern, nichts gespeichert, Zwischenspeicher nach Modell+Massstab),
`zurueck(lv)`, `alleWeg(lv)`. Regel (Christian 24.12.2026): je Wand eine Masslinie auf die Eckpunkte. `fluchten` fasst Wände auf derselben Linie zusammen; ihre Kette trägt die Raumecken beider Seiten, bis 1:50 auch die Türen und an der Fassade die Wandstärke. Stehen alle Punkte schon in einer parallelen Kette, entfällt sie; 1:100 jedes Raummass nur einmal; Vorwände nur, wenn sonst etwas unbestimmt bliebe. Gelöschte stehen als Schlüssel in `M.innenAus` (`m:Wand` Kette, `o:Öffnung`, `w:Wand:Wand` Winkel); gezogene werden `M.dims`/`M.angs` mit `ia:[Schlüssel]`.
Genug vermasst (mod/bestimmt.js, Christian 24.12.2026: «wenn mit der Vermassung alles gezeichnet werden und gebaut werden kann»): jedes Mass ist eine Gleichung für Winkel, Wandseiten, freie Wandenden und Leibungen; `C.innenmass.pruefung(lv)` nennt, was nicht folgt. `ergaenzen` (bis 1:50) fügt dafür die wenigsten Zahlen an (`q:Wand` = kurzes Mass quer oder längs). Aussenketten geben ihre Masspunkte als letzten Wert an `ketteSvg` mit. Nicht geprüft: Stützen, Treppen, Bogenwände. Test 221. Übernommene Masse (`ia`) verlieren einen Punkt, an dem keine Wand und kein Raum mehr steht (`loseEnden`), selbst gesetzte nie. Raumstempel: Hindernisse als konvexer Umriss (`C.masszahl.huelle`), Verbindungslinie nie durch andere Räume (mod/fahne.js).
Gesetzte Ketten sind assoziativ: `d._r` je Punkt (`{o,q}` Öffnungskante, `{x}` Schnitt zweier Wandfluchten, `{l}` eine Flucht), nachgeführt in `vorCommit`.

Reihenmöbel (mod:reihe): Küche und Einbauschrank an beiden Enden ziehen (`[data-rh]`), eintippen (`C.reihe.tippen`), Enden an der Wand in `s.wb.e={a,b}` (Bindung aus mod/schieben6.js). Schränke unter dem geraden Lauf: `s.ut={t,ob}`, Höhen aus `C.stairUK` (gleiche Untersicht in Plan, Schnitt und 3D). Bis an die Treppe, abgestuft mit Blende (`koerper` mit `bl`); hinter dem Laufende bis UK Rohdecke. Podest und Wendelung noch nicht. Die Küche zeichnet nur mod/bad3.js (`kDraw`); mod/symbole2.js lädt später und darf `kueche` nicht überschreiben. Tests 193, 130, 146, 158.
Wandkontakt (mod:wandfix): vor dem Speichern bleibt die Wandseite von Treppe, Apparaten und Bibliotheksteilen beim Breiter-/Tieferwerden fix; kein Platz = altes Mass und Meldung. Test 195.

Umgebung und Lift (mod:aussen): Tabelle `AU` in `mod/aussen.js`, ein Eintrag je Objekt (`dr` Grundriss, `ko` Körper). Fassade, Schnitt und 3D lesen dieselben Körper (`C.aussen.koerper(e)`: Prisma `p,z0,z1`, Krone `k`, Kegel `s`; `m` = geschnittenes Material, `ug` = unter Terrain, `nur3` = nur 3D, `ueber` = nicht im Schnitt). Flags: `lin` Länge ziehen, `fl` übers Eck, `rh` Stück je Reihe, `h` Höhe [Vorgabe, min, max], `bau` = in der Situation rot, wenn neu. Aussen steht alles auf dem Terrain (`boden(e)`), auf dem Haus auf dem Geschossboden. Lift: `spanne(e)` = Geschosse von/bis, Deckenöffnung über `H.holes`. Test 201.

Lift nach Hersteller (mod:lift): Tabelle `MOD` in `mod/lift.js`, ein Eintrag je Modell und Nutzlast, nur belegte Masse (Quellen im Projektordner `cad/hersteller/lift/liftmasse.md`). Felder am Lift: `lm` Modell, `zw` zwei Zugänge, `tb` Türbreite, `gr` Grube, `sk` Schachtkopf, `rk` reduziert. Die Grube wird in `elevPost` nach allen anderen aus Bodenplatte, Riegel und Bodenaufbau gestanzt. `stdmfh`/`stdefh` (Feld `std`) = Bürostandard, `SYM.lift.neu` setzt ihn beim neuen Lift nach `M.pruef.typ`. Test 203.

Lift und Schacht als ein Bauteil (mod:liftschacht): Feld `sch:1` am Lift. Schachtwände sind gewöhnliche Wände mit `w.li={h,s}` (Seite 0 Türe, 1 rechts, 2 hinten, 3 links), Türöffnungen mit `o.li`; `H.vorCommit` gleicht sie bei jeder Änderung ab. `C.liftschacht.dicke(e,k)` = Wandstärke je Seite im Geschoss k, auch für Grube und Überfahrt (`C.lift.kopf`, Schichten `ly` aus dem Dachtyp). `C.lift.mengen(e)` rechnet Grube und Überfahrt für Mengen und Materialliste aus denselben Massen.

Einrichtung, Deko, Technik, Personen, Baustelle (mod:einrichtung): weitere Einträge für die Tabelle aus `mod/aussen.js`, angemeldet mit `C.aussen.dazu({schlüssel: Eintrag})`. Zusätzliche Flags: `innen` (Geschossboden, nicht in Situation/Fassade/Schnitt, `sch` = doch), `auf` (steht auf der `platte` des Möbels darunter, `e.hz` übersteuert), `nosit`, `sw` (nie rot im Umbau), `fb` (feste Farbe), `rr` (Radius `e.r`), `rb` (Mass je Stück `e.rb`), `ic` (eigenes Listenbild). Körper `r:[x,y,[[Radius,Höhe]…]]` = Drehkörper. Baustelle: `KATALOG` ist eine Kopie von `STARTKATALOG` in faag-automate `src/lib/bauinstallation.ts`; ändert er dort, hier nachführen. Test 202.

Werkplan 1:50 (mod:legende, mod:werk50; Vergleich mit den Ausführungsplänen 597/617, 24.12.2026): `mod/legende.js` erkennt den Werkplan (`C.legende.istWerk(S)`) und schaltet Legende, Abkürzungen, Standardtexte und Türliste von selbst zu; von Hand gesetzte Häkchen gehen vor. Bürotexte in `localStorage` `bzcad-buero` (`stdtext`, `akustik`). `mod/werk50.js`: Türnummern `tuerNr`, Kette «fertiges Licht», Fassadenpfeile, Türliste, Koten in Schnitt und Fassade, Erdbebenwand `w.erdb`, Planverweise. Neue Blattart anmelden: Eintrag in `C.werk50.VERW`, dann steht «siehe Plan Nr. …» im Raumstempel. Öffnungsmasse im Modell = Rohmass; fertiger Sturz = `C.d50.lapOf(x)` tiefer. Tests 240, 241.

Dachaufsicht (mod:dachaufsicht): Zeichenebene `'~DA'` über dem obersten Geschoss, solange es ein Dach gibt. `C.M.cur==='~DA'`, `C.lvOf('~DA')` kennt sie, `C.M.levels` nicht; was dort gezeichnet wird, trägt `lv:'~DA'`. Zeichnen über `planDraw`, Geometrie (Dachflächen, Aufbauten, Terrassen) `C.dachaufsicht.geo()`. Haken `lvX`, `extX`, `toolLv` im Kern. Blatt 1:50 mit Tabelle: `C.dachaufsicht.blatt()` (Knopf «Planblatt»).

Detailpläne (mod:detailplan): Links «Pläne» › «+ Treppen 1:20», «+ Decken 1:100», «+ Küchen und Schränke 1:20». Einträge in `M.dp` (`t` = t/d/k/s, `el`, `txt` = Angaben von Hand), Blatt mit `S.dp`; Ansichten `dp:<id>.<G|1|2|A…>` und `dk:<Geschoss>`. Alles aus dem Modell gerechnet (`deckGeo`, `laeufe`, `angaben`), Unbekanntes steht rot «offen». `glatt`/`terrF` räumen Zipfel und Dämmstreifen aus dem Deckenumriss. Test 242.
- mod/sonnenschutz.js (Christian 25.12.2026): Sonnenschutz am Fenster (`o.sk` = raff, roll, zip mit Kasten; schieb, falt ohne) und in der Bibliothek (Markise, Sonnensegel, Lamellendach). `C.sonne.kasten(o)` gibt die Nische in der Dämmung (oder `sicht` = vor der Fassade), vorne eine fassadenbündige Blechblende, `rest` = Dämmung hinter dem Kasten. Steht dahinter Beton mit weniger als 6 cm Dämmung (Bürodetails 597, 617), meldet es die Prüfung; Bürovorgabe A; `M.sonnk` (Projekt) und `o.skv` (Fenster) = 'A' Rahmen hinter dem Kasten oder 'B' Kasten vor dem Beton. Überdeckung Dämmung/Rahmen zentral `C.lapO(o)` = Rahmenbreite minus sichtbarer Rahmen (2 cm, `o.frei`), `C.sonne.hoehe(o)` die Kastenhöhe aus der Herstellertabelle (`o.skh` mit `o.skm` = von Hand). Die Stellung steht in `M.sonnst` ({alle, je:{id}, lam, farbe}) und wirkt nur im 3D: `C.sonne.setzen(ids|null, 0…1)`, danach `C.sonne.neu3()` (baut nur den Sonnenschutz neu). Pläne zeichnen immer Stellung 0. Test 280.
- mod/formen3.js (Christian 25.12.2026): 3D-Formen der Möbel (`FORM`) und Badapparate (`BADF`), lokal x rechts, y weg von der Wand, z ab OK fertig Boden, Aussenmass = `symSize`. `C.formen3.hat(e)`: diese Elemente überspringen zeichnen2d.js und aussen.js im 3D. Bad liest nur `C.ausst` (Lage, Höhen, Ausstattung); WC-Umriss für Ansicht und 3D gemeinsam in `C.wcForm` (Massskizze). Farbe `e.mfa={P,B}` (Platte/Front, Bezug), nur gespeichert, wenn sie von der Vorgabe abweicht. Formen je Grösse zwischengespeichert, Netze je Material zusammengefasst. Produkte mit eigenem Herstellerkörper (`P.cad`) behalten ihn. Test 281.
- mod/leibung.js (Christian 25.12.2026, Probeausdruck 911): Leibungsdämmung an Aussentür, Haustür und Garagentor. `C.leibO(o)` rechnet (Tor 6 cm nach 597-010 und 597-37Z D71, Aussentür 10 cm wie 597-010, Christian 25.12.2026; eigener Wert `o.leibd`), `C.lapO(o)` gibt die Dicke, `C.tuerR(o)` die Rahmenbreite (Dicke + 2 cm sichtbar), `C.tuerLicht(o)` den Durchgang zwischen den Rahmen (Prüfung mind. 0.80 m, SIA 500 Ziff. 3.3). Durchgangsmass (Christian 25.12.2026: «Das Mass, welches wir die Aussentüre definieren, sollte das Durchgangsmass sein»): `o.w/o.h` bleiben immer Rohmass, nur Eingabe und Beschriftung rechnen um: `C.tuerRoh(w,T,x)` Vorlage/Eingabe → roh, `C.tuerZu(o)` Zuschlag, `C.tuerMass(o,'w'|'h')` Durchgang, `C.tuerZeile`/`C.tuerLD` Text im Plan. `o.dg=1` = Durchgang eingegeben, er bleibt beim Ändern der Dämmung. Garagentor: Höhe ist fertig (mind. 2.125), Breite roh. Bestehende Türen ändern nur über «Beheben»; `C.tuerPlatz` sucht, was Platz hat (Anschlag, Querwand, 90° öffnen), sonst Meldung «zu breit» mit 4 cm Dämmung oder anderem Anschlag, wenn das mehr bringt. `wallPieces(…,{lap:true})` liefert dafür Streifen vor dem Mauerwerk mit `m.lb=[Tiefe Rahmen, Aussenseite Kern, Öffnung]`: wer dort Schichten nach Index zeichnet, muss `m.lb` beachten. Rohmass bleibt. Im Schnitt läuft die Aussendämmung schräg bis unter die Fensterbank (elevPost, zuletzt). Test 296. `C.tuerB(o)` = Lage des Bandes neben der rohen Leibung: Anschlag und Öffnungswinkel (index.html, masse2, tuer5, kontext3) zählen ab dort. «Beheben» nimmt 1.20 m, sonst das grösste Mass, das Platz hat und keine neue Meldung bringt.
- Öffnungszeichen im Grundriss (mod:zeichen in index.html, Christian 25.12.2026, Vorbild 597 AP 13Z und 841 BP 002): `C.kippAn(o,f,nf,oa)` sagt, welcher Flügel kippt (eine Regel für Grundriss, Fassade, Fensterplan), `C.kippSym` zeichnet den gestrichelten Kippwinkel 25 cm in den Raum (bis 1:50), `C.griffSym` den Türgriff beidseitig am Blatt (bis 1:100). Wer eine Tür mit eigenem Blatt zeichnet, ruft `C.griffSym` auf. Test 309.
