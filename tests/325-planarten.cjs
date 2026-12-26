// Test 325 (mod:planart, Christian 25.12.2026: «Pläne: Einbauschränke, Türen, Tore, … Einteilungsplan bei Einsteinmauerwerk, Estrichabteile, Plan mit
// Einfügepunkt …»): Türen/Tore 1:20, Schrank mit Schnitt, Einteilung Einsteinmauerwerk, Abteile, Briefkasten und Einfügepunkt aus dem Modell.
// Ein Link steht nur da, wenn das Projekt den Plan braucht. Haus erfunden (tests/mfhaus.cjs).
const {oeffnen}=require('./hilfe.cjs'),{haus}=require('./mfhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.evaluate(()=>CAD.detailplan.bereit);
const link=k=>p.locator(`#pbtree [data-pb="dp${k}:"]`).count(),klick=async k=>{await p.click(`#pbtree [data-pb="dp${k}:"]`);await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().dp)};
const blaetter=t=>p.evaluate(t=>CAD.sheets().filter(s=>s.dp&&s.dp[0]===t).map(s=>{const d=document.createElement('div');d.innerHTML='<svg>'+CAD.paperSvg(s,true)+'</svg>';return{name:s.name,v:s.vps.map(v=>[v.v,v.sc]),T:[...d.querySelectorAll('text')].map(x=>x.textContent)}}),t);
// 1) leeres Haus: keine Links für Einteilung, Abteile, Briefkasten
await p.evaluate(()=>{const St=CAD.M.store;for(const k of Object.keys(St))if(Array.isArray(St[k]))St[k].length=0;CAD.commit()});
ok(!await link('ei')&&!await link('ab')&&!await link('bk'),'ohne Einsteinmauerwerk, Abteile und Briefkasten keine Links dafür');
await haus(p);await p.waitForFunction(()=>document.querySelector('#pbtree [data-pb="dpei:"]')&&document.querySelector('#pbtree [data-pb="dpbk:"]'));
ok(await link('ei')&&await link('ab')&&await link('bk')&&await link('tu'),'mit den Bauteilen stehen alle Links');
// 2) Türen: je verschiedene Tür ein Blatt, 80 cm und Zarge/Rahmen
await klick('tu');let B=await blaetter('v');ok(B.length===3&&B.every(b=>b.v.filter(v=>!/^b3/.test(v[0])).length===4),'drei Türen, je Grundriss, zwei Ansichten und Schnitt ('+B.map(b=>b.name).join(', ')+')');
const T3=B.find(b=>/T3/.test(b.name));ok(T3&&T3.T.includes('0.98 × 2.14 m')&&T3.T.includes('1.10 × 2.20 m, ab Rohdecke 2.32 m'),'Aussentür: Durchgang 0.98 × 2.14, Rohlicht ab Rohdecke 2.32');
ok(B.find(b=>/T2/.test(b.name)).T.some(t=>/EI ?30, selbstschliessend/.test(t)),'Brandschutztür mit EI 30');ok(T3.T.filter(t=>t==='offen').length>=6,'Unbekanntes steht «offen»');
await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='T3');CAD.M.open.push({...o,id:'T4',nr:'T4',wall:'W6',t:5.5});CAD.commit()});await klick('tu');B=await blaetter('v');
ok(B.length===3&&B.some(b=>b.T.some(t=>/T3 .*T4 /.test(t))),'gleiche Tür: kein neues Blatt, steht bei «Gilt für»');
// 3) Einteilung: Rechnung und Plan
const S=await p.evaluate(()=>{const V={mu:.02,mo:.02,sh:.25,ag:[.22,.115]},f=h=>{const q=CAD.steinplan.schichten(h,V);return q&&[q.n,q.A,+q.r.toFixed(4)]};return[f(2.625),f(2.54),f(.2)]});
ok(JSON.stringify(S)==='[[9,[0.22,0.115],0],[10,[],0],null]','2.625 = 2 + 9×25 + 22 + 11.5 + 2; 2.54 = 2 + 10×25 + 2 '+JSON.stringify(S));
await klick('ei');B=await blaetter('e');ok(B.length===2&&B.every(b=>b.T.includes('Übersicht')),'je Geschoss mit Einsteinmauerwerk ein Blatt, UG Beton ohne');
// 4) Abteile fortlaufend nummeriert, 5) Briefkasten
await klick('ab');B=await blaetter('b');ok(B.length===1&&['1','4','5','7'].every(n=>B[0].T.includes(n))&&B[0].T.includes('7 Abteile, 5.0 m²'),'sieben Abteile, 5.0 m²');
await klick('bk');B=await blaetter('p');ok(B.length===2,'zwei Briefkastenanlagen, zwei Blätter');
// 6) Schrank: Schnitt S auf dem Blatt
await p.evaluate(()=>{CAD.M.symb.push({id:'ZSE',lv:'EG',s:'schrank_e',p:[3,6.5],rot:0,mir:false,w:1.8});CAD.commit()});
await p.evaluate(()=>CAD.detailplan.plan('k'));B=await blaetter('s');ok(B.length>=1&&B[0].v.some(v=>/\.S$/.test(v[0]))&&B[0].T.includes('Schnitt S'),'Einbauschrank mit Schnitt S');
// 7) Einfügepunkt: Befehl, Plan, DXF, unsinnige Koordinate, löschen, Rückgängig
const E=await p.evaluate(()=>{const C=CAD,run=t=>{for(const f of C.HOOKS.commands){const r=f(t.toLowerCase(),t);if(r)return r}};window.__cad.setView('plan');const a=run('Einfügepunkt PP 12 2668103 1250098 449.5'),b=run('Einfügepunkt PP 13 12 13');C.renderPlan();return{a,b,n:C.M.efp.length,e:C.M.efp[0],svg:document.querySelector('#svg').textContent,dxf:window.__cad.dxfText()}});
ok(E.n===1&&E.e.name==='PP 12'&&E.e.E===2668103&&E.e.H===449.5,'Befehl setzt PP 12 in LV95, falsche Koordinate wird abgewiesen: '+E.b);
ok(/Einfügepunkt PP 12/.test(E.svg)&&/E 2'668'103\.000/.test(E.svg)&&/EINFUEGEPUNKT/.test(E.dxf),'steht im Grundriss und im DXF');
await p.evaluate(()=>{CAD.select(CAD.M.efp[0].id);document.activeElement&&document.activeElement.blur()});await p.keyboard.press('Delete');await p.waitForFunction(()=>CAD.M.efp.length===0);ok(true,'Entf löscht ihn');
await p.keyboard.press('Control+z');ok(await p.evaluate(()=>CAD.M.efp.length)===1,'Rückgängig holt ihn zurück');
// 8) Lift: Schnitte und Grundriss je Haltestelle; der Schacht ist im Schnitt frei, auch wenn das EG dickere Aussenwände hat als das UG
ok(!await link('lf')&&!await link('vo')&&!await link('so'),'ohne Lift, Vordach und Segel keine Links dafür');
await p.evaluate(()=>{CAD.M.symb.push({id:'ZL1',lv:'UG',s:'lift',p:[2,6],rot:0,sch:1,lm:'stdmfh',kb:1.1,kt:1.4,tb:.9,w:1.7,d:1.8,gr:1.1,sk:3.4},{id:'ZV1',lv:'EG',s:'vordach_glas',p:[2.5,-.8125],rot:0,w:4.2,d:1.2,h:2.6},{id:'ZQ1',lv:'EG',s:'sonnensegel',p:[3,11],rot:0,w:5,d:4});CAD.commit()});
await p.waitForFunction(()=>['lf','vo','so'].every(k=>document.querySelector(`#pbtree [data-pb="dp${k}:"]`)));await klick('lf');B=await blaetter('l');
ok(B.length===1&&B[0].v.filter(v=>!/^b3/.test(v[0])).length===5&&['1.10','1.80','1.70','2.00'].every(t=>B[0].T.includes(t)),'Liftplan: zwei Schnitte, drei Grundrisse, Grube 1.10, Schacht 1.70 × 1.80');
ok(B[0].T.includes('3 (Untergeschoss, Erdgeschoss, Dachgeschoss), 5.71 m')&&B[0].T.includes('3.40 m, nötig 3.40 m'),'drei Haltestellen, Förderhöhe 5.71 m, Schachtkopf 3.40');
const frei=await p.evaluate(()=>{const D=CAD.z20.schnittdaten([2.2,-1],[2.2,9]);return D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&c.u0<7&&c.u1>7&&c.z0>-3.5&&c.z1<6).length});ok(frei===0&&!await p.evaluate(()=>CAD.unterbau.grund(1).length),'keine Decke durch den Schacht, kein «Teil ohne Keller» wegen 4.5 cm dickerer Wand');
// 9) Vordach und Sonnensegel
await klick('vo');B=await blaetter('o');ok(B.length===1&&['4.20','1.20','2.60','88'].every(t=>B[0].T.includes(t))&&B[0].T.filter(t=>t==='46').length>=4,'Vordach 4.20 × 1.20, UK 2.60, vier Träger mit Rand 46');
const V=await p.evaluate(()=>{const X=CAD.vordach.lage({el:'ZV1'}),q=(x,y)=>[X.p0[0]+X.r[0]*x+X.hin[0]*y,X.p0[1]+X.r[1]*x+X.hin[1]*y],D=CAD.z20.schnittdaten(q(X.ach[0],-1.5),q(X.ach[0],.7));return[D.cuts.filter(c=>c.fz==='ZV1'&&c.mat==='glas').length,D.cuts.filter(c=>c.fz==='ZV1'&&c.poly&&c.mat==='frame').length]});ok(V[0]===1&&V[1]===2,'Schnitt durch Glas, Träger und Zugstange '+V);
await klick('so');B=await blaetter('q');ok(B.length===1&&B[0].T.includes('M4')&&B[0].T.includes('4.90')&&B[0].T.some(t=>/^16\.\d\d m²$/.test(t)),'Sonnensegel mit Fläche, vier Masten und Abstand 4.90');
await p.evaluate(()=>window.__cad.setView('d3'));await p.waitForFunction(()=>CAD.viewMode==='d3');
if(fehler.length)errs.push(fehler.length+' Fehler');console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
