// Test 242 (mod:detailplan, Vergleich Ausführungspläne 597/617 vom 24.12.2026): Treppenplan 1:20, Deckenpläne 1:100 und Küchenplan 1:20
// entstehen mit einem Klick unter «Pläne» aus dem Modell, führen sich nach, und was von Hand eingetragen oder verschoben ist, bleibt.
// Gerechnet am gedrehten Testhaus: rechtwinklige Häuser verbergen die Fehler.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await baueTesthaus(p);
await p.evaluate(()=>{const C=CAD,mk=(id,lv,a,dir,fx)=>C.M.stairs.push({id,lv,a,dir,w:1.1,g:.28,fx,hl:{l:1,r:0}});mk('S1','EG',[2,2],[1,0],{form:'U',dr:'l',au:.2});mk('S4','EG',[8,5],[0,1],{form:'gerade'});
 C.M.symb=C.M.symb||[];C.M.symb.push({id:'ZSK',lv:'EG',s:'kueche',p:[4,6.5],rot:0,mir:false,w:3.6,mods:['h','k','s','h','g','u']});C.commit()});
await p.evaluate(()=>CAD.detailplan.bereit);
const blaetter=t=>p.evaluate(t=>CAD.sheets().filter(s=>s.dp&&s.dp[0]===t).map(s=>({id:s.id,name:s.name,v:s.vps.map(v=>[v.v,v.sc,v.x,v.y])})),t);
const zeig=id=>p.evaluate(id=>{const C=CAD,S=C.sheets().find(s=>s.id===id),d=document.createElement('div');d.innerHTML='<svg>'+C.paperSvg(S,true)+'</svg>';C.renderPlan();return{T:[...d.querySelectorAll('text')].map(x=>x.textContent),loch:d.querySelectorAll('[data-dploch]').length,decke:d.querySelectorAll('[data-dpdecke="decke"]').length,terr:d.querySelectorAll('[data-dpdecke="terrasse"]').length}},id);
const klick=async k=>{await p.click(`#pbtree [data-pb="${k}"]`);await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().dp)};

// 1) Treppen
await klick('dptr:');let T=await blaetter('t');ok(T.length===2&&T.every(b=>b.v.every(v=>v[1]===20)),'zwei Treppen, zwei Blätter 1:20');
const zahl=b=>b.v.filter(v=>!v[0].startsWith('b3:')).length;ok(T.every(b=>b.v.length===zahl(b)+1),'je Blatt ein 3D-Ausschnitt');const U=T.find(b=>zahl(b)===3),L=T.find(b=>zahl(b)===2);ok(U&&L,'U-Treppe: Grundriss und zwei Schnitte, gerade: Grundriss und ein Schnitt');
let q=await zeig(L.id);const G=await p.evaluate(()=>{const G=CAD.STX.info(CAD.M.stairs.find(s=>s.id==='S4')).G;return{n:G.n,r:G.r}});
ok(Array.from({length:G.n-1},(_,i)=>String(i+1)).every(n=>q.T.includes(n)),'alle Stufen nummeriert (1–'+(G.n-1)+')');
const LP=await p.evaluate(()=>CAD.M.stairs.filter(s=>['S1','S4'].includes(s.id)).map(s=>String(Math.round(CAD.treppebau.bau(s).lp*1000)/10)));
ok(q.T.includes(LP[1])&&!q.T.some(t=>/^Laufplatte \d/.test(t))&&q.T.some(t=>/Durchgangshöhe/.test(t))&&q.T.includes('1.10'),'Laufplatte nur als Mass '+LP[1]+', Durchgangshöhe und Laufbreite 1.10');
q=await zeig(U.id);ok(q.T.filter(t=>t===LP[0]).length>=2,'beide Läufe der U-Treppe mit gleicher Laufplatte '+LP[0]);

// 2) Decken: Umriss wie das gedrehte Haus, nicht das umschliessende Rechteck; Öffnung und Terrasse
await klick('dpde:');let D=await blaetter('d');ok(D.length===1&&D[0].v.length===3&&D[0].v.every(v=>v[1]===100),'ein Blatt mit den Decken aller drei Geschosse 1:100');
q=await zeig(D[0].id);ok(q.loch===2&&q.terr>=1&&q.decke>=3,'Öffnungen '+q.loch+', Terrassen '+q.terr+', Decken '+q.decke);
const geo=await p.evaluate(()=>CAD.M.levels.map(l=>{const D=CAD.detailplan.deckGeo(l.id),A=r=>Math.abs(CAD.polyArea(r)),u=D.U.reduce((a,b)=>A(a)>A(b)?a:b),X=u.map(q=>q[0]),Y=u.map(q=>q[1]);return{l:l.id,n:u.length,voll:A(u)/((Math.max(...X)-Math.min(...X))*(Math.max(...Y)-Math.min(...Y)))}}));
ok(geo.every(g=>g.voll<.93),'Umriss gedreht, nicht das Rechteck darum '+JSON.stringify(geo.map(g=>[g.l,+g.voll.toFixed(2)])));
ok(geo.find(g=>g.l==='OG').n<=6,'Decke über OG ohne Zipfel an den Ecken ('+geo.find(g=>g.l==='OG').n+' Ecken)');
ok(q.T.some(t=>/^OK roh /.test(t))&&q.T.some(t=>/^UK roh /.test(t))&&q.T.includes('h = 28 cm'),'Stärke, OK und UK roh angeschrieben');

// 3) Küche
await klick('dpku:');let K=await blaetter('k');ok(K.length===1&&K[0].v.length>=2,'Küchenplan mit Grundriss und Ansicht');
q=await zeig(K[0].id);ok(q.T.includes('3.60')&&q.T.filter(t=>t==='60').length>=6,'Gesamtlänge 3.60 und sechs Elemente zu 60');
ok(q.T.filter(t=>t==='offen').length>=8,'nicht Bekanntes steht als «offen»');

// 4) eintragen, verschieben, nachführen
{const b=await p.locator('#plan [data-tx^="dp:"][data-tx$=":ap"]').boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForFunction(()=>{const i=document.querySelector('#inlEd');return i&&i.style.display==='block'});await p.keyboard.type('Granit 2 cm');await p.keyboard.press('Enter');
 ok(await p.evaluate(()=>CAD.M.dp.some(e=>e.txt&&e.txt.ap==='Granit 2 cm')&&/Granit 2 cm/.test(document.querySelector('#plan').textContent)),'Arbeitsplatte per Doppelklick eingetragen')}
await p.evaluate(()=>{CAD.shCur().vps[0].x+=7;CAD.commit()});const vor=JSON.stringify((await blaetter('k'))[0].v);await klick('dpku:');K=await blaetter('k');
ok(K.length===1&&JSON.stringify(K[0].v)===vor,'zweiter Klick: selbes Blatt, von Hand Verschobenes bleibt');
ok(await p.evaluate(()=>CAD.M.dp.some(e=>e.txt&&e.txt.ap==='Granit 2 cm')),'Eintrag bleibt');
await p.evaluate(()=>{const s=CAD.M.stairs.find(s=>s.id==='S4');s.w=1.25;CAD.commit()});q=await zeig(L.id);ok(q.T.includes('1.25')&&!q.T.includes('1.10'),'Treppe breiter gemacht: Plan folgt');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length||errs.length)process.exit(1)})().catch(e=>{console.log('FEHLER',e);process.exit(1)});
