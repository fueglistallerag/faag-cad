const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
await p.keyboard.press('m');
// Punkte: Innenecken Zimmer1 x=0.18, Wand 3.9 Faces, Ecke 9.82
for(const q of [[0.18,7.82],[3.8275,7.82],[3.9725,7.82],[5.9275,7.82]]){await p.mouse.click(...await S(...q));await p.waitForTimeout(60)}
await p.keyboard.press('Enter');await p.mouse.move(...await S(3,6.8));await p.waitForTimeout(60);await p.mouse.click(...await S(3,6.8));
// Wand anklicken: Westwand innen
await p.mouse.click(...await S(0.05,3));await p.mouse.move(...await S(1.0,3));await p.mouse.click(...await S(1.0,3));
console.log(await p.evaluate(()=>JSON.stringify(__cad.M.dims)));
await p.keyboard.press('v');await p.screenshot({path:'/tmp/cadtest-j1.png'});
console.log('errs',errs);await zu()})();
