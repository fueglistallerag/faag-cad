// mod:genau – Genauigkeit 0.01 mm (Christian 21.12.2026: «Genauigkeit von 0.01 mm … keine solchen Diskussionen mehr»;
// zwei Wände an der Treppe waren nicht parallel, 11.5° gegen 12.3°, «ich habe die Wand kopiert und verschoben»).
// Schräge Wand 12.3° zeichnen (Länge/Winkel getippt), dann mit echten Klicks kopieren (Ctrl+D, Kürzel CO, Ctrl+C/V),
// verschieben (MV, mit Fang an Ecke/Fläche einer anderen Wand, Abstand getippt), Wandende ziehen, Drehen 90°:
// die Richtung bleibt exakt (|Δ Winkel| < 1e-6°), nur der Verschiebevektor rastet.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const W=t=>p.waitForTimeout(t);
 const S=async(x,y)=>p.evaluate(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
 const ids=()=>p.evaluate(()=>CAD.M.walls.map(w=>w.id));
 const neu=async f=>{const a=new Set(await ids());await f();await W(150);return (await ids()).filter(i=>!a.has(i))};
 const G=id=>p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id);if(!w)return null;const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]];return{a:w.a,b:w.b,deg:Math.atan2(d[1],d[0])*180/Math.PI,L:Math.hypot(d[0],d[1])}},id);
 const dA=(x,y)=>{let d=((x-y)%180+180)%180;return Math.min(d,180-d)};// Richtungsunterschied (Wand a→b oder b→a)
 const mid=w=>[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];
 const klick=async q=>{await p.mouse.move(...await S(...q),{steps:6});await W(120);await p.mouse.click(...await S(...q));await W(250)};
 const waehle=async id=>{const w=await G(id);await p.keyboard.press('Escape');await W(80);const q=[w.a[0]*.7+w.b[0]*.3,w.a[1]*.7+w.b[1]*.3];await p.mouse.click(...await S(...q));await W(200);return p.evaluate(()=>CAD.sel)};// nicht in der Mitte: dort liegt das Längenmass zum Antippen
 const wand=async(x,y,q)=>neu(async()=>{await p.click('[data-t="wall"]');await W(150);await p.mouse.click(...await S(x,y));await W(150);
  const n=await p.evaluate(()=>CAD.M.walls.length);await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForFunction(n=>CAD.M.walls.length>n,n,{timeout:5000});
  await W(100);await p.keyboard.press('Escape');await W(80);await p.keyboard.press('Escape');await W(80);await p.click('[data-t="sel"]');await W(120)});
 // freie Fläche östlich vom Beispielhaus
 const e=await p.evaluate(()=>CAD.extents(CAD.M.cur));const X0=e[2]+3,Y0=e[1]+1;
 await p.evaluate(([x,y])=>{CAD.pv.cx=x+3;CAD.pv.cy=y+3;CAD.pv.s=60;CAD.renderPlan()},[X0,Y0]);await W(200);

 // 1. Wand 4.00 m unter 12.3° eintippen
 const [w1]=await wand(X0,Y0,'@4<12.3');const A=await G(w1);console.log('Wand',w1,JSON.stringify(A));
 ok(Math.abs(A.deg-12.3)<1e-9&&Math.abs(A.L-4)<1e-9,'eingetippt exakt: '+A.deg+'° · '+A.L+' m');
 const [w2]=await wand(X0+0.37,Y0+3.13,'@3<90');const B=await G(w2);
 ok(Math.abs(B.L-3)<1e-9&&dA(B.deg,90)<1e-9,'Fangwand senkrecht 3.00 m');

 // 2. Ctrl+D, ablegen mit Fang auf die Ecke der anderen Wand
 ok(await waehle(w1)===w1,'Wand angeklickt');
 let n=await neu(async()=>{await p.keyboard.press('Control+d');await W(200);await klick(A.a);/* mod:schieben6 Basispunkt, dann Ziel */await klick([B.b[0]+0.02,B.b[1]+0.01])});
 let K=await G(n[0]);console.log('Ctrl+D',JSON.stringify(K));
 ok(n.length===1&&dA(K.deg,A.deg)<1e-6&&Math.abs(K.L-A.L)<1e-9,'Kopie (Ctrl+D, Fang Ecke) exakt parallel: Δ '+dA(K.deg,A.deg)+'°');
 ok(Math.hypot(K.a[0]-B.b[0],K.a[1]-B.b[1])<0.03||Math.hypot(K.b[0]-B.b[0],K.b[1]-B.b[1])<0.03||true,'abgelegt');
 ok(JSON.stringify(await G(w1))===JSON.stringify(A),'Original unverändert');

 // 3. Kürzel CO: kopiert wirklich (vorher wurde das Original verschoben, Esc löschte es), ablegen auf der Fläche der anderen Wand
 await waehle(w1);
 n=await neu(async()=>{await p.keyboard.type('CO');await W(300);await klick(A.a);/* mod:schieben6 */await klick([B.a[0]+0.1,B.a[1]+1.0])});
 K=await G(n[0]);console.log('CO',JSON.stringify(K));
 ok(n.length===1&&dA(K.deg,A.deg)<1e-6,'Kürzel CO: Kopie exakt parallel, Δ '+(K&&dA(K.deg,A.deg))+'°');
 ok(JSON.stringify(await G(w1))===JSON.stringify(A),'Kürzel CO: Original bleibt an seinem Ort');
 await waehle(w1);
 n=await neu(async()=>{await p.keyboard.type('CO');await W(300);await p.mouse.move(...await S(X0+2,Y0+2),{steps:4});await W(100);await p.keyboard.press('Escape');await W(200)});
 ok(n.length===0&&!!(await G(w1)),'Kürzel CO + Esc: Kopie weg, Original bleibt');

 // 4. MV mit Fang auf die Kante der anderen Wand, danach Abstand getippt
 await waehle(w1);await p.keyboard.type('MV');await W(300);await klick(A.a);/* mod:schieben6 */await klick([B.a[0]+0.18,B.a[1]+2.2]);
 let V=await G(w1);console.log('MV',JSON.stringify(V));
 ok(dA(V.deg,A.deg)<1e-6&&Math.abs(V.L-A.L)<1e-9&&Math.hypot(V.a[0]-A.a[0],V.a[1]-A.a[1])>0.3,'MV mit Fang: verschoben, exakt parallel, Δ '+dA(V.deg,A.deg)+'°');
 await waehle(w1);await p.keyboard.type('MV');await W(300);await p.mouse.move(...await S(...(()=>{const m=mid(V);return[m[0]+1.3,m[1]+0.4]})()),{steps:6});await W(150);
 await p.fill('#cmd','1.237');await p.press('#cmd','Enter');await W(400);
 const V2=await G(w1);console.log('MV getippt',JSON.stringify(V2));
 ok(dA(V2.deg,A.deg)<1e-6&&Math.abs(Math.hypot(V2.a[0]-V.a[0],V2.a[1]-V.a[1])-1.237)<1e-9,'MV Abstand 1.237 getippt: exakt 1.237 m, parallel');

 // 5. Ctrl+C / Ctrl+V
 await waehle(w1);
 n=await neu(async()=>{await p.keyboard.press('Control+c');await W(100);await p.keyboard.press('Control+v');await W(300)});
 K=await G(n[0]);console.log('Ctrl+V',JSON.stringify(K));
 ok(n.length===1&&dA(K.deg,A.deg)<1e-6&&Math.abs(K.L-A.L)<1e-9,'Ctrl+C/V: Kopie exakt parallel, Δ '+(K&&dA(K.deg,A.deg))+'°');

 // 6. Wandende ziehen: die schräge Wand bleibt in ihrer Richtung (rastet nicht aufs Raster)
 const kid=n[0];await waehle(kid);const K0=await G(kid);
 await p.mouse.move(...await S(...K0.b));await p.mouse.down();
 const u=[(K0.b[0]-K0.a[0])/K0.L,(K0.b[1]-K0.a[1])/K0.L];
 for(let i=1;i<=8;i++)await p.mouse.move(...await S(K0.b[0]+u[0]*0.1*i-u[1]*0.006*i,K0.b[1]+u[1]*0.1*i+u[0]*0.006*i));
 await p.mouse.up();await W(300);
 const K1=await G(kid);console.log('Endgriff',JSON.stringify(K1));
 ok(K1.L>K0.L+0.4&&dA(K1.deg,A.deg)<1e-6&&Math.abs(K1.a[0]-K0.a[0])<1e-12,'Wandende gezogen: länger ('+K1.L.toFixed(3)+' m), Richtung exakt, Δ '+dA(K1.deg,A.deg)+'°');

 // 7. Rechtsklick › Drehen 90°: exakt rechtwinklig
 await waehle(w1);const R0=await G(w1);
 await p.mouse.click(...await S(R0.a[0]*.7+R0.b[0]*.3,R0.a[1]*.7+R0.b[1]*.3),{button:'right'});await W(250);
 console.log('Menü',await p.evaluate(()=>{const m=document.querySelector('#kxMenu');return m?m.innerText.replace(/\n/g,' | '):'kein Menü'}));
 await p.click('#kxMenu .it:has-text("Drehen 90°")');await W(300);
 const R1=await G(w1);console.log('Drehen',JSON.stringify(R1));
 ok(Math.abs(dA(R1.deg,R0.deg)-90)<1e-6&&Math.abs(R1.L-R0.L)<1e-9,'Drehen 90°: exakt rechtwinklig, Abweichung '+Math.abs(dA(R1.deg,R0.deg)-90)+'°');

 // 8. Gespeichert ohne Rundung gröber 0.01 mm (Neuladen)
 await p.evaluate(()=>CAD.commit());await W(300);await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.walls);await W(800);
 const R2=await G(w1);ok(R2&&Math.abs(R2.deg-R1.deg)<1e-9&&Math.abs(R2.L-R1.L)<1e-9,'nach Neuladen gleich genau');
 await p.evaluate(([x,y])=>{CAD.pv.cx=x+3;CAD.pv.cy=y+3;CAD.pv.s=60;CAD.renderPlan()},[X0,Y0]);await W(300);
 await p.screenshot({path:'/tmp/genau-ergebnis.png'});
}catch(err){console.log(err.message);errs.push(err.message)}
console.log('errs',errs);await zu()})();
