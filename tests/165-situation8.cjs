// Situation zuoberst in der linken Liste; ein neues, leeres Projekt öffnet in der Situation (Christian 22.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860},situationStart:true});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};const W=t=>p.waitForTimeout(t||300);
const erste=()=>p.evaluate(()=>{const g=document.querySelector('#pbtree>[data-g]');return g&&g.dataset.g});
ok(await erste()==='sit','Situation ist die erste Gruppe links ('+await erste()+')');
const n=await p.evaluate(()=>[...document.querySelectorAll('#pbtree>[data-g]')].map(g=>g.dataset.g).join(','));ok(n.indexOf('sit')<n.indexOf('gr'),'Situation vor Grundrisse: '+n);
// Beispielhaus mit Wänden bleibt im Grundriss
ok(await p.evaluate(()=>CAD.viewMode)!=='sit','Projekt mit Wänden öffnet nicht in der Situation');
// Geschoss anklicken, Liste neu gezeichnet: Situation bleibt oben
await p.click('#pbtree [data-pb^="l:"]');await W();ok(await erste()==='sit','nach Klick auf ein Geschoss bleibt Situation oben');
// Datei › Neu → leeres Projekt → Situation
await p.click('#dmenu');await W();await p.click('#dmenuL [data-dm="neu-leer"]');await W(500);
await p.waitForFunction(()=>CAD.viewMode==='sit',null,{timeout:8000}).catch(()=>{});
ok(await p.evaluate(()=>CAD.viewMode)==='sit','neues leeres Projekt öffnet in der Situation');
ok(await erste()==='sit','im neuen Projekt Situation oben');
// Listen ohne Doppel (listen8)
await p.click('#pbtree [data-pb="lst:fenster"]').catch(()=>{});await p.waitForSelector('#lsP',{state:'visible'}).catch(()=>{});await W(300);
ok(await p.isVisible('#ls8typ [data-ls8="fensterpos"]'),'Fensterliste mit Umschalter «Nach Typ»');
await p.click('#ls8typ [data-ls8="fensterpos"]');await W(300);ok(await p.evaluate(()=>CAD.listen.cur)==='fensterpos','«Nach Typ» zeigt die Fenster nach Typ');
await p.click('#ls8typ [data-ls8="fenster"]');await W(300);ok(await p.evaluate(()=>CAD.listen.cur)==='fenster','«Einzeln» zurück');
await p.click('#pbtree [data-pb="lst:mat"]');await W(300);
const g=await p.evaluate(()=>[...new Set(CAD.listen.rowsOf('mat').map(r=>r.v.grp))].join(','));ok(/Wände/.test(g)||g==='','Materialliste nach Gruppen ('+g+')');
const li=await p.evaluate(()=>[...document.querySelectorAll('#pbtree [data-g="lst"] li')].map(l=>l.dataset.pb).join(','));ok(!/lst:(plan|fensterpos|mw|md|mt)\b/.test(li),'keine Planliste, Fensterliste nach Typ, drei Materiallisten links ('+li+')');
ok(await p.evaluate(()=>!document.querySelector('#pbtree [data-pb="pal:liste"],#pbtree [data-pb="sk:auf"]')&&!!document.querySelector('#rb [data-pb="pal:liste"]')),'«Pläne ausgeben» und «Schlusskontrolle» oben, links nicht mehr');
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/situation8-ergebnis.png'});
console.log('errs',errs);await zu()})();
