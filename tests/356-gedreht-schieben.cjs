// Test 356 (mod:pfeil C.schirm, Christian 26.12.2026: «wollte das Sofa nach links schieben mit den Pfeilen. Links klicke schob das Sofa nach oben»):
// Pfeile, Spiegeln, eingetippter Weg und Shift-Ziehen gehen bei jeder Drehung des Plans nach dem Bildschirm
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0},W=t=>p.waitForTimeout(t);
await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.cur,P=[[0,0],[6,0],[6,5],[0,5]];for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');
 C.M.store.symb.push({id:'ZS901',lv,s:'sofa',p:[2.2,2.4],rot:0},{id:'ZS902',lv,s:'sofa',p:[2.2,3.4],rot:0});C.commit()});
// Lage am Bildschirm in cm: rechts +, oben +
const lage=id=>p.evaluate(id=>{const C=window.CAD,e=C.findAny(id),q=C.W2S(e.p||e.a);return[q[0]/C.pv.s*100,-q[1]/C.pv.s*100]},id);
const waehl=ids=>p.evaluate(ids=>{const C=window.CAD;C.setTool('sel');C.sel=ids.length===1?ids[0]:null;C.hl=new Set(ids.length>1?ids:[]);C.refresh()},ids);
const nah=(a,b,t=.02)=>Math.hypot(a[0]-b[0],a[1]-b[1])<t,TA={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');
for(const dreh of [0,-90,90,180,20]){
 await p.evaluate(d=>{const C=window.CAD;C.planDrehen(d);C.pv.cx=3;C.pv.cy=2.5;C.pv.s=90;C.renderPlan()},dreh);await W(150);
 for(const [was,ids] of [['Sofa',['ZS901']],['zwei Sofas',['ZS901','ZS902']]]){await waehl(ids);let gut=true,txt='';
  for(const [k,r] of Object.entries(TA)){const a=await Promise.all(ids.map(lage));await p.keyboard.press('Shift+'+k);const b=await Promise.all(ids.map(lage));
   b.forEach((q,i)=>{const d=[q[0]-a[i][0],q[1]-a[i][1]];if(!nah(d,[r[0]*10,r[1]*10])){gut=false;txt+=' '+k+' → '+d.map(v=>v.toFixed(1))}})}
  await W(400);chk(gut,'Plan '+dreh+'°, '+was+': Pfeile wie am Bildschirm'+txt)}
 // Wand
 const w=await p.evaluate(()=>window.CAD.M.walls[0].id);await waehl([w]);const a=await lage(w);const wq=await p.evaluate(id=>{const C=window.CAD,e=C.findAny(id),A=C.W2S(e.a),B=C.W2S(e.b);return Math.abs(B[0]-A[0])>Math.abs(B[1]-A[1])},w);
 await p.keyboard.press(wq?'Shift+ArrowUp':'Shift+ArrowRight');const b=await lage(w);await W(400);const dw=wq?b[1]-a[1]:b[0]-a[0];chk(dw>8,/* schräg: die Enden gleiten den Anschlusswänden entlang */'Plan '+dreh+'°, Wand: Pfeil in Bildschirmrichtung ('+dw.toFixed(1)+' cm)');
 await p.keyboard.press('Control+z');await W(200);
 // Spiegeln am Ecksofa: Knöpfe oben und Rechtsklick geben am Bildschirm das Spiegelbild
 for(const [n,rot] of [['↔',0],['↕',0],['↔',90]])for(const weg of ['Leiste','Rechtsklick']){if(weg==='Rechtsklick'&&n==='↕')continue;// steht dort unter «Mehr»
  await p.evaluate(r=>{const C=window.CAD,e=C.findAny('ZS901');e.s='ecksofa';e.rot=r;e.mir=false;e.p=[3,2.5];C.commit()},rot);await waehl(['ZS901']);await W(80);
  const form=()=>p.evaluate(()=>{const C=window.CAD,f=C.SYMB.symXf(C.findAny('ZS901')),P=[[0,0],[.5,0],[0,.9]].map(q=>C.W2S(f(q)).map(v=>v/C.pv.s));return[1,2].map(i=>[P[i][0]-P[0][0],P[i][1]-P[0][1]])});
  const A=await form();
  if(weg==='Leiste')await p.click('[data-bfa="'+(n==='↔'?'mm':'mw')+'"]');
  else{const m=await p.evaluate(()=>{const C=window.CAD,r=document.querySelector('#svg').getBoundingClientRect(),s=C.W2S(C.findAny('ZS901').p);return[r.left+s[0],r.top+s[1]]});await p.mouse.click(m[0]+9,m[1]+9,{button:'right'});await p.locator('#kxMenu >> text=Spiegeln '+n).first().click()}
  await W(120);const B=await form(),g=A.every((v,i)=>n==='↔'?nah([v[0]+B[i][0],v[1]-B[i][1]],[0,0],.01):nah([v[0]-B[i][0],v[1]+B[i][1]],[0,0],.01));
  chk(g,'Plan '+dreh+'°, Ecksofa '+rot+'°: Spiegeln '+n+' über '+weg);await p.keyboard.press('Escape')}
 await p.evaluate(()=>{const e=window.CAD.findAny('ZS901');e.s='sofa';e.rot=0;e.mir=false;e.p=[2.2,2.4];window.CAD.commit()});
 // zwei Sofas: links und rechts tauschen, oben und unten bleibt
 await waehl(['ZS901','ZS902']);const s0=await Promise.all(['ZS901','ZS902'].map(lage));await p.click('[data-bfa="mm"]');await W(120);const s1=await Promise.all(['ZS901','ZS902'].map(lage));
 chk(Math.abs((s1[0][0]-s1[1][0])+(s0[0][0]-s0[1][0]))<.1&&Math.abs((s1[0][1]-s1[1][1])-(s0[0][1]-s0[1][1]))<.1,'Plan '+dreh+'°: zwei Sofas gespiegelt');
 await p.keyboard.press('Control+z');await W(200);
 // Verschieben, Weg eintippen «0.50 0» = nach rechts
 await waehl(['ZS901']);const m0=await lage('ZS901');
 await p.keyboard.type('mv');await W(500);await p.keyboard.type('0.50 0');await p.keyboard.press('Enter');await W(300);const m1=await lage('ZS901');
 chk(nah([m1[0]-m0[0],m1[1]-m0[1]],[50,0],.1),'Plan '+dreh+'°: Verschieben «0.50 0» geht nach rechts ('+[m1[0]-m0[0],m1[1]-m0[1]].map(v=>v.toFixed(1))+')');
 await p.keyboard.press('Escape');await p.evaluate(()=>window.CAD.undo());await W(150);
 if(dreh===-90)await p.screenshot({path:'/tmp/t356.png'})}
console.log('errs',JSON.stringify(errs));if(!ok||errs.length)process.exitCode=1;await zu()})();
