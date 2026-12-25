// Test 271 (mod:schnitt2, Christian 25.12.2026): Schnittlinie auf jeden Winkel drehen (auch unter 7°), rastet eng (2°) waagrecht/senkrecht und parallel/rechtwinklig zu schrägen Wänden ein.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
p.setDefaultTimeout(30000);
const fail=m=>{errs.push(m);console.log('FEHLER',m)},ok=(c,m)=>{if(!c)fail(m);else console.log('ok',m)};
const W=t=>p.waitForTimeout(t);
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const sec=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.secGet())));
const gripAt=async k=>{const b=await p.locator(`#svg [data-s2g="${k}"]`).first().boundingBox();return b?[b.x+b.width/2,b.y+b.height/2]:null};
const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(250)};

// 1) Grundriss EG: Schnittlinie anklicken → Griffe und Tiefenrahmen
await p.click('[data-pb="l:EG"]');await W(300);await view(5,4,48);
const s0=await sec();console.log('Schnitt',JSON.stringify(s0));
await p.mouse.click(...await S(s0.a[0]+1.0,s0.a[1]));await W(300);
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-s2g="a"]')&&!!document.querySelector('#svg [data-s2g="b"]')&&!!document.querySelector('#svg [data-s2g="m"]')),'Schnittlinie angeklickt: Griffe an den Enden und in der Mitte');
const ang=s=>{const d=[s.b[0]-s.a[0],s.b[1]-s.a[1]];return Math.atan2(d[1],d[0])*180/Math.PI};
const ziehAuf=async w=>{const s=await sec(),L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])+1,r=w*Math.PI/180;const g=await gripAt('b');await drag(g,await S(s.a[0]+L*Math.cos(r),s.a[1]+L*Math.sin(r)));return ang(await sec())};
let a=await ziehAuf(4);ok(Math.abs(Math.abs(a)-4)<.6,'4° bleibt 4° (früher zurück auf gerade): '+a.toFixed(2));
a=await ziehAuf(-4);ok(Math.abs(Math.abs(a)-4)<.6,'-4° bleibt: '+a.toFixed(2));
a=await ziehAuf(1);ok(Math.abs(a)<.01,'1° rastet waagrecht: '+a.toFixed(3));
// schräge Wand 20°: Linie bei 21° rastet parallel, bei 111° rechtwinklig
await p.evaluate(()=>{const C=CAD,r=20*Math.PI/180;C.M.store.walls.push({id:'WS20',lv:'EG',type:C.M.walls[0].type,a:[2,-6],b:[2+4*Math.cos(r),-6+4*Math.sin(r)]});C.commit()});await W(300);
await p.mouse.click(...await S((await sec()).a[0]+1.0,(await sec()).a[1]+0.0));await W(200);
const sx=await sec();await p.evaluate(()=>{});
a=await ziehAuf(21);ok(Math.abs(Math.abs(a)-20)<.05,'21° rastet parallel zur Wand (20°): '+a.toFixed(3));
a=await ziehAuf(24);ok(Math.abs(Math.abs(a)-24)<.6,'24° bleibt frei: '+a.toFixed(2));
await p.screenshot({path:'/tmp/t271.png'});
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
