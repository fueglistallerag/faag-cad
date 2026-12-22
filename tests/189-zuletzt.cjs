// Test 189 (mod:zuletzt, Christian 22.12.2026): aus BAUZENTRO dort öffnen, wo zuletzt gearbeitet wurde; leeres Projekt in der Situation.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
await p.addInitScript(()=>{window.BZ_SERVER={projekt:{id:'t189',name:'Muster',nummer:'999'},benutzer:{name:'Test',kuerzel:'TT'}}});
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:30000});await p.waitForTimeout(1500);
await p.evaluate(()=>{const C=CAD;const lv=C.M.levels[0].id;C.addWall(lv,[0,0],[8,0],'AW36');C.addWall(lv,[8,0],[8,6],'AW36');C.addWall(lv,[8,6],[0,6],'AW36');C.addWall(lv,[0,6],[0,0],'AW36');C.commit();C.M.ans='ost';window.__cad.setView('ansicht');C.pv.s=77;C.renderPlan()});
await p.waitForTimeout(2200);const k=await p.evaluate(()=>localStorage.getItem('bzcad-sicht:t189'));chk(k&&/"vm":"ansicht"/.test(k),'Ansicht gemerkt');
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:30000});await p.waitForTimeout(2500);
const r=await p.evaluate(()=>({vm:CAD.viewMode,ans:CAD.M.ans,w:CAD.M.walls.length}));chk(r.vm==='ansicht'&&r.ans==='ost','nach Neuladen wieder Fassade Ost ('+JSON.stringify(r)+')');
await p.evaluate(()=>{window.__cad.setView('plan')});await p.waitForTimeout(2000);await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:30000});await p.waitForTimeout(2500);
chk(await p.evaluate(()=>CAD.viewMode)==='plan','Grundriss gemerkt, nicht 3D');
await p.evaluate(()=>localStorage.removeItem('bzcad-sicht:t189'));await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:30000});await p.waitForTimeout(2500);
chk(await p.evaluate(()=>CAD.viewMode)!=='d3','ohne gemerkte Ansicht nicht im 3D');
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
