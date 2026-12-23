// mod:startfragen – eigene Startfragen in BAUZENTRO (Bürovorgaben, Schlüssel startfragen): beim Start aus BZ_SERVER.buero, Speichern über
// die Brücke auf die Version, bei 409 zusammen mit dem neueren Stand (nichts still überschrieben). Brücke hier als Attrappe.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await ev(()=>{window.BZ_SERVER={benutzer:{name:'Test',kuerzel:'TP'},projekt:null,buero:{startfragen:{wert:{fragen:[{id:'pv',frage:'PV-Anlage?',art:'wahl',optionen:['ja','nein']}]},version:3,von:'MB',am:'2026-12-22'}}};
 window.__rufe=[];let n=0;window.BZ_BRUECKE={buero:{sichern:async(k,w,b)=>{window.__rufe.push({k,w,b});n++;if(n===1){const e=new Error('409');e.status=409;e.aktuell={version:4,von:'MB',wert:{fragen:[{id:'pv',frage:'PV-Anlage?',art:'wahl',optionen:['ja','nein']},{id:'ev',frage:'E-Ladestation?',art:'wahl',optionen:['ja','nein']}]}};throw e}return{version:5,von:'TP',am:'x'}}}}});
await p.fill('#cmd','startfragen');await p.press('#cmd','Enter');await W(300);
ok(await ev(()=>/PV-Anlage\?/.test(document.querySelector('#sfP').textContent)),'Bürofrage aus BAUZENTRO erscheint');
await p.click('#sfP [data-sfneu="auf"]');await p.fill('#sfNF','Lift gewünscht?');await p.fill('#sfNA','');await p.click('#sfP [data-sfneu="ok"]');await W(500);
const r=await ev(()=>window.__rufe);console.log(JSON.stringify(r));
ok(r.length===2&&r[0].k==='startfragen'&&r[0].b===3&&r[1].b===4,'auf Version 3 gesichert, nach 409 auf Version 4 erneut');
ok(r[1].w.fragen.map(f=>f.id).join(',').startsWith('pv,ev,lift'),'neuerer Stand (E-Ladestation) bleibt, eigene Frage angefügt');
ok(await ev(()=>{const t=document.querySelector('#sfP').textContent;return /E-Ladestation\?/.test(t)&&/Lift gewünscht\?/.test(t)&&!!document.querySelector('#sfP [data-sft^="lift"]')}),'beide Fragen sichtbar, Lift als Textfeld');
ok(await ev(()=>/für das ganze Büro gespeichert/.test(document.querySelector('#ans').textContent)),'Meldung: für das ganze Büro gespeichert');
ok(await ev(()=>!localStorage.getItem('bzcad-startfragen-buero')),'mit BAUZENTRO nichts im Browser abgelegt');
ok(!errs.length,'keine Fehler in der Konsole');if(fehler.length)console.log('FEHLER gesamt',fehler);console.log('errs',errs);await zu()})();
