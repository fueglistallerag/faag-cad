// Test 402 (mod:reihe, Christian 26.12.2026 «Schrank bis ans Ende schliessen auch wenn Wand schräg ist»): Schränke unter der Treppe bis zur schrägen Wand,
// erfundener, gedrehter Grundriss. Blende in Plan, 3D und Schnitt, genau bis zur Wand
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await ev(()=>{const C=CAD,a=-.21;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;const R=window.R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,1.2],[7,-.4],[7,9],[0,9]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();const I=C.infC.get(C.M.walls[3].id),inn=window.INN=Math.max(...I.d.map(Math.abs));
 C.M.stairs.push({id:'S1',lv,a:R([inn+.52,7]),dir:R([0,-1]),w:1,g:.28});C.commit();const c=R([2.5,3.6]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=100;C.renderPlan()});await W(200);
const box=await p.locator('#svg').boundingBox(),S=async q=>{const s=await ev(q=>CAD.W2S(R(q)),q);return[box.x+s[0],box.y+s[1]]};
await ev(()=>{CAD.select(null);CAD.SYMB.pick('schrank_e')});{const a=await S([1,4.6]),b=await S([1,1.9]);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(200)}
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
await ev(()=>{const C=CAD;C.setTool('sel');C.select(C.M.symb.find(s=>s.s==='schrank_e').id);C.renderPlan()});await W(150);
{const k=await ev(()=>{const e=CAD.M.symb.find(s=>s.s==='schrank_e'),X=CAD.SYMB.symXf(e),f=q=>{const a=.21;return q[0]*Math.sin(a)+q[1]*Math.cos(a)};return f(X([0,0]))<f(X([e.w,0]))?'a':'b'}),g=await p.locator(`#svg [data-rh="${k}"]`).boundingBox(),b=await S([1.2,1.3]);await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();await p.mouse.move(b[0]+5,b[1]-20,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(200)}
const r=await ev(()=>{const C=CAD,e=C.M.symb.find(s=>s.s==='schrank_e');if(!e)return null;const X=C.SYMB.symXf(e),[w,d]=C.SYMB.symSize(e),I=C.infC.get(C.M.walls[0].id)||C.info(C.M.walls[0]),ab=q=>Math.min(...I.d.map(h=>Math.abs((q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1]-h)));
 const k=e.xa?'xa':e.xb?'xb':null,sg=k==='xa'?-1:1,x=k==='xa'?0:w,q=k?X([x+sg*C.moebel.ueb(e,k,d),d]):null,K=C.reihe.koerper(e),B=K.find(b=>b.wb);
 return{ut:!!e.ut,w,d,k,v:k&&e[k],rest:q&&ab(q),B:B&&{z:B.z,z0:B.z0},dz:B&&Math.max(...K.filter(b=>!b.wb).flatMap(b=>b.z)),plan:C.SYMB.SYM.schrank_e.draw(w,d,e).filter(o=>o[0]==='l'&&o[1].some(a=>k&&(a[0]-x)*sg>.01)).length}});
chk(r&&r.ut&&r.k,'Schränke unter der Treppe, am Ende Blende: '+JSON.stringify(r));
chk(r&&r.rest<.002,'Front schliesst genau bis zur schrägen Wand (Rest '+(r&&r.rest)+')');
chk(r&&r.plan>=2,'im Plan gezeichnet');chk(r&&r.B&&r.B.z0===0&&Math.max(...r.B.z)>1.5&&Math.max(...r.B.z)<=r.dz+1e-9,'Blende so hoch wie der Schrank daneben');
await ev(()=>{const C=CAD;C.setTool('sel');C.select(null);C.renderPlan()});await p.mouse.move(5,5);await W(200);await p.screenshot({path:'/tmp/ts1.png'});
if(process.env.BILD){await p.getByRole('button',{name:'3D',exact:true}).first().click();await W(1500);await p.getByRole('button',{name:'Oben offen'}).first().click();await W(1500);await ev(()=>{const C=CAD,t=R([.9,2.6]),c=R([5.2,5]);C.cam.position.copy(C.T3(c[0],c[1],3.2));C.ctl.target.copy(C.T3(t[0],t[1],1.1));C.ctl.update();C.wake3&&C.wake3()});await W(2500);await p.screenshot({path:'/tmp/ts2.png'})}
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
