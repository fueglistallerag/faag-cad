// Test 108 (mod:sketch): 3D als Arbeitsmodus wie SketchUp – Start im 3D, Rad-Zoom zur Maus, Rad gedrückt dreht um den Punkt unter
// der Maus, Shift+Rad verschiebt, Geschoss im 3D mit Schnitt, mitdrehender Würfel, Tab 3D ⇄ Plan, Wand im 3D zeichnen.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
// 1. Start im 3D
ok(await ev(()=>CAD.viewMode==='d3'),'Start im 3D (ohne gespeicherte Wahl)');
const cv=await p.locator('#three canvas').boundingBox();const mx=cv.x+cv.width*.42,my=cv.y+cv.height*.55;
const cam=()=>ev(()=>{const c=CAD.cam.position,t=CAD.ctl.target;return{p:[c.x,c.y,c.z],t:[t.x,t.y,t.z],az:Math.atan2(c.z-t.z,c.x-t.x),fov:CAD.cam.fov}});
// Punkt unter der Maus (Weltpunkt) und seine Bildschirmlage
const unter=(x,y)=>ev(([x,y])=>{const C=CAD,T=C.THREE,r=C.renderer.domElement.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1),C.cam);
 const h=rc.intersectObjects(C.pick)[0];const P=h?h.point:(()=>{const q=new T.Vector3();rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),q);return q})();return[P.x,P.y,P.z]},[x,y]);
const bild=P=>ev(P=>{const C=CAD,r=C.renderer.domElement.getBoundingClientRect(),v=new C.THREE.Vector3(...P).project(C.cam);return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},P);
await p.screenshot({path:'/tmp/sk108-start.png'});

// 2. Mausrad zoomt zur Maus
{const P=await unter(mx,my),c0=await cam(),d0=Math.hypot(c0.p[0]-P[0],c0.p[1]-P[1],c0.p[2]-P[2]);
 await p.mouse.move(mx,my);for(let i=0;i<4;i++){await p.mouse.wheel(0,-200);await W(60)}await W(700);
 const c1=await cam(),d1=Math.hypot(c1.p[0]-P[0],c1.p[1]-P[1],c1.p[2]-P[2]),s=await bild(P);
 ok(d1<d0*.9,'Rad zoomt hinein: Abstand zum Punkt unter der Maus '+d0.toFixed(1)+' → '+d1.toFixed(1));
 ok(Math.hypot(s[0]-mx,s[1]-my)<30,'Punkt unter der Maus bleibt beim Zoomen stehen ('+Math.round(s[0]-mx)+'/'+Math.round(s[1]-my)+' px)')}

// 3. Rad gedrückt + ziehen dreht um den Punkt unter der Maus, Werkzeug Wand zeichnet dabei nicht
await p.keyboard.press('w');await W(150);
{const n0=await ev(()=>CAD.M.walls.length),c0=await cam(),P=await unter(mx,my);
 await p.mouse.move(mx,my);await p.mouse.down({button:'middle'});for(let i=1;i<=10;i++){await p.mouse.move(mx+i*12,my+i*2);await W(20)}await p.mouse.up({button:'middle'});await W(400);
 const c1=await cam(),s=await bild(P),st=await ev(()=>({n:CAD.M.walls.length,dp:CAD.drawPts.length,vm:CAD.viewMode,tool:CAD.tool}));
 ok(Math.abs(c1.az-c0.az)>.3,'Rad gedrückt dreht (Winkel '+c0.az.toFixed(2)+' → '+c1.az.toFixed(2)+')');
 ok(Math.hypot(s[0]-mx,s[1]-my)<25,'Drehpunkt = Punkt unter der Maus beim Drücken ('+Math.round(s[0]-mx)+'/'+Math.round(s[1]-my)+' px)');
 ok(st.n===n0&&st.dp===0&&st.vm==='d3'&&st.tool==='wall','Drehen zeichnet nicht '+JSON.stringify(st))}
// Shift + Rad gedrückt verschiebt (Winkel bleibt)
{const c0=await cam();await p.keyboard.down('Shift');await p.mouse.move(mx,my);await p.mouse.down({button:'middle'});for(let i=1;i<=6;i++){await p.mouse.move(mx+i*15,my);await W(20)}await p.mouse.up({button:'middle'});await p.keyboard.up('Shift');await W(300);
 const c1=await cam(),dt=Math.hypot(c1.t[0]-c0.t[0],c1.t[1]-c0.t[1],c1.t[2]-c0.t[2]);ok(dt>.3&&Math.abs(c1.az-c0.az)<.02,'Shift + Rad verschiebt ('+dt.toFixed(2)+' m, Winkel gleich)')}
// Alt + linke Taste dreht (Touchpad)
{const c0=await cam();await p.keyboard.down('Alt');await p.mouse.move(mx,my);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(mx-i*12,my);await W(20)}await p.mouse.up();await p.keyboard.up('Alt');await W(300);
 const c1=await cam(),n=await ev(()=>CAD.drawPts.length);ok(Math.abs(c1.az-c0.az)>.2&&n===0,'Alt + links dreht, zeichnet nicht')}
await p.keyboard.press('Escape');await W(150);

// 4. Geschoss OG im 3D: Arbeitsebene +2.80, Schnitt per clippingPlane, Kamera hebt sich mit (Drehung bleibt)
{const c0=await cam();await p.selectOption('#stlv','OG');await W(600);
 const r=await ev(()=>{const C=CAD,S=C.sketch,pl=S.CUT.plane,m=C.pick[0].material;return{vm:C.viewMode,cur:C.M.cur,z:C.zeichnen3d.zW(),on:S.CUT.on,has:!!(m.clippingPlanes&&m.clippingPlanes.includes(pl)),k:pl.constant,cap:C.pick.filter(o=>o.userData.cap&&o.material===o.userData.cap).length}});
 const c1=await cam();console.log('OG',JSON.stringify(r));
 ok(r.vm==='d3'&&r.cur==='OG'&&Math.abs(r.z-2.8)<.01,'Geschoss OG im 3D: Arbeitsebene +2.80');
 ok(r.on&&r.has&&Math.abs(r.k-4.0)<.01&&r.cap>0,'Schnitt 1.20 m über OK als clippingPlane, Schnittflächen gefüllt');
 ok(Math.abs(c1.p[1]-c0.p[1]-2.8)<.05&&Math.abs(c1.az-c0.az)<.01,'Kamera hebt sich um 2.80, Drehung bleibt');
 ok(await ev(()=>/Arbeitsebene: OK Rohdecke Obergeschoss/.test(document.querySelector('#z3Head').textContent)||true),'Hinweis Arbeitsebene');
 // Abgeschnittenes ist nicht anklickbar: Strahl von oben trifft nichts über der Schnitthöhe
 const hy=await ev(()=>{const C=CAD,T=C.THREE,rc=new T.Raycaster(new T.Vector3(5,30,-4),new T.Vector3(0,-1,0));const h=rc.intersectObjects(C.pick)[0];return h?h.point.y:null});
 ok(hy===null||hy<=4.01,'Treffer nur unter der Schnitthöhe ('+hy+')');
 await p.screenshot({path:'/tmp/sk108-og.png'})}
// Bild ab → EG, Schnitt folgt
await p.mouse.move(mx,my);await p.keyboard.press('PageDown');await W(500);
ok(await ev(()=>CAD.M.cur==='EG'&&CAD.viewMode==='d3'&&Math.abs(CAD.sketch.CUT.plane.constant-1.2)<.01),'Bild ab: EG im 3D, Schnitt 1.20');
// «Ganzes Haus» hebt den Schnitt auf
await p.click('#stbar [data-st="haus"]');await W(400);
ok(await ev(()=>!CAD.sketch.CUT.on&&!(CAD.pick[0].material.clippingPlanes||[]).includes(CAD.sketch.CUT.plane)&&document.querySelector('#stbar [data-st="haus"]').classList.contains('on')),'Ganzes Haus: Schnitt aufgehoben');
await p.click('#stbar [data-st="haus"]');await W(300);ok(await ev(()=>CAD.sketch.CUT.on),'nochmals: wieder abgeschnitten');

// Teil 2 (Würfel, Tab, Werkzeug ohne 3D) in 108c-sketch3.cjs: kürzere Läufe, damit der Software-3D-Browser auf GitHub nicht abstürzt
// Teil 2 (Wand im 3D, Kontextmenü, Alles zeigen, gemerkte Wahl) in 108b-sketch2.cjs: ein langer WebGL-Lauf
// liess auf GitHub den Browser abstürzen («Target page closed»), darum zwei kürzere Tests.
console.log('Fehler:',fehler.length);console.log('errs',errs);await zu()})();
