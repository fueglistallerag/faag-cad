// Test 357 (Christian 26.12.2026): getippte Länge gilt in der Richtung der gezeigten Vorschau («springt sie in die andere Richtung»),
// Drehpunkt beim Drehen wählbar («bei drehen will ich den Drehpunkt wählen»). Beides auch im gedrehten Plan.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0},W=t=>p.waitForTimeout(t);
await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.cur,P=[[0,0],[6,0],[6,5],[0,5]];for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.M.symb.push({id:'ZS901',lv,s:'sofa',p:[2.2,2.4],rot:0});C.commit()});
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');
const S=75,xy=q=>p.evaluate(q=>{const C=window.CAD,r=document.querySelector('#svg').getBoundingClientRect(),s=C.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const zeig=(d,tool,zt)=>p.evaluate(([d,tool,zt])=>{const C=window.CAD;C.planDrehen(d);C.pv.cx=3;C.pv.cy=2.5;C.pv.s=75;C.setTool(tool);if(zt){C.zeichnen2d.st.zt=zt;C.zeichnen2d.st.pts=[]}C.renderPlan()},[d,tool,zt]);
const klick=async q=>{await p.mouse.move(q[0]-6,q[1]-6);await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.up()};
const nahe=(a,b,t=.4)=>Math.hypot(a[0]-b[0],a[1]-b[1])<t;
const vec=(a,b)=>p.evaluate(([a,b])=>{const C=window.CAD,A=C.W2S(a),B=C.W2S(b);return[B[0]-A[0],B[1]-A[1]]},[a,b]);
for(const d of [0,-90,180]){
 for(const [n,r] of [['rechts',[1,0]],['links',[-1,0]],['oben',[0,-1]],['unten',[0,1]]]){await zeig(d,'zeichnen','linie');const q=await xy([3,2.5]);await klick(q);
  await p.mouse.move(q[0]+r[0]*60,q[1]+r[1]*60);await p.mouse.move(q[0]+r[0]*110+Math.abs(r[1]),q[1]+r[1]*110+Math.abs(r[0]));
  await p.keyboard.press('2');await p.mouse.move(q[0]+r[0]*112+Math.abs(r[1]),q[1]+r[1]*112+Math.abs(r[0]));await p.keyboard.press('Enter');await W(60);
  const L=await p.evaluate(()=>{const K=Object.values(window.CAD.M.store).find(v=>Array.isArray(v)&&v.some(e=>e&&e.t==='linie'));return K?K[K.length-1].pts:null});const v=L?await vec(L[0],L[1]):[0,0];
  chk(nahe(v,[r[0]*2*S,r[1]*2*S]),'Plan '+d+'°, Linie nach '+n+', «2»: '+v.map(x=>(x/S).toFixed(2)))}
 // Rechteck «2 x 1»: 2 waagrecht, 1 senkrecht am Bildschirm, nach rechts oben
 await zeig(d,'zeichnen','rechteck');let q=await xy([3,2.5]);await klick(q);await p.mouse.move(q[0]+80,q[1]-60);await p.keyboard.type('2 x 1');await p.keyboard.press('Enter');await W(60);
 const R=await p.evaluate(()=>{const K=Object.values(window.CAD.M.store).find(v=>Array.isArray(v)&&v.some(e=>e&&e.t==='rechteck'));return K[K.length-1].pts});let v=await vec(R[0],R[1]);chk(nahe(v,[2*S,-S]),'Plan '+d+'°, Rechteck «2 x 1» nach rechts oben: '+v.map(x=>(x/S).toFixed(2)));
 // Referenzlinie
 await zeig(d,'refl');q=await xy([3,2.5]);await klick(q);await p.mouse.move(q[0]-90,q[1]);await p.keyboard.press('2');await p.keyboard.press('Enter');await W(80);
 const F=await p.evaluate(()=>window.CAD.M.refl.slice(-1).map(x=>[x.a,x.b])[0]);v=F?await vec(F[0],F[1]):[0,0];chk(Math.abs(Math.hypot(...v)-2*S)<.4&&v[0]<-1.98*S,'Plan '+d+'°, Referenzlinie nach links, «2»: '+v.map(x=>(x/S).toFixed(2)));
 await p.evaluate(()=>{window.CAD.M.refl=[];window.CAD.commit()});
 // Wand nach rechts
 await zeig(d,'wall');const n0=await p.evaluate(()=>window.CAD.M.walls.length);q=await xy([3.7,3.3]);await klick(q);await p.mouse.move(q[0]+60,q[1]);await p.mouse.move(q[0]+90,q[1]);await p.keyboard.type('1.5');await p.keyboard.press('Enter');await W(100);
 const w=await p.evaluate(n=>{const C=window.CAD,w=C.M.walls[C.M.walls.length-1];return C.M.walls.length>n?[w.a,w.b]:null},n0);v=w?await vec(w[0],w[1]):[0,0];if(v[0]<0)v=[-v[0],-v[1]];chk(Math.abs(v[0]-1.5*S)<20&&Math.abs(v[1])<1,'Plan '+d+'°, Wand nach rechts, «1.5»: '+v.map(x=>(x/S).toFixed(2)));
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.evaluate(n=>{const C=window.CAD;while(C.M.walls.length>n)C.del(C.M.walls[C.M.walls.length-1].id);for(const k in C.M.store)if(C.M.store[k].some&&C.M.store[k].some(e=>e.t==='linie'||e.t==='rechteck'))C.M.store[k].length=0;C.commit()},n0);
 // Drehen: Knopf oben, Drehpunkt auf die Ecke des Sofas ziehen bzw. anklicken, Winkel tippen
 for(const art of ['ziehen','klicken','Kopie']){
  await p.evaluate(()=>{const C=window.CAD;C.M.symb.length=0;C.M.store.symb.length=0;C.M.symb.push({id:'ZS901',lv:C.M.cur,s:'sofa',p:[2.2,2.4],rot:0});C.setTool('sel');C.commit();C.sel='ZS901';C.hl=new Set();C.refresh()});await W(120);
  const eck=()=>p.evaluate(()=>{const C=window.CAD,e=C.findAny('ZS901');return C.SYMB.symXf(e)([0,0])});const e0=await eck(),m=await xy([2.2,2.4]),z=await xy(e0);
  await p.click('#fxbar [data-fx="dreh"]');await p.waitForTimeout(60);
  await p.mouse.move(m[0],m[1]);await p.mouse.down();if(art!=='klicken'){await p.mouse.move((m[0]+z[0])/2,(m[1]+z[1])/2);await p.mouse.move(z[0]+4,z[1]+3)}await p.mouse.up();
  if(art==='klicken')await klick([z[0]+4,z[1]+3]);
  if(art==='ziehen'&&d===-90)await p.screenshot({path:'/tmp/t357.png'});
  if(art==='Kopie'){await p.mouse.move(z[0]+100,z[1]);await p.mouse.move(z[0]+3,z[1]+100);await p.keyboard.down('Control');await p.mouse.down();await p.mouse.up();await p.keyboard.up('Control');await W(150);
   const k=await p.evaluate(()=>window.CAD.M.symb.map(e=>[e.p,e.rot,window.CAD.SYMB.symXf(e)([0,0])]));chk(k.length===2&&nahe(k[0][0],[2.2,2.4],1e-6)&&nahe(k[1][2],e0,.002)&&Math.abs(k[1][1]-270)<.01,'Plan '+d+'°, Drehen mit Ctrl: Original bleibt, Kopie dreht um die Ecke '+JSON.stringify(k.map(x=>x[1])))}
  else{await p.keyboard.type('90');await p.keyboard.press('Enter');await W(150);const e1=await eck(),rot=await p.evaluate(()=>window.CAD.findAny('ZS901').rot);chk(nahe(e0,e1,.002)&&rot===90,'Plan '+d+'°, Drehpunkt '+art+': dreht um die gewählte Ecke ('+rot+'°)')}
  await p.keyboard.press('Escape')}}
console.log('errs',JSON.stringify(errs));if(!ok||errs.length)process.exitCode=1;await zu()})();
