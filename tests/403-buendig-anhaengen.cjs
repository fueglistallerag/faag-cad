// Neue Aussenwand an eine bestehende anhängen: «aussen bündig», Dämmung läuft durch, vorhandener Versatz mit einem Klick (Christian 26.12.2026).
// Dazu Wände, die fast rechtwinklig stehen: beim Zeichnen verhindern, bestehende alle zusammen richten («öfters mal nicht 90°»).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
const haus=()=>ev(()=>{const C=CAD;C.sel=null;C.setModel(C.blank());C.aussenmass.vergessen();C.setTool('wall');C.wtype='AW36';C.drawPts=[[0,0]];for(const q of [[8,0],[8,6],[0,6],[0,0]])C.bedienung2.placeSeg(q);C.setTool('sel');C.joints();C.commit();C.pv.cx=.3;C.pv.cy=-.2;C.pv.s=230;C.renderPlan()});
const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const klick=async q=>{q=await S(q);await p.mouse.move(q[0]+30,q[1]+20);await p.mouse.move(...q,{steps:4});await W(120);const l=await ev(()=>(CAD.snapInfo||{}).lab);await p.mouse.click(...q);await W(120);return l};
// Lage der neuen Wand: Aussen-, Kern- und Innenkante (x) und Schräge
const lage=n=>ev(n=>{const C=CAD;C.joints();const w=C.M.walls[n];if(!w)return null;const I=C.info(w),s=I.n[0]<0?1:-1,x=d=>I.a[0]+I.n[0]*d;return{aussen:x(s>0?Math.max(...I.d):Math.min(...I.d)),innen:x(s>0?Math.min(...I.d):Math.max(...I.d)),kern:Math.min(x(I.d[I.core]),x(I.d[I.core+1])),schief:Math.abs(I.u[0])}},n);
// 1. drei Fangpunkte, gleiche und andere Wandstärke, durch Klicken
for(const typ of ['AW36','AW38','AWC'])for(const [art,q,soll] of [['aussen',[.01,.01],0],['kern',[.16,.16],.16],['innen',[.335,.335],.335]]){await haus();const n=await ev(t=>{CAD.setTool('wall');CAD.wtype=t;CAD.renderPlan();return CAD.M.walls.length},typ);
 const l=await klick(q);await klick([q[0],-1.3]);await p.keyboard.press('Escape');await W(150);const z=await lage(n);
 ok(l&&l.includes(art==='kern'?'Kern bündig':art+' bündig')&&z&&Math.abs(z[art]-soll)<1e-6&&z.schief<1e-9,`${typ} ${art}: «${l}», Kante ${z&&z[art].toFixed(4)}`);
 if(art==='aussen'){const s=await ev(n=>{const C=CAD,o=[];const w=C.M.walls[n];for(const x of C.M.walls)C.wallPieces(x,(i,q)=>{if(C.infC.get(x.id).ly[i][0]!=='daemm')o.push(x.id===w.id?['N',q]:['H',q])});const X=o.filter(z=>z[0]==='H').map(z=>z[1]).filter(q=>q.every(v=>v[1]<.36));return Math.min(...X.flat().map(v=>v[0]))},n);
  ok(s<.336,`${typ}: Hausecke bleibt im Kern geschlossen (ab ${s.toFixed(3)})`);await p.screenshot({path:`/tmp/t403-${typ}.png`})}}
// 2. vorhandener Versatz: Knopf links, Fenster bleibt am Ort
await haus();await ev(()=>{const C=CAD;C.M.store.walls.push({id:'W81',lv:'EG',type:'AW38',a:[.08,.1675],b:[.08,-3]},{id:'W82',lv:'EG',type:'AW38',a:[.08,-3],b:[3,-3]});C.commit();const w=C.findAny('W81');C.M.store.open.push({id:'F9',wall:'W81',type:'fenster',t:1.6,w:1,h:1.2,sill:1});C.commit();C.select('W81')});await W(500);
await p.screenshot({path:'/tmp/t403-v0.png'});const b=p.locator('#props [data-bustell]');ok(await b.count()===1,'Knopf «Aussen bündig stellen» bei der versetzten Wand');if(await b.count()){await b.click();await W(400)}
const v=await ev(()=>{const C=CAD;C.joints();const f=C.M.open.find(o=>o.id==='F9'),w=C.findAny('W81'),x=C.findAny('W82'),I=C.info(w);return{a:w.a,b:w.b,xa:x.a,xb:x.b,fy:f&&w.a[1]+I.u[1]*f.t,aus:Math.min(...I.d.map(d=>I.a[0]+I.n[0]*d)),h:C.M.walls[0].a}});console.log(JSON.stringify(v));
ok(Math.abs(v.aus)<1e-6&&Math.abs(v.b[0]-v.a[0])<1e-9,'V1 steht aussen bündig');ok(Math.hypot(v.b[0]-v.xa[0],v.b[1]-v.xa[1])<1e-6&&Math.abs(v.xb[0]-3)<1e-9,'V2 schliesst weiter an');ok(v.fy!=null&&Math.abs(v.fy-(.1675-1.6))<1e-4,'Fenster bleibt am Ort');
ok(await p.locator('#props [data-bustell]').count()===0,'danach kein Knopf mehr');await p.screenshot({path:'/tmp/t403-v1.png'});await p.keyboard.press('Control+z');await W(300);ok(await ev(()=>Math.abs(CAD.findAny('W81').a[0]-.08)<1e-9),'Ctrl+Z holt zurück');
// 3. neue Innenwand ab einer 0.5° schiefen Innenwand, frei und auf einen Punkt der Aussenwand
const schief=id=>ev(id=>{const C=CAD,w=typeof id==='number'?C.M.walls[id]:C.findAny(id);C.joints();const u=C.info(w).u;return Math.asin(Math.min(Math.abs(u[0]),Math.abs(u[1])))*180/Math.PI},id);
const T=Math.tan(.5*Math.PI/180);
for(const [was,q1] of [['frei im Raum',[5.6,3.03]],['bis an die Aussenwand',[7.8325,3.02]],['bis zur Aussenwand, nach der schiefen Wand gezielt',[7.8325,3-5*T]]]){await haus();const n=await ev(T=>{const C=CAD;C.M.store.walls.push({id:'S1',lv:'EG',type:'IW15',a:[3,.1675],b:[3+5.665*T,5.8325]});C.commit();C.pv.cx=4;C.pv.cy=3;C.pv.s=110;C.setTool('wall');C.wtype='IW15';C.renderPlan();return C.M.walls.length},T);
 await klick([3+2.83*T,3]);await klick(q1);await p.keyboard.press('Escape');await W(150);const g=await ev(n=>CAD.M.walls.length>n,n)?await schief(n):null;ok(g!=null&&g<1e-4,`Wand ab schiefer Wand ${was}: ${g==null?'keine':g.toFixed(4)+'°'}`)}
// 4. drei schiefe Innenwände, ein Klick in der Prüfung; die gewollt schräge Wand (12°) bleibt
await haus();await ev(T=>{const C=CAD;C.M.store.walls.push({id:'S1',lv:'EG',type:'IW15',a:[2,.1675],b:[2+5.665*T,5.8325]},{id:'S2',lv:'EG',type:'IW15',a:[4,.1675],b:[4-5.665*T*2,5.8325]},{id:'S3',lv:'EG',type:'IW15',a:[5,.1675],b:[5+5.665*T,5.8325]},{id:'S4',lv:'EG',type:'IW15',a:[6.2,.1675],b:[7.4,5.8325]});C.refitRooms=true;C.commit();C.refitRooms=true;C.commit();C.pv.cx=4;C.pv.cy=3;C.pv.s=110;C.renderPlan()},T);await W(300);
const r=await ev(()=>{const C=CAD,c=C.CHK.find(c=>/Wände stehen fast rechtwinklig/.test(c[1]));if(!c)return null;const F=C.hgFix.find(f=>f[0].test(c[1]));return{t:c[1],k:F[1],r:C.beheben(F,c),rest:C.CHK.filter(c=>/rechtwinklig|rechten Winkel/.test(c[1])).map(c=>c[1])}});console.log(JSON.stringify(r));
ok(r&&/3 Wände/.test(r.t)&&!r.rest.length,'3 Wände in einem Klick, keine Meldung bleibt');for(const i of ['S1','S2','S3'])ok(await schief(i)<1e-4,i+' rechtwinklig');ok(Math.abs(await schief('S4')-Math.atan2(1.2,5.665)*180/Math.PI)<1e-6,'schräge Wand unverändert');
await p.keyboard.press('Control+z');await W(300);ok(await schief('S1')>.4&&await schief('S3')>.4,'ein Ctrl+Z holt alle zurück');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
