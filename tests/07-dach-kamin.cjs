const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-k1.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-k2.png'});
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-k3.png'});
await p.click('[data-pb="s:A"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-k4.png'});
await p.click('[data-pb="3:"]');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/cadtest-k5.png'});
// Mehrfachauswahl
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
const bb=await p.locator('#svg').boundingBox();
await p.keyboard.down('Shift');await p.mouse.move(bb.x+bb.width*.3,bb.y+bb.height*.2);await p.mouse.down();await p.mouse.move(bb.x+bb.width*.7,bb.y+bb.height*.6,{steps:5});await p.mouse.up();await p.keyboard.up('Shift');
await p.waitForTimeout(200);console.log('box',await p.textContent('#props .ttl'),await p.textContent('#ans'));
await p.keyboard.press('Control+a');await p.waitForTimeout(200);console.log('all',await p.textContent('#props .ttl'));
await p.screenshot({path:'/tmp/cadtest-k6.png'});
console.log('errs',errs);await zu()})();
