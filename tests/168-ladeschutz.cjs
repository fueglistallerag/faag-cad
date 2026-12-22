// Ladeschutz (Christian 22.12.2026, alte Oberfläche ohne Register): das CAD startet nie mit einem Teil der Erweiterungen.
// Langsame Erweiterungen → normaler Start mit Registern; fehlende Erweiterung → Meldung «Neu laden», kein Modell, nichts gespeichert.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
// 1) langsam: alle Erweiterungen 3 s verzögert (früher startete nach 1.5 s die alte Oberfläche)
await p.evaluate(()=>localStorage.setItem('bzcad-proto-v4','{"probe":"unverändert"}'));
const LANG=async r=>{await new Promise(t=>setTimeout(t,3000));r.continue()},LU=u=>/\/mod\/index\.js/.test(u.pathname);await p.route(LU,LANG);
await p.reload();await p.waitForTimeout(2000);
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:30000});
{const st=await ev(()=>window.__cadStart);ok(st&&st.mod,'Start erst mit allen Erweiterungen: '+JSON.stringify(st))}
ok(await ev(()=>!!document.querySelector('#rb [data-rbtab]')&&!!document.getElementById('bzver')),'mit Registern und Stand');
await p.unroute(LU,LANG);
// 2) eine Erweiterung fehlt (404): Meldung, kein Start, gespeicherter Stand unverändert
await p.evaluate(()=>localStorage.setItem('bzcad-proto-v4','{"probe":"unverändert"}'));
const FU=u=>/\/mod\/listen8\.js/.test(u.pathname),FH=r=>r.fulfill({status:404,body:''});await p.route(FU,FH);
await p.reload();await p.waitForSelector('#ladefehler',{timeout:30000});
const r=await ev(()=>({txt:document.getElementById('ladefehler').textContent,m:!!(window.CAD&&window.CAD.M),rb:!!document.querySelector('#rb [data-rbtab]'),ls:localStorage.getItem('bzcad-proto-v4')}));
ok(/nicht vollständig laden/.test(r.txt)&&/Neu laden/.test(r.txt),'Meldung mit «Neu laden»: '+r.txt.slice(0,80));
ok(!r.m,'kein Modell geladen (keine halbe Oberfläche)');
ok(r.ls==='{"probe":"unverändert"}','gespeicherter Stand unverändert');
await p.screenshot({path:'/tmp/ladeschutz.png'});
await p.unroute(FU,FH);
await p.evaluate(()=>localStorage.clear());
await p.click('#ladefehlerneu');await p.waitForTimeout(4000);console.log('nach neu',JSON.stringify(await ev(()=>({lf:!!document.getElementById('ladefehler'),m:!!(window.CAD&&window.CAD.M),ok:window.__modOK}))));await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:30000});
ok(await ev(()=>!document.getElementById('ladefehler')),'«Neu laden» lädt vollständig');
const e2=errs.filter(x=>!/404|Failed to load|listen8/.test(x));
console.log('errs',JSON.stringify(e2.concat(fehler)));await zu()})();
