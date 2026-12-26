// Test 275: Die Maus läuft flüssig (Christian 25.12.2026: «wenn ich mit der Maus umfahre, die stottert», «die Maus ist langsamer, als dass ich fahre»).
// Gezählt wird die Arbeit je Mausbewegung, nie die Zeit: Umfahren, Verschieben und Zoomen zeichnen den Plan nicht neu, beim Zeichnen wird
// nur die Vorschau ersetzt. Das Bild muss dabei genau dasselbe sein wie nach einem ganzen Neuzeichnen.
const {oeffnen}=require('./hilfe.cjs');const T=require('./tempo-modell.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let bad=0;const ok=(b,t)=>{console.log(b?'  ok':'  FEHLER',t);if(!b)bad++};
const ev=(f,a)=>p.evaluate(f,a);await ev(T.bauen);
await ev(()=>{const C=CAD;C.setLevel('OG');C.sel=null;C.setTool('sel');__cad.fitPlan();C.renderPlan();window.NEU=0;new MutationObserver(l=>{for(const m of l)for(const n of m.addedNodes)if(n.nodeName==='defs')NEU++}).observe(C.svg,{childList:true})});
await p.waitForTimeout(1200);
const box=await ev(()=>{const r=CAD.svg.getBoundingClientRect();return[r.left,r.top,r.width,r.height]}),at=(x,y)=>[box[0]+box[2]*x,box[1]+box[3]*y];
const neu=()=>ev(()=>new Promise(r=>setTimeout(()=>{const n=NEU;NEU=0;r(n)},0)));
const runde=async()=>{for(let i=0;i<24;i++){const t=i/24*6.28;await p.mouse.move(...at(.5+.25*Math.cos(t),.5+.25*Math.sin(t)))}};
const wand=(k,f)=>ev(([k,f])=>{const C=CAD,L=C.M.walls.filter(w=>w.lv===C.M.cur&&w.type==='IW15'),w=L[k%L.length],s=C.W2S([w.a[0]+(w.b[0]-w.a[0])*f,w.a[1]+(w.b[1]-w.a[1])*f]),r=C.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},[k,f]);
const orte=()=>ev(()=>[...CAD.svg.querySelectorAll('polygon[data-id]')].slice(0,40).map(x=>{const r=x.getBoundingClientRect();return[x.dataset.id,r.left,r.top,r.width]}));
const gleich=(a,b,tol)=>a.length>5&&a.length===b.length&&a.every((x,i)=>x[0]===b[i][0]&&[1,2,3].every(k=>Math.abs(x[k]-b[i][k])<tol));

console.log('1. Umfahren ohne Werkzeug');
await neu();await runde();ok(await neu()===0,'Grundriss: 24 Bewegungen, kein Neuzeichnen');
const id=await ev(()=>{const w=CAD.M.walls.find(w=>w.lv===CAD.M.cur);CAD.select(w.id);return w.id});await p.waitForTimeout(500);await neu();await runde();
ok(await neu()===0&&await ev(()=>CAD.sel)===id,'mit angewählter Wand: kein Neuzeichnen, Auswahl bleibt');
await ev(()=>{CAD.select(null)});await p.waitForTimeout(300);

console.log('2. Fadenkreuz');
await p.mouse.move(...at(.41,.37));
const k=await ev(([x,y])=>{const c=getComputedStyle(CAD.svg).cursor,R=s=>document.querySelector('#bdxh>.'+s).getBoundingClientRect(),h=R('h'),v=R('v');return{c:c.slice(-24),url:c.startsWith('url('),dx:Math.abs(v.left+.5-x),dy:Math.abs(h.top+.5-y)}},at(.41,.37));
ok(k.c==='none','der Mauszeiger des Computers ist über dem Plan weg, es gibt nur ein Quadrat ('+k.c+')');
ok(k.dx<=1&&k.dy<=1,'lange Linien ohne Warten am Zeiger ('+k.dx.toFixed(1)+'/'+k.dy.toFixed(1)+' px)');

{const st=()=>ev(()=>{const R=s=>document.querySelector('#bdxh>.'+s).getBoundingClientRect(),b=R('b'),h=R('h'),v=R('v');return[getComputedStyle(CAD.svg).cursor==='none',Math.hypot(b.left+b.width/2-v.left-v.width/2,b.top+b.height/2-h.top-h.height/2)<.6,document.querySelector('#bdxh>.b').className,b.width]});
 const a=await st();ok(a[0]&&a[1]&&a[3]===11,'Quadrat und Linien sind zusammen ('+a+')');
 const w=await ev(()=>{const C=CAD,w=C.M.walls.find(w=>w.lv===C.M.cur),q=C.W2S(w.a),r=C.svg.getBoundingClientRect();C.setTool('wall');return[r.left+q[0]+5,r.top+q[1]+4]});
 await p.mouse.move(w[0]+30,w[1]+30);await p.mouse.move(...w);await p.waitForTimeout(150);const b=await st();ok(b[0]&&b[1]&&/ f/.test(b[2]),'am Fangpunkt: oranges Quadrat, kein zweiter Zeiger ('+b+')');
 await ev(()=>CAD.setTool('sel'));await p.mouse.move(...at(.41,.37));const c=await st();ok(c[0]&&c[1]&&c[2].trim()==='b','danach wieder das normale Quadrat ('+c+')')}

console.log('3. Verschieben und Zoomen');
for(const art of ['Grundriss','Schnitt']){if(art==='Schnitt'){await p.click('#pbtree [data-pb^="s:"]');await p.waitForTimeout(1500)}
 await p.mouse.move(...at(.5,.5));await neu();const cx=await ev(()=>CAD.pv.cx);
 await p.mouse.down({button:'middle'});for(let i=1;i<=10;i++)await p.mouse.move(box[0]+box[2]*.5+i*9,box[1]+box[3]*.5+i*5);
 const s=await ev(()=>CAD.tempo.ruh.sicht);const w=await orte();await p.mouse.up({button:'middle'});
 await p.waitForFunction(()=>!CAD.svg.hasAttribute('viewBox'));const n=await neu(),f=await orte();
 ok(s>0&&n<10,art+': Bild wandert mit, statt bei jeder Bewegung neu ('+n+' ganze Bilder für 10 Bewegungen)');
 ok(await ev(()=>CAD.pv.cx)!==cx,art+': Ausschnitt verschoben');
 if(art==='Grundriss')ok(gleich(w,f,1.5),'während und nach dem Verschieben am selben Ort ('+w.length+' Flächen)');
 await p.mouse.wheel(0,-150);const z=await orte();await p.waitForFunction(()=>!CAD.svg.hasAttribute('viewBox'));const z2=await orte();
 if(art==='Grundriss')ok(gleich(z,z2,1.5)&&z[0][3]>f[0][3],'während und nach dem Zoomen am selben Ort')}

console.log('3b. Anwählen');
await ev(()=>{__cad.setView('plan');CAD.setLevel('OG');CAD.setTool('sel');__cad.fitPlan();CAD.renderPlan()});await p.waitForTimeout(1200);
{const klick=async q=>{await p.mouse.move(...q);await p.waitForTimeout(150);await ev(()=>{window.Z0=CAD.tempo.ruh.n});await p.mouse.down();await p.mouse.up();return ev(()=>[CAD.sel,CAD.tempo.ruh.n-Z0])};
 const w=await wand(3,.5);await klick(w);await p.waitForTimeout(800);const a=await klick(await wand(5,.5));ok(/^W/.test(a[0])&&a[1]<=1,'Klick auf eine Wand: gewählt, ein ganzes Bild statt zwei ('+a+')');
 await p.waitForTimeout(700);const g=await ev(()=>{const x=[...CAD.svg.querySelectorAll('[data-ed="wl"]')].length,h0=CAD.svg.innerHTML.replace(/<text\b[^>]*data-mz="[^>]*>/g,'');CAD.renderPlan();return[x,h0===CAD.svg.innerHTML.replace(/<text\b[^>]*data-mz="[^>]*>/g,'')]});ok(g[0]>0&&g[1],'Masse der gewählten Wand stehen da, Bild gleich wie ganz neu gezeichnet ('+g+')');
 const id=await ev(()=>CAD.sel),q0=await wand(5,.5),L=()=>ev(i=>{const w=CAD.M.walls.find(w=>w.id===i);return[...w.a,...w.b]},id),l0=await L();await p.mouse.move(...q0);await p.mouse.down();await p.mouse.move(q0[0]+12,q0[1]+14);await p.mouse.move(q0[0]+25,q0[1]+28);await p.mouse.up();await p.waitForTimeout(300);
 ok(JSON.stringify(await L())!==JSON.stringify(l0),'Ziehen verschiebt die Wand weiterhin');await p.keyboard.press('Control+z');await p.waitForTimeout(500);ok(JSON.stringify(await L())===JSON.stringify(l0),'Ctrl+Z holt zurück')}
console.log('4. Zeichnen: nur die Vorschau');
await ev(()=>{__cad.setView('plan');CAD.setLevel('OG');__cad.fitPlan();CAD.renderPlan()});await p.waitForTimeout(800);
const bild=()=>ev(()=>CAD.svg.innerHTML);
// Masszahlen weichen beim ganzen Zeichnen auch der Vorschau aus (mod/masszahl.js). Beim Bewegen bleiben sie jetzt ruhig stehen: Inhalt gleich, Platz egal
const ohneMz=h=>h.replace(/<text\b[^>]*data-mz="[^>]*>/g,'<text>');
for(const t of ['messen','mass','room','wall']){await ev(t=>{CAD.sel=null;CAD.setTool(t)},t);await p.waitForTimeout(300);const a=await wand(3,.5);await p.mouse.move(a[0]+20,a[1]+30);await p.mouse.move(a[0]+30,a[1]+40);
 await p.mouse.down();await p.mouse.up();await p.waitForTimeout(500);await p.mouse.move(a[0]+60,a[1]+60);await p.waitForTimeout(200);await neu();
 const v0=await bild();for(let i=0;i<8;i++)await p.mouse.move(a[0]+70+i*9,a[1]+70+i*3);const n=await neu(),v1=await bild();await ev(()=>CAD.renderPlan());const v2=await bild();
 ok(n===0,t+': 8 Bewegungen, Plan bleibt stehen ('+n+' ganze Bilder)');ok(v0!==v1,t+': Vorschau folgt der Maus');ok(ohneMz(v1)===ohneMz(v2),t+': alle Linien und Flächen genau gleich wie ganz neu gezeichnet');
 await p.keyboard.press('Escape');await p.keyboard.press('Escape')}
await ev(()=>{CAD.sel=null;CAD.setTool('tuer')});await p.mouse.move(...await wand(1,.3));await p.waitForTimeout(200);const o0=await ev(()=>CAD.M.open.length),q=await wand(3,.5);await p.mouse.move(...q);
ok(await ev(()=>CAD.preview&&CAD.preview.type==='open'),'Tür: Vorschau an der neuen Wand');await p.mouse.down();await p.mouse.up();ok(await ev(()=>CAD.M.open.length)===o0+1,'Tür dort gesetzt');
console.log('errs',JSON.stringify(errs));await zu();if(bad){console.log(bad+' Fehler');process.exit(1)}})();
