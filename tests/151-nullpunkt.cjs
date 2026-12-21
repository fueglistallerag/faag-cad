// Test 151 (mod:grundlagen Höhenbezug): «±0.00 = OK FB EG = … m ü. M.» in den Grundlagen; EG verschieben → alles darüber mit,
// Frage «±0.00 mitverschieben?»; Kote im Schnitt zeigt ±0.00 bzw. +0.30; ±0.00 in m ü. M. direkt an der Kote im Schnitt eintippen.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(500);
const L0=await ev(()=>CAD.M.levels.map(l=>[l.id,l.z,l.h]));
await p.click('#rb [data-rbtab="6"]');await W(300);
ok(await p.locator('#grP [data-gr="nn"]').count()===1,'Grundlagen: Feld ±0.00 = OK FB EG (m ü. M.)');
await p.fill('#grP [data-gr="nn"]','444.10');await p.locator('#grP [data-gr="nn"]').press('Enter');await W(200);
ok(await ev(()=>Math.abs(CAD.GEL.G().ref+CAD.kz0()-444.10)<1e-6),'±0.00 eingetippt: 444.10 m ü. M.');
// EG um 30 cm nach oben
await p.fill('#grP [data-gr="z:EG"]','+0.30');await p.locator('#grP [data-gr="z:EG"]').press('Enter');await W(300);
const L1=await ev(()=>CAD.M.levels.map(l=>[l.id,l.z,l.h]));
ok(L1.every((l,i)=>Math.abs(l[1]-L0[i][1]-(L0[i][1]>=0?.3:0))<1e-6||(L0[i][1]<0&&Math.abs(l[2]-L0[i][2]-.3)<1e-6)),'EG +0.30: EG und alles darüber verschoben '+JSON.stringify(L1));
ok(await p.locator('#grP [data-grfrage]').count()===1,'Frage «±0.00 mitverschieben?»');
await p.click('#grP [data-grb="nnbleibt"]');await W(200);
await p.click('#grP [data-grb="x"]');await p.click('[data-pb="s:A"]');await W(500);
ok(await ev(()=>/^\+0\.30/.test(document.querySelector('#svg [data-tx="nn:EG:abs"]').textContent)),'Nein: EG im Schnitt +0.30 '+await ev(()=>document.querySelector('#svg [data-tx="nn:EG:abs"]').textContent));
// Ja: ±0.00 auf OK FB EG
await p.click('#rb [data-rbtab="6"]');await W(300);await p.click('#grP [data-grb="nnmit"]');await W(200);await p.click('#grP [data-grb="x"]');await W(300);
const t=await ev(()=>document.querySelector('#svg [data-tx="nn:EG:abs"]').textContent);
ok(/^±0\.00 = 444\.40/.test(t),'Ja: EG ±0.00 = 444.40 m ü. M. ('+t+')');
// direkt an der Kote im Schnitt eintippen
const b=await p.locator('#svg [data-tx="nn:EG:abs"]').boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await W(150);
await p.keyboard.press('Control+A');await p.keyboard.type('445.00');await p.keyboard.press('Enter');await W(300);
ok(await ev(()=>/^±0\.00 = 445\.00/.test(document.querySelector('#svg [data-tx="nn:EG:abs"]').textContent)),'Kote im Schnitt: ±0.00 = 445.00 eingetippt');
// Rückgängig bis vor die Verschiebung
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
