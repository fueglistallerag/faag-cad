// Ausstattung der Nasszelle (mod/nassaus.js): Teile hängen am Apparat und stehen gleich in Ansicht, Grundriss, 3D und Liste;
// Blatt erstellen oder nachführen ergänzt sie, sonst ein Klick, alles in der Ansicht zu ziehen, zu ändern und wegzulassen. Erfundenes Bad im Beispielhaus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const S=(id)=>p.evaluate(i=>JSON.parse(JSON.stringify(CAD.M.symb.find(e=>e.id===i))),id),T=async(id,k)=>((await S(id)).ausst||[]).find(t=>t.k===k);
// Bad wie ein bestehendes: Apparate ohne Ausstattung
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,tx,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false};const b=C.SYMB.geoS(e).box;e.p=[tx-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',x1,y0+1.1);setz('ZS2','lavabo',x1,y0+1.8);setz('ZS3','dusche',x1,y1-.45);C.commit()});
await p.click('#pbtree [data-g="pl"] [data-pb="nz:"]');await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().nz);
ok((await S('ZS1')).ausst.length>1,'Blatt erstellen ergänzt die Ausstattung');
// Blatt von früher: noch ohne Ausstattung
await p.evaluate(()=>{for(const e of CAD.M.symb)delete e.ausst,delete e.ok,delete e.auv;CAD.commit();CAD.renderPlan();CAD.renderProps()});
ok(await p.evaluate(()=>{CAD.checks();return CAD.CHK.some(c=>/Ausstattung der Nasszelle fehlt/.test(c[1]))}),'Hinweis in der Prüfung');
await p.click('#props [data-auerg]');await p.waitForFunction(()=>CAD.M.symb.find(e=>e.id==='ZS1').ausst);
const k=async id=>((await S(id)).ausst||[]).map(t=>t.k).sort().join();
ok(await k('ZS1')==='buerste,druck,papier'&&await k('ZS2')==='arm,hand,spiegel,unter'&&await k('ZS3')==='arm,stange','ein Klick ergänzt das ganze Bad: '+[await k('ZS1'),await k('ZS2'),await k('ZS3')].join(' | '));
const h=await T('ZS2','hand'),d=await T('ZS3','stange');ok([.8,.6,.4].includes(h.w)&&[.8,.6].includes(d.w)&&Math.abs(d.z+d.h-1.8)<.001,'Halter '+h.w+' / '+d.w+', Duschtuch OK 1.80');
ok(await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');return C.M.symb.filter(e=>e.ausst).every(e=>C.ausst.halterFormen(e).every(F=>[F.x0,F.x1].every(x=>C.inPoly(F.X([x,.03]),r.poly))))}),'Halter im Raum');
ok((await S('ZS2')).ok===.9&&(await S('ZS1')).ok===.43,'Waschtisch OK 90, WC OK 43');
const l=await p.evaluate(()=>[...document.querySelectorAll('#plan [data-nztab] text')].map(t=>t.textContent));ok(l.some(t=>/^Spiegelschrank, 60 × 74.5 × 12 cm/.test(t))&&l.some(t=>/^Duschtuchhalter, [68]0 cm breit/.test(t)),'Apparateliste mit Massen');
ok(await p.evaluate(()=>['druck','papier','arm','unter','spiegel'].every(k=>document.querySelector(`#plan [data-nzaus$=":${k}"]`))),'Teile auf dem Blatt gezeichnet');
ok(await p.evaluate(()=>!document.querySelector('#plan [data-nzaus] [pointer-events="all"]')),'keine Greifflächen auf dem Blatt');
// Ansicht mit dem Waschtisch öffnen, Spiegelschrank ziehen
await p.evaluate(()=>{const X=CAD.nasszelle.geo(CAD.M.nz[0]),g=X.G.find(g=>g.S.some(e=>e.id==='ZS2'));CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.'+g.k)});await p.waitForFunction(()=>CAD.viewMode==='nz');
const mitte=async s=>{const lo=p.locator(`#plan [data-nzaus="${s}"] [pointer-events="all"]`).first();await lo.waitFor({state:'visible'});const b=await lo.boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
const pvs=await p.evaluate(()=>CAD.pv.s);let v=await T('ZS2','spiegel'),m=await mitte('ZS2:spiegel');
await p.mouse.move(...m);await p.mouse.down();await p.mouse.move(m[0]+pvs*.05,m[1]-pvs*.05,{steps:4});await p.mouse.move(m[0]+pvs*.1,m[1]-pvs*.1,{steps:4});await p.mouse.up();
let n=await T('ZS2','spiegel');ok(Math.abs(n.z-v.z-.1)<.011&&Math.abs(Math.abs(n.x-v.x)-.1)<.011,'Spiegelschrank gezogen: UK '+v.z+' → '+n.z+', Achse '+n.x);
const m2=await mitte('ZS2:spiegel');ok(Math.abs(m2[0]-m[0]-pvs*.1)<4&&Math.abs(m2[1]-m[1]+pvs*.1)<4,'liegt unter der Maus');
await p.keyboard.press('Control+z');await p.waitForFunction(()=>CAD.M.symb.find(e=>e.id==='ZS2').ausst.find(t=>t.k==='spiegel').z===1.17);ok(true,'ein Schritt zurück');
// Mass eintippen
m=await mitte('ZS2:spiegel');await p.mouse.click(...m);await p.fill('#props [data-au="ZS2:spiegel:w"]','80');await p.keyboard.press('Tab');await p.waitForFunction(()=>CAD.M.symb.find(e=>e.id==='ZS2').ausst.find(t=>t.k==='spiegel').w===.8);ok(true,'Breite 80 eingetippt');
// Weglassen mit Entf
m=await mitte('ZS1:papier');await p.mouse.click(...m);await p.keyboard.press('Delete');ok(!(await T('ZS1','papier')),'Entf lässt den Papierhalter weg');
await p.evaluate(()=>CAD.checks());ok(await p.evaluate(()=>!CAD.CHK.some(c=>/Ausstattung der Nasszelle fehlt/.test(c[1]))),'Weggelassenes wird nicht angemahnt');
// Halter: andere Breite, ziehen entlang seiner Wand
{const a=await T('ZS3','stange'),wo=await p.evaluate(()=>{const E=CAD.M.nz[0],X=CAD.nasszelle.geo(E),e=CAD.M.symb.find(e=>e.id==='ZS3'),F=CAD.ausst.halterFormen(e)[0],g=X.G.find(g=>g.d[0]*F.n[0]+g.d[1]*F.n[1]<-.8);CAD.nasszelle.oeffnen(E.id+'.'+g.k);return g.k});
 await p.locator('#plan [data-nzaus="ZS3:stange"] [pointer-events="all"]').waitFor({state:'visible'});m=await mitte('ZS3:stange');const s=await p.evaluate(()=>CAD.pv.s);await p.mouse.move(...m);await p.mouse.down();await p.mouse.move(m[0],m[1]+s*.1,{steps:4});await p.mouse.move(m[0],m[1]+s*.2,{steps:4});await p.mouse.up();const b=await T('ZS3','stange');
 ok(Math.abs(a.z-b.z-.2)<.011&&b.fix===1,'Duschtuchhalter in Ansicht '+wo+' 20 cm tiefer');
 await p.selectOption('#props [data-au="ZS3:stange:hw"]',b.w===.8?'60':'80');await p.waitForFunction(w=>CAD.M.symb.find(e=>e.id==='ZS3').ausst.find(t=>t.k==='stange').w!==w,b.w);ok(true,'Breite 60/80 umgestellt')}
// Apparat verschoben: Teile gehen mit; 3D aus denselben Objekten
ok(await p.evaluate(()=>{const e=CAD.M.symb.find(e=>e.id==='ZS2'),q=CAD.ausst.b3(e,CAD.SYMB.SYM[e.s],...CAD.SYMB.symSize(e));return q.some(b=>b[0]==='b'&&Math.abs(b[5]-1.17)<1e-6&&Math.abs(b[3]-b[1]-.8)<1e-6)}),'3D: Spiegelschrank 80 breit ab 1.17');
// neu gesetztes Lavabo bringt alles mit
await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(q=>q.id==='ZS2');delete e.ausst;delete e.ok;for(const f of C.HOOKS.symGesetzt)f(e);C.commit()});ok(/arm.*spiegel.*unter/.test(await k('ZS2')),'neu gesetzt: Ausstattung von Anfang an');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('errs ["'+String(e).replace(/"/g,"'").slice(0,500)+'"]');process.exit(1)});
