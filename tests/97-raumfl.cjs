// mod:raumfl – Raumfläche exakt an der rohen Wandoberfläche, Masse Wand–Wand, Wand durch Raum teilt ihn (Christian 17.12.2026)
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>window.CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
// Abstand jeder Raumkante zur nächsten parallelen Wandfläche (m)
const gaps=id=>p.evaluate(id=>{const C=window.CAD,M=C.M,r=M.rooms.find(x=>x.id===id),out=[];for(let i=0;i<r.poly.length;i++){const a=r.poly[i],b=r.poly[(i+1)%r.poly.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];let best=9;
 for(const w of M.walls.filter(w=>w.lv===r.lv)){const I=C.info(w),rel=[m[0]-w.a[0],m[1]-w.a[1]],al=rel[0]*I.u[0]+rel[1]*I.u[1];if(al<-.3||al>I.L+.3)continue;if(Math.abs(I.u[0]*(b[1]-a[1])-I.u[1]*(b[0]-a[0]))>1e-6)continue;const g=Math.abs(I.u[0]*rel[1]-I.u[1]*rel[0])-I.T/2;if(Math.abs(g)<Math.abs(best))best=g}out.push(best)}return out},id);
await p.evaluate(()=>{CAD.setScale&&CAD.setScale(50)});
const z1=await p.evaluate(()=>CAD.M.rooms.find(r=>r.name==='Zimmer 1').id);
await view(2,6.3,90);
// 1) Raum wählen (Klick in die Fläche)
await p.mouse.click(...await S(1.2,5.4));await p.waitForTimeout(200);
ok(await p.evaluate(()=>CAD.sel)===z1,'Zimmer 1 per Klick gewählt');
let g=await gaps(z1);ok(g.every(x=>Math.abs(x)<.005),'Raumfläche liegt an den Wandinnenkanten (Abstände '+g.map(x=>(x*1000).toFixed(1)+' mm').join(', ')+')');
await p.screenshot({path:'/tmp/rf-1.png'});
// Masse beim Wählen = Rohmass Wand–Wand (AW 33.5 innen bis IW 12.5)
const soll=await p.evaluate(()=>{const C=CAD,t=k=>C.tw({type:k});return{x:3.9-t('IW15')/2-t('AW36')/2,y:(8-t('AW36')/2)-(4.6+t('IW15')/2)}});
const lab=await p.evaluate(()=>['rx','ry'].map(k=>{const g=document.querySelector('#svg [data-ed="'+k+'"]');return g?g.textContent.trim():''}));
ok(lab[0]===soll.x.toFixed(2)&&lab[1]===soll.y.toFixed(2),'Masse beim Wählen '+lab.join(' / ')+' = Rohmass '+soll.x.toFixed(3)+' / '+soll.y.toFixed(3));
const A0=await p.evaluate(id=>Math.abs(CAD.polyArea(CAD.M.rooms.find(r=>r.id===id).poly)),z1);
ok(Math.abs(A0-soll.x*soll.y)<.001,'BF = Rohmass-Fläche '+A0.toFixed(3)+' m²');
const bf=await p.evaluate(a=>[...document.querySelectorAll('#svg text')].map(t=>t.textContent).find(t=>t.includes(a.toFixed(2)+' m²'))||'',A0);
ok(!!bf,'Raumstempel zeigt '+bf);
// 2) Breite eintippen → Wand wandert, Raum im Rohmass
const gx=await p.locator('#svg [data-ed="rx"]').boundingBox();await p.mouse.click(gx.x+gx.width/2,gx.y+gx.height/2);await p.waitForTimeout(150);
await p.keyboard.press('Control+a');await p.keyboard.type('3.80');await p.keyboard.press('Enter');await p.waitForTimeout(300);
let r=await p.evaluate(id=>{const C=CAD,rr=C.M.rooms.find(x=>x.id===id),xs=rr.poly.map(q=>q[0]);const w=C.M.walls.find(w=>w.lv==='EG'&&Math.abs(w.a[0]-w.b[0])<1e-6&&Math.min(w.a[1],w.b[1])>=4.59&&Math.abs(w.a[0]-3.9)<.3);return{b:Math.max(...xs)-Math.min(...xs),wx:w&&w.a[0],x1:Math.max(...xs)}},z1);
ok(Math.abs(r.b-3.80)<.0005,'Breite getippt: Raum 3.80 m ('+r.b.toFixed(4)+')');
g=await gaps(z1);ok(g.every(x=>Math.abs(x)<.005),'nach dem Tippen weiter an der Wand ('+g.map(x=>(x*1000).toFixed(1)).join(', ')+' mm)');
ok(r.wx&&Math.abs(r.wx-.0625-r.x1)<.0005,'Wand steht an der neuen Raumkante (Achse '+(r.wx&&r.wx.toFixed(4))+')');
// 3) Wand mitten durch Zimmer 1 zeichnen (Werkzeug W, zwei Klicks auf die Wandachsen)
await p.keyboard.press('Escape');await p.mouse.click(box.x+5,box.y+box.height-5);await p.keyboard.press('Escape');
const before=await p.evaluate(()=>({n:CAD.M.rooms.length,ids:CAD.M.rooms.map(r=>r.id)}));
const A1=await p.evaluate(id=>Math.abs(CAD.polyArea(CAD.M.rooms.find(r=>r.id===id).poly)),z1);
await p.keyboard.press('w');await p.waitForTimeout(100);await p.click('[data-wt="IW15"]');await p.waitForTimeout(100);
await p.mouse.click(...await S(2,4.6));await p.waitForTimeout(100);await p.mouse.click(...await S(2,8));await p.waitForTimeout(200);await p.keyboard.press('Escape');await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/rf-2.png'});
r=await p.evaluate(([ids,id])=>{const C=CAD,M=C.M,nw=M.walls[M.walls.length-1],I=C.info(nw),rs=[M.rooms.find(x=>x.id===id),...M.rooms.filter(x=>!ids.includes(x.id))].filter(Boolean);
 return{n:M.rooms.length,w:{a:nw.a,b:nw.b,T:I.T},rs:rs.map(x=>({id:x.id,name:x.name,A:Math.abs(C.polyArea(x.poly)),xs:x.poly.map(q=>q[0])}))}},[before.ids,z1]);
ok(r.n===before.n+1&&r.rs.length===2,'Wand durch Zimmer 1 → 2 Räume ('+r.rs.map(x=>x.name+' '+x.A.toFixed(2)).join(', ')+')');
const H=soll.y,wA=r.w.T*H,sum=r.rs.reduce((s,x)=>s+x.A,0);
ok(Math.abs(sum-(A1-wA))<.02,'Summe '+sum.toFixed(3)+' = alte Fläche '+A1.toFixed(3)+' − Wand '+wA.toFixed(3));
const X=r.w.a[0],T=r.w.T;
ok(r.rs.some(x=>x.xs.some(v=>Math.abs(v-(X-T/2))<.005))&&r.rs.some(x=>x.xs.some(v=>Math.abs(v-(X+T/2))<.005)),'beide Räume enden an der neuen Wand (x '+(X-T/2).toFixed(3)+' / '+(X+T/2).toFixed(3)+')');
for(const x of r.rs){g=await gaps(x.id);ok(g.every(v=>Math.abs(v)<.005),x.name+': alle Kanten an Wänden ('+g.map(v=>(v*1000).toFixed(1)).join(', ')+' mm)')}
ok(r.rs[1]&&r.rs[1].name!==r.rs[0].name,'zweiter Raum hat eigenen Namen: '+(r.rs[1]&&r.rs[1].name));
const st=await p.evaluate(n=>[...document.querySelectorAll('#svg text')].some(t=>t.textContent===n),r.rs[1]&&r.rs[1].name);ok(st,'Stempel des zweiten Raums gezeichnet');
// Rückgängig holt den ganzen Raum zurück
await p.keyboard.press('Control+z');await p.waitForTimeout(300);
ok(await p.evaluate(n=>CAD.M.rooms.length===n,before.n),'Rückgängig: wieder ein Raum');
// 4) Altes Modell mit Putzspalt (1 / 1.25 cm) wird beim Laden an die Rohkante gelegt
r=await p.evaluate(id=>{const C=CAD,rr=C.M.rooms.find(x=>x.id===id);const xs=rr.poly.map(q=>q[0]),ys=rr.poly.map(q=>q[1]),x0=Math.min(...xs)+.0125,x1=Math.max(...xs)-.01,y0=Math.min(...ys)+.01,y1=Math.max(...ys)-.0125;rr.poly=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];const n=C.roomFitFaces();return{n,poly:rr.poly}},z1);
g=await gaps(z1);ok(r.n>=1&&g.every(v=>Math.abs(v)<.001),'alter Putzspalt beim Laden behoben ('+g.map(v=>(v*1000).toFixed(1)).join(', ')+' mm)');
// 5) 1:20 – Putz wird über die Fläche gezeichnet, Fläche bleibt an der Rohkante
await p.evaluate(()=>{CAD.sel=CAD.M.rooms.find(r=>r.name==='Zimmer 1').id;CAD.setScale&&CAD.setScale(20)});await view(.6,7.4,300);await p.screenshot({path:'/tmp/rf-3.png'});
await p.evaluate(()=>{CAD.setScale&&CAD.setScale(100)});await view(.6,7.4,300);await p.screenshot({path:'/tmp/rf-4.png'});
console.log('errs',errs);await zu()})();
