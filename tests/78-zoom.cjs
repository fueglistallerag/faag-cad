// mod:zoom – Mausrad zoomt im Grundriss und Schnitt auch mit Mäusen im Zeilenmodus (deltaMode 1, Christian 14.12.2026: «zoom geht nicht mehr mit meiner Maus im Büro»)
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();await p.waitForTimeout(600);
const b=await p.locator('#svg').boundingBox();const mx=b.x+b.width/2,my=b.y+b.height/2;
const s=()=>p.evaluate(()=>CAD.pv.s);
const rast=(dy,mode)=>p.evaluate(([x,y,dy,mode])=>document.elementFromPoint(x,y).dispatchEvent(new WheelEvent('wheel',{deltaY:dy,deltaMode:mode,clientX:x,clientY:y,bubbles:true,cancelable:true})),[mx,my,dy,mode]);
let a=await s();await p.mouse.move(mx,my);await p.mouse.wheel(0,-120);await p.waitForTimeout(150);ok(await s()>a*1.1,'Grundriss: Mausrad (Pixel) zoomt hinein');
a=await s();await rast(-3,1);ok(await s()>a*1.1,'Grundriss: eine Raste im Zeilenmodus zoomt spürbar ('+(await s()/a).toFixed(2)+')');
a=await s();await rast(3,1);ok(await s()<a/1.1,'Grundriss: Zeilenmodus zoomt hinaus');
await p.locator('[data-pb]',{hasText:'Schnitt'}).first().click();await p.waitForTimeout(400);ok(await p.evaluate(()=>CAD.viewMode)==='schnitt','Schnitt offen');
a=await s();await rast(-3,1);ok(await s()>a*1.1,'Schnitt: Zeilenmodus zoomt');
a=await s();await p.mouse.move(mx,my);await p.mouse.wheel(0,-120);await p.waitForTimeout(150);ok(await s()>a*1.1,'Schnitt: Mausrad (Pixel) zoomt');
console.log('errs',errs);await zu()})();
