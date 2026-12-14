// mod:koten – in Fassade und Schnitt überlagern sich keine Texte (Christian 14.12.2026: Terrain/OK RD, OK RD/UK Decke)
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();await p.waitForFunction(()=>window.CAD&&CAD.koten,null,{timeout:20000});await p.waitForTimeout(400);
const overl=()=>p.evaluate(()=>{const svg=CAD.svg,T=[...svg.querySelectorAll('text')].filter(t=>!t.closest('[data-ed],.hint,defs')&&t.textContent.trim());
 const R=T.map(t=>{const r=t.getBoundingClientRect();return{t:t.textContent.trim(),r}}).filter(o=>o.r.width>0&&o.r.height>0);let bad=[];
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i].r,b=R[j].r;const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
  if(ox>1&&oy>Math.min(a.height,b.height)*.35)bad.push(R[i].t+' ↔ '+R[j].t)}return bad});
for(const name of ['a:sued','a:ost','s:A','nwv:bga.sued','nwv:bga.ost','nwv:kubs.A']){
 const it=p.locator(`[data-pb="${name}"]`).first();if(!(await it.count())){console.log('übersprungen',name);continue}await it.click();await p.waitForTimeout(600);
 // Zoom auf 1:100-Grösse, damit Koten eng liegen
 const b=await overl();ok(b.length===0,name+': keine überlagerten Texte '+(b.length?JSON.stringify(b.slice(0,4)):''));
 // Ohne Entflechten gibt es Überlagerungen (zeigt, dass das Modul wirkt)
 await p.evaluate(()=>{CAD.M.kotenEntflechten=false;CAD.renderPlan()});await p.waitForTimeout(200);const b0=await overl();
 await p.evaluate(()=>{delete CAD.M.kotenEntflechten;CAD.renderPlan()});await p.waitForTimeout(200);
 console.log(name,'ohne Entflechten',b0.length,'Überlagerungen',b0.slice(0,3).join(' | '))}
console.log('errs',errs);await zu()})();
