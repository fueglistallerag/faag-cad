// Test 154 (mod:huelle, mod:ug6, Kern): Loggia nach Christian 22.12.2026 («Aussenwand nach innen ziehen … die Loggia habe ich sogar
// angeschrieben, aber es passiert nichts mit der Bodenfläche oder auch mit der Absturzsicherung vorne dran. Unten sieht man immer
// noch den Grundriss vom EG»). Raum «Loggia» = Aussenraum (Terrasse mit Aufbau, Gefälle, Ablauf), nur ein Stempel, Belag aussen;
// rote Linie anklicken → Brüstung/Staketen/Glas, danach anpassen; Geschoss darunter nur beim Zeichnen von Wänden/Räumen.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;(M.terrasse||[]).length=0;
 const Wd=(lv,a,b)=>M.walls.push({id:C.nid('W'),lv,a,b,type:'AW36'});
 const eg=M.levels.find(l=>l.z===0).id,og=M.levels.find(l=>l.z>0).id;window.OG=og;
 Wd(eg,[0,0],[10,0]);Wd(eg,[10,0],[10,12]);Wd(eg,[10,12],[0,12]);Wd(eg,[0,12],[0,0]);
 Wd(og,[0,0],[10,0]);Wd(og,[10,5],[10,12]);Wd(og,[10,12],[0,12]);Wd(og,[0,12],[0,0]);Wd(og,[6,0],[6,5]);Wd(og,[6,5],[10,5]);
 M.rooms.push({id:C.nid('R'),lv:eg,name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:C.nid('R'),lv:og,name:'Zimmer',poly:[[.2,.2],[5.9,.2],[5.9,5.1],[9.8,5.1],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RLOG',lv:og,name:'Loggia',poly:[[6.1,.2],[10,.2],[10,4.9],[6.1,4.9]]});
 M.cur=og;C.tool='select';C.commit()});
await p.click('[data-pb="l:'+await ev(()=>OG)+'"]').catch(()=>{});await W(500);
const T=await ev(()=>{const z=CAD.M.levels.find(l=>l.id===OG).z;return CAD.huelle.terr(OG).map(t=>({ok:t.ok,z}))});ok(T.length===1&&T[0].ok<T[0].z,'Loggia ist Aussenraum: Terrasse, OK Belag unter OK FB OG ('+JSON.stringify(T)+')');
ok(await ev(()=>CAD.bwd(CAD.M.rooms.find(r=>r.id==='RLOG'))[0]==='Zementplatten'),'Belag aussen (Zementplatten)');
ok(await ev(()=>![...document.querySelectorAll('#svg text')].some(t=>/^Terrasse$/.test(t.textContent))),'nur ein Stempel (kein zweiter «Terrasse»)');
ok(await ev(()=>!document.querySelector('#svg g[stroke-dasharray="4 3"] polygon')),'Auswahl: EG darunter nicht sichtbar');
await ev(()=>{CAD.tool='wall';CAD.renderPlan()});await W(200);
ok(await ev(()=>!!document.querySelector('#svg g[stroke-dasharray="4 3"] polygon')),'Werkzeug Wand: EG darunter blass sichtbar');
await ev(()=>{CAD.tool='select';CAD.renderPlan()});await W(300);
// rote Linie anklicken
const b=await p.locator('#svg [data-ug6fix]').first().boundingBox();ok(!!b,'rote Linie anklickbar');
await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await W(300);
ok(await p.locator('#ug6wahl').isVisible(),'Wahl erscheint');
ok(/Absturzsicherung fehlt/.test(await p.locator('#ug6wahl').textContent()),'sagt, was fehlt');
await p.click('#ug6wahl [data-ug6w="massiv"]');await W(400);
ok(await ev(()=>(CAD.M.terrasse||[]).some(e=>e.lv===OG&&e.rand==='bruestung')),'Brüstung massiv an der Loggia gesetzt');
ok(await p.locator('#svg [data-ug6fix]').count()===0&&await p.locator('#svg [data-glof]').count()===0,'rote Linie weg');
ok(await ev(()=>!CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).some(c=>/Absturzsicherung/.test(c[1])&&!/erfüllt/.test(c[1]))),'keine Meldung Absturzsicherung mehr');
// zweite Wahl: Glas statt Brüstung
await ev(()=>{const e=CAD.M.terrasse.find(e=>e.lv===OG);delete e.rand;delete e.fix;CAD.commit()});await W(400);
ok(await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Absturzsicherung/.test(c[1])).length)===1,'eine Meldung, nicht zwei (Loggia + Terrasse)');
const b2=await p.locator('#svg [data-ug6fix]').first().boundingBox();await p.mouse.click(b2.x+b2.width/2,b2.y+b2.height/2);await W(300);
await p.click('#ug6wahl [data-ug6w="glas"]');await W(400);
ok(await ev(()=>(CAD.M.gelaender||[]).some(g=>g.lv===OG&&g.art==='glas')),'Glasgeländer gesetzt');
ok(await ev(()=>/^GL/.test(CAD.sel)),'Geländer angewählt (Baukasten zum Anpassen)');
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
