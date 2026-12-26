// Test 329 (Christian 26.12.2026, Kommentare zu Muster-Planarten-2, Küche 1:20): Griffleiste statt Griffe, Griffe nur auf Wunsch, Türe auch am schmalen
// Schrank, Tablare gestrichelt, Öffnungszeichen mit der Spitze zum Griff.
const {oeffnen}=require('./hilfe.cjs'),{haus}=require('./mfhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.evaluate(()=>CAD.detailplan.bereit);await haus(p);
await p.evaluate(()=>{CAD.M.symb.push({id:'ZS9K',lv:'EG',s:'kueche',p:[3,6.5],rot:0,mir:false,w:3.25,d:.6,mods:['s','g','u','u','k'],kl:3.25,mo:[null,null,null,{a:'l'},null],moM:['s','g','u','u','k']});CAD.commit()});
const plan=()=>p.evaluate(()=>{CAD.detailplan.plan('k');const s=CAD.sheets().find(s=>s.dp&&s.dp[0]==='k'),d=document.createElement('div');d.innerHTML='<svg>'+CAD.paperSvg(s,true)+'</svg>';const G=d.querySelector('[data-kinnen]');
 const Z=[...G.querySelectorAll('[data-kart]')].map(e=>({t:e.dataset.kart,P:(e.getAttribute('points')||e.getAttribute('d')||'').match(/-?[\d.]+/g).map(Number)})).map(q=>({t:q.t,P:q.P.reduce((o,v,i)=>(i%2?o[o.length-1].push(v):o.push([v]),o),[])}));
 return{Z,tab:G.querySelectorAll('[data-kinn="tablar"]').length,T:[...d.querySelectorAll('text')].map(x=>x.textContent)}});
let A=await plan();const spitze=t=>A.Z.filter(z=>z.t===t&&z.P.length===3);
// Spitze = mittlerer Punkt; Blatt: y nach unten
ok(spitze('ab').length===2&&spitze('ab').every(z=>z.P[1][1]<z.P[0][1]),'Geschirrspüler und Backofen: Spitze oben beim Griff');
ok(spitze('l').length>=3&&spitze('l').every(z=>z.P[1][0]>z.P[0][0]),'Band links: Spitze rechts');ok(spitze('r').length>=3&&spitze('r').every(z=>z.P[1][0]<z.P[0][0]),'Band rechts: Spitze links');
ok(!A.Z.some(z=>z.t==='griff')&&A.T.includes('grifflos, Mulde 5 cm'),'Vorgabe ohne Griffe, Tabelle nennt die Mulde');
ok(A.tab===28,'Tablare doppelt gestrichelt: 6 Oberschränke zu 2, Unterschrank und schmaler Schrank zu 1 ('+A.tab+')');
const M=await p.evaluate(()=>{const e=CAD.M.symb.find(q=>q.id==='ZS9K'),B=CAD.moebel.k3(e,e.w);return{mul:B.filter(b=>b[9]==='mulde').map(b=>[b[1],b[3],b[5],b[6]].map(v=>+v.toFixed(3))),o:CAD.moebel.ober(e,e.w).map(q=>q.p),gr:B.filter(b=>b[9]==='griff').length}});
ok(JSON.stringify(M.mul)==='[[0,2.4,0.68,0.73],[3,3.25,0.68,0.73]]','Griffleiste im 3D durchgehend, am Backofen unterbrochen '+JSON.stringify(M.mul));ok(M.o.length===6&&!M.o.includes(true)&&!M.gr,'schmaler Oberschrank hat eine Türe');
// Passleiste unter 15 cm ohne Türe
ok(await p.evaluate(()=>{const e={s:'kueche',mods:['s','u'],w:1.3,kl:1.3},S=CAD.moebel.kSeg(e,1.3);return CAD.moebel.fronten(e,S[2]).F[0].t==='pass'}),'10 cm: Passleiste');
// Griffe auf Wunsch, einzeln zurück auf Griffleiste, über die Eigenschaften
await p.evaluate(()=>{window.__cad.setView('plan');CAD.M.cur='EG';CAD.renderPlan();CAD.select('ZS9K');CAD.renderProps()});await p.click('#props .mbk2 summary');
await p.selectOption('#props [data-mbgr]','1');A=await plan();const g1=A.Z.filter(z=>z.t==='griff').length;ok(g1===12&&!A.T.includes('grifflos, Mulde 5 cm'),'Griffe auf Wunsch: '+g1);
await p.evaluate(()=>{window.__cad.setView('plan');CAD.M.cur='EG';CAD.select('ZS9K');CAD.renderProps()});await p.selectOption('#props [data-mbo="2:gr"]','0');await p.selectOption('#props [data-mbo="b:t"]','3');A=await plan();
ok(A.Z.filter(z=>z.t==='griff').length===g1-3&&A.tab===32,'ein Schrank wieder mit Griffleiste, schmaler Schrank mit 3 Tablaren '+[A.Z.filter(z=>z.t==='griff').length,A.tab]);
if(fehler.length)errs.push(...fehler);await zu();console.log('errs',JSON.stringify(errs));process.exit(errs.length?1:0)})().catch(e=>{console.log(e);process.exit(1)});
