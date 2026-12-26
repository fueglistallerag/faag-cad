// Loch in der Dämmung (Christian 26.12.2026 «Wieso das Loch?»): Innenwand mit Vorwänden stösst an die Aussenwand, dahinter ist kein Raum.
// 1. Die Prüfung meldet dort nicht «ausserhalb der Dämmhülle» (sonst schlug sie «Dämmung weglassen» vor und es entstand ein Loch).
// 2. Ein Stück ohne Dämmung zwischen gedämmten Stücken wird gemeldet, «Dämmung durchziehen» macht wieder eine Wand daraus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;M.levels.length=1;
 const lv=M.levels[0].id,Wd=(p,q,t,id)=>{const w={id:id||C.nid('W'),lv,a:p,b:q,type:t||'AW36'};M.walls.push(w);return w};
 Wd([0,0],[10,0]);Wd([10,0],[10,8]);Wd([10,8],[0,8]);Wd([0,8],[0,0],'AW36','WL');
 Wd([0,4],[6,4],'IB15','WI');Wd([0,4.15],[5,4.15],'IB15','V1');Wd([0,3.85],[5,3.85],'IB15','V2');
 M.rooms.push({id:'R1',lv,name:'Bad',poly:[[.2,.2],[9.8,.2],[9.8,3.775],[.2,3.775]]});
 M.rooms.push({id:'R2',lv,name:'WC',poly:[[.2,4.225],[9.8,4.225],[9.8,7.8],[.2,7.8]]});
 M.cur=lv;C.commit()});await W(800);
const m1=await ev(()=>{CAD.checks();return (CAD.CHK||[]).filter(c=>/ausserhalb der Dämmhülle|Loch in der Dämmung/.test(c[1])).map(c=>c[1])});
ok(!m1.length,'keine Meldung an der Innenwand mit Vorwänden '+JSON.stringify(m1));
// Zustand wie im 911 vom 26.12.: Aussenwand dort geteilt, Mittelstück ohne Dämmung
await ev(()=>{const C=CAD,M=C.M,w=M.walls.find(x=>x.id==='WL'),I=C.infC.get(w.id);const s=(8-4)-.25;C.splitWallAt(w,s+.5);const m=C.splitWallAt(w,s);
 const ly=C.WT.AW36.layers.filter(l=>l[0]!=='daemm').map(l=>l.slice());M.typen=M.typen||{};M.typen['AW36~test']={k:'AW36~test',cat:'wand',gr:'aussen',ly,kurz:'AW ohne',name:'ohne Dämmung',putz:[0,0]};
 if(C.typen)C.typen.sync();if(!C.WT['AW36~test'])C.WT['AW36~test']={name:'ohne Dämmung',kurz:'AW ohne',layers:ly,putz:[0,0],gr:'aussen',ty:1};m.type='AW36~test';C.commit()});await W(600);
const m2=await ev(()=>{CAD.checks();return (CAD.CHK||[]).filter(c=>/Loch in der Dämmung/.test(c[1])).map(c=>c[1])});
ok(m2.length===1,'Loch in der Dämmung gemeldet '+JSON.stringify(m2));
const r=await ev(()=>{const C=CAD,c=(C.CHK||[]).find(c=>/Loch in der Dämmung/.test(c[1]));if(!c)return null;const F=C.hgFix.find(f=>f[0].test(c[1]));const t=F&&F[2](c);C.commit();
 const ws=C.M.walls.filter(w=>Math.abs(w.a[0])<.01&&Math.abs(w.b[0])<.01);return{t,n:ws.length,ty:ws.map(w=>w.type),a:ws[0]&&ws[0].a,b:ws[0]&&ws[0].b}});
ok(r&&r.n===1&&r.ty[0]==='AW36'&&Math.abs(r.a[1]-8)<.01&&Math.abs(r.b[1])<.01,'«Dämmung durchziehen»: wieder eine Wand AW36 von 8 bis 0 '+JSON.stringify(r));
const m3=await ev(()=>{CAD.checks();return (CAD.CHK||[]).filter(c=>/Loch in der Dämmung|ausserhalb der Dämmhülle/.test(c[1])).length});ok(m3===0,'danach keine Meldung');
await p.screenshot({path:'/tmp/t349.png'});if(fehler.length)process.exitCode=1;
console.log('errs',JSON.stringify(errs));await zu()})();
