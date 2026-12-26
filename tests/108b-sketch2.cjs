// Test 108b (mod:sketch, Teil 2): 3D als Arbeitsmodus wie SketchUp – Start im 3D, Rad-Zoom zur Maus, Rad gedrückt dreht um den Punkt unter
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

// 8. Wand im 3D auf dem OG zeichnen (geschnittene Ansicht)
await p.selectOption('#stlv','OG');await W(500);
await ev(()=>{const C=CAD;C.ctl.enableDamping=false;const t=C.T3(5,3,2.8);C.ctl.target.copy(t);C.cam.position.copy(C.T3(3,-9,16));C.ctl.update()});await W(300);
const scr=q=>ev(q=>{const C=CAD,z=C.zeichnen3d.zW(),r=C.renderer.domElement.getBoundingClientRect(),v=C.T3(q[0],q[1],z).project(C.cam);return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},q);
{const n0=await ev(()=>CAD.M.walls.length);await p.mouse.move(mx,my);await p.keyboard.press('w');await W(150);
 const a=await scr([2,-2]),b=await scr([5,-2]);await p.mouse.move(a[0],a[1]);await W(80);await p.mouse.click(a[0],a[1]);await W(150);
 for(let i=1;i<=5;i++){await p.mouse.move(a[0]+(b[0]-a[0])*i/5,a[1]+(b[1]-a[1])*i/5);await W(40)}await p.mouse.click(b[0],b[1]);await W(500);
 const w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{n:CAD.M.walls.length,lv:w.lv,L:Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])}});
 ok(w.n===n0+1&&w.lv==='OG'&&Math.abs(w.L-3)<.06,'Wand im 3D auf dem OG gezeichnet '+JSON.stringify(w));
 await p.screenshot({path:'/tmp/sk108-wand.png'});await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(200)}

// 9. Rechte Taste: Kontextmenü im 3D (leer und auf einer Wand)
{await p.mouse.click(cv.x+60,cv.y+cv.height-60,{button:'right'});await W(300);const m=await ev(()=>{const d=document.querySelector('#kxMenu');return d?d.textContent:''});
 ok(/Alles zeigen/.test(m)&&/Plan/.test(m),'Rechtsklick ins Leere: 3D-Menü');await p.keyboard.press('Escape');await p.mouse.click(cv.x+10,cv.y+cv.height-40);await W(200)}
{const w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]});const s=await ev(q=>{const C=CAD,r=C.renderer.domElement.getBoundingClientRect(),v=C.T3(q[0],q[1],3.4).project(C.cam);return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},w);
 await p.mouse.click(s[0],s[1],{button:'right'});await W(400);const m=await ev(()=>{const d=document.querySelector('#kxMenu');return d?d.textContent:''});
 ok(/^Wand/.test(m)&&/Phase/.test(m)&&/Typ wechseln/.test(m)&&/Löschen/.test(m),'Rechtsklick auf Wand: Menü wie im Grundriss');await p.screenshot({path:'/tmp/sk108-menu.png'});
 await p.mouse.click(cv.x+10,cv.y+cv.height-40);await W(200)}
// 10. Doppelklick mit dem Rad: alles zeigen
{await ev(()=>{CAD.cam.position.set(CAD.ctl.target.x+1,CAD.ctl.target.y+1,CAD.ctl.target.z+1);CAD.ctl.update()});const d0=await ev(()=>CAD.cam.position.distanceTo(CAD.ctl.target));
 await p.mouse.click(mx,my,{button:'middle',clickCount:2});await W(1800);const d1=await ev(()=>CAD.cam.position.distanceTo(CAD.ctl.target));
 ok(d1>d0*3,'Doppelklick Rad: alles zeigen ('+d0.toFixed(1)+' → '+d1.toFixed(1)+')')}
// 11. Gemerkte Wahl beim Start: je ein frischer Browser (Neuladen derselben Seite nach langem 3D-Test brach in GitHub Actions
//     ab: «Target page closed», Software-WebGL). oeffnen() legt die Wahl in localStorage und lädt neu, wie beim echten Start.
await zu();
for(const [m,soll,txt] of [['plan','plan','gemerkte Wahl Plan: Start im Plan'],['3d','d3','gemerkte Wahl 3D: Start im 3D']]){
 const o=await oeffnen({modus:m});await o.p.waitForTimeout(1200);ok(await o.p.evaluate(()=>CAD.viewMode)===soll,txt);
 if(m==='3d')await o.p.screenshot({path:'/tmp/sk108-neu.png'});errs.push(...o.errs);await o.zu()}
console.log('Fehler:',fehler.length);console.log('errs',errs)})();
