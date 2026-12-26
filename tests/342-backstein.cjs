// Test 342 (mod:backstein, Christian 26.12.2026, Schnitte 911): kein loses Mauerwerk über Öffnungen («Backsteinecke unter Beton»,
// «Backstein über dem Beton») und keine Backsteinaufdoppelung («dann ist es einfach ein breiterer Backstein»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let f=0;const ok=(c,t)=>{console.log((c?'  ok ':'  FEHLER ')+t);if(!c)f++};const W=ms=>p.waitForTimeout(ms);const near=(a,b,e=1e-3)=>Math.abs(a-b)<e;
await p.evaluate(()=>{const C=CAD;C.setModel(C.emptyModel?C.emptyModel():Object.assign(JSON.parse(JSON.stringify(C.M)),{walls:[],open:[],rooms:[],stairs:[],roof:null,symb:[],dims:[]}));const M=C.M,lv=M.levels[0];for(const k of ['walls','open','rooms','stairs'])M.store[k].length=0;M.levels.length=1;C.buildView();M.cur=lv.id;lv.h=2.8;M.typen=M.typen||{};
 const T=(k,name,ly,putz,gr)=>M.typen[k]={k,cat:'wand',gr,kurz:'AW 41 BA',name,ly,putz};
 T('AW36~m75m175d160','Aussenwand Backstein 17.5 + WD 16 – aufgedoppelt 7.5',[['mauer',.075,'Backstein 7.5 (Aufdoppelung)'],['mauer',.175,'Backstein 17.5'],['daemm',.16,'Wärmedämmung']],[.015,.01],'aussen');
 T('IB15~m30m150','Innenwand – aufgedoppelt 3',[['mauer',.03,'Backstein 3 (Aufdoppelung)'],['mauer',.15,'Backstein 15']],[.015,.015],'innen');C.typen.sync();C.typen.apply();
 C.addWall(lv.id,[0,0],[10,0],'AW36~m75m175d160');C.addWall(lv.id,[10,0],[10,8],'AW36');C.addWall(lv.id,[10,8],[0,8],'AWZ');C.addWall(lv.id,[0,8],[0,0],'AW36');C.addWall(lv.id,[5,0],[5,8],'IB15');C.addWall(lv.id,[7.5,0],[7.5,8],'IB15~m30m150');C.commit();
 const w=M.walls;const O=(id,wi,t,x)=>M.store.open.push(Object.assign({id,wall:w[wi].id,t,sill:0,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',tpl:'frei',kind:'tuer'},x));
 O('F1',0,2.5,{kind:'fenster',w:1.2,h:1.3,sill:.9});O('T1',4,3,{w:.88,h:2.04});O('F2',1,3,{kind:'fenster',w:1.2,h:.6,sill:.6});O('T2',2,2.5,{w:1,h:2.1});C.buildView();C.commit()});await W(500);
const cut=(a,b)=>p.evaluate(([a,b])=>{CAD.M.sec={a,b};__cad.setView('schnitt');CAD.scale=50;return CAD.elevData().cuts.filter(c=>c.u0!==undefined&&!c.thin).map(c=>({m:c.mat,z0:c.z0,z1:c.z1,b:c.u1-c.u0}))},[a,b]);
const S=id=>p.evaluate(id=>CAD.sturzO(CAD.M.open.find(o=>o.id===id)),id);
const UKD=2.8-.12-.28;
let c=await cut([2.5,-2],[2.5,4]);ok(c.some(x=>x.m==='beton'&&near(x.z0,2.2)&&near(x.z1,UKD)&&near(x.b,.25))&&!c.some(x=>x.m==='mauer'&&x.z0>2.1&&x.z0<UKD-.01),'Fenster in aufgedoppelter Wand: Betonsturz über die ganzen 25 cm, keine Backsteinecke');
let s=await S('T1');c=await cut([4,3],[6,3]);ok(s.voll&&c.some(x=>x.m==='beton'&&near(x.z0,2.04)&&near(x.z1,UKD))&&!c.some(x=>x.m==='mauer'&&x.z0>1.9&&x.z0<UKD-.01),'Innentür: Beton bis unter die Decke, kein Backstein darüber');
s=await S('F2');c=await cut([12,3],[8,3]);ok(!s.voll&&near(s.z1-s.zt,.2)&&c.some(x=>x.m==='beton'&&near(x.z0,1.2)&&near(x.z1,1.4))&&c.some(x=>x.m==='mauer'&&near(x.z0,1.4)&&near(x.z1,UKD)),'tiefes Fenster: Sturz 20 cm, darüber ganze Steinlagen');
s=await S('T2');ok(s&&near(s.dicke,.15),'Zweischalig: Sturz nur in der tragenden Schale, Vormauerung bleibt eigene Schicht ('+(s&&s.dicke)+')');
// 3D: über der Tür kein Backstein
const d3=await p.evaluate(()=>{const C=CAD;__cad.setView('3d');const R={},w=C.M.walls[4].id;C.model3.traverse(m=>{if(!m.geometry||!m.userData.ids)return;const P=m.geometry.attributes.position,ids=m.userData.ids;for(let t=0;t<P.count/3;t++){if(ids[t]!==w)continue;let y0=1e9,y1=-1e9,q=0;for(let i=0;i<3;i++){const y=P.getY(t*3+i),z=P.getZ(t*3+i),x=P.getX(t*3+i);y0=Math.min(y0,y);y1=Math.max(y1,y);const s=Math.abs(z);if(s>2.55&&s<3.45)q++}if(q===3&&y0>2.03){const k=m.material.color?m.material.color.getHexString():'?';R[k]=(R[k]||0)+1}}});return R});
console.log('  3D über der Tür',JSON.stringify(d3));ok(d3.bfc1c3>0&&!d3.d8a48e,'3D: Beton über der Tür, kein Backstein');
// Einsteinmauerwerk: C.sturzTiefe begrenzt den Sturz auf das innere Auflager, gleich in Schnitt, 3D und Mengen
await p.evaluate(()=>{const C=CAD,w=C.M.walls[1].id;C.sturzTiefe=x=>x.id===w?.1:null;C.commit()});c=await cut([12,3],[8,3]);s=await S('F2');
ok(near(s.dicke,.1)&&c.some(x=>x.m==='beton'&&near(x.z0,1.2)&&near(x.b,.1))&&c.some(x=>x.m==='mauer'&&near(x.z0,1.2)&&near(x.z1,1.4)&&near(x.b,.075))&&c.some(x=>x.m==='mauer'&&near(x.z0,1.4)&&near(x.b,.175)),'Auflagertiefe 10 cm: Beton nur innen, davor Mauerwerk');
s=await S('T1');ok(near(s.dicke,.15),'andere Wände unverändert');await p.evaluate(()=>{delete CAD.sturzTiefe;CAD.commit()});
// Mengen
const m=await p.evaluate(()=>{const r=[];for(const f of CAD.HOOKS.mengenRows)f((b,t,l,q,e,ids)=>{if(/Betonsturz/.test(t))r.push([b,q,e,ids[0]])});return r});ok(m.length===4&&m.every(x=>x[0]==='211.5'&&x[2]==='m³')&&near(m.find(x=>x[3]==='T1')[1],.88*.36*.15,1e-6),'Mengen: Betonsturz in m³ je Öffnung');
// Eigenschaften
await p.evaluate(()=>{__cad.setView('plan');CAD.select('T1')});await W(300);ok(/Beton bis Decke, 36/.test(await p.evaluate(()=>(document.querySelector('#props [data-sturz]')||{}).textContent||'')),'Eigenschaften: «Beton bis Decke, 36 cm»');
await p.evaluate(()=>CAD.select('F2'));await W(300);ok(await p.evaluate(()=>!!document.querySelector('#props [data-bk="sturz"]')),'Eigenschaften: Sturzhöhe änderbar, wo Steinlagen darüber liegen');
// Aufdoppelung melden und mit «Beheben» zusammenfassen
const geo=()=>p.evaluate(()=>JSON.stringify([CAD.M.walls.map(w=>{const I=CAD.infC.get(w.id);return[w.a,w.b,+I.T.toFixed(5)]}),CAD.M.open]));
const chk=()=>p.evaluate(()=>CAD.CHK.filter(c=>/Backstein in \d+ Schichten/.test(c[1])).map(c=>c[1]));const l0=await chk(),g0=await geo();
ok(l0.length===2&&l0.some(t=>/7\.5 \+ 17\.5 cm.*ein Stein 25 cm/.test(t))&&l0.some(t=>/Stein 18 cm gibt es nicht/.test(t)),'zwei Meldungen: 25 cm als ein Stein, 18 cm gibt es nicht');
ok(g0===await geo()&&(await p.evaluate(()=>CAD.M.walls[0].type))==='AW36~m75m175d160','von selbst ändert sich nichts');
const fx=t=>p.evaluate(t=>{const C=CAD,c=C.CHK.find(c=>/Schichten/.test(c[1])&&c[1].includes(t)),F=C.hgFix.find(([q])=>q.test(c[1]));const r=F[2](c);C.commit();return r},t);
const r=await fx('Stein 25');await W(300);const t=await p.evaluate(()=>{const k=CAD.M.walls[0].type;return[k,CAD.WT[k].name,CAD.WT[k].layers.map(l=>l[0]+l[1]).join()]});
ok(r&&t[2]==='mauer0.25,daemm0.16'&&/Backstein 25/.test(t[1])&&!/17\.5|aufgedoppelt/.test(t[1]),'«Beheben»: eine Schicht 25 cm, Name stimmt ('+t[1]+')');ok(g0===await geo(),'Wandstärke, Lage und Öffnungen unverändert');
ok((await fx('18 cm'))===null&&(await chk()).length===1,'18 cm: keine erfundene Steinstärke, Meldung bleibt');
await p.evaluate(()=>{const C=CAD,m=JSON.parse(JSON.stringify(C.M));m.typen=C.M.typen;C.setModel(m);C.commit()});await W(300);ok(await p.evaluate(()=>{const w=CAD.M.walls[0];return CAD.WT[w.type].layers[0][1]===.25}),'nach neuem Laden bleibt der Typ');
if(f)console.log('FEHLER '+f);console.log('errs',errs);await zu();if(f||errs.length)process.exit(1)})();
