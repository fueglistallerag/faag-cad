// Abstand einer Öffnung zur Hausecke: angezeigt und eingetippt wird bis zur raumseitigen Fläche der Nachbarwand, an allen Ecken und Zeichenrichtungen
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
for(const [name,P] of [['rechtsum',[[0,0],[0,6],[9,6],[9,0],[0,0]]],['linksum',[[0,0],[9,0],[9,6],[0,6],[0,0]]],['schräg',[[0,0],[9,0],[9,5],[0,6.8],[0,0]]]]){
 const ids=await ev(P=>{const C=CAD;C.sel=null;C.setModel(C.blank());C.setTool('wall');C.wtype='AW36';C.drawPts=[P[0]];for(const q of P.slice(1))C.bedienung2.placeSeg(q);C.setTool('sel');C.joints();
  const O=[];C.M.walls.forEach((w,i)=>{const o={id:'F9'+i,wall:w.id,kind:'fenster',t:C.info(w).L/2,w:1,h:1.2,sill:.9};C.M.store.open.push(o);O.push(o.id)});C.commit();__cad.fitPlan();C.renderPlan();return O},P);await W(200);
 // Soll: freie Strecke zwischen den Raumecken je Wand, aus der Raumfläche
 for(const id of ids){const r=await ev(id=>{const C=CAD;C.select(id);C.joints();const o=C.findAny(id),D=C.oMass(o),I=D.I,R=C.M.rooms[0].poly,s=[];const f=[I.d[0],I.d[I.d.length-1]].find(d=>{let n=0;s.length=0;for(const q of R){const x=(q[0]-I.a[0])*I.u[0]+(q[1]-I.a[1])*I.u[1],y=(q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1];if(Math.abs(y-d)<.002){n++;s.push(x)}}return n===2});return f==null?null:{l:D.left-Math.min(...s),r:D.right-Math.max(...s)}},id);
  ok(r&&Math.abs(r.l)<.001&&Math.abs(r.r)<.001,name+' '+id+': bis zur Raumecke '+JSON.stringify(r))}
 // eintippen
 await ev(id=>{CAD.select(id)},ids[1]);await W(250);await p.waitForSelector('#svg [data-ed="ol"]');const b=await ev(()=>{const r=document.querySelector('#svg [data-ed="ol"]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.mouse.click(...b);await W(150);await p.keyboard.type('.85');await p.keyboard.press('Enter');await W(300);
 const v=await ev(id=>{CAD.joints();const D=CAD.oMass(CAD.findAny(id));return D.lo-D.left},ids[1]);ok(Math.abs(v-.85)<.0005,name+': 0.85 eingetippt → '+v.toFixed(4));}
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
