// Test 257 (mod/trennung, mod/unterbau): Sockel-Versatz (Christian 25.12.2026, Ausdruck 1:50 Schnitt B: «Versatz Wand, Deckenstirn, Dämmung beim XPS»).
// Steht die Aussenwand EG einige cm hinter/vor der Wand UG, meldet die Prüfung es; «Bündig stellen» rückt die EG-Wand mit der OG-Wand darüber
// auf die Flucht der UG-Wand. Schmale Streifen (Wand oben wenige cm vor der Kellerwand) gelten nie als «Teil ohne Keller» (keine Bodenplatte).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const chk=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Deckenstirn und Dämmung springen/.test(c[1])).map(c=>[c[1],c[2]]));
try{
await W(800);
// UG unter dem ganzen Beispielhaus, Westwand 3.7 cm weiter aussen (dx<0) bzw. innen (dx>0)
const bau=dx=>ev(dx=>{const C=CAD,M=C.M;M.walls=M.walls.filter(w=>w.lv!=='UG');if(!M.levels.some(l=>l.id==='UG'))M.levels.unshift({id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});
 const P=[[dx,0],[10,0],[10,8],[dx,8]];for(let i=0;i<4;i++)M.walls.push({id:'WU'+i,lv:'UG',a:P[i].slice(),b:P[(i+1)%4].slice(),type:'AW36'});
 for(const w of M.walls)if(w.lv!=='UG'){for(const k of ['a','b'])if(Math.abs(w[k][0])<.06)w[k]=[0,w[k][1]]}C.commit()},dx);
await bau(-.037);await W(600);
let K=await chk();
ok(K.length===1&&/Erdgeschoss: Aussenwand steht 3,7 cm hinter der Wand im Untergeschoss/.test(K[0][0])&&/am Sockel/.test(K[0][0]),'Meldung EG 3,7 cm hinter UG '+JSON.stringify(K));
ok((await ev(()=>CAD.unterbau.grund(1).length))===0,'kein Teil ohne Keller');
// Beheben über die Prüfung (wie der Knopf)
const fx=await ev(id=>{const f=(CAD.hgFix||[]).find(x=>x[0].test('Erdgeschoss: Aussenwand steht 3,7 cm hinter der Wand im Untergeschoss – Wand, Deckenstirn und Dämmung springen am Sockel.'));if(!f)return null;const t=f[2]([ 'w','',id]);CAD.commit();return[f[1],t]},K[0]&&K[0][1]);
ok(fx&&fx[0]==='Bündig stellen'&&/mit 1 Wand darüber um 3,7 cm nach aussen/.test(fx[1]),'«Bündig stellen» '+JSON.stringify(fx));
const G=await ev(()=>{const M=CAD.M,w=id=>M.walls.find(x=>x.id===id);return{eg:w('W4').a[0],og:w('W12').a[0],n:w('W1').a[0],s:w('W3').b[0]}});
ok(Math.abs(G.eg+.037)<1e-6&&Math.abs(G.og+.037)<1e-6&&Math.abs(G.n+.037)<1e-6&&Math.abs(G.s+.037)<1e-6,'EG- und OG-Westwand bündig, anschliessende Wände mitgezogen '+JSON.stringify(G));
ok((await chk()).length===0,'keine Meldung mehr');
// Schnitt: Aussenkante Dämmung EG = UG
await ev(()=>{const C=CAD,M=C.M;if(!M.secs||!M.secs.length)M.secs=[{id:'A',name:'Schnitt A',a:[-2,2],b:[12,2]}];else{M.secs[0].a=[-2,2];M.secs[0].b=[12,2]}C.commit()});
await p.click('#pbtree >> text=Schnitt A');await W(1200);await ev(()=>CAD.setScale(50));await W(600);
const S=await ev(()=>{const D=CAD.elevData(),d=D.cuts.filter(c=>!c.poly&&c.mat==='daemm'&&c.z1-c.z0>.5&&c.u1<3);const ug=d.filter(c=>c.z0<-1),eg=d.filter(c=>c.z1>.5);return{ug:ug.map(c=>c.u0),eg:eg.map(c=>c.u0)}});
ok(S.ug.length&&S.eg.length&&Math.abs(Math.min(...S.ug)-Math.min(...S.eg))<.003,'Schnitt: Dämmung EG und UG in einer Flucht '+JSON.stringify(S));
await p.screenshot({path:'/tmp/257-sockel.png'});
// Umgekehrt: Kellerwand 3.7 cm innen → schmaler Streifen ist kein Teil ohne Keller
await bau(.037);await W(600);
K=await chk();ok(K.length>=1&&K.some(k=>/steht 3,7 cm vor der Wand im Untergeschoss/.test(k[0])),'Meldung EG 3,7 cm vor UG '+JSON.stringify(K));
ok((await ev(()=>CAD.unterbau.grund(1).length))===0,'Streifen 3.7 cm: keine Bodenplatte «ohne Keller»');
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
