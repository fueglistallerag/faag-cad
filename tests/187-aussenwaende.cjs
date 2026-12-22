// Test 187 (mod:symbole3, Christian 22.12.2026, 911): «Geschoss darüber – Aussenwände übernehmen» nimmt die Wände am Hausumriss,
// auch eine schräge Aussenwand anderen Typs, und nicht eine gedämmte Innenwand (Garage).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const r=await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[12,0],[12,9],[3,9]];/* schräge Westwand von [3,9] nach [0,0] */
 C.addWall(lv,P[0],P[1],'AW36');C.addWall(lv,P[1],P[2],'AW36');C.addWall(lv,P[2],P[3],'AW36');C.addWall(lv,P[3],P[0],'IW20');/* schräg, Typ ohne AW */
 C.addWall(lv,[8,0],[8,9],'AW36');/* gedämmte Wand zur Garage innen */C.addWall(lv,[4,0],[4,4],'IW15');C.commit();
 const ids=C.M.walls.filter(w=>w.lv===lv).map(w=>w.id);const A=C.aussenWaende(lv).map(w=>w.id);
 return{schraeg:A.includes(ids[3]),garage:A.includes(ids[4]),iw:A.includes(ids[5]),n:A.length}});
chk(r.schraeg,'schräge Wand (IW20) am Umriss = Aussenwand');chk(!r.garage,'gedämmte Innenwand zur Garage ist keine Aussenwand');chk(!r.iw,'Innenwand nicht');chk(r.n===4,'4 Aussenwände ('+r.n+')');
// über die Oberfläche: + Geschoss darüber → Nur Aussenwände
await p.keyboard.press('Escape');const b=p.locator('#pbtree').getByText('+ Geschoss darüber').first();await b.click();await p.waitForTimeout(300);
const ok2=await p.locator('#bdlvok').count();if(ok2){await p.click('#bdlvok')}await p.waitForTimeout(400);
const q=await p.evaluate(()=>{const C=window.CAD,L=C.M.levels;const top=L[L.length-1];const ws=C.M.walls.filter(w=>w.lv===top.id);return{n:ws.length,schraeg:ws.some(w=>Math.hypot(w.a[0]-3,w.a[1]-9)<.01&&Math.hypot(w.b[0],w.b[1])<.01),garage:ws.some(w=>Math.abs(w.a[0]-8)<.01&&Math.abs(w.b[0]-8)<.01),cur:C.M.cur===top.id}});
chk(q.cur&&q.n===4,'neues Geschoss mit 4 Wänden ('+q.n+')');chk(q.schraeg,'schräge Wand mit übernommen');chk(!q.garage,'Garagenwand nicht übernommen');
await p.evaluate(()=>{const C=window.CAD;C.pv.cx=6;C.pv.cy=4.5;C.pv.s=55;C.renderPlan()});await p.screenshot({path:'/tmp/aw187.png'});
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
