// Test 240 (mod:legende, Vergleich Ausführungspläne 597/617 vom 24.12.2026): Werkplan 1:50 trägt Materiallegende, Abkürzungen, Koten-
// symbole und Standardtexte von selbst; im Baugesuch nicht. Bürotext gilt für alle Pläne, Stempel VORABZUG, grüne Masse nur bis 1:50.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await baueTesthaus(p);await p.reload();await p.waitForFunction(()=>window.__cadStart,null,{timeout:40000});await p.waitForFunction(()=>window.CAD.legende&&window.CAD.werk50);
await p.addStyleTag({content:'#opP{display:none!important}'});
const blatt=(v,sc,f)=>p.evaluate(([v,sc,f])=>{const C=CAD,S=C.newSheet('A1');S.vps=[{id:'v1',v,sc,x:260,y:300}];if(f)Object.assign(S,f);C.M.curSheet=S.id;const h=C.paperSvg(S,true);const d=document.createElement('div');d.innerHTML='<svg>'+h+'</svg>';return{h,t:[...d.querySelectorAll('text')].map(x=>x.textContent).join('\n'),pk:Object.assign({},S.pk),id:S.id}},[v,sc,f]);
const g=await blatt('l:EG',50);
ok(/Backstein/.test(g.t)&&/Wärmedämmung/.test(g.t),'Legende nennt die Materialien des Grundrisses');
ok(!/Erdreich/.test(g.t),'Erdreich steht nicht in der Legende des Grundrisses');
ok(/F\.ST\./.test(g.t)&&/fertig Sturz/.test(g.t)&&/OK rohe Höhe/.test(g.t)&&/OK fertige Höhe/.test(g.t),'Abkürzungen und Kotensymbole');
ok(/Rohbaumasse/.test(g.t),'Standardtext auf dem Werkplan');
ok(!g.pk.unterschr,'Unterschriften gehören zur Baueingabe');
ok(g.h.includes('#008000'),'Masse grün');
const s=await blatt('s:A',50);ok(/Erdreich/.test(s.t)&&/Ortbeton/.test(s.t),'Schnitt: Erdreich und Beton in der Legende');
const b=await blatt('l:EG',100);ok(!/Rohbaumasse/.test(b.t)&&!/rohe Höhe/.test(b.t),'1:100: keine Werkplan-Texte');ok(b.h.includes('#008000'),'1:100: Masse grün (Christian 25.12.2026)');
await p.evaluate(()=>CAD.legende.textSet('stdtext','Eigener Bürotext für den Test.'));
const e=await blatt('l:OG',50);ok(/Eigener Bürotext/.test(e.t)&&!/Rohbaumasse/.test(e.t),'geänderter Bürotext gilt auf jedem Werkplan');
const v=await blatt('l:EG',50,{status:'vorab',vdat:'24.12.2026'});ok(v.t.includes('VORABZUG '+await p.evaluate(()=>new Date().toLocaleDateString('de-CH'))),'Stempel VORABZUG mit Datum der Ausgabe');
const a4=await p.evaluate(()=>{const C=CAD,S=C.newSheet('A4');S.hoch=true;S.vps=[{id:'v1',v:'l:EG',sc:50,x:60,y:100}];C.paperSvg(S,true);return C.legende.fehlt(S)});ok(a4.includes('Standardtexte'),'zu schmales Blatt: Hinweis statt stiller Lücke '+a4);
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
