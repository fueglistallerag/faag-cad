// Test 176 (mod:bestand7, Christian 22.12.2026): Neubau ohne Rot; «Bestand abschliessen» im Kopf; danach markiert das CAD selbst:
// neu Gezeichnetes rot, Bestand löschen = Abbruch gelb, Bestandeswand verschieben = alte Lage Abbruch + neue Lage Neu,
// Öffnung in Bestandeswand gelb hinterlegt; Kopf zeigt «Bestand · Umbau · Neu» (anklickbar), «Neuzustand» heisst «Neu».
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
await ev(()=>{const C=CAD,M=C.blank();M.start={a:{art:'umbau'}};/* Startfrage Umbau: nur dann der Knopf (25.12.2026) */M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:2.8}];C.setModel(M);const Q=[[0,0],[10,0],[10,8],[0,8]];
 for(let i=0;i<4;i++)C.addWall('EG',Q[i],Q[(i+1)%4],C.M.walls.length?C.M.walls[0].type:Object.keys(C.WT||{AW36:1})[0]);C.addWall('EG',[5,0],[5,8],C.M.walls[0].type);C.commit();(C.setView||window.__cad.setView)('plan');C.fitPlan&&C.fitPlan();C.renderPlan()});await W(500);
const red=()=>ev(()=>/#e10600/i.test(document.querySelector('#svg').innerHTML));
// 1. Neubau: kein Rot, Kopf nur Geschoss + «Bestand abschliessen», kein «Neuzustand»
ok(!(await red()),'Neubau: nichts rot');
const hdr=await ev(()=>document.querySelector('#hdrv').textContent+' | '+document.querySelector('#b7ph').innerText);
ok(/Erdgeschoss/.test(hdr)&&!/Neuzustand|Umbau/.test(hdr)&&/Bestand abschliessen/.test(hdr),'Kopf Neubau: '+hdr);
ok(!/Neuzustand/.test(await ev(()=>document.body.innerText)),'nirgends «Neuzustand»');
// 2. Bestand abschliessen (Klick im Kopf)
await p.click('#b7ph [data-b7="ab"]');await W(400);
ok(await ev(()=>CAD.M.walls.every(w=>w.ph==='b')&&CAD.M.pv==='umbau'),'alles Bestand, Ansicht Umbau');
const seg=await ev(()=>document.querySelector('#b7ph [data-b7="menu"]').textContent+' | '+document.querySelector('#hdrv').textContent);
ok(/^Umbau/.test(seg)&&/Erdgeschoss · Umbau/.test(seg),'Umbau: Knopf «Umbau» unten, Kopf «Erdgeschoss · Umbau»: '+seg);
await p.click('#b7ph [data-b7="menu"]');await W(150);const opt=await ev(()=>[...document.querySelectorAll('#b7pop button b')].map(b=>b.textContent).join(' '));ok(opt==='Bestand Umbau Neu','Auswahl Bestand · Umbau · Neu: '+opt);await p.keyboard.press('Escape');await p.mouse.click(5,300);await W(100);ok(!(await red()),'Bestand schwarz, noch nichts rot');
// 3. neue Wand = Neu (rot)
await ev(()=>{CAD.addWall('EG',[0,4],[5,4],CAD.M.walls[0].type);CAD.commit()});await W(200);
ok(await ev(()=>CAD.M.walls[CAD.M.walls.length-1].ph==='n'),'neue Wand = Neu');ok(await red(),'Neu rot im Plan');
// 4. Bestandeswand löschen: Enter = Abbruch (gelb, bleibt)
const wid=await ev(()=>CAD.M.walls.find(w=>w.a[0]===5&&w.b[0]===5).id);
await ev(id=>{CAD.sel=id;CAD.renderPlan()},wid);await p.locator('#svg').hover();await p.keyboard.press('Delete');await W(200);await p.keyboard.press('Enter');await W(300);
ok(await ev(id=>{const w=CAD.M.walls.find(x=>x.id===id);return w&&w.ab},wid),'Bestand löschen = Abbruch, Wand bleibt');
ok(await ev(()=>/f2c200|c9a000/i.test(document.querySelector('#svg').innerHTML)),'Abbruch gelb im Plan');
// 5. Bestandeswand verschieben: alte Lage Abbruch, neue Lage Neu
const n0=await ev(()=>CAD.M.walls.length);const top=await ev(()=>CAD.M.walls.find(w=>w.ph==='b'&&!w.ab&&w.a[1]===8&&w.b[1]===8).id);
await ev(id=>{const w=CAD.findAny(id);w.a=[w.a[0],9];w.b=[w.b[0],9];CAD.commit()},top);await W(300);
const mv=await ev(([id,n0])=>({n:CAD.M.walls.length-n0,ph:CAD.findAny(id).ph,alt:CAD.M.walls.some(w=>w.ab&&w.a[1]===8&&w.b[1]===8)}),[top,n0]);
ok(mv.n===1&&mv.ph==='n'&&mv.alt,'verschoben: alte Lage Abbruch, neue Lage Neu '+JSON.stringify(mv));
// 6. Öffnung in Bestandeswand: Ausbruch gelb
const aw=await ev(()=>CAD.M.walls.find(w=>w.ph==='b'&&!w.ab&&w.a[1]===0&&w.b[1]===0).id);
await ev(id=>{const w=CAD.findAny(id);CAD.M.open.push({id:CAD.nid('F'),kind:'fenster',wall:id,tpl:'F1',t:2.5,w:1.2,h:1.4,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l'});CAD.commit()},aw);await W(300);
ok(await ev(()=>!!document.querySelector('#svg [data-b7aus]')),'neue Öffnung in Bestandeswand gelb hinterlegt (Ausbruch)');
await p.screenshot({path:'/tmp/t174-umbau.png'});
// 7. Kopf: «Neu» anklicken = Abbruch weg, «Bestand» = korrigieren
await p.click('#b7ph [data-b7="menu"]');await W(100);await p.click('#b7ph [data-b7="neu"]');await W(300);ok(await ev(()=>CAD.M.pv==='neu'&&!CAD.M.walls.some(w=>w.ab)),'Neu: Abbruch ausgeblendet');
await p.click('#b7ph [data-b7="menu"]');await W(100);await p.click('#b7ph [data-b7="bestand"]');await W(300);ok(await ev(()=>CAD.M.pv==='bestand'),'Bestand korrigieren');
const n1=await ev(()=>CAD.M.walls.length);await ev(()=>{CAD.addWall('EG',[7,0],[7,8],CAD.M.walls[0].type);CAD.commit()});
ok(await ev(()=>CAD.M.walls[CAD.M.walls.length-1].ph==='b'),'im Bestand korrigieren: neue Wand ist Bestand');
await p.click('#b7ph [data-b7="menu"]');await W(100);await p.click('#b7ph [data-b7="umbau"]');await W(300);ok(await ev(()=>CAD.M.pv==='umbau'),'zurück zu Umbau');
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
