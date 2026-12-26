// mod:pruefung – Regelprüfung: Grundlagen einstellen, Meldungen mit Quelle, Filter, Klick führt zum Bauteil, Bericht
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLT: '+m);process.exitCode=1;fail.push(m)}};const fail=[];
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const L=()=>p.evaluate(()=>[...document.querySelectorAll('#checks .chk')].map(d=>d.textContent));
let t=await L();console.log('start',t.length,t.slice(0,4));
if(await p.isVisible('#sidetog'))await p.click('#sidetog');// mod:oberflaeche: rechte Spalte ist ohne Auswahl eingeklappt
ok(!await p.$('#pq [data-pa="set"]')&&!await p.$('#pq [data-pa="rep"]'),'rechts nur die Prüfung, ohne Einstellungen und Bericht');/* mod:spalte */
ok(t.some(x=>/IVHB|BNO|BauV AG/.test(x)),'Quelle in der Liste');
// Grundlagen öffnen und einstellen (echte Klicks/Eingaben)
await p.click('[data-rbk="x:Grundlagen/Zone und Brandschutz"]');await p.waitForTimeout(200);
await p.selectOption('#pqs [data-pk="gem"]','berikon');await p.waitForTimeout(300);
await p.selectOption('#pqs [data-pk="zone"]','W2');await p.waitForTimeout(300);
await p.click('#pqs [data-pk="parz"]');await p.keyboard.type('300');await p.keyboard.press('Tab');await p.waitForTimeout(800);
await p.click('#pqs [data-pk="ter"]');await p.keyboard.type('-0.3');await p.keyboard.press('Tab');await p.waitForTimeout(800);await p.evaluate(()=>{if(CAD.grundlagen.offen)CAD.grundlagen.schliessen()});
t=await L();console.log(t.filter(x=>/AZ|höhe|Kniestock|Vollgeschoss|Länge/.test(x)));
ok(t.some(x=>/Fehler: Nachweis AZ: .* überschritten \(AZ 0\.\d+ bei 300\.00 m²/.test(x))&&!t.some(x=>/AZ 0\.\d+ \(/.test(x)),'AZ-Fehler bei kleiner Parzelle, nur eine AZ-Meldung (aus dem Nachweis)');
ok(t.some(x=>/Gesamthöhe .* m/.test(x)&&/IVHB Ziff\. 5\.1/.test(x)),'Gesamthöhe geprüft');
ok(t.some(x=>/Kniestock/.test(x)&&/BauV AG § 24/.test(x)),'Kniestock');
ok(await p.evaluate(()=>CAD.M.pruef.zone==='W2'&&CAD.M.pruef.parz==='300'),'Einstellung gespeichert');
// Dachneigung > 45°
await p.evaluate(()=>{CAD.M.roof.neig=50;CAD.commit()});await p.waitForTimeout(800);// mod:hintergrund: Prüfung rechnet ~300 ms nach der Änderung im Leerlauf
t=await L();ok(t.some(x=>/Dachneigung 50° über 45°/.test(x)),'Dachneigung');
await p.evaluate(()=>{CAD.M.roof.neig=35;CAD.commit()});
// Mehrfamilienhaus: VKF und SIA 500
await p.evaluate(()=>{CAD.M.symbole=[{lv:'EG',x:4.95,y:6.3,b:2,t:3}]});// Apparate füllen das Bad
await p.click('[data-rbk="x:Grundlagen/Zone und Brandschutz"]');await p.selectOption('#pqs [data-pk="typ"]','mfh');await p.waitForTimeout(800);await p.evaluate(()=>{if(CAD.grundlagen.offen)CAD.grundlagen.schliessen()});
t=await L();console.log(t.filter(x=>/VKF|BSV|SIA 500/.test(x)).slice(0,8));
ok(t.some(x=>/Fluchtweg/.test(x)),'Fluchtweg');ok(t.some(x=>/SIA 500:2009 Ziff/.test(x)),'SIA 500 Freiflächen (mod/rollstuhl.js)');ok(t.some(x=>/Lift/.test(x)),'Lift-Hinweis');
await p.screenshot({path:'/tmp/cadtest-pq1.png'});
// Filter: Hinweise aus
await p.click('#pq [data-pf="i"]');await p.waitForTimeout(200);t=await L();ok(t.length&&!t.some(x=>x.startsWith('Hinweis')),'Filter Hinweis');
await p.click('#pq [data-pf="w"]');await p.waitForTimeout(200);t=await L();ok(t.every(x=>x.startsWith('Fehler')),'Filter Warnung');
await p.click('#pq [data-pf="w"]');await p.waitForTimeout(200);
// Klick auf eine Meldung mit Bauteil führt dorthin
const idx=await p.evaluate(()=>{const ds=[...document.querySelectorAll('#checks .chk')];return ds.findIndex(d=>{const c=CAD.CHK[d.dataset.i];return c&&c[2]&&!String(c[2]).startsWith('lv:')&&/SIA 500:2009 Ziff/.test(c[3]||'')})});
ok(idx>=0,'Meldung mit Bauteil');
const want=await p.evaluate(i=>CAD.CHK[document.querySelectorAll('#checks .chk')[i].dataset.i][2],idx);
await p.locator('#checks .chk').nth(idx).click();await p.waitForTimeout(300);
ok(await p.evaluate(w=>CAD.sel===w,want),'Klick wählt Bauteil '+want);
// Bericht
await p.evaluate(()=>{window.print=()=>{window.__pr=1}});
await p.click('#rbAus [data-skop],button:has-text("Schlusskontrolle")');await p.click('[data-skpb]');await p.waitForTimeout(300);
const rep=await p.evaluate(()=>[window.__pr,document.querySelector('#pqrep')&&document.querySelector('#pqrep').innerText.slice(0,300),document.querySelectorAll('#pqrep tr').length]);console.log('bericht',rep);
ok(rep[0]===1&&/Prüfbericht/.test(rep[1])&&rep[2]>5,'Bericht');
// Befehlszeile
await p.fill('#cmd','prüfen');await p.click('#go');await p.waitForTimeout(500);
ok(/Prüfung: \d+ Fehler/.test(await p.textContent('#ans')),'Befehl prüfen');
await p.click('#pq [data-pf="i"]');await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/cadtest-pq2.png'});
console.log('fail',fail);
console.log('errs',fail.length?fail:errs);await zu()})();
