// Test 181 (mod:stummel, Christian 22.12.2026): Innenwand, die über eine Aussenwand hinaus gezogen wird, endet an der Aussenwand
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const r=await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[9,0],[10,7],[0,6]];for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();
 C.addWall(lv,[4,3],[4,-0.8],'IW15');C.commit();const w=C.M.walls[C.M.walls.length-1];const r1=[w.a.slice(),w.b.slice()];
 C.addWall(lv,[2,3],[2,-4],'IW15');C.commit();const w2=C.M.walls[C.M.walls.length-1];
 C.addWall(lv,[6,3],[6,0],'IW15');C.commit();const w3=C.M.walls[C.M.walls.length-1];
 return {r1,b2:w2.b,b3:w3.b,rooms:C.M.rooms.length}});
chk(Math.abs(r.r1[1][1])<1e-6&&Math.abs(r.r1[1][0]-4)<1e-6,'Wand über die Aussenwand hinaus endet auf der Achse der Aussenwand ('+r.r1[1]+')');
chk(Math.abs(r.b2[1]+4)<1e-6,'lange Wand nach aussen (4 m) bleibt ('+r.b2+')');
chk(Math.abs(r.b3[1])<1e-6,'Wand bis an die Aussenwand bleibt ('+r.b3+')');
await p.screenshot({path:'/tmp/stummel.png'});
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
