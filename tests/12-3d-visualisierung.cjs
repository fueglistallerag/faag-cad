const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/cadtest-d1.png'});
await p.click('#sec');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/cadtest-d2.png'});
await p.click('#sec');await p.click('#cut');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/cadtest-d3.png'});
await p.click('#cut');await p.click('#viz');await p.waitForTimeout(4000);await p.screenshot({path:'/tmp/cadtest-d4.png'});const [dlx]=await Promise.all([p.waitForEvent('download',{timeout:120000}),p.click('#rb [data-rbk="ex:png"]')/* mod:aufr */]);console.log('png',dlx.suggestedFilename());
// Zoom tief im Grundriss
await p.locator('#pbtree').getByText('Erdgeschoss',{exact:true}).first().click();await p.waitForTimeout(400);
for(let i=0;i<40;i++){await p.mouse.move(600,330);await p.mouse.wheel(0,-400);}await p.waitForTimeout(300);
console.log('zoom',await p.evaluate(()=>__cad.pv.s));await p.screenshot({path:'/tmp/cadtest-d5.png'});
console.log('errs',errs);await zu()})();
