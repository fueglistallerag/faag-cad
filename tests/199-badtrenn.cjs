// mod:badtrenn – Bad-Trennwand per Rechtsklick (Christian 22.12.2026): Vorwand beidseitig / zwei Gipsständerwände
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const bau=()=>p.evaluate(()=>{const C=window.CAD;C.select(null);C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[5,0],[5,3],[0,3]];for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}
 C.addWall(lv,[2.5,0],[2.5,3],'IW15');C.commit();
 const f=C.SYMB,add=(s,q,id,rot)=>{const pl=f.symPlace(q,{s,rot});C.M.symb.push({id,lv,s,p:pl.p,rot:pl.rot})};
 add('wc',[2.3,1.5],'ZW1',90);add('wc',[2.7,1.5],'ZW2',270);
 C.commit();C.scale=50;C.pv.cx=2.5;C.pv.cy=1.5;C.pv.s=150;C.renderPlan();
 return C.M.walls.find(w=>Math.abs(w.a[0]-2.5)<1e-6).id});
// Rechtsklick-Menü zeigt beide Einträge
let wid=await bau();await p.waitForTimeout(300);
const pt=await p.evaluate(()=>{const s=CAD.W2S([2.5,0.4]);const r=document.querySelector('#svg').getBoundingClientRect();return[r.left+s[0],r.top+s[1]]});
await p.mouse.click(pt[0],pt[1],{button:'right'});await p.waitForTimeout(300);
const menu=await p.evaluate(()=>document.body.innerText.split('\n').map(t=>t.trim()).filter(t=>/^Bad-Trennwand/.test(t)));
ok(menu.some(t=>/Vorwand beidseitig/.test(t))&&menu.some(t=>/zwei Gipsständerwände/.test(t)),'Rechtsklick: Bad-Trennwand '+JSON.stringify([...new Set(menu)]).slice(0,160));
await p.screenshot({path:'/tmp/cadtest-199a.png'});
await p.click('#kxMenu >> text=Bad-Trennwand: Vorwand beidseitig');await p.waitForTimeout(400);
let r=await p.evaluate(()=>{const C=CAD;return{vw:C.M.walls.filter(w=>w.vw).map(w=>w.vw.s),wc:C.M.symb.map(s=>[s.id,s.vw||null])}});
ok(r.vw.length===2&&r.vw.includes(1)&&r.vw.includes(-1),'Vorwand auf beiden Seiten '+JSON.stringify(r));
ok(r.wc.every(x=>x[1]),'beide WC hängen an ihrer Vorwand');
await p.screenshot({path:'/tmp/cadtest-199b.png'});
// Zwei Gipsständerwände: massive 15er Wand → 2×12.5 + 5 cm = 30 cm, wächst je 7.5 cm, WC rücken mit, Hinweis tragend
wid=await bau();await p.waitForTimeout(200);
const w0=await p.evaluate(()=>CAD.M.symb.map(s=>s.p[0]));const T=await p.evaluate(id=>{const I=CAD.info(CAD.M.walls.find(x=>x.id===id));return Math.max(...I.d)-Math.min(...I.d)},wid);const gr=(.30-T)/2;
r=await p.evaluate(id=>{const C=CAD;const w=C.M.walls.find(x=>x.id===id);C.badtrenn.zweiStaender(w);
 const g=C.M.walls.filter(x=>x.type==='GS12');return{ids:g.map(x=>x.id),n:g.length,x:g.map(x=>x.a[0]).sort(),alt:!!C.M.walls.find(x=>x.id===id),wc:C.M.symb.map(s=>s.p[0]),ans:(document.querySelector('#ans .txt')||{}).textContent||''}},wid);
ok(r.n===2&&!r.alt&&r.ids[0]!==r.ids[1],'alte Wand ersetzt durch zwei GSW 12.5');
ok(Math.abs(r.x[0]-(2.5-.15+.0625))<1e-4&&Math.abs(r.x[1]-(2.5+.15-.0625))<1e-4,'Lage: Trennwand 30 cm, Mitte bleibt '+JSON.stringify(r.x));
ok(Math.abs(r.wc[0]-(w0[0]-gr))<1e-4&&Math.abs(r.wc[1]-(w0[1]+gr))<1e-4,'WC rücken je '+(gr*100).toFixed(2)+' cm mit '+JSON.stringify([w0,r.wc]));
ok(/tragend/.test(r.ans)&&/Bauingenieur/.test(r.ans),'Hinweis tragend: '+r.ans.slice(0,160));
await p.evaluate(()=>CAD.renderPlan());await p.screenshot({path:'/tmp/cadtest-199c.png'});
const chk=await p.evaluate(()=>(CAD.checks(),CAD.CHK||[]).map(c=>c[0]+':'+c[1]).filter(c=>/^f:/.test(c)));
ok(!chk.some(c=>/steht in der Wand/.test(c)),'kein Apparat in der Wand '+chk.join(' | ').slice(0,200));
}catch(e){console.log('FEHLER Ausnahme '+e.message);process.exitCode=1}
console.log('errs',JSON.stringify(errs));await zu()})();
