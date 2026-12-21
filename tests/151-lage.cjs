// Lage im Situationsplan genau einstellen (Christian 21.12.2026): «Lage drehen °» absolut eintippen + Pfeile fein,
// Gebäude mit Pfeiltasten 1 cm / Shift 10 cm, Grenzabstand eintippen (Panel und Doppelklick aufs Mass im Plan).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),cx=Hh.reduce((s,q)=>s+q[0],0)/Hh.length,cy=Hh.reduce((s,q)=>s+q[1],0)/Hh.length;
 g.parz=[[cx-15,cy-12],[cx+16,cy-12],[cx+16,cy+14],[cx-15,cy+14]];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit()});
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);await p.mouse.click(300,200);await p.waitForTimeout(300);
const st=()=>ev(()=>{const f=document.querySelector('[data-gk="rot"]');return{v:f&&f.value,fo:document.activeElement&&document.activeElement.dataset.gk,rot:CAD.GEL.G().rot||0}});
// 1. Gradzahl eintippen
const f=p.locator('[data-gk="rot"]');await f.click();await p.keyboard.press('Control+a');await p.keyboard.type('12.35');await p.keyboard.press('Enter');await p.waitForTimeout(300);
let s=await st();ok(Math.abs(s.rot+12.35)<1e-6&&s.v==='12.35'&&s.fo==='rot','12.35° eingetippt: Wert bleibt stehen, Feld behält den Fokus ('+JSON.stringify(s)+')');
await p.keyboard.press('ArrowUp');await p.waitForTimeout(150);await p.keyboard.press('ArrowUp');await p.waitForTimeout(150);
s=await st();ok(Math.abs(s.rot+12.55)<1e-6&&s.v==='12.55','Pfeil hoch 2× = +0.2° ab eingetipptem Wert');
await p.keyboard.press('Shift+ArrowDown');await p.waitForTimeout(150);await p.keyboard.press('Alt+ArrowUp');await p.waitForTimeout(150);
s=await st();ok(Math.abs(s.rot+11.56)<1e-6&&s.fo==='rot','Shift −1°, Alt +0.01° → 11.56°');
await p.keyboard.press('Control+a');await p.keyboard.type('0');await p.keyboard.press('Enter');await p.waitForTimeout(300);
s=await st();ok(Math.abs(s.rot)<1e-9,'Zurück auf 0°');
// 2. Pfeiltasten verschieben das Gebäude (Situation nach Norden: rechts = Osten)
await ev(()=>document.activeElement&&document.activeElement.blur());
const lv=()=>ev(()=>{const g=CAD.GEL.G(),a=(g.rot||0)*Math.PI/180,w=CAD.M.walls[0],T=q=>[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)];return{w:T(w.a),p:T(g.parz[0])}});
const L0=await lv();await p.keyboard.press('ArrowRight');await p.waitForTimeout(200);const L1=await lv();
ok(Math.abs(L1.w[0]-L0.w[0]-0.01)<1e-6&&Math.abs(L1.w[1]-L0.w[1])<1e-6&&Math.hypot(L1.p[0]-L0.p[0],L1.p[1]-L0.p[1])<1e-6,'Pfeil rechts: Gebäude 1 cm nach Osten, Parzelle bleibt in LV95');
await p.keyboard.press('Shift+ArrowUp');await p.waitForTimeout(200);const L2=await lv();
ok(Math.abs(L2.w[1]-L1.w[1]-0.10)<1e-6,'Shift+Pfeil hoch: 10 cm nach Norden');
ok(/Grenzabst/.test(await p.locator('#status, .status, body').first().innerText()),'Grenzabstände werden gemeldet');
// 3. Grenzabstand im Panel eintippen
const gi=await ev(()=>CAD.GEL.grenz?null:null);
const inp=p.locator('[data-gk^="gaw:"]').first();ok(await inp.count()>0,'Panel: Grenzabstand als Eingabefeld');
const k=await inp.getAttribute('data-gk');await inp.click();await p.keyboard.press('Control+a');await p.keyboard.type('5.25');await p.keyboard.press('Enter');await p.waitForTimeout(300);
const d=await p.locator(`[data-gk="${k}"]`).inputValue();ok(d==='5.25','Grenzabstand eingetippt: 5.25 m ('+d+')');
// 4. Doppelklick aufs Mass im Plan
await ev(()=>document.activeElement&&document.activeElement.blur());
const t=p.locator('[data-tx^="ga:"]').first();ok(await t.count()>0,'Mass im Plan ist anklickbar');
const tk=await t.getAttribute('data-tx'),bb=await t.boundingBox();await p.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(300);
await p.keyboard.press('Control+a');await p.keyboard.type('6');await p.keyboard.press('Enter');await p.waitForTimeout(400);
const d2=await p.locator(`[data-gk="gaw:${tk.split(':')[1]}"]`).inputValue();ok(d2==='6.00','Doppelklick aufs Mass, 6 eingetippt → '+d2);
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/lage.png'});
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
