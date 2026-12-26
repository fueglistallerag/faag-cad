// mod:frostterrain – Frostriegel und Sockel-XPS ab dem echten Terrain (Christian 26.12.2026: «Wenn die Isolation ins Erdreich kommt,
// 60cm über Erdreich XPS. 80cm Frostriegel ist von Terrain gemessen und nicht von EG Kote.»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};
// Gelände fällt nach Osten: z = −0.20 − 0.10·x (Modellhöhe, ±0.00 = OK FB EG)
const TER='x=>-.2-.1*x';
const gelaende=()=>ev(t=>{const f=eval(t),C=CAD;C.terrZ=q=>f(q[0]);C.HOOKS.elevTer.unshift(D=>{const E=D.E;return u=>f(E.O[0]+u*E.u[0])});C.commit()},TER);
// 1) Teil ohne Keller: Keller nur unter der linken Hälfte des Beispielhauses (10 × 8 m)
await ev(()=>{const M=CAD.M;M.levels.unshift({id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});const P=[[0,0],[5,0],[5,8],[0,8]];
 for(let i=0;i<4;i++)M.walls.push({id:'WU'+i,lv:'UG',a:P[i],b:P[(i+1)%4],type:'AW38',ph:'n'});M.rooms.push({id:'RU1',lv:'UG',name:'Keller',poly:[[.125,.125],[4.875,.125],[4.875,7.875],[.125,7.875]]});CAD.commit()});await W(800);
await gelaende();await W(300);
await p.click('#pbtree >> text=Schnitt A');await W(2000);
const lies=()=>ev(()=>{const C=CAD,D=C.elevData(),E=D.E,T=C.frostT.schnitt(D);return{uk:C.M.walls.filter(w=>w.lv==='EG').map(w=>[w.id,C.frostT.uk(w)]),
 fr:D.cuts.filter(c=>c.s50==='frost'&&c.poly).map(c=>c.poly),xps:D.cuts.filter(c=>c.mat==='daemm'&&c.art==='d_xps'&&!c.grund&&!c.poly&&c.z1-c.z0>.3).map(c=>({u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1,t:Math.max(T(c.u0-.3),T(c.u1+.3))})),
 sw:D.cuts.filter(c=>c.mat==='daemm'&&c.art!=='d_xps'&&!c.grund&&!c.thin&&c.u1-c.u0<.6&&c.z1-c.z0>.05).map(c=>({u0:c.u0,z0:c.z0,t:Math.max(T(c.u0-.3),T(c.u1+.3))})),ter:[0,5,10].map(u=>T(u)),aus:(()=>{const m=D.cuts.filter(c=>!c.poly&&(c.mat==='mauer'||c.mat==='beton')&&c.z1-c.z0>1);return[Math.min(...m.map(c=>c.u0)),Math.max(...m.map(c=>c.u1))]})(),tf:D.cuts.filter(c=>c.s50==='frost'&&c.poly).map(c=>{const z=Math.min(...c.poly.map(q=>q[1]));return c.poly.filter(q=>Math.abs(q[1]-z)<.005).map(q=>[q[0],z,T(q[0]+(q[0]>(c.poly[0][0]+c.poly[1][0])/2?.3:-.3))])})}});
let r=await lies();const near=(a,b,e=.02)=>Math.abs(a-b)<e;
ok(r.ter[2]<r.ter[0]-.5,'Gelände im Schnitt fällt '+JSON.stringify(r.ter.map(z=>+z.toFixed(2))));
const pl=r.fr[0];ok(!!pl,'Teil ohne Keller: Platte mit Frostriegel');
if(pl){const zmin=Math.min(...pl.map(q=>q[1])),us=pl.filter(q=>near(q[1],zmin,.005)).map(q=>q[0]);
 const tR=Math.max(...r.tf.flat().map(q=>q[2]));ok(zmin<=tR-.8+.005,'Frostriegel UK '+zmin.toFixed(2)+' mindestens 80 cm unter dem Terrain an der Wand ('+tR.toFixed(2)+')');
 ok(zmin<-1.5,'nicht mehr 80 cm unter der EG-Kote (−0.80), sondern ab Terrain '+zmin.toFixed(2));
 ok(us.every(u=>u>9),'Riegel nur aussen, nicht an der Kellerwand '+JSON.stringify(us))}
const ost=r.uk.filter(([,z])=>z<-1.9);ok(ost.length>=1&&ost.every(([,z])=>z<=-.2-.1*10-.8+.01),'je Wand UK = tiefstes Terrain entlang der Wand − 80 cm '+JSON.stringify(r.uk.map(([i,z])=>[i,+z.toFixed(2)])));
// Sockel: XPS bis 60 cm über Terrain, keine andere Dämmung unter Terrain + 60 cm
const xr=r.xps.filter(c=>c.u0>9.5);ok(xr.length>=1&&xr.every(c=>near(c.z1,c.t+.6,.03)),'Sockel-XPS aussen bis Terrain + 60 cm '+JSON.stringify(xr.map(c=>[+c.z1.toFixed(2),+(c.t+.6).toFixed(2)])));
ok(xr.some(c=>c.z0<-1.5),'XPS läuft bis UK Frostriegel');
const aussen=c=>c.u0<r.aus[0]+.6||c.u0>r.aus[1]-.6;ok(!r.sw.some(c=>aussen(c)&&c.z0<c.t+.6-.03),'keine Steinwolle/EPS im Erdreich oder unter Terrain + 60 cm '+JSON.stringify(r.sw.filter(c=>aussen(c)&&c.z0<c.t+.6-.03).map(c=>[+c.u0.toFixed(2),+c.z0.toFixed(2)])));
// Mengen gehen mit
const mg=await ev(()=>{const L=CAD.listen.LISTS;return{md:L.md.rows().filter(r=>r.v.bt==='Frostriegel').map(r=>[r.v.schicht,r.v.A,r.v.V]),mw:L.mw.rows().filter(r=>r.v.typ==='Sockel').map(r=>[r.v.gs,r.v.A])}});
ok(mg.md.some(([s,,V])=>s==='Beton'&&V>.5)&&mg.md.some(([s])=>s==='Wärmedämmung XPS')&&mg.md.some(([s])=>s==='Magerbeton'),'Materialliste Decken: Frostriegel Beton, XPS, Magerbeton '+JSON.stringify(mg.md));
ok(mg.mw.some(([g,A])=>g==='Untergeschoss'&&A>10),'Materialliste Wände: Sockeldämmung XPS als eigene Zeile '+JSON.stringify(mg.mw));
// 2) Haus ohne Keller: Frostriegel unter dem EG folgt ebenfalls dem Terrain
await ev(()=>{const M=CAD.M;M.levels=M.levels.filter(l=>l.id!=='UG');M.store.walls=M.store.walls.filter(w=>w.lv!=='UG');M.store.rooms=M.store.rooms.filter(r=>r.lv!=='UG');CAD.commit()});await W(800);
await p.click('#pbtree >> text=Schnitt A');await W(1500);
r=await lies();const zs=r.fr.flatMap(P=>P.map(q=>q[1]));const zm=zs.length?Math.min(...zs):0;
ok(zs.length&&zm<-1.9,'ohne Keller: Riegel im Osten ab Terrain '+zm.toFixed(2));
const um=(r.aus[0]+r.aus[1])/2,west=r.fr.flatMap(P=>P.filter(q=>q[0]<um).map(q=>q[1]));ok(west.length&&Math.min(...west)>zm+.5,'Riegel im Westen weniger tief (höheres Terrain) '+(west.length?Math.min(...west).toFixed(2):'–'));
await p.screenshot({path:'/tmp/t279.png'});
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
