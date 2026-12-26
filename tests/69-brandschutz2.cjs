// mod:brandschutz2 – weitere VKF-Regeln in der Prüfliste: Fluchtweg bis ins Freie, Garage zum Wohnteil EI 30,
// Brandschutzabstand zum Nachbargebäude, Kamin bei grosser Feuerung; Angaben über der Prüfliste, Feuerwiderstand der Tür rechts.
const {oeffnen}=require('./hilfe.cjs');
const fail=[];const ok=(c,m)=>{if(!c){console.log('FEHLT: '+m);process.exitCode=1;fail.push(m)}};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const mine=()=>p.evaluate(()=>(CAD.CHK||[]).filter(c=>c[3]&&/ · Regel /.test(c[3])&&c[0]!=='i').map(c=>c[1]));
const L=()=>p.evaluate(()=>[...document.querySelectorAll('#checks .chk')].map(d=>d.textContent));
if(await p.isVisible('#sidetog'))await p.click('#sidetog');
// Ausgangsmodell: keine zusätzlichen Brandschutzmeldungen
let m=await mine();console.log('start',m);ok(m.length===0,'ohne Verstoss keine Meldung');
ok(await p.locator('[data-rbk="x:Grundlagen/Zone und Brandschutz"]').count()===1,'Register Grundlagen: Zone und Brandschutz');
// Modell verändern: Zimmer 1 wird Garage (Tür T2 zum Wohnen ohne EI 30), Nachbarhaus 1.3 m neben der Ostfassade,
// Atelier weit weg (Fluchtweg > 35 m)
await p.evaluate(()=>{const M=CAD.M;M.rooms.find(r=>r.name==='Zimmer 1').name='Garage';M.gel.geb.push({poly:[[11.5,0],[18,0],[18,8],[11.5,8]]});
 M.rooms.push({id:CAD.nid('R'),lv:'EG',name:'Atelier',nutz:'Wohnen',poly:[[40,0],[46,0],[46,6],[40,6]]});CAD.commit()});
await p.waitForTimeout(300);
// Angaben: grosse Feuerung (echte Bedienung)
await p.click('[data-rbk="x:Grundlagen/Zone und Brandschutz"]');await p.waitForTimeout(200);
ok(await p.isVisible('#bs2 [data-bs2k="feu"]'),'Feld Feuerung sichtbar');
await p.selectOption('#bs2 [data-bs2k="feu"]','gross');await p.waitForFunction(()=>/grosse Feuerung verlangt/.test(document.querySelector('#checks').textContent),null,{timeout:8000}).catch(()=>{});/* die Prüfung rechnet erst nach einer Pause (mod:tempo) */
ok(await p.evaluate(()=>CAD.M.pruef.bs2&&CAD.M.pruef.bs2.feu==='gross'),'Feuerung gespeichert');
let t=await L();console.log(t.filter(x=>/Regel|BSR|BSV|LRV/.test(x)).slice(0,10));
ok(t.some(x=>/Fehler:.*Atelier: Fluchtweg bis ins Freie 3\d\.\d\d m.*max\. 35 m.*VKF BSR 16-15/.test(x)),'Fluchtweg zu lang');
ok(t.some(x=>/Fehler:.*zwischen Garage und Wohnen\/Essen: ohne Brandschutz, mind\. EI 30/.test(x)),'Garage ohne EI 30-Tür');
ok(t.some(x=>/Fehler:.*Brandschutzabstand zu Nachbargebäude 1: 1\.3\d m, mind\. 4\.00 m/.test(x)&&/BSR 15-15/.test(x)),'Brandschutzabstand');
ok(t.some(x=>/Fehler:.*Kamin: OK .*grosse Feuerung verlangt/.test(x)&&/LRV Ziff\. 4\.2/.test(x)),'Kamin grosse Feuerung');
await p.screenshot({path:'/tmp/cadtest-bs2-1.png'});
// Klick auf die Garagenmeldung führt zur Tür, dort EI 30 wählen -> Meldung weg
await p.locator('#checks .chk',{hasText:'zwischen Garage'}).first().click();await p.waitForTimeout(400);
ok(await p.evaluate(()=>CAD.sel==='T2'),'Klick wählt Tür T2');
ok(await p.isVisible('#props [data-bs2="bsk"]'),'Feld Brandschutz an der Tür');
await p.selectOption('#props [data-bs2="bsk"]','EI30');await p.waitForTimeout(400);
ok(await p.evaluate(()=>CAD.M.open.find(o=>o.id==='T2').bsk==='EI30'),'Tür EI 30 gespeichert');
m=await mine();ok(!m.some(x=>/Garage/.test(x)),'Garagenmeldung weg nach EI 30');
await p.screenshot({path:'/tmp/cadtest-bs2-2.png'});
// Mehrfamilienhaus: Treppenhaus und Heizraum
await p.evaluate(()=>{const M=CAD.M;M.pruef.typ='mfh';M.rooms.find(r=>r.name==='Entrée').name='Treppenhaus';M.rooms.find(r=>r.name==='Küche').name='Heizung';CAD.commit()});
await p.waitForTimeout(300);m=await mine();console.log('mfh',m);
ok(m.some(x=>/zwischen Treppenhaus und Heizung: ohne Brandschutz, mind\. EI 30/.test(x)),'Tür zum Treppenhaus');
ok(m.some(x=>/zum Heizraum «Heizung»/.test(x)),'Heizraumtür');
// Verstösse beheben: keine Meldungen mehr
await p.evaluate(()=>{const M=CAD.M;M.pruef.typ='efh';M.rooms.find(r=>r.name==='Treppenhaus').name='Entrée';M.rooms.find(r=>r.name==='Heizung').name='Küche';
 M.gel.geb=[];M.rooms=M.rooms.filter(r=>r.name!=='Atelier');CAD.commit()});
await p.selectOption('#bs2 [data-bs2k="feu"]','klein');await p.waitForTimeout(400);
m=await mine();console.log('behoben',m);ok(m.length===0,'nach Beheben keine Meldung');
// Befehl
await p.fill('#cmd','brandschutz');await p.press('#cmd','Enter');await p.waitForTimeout(300);const an=await p.textContent('#ans');console.log('befehl',an);ok(/Brandschutz: keine weiteren Meldungen/.test(an),'Befehl brandschutz');
ok(errs.length===0,'keine Fehler');
console.log('errs',errs);await zu()})();
