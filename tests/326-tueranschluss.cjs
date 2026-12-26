// Test 326 (mod:tueranschluss, Christian 26.12.2026, Kommentare zum Türplan): Rahmen bis Decke im Einsteinmauerwerk, Anschlagstein, Schwelle nach Wahl,
// Pfosten am Seitenteil, Stossgriff aussen; Tor ohne Rahmen unten, Belag bis unter das Blatt, Führung und Blatt getrennt, Ansicht von innen.
// Bestehende Türen ändern sich nur über «Beheben», der Durchgang bleibt. Haus erfunden (tests/mfhaus.cjs).
const {oeffnen}=require('./hilfe.cjs'),{haus}=require('./mfhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.evaluate(()=>CAD.detailplan.bereit);await haus(p);
await p.evaluate(()=>{window.T=id=>CAD.M.open.find(o=>o.id===id);window.mld=rx=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(m=>rx.test(m[1]));window.heil=rx=>mld(rx).map(m=>CAD.hgFix.find(f=>f[0].test(m[1]))[2](m));
 window.masse=id=>{const o=T(id);return[o.w,o.h,+CAD.durchgang(o).toFixed(3),+CAD.tuerMass(o,'h').toFixed(3)]}});
// 1) nichts still geändert, dann «Beheben»
const A=await p.evaluate(()=>{const v=['T1','T3'].map(masse),n=mld(/Anschluss im Einsteinmauerwerk/).length,s=mld(/Schwelle aussen nicht/).length;CAD.commit();const g=['T1','T3'].map(masse);heil(/Anschluss im Einsteinmauerwerk/);CAD.commit();
 return{v,g,n,s,z:['T1','T3'].map(masse),d:['T1','T3'].map(i=>CAD.tueran.decke(T(i))),rest:mld(/Anschluss im Einsteinmauerwerk/).length,ans:T('T3').ans}});
ok(A.n===2&&A.s===2&&JSON.stringify(A.v)===JSON.stringify(A.g),'zwei Meldungen, bestehende Türen bleiben unverändert');
ok(A.z.every((m,i)=>Math.abs(m[1]-A.d[i])<1e-6)&&A.rest===0&&A.ans===.08,'Beheben: Rahmen bis Decke, Anschlagstein 8 cm '+JSON.stringify(A.z));
ok(A.z[0][2]===A.v[0][2]&&A.z.every((m,i)=>m[3]===A.v[i][3]),'Durchgang bleibt '+JSON.stringify(A.v));
// 2) Schwelle: ohne Wahl nichts gezeichnet, mit Wahl Teile im Schnitt 1:50 und 1:20
const S=await p.evaluate(()=>{const o=T('T3'),I=CAD.info(CAD.M.walls.find(w=>w.id===o.wall)),teile=()=>[...new Set(CAD.z20.schnittdaten(CAD.pt(I,o.t+.1,-2),CAD.pt(I,o.t+.1,2)).cuts.filter(c=>c.tbo==='T3').map(c=>c.tb))].sort().join();const r=[teile()];for(const s of ['beton','blech','platten']){o.schw=s;o.abel='platten';CAD.commit();r.push(teile())}o.schw='beton';CAD.commit();return r});
ok(S[0]==='fuss'&&/schwelle/.test(S[1])&&/belag/.test(S[1])&&/blech/.test(S[2])&&/rinne/.test(S[3]),'Schwelle offen, Beton, Blech, Platten mit Rinne: '+JSON.stringify(S));
// 3) Haustür: Pfosten im Seitenteil, Stossgriff; wählbar in den Eigenschaften
const G=await p.evaluate(()=>[CAD.tueran.griff(T('T1')),CAD.tueran.griff(T('T3')),CAD.tuerLicht(T('T1'))]);ok(G[0]==='s'&&G[1]==='d'&&Math.abs(G[2]-A.z[0][2])<1e-6,'Haustür Stossgriff, Nebentür Drücker');
await p.evaluate(()=>{CAD.M.cur='EG';window.__cad.setView('plan');CAD.select('T3')});await p.waitForSelector('#props [data-ta="gra"]');await p.selectOption('#props [data-ta="gra"]','s');ok(await p.evaluate(()=>T('T3').gra)==='s','Griff in den Eigenschaften gewählt');
await p.selectOption('#props [data-ta="oben"]','s');ok(await p.evaluate(()=>T('T3').bl==null&&masse('T3')[3])===A.z[1][3],'zurück auf Sturz, Durchgangshöhe bleibt');await p.selectOption('#props [data-ta="oben"]','d');
ok(await p.evaluate(()=>{const s=(CAD.svg.innerHTML.match(/data-griff="stoss"/g)||[]).length;return s})===2,'Stossgriff im Grundriss an beiden Türen');
// 4) neue Tür im Einsteinmauerwerk hat Anschlag und geht bis Decke
const N=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.id==='W6'),r=CAD.placeOpening(w,'tuer','T90',6);CAD.commit();const o=r.o;return o?{ans:o.ans,d:Math.abs(o.h-CAD.tueran.decke(o))<1e-6,l:CAD.durchgang(o),id:o.id}:r});ok(N.ans===.08&&N.d&&N.l>=.8,'neue Tür: '+JSON.stringify(N));await p.evaluate(id=>{CAD.M.store.open=CAD.M.store.open.filter(o=>o.id!==id);CAD.commit()},N.id);
// 5) Tor: Belag bis unter das Blatt, kein Rahmen unten, Führung und Blatt getrennt, Ansicht von innen
await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.id==='W6');const r=CAD.placeOpening(w,'tuer','frei',5.6,{ea:'garage',typ:'sek',w:2.6,h:2.125});if(!r.o)throw Error(r.err);r.o.id='TG';CAD.commit();heil(/Aussenbelag bis unter das Tor/);CAD.commit()});
const O=await p.evaluate(()=>{const P=CAD.tueran.teile(T('TG'));return{b:P.A.filter(a=>a.tb==='belag').length,f:P.A.some(a=>a.tb==='fuss'||a.mat==='frame'),y:Math.min(...P.A.flatMap(a=>a.poly.map(q=>q[0])))}});ok(O.b===2&&!O.f&&O.y<0,'Aussenbelag bis unter das Torblatt, kein Rahmen unten');
await p.evaluate(()=>CAD.detailplan.plan('v'));const B=await p.evaluate(()=>CAD.sheets().filter(s=>s.dp&&s.dp[0]==='v').map(s=>{const d=document.createElement('div');d.innerHTML='<svg>'+CAD.paperSvg(s,true)+'</svg>';const n=q=>d.querySelectorAll(q).length;return{name:s.name,T:[...d.querySelectorAll('text')].map(x=>x.textContent),bl:n('[data-tptor="blatt"]'),fu:n('[data-tptor="fuehrung"]'),r:n('[data-tpraum]')}}));
const TB=B.find(b=>/ektionaltor/.test(b.name)),HB=B.find(b=>/Haustür/.test(b.name));
ok(TB&&TB.bl>=2&&TB.fu>=2&&TB.r===1&&TB.T.some(t=>/^Ansicht A von innen/.test(t)),'Torplan: Blatt und Führung getrennt, Decke und Wände in der Ansicht von innen');
ok(HB&&HB.T.includes('Betonschwelle')===false&&HB.T.some(t=>/Stossgriff/.test(t))&&HB.T.some(t=>/^8 cm je Seite/.test(t)),'Haustürplan: Schwelle noch offen, Stossgriff, Anschlagstein 8 cm');
await p.evaluate(()=>window.__cad.setView('d3'));await p.waitForFunction(()=>CAD.viewMode==='d3');
if(fehler.length)errs.push(fehler.length+' Fehler');console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
