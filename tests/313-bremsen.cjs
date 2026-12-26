// Test 313: Keine Ansicht wird plötzlich zur Bremse (Christian 25.12.2026: «Bewegt sich stockt 10s, bewegt sich wieder»).
// Zeichnet jeden Plan des grossen Testprojekts mehrmals und vergleicht das schnellste Bild mit einer festen Rechenaufgabe auf demselben
// Rechner (Verhältnis statt Sekunden, darum gleich auf schnellen und langsamen Rechnern). Die Grenze liegt beim 2.5- bis 4-Fachen von heute:
// rot heisst, ein neues Modul rechnet beim Zeichnen ein Mehrfaches. Verursacher suchen: Profil im Browser, mod/README.md «Tempo».
const {oeffnen}=require('./hilfe.cjs');const T=require('./tempo-modell.cjs');
const GRENZE={plan:2.5,schnitt:4.5,ansicht:4,sit:2};
(async()=>{const {p,errs,zu}=await oeffnen();let bad=0;const ok=(b,t)=>{console.log(b?'  ok':'  FEHLER',t);if(!b)bad++};
const ev=(f,a)=>p.evaluate(f,a);await ev(T.bauen);await p.waitForTimeout(1000);
await ev(()=>{window.EICH=()=>{const t=performance.now(),d=document.createElementNS('http://www.w3.org/2000/svg','svg');d.style.cssText='position:absolute;left:-9999px;width:800px;height:600px';document.body.appendChild(d);
  let h='';for(let i=0;i<4000;i++)h+=`<g><path d="M${i%90} ${i%70}L${i%50+9} ${i%30+7}L3 ${i%11}Z" fill="#ccc" stroke="#111"/><text x="${i%99}" y="9">${i}</text></g>`;d.innerHTML=h;let s=0;for(const x of d.querySelectorAll('path'))s+=x.getBBox().width;
  for(let i=0;i<3e6;i++)s+=Math.hypot(i%7,i%5);d.remove();window.EICHS=s;return performance.now()-t};
 window.BILD=()=>{CAD.pv.cx+=.013;const t=performance.now();CAD.renderPlan();return performance.now()-t}});
const V=[['Grundriss 1:100','plan',"l:OG",100],['Grundriss 1:50','plan',"l:OG",50],['Schnitt 1:100','schnitt',"s:A",100],['Schnitt 1:50','schnitt',"s:A",50],['Fassade','ansicht',"a:sued",100],['Fassade 1:50','ansicht',"a:ost",50],['Situation','sit',"sit:A",100]];
for(const [n,vm,pb,sc] of V){await p.click(`#pbtree [data-pb="${pb}"]`);await p.waitForTimeout(500);
 const r=await ev(([sc,pb])=>{CAD.scale=sc;let b=1e9,e=1e9;for(let i=0;i<6;i++){e=Math.min(e,EICH());b=Math.min(b,BILD())}return[b,e,CAD.viewMode]},[sc,pb]);const k=r[0]/r[1];
 ok(r[2]===vm&&k<GRENZE[vm],`${n}: Bild ${Math.round(r[0])} ms, Aufgabe ${Math.round(r[1])} ms, Verhältnis ${k.toFixed(2)} (höchstens ${GRENZE[vm]})`)}
if(bad)errs.push(bad+' Fehler');console.log('errs',JSON.stringify(errs));await zu();if(bad)process.exit(1)})();
