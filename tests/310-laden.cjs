// Test 310 (Christian 25.12.2026 23:00 «Die Datei mod/index.js kam nicht an»): fehlt beim Laden eine der rund 200 Dateien,
// lädt das CAD einmal von selbst neu; fehlt sie dann noch, nennt die Meldung genau diese Datei.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(b,t)=>console.log((b?'ok   ':'FEHLER ')+t);
 // 1) eine Datei fällt einmal aus: CAD startet trotzdem (ein Neuladen von selbst)
 let n=0,ladungen=0;p.on('load',()=>ladungen++);
 await p.route(u=>u.pathname.endsWith('/mod/version.js'),r=>{n++;if(n===1)r.fulfill({status:503,body:'weg'});else r.continue()});
 await p.reload();await p.waitForFunction(()=>window.__cadStart,null,{timeout:60000}).catch(()=>{});
 ok(await p.evaluate(()=>!!window.__cadStart&&!document.getElementById('ladefehler')),'CAD startet nach einem Ausfall (Neuversuch von selbst)');
 ok(n>=2,'von selbst neu geladen ('+ladungen+' Ladungen, '+n+' Abrufe)');
 await p.unroute(u=>u.pathname.endsWith('/mod/version.js'));
 // 2) die Datei fehlt dauerhaft: Meldung nennt sie
 await p.route(u=>u.pathname.endsWith('/mod/version.js'),r=>r.fulfill({status:404,body:'weg'}));
 await p.reload();await p.waitForSelector('#ladefehler',{timeout:30000}).catch(()=>{});
 const t=await p.evaluate(()=>(document.getElementById('ladefehler')||{}).textContent||'');
 ok(/mod\/version\.js/.test(t)&&/404/.test(t),'Meldung nennt die fehlende Datei: '+t.slice(0,140));
 const rest=errs.filter(e=>!/version\.js|404|503|Failed to (fetch|load)|dynamically imported|net::ERR/i.test(e));console.log('errs',JSON.stringify(rest));await zu()})();
