// Test 192 (mod:wandfix, Christian 22.12.2026): Treppe an schräger Wand von 1.00 auf 1.20 m verbreitern – Wandseite bleibt fix, Breite geht in den Raum
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};
await p.evaluate(()=>{const C=window.CAD,a=-.21;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;const R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];window.R=R;
 const P=[[0,0],[7,0],[7,9],[0,9]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();
 const w=C.M.walls[3],I=C.infC.get(w.id)||C.info(w);const inn=Math.max(...I.d.map(Math.abs));// Westwand, Innenfläche
 const st={id:C.nid('S'),lv,a:R([inn+.02+.5,2]),dir:C.M.walls[1].b.map((v,i)=>v-C.M.walls[1].a[i]).map((v,_,q)=>v/Math.hypot(...q)),w:1,g:.28};C.M.stairs.push(st);C.commit();window.S=st.id;
 const c=R([2.5,4]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=75;C.select(st.id);C.renderPlan()});
const gap=()=>p.evaluate(()=>{const s=CAD.findAny(S),O=CAD.STX.shape(s).outline,m=[O.reduce((a,q)=>a+q[0],0)/O.length,O.reduce((a,q)=>a+q[1],0)/O.length];return{w:s.w,a:s.a,g:Object.fromEntries(CAD.wandfix.abst(O,s.lv,m).map(x=>[CAD.M.walls.indexOf(x.w),+x.g.toFixed(4)]))}});
const breite=async v=>{const i=p.locator('#props [data-k="sw"]');await i.fill(String(v));await i.press('Tab');await p.waitForTimeout(200)};
const g0=await gap();chk(Math.abs(g0.g[3]-.02)<.002,'Treppe steht mit 2 cm Fuge an der Westwand '+JSON.stringify(g0.g));
await breite(120);let g=await gap();chk(g.w===1.2&&Math.abs(g.g[3]-g0.g[3])<.0005,'1.20 m breit, Wandseite unverändert '+JSON.stringify(g));
await p.screenshot({path:'/tmp/wandfix1.png'});
await breite(90);g=await gap();chk(g.w===.9&&Math.abs(g.g[3]-g0.g[3])<.0005,'schmaler: Wandseite unverändert');
// zweite Wand mit 1.10 m Licht: 1.20 passt nicht
await p.evaluate(()=>{const C=CAD,s=C.findAny(S),I=C.infC.get(C.M.walls[3].id),inn=Math.max(...I.d.map(Math.abs));C.addWall(s.lv,R([inn+1.10+.075,1]),R([inn+1.10+.075,8]),Object.keys(C.WT).find(k=>/^IW15/.test(k))||C.M.walls[0].type);C.commit();C.select(S)});
await breite(120);g=await gap();const t=await p.evaluate(()=>document.body.innerText.match(/Kein Platz[^\n]*/)?.[0]||'');const soll=await p.evaluate(()=>{const C=CAD,I=C.infC.get(C.M.walls[3].id),J=C.infC.get(C.M.walls[4].id);return Math.abs((J.a[0]-I.a[0])*I.n[0]+(J.a[1]-I.a[1])*I.n[1])-Math.max(...I.d.map(Math.abs))-Math.max(...J.d.map(Math.abs))-.04});const nenn=+(t.match(/höchstens ([\d,]+)/)||[0,'0'])[1].replace(',','.')/100;chk(Math.abs(nenn-soll)<.002,'grösste Breite stimmt mit dem Lichtmass − 2 × 2 cm: '+nenn+' / '+soll.toFixed(4));chk(g.w===.9&&/höchstens/.test(t),'zwischen zwei Wänden: Meldung, Breite bleibt ('+t+')');
await p.screenshot({path:'/tmp/wandfix2.png'});
await p.keyboard.press('Control+z');
// Podest L zwischen zwei Wänden, zweiter Lauf quert die Gegenwand (Christian 26.12.2026: 116 springt auf 120 zurück)
for(const f of ['L','v4','U','v2'])for(const dr of ['l','r']){await p.evaluate(([f,dr])=>{const C=CAD,s=C.findAny(S);s.w=1.0;s.fx={form:f,dr};C.commit();C.select(S)},[f,dr]);const v=await gap();await breite(96);const n=await gap();
 chk(n.w===.96,`${f} ${dr}: 96 cm eingetippt, bleibt 96 (${n.w})`);if(f==='L')chk(v.g[3]<-.005&&Math.abs(n.g[3]-.02)<.001||Math.abs(n.g[3]-v.g[3])<.0015||Math.abs(n.g[4]-v.g[4])<.0015,`${f} ${dr}: eine Wandseite bleibt `+JSON.stringify([v.g,n.g]))}
await p.evaluate(()=>{const s=CAD.findAny(S);delete s.fx;CAD.commit()});
// Apparat: Dusche in der Ecke verbreitern → bleibt an beiden Wänden
const d=await p.evaluate(()=>{const C=CAD,lv=C.M.levels[0].id,I=C.infC.get(C.M.walls[0].id),inn=Math.max(...I.d.map(Math.abs)),X=7-inn,a=-.21*180/Math.PI;const e={id:C.nid('ZS'),lv,s:'dusche',p:R([X-.45,inn+.45]),rot:180+a,mir:false,w:.9,d:.9};C.M.symb.push(e);C.commit();
 const m=()=>C.wandfix.abst(C.SYMB.geoS(e).box,lv,e.p).map(x=>[C.M.walls.indexOf(x.w),+x.g.toFixed(4)]).filter(x=>x[0]<2);const v=m();C.symbole2.setGr(e,1.2,1);return{v,n:m(),w:e.w,d:e.d}});
chk(d.w===1.2&&d.d===1&&JSON.stringify(d.v)===JSON.stringify(d.n),'Dusche in der Ecke 90×90 → 120×100: beide Wandabstände gleich '+JSON.stringify(d));
console.log('errs',errs);if(errs.length)process.exitCode=1;await zu()})();
