const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
await p.screenshot({path:'/tmp/cadtest-1plan.png'});
await p.click('[data-s="100"]');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cadtest-2plan100.png'});await p.click('[data-s="50"]');
// zoom auf Ecke
await p.evaluate(()=>{});
await p.click('[data-pb="3:"]');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/cadtest-3d.png'});
await p.click('#cut');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/cadtest-3dcut.png'});
await p.click('[data-pb="l:EG"]');
for(const c of ['Fenster 120/140 in die Südwand von Zimmer 1','Fenster 100/140 in die Westwand von Küche','Raum 4 x 3.5 Büro','zeig alle Holz-Metall-Fenster','Wandtypen']){await p.fill('#cmd',c);await p.press('#cmd','Enter');await p.waitForTimeout(300);console.log(c,'=>',await p.textContent('#ans'))}
await p.screenshot({path:'/tmp/cadtest-4cmd.png'});
// Raum per Klick
await p.keyboard.press('Escape');
await p.click('[data-t="room"]');const box=await p.locator('#svg').boundingBox();
const xy=await p.evaluate(()=>0);
console.log('errs',errs);await zu()})();
