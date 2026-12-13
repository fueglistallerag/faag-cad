const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
// Anbau: Raum östlich, an Aussenwand angrenzend (Aussenseite x=10.18)
await p.keyboard.press('r');
await p.click('.tpl[data-rt="AW36"]');
let a=await S(10.18,0.5),c=await S(13.5,4.0);
await p.mouse.move(...a);await p.mouse.click(...a);await p.mouse.move(...c);await p.mouse.click(...c);await p.waitForTimeout(200);
console.log('walls',__=await p.evaluate(()=>__cad.M.walls.filter(w=>w.lv==='EG').length),'rooms',await p.evaluate(()=>__cad.M.rooms.length));
// Fenster in neue Südwand
await p.keyboard.press('f');let f=await S(12,0.3);await p.mouse.move(...f);await p.waitForTimeout(100);await p.mouse.click(...f);
// Wand zeichnen
await p.keyboard.press('w');await p.click('.tpl[data-wt="LW10"]');let w1=await S(2,1),w2=await S(2,3.5);await p.mouse.click(...w1);await p.mouse.move(...w2);await p.mouse.click(...w2);await p.keyboard.press('Escape');
console.log('opens',await p.evaluate(()=>__cad.M.open.length));
await p.keyboard.press('Escape');await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/cadtest-5edit.png'});
// Zoom Ecke
await p.evaluate(()=>{__cad.pv.cx=0.6;__cad.pv.cy=0.6;__cad.pv.s=500;__cad.renderPlan()});await p.screenshot({path:'/tmp/cadtest-6corner.png'});
await p.evaluate(()=>{__cad.pv.cx=10.3;__cad.pv.cy=0.6;__cad.pv.s=350;__cad.renderPlan()});await p.screenshot({path:'/tmp/cadtest-7anbau.png'});
await p.evaluate(()=>{__cad.pv.cx=6.2;__cad.pv.cy=4.6;__cad.pv.s=350;__cad.renderPlan()});await p.screenshot({path:'/tmp/cadtest-8T.png'});
await p.keyboard.press('3');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/cadtest-9d3.png'});
console.log('errs',errs);await zu()})();
