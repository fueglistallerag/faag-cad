// Lädt alle Erweiterungen. Jede Erweiterung ist eine eigene Datei in mod/ und trägt sich hier mit einer Zeile ein.
// (Statische Importe, damit sie vor CAD.start() fertig sind.)
import './kuerzel.js';// mod:kuerzel Revit-Kürzel (zuerst geladen: Tasten vor allen anderen Haken), Kontextleiste links
import './zeichnen2d.js';
import './erkennung.js';
import './unterlage.js';
import './ki.js';
import './render.js';
import './austausch.js';
import './pruefung.js';
import './team.js';
import './vorhang.js';
import './planausgabe.js';
import './gelaende.js';
import './details.js';
import './waende.js';
import './fang.js';
import './bauteile.js';
import './treppedach.js';
import './ansichten.js';
import './bedienung.js';
import './waende2.js';
import './schnitt50.js';
import './huelle.js';
import './plankopf.js';
import './kontext.js';
import './inline.js';
import './symbole.js';
import './raster.js';
import './importe.js';
import './freiform.js';
import './oberflaeche.js';
import './fenstermenu.js';
import './vergleich.js';
import './dtm.js';
import './einbau.js';
import './bearbeiten.js';
import './aufschlag.js';
import './praezis.js';
import './brandschutz2.js';
import './mengen.js';
import './import2.js';
import './nachweise.js';
import './logo.js';
import './sanitas.js';
import './detail50.js';
import './georef.js';
import './sennhof.js';
import './typen.js';
import './fenstertueren.js';
import './listen.js';
import './plankopf2.js';
import './faag-logo.js';
import './plankopf3.js';
import './koten.js';
import './freeze.js';
import './hintergrund.js';
import './geometer.js';
import './dwgimport.js';
import './suchfeld.js';
import './varvergleich.js';
import './biblio.js';
import './formate3d.js';
import './treppe.js';
import './fehler.js';
import './artif.js';
import './planblatt.js';
import './btypen.js';
import './register.js';// mod:register Register aufräumen (Import/Export, Listen, Beschriftung, IFC importieren)
import './leiste.js';
import './status.js';
import './zeichnen3d.js';// mod:zeichnen3d Zeichnen direkt im 3D
import './ar.js';// mod:ar Haus in AR zeigen (Tisch, vor Ort 1:1)
import './studie.js';// mod:studie Machbarkeitsstudie im Lageplan-3D, Visualisierung per Prompt
import './waendezu.js';// mod:waendezu Wände immer geschlossen (Ecken jeder Winkel, T, Kreuz, mehrere Wände, doppelte Dämmung)
import './bedienung2.js';// mod:bedienung2 Zeichnen und Bearbeiten wie Revit/Archicad (Auswahlfenster, Länge|Winkel, Bezugslinie, Hilfsmasse, Messen, Fang beim Verschieben, fixe Masse)
import './baukasten.js';// mod:baukasten Wand-Baukasten (Wand/Raum), Festverglasung ohne Pfosten
import './treppe2.js';// mod:treppe2 Treppe ändern, Treppenloch automatisch, Unterzug Auflager zu Auflager
import './plausi.js';// mod:plausi Plausibilität (Tor/Tür/Fenster über Terrain, Absturzsicherung, Treppe ins Leere)
import './dach3d.js';// mod:dach3d Dach im 3D, Dachgeschoss automatisch, Wandanschluss Flachdach
import './schienen.js';// mod:schienen Vorhangschienen am Fenster (Rechtsklick, Schnellfeld, Grundriss, 3D, Mengen)
import './unterlage2.js';// mod:unterlage2 Unterlage einfacher: gesperrt, erkannt, Rechtsklick-Korrekturen, Raumnamen aus dem PDF
import './fugen.js';// mod:fugen Fugenplan Unterlagsboden je Geschoss (SIA 251), Aussparungen Dusche/Wanne
import './tuerbelag.js';// mod:tuerbelag Bodenbelag in Türöffnungen und Fenstertüren, Wechsel unter dem Türblatt
import './spitz.js';// mod:spitz spitze Wandecken ohne Überstand der Linien (Messung C.spitz.ueberstand)
import './raumfenster.js';// mod:raumfenster Raum bleibt beim Löschen des Namens, Flügel aus Breite, 3D-Hilfetext/AR-Link, Texte in der Leiste
import './umgebung.js';// mod:umgebung Umgebung aus der Adresse: Nachbarparzellen, -gebäude (Situation, 3D), Strassen, Gelände swissALTI3D, Gebäude ins Baufeld
import './zoomhoehe.js';// mod:zoomhoehe Alles zeigen (Pos1, Rad 2×, Knopf «Alles»), Höhenlinien ohne Gebäude (Clip, TIN ohne Gebäudepunkte, Import-Filter)
import './buerostd.js';// mod:buerostd Bürostandards (Typen, Bürodaten, Plankopfvorlage) zentral im BAUZENTRO je Büro, an jedem PC gleich
import './bzspeicher.js';// mod:bzspeicher Zeichnung je Projekt in BAUZENTRO speichern, frühere Stände, zwei Stände nie still überschreiben (vor bzserver)
import './bzserver.js';// mod:bzserver im BAUZENTRO unter /cad: KI-Bild, Plan-Erkennung über BAUZENTRO, Projektdaten und Benutzer aus der Anmeldung
import './treppe3.js';// mod:treppe3 Vorschau am Fadenkreuz (Treppe, Stütze), Treppe in die Raumecke, Drehen mit Drehpunkt/Bezug/Ziel, An Wand ausrichten, Treppenloch = Umriss des Laufs
import './masse2.js';// mod:masse2 Hilfsmasse Rohbau/Achse/aussen, Öffnungen in der Wand halten, gesperrte Masse, Plan-Mass treibt Wand, Tür an schräger Wand, Fang Geschoss darunter, warm/kalt-Dämmung, Hebeschiebefenster
import './eingabe.js';// mod:eingabe Zahlen nie als Kürzel, Einheit m/cm, mm-genau, Winkel messen, Menüs als Liste, Befehlszeile ehrlich
import './unterlage3.js';// mod:unterlage3 Geometerplan als Basis (LV95 lagerichtig, AV-Layer), grosse Unterlagen ohne Hänger, Zoom/Alles zeigen mit Unterlagen, an Linie ausrichten, 2-Punkt-Einpassen, Baulinie, Start-Hinweis
import './moebel.js';// mod:moebel Möbel (Sofa, Ecksofa, Tisch, Stuhl, TV, Sideboard), Küche aus Modulen, Symbolsuche, Fensterliste ohne Doppel, Phase neuer Elemente
import './zargeklick.js';// mod:zargeklick Normzarge bis 1:50 (Falz Aufschlagseite), Zarge im 1:20 mit Typ, Durchklicken (Klick/Tab), Terrassenname/Loggia/Balkon, NÜ-Griff, Terrasse an der Kante ziehen
import './gelaender.js';// mod:gelaender Geländer als Bauteil (nie automatisch, SIA 358), Dachrand nur an freien Kanten, Terrasse ohne Abtreppung, Sektionaltor, Stütze/Kragplatte 3D
import './geldlg.js';// mod:geldlg Geländer-Baukasten: Auswahl rechts, eigenes Muster zeichnen, Bürotypen, Prüfung SIA 358/BFU, Mengen
import './schnitt2.js';// mod:schnitt2 Schnitt wie Werkplan: Verdeckung, Sichttiefe, Schnittlinie mit Griffen/Knick/Blickrichtung, Decke durchgehend, Decke/Dach/Unterzug anwählbar, keine doppelte Decke, Wand über Wand bündig
import './dach4.js';// mod:dach4 Dach bearbeitbar: Umriss = Aussenkante (auch schräg), Vorsprung alle/je Kante, Griffe, Optionen in der Kontextleiste
import './masse3.js';// mod:masse3 Massketten an schrägen Fassaden, ausserhalb von Terrasse/Vordach, Gesamtkette x/y
import './raumname.js';// mod:raumname Raumname aus dem Inhalt (Dusche, Bad, WC, Zimmer, Wohnen/Essen/Küche …), WC in die Wand schieben
import './aussenmass.js';// mod:aussenmass Masse antippen treibt die Wand: Massketten (Gesamt/Teil), Aussenmass der Wand, feste Seite mit Pin (F)
import './kimass.js';// mod:kimass Wandmasse aus einem Satz, Prüfung jeder KI-Änderung
import './parzelle.js';// mod:parzelle Projektstart über die Parzelle (BAUZENTRO/Projektdaten → geo.admin.ch), Geometer-Höhen ins Gelände, Deckung prüfen
import './fang2.js';
import './wandbau2.js';// mod:wandbau2 Putz unabhängig, Haarlinien ohne Überstand/Keile, Öffnung schneidet auch darüberliegende Wände
import './phasen2.js';// mod:phasen2 Phasen: Abbruch macht nicht alles neu, Farben nur im Umbau, Vorlagen mit Symbol, Geschoss darunter/darüber in der Geschossliste
import './bestand7.js';// mod:bestand7 Neubau ohne Rot, «Bestand abschliessen», danach Neu/Abbruch von selbst, Phase als Knöpfe im Kopf
import './kontext3.js';// mod:kontext3 Minileiste am Element (MV CO RO MM OF AR TR SL AL), kurzes Rechtsklick-Menü, Verschieben mit Abstand, Türwinkel-Griff, Blockrahmen Aussentür, Masse weichen Beschriftungen aus
import './terrasse3.js';// mod:terrasse3 Brüstung bis Fassade, NÜ gestrichelt, Entwässerung Einlauf/Speier/NÜ (Rechtsklick), Gefällepfeil mit Griffen, Loggia/Terrasse, «AK Dach» frei
import './bad3.js';// mod:bad3 Vorwand im Bad (Rechtsklick auf die Wand, Tiefe im Plan, Apparate rücken mit), Apparate an der Wandflucht, Küche: Hochschrank sichtbar, Module ziehen, Masskette quer, Winkelfang für Linie/Decke/Treppe
import './symbole3.js';// mod:symbole3 Symbolliste links (auch Tauschen), Prüfung abhaken bleibt weg, Möbel fein/gestrichelt, Möbel an Wand, Nachbargeschoss als Unterlage
import './velo3.js';// mod:velo3 Veloabstellplatz mit Typwahl (Rack 90°/doppelseitig/45°, Etage, Karussell, Haken, E-Boxen), Reihe per Ziehen, Anzahl im Nachweis; Zeichenraster nach Massstab
import './version.js';// Stand unten in der Statusleiste
import './ausschnitt.js';// mod:ausschnitt Geometerplan: Projekt auf die Parzelle (geo.admin.ch oder Nummer im Plan), Ausschnitt Parzelle + 50 m mit Griffen, Rest ausgeblendet
import './bauzone.js';// mod:bauzone Zone der Parzelle aus der Nutzungsplanung AG (geodienste.ch) → BNO je Gemeinde (Villmergen neu), Grenzabstandslinie, Gewässerraum/Uferschutz, Hochwasserzone
import './fassade4.js';// mod:fassade4 Fassade nur sichtbare Aussenhülle (Verdeckung, Innenwände/Treppen weg), Alles zeigen nur Sichtbares
import './grundlagen.js';// mod:grundlagen Register Grundlagen: Geschosshöhen, Koten OK FB, Decke je Geschoss, Bodenplatte, Fundation; Bürostandards; Tür-/Fensterliste unter Import/Export
import './buerotypen.js';// mod:buerotypen 22 Bürotypen aus 617/597 (Steildach PV, Flachdach, Terrasse, Balkon, Aussenwände, Bodenplatten), Schraffur nach Bürolegende
import './decken.js';// mod:decken Geschossdecken wie Ingenieurplan: Statusleiste «Decken», Felder mit Stärke (eintippen), Begrenzung von Hand, Feld teilen, Schnitt je Feld
import './handauto.js';// mod:handauto automatische Bauteile von Hand: Brüstungshöhe der Terrasse per Griff im Schnitt/in der Fassade, Rechtsklick zurück auf automatisch
import './luftbild.js';// mod:luftbild Luftbild swisstopo (SWISSIMAGE) unter Situation/Grundriss, Knopf in der Statusleiste; Bäume der Umgebung (BAFU Lebensraumkarte) im 3D und in der Situation
import './umwelt3d.js';// mod:umwelt3d Nachbarhäuser mit echter Dachform (swissBUILDINGS3D-Kacheln), Gelände 200 m mit Luftbild
import './viz8.js';// mod:viz8 ein Fenster «Visualisierung»: Exakt (Modell) / Stimmungsbild (KI), Vergleich KI-Bild ↔ Modell
import './fotoab.js';// mod:fotoab eigenes Foto: an Hausecken ausrichten, nur unser Haus einsetzen
import './raum5.js';// mod:raum5 Raumflächen genau aus den Wänden (auch schräg, T-Stösse, Lücke < 5 cm), ein Raum je Feld, Namen bleiben, verrissene Räume beim Laden bereinigt
import './tuer5.js';// mod:tuer5 Türaufschlag 5 cm vor der Wand, Blatt und Bogen gleicher Winkel, Griff gross; Attikabrüstung geschlossen
import './tab5.js';// mod:tab5 Tab wie Revit: Wandkette, Durchschalten übereinanderliegender Bauteile (C.unterMaus, HOOKS.unterMaus), Tab nicht mehr 3D
import './projektnord.js';// mod:projektnord Situation echt nach Norden; Rechtsklick Wand/Grenze «Als Projektnorden»: Modell, Parzelle, Unterlagen drehen gemeinsam, LV95 bleibt
import './fensterplan.js';// mod:fensterplan Fensterplan automatisch: Ansicht je Typ, nur Fenster im 3D je Geschoss, Fensterliste nach Typ, fertiges Planblatt
import './blattedit.js';// mod:blattedit Detailpläne 1:20 direkt auf dem Blatt bearbeiten: Teil anklicken, ziehen, ändern, löschen, Text/Linie/Mass ergänzen; das Modell zieht mit (Christian 25.12.2026)
import './detail20.js';// mod:detail20 Detaillierung 1:20: Verputz, Fensterrahmen und Flügel, Türzarge, Sockelleiste
import './blatt3d.js';// mod:blatt3d 3D-Ausschnitt auf den Detailplänen 1:20: Raum ohne Decke und vordere Wände, auf dem Blatt drehbar, folgt dem Modell, scharf im PDF
import './nasszelle.js';// mod:nasszelle Nasszellenpläne 1:20 aus dem Grundriss: je Bad/DU/WC ein Blatt mit Grundriss, Wandansichten, Massen, Apparateliste; Ergänzungen von Hand bleiben (Christian 24.12.2026)
import './vorwandstd.js';// mod:vorwandstd Vorwand 15 cm steht beim Setzen von WC/Lavabo von selbst dahinter, «Ohne Vorwand» per Rechtsklick, Hinweis mit «Beheben» in bestehenden Bädern (Christian 24.12.2026)
import './nassaus.js';import './badplatz.js';import './apmass.js';/* mod:apmass Masslinien am gewählten Apparat, WC rastet bei 45 cm (Christian 26.12.2026) *//* mod:badplatz Meldung mit Mass, wenn im Bad der Platz nicht reicht (Christian 26.12.2026) */import './nische.js';import './garnitur.js';/* mod:garnitur Handtuchstange, Papierhalter usw. im Grundriss anwählen und verschieben *//* mod:nische Nischen in Dusche und Bad, versenkter Spiegelschrank (Christian 25.12.2026) */// mod:nassaus Ausstattung der Nasszelle als Objekte am Apparat: Armatur, Unterbau, Spiegelschrank, Betätigungsplatte, Papierhalter in Grundriss, Ansicht, 3D und Liste (Christian 24.12.2026)
import './schieben6.js';// mod:schieben6 Verschieben mit Basis-/Zielpunkt und Fang (Anschlüsse bleiben, nur Geschoss), Pfeiltasten 0.5/10 cm, Drehen-Knopf, Apparate an der Wand, DU/WC, Prüfung Absatz/Wand in Fenster
import './rechtwinklig.js';// mod:rechtwinklig fast rechtwinklige Wand melden, «Beheben» richtet sie aus, Aussenmasse bleiben (Christian 26.12.2026)
import './gefaelle6.js';// mod:gefaelle6 Gefälle echt (Koten, Gefällefelder, Schnitt/3D), Fahrzeuge und Parkfelder (VSS 40 291), Einbauschrank aufziehen
import './autos.js';// mod:autos aktuelle Automodelle (Tesla, Audi, Mercedes, BYD, Kia): Draufsicht, Situation, Ansicht/Schnitt, 3D aus einer Form
import './ruhelage.js';// mod:ruhelage Masszahlen und Raumstempel bleiben beim Zoomen am Ort (Christian 25.12.2026)
import './ug6.js';// mod:ug6 leeres UG mit EG als Unterlage und «Wände übernehmen» (Beton), Raumstempel frei, Loggia SIA 358 (Brüstung/Glas/Staketen), keine Doppelketten, linke Spalte breiter
import './trennung.js';// mod:trennung Dämmung läuft an der Hausecke durch die Aussenwand (Loggia, kalte Räume), Christian 25.12.2026
import './rinne.js';// mod:rinne Rinne vor Fenstertüren auf Terrassen (Christian 25.12.2026, Merkblatt GH FD 1/11)
import './balkon.js';// mod:balkon Brüstung einer Loggia nach aussen ziehen = Balkon (Boden, Decke, Seiten gehen mit), Fang an Hausecken, Hinweis Statik
import './loggia.js';// mod:loggia offene Nische im Geschoss = Raum «Loggia» (wenn gedeckt), Lücke in der Raumkante melden, Christian 26.12.2026
import './beschr7.js';// mod:beschr7 Beschriftungen über Belägen, Kote = OK Belag, Garage automatisch
import './pruef7.js';// mod:pruef7 Prüfliste ohne Flut (gleiche Ursache = eine Meldung), Fugenplan genau, Türanschlag schräg, Wolke um alles Geänderte
import './blatt7.js';// mod:blatt7 Nachweisblätter sauber: nur Gebäude und Flächen, festes Raster, Baugespann Untergrund (Wiese/Belag/Dach)
import './menue7.js';// mod:menue7 Datei-Menü Neu/Öffnen/Speichern unter/Zuletzt, Büro-Knöpfe im Register Grundlagen, Listen links (aufs Blatt ziehen), kein «Wählen», ein Knopf «Geometer / DTM laden»
import './listen8.js';// mod:listen8 Listen ohne Doppel (Fenster, Planliste, Material)
import './situation8.js';// mod:situation8 Situation zuoberst, leeres Projekt öffnet in der Situation
import './winkel.js';// mod:winkel Winkel vermassen: im Werkzeug Mass zwei Linien anklicken (schräg = Winkelmass, parallel = Abstand)
import './innenmass.js';// mod:innenmass Innenvermassung automatisch je Massstab (auch schräg, Winkel nur wenn nicht 90°), ziehen/löschen, gesetzte Ketten laufen mit
import './masszahl.js';// mod:masszahl Masszahlen weichen Linien und Texten aus (nach innenmass)
import './fahne.js';// mod:fahne Raumstempel und Masszahlen mit Verbindungslinie nach aussen, von Hand ziehen
import './ausrichten.js';// mod:ausrichten Rechtsklick auf Hausseite › «An Linie ausrichten …»: Haus dreht und rückt auf Grenzabstandslinie oder Grenze
import './lagegriff.js';// mod:lagegriff Haus in der Situation anklicken: Drehgriff, Winkel eintippen, Hinweis Verschieben
import './aushub.js';// mod:aushub Aushub Baugrube in LV95 (Sohle, Böschungskante, Kubatur) und Baugespann-CSV unter Gelände › Lage
import './startfragen.js';// mod:startfragen kurze Startfragen beim Projektstart (Neubau/Umbau, Dach, Geschosse, UG/TG, Bauweise), Grundlagen › Startfragen
import './offenepunkte.js';// mod:offenepunkte Fenster «Offene Punkte» beim Öffnen (Startfragen, EG-Kote, Fehler aus der Prüfung, Notizen zum Plan)
import './bnoregeln.js';// mod:bnoregeln Gemeinderegeln aus der BNO: Abgrabung am UG je Fassade, Kniestock, Hangabzug, Geschosshöhe; Quelle BAUZENTRO
import './projektwahl.js';// mod:projektwahl oben Projekt ▾ (Suche) · Variante · Plan; Beispielhaus/Leeres Blatt und Planblatt-Knopf weg
import './kamera.js';// mod:kamera Kameraansicht innen: zwei Klicks im Grundriss, Ausschnitt, Tageszeit, Helligkeit, Licht im Raum; Bild und KI-Bild im Fenster «Visualisierung»
window.__modOK=true;// Ladeschutz in index.html: erst starten, wenn alle Erweiterungen fertig sind
import './stummel.js';// mod:stummel Wand endet an der Aussenwand statt darüber hinaus (Christian 22.12.2026)
import './pfeil.js';// mod:pfeil Pfeiltasten im Grundriss, Apparate entlang der Wand (Christian 22.12.2026)
import './abrunden.js';// mod:abrunden Stutzen/Verlängern mehrfach (TR), Abrunden zweier Wände mit Radius (AB) (Christian 22.12.2026)
import './wandhoehe.js';// mod:wandhoehe Wandhöhe einstellen, Wand als Brüstung (Christian 22.12.2026)
import './enteresc.js';// mod:enteresc Enter/Esc wie Revit: Enter und Esc beenden den Zug, Werkzeug bleibt; zweites Esc verlässt es (Christian 22.12.2026)
import './zuletzt.js';// mod:zuletzt aus BAUZENTRO dort öffnen, wo zuletzt gearbeitet wurde (Ansicht, Geschoss, Ausschnitt je Projekt), neues Projekt in der Situation (Christian 22.12.2026)
import './neustand.js';// mod:neustand offenes CAD meldet einen neuen Stand: «Speichern und neu laden» (22.12.2026)
import './reihe.js';// mod:reihe Küche/Einbauschrank an den Enden ziehen (Elemente dazu, einrasten, schräge Wand mit Blende), Schränke unter der Treppe, Schnitt (Christian 22.12.2026)
import './wandfix.js';// mod:wandfix Treppe/Möbel an der Wand bleiben beim Verbreitern dort, Zuwachs geht in den Raum (Christian 22.12.2026)
import './raumeinheit.js';// mod:raumeinheit Raum als Einheit: Apparate/Möbel rücken mit den Seitenwänden, Meldung wenn kein Platz (Christian 22.12.2026)
import './badtrenn.js';// mod:badtrenn Bad-Trennwand per Rechtsklick (Christian 22.12.2026)
import './treppenwand.js';// mod:treppenwand Absatz Beton UG / Backstein EG an der Treppe: Meldung, aufdoppeln oder Kern anpassen (Christian 23.12.2026)
import './backstein.js';// mod:backstein Betonsturz über die ganze Mauerdicke bis zur Decke, ein breiterer Stein statt Aufdoppelung (Christian 26.12.2026)
import './rollstuhl.js';// mod:rollstuhl Rollstuhl-Freiflächen je Element ein/aus in der Statusleiste, Prüfung nach SIA 500 (Christian 23.12.2026)
import './symbole2.js';// mod:symbole2 Plansymbole nach Christian: WC 2 Varianten, eine Dusche mit Grösse, Elektro nach Koordinationsplan, Legende
import './bibliothek1.js';// mod:bibliothek1 ein Knopf «Bibliothek»: Symbole + Herstellerobjekte, ein Suchfeld (Christian 23.12.2026)
import './aussen.js';// mod:aussen Bibliothek Umgebung (Bäume, Hecke, Mauern, Zaun, Container, Spielplatz, Wärmepumpe, Pool, Pergola, Carport) und Lift (Christian 23.12.2026)
import './flachdach.js';// mod:flachdach ein Flachdach für Schnitt, Ansicht, 3D und Dachaufsicht, Dachrand und Vordach nach Bürodetail (Christian 25.12.2026)
import './dachwasser.js';// mod:dachwasser Gefälle, Rinne, Dachablauf und Notüberlauf auf dem Flachdach (Christian 26.12.2026)
import './lift.js';import './liftschacht.js';// mod:lift Lift mit den Massen der Hersteller (KONE, Schindler, Otis, TK Elevator, AS Aufzüge), Grube und Schachtkopf im Schnitt (Christian 23.12.2026)
import './einrichtung.js';// mod:einrichtung Bibliothek Wohnung, Deko, Bad/Küche, Technik, Brandschutz, Personen, Gartenmöbel, Baustelle (Christian 23.12.2026)
import './untersicht.js';// mod:untersicht 3D von unten, Gelände durchsichtig (Christian 24.12.2026)
import './werk50.js';import './legende.js';// mod:legende Legende, Standardtexte, Akustik, VORABZUG auf den Werkplänen (Ausführungspläne, Christian 24.12.2026)
import './treppebau.js';// mod:treppebau Betontreppe wie gebaut: Belag, Überzug, Beton, Antritt und Austritt, Schräge an der Decke; eine Form für Schnitt, 3D, Plan und Mengen (Christian 25.12.2026)
import './detailplan.js';// mod:detailplan Treppenplan 1:20, Deckenpläne 1:100, Küchenplan 1:20 aus dem Modell (Ausführungspläne, Christian 24.12.2026)
import './schraeg.js';// mod:schraeg Beton am Antritt und an der Decke darunter schräg abschneiden: zwei Punkte, Griffe, Masse (Christian 25.12.2026)
import './dachaufsicht.js';// mod:dachaufsicht Dachaufsicht 1:50, entsteht von selbst (Christian 25.12.2026)
import './geltreppe.js';// mod:geltreppe Geländer an der Treppe, links und rechts, in der Steigung (Christian 25.12.2026)
import './gelplan.js';// mod:gelplan Geländerplan: Grundriss, Ansichten, Schnitt 1:20, Details 1:5, Stückliste (Christian 25.12.2026)
import './planart.js';// mod:planart gemeinsamer Rahmen für weitere Planarten auf Planblättern
import './tuerplan.js';// mod:tuerplan Türen und Tore 1:20 (Christian 25.12.2026)
import './steinplan.js';// mod:steinplan Einteilungsplan Einsteinmauerwerk 1:50 (Christian 25.12.2026)
import './abteilplan.js';// mod:abteilplan Keller- und Estrichabteile 1:50 (Christian 25.12.2026)
import './briefplan.js';// mod:briefplan Briefkastenanlage 1:20 (Christian 25.12.2026)
import './liftplan.js';// mod:liftplan Liftplan 1:20: Schnitte durch den Schacht, Grundriss je Haltestelle (Christian 25.12.2026)
import './einfuegepunkt.js';// mod:einfuegepunkt Bezugspunkt in LV95 für andere Büros (Christian 25.12.2026)
import './pv.js';// mod:pv PV-Anlage auf dem Dach: Module, Aufständerung, Belegung (Christian 25.12.2026)
import './fassmass.js';// mod:fassmass Fassaden mit Horizontalmassen und Materialangabe (Plankontrolle 911 A12)
import './auswahl.js';// mod:auswahl Auswahlschein Platten/Parkett laden, Einteilung an Boden und Wand, verschiebbar (Christian 24.12.2026)
import './sonnenschutz.js';// mod:sonnenschutz Storenkasten, Rafflamellen, Rollladen, Läden, Markise, Segel, Lamellendach; Stellung nur im 3D (Christian 25.12.2026)
import './vordach.js';// mod:vordach Glasvordach (Bibliothek) und Vordachplan 1:20 (Christian 25.12.2026)
import './segelplan.js';// mod:segelplan Sonnensegelplan 1:50 (Christian 25.12.2026)
import './verlege.js';// mod:verlege Laufrichtung Parkett nach der Treppe, Symbol im Plan (Christian 25.12.2026)
import './belag.js';// mod:belag Belag im Plan schreiben übernimmt das Produkt, Beläge fürs Devis (Christian 25.12.2026)
import './lesbar.js';// mod:lesbar weit herausgezoomt verschwinden Texte und Masse von selbst (Christian 25.12.2026)
import './formen3.js';// mod:formen3 Badapparate und Möbel im 3D als echte Formen, Farbe von Platte und Bezug wählbar (Christian 25.12.2026)
import './fein.js';// mod:fein Visualisierung im Stillstand fast wie ein Foto: Tageslicht, weiche Schatten, feine Materialien (Christian 25.12.2026)
import './bild3.js';// mod:bild3 3D-Bilder auf dem Planblatt, beim Export schön gerechnet (Christian 25.12.2026)
import './aufbautext.js';// mod:aufbautext Bodenaufbau im Schnitt als Text eintippen (Zeile löschen, Zahl ändern), Plan zieht nach (Christian 25.12.2026)
import './aufort.js';// mod:aufort Bauteiltexte im Schnitt an freier Stelle, Punkte wo der ganze Aufbau vorhanden ist (Christian 26.12.2026)
import './unterbau.js';// mod:unterbau Kies und Magerbeton unter der Bodenplatte, Aushubsohle, Bodenplatte mit Frostriegel im Teil ohne Keller (Christian 25.12.2026)
import './frostterrain.js';// mod:frostterrain Frostriegel ab Terrain, Sockel-XPS 60 cm über Terrain (Christian 26.12.2026)
import './linieninnen.js';// mod:linieninnen dicke Umrisslinien ganz innerhalb des Bauteils, kein Absatz an Fenster und Decke (Christian 25.12.2026)
import './deckenband.js';// mod:deckenband Dämmband der Wand trennt die durchlaufende Decke (Christian 25.12.2026)
import './blattpass.js';// mod:blattpass Zeichnungen bleiben ganz auf dem Blatt: neu aufteilen oder melden (Christian 25.12.2026)
import './leibung.js';// mod:leibung Dämmung bis unter die Fensterbank, Leibungsdämmung an Aussentür und Garagentor (zuletzt: nach allen Schnitt-Haken)
import './tueranschluss.js';// mod:tueranschluss Rahmen bis Decke und Boden, Anschlagstein, Schwelle und Aussenbelag, Stossgriff (Christian 26.12.2026)
import './einstein.js';// mod:einstein Einsteinmauerwerk: Dämmung und Stein vor der Deckenstirn, Stahltonsturz, Fenster hinter Anschlag (Christian 26.12.2026)
import './stempelluecke.js';// mod:stempelluecke Autos/Möbel unter dem Raumstempel unterbrochen (Christian 25.12.2026)
import './ohneweiss.js';// mod:ohneweiss kein weisser Hof um Texte und Masszahlen (Christian 25.12.2026 Probeausdruck)
import './baueingabe.js';// mod:baueingabe Baueingabepläne mit einem Klick
import './kanalisation.js';// mod:kanalisation Kanalisationsplan aus dem Modell: Fallstränge, Grundleitung, Schächte, Rechnung SN 592 000 (Christian 26.12.2026)
import './schluss.js';// mod:schluss Schlusskontrolle aller Pläne auf Knopfdruck, Bericht vor der Ausgabe (Christian 26.12.2026)
import './spalte.js';// mod:spalte alles zum Gewählten links, rechts nur die Prüfung, beide Spalten in der Breite ziehbar (Christian 26.12.2026)
import './fensterfarbe.js';// mod:fensterfarbe Farbe aussen je Fenster, im 3D und im Fensterplan (Christian 26.12.2026)
import './stift.js';// mod:stift Stift «Eigenschaften übertragen»: Vorlage anklicken, dann Ziele oder «Alle» (Christian 26.12.2026)
import './befehle.js';// mod:befehle Befehle des gewählten Bauteils fix in der Leiste oben (Christian 26.12.2026)
import './leistenfarbe.js';// mod:leistenfarbe Symbole der Leiste in den Materialfarben der Pläne (Christian 26.12.2026)
import './ansichtsbefehle.js';// mod:ansichtsbefehle Knöpfe von Schnitt und 3D in der Leiste oben statt über der Zeichnung (Christian 26.12.2026)
import './wandmoebel.js';// mod:wandmoebel Garderobe, Regal, Wandmöbel: füllen die Nische, Breite am Rand ziehen, «Beheben»
import './treppenloch.js';// mod:treppenloch Treppenloch im oberen Geschoss anwählen und ziehen, Absturzsicherung am Lochrand (Christian 26.12.2026)
import './messen.js';// mod:messen Messen in Schnitt, Fassade und Situation am Ort, Werkzeuge wechseln die Ansicht nur, wenn es nötig ist (Christian 26.12.2026)
import './schnittmass.js';// mod:schnittmass Bleibende Masse in Schnitt und Fassade (Christian 26.12.2026)
import './rahmenverb.js';// mod:rahmenverb Rahmenverbreiterung über dem Fenster, einstellbar in Schnitt und Grundriss (Christian 26.12.2026)
import './insel.js';// mod:insel Kücheninsel: Abstand zur Zeile 1.20 m, Kochfeld-Tausch mit der Zeile, Überstand, Seite wechseln (Christian 26.12.2026)
import './nachttisch.js';// mod:nachttisch zwei Nachttische 35/35 neben dem Doppelbett, gehen mit dem Bett mit (Christian 26.12.2026)
