const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const d=await p.evaluate(()=>window.__cad.dxfText());require('fs').writeFileSync('/tmp/cadtest-out.dxf',d);
const s=await p.evaluate(()=>window.__cad.sheetMarkup());require('fs').writeFileSync('/tmp/cadtest-out.svg',s);
await p.click('#rb [data-rbtab="3"]');/* mod:aufr Export nur im Register */await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cadtest-n1.png'});
const [dlw]=await Promise.all([p.waitForEvent('download',{timeout:3000}).catch(()=>null),p.click('#rb [data-rbk="ex:dxf"]')]);await p.evaluate(()=>CAD.setBlatt(true));/* mod:planblatt Ausgabe schaltet die Blattansicht nicht mehr ein */console.log('download',dlw&&dlw.suggestedFilename(),await p.textContent('#ans'));
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-n2.png'});
// Plankopf anklicken
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);const pk=await p.locator('[data-id="PK"] rect').first().boundingBox();await p.mouse.click(pk.x+pk.width*.6,pk.y+pk.height*.5);await p.waitForTimeout(200);console.log('pk',await p.textContent('#props .ttl'));
await p.fill('[data-k="pk_projekt"]','Test Projekt');await p.press('[data-k="pk_projekt"]','Tab');await p.waitForTimeout(200);console.log((await p.locator('[data-id="PK"]').textContent()).slice(0,120));
console.log('errs',errs);await zu()})();
