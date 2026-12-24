// Test 224 (mod:fassmass, Plankontrolle 911 A12 24.12.2026: «Fassaden haben keine Horizontalmasse und keine Materialangaben»).
// Testhaus öffnen, Fassade Süd und Ost: Gesamtlänge als Masskette unter dem Terrain, Material aus dem Wandtyp, Titel unter den Massen,
// auf dem Planblatt mitgedruckt, im Schnitt keine Fassadenmasse.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await baueTesthaus(p);await p.reload();await p.waitForFunction(()=>window.__cadStart,null,{timeout:40000});await p.waitForTimeout(2500);
await p.addStyleTag({content:'#opP{display:none!important}'});
for(const a of ['sued','ost']){await p.evaluate(a=>{CAD.M.ans=a;window.__cad.setView('ansicht')},a);await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const g=document.querySelector('#plan svg [data-fassmass]');if(!g)return null;const nums=[...g.querySelectorAll('text:not([data-fassmat])')].map(t=>t.textContent);
  const mat=[...g.querySelectorAll('[data-fassmat]')].map(t=>t.textContent);const gb=g.getBBox();const ti=[...document.querySelectorAll('#plan svg text.hint')].find(t=>/Fassade/.test(t.textContent));
  return{nums,mat,unten:gb.y+gb.height,titel:ti?ti.getBBox().y:null}});
 ok(!!r,a+': Massketten gezeichnet');if(!r)continue;
 ok(r.nums.length>=1&&r.nums.every(t=>/^\d+(\.\d+)?[⁵]?$/.test(t)||/^\d/.test(t)),a+': Masszahlen '+r.nums.join(' '));
 ok(r.mat.length>=1,a+': Material angeschrieben '+r.mat.join(', '));
 ok(r.titel!==null&&r.titel>=r.unten-1,a+': Titel unter den Massketten ('+r.titel+' >= '+r.unten+')');
 await p.screenshot({path:'/tmp/t224-'+a+'.png'})}
await p.evaluate(()=>window.__cad.setView('schnitt'));await p.waitForTimeout(1000);
ok(!(await p.$('#plan svg [data-fassmass]')),'Schnitt: keine Fassadenmasse');
await p.evaluate(()=>{CAD.M.ans='sued';window.__cad.setView('ansicht')});await p.waitForTimeout(800);await p.evaluate(()=>CAD.planblatt());await p.waitForTimeout(1500);
ok(await p.evaluate(()=>!!document.querySelector('#plan svg [data-fassmass]')),'Planblatt: Massketten mitgedruckt');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
