// Test 327 (Christian 26.12.2026, Kommentare zu den Musterplänen): Küche mit durchgehendem Sockel, getrennten Oberschränken, Öffnungsart, Innenschubladen und
// Abfall; Aufbauschnitt 1:20 beim Einsteinmauerwerk; Sonnerie im freien Fach; Abteile bis an die Wand; Lift im Neubau nicht rot; Blatt neu aufteilen.
const {oeffnen}=require('./hilfe.cjs'),{haus}=require('./mfhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.evaluate(()=>CAD.detailplan.bereit);await haus(p);
const blatt=t=>p.evaluate(t=>{CAD.detailplan.plan(t==='s'?'k':t);const S=CAD.sheets().filter(s=>s.dp&&s.dp[0]===t);return S.map(s=>{const d=document.createElement('div');d.innerHTML='<svg>'+CAD.paperSvg(s,true)+'</svg>';const B=CAD.blattpass.boxen(s),m=CAD.blattpass.mass(s).o.length,q=x=>d.querySelectorAll(x).length;
 return{id:s.id,fmt:s.fmt,v:s.vps.map(v=>[v.v,v.sc]),T:[...d.querySelectorAll('text')].map(x=>x.textContent),m,stoss:B.some((a,i)=>B.slice(i+1).some(b=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>2&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>2)),schub:q('[data-kinn="schublade"]'),abf:q('[data-kinn="abfall"]'),l:q('[data-kart="l"]'),r:q('[data-kart="r"]'),auf:q('[data-kart="auf"]'),griff:q('[data-kart="griff"]'),k:q('[data-kinnen]'),fu:q('[data-stfuge20]')}})},t);
// 1) Küche: Modell und Plan
const K=await p.evaluate(()=>{const M=CAD.M;M.symb.push({id:'ZS9K',lv:'EG',s:'kueche',p:[3,6.5],rot:0,mir:false,w:3,d:.6,mods:['s','g','u','k','u'],kl:3});CAD.commit();const e=M.symb.find(q=>q.id==='ZS9K'),B=CAD.moebel.k3(e,3);return{so:B.filter(b=>b[5]===0&&b[6]===.1).length,os:B.filter(b=>b[5]===1.45&&b[6]===2.1).length,opt:[0,2,4].map(i=>CAD.moebel.opt(e,i,e.mods[i]))}});
ok(K.so===1,'Sockel ist ein Körper über die ganze Küche ('+K.so+')');ok(K.os===5,'Oberschränke einzeln, auch im 3D ('+K.os+')');ok(K.opt[0].ab===1||K.opt[0].ab===true,'Abfall unter der Spüle als Vorgabe');
let A=(await blatt('k')).find(b=>b.abf);ok(A&&A.abf===2&&A.schub===2&&A.T.includes('Abfall'),'Plan: Abfall und Innenschubladen gestrichelt '+(A&&[A.abf,A.schub]));
ok(A&&A.griff===0&&A.l+A.r>=6&&!A.m&&!A.stoss,'Vorgabe Griffleiste ohne Griffe, Drehtüren mit Band, nichts übereinander '+(A&&[A.griff,A.l,A.r]));
// Öffnungsart von Hand über die Eigenschaften, wandert mit dem Schrank
await p.evaluate(()=>{window.__cad.setView('plan');CAD.M.cur='EG';CAD.renderPlan();CAD.select('ZS9K');CAD.renderProps()});await p.click('#props .mbk2 summary');
await p.selectOption('#props [data-mbo="4:a"]','3');await p.selectOption('#props [data-mbo="0:o"]','k');await p.selectOption('#props [data-mbo="0:ab"]','0');
A=(await blatt('k')).find(b=>b.k);ok(A.abf===0&&A.auf===1,'von Hand: Klappe oben, ohne Abfall '+[A.abf,A.auf]);
ok(await p.evaluate(()=>{const e=CAD.M.symb.find(q=>q.id==='ZS9K');return CAD.moebel.fronten(e,{m:'u',i:4,x0:2.4,x1:3}).F.length===3}),'drei Auszüge ergeben drei Fronten');
const W=await p.evaluate(()=>{const e=CAD.M.symb.find(q=>q.id==='ZS9K');e.mods=['s','g','u','u','k'];CAD.commit();return[2,3].map(i=>CAD.moebel.opt(e,i,'u').a)});ok(W.join()==='2,3','Angabe bleibt beim verschobenen Schrank '+W);
// 2) Einteilung mit Aufbauschnitt
const E=await blatt('e');ok(E.length===2&&E[0].v.filter(v=>v[1]===20).length===2&&E[0].fu===2,'Aufbauschnitt Wand und Fenster 1:20 mit Lagerfugen');ok(!E[0].m&&!E[0].stoss&&E[0].T.filter(t=>t==='25').length>=18,'jede Schicht vermasst');
// 3) Briefkasten: Sonnerie im freien Feld, abwählbar
const B=await p.evaluate(()=>{const o=CAD.M.open.find(q=>q.ea==='briefkasten');Object.assign(o,{n:7,w:1.6,h:.64});CAD.commit();const t=q=>{const g=CAD.EA.bkG(q);return CAD.EA.bkTeile(q.w,q.h,g).T.filter(x=>x.art==='taste').length};return[t(o),t({...o,son:'n'})]});ok(B.join()==='7,0','sieben Tasten im freien Feld, abwählbar '+B);
const P=await blatt('p');ok(P.some(b=>b.T.some(t=>/Sonnerie/.test(t))),'Sonnerie steht im Briefkastenplan');
// 4) Lift im Neubau: Schachttüren nicht rot
await p.evaluate(()=>{CAD.M.symb.push({id:'ZL1',lv:'UG',s:'lift',p:[2,6],rot:0,sch:1,lm:'stdmfh',kb:1.1,kt:1.4,tb:.9,w:1.7,d:1.8,gr:1.1,sk:3.4});CAD.commit()});
const L=await p.evaluate(()=>{CAD.detailplan.plan('l');const s=CAD.sheets().find(s=>s.dp&&s.dp[0]==='l'),d=document.createElement('div');d.innerHTML='<svg>'+CAD.paperSvg(s,true)+'</svg>';return[...d.querySelectorAll('path,polygon,polyline,line')].filter(e=>!e.closest('defs,pattern')&&/^#(d0|e0|c0|ff0)/i.test(e.getAttribute('stroke')||'')).length});ok(L===0,'Liftplan ohne rote Linien im Neubau ('+L+')');
// 5) Blatt von Hand verschoben: bleibt, Überlagerung wird gemeldet, Knopf teilt neu auf
const id=E[0].id;await p.evaluate(id=>{const S=CAD.sheets().find(s=>s.id===id);S.vps[2].x=S.vps[1].x;S.vps[2].y=S.vps[1].y;CAD.M.curSheet=id;CAD.LSEL=null;CAD.commit();window.__cad.setView('layout');CAD.paperSvg(S,true);CAD.renderProps()},id);
ok(await p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).some(c=>/liegen übereinander/.test(c[1]))),'Überlagerung gemeldet');await p.click('#props [data-bpneu]');
ok(await p.evaluate(id=>{const S=CAD.sheets().find(s=>s.id===id);return CAD.z20.sig(S)===S.dps&&!CAD.HOOKS.checks.flatMap(f=>f()||[]).some(c=>/liegen übereinander/.test(c[1]))},id),'«Blatt neu aufteilen» behebt sie');
if(fehler.length)errs.push(...fehler);await zu();console.log('errs',JSON.stringify(errs));process.exit(errs.length?1:0)})().catch(e=>{console.log(e);process.exit(1)});
