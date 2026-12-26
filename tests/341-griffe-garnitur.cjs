// Christian 26.12.2026: Schränke gestrichelt und umstellbar, Dreh- und Spiegelwerkzeug bleibt in der Mitte am gleichen Ort,
// Garnituren (Handtuchstange, Papierhalter …) im Grundriss anwählen und verschieben. Erfundenes Bad im Beispielhaus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)},W=ms=>p.waitForTimeout(ms);
const el=id=>p.evaluate(i=>JSON.parse(JSON.stringify(CAD.findAny(i))),id),teil=async(id,k)=>((await el(id)).ausst||[]).find(t=>t.k===k);
const S=q=>p.evaluate(q=>{const c=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[r.left+c[0],r.top+c[1]]},q);
const ort=async s=>{const l=p.locator(s).first();await l.waitFor({state:'visible'});const b=await l.boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
const nah=(a,b,t=1.5)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=t;
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,tx,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false};const b=C.SYMB.geoS(e).box;e.p=[tx-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',x1,y0+1.1);setz('ZS2','lavabo',x1,y0+1.8);setz('ZS3','dusche',x1,y1-.45);C.commit();C.ausst.ergaenzen([r]);
 const z=C.M.rooms.filter(q=>q.lv===r.lv&&q!==r).sort((a,b)=>Math.abs(C.polyArea(b.poly))-Math.abs(C.polyArea(a.poly)))[0],m=[0,1].map(i=>(Math.min(...z.poly.map(q=>q[i]))+Math.max(...z.poly.map(q=>q[i])))/2);window.M0=m;
 C.M.symb.push({id:'ZS8',s:'schrank_e',lv:r.lv,p:m,rot:0,mir:false,w:1.2,es:1},{id:'ZS9',s:'schrank_e',lv:r.lv,p:[m[0],m[1]+1.2],rot:0,mir:false,w:1.2,es:1});
 C.scale=50;C.commit();C.select(null);C.pv.cx!==undefined;window.auf=(q,s)=>{C.pv.s=s;const a=C.W2S(q),b=C.svg.getBoundingClientRect(),c=C.S2W(a[0],a[1]),d=C.S2W(b.width/2,b.height/2);C.pv.cx+=c[0]-d[0];C.pv.cy+=c[1]-d[1];C.renderPlan()}});
// 1. Schränke
const strich=id=>p.evaluate(i=>[...document.querySelector(`#svg [data-id="${i}"]`).parentElement.querySelectorAll('path')].every(q=>q.getAttribute('stroke-dasharray')),id);
await p.evaluate(()=>auf(M0,120));ok(await strich('ZS8')&&await strich('ZS9'),'Einbauschrank gestrichelt');
await p.evaluate(()=>CAD.select('ZS8'));await p.selectOption('#props [data-s3az]','1');await p.evaluate(()=>CAD.select(null));
ok(!await strich('ZS8')&&await strich('ZS9'),'nur dieser Schrank ausgezogen');
await p.evaluate(()=>CAD.select('ZS8'));await p.click('#props [data-s3azalle]');await p.evaluate(()=>CAD.select(null));ok(!await strich('ZS8')&&!await strich('ZS9'),'für alle Schränke');
// 2. Dreh- und Spiegelwerkzeug: viermal klicken, ohne die Maus zu bewegen
await p.evaluate(()=>{const e={id:'ZS7',s:'ecksofa',lv:CAD.M.cur,p:M0.slice(),rot:0,mir:false};CAD.M.symb=CAD.M.symb.filter(s=>s.id!=='ZS8'&&s.id!=='ZS9').concat(e);CAD.commit();CAD.select('ZS7')});await W(500);/* Einblenden der Leiste abwarten */
const leiste=()=>p.evaluate(()=>{const b=document.getElementById('fxbar').getBoundingClientRect();return[b.left,b.top]});
const g0=await ort('[data-zg="rot"] circle'),m0=await ort('[data-zg="mir"] circle'),b0=await leiste(),mi=await S((await el('ZS7')).p);ok(Math.hypot(g0[0]-mi[0],g0[1]-mi[1])<14,'Drehwerkzeug in der Mitte');
const w=[];for(let i=0;i<4;i++){await p.mouse.click(...g0);await W(60);w.push((await el('ZS7')).rot)}
ok(w.join()==='90,180,270,0','viermal am gleichen Ort gedreht: '+w.join());ok(nah(g0,await ort('[data-zg="rot"] circle'))&&nah(b0,await leiste()),'Werkzeug und Minileiste stehen still');
await p.mouse.click(...m0);await W(60);const s1=(await el('ZS7')).mir;await p.mouse.click(...m0);await W(60);ok(s1===true&&!(await el('ZS7')).mir&&nah(m0,await ort('[data-zg="mir"] circle')),'zweimal am gleichen Ort gespiegelt');
await p.mouse.click(...m0,{button:'right'});await W(250);ok((await p.locator('#kxMenu .it').filter({hasText:'Drehen'}).count())>0,'Rechtsklick auf das Werkzeug öffnet das Menü des Elements');await p.keyboard.press('Escape');await W(100);
await p.mouse.move(...g0);await p.mouse.down();await p.mouse.move(mi[0]+100,mi[1],{steps:5});ok((await el('ZS7')).rot===0,'herausziehen dreht noch nicht');await p.mouse.move(mi[0]+70,mi[1]-70,{steps:5});await p.mouse.up();ok((await el('ZS7')).rot===45,'ziehen dreht um den gezogenen Winkel: '+(await el('ZS7')).rot);
// 3. Garnituren im Grundriss
await p.evaluate(()=>{CAD.select(null);auf(CAD.findAny('ZS2').p,170)});
const welt=(id,k)=>p.evaluate(([i,k])=>{const g=CAD.ausst.griffe(CAD.findAny(i)).filter(q=>q.k===k).pop().P;return[0,1].map(j=>g.reduce((s,q)=>s+q[j],0)/g.length)},[id,k]);
const zieh=async(id,k,z)=>{const a=await S(await welt(id,k)),b=await S(z);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(80)};
const anW=(id,k)=>p.evaluate(([i,k])=>{const C=CAD,e=C.findAny(i),F=C.ausst.halterFormen(e).find(f=>f.k===k),r=C.M.rooms.find(q=>q.name==='Dusche/WC'),q=F.X([0,0]);return Math.min(...r.poly.map((a,j)=>{const b=r.poly[(j+1)%r.poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return Math.abs((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/l}))<.01&&C.inPoly(F.X([0,.05]),r.poly)},[id,k]);
await p.mouse.click(...await S(await welt('ZS3','stange')));await W(80);
ok(await p.evaluate(()=>CAD.garnitur.wahl&&CAD.garnitur.wahl.k==='stange'&&!CAD.sel)&&/Duschtuchhalter/.test(await p.locator('#props').innerText()),'Duschtuchhalter angewählt, Masse rechts');
const R=await p.evaluate(()=>{const P=CAD.M.rooms.find(q=>q.name==='Dusche/WC').poly;return[0,1].map(i=>[Math.min(...P.map(q=>q[i])),Math.max(...P.map(q=>q[i]))])});
const ziel=[R[0][0]+.1,R[1][0]+.9];await zieh('ZS3','stange',ziel);let q=await welt('ZS3','stange');ok(await anW('ZS3','stange')&&Math.hypot(q[0]-ziel[0],q[1]-ziel[1])<.15,'an andere Wand gezogen: '+q.map(v=>v.toFixed(2)));
await p.keyboard.press('ArrowUp');await W(60);const q2=await welt('ZS3','stange');ok(Math.abs(q2[1]-q[1]-.01)<.0015,'Pfeiltaste 1 cm');
await p.keyboard.press('Escape');const pa=await teil('ZS1','papier');await zieh('ZS1','papier',[R[0][1]-.35,R[1][0]]);ok((await teil('ZS1','papier')).r!=null&&await anW('ZS1','papier'),'Papierhalter an die Seitenwand gezogen, vorher Achse '+pa.x);await p.screenshot({path:'/tmp/341-bad.png'});
const vor=await welt('ZS1','papier');await p.keyboard.press('Escape');await p.evaluate(()=>{const e=CAD.findAny('ZS1');e.p=[e.p[0],e.p[1]+.05];CAD.commit()});ok(nah(vor,await welt('ZS1','papier'),.002),'bleibt an seiner Wand, wenn das WC verschoben wird');
await p.keyboard.press('Control+z');await W(150);await p.mouse.click(...await S(await welt('ZS1','buerste')));await p.keyboard.press('Delete');await W(80);ok(!await teil('ZS1','buerste'),'Entf lässt die Bürste weg');
// dieselbe Lage im Nasszellenplan 1:20
const t1=await teil('ZS1','papier');await p.click('#pbtree [data-g="pl"] [data-pb="nz:"]');await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().nz);
ok(JSON.stringify(await teil('ZS1','papier'))===JSON.stringify(t1)&&await p.locator('#plan [data-nzaus="ZS1:papier"]').count()>0,'im Nasszellenplan am gleichen Ort gezeichnet');await p.screenshot({path:'/tmp/341-blatt.png'});
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,600)+'"]');process.exit(1)});
