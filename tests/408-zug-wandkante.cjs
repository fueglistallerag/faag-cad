// Mehrere Innenwände in einem Zug: jede getippte Länge gilt ab Wandkante (Christian 26.12.2026: «Es soll immer die Wandkante sein»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)},nah=(a,b,t=2e-4)=>Math.abs(a-b)<t;
const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const neu=()=>ev(()=>{const C=CAD;C.setModel(C.blank());C.setTool('wall');C.wtype='AW36';C.drawPts=[[0,0]];for(const q of [[12,0],[12,9],[0,9],[0,0]])C.bedienung2.placeSeg(q);C.commit();C.setTool('sel');C.setTool('wall');C.wtype='IW15';C.pv.cx=6;C.pv.cy=3.6;C.pv.s=70;C.renderPlan();return C.M.walls.length});
// Zug: Start klicken, dann je Wand Richtung zeigen und Länge (und Winkel) tippen
async function zug(start,L){const n=await neu();let q=await S(start);await p.mouse.move(q[0]+7,q[1]+7);await p.mouse.move(...q,{steps:4});await W(80);await p.mouse.click(...q);const lab=[];
 for(const [d,l,w] of L){const a=await ev(()=>CAD.drawPts[CAD.drawPts.length-1]);await p.mouse.move(...await S([a[0]+d[0]*1.7,a[1]+d[1]*1.7]),{steps:5});await W(60);await p.keyboard.type(l);if(w){await p.keyboard.press('Tab');await p.keyboard.type(w)}await W(80);lab.push(await ev(()=>CAD.preview.L));await p.keyboard.press('Enter');await W(150)}
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(200);
 return{lab,w:await ev(n=>{CAD.joints();return CAD.M.walls.slice(n).map(w=>({id:w.id,a:w.a,b:w.b,v:CAD.aussenmass.wlVal(w,'innen')}))},n)}}
const pruef=(t,r,L)=>{ok(r.w.length===L.length,t+': '+L.length+' Wände');r.w.forEach((w,i)=>ok(nah(w.v,+L[i][1])&&nah(r.lab[i],+L[i][1]),t+', Wand '+(i+1)+': getippt '+L[i][1]+', Anzeige '+r.lab[i].toFixed(4)+', Wandkante '+w.v.toFixed(4)))};
const re=[1,0],li=[-1,0],ob=[0,1],un=[0,-1];
let L=[[ob,'3.00'],[re,'4.00'],[un,'2.00']],r=await zug([3.335,.335],L);pruef('U ab Aussenwand',r,L);
// unabhängig gerechnet: Raum im U hat genau 4.00 Breite, Wandkante unten bis Unterseite Querwand genau 3.00
ok(nah(r.w[2].a[0]-r.w[0].a[0]-.125,4)&&nah(r.w[1].a[1]-.0625-.335,3),'Raum im U: 4.00 breit, 3.00 hoch');
await ev(id=>{CAD.setTool('sel');CAD.select(id)},r.w[1].id);await W(300);ok(/4\.00/.test(await ev(()=>document.querySelector('#svg [data-ed="wl"]').textContent)),'blaues Mass zeigt 4.00');await p.screenshot({path:'/tmp/t408-u.png'});
L=[[ob,'3.00'],[re,'2.50'],[ob,'2.00'],[li,'1.80']];pruef('Z-Zug',await zug([3.335,.335],L),L);
L=[[re,'3.00'],[ob,'2.40'],[li,'3.00']];pruef('frei im Raum',await zug([4,3],L),L);
L=[[re,'3.00'],[ob,'2.40','60']];r=await zug([4,3],L);pruef('Winkel 60°',r,L);
// geklickte Ecke bleibt, wo geklickt wurde
{const n=await neu();for(const q of [[4,3],[7,3]]){const s=await S(q);await p.mouse.move(s[0]+5,s[1]+3);await p.mouse.move(...s,{steps:4});await W(60);await p.mouse.click(...s);await W(450)}const e0=await ev(()=>CAD.drawPts[1]);await p.mouse.move(...await S([e0[0],4.5]),{steps:5});await p.keyboard.type('2.00');await p.keyboard.press('Enter');await W(150);
 const x=await ev(n=>{CAD.joints();const [a,b]=CAD.M.walls.slice(n);return[a.b,b.a,CAD.aussenmass.wlVal(b,'innen')]},n);ok(nah(x[0][0],e0[0])&&nah(x[0][1],e0[1])&&nah(x[2],2),'geklickte Ecke bleibt, zweite Wand 2.00: '+JSON.stringify(x))}
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log(e.message);process.exit(1)});
