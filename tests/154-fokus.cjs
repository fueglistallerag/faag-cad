// Wer in einem frisch geöffneten Fenster sofort in ein Feld tippt, bleibt in diesem Feld: der Cursor springt nicht nachträglich
// ins erste Feld (Projektdaten: Adresse landete im Projektnamen, davon wurde Test 76 zufällig rot, 21.12.2026).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,m)=>{console.log(c?'ok':'FEHLER',m);if(!c)errs.push('FEHLT: '+m)};
try{
await p.click('#pjname');await p.waitForSelector('#pkDlg [data-pkedit]');
const n0=await p.evaluate(()=>CAD.pkGet().projekt);
// im selben Augenblick wie das Öffnen ins Feld Adresse, danach warten, bis eine Verzögerung längst abgelaufen wäre
await p.evaluate(()=>{document.querySelector('#pkDlg [data-pkedit]').click();window.__f0=document.activeElement.dataset.pkf;document.querySelector('[data-pkf="adresse"]').focus()});
ok(await p.evaluate(()=>window.__f0)==='projekt','Projektdaten: Cursor steht sofort im ersten Feld');
await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.activeElement.dataset.pkf)==='adresse','Cursor bleibt im Feld Adresse');
await p.keyboard.type('Musterstrasse 5');await p.click('#pkOk');await p.waitForTimeout(100);
const g=await p.evaluate(()=>[CAD.pkGet().adresse,CAD.pkGet().projekt]);ok(/Musterstrasse 5$/.test(g[0])&&g[1]===n0,'Adresse im Feld Adresse, Projektname unverändert '+JSON.stringify(g));
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
