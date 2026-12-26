// mod:oberflaeche – Oberfläche nach Rückmeldung von Christian (13.12.2026):
// «Symbole ganz links und diese Liste … Punktwolke, Aufmass, Tablet, Freiform … hat links nichts verloren.
//  Vielleicht eine Liste oben durch, in einzelne Bereiche gegliedert.» «BCF und Kollisionsprüfung zusammen
//  in einem Bereich ‹Zusammenarbeit mit Externen›.» «Projektnamen sehen, wo es gespeichert ist. Datei speichern.»
// 1. Register-Leiste oben (#rb): baut sich selbst aus C.TOOLS, den Funktionseinträgen der Erweiterungen im
//    Projektbrowser (HOOKS.pb) und dem Export-Menü (#expm) auf. Neue Werkzeuge erscheinen ohne Codeänderung.
// 2. Links nur noch Pläne und Ansichten; Rechtsklick dort: Öffnen, Umbenennen, Duplizieren, Löschen, Auf Planblatt.
// 3. Kopfzeile: Projektname (Klick = Projektdaten), Speicherstatus, Menü «Datei» (Neu, Öffnen, Speichern, …).
// 4. Rechte Spalte nur, wenn etwas gewählt ist oder etwas zu zeigen hat; sonst schmaler Streifen.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const setView=v=>(C.setView||window.__cad.setView)(v);

/* ---------- Register und Gruppen ---------- */
const TABS=['Zeichnen','Ändern','Beschriften','Import/Export','Zusammenarbeit mit Externen','Gelände','Grundlagen'];// mod:grundlagen hinten angehängt (Nummern der übrigen bleiben)// Import und Export ein Register (Christian 19.12.2026)
// mod:register «Einfügen» → Import, «Ausgabe» → Export (Christian 17.12.2026)
const TABN={'Einfügen':'Import/Export','Ausgabe':'Import/Export','Import':'Import/Export','Export':'Import/Export','Ansicht':'Zeichnen','Ändern':'Zeichnen','Beschriften':'Zeichnen'};// Zeichnen, Ändern, Beschriften sind ein Register (Christian 26.12.2026); in TABS bleiben sie stehen, damit die Nummern der übrigen gleich bleiben
const OHNE=[1,2];// mod:aufr Register «Ansicht» aufgelöst (Ansichten: Würfel/Statusleiste; Schnittlinie, Detail → Beschriften)
// mod:register alte Registernamen der Erweiterungen
const nt=t=>TABN[t]||t;// mod:geometer Register Gelände (hinten, damit die Nummern der übrigen bleiben)
const EXT='Zusammenarbeit mit Externen';
const GROUPS={'Zeichnen':['Wände und Räume','Öffnungen','Bauteile','Dach','2D','Bearbeiten','KI','Bemassung','Raster','Planinhalt','Erzeugen','Revision','Darstellung','Listen'],// mod:aufr Erzeugen (Schnittlinie, Detail) aus dem Register Ansicht
 
 'Import/Export':['Unterlagen','Modelle','Aufnahme','Gelände','Hersteller','Pläne','Export','Vermessung'],[EXT]:['Koordination','Tragwerk','Team'],'Gelände':['Lage','Terrain','Höhen'],'Grundlagen':['Projekt','Bauteile']};// mod:register
// Werkzeug-Id → [Register, Gruppe]. Neue Werkzeuge: Feld tab/group am Eintrag (siehe mod/README.md), sonst nach Name.
const TT={room:['Zeichnen','Wände und Räume'],wall:['Zeichnen','Wände und Räume'],bogen:['Zeichnen','Wände und Räume'],ff:['Zeichnen','Wände und Räume'],
 fenster:['Zeichnen','Öffnungen'],tuer:['Zeichnen','Öffnungen'],treppe:['Zeichnen','Bauteile'],bauteil:['Zeichnen','Bauteile'],
 zeichnen:['Zeichnen','2D'],symbol:['Zeichnen','2D'],abbr:['Ändern','Bearbeiten'],mass:['Zeichnen','Messen']/* mod:innenmass neben «Messen» */,kote:['Beschriften','Bemassung'],
 achse:['Beschriften','Raster'],hilfsl:['Beschriften','Raster'],wolke:['Beschriften','Revision'],text:['Beschriften','Planinhalt'],schnitt:['Beschriften','Erzeugen'],detail:['Beschriften','Erzeugen'],/* mod:aufr */
 unterlage:['Import','Unterlagen'],sperr:[EXT,'Koordination']};
// Funktionseinträge aus dem Projektbrowser (data-pb="k:v") → [Register, Gruppe]
const PM={'xa:bcf':[EXT,'Koordination'],'xa:koll':[EXT,'Koordination'],'xa:ifc':[EXT,'Koordination'],
 'tm:pc':['Import','Aufnahme'],'tm:auf':['Import','Aufnahme'],'tm:ff':['Zeichnen','Wände und Räume'],'tm:vf':['Zeichnen','Wände und Räume'],
 'tm:4d':['Beschriften','Darstellung'],'tm:tw':[EXT,'Tragwerk'],'pal:liste':['Export','Pläne'],'pal:aend':['Beschriften','Revision'],
 'ki:gr':['Ändern','KI'],'ki:sk':['Ändern','KI'],'r:':['Zeichnen','Dach'],'k:':['Zeichnen','Dach'],'k+:':['Zeichnen','Dach']};
const ALIAS={'tm:ff':'ff'};// gleiche Funktion: ein Knopf mit beiden Merkmalen
// mod:register – jede Funktion an genau einem Ort (Christian 17.12.2026: «das haben wir zweimal drin oder dreimal»).
// Schlüssel: 't:<Werkzeug>', 'pb:<k:v>', 'x:<Register>/<Name>' (C.RB.extra), 'ex:<Art>' (Export-Menü). 0 = nicht in der Leiste,
// weil es einen anderen Ort hat (Listen-Dialog, Datei › Projektdaten, Import › IFC importieren …); Befehle und Suchfeld bleiben.
const ORT={'pb:xa:kosten':0,'pb:ein:ul':0,'pb:pkd:open':0,'pb:ein:ifc':['Import','Modelle'],
 'pb:geo:dlg':['Gelände','Lage'],'pb:geo:pick':['Gelände','Lage'],'pb:geo:abst':['Export','Vermessung'],'pb:geo:aplan':['Gelände','Lage']/* Import/Export ist voll (Test 122) */,'pb:geo:dxf':['Export','Vermessung'],
 'x:Ausgabe/Mengen':0,'x:Ausgabe/Apparate':0,'x:Ausgabe/Listen':0,'x:Einfügen/DTM laden':0,
 'x:Gelände/Geometer-Daten':['Import','Gelände'],'x:Gelände/DTM laden':['Import','Gelände'],
 'x:Einfügen/Bibliothek':['Import','Hersteller'],'x:Einfügen/Briefkasten (Hersteller)':['Import','Hersteller'],'x:Einfügen/Apparateliste laden':['Import','Hersteller'],'x:Einfügen/Auswahlschein laden':['Import','Hersteller'],
 'x:Ausgabe/Freeze':['Beschriften','Revision'],'x:Ausgabe/Alter Stand':['Beschriften','Revision'],
 'ex:bcf':0,'ex:kcsv':0,'ex:laden':0,'ex:imp':0,
 // mod:aufr – Bauablauf 4D und «+ Variante …» in der Statusleiste (mod/status.js), Stifte und Muster unter Datei › Einstellungen: Büro (mod/btypen.js)
 'pb:tm:4d':0,'x:Ansicht/Variante aus diesem Stand':0,'x:Ansicht/Stifte und Muster':0,'x:Ansicht/Geografischer Norden':0};
const LBL={'t:schnitt':'Schnittlinie','pb:ein:ifc':'IFC importieren',/* mod:aufr */'pb:xa:ifc':'Referenz­modelle','t:unterlage':'Bestand / Unterlage','ex:ifc':'IFC','ex:dxf':'DXF','pb:pal:aend':'Änderungs­liste'};
const TTL={'pb:ein:ifc':'IFC-Datei wählen, danach: als Referenz einblenden oder als eigene Bauteile übernehmen',
 'pb:xa:bcf':'BCF-Themen = Rückfragen/Mängel mit Ansicht und Bauteil, Austauschformat zwischen Planern',
 'pb:xa:ifc':'Geladene Referenzmodelle (Fachplaner, Ingenieur): im 3D zeigen, Bauteile übernehmen, entfernen',
 't:unterlage':'Bestandesplan, Scan oder Fremdplan (DXF, DWG, PDF, Bild) als Unterlage einlesen, ausrichten, nachzeichnen',
 'ex:dxf':'DXF – öffnet jedes DWG-Programm (DWG kann der Browser nicht schreiben)','ex:ifc':'IFC-Datei erzeugen: Geschosse, Wände mit Schichten, Öffnungen, Decken, Räume, Treppen, Dach',
 'pb:pal:liste':'Planliste: Blätter wählen, als PDF, Druck oder ZIP ausgeben','pb:pal:aend':'Änderungsliste der Wolken (Index, Datum, Grund)'};
// Gruppen, die links bleiben (Pläne und Ansichten). Weitere: C.RB.keep.add('id') oder Einträge mit draggable (Ansichten fürs Blatt).
const KEEP=new Set(['gr','sn','fa','d3','pl','sit','dt']);
const RB={tab:null,keep:KEEP,pb:PM,tools:TT,groups:GROUPS,ctx:{},extra:[],ort:ORT,lbl:LBL,ttl:TTL/* mod:winkel Tooltips von aussen */,sym:{}/* mod:leistenfarbe Symbol je Schlüssel */};// mod:register ort/lbl
C.RB=RB;
const tabOfName=(n,def)=>{n=String(n||'');
 if(/zusammen|extern|bcf|kollision|team|fachplan|koordin/i.test(n))return EXT;
 if(/mass|kote|text|beschrift|wolke|raster|achs|hilfsl|legende|stempel/i.test(n))return 'Beschriften';
 if(/import|unterlage|punktwolke|aufmass|laden|einfüg|ifc|dxf|scan/i.test(n))return 'Import';
 if(/export|pdf|druck|planliste|ausgabe|liste/i.test(n))return 'Export';
 if(/ansicht|schnitt|fassade|3d|visual|rendering|detail|kamera/i.test(n))return 'Beschriften';// mod:aufr kein Register Ansicht mehr
 if(/änder|verschieb|kopier|spiegel|dreh|abbruch|ki\b/i.test(n))return 'Ändern';
 return def||'Zeichnen'};
const SHY=s=>String(s).replace(/Vorhangfassade/,'Vorhang­fassade').replace(/Kollisionsprüfung/,'Kollisions­prüfung').replace(/Bürostandards/,'Büro­standards')
 .replace(/Referenzmodelle/,'Referenz­modelle').replace(/Achsraster/,'Achs­raster').replace(/Hilfslinie/,'Hilfs­linie').replace(/Sperrzone/,'Sperr­zone')
 .replace(/Bogenwand/,'Bogen­wand').replace(/Punktwolke/,'Punkt­wolke').replace(/Visualisierung/,'Visuali­sierung').replace(/Massketten/,'Mass­ketten')
 .replace(/Projektdaten/,'Projekt­daten').replace(/Apparateliste/,'Apparate­liste').replace(/^Bibliothek$/,'Biblio­thek').replace(/Exportprofile/,'Export­profile').replace(/Absteckpunkte/,'Absteck­punkte').replace(/Koordinate /,'Koordi­nate ')/* mod:raumfenster Trennstellen statt ausblenden */.replace(/Planblatt/,'Plan­blatt').replace(/Schnittlinie/,'Schnitt­linie');
// mod:raumfenster – Kurztext unter dem Symbol, wenn es eng wird (Christian 20.12.2026: «Bezeichnungen kommt man nicht raus»): nie ganz weg, nur kürzer.
// Ganzer Name bleibt im Knopf (Tests, Vorlesen) und im Tooltip; sichtbar ist data-k (CSS .rbp.eng2).
const KURZ={'t:unterlage':'Unterlage','x:Einfügen/Plan übernehmen (DXF/DWG)':'DWG/DXF','pb:ein:ifc':'IFC laden','pb:tm:pc':'Punkt­wolke','x:Gelände/Geometer-Daten':'Geometer',
 'x:Einfügen/Briefkasten (Hersteller)':'Brief­kasten','x:Einfügen/Apparateliste laden':'Apparate','x:Einfügen/Auswahlschein laden':'Platten, Parkett','ex:png':'PNG','x:Ausgabe/Exportprofile AP/BP/VP':'Profile','pb:geo:abst':'Absteck­punkte','pb:geo:aplan':'Absteck­plan','pb:geo:dxf':'DXF LV95',
 'pb:geo:pick':'Koordi­nate','x:Gelände/Massgebend: heute':'Massgebend','x:Gelände/Koten am Gebäude':'Koten','x:Gelände/Höhen BauV AG':'Höhen','t:lsGear':'Leiste','pb:tm:vf':'Vorhang­fassade','x:Zeichnen/Fenster/Tür':'Typen'};
const KZ=(key,lab)=>{lab=String(lab||'').replace(/\u00ad/g,'');if(key&&KURZ[key])return KURZ[key];let k=lab.replace(/\s*\([^)]*\)/g,'').replace(/\s+(laden|importieren|übernehmen|bearbeiten|abgreifen)$/i,'').replace(/^\+\s*/,'').trim();return SHY(k||lab)};

/* ---------- Symbole ---------- */
const IC={
 undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
 dach:'<path d="M3 12l9-7 9 7"/><path d="M6 10v9h12v-9"/>',kamin:'<path d="M3 14l9-7 9 7"/><path d="M15 9.5V4h3v8"/><path d="M6 12v8h12v-8"/>',
 vf:'<rect x="4" y="3" width="16" height="18"/><path d="M9.3 3v18M14.7 3v18M4 9h16M4 15h16"/>',
 pc:'<g fill="currentColor" stroke="none"><circle cx="5" cy="9" r="1.2"/><circle cx="9" cy="6" r="1.2"/><circle cx="13" cy="8" r="1.2"/><circle cx="17" cy="5" r="1.2"/><circle cx="7" cy="13" r="1.2"/><circle cx="11" cy="12" r="1.2"/><circle cx="16" cy="11" r="1.2"/><circle cx="19" cy="14" r="1.2"/><circle cx="6" cy="18" r="1.2"/><circle cx="12" cy="17" r="1.2"/><circle cx="17" cy="19" r="1.2"/></g>',
 auf:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h5"/><circle cx="12" cy="17.5" r=".9"/>',
 ifc:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h7"/>',
 bcf:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
 koll:'<rect x="3" y="8" width="11" height="11"/><rect x="10" y="4" width="11" height="11"/><path d="M10 8h4v7h-4z" fill="currentColor" opacity=".35"/>',
 tw:'<path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M5 9l14 11M19 9L5 20" opacity=".55"/>',
 d4:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
 kosten:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 8h8M8 12h8M8 16h4"/>',
 liste:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="5" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="18" r="1"/>',
 aend:'<path d="M5 15a3 3 0 0 1 1-5 4 4 0 0 1 7-2 3.5 3.5 0 0 1 6 3 3 3 0 0 1-1 5.5H7A3 3 0 0 1 5 15z"/><path d="M10 13l2 2 4-4"/>',
 pk:'<rect x="3" y="5" width="18" height="14"/><path d="M3 14h18M12 14v5"/>',
 ki:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
 sk:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
 blatt:'<rect x="3" y="4" width="18" height="16"/><path d="M13 15h8M13 15v5"/>',
 blattneu:'<rect x="3" y="4" width="18" height="16"/><path d="M12 8v8M8 12h8"/>',
 dl:'<path d="M12 4v11M7 10l5 5 5-5"/><path d="M4 18v2h16v-2"/>',
 print:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="1"/><path d="M7 14h10v7H7z"/>',
 pdf:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 13h1.5a1.5 1.5 0 0 1 0 3H9v-5M14 11v5"/>',
 bild:'<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>',
 laden:'<path d="M12 20V9M7 14l5-5 5 5"/><path d="M4 6V4h16v2"/>',
 grund:'<rect x="4" y="4" width="16" height="16"/><path d="M4 12h9v8M13 4v4"/>',
 schn:'<path d="M3 20h18M5 20V10l7-5 7 5v10"/><path d="M5 13h14" stroke-dasharray="2 2"/>',
 fass:'<path d="M4 20V9l8-5 8 5v11z"/><rect x="7" y="11" width="3" height="3"/><rect x="14" y="11" width="3" height="3"/><path d="M11 20v-4h2v4"/>',
 d3:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
 viz:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
 lv:'<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
 team:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15 14.2a5 5 0 0 1 6 4.8"/>',
 chn:'<path d="M3 8h18M3 5v6M9 5v6M15 5v6M21 5v6"/><path d="M5 17h14" opacity=".5"/>',
 fbs:'<rect x="4" y="9" width="10" height="11"/><path d="M9 9v11M4 14.5h10"/><path d="M16 5h5M16 9h5M16 13h3"/>',
 sit:'<path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3z"/><path d="M9 4v13M15 7v13"/>',
 std:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/>',
 /* mod:raumfenster eigene Symbole statt doppelter Plus-/Download-Bilder */
 ifcin:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M12 10v7M9 14l3 3 3-3"/>',
 ref:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" stroke-dasharray="3 2"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
 abst:'<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
 lv95:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 17l3-6 3 6M12 11v-2"/>',
 geo:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
 pick:'<path d="M12 3v5M12 16v5M3 12h5M16 12h5"/><circle cx="12" cy="12" r="3"/>',
 dwg:'<rect x="3" y="4" width="18" height="14" rx="1"/><path d="M6 14l4-5 3 3 5-5"/><path d="M12 21v-6M9 18l3 3 3-3" opacity=".7"/>',
 dtm:'<path d="M3 18l5-7 4 4 3-5 6 8z"/><path d="M12 3v6M9 6l3 3 3-3"/>',
 bkh:'<rect x="4" y="8" width="16" height="11"/><path d="M12 8v11M4 13.5h16"/><path d="M12 2v4M10 4l2 2 2-2"/>',
 svg:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 16c2-6 5-6 7 0"/><circle cx="9" cy="16" r=".9"/><circle cx="16" cy="16" r=".9"/>',
 dxf:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 17V11h4M9 14h3"/>'};
const ICK={'ex:svg':'svg','ex:dxf':'dxf','x:Einfügen/Plan übernehmen (DXF/DWG)':'dwg','x:Gelände/DTM laden':'dtm','x:Einfügen/Briefkasten (Hersteller)':'bkh'};// mod:raumfenster Symbol je Schlüssel
const PIC={'xa:kosten':'kosten','xa:bcf':'bcf','xa:koll':'koll','xa:ifc':'ref',/* mod:raumfenster Referenzmodelle eigenes Symbol (IFC-Export hat das Blatt) */'tm:pc':'pc','tm:auf':'auf','tm:vf':'vf','tm:4d':'d4','tm:tw':'tw',
 'pal:liste':'liste','pal:aend':'aend','ein:ifc':'ifcin','geo:abst':'abst','geo:dxf':'lv95','geo:dlg':'geo','geo:pick':'pick',/* mod:raumfenster */'pkd:open':'pk','ki:gr':'ki','ki:sk':'sk','r:':'dach','k:':'kamin','k+:':'kamin'};
const svgI=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

/* ---------- Gerüst ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="rbcss">
#app{grid-template-columns:192px minmax(0,1fr) var(--sw,250px)!important;grid-template-rows:38px auto minmax(0,1fr) auto!important}
body.rbzu #app{--sw:28px}
#tools{display:none!important}
#rb{grid-column:1/-1;grid-row:2;background:var(--panel);border-bottom:1px solid var(--rand);min-width:0}
#pb{grid-column:1!important;grid-row:3!important}#view{grid-column:2!important;grid-row:3!important}#side{grid-column:3!important;grid-row:3!important}
footer{grid-row:4}
.rbt{display:flex;align-items:flex-end;gap:2px;padding:4px 8px 0;border-bottom:1px solid var(--rand);background:#f4f6f9;min-height:31px}
.rbt>button[data-rbtab]{border:1px solid transparent;border-bottom:0;background:none;border-radius:7px 7px 0 0;padding:5px 11px 5px;font-size:12.5px;font-weight:600;color:var(--leise);cursor:pointer;white-space:nowrap;margin-bottom:-1px}
.rbt>button[data-rbtab]:hover{color:var(--ink);background:#e8edf3}
.rbt>button[data-rbtab].on{background:var(--panel);border-color:var(--rand);color:var(--akzent)}
.rbt .rbfix{margin-left:auto;display:flex;gap:4px;align-items:center;padding-bottom:3px}
.rbt>button[data-rbtab]{flex:none}
/* Schlusskontrolle und Pläne ausgeben: in jedem Register und jeder Ansicht rechts oben (Christian 26.12.2026) */
.rbpl{margin-left:auto;display:flex;gap:4px;align-items:center;align-self:center;flex:none}.rbpl button{display:inline-flex;align-items:center;gap:5px;height:25px;padding:0 9px;border:1px solid var(--rand);border-radius:7px;background:var(--panel);color:var(--ink);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}.rbpl button:hover{background:var(--akz2)}.rbpl svg{width:16px;height:16px;fill:none;stroke:var(--akzent);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#rb #vbar{margin-left:auto;flex:none}#rb #vbar select{max-width:112px;padding:3px 4px}#rb #vbar .seg button{padding:3px 7px}
.rbw{display:flex;align-items:stretch;gap:0;padding:4px 6px 2px;min-height:70px;overflow:hidden}
.rbp{display:none;align-items:stretch;gap:0;min-width:0}.rbp.on{display:flex}
.rbp.eng .rbb{min-width:40px;max-width:60px;font-size:10px;padding:4px 1px 3px}.rbp.eng .rbg{padding:0 3px}.rbp.eng2 .rbb{min-width:36px;max-width:54px;font-size:9.5px;padding:3px 1px 2px;line-height:1.05}.rbp.eng2 .rbb svg{width:20px;height:20px}.rbp.eng2 .rbb>span[data-k]{font-size:0;line-height:0}.rbp.eng2 .rbb>span[data-k]::after{content:attr(data-k);font-size:9.5px;line-height:1.05;display:block}.rbp.eng2 .rbg{padding:0 2px}/* mod:raumfenster Texte unter den Symbolen nie weg (Christian 20.12.2026), nur kleiner */
.rbg{display:flex;flex-direction:column;align-items:stretch;padding:0 6px;border-right:1px solid #e6e9ee}
.rbg:last-child{border-right:0}
.rbg>div{display:flex;gap:1px;align-items:flex-start;flex:1}
.rbg>small{display:block;text-align:center;font-size:10px;color:var(--leise);padding-top:1px;white-space:nowrap;letter-spacing:.2px}
.rbb{border:1px solid transparent;background:none;border-radius:7px;padding:4px 3px 3px;min-width:50px;max-width:76px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;font-size:11px;line-height:1.12;color:var(--ink);text-align:center}
.rbb svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.rbb>span{display:block;hyphens:manual;overflow-wrap:normal}
.rbb:hover{background:var(--akz2)}.rbb.on{background:var(--akzent);color:#fff}
.rbb:focus-visible{outline:2px solid var(--sel);outline-offset:1px}
#rb .rbb#chn,#rb .rbb#fbs,#rb .rbb#tmProj{padding:4px 3px 3px;border-radius:7px;border:1px solid transparent;font-size:11px;white-space:normal;flex:none}
#rb .rbb#chn[style*="akz2"],#rb .rbb#fbs[style*="akz2"]{border-color:#b9cde4}
.rbsel{border-right:1px solid #e6e9ee;padding-right:6px;margin-right:2px;display:flex;flex-direction:column}
.rbsel small{font-size:10px;color:var(--leise);text-align:center}
#rb.nolbl .rbb>span,#rb.nolbl .rbg>small{display:none}#rb.nolbl .rbw{min-height:40px}#rb.nolbl .rbb{min-width:38px}
/* Kopfzeile */
header .pjname{border:0;background:none;font-size:16px;font-weight:700;color:var(--ink);cursor:pointer;padding:2px 6px;border-radius:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:320px;flex:0 1 auto}
header .pjname small{font-weight:500;color:var(--leise);font-size:12px;margin-left:6px}
header .pjname:hover{background:var(--akz2)}
header .pjst{font-size:11.5px;color:var(--leise);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;min-width:0}
header .pjst.warn{color:var(--rot);font-weight:600}header .pjst.ok:before{content:'● ';color:var(--ok)}header .pjst.alt:before{content:'● ';color:#d4a017}
#dmenu{font-weight:600}
.rbmenu,#rbctx{position:fixed;z-index:70;background:#fff;border:1px solid #d5dbe2;border-radius:6px;box-shadow:0 6px 20px rgba(0,0,0,.12);min-width:220px;padding:4px;font-size:13px;display:none}
.rbmenu.on,#rbctx.on{display:block}
.rbmenu button,#rbctx button{display:flex;justify-content:space-between;gap:16px;width:100%;text-align:left;border:0;background:none;padding:6px 10px;font:inherit;font-size:13px;cursor:pointer;border-radius:4px;color:var(--ink)}
.rbmenu button:hover:not(:disabled),#rbctx button:hover:not(:disabled){background:var(--akz2)}
.rbmenu button:disabled,#rbctx button:disabled{color:#a3a8b0;cursor:default}
.rbmenu kbd,#rbctx kbd{font:11px system-ui;color:var(--leise)}
.rbmenu small{display:block;color:var(--leise);font-size:11px}
.rbmenu hr,#rbctx hr{border:0;border-top:1px solid #eef1f4;margin:4px 2px}
.rbmenu h5,#rbctx h5{margin:4px 10px 2px;font-size:11px;color:var(--leise);font-weight:600;text-transform:uppercase;letter-spacing:.3px}
#dmenuL .dmsub{display:none;position:absolute;left:100%;top:auto;margin:-36px 0 0 2px;background:#fff;border:1px solid #d5dbe2;border-radius:6px;box-shadow:0 6px 20px rgba(0,0,0,.12);min-width:280px;max-width:420px;padding:4px}/* mod:menue7 */
#dmenuL .dmzul:hover+.dmsub,#dmenuL .dmsub:hover,#dmenuL.zulon .dmsub{display:block}#dmenuL .dmsub span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#dmenuL{min-width:200px}
.rbmenu label{display:flex;gap:6px;align-items:center;padding:5px 10px;font-size:12px;color:var(--leise);cursor:pointer}
#rbctx .rot{color:var(--rot)}#rbctx .frage{padding:6px 10px;font-size:12.5px}
#rbren{position:fixed;z-index:71;border:2px solid var(--akzent);border-radius:5px;padding:2px 5px;font:inherit;font-size:12px;background:#fff}
/* rechte Spalte */
#sidetog{display:none}
body.rbzu #side{padding:0;overflow:hidden}
body.rbzu #side>*{display:none!important}
body.rbzu #side>#sidetog{display:flex!important;flex-direction:column;align-items:center;gap:8px;width:100%;height:100%;border:0;background:none;cursor:pointer;padding:10px 0;color:var(--leise);font-size:11.5px}
body.rbzu #side>#sidetog:hover{background:var(--akz2);color:var(--ink)}
#sidetog span{writing-mode:vertical-rl;white-space:nowrap}
#sidetog b{background:var(--rot);color:#fff;border-radius:9px;padding:1px 6px;font-size:10.5px}#sidetog b.w{background:#d4a017}
#sidex{float:right;border:0;background:none;cursor:pointer;color:var(--leise);font-size:15px;line-height:1;padding:0 2px;margin:-2px -4px 0 0}
#sidex:hover{color:var(--ink)}
body.rbside #kiPrev{right:10px}
header .pjname{flex:0 0 auto}header #hdrv{flex:1 1 0;min-width:0}header .pjst{flex:0 1 auto}header .pjst.klick{flex:0 0 auto}
@media(max-width:1250px){.rbt{padding-left:4px}.rbt>button[data-rbtab]{padding:5px 6px;font-size:11.5px}#rb #vbar .ib{font-size:11.5px}#rb #vbar #addlv{padding:3px 5px}#rb #vbar select{max-width:84px}#rb #vbar .seg button{padding:3px 4px}#rb #vbar{gap:3px}
 .rbb{min-width:46px;font-size:10.5px}.rbg{padding:0 4px}header .pjname{max-width:230px;font-size:15px}}
@media(max-width:1100px){#app{grid-template-columns:168px minmax(0,1fr) var(--sw,232px)!important}}
@media(max-width:900px){#app{grid-template-columns:minmax(0,1fr)!important}#view{grid-column:1!important}}
</style>`);
const rb=document.createElement('div');rb.id='rb';
rb.innerHTML=`<div class="rbt" role="tablist">${TABS.map((t,i)=>OHNE.includes(i)?'':`<button type="button" role="tab" data-rbtab="${i}" title="${esc(t)}">${esc(t)}</button>`).join('')}<div class="rbfix" id="rbfix"></div><div class="rbpl"><button type="button" data-pb="sk:auf" title="Alle Pläne auf einmal prüfen, mit kurzem Bericht">${svgI('<path d="M5 3h10l4 4v14H5z"/><path d="M8.5 13.5l2.5 2.5 4.5-5.5"/>')}<span>Schlusskontrolle</span></button><button type="button" data-pb="pal:liste" title="Blätter freigeben, als PDF, Druck oder ZIP ausgeben">${svgI(IC.print)}<span>Pläne ausgeben</span></button></div></div><div class="rbw"><div id="rbps" style="display:contents"></div></div>`;// mod:menue7 kein Knopf «Wählen» mehr (Christian 21.12.2026): Esc oder erneuter Klick auf das aktive Werkzeug
$('header').after(rb);// vor #tools: so trifft '[data-t=…]' zuerst den sichtbaren Knopf der Leiste
let TAB=0;try{const t=+localStorage.getItem('bzcad-rbtab');if(t>=0&&t<TABS.length&&!OHNE.includes(t))TAB=t}catch(e){}
function setTab(i){if(OHNE.includes(i))i=0;TAB=i;try{localStorage.setItem('bzcad-rbtab',String(i))}catch(e){}rb.querySelectorAll('[data-rbtab]').forEach(b=>{const on=+b.dataset.rbtab===i;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});rb.querySelectorAll('.rbp').forEach(p=>p.classList.toggle('on',+p.dataset.rbp===i));eng();requestAnimationFrame(eng)}
// Zu wenig Platz (z.B. Register Import/Export auf kleinem Bildschirm): zuerst enger, dann nur Symbole mit Titel
function eng(){const p=rb.querySelector('.rbp.on'),w=rb.querySelector('.rbw');if(!p||!w)return;p.classList.remove('eng','eng2');if(p.dataset.rbp==='0'){if(C.leiste)C.leiste.passe();return}/* Register Zeichnen: was keinen Platz hat, steht unter «Mehr» (mod/leiste.js) */const zu=()=>p.scrollWidth>w.clientWidth-8||[...p.querySelectorAll('.rbb')].some(b=>b.scrollWidth>b.clientWidth+1);if(zu()){p.classList.add('eng');if(zu())p.classList.add('eng2')}}
addEventListener('resize',()=>requestAnimationFrame(eng));
Object.defineProperty(RB,'tab',{get:()=>TABS[TAB],set:v=>{const i=TABS.indexOf(nt(v));if(i>=0)setTab(i)}});

/* ---------- Funktionseinträge aus dem Projektbrowser ---------- */
let PBX=[];// {key,label,title,on,gid,gt}
function pbRun(el){const h=$('#pbtree').onclick;if(typeof el==='string'){const a=el;el=document.createElement('li');el.dataset.pb=a}if(h)h({target:el});else C.say('Funktion nicht verfügbar.')}
RB.pbRun=pbRun;
function keepGroup(g){if(KEEP.has(g.dataset.g))return true;return !!g.querySelector('li[draggable="true"]')}
function harvest(){const tree=$('#pbtree');if(!tree)return false;const gs=[...tree.querySelectorAll(':scope>.tg[data-g]')].filter(g=>!keepGroup(g));if(!gs.length)return false;
 const out=[];for(const g of gs){const gt=(g.firstElementChild&&g.firstElementChild.textContent)||g.dataset.g;
  for(const li of g.querySelectorAll('li[data-pb]'))out.push({key:li.dataset.pb,label:li.textContent.trim(),title:li.title||li.textContent.trim(),on:li.classList.contains('on'),gid:g.dataset.g,gt});g.remove()}
 PBX=out;return true}
new MutationObserver(()=>{if(harvest())render();sideUpd()}).observe($('#pbtree'),{childList:true});

/* ---------- Einträge sammeln ---------- */
const PX=[];// Aktionen der Ersatzknöpfe
const MOVED={};// in die Leiste umgehängte Knöpfe (bleiben beim Neuaufbau erhalten)
const mv=id=>MOVED[id]||(MOVED[id]=document.getElementById(id));
function px(fn){PX.push(fn);return PX.length-1}
function toolPlace(t){const o=t.tab?t:(t[4]&&typeof t[4]==='object'?t[4]:{});
 if(o.tab)return [TABS.includes(nt(o.tab))?nt(o.tab):tabOfName(o.tab),o.group||'Weitere'];if(TT[t[0]])return TT[t[0]];return [tabOfName(t[1]+' '+t[0]),'Weitere']}
function pbPlace(e){const k=e.key.split(':')[0]+':';const m=PM[e.key]||PM[k]||(RB.pb!==PM&&(RB.pb[e.key]||RB.pb[k]));if(m)return m;
 return [tabOfName(e.gt+' '+e.label),e.gt||'Weitere']}
function items(){const L=[];const add=(tab,group,html,key)=>{tab=nt(tab);if(key&&key in ORT){const o=ORT[key];if(!o)return;[tab,group]=o}L.push({tab:nt(tab),group,html})};// mod:register Ort je Schlüssel
 const tl=t=>`title="${esc(t[1])} (${esc(t[2])})"`;
 const aliasOf={};for(const e of PBX)if(ALIAS[e.key])aliasOf[ALIAS[e.key]]=e;
 for(const t of C.TOOLS){if(t[0]==='sel')continue;const [tab,g]=toolPlace(t);const a=aliasOf[t[0]],kk='t:'+t[0];
  add(tab,g,`<button type="button" class="tool rbb${C.tool===t[0]?' on':''}" data-t="${esc(t[0])}"${a?` data-pb="${esc(a.key)}"`:''} ${TTL[kk]?`title="${esc(TTL[kk])} (${esc(t[2])})"`:tl(t)}>${svgI(RB.sym[kk]||t[3])}<span data-k="${esc(KZ(kk,LBL[kk]||t[1]))}">${esc(SHY(LBL[kk]||t[1]))}</span></button>`,kk)}
 for(const e of PBX){if(ALIAS[e.key]&&C.TOOLS.some(t=>t[0]===ALIAS[e.key]))continue;const [tab,g]=pbPlace(e);const lab=e.label.replace(/^\+\s*/,'').replace(/\s*…$/,'');
  const kk='pb:'+e.key;add(tab,g,`<button type="button" class="rbb${e.on?' on':''}" data-pb="${esc(e.key)}" title="${esc(TTL[kk]||e.title)}">${svgI(RB.sym[kk]||IC[PIC[e.key]||PIC[e.key.split(':')[0]+':']]||IC.std)}<span data-k="${esc(KZ(kk,LBL[kk]||lab))}">${esc(SHY(LBL[kk]||lab))}</span></button>`,kk)}
 const P=(tab,g,ic,lab,title,fn,on,key)=>{if(key&&LBL[key])lab=LBL[key];if(key&&ICK[key])ic=ICK[key];/* mod:raumfenster */if(key&&TTL[key])title=TTL[key];const kt=nt(tab);if(key&&key in ORT&&!ORT[key])return;add(kt,g,`<button type="button" class="rbb${on?' on':''}" data-rbx="${px(fn)}"${key?` data-rbk="${esc(key)}"`:''}/* mod:aufr fester Name je Knopf */ title="${esc(title)}">${svgI(IC[ic]||ic)}<span data-k="${esc(KZ(key,lab))}">${esc(SHY(lab))}</span></button>`,key)};// mod:register Schlüssel
 P('Ändern','Bearbeiten','undo','Rückgängig','Rückgängig (Ctrl+Z)',()=>C.undo());
 P('Ändern','Bearbeiten','redo','Wieder­holen','Wiederholen (Ctrl+Y)',()=>C.redo());
 const vm=C.viewMode;
 // mod:status – Grundriss/Schnitt/Fassade/3D, Visualisierung und Geschoss-Knöpfe: Ansichtswürfel und Statusleiste (mod/status.js)
 // mod:planblatt «Blatt» und «Neues Planblatt» zusammengelegt: ein Knopf «Planblatt» (mod/planblatt.js)
 // mod:aufr «Planblatt» nur noch in der Kopfzeile (#blatt) und in der Statusleiste, nicht mehr unter Export › Pläne
 for(const b of document.querySelectorAll('#expm>button')){const sm=b.querySelector('small'),lab=[...b.childNodes].filter(n=>n!==sm).map(n=>n.textContent).join('').trim().replace(/\s*…$/,'');
  const k=b.dataset.ex||b.dataset.axe||b.dataset.pkx||(b.dataset.imp?'imp':'');const ic=/print/.test(k)?'print':/pdf/.test(k)?'pdf':/png/.test(k)?'bild':/laden/.test(k)?'laden':/ifc/.test(k)?'ifc':/bcf/.test(k)?'bcf':/csv/.test(k)?'kosten':'dl';
  P(/laden/.test(k)?'Einfügen':'Ausgabe',/laden/.test(k)?'Modelle':'Export',ic,lab.replace(/ herunterladen$/,'').replace(/^(\S+) \(für DWG-Programme\)$/,'$1'),lab+(sm?' – '+sm.textContent:''),()=>b.click(),false,'ex:'+k)}
 // mod:register Massketten/Fensterbeschr. → ein Knopf «Beschriftung» (mod/register.js); #chn/#fbs bleiben unsichtbar für den Kern
 if(mv('tmProj'))add(EXT,'Team','<span data-rbslot="tmProj"></span>');
 for(const x of RB.extra){try{const r=typeof x==='function'?x():x;for(const it of [].concat(r||[]))P(it.tab||'Zeichnen',it.group||'Weitere',it.icon||'std',it.label,it.title||it.label,it.run,it.on&&it.on(),'x:'+(it.tab||'Zeichnen')+'/'+String(it.label).replace(/­/g,''))}catch(e){}}
 return L}
let LAST='';
function render(){if(!C.TOOLS)return;requestAnimationFrame(eng);PX.length=0;const L=items();
 const html=TABS.map((tab,i)=>{const its=L.filter(x=>x.tab===tab);const order=[...(GROUPS[tab]||[])];for(const x of its)if(!order.includes(x.group))order.push(x.group);
  return OHNE.includes(i)?'':`<div class="rbp${i===TAB?' on':''}" data-rbp="${i}" role="tabpanel">`+order.map(g=>{const h=its.filter(x=>x.group===g).map(x=>x.html).join('');return h?`<div class="rbg"><div>${h}</div><small>${esc(g)}</small></div>`:''}).join('')+'</div>'}).join('');
 if(html===LAST){syncOn();return}LAST=html;$('#rbps').innerHTML=html;
 for(const s of rb.querySelectorAll('[data-rbslot]')){const el=mv(s.dataset.rbslot);if(el)s.replaceWith(el);else s.remove()}
 syncOn()}
RB.render=()=>{LAST='';render()};
function syncOn(){rb.querySelectorAll('.tool[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===C.tool))}

/* ---------- Bedienung der Leiste ---------- */
rb.addEventListener('click',e=>{const tb=e.target.closest('[data-rbtab]');if(tb){setTab(+tb.dataset.rbtab);return}
 const b=e.target.closest('button');if(!b||!rb.contains(b))return;
 if(b.dataset.pb){pbRun(b);return}
 if(b.dataset.t&&b.dataset.t!=='sel'&&b.dataset.t===C.tool){C.setTool('sel');C.say('Werkzeug beendet – zurück zur Auswahl.');return}// mod:menue7 erneuter Klick = beenden
 if(b.dataset.t){const o=document.querySelector(`#tools .tool[data-t="${CSS.escape(b.dataset.t)}"]`);if(o)o.click();else C.setTool(b.dataset.t);return}
 if(b.dataset.rbx!=null){const f=PX[+b.dataset.rbx];if(f)f();setTimeout(render,0)}});
// Werkzeug per Taste gewählt: Register mit dem Werkzeug zeigen
new MutationObserver(()=>{render();const on=rb.querySelector('.rbp .tool.on');if(on){const p=on.closest('.rbp');if(p&&!p.classList.contains('on'))setTab(+p.dataset.rbp)}sideUpd()}).observe($('#tools'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
// Testhilfe/Barrierefreiheit: Liegt ein Element in einem verdeckten Register oder in der eingeklappten Spalte,
// nennt C.rbReveal den Knopf, den ein Mensch zuerst klicken würde (tests/hilfe.cjs klickt ihn echt).
C.rbReveal=sel=>{let el;try{el=document.querySelector(sel)}catch(e){return null}if(!el)return null;
 const p=el.closest('#rb .rbp');if(p&&!p.classList.contains('on'))return `#rb [data-rbtab="${p.dataset.rbp}"]`;if(el.closest('#lsMehrL')&&!$('#lsMehrL').classList.contains('auf'))return '#lsMehr';
 if(el.closest('#side')&&document.body.classList.contains('rbzu')&&el.id!=='sidetog')return '#sidetog';return null};

/* ---------- Kopfzeile: Projektname, Speicherstatus, Datei ---------- */
const hdr=$('header'),brand=hdr.querySelector('.brand');
brand.insertAdjacentHTML('afterend',`<button type="button" class="ib" id="dmenu" title="Datei: Neu, Öffnen, Speichern">Datei ▾</button><button type="button" class="pjname" id="pjname" title="Projektdaten (Name, Bauherrschaft, Nummer)"></button><span class="pjst" id="pjst" role="status" aria-live="polite"></span>`);
document.body.insertAdjacentHTML('beforeend',`<div class="rbmenu" id="dmenuL" role="menu"></div><div id="rbctx" role="menu"></div><input type="file" id="rbfile" accept=".bzcad,.json,application/json" style="display:none">`);
const PJ={saved:0,ok:true,file:null,fileVer:null,auch:false};
try{PJ.auch=localStorage.getItem('bzcad-dateiauch')==='1'}catch(e){}
const zeit=t=>new Date(t).toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'});
const pk=()=>C.pkGet?C.pkGet():{};
function head(){const P=pk(),n=$('#pjname');if(n){const t=(P.projekt||'Projekt ohne Namen');n.innerHTML=esc(t)+(P.projnr&&P.projnr!=='000'?`<small>${esc(P.projnr)}</small>`:'');n.title='Projektdaten: '+t+(P.bauherr?' · '+P.bauherr:'')+' – klicken zum Anzeigen (kommen aus BAUZENTRO)'}// mod:register
 const s=$('#pjst');if(!s)return;let t,c;
 if(!PJ.ok){t='nicht gespeichert – Browser-Speicher voll? Datei › Speichern unter';c='warn'}
 else{t='gespeichert im Browser'+(PJ.saved?', '+zeit(PJ.saved):'');c='ok';if(PJ.file){const alt=PJ.fileVer!==C.VER;t+=' · Datei '+PJ.file+(alt?' (nicht aktuell)':'');if(alt)c='alt'}}
 const B=C.bzSpeicher&&C.bzSpeicher.status();/* mod:bzspeicher im BAUZENTRO steht hier, wo wirklich gespeichert ist */
 if(B){s.textContent=B.t;s.className='pjst klick '+B.c;s.title=B.h||'';return}
 s.textContent=t;s.className='pjst '+c;s.title=t+'. Jede Änderung wird sofort im Browser gesichert; Datei › Speichern unter legt eine Projektdatei (.bzcad) ab.'}
let VER0=-1;
// mod:tempo Nachkontrolle kurz nach dem Bild statt darin; commit() hat den Stand schon gespeichert
let CST=0;function checkSaved(){if(C.VER===VER0&&PJ.saved)return;if(!PJ.saved)return pruefSaved();clearTimeout(CST);CST=setTimeout(pruefSaved,250)}
addEventListener('pagehide',()=>{if(CST&&C.VER!==VER0)pruefSaved()});
function pruefSaved(){CST=0;VER0=C.VER;let ok=true;try{const cur=C.snap(),s=localStorage.getItem('bzcad-proto-v4');if(!s||s.length!==cur.length){localStorage.setItem('bzcad-proto-v4',cur)}ok=localStorage.getItem('bzcad-proto-v4').length===cur.length}catch(e){ok=false}/* Erweiterungen ändern das Modell teils im refresh nach save(): nachspeichern statt falsch «voll» melden */PJ.ok=ok;if(ok)PJ.saved=Date.now();head()}
// Projekte im Browser (für «Zuletzt geöffnet»)
const LKEY='bzcad-projekte';
const plist=()=>{try{return JSON.parse(localStorage.getItem(LKEY))||[]}catch(e){return []}};
function pid(){if(!C.M.projId)C.M.projId='PJ'+Date.now().toString(36);return C.M.projId}
function storeCur(){const id=pid(),P=pk();let ok=true;try{localStorage.setItem('bzcad-projekt-'+id,C.snap())}catch(e){ok=false}
 const L=plist().filter(x=>x.id!==id);L.unshift({id,name:P.projekt||'Projekt',nr:P.projnr||'',zeit:Date.now(),datei:PJ.file||''});
 while(L.length>8){const x=L.pop();try{localStorage.removeItem('bzcad-projekt-'+x.id)}catch(e){}}try{localStorage.setItem(LKEY,JSON.stringify(L))}catch(e){ok=false}return ok}
function speichern(){if(C.bzSpeicher&&C.bzSpeicher.aktiv&&C.M.bzId===window.BZ_SERVER.projekt.id&&!PJ.handle){C.save();C.bzSpeicher.jetzt().then(t=>C.say(esc(t.charAt(0).toUpperCase()+t.slice(1))+'.'));return true}/* mod:bzspeicher */
 C.save();const ok=storeCur();C.save();VER0=-1;checkSaved();
 if(!ok||!PJ.ok){C.say('Speichern im Browser ging nicht (Speicher voll). Bitte Datei › Speichern unter.');return false}
 if(PJ.handle){const nm=PJ.file;inHandle(PJ.handle,dateiText()).then(()=>{PJ.fileVer=C.VER;head();C.say('Gespeichert im Browser und in '+nm+' ('+zeit(Date.now())+').')}).catch(()=>{PJ.handle=null;C.say('In die Datei '+nm+' ging nicht mehr – Datei › Speichern unter.')});return true}// mod:menue7
 C.say('Gespeichert im Browser ('+zeit(Date.now())+'). Als Datei: Datei › Speichern unter.');return true}
function fname(){const P=pk();return ((P.projnr&&P.projnr!=='000'?P.projnr+'_':'')+(P.projekt||'projekt')).replace(/[^\wäöüÄÖÜ.-]+/g,'_').replace(/_+/g,'_').slice(0,60)+'.bzcad'}
function dateiText(){const d=C.team&&C.team.fileData?C.team.fileData():{format:'bzcad',version:1,gespeichert:new Date().toISOString(),model:JSON.parse(C.snap())};d.name=pk().projekt||'';return JSON.stringify(d)}
// mod:menue7 – «Speichern unter» fragt nach dem Ort: showSaveFilePicker (Chrome/Edge am Rechner), sonst eigener Dialog für den Dateinamen und Download
async function inHandle(h,txt){const w=await h.createWritable();await w.write(new Blob([txt],{type:'application/json'}));await w.close()}
async function speichernUnter(){storeCur();const txt=dateiText();let nm=fname();
 if(typeof window.showSaveFilePicker==='function'){try{const h=await window.showSaveFilePicker({suggestedName:nm,types:[{description:'BAUZENTRO-CAD-Projekt',accept:{'application/json':['.bzcad']}}]});
   await inHandle(h,txt);PJ.handle=h;nm=h.name||nm;PJ.file=nm;PJ.fileVer=C.VER;storeCur();head();C.say('Projektdatei gespeichert: '+nm+'. Ctrl+S speichert ab jetzt auch in diese Datei.');return nm}
  catch(e){if(e&&e.name==='AbortError'){C.say('Speichern unter abgebrochen.');return null}/* im Artifact (Rahmen) gesperrt: Dialog unten */}}
 const n=await C.frage({titel:'Speichern unter',text:'Dateiname der Projektdatei. Der Browser legt sie im Download-Ordner ab (oder fragt nach dem Ort, wenn so eingestellt).',wert:nm,ok:'Speichern'});
 if(!n){C.say('Speichern unter abgebrochen.');return null}nm=n.trim().replace(/[\\/:*?"<>|]+/g,'_');if(!/\.bzcad$/i.test(nm))nm+='.bzcad';PJ.handle=null;
 if(await C.dl(nm,txt,'application/json')){PJ.file=nm;PJ.fileVer=C.VER;storeCur();head();C.say('Projektdatei gespeichert: '+nm+'. Öffnen mit Datei › Öffnen.');return nm}return null}
function oeffnenDatei(f){const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);const D=d&&d.format==='bzcad'&&d.model?d:d&&d.levels?{format:'bzcad',model:d,verlauf:[]}:null;if(!D)throw new Error('Keine BAUZENTRO-CAD-Datei (.bzcad).');
  if(C.M&&C.M.projId)storeCur();
  if(C.team&&C.team.openData)C.team.openData(D,f.name);else{C.setModel(D.model);C.sel=null;C.hl.clear();C.commit();window.__cad.fitPlan();C.renderPlan();C.say('Projekt geöffnet: '+f.name)}
  PJ.file=f.name;PJ.handle=null;PJ.fileVer=C.VER;if(C.bzSpeicher&&window.BZ_SERVER&&window.BZ_SERVER.projekt&&C.M.bzId===window.BZ_SERVER.projekt.id)C.bzSpeicher.neuerStand();else storeCur();VER0=-1;checkSaved()}catch(e){C.say('Datei nicht lesbar: '+e.message)}};Promise.resolve(C.bzSpeicher&&C.bzSpeicher.aktiv?C.bzSpeicher.vorWechsel():0).then(()=>r.readAsText(f))}
$('#rbfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)oeffnenDatei(f)};
function neu(art){if(C.bzSpeicher)C.bzSpeicher.lokal();if(C.M&&C.M.projId)storeCur();const s=$('#proj');if(s){s.value=art;s.dispatchEvent(new Event('change'))}else{C.setModel(art==='leer'?C.blank():C.sample());C.commit()}
 C.M.projId='PJ'+Date.now().toString(36);if(art==='leer'){pk().projekt='Neues Projekt';pk().projnr=''}PJ.file=null;PJ.handle=null;PJ.fileVer=null;C.save();VER0=-1;checkSaved();
 C.say(art==='leer'?'Neues, leeres Projekt. Name und Nummer: oben auf den Projektnamen klicken.':'Beispielhaus geladen.')}
function zuletzt(id){if(window.BZ_SERVER&&/^BZ/.test(id)){const u=new URL(location.href);u.searchParams.set('projekt',id.slice(2));C.bzSpeicher.vorWechsel().then(()=>{location.href=u.toString()});return}/* mod:bzspeicher Projekte aus BAUZENTRO immer mit dem aktuellen Stand öffnen, nie mit einer alten Kopie */
 const s=(()=>{try{return localStorage.getItem('bzcad-projekt-'+id)}catch(e){return null}})();if(!s)return C.say('Dieses Projekt ist nicht mehr im Browser gespeichert.');
 if(C.M&&C.M.projId&&C.M.projId!==id)storeCur();C.setModel(JSON.parse(s));C.sel=null;C.hl.clear();const e=plist().find(x=>x.id===id);PJ.file=e&&e.datei||null;PJ.handle=null;PJ.fileVer=null;C.commit();storeCur();window.__cad.fitPlan();C.renderPlan();if(C.fit3)C.fit3();VER0=-1;checkSaved();C.say('Projekt geöffnet: '+(pk().projekt||id)+'.')}
// mod:menue7 – Datei nur noch: Neu, Öffnen, Speichern unter, Zuletzt geöffnet (Christian 21.12.2026). Speichern = Ctrl+S (Browser,
// und in die gewählte Datei, falls «Speichern unter» einen Ort bekommen hat). Projektdaten: Klick auf den Projektnamen; Einstellungen,
// Bürostandards, Bauteiltypen, Stifte: Register Grundlagen (mod/menue7.js); Logo fest «BAUZENTRO | CAD».
function menuDatei(){const m=$('#dmenuL');const L=plist();
 const BZ=C.bzSpeicher&&C.bzSpeicher.aktiv;
 m.innerHTML=`<button data-dm="neu-leer" title="Neues, leeres Projekt (das aktuelle bleibt unter «Zuletzt geöffnet»)">Neu</button>
<button data-dm="open" title="Projektdatei .bzcad öffnen">Öffnen …</button>
<button data-dm="saveas" title="Projektdatei .bzcad an einem Ort deiner Wahl speichern">Speichern unter …</button>${BZ?'<button data-dm="staende" title="Frühere Stände dieses Projekts aus BAUZENTRO anschauen und zurückholen">Frühere Stände …</button>':''}
<button data-dm="zul" class="dmzul"${L.length?'':' disabled'} title="${L.length?'Zuletzt geöffnete Projekte':'Noch keine Projekte'}">Zuletzt geöffnet<kbd>▸</kbd></button>`+
 (L.length?`<div class="dmsub" role="menu">`+L.map(x=>`<button data-dmz="${esc(x.id)}" title="${esc(x.datei?'Datei '+x.datei:'im Browser')}"><span>${x.nr?`<b>${esc(x.nr)}</b> `:''}${esc(x.name)}</span><kbd>${new Date(x.zeit).toLocaleDateString('de-CH')} ${zeit(x.zeit)}</kbd></button>`).join('')+'</div>':'');
 const r=$('#dmenu').getBoundingClientRect();m.style.left=r.left+'px';m.style.top=(r.bottom+4)+'px';m.classList.add('on')}
$('#dmenu').onclick=e=>{e.stopPropagation();const m=$('#dmenuL');if(m.classList.contains('on'))m.classList.remove('on');else menuDatei()};
$('#dmenuL').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const m=$('#dmenuL');
 if(b.dataset.dm==='zul'){e.stopPropagation();m.classList.toggle('zulon');return}// mod:menue7 Untermenü
 m.classList.remove('on','zulon');const a=b.dataset.dm;
 if(b.dataset.dmz)return zuletzt(b.dataset.dmz);
 if(a==='staende')C.bzSpeicher.fruehere();else if(a==='neu-leer')neu('leer');else if(a==='neu-bsp')neu('bsp');else if(a==='open')$('#rbfile').click();else if(a==='save')speichern();else if(a==='saveas')speichernUnter()});// mod:menue7
document.addEventListener('click',e=>{if(!e.target.closest('#dmenuL,#dmenu'))$('#dmenuL').classList.remove('on','zulon');if(!e.target.closest('#rbctx,#rbren'))ctxZu()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopPropagation();if(e.shiftKey)speichernUnter();else speichern()}
 if(e.key==='Escape'){$('#dmenuL').classList.remove('on');ctxZu()}},true);
function projektdaten(){if(H.pbClick.some(f=>{try{return f('pkd','open',null)}catch(e){return false}}))return;
 C.frage('Projektname:',{wert:pk().projekt||'',ok:'Übernehmen'}).then(n=>{if(n){pk().projekt=n;C.commit()}})}// mod:artif
$('#pjname').onclick=projektdaten;
RB.datei={speichern,speichernUnter,neu,zuletzt,oeffnenDatei,get file(){return PJ.file},list:plist,kopf:head};

/* ---------- Rechtsklick in der Planliste ---------- */
const VIEWRX=/^([lsa]|sit|det|abw):/;
let CTX=null;
function ctxZu(){const m=$('#rbctx');if(m)m.classList.remove('on');CTX=null}
const sheets=()=>C.sheets?C.sheets():(C.M.sheets||[]);
function ops(key){const [k,v]=key.split(/:(.*)/s),M=C.M,o={open:true,blatt:VIEWRX.test(key)};
 if(k==='l'){const L=C.lvOf(v);if(L){o.name=L.name;o.ren=n=>lvUmbenennen(L,n);o.dup=()=>{if(C.bedienung&&C.bedienung.geschossNeu)return C.say(C.bedienung.geschossNeu(1,true,v));C.say('Duplizieren braucht mod/bedienung.')};if(M.levels.length>1)o.del=()=>delLevel(v)}}
 else if(k==='s'){const q=(M.secs||[]).find(x=>x.id===v);if(q){o.name='Schnitt '+q.id;o.dup=()=>dupSec(q);if(M.secs.length>1)o.del=()=>delSec(q)}}
 else if(k==='p'){const S=sheets().find(x=>x.id===v);if(S){o.name=S.name;o.blatt=false;o.ren=n=>{S.name=n;C.commit()};o.dup=()=>dupSheet(S);o.del=()=>{M.sheets=sheets().filter(x=>x!==S);if(M.curSheet===S.id)M.curSheet=null;if(C.LSEL!==undefined)C.LSEL=null;C.commit();C.say('Plan '+S.nr+' gelöscht.')}}}
 else if(k==='det'){const L=M.details||[],d=L.find(x=>x.id===v);if(d){o.name=d.name||'';o.ren=n=>{d.name=n;C.commit()};o.dup=()=>{const n=L.reduce((m,x)=>Math.max(m,x.nr||0),0)+1,c=JSON.parse(JSON.stringify(d));c.id='D'+n+'_'+Date.now().toString(36).slice(-3);c.nr=n;L.push(c);C.commit();C.say('Detail '+n+' als Kopie angelegt.')};o.del=()=>{M.details=L.filter(x=>x!==d);dropVps(key);C.commit();C.say('Detail gelöscht.')}}}
 else if(k==='abw'){const L=M.abw||[],a=L.find(x=>x.id===v);if(a){o.dup=()=>{const c=JSON.parse(JSON.stringify(a));c.id='A'+(L.reduce((m,x)=>Math.max(m,+x.id.slice(1)||0),0)+1);L.push(c);C.commit();C.say('Wandabwicklung als Kopie angelegt.')};o.del=()=>{M.abw=L.filter(x=>x!==a);dropVps(key);C.commit();C.say('Wandabwicklung gelöscht.')}}}
 const ext=RB.ctx[k];if(ext)Object.assign(o,typeof ext==='function'?ext(v,key)||{}:ext);
 if(/\+$/.test(k)){o.blatt=false;o.plus=true}return o}
function dropVps(v){for(const S of sheets())S.vps=(S.vps||[]).filter(p=>p.v!==v)}
function delLevel(id){const M=C.M,L=C.lvOf(id);if(!L||M.levels.length<2)return;C.syncView();
 for(const k of C.KINDS)if(M.store&&Array.isArray(M.store[k]))M.store[k]=M.store[k].filter(e=>e.lv!==id);
 const i=M.levels.indexOf(L);M.levels.splice(i,1);for(const l of M.levels)if(l.z>L.z)l.z=+(l.z-L.h).toFixed(4);
 dropVps('l:'+id);if(M.cur===id)M.cur=(M.levels[Math.max(0,i-1)]||M.levels[0]).id;C.sel=null;C.hl.clear();C.buildView();C.commit();C.say('Geschoss «'+L.name+'» mit allen Bauteilen gelöscht. Rückgängig mit Ctrl+Z.')}
function dupSec(q){const M=C.M;let id='A';for(let c=65;c<91;c++){id=String.fromCharCode(c);if(!M.secs.some(x=>x.id===id))break}
 const u=[q.b[0]-q.a[0],q.b[1]-q.a[1]],l=Math.hypot(u[0],u[1])||1,n=[-u[1]/l,u[0]/l];const c=JSON.parse(JSON.stringify(q));c.id=id;c.a=[q.a[0]+n[0],q.a[1]+n[1]];c.b=[q.b[0]+n[0],q.b[1]+n[1]];
 M.secs.push(c);C.commit();C.say('Schnitt '+id+' als Kopie von '+q.id+' (1 m daneben). Im Grundriss an den richtigen Ort ziehen.')}
function delSec(q){const M=C.M;M.secs=M.secs.filter(x=>x!==q);if(M.secA===q.id)M.secA=M.secs[0].id;dropVps('s:'+q.id);if(C.viewMode==='schnitt')setView('plan');C.commit();C.say('Schnitt '+q.id+' gelöscht.')}
function dupSheet(S){const L=sheets(),c=JSON.parse(JSON.stringify(S)),t=Date.now().toString(36);c.id='P'+t;c.nr=String(L.reduce((m,x)=>Math.max(m,parseInt(x.nr)||0),100)+1);c.name=S.name+' (Kopie)';
 (c.vps||[]).forEach((v,i)=>v.id='V'+t+i);L.splice(L.indexOf(S)+1,0,c);C.commit();C.say('Plan '+c.nr+' «'+c.name+'» als Kopie angelegt.')}
function aufBlatt(v,sid){const M=C.M;let S=sid==='+'?null:sheets().find(x=>x.id===sid);if(!S){S=C.newSheet('A1');}
 const cur=M.curSheet,s0=C.scale;M.curSheet=S.id;C.vpAdd(v);C.scale=s0;if(C.viewMode!=='layout')M.curSheet=cur||S.id;C.save();C.pbUI();C.renderPlan()}
function ctxShow(it,x,y){const key=it.dataset.pb,o=ops(key);CTX={key,it,o};const m=$('#rbctx');
 const B=(a,t,ok,extra='')=>`<button data-cx="${a}" ${ok?'':'disabled'} ${extra}>${t}</button>`;
 m.innerHTML=`<h5>${esc(it.textContent)}</h5>`+B('open',o.plus?'Ausführen':'Öffnen',true)+(o.plus?'':B('ren','Umbenennen …',!!o.ren,o.ren?'':'title="Dieser Eintrag hat einen festen Namen"')+B('dup','Duplizieren',!!o.dup)+B('del','Löschen …',!!o.del,'class="rot"')+'<hr>'+B('blatt','Auf Planblatt einfügen ▸',!!o.blatt));
 m.classList.add('on');const r=m.getBoundingClientRect();m.style.left=Math.min(x,innerWidth-r.width-6)+'px';m.style.top=Math.min(y,innerHeight-r.height-6)+'px'}
$('#pbtree').addEventListener('contextmenu',e=>{const it=e.target.closest('[data-pb]');if(!it)return;e.preventDefault();ctxShow(it,e.clientX,e.clientY)});
$('#rbctx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!CTX||b.disabled)return;e.stopPropagation();const {key,it,o}=CTX,m=$('#rbctx'),a=b.dataset.cx;
 if(a==='open'){ctxZu();const li=document.querySelector(`#pbtree [data-pb="${CSS.escape(key)}"]`)||it;pbRun(li);return}
 if(a==='ren'){ctxZu();rename(key,o);return}
 if(a==='dup'){ctxZu();o.dup();return}
 if(a==='del'){m.innerHTML=`<p class="frage">«${esc(it.textContent)}» wirklich löschen?</p><button data-cx="delok" class="rot">Ja, löschen</button><button data-cx="no">Abbrechen</button>`;return}
 if(a==='delok'){ctxZu();o.del();return}if(a==='no'){ctxZu();return}
 if(a==='blatt'){const L=sheets();m.innerHTML=`<h5>Auf Planblatt einfügen</h5>`+L.map(S=>`<button data-cx="bl" data-sid="${esc(S.id)}">${esc(S.nr+' '+S.name)}<kbd>${esc(S.fmt||'')}</kbd></button>`).join('')+`<button data-cx="bl" data-sid="+">+ Neues Planblatt</button>`;return}
 if(a==='bl'){ctxZu();aufBlatt(key,b.dataset.sid)}});
function rename(key,o){const li=document.querySelector(`#pbtree [data-pb="${CSS.escape(key)}"]`);if(!li)return;const r=li.getBoundingClientRect();
 let inp=$('#rbren');if(!inp){inp=document.createElement('input');inp.id='rbren';document.body.appendChild(inp)}
 inp.value=o.name||li.textContent;inp.style.cssText=`left:${r.left}px;top:${r.top-2}px;width:${Math.max(140,r.width)}px;display:block`;inp.focus();inp.select();
 const done=ok=>{inp.onkeydown=inp.onblur=null;inp.style.display='none';const v=inp.value.trim();if(ok&&v&&v!==o.name){if(o.ren(v)!==false)C.say('Umbenannt in «'+v+'».')}};
 inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')done(true);else if(e.key==='Escape')done(false)};inp.onblur=()=>done(true)}
RB.ops=ops;

/* ---------- rechte Spalte nur bei Bedarf ---------- */
let SIDEPIN=false;try{SIDEPIN=localStorage.getItem('bzcad-side')==='1'}catch(e){}
function sideNeed(){if(SIDEPIN)return true;if(C.viewMode==='layout')return true;if(C.sel||(C.hl&&C.hl.size))return true;const p=$('#props');if(!p)return false;
 const sub=p.querySelector('.sub');return !(sub&&/^Nichts gewählt/.test(sub.textContent))&&p.textContent.trim()!==''}
function sideSet(open){const zu=document.body.classList.contains('rbzu');if(zu===!open)return;const sv=C.svg,W0=sv?sv.clientWidth:0;
 document.body.classList.toggle('rbzu',!open);document.body.classList.toggle('rbside',open);const W1=sv?sv.clientWidth:0;const vm=C.viewMode;
 // Plan bleibt am Ort: Mitte um die halbe Breitenänderung nachführen
 if(W0&&W1&&W0!==W1&&vm!=='layout'&&vm!=='d3'&&C.pv&&C.pv.s)C.pv.cx-=(W0-W1)/(2*C.pv.s)}
(H.vorWahl=H.vorWahl||[]).push(id=>{if(id)sideSet(true)});// mod:tempo rechte Spalte vor dem Zeichnen öffnen
function sideUpd(){sideSet(sideNeed());const t=$('#sidetog');if(t){const f=document.querySelectorAll('#checks .chk.f').length,w=document.querySelectorAll('#checks .chk.w').length;
  t.innerHTML=`<span>Eigenschaften · Prüfung</span>${f?`<b title="${f} Fehler">${f}</b>`:w?`<b class="w" title="${w} Hinweise">${w}</b>`:''}`}
 const x=$('#sidex');if(x)x.style.display=SIDEPIN?'':'none'}
{const s=$('#side');s.insertAdjacentHTML('afterbegin','<button type="button" id="sidetog" title="Eigenschaften, Prüfung und Kennzahlen einblenden"></button>');
 const h=s.querySelector('h3');if(h)h.insertAdjacentHTML('afterbegin','<button type="button" id="sidex" title="Spalte ausblenden (erscheint wieder, sobald etwas gewählt ist)">›</button>');
 $('#sidetog').onclick=()=>{SIDEPIN=true;try{localStorage.setItem('bzcad-side','1')}catch(e){}sideUpd()};
 $('#sidex').onclick=e=>{e.stopPropagation();SIDEPIN=false;try{localStorage.setItem('bzcad-side','')}catch(_){}sideUpd()};
 new MutationObserver(()=>sideUpd()).observe($('#props'),{childList:true})}
document.body.classList.add('rbzu');

/* ---------- Start: Elemente umhängen, Leiste füllen ---------- */
H.start.push(()=>{const fix=$('#rbfix'),vb=$('#vbar');
 // Projektvorlage in die Kopfzeile, Phase/Variante/Darstellung/Massstab/+ Geschoss in die feste Leiste
 const pj=$('#proj');if(pj){pj.title='Projekt aus Vorlage laden (ersetzt das aktuelle Modell)';$('#pjst').after(pj)}
 // mod:register Massketten/Fensterbeschr. nicht mehr als eigene Knöpfe (ein Knopf «Beschriftung»): unsichtbar ablegen, der Kern braucht sie
 {let hid=$('#rbhid');if(!hid){hid=document.createElement('div');hid.id='rbhid';hid.hidden=true;document.body.appendChild(hid)}for(const id of ['chn','fbs']){const b=mv(id);if(b)hid.appendChild(b)}}
 if(GROUPS['Gelände'])GROUPS['Gelände']=['Lage','Terrain','Höhen'];// mod:register Geometer/DTM → Import
 const tp=mv('tmProj');if(tp){tp.classList.remove('ib');tp.classList.add('rbb');tp.innerHTML=svgI(IC.team)+'<span>Team, Verlauf</span>';tp.title='Projekt mit anderen: Zusammenführen, Live-Abgleich, Verlauf, Schnittstelle';
  tp.addEventListener('click',()=>{const m=$('#tmMenu');if(!m)return;const r=tp.getBoundingClientRect();m.style.left=Math.min(r.left,innerWidth-260)+'px';m.style.right='auto';m.style.top=(r.bottom+4)+'px'})}
 if(vb&&fix){for(const el of [...vb.children])fix.appendChild(el);vb.remove();fix.id='vbar';}
 // Hinweistext und Beschriftung des Knopfs Aa
 const lb=$('#lbl');if(lb){lb.title='Beschriftung der Symbole oben ein/aus';const set=()=>rb.classList.toggle('nolbl',$('#tools').classList.contains('nolbl'));lb.addEventListener('click',()=>setTimeout(set,0));set()}
 setTab(TAB);render();head();sideUpd()});
H.refresh.push(()=>{render();checkSaved();head();sideUpd()});
new MutationObserver(()=>render()).observe($('#expm'),{childList:true});

// Geschoss umbenennen: Name und Bedeutung gehören zusammen (Christian 26.12.2026: «statt Untergeschoss Erdgeschoss geschrieben, es schreibt aber
// immer noch Keller im Plan … wenn ich Geschoss darunter wähle, kommt 2. UG»). «Erdgeschoss» = OK FB ±0.00: das Geschoss rückt mit allem auf ±0.00,
// Raumnamen und «Geschoss darunter» folgen. Zwei Erdgeschosse gibt es nicht.
function lvUmbenennen(L,n){const M=C.M,EGR=/^\s*erdgeschoss\s*$/i;
 if(EGR.test(n)){const andere=M.levels.find(x=>x!==L&&(x.id==='EG'||/erdgeschoss/i.test(x.name||'')));
  if(andere){C.say(`Es gibt schon ein Erdgeschoss («${andere.name}»). Zuerst jenes umbenennen, z. B. in «Obergeschoss».`);return false}
  L.name=n.trim();const z0=C.kz0?C.kz0():0;if(Math.abs(L.z-z0)>.005&&C.grundlagen&&C.grundlagen.setKote){C.grundlagen.setKote(L.id,z0);C.say(`«${L.name}» liegt jetzt auf ±0.00 (OK fertig Boden), alles im Geschoss ist mitgerückt.`);return false}}
 else L.name=n;C.commit()}
