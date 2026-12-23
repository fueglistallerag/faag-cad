// mod:fang2 (Christian 21.12.2026): Winkelfang an bestehenden Wänden (∥/⟂, schräge Wand 23°), Treppe zwischen zwei
// schrägen Wänden (Wandflucht, Breite = Lichtmass − 2 × 2 cm), Drehen sofort um die Mitte (Wand schliesst wieder an),
// zwei Wände verbinden (Ecke, Bogenecke). Echte Klicks.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
const nah=(a,b,e=0.002)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const A=23*Math.PI/180,U=[Math.cos(A),Math.sin(A)],N=[-Math.sin(A),Math.cos(A)];
 const P=(x,y)=>[40+U[0]*x+N[0]*y,2+U[1]*x+N[1]*y];// Koordinaten im schrägen System (x entlang 23°)
 // zwei schräge Wände 23°, lichter Abstand 1.24 m (Achsen 1.24 + Wandstärke)
 const T=await ev(([a1,b1])=>{const w=CAD.addWall(CAD.M.cur,a1,b1,CAD.wtype);CAD.commit();CAD.joints();return CAD.info(w).T},[P(0,0),P(8,0)]);
 const dy=1.24+T;await ev(([a2,b2])=>{CAD.addWall(CAD.M.cur,a2,b2,CAD.wtype);CAD.commit()},[P(0,dy),P(8,dy)]);
 const ids=await ev(()=>CAD.M.walls.slice(-2).map(w=>w.id));
 const c=P(4,dy/2);await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=70;CAD.renderPlan()},c);await p.waitForTimeout(200);
 const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.x+s[0],r.y+s[1]]},q);
 const ang=w=>{let a=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI;return((a%180)+180)%180};

 /* ---------- 1. Winkelfang parallel ---------- */
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.renderPlan()},P(3,-1.5));
 await p.keyboard.press('Escape');await p.click('.tool[data-t="wall"]');await p.waitForTimeout(150);
 const s0=await S(P(0.5,-2.4));await p.mouse.move(s0[0]+30,s0[1]+10,{steps:3});await p.mouse.move(s0[0],s0[1],{steps:3});await p.mouse.click(s0[0],s0[1]);await p.waitForTimeout(100);await p.screenshot({path:'/tmp/fang2-start.png'});console.log('dp',await ev(()=>JSON.stringify([CAD.drawPts,CAD.tool])));
 // 5 m in Richtung 23° + 1.6° (wie von Hand, nicht genau)
 const e1=[s0[0]+5*70*Math.cos(24.6*Math.PI/180),s0[1]-5*70*Math.sin(24.6*Math.PI/180)];
 await p.mouse.move(e1[0]-20,e1[1]+5,{steps:4});await p.mouse.move(e1[0],e1[1],{steps:3});await p.waitForTimeout(150);
 const sn=await ev(()=>CAD.snapInfo&&{fk:CAD.snapInfo.fk,lab:CAD.snapInfo.lab});
 console.log(await ev(()=>{const a=CAD.drawPts[CAD.drawPts.length-1],s=CAD.snapPoint(CAD.cursor,{ends:true,faces:false});return JSON.stringify({a,c:CAD.cursor,s:{p:s.p,fk:s.fk,kind:s.kind},r:!!CAD.fang2.richt(a,s,{},CAD.cursor),n:CAD.fang2.richtungen(a,CAD.cursor).length,s:CAD.pv.s})}));ok(sn&&sn.fk==='f2par','Fang parallel zur schrägen Wand: '+(sn&&sn.lab));
 ok(await ev(()=>!!document.querySelector('#svg [data-f2fang="par"]')),'Anzeige ∥ mit Fluchtlinie im Plan');
 await p.screenshot({path:'/tmp/fang2-parallel.png'});
 await p.mouse.click(e1[0],e1[1]);await p.waitForTimeout(150);
 let w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{a:w.a,b:w.b}});
 ok(nah(ang(w),23,2e-3),'neue Wand genau 23° (parallel), nicht 15°/30°: '+ang(w).toFixed(4));
 /* ---------- rechtwinklig ---------- */
 const e2=[e1[0]+2.5*70*Math.cos(113.8*Math.PI/180),e1[1]-2.5*70*Math.sin(113.8*Math.PI/180)];
 await p.mouse.move(e2[0],e2[1],{steps:4});await p.waitForTimeout(150);
 const sn2=await ev(()=>CAD.snapInfo&&{fk:CAD.snapInfo.fk,lab:CAD.snapInfo.lab,dp:CAD.drawPts,p:CAD.snapInfo.p});console.log(JSON.stringify(sn2),await ev(()=>{const s=CAD.snapPoint(CAD.cursor,{ends:true,faces:false});return JSON.stringify({c:CAD.cursor,s:{p:s.p,fk:s.fk,lab:s.lab,kind:s.kind,tr:s.track}})}));
 await p.screenshot({path:'/tmp/fang2-recht.png'});ok(sn2&&sn2.fk==='f2perp','Fang rechtwinklig zur Wand: '+(sn2&&sn2.lab));
 ok(await ev(()=>!!document.querySelector('#svg [data-f2fang="perp"] path')),'Anzeige ⟂ mit Winkelzeichen');
 await p.screenshot({path:'/tmp/fang2-recht.png'});
 await p.mouse.click(e2[0],e2[1]);await p.waitForTimeout(100);
 w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{a:w.a,b:w.b}});
 ok(nah(ang(w),113,2e-3),'zweite Wand genau 113° (rechtwinklig): '+ang(w).toFixed(4));
 // Alt = frei
 const e3=[e2[0]+100,e2[1]-43];await p.keyboard.down('Alt');await p.mouse.move(e3[0],e3[1],{steps:3});await p.waitForTimeout(100);
 ok(await ev(()=>!(CAD.snapInfo&&CAD.snapInfo.f2)),'Alt: kein Richtungsfang');await p.keyboard.up('Alt');
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(100);

 /* ---------- Treffpunkt auf der Wandkante: Richtung + Kante ---------- */
 // Linie (Zeichnen) parallel bis an die Kante einer Querwand
 /* ---------- 2. Treppe zwischen zwei schrägen Wänden ---------- */
 await p.click('.tool[data-t="treppe"]');await p.waitForTimeout(150);
 const st0=await S(P(2.5,dy/2));await p.mouse.move(st0[0]-10,st0[1],{steps:3});await p.mouse.move(st0[0],st0[1],{steps:2});await p.waitForTimeout(150);
 await p.screenshot({path:'/tmp/fang2-treppe-vor.png'});
 await p.mouse.click(st0[0],st0[1]);await p.waitForTimeout(200);
 const ti=await ev(([w1,w2])=>{const st=CAD.M.stairs[CAD.M.stairs.length-1],O=CAD.STX.shape(st).outline;CAD.joints();
  const g=id=>{const w=CAD.findAny(id),I=CAD.info(w);return O.map(q=>Math.abs((q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1])-I.T/2)};
  return{id:st.id,dir:Math.atan2(st.dir[1],st.dir[0])*180/Math.PI,w:st.w,bm:st.bm,g1:Math.min(...g(w1)),g2:Math.min(...g(w2))}},ids);
 console.log(JSON.stringify(ti));
 ok(nah(((ti.dir%180)+180)%180,23,1e-3),'Treppe folgt der Wandflucht 23°');
 ok(nah(ti.g1,.02,.001)&&nah(ti.g2,.02,.001),'Fuge 2 cm zu beiden Wänden ('+ti.g1.toFixed(4)+' / '+ti.g2.toFixed(4)+')');
 const dh=await ev(id=>CAD.STX.info(CAD.findAny(id)).dh,ti.id);ok(dh>=2.1-1e-3,'Durchgangshöhe passt zum Deckenloch ('+dh.toFixed(2)+' m)');
 ok(ti.bm&&nah(ti.bm.lm,1.24,.001),'Lichtmass roh 1.24 m gemerkt');
 const tx=await ev(()=>{const e=document.querySelector('#props [data-f2breite]');return e&&e.textContent});
 ok(tx&&/Lichtmass roh/.test(tx)&&/1\.24/.test(tx),'Eigenschaften: wo die Breite gemessen wird: '+tx);
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=110;CAD.renderPlan()},P(2.5,dy/2));await p.waitForTimeout(200);
 await p.screenshot({path:'/tmp/fang2-treppe.png'});
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=70;CAD.renderPlan()},c);
 await p.keyboard.press('Escape');await p.waehlen();await p.waitForTimeout(100);

 /* ---------- 3. Drehen sofort um die Mitte, Anschluss bleibt ---------- */
 // die rechtwinklige Wand (W letzte) hängt an der parallelen: Ende gemeinsam
 const wid=await ev(()=>CAD.M.walls[CAD.M.walls.length-1].id),wp=await ev(()=>CAD.M.walls[CAD.M.walls.length-2].id);
 const m=await ev(id=>{const w=CAD.findAny(id);return[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]},wid);const ms=await S(m);
 await p.mouse.click(ms[0],ms[1]);await p.waitForTimeout(150);
 ok(await ev(id=>CAD.sel===id,wid),'Wand angeklickt');
 await p.click('[data-fx="dreh"] >> visible=true');await p.waitForTimeout(150);await p.keyboard.type('10');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 const dr=await ev(([a,b])=>{const w=CAD.findAny(a),o=CAD.findAny(b);return{ang:Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI,dj:Math.min(...[w.a,w.b].flatMap(q=>[o.a,o.b].map(r=>Math.hypot(q[0]-r[0],q[1]-r[1]))))}},[wid,wp]);
 ok(nah(((dr.ang%180)+180)%180,123,1e-3),'Winkel tippen + Enter: sofort um 10° gedreht ('+dr.ang.toFixed(3)+')');
 ok(dr.dj<1e-4,'Ecke an der Nachbarwand wieder geschlossen ('+dr.dj+')');
 await p.screenshot({path:'/tmp/fang2-dreh.png'});
 // Knopf Drehen (Christian 22.12.2026 «ich will das selber drehen können»): startet freies Drehen mit der Maus, Fang 45°/90° und parallel
 await p.click('[data-fx="dreh"] >> visible=true');await p.waitForTimeout(200);
 ok(await ev(()=>/Maus bewegen/.test(document.body.innerText)),'Knopf Drehen: Drehen mit der Maus läuft, nichts sofort gedreht');
 ok(await ev(id=>{const w=CAD.findAny(id);const a=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI;return Math.abs(((a%180)+180)%180-123)<1e-3},wid),'vor der Mausbewegung unverändert (123°)');
 // Mitte neu bestimmen (die Wand ist nach dem Schliessen länger); gemessen wird die Drehung zwischen zwei Mausstellungen, der Bezug ist die erste
 {const c=await S(await ev(id=>{const w=CAD.findAny(id);return[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]},wid)),auf=async g=>{const r=g*Math.PI/180;await p.mouse.move(c[0]+80*Math.cos(r),c[1]-80*Math.sin(r),{steps:2});await p.waitForTimeout(120);return ev(id=>{const w=CAD.findAny(id);return Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI},wid)};
  await auf(0);const w1=await auf(10);await auf(20);await auf(33);const w2=await auf(41),an=((w2-w1+540)%360)-180;
  ok(Math.abs(an-31)<=5.5,'dreht mit der Maus mit (Maus 31°, Wand '+an.toFixed(1)+'°; Fang ±2.5°)');
  await p.keyboard.press('Escape');await p.waitForTimeout(150)}
 ok(await ev(id=>{const w=CAD.findAny(id);const a=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI;return Math.abs(((a%180)+180)%180-123)<1e-3},wid),'Esc: Drehung zurück (123°)');
 {const q=await S(await ev(id=>{const w=CAD.findAny(id);return[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]},wid));await p.mouse.click(q[0],q[1])}await p.waitForTimeout(150);await p.click('[data-fx="dreh"] >> visible=true');await p.waitForTimeout(150);await p.keyboard.type('-10');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 ok(await ev(id=>{const w=CAD.findAny(id);const a=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI;return Math.abs(((a%180)+180)%180-113)<1e-3},wid),'Knopf Drehen, «-10» + Enter: auf 113°');
 ok(await ev(()=>!(CAD.fang.FX)),'Drehen beendet');

 /* ---------- 4. Zwei Wände verbinden ---------- */
 // freie schräge Wand, die nicht an die Querwand reicht (wie fang-verlaengerung.png)
 const vw=await ev(([a,b,c2,d])=>{const w1=CAD.addWall(CAD.M.cur,a,b,CAD.wtype),w2=CAD.addWall(CAD.M.cur,c2,d,CAD.wtype);CAD.commit();return[w1.id,w2.id]},[P(1,dy+4),P(7,dy+4),P(0,dy+1.6),P(0,dy+3.4)]);
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=70;CAD.renderPlan()},P(3,dy+3));await p.waitForTimeout(150);
 let v1=await S(P(4,dy+4)),v2=await S(P(0,dy+2.5));const neu=async()=>{v1=await S(P(4,dy+4));v2=await S(P(0,dy+2.5))};// Lage des Plans neu: die linke Spalte ändert ihre Breite
 await neu();await p.mouse.click(v1[0],v1[1]);await p.waitForTimeout(400);await neu();await p.mouse.click(v2[0],v2[1]);await p.waitForTimeout(200);
 ok(await ev(()=>!!document.querySelector('#svg [data-f2verb]')),'zwei Wände nacheinander angeklickt: «Verbinden» am Element');
 ok(await ev(()=>!!document.querySelector('#props [data-f2fx="verb"]')),'«Verbinden» auch rechts');
 await p.screenshot({path:'/tmp/fang2-verbinden-vor.png'});
 const bb=await ev(()=>{const r=document.querySelector('#svg rect[data-f2verb]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 await p.mouse.click(bb[0],bb[1]);await p.waitForTimeout(200);
 const vj=await ev(([a,b])=>{const w=CAD.findAny(a),o=CAD.findAny(b);return Math.min(...[w.a,w.b].flatMap(q=>[o.a,o.b].map(r=>Math.hypot(q[0]-r[0],q[1]-r[1]))))},vw);
 ok(vj<1e-4,'Ecke geschlossen (Endpunkte gemeinsam)');
 await p.screenshot({path:'/tmp/fang2-verbinden.png'});
 // Bogenecke: Ctrl+Z, dann mit Radius über das Feld rechts
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 await neu();await p.mouse.click(v1[0],v1[1]);await p.waitForTimeout(400);await neu();await p.mouse.click(v2[0],v2[1]);await p.waitForTimeout(200);
 await p.fill('#f2rad','80');await p.focus('#f2rad');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 const bl=await ev(()=>CAD.M.walls.filter(w=>w.bg).reduce((s,w)=>s+Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),0));ok(Math.abs(bl-0.8*Math.PI/2)<.02,'Bogen R 80 cm, Viertelkreis (Länge '+bl.toFixed(3)+')');
 const bo=await ev(()=>CAD.M.walls.filter(w=>w.bg).length);ok(bo>0,'Radius 80 cm: Bogenecke als Bogenwand ('+bo+' Stücke)');
 await p.screenshot({path:'/tmp/fang2-bogen.png'});
 // TR mit zwei gewählten Wänden (Shift) = verbinden
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);await p.keyboard.press('Escape');
 await p.waitForTimeout(400);await neu();await p.mouse.click(v1[0],v1[1]);await p.waitForTimeout(400);await neu();await p.keyboard.down('Shift');await p.mouse.click(v2[0],v2[1]);await p.keyboard.up('Shift');await p.waitForTimeout(150);
 const r=await ev(()=>{const c=document.getElementById('cmd');return !!c});console.log('gewählt',await ev(()=>JSON.stringify([CAD.sel,[...CAD.hl]])));
 if(r){await p.click('#cmd');await p.keyboard.type('stutzen');await p.keyboard.press('Enter');await p.waitForTimeout(300);
  const vj2=await ev(([a,b])=>{const w=CAD.findAny(a),o=CAD.findAny(b);return Math.min(...[w.a,w.b].flatMap(q=>[o.a,o.b].map(r=>Math.hypot(q[0]-r[0],q[1]-r[1]))))},vw);
  ok(vj2<1e-4,'«stutzen» (TR) mit zwei Wänden verbindet ebenso')}
 await p.screenshot({path:'/tmp/fang2-ergebnis.png'});
}catch(e){console.log(e.message);process.exitCode=1}
console.log('errs',errs);await zu()})();
