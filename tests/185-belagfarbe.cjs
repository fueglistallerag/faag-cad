// Test 185 (Christian 22.12.2026): Belag im Raumstempel bestimmt die Bodenfarbe (Parkett ab 1:20); Reduit im Wohngeschoss Platten, im UG Zementüberzug
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const r=await p.evaluate(()=>{const C=window.CAD;const eg=C.M.levels.find(l=>Math.abs(l.z)<.01)||C.M.levels[0];
 const rs=C.M.rooms.filter(r=>r.lv===eg.id);const a=rs[0],b=rs[1];a.nutz='Abstellen';delete a.fb;b.nutz='Wohnen';delete b.fb;C.setLevel?C.setLevel(eg.id):(C.M.cur=eg.id);C.commit();C.pv.s=Math.min(C.pv.s,60);C.renderPlan();
 const col=id=>{const e=document.querySelector(`#svg polygon[data-id="${id}"]`);return e&&e.getAttribute('fill')};
 const S=t=>{[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t).click();C.renderPlan()};const c50=col(b.id);S('1:20');const o={c50,reduit:C.bwd(a)[0],cR:col(a.id),cW:col(b.id)};a.fb='Parkett';C.commit();C.renderPlan();o.cRp=col(a.id);
 const ug=C.M.levels.find(l=>l.z<-.5);if(ug){const x={lv:ug.id,nutz:'Abstellen'};o.ug=C.bwd(x)[0]}return o});
chk(r.reduit==='Platten','Reduit im Wohngeschoss: Platten ('+r.reduit+')');
chk(r.cR==='#eef0f1'&&r.cW==='#f3e3c8','Platten grau, Parkett hellbraun ('+r.cR+' / '+r.cW+')');
chk(r.cRp===r.cW,'Belag auf Parkett geändert: gleiche Farbe wie die anderen Parkettböden ('+r.cRp+')');
chk(r.c50==='#fff','Baustellenplan 1:50 ohne Holzfarbe (Christian 25.12.2026)');
if(r.ug)chk(r.ug==='Zementüberzug','Reduit im UG: Zementüberzug');
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
