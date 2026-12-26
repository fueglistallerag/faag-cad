// Test 331 (mod:werk50, Christian 25.12.2026 «es braucht nicht jedes Fenster eine Vermassung, wenn zwei gleiche nebeneinander sind, reicht es»):
// Fassade 1:50, gleiche Fenster einer Reihe tragen Höhenmasse und Koten nur einmal, am ersten von links; Nummer und Grösse bleiben bei allen.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)process.exitCode=1},ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD;C.setModel(C.blank());const W=(a,b)=>C.addWall('EG',a,b,'AW36');const s=W([0,0],[12,0]);W([12,0],[12,8]);W([12,8],[0,8]);W([0,8],[0,0]);
 const id=(s&&s.id)||C.M.walls[0].id;[1.5,4,6.5,9.5].forEach((t,i)=>C.M.open.push({id:'FX'+i,kind:'fenster',wall:id,tpl:'F120',t,w:1.2,h:i===3?1:1.4,sill:i===3?1.3:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',ph:'n'}));
 C.commit();C.M.ans='sued';__cad.setView('ansicht');C.scale=50;C.chains=true;C.pv.cx=6;C.pv.cy=1.5;C.pv.s=75;C.renderPlan()});await p.waitForTimeout(400);
const lies=()=>ev(()=>{const q=s=>document.querySelectorAll('#svg '+s);return{k:q('[data-d50="fkote"]').length,n:q('[data-d50="fnr"]').length,t:q('[data-w50="ftext"]').length,h:[...q('text')].filter(t=>t.textContent===(1.4-CAD.rbStd()+.02).toFixed(2)).length}});
let r=await lies();ok(r.k===2&&r.h===1&&r.n===4&&r.t===4,'drei gleiche und ein anderes Fenster: Koten zweimal, Höhe 1.35 einmal, Nummer und Grösse an allen vier '+JSON.stringify(r));
const links=await ev(()=>{const x=e=>e.getBoundingClientRect().left;return x(document.querySelector('#svg [data-d50="fkote"]'))<x([...document.querySelectorAll('#svg [data-d50="fnr"]')].sort((a,b)=>x(a)-x(b))[1])});ok(links,'Masse stehen am ersten Fenster von links');
const blatt=await ev(()=>{const C=CAD,S=C.newSheet('A1');S.vps=[{id:'v1',v:'a:sued',sc:50,x:250,y:250}];const n=(C.paperSvg(S,true).match(/data-d50="fkote"/g)||[]).length;return n});ok(blatt===2,'Planblatt und Druck gleich ('+blatt+')');
// von Hand: Rechtsklick auf das zweite Fenster
const ort=()=>ev(()=>{const x=[...document.querySelectorAll('#svg [data-d50="fnr"]')].map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left)[1];return[x.left+x.width/2+14,x.top-14]});
await ev(()=>{__cad.setView('ansicht');CAD.renderPlan()});await p.waitForTimeout(200);let q=await ort();await p.mouse.click(...q,{button:'right'});await p.waitForTimeout(250);
await p.locator('#kxMenu').getByText('Masse auch an diesem Fenster',{exact:true}).click();await p.waitForTimeout(300);r=await lies();ok(r.k===3&&r.h===2,'Rechtsklick: Masse auch am zweiten Fenster '+JSON.stringify(r));
await p.mouse.click(...await ort(),{button:'right'});await p.waitForTimeout(250);await p.locator('#kxMenu').getByText('Masse hier weglassen (wie Nachbarfenster)',{exact:true}).click();await p.waitForTimeout(300);r=await lies();ok(r.k===2&&r.h===1,'und wieder weg');
// Brüstung geändert: eigenes Mass von selbst
await ev(()=>{CAD.findAny('FX1').sill=.6;CAD.commit()});await p.waitForTimeout(200);r=await lies();ok(r.k===3,'andere Brüstung: eigene Masse von selbst');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
