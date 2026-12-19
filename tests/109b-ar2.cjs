// Test 109b (mod:ar): Tempo im 3D, ausgelagert aus 109 (frischer Browser, GitHub-Absturz 19.12.2026).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
// 7. Tempo (Christian 19.12.2026 «brutal langsam»): 3D zeichnet im Leerlauf nicht mehr 60× pro Sekunde, beim Drehen sofort
{await ev(()=>{if(CAD.viewMode!=='d3'&&CAD.status)CAD.status.act&&0});const fr=()=>ev(()=>CAD.n3);
 await W(1200);const f0=await fr();await W(2000);const f1=await fr();ok(f1-f0<=4,'Leerlauf: höchstens 1 Bild je Sekunde ('+(f1-f0)+' in 2 s)');
 const cv=await p.locator('#three canvas').boundingBox();await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height/2);await p.keyboard.down('Alt');await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(cv.x+cv.width/2+i*10,cv.y+cv.height/2);await W(30)}await p.mouse.up();await p.keyboard.up('Alt');
 const f2=await fr();ok(f2-f1>=5,'beim Drehen wird gezeichnet ('+(f2-f1)+' Bilder)')}
const e2=errs.filter(e=>!/Failed to load resource/.test(e));console.log('errs',e2);await zu()})();
