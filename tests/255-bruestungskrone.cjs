// Test 255 (mod:huelle): Brüstungskrone nach Bürodetail 26 (Christian 25.12.2026: «dieses Detail könnte man auch noch genauer zeichnen»).
// 1:20: Holzauflager mit 5 % Gefälle zur Terrasse, Abdeckblech 5 cm vor beiden Seiten mit Tropfkante, Abdichtung innen bis 12 cm über Belag,
// Sockelschutzblech, Bitumenkeil. 1:50: nur der Umriss. Prüfung «Rand nur … cm über dem Belag» unter 12 cm (SIA 271).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>c[1]),re);
try{
await W(800);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,12],[0,12]]);Wl('OG',[[0,6],[12,6],[12,12],[0,12]]);
 if(!M.secs||!M.secs.length)M.secs=[{id:'A',name:'Schnitt A',a:[6,-3],b:[6,9]}];else{M.secs[0].a=[6,-3];M.secs[0].b=[6,9]}
 C.commit();C.select(null);C.setLevel('OG');C.renderPlan()});await W(600);
const T=await ev(()=>{const t=CAD.huelle.ana().terr[0];return{ok:t.ok,zp:t.zp,rand:t.s.rand}});
ok(T.zp-T.ok>=.12,'Terrasse mit Rand (Aufbordung) '+JSON.stringify(T));
await p.click('#pbtree >> text=Schnitt A');await W(1200);
await ev(()=>CAD.setScale(20));await W(800);
const K=await ev(()=>CAD.elevData().cuts.filter(c=>c.krone).map(c=>({k:c.krone,u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1,poly:c.poly||null,mat:c.mat})));
const arten=K.map(c=>c.k);
ok(['holz','blech','abd','keil','sockel'].every(a=>arten.includes(a)),'1:20: Holzauflager, Blech, Abdichtung, Keil, Sockelblech '+JSON.stringify(arten));
const H=K.find(c=>c.k==='holz'),B=K.find(c=>c.k==='blech'),A=K.find(c=>c.k==='abd');
if(H&&B&&A){
 // Terrasse liegt bei grösserem u (Schnitt von aussen nach innen): Holz innen tiefer, Gefälle mind. 5 %
 const P=H.poly,zi=P[2][1],zo=P[3][1],W0=H.u1-H.u0,g=(zo-zi)/W0;ok(P[2][0]>P[3][0]&&zi<zo&&g>=.049,'Holzauflager fällt zur Terrasse, '+(g*100).toFixed(1)+' %');
 ok(Math.abs((H.u0-B.u0)-.05)<.003&&Math.abs((B.u1-H.u1)-.05)<.003,'Blech 5 cm vor beiden Seiten');
 const zs=B.poly.map(q=>q[1]),zmin=Math.min(...zs);ok(zmin<T.zp+.02,'Tropfkante: Blech hängt aussen und innen herunter');
 ok(A.z1>=T.ok+.12-1e-6&&A.u0>=H.u1-.001,'Abdichtung innen bis 12 cm über Belag ('+(A.z1-T.ok).toFixed(3)+')');
}
// Bild: Krone sichtbar
await ev(()=>{const C=CAD,H=C.elevData().cuts.find(c=>c.krone==='holz');C.pv.cx=(H.u0+H.u1)/2;C.pv.cy=H.z0-.1;C.pv.s=700;C.renderElev()});await W(500);
await p.screenshot({path:'/tmp/255-krone20.png'});
await ev(()=>CAD.setScale(50));await W(800);
const K5=await ev(()=>CAD.elevData().cuts.filter(c=>c.krone).map(c=>({k:c.krone,mat:c.mat,n:c.poly&&c.poly.length})));
ok(K5.length===1&&K5[0].k===1&&K5[0].mat==='frame'&&K5[0].n===8,'1:50: nur der Umriss der Abdeckung '+JSON.stringify(K5));
// Fassade: Abdeckblech als Stirn bis OK Blech
await p.click('#pbtree >> text=Fassade Süd');await W(1200);
const Fz=await ev(z=>{const D=CAD.elevData();return D.items.filter(i=>i.t==='p'&&i.pts&&i.pts.length===4&&Math.abs(i.pts[0][1]-z)<1e-6).map(i=>i.pts[2][1]-z)},T.zp);
ok(Fz.some(h=>Math.abs(h-.048)<.002),'Fassade: Abdeckblech 4.8 cm hoch '+JSON.stringify(Fz));
ok((await chk('über dem Belag. Abdichtung mind. 12 cm')).length===0,'keine Meldung bei '+Math.round((T.zp-T.ok)*100)+' cm Rand');
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0];let e=(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);if(!e)C.M.store.terrasse.push(e={id:C.nid('TE'),lv:t.hi.id});e.hp=.08;C.commit()});await W(500);
const h2=await ev(()=>{const t=CAD.huelle.ana().terr[0];return t.zp-t.ok});
ok(Math.abs(h2-.08)<.002,'Randhöhe von Hand 8 cm');
ok((await chk('Rand nur 8 cm über dem Belag')).length===1,'Prüfung: Rand unter 12 cm (SIA 271)');
}catch(e){console.log(e);fehler.push(String(e))}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('255-bruestungskrone.cjs: errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
