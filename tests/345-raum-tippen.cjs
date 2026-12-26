// Werkzeug «Raum»: Ecke klicken, «17.24 x 6.715» tippen, Enter. Das Nettomass innen gilt genau.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
const S=(x,y)=>ev(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
await ev(()=>{CAD.setModel(CAD.blank());CAD.commit();CAD.pv.cx=9;CAD.pv.cy=5;CAD.pv.s=48;CAD.renderPlan();CAD.setTool('room')});await W(200);
const gr=()=>ev(()=>{const r=CAD.M.rooms[CAD.M.rooms.length-1];if(!r)return null;const X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]);return[Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y),CAD.M.walls.length]});
await p.mouse.click(...await S(0,0));await p.mouse.move(...await S(9,4),{steps:5});await p.keyboard.type('4');await p.keyboard.press('Escape');await W(100);
ok(await ev(()=>CAD.M.rooms.length===0),'Esc im Feld setzt nichts');
await ev(()=>{CAD.setTool('sel');CAD.setTool('room')});await p.mouse.click(...await S(0,0));await p.mouse.move(...await S(9,4),{steps:5});await p.keyboard.type('17.24 x 6.715');await W(100);await p.screenshot({path:'/tmp/t345.png'});await p.keyboard.press('Enter');await W(400);
const g=await gr();ok(g&&Math.abs(g[0]-17.24)<1e-6&&Math.abs(g[1]-6.715)<1e-6&&g[2]===4,'Raum genau 17.24 × 6.715, vier Wände '+JSON.stringify(g));
ok(/17\.24 × 6\.71⁵/.test(await p.textContent('#ans')),'Meldung nennt das gesetzte Mass');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
