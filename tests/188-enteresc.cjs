// Test 188 (mod:enteresc, Christian 22.12.2026): Enter beendet den Wandzug, Werkzeug bleibt; Esc einmal beendet den Zug, zweimal verlässt es; Enter holt es zurück.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const st=()=>p.evaluate(()=>({t:CAD.tool,n:CAD.drawPts.length,w:CAD.M.walls.length}));
await p.evaluate(()=>{const C=CAD;C.setModel(C.blank());C.commit();C.pv.cx=5;C.pv.cy=5;C.pv.s=40;C.renderPlan()});
const S=async q=>p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const k=async q=>{const [x,y]=await S(q);await p.mouse.move(x-2,y-2);await p.mouse.move(x,y);await p.mouse.click(x,y);await p.waitForTimeout(80)};
await p.evaluate(()=>CAD.setTool('wall'));await k([1,1]);await k([4,1]);await k([4,3]);const w0=(await st()).w;
await p.keyboard.press('Enter');await p.waitForTimeout(100);let s=await st();chk(s.t==='wall'&&s.n===0,'Enter: Zug beendet, Wand-Werkzeug bleibt');
await k([6,1]);await k([8,1]);s=await st();chk(s.w===w0+1&&s.n===2,'nächster Klick beginnt neue Wand (nicht an der alten Kette)');
await p.keyboard.press('Escape');await p.waitForTimeout(100);s=await st();chk(s.t==='wall'&&s.n===0,'Esc einmal: Zug beendet, Werkzeug bleibt');
await p.keyboard.press('Escape');await p.waitForTimeout(100);s=await st();chk(s.t==='sel','Esc zweimal: Werkzeug verlassen');
await p.keyboard.press('Enter');await p.waitForTimeout(100);s=await st();chk(s.t==='wall','Enter ohne Werkzeug: Wand wieder');
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
