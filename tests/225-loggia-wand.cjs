// Loggia/Balkon nie löschen und nie über Wände (Christian 24.12.2026, 911: Loggia samt Balkon war um 94.5 cm über die Wand ins Wohnen
// gerutscht und verschwand beim nächsten Öffnen). Aussenräume werden auf die Wandflucht zurückgeschnitten, beim Bearbeiten und beim Öffnen.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
const bau=()=>ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 const Wd=(lv,p,q,t)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:t||'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[(i+1)%P.length],P[i])};
 ring('EG',[[0,0],[10,0],[10,12],[0,12]]);
 Wd('OG',[6,0],[0,0]);Wd('OG',[0,0],[0,12]);Wd('OG',[0,12],[10,12]);Wd('OG',[10,12],[10,5]);Wd('OG',[10,5],[6,5]);Wd('OG',[6,5],[6,0],'IB15');
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RZ',lv:'OG',name:'Zimmer',poly:[[.2,.2],[5.925,.2],[5.925,5.2],[9.8,5.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RLOG',lv:'OG',name:'Loggia',poly:[[6.075,0],[10,0],[10,4.8],[6.075,4.8]]});
 M.cur='OG';C.tool='sel';C.commit();C.fitPlan&&C.fitPlan()});
await bau();await W(800);
const x0=await ev(()=>Math.min(...CAD.M.rooms.find(r=>r.id==='RLOG').poly.map(q=>q[0])));
ok(Math.abs(x0-6.075)<.01,'Loggia beginnt an der Wand '+x0.toFixed(3));
// ganze Loggia um 94.5 cm über die Wand ins Zimmer verschieben (wie bei 911)
await ev(()=>{const r=CAD.M.rooms.find(r=>r.id==='RLOG');r.poly=r.poly.map(q=>[q[0]-.945,q[1]]);CAD.commit()});await W(600);
let lg=await ev(()=>{const r=CAD.M.rooms.find(r=>r.id==='RLOG');return r&&{x0:Math.min(...r.poly.map(q=>q[0])),x1:Math.max(...r.poly.map(q=>q[0]))}});
ok(lg&&Math.abs(lg.x0-6.075)<.01,'Bearbeiten: Loggia auf die Wandflucht zurückgeschnitten, nicht gelöscht '+JSON.stringify(lg));
ok(await ev(()=>CAD.M.rooms.some(r=>r.id==='RZ')),'Zimmer bleibt');
// Datei mit verschobener Loggia öffnen: Loggia bleibt, wird zurückgeschnitten
await bau();await W(400);
const daten=await ev(()=>{const r=CAD.M.rooms.find(r=>r.id==='RLOG');r.poly=r.poly.map(q=>[q[0]-.945,q[1]]);return CAD.team.fileData?CAD.team.fileData():null});
if(daten){await ev(d=>{CAD.M.ulKey='neu'+Date.now();CAD.team.openData(d,'t.bzcad')},daten);await W(2000);
 lg=await ev(()=>{const r=CAD.M.rooms.find(r=>/loggia/i.test(r.name)&&r.lv==='OG');return r&&{x0:Math.min(...r.poly.map(q=>q[0]))}});
 ok(lg&&Math.abs(lg.x0-6.075)<.01,'Öffnen: Loggia bleibt und liegt an der Wand '+JSON.stringify(lg))}
else console.log('    (ohne saveData, Öffnen nicht geprüft)');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
