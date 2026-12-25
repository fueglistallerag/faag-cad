// Meldung, wenn Terrasse oder Balkon höher liegt als der fertige Boden innen (Christian 25.12.2026).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 ring(M.levels[0].id,[[0,0],[10,0],[10,10],[0,10]]);ring(M.levels[1].id,[[0,0],[6,0],[6,10],[0,10]]);
 M.rooms.push({id:'R1',lv:M.levels[0].id,name:'Zimmer',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});M.cur=M.levels[1].id;C.commit()});await W(800);
const meld=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/über dem Boden innen/.test(c[1])).map(c=>c[1]));
ok((await meld()).length===0,'Absatz 3 cm: keine Meldung');
await ev(()=>{const C=CAD,el=C.M.terrasse[0];el.abs=0;el.auf=.4;C.commit()});
ok((await meld()).length===0,'gleich hoch: keine Meldung');
await ev(()=>{const C=CAD,A=C.huelle.ana(),t=A.terr[0];const el=C.M.terrasse[0];el.tief=0;el.auf=.5;el.abs=0;C.commit()});
const z=await ev(()=>{const t=CAD.huelle.ana().terr[0];return[t.ok,t.zOG]});
const m=await meld();ok(z[0]>z[1]+.002&&m.length===1&&/cm über dem Boden innen/.test(m[0]),'Aufbau 50 cm durchgehend: Terrasse höher als innen, Meldung '+JSON.stringify([z,m]));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('237-terrasse-hoch.cjs: errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
