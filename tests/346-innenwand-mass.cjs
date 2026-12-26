// Innenwand über das Mass an der schrägen Wand verschieben (Christian 26.12.2026: «der Winkel der Mauer ändert sich, ich will aber nur die
// Wand verschieben, welche vertikal steht»): nur diese Wand wandert, parallel; ihre Ecke gleitet auf der Flucht der schrägen Wand.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
const bau=()=>ev(()=>{const C=CAD;C.sel=null;C.setModel(C.blank());C.aussenmass.vergessen();C.setTool('wall');C.wtype='AW36';C.drawPts=[[0,10.56]];for(const q of [[0,0],[17.575,0],[17.575,7.05],[0,10.56]])C.bedienung2.placeSeg(q);C.setTool('sel');
 const g=-11.3*Math.PI/180,u=[Math.cos(g),Math.sin(g)],n=[Math.sin(-g),Math.cos(g)],P=s=>[6+u[0]*s,5.6+u[1]*s],W=(id,a,b)=>C.M.store.walls.push({id,lv:'EG',a,b,type:'IW15'});
 const e=P(6.3);W('W81',P(-2),e);W('W82',[e[0],.1675],e);// senkrechte Wand, Ecke mit der schrägen
 for(const [id,s] of [['W83',.4],['W84',2.2]]){const q=P(s),t=(q[1]-.1675)/n[1];W(id,q,[q[0]-n[0]*t,.1675])}// rechtwinklig zur schrägen
 C.M.store.open.push({id:'T81',wall:'W81',kind:'tuer',t:3.3,w:.8,h:2,sill:0},{id:'T82',wall:'W81',kind:'tuer',t:4.9,w:.8,h:2,sill:0});
 C.commit();C.pv.cx=9;C.pv.cy=3.5;C.pv.s=95;C.renderPlan()});
const st=()=>ev(()=>{const C=CAD;C.joints();const g=id=>{const w=C.findAny(id),I=C.info(w);return{a:[...w.a],b:[...w.b],g:((Math.atan2(I.u[1],I.u[0])*180/Math.PI)%180+180)%180,L:I.L}};return{w:Object.fromEntries(['W81','W82','W83','W84'].map(i=>[i,g(i)])),o:C.M.open.map(o=>C.pt(C.info(C.findAny(o.wall)),o.t,0)),aw:C.M.walls.filter(w=>C.aussenmass.isAW(w)).map(w=>C.aussenmass.wlVal(w,'aussen'))}});
const gl=(a,b,e=1e-6)=>Math.abs(a-b)<e,pg=(a,b)=>a.every((x,i)=>gl(x,b[i],1e-6));
const pruef=(t,s0,s1,dx)=>{ok(gl(s1.w.W82.g,s0.w.W82.g)&&gl(s1.w.W81.g,s0.w.W81.g,1e-5),t+': beide Richtungen bleiben '+s1.w.W82.g.toFixed(4)+' / '+s1.w.W81.g.toFixed(4));
 ok(dx==null?s1.w.W82.a[0]<s0.w.W82.a[0]-.3:gl(s1.w.W82.a[0],s0.w.W82.a[0]+dx,2e-3),'   senkrechte Wand verschoben um '+(s1.w.W82.a[0]-s0.w.W82.a[0]).toFixed(4));
 ok(Math.hypot(s1.w.W82.b[0]-s1.w.W81.b[0],s1.w.W82.b[1]-s1.w.W81.b[1])<1e-6,'   Ecke geschlossen');ok(pg(s0.w.W81.a,s1.w.W81.a)&&['W83','W84'].every(i=>pg(s0.w[i].a,s1.w[i].a)&&pg(s0.w[i].b,s1.w[i].b)),'   übrige Wände unverändert');
 ok(s0.o.every((q,i)=>pg(q,s1.o[i])),'   Türen bleiben am Ort');ok(s0.aw.every((v,i)=>gl(v,s1.aw[i])),'   Aussenmasse bleiben')};
await bau();await W(300);await p.screenshot({path:'/tmp/t346-0.png'});const s0=await st();
// Masszahl rechts der letzten Tür an der schrägen Wand anklicken
const zahl=async()=>ev(()=>{const z=[...document.querySelectorAll('#svg text')].map(t=>{const b=t.getBoundingClientRect(),v=parseFloat(t.textContent.replace('⁵','5').replace(',','.')),r=(t.getAttribute('transform')||'');return{t:t.textContent,v,x:b.left+b.width/2,y:b.top+b.height/2,r}}).filter(z=>/^\d\.\d\d⁵?$/.test(z.t));return z});
const S=(x,y)=>ev(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
for(const [neu,alt] of [['1.8','2.95'],['3.2','1.80']]){const v=await st(),z=(await zahl()).find(z=>z.t===alt);ok(!!z,'Masszahl '+alt+' im Plan');await p.mouse.click(z.x,z.y);await W(250);
 ok(await ev(()=>{const g=document.querySelector('[data-ambew]');return g&&g.dataset.ambew==='W82'}),'   vor Enter ist die bewegte Wand blau');await p.screenshot({path:'/tmp/t346-1.png'});await p.keyboard.press('Control+a');await p.keyboard.type(neu);await p.keyboard.press('Enter');await W(400);const n=await st();
 pruef('Mass '+alt+' → '+neu,v,n,(+neu-+alt)*Math.cos(11.3*Math.PI/180));ok((await zahl()).some(z=>z.t===(+neu).toFixed(2)),'   Plan zeigt '+(+neu).toFixed(2))}
await p.screenshot({path:'/tmp/t346-2.png'});
// mit der Maus ziehen
await bau();await W(200);{const v=await st();await p.mouse.move(...await S(12.17,2));await p.mouse.down();await p.mouse.move(...await S(11.6,2.1),{steps:6});await p.mouse.move(...await S(11.2,2.1),{steps:4});await p.mouse.up();await W(300);pruef('gezogen',v,await st())}
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
