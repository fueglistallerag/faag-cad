// mod:raumeinheit – Raum als Einheit (Christian 22.12.2026): Seitenwand verschoben → Dusche/Lavabo rücken mit (Abstand bleibt, an ihrer Wand),
// passt es nicht mehr, kommt eine Meldung; von Hand verschoben → neu gemerkt.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[4,0],[4,3],[0,3]];for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}
 C.addWall(lv,[2.5,0],[2.5,3],'IW15');C.commit();
 const f=C.SYMB,add=(s,q,id)=>{const pl=f.symPlace(q,{s,rot:0});C.M.symb.push({id,lv,s,p:pl.p,rot:pl.rot})};
 add('wc',[1.3,0.25],'ZWC');add('lavabo',[2.0,0.25],'ZLA');add('dusche',[0.5,0.5],'ZDU');
 C.commit();C.scale=50;C.pv.cx=2;C.pv.cy=1.5;C.pv.s=150;C.renderPlan()});
await p.waitForTimeout(300);
const P=id=>p.evaluate(id=>CAD.M.symb.find(s=>s.id===id).p.slice(),id);
const ans=()=>p.evaluate(()=>(document.querySelector('#ans .txt')||{}).textContent||'');
const du0=await P('ZDU'),la0=await P('ZLA'),wc0=await P('ZWC');
// Westwand 30 cm nach innen: Dusche geht mit (der Wand entlang, an der sie hängt), WC bleibt
await p.evaluate(()=>{const C=CAD;const w=C.M.walls.find(w=>Math.abs(w.a[0])<1e-6&&Math.abs(w.b[0])<1e-6);C.schieben6.verschieben([w.id],[0.3,0],false);C.commit()});await p.waitForTimeout(300);
let du=await P('ZDU'),wc=await P('ZWC');
ok(Math.abs(du[0]-du0[0]-.3)<1e-6&&Math.abs(du[1]-du0[1])<.005,'Westwand +30 cm: Dusche rückt mit '+JSON.stringify([du0,du]));
ok(Math.abs(wc[0]-wc0[0])<1e-9,'WC ohne Seitenwand bleibt');
ok(/Dusche stösst jetzt an WC/.test(await ans()),'Meldung: zu eng '+(await ans()).slice(0,90));
// Innenwand 40 cm nach links: Lavabo rückt mit
await p.evaluate(()=>{const C=CAD;const w=C.M.walls.find(w=>w.type==='IW15');C.schieben6.verschieben([w.id],[-0.4,0],false);C.commit()});await p.waitForTimeout(300);
let la=await P('ZLA');ok(Math.abs(la[0]-la0[0]+.4)<1e-6,'Trennwand −40 cm: Lavabo rückt mit '+JSON.stringify([la0,la]));
const chk=await p.evaluate(()=>(CAD.checks(),CAD.CHK||[]).map(c=>c[0]+':'+c[1]));
ok(!chk.some(c=>/steht in der Wand/.test(c)),'kein Element steht in einer Wand '+chk.filter(c=>/Wand/.test(c)).join(' | '));
// von Hand weg von der Wand: neu gemerkt, Wand danach zurück → bleibt, wo es ist
await p.evaluate(()=>{const s=CAD.M.symb.find(s=>s.id==='ZLA');s.p=[s.p[0]-.5,s.p[1]];CAD.commit()});await p.waitForTimeout(200);
const la1=await P('ZLA');
await p.evaluate(()=>{const C=CAD;const w=C.M.walls.find(w=>w.type==='IW15');C.schieben6.verschieben([w.id],[0.4,0],false);C.commit()});await p.waitForTimeout(300);
la=await P('ZLA');ok(Math.abs(la[0]-la1[0])<1e-9,'von Hand 50 cm weg: Trennwand zurück → Lavabo bleibt '+JSON.stringify([la1,la]));
// Wand in die Dusche geschoben (Dusche kann nicht ausweichen, weil die andere Seite an der Wand hängt): Meldung, Prüfung zeigt es
await p.evaluate(()=>{const C=CAD;C.M.walls.push({id:'WX',lv:C.M.levels[0].id,a:[1.0,0.18],b:[1.0,1.5],type:'IW15'});C.commit()});await p.waitForTimeout(300);
const chk2=await p.evaluate(()=>(CAD.checks(),CAD.CHK||[]).map(c=>c[0]+':'+c[1]+':'+(c[2]||'')));
ok(chk2.some(c=>/^f:Dusche steht in der Wand WX/.test(c)||/^f:Dusche steht in der Wand/.test(c)),'Prüfung: Dusche steht in der Wand '+chk2.filter(c=>/Dusche/.test(c)).join(' | '));
await p.screenshot({path:'/tmp/cadtest-198.png'});
}catch(e){console.log('FEHLER Ausnahme '+e.message);process.exitCode=1}
console.log('errs',JSON.stringify(errs));await zu()})();
