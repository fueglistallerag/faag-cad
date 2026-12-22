// Pläne digitalisieren (Christian 14.12.2026): Scan laden, Massstab automatisch (Scanauflösung + Wandstärken),
// schraffierte Wände, Türen mit Bogen, Fenster erkennen, als Bestand mit echter Stärke übernehmen, vermassen, «?» bestätigen
const {oeffnen}=require('./hilfe.cjs');const {ulMenu}=require('./ul-hilfe.cjs');const path=require('path');
const FX=f=>path.join(__dirname,'fixtures',f);
const fail=m=>{throw new Error(m)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const ev=f=>p.evaluate(f);
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);
{const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles(FX('scan-bestand-50.png'))}
await p.waitForSelector('image[data-ul]');
const u0=await ev(()=>({dpi:UNTERLAGE.cur().dpi,cal:UNTERLAGE.cur().cal}));if(u0.dpi!==200)fail('Scanauflösung nicht gelesen '+u0.dpi);
// ohne Massstab erkennen: 1:50 aus Wandstärken + 200 dpi – mod:unterlage2: gleich beim Laden, gesperrt
await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.walls.length,null,{timeout:60000});
const d=await ev(()=>{const D=UNTERLAGE.det,u=UNTERLAGE.cur();return{msst:u.msst,src:u.calSrc,w:D.walls.length,ext:D.walls.filter(w=>w.ext).length,
 t:D.walls.map(w=>Math.round(w.t*100)),tu:D.open.filter(o=>o.kind==='tuer'&&!o.art).length,fe:D.open.filter(o=>o.kind==='fenster').length,hp:D.open.filter(o=>o.hp).length,
 L:D.walls.map(w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])).reduce((a,b)=>Math.max(a,b),0)}});
console.log('erkannt',JSON.stringify(d));
if(d.msst!==50||d.src!=='auto')fail('Massstab nicht 1:50 erkannt');
if(d.w<6||d.ext<4)fail('zu wenig Wände');if(d.tu<2)fail('Türen fehlen');if(d.fe<3)fail('Fenster fehlen');if(d.hp<2)fail('Türanschlag fehlt');
// Aussenwand 10 m aussen = 9.70 m Achse, 30 cm; Innenwände 12 cm (± 3 cm)
if(Math.abs(d.L-9.7)>.1)fail('Länge Aussenwand '+d.L);if(!d.t.some(t=>Math.abs(t-30)<=4))fail('Stärke Aussenwand');if(!d.t.some(t=>Math.abs(t-12)<=3))fail('Stärke Innenwand');
if(!await p.isVisible('#ul_info'))fail('Info Massstab fehlt');if(!(await p.textContent('#ul_info')).includes('1:50'))fail('Info ohne 1:50');
await p.screenshot({path:'/tmp/cadtest-digital-1.png'});
// Übernehmen: Bestand, eigene Wandtypen, Türen mit Anschlag aus dem Bogen, Räume, Masse
await p.click('[data-u="ok"]');await p.waitForTimeout(500);
const m=await ev(()=>{const M=CAD.M;return{w:M.walls.length,b:M.walls.every(w=>w.ph==='b'),typ:[...new Set(M.walls.map(w=>w.type))],imp:Object.keys(M.wtImport||{}),
 o:M.open.length,ob:M.open.every(o=>o.ph==='b'),sw:M.open.filter(o=>o.kind==='tuer').map(o=>o.hinge+o.swing),r:M.rooms.length,dims:CAD.innenmass.layout(M.cur).length,
 aw:M.walls.filter(w=>CAD.WT[w.type].aw).length,chain:(CAD.autoDims(M.cur)||'').length}});
console.log('übernommen',JSON.stringify(m));
if(m.w<6||!m.b)fail('Wände nicht als Bestand');if(!m.typ.every(t=>/^B[AI]\d+$/.test(t)))fail('Wandtypen '+m.typ);if(!m.imp.length)fail('Typen nicht im Modell');
if(m.o<5||!m.ob)fail('Öffnungen');if(m.r<3)fail('Räume '+m.r);if(!m.dims)fail('Innenmasse fehlen');if(m.aw<4||m.chain<200)fail('Aussenmasse fehlen');
await p.screenshot({path:'/tmp/cadtest-digital-2.png'});
// «?» markieren, auswählen, «Stimmt so»
const id=await ev(()=>{const w=CAD.M.walls[0];w.pruef='Test';CAD.commit();return w.id});await p.waitForTimeout(900);
// mod:plausi «?» erscheint erst am angewählten Bauteil (ruhige Marken)
if(await ev(()=>document.querySelectorAll('#svg [data-pruef]').length))fail('Markierung ohne Anwählen');
await ev(new Function(`CAD.select(${JSON.stringify(id)})`));await p.waitForTimeout(400);
if(!await ev(()=>document.querySelectorAll('#svg [data-pruef]').length))fail('Markierung fehlt');
await p.click('[data-pruefok]');await p.waitForTimeout(200);
if(await ev(new Function(`return !!CAD.M.walls.find(w=>w.id===${JSON.stringify(id)}).pruef`)))fail('Stimmt so wirkt nicht');
// rückgängig: alles weg
for(let i=0;i<3&&await ev(()=>CAD.M.walls.length);i++){await p.keyboard.press('Control+z');await p.waitForTimeout(200)}
if(await ev(()=>CAD.M.walls.length))fail('rückgängig');
// Massstab-Knöpfe: 1:100 → Unterlage doppelt so gross, neu erkannt
await p.click('[data-u="erk"]');await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.walls.length,null,{timeout:60000});
const s50=await ev(()=>UNTERLAGE.cur().s);
await ulMenu(p,'Massstab 1:','1:100');/* mod:unterlage2 Massstab im Rechtsklick */await p.waitForFunction(()=>UNTERLAGE.cur().msst===100,null,{timeout:60000});await p.waitForTimeout(1500);
const s100=await ev(()=>UNTERLAGE.cur().s);if(Math.abs(s100/s50-2)>.01)fail('Massstab-Knopf '+s50+' '+s100);
if(await ev(()=>UNTERLAGE.cur().calSrc)!=='hand')fail('Massstab von Hand nicht gemerkt');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
