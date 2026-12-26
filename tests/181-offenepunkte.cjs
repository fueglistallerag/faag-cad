// mod:offenepunkte + eigene Startfragen (Christian 22.12.2026: «Jedes Mal, wenn ich den Plan öffne, soll die Frageliste wieder kommen, falls
// sie noch nicht abgehökelt ist … Notizen machen zum Plan»; «Wenn ich noch eine Frage habe … dann soll die überall dann vorkommen»).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(1500);ok(!(await p.locator('#opP').count()),'Beispielhaus: Offene Punkte kommen nicht von selbst');
// Eigene Frage fürs Büro ergänzen (ohne BAUZENTRO: im Browser)
await p.fill('#cmd','startfragen');await p.press('#cmd','Enter');await W(300);
await p.click('#sfP [data-sfneu="auf"]');await p.fill('#sfNF','Lift gewünscht?');await p.fill('#sfNA','ja, nein');await p.click('#sfP [data-sfneu="ok"]');await W(400);
ok(await ev(()=>/Lift gewünscht\?/.test(document.querySelector('#sfP').textContent)&&document.querySelectorAll('#sfP [data-sfe]').length===2),'eigene Frage mit zwei Antworten erscheint');
ok(await ev(()=>JSON.parse(localStorage.getItem('bzcad-startfragen-buero')).fragen[0].frage==='Lift gewünscht?'),'ohne BAUZENTRO im Browser gespeichert');
await p.click('#sfP [data-sfzu]');await W(200);
// neues Projekt: dieselbe eigene Frage ist da, Antwort gilt nur hier
await ev(()=>CAD.RB.datei.neu('leer'));await W(900);
ok(await p.locator('#sfP').isVisible()&&await ev(()=>/Lift gewünscht\?/.test(document.querySelector('#sfP').textContent)),'neues Projekt: eigene Frage kommt auch hier');
await p.click('#sfP [data-sf="dach:flach"]');await p.click('#sfP [data-sfe] >> text=ja');await p.click('#sfP [data-sfok]');await W(400);
ok(await ev(()=>Object.entries(CAD.M.start.a).some(([k,v])=>k.startsWith('b_lift')&&v==='ja')),'Antwort auf die eigene Frage im Projekt gespeichert');
ok(await ev(()=>/1 eigene Frage beantwortet/.test(document.querySelector('#ans').textContent)),'Meldung nennt die eigene Frage');
// Offene Punkte: EG-Kote provisorisch, Notiz anlegen, abhaken
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G();g.ref=441.2;g.refProv=true;CAD.commit()});await W(200);
const v0=await ev(()=>CAD.VER);
await p.click('#rb [data-rbtab]:has-text("Grundlagen")');await W(200);await p.click('#rb [data-rbk="x:Grundlagen/Offene Punkte"]');await W(300);
ok(await p.locator('#opP').isVisible(),'Grundlagen › Offene Punkte öffnet das Fenster');
ok(await ev(()=>CAD.VER)===v0,'Öffnen ändert die Zeichnung nicht');
ok(await ev(()=>/EG-Kote \(±0\.00\) noch nicht bestätigt: 441\.20/.test(document.querySelector('#opP').textContent)),'EG-Kote provisorisch als offener Punkt');
// Werkleitungsauskunft älter als 3 Monate (Christian 26.12.2026), Datum aus dem Kanalisations-Import (M.kanal.wl[].datum)
ok(await ev(()=>{const alt=new Date();alt.setMonth(alt.getMonth()-4);const d=alt.toISOString().slice(0,10),n=new Date().toISOString().slice(0,10);
 CAD.M.kanal=Object.assign({},CAD.M.kanal||{},{wl:[{med:'swisscom',datum:d,imp:'a'},{med:'upc',datum:n,imp:'b'},{med:'swisscom',datum:null,imp:'c'}]});
 const L=CAD.offenePunkteWl();return L.length===1&&/Swisscom vom \d\d\.\d\d\.\d{4} ist älter als 3 Monate/.test(L[0].t)}),'Swisscom-Auskunft älter als 3 Monate gemeldet, frische Sunrise nicht');
ok(await ev(()=>{CAD.M.kanal.wl.push({med:'swisscom',datum:new Date().toISOString().slice(0,10)});return CAD.offenePunkteWl().length===0}),'neuere Swisscom-Auskunft: keine Meldung mehr');
await ev(()=>{CAD.M.kanal.wl[0].datum='2026-01-05';CAD.M.kanal.wl.pop()});await p.click('#opP [data-opzu], #opP [data-op="zu"]').catch(()=>{});await W(100);
await p.click('#rb [data-rbk="x:Grundlagen/Offene Punkte"]').catch(()=>{});await W(300);
ok(await ev(()=>/Werkleitungen[\s\S]*Swisscom vom 05\.01\.2026/.test(document.querySelector('#opP').textContent)),'Fenster zeigt die Werkleitungen als eigenen Abschnitt');
await ev(()=>{delete CAD.M.kanal.wl});
await p.fill('#opNeu','Fenster Süd mit Bauherr klären');await p.press('#opNeu','Enter');await W(300);
const n=await ev(()=>CAD.M.notizen);ok(n.length===1&&n[0].t==='Fenster Süd mit Bauherr klären'&&n[0].von&&/\d+\.\d+\.\d{4}/.test(n[0].am),'Notiz mit Initialen und Datum im Projekt');
await p.click('#opP [data-opn]');await W(300);
ok(await ev(()=>CAD.M.notizen[0].erl===true&&/1 erledigt/.test(document.querySelector('#opP').textContent)),'Notiz abgehakt: unter «erledigt»');
// Schalter «beim Öffnen zeigen» je Benutzer, ändert nichts an der Zeichnung
const v1=await ev(()=>CAD.VER);await p.click('#opP [data-op="zeigen"]');await W(100);
ok(await ev(()=>Object.keys(localStorage).some(k=>k.startsWith('bzcad-op-zeigen-')&&localStorage.getItem(k)==='0'))&&await ev(()=>CAD.VER)===v1,'Schalter je Benutzer gespeichert, Zeichnung unverändert');
await p.click('#opP [data-op="zeigen"]');await W(100);
await p.click('#opP [data-op="zu"]');await W(200);ok(!(await p.locator('#opP').count()),'Schliessen');
// Projekt aus BAUZENTRO: kommt von selbst, solange etwas offen ist
await ev(()=>{window.BZ_SERVER=Object.assign(window.BZ_SERVER||{},{projekt:{id:'p1',nummer:'999',name:'Test'}});const m=JSON.parse(CAD.snap());m.projId='p-neu';CAD.setModel(m);CAD.refresh&&CAD.refresh()});await W(2600);
ok(await p.locator('#opP').isVisible(),'beim Öffnen eines Projekts mit offenen Punkten: Fenster kommt von selbst');
// Klick in den Plan schliesst es (blockiert nicht)
const b=await p.locator('#plan svg').boundingBox();await p.mouse.click(b.x+b.width-60,b.y+b.height-60);await W(300);
ok(!(await p.locator('#opP').count()),'Klick in den Plan schliesst das Fenster');
ok(!errs.length,'keine Fehler in der Konsole');if(fehler.length)console.log('FEHLER gesamt',fehler);console.log('errs',errs);await zu()})();
