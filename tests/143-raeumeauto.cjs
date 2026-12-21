// Räume entstehen von selbst aus frei gezeichneten Wänden (Christian 21.12.2026: «Wieso werden die Räume nicht mehr angezeigt? … keine Flächen und im Schnitt … keine Decke»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const r=await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[9,0],[9,6],[0,5]];/* schräg */for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}
 const a=C.M.rooms.filter(r=>r.lv===lv).length;C.addWall(lv,[4,-.2],[4,6.2],'IW15');C.commit();
 const rs=C.M.rooms.filter(r=>r.lv===lv).map(r=>Math.abs(C.polyArea(r.poly)));C.undo();const u=C.M.rooms.filter(r=>r.lv===lv).length;return {a,rs,u}});
chk(r.a===1,'geschlossene schräge Wände ergeben einen Raum ('+r.a+')');
chk(r.rs.length===2&&r.rs.every(x=>x>15),'Innenwand teilt in zwei Räume ('+r.rs.map(x=>x.toFixed(1))+')');
chk(r.u===1,'Ctrl+Z: wieder ein Raum');
console.log('errs',errs);if(!ok)process.exitCode=1;await zu()})();
