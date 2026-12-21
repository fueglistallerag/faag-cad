// Test 108c (mod:sketch, Teil 2): 3D als Arbeitsmodus wie SketchUp – Start im 3D, Rad-Zoom zur Maus, Rad gedrückt dreht um den Punkt unter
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

// 6. Taste 3 (früher Tab, mod:tab5): 3D → Plan (Geschoss und Mitte bleiben), Taste 3 → 3D
{const t=await ev(()=>[CAD.ctl.target.x,-CAD.ctl.target.z]);await p.mouse.move(mx,my);await p.keyboard.press('3');await W(500);
 const r=await ev(()=>({vm:CAD.viewMode,cur:CAD.M.cur,cx:CAD.pv.cx,cy:CAD.pv.cy,m:localStorage.getItem('bzcad-modus')}));
 ok(r.vm==='plan'&&r.cur==='EG'&&Math.abs(r.cx-t[0])<.05&&Math.abs(r.cy-t[1])<.05&&r.m==='plan','Taste 3 → Plan, Geschoss und Mitte bleiben '+JSON.stringify(r));
 ok(await p.isVisible('#vcmode [data-m="3d"]'),'im Plan Knopf «3D» unter dem Würfel');
 await p.keyboard.press('3');await W(500);ok(await ev(()=>CAD.viewMode==='d3'&&localStorage.getItem('bzcad-modus')==='3d'),'Taste 3 → 3D, Wahl gemerkt')}
// Knopf «Plan» und ▾ Fassade
await p.click('#vcmode [data-m="plan"]');await W(400);ok(await ev(()=>CAD.viewMode==='plan'),'Knopf «Plan» → Grundriss');
await p.click('#vcmode [data-m="3d"]');await W(400);ok(await ev(()=>CAD.viewMode==='d3'),'Knopf «3D» → 3D');
await p.click('#vcmode [data-m="menu"]');await W(200);await p.click('#vcmenu [data-p="sued"]');await W(500);ok(await ev(()=>CAD.viewMode==='ansicht'&&CAD.M.ans==='sued'),'Plan ▾ Fassade Süd');
await p.click('#vcmode [data-m="3d"]');await W(500);ok(await ev(()=>CAD.viewMode==='d3'),'zurück ins 3D');

// 7. Werkzeug ohne 3D (Mass): Hinweis und Plan, Taste 3 zurück
await p.mouse.move(mx,my);await p.keyboard.press('m');await W(300);
ok(await ev(()=>CAD.viewMode==='plan'&&CAD.tool==='mass'&&/nur im Plan/.test(document.querySelector('#ans').textContent)),'Mass: Hinweis und Plan');
await p.keyboard.press('Escape');await p.keyboard.press('3');await W(500);ok(await ev(()=>CAD.viewMode==='d3'),'Taste 3 zurück ins 3D');

// Teil 2 (Wand im 3D, Kontextmenü, Alles zeigen, gemerkte Wahl) in 108b-sketch2.cjs: ein langer WebGL-Lauf
// liess auf GitHub den Browser abstürzen («Target page closed»), darum zwei kürzere Tests.
console.log('Fehler:',fehler.length);console.log('errs',errs);await zu()})();
