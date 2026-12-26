// Bürostandard Attika als Vorgabe (Christian 24.12.2026: «muss ich nur bei jetzt den Plan machen, sonst ist es nachher übernommen?»):
// entsteht neu eine Terrasse auf dem obersten Geschoss über Räumen, ist sie gleich «Attika eben». Ältere Zeichnungen ändern sich beim Öffnen nicht. Erfunden.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
const bau=alt=>ev(alt=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 M.levels.length=2;M.levels[0].z=0;M.levels[0].h=2.8;M.levels[1].z=2.8;M.levels[1].h=2.8;delete M.levels[1].db;
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 for(const l of M.levels)ring(l.id,[[0,0],[10,0],[10,10],[0,10]]);M.rooms.push({id:'R1',lv:M.levels[1].id,name:'Bad',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});
 M.levels.push({id:'DG',name:'Attika',kurz:'AT',z:5.6,h:2.8});
 if(alt){ring('DG',[[0,0],[6,0],[6,10],[0,10]]);M.huelle={done:[]}}/* ältere Zeichnung: Attika schon da, Regel noch unbekannt */
 M.cur=alt?'DG':M.levels[1].id;C.tool='sel';C.commit()},alt);
const v=()=>ev(()=>{const C=CAD,M=C.M,hi=M.levels.find(l=>l.id==='DG'),lo=M.levels[M.levels.length-2],el=(M.terrasse||[]).find(e=>e.lv==='DG');
 return{z:hi.z,db:+(+lo.db||.28).toFixed(3),tief:el&&el.tief,hint:C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).some(c=>/Bürostandard Attika/.test(c[1]))}});
// neue Zeichnung: Attika-Wände zeichnen → Terrasse entsteht → Attika eben
await bau(false);await W(600);
await ev(()=>{const C=CAD,M=C.M;M.cur='DG';for(const [a,b] of [[[0,0],[6,0]],[[6,0],[6,10]],[[6,10],[0,10]],[[0,10],[0,0]]])M.walls.push({id:C.nid('W'),lv:'DG',a,b,type:'AW36'});C.commit()});await W(1200);
const a=await v();ok(a.tief===2&&a.z>5.6+.05&&a.db>.28+.05&&!a.hint,'neue Attika-Terrasse: gleich «Attika eben» '+JSON.stringify(a));
// ältere Zeichnung beim Öffnen: nichts still ändern, Hinweis bleibt
await bau(true);await W(1200);
const b=await v();ok(b.tief!==2&&Math.abs(b.z-5.6)<.001&&Math.abs(b.db-.28)<.001,'ältere Zeichnung bleibt wie sie ist '+JSON.stringify(b));ok(b.hint,'dort Hinweis mit «Beheben»');
// «Beheben» richtet Attika eben ein
const fx=await ev(()=>{const c=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Bürostandard Attika/.test(c[1]));const F=(CAD.hgFix||[]).find(f=>f[0].test(c[1]));if(!F)return null;const t=F[2](c);return[F[1],t]});
const c2=await v();ok(fx&&fx[0]==='Attika eben einrichten'&&c2.tief===2&&c2.z>5.6+.05,'Knopf «Attika eben einrichten» wirkt '+JSON.stringify([fx,c2]));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
