// mod:wandbau2 – Putz aussen/innen unabhängig (auch nach dem Zeichnen), Haarlinien ohne Überstand und ohne Keile,
// Öffnung schneidet auch eine darüberliegende parallele Wand, Hebeschiebefenster mit Festteil, Schiebeflügel und Pfeil.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
try{const box=await p.locator('#svg').boundingBox();
 const S=async q=>{const s=await p.evaluate(q=>CAD.W2S(q),q);return[box.x+s[0],box.y+s[1]]};
 const st=()=>p.evaluate(()=>{const b=CAD.baukasten.BK,on=z=>document.querySelector(`#topt [data-bkz="${z}"]`).classList.contains('on');return{pa:b.pa,pi:b.pi,opa:on('pa'),opi:on('pi')}});
 const kn=async s=>{await p.locator(s).first().click();await p.waitForTimeout(150)};
 // 1) Putz: zeichnen, dann beide Seiten unabhängig schalten
 await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.commit();C.setScale(50);C.pv.cx=3;C.pv.cy=0;C.pv.s=60;C.renderPlan()});
 await p.keyboard.press('Escape');
 await p.click('[data-t="wall"]');await p.waitForTimeout(250);
 await kn('#topt [data-bkk="mauer"]');await kn('#topt [data-bkd="0.15"]');
 let r=await st();if(r.pi)await kn('#topt [data-bkz="pi"]');r=await st();if(!r.pa)await kn('#topt [data-bkz="pa"]');
 r=await st();ok(r.pa&&!r.pi&&r.opa&&!r.opi,'nur Putz aussen '+JSON.stringify(r));
 const r15=15*Math.PI/180;
 for(const q of [[0,5],[0,0],[6*Math.cos(r15),-6*Math.sin(r15)]]){const s=await S(q);await p.mouse.move(s[0],s[1],{steps:4});await p.waitForTimeout(60);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(120)}
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(250);// Esc beendet den Zug, zweites Esc das Werkzeug
 ok(await p.evaluate(()=>CAD.M.walls.length)===2,'zwei Wände gezeichnet (schräge Ecke)');
 await p.click('[data-t="wall"]');await p.waitForTimeout(250);
 r=await st();ok(r.opa&&!r.opi,'nach dem Zeichnen: Tasten zeigen den Aufbau (Putz aussen an) '+JSON.stringify(r));
 await kn('#topt [data-bkz="pi"]');r=await st();ok(r.pa&&r.pi&&r.opa&&r.opi,'Putz innen dazu: beide an '+JSON.stringify(r));
 await kn('#topt [data-bkz="pa"]');r=await st();ok(!r.pa&&r.pi&&!r.opa&&r.opi,'Putz aussen weg: innen bleibt '+JSON.stringify(r));
 await kn('#topt [data-bkz="pa"]');r=await st();ok(r.pa&&r.pi,'Putz aussen wieder: beide '+JSON.stringify(r));
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 // Backstein-Schraffur: Strich in der Kachelmitte
 ok(await p.evaluate(()=>{const l=document.querySelector('#svg pattern#h_mauer line');return l&&+l.getAttribute('x1')>0}),'Backstein-Schraffur: Strich nicht am Kachelrand');
 // 2) Haarlinien
 await p.keyboard.press('i');await p.waitForTimeout(300);
 await p.evaluate(()=>{const C=CAD;C.pv.cx=0.2;C.pv.cy=0.1;C.pv.s=400;C.renderPlan()});await p.waitForTimeout(200);
 r=await p.evaluate(()=>{const s=CAD.svg;const kz=[...s.querySelectorAll('polygon[data-zk]')];const vis=kz.filter(e=>getComputedStyle(e).display!=='none').length;
  const zx=[...s.querySelectorAll('line[data-zx]')];return{haar:s.classList.contains('pzHaar'),kz:kz.length,vis,zx:zx.length,kurz:zx.filter(e=>e.dataset.wb2).length,
   dick:[...s.querySelectorAll('g[stroke-linecap][pointer-events="none"] > line')].filter(e=>e.style.strokeWidth==='1px').length}});
 ok(r.haar&&r.kz>0&&r.vis===0,'Haarlinien: keine schwarzen Keile an den Wandenden '+JSON.stringify(r));
 ok(r.zx>0&&r.kurz===r.zx,'Haarlinien: Linien ohne Überstand (Verlängerung zurückgenommen)');
 ok(r.dick>0,'Haarlinien: Schnittkanten kräftiger');
 await p.screenshot({path:'/tmp/wandbau2-haar.png'});
 await p.keyboard.press('i');await p.waitForTimeout(200);
 // 3) Öffnung in schräger Wand mit darüberliegender zweiter Wand (Kern)
 r=await p.evaluate(()=>{const C=CAD,w=C.M.walls[1],I=C.infC.get(w.id),dm=(I.d[I.core]+I.d[I.core+1])/2,u=[w.b[0]-w.a[0],w.b[1]-w.a[1]],L=Math.hypot(...u),nn=[-u[1]/L,u[0]/L];
  const f=t=>[w.a[0]+u[0]/L*t+nn[0]*dm,w.a[1]+u[1]/L*t+nn[1]*dm];C.M.walls.push({id:'W77',lv:w.lv,a:f(0.5),b:f(5.4),type:'IW15'});
  C.M.open.push({id:'T9',kind:'tuer',wall:w.id,tpl:'T90',t:2.0,w:0.9,h:2.1,sill:0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in'});C.commit();
  const iv=[];C.wallPieces(C.M.walls.find(x=>x.id==='W77'),(i,P,x)=>{iv.push(x.s.slice())});return iv});
 ok(r.length>=2&&r.every(s=>Math.max(...s)<=1.07||Math.min(...s)>=1.93),'Tür schneidet auch die darüberliegende Wand '+JSON.stringify(r.map(s=>s.map(v=>+v.toFixed(2)))));
 await p.evaluate(()=>{const C=CAD;C.pv.cx=1.8;C.pv.cy=-0.5;C.pv.s=150;C.renderPlan()});await p.waitForTimeout(200);
 await p.screenshot({path:'/tmp/wandbau2-tuer.png'});
 // 4) Hebeschiebefenster 1:50 und 1:100
 for(const sc of [50,100]){r=await p.evaluate(sc=>{const C=CAD;if(!C.M.open.find(o=>o.id==='F9'))C.M.open.push({id:'F9',kind:'fenster',wall:C.M.walls[0].id,tpl:'HS300',t:2.5,w:3,h:2.3,sill:0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in'});C.commit();C.setScale(sc);C.pv.cx=0;C.pv.cy=2.5;C.pv.s=110;C.renderPlan();
  const g=C.svg.querySelector('[data-id="F9"] [data-wb2="hs"]')||C.svg.querySelector('[data-wb2="hs"]');return g?{f:!!g.querySelector('[data-wb2="fest"]'),s:!!g.querySelector('[data-wb2="schiebe"]'),p:!!g.querySelector('[data-wb2="pfeil"]')}:null},sc);
  ok(r&&r.f&&r.s&&r.p,`Hebeschiebefenster 1:${sc}: Festteil, Schiebeflügel, Pfeil `+JSON.stringify(r));
  await p.screenshot({path:`/tmp/wandbau2-hs-${sc}.png`})}
 await p.screenshot({path:'/tmp/wandbau2-ergebnis.png'});
}catch(e){console.log('FEHLER',e);process.exitCode=1}
console.log('errs',errs);await zu()})();
