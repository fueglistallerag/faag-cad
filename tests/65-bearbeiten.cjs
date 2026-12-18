// mod:bearbeiten – Fenster in der Fassade anklicken und ziehen (Lage, Brüstung, Grösse), Doppelklick, Wand, Ctrl+Z; 3D: Fenster ziehen
const {oeffnen}=require('./hilfe.cjs');
const fs=require('fs');fs.mkdirSync('/tmp/bb',{recursive:true});
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const F=id=>p.evaluate(id=>JSON.parse(JSON.stringify(CAD.M.open.find(o=>o.id===id))),id);
 const rectOf=id=>p.evaluate(id=>{const e=[...document.querySelectorAll(`#svg [data-bhit] [data-id="${id}"]`)].pop();if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}},id);
 const drag=async(a,b,steps=8)=>{await p.mouse.move(...a);await p.mouse.down();for(let i=1;i<=steps;i++){await p.mouse.move(a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps);await p.waitForTimeout(20)}await p.mouse.up();await p.waitForTimeout(200)};
 await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);
 const f0=await F('F2');const s=await p.evaluate(()=>CAD.pv.s);
 let r=await rectOf('F2');ok(r&&r.w>10,'Fassade: Fenster F2 hat eine Trefferfläche');
 const c=[r.x+r.w/2,r.y+r.h/2];
 await p.mouse.click(...c);await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.sel==='F2'),'Klick in der Fassade wählt F2');
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-bgrip]').length===4),'vier Eckgriffe');
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-bbm="h"]').length>=1&&document.querySelectorAll('#svg [data-bbm="v"]').length===1),'Masslinien zur Wandkante/Nachbarfenster und Brüstung');
 ok(await p.evaluate(()=>/Fassade\/Schnitt/.test(document.querySelector('#props').innerText)),'Seitenpanel mit Hinweis');
 await p.screenshot({path:'/tmp/bb/gewaehlt.png'});
 // 1) waagrecht 0.50 m ziehen
 await drag(c,[c[0]+0.5*s,c[1]]);
 let f1=await F('F2');ok(Math.abs(Math.abs(f1.t-f0.t)-0.5)<0.03&&Math.abs(f1.sill-f0.sill)<1e-6,'Lage um 0.50 m verschoben ('+f0.t+' → '+f1.t+'), Brüstung gleich');
 // 2) senkrecht 0.20 m nach oben = Brüstung
 r=await rectOf('F2');const c2=[r.x+r.w/2,r.y+r.h/2];
 await p.mouse.move(...c2);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(c2[0],c2[1]-0.2*s*i/8);await p.waitForTimeout(20)}
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-bbm="v"]').length===1),'Masslinie Brüstung während des Ziehens');
 await p.screenshot({path:'/tmp/bb/ziehen.png'});await p.mouse.up();await p.waitForTimeout(200);
 let f2=await F('F2');ok(Math.abs(f2.sill-(f0.sill+.2))<1e-6&&Math.abs(f2.t-f1.t)<1e-6,'Brüstung per Ziehen '+f0.sill+' → '+f2.sill);
 // 3) Eckgriff oben rechts: 0.10 m breiter und 0.10 m höher
 const g=await p.evaluate(()=>{const e=document.querySelector('#svg [data-bgrip="or"]').getBoundingClientRect();return[e.x+e.width/2,e.y+e.height/2]});
 await drag(g,[g[0]+0.1*s,g[1]-0.1*s]);
 let f3=await F('F2');ok(Math.abs(f3.w-(f0.w+.1))<1e-6&&Math.abs(f3.h-(f0.h+.1))<1e-6&&Math.abs(f3.sill-f2.sill)<1e-6,'Griff: Breite '+f3.w+', Höhe '+f3.h);
 // 4) Ctrl+Z dreimal = Ausgangslage
 for(let i=0;i<3;i++){await p.keyboard.press('Control+z');await p.waitForTimeout(150)}
 const fz=await F('F2');ok(Math.abs(fz.t-f0.t)<1e-6&&Math.abs(fz.sill-f0.sill)<1e-6&&Math.abs(fz.w-f0.w)<1e-6,'Ctrl+Z holt alles zurück');
 // 5) Doppelklick = Schnellfeld
 r=await rectOf('F2');const c3=[r.x+r.w/2,r.y+r.h/2];await p.mouse.click(...c3);await p.waitForTimeout(60);await p.mouse.click(...c3);await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!!document.querySelector('#fmQuick')),'Doppelklick in der Fassade öffnet das Schnellfeld');
 const qb=await p.evaluate(()=>{const b=document.querySelector('#fmQuick').getBoundingClientRect();return[b.x,b.y]});ok(Math.abs(qb[0]-c3[0])<400&&Math.abs(qb[1]-c3[1])<400,'Schnellfeld beim Fenster');
 const inp=p.locator('#fmQuick input[data-f="sill"]');await inp.click();await inp.fill('');await p.keyboard.type('100');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 ok(Math.abs((await F('F2')).sill-1)<1e-6,'Brüstung im Schnellfeld 100 cm');
 // 6) Zahl tippen während des Ziehens
 r=await rectOf('F2');const c4=[r.x+r.w/2,r.y+r.h/2];const t4=(await F('F2')).t;
 await p.mouse.move(...c4);await p.mouse.down();for(let i=1;i<=5;i++){await p.mouse.move(c4[0]+i*8,c4[1]);await p.waitForTimeout(20)}
 await p.keyboard.type('0.35');await p.keyboard.press('Enter');await p.mouse.up();await p.waitForTimeout(200);
 ok(Math.abs(Math.abs((await F('F2')).t-t4)-.35)<1e-6,'getippt 0.35 m = genaue Verschiebung');
 // 7) Wand anklicken, Rechtsklick-Menü, Geschosshöhe mit Griff
 const wr=await p.evaluate(()=>{const e=[...document.querySelectorAll('#svg [data-bhit] [data-id="W1"]')].pop().getBoundingClientRect();return[e.x+20,e.y+e.height-15]});
 await p.mouse.click(...wr);await p.waitForTimeout(200);ok(await p.evaluate(()=>CAD.sel==='W1'),'Wand W1 in der Fassade gewählt');
 await p.mouse.click(...wr,{button:'right'});await p.waitForTimeout(200);
 ok(await p.evaluate(()=>{const m=document.querySelector('#kxMenu');return !!m&&m.innerText.length>3}),'Rechtsklick: Kontextmenü');await p.keyboard.press('Escape');
 const h0=await p.evaluate(()=>CAD.lvOf('EG').h);const tg=await p.evaluate(()=>{const e=document.querySelector('#svg [data-bgrip="top"]').getBoundingClientRect();return[e.x+e.width/2,e.y+e.height/2]});
 await drag(tg,[tg[0],tg[1]-0.2*s]);ok(Math.abs(await p.evaluate(()=>CAD.lvOf('EG').h)-(h0+.2))<1e-6,'Griff oben: Geschosshöhe +0.20');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);ok(Math.abs(await p.evaluate(()=>CAD.lvOf('EG').h)-h0)<1e-6,'Ctrl+Z: Geschosshöhe zurück');
 // Entf löscht das gewählte Fenster in der Fassade
 r=await rectOf('F7');await p.mouse.click(r.x+r.w/2,r.y+r.h/2);await p.waitForTimeout(150);ok(await p.evaluate(()=>CAD.sel==='F7'),'F7 gewählt');
 await p.keyboard.press('Delete');await p.waitForTimeout(200);/* Beispielhaus ist Bestand im Umbau: Rückfrage Abbruch / ganz weg (16.12.2026) */ok(await p.evaluate(()=>!!document.querySelector('#kxDel')),'Entf fragt: Abbruch oder ganz weg');await p.click('#kxDel [data-d="weg"]');await p.waitForTimeout(200);ok(await p.evaluate(()=>!CAD.M.open.some(o=>o.id==='F7')),'Entf löscht F7');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);ok(await p.evaluate(()=>CAD.M.open.some(o=>o.id==='F7')),'Ctrl+Z: F7 wieder da');
 // Schnitt: Trefferflächen vorhanden
 await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-bhit] [data-id]').length>3),'Schnitt: Bauteile anklickbar');
 await p.screenshot({path:'/tmp/bb/schnitt.png'});
 // Grundriss zeigt die geänderte Lage
 await p.click('[data-pb="a:sued"]');await p.waitForTimeout(300);
 // 8) 3D: F2 anklicken und ziehen
 await p.click('[data-pb="3:"]');await p.waitForTimeout(800);ok(['d3','beide'].includes(await p.evaluate(()=>CAD.viewMode)),'3D-Ansicht offen');
 const scr=()=>p.evaluate(()=>{const C=CAD,o=C.M.open.find(x=>x.id==='F2'),w=C.M.walls.find(x=>x.id===o.wall);C.joints();const I=C.infC.get(w.id),lv=C.lvOf(w.lv),n=I.ly.length;
  const q=C.pt(I,o.t-o.w/4,I.d[n]),z=lv.z+o.sill+o.h/2,v=C.T3(q[0],q[1],z).project(C.cam),r=C.renderer.domElement.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]});
 await p.evaluate(()=>{const C=CAD,o=C.M.open.find(x=>x.id==='F2'),w=C.M.walls.find(x=>x.id===o.wall),I=C.infC.get(w.id);const q=C.pt(I,o.t,0),T=C.THREE;C.ctl.target.set(q[0],1.5,-q[1]);C.cam.position.set(q[0]-I.n[0]*9,3,-(q[1]-I.n[1]*9));C.cam.lookAt(C.ctl.target);C.ctl.update()});await p.waitForTimeout(300);
 let a=await scr();await p.mouse.click(...a);await p.waitForTimeout(500);
 ok(await p.evaluate(()=>CAD.sel==='F2'),'3D: Klick wählt F2');
 const t5=(await F('F2')).t,cam0=await p.evaluate(()=>CAD.cam.position.toArray());a=await scr();
 await drag(a,[a[0]+60,a[1]],10);await p.waitForTimeout(300);
 const t6=(await F('F2')).t,cam1=await p.evaluate(()=>CAD.cam.position.toArray());
 ok(Math.abs(t6-t5)>0.04,'3D: F2 entlang der Wand verschoben ('+t5+' → '+t6+')');
 ok(cam0.every((v,i)=>Math.abs(v-cam1[i])<1e-6),'3D: Ansicht dreht beim Ziehen nicht');
 await p.screenshot({path:'/tmp/bb/3d.png'});
 // Zahl tippen in 3D
 a=await scr();await p.mouse.move(...a);await p.mouse.down();for(let i=1;i<=5;i++){await p.mouse.move(a[0]-i*8,a[1]);await p.waitForTimeout(30)}
 ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#bbTip')).display==='block'),'3D: Anzeige der Verschiebung');
 await p.keyboard.type('0.5');await p.keyboard.press('Enter');await p.mouse.up();await p.waitForTimeout(300);
 const t7=(await F('F2')).t;ok(Math.abs(Math.abs(t7-t6)-.5)<1e-6,'3D: getippt 0.5 m ('+t6+' → '+t7+')');
 // Grundriss folgt dem Modell
 await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
 ok(await p.evaluate(t=>Math.abs(CAD.M.open.find(o=>o.id==='F2').t-t)<1e-9,t7),'Grundriss zeigt die neue Lage');
 // Orbit ohne gewähltes Bauteil funktioniert weiter
 await p.click('[data-pb="3:"]');await p.waitForTimeout(500);await p.evaluate(()=>CAD.select(null));
 const c0=await p.evaluate(()=>CAD.cam.position.toArray());await p.keyboard.down('Alt');await drag([300,400],[420,420],10);await p.keyboard.up('Alt');await p.waitForTimeout(300);// mod:sketch: links wählt/zeichnet, Alt+links (bzw. Rad gedrückt) dreht
 const c1=await p.evaluate(()=>CAD.cam.position.toArray());ok(c0.some((v,i)=>Math.abs(v-c1[i])>1e-3),'3D: Alt+Ziehen ins Leere dreht die Ansicht');
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',JSON.stringify(errs));await zu()})();
