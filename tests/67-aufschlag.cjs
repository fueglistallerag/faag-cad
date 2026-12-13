// Prüfung: Kamin im Türaufschlag → Fehler; ausserhalb → keine Meldung
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,zu,errs}=await oeffnen();
const r=await p.evaluate(()=>{const C=window.CAD,M=C.M;
 const d=M.open.find(o=>o.kind==='tuer'&&!o.art&&M.walls.find(w=>w.id===o.wall&&w.lv===M.cur));if(!d)return {err:'keine Tür'};
 const w=M.walls.find(x=>x.id===d.wall),P=C.aufschlag.swingPts(d,w);
 // Mitte des Schwenkbereichs
 const m=P[Math.floor(P.length*0.6)];
 const before=C.aufschlag.check().filter(c=>c[2]===d.id).length;
 M.kamine.push({id:'KT',x:m[0],y:m[1],b:.36,t:.36,ok:null,lv:M.cur});
 const hit=C.aufschlag.check().filter(c=>c[2]===d.id);
 M.kamine.find(k=>k.id==='KT').x+=20;
 const after=C.aufschlag.check().filter(c=>c[2]===d.id&&/KT|Kamin/.test(c[1])).length;
 M.kamine=M.kamine.filter(k=>k.id!=='KT');
 return {before,hit:hit.map(h=>h[0]+' '+h[1]),after}});
console.log(JSON.stringify(r));
if(r.err)errs.push(r.err);
if(!r.hit||!r.hit.length||!/^f .*Kamin steht im Aufschlag/.test(r.hit[0]))errs.push('kein Fehler bei Kamin im Aufschlag');else console.log('ok Kamin im Aufschlag gemeldet');
if(r.after)errs.push('Meldung bleibt, obwohl Kamin weg');else console.log('ok ausserhalb keine Meldung');
// Prüfliste zeigt es
const shown=await p.evaluate(()=>{const C=window.CAD,M=C.M;const d=M.open.find(o=>o.kind==='tuer'&&!o.art&&M.walls.find(w=>w.id===o.wall&&w.lv===M.cur));const w=M.walls.find(x=>x.id===d.wall);const P=C.aufschlag.swingPts(d,w),m=P[30];
 M.kamine.push({id:'KT2',x:m[0],y:m[1],b:.36,t:.36,ok:null});C.commit();
 return true});
await p.waitForTimeout(600);
const seen=await p.evaluate(()=>{window.CAD.checks();return document.querySelector('#checks').textContent.includes('im Aufschlag')});
if(!seen)errs.push('Meldung nicht in der Prüfliste sichtbar');else console.log('ok in der Prüfliste sichtbar');
const st=await p.evaluate(()=>{const C=window.CAD;const before=C.aufschlag.standard().length;C.WT.TST={name:'t',kurz:'t',layers:[['beton',.15]]};const w=C.M.walls[0],o=w.type;w.type='TST';const n=C.aufschlag.standard().filter(c=>c[2]===w.id&&/Beton 15/.test(c[1])).length;w.type=o;delete C.WT.TST;return {before,n}});
if(st.before!==0)errs.push('Standard-Hinweis im Beispiel: '+st.before);if(st.n!==1)errs.push('kein Hinweis bei Beton 15 cm');else console.log('ok Hinweis Beton unter 18 cm');
console.log('errs',errs);await zu()})();
