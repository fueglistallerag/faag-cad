// Verschieben/Kopieren mit Mass am Zeiger, Esc bricht ab (mod/schieben6.js, Christian 26.12.2026): Referenzlinie, Wand, Fenster, Möbel.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
const S=(x,y)=>ev(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
const mov=async(x,y)=>{await p.mouse.move(...await S(x,y),{steps:4});await W(60)},klick=async(x,y)=>{await mov(x,y);await p.mouse.down();await p.mouse.up();await W(180)};
const refl=()=>ev(()=>CAD.M.refl.map(r=>({n:r.name,a:r.a,b:r.b}))),nah=(a,b)=>Math.abs(a-b)<1e-6;
const feld=()=>ev(()=>{const d=document.getElementById('s6ein');if(!d||d.style.display==='none')return null;const b=d.getBoundingClientRect();return{t:d.innerText.replace(/\s+/g,' '),v:d.querySelector('input').value,op:getComputedStyle(d).opacity,b:[b.left,b.top,b.right,b.bottom]}});
const mv=()=>ev(()=>!!CAD.schieben6.MV);
await ev(()=>{CAD.pv.cx=5;CAD.pv.cy=1;CAD.pv.s=50;CAD.renderPlan();CAD.referenz.add([1,-2],[9,-2]);CAD.commit()});await W(200);
const wahl=async id=>{await ev(id=>CAD.select(id),id);await W(200)};
// 1. Referenzlinie kopieren: Mass tippen, Enter
await wahl('RL1');await p.keyboard.type('CO');await W(200);ok(await mv(),'CO startet');ok((await feld()||{}).t.includes('Basispunkt'),'Feld am Zeiger nennt den Basispunkt');
await klick(4,-2);await mov(4.3,-3.1);
let f=await feld();ok(f&&/Kopieren um/.test(f.t)&&f.op==='1','Feld zeigt laufend den Weg, deckend: '+JSON.stringify(f));
ok(await ev(()=>document.querySelectorAll('#svg [data-s6linie]').length===1&&!document.querySelector('#svg [data-s6mv] rect[fill-opacity]')),'Vorschau ist eine Linie, kein Rechteck');
await p.keyboard.type('1.255');await W(100);f=await feld();ok(f.v==='1.255','Zahl steht im Feld am Zeiger');
ok(await ev(()=>Math.abs(CAD.schieben6.MV.vor[1]+1.255)<1e-9&&Math.abs(CAD.schieben6.MV.vor[0])<1e-9),'Vorschau quer zur Linie, genau 1.255');
await p.screenshot({path:'/tmp/t334-kopie.png'});
await p.keyboard.press('Enter');await W(200);let r=await refl();ok(r.length===2&&nah(r[1].a[1],-3.255)&&nah(r[1].b[1],-3.255)&&nah(r[1].a[0],1),'Kopie genau 1.25⁵ unterhalb: '+JSON.stringify(r[1]));
ok(r[1]&&r[1].n==='Ref 2','Kopie heisst Ref 2');ok(!(await feld())&&!(await mv()),'Feld weg');
// 2. verschieben, Richtung Maus nach oben, schräg gezeigt
await wahl('RL2');await p.keyboard.type('MV');await W(200);await klick(4,-3.255);await mov(4.6,-2.4);await p.keyboard.type('50');await p.keyboard.press('Enter');await W(200);r=await refl();
ok(nah(r[1].a[1],-2.755)&&nah(r[1].a[0],1),'50 = 50 cm nach oben: '+r[1].a);
await p.keyboard.press('Control+z');await W(200);r=await refl();ok(nah(r[1].a[1],-3.255),'Ctrl+Z');
// 3. Esc in jeder Stufe, auch mit getippter Zahl und mit Cursor in einer Auswahlliste
for(const kopie of [0,1])for(const st of [0,1,2,3]){const vor=JSON.stringify(await refl());await wahl('RL1');await p.keyboard.type(kopie?'CO':'MV');await W(150);
 if(st)await klick(4,-2);if(st){await mov(4,-3)}if(st===2)await p.keyboard.type('0.7');
 if(st===3)await ev(()=>{const s=document.createElement('select');s.id='tstsel';document.body.appendChild(s);s.focus()});
 await p.keyboard.press('Escape');await W(150);await ev(()=>{const s=document.getElementById('tstsel');if(s)s.remove()});
 ok(!(await mv())&&JSON.stringify(await refl())===vor&&!(await feld()),(kopie?'Kopieren':'Verschieben')+' Stufe '+st+': ein Esc bricht ab, nichts gesetzt')}
// Rechtsklick-Menü
{const vor=(await refl()).length;await p.mouse.click(...await S(3,-2),{button:'right'});await W(200);const h=await p.$$('#kxMenu .it');let hit=null;for(const x of h)if(/^Kopieren/.test(await x.innerText()))hit=x;ok(!!hit,'Rechtsklick › Kopieren');
 if(hit){await hit.click();await W(200);ok(await mv(),'Kopieren läuft');await klick(4,-2);await mov(4,-4);await p.keyboard.press('Escape');await W(200);ok(!(await mv())&&(await refl()).length===vor,'Rechtsklick-Kopie: Esc bricht ab')}}
// 4. Referenzlinie zeichnen: Esc nach dem ersten Punkt
{const vor=(await refl()).length;await ev(()=>CAD.setTool('refl'));await klick(2,-4);await mov(5,-4.5);await p.keyboard.press('Escape');await W(100);await p.keyboard.press('Escape');await W(100);
 ok((await refl()).length===vor&&await ev(()=>CAD.tool==='sel'),'Referenzlinie: Esc bricht ab, Werkzeug verlassen')}
// 5. Wand und Fenster
const w=await ev(()=>{const o=CAD.M.open.find(o=>o.kind==='fenster'&&CAD.M.walls.find(w=>w.id===o.wall&&w.lv===CAD.M.cur));return{o:o.id,t:o.t,w:o.wall}});
const lage=await ev(q=>{const o=CAD.findAny(q.o),w=CAD.findAny(q.w);CAD.joints();const I=CAD.info(w);return{p:CAD.pt(I,o.t,0),u:I.u}},w);
await ev(q=>{CAD.pv.cx=q.p[0];CAD.pv.cy=q.p[1];CAD.renderPlan();CAD.select(q.o);},{...lage,o:w.o});await mov(...lage.p);await p.keyboard.type('MV');await W(200);
await mov(lage.p[0]+lage.u[0]*.3,lage.p[1]+lage.u[1]*.3);f=await feld();ok(f&&/Verschieben um/.test(f.t),'Fenster: Feld am Zeiger '+JSON.stringify(f));
await p.keyboard.type('0.105');await W(80);await p.keyboard.press('Enter');await W(200);let t=await ev(id=>CAD.findAny(id).t,w.o);ok(nah(t-w.t,.105),'Fenster genau 10.5 cm verschoben: '+(t-w.t));ok(!(await feld()),'Feld weg');
await p.keyboard.press('Control+z');await W(200);await ev(id=>CAD.select(id),w.o);await mov(...lage.p);await p.keyboard.type('MV');await W(200);await mov(lage.p[0]+lage.u[0]*.3,lage.p[1]+lage.u[1]*.3);await p.keyboard.type('0.2');await p.keyboard.press('Escape');await W(200);
t=await ev(id=>CAD.findAny(id).t,w.o);ok(nah(t,w.t)&&!(await feld()),'Fenster: Esc stellt zurück');
{const iw=await ev(()=>{const w=CAD.M.walls.find(w=>w.lv===CAD.M.cur&&/^IW/.test(w.type)&&(Math.abs(w.a[0]-w.b[0])<1e-6));if(!w)return null;const q=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];CAD.pv.cx=q[0];CAD.pv.cy=q[1];CAD.renderPlan();CAD.select(w.id);return{id:w.id,x:w.a[0],q}});
 if(iw){await p.keyboard.type('MV');await W(150);await klick(...iw.q);await mov(iw.q[0]+.4,iw.q[1]+.05);await p.keyboard.type('0.125');await W(60);await p.screenshot({path:'/tmp/t334-wand.png'});await p.keyboard.press('Enter');await W(250);const x=await ev(id=>CAD.findAny(id).a[0],iw.id);ok(nah(x-iw.x,.125),'Wand genau 12.5 cm nach rechts, Hand leicht schräg: '+(x-iw.x))}else ok(false,'keine Innenwand')}
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
