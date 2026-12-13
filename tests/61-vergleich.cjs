// mod:vergleich – zwei Ansichten nebeneinander, live verbunden
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
const fail=m=>{errs.push(m);console.log('FEHLER',m)};
// Knopf in der Leiste (Register Ansicht)
const btn=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Neben.?einander/.test(x.textContent.replace(/­/g,'')));if(!b)return null;b.id=b.id||'vglknopf';return '#'+b.id});
if(!btn)fail('Knopf Nebeneinander fehlt');else await p.click(btn);
await p.waitForTimeout(800);
let r=await p.evaluate(()=>({on:CAD.vergleich.on,cls:document.querySelector('#view').className,pane:!!document.querySelector('#vglpane'),v:CAD.vergleich.cfg.v,w:document.querySelector('#vglpane').clientWidth,pw:document.querySelector('#plan').clientWidth}));
console.log('offen',r);if(!r.on||!r.pane||r.v!=='d3'||r.w<300||r.pw<300)fail('Teilung nicht offen');
await p.screenshot({path:'/tmp/cadtest-vgl1.png'});
// rechts Fassade Süd wählen
await p.selectOption('#vglB select[data-vg="v"]','a:sued');await p.waitForTimeout(500);
const len0=await p.evaluate(()=>document.querySelector('#vglsvg').innerHTML.length);
if(len0<500)fail('Fassade rechts leer');
// links Wand zeichnen (echt klicken)
const n0=await p.evaluate(()=>CAD.M.walls.length);
await p.keyboard.press('Escape');await p.click('[data-t="wall"]');
const bb=await p.locator('#svg').boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.wheel(0,500);await p.waitForTimeout(300);
const pt=await p.evaluate(()=>{const e=CAD.extents(CAD.M.cur);return [CAD.W2S([e[0],e[1]-2]),CAD.W2S([e[2],e[1]-2])]});
await p.mouse.click(bb.x+pt[0][0],bb.y+pt[0][1]);await p.waitForTimeout(150);
await p.mouse.dblclick(bb.x+pt[1][0],bb.y+pt[1][1]);await p.waitForTimeout(700);
const n1=await p.evaluate(()=>CAD.M.walls.length);console.log('Wände',n0,'->',n1);if(n1<=n0)fail('Wand nicht gezeichnet');
const len1=await p.evaluate(()=>document.querySelector('#vglsvg').innerHTML.length);console.log('Fassade',len0,'->',len1);if(len1===len0)fail('Fassade rechts nicht nachgeführt');
await p.keyboard.press('Escape');
await p.screenshot({path:'/tmp/cadtest-vgl2.png'});
// rechts 3D: Bild nicht leer
await p.selectOption('#vglB select[data-vg="v"]','d3');await p.waitForTimeout(1500);
const px=await p.evaluate(()=>{const c=document.querySelector('#vglcv'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4*997)s.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);return [c.width,s.size,getComputedStyle(c).display]});
console.log('3D rechts',px);if(px[0]<100||px[1]<4||px[2]==='none')fail('3D rechts leer');
await p.screenshot({path:'/tmp/cadtest-vgl3.png'});
// Variante B: rechts Basis, links Variante – Unterschied im Grundriss
await p.fill('#cmd','neue variante');await p.press('#cmd','Enter');await p.waitForTimeout(400);
await p.selectOption('#vglB select[data-vg="v"]','l:EG');await p.waitForTimeout(300);
await p.selectOption('#vglB select[data-vg="av"]','Basis');await p.waitForTimeout(400);
await p.evaluate(()=>{document.activeElement.blur();const C=CAD;C.select(C.M.walls[C.M.walls.length-1].id)});await p.waitForTimeout(300);
const lb=await p.evaluate(()=>document.querySelector('#vglsvg').innerHTML);await p.keyboard.press('Delete');await p.waitForTimeout(500);
const cp=()=>p.evaluate(()=>document.querySelector('#vglsvg').innerHTML);
const r2=await p.evaluate(()=>({av:CAD.M.av,n:CAD.M.walls.length,store:CAD.M.store.walls.length}));const A=await cp();
await p.selectOption('#vglB select[data-vg="av"]','V1');await p.waitForTimeout(400);const B=await cp();
await p.selectOption('#vglB select[data-vg="av"]','Basis');await p.waitForTimeout(400);const A2=await cp();
console.log('Variante',r2,A.length,B.length,A2.length);if(r2.n!==r2.store-1||A===B||A!==A2)fail('Variantenvergleich rechts falsch');
await p.screenshot({path:'/tmp/cadtest-vgl4.png'});
// Klick rechts macht rechts aktiv
const pb=await p.locator('#vglpane').boundingBox();await p.mouse.click(pb.x+pb.width/2,pb.y+pb.height/2);await p.waitForTimeout(800);
const r3=await p.evaluate(()=>({side:CAD.vergleich.side,av:CAD.M.av,vm:CAD.viewMode,cfg:CAD.vergleich.cfg,pl:document.querySelector('#plan').style.gridColumn}));
console.log('getauscht',r3);if(r3.side!=='r'||r3.av!=='Basis'||r3.cfg.av==='Basis'||r3.pl!=='3')fail('Tauschen ging nicht');
await p.screenshot({path:'/tmp/cadtest-vgl5.png'});
// Zoom per Rad in der Kopie
const z0=await p.evaluate(()=>document.querySelector('#vglsvg').innerHTML.length);
const pb2=await p.locator('#vglpane').boundingBox();await p.mouse.move(pb2.x+pb2.width/2,pb2.y+pb2.height/2);await p.mouse.wheel(0,-400);await p.waitForTimeout(300);
// Schliessen
await p.click('#vglB [data-vg="zu"]');await p.waitForTimeout(500);
const r4=await p.evaluate(()=>({on:CAD.vergleich.on,pane:!!document.querySelector('#vglpane'),cls:document.querySelector('#view').className,cols:document.querySelector('#view').style.gridTemplateColumns,w:document.querySelector('#svg').clientWidth}));
console.log('zu',r4);if(r4.on||r4.pane||/vgl/.test(r4.cls)||r4.w<900)fail('Schliessen ging nicht');
// Befehl
await p.fill('#cmd','vergleich');await p.press('#cmd','Enter');await p.waitForTimeout(400);
const r5=await p.evaluate(()=>CAD.vergleich.on);await p.fill('#cmd','vergleich aus');await p.press('#cmd','Enter');await p.waitForTimeout(300);
const r6=await p.evaluate(()=>CAD.vergleich.on);console.log('Befehl',r5,r6);if(!r5||r6)fail('Befehl vergleich');
console.log('errs',errs);await zu()})();
