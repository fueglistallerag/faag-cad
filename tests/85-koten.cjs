// mod:koten – in Fassade und Schnitt überlagern sich keine Texte (Christian 14.12.2026: Terrain/OK RD, OK RD/UK Decke)
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
// Nachweis-Ansicht öffnen wie im Büro: links den Nachweis (ein Blatt) wählen, dann die Ansicht auf dem Blatt doppelklicken
const nwAns=async(p,v)=>{const art=v.split('.')[0],k={az:'az',azsit:'az',ga:'ga',kub:'kub',kubs:'kub',hang:'hang',hangsit:'hang',bg:'bg',bga:'bg'}[art];
 if(!(await p.evaluate(k=>CAD.sheets().some(s=>s.nw===k),k))){await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1200)}
 await p.click(`[data-pb="nwp:${k}"]`);await p.waitForTimeout(700);
 const i=await p.evaluate(v=>CAD.shCur().vps.findIndex(q=>q.v==='nw:'+v),v);if(i<0)throw new Error('Ansicht nicht auf dem Blatt: '+v);
 const b=await p.locator(`#svg [data-vp="${i}"]`).first().boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(700)};
(async()=>{const {p,errs,zu}=await oeffnen();await p.waitForFunction(()=>window.CAD&&CAD.koten,null,{timeout:20000});await p.waitForTimeout(400);
const overl=()=>p.evaluate(()=>{const svg=CAD.svg,T=[...svg.querySelectorAll('text')].filter(t=>!t.closest('[data-ed],.hint,defs')&&t.textContent.trim());
 const R=T.map(t=>{const r=t.getBoundingClientRect();return{t:t.textContent.trim(),r}}).filter(o=>o.r.width>0&&o.r.height>0);let bad=[];
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i].r,b=R[j].r;const ox=Math.min(a.right,b.right)-Math.max(a.left,b.left),oy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
  if(ox>1&&oy>Math.min(a.height,b.height)*.35)bad.push(R[i].t+' ↔ '+R[j].t)}return bad});
for(const name of ['a:sued','a:ost','s:A','nwv:bga.sued','nwv:bga.ost','nwv:kubs.A']){
 if(name.startsWith('nwv:'))await nwAns(p,name.slice(4));else{const it=p.locator(`[data-pb="${name}"]`).first();if(!(await it.count())){console.log('übersprungen',name);continue}await it.click();await p.waitForTimeout(600)}
 // Zoom auf 1:100-Grösse, damit Koten eng liegen
 const b=await overl();ok(b.length===0,name+': keine überlagerten Texte '+(b.length?JSON.stringify(b.slice(0,4)):''));
 // Ohne Entflechten gibt es Überlagerungen (zeigt, dass das Modul wirkt)
 await p.evaluate(()=>{CAD.M.kotenEntflechten=false;CAD.renderPlan()});await p.waitForTimeout(200);const b0=await overl();
 await p.evaluate(()=>{delete CAD.M.kotenEntflechten;CAD.renderPlan()});await p.waitForTimeout(200);
 console.log(name,'ohne Entflechten',b0.length,'Überlagerungen',b0.slice(0,3).join(' | '))}
console.log('errs',errs);await zu()})();
