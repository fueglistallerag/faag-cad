// Zoomen verschiebt nichts (mod/ruhelage.js, Christian 25.12.2026: «Wieso verschiebt sich so viel, wenn ich nur ein Mal mit der Maus scrolle?»)
// und Gradzahl an jeder schiefen Ecke der Aussenwände (mod/innenmass.js: «Bei der Ecke im Keller kein Mass vom Winkel»). Erfundenes schiefes Haus, echtes Mausrad.
const {oeffnen}=require('./hilfe.cjs');
let rot=0;const ok=(c,t)=>{if(!c)rot++;console.log(c?'ok':'FEHLER',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 await ev(async()=>{const C=CAD;C.setModel(C.blank());const L='EG',Q=[[0,0],[10,0],[10,9],[2,9]];Q.forEach((q,i)=>C.addWall(L,q,Q[(i+1)%4],'AW36'));
  C.addWall(L,[5.4,0],[5.4,9],'IW15');C.addWall(L,[5.4,3.6],[10,3.6],'IW15');C.addWall(L,[5.4,5],[10,5],'IW15');C.commit();
  const w=C.M.walls;C.M.open.push({id:'T81',kind:'tuer',wall:w[4].id,tpl:'T90',t:4.3,w:.9,h:2.1,sill:0,hinge:'l',swing:'in'},{id:'T82',kind:'tuer',wall:w[5].id,tpl:'T90',t:1.2,w:.9,h:2.1,sill:0,hinge:'l',swing:'in'},{id:'F81',kind:'fenster',wall:w[1].id,tpl:'F120',t:2,w:1.2,h:1.4,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in'});
  C.commit();await C.raum5.bereit();[[3,4],[7.5,1.5],[7.5,4.3],[7.5,7]].forEach((q,i)=>{if(C.M.rooms.some(r=>C.inPoly(q,r.poly)))return;const f=C.raum5.felder('EG').F.find(f=>C.inPoly(q,f.poly));C.addRoom('EG',f.poly,null,'Zimmer '+(i+1),'auto')});
  C.scale=50;C.commit();C.pv.cx=5;C.pv.cy=4.5;C.pv.s=75;C.renderPlan()});await p.waitForTimeout(500);
 // Mitte jeder Zahl, jedes Raumnamens und jeder Türgrösse im Modell (Meter)
 const lage=()=>ev(()=>{const C=CAD,o=C.svg.getBoundingClientRect(),m={},n={};for(const t of C.svg.querySelectorAll('text[data-mz],[data-tx^="r:"][data-tx$=":name"],[data-tx^="o:"]')){const b=t.getBoundingClientRect(),g=t.closest('[data-iakey],[data-ak],[data-id]');let k=(g?g.dataset.iakey||g.dataset.ak||g.dataset.id:'')+'|'+(t.dataset.tx||'')+'|'+t.textContent;n[k]=(n[k]||0)+1;m[k+'#'+n[k]]=C.S2W(b.left+b.width/2-o.left,b.top+b.height/2-o.top)}return{s:C.pv.s,m}});
 const weit=(A,B)=>Object.keys(A.m).map(k=>[k,B.m[k]?Math.hypot(A.m[k][0]-B.m[k][0],A.m[k][1]-B.m[k][1]):9]).filter(x=>x[1]>.05);// 1 mm auf dem Papier
 const r=await ev(()=>{const r=CAD.svg.getBoundingClientRect();return[r.left+r.width*.55,r.top+r.height*.5]});await p.mouse.move(r[0],r[1]);
 const A=await lage();ok(Object.keys(A.m).length>30,'Zahlen und Stempel im Plan: '+Object.keys(A.m).length);
 let vor=A;for(const d of [-100,-100,-100,100,100,100,100]){await p.mouse.wheel(0,d);await p.waitForTimeout(350);const B=await lage(),w=weit(A,B);ok(B.s!==vor.s&&!w.length,'Mausrad auf '+B.s.toFixed(0)+' px/m: nichts verschoben '+JSON.stringify(w.slice(0,3)));vor=B}
 // Verschieben mit gedrücktem Mausrad
 {const cx=await ev(()=>CAD.pv.cx);await p.mouse.down({button:'middle'});await p.mouse.move(r[0]+260,r[1]+120,{steps:5});await p.mouse.up({button:'middle'});await p.waitForTimeout(350);const w=weit(A,await lage());ok(await ev(()=>CAD.pv.cx)!==cx&&!w.length,'Verschieben: nichts verschoben '+JSON.stringify(w.slice(0,3)))}
 // Frisch gerechnet kommt bei jedem Zoom dasselbe heraus, auch weit weg (dort wird in der Auflösung des Planblatts gerechnet)
 for(const s of [75,120,45]){await ev(s=>{const C=CAD;C.ruhelage.leeren();C.pv.cx=5;C.pv.cy=4.5;C.pv.s=s;C.renderPlan();C.pv.s=80;C.renderPlan()},s);const w=weit(A,await lage());ok(w.length<=1,'neu gerechnet bei '+s+' px/m: gleicher Plan '+JSON.stringify(w.slice(0,3)))}
 // Druck gleich wie Bildschirm
 {const w=await ev(()=>{const C=CAD,les=root=>{const L=[...root.querySelectorAll('[data-innen] text[data-mz]')].map(t=>{const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t.getAttribute('transform'));return[t.textContent,+m[1],+m[2]]});return L.map(q=>[q[0],q[1]-L[0][1],q[2]-L[0][2]])}/* Abstand zur ersten Zahl: das Blatt hat einen anderen Nullpunkt */;
   C.pv.s=80;C.renderPlan();const a=les(C.svg),d=document.createElement('div');d.innerHTML=__cad.sheetMarkup();const b=les(d);C.setView&&C.setView('plan');return[a.length,b.length,a.filter((x,i)=>!b[i]||b[i][0]!==x[0]||Math.hypot(b[i][1]-x[1],b[i][2]-x[2])>1).length]});ok(w[0]>8&&!w[2],'Blatt für PDF wie Bildschirm '+w)}
 // Winkel: beide schiefen Ecken der Aussenwand, jede einmal; innen keine Wiederholung
 const W=()=>ev(()=>CAD.innenmass.layout('EG').filter(k=>k.art==='winkel').map(k=>k.keys[0]));
 {const g=await ev(()=>{CAD.renderPlan();return[...CAD.svg.querySelectorAll('[data-iawinkel]')].map(x=>+x.dataset.iawinkel).sort((a,b)=>a-b)}),a=Math.atan2(9,2)*180/Math.PI;ok(g.length===2&&Math.abs(g[0]-a)<.1&&Math.abs(g[1]-180+a)<.1,'Winkel an beiden schiefen Ecken: '+g)}
 {const k=await W();await ev(k=>{CAD.M.innenAus=[k];CAD.commit()},k[0]);const n=await W();ok(n.length===1&&n[0]===k[1],'ein Winkel gelöscht: der andere bleibt, kein Ersatz');await ev(()=>{delete CAD.M.innenAus;CAD.commit()})}
 // Gegenprobe: nach einer Änderung wird neu gerechnet
 {const v=await ev(()=>CAD.innenmass.layout('EG').flatMap(k=>k.seg||[]).map(s=>s.t).join());await ev(()=>{const w=CAD.M.walls[5];w.a=[5.4,3.2];w.b=[10,3.2];CAD.commit()});ok(await ev(()=>CAD.innenmass.layout('EG').flatMap(k=>k.seg||[]).map(s=>s.t).join())!==v,'Wand verschoben: Masse neu')}
}catch(e){rot++;console.log('FEHLER',e.stack)}
console.log('errs',JSON.stringify(errs));await zu();if(rot)process.exit(1)})();
