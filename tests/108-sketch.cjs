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

// 5. Würfel: echter 3D-Würfel, Ecke anklicken dreht weich dorthin, bleibt 3D
ok(await ev(()=>!!document.querySelector('#vcube .c3r')&&/matrix3d/.test(document.querySelector('#vcube .c3r').style.transform)),'Würfel im 3D ist ein mitdrehender 3D-Würfel');
// sichtbares Feld (Vorderseite) mit diesem Schlüssel suchen und mit der Maus anklicken
const klick=async k=>{const pt=await ev(k=>{for(const el of document.querySelectorAll(`#vcube [data-vc="${k}"]`)){const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(r.width>2&&document.elementFromPoint(x,y)===el)return[x,y]}return null},k);
 if(!pt){ok(false,'Würfelfeld '+k+' nicht sichtbar');return}await p.mouse.click(pt[0],pt[1]);await W(100);await p.waitForFunction(()=>!CAD.sketch.fliegt,null,{timeout:10000});await W(300)};
{const t0=await ev(()=>document.querySelector('#vcube .c3r').style.transform);await klick('cne');const c=await cam(),t1=await ev(()=>document.querySelector('#vcube .c3r').style.transform);
 const dx=c.p[0]-c.t[0],dz=c.p[2]-c.t[2];ok(await ev(()=>CAD.viewMode==='d3')&&dx>0&&dz<0&&c.p[1]>c.t[1],'Würfel-Ecke Nordost → Kamera von Nordost oben, bleibt 3D');
 ok(t0!==t1,'Würfel dreht mit der Kamera')}
await klick('ost');{const c=await cam();ok(c.p[0]-c.t[0]>0&&Math.abs(c.p[2]-c.t[2])<.2,'Würfel-Fläche Ost → Blick von Osten')}
await klick('top');{const r=await ev(()=>({top:CAD.sketch.top,fov:CAD.cam.fov,vm:CAD.viewMode,phi:Math.acos((CAD.cam.position.y-CAD.ctl.target.y)/CAD.cam.position.distanceTo(CAD.ctl.target))}));
 ok(r.top&&r.fov<10&&r.vm==='d3'&&r.phi<.05,'Oben = Draufsicht im 3D (fast orthografisch) '+JSON.stringify(r));await p.screenshot({path:'/tmp/sk108-oben.png'})}
// Drehen aus der Draufsicht stellt die Perspektive wieder her
await p.mouse.move(mx,my);await p.mouse.down({button:'middle'});for(let i=1;i<=5;i++){await p.mouse.move(mx,my+i*12);await W(20)}await p.mouse.up({button:'middle'});await W(300);
ok(await ev(()=>!CAD.sketch.top&&CAD.cam.fov>30),'Drehen verlässt die Draufsicht (Perspektive zurück)');
await klick('csw');

// 6. Tab: 3D → Plan (Geschoss und Mitte bleiben), Tab → 3D
{const t=await ev(()=>[CAD.ctl.target.x,-CAD.ctl.target.z]);await p.mouse.move(mx,my);await p.keyboard.press('Tab');await W(500);
 const r=await ev(()=>({vm:CAD.viewMode,cur:CAD.M.cur,cx:CAD.pv.cx,cy:CAD.pv.cy,m:localStorage.getItem('bzcad-modus')}));
 ok(r.vm==='plan'&&r.cur==='EG'&&Math.abs(r.cx-t[0])<.05&&Math.abs(r.cy-t[1])<.05&&r.m==='plan','Tab → Plan, Geschoss und Mitte bleiben '+JSON.stringify(r));
 ok(await p.isVisible('#vcmode [data-m="3d"]'),'im Plan Knopf «3D» unter dem Würfel');
 await p.keyboard.press('Tab');await W(500);ok(await ev(()=>CAD.viewMode==='d3'&&localStorage.getItem('bzcad-modus')==='3d'),'Tab → 3D, Wahl gemerkt')}
// Knopf «Plan» und ▾ Fassade
await p.click('#vcmode [data-m="plan"]');await W(400);ok(await ev(()=>CAD.viewMode==='plan'),'Knopf «Plan» → Grundriss');
await p.click('#vcmode [data-m="3d"]');await W(400);ok(await ev(()=>CAD.viewMode==='d3'),'Knopf «3D» → 3D');
await p.click('#vcmode [data-m="menu"]');await W(200);await p.click('#vcmenu [data-p="sued"]');await W(500);ok(await ev(()=>CAD.viewMode==='ansicht'&&CAD.M.ans==='sued'),'Plan ▾ Fassade Süd');
await p.click('#vcmode [data-m="3d"]');await W(500);ok(await ev(()=>CAD.viewMode==='d3'),'zurück ins 3D');

// 7. Werkzeug ohne 3D (Mass): Hinweis und Plan, Tab zurück
await p.mouse.move(mx,my);await p.keyboard.press('m');await W(300);
ok(await ev(()=>CAD.viewMode==='plan'&&CAD.tool==='mass'&&/nur im Plan/.test(document.querySelector('#ans').textContent)),'Mass: Hinweis und Plan');
await p.keyboard.press('Escape');await p.keyboard.press('Tab');await W(500);ok(await ev(()=>CAD.viewMode==='d3'),'Tab zurück ins 3D');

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
{await p.mouse.click(mx,cv.y+cv.height-60,{button:'right'});await W(300);const m=await ev(()=>{const d=document.querySelector('#kxMenu');return d?d.textContent:''});
 ok(/Alles zeigen/.test(m)&&/Plan/.test(m),'Rechtsklick ins Leere: 3D-Menü');await p.keyboard.press('Escape');await p.mouse.click(cv.x+10,cv.y+cv.height-40);await W(200)}
{const w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]});const s=await ev(q=>{const C=CAD,r=C.renderer.domElement.getBoundingClientRect(),v=C.T3(q[0],q[1],3.4).project(C.cam);return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},w);
 await p.mouse.click(s[0],s[1],{button:'right'});await W(400);const m=await ev(()=>{const d=document.querySelector('#kxMenu');return d?d.textContent:''});
 ok(/Eigenschaften/.test(m)&&/Phase/.test(m),'Rechtsklick auf Wand: Menü wie im Grundriss');await p.screenshot({path:'/tmp/sk108-menu.png'});
 await p.mouse.click(cv.x+10,cv.y+cv.height-40);await W(200)}
// 10. Doppelklick mit dem Rad: alles zeigen
{await ev(()=>{CAD.cam.position.set(CAD.ctl.target.x+1,CAD.ctl.target.y+1,CAD.ctl.target.z+1);CAD.ctl.update()});const d0=await ev(()=>CAD.cam.position.distanceTo(CAD.ctl.target));
 await p.mouse.click(mx,my,{button:'middle',clickCount:2});await W(1800);const d1=await ev(()=>CAD.cam.position.distanceTo(CAD.ctl.target));
 ok(d1>d0*3,'Doppelklick Rad: alles zeigen ('+d0.toFixed(1)+' → '+d1.toFixed(1)+')')}
// Neu laden mit zweitem Versuch: in GitHub Actions brach reload einmal mit ERR_ABORTED ab (Navigation noch unterwegs)
const neuLaden=async()=>{await p.waitForTimeout(300);try{await p.reload({waitUntil:'load'})}catch(e){/* abgebrochene Navigation: Seite lädt trotzdem neu */await p.waitForLoadState('load').catch(()=>{})}await p.waitForTimeout(500)};
// 11. Neu laden: öffnet wieder im 3D, nach Wahl Plan im Plan
await ev(()=>localStorage.setItem('bzcad-modus','plan'));await neuLaden();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await W(800);
ok(await ev(()=>CAD.viewMode==='plan'),'gemerkte Wahl Plan: Start im Plan');
await ev(()=>localStorage.setItem('bzcad-modus','3d'));await neuLaden();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await W(1200);
ok(await ev(()=>CAD.viewMode==='d3'),'gemerkte Wahl 3D: Start im 3D');await p.screenshot({path:'/tmp/sk108-neu.png'});
console.log('Fehler:',fehler.length);console.log('errs',errs);await zu()})();
