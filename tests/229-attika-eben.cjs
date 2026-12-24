// Bürostandard Attika (Christian 24.12.2026): Decke unter dem Wohnbereich dicker, Boden eben auf die Terrasse, UK Decke überall gleich hoch.
// Die Verdickung folgt aus den Aufbauten (kein fester Wert); Attika und darüber werden um diese Differenz höher, die lichte Höhe darunter bleibt. Erfunden.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 if(!M.levels.find(l=>l.id==='DG'))M.levels.push({id:'DG',name:'Attika',kurz:'AT',z:M.levels[M.levels.length-1].z+2.8,h:2.8});
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 for(const l of M.levels.slice(0,-1))ring(l.id,[[0,0],[10,0],[10,10],[0,10]]);ring(M.levels[M.levels.length-1].id,[[0,0],[6,0],[6,10],[0,10]]);
 const lo=M.levels[M.levels.length-2];M.rooms.push({id:'R1',lv:lo.id,name:'Bad',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});
 M.cur=M.levels[M.levels.length-1].id;C.tool='sel';C.commit()});await W(800);
const v=()=>ev(()=>{const C=CAD,M=C.M,hi=M.levels[M.levels.length-1],lo=M.levels[M.levels.length-2],t=C.huelle.ana().terr.find(t=>t.hi===hi);
 return{z:hi.z,loh:lo.h,db:+(+lo.db||.28).toFixed(3),ukI:+(hi.z-C.FA-(+lo.db||.28)).toFixed(3),zu:t&&+t.zu.toFixed(3),dkT:t&&+(t.zd-t.zu).toFixed(3),eben:t&&+(hi.z-t.ok).toFixed(3),abs:t&&+t.s.abs,licht:+(lo.h-C.FA-(+lo.db||.28)).toFixed(3),
  hint:C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).some(c=>/Bürostandard Attika/.test(c[1]))}});
// neue Attika-Terrasse ist schon «Attika eben» (Vorgabe, Test 233): zuerst auf abgesenkt stellen
{const id0=await ev(()=>{const hi=CAD.M.levels[CAD.M.levels.length-1];return(CAD.M.terrasse||[]).find(e=>e.lv===hi.id).id});await ev(id=>{CAD.sel=id;CAD.renderProps&&CAD.renderProps()},id0);await W(300);
 if(await ev(()=>{const s=document.querySelector('#props select[data-hu="tief"]');return s&&s.value==='2'})){await p.selectOption('#props select[data-hu="tief"]','1');await W(800)}}
const a=await v();ok(a.hint,'Hinweis «Bürostandard Attika» bei abgesenkter Terrasse über einem Raum '+JSON.stringify(a));
// in den Eigenschaften der Terrasse wählen (echt klicken)
const id=await ev(()=>{const hi=CAD.M.levels[CAD.M.levels.length-1];return(CAD.M.terrasse||[]).find(e=>e.lv===hi.id).id});
await ev(id=>{CAD.sel=id;CAD.renderProps&&CAD.renderProps();CAD.renderPlan()},id);await W(400);
await p.selectOption('#props select[data-hu="tief"]','2');await W(800);
const b=await v();const d=+(b.z-a.z).toFixed(3);
ok(Math.abs(b.ukI-b.zu)<.002,'UK Decke innen = UK unter der Terrasse '+JSON.stringify(b));
ok(Math.abs(b.licht-a.licht)<.002,'lichte Höhe darunter bleibt '+a.licht+' → '+b.licht);
ok(Math.abs(b.eben-b.abs)<.002,'Boden eben hinaus (nur Absatz '+b.abs+')');
ok(Math.abs(b.dkT-a.db)<.002&&Math.abs(b.db-(a.db+d))<.002&&d>.05,'Decke innen '+b.db+' = '+a.db+' + '+d+', unter der Terrasse '+b.dkT);
ok(!b.hint,'Hinweis weg');
const f=await ev(()=>{const lo=CAD.M.levels[CAD.M.levels.length-2];return CAD.decken.felder(lo.id).map(f=>[f.id,f.dbT||null])});
ok(f.length===2&&f.some(x=>x[1]),'Deckenknopf: zwei Felder (innen, unter der Terrasse) '+JSON.stringify(f));
// zurück auf abgesenkt
await ev(id=>{CAD.sel=id;CAD.renderProps&&CAD.renderProps()},id);await W(300);await p.selectOption('#props select[data-hu="tief"]','1');await W(800);
const c=await v();ok(Math.abs(c.z-a.z)<.002&&Math.abs(c.db-a.db)<.002,'zurück: Höhen wie vorher '+JSON.stringify(c));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
