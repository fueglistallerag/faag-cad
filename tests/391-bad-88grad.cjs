// Bad mit Vorwand, WC und Lavabo: Querwand steht 1.1° neben 90° (Christian 26.12.2026: «Hier ist es eigentlich auch 90°»).
// Entstanden, weil der Punktfang (Ecke/Ende 5 cm neben dem rechten Winkel) beim Zeichnen und beim Ziehen am Griff vor der Richtung kam.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
// Grundriss um 11.3° gedreht, s = entlang der Querwand, t = quer dazu
const bau=(schief,mitQuer)=>ev(([schief,mitQuer])=>{const C=CAD;C.sel=null;C.setModel(C.blank());C.setTool('sel');const g=-11.3*Math.PI/180,u=[Math.cos(g),Math.sin(g)],n=[-u[1],u[0]],P=(s,t)=>[5+u[0]*s+n[0]*t,5+u[1]*s+n[1]*t];window.__P=P;window.__u=u;
 const V=(id,a,b)=>C.M.store.walls.push({id,lv:'EG',a,b,type:'IW15'});V('W71',P(0,-1),P(0,3));V('W72',P(2.68,-schief),P(2.68,3));V('W74',P(0,3),P(2.68,3));if(mitQuer)V('W73',P(0,0),P(2.68,-schief));
 C.joints();C.commit();if(mitQuer){C.M.store.symb.push({id:'ZS70',lv:'EG',s:'wc',p:P(1,.45),rot:180-11.3-1.1,mir:false},{id:'ZS71',lv:'EG',s:'lavabo',p:P(1.9,.4),rot:180-11.3-1.1,mir:false});C.bad3.vorwandAn(C.findAny('W73'),P(1.3,.3))}
 C.commit();C.pv.cx=P(1.3,1)[0];C.pv.cy=P(1.3,1)[1];C.pv.s=170;C.renderPlan()},[schief,mitQuer]);
const S=(s,t)=>ev(([s,t])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S(__P(s,t));return[r.left+q[0],r.top+q[1]]},[s,t]);
const neben=id=>ev(id=>{const C=CAD;C.joints();const w=C.findAny(id);if(!w)return null;const v=C.info(w).u;return Math.asin(Math.abs(v[0]*__u[1]-v[1]*__u[0]))*180/Math.PI},id);
// 1. Zeichnen: Ende auf die 5 cm versetzte Ecke geklickt
await bau(.05,false);await W(200);let n=await ev(()=>{CAD.setTool('wall');CAD.wtype='IW15';return CAD.M.walls.length});
for(const [s,t] of [[0,0],[2.68,-.05]]){const q=await S(s,t);await p.mouse.move(q[0]+3,q[1]+3,{steps:4});await p.mouse.move(...q,{steps:3});await W(80);await p.mouse.click(...q);await W(120)}await p.keyboard.press('Escape');
let id=await ev(n=>(CAD.M.walls[n]||{}).id,n),g=await neben(id);ok(g!=null&&g<1e-3,'gezeichnet: '+(g==null?'keine Wand':g.toFixed(4)+'° daneben'));
ok(await ev(id=>{const C=CAD,w=C.findAny(id);return!!w&&!!C.aussenmass.wallAtEnd(w,'b')},id),'Wand schliesst an der Trennwand an');await p.screenshot({path:'/tmp/t391-0.png'});
// 2. Ende der geraden Wand auf die versetzte Ecke gezogen; mit Alt bleibt es frei
for(const alt of [false,true]){await bau(.05,false);await ev(()=>{const C=CAD;C.setTool('sel');C.M.store.walls.push({id:'W73',lv:'EG',a:__P(0,0),b:__P(2.2,0),type:'IW15'});C.commit();C.select('W73')});await W(300);
 let q=await S(2.2,0);await p.mouse.move(...q);await p.mouse.down();if(alt)await p.keyboard.down('Alt');q=await S(2.68,-.05);await p.mouse.move(q[0]-20,q[1],{steps:5});await p.mouse.move(...q,{steps:4});await W(100);await p.mouse.up();if(alt)await p.keyboard.up('Alt');await W(250);
 g=await neben('W73');ok(alt?g>.5:g<1e-3,(alt?'mit Alt frei gezogen: ':'Griff gezogen: ')+g.toFixed(4)+'°')}
// 3. Bestehende schiefe Wand: Meldung und ein Klick, Vorwand und Apparate drehen mit
await bau(.05147,true);await W(300);g=await neben('W73');ok(Math.abs(g-1.1)<.01,'Ausgangslage '+g.toFixed(3)+'°');
const vw=()=>ev(()=>{const C=CAD;C.joints();const h=C.info(C.findAny('W73')),v=C.M.walls.find(w=>w.vw);if(!v)return null;const V=C.info(v),m=[(V.a[0]+V.b[0])/2,(V.a[1]+V.b[1])/2],d=(q,I)=>Math.abs((q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1]);
 return{par:Math.asin(Math.abs(V.u[0]*h.u[1]-V.u[1]*h.u[0]))*180/Math.PI,ab:d(m,h),L:V.L,sy:['ZS70','ZS71'].map(i=>{const s=C.M.symb.find(x=>x.id===i),r=s.rot*Math.PI/180;return[d(s.p,h),Math.min(Math.abs(Math.sin(r)*h.u[0]-Math.cos(r)*h.u[1]),Math.abs(Math.cos(r)*h.u[0]+Math.sin(r)*h.u[1]))]}),chk:C.CHK.filter(c=>/rechten Winkel/.test(c[1])).map(c=>c[1])}});
const a=await vw();console.log(JSON.stringify(a));await ev(()=>CAD.select('W73'));await W(1500);await p.screenshot({path:'/tmp/t391-1.png'});
const b=p.locator('#props [data-rwst]').first();ok(await b.count()>0&&await b.isVisible(),'Knopf «Rechtwinklig stellen» links bei der gewählten Wand');if(await b.count()){await b.click();await W(500)}
g=await neben('W73');const z=await vw();console.log(JSON.stringify(z),await p.textContent('#ans'));ok(g<1e-3,'nach einem Klick '+g.toFixed(5)+'°');ok(z&&!z.chk.length,'keine Meldung mehr');
ok(z&&z.par<1e-2&&Math.abs(z.ab-a.ab)<2e-3,'Vorwand liegt parallel an der Wand');ok(z&&z.sy.every((s,i)=>s[1]<2e-3&&Math.abs(s[0]-a.sy[i][0])<.01),'WC und Lavabo bleiben an der Vorwand');
await ev(()=>{CAD.select(null);CAD.renderPlan()});await W(200);await p.screenshot({path:'/tmp/t391-2.png'});
// 4. Wandende von Hand gezogen (Alt): Vorwand und Apparate drehen mit
{await bau(.05147,true);await ev(()=>CAD.select('W73'));await W(300);const v=await vw();let q=await S(2.68,-.05147);await p.mouse.move(...q);await p.mouse.down();await p.keyboard.down('Alt');for(const f of [.3,.7,1]){q=await S(2.68,-.05147+.045*f);await p.mouse.move(...q,{steps:3})}await W(80);await p.mouse.up();await p.keyboard.up('Alt');await W(300);
 const h=await neben('W73'),y=await vw();console.log(h,JSON.stringify(y));ok(h<.6&&h>.01,'Wand von Hand gedreht auf '+h.toFixed(2)+'°');ok(y.par<1e-2&&Math.abs(y.ab-v.ab)<2e-3&&y.sy.every((s,i)=>s[1]<2e-3&&Math.abs(s[0]-v.sy[i][0])<.01),'Vorwand, WC und Lavabo folgen der Wand')}
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
