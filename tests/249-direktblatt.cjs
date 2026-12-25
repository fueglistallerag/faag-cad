// Probeausdruck Fassade (Christian 25.12.2026): Plankopf bleibt frei, Plannummer automatisch, Unterschriften nur bei der Baueingabe,
// UG unter Terrain gestrichelt, Höhenkoten mit Strich auf der Höhe, doppelte Plannummern melden
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
const ansicht=(v,sc)=>ev(([v,sc])=>{const [k,a]=v.split(':');if(k==='a'){CAD.M.ans=a;__cad.setView('ansicht')}else if(k==='s'){CAD.M.secA=a;__cad.setView('schnitt')}else{CAD.M.cur=a;__cad.setView('plan')}CAD.scale=sc;CAD.renderPlan()},[v,sc]);

// 1. Fassade ausgeben: eigenes Blatt, Ansicht bleibt offen
await ansicht('a:sued',50);
let r=await ev(()=>{const n0=CAD.sheets().length,m=CAD.sheetMarkup(),S=CAD.SHEET.S,n1=CAD.sheets().length;CAD.sheetMarkup();
 const [W,H]=CAD.shDim(S),v=S.vps[0],R=CAD.renderVP(v);
 return{neu:n1-n0,n2:CAD.sheets().length-n1,vm:CAD.viewMode,nr:S.nr,name:S.name,art:S.planart,unt:S.pk.unterschr,um:/Grundeigent/.test(m),strich:/>–<\/text>/.test(m)&&/Plannummer/.test(m)&&!m.includes('>'+S.nr+'<'),
  frei:v.x+R.w/2<=W-205||v.y+R.h/2<=H-85,rand:v.x-R.w/2>=0&&v.y-R.h/2>=0&&v.y+R.h/2<=H}});
ok(r.neu===1&&r.n2===0&&r.vm==='ansicht','Ausgabe legt genau ein Blatt an, die Fassade bleibt offen '+JSON.stringify(r));
ok(/^\d+$/.test(r.nr)&&!r.strich,'Plannummer automatisch: '+r.nr);
ok(r.frei&&r.rand,'Zeichnung läuft nicht in den Plankopf');
ok(r.art==='Werkplan'&&!r.unt&&!r.um,'Werkplan ohne Unterschriftenfelder');

// 2. 1:100 = Baueingabe mit Unterschriften, umgestellt auf Werkplan ohne
await ansicht('a:ost',100);
r=await ev(()=>{const a=CAD.sheetMarkup(),S=CAD.SHEET.S,art=S.planart,u=/Grundeigent/.test(a);S.planart='Werkplan';const b=/Grundeigent/.test(CAD.sheetMarkup());S.planart='Baueingabe';return{art,u,b,c:/Grundeigent/.test(CAD.sheetMarkup())}});
ok(r.art==='Baueingabe'&&r.u&&!r.b&&r.c,'Unterschriften nur bei der Baueingabe '+JSON.stringify(r));

// 3. Umriss unter Terrain gestrichelt, Koten mit Strich, Erdreich deckt die Höhenkette nicht zu
await ansicht('a:sued',50);await p.waitForTimeout(300);
r=await ev(()=>{const s=document.querySelector('#svg'),u=s.querySelector('[data-unterterrain]'),h=s.innerHTML;return{u:!!u&&!!u.getAttribute('stroke-dasharray')&&u.getAttribute('d').length>20,k:s.querySelectorAll('[data-kstrich]').length,
 ter:h.indexOf('#eef1e8'),ket:h.indexOf('data-hkette')}});
ok(r.u,'Umriss unter Terrain gestrichelt');ok(r.k>=2,'Höhenkoten mit Strich auf der Höhe ('+r.k+')');ok(r.ter>=0&&r.ket>r.ter,'Höhenkette liegt über dem Erdreich');
await ansicht('s:A',50);await p.waitForTimeout(200);
ok(await ev(()=>!document.querySelector('#svg [data-unterterrain]')),'Schnitt: geschnittene Bauteile bleiben ausgezogen');

// 4. Doppelte Plannummern: Meldung mit «Neu nummerieren»
r=await ev(()=>{const L=CAD.sheets();L[1].nr=L[0].nr;const n=CAD.newSheet('A3').nr,frei=L.filter(s=>s.nr===n).length===1;
 const f=CAD.hgFix.find(q=>q[1]==='Neu nummerieren'),c=CAD.HOOKS.checks.flatMap(h=>h()||[]).find(q=>f[0].test(q[1]));const t=c&&f[2](c);const N=CAD.sheets().map(s=>s.nr);return{frei,c:c&&c[1],t,eind:new Set(N).size===N.length}});
ok(r.frei,'neues Blatt nimmt nur eine freie Nummer');ok(!!r.c&&!!r.t&&r.eind,'doppelte Plannummer gemeldet und behoben '+JSON.stringify(r));
console.log('errs',errs.length,errs.slice(0,3));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.error(e);process.exit(1)});
