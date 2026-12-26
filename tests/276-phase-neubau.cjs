// Test 276 (mod:bestand7, kontext, ansichten, plankopf3, Christian 25.12.2026 «Phase neu. Weiss nicht, das musst du nachher alles überall kontrollieren»):
// Neubau zeigt nirgends eine Phase (Rechtsklick, Mehrfachauswahl, Planblatt-Legende); Umbau schon.
// Neubau mit Bauteilen auf Bestand/Abbruch: Meldung mit «Beheben», nicht still geändert.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
const haus=art=>ev(a=>{const C=CAD,M=C.blank();M.start={a:{art:a}};M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:2.8}];C.setModel(M);const Q=[[0,0],[10,0],[10,8],[0,8]];
 for(let i=0;i<4;i++)C.addWall('EG',Q[i],Q[(i+1)%4],Object.keys(C.WT||{AW36:1})[0]);C.commit();(C.setView||window.__cad.setView)('plan');C.fitPlan&&C.fitPlan();C.renderPlan()},art);
const menuText=async()=>{const id=await ev(()=>CAD.M.walls[0].id);const el=p.locator(`#svg [data-id="${id}"]`).first();const b=await el.boundingBox();
 await p.mouse.click(b.x+b.width/2,b.y+b.height/2,{button:'right'});await p.waitForSelector('#kxMenu',{timeout:5000});await W(150);const t=await ev(()=>document.querySelector('#kxMenu').innerText);await p.keyboard.press('Escape');await W(150);return t};
const mehr=async()=>{await ev(()=>{const C=CAD;C.hl.clear();C.M.walls.slice(0,2).forEach(w=>C.hl.add(w.id));C.sel=null;C.renderProps&&C.renderProps()});await W(200);const t=await ev(()=>document.querySelector('#props').innerText);await ev(()=>{CAD.hl.clear();CAD.renderProps&&CAD.renderProps()});return t};
// Neubau
await haus('neu');await W(400);
let t=await menuText();ok(!/Phase|Bestand|Abbruch/.test(t),'Neubau: Rechtsklick ohne Phase ('+t.replace(/\n/g,' / ').slice(0,160)+')');
await p.screenshot({path:'/tmp/t276-neubau.png'});
t=await mehr();ok(!/Phase/.test(t),'Neubau: Mehrfachauswahl ohne Phase');
ok(await ev(()=>!CAD.umbauProjekt()),'Neubau gilt nicht als Umbau');
// Blatt: keine Phasen-Legende
await p.click('[data-pb="p+:"]');await W(400);await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await W(500);
ok(await ev(()=>!document.querySelector('#svg [data-pk3leg]')&&!/Abbruch/.test(document.querySelector('#svg').textContent)),'Neubau: Planblatt ohne Phasen-Legende');
// falscher Bestand im Neubau: Meldung mit Beheben
await ev(()=>{const C=CAD;C.M.store.walls[Object.keys(C.M.store.walls)[0]]&&0;const w=C.M.walls[0];(C.M.store.walls.find?C.M.store.walls.find(q=>q.id===w.id):w).ph='b';C.commit();(C.setView||window.__cad.setView)('plan');C.renderPlan()});await W(400);
const c=await ev(()=>(CAD.checks(),CAD.CHK).filter(c=>/^Neubau: \d+ Bauteil/.test(c[1])).map(c=>c[1]));
ok(c.length===1&&/«Beheben»/.test(c[0]),'Meldung bei Bestand im Neubau: '+c[0]);
ok(await ev(()=>CAD.M.walls[0].ph==='b'),'nichts still geändert');
const fx=await ev(()=>{const c=(CAD.checks(),CAD.CHK).find(c=>/^Neubau: \d+ Bauteil/.test(c[1]));const F=(CAD.hgFix||[]).find(F=>F[0].test(c[1]));return F?F[2](c):null});
ok(/Neu/.test(fx||'')&&await ev(()=>CAD.M.walls.every(w=>w.ph!=='b'&&!w.ab)),'Beheben: alle Neu ('+fx+')');
// Umbau: Phase vorhanden
await haus('umbau');await W(400);t=await menuText();ok(/Phase/.test(t)&&/Bestand/.test(t),'Umbau: Rechtsklick mit Phase');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})();
