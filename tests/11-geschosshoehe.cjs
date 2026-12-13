const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
await p.click('[data-pb="s:A"]');await p.waitForTimeout(300);
// Schnitt quer zur Firstrichtung
await p.click('text=Längs / quer');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-s1.png'});
{const bb=await p.locator('[data-ed="lvh:EG"] rect').boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);}await p.keyboard.type('3.00');await p.keyboard.press('Enter');await p.waitForTimeout(300);
console.log(await p.textContent('#ans'),await p.evaluate(()=>JSON.stringify(__cad.M.levels)));
await p.evaluate(()=>{__cad.pv.s*=3.2;__cad.renderPlan()});await p.screenshot({path:'/tmp/cadtest-s2.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(300);await p.evaluate(()=>{__cad.pv.s*=2.5;__cad.renderPlan()});await p.screenshot({path:'/tmp/cadtest-s3.png'});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await p.evaluate(()=>{__cad.pv.s*=1.8;__cad.renderPlan()});await p.screenshot({path:'/tmp/cadtest-s4.png'});
console.log('errs',errs);await zu()})();
