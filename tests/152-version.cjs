// Versionsanzeige unten in der Statusleiste
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
await p.waitForSelector('#bzver');const t=await p.textContent('#bzver');
const ok=/^Stand \d\d\.\d\d\.\d{4} \d\d:\d\d$/.test(t);if(!ok)console.log('FEHLER Version',t);
const v=await p.evaluate(()=>{const r=document.getElementById('bzver').getBoundingClientRect();return r.width>20&&r.height>5});if(!v)console.log('FEHLER Version nicht sichtbar');
console.log('errs',JSON.stringify(errs.concat(ok&&v?[]:['version'])));await zu()})();
