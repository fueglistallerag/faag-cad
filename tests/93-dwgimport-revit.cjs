// mod:dwgimport – Revit-Export eines echten Büroplans (Umbau EFH, Bestand/Abbruch/Neu) übernehmen (Christian 17.12.2026):
// Wände aus unterbrochenen Schraffuren (durchgehend durch Öffnungen, Ecken verbunden), Öffnungen aus Revit-Blocknamen
// (Breite x Höhe), Raumstempel (nur Name, BF als Kontrolle), Plankopf/Koten/Notizen keine Räume, Layer aus dem Inhalt geraten,
// Phase aus der Farbe (gelb Abbruch, rot Neu), kurze Prüfliste. Fixture tests/fixtures/revit-umbau.dxf ist frei erfunden.
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
const FX=f=>path.join(__dirname,'fixtures',f);
const fail=m=>{throw new Error(m)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const ev=f=>p.evaluate(f);
const laden=async f=>{const [c]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await c.setFiles(f)};
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
await p.selectOption('#phsel','umbau');await p.waitForTimeout(300);
await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);
await laden(FX('revit-umbau.dxf'));
await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.dwg,null,{timeout:30000});
const d=await ev(()=>{const D=UNTERLAGE.det,L=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return{rev:!!D.rev,w:D.walls.length,len:D.walls.map(w=>Math.round(L(w)*100)/100),t:D.walls.map(w=>Math.round(w.t*1000)/10),
 ph:D.walls.map(w=>w.ph||''),fe:D.open.filter(o=>o.kind==='fenster').map(o=>o.wd+(o.ph||'')),tu:D.open.filter(o=>o.kind==='tuer').map(o=>o.wd),
 r:D.rooms.map(r=>r.n),ra:D.rooms.map(r=>r.a),neu:D.rooms.map(r=>r.neu||''),pr:D.pr.map(x=>x.t),
 lay:Object.fromEntries([...document.querySelectorAll('[data-dwl]')].map(s=>[s.dataset.dwl,s.value])),lg:document.querySelectorAll('.dwlg').length}});
console.log('erkannt',JSON.stringify(d));
if(!d.rev)fail('Revit-Export nicht erkannt');
// Layer aus dem Inhalt: L2 = Bauteile gemischt, T2 = Text, Viewport/Bauteilliste aus
const L=d.lay;if(L.L2!=='bauteile'||L.T2!=='text'||L._VZVPORT!=='aus'||L['Grafik der Bauteilliste']!=='aus'||!d.lg)fail('Layer-Vorschlag '+JSON.stringify(L)+' '+d.lg);
// Wände: 4 Aussenwände je ein Stück durch die Fenster (10 m / 8 m), keine Splitter
if(d.w<7||d.w>10)fail('Anzahl Wände '+d.w);
if(d.len.some(l=>l<.3))fail('Splitter unter 30 cm '+d.len);
if(d.len.filter(l=>l>=9.6).length<2||d.len.filter(l=>l>=7.6&&l<9.6).length<2)fail('Aussenwände nicht durchgehend '+d.len);
if(d.t.filter(t=>t===30).length!==4)fail('Stärken '+d.t);
if(!d.ph.includes('a')||!d.ph.includes('n'))fail('Phasen der Wände '+d.ph);
// Öffnungen: Breite aus dem Blocknamen
const tu=d.tu.map(w=>Math.round(w*100));if(!tu.includes(87)||!tu.includes(90)||!tu.includes(80))fail('Türbreiten '+tu);
if(d.fe.length<4||!d.fe.some(f=>/^1\.2/.test(f)))fail('Fenster '+d.fe);
if(!d.fe.some(f=>/a$/.test(f))||!d.fe.some(f=>/n$/.test(f)))fail('Fensterphasen '+d.fe);
// Räume: nur echte Namen mit BF, kein Plankopf, keine Koten/Notizen
for(const n of ['Wohnen','Küche','Zimmer','Bad'])if(!d.r.includes(n))fail('Raum fehlt '+n+' '+d.r);
if(d.r.some(n=>/Muster|Grundriss|Umbau|Carport|UK\.|OK\.|Planer|Parkett|Abrieb|Massstab|Bestand/i.test(n)))fail('Fremdtext als Raum '+d.r);
if(d.r.length>6)fail('zu viele Räume '+d.r);
if(!d.ra.includes(26.1)||!d.ra.includes(16.82)||!d.ra.includes(4.33))fail('BF '+d.ra);
if(!d.neu.some(n=>/Essen/.test(n))||!d.neu.includes('Büro'))fail('neue Raumnamen '+d.neu);
if(d.pr.length>10)fail('Prüfliste zu lang '+d.pr.length);
await p.screenshot({path:'/tmp/cadtest-dwg93-1.png'});
// Übernehmen im Umbau: Abbruch/Neu getrennt, Räume zwischen den Wänden
await p.click('[data-u="ok"]');await p.waitForTimeout(800);
const m=await ev(()=>{const M=CAD.M;return{w:M.walls.length,ab:M.walls.filter(w=>w.ab).length,n:M.walls.filter(w=>w.ph==='n').length,
 o:M.open.length,oab:M.open.filter(o=>o.ab).length,on:M.open.filter(o=>o.ph==='n').length,tu:M.open.filter(o=>o.kind==='tuer').map(o=>Math.round(o.w*100)),
 r:M.rooms.map(r=>r.name),ans:document.querySelector('#ans').textContent}});
console.log('übernommen',JSON.stringify(m));
if(m.w!==d.w||m.ab<1||m.n<1)fail('Wände übernommen '+JSON.stringify(m));
if(m.oab<1||m.on<1||m.o<7)fail('Öffnungen übernommen '+JSON.stringify(m));
if(!m.tu.includes(87)||!m.tu.includes(90))fail('Türbreite im Modell '+m.tu);
for(const n of ['Wohnen','Küche','Bad'])if(!m.r.includes(n))fail('Raum im Modell fehlt '+n+' '+m.r);
await p.click('[data-t="sel"]').catch(()=>{});await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/cadtest-dwg93-2.png'});
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
