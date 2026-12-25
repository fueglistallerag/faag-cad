// Feinschliff 13.12.2026: Fadenkreuz genau mittig, gleiche Schicht an Ecken ohne Querlinie (1:50), 3D-Zoom zur Maus
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const box=await p.locator('#svg').boundingBox();
// 1) L-Ecke und T-Stoss mit gleichem Wandtyp im 1:50
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 C.addWall('EG',[0,0],[6,0],'AW36');C.addWall('EG',[6,0],[6,5],'AW36');C.addWall('EG',[6,5],[0,5],'AW36');C.addWall('EG',[0,5],[0,0],'AW36');C.addWall('EG',[3,0],[3,5],'IW15');
 C.joints();C.commit();C.setScale(50);C.pv.cx=6;C.pv.cy=0;C.pv.s=160;C.renderPlan()});
await p.mouse.move(box.x+40,box.y+40);await p.keyboard.press('Escape');
const r=await p.evaluate(()=>{const C=window.CAD,f=C.waende2.ws50;
 // Prüfpunkt: innen an der Ecke 6/0 – die Innenkante der Aussenwand darf nicht quer durch das Mauerwerk der anderen Wand laufen
 const lines=[...C.svg.querySelectorAll('line')].map(l=>[+l.getAttribute('x1'),+l.getAttribute('y1'),+l.getAttribute('x2'),+l.getAttribute('y2')]);
 return {n:lines.length,ws:typeof f}});
ok(r.ws==='function','Bereinigung 1:50 vorhanden');
const cut=await p.evaluate(()=>{const C=window.CAD;let a='',n=0;C.wallPieces(C.M.walls[0],(i,q)=>{n++});
 // Linien vor und nach der Bereinigung zählen: dazu den Haken einmal von Hand auf die aktuelle Zeichnung anwenden
 const g=[...C.svg.querySelectorAll('g[stroke="#111"][stroke-linecap="square"]')].pop();const before=g?g.innerHTML:'';
 const raw=before;const after=C.waende2.ws50(raw,'EG');return {len:before.length,same:after===raw,lines:(before.match(/<line/g)||[]).length}});
ok(cut.lines>10&&cut.same,'Gezeichnet ist schon bereinigt ('+cut.lines+' Linien)');
// Gegenprobe: ohne Bereinigung gäbe es mehr Linienlänge
const diff=await p.evaluate(()=>{const C=window.CAD,H=C.HOOKS.ws100,i=H.indexOf(C.waende2.ws50);H.splice(i,1);C.renderPlan();
 const L=()=>[...C.svg.querySelectorAll('g[stroke-linecap="square"] line')].reduce((s,l)=>s+Math.hypot(l.x2.baseVal.value-l.x1.baseVal.value,l.y2.baseVal.value-l.y1.baseVal.value),0);
 const a=L();H.splice(i,0,C.waende2.ws50);C.renderPlan();return [a,L()]});
ok(diff[1]<diff[0]-5,'Querlinien zwischen gleichen Schichten entfernt ('+diff[0].toFixed(0)+' → '+diff[1].toFixed(0)+' px)');
await p.screenshot({path:'/tmp/cadtest-56a.png'});
// 2) Fadenkreuz: Quadratmitte = Kreuzungspunkt
await p.evaluate(()=>window.CAD.setTool('wand'));
for(const [dx,dy] of [[300,250],[517,333]]){await p.mouse.move(box.x+dx,box.y+dy);await p.waitForTimeout(60);
 const g=await p.evaluate(()=>{const R=s=>document.querySelector('#bdxh>.'+s).getBoundingClientRect();const B=document.querySelector('#bdxh>.b');B.style.display='block';/* mod:tempo ohne Fang zeichnet der Zeiger selbst das Quadrat */const b=R('b'),h=R('h'),v=R('v');B.style.display='';return{bx:b.left+b.width/2,by:b.top+b.height/2,vx:v.left+v.width/2,hy:h.top+h.height/2}});
 ok(Math.abs(g.bx-g.vx)<.01&&Math.abs(g.by-g.hy)<.01,'Fadenkreuz mittig im Quadrat '+JSON.stringify(g))}
await p.mouse.move(box.x+300,box.y+250);await p.waitForTimeout(60);
await p.screenshot({path:'/tmp/cadtest-56b.png',clip:{x:box.x+270,y:box.y+220,width:60,height:60}});
// 3) 3D: Zoom zur Maus eingeschaltet
const z=await p.evaluate(()=>window.CAD.ctl&&window.CAD.ctl.zoomToCursor);ok(z===true,'3D-Zoom zum Mauszeiger');
// 4) Fassade: Haus steht im Boden, Terrain per Klick auf die Kote ändern
await p.keyboard.press('Escape');await p.evaluate(()=>{const C=window.CAD;C.setTool('sel');C.M=C.sample();C.setModel(C.M);C.commit()});
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(400);await p.evaluate(()=>window.CAD.setScale(50));await p.waitForTimeout(300);
let f=await p.evaluate(()=>{const s=window.CAD.svg,r=s.querySelector('[data-s50="terrain"]'),all=[...s.querySelectorAll('*')];return{has:!!r,after:r?all.indexOf(r)>all.findIndex(e=>e.tagName==='polygon'):false,kote:!!s.querySelector('[data-ed="ter"]')}});
ok(f.has&&f.after&&f.kote,'Fassade: Erdreich über dem Gebäude, Terrainkote anklickbar '+JSON.stringify(f));
const kb=await p.locator('#svg [data-ed="ter"] text').boundingBox();await p.mouse.click(kb.x+kb.width/2,kb.y+kb.height/2);await p.waitForTimeout(200);
await p.keyboard.press('Control+A');await p.keyboard.type('-0.30');await p.keyboard.press('Enter');await p.waitForTimeout(300);
f=await p.evaluate(()=>[window.CAD.s50ter.get(),document.querySelector('#svg [data-ed="ter"] text').textContent]);
ok(Math.abs(f[0]+.3)<1e-6&&/−0\.30/.test(f[1]),'Terrain per Klick auf −0.30 '+JSON.stringify(f));
await p.screenshot({path:'/tmp/cadtest-56d.png'});
await p.fill('#cmd','terrain -0.15');await p.keyboard.press('Enter');await p.waitForTimeout(300);
ok(Math.abs(await p.evaluate(()=>window.CAD.s50ter.get())+.15)<1e-6,'Befehl «terrain -0.15»');
console.log('errs',errs);await zu()})();
