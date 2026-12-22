// Test 182 (mod:fang, Christian 22.12.2026): Winkel beim Wandzeichnen wird zur Wand gemessen, an der die neue Wand beginnt (90° statt 348.1°)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const a=-0.2;
await p.evaluate(a=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;const R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[9,0],[9,7],[0,7]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();const c=R([4,2]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=60;C.renderPlan()},a);
const S=await p.evaluate(a=>{const C=window.CAD,R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];return [C.W2S(R([4,0])),C.W2S(R([4,3])),C.W2S(R([7,3]))]},a);
const b=await p.locator('#svg').boundingBox();
await p.click('#rb .rbp.on .rbb:has-text("Wand")');await p.waitForTimeout(200);
await p.mouse.click(b.x+S[0][0],b.y+S[0][1]);await p.mouse.move(b.x+S[1][0]+3,b.y+S[1][1]+2,{steps:4});await p.waitForTimeout(250);
const w1=await p.evaluate(()=>{const t=document.querySelector('#svg [data-winkel]');const g=document.querySelector('#svg [data-winkelbezug]');return t?{w:+t.dataset.winkel,txt:t.textContent,bez:g&&g.dataset.winkelbezug}:null});
chk(w1&&w1.bez==='wand'&&Math.abs(w1.w-90)<3,'Winkel zur schrägen Aussenwand: '+JSON.stringify(w1));
await p.mouse.click(b.x+S[1][0],b.y+S[1][1]);await p.mouse.move(b.x+S[2][0],b.y+S[2][1]+1,{steps:4});await p.waitForTimeout(250);
const w2=await p.evaluate(()=>{const t=document.querySelector('#svg [data-winkel]');return t?+t.dataset.winkel:null});
chk(w2!=null&&Math.abs(w2-90)<3,'zweite Strecke: Winkel zur vorigen Strecke ('+w2+'°)');
await p.screenshot({path:'/tmp/winkelbezug.png'});await p.keyboard.press('Escape');
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
