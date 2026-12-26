// Kleines WC an der schrägen Aussenwand, Innenwände 0.8° daneben (Christian 26.12.2026: «müsste 90° sein»): ein Klick auf «Rechtwinklig stellen»
// richtet alle; Aussenwand bleibt, Tür und Apparate laufen mit. Dazu: beim Zeichnen rastet die Innenwand genau auf 90° ein.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
await ev(()=>{const C=CAD;C.sel=null;C.setModel(C.blank());C.aussenmass.vergessen();C.setTool('wall');C.wtype='AW36';C.drawPts=[[0,10.4]];for(const q of [[0,0],[17.2,0],[17.2,7.2],[0,10.4]])C.bedienung2.placeSeg(q);C.setTool('sel');C.joints();
 const X=C.M.walls.find(w=>{const I=C.info(w);return Math.abs(I.u[0])>.05&&Math.abs(I.u[1])>.05}),I=C.info(X),li=I.a[0]<I.b[0],u=li?I.u:[-I.u[0],-I.u[1]],n=[u[1],-u[0]],A=li?X.a:X.b,P=(s,t)=>[A[0]+u[0]*s+n[0]*t,A[1]+u[1]*s+n[1]*t],V=(id,a,b)=>C.M.store.walls.push({id,lv:'EG',a,b,type:'IW15'}),k=Math.tan(.8*Math.PI/180),k2=Math.tan(.7*Math.PI/180);window.__X=X.id;window.__P=P;
 const b1=P(5+2*k,2),b2=P(7.2-2*k2,2.0),b3=P(9.4,2.02);V('W81',P(5,0),b1);V('W82',P(7.2,0),b2);V('W83',b1,b3);V('W84',P(9.4,0),b3);// W82 stösst an W83 (T), W83 läuft weiter zum Reduit
 C.M.store.open.push({id:'T81',wall:'W83',kind:'tuer',t:.75,w:.8,h:2,sill:0});
 const g=Math.atan2(b1[1]-A[1]-0,1);const J=[b1[0]-P(5,0)[0],b1[1]-P(5,0)[1]],r=Math.atan2(J[1],J[0])*180/Math.PI;const m=[(P(5,0)[0]+b1[0])/2+u[0]*.12,(P(5,0)[1]+b1[1])/2+u[1]*.12];
 C.M.store.symb.push({id:'ZS80',lv:'EG',s:'handtuch',p:m,rot:r,mir:false},{id:'ZS81',lv:'EG',s:'wc',p:P(6.5,.5),rot:Math.atan2(u[1],u[0])*180/Math.PI,mir:false});C.commit();C.bad3.vorwandAn(C.findAny(X.id),P(6,.3));C.pv.cx=P(6.5,1)[0];C.pv.cy=P(6.5,1)[1];C.pv.s=170;C.renderPlan()});await W(400);
const st=()=>ev(()=>{const C=CAD;C.joints();const X=C.info(C.findAny(__X)),w=i=>C.info(C.findAny(i)),g=i=>{const u=w(i).u;return Math.asin(Math.min(1,Math.abs(u[0]*X.u[0]+u[1]*X.u[1])))*180/Math.PI},ab=(q,I)=>Math.abs((q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1]),z=i=>C.M.symb.find(s=>s.id===i);
 return{X:[...X.a,...X.b],q:['W81','W82','W84'].map(g),l:90-g('W83'),an:[ab(w('W81').a,X),ab(w('W82').a,X),ab(w('W84').a,X),ab(w('W82').b,w('W83')),Math.hypot(w('W81').b[0]-w('W83').a[0],w('W81').b[1]-w('W83').a[1]),Math.hypot(w('W84').b[0]-w('W83').b[0],w('W84').b[1]-w('W83').b[1])],
  h:(()=>{const I=w('W81'),g=z('ZS80').rot*Math.PI/180;return[Math.abs(Math.cos(g)*I.n[0]+Math.sin(g)*I.n[1]),ab(z('ZS80').p,I)]})(),wc:[...z('ZS81').p],t:C.pt(w('W83'),C.M.open.find(o=>o.id==='T81').t,0),vw:C.M.walls.filter(x=>x.vw).map(x=>C.info(x).L),n:C.CHK.filter(c=>/rechten Winkel/.test(c[1])).map(c=>c[2])}});
const s0=await st();console.log(JSON.stringify(s0));await p.screenshot({path:'/tmp/t351-0.png'});ok(s0.n.length>=2,'Meldungen an den Innenwänden: '+s0.n);
await ev(()=>CAD.select('W81'));await W(400);const b=p.locator('button',{hasText:'Rechtwinklig stellen'}).first();ok(await b.count()>0,'Knopf «Rechtwinklig stellen»');await b.click();await W(500);const s1=await st();console.log(JSON.stringify(s1),await p.textContent('#ans'));
ok(s1.q.every(x=>x<1e-5)&&s1.l<1e-5,'alle Innenwände genau rechtwinklig oder parallel zur Aussenwand');ok(s1.X.every((v,i)=>Math.abs(v-s0.X[i])<1e-9),'Aussenwand bleibt stehen');ok(s1.an.every(x=>x<1e-6),'Anschlüsse geschlossen');
ok(s1.h[0]<2e-4&&Math.abs(s1.h[1]-s0.h[1])<1e-3,'Handtuchstange läuft mit ihrer Wand');ok(Math.hypot(s1.wc[0]-s0.wc[0],s1.wc[1]-s0.wc[1])<.03,'WC bleibt an der Vorwand');ok(Math.hypot(s1.t[0]-s0.t[0],s1.t[1]-s0.t[1])<.01,'Tür bleibt in ihrer Wand am Ort');ok(!s1.n.length,'keine Meldung mehr');
await ev(()=>{CAD.select(null);CAD.renderPlan()});await W(200);await p.screenshot({path:'/tmp/t351-1.png'});
// zeichnen: fast rechtwinklig gezogen rastet genau ein, auch vom Innern zur Aussenwand hin
const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q),T=(s,t)=>ev(([s,t])=>__P(s,t),[s,t]);
await ev(()=>{CAD.pv.cx=__P(12,1.5)[0];CAD.pv.cy=__P(12,1.5)[1];CAD.pv.s=130;CAD.renderPlan()});
for(const [t,a,z] of [['weg von der Aussenwand',[11,.17],[11.05,2.2]],['zur Aussenwand hin',[13,2.2],[13.04,.18]]]){const n=await ev(()=>{CAD.setTool('sel');CAD.setTool('wall');CAD.wtype='IW15';return CAD.M.walls.length});
 let q=await S(await T(...a));await p.mouse.move(...q,{steps:3});await p.mouse.click(...q);await W(80);q=await S(await T(...z));await p.mouse.move(...q,{steps:5});await W(80);await p.mouse.click(...q);await W(150);await p.keyboard.press('Escape');
 const g=await ev(n=>{const X=CAD.info(CAD.findAny(__X)),w=CAD.M.walls[n];if(!w)return null;const u=CAD.info(w).u;return Math.asin(Math.abs(u[0]*X.u[0]+u[1]*X.u[1]))*180/Math.PI},n);ok(g!=null&&g<.001,'gezeichnet '+t+': '+(g==null?'keine Wand':g.toFixed(5)+'° neben 90°'))}
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
