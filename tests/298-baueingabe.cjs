// Test 298 (Christian 25.12.2026: «Die Pläne für die Baueingabe sollten auch automatisch erstellt werden … Grundrisse, Schnitt, Fassade, wenn möglich auf einen Plan.»)
// Erfundenes Testhaus, Klick links «+ Baueingabepläne erzeugen»: ein Blatt 1:100 mit allen Grundrissen, Fassaden und Schnitten,
// kleinstes Format, nichts überlappt, nichts im Plankopf, Plan als Baueingabe (Unterschriften), Nachweispläne dazu; zweiter Klick legt nichts doppelt an.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await baueTesthaus(p);await p.reload();await p.waitForFunction(()=>window.__cadStart,null,{timeout:40000});await p.waitForTimeout(2000);
const n0=await p.evaluate(()=>CAD.sheets().length);
await p.click('[data-pb="beall:"]');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const C=CAD,S=C.sheets().find(s=>s.be==='alle');if(!S)return{keins:true,be:C.sheets().filter(s=>s.be).map(s=>s.be)};
 const [W,H]=C.shDim(S);const box=S.vps.map(v=>{const m=C.renderVP(v);return{v:v.v,sc:v.sc,x0:v.x-m.w/2,x1:v.x+m.w/2,y0:v.y-m.h/2,y1:v.y+m.h/2}});
 return{fmt:S.fmt,W,H,planart:S.planart,cur:C.M.curSheet===S.id,mode:C.viewMode,views:S.vps.map(v=>v.v),box,lv:C.M.levels.map(l=>'l:'+l.id),nw:C.sheets().filter(s=>s.nw).length,n:C.sheets().length}});
ok(!r.keins,'Blatt «Grundrisse, Fassaden, Schnitte» angelegt '+JSON.stringify(r.be||''));
if(!r.keins){
 ok(r.lv.every(k=>r.views.includes(k)),'alle Grundrisse auf dem Blatt: '+r.views.join(' '));
 ok(['a:nord','a:ost','a:sued','a:west'].every(k=>r.views.includes(k)),'alle vier Fassaden');
 ok(r.box.every(b=>b.sc===100),'alles 1:100');
 ok(/^A[0-3]$/.test(r.fmt),'Format '+r.fmt+' ('+r.W+'×'+r.H+')');
 const ub=[];for(let i=0;i<r.box.length;i++)for(let j=i+1;j<r.box.length;j++){const a=r.box[i],b=r.box[j];if(a.x0<b.x1-1&&b.x0<a.x1-1&&a.y0<b.y1-1&&b.y0<a.y1-1)ub.push(a.v+'/'+b.v)}
 ok(!ub.length,'keine Ansicht überlappt eine andere '+ub.join(' '));
 ok(r.box.every(b=>b.x0>=0&&b.y0>=0&&b.x1<=r.W&&b.y1<=r.H),'alles auf dem Blatt');
 ok(r.box.every(b=>!(b.x1>r.W-215&&b.y1>r.H-100)),'nichts im Plankopf');
 ok(r.planart==='Baueingabe','Planart Baueingabe (Unterschriftenfelder)');
 ok(r.cur&&r.mode==='layout','Blatt ist geöffnet');
 const g=await p.evaluate(()=>{const s=document.querySelector('#svg').innerHTML;return{unt:/Bauherrschaft/.test(s),txt:(document.body.textContent.match(/\d+ Grundrisse, Fassaden, Schnitte/)||[''])[0]}});
 ok(g.unt,'Unterschrift Bauherrschaft im Plankopf');ok(!!g.txt,'links unter «Baueingabe» aufgeführt: '+g.txt);
 await p.screenshot({path:'/tmp/t298-blatt.png'});
 await p.click('[data-pb="beall:"]');await p.waitForTimeout(1500);
 const n2=await p.evaluate(()=>({n:CAD.sheets().length,alle:CAD.sheets().filter(s=>s.be==='alle').length}));
 ok(n2.n===r.n&&n2.alle===1,'zweiter Klick legt nichts doppelt an ('+r.n+' → '+n2.n+')');
 ok(r.n>n0&&r.nw>0,'Blätter dazu: '+n0+' → '+r.n+', davon Nachweise '+r.nw);
}
await zu();if(fehler.length)console.log('FEHLER',fehler.length);console.log('errs',JSON.stringify(errs))})();
