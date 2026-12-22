// Test 173 (Christian 22.12.2026: «Er macht im Dach auch einfach automatisch Schrägdach, obwohl wir da ein Flachdach planen»):
// Ein neues Projekt bekommt nie von selbst ein Schrägdach; der Befehl «Flachdach» setzt das Dach (früher fing ihn die Terrassen-Liste ab).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
// 1. Neues Projekt über «Neu» (Projektwahl leer)
await ev(()=>{const s=document.getElementById('proj');if(s){s.value='leer';s.dispatchEvent(new Event('change'))}else CAD.setModel(CAD.blank())});await W(600);
ok(await ev(()=>CAD.M.roof&&CAD.M.roof.typ==='flach'),'neues Projekt: Flachdach als Vorgabe ('+await ev(()=>CAD.M.roof&&CAD.M.roof.typ)+')');
ok(await ev(()=>CAD.blank().roof.typ==='flach'),'leeres Modell (KI, BAUZENTRO, Import): Flachdach');
// 2. Befehl im Suchfeld wie ein Mensch
const befehl=async t=>{await p.click('#cmd');await p.fill('#cmd',t);await p.keyboard.press('Enter');await W(500)};
await befehl('Satteldach');ok(await ev(()=>CAD.M.roof.typ==='sattel'),'Befehl «Satteldach» setzt ein Satteldach');
await befehl('Flachdach');ok(await ev(()=>CAD.M.roof.typ==='flach'),'Befehl «Flachdach» setzt wieder das Flachdach');
ok(!/Keine Terrasse/.test(await ev(()=>document.body.innerText)),'keine Terrassen-Antwort auf «Flachdach»');
// 3. Beispielhaus behält sein Satteldach
await ev(()=>CAD.setModel(CAD.sample()));await W(300);ok(await ev(()=>CAD.M.roof.typ==='sattel'),'Beispielhaus unverändert mit Satteldach');
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
