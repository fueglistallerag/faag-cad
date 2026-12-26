// Test 349 (mod:aufort, Christian 26.12.2026 «Beschriftung Aussenwand kann auch unten bei Brüstung sein … soll auch nicht über andere Elemente
// stehen. Kann gut auch ausserhalb der Zeichnung sein»): Aufbautexte im Schnitt frei, Punkte im ganzen Aufbau, Lage unabhängig vom Zoom.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)process.exitCode=1},ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD;C.setModel(C.blank());const W=(a,b,t)=>C.addWall('EG',a,b,t),n=C.M.walls.length;W([0,0],[9,0],'AW36');W([9,0],[9,8],'AW36');W([9,8],[0,8],'AW36');W([0,8],[0,0],'AW36');
 C.M.store.rooms.push({id:'R1',lv:'EG',name:'Wohnen',nutz:'wohnen',poly:[[.3,.3],[8.7,.3],[8.7,7.7],[.3,7.7]]});
 // Fenster beidseits genau in der Schnittlinie: Aufbau nur an der Brüstung ganz
 for(const i of [1,3])C.M.open.push({id:'FS'+i,kind:'fenster',wall:C.M.walls[n+i].id,tpl:'F120',t:4,w:1.6,h:1.35,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',ph:'n'});
 C.commit();C.M.secs=[{id:'S1',name:'A',a:[-1.5,4],b:[10.5,4],dir:1}];C.commit();C.sec&&(C.sec='S1')});
const zeig=s=>ev(s=>{const C=CAD;C.scale=50;__cad.setView('schnitt');C.pv.cx=4.5;C.pv.cy=1.5;C.pv.s=s;C.renderPlan()},s);
await zeig(70);await p.waitForTimeout(400);
const lies=()=>ev(()=>{const C=CAD,o=C.W2S([0,0]),m=C.pv.s,rel=r=>[(r.left-0),r.top,r.right,r.bottom],S=C.svg.getBoundingClientRect();
 return [...C.svg.querySelectorAll('g[data-aufort]')].map(g=>{const T=[...g.querySelectorAll('text')],B=T.map(t=>t.getBoundingClientRect()),b=[Math.min(...B.map(r=>r.left)),Math.min(...B.map(r=>r.top)),Math.max(...B.map(r=>r.right)),Math.max(...B.map(r=>r.bottom))];
  return{id:JSON.parse(g.dataset.aufort).id,t:T.map(t=>t.textContent),b,ort:[(b[0]-S.left-o[0])/m,(b[1]-S.top-o[1])/m],P:[...g.querySelectorAll('circle')].map(c=>{const r=c.getBoundingClientRect();return[((r.left+r.right)/2-S.left-o[0])/m,-((r.top+r.bottom)/2-S.top-o[1])/m]})}})});
let r=await lies();console.log(JSON.stringify(r.map(q=>[q.id,q.t[0],q.ort.map(v=>+v.toFixed(2)),q.P.map(v=>v.map(x=>+x.toFixed(2)))])));
const wand=r.filter(q=>/^Aussenwand/.test(q.t[0]));ok(wand.length>=1,'Aussenwand angeschrieben');
ok(wand.every(q=>q.P.length>=3&&q.P.every(v=>v[1]<.85)),'Punkte nicht im Fenster oder Storenkasten');
ok(r.some(q=>/^Boden/.test(q.t[0])),'Bodenaufbau angeschrieben');
// «nach Energienachweis kann man löschen, dies muss so oder so so sein», auch in schon gespeicherten Typen
const xps=()=>ev(()=>[...CAD.svg.querySelectorAll('text')].map(t=>t.textContent).filter(t=>/XPS|Energienachweis/.test(t)).join('|'));ok(await xps()==='XPS 120','Dämmung ohne Zusatz: '+await xps());
await ev(()=>{const C=CAD;C.M.typen={BP25:{k:'BP25',cat:'boden',kurz:'BP 25',name:'BP 25',ly:[['belag',.015,'Parkett'],['ub',.065,'Unterlagsboden'],['daemm',.04,'Wärmedämmung'],['beton',.25,'Bodenplatte Beton'],['daemm',.16,'XPS unten (nach Energienachweis)']]}};C.commit()});await p.waitForTimeout(500);ok(await xps()==='XPS 160','auch im gespeicherten Typ: '+await xps());await ev(()=>{CAD.M.typen={};CAD.commit()});await p.waitForTimeout(500);
const ueber=await ev(()=>{const C=CAD,G=[...C.svg.querySelectorAll('g[data-aufort]')],B=G.map(g=>[...g.querySelectorAll('text')].map(t=>t.getBoundingClientRect())),f=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
 const F=[...C.svg.querySelectorAll('text')].filter(t=>!t.closest('g[data-aufort]')).map(t=>t.getBoundingClientRect());let t=0,w=0;B.forEach((X,i)=>{for(const x of X){if(F.some(y=>f(x,y)))t++;B.forEach((Y,j)=>{if(j>i&&Y.some(y=>f(x,y)))t++})}});
 for(const c of (C.elevData?C.elevData():{cuts:[]}).cuts){const P=c.poly||c.pts;if(!P)continue;const S=C.svg.getBoundingClientRect(),q=P.map(v=>C.W2S([v[0],-v[1]])),b={left:Math.min(...q.map(v=>v[0]))+S.left,right:Math.max(...q.map(v=>v[0]))+S.left,top:Math.min(...q.map(v=>v[1]))+S.top,bottom:Math.max(...q.map(v=>v[1]))+S.top};if(P.length<5)for(const X of B)for(const x of X)if(f(x,b))w++}
 return[t,w]}).catch(e=>[String(e)]);ok(ueber[0]===0&&!ueber[1],'kein Text über Text, Mass oder Bauteil '+JSON.stringify(ueber));
await zeig(105);await p.waitForTimeout(400);const z=await lies();ok(z.length===r.length&&z.every((q,i)=>Math.hypot(q.ort[0]-r[i].ort[0],q.ort[1]-r[i].ort[1])<.03),'beim Zoomen bleibt jede Beschriftung am Ort');
// Ziehen von Hand, Lage bleibt, Rechtsklick gibt frei
await zeig(70);await p.waitForTimeout(400);const a=(await lies()).find(q=>/^Boden/.test(q.t[0])),mx=(a.b[0]+a.b[2])/2,my=a.b[1]+4;
await p.mouse.move(mx,my);await p.mouse.down();await p.mouse.move(mx+30,my-15,{steps:4});await p.mouse.move(mx+60,my-30,{steps:4});await p.mouse.up();await p.waitForTimeout(400);
const h=(await lies()).find(q=>q.id===a.id);ok(Math.abs(h.b[0]-a.b[0]-60)<3&&Math.abs(h.b[1]-a.b[1]+30)<3&&Math.hypot(h.ort[0]-a.ort[0],h.ort[1]-a.ort[1])>.5,'gezogener Text steht an der neuen Stelle, der Plan bleibt stehen '+[h.b[0]-a.b[0],h.b[1]-a.b[1]]);ok(await ev(()=>Object.keys(CAD.M.aufOrt||{}).length)===1,'Lage gespeichert');
await ev(()=>{const w=CAD.M.walls[0];CAD.commit()});await zeig(95);await p.waitForTimeout(300);const h2=(await lies()).find(q=>q.id===a.id);ok(Math.hypot(h2.ort[0]-h.ort[0],h2.ort[1]-h.ort[1])<.03,'bleibt nach Änderung und Zoom');
await p.mouse.click((h2.b[0]+h2.b[2])/2,h2.b[1]+4,{button:'right'});await p.waitForTimeout(200);await p.locator('text=Beschriftung: Lage automatisch').first().click();await p.waitForTimeout(400);
ok(await ev(()=>Object.keys(CAD.M.aufOrt||{}).length)===0,'Rechtsklick gibt die Lage frei');await zeig(70);await p.waitForTimeout(300);const e=(await lies()).find(q=>q.id===a.id);ok(Math.hypot(e.ort[0]-a.ort[0],e.ort[1]-a.ort[1])<.03,'wieder automatisch');
await p.screenshot({path:'/tmp/t349.png'});console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
