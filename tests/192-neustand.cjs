// Test 192 (mod:neustand): neuer Stand auf dem Server → Hinweis «Speichern und neu laden»; gleicher Stand → kein Hinweis.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
await p.evaluate(()=>CAD.neustand.pruefen());await p.waitForTimeout(500);chk(await p.locator('#neustand').count()===0,'gleicher Stand: kein Hinweis');
await p.evaluate(()=>{window.BZ_VERSION='01.01.2000 00:00'});await p.evaluate(()=>CAD.neustand.pruefen());await p.waitForTimeout(500);
chk(await p.locator('#neustand_ok').isVisible(),'neuer Stand: Hinweis mit «Speichern und neu laden»');
await Promise.all([p.waitForNavigation({timeout:20000}),p.click('#neustand_ok')]);await p.waitForFunction(()=>window.CAD&&window.CAD.M,null,{timeout:30000});
chk(/[?&]v=\d+/.test(p.url()),'neu geladen');
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
