// mod:dwgimport – Plan eines fremden Büros (DXF/DWG) übernehmen, ohne abzuzeichnen (Christian 16.12.2026):
// Datei über «Datei laden» der Unterlage, Einheit aus den Massen, Layer nach Namen zugeordnet (änderbar, fürs Büro gemerkt),
// Vorschau mit Wänden/Fenstern/Tür/Treppe/Raumtexten und Prüfliste, Korrektur per Befehl, übernehmen als Bestand im Umbau,
// zwei Geschosse nebeneinander (Auswahl per Befehl und per Rahmen), DWG ohne Inhalt → klare Meldung.
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
const FX=f=>path.join(__dirname,'fixtures',f);
const fail=m=>{throw new Error(m)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const ev=f=>p.evaluate(f);
const cmd=async q=>{await p.click('#cmd');await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForTimeout(500);return p.textContent('#ans')};
const laden=async f=>{const [c]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await c.setFiles(f)};
const info=()=>ev(()=>{const D=UNTERLAGE.det;return{w:D.walls.length,t:D.walls.map(w=>Math.round(w.t*1000)/10),ext:D.walls.filter(w=>w.ext).length,
 fe:D.open.filter(o=>o.kind==='fenster').map(o=>o.wd),tu:D.open.filter(o=>o.kind==='tuer').map(o=>o.wd),hp:D.open.filter(o=>o.hp).length,st:D.stairs.length,
 r:D.rooms.map(r=>r.n),ra:D.rooms.map(r=>r.a),pr:D.pr.map(x=>x.t)}});
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
// 1) Eingang wie Scan: Werkzeug Unterlage › Datei laden
await p.werkzeug('unterlage');/* mod:menue7 */await p.waitForTimeout(200);
await laden(FX('fremd-grundriss.dxf'));
await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.dwg,null,{timeout:30000});
const u0=await ev(()=>{const u=UNTERLAGE.cur();return{f:u.dwg.f,src:u.dwg.fsrc,bb:u.dxf.bb,lay:Object.fromEntries([...document.querySelectorAll('[data-dwl]')].map(s=>[s.dataset.dwl,s.value]))}});
console.log('unterlage',JSON.stringify(u0));
if(u0.f!==.001||!/Mass/.test(u0.src))fail('Einheit mm nicht aus den Massen erkannt: '+u0.f+' '+u0.src);
if(Math.abs(u0.bb[2]-10)>.3)fail('Ausdehnung '+u0.bb);
const L=u0.lay;if(L['A-WALL']!=='wand'||L['A-GLAZ']!=='fenster'||L['A-DOOR']!=='tuer'||L['A-ANNO-TEXT']!=='text'||L['A-ANNO-DIMS']!=='mass'||L['Möbel']!=='aus'||L['A-FLOR-STRS']!=='treppe')fail('Layer-Zuordnung '+JSON.stringify(L));
if(await ev(()=>UNTERLAGE.cur().dxf.layers['Möbel'].on))fail('Möbel nicht ausgeblendet');
let d=await info();console.log('erkannt',JSON.stringify(d));
if(Math.abs(d.w-7)>1)fail('Wände '+d.w);if(d.ext!==4)fail('Aussenwände '+d.ext);
if(d.t.filter(t=>t===36.5).length!==4||d.t.filter(t=>t===12.5).length<2)fail('Stärken '+d.t);
if(d.fe.length!==2||d.fe.some(w=>Math.abs(w-1.2)>.02))fail('Fenster '+d.fe);if(d.tu.length!==1||Math.abs(d.tu[0]-.9)>.02||d.hp!==1)fail('Tür '+d.tu+' '+d.hp);
if(d.st!==1)fail('Treppe '+d.st);if(d.r.length<4||!d.r.includes('Wohnen')||!d.r.includes('Küche'))fail('Räume '+d.r);if(!d.ra.includes(31.8)||!d.ra.includes(12.3))fail('Flächen '+d.ra);
if(!d.pr.some(t=>/Diverses/.test(t)))fail('Prüfliste: Layer ohne Bedeutung fehlt '+d.pr);
if(!(await p.textContent('#dw_info')).includes('5 von 5 Massen'))fail('Massprüfung fehlt');
// Vorschau: farbige Wände über der grauen Originalzeichnung
const sv=await ev(()=>({det:document.querySelectorAll('#svg [data-det]').length,op:document.querySelectorAll('#svg [data-dop]').length,ul:document.querySelectorAll('#svg g[data-ul] path').length,raum:document.querySelectorAll('[data-dwraum]').length}));
if(sv.det!==d.w||sv.op!==3||!sv.ul||sv.raum<4)fail('Vorschau '+JSON.stringify(sv));
await p.screenshot({path:'/tmp/cadtest-dwg-1.png'});
// 2) Layer umstellen wirkt: «Diverses» = Wand Leichtbau → eine Wand 10 cm mehr; fürs Büro gemerkt
await p.selectOption('[data-dwl="Diverses"]','leicht');await p.waitForTimeout(500);
d=await info();if(d.w!==8||!d.t.includes(10))fail('Layer umstellen wirkt nicht '+JSON.stringify(d.t));
const typ10=await ev(()=>{const w=UNTERLAGE.det.walls.find(w=>Math.abs(w.t-.1)<.001);return w.type+' '+CAD.WT[w.type].layers.map(l=>l[0]).join('/')});if(!/^LW/.test(typ10))fail('Typ Leichtbau '+typ10);
if(await ev(()=>JSON.parse(localStorage.getItem('bzcad-dwgimport-layer-v1')||'{}').DIVERSES)!=='leicht')fail('nicht gemerkt');
if(d.pr.some(t=>/Diverses/.test(t)))fail('Prüfliste nicht nachgeführt');
// Wand-Layer ausblenden → keine Wände aus Linien mehr, nur noch die Schraffuren und die Leichtbauwand
await p.selectOption('[data-dwl="A-WALL"]','aus');await p.waitForTimeout(500);d=await info();if(d.w>=7||d.t.includes(36.5))fail('A-WALL aus wirkt nicht '+d.t);
await p.selectOption('[data-dwl="A-WALL"]','wand');await p.waitForTimeout(500);d=await info();if(d.w!==8)fail('A-WALL zurück '+d.w);
// 3) Korrektur per kurzem Befehl
let a=await cmd('wände 15');d=await info();if(!/Innenwände/.test(a)||d.t.filter(t=>t===15).length!==4||d.t.filter(t=>t===36.5).length!==4)fail('wände 15: '+a+' '+d.t);
a=await cmd('wände 12.5');d=await info();if(d.t.filter(t=>t===12.5).length!==4)fail('wände 12.5 '+d.t);
// Prüfliste anklicken zeigt die Stelle
await p.selectOption('[data-dwl="Diverses"]','andere');await p.waitForTimeout(500);
await p.click('.dwp');await p.waitForTimeout(200);if(!await ev(()=>document.querySelectorAll('[data-dwmark]').length))fail('Prüfpunkt nicht markiert');
// 4) Übernehmen im Umbau → Bestand
await p.selectOption('#phsel','umbau');await p.waitForTimeout(300);
await p.werkzeug('unterlage');/* mod:menue7 */await p.waitForTimeout(200);
d=await info();
await p.click('[data-u="ok"]');await p.waitForTimeout(600);
const m=await ev(()=>{const M=CAD.M,T=w=>CAD.WT[w.type].layers.reduce((s,l)=>s+l[1],0);return{w:M.walls.length,t:M.walls.map(w=>Math.round(T(w)*1000)/10),b:M.walls.every(w=>w.ph==='b'),
 o:M.open.map(o=>o.kind+o.w),ob:M.open.every(o=>o.ph==='b'),tuer:M.open.filter(o=>o.kind==='tuer').map(o=>o.hinge+o.swing),st:M.stairs.length,r:M.rooms.map(r=>r.name+':'+r.nutz),imp:Object.keys(M.wtImport||{}),det:!!UNTERLAGE.det}});
console.log('übernommen',JSON.stringify(m));
if(m.w!==d.w||!m.b)fail('Wände nicht als Bestand übernommen');if(m.t.filter(t=>t===36.5).length!==4||m.t.filter(t=>t===12.5).length<2)fail('Dicken im Modell '+m.t);
if(m.o.filter(o=>o==='fenster1.2').length!==2||m.o.filter(o=>o.startsWith('tuer')).length!==1||!m.ob)fail('Öffnungen '+m.o);if(m.st!==1)fail('Treppe');
if(!m.r.includes('Wohnen:Wohnen')||!m.r.includes('Küche:Kochen')||!m.r.includes('Bad:Bad/WC')||m.r.length<4)fail('Räume '+m.r);if(!m.imp.length)fail('Wandtypen nicht im Modell');if(m.det)fail('Vorschau nicht weg');await cmd('unterlage aus');if(await ev(()=>UNTERLAGE.UL[CAD.M.cur].find(u=>u.name==='fremd-grundriss.dxf').vis||document.querySelector('[data-dwh],[data-dwd]')))fail('Originalzeichnung nicht ausgeblendet');
await p.waehlen().catch(()=>{});await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/cadtest-dwg-2.png'});
for(let i=0;i<3&&await ev(()=>CAD.M.walls.length);i++){await p.keyboard.press('Control+z');await p.waitForTimeout(250)}
if(await ev(()=>CAD.M.walls.length))fail('rückgängig');
// 5) zwei Geschosse nebeneinander: der grösste/passende wird genommen, «nur OG» und Rahmen
await p.werkzeug('unterlage');/* mod:menue7 */await p.waitForTimeout(200);
await p.click('[data-u="del"]');await p.waitForTimeout(200);
await laden(FX('fremd-zwei.dxf'));await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.dwg&&UNTERLAGE.cur().name==='fremd-zwei.dxf',null,{timeout:30000});
const g=await ev(()=>{const u=UNTERLAGE.cur(),D=UNTERLAGE.det;return{grp:(u.dwg.grp||[]).map(x=>x.lab),w:D.walls.length,x:Math.min(...D.walls.map(w=>Math.min(w.a[0],w.b[0]))),pr:D.pr[0]&&D.pr[0].t}});
console.log('zwei',JSON.stringify(g));
if(g.grp.join()!=='EG,OG'||Math.abs(g.w-8)>1||!/2 Pläne/.test(g.pr))fail('zwei Pläne '+JSON.stringify(g));
const xEG=g.x;a=await cmd('nur og');await p.waitForTimeout(300);
const xOG=await ev(()=>Math.min(...UNTERLAGE.det.walls.map(w=>Math.min(w.a[0],w.b[0]))));if(!(xOG-xEG>14&&xOG-xEG<18))fail('nur OG: '+a+' '+xEG+' '+xOG);
// Rahmen um den linken Plan ziehen (echte Maus)
await p.click('[data-dwb="rahmen"]');await p.waitForTimeout(200);
const R=await ev(()=>{const u=UNTERLAGE.cur(),g=u.dwg.grp[0].bb,a=CAD.W2S([g[0]-1,g[1]-1]),b=CAD.W2S([g[2]+1,g[3]+1]),r=document.querySelector('#svg').getBoundingClientRect();return[a[0]+r.left,a[1]+r.top,b[0]+r.left,b[1]+r.top]});
await p.mouse.move(R[0],R[1]);await p.mouse.down();await p.mouse.move((R[0]+R[2])/2,(R[1]+R[3])/2,{steps:4});await p.mouse.move(R[2],R[3],{steps:4});await p.mouse.up();await p.waitForTimeout(500);
const r2=await ev(()=>({rahmen:!!UNTERLAGE.cur().dwg.rahmen,x:Math.min(...UNTERLAGE.det.walls.map(w=>Math.min(w.a[0],w.b[0]))),w:UNTERLAGE.det.walls.length,box:!!document.querySelector('[data-dwrahmen]')}));
if(!r2.rahmen||Math.abs(r2.x-xEG)>.01||Math.abs(r2.w-8)>1||!r2.box)fail('Rahmen '+JSON.stringify(r2));
await p.screenshot({path:'/tmp/cadtest-dwg-3.png'});
// 6) DWG ohne gültigen Inhalt → klare Meldung
fs.writeFileSync('/tmp/dwgimp-kaputt.dwg','AC1032 kein echter Inhalt');await laden('/tmp/dwgimp-kaputt.dwg');await p.waitForTimeout(3000);
const ans=await p.textContent('#ans');if(!/DWG/.test(ans)||!/DXF/.test(ans))fail('DWG-Meldung: '+ans);console.log('DWG:',ans);
// 7) Eintrag im Register Einfügen
if(!await ev(()=>[...document.querySelectorAll('button,.tool')].some(b=>/Plan übernehmen/.test(b.textContent))))fail('Knopf «Plan übernehmen» fehlt');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
