// Test 105 (mod:zeichnen3d): im 3D Wände zeichnen, Länge tippen, Fang an Wandecke, Fenster setzen, Rückgängig, Drehen mit gedrücktem Rad (mod:sketch).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
await p.evaluate(()=>{CAD.bedienung2.REF='achse'});// Masse unten sind Achsmasse
const F=m=>{console.log('FEHLER',m)};
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);
// Bildschirmpunkt eines Grundrisspunkts auf Höhe z
const scr=(q,dz=0)=>p.evaluate(([q,dz])=>{const C=window.CAD,z=C.zeichnen3d.zW()+dz,r=C.renderer.domElement.getBoundingClientRect(),v=C.T3(q[0],q[1],z).project(C.cam);return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},[q,dz]);
const info=()=>p.evaluate(()=>{const C=window.CAD;return{n:C.M.walls.length,o:C.M.open.length,tool:C.tool,vm:C.viewMode,dp:C.drawPts.length}});
const n0=await info();console.log('start',JSON.stringify(n0));
// freie Stelle südlich des Hauses
const E=await p.evaluate(()=>{const C=window.CAD,ws=C.M.walls.filter(w=>w.lv===C.M.cur),xs=ws.flatMap(w=>[w.a[0],w.b[0]]),ys=ws.flatMap(w=>[w.a[1],w.b[1]]);return{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}});
const A=[Math.round(E.x0)+1,Math.round(E.y0)-4],B=[A[0]+3,A[1]];
// Blick von Süden schräg von oben auf Haus und Vorplatz (wie nach einmal Drehen)
await p.evaluate(E=>{const C=window.CAD,cx=(E.x0+E.x1)/2,cy=(E.y0+E.y1)/2-2;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(cx,cy,0));C.cam.position.copy(C.T3(cx-4,cy-16,15));C.ctl.update()},E);await p.waitForTimeout(300);
const onCv=async q=>{const s=await scr(q);return p.evaluate(s=>{const el=document.elementFromPoint(s[0],s[1]);return el===window.CAD.renderer.domElement},s)};
for(const q of [A,B])if(!await onCv(q))F('Punkt nicht im 3D-Fenster '+q);
await p.mouse.move(700,400);await p.keyboard.press('w');await p.waitForTimeout(200);
let s=await info();if(s.tool!=='wall'||s.vm!=='d3')F('Werkzeug Wand im 3D: '+JSON.stringify(s));
let a=await scr(A),b=await scr(B);
await p.mouse.move(a[0],a[1]);await p.waitForTimeout(80);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(150);
// Ziehen: Vorschau wächst
for(let i=1;i<=6;i++){await p.mouse.move(a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6);await p.waitForTimeout(40)}await p.waitForTimeout(150);
const pv=await p.evaluate(()=>{const g=window.CAD.scene.getObjectByName('zeichnen3d');const m=g&&g.children[0];return{vis:!!(m&&m.visible),sx:m&&m.scale.x,sy:m&&m.scale.y,lab:document.querySelector('#z3Len').style.display,txt:document.querySelector('#z3Len').textContent,head:document.querySelector('#z3Head').textContent}});
console.log('vorschau',JSON.stringify(pv));if(!pv.vis||Math.abs(pv.sx-3)>.06||pv.lab!=='block')F('Vorschau-Wand fehlt');if(!/Arbeitsebene: OK Rohdecke/.test(pv.head))F('Hinweis Arbeitsebene fehlt');
await p.screenshot({path:'/tmp/cadtest-105a.png'});
await p.mouse.click(b[0],b[1]);await p.waitForTimeout(500);
let w1=await p.evaluate(()=>{const C=window.CAD,w=C.M.walls[C.M.walls.length-1];return{id:w.id,a:w.a,b:w.b,L:Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]),lv:w.lv,cur:C.M.cur}});
console.log('wand1',JSON.stringify(w1));s=await info();if(s.n!==n0.n+1)F('keine neue Wand');if(Math.abs(w1.L-3)>.051)F('Länge Wand 1 '+w1.L);// geklickt: Fangraster 5 cm
// zweite Wand: Richtung Norden zeigen, Länge tippen
const c=await scr([B[0],B[1]+1.5]);await p.mouse.move(c[0],c[1]);await p.waitForTimeout(200);
console.log('cursor',JSON.stringify(await p.evaluate(c=>[window.CAD.cursor,window.CAD.drawPts,document.elementFromPoint(c[0],c[1]).tagName],c)));await p.keyboard.type('2.35');await p.keyboard.press('Enter');await p.waitForTimeout(700);
let w2=await p.evaluate(()=>{const C=window.CAD,w=C.M.walls[C.M.walls.length-1];return{id:w.id,a:w.a,b:w.b,L:Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])}});
console.log('wand2',JSON.stringify(w2));if(Math.abs(w2.L-2.35)>.01)F('getippte Länge '+w2.L);if(Math.abs(w2.b[1]-w2.a[1]-2.35)>.01)F('Richtung Wand 2');
s=await info();if(s.n!==n0.n+2)F('Wand 2 fehlt: '+s.n);
await p.keyboard.press('Escape');await p.waitForTimeout(200);
// Fang an bestehender Wandecke (Ende von Wand 2), knapp daneben klicken
await p.keyboard.press('w');await p.waitForTimeout(150);
const e2=await scr(w2.b);await p.mouse.move(e2[0]+4,e2[1]-3);await p.waitForTimeout(120);
const tip=await p.evaluate(()=>{const t=document.querySelector('#z3Tip');return t.style.display==='block'?t.textContent:''});console.log('fang',tip);
await p.mouse.click(e2[0]+4,e2[1]-3);await p.waitForTimeout(150);
const st=await p.evaluate(()=>window.CAD.drawPts[0]);console.log('start an Ecke',JSON.stringify(st));
if(!st||Math.hypot(st[0]-w2.b[0],st[1]-w2.b[1])>.2||!/Endpunkt|Ecke/.test(tip))F('Fang an Wandecke');// Achsende oder Wandecke
const d3=await scr([w2.b[0]-2,w2.b[1]]);await p.mouse.move(d3[0],d3[1]);await p.waitForTimeout(100);await p.mouse.click(d3[0],d3[1]);await p.waitForTimeout(500);
await p.mouse.dblclick(d3[0],d3[1]);await p.waitForTimeout(300);
const w3=await p.evaluate(()=>{const C=window.CAD,w=C.M.walls[C.M.walls.length-1];return{a:w.a,b:w.b}});console.log('wand3',JSON.stringify(w3));
if(Math.hypot(w3.a[0]-w2.b[0],w3.a[1]-w2.b[1])>1e-6)F('Wand 3 nicht an der Ecke');
s=await info();if(s.n!==n0.n+3)F('Wand 3 fehlt');if(s.dp)F('Doppelklick beendet nicht');
// Fenster in Wand 1 (im 3D in die Wandmitte klicken)
await p.keyboard.press('f');await p.waitForTimeout(200);
const mid=[(w1.a[0]+w1.b[0])/2,(w1.a[1]+w1.b[1])/2],wm=await scr(mid,1.3);
await p.mouse.move(wm[0],wm[1]);await p.waitForTimeout(250);await p.screenshot({path:'/tmp/cadtest-105b.png'});
await p.mouse.click(wm[0],wm[1]);await p.waitForTimeout(500);
const op=await p.evaluate(id=>{const C=window.CAD,o=C.M.open[C.M.open.length-1];return{n:C.M.open.length,wall:o&&o.wall,t:o&&o.t,sel:C.sel,kind:o&&o.kind}},w1.id);console.log('fenster',JSON.stringify(op));
if(op.n!==n0.o+1||op.wall!==w1.id)F('Fenster nicht in Wand 1');
// Esc: Wählen, bleibt im 3D; Klick auf Wand 1 wählt sie
await p.keyboard.press('Escape');await p.waitForTimeout(250);s=await info();if(s.vm!=='d3'||s.tool!=='sel')F('Esc verlässt 3D: '+JSON.stringify(s));
const wq=await scr([w1.a[0]+.4,w1.a[1]],.4);await p.mouse.click(wq[0],wq[1]);await p.waitForTimeout(400);
const sl=await p.evaluate(()=>window.CAD.sel);console.log('gewählt',sl);if(sl!==w1.id)F('Klick im 3D wählt Wand nicht');
// im Grundriss sichtbar
await p.evaluate(()=>{window.CAD.select(null)});
await p.click('#pbtree >> text=Erdgeschoss');await p.waitForTimeout(700);
const inPlan=await p.evaluate(([a,b])=>!!document.querySelector(`#plan [data-id="${a}"]`)&&!!document.querySelector(`#plan [data-id="${b}"]`),[w1.id,w2.id]);if(!inPlan)F('Wände im Grundriss nicht sichtbar');
await p.screenshot({path:'/tmp/cadtest-105c.png'});
// Rückgängig
await p.keyboard.press('Control+z');await p.waitForTimeout(400);s=await info();if(s.o!==n0.o)F('Rückgängig Fenster');
for(let i=0;i<3;i++){await p.keyboard.press('Control+z');await p.waitForTimeout(400)}s=await info();if(s.n!==n0.n)F('Rückgängig Wände: '+s.n+' statt '+n0.n);
console.log('nach rückgängig',JSON.stringify(s));
// Drehen mit rechter Taste bei aktivem Werkzeug zeichnet nicht
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(800);await p.mouse.move(700,420);await p.keyboard.press('w');await p.waitForTimeout(150);
const c0=await p.evaluate(()=>window.CAD.cam.position.toArray());
await p.mouse.move(700,420);await p.mouse.down({button:'middle'});for(let i=1;i<=10;i++){await p.mouse.move(700+i*15,420+i*3);await p.waitForTimeout(20)}await p.mouse.up({button:'middle'});await p.waitForTimeout(400);// mod:sketch: Rad gedrückt dreht
const c1=await p.evaluate(()=>window.CAD.cam.position.toArray());const moved=Math.hypot(c1[0]-c0[0],c1[1]-c0[1],c1[2]-c0[2]);console.log('drehen',moved.toFixed(2));
if(moved<.3)F('Rad gedrückt dreht nicht');s=await info();if(s.n!==n0.n||s.dp)F('Drehen hat gezeichnet');
// Wählen im 3D mit Werkzeug «Wählen»
await p.keyboard.press('Escape');await p.waitForTimeout(150);
console.log('errs',errs);await zu()})();
