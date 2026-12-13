const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
await p.screenshot({path:'/tmp/cadtest-a1.png'});
// Wand x=6.2 (EG, Küche/Wohnen) um +50 cm ziehen
let a=await S(6.2,1.2),c=await S(6.7,1.2);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(c[0]-10,c[1],{steps:4});await p.mouse.move(...c,{steps:3});await p.screenshot({path:'/tmp/cadtest-a2drag.png'});await p.mouse.up();
console.log(await p.evaluate(()=>JSON.stringify(__cad.M.rooms.filter(r=>r.lv==='EG').slice(0,2).map(r=>[r.name,r.poly[1]]))));
console.log(await p.textContent('#checks'));
await p.screenshot({path:'/tmp/cadtest-a3.png'});
// Treppe setzen im Zimmer 1
await p.keyboard.press('s');let t1=await S(1,5.2),t2=await S(1,7);await p.mouse.click(...t1);await p.mouse.move(...t2);await p.screenshot({path:'/tmp/cadtest-a4stairprev.png'});await p.mouse.click(...t2);
await p.keyboard.press('Escape');
await p.click('#lbl');await p.waitForTimeout(100);
await p.click('[data-pb="3:"]');await p.waitForTimeout(1200);await p.click('#cut');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-a5.png'});
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-a6og.png'});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-a7ogplan.png'});
console.log('errs',errs);await zu()})();
