// Test 372 (mod:innenmass, mod:winkel, Christian 26.12.2026 «Wenn 90 Grad keine anzeichnung alles andere wird vermasst»): genau 90° ohne Zeichen,
// jeder andere Winkel angeschrieben, auch knapp daneben und nie als «90.0°». Bis 0.005° gilt als Rechengenauigkeit (C.winkelTol).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)process.exitCode=1},ev=(f,a)=>p.evaluate(f,a);
// Rechteck, rechte Wand um dx schief, dazu eine Innenwand und eine Vorwand daran
const haus=(dx,iw)=>ev(async([dx,iw])=>{const C=CAD;C.setModel(C.blank());C.M.cur='EG';const Q=[[0,0],[10,0],[10+dx,8],[0,8]];Q.forEach((q,i)=>C.addWall('EG',q,Q[(i+1)%4],'AW36'));if(iw)C.addWall('EG',[4,0],[4+iw,8],'IW15');C.commit();await C.raum5.bereit();
 (iw?[[2,4],[7,4]]:[[5,4]]).forEach((q,i)=>{if(C.M.rooms.some(r=>C.inPoly(q,r.poly)))return;const f=C.raum5.felder('EG').F.find(f=>C.inPoly(q,f.poly));C.addRoom('EG',f.poly,null,'Zimmer '+(i+1),'auto')});C.scale=50;C.commit();__cad.setView('plan');C.fitPlan();C.renderPlan();
 return[...C.svg.querySelectorAll('[data-iawinkel]')].map(g=>g.querySelector('text').textContent).sort()},[dx,iw]);
const rad=Math.PI/180;
let w=await haus(0);ok(!w.length,'rechtwinklig: kein Winkel '+w);
w=await haus(8*Math.tan(.003*rad));ok(!w.length,'0.003° daneben ist Rechengenauigkeit '+w);
w=await haus(8*Math.tan(.03*rad));ok(w.join()==='89.97°,90.03°','0.03° schief: beide Ecken mit zwei Stellen '+w);
w=await haus(8*Math.tan(.3*rad));ok(w.join()==='89.7°,90.3°','0.3° schief: beide Ecken angeschrieben '+w);
w=await haus(0,8*Math.tan(10*rad));ok(w.length===2&&w.every(x=>/^(80\.0|100\.0)°$/.test(x)),'schräge Innenwand: an beiden Enden ein Winkel '+w);
ok(await ev(()=>CAD.winkelTol)===.005,'eine Grenze für alle');ok(await ev(()=>[90,90.004,89.96,90.0051,179.98,78.04].map(CAD.winkel.zahl).join())==='90.0,90.0,89.96,90.01,179.98,78.0','Zahl nie «90.0», wenn es nicht 90° ist');
const dx=await (async()=>{await haus(8*Math.tan(.03*rad));return ev(()=>CAD.dxfText())})();ok(/89\.97%%d/.test(dx),'DXF gleich');
ok(await ev(()=>/89\.97°/.test(__cad.sheetMarkup())),'Planblatt und Druck gleich');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
