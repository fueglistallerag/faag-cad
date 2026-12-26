// Test 241 (mod:werk50, Vergleich Ausführungspläne 597/617 vom 24.12.2026): Rohkoten, fertiges Licht, Türnummern und Türliste, Fassaden-
// pfeile, Erdbebenwand, Raumhöhen und Fundationskoten im Schnitt, Fenstermasse in der Fassade, Planverweis. 1:100 bleibt frei davon.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
const zeig=(v,sc)=>p.evaluate(([v,sc])=>{const C=CAD,S=C.newSheet('A1');S.vps=[{id:'v1',v,sc,x:250,y:250}];C.M.curSheet=S.id;const d=document.createElement('div');d.innerHTML='<svg>'+C.paperSvg(S,true)+'</svg>';const T=[...d.querySelectorAll('text')].map(x=>x.textContent);const w={};for(const e of d.querySelectorAll('[data-w50]')){const k=e.getAttribute('data-w50');w[k]=(w[k]||0)+1}return{T,t:T.join('\n'),w}},[v,sc]);
const g=await zeig('l:EG',50);console.log('   ',JSON.stringify(g.w));
ok(/OK\.R\.BR\. \+0\.90/.test(g.t)&&/UK\.R\.ST\. \+2\.30/.test(g.t)&&/UK\.F\.ST\. \+2\.24/.test(g.t),'Fenster: Brüstung roh, Sturz roh und fertig (Rahmen 8, Sturz 6 cm überdeckt, 2 cm Rahmen sichtbar)');
ok(!/OK\.F\.FB\. \+0\.90/.test(g.t),'rohe Brüstung heisst nicht mehr fertig');
ok(g.T.includes('1.08')&&g.T.filter(x=>x==='6').length>=4,'fertiges Licht 6 | 1.08 | 6 am Fenster 1.20 (Rahmen 8 cm)');
ok(['Nord','Ost','Süd','West'].every(n=>g.T.includes('Fassade '+n)),'Pfeile auf alle vier Fassaden');
const nT=await p.evaluate(()=>CAD.M.open.filter(o=>o.kind==='tuer'&&CAD.M.walls.find(w=>w.id===o.wall).lv==='EG').length);
ok(/Türliste/.test(g.t)&&/OK fertig/.test(g.t)&&new Set(g.T.filter(x=>/^T\d+$/.test(x))).size===nT,'Türliste mit '+nT+' nummerierten Türen, gleiche Nummern im Plan');
const h=await zeig('l:EG',100);ok(!Object.keys(h.w).length&&!/Türliste/.test(h.t),'1:100 ohne Werkplan-Angaben');
const s=await zeig('s:A',50);console.log('   ',JSON.stringify(s.w));
ok(/UK Bodenplatte/.test(s.t)&&/Frostriegel/.test(s.t)&&/= 45\d\.\d\d/.test(s.t),'Schnitt: UK Bodenplatte und Frostriegel mit m ü. M.');
ok(s.T.includes('2.40'),'Schnitt: lichte Raumhöhe');ok(s.T.some(x=>/Wohnen|Küche|Zimmer/.test(x)),'Schnitt: Raumnamen');
const f=await zeig('a:sued',50);console.log('   ',JSON.stringify(f.w));ok(/roh 1\.20/.test(f.t),'Fassade: Fensterbeschrieb mit Rohmass');
// Bauteile hinter der Fassade nur angedeutet wie im Muster 617 WG3-026: kein Strich über 1.60 m (an 1:50 = 32 mm), keiner über einem Fenster
const hi=await p.evaluate(()=>{const C=CAD,S=C.sheets().find(s=>s.id===C.M.curSheet),d=document.createElement('div');d.innerHTML='<svg>'+C.renderVP(S.vps[0]).inner+'</svg>';const L=[...d.querySelectorAll('[data-w50="hinten"] path')].map(e=>e.getAttribute('d').match(/-?[\d.]+/g).map(Number)),k=C.LK*1000/50;C.renderPlan();return{n:L.length,max:Math.max(...L.map(q=>Math.hypot(q[2]-q[0],q[3]-q[1])))/k}});
ok(hi.n>=8&&hi.max<1.7,'Decken, Wände, Fundation dahinter nur kurz angedeutet ('+hi.n+' Striche, längster '+hi.max.toFixed(2)+' m)');
// Erdbebenwand
const er=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.lv==='EG');w.type=Object.keys(CAD.WT).find(k=>CAD.WT[k].layers.some(l=>l[0]==='beton'));w.erdb=true;CAD.commit();return w.id});
const q=await zeig('l:EG',50);ok(/Keine Einlagen/.test(q.t)&&/Erdbeben/.test(q.t),'Erdbebenwand '+er+' angeschrieben und in der Legende');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
