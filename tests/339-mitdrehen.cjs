// Dreht sich die schräge Aussenwand, drehen die dazu rechtwinkligen und parallelen Innenwände samt Treppe und Apparaten mit
// (Christian 26.12.2026: im kleinen WC standen die Innenwände danach 89.2° und 89.3°).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
const bau=schief=>ev(schief=>{const C=CAD,D=.16750;C.sel=null;C.setModel(C.blank());C.setTool('wall');C.wtype='AW36';const dx=schief?.037:0;
 C.drawPts=[[0,10.56]];for(const q of [[0,0],[17.575,0],[17.575-dx,7.05],[0,10.56]])C.bedienung2.placeSeg(q);C.setTool('sel');C.joints();
 const X=C.M.walls.find(w=>{const I=C.info(w);return Math.abs(I.u[0])>.05&&Math.abs(I.u[1])>.05}),I=C.info(X),li=I.a[0]<I.b[0],u=li?I.u:[-I.u[0],-I.u[1]],n=[u[1],-u[0]],A=li?X.a:X.b,P=(s,t)=>[A[0]+u[0]*s+n[0]*t,A[1]+u[1]*s+n[1]*t];
 const W=(id,a,b)=>C.M.store.walls.push({id,lv:'EG',a,b,type:'IW15'});
 W('W81',P(6,0),P(6,2));W('W82',P(8.2,0),P(8.2,2));W('W83',P(6,2),P(8.2,2));// kleines WC
 W('W84',[12,.1675],[12,P(0,0)[1]+(12-A[0])*u[1]/u[0]]);// senkrecht zum Haus, stösst an die schräge Wand
 C.M.store.open.push({id:'T81',wall:'W83',kind:'tuer',t:1.1,w:.8,h:2,sill:0});
 const st=C.mkStair('EG',P(1.5,.9),P(4,.9),1);C.M.store.stairs.push(st);
 C.M.store.symb.push({id:'ZS81',lv:'EG',s:'wc',p:P(7.4,.5),rot:Math.atan2(u[1],u[0])*180/Math.PI,mir:false});C.commit();window.__X=X.id;return X.id},schief);
const mess=()=>ev(()=>{const C=CAD;C.joints();const X=C.findAny(__X),I=C.info(X),g=(a,b)=>{const u=C.info(C.findAny(a)).u,v=C.info(C.findAny(b)).u;return Math.acos(Math.min(1,Math.abs(u[0]*v[0]+u[1]*v[1])))*180/Math.PI},ab=(q,id)=>{const J=C.info(C.findAny(id));return Math.abs((q[0]-J.a[0])*J.n[0]+(q[1]-J.a[1])*J.n[1])},w=id=>C.findAny(id),s=C.M.stairs[0],z=C.M.symb.find(z=>z.id==='ZS81');
 return{x:Math.atan2(I.u[1],I.u[0])*180/Math.PI,g:[g('W81',__X),g('W82',__X),g('W83',__X),g('W84',C.M.walls.find(w=>Math.abs(C.info(w).u[0])>.9999).id)],an:[ab(w('W81').a,__X),ab(w('W82').a,__X),ab(w('W84').b,__X),ab(w('W83').a,'W81'),ab(w('W83').b,'W82')],L:['W81','W82','W83'].map(i=>C.info(w(i)).L),
  st:Math.abs(s.dir[0]*I.n[0]+s.dir[1]*I.n[1]),sy:Math.abs(Math.sin((z.rot*Math.PI/180)-Math.atan2(I.u[1],I.u[0]))),sa:ab(z.p,__X),t:C.M.open.find(o=>o.id==='T81').t,r:C.CHK.filter(c=>/rechten Winkel/.test(c[1])).map(c=>c[1])}});
const pruef=(t,m0,m)=>{ok(Math.abs(m.x-m0.x)>.05,t+': schräge Wand hat sich gedreht ('+(m.x-m0.x).toFixed(3)+'°)');ok(m.g[0]>89.9999&&m.g[1]>89.9999&&m.g[2]<1e-4,'   WC-Wände genau rechtwinklig und parallel '+m.g.map(x=>x.toFixed(4)));ok(m.g[3]>89.9999,'   die gerade Innenwand bleibt gerade');
 ok(m.an.every(x=>x<1e-6),'   alle Anschlüsse geschlossen');ok(m.L.every((x,i)=>Math.abs(x-m0.L[i])<1e-6),'   WC gleich gross '+m.L.map(x=>x.toFixed(3)));ok(m.st<1e-6&&m.sy<2e-4&&Math.abs(m.sa-m0.sa)<1e-4,'   Treppe und WC drehen mit '+[m.st,m.sy,m.sa-m0.sa].map(x=>x.toExponential(1)));ok(Math.abs(m.t-m0.t)<1e-6,'   Tür bleibt in ihrer Wand am Ort')};
const id=x=>ev(v=>CAD.M.walls.find(w=>CAD.aussenmass.isAW(w)&&Math.abs(CAD.aussenmass.wlVal(w,'aussen')-v)<.002).id,x);
await bau(false);let m0=await mess();
await ev(id=>{const w=CAD.findAny(id);CAD.aussenmass.setzeMass(id,10.9,{ende:w.a[1]>w.b[1]?0:1});CAD.refitRooms=true;CAD.commit()},await id(10.56));let m1=await mess();pruef('links 10.90',m0,m1);
await ev(id=>{const w=CAD.findAny(id);CAD.aussenmass.setzeMass(id,6.8,{ende:w.a[1]>w.b[1]?0:1});CAD.refitRooms=true;CAD.commit()},await id(7.05));pruef('rechts 6.80',m1,await mess());await p.waitForTimeout(300);
await ev(()=>{CAD.pv.cx=7;CAD.pv.cy=7;CAD.pv.s=85;CAD.renderPlan()});await p.screenshot({path:'/tmp/t339.png'});
await bau(true);m0=await mess();ok(m0.r.length===1,'schiefe rechte Wand gemeldet '+m0.r);
await ev(()=>{const c=CAD.CHK.find(c=>/rechten Winkel/.test(c[1]));CAD.rechtwinklig.ausrichten(c[2]);CAD.commit()});m1=await mess();ok(m1.r.length===0,'nach «Rechtwinklig stellen» keine Meldung mehr '+m1.r);
ok(m1.g[0]>89.9999&&m1.g[1]>89.9999&&m1.g[2]<1e-4&&m1.g[3]>89.9999&&m1.an.every(x=>x<1e-6),'   WC und gerade Innenwand stimmen '+m1.g.map(x=>x.toFixed(4)));
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
