// Material im Grundriss = Material im Schnitt, 1:1 (Christian 25.12.2026: «Im Grundriss und im Schnitt ist immer genau das gleiche Material»).
// Brüstung: tragende Schicht Beton als Vorgabe («Brüstung würde ich meistens als Beton machen»), wahlweise wie die Wand darunter.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 if(!M.levels.find(l=>l.id==='DG'))M.levels.push({id:'DG',name:'Attika',kurz:'AT',z:M.levels[M.levels.length-1].z+2.8,h:2.8});
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 for(const l of M.levels.slice(0,-1))ring(l.id,[[0,0],[10,0],[10,10],[0,10]]);ring(M.levels[M.levels.length-1].id,[[0,0],[6,0],[6,10],[0,10]]);
 const lo=M.levels[M.levels.length-2];M.rooms.push({id:'R1',lv:lo.id,name:'Zimmer',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});
 M.cur=M.levels[M.levels.length-1].id;C.tool='sel';C.commit();
 for(const x of M.store.terrasse||M.terrasse||[])x.rand='bruestung';M.secs[0].a=[8,12];M.secs[0].b=[8,-2];C.commit()});await W(1000);
const lies=()=>ev(()=>{const C=CAD,M=C.M,hi=M.levels[M.levels.length-1],A=C.huelle.ana(),t=A.terr.find(t=>t.hi===hi);
 const g=C.tuer5.bruGeo(t),plan=[...new Set(g.pieces.filter(x=>x.m!=='blech').map(x=>x.m))].sort();
 const v=C.viewMode;C.viewMode='schnitt';let sch=[],wand=[];try{const D=C.elevData();
  sch=[...new Set(D.cuts.filter(c=>Math.abs(c.z1-t.zp)<.002&&c.z0<t.zOG&&c.mat!=='frame').map(c=>c.mat))].sort();
  const lo=M.levels[0];wand=[...new Set(D.cuts.filter(c=>c.z0>=lo.z-.3&&c.z1<=lo.z+lo.h-.3&&c.z1-c.z0>1.5&&!c.thin).map(c=>c.mat))].sort()}finally{C.viewMode=v}
 const WT=[...new Set((C.WT.AW36.layers||[]).map(l=>l[0]))].sort();return{plan,sch,wand,WT}});
let r=await lies();
ok(r.plan.length&&JSON.stringify(r.plan)===JSON.stringify(r.sch),'Brüstung: Grundriss und Schnitt gleiche Materialien '+JSON.stringify(r));
ok(r.plan.includes('beton')&&!r.plan.includes('mauer'),'Brüstung tragend in Beton (Vorgabe)');
ok(r.wand.length&&r.wand.every(m=>r.WT.includes(m)),'Wand EG: Schnitt zeigt nur die Schichten des Wandtyps '+JSON.stringify([r.wand,r.WT]));
await ev(()=>{const C=CAD;for(const x of C.M.store.terrasse||C.M.terrasse||[])x.bruM='wand';C.commit()});await W(400);
r=await lies();
ok(JSON.stringify(r.plan)===JSON.stringify(r.sch)&&JSON.stringify(r.plan)===JSON.stringify(r.WT.filter(m=>r.plan.includes(m))),'«wie Wand darunter»: beide zeigen die Wandschichten '+JSON.stringify(r));
// Auswahl in den Eigenschaften
const sel=await ev(()=>{const C=CAD,t=(C.M.store.terrasse||C.M.terrasse)[0];C.select(t.id);return !!document.querySelector('#props select[data-hu="bruM"]')});
ok(sel,'Terrasse: Feld «Brüstung» Beton / wie Wand darunter');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('235-material-gleich.cjs: errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
