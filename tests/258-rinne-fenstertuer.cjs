// Test 258 (mod:rinne): Rinne vor der Fenstertür auf der Terrasse (Christian 25.12.2026: «vor den Fenstern beim Attika-Geschoss braucht
// es eine Rinne, wenn dort der Boden weniger als 5 % durchlässt. Also bei Platten sicher, bei Holzboden könnten wir die 5 % erreichen»).
// Merkblatt GH FD 1/11 (SIA 271 Ziff. 5.2): Anschluss < 60 mm über Belag → Rinne; Holzrost mit Fugen ≥ 8 mm und ≥ 5 % Fugenanteil ohne Rinne.
// Grundriss mit Rost und «Rinne», Schnitt: Belag unterbrochen, Abdichtung unter der Schwelle an den Rahmen, kein Blech vor der Tür.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>c[1]),re);
const RL=()=>ev(()=>CAD.rinne.liste('OG').map(r=>({id:r.o.id,poly:r.poly})));
try{
await W(800);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,12],[0,12]]);Wl('OG',[[0,6],[12,6],[12,12],[0,12]]);
 const w=M.walls.find(x=>x.lv==='OG'&&x.a[1]===6&&x.b[1]===6);M.open.push({id:'FT1',kind:'fenster',wall:w.id,t:6,w:1.2,h:2.3,sill:0});
 const w2=M.walls.find(x=>x.lv==='OG'&&x.a[0]===12&&x.b[0]===12);M.open.push({id:'FX1',kind:'fenster',wall:w2.id,t:3,w:1.2,h:1.4,sill:.9});
 C.commit();C.select(null);C.setLevel('OG');C.setScale(50);C.renderPlan()});await W(800);
let R=await RL();
ok(R.length===1&&R[0].id==='FT1','Platten, Absatz 3 cm: Rinne nur vor der Fenstertür (nicht vor dem Fenster mit Brüstung) '+JSON.stringify(R.map(r=>r.id)));
const ys=R[0]?R[0].poly.map(q=>q[1]):[0],xs=R[0]?R[0].poly.map(q=>q[0]):[0];
ok(Math.max(...ys)<6+1e-6&&Math.min(...ys)>5.5&&Math.max(...ys)-Math.min(...ys)>=.149,'Rinne aussen vor dem Rahmen, mind. 15 cm breit: y '+Math.min(...ys).toFixed(3)+'…'+Math.max(...ys).toFixed(3));
ok(Math.abs(Math.min(...xs)-5.4)<.01&&Math.abs(Math.max(...xs)-6.6)<.01,'Rinne so breit wie die Öffnung');
// Grundriss: Fläche, Rost, Anschrift
await ev(()=>{const C=CAD;C.pv.cx=6;C.pv.cy=6;C.pv.s=150;C.renderPlan()});await W(500);
ok(await p.locator('[data-rinne] path').count()>=2,'Grundriss: Rinne mit Rost gezeichnet');
ok((await p.locator('[data-rinne-txt]').count())===1&&(await p.locator('[data-rinne-txt]').textContent())==='Rinne','Grundriss: angeschrieben «Rinne»');
// Schnitt durch die Tür
await ev(()=>{const C=CAD;C.M.secs[0].a=[6,1];C.M.secs[0].b=[6,10];C.commit()});await W(300);
await p.click('#pbtree >> text=Schnitt A');await W(1200);await ev(()=>CAD.setScale(50));await W(800);
let S=await ev(()=>{const D=CAD.elevData(),E=D.E,R=D.cuts.filter(c=>c.rinne===1),u0=Math.min(...R.map(c=>c.u0)),u1=Math.max(...R.map(c=>c.u1));
 return{n:R.length,u0,u1,belag:D.cuts.filter(c=>(c.mat==='ub'||c.mat==='luft')&&c.thin&&!c.rinne&&c.u1>u0+.002&&c.u0<u1-.002&&c.z0>5).length,
  blech:D.cuts.filter(c=>c.blech&&c.u1>u0-.05&&c.u0<u1+.05).length,abd:(()=>{const z0=Math.min(...R.map(c=>c.z0));return(E._abd||[]).some(P=>P.some(q=>Math.abs(q[0]-u1)<.01&&Math.abs(q[1]-(z0+.05))<.003)&&P.some(q=>Math.abs(q[0]-u1)<.01&&Math.abs(q[1]-z0)<.003))})()}});
ok(S.n===3,'Schnitt: Rinne als U-Profil');ok(S.belag===0,'Schnitt: Belag und Stelzlager über der Rinne unterbrochen');
ok(S.blech===0,'Schnitt: kein Anschlussblech 15 cm vor der Fenstertür');ok(S.abd,'Schnitt: Abdichtung unter der Rinne bis an den Rahmen und dort hochgezogen');
await ev(()=>CAD.renderElev());await W(500);
ok(await p.locator('[data-rinne-s] text').count()===2&&/Rinne mit Rost/.test(await p.locator('[data-rinne-s] text').first().textContent()),'Schnitt: «Rinne mit Rost, direkt entwässert» angeschrieben');
// Holzrost: Fugen 10 mm → keine Rinne; 6 mm → Rinne und Meldung
await p.click('[data-pb="l:OG"]');await W(400);await ev(()=>{const C=CAD;C.pv.cx=6;C.pv.cy=3;C.pv.s=60;C.renderPlan()});await W(300);
const hit=await ev(()=>{const s=CAD.W2S([3,3]),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]});await p.mouse.click(hit[0],hit[1]);await W(400);
ok(await ev(()=>String(CAD.sel).startsWith('GT')),'Terrasse gewählt');
await p.selectOption('[data-hu="nutz"]','holz');await W(500);
await p.fill('[data-hu="holzF"]','10');await p.press('[data-hu="holzF"]','Tab');await W(500);
R=await RL();ok(R.length===0,'Holzrost 140 mm, Fuge 10 mm (6,7 %): keine Rinne');
ok(/Fugenanteil 6,7 %/.test(await p.locator('[data-hu-fuge]').textContent()),'Eigenschaften: Fugenanteil gerechnet');
ok(await p.locator('[data-rinne] path').count()===0,'Grundriss: keine Rinne');
await p.fill('[data-hu="holzF"]','6');await p.press('[data-hu="holzF"]','Tab');await W(500);
R=await RL();ok(R.length===1,'Fuge 6 mm: Rinne wieder da');
ok((await chk('Holzrost mit Fuge 6 mm')).length===1,'Prüfung: Holzrost mit zu kleinen Fugen');
ok(await ev(()=>CAD.huelle.schichten(CAD.huelle.ana().terr[0]).some(l=>/Holzrost/.test(l.n))),'Aufbau: Holzrost statt Zementplatten');
await p.selectOption('[data-hu="nutz"]','platten');await W(400);
// Absatz 6 cm: Abdichtung ≥ 60 mm über dem Belag → keine Rinne
await p.fill('[data-hu="abs"]','0.06');await p.press('[data-hu="abs"]','Tab');await W(500);
R=await RL();ok(R.length===0,'Absatz 6 cm: keine Rinne nötig');
}catch(e){console.log('FEHLER',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
