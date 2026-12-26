// Test 295 (mod:linieninnen, Christian 25.12.2026: «dicke Linien nach innen versetzen, so dass es keinen Absatz hat beim Fenster nach aussen und in der Decke nach oben»)
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let f=0;const ok=(c,t)=>{console.log((c?'  ok ':'  FEHLER ')+t);if(!c)f++};
await baueTesthaus(p);await p.evaluate(()=>{CAD.M.cur='EG';window.__cad.setView('plan');CAD.scale=50});await p.waitForTimeout(1200);
const g=await p.evaluate(()=>{const c=[...document.querySelectorAll('#plan svg g[clip-path^="url(#wli"]')];return {n:c.length,l:c.reduce((s,x)=>s+x.querySelectorAll('line').length,0),id:c[0]&&c[0].getAttribute('clip-path')}});
ok(g.n>=1&&g.l>10,'Grundriss: Randlinien der Wände nach innen geschnitten ('+g.n+' Gruppen, '+g.l+' Linien)');
await p.evaluate(()=>CAD.redraw&&CAD.redraw());await p.waitForTimeout(400);
const g2=await p.evaluate(()=>{const c=document.querySelector('#plan svg g[clip-path^="url(#wli"]');return c&&c.getAttribute('clip-path')});ok(g2===g.id,'gleiche Zeichnung, gleiche Kennung (kein Flackern beim Neuzeichnen)');
await p.evaluate(()=>{window.__cad.setView('schnitt')});await p.waitForTimeout(1500);
const s=await p.evaluate(()=>{const u=[...document.querySelectorAll('[data-s2um]')];return {n:u.length,clip:u.filter(x=>x.getAttribute('clip-path')).length}});
ok(s.n===0||s.clip===s.n,'Schnitt: dicke Umrisse innerhalb des Bauteils ('+s.clip+'/'+s.n+')');
console.log('errs',JSON.stringify(errs));if(f||errs.length)process.exitCode=1;await zu()})();
