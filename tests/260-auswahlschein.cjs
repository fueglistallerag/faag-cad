// Auswahlschein (mod/auswahl.js): vier Lieferantenlayouts als PDF lesen (erfundene Daten), Räume zuordnen, Varianten nicht vorwählen,
// korrigieren und übernehmen; keine Preise und Personennamen im Projekt.
const {oeffnen}=require('./hilfe.cjs');
const JOHO=['JOHO Baukeramik','Auswahlschein','Objekt: EFH Muster','Strasse: Musterstrasse 5','Ort: 1234 Musterhausen','Pos Art-Nr. / Bezeichnung Muster Menge ME Bruttopreis CHF','Boden Wohnen','Variante 1','1 188/12030.054-00 N7b 1.000 m2 64.00','Feinsteinzeug','Holzoptik, hellbraun, matt, 30/120 cm, rektifiziert, R10 A, Stärke 9 mm','Variante 2','2 292/18022.000-00 O15a 1.000 m2 77.00','Feinsteinzeug','Holzoptik, hellbraun, matt, 22.5/180 cm, rekt., R10, V3, Stärke 9 mm','Boden: Alle Nassräume','Wände: Wandteile Nassräume','3 113/6060.051-00 N6a 1.000 m2 70.00','Feinsteinzeug','Steinoptik, grau, matt, 60/60 cm, rektifiziert, R10 A+B, V3, Stärke','9 mm','Aussenplatte 2 cm','4 423/12060.002-00 G38a 1.000 m2 68.00','Aussenplatten Feinsteinzeug','Schieferoptik, grau, 60/120cm, rektifiziert, R11, V3, Stärke 20','mm','- Preise exkl. MwSt.'];
const HUG=['Hug Baustoffe AG','Auswahl vom 26.09.2025','Bodenbelag für Wohnen, Essen, Küche, Zimmer,','Vorrat im EG:','3 306.00005 140.00 / M2','3-Schicht Parkett Eiche Muster nat.','gebürstet 4V 13.5/240/2200 mm','Landhausdiele geölt NS ca 3.5 mm','Sockel:','5 306.00098 6.50 / ST','Sockelleiste foliert weiss','RAL9016 12/40/2400 mm','1. Variante Div. Formate:','6 029.00177 52.65 / M2','FSTZ Rauchgrau nat. ungl. rekt. 30/60/0.8 cm','stehend mit Kreuzfugen verlegt','(Wand)'];
const RICH=['Richner','BR Bauhandel AG','Dusche / WC','Boden','170.00 9056195 Muster-35 (Collection) Bodenplatte M2 45.95','monokalibriert','298x598x9 mm FSTZ unglas','hellbraun matt (V2)','Wand','200.00 9056196 Muster-36 (Collection) Bodenplatte M2 45.95','monokalibriert','198x598x9 mm FSTZ unglas'];
const PARK=['Parkettgalerie','Verlege-Bild: Schiffsboden','22.09.2023 ca. 75 m2 Parkettgalerie 033 Langstab','Petra Beispiel Eiche Muster, gebürstet gefast 4F','Naturöl','2200 x 222 x 14/3.6 mm 182.00','2200 x 182 x 14/3.6 mm 172.00','Reinigungsmittel mit Pflegeanleitung'];
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const pg=await b.newPage(),pdf=async(L,name)=>{await pg.setContent('<body style="font:10px Arial">'+L.map(z=>`<div style="height:14px">${z}</div>`).join(''));return{name,mimeType:'application/pdf',buffer:await pg.pdf({format:'A4'})}};
const lade=async F=>{await p.evaluate(()=>CAD.auswahl.oeffnen());const w=p.waitForEvent('filechooser');await p.click('[data-aw="datei"]');await (await w).setFiles(F);await p.waitForSelector('[data-aw="ok"]');return p.evaluate(()=>CAD.auswahl.D.I.map(q=>({...q,rb:[...q.rb].map(i=>CAD.M.rooms.find(r=>r.id===i).name),rw:[...q.rw].map(i=>CAD.M.rooms.find(r=>r.id===i).name)})))};
await p.evaluate(()=>{CAD.RB.render&&CAD.RB.render()});ok(await p.evaluate(()=>[].concat(...CAD.RB.extra.map(f=>typeof f==='function'?f():f)).some(k=>k&&k.label==='Auswahlschein laden')),'Knopf «Auswahlschein laden» in der Leiste');

// 1) Platten, Layout Joho
let L=await lade([await pdf(JOHO,'joho.pdf')]);ok(L.map(q=>[q.b,q.h,q.d].join('/')).join(' ')==='0.3/1.2/0.009 0.225/1.8/0.009 0.6/0.6/0.009 0.6/1.2/0.02','Formate und Stärken '+L.map(q=>[q.b,q.h,q.d].join('/')).join(' '));
ok(!L[0].on&&!L[1].on&&L[0].va==='Variante 1','zwei Varianten: keine vorgewählt');
ok(L[2].on&&L[2].rb.join()==='Dusche/WC,Bad'&&L[2].rw.join()==='Dusche/WC,Bad','Nassräume Boden und Wände: '+L[2].rb+' | '+L[2].rw);
ok(L[3].aussen&&!L[3].on&&!L[3].rb.length,'Aussenplatte nicht in Innenräumen');ok(L[2].fu===null&&!L[2].vb,'Fuge und Verlegung stehen nicht im Schein: offen');
// 2) Parkett und Sockel, Layout HUG
L=await lade([await pdf(HUG,'hug.pdf')]);ok(L.length===2&&L[0].art==='parkett'&&L[0].b===.24&&L[0].h===2.2&&L[0].d===.0135,'Parkett 24/220, Sockelleiste nicht als Belag '+JSON.stringify(L.map(q=>[q.art,q.b,q.h,q.d,q.name,q.raum])));
ok(L[0].on&&L[0].rb.join()==='Wohnen/Essen,Küche,Zimmer 1','Räume nur im EG: '+L[0].rb);ok(L[1].wand&&!L[1].boden&&L[1].stehend&&L[1].vb==='kreuz'&&!L[1].on,'(Wand), stehend, Kreuzfugen, ohne Raum nicht vorgewählt');
// 3) Layout Richner: Raum, dann Boden/Wand
L=await lade([await pdf(RICH,'richner.pdf')]);ok(L.length===2&&L[0].rb.join()==='Dusche/WC'&&!L[0].rw.length&&L[1].rw.join()==='Dusche/WC'&&!L[1].rb.length&&L[1].b===.198,'Boden und Wand getrennt '+JSON.stringify(L.map(q=>[q.b,q.rb,q.rw])));
// 4) Parkettgalerie: kein Raum im Schein
L=await lade([await pdf(PARK,'parkett.pdf')]);ok(L.length===2&&L.every(q=>q.art==='parkett'&&q.vb==='schiff'&&!q.on&&!q.rb.length)&&L[1].b===.182,'zwei Breiten, Schiffsboden, kein Raum angekreuzt');
ok(!/Petra|182\.00/.test(L.map(q=>q.name).join()),'weder Beraterin noch Preis in der Bezeichnung: '+L[0].name);

// 5) korrigieren und übernehmen
const wo=await p.evaluate(()=>CAD.M.rooms.find(r=>r.name==='Wohnen/Essen').id);
await p.click('[data-aw="ok"]');ok(/ankreuzen/.test(await p.textContent('[data-awe]')),'ohne Auswahl: Meldung');
await p.click('[data-awo="1"]');ok(await p.evaluate(()=>CAD.auswahl.D.I[1].on),'zweite Variante angekreuzt');
await p.evaluate(()=>{const q=CAD.auswahl.D.I;q[0].rb.clear();q[1].rb.clear();CAD.auswahl.malen()});await p.click(`[data-awx="1:rb:${wo}"]`);await p.fill('[data-awi="1:b"]','20');await p.keyboard.press('Tab');
await p.click('[data-awo="0"]');if(!await p.evaluate(w=>CAD.auswahl.D.I[0].rb.has(w),wo))await p.click(`[data-awx="0:rb:${wo}"]`);await p.click('[data-aw="ok"]');ok(/zwei Beläge/.test(await p.textContent('[data-awe]')),'gleicher Raum zweimal: Meldung');
await p.click('[data-awo="0"]');await p.click('[data-aw="ok"]');
let q=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.name==='Wohnen/Essen');return{b:r.bod,bel:CAD.M.bel,j:JSON.stringify(CAD.M.bel)}});ok(q.b&&q.b.b===.2&&q.b.h===2.2&&q.bel.length===1&&!/182\.00|Petra|Musterstrasse/.test(q.j),'übernommen mit korrigierter Breite, ohne Preis und Namen');
// 6) Schein mit Text, aber ohne Format; Text einfügen
await p.evaluate(()=>CAD.auswahl.oeffnen());await p.fill('[data-awtxt]','Boden Küche\nFeinsteinzeug grau 45 x 90 cm Halbverband Fuge 2 mm');await p.click('[data-aw="text"]');
q=await p.evaluate(()=>{const d=CAD.auswahl.D.I[0];return[d.b,d.h,d.vb,d.fu,d.on,d.rb.size]});ok(q.join()==='0.45,0.9,halb,0.002,true,1','eingefügter Text '+q);await p.click('[data-aw="zu"]');
L=await lade([await pdf(['&nbsp;'],'scan.pdf')]);ok(L.length===1&&L[0].hand&&/Scan/.test(await p.textContent('#awd .warn')),'Scan ohne Text: Meldung und leere Zeile zum Eintippen');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
