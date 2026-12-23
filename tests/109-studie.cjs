// Test 109 (mod:studie): Machbarkeitsstudie im Lageplan-3D – Volumen per Befehl, Höhe-Griff ziehen (10 cm), Volumen an die
// Grenze schieben → Grenzabstand rot und Prüfmeldung, «In Geschosse umwandeln», Visualisierung per Prompt und Bild (PNG).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const F=m=>{console.log('FEHLER',m)};
const cmd=async t=>{await p.fill('#cmd',t);await p.press('#cmd','Enter');await p.waitForTimeout(400)};
const st=()=>p.evaluate(()=>{const C=window.CAD,s=(C.M.studie||[])[0];return{s,vm:C.viewMode,a:s?C.studie.analyse(s):null,lv:C.M.levels.map(l=>l.id),w:C.M.walls.length,head:(document.querySelector('#stHead')||{}).textContent||'',ans:document.querySelector('#ans').textContent}});
// 1) Volumen per Befehl
const w0=(await st()).w;
await cmd('Volumen 12 x 9 m, 3 Geschosse, Satteldach');await p.waitForTimeout(900);
let s=await st();console.log('angelegt',JSON.stringify({s:s.s,vm:s.vm}));
if(!s.s||s.s.b!==12||s.s.t!==9||s.s.dach!=='sattel'||s.s.h!==9)F('Volumen nicht wie bestellt');
if(s.vm!=='d3')F('nicht im 3D');if(!/Studie SV1/.test(s.head)||!/AZ/.test(s.head)||!/Grenzabstand/.test(s.head))F('Kennzahlen im Kopf fehlen: '+s.head);
if(!s.a.Ap)F('keine Parzelle angenommen');if(!s.a.ok)F('Grenzabstand am Anfang schon verletzt');
// feste Kamera: von Südosten schräg oben auf die Parzelle
await p.evaluate(()=>{const C=window.CAD,P=C.M.gel.parz,cx=(P[0][0]+P[2][0])/2,cy=(P[0][1]+P[2][1])/2;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(cx+4,cy,2));C.cam.position.copy(C.T3(cx+14,cy-34,30));C.ctl.update()});await p.waitForTimeout(300);
const hpos=k=>p.evaluate(k=>{const C=window.CAD,m=C.studie.HND.find(x=>x.userData.st.h===k);if(!m)return null;const v=m.getWorldPosition(new C.THREE.Vector3()).project(C.cam),r=C.renderer.domElement.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},k);
// 2) Höhe-Griff ziehen (echte Maus)
const hp=await hpos('h');if(!hp)F('kein Höhe-Griff');
await p.mouse.move(hp[0],hp[1]);await p.waitForTimeout(80);await p.mouse.down();
for(let i=1;i<=6;i++){await p.mouse.move(hp[0],hp[1]-i*9);await p.waitForTimeout(40)}
const lab=await p.evaluate(()=>{const l=document.querySelector('#stLab');return l&&l.style.display!=='none'?l.textContent:''});
await p.mouse.up();await p.waitForTimeout(300);
s=await st();console.log('Höhe',s.s.h,'Label',lab);
if(!(s.s.h>9.05))F('Höhe nicht grösser: '+s.s.h);if(Math.abs(s.s.h*10-Math.round(s.s.h*10))>1e-6)F('kein 10-cm-Fang: '+s.s.h);if(!/^Höhe \d+\.\d0 m/.test(lab))F('kein Mass beim Ziehen: '+lab);
await p.screenshot({path:'/tmp/t109-hoehe.png'});
// 3) Volumen an die Ostgrenze schieben (Körper anfassen): Ostfassade 1.50 m vor der Grenze
const zg=await p.evaluate(()=>{const C=window.CAD,s=C.M.studie[0],P=C.M.gel.parz,xE=Math.max(...P.map(q=>q[0])),a=[s.c[0]-3,s.c[1]-s.t/2,3],dx=(xE-1.5)-(s.c[0]+s.b/2),b=[a[0]+dx,a[1],3];return{a:C.studie.scr(...a),b:C.studie.scr(...b),dx}});
await p.mouse.move(zg.a[0],zg.a[1]);await p.waitForTimeout(80);await p.mouse.down();
for(let i=1;i<=10;i++){await p.mouse.move(zg.a[0]+(zg.b[0]-zg.a[0])*i/10,zg.a[1]+(zg.b[1]-zg.a[1])*i/10);await p.waitForTimeout(40)}
await p.mouse.up();await p.waitForTimeout(400);
s=await st();console.log('verschoben',JSON.stringify(s.s.c),'dx',zg.dx.toFixed(2),'GA',JSON.stringify(s.a.min));
if(Math.abs(s.s.c[0]-22.2-zg.dx)>0.15)F('Verschiebung stimmt nicht');if(Math.abs(s.s.c[0]*10-Math.round(s.s.c[0]*10))>1e-6)F('kein 10-cm-Fang beim Verschieben');
if(s.a.ok)F('Grenzabstand nicht verletzt');
const rot=await p.evaluate(()=>{let r=0;window.CAD.studie.GRP.traverse(o=>{if(o.userData.ga==='rot'&&o.visible)r++});return r});if(!rot)F('keine rote Grenzabstandsfläche');
if(!/statt/.test(s.head))F('Kopf zeigt die Verletzung nicht: '+s.head);
await p.waitForFunction(()=>(window.CAD.CHK||[]).some(c=>/Studie SV1: Grenzabstand/.test(c[1])),null,{timeout:8000}).catch(()=>F('keine Prüfmeldung zum Grenzabstand'));
console.log('Prüfung',JSON.stringify(await p.evaluate(()=>(window.CAD.CHK||[]).filter(c=>/Studie/.test(c[1])).map(c=>c[1]))));
await p.screenshot({path:'/tmp/t109-grenze.png'});
// 4) In Geschosse umwandeln (Knopf im Kopf der Ansicht): je Geschoss 4 Aussenwände
const nG=Math.round(s.s.h/s.s.gh);
await p.click('#stHead [data-sta="umw"]');await p.waitForTimeout(600);
s=await st();console.log('umgewandelt',JSON.stringify({lv:s.lv,w:s.w,w0}));
if(s.s)F('Volumen noch da');if(s.lv.length<nG)F('zu wenig Geschosse');if(s.w-w0!==4*nG)F('nicht '+4*nG+' Aussenwände: '+(s.w-w0));
// 5) Visualisierung per Prompt (ohne sample: Schlüsselwörter)
await p.click('#viz');await p.waitForTimeout(900);
if(!await p.isVisible('#rdp #st_vp'))F('Prompt-Feld fehlt im Visualisierungsfeld');
await p.fill('#st_vp','rote Klinkerfassade, Abendlicht');await p.click('#rdp [data-stv="go"]');await p.waitForTimeout(1200);
const v=await p.evaluate(()=>{const C=window.CAD,m=C.vmC.get('daemm');return{look:C.M.render.look,std:C.M.render.std,mat:m&&m.userData.studie,sun:C.sun.color.getHexString(),st:document.querySelector('#st_vst').textContent,hinweis:false}});
await p.click('#rdp [data-rd="art:ki"]');await p.waitForTimeout(200);v.hinweis=await p.isVisible('#rdp [data-bzki="aus"]');await p.click('#rdp [data-rd="art:exakt"]');await p.waitForTimeout(200);// Hinweis steht seit mod:viz8 nur noch bei «Stimmung (KI)»
console.log('Visualisierung',JSON.stringify(v));
if(v.look.fassade!=='klinker'||v.mat!=='klinker')F('Fassade nicht Klinker');if(v.look.tz!=='abend'||!(v.std>=17))F('kein Abendlicht');if(!v.hinweis)F('Hinweis KI-Bild fehlt');
await p.screenshot({path:'/tmp/t109-viz.png'});
await p.evaluate(()=>{window.__dl=[];window.CAD.dl=async(n,b,t)=>{window.__dl.push({n,t,size:b&&b.size||0});return true}});
await p.click('#rdp [data-rd="png"]');await p.waitForTimeout(1200);
const d=await p.evaluate(()=>window.__dl);console.log('Download',JSON.stringify(d));
if(!d.length||!/\.png$/.test(d[0].n)||d[0].t!=='image/png'||d[0].size<2000)F('kein PNG über C.dl');
console.log('errs',errs);await zu()})();
