// Test 186 (mod:pfeil, Christian 22.12.2026): Pfeiltasten schieben sofort; WC an schräger Wand bleibt an der Wand (1 cm, Shift 10 cm)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const a=0.35;
const r0w=await p.evaluate(a=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;const R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[4,0],[4,3],[0,3]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();
 const c=R([2.6,1.5]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=140;C.renderPlan();return R([3.6,1.5])},a);
/* WC mit der Palette an die schräge Ostwand setzen (rastet an der Wand ein) */
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(200);
await p.locator('#topt [data-zsym="wc"]').click();const xy=await p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},r0w);
await p.mouse.move(xy[0]-3,xy[1]-3);await p.mouse.move(xy[0],xy[1]);await p.mouse.click(xy[0],xy[1]);await p.waitForTimeout(150);await p.keyboard.press('Escape');await p.waitForTimeout(100);
const r0=await p.evaluate(()=>{const C=window.CAD;const s=C.M.symb.filter(x=>x.s==='wc').slice(-1)[0];if(!s)return{};C.setTool&&C.setTool('sel');C.sel=s.id;C.renderPlan();const F=C.bad3.wandVon(s);return{id:s.id,p:s.p.slice(),u:F&&F.u}});
chk(!!r0.u,'WC hängt an der schrägen Wand');
await p.mouse.move(5,300);
const t0=Date.now();await p.keyboard.press('ArrowUp');const p1=await p.evaluate(id=>CAD.findAny(id).p.slice(),r0.id);const dt=Date.now()-t0;
const d1=Math.hypot(p1[0]-r0.p[0],p1[1]-r0.p[1]);
chk(d1>.009&&d1<.011,'ein Druck = 1 cm, sofort ('+dt+' ms, '+d1.toFixed(4)+' m)');
const along=((p1[0]-r0.p[0])*r0.u[0]+(p1[1]-r0.p[1])*r0.u[1]);chk(Math.abs(Math.abs(along)-d1)<1e-6,'Bewegung entlang der Wand (quer 0)');
for(let i=0;i<5;i++)await p.keyboard.press('ArrowUp');await p.keyboard.press('Shift+ArrowUp');
await p.waitForTimeout(600);const p2=await p.evaluate(id=>CAD.findAny(id).p.slice(),r0.id);const d2=Math.hypot(p2[0]-r0.p[0],p2[1]-r0.p[1]);
chk(Math.abs(d2-.16)<.002,'6 × 1 cm + Shift 10 cm = 16 cm ('+d2.toFixed(3)+')');
const F2=await p.evaluate(id=>{const s=CAD.findAny(id),F=CAD.bad3.wandVon(s);return !!F},r0.id);chk(F2,'nach dem Speichern weiter an der Wand');
await p.keyboard.press('ArrowLeft');await p.waitForTimeout(100);const p3=await p.evaluate(id=>CAD.findAny(id).p.slice(),r0.id);
chk(Math.hypot(p3[0]-p2[0],p3[1]-p2[1])<1e-9,'Pfeil quer zur Wand: bleibt an der Wand');
await p.keyboard.press('Control+z');await p.waitForTimeout(300);const p4=await p.evaluate(id=>CAD.findAny(id)&&CAD.findAny(id).p.slice(),r0.id);
chk(p4&&Math.hypot(p4[0]-r0.p[0],p4[1]-r0.p[1])<.002,'Ctrl+Z nimmt die Pfeil-Folge in einem Schritt zurück');
await p.screenshot({path:'/tmp/pfeil.png'});
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
