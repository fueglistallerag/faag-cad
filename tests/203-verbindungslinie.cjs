// Raumstempel und Masszahlen mit Verbindungslinie (Christian 23.12.2026: «Raummasse und Raumbezeichnungen können auch
// mit einer Verbindungslinie nach aussen gesetzt werden»): von selbst bei Platzmangel, von Hand ziehen, Rechtsklick zurück
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1100}});
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
const st=n=>p.evaluate(n=>{const r=CAD.M.rooms.find(r=>r.lv===CAD.M.cur&&r.name===n),t=CAD.svg.querySelector(`[data-tx="r:${r.id}:name"]`),g=t.closest('g[pointer-events="none"]')||t,b=g.getBoundingClientRect(),o=CAD.svg.getBoundingClientRect(),
  im=q=>CAD.M.rooms.filter(x=>x.lv===CAD.M.cur).some(x=>CAD.inPoly(q,x.poly.map(a=>CAD.W2S(a)))),E=[[b.left,b.top],[b.right,b.top],[b.right,b.bottom],[b.left,b.bottom]].map(q=>[q[0]-o.left,q[1]-o.top]);
  return{id:r.id,x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,nx:t.getBoundingClientRect().x+8,ny:t.getBoundingClientRect().y+6,aussen:E.every(q=>!im(q)),innen:E.every(q=>CAD.inPoly(q,r.poly.map(a=>CAD.W2S(a)))),linie:CAD.svg.querySelectorAll(`[data-fahner="${r.id}"]`).length,stpl:r.stpl,poly:JSON.stringify(r.poly)}},n);
const zieh=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+(b[0]-a[0])/2,a[1]+(b[1]-a[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await p.waitForTimeout(250)};
const menue=async(x,y,t)=>{await p.mouse.click(x,y,{button:'right'});await p.waitForTimeout(150);let e=p.getByText(t,{exact:true}).first();if(!await e.isVisible().catch(()=>false)){const m=p.getByText(/^Mehr/).last();if(await m.isVisible().catch(()=>false)){await m.click();await p.waitForTimeout(150)}}await e.click({timeout:4000});await p.waitForTimeout(250)};
try{
await p.locator('#pbtree').getByText('Obergeschoss',{exact:true}).first().click();await p.waitForTimeout(250);
await p.evaluate(()=>{CAD.scale=50;CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=80;CAD.renderPlan()});
// 1 Platz im Raum: nichts geht nach aussen
let b=await st('Bad');ok(b.innen&&!b.linie,'Bad hat Platz: Stempel im Raum, keine Linie');
// 2 schmaler Raum: von selbst nach aussen
await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.lv==='OG'&&r.name==='Bad');window._alt=r.poly;const x=Math.max(...r.poly.map(q=>q[0])),y=Math.min(...r.poly.map(q=>q[1])),o=Math.max(...r.poly.map(q=>q[1]));r.poly=[[x-.9,y],[x,y],[x,o],[x-.9,o]];CAD.renderPlan()});
b=await st('Bad');ok(b.aussen&&b.linie===1,'Raum 90 cm breit: Stempel neben dem Haus mit Verbindungslinie');
const svg=await p.evaluate(()=>(CAD.sheetMarkup().match(/data-fahner/g)||[]).length);ok(svg===1,'Verbindungslinie auch im PDF');
await p.evaluate(()=>{CAD.pv.s=20;CAD.renderPlan()});b=await st('Bad');ok(b.aussen&&b.linie===1,'weit weggezoomt: gleicher Ort wie in der Nähe, mit Verbindungslinie (Christian 25.12.2026)');
await p.evaluate(()=>{CAD.M.rooms.find(r=>r.lv==='OG'&&r.name==='Bad').poly=window._alt;CAD.pv.s=80;CAD.renderPlan()});
// 3 von Hand ziehen
await p.evaluate(()=>{CAD.setBlatt(false);CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=80;CAD.renderPlan()});
let z=await st('Zimmer 3');const ziel=[z.x-420,z.y-60];await zieh([z.x,z.y],ziel);let n=await st('Zimmer 3');
ok(Math.hypot(n.x-ziel[0],n.y-ziel[1])<3&&n.linie===1&&n.stpl,'Stempel gezogen: liegt dort, mit Linie');ok(n.poly===z.poly,'Raum selbst unverändert');
await p.evaluate(()=>{CAD.pv.s=60;CAD.renderPlan()});ok((await st('Zimmer 3')).linie===1,'bleibt beim Zoomen');await p.evaluate(()=>{CAD.pv.s=80;CAD.renderPlan()});
const og=async()=>{await p.waitForTimeout(250);await p.locator('#pbtree').getByText('Obergeschoss',{exact:true}).first().click();await p.waitForTimeout(250);await p.evaluate(()=>{CAD.scale=50;CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=80;CAD.renderPlan()})};
await p.keyboard.press('Control+z');await og();ok(!(await st('Zimmer 3')).stpl,'Rückgängig');
await p.keyboard.press('Control+y');await og();ok((await st('Zimmer 3')).stpl,'Wiederholen');
const im=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.lv==='OG'&&r.name==='Zimmer 3'),q=CAD.W2S(CAD.labelPt(r.poly)),o=CAD.svg.getBoundingClientRect();return[q[0]+o.left+30,q[1]+o.top+75]});
await menue(...im,'Raumstempel: Lage automatisch');n=await st('Zimmer 3');ok(!n.stpl&&n.innen&&!n.linie,'Rechtsklick: Stempel wieder automatisch');
// 4 Klick ohne Ziehen wählt weiterhin den Raum, Doppelklick öffnet den Namen
await p.keyboard.press('Escape');n=await st('Elternzimmer');await p.mouse.click(n.x,n.y);await p.waitForTimeout(200);ok(await p.evaluate(id=>[].concat(CAD.selIds?CAD.selIds():CAD.sel).includes(id),n.id),'Klick auf den Stempel wählt den Raum');
await p.keyboard.press('Escape');n=await st('Elternzimmer');await p.mouse.dblclick(n.nx,n.ny);await p.waitForTimeout(250);ok(await p.evaluate(()=>/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&/Elternzimmer/.test(document.activeElement.value)),'Doppelklick: Name eintippen');await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// 5 Masszahl ziehen
const mz=()=>p.evaluate(()=>{const t=[...CAD.svg.querySelectorAll('[data-iakey] text[data-mz]')].find(t=>/^4\.37/.test(t.textContent)),b=t.getBoundingClientRect();return{x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,l:CAD.svg.querySelectorAll('[data-fahne]').length,z:Object.keys(CAD.M.zahl||{}).length}});
const m0=await mz();await zieh([m0.x,m0.y],[m0.x+60,m0.y-45]);let m1=await mz();ok(Math.hypot(m1.x-m0.x-60,m1.y-m0.y+45)<4&&m1.l===m0.l+1&&m1.z===1,'Masszahl gezogen, mit Verbindungslinie');
await p.evaluate(()=>{CAD.pv.cx+=.5;CAD.renderPlan();CAD.pv.cx-=.5;CAD.renderPlan()});const m2=await mz();ok(Math.hypot(m2.x-m1.x,m2.y-m1.y)<1,'bleibt beim Neuzeichnen');
await menue(m1.x,m1.y,'Masszahl: Lage automatisch');m1=await mz();ok(!m1.z&&Math.hypot(m1.x-m0.x,m1.y-m0.y)<2,'Rechtsklick: Masszahl wieder automatisch');
}catch(e){console.log(e.message);process.exitCode=1;errs.push(e.message)}
console.log('errs',errs);await zu()})();
