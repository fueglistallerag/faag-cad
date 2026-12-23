// mod:waende – Vieleck-/L-Raum, Zauberstab schräg, Bogenwand mit Fenster, Kreuz-Stoss, gleiches Material läuft durch
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
p.on('pageerror',e=>console.log('STACK',e.stack));const box=await p.locator('#svg').boundingBox();
const S=(x,y)=>p.evaluate(([x,y])=>{const q=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[b.left+q[0],b.top+q[1]]},[x,y]);// Lage des Plans jedes Mal neu: die linke Spalte ändert ihre Breite
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.commit();C.setScale(50)});await view(2,3,50);
// 1) Vieleck-Raum mit Klicks, eine Seite getippt
await p.keyboard.press('r');await p.click('[data-rf="poly"]');
for(const q of [[0,0],[6,0],[8,3],[5,6]])await p.mouse.click(...await S(...q));
await p.mouse.move(...await S(0,5.2));await p.screenshot({path:'/tmp/cadtest-w1.png'});
await p.mouse.dblclick(...await S(0,5));
let r=await p.evaluate(()=>{const C=window.CAD;return{n:C.M.rooms.length,A:Math.abs(C.polyArea(C.M.rooms[0].poly)),w:C.M.walls.length,ends:C.M.walls.map(w=>{C.joints();return C.J.get(w.id).map(e=>e.kind).join('/')})}});
ok(r.n===1&&Math.abs(r.A-38)<.3,'Vieleck-Raum '+r.A.toFixed(2)+' m²');ok(r.w===5&&r.ends.every(k=>k!=='free/free'&&!k.includes('free')),'5 Wände, alle Ecken verbunden '+r.ends.join(' '));
// 2) Wand schräg hinein, Zauberstab in beide Teile (nicht rechteckig)
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.mouse.click(...await S(3,0));await p.keyboard.down('Alt');await p.mouse.click(...await S(4,5.8));await p.keyboard.up('Alt');await p.keyboard.press('Escape');
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M.rooms=[];C.commit()});
await p.keyboard.press('r');await p.click('[data-rf="rect"]');
await p.mouse.dblclick(...await S(1.5,2.5));await p.mouse.dblclick(...await S(6,2.5));
r=await p.evaluate(()=>{const C=window.CAD;return C.M.rooms.map(x=>[x.poly.length,Math.abs(C.polyArea(x.poly))])});
ok(r.length===2&&r.every(x=>x[0]>=4&&x[1]>10),'Zauberstab erkennt schräge Flächen '+JSON.stringify(r.map(x=>[x[0],+x[1].toFixed(2)])));
const s1=r.reduce((a,x)=>a+x[1],0);ok(s1>35&&s1<38,'Summe Teilflächen '+s1.toFixed(2));
await p.screenshot({path:'/tmp/cadtest-w2.png'});
// 3) L-Raum daneben
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.commit()});await view(4,3,55);
await p.keyboard.press('Escape');await p.keyboard.press('r');await p.click('[data-rf="L"]');
await p.mouse.click(...await S(0,0));await p.mouse.click(...await S(8,6));await p.mouse.move(...await S(5,3.5));await p.screenshot({path:'/tmp/cadtest-w3.png'});await p.mouse.click(...await S(5,3.5));
r=await p.evaluate(()=>{const C=window.CAD;C.joints();return{p:C.M.rooms[0]&&C.M.rooms[0].poly.length,A:C.M.rooms[0]&&Math.abs(C.polyArea(C.M.rooms[0].poly)),w:C.M.walls.length,free:C.M.walls.filter(w=>C.J.get(w.id).some(e=>e.kind==='free')).length}});
ok(r.p===6&&Math.abs(r.A-(48-3*2.5))<.3,'L-Raum 6 Ecken, '+r.A);ok(r.w===6&&r.free===0,'L: 6 Wände, Innenecke geschlossen');
await p.screenshot({path:'/tmp/cadtest-w4.png'});
// 4) Bogenwand: Anfang, Ende, Bogenpunkt
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.commit()});await view(3,2,60);
await p.keyboard.press('Escape');await p.evaluate(()=>CAD.setTool('bogen'));/* mod:kontext: Bogenwand ohne eigenen Knopf (Rechtsklick › Bogen erstellen), Zeichnen bleibt über setTool */
await p.mouse.click(...await S(0,0));await p.mouse.click(...await S(6,0));await p.mouse.move(...await S(3,-2));await p.screenshot({path:'/tmp/cadtest-w5.png'});await p.mouse.click(...await S(3,-2));
r=await p.evaluate(()=>{const C=window.CAD;C.joints();const ws=C.M.walls;return{n:ws.length,bg:new Set(ws.map(w=>w.bg)).size,cont:ws.filter(w=>C.J.get(w.id).filter(e=>e.kind==='cont').length).length,f:ws[0].arc&&ws[0].arc.f}});
ok(r.n>=8&&r.bg===1&&Math.abs(r.f+2)<.05,'Bogenwand '+r.n+' Stücke, Stich '+r.f);
// Gehrung: Stücke ohne Lücke (Eckpunkte deckungsgleich)
r=await p.evaluate(()=>{const C=window.CAD;C.joints();let mx=0;const ws=C.M.walls;for(let i=0;i<ws.length-1;i++){const A=[],B=[];C.wallPieces(ws[i],(k,q)=>A.push(q));C.wallPieces(ws[i+1],(k,q)=>B.push(q));for(let k=0;k<A.length;k++){mx=Math.max(mx,Math.hypot(A[k][1][0]-B[k][0][0],A[k][1][1]-B[k][0][1]),Math.hypot(A[k][2][0]-B[k][3][0],A[k][2][1]-B[k][3][1]))}}return mx});
ok(r<1e-6,'Bogen-Stösse deckungsgleich ('+r+')');
// Fenster in die Bogenwand
await p.keyboard.press('Escape');await p.keyboard.press('f');await p.mouse.move(...await S(3.2,-2));await p.mouse.click(...await S(3.2,-2));
r=await p.evaluate(()=>{const C=window.CAD;return{o:C.M.open.length,w:C.M.open[0]&&C.M.walls.find(w=>w.id===C.M.open[0].wall),bg:new Set(C.M.walls.map(w=>w.bg)).size}});
ok(r.o===1&&r.w&&r.w.bg&&r.bg===1,'Fenster sitzt in der Bogenwand');
await p.keyboard.press('Escape');await p.screenshot({path:'/tmp/cadtest-w6.png'});
// Stich ändern: Fenster bleibt
await p.evaluate(()=>{const C=window.CAD;C.select(C.M.walls[0].id)});await p.fill('#wa_bgf','150');await p.press('#wa_bgf','Enter');await p.waitForTimeout(200);
r=await p.evaluate(()=>{const C=window.CAD;const w=C.M.walls.find(w=>w.id===C.M.open[0].wall);return{f:C.M.walls[0].arc.f,o:C.M.open.length,ok:!!w}});
ok(Math.abs(r.f+1.5)<1e-6&&r.o===1&&r.ok,'Stich 150 cm, Fenster bleibt');
// 3D und Schnitt/Fassade laufen
await p.click('[data-pb="3:"]');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/cadtest-w7.png'});
await p.click('[data-pb^="a:"]').catch(()=>{});await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-w8.png'});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
// 5) Kreuz-Stoss und T-Stoss gleiches Material
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.addWall('EG',[0,2],[6,2],'IW20');C.addWall('EG',[3,0],[3,4],'IW15');C.addWall('EG',[6,5],[0,5],'AW36');C.addWall('EG',[1,2],[1,5],'IW15');C.commit()});await view(3,3,90);
r=await p.evaluate(()=>{const C=window.CAD;C.joints();const w=C.M.walls[1],P=[];C.wallPieces(w,(i,q)=>P.push(q));return{n:P.length,x:(C.J.get(w.id).x||[]).length,y:(()=>{const I=C.infC.get(C.M.walls[2].id);return[I.d[0],I.d[1]].map(d=>I.a[1]+I.n[1]*d).sort((a,b)=>a-b)[0]})()}});
ok(r.n===2&&r.x===1,'Kreuz: dünnere Wand unterbrochen ('+r.n+' Stücke)');
// am Bild prüfen: quer über den Stoss (1 m rechts vom Wandanfang) liegt keine schwarze Linie; Gegenprobe am Betonstoss unten (dort steht sie)
const dunkel=async(x,y)=>{const m=await S(x,y),b=await p.screenshot({clip:{x:Math.round(m[0]),y:Math.round(m[1])-7,width:1,height:14}});return p.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=1;c.height=14;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,1,14).data;let n=0;for(let k=0;k<d.length;k+=4)if(d[k]<110&&d[k+1]<110&&d[k+2]<110)n++;return n},'data:image/png;base64,'+b.toString('base64'))};
const st=await dunkel(1,r.y),be=await dunkel(1,2+(await p.evaluate(()=>{const I=CAD.infC.get(CAD.M.walls[0].id);return Math.max(...I.d.map(d=>I.n[1]*d))})));
ok(st===0,'T-Stoss Backstein an Backstein ohne Trennlinie ('+st+' dunkle Punkte)');ok(be>0,'Gegenprobe Backstein an Beton: Trennlinie steht ('+be+')');
await p.screenshot({path:'/tmp/cadtest-w9.png'});
console.log('errs',errs);await zu()})();
