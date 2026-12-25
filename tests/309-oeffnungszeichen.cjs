// Test 309 (mod:zeichen, Christian 25.12.2026, Vorbild 597 AP 13Z): Drehkipp-Zeichen am Fenster und Türgriff im Grundriss, passend zur Öffnungsart
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let f=0;const ok=(c,t)=>{console.log((c?'  ok ':'  FEHLER ')+t);if(!c)f++};
await p.evaluate(()=>{const C=CAD,lv=C.M.levels[0].id;C.M.cur=lv;C.M.walls=[];C.M.open=[];C.M.rooms=[];C.M.stairs=[];
 C.addWall(lv,[0,0],[18,0],'AW36');C.addWall(lv,[18,0],[18,6],'AW36');C.addWall(lv,[18,6],[0,6],'AW36');C.addWall(lv,[0,6],[0,0],'AW36');C.addWall(lv,[0,3],[18,3],'IB15');C.commit();
 const [w,,n,,i]=C.M.walls;C.M.open=[];const O=(id,w,t,x)=>C.M.open.push({id,wall:w.id,t,sill:.9,h:1.3,w:1.1,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',tpl:'frei',kind:'fenster',...x});
 O('dk',w,1.2,{});O('d',w,3.2,{oa:'d'});O('k',w,5,{oa:'k'});O('fest',w,6.8,{oa:'fest'});O('dk2',w,9.2,{w:2});O('dkf',w,12,{w:2,fest:'r'});O('tief',w,14.5,{w:1,sill:0,h:2.2});
 O('hs',n,3,{w:2,tpl:'HS300',sill:0,h:2.2});O('typ',n,6,{});C.ftypen.applyType(C.M.open.find(o=>o.id==='typ'),C.ftypen.typ('DKS'));O('typk',n,9,{});C.ftypen.applyType(C.M.open.find(o=>o.id==='typk'),C.ftypen.typ('DKS'));C.M.open.find(o=>o.id==='typk').oa='k';
 const D=(id,w,t,x)=>O(id,w,t,{kind:'tuer',sill:0,h:2.1,w:.9,...x});D('T1',i,1.5,{});D('T2',i,3.5,{hinge:'r',swing:'out'});D('TS',i,7.5,{art:'schiebe'});D('TD',i,10,{art:'durchbruch'});D('TA',n,12.5,{w:1.2});D('TH',n,15.5,{ea:'haustuer',w:1.4,st:.4,sts:'r'});D('TG',w,16.8,{ea:'garage',typ:'sek',w:1.2});C.commit()});
const zahl=s=>p.evaluate(s=>{__cad.setView('plan');CAD.scale=s;CAD.renderPlan();const R={};for(const o of CAD.M.open){const w=CAD.M.walls.find(w=>w.id===o.wall),h=CAD.openSym?CAD.openSym(o,w,false):'';R[o.id]=[(h.match(/data-kipp=/g)||[]).length,(h.match(/data-griff=/g)||[]).length,(h.match(/A[\d.]+ [\d.]+ 0 0 [01]/g)||[]).length]}return R},s);
const a=await zahl(50);console.log(JSON.stringify(a));
ok(a.dk[0]===1&&a.dk[2]===1,'Dreh-Kipp: Bogen und Kippwinkel');ok(a.d[0]===0&&a.d[2]===1,'Dreh: nur Bogen');ok(a.k[0]===1&&a.k[2]===0,'Kipp: nur Kippwinkel');ok(a.fest[0]===0&&a.fest[2]===0,'Fest: kein Zeichen');
ok(a.dk2[0]===1&&a.dk2[2]===2,'zweiflüglig: zwei Bogen, ein Flügel kippt');ok(a.dkf[0]===1&&a.dkf[2]===1,'mit Festteil: der bewegliche Flügel dreht und kippt');ok(a.tief[0]===1,'bodentief kippt auch (597 Attika)');ok(a.hs[0]===0&&a.hs[2]===0,'Hebeschiebe: kein Kippwinkel');
ok(a.typ[0]===1&&a.typ[2]===2,'Fenstertyp Dreh-Kipp mit Stulp');ok(a.typk[0]===2&&a.typk[2]===0,'Fenstertyp auf Kipp gestellt: jeder Flügel kippt');
ok(['T1','T2','TA','TH'].every(k=>a[k][1]===2),'Türgriff auf beiden Seiten: Innentür, Aussentür, Haustür');ok(['TS','TD','TG'].every(k=>a[k][1]===0),'Schiebetür, Durchbruch und Garagentor ohne Griff');
const b=await zahl(100);ok(Object.values(b).every(v=>v[0]===0),'1:100: kein Kippwinkel');ok(['T1','T2','TA','TH'].every(k=>b[k][1]===2),'1:100: Türgriff wie im Büro (841)');const c=await zahl(200);ok(Object.values(c).every(v=>v[1]===0),'1:200: kein Türgriff');
// Hebeschiebe mit Fenstertyp: genau ein Pfeil (vorher lagen zwei übereinander), ohne Typ ebenfalls
const pf=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(x=>x.id==='hs'),w=C.M.walls.find(w=>w.id===o.wall),n=()=>{C.scale=50;C.renderPlan();return(C.openSym(o,w,false).match(/data-ft="hspfeil"|data-wb2="pfeil"/g)||[]).length},a=n(),alt=JSON.stringify(o),t=C.ftypen.typ('HS2');C.ftypen.applyType(o,t);const b=n();for(const k in o)delete o[k];Object.assign(o,JSON.parse(alt));return[a,b,!!t]});
ok(pf[0]===1&&pf[1]===1&&pf[2],'Hebeschiebe: genau ein Pfeil, ohne und mit Fenstertyp '+JSON.stringify(pf));
// Lage: Kippwinkel im Raum, Spitze 25 cm vor dem Rahmen; Griff am Schlossende des Blatts, 5 cm vor dem Blatt
const g=await p.evaluate(()=>{CAD.scale=50;CAD.renderPlan();const C=CAD,o=id=>C.M.open.find(x=>x.id===id),s=id=>C.openSym(o(id),C.M.walls.find(w=>w.id===o(id).wall),false),S=C.pv.s,n=t=>t.match(/-?[\d.]+/g).map(Number);const k=n(s('dk').match(/data-kipp="1" d="([^"]+)"/)[1]),I=C.infC.get(o('dk').wall),mi=C.W2S(C.pt(I,o('dk').t,0));
 const T=s('T1'),G=[...T.matchAll(/data-griff="1" points="([^"]+)"/g)].map(m=>n(m[1])),bl=n(T.match(/<polygon data-d50="blatt"[^>]*points="([^"]+)"/)?.[1]||T.match(/points="([^"]+)"[^>]*data-d50="blatt"/)[1]);
 return{t:Math.hypot(k[2]-(k[0]+k[4])/2,k[3]-(k[1]+k[5])/2)/S,in:(k[3]-mi[1])/S,x:G.map(q=>[Math.min(...q.filter((_,i)=>i%2===0)),Math.max(...q.filter((_,i)=>i%2===0))]),b:[Math.min(...bl.filter((_,i)=>i%2===0)),Math.max(...bl.filter((_,i)=>i%2===0))],S}});
ok(Math.abs(g.t-.25)<.01&&g.in<0,'Spitze 25 cm im Raum ('+g.t.toFixed(3)+')');
{const L=g.x.map(q=>[q[0]-g.b[0],q[1]-g.b[1]].map(v=>v/g.S)).sort((p,q)=>p[0]-q[0]);ok(Math.abs(L[0][0]+.05)<.01&&Math.abs(L[1][1]-.05)<.01,'Griff je Seite 5 cm vor dem Blatt '+JSON.stringify(L.map(v=>v.map(x=>+x.toFixed(3)))))}
// Fassade gleich wie Grundriss
const fa=await p.evaluate(()=>{CAD.M.ans='sued';__cad.setView('ansicht');CAD.scale=50;CAD.renderPlan();return[document.querySelectorAll('#svg path[data-fm="k"]').length,document.querySelectorAll('#svg path[data-fm="d"]').length]});
ok(fa[0]===5&&fa[1]===6,'Fassade: gleich viele Kipp- und Drehzeichen wie im Grundriss '+JSON.stringify(fa));
console.log('errs',JSON.stringify(errs));if(f||errs.length)process.exitCode=1;await zu()})();
