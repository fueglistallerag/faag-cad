// Innenvermassung (mod/innenmass.js, Christian 22.12.2026: «Vermassung im Innenbereich … noch nicht optimal oder gar nicht vorhanden»,
// «Neben dem Messen sollte auch die Vermassung ersichtlich sein», «Oder du setzt ein Mass, wenn es nicht 90 Grad ist»):
// automatische Ketten je Massstab, schräge Wände, Winkel nur ≠ 90°, ziehen/löschen/zurückholen, gesetzte Masse laufen mit, DXF. Echte Klicks.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
 const txt=()=>ev(()=>CAD.innenmass.layout(CAD.M.cur).map(K=>({art:K.art,tuer:!!K.tuer,keys:K.keys,t:(K.seg||[]).map(s=>s.t.replace(/<.*?>/g,'')),h:(K.seg||[]).filter(s=>s.h).map(s=>s.h.replace(/<.*?>/g,'')),m:K.a&&[(K.a[0]+K.b[0])/2,(K.a[1]+K.b[1])/2],a:K.a,b:K.b,u:K.u})));
 const mst=n=>ev(n=>{CAD.scale=n;CAD.fitPlan();CAD.renderPlan()},n);
 const imPlan=()=>ev(()=>document.querySelectorAll('#svg [data-innen] [data-iakette]').length);

 // Christian 24.12.2026: «Die Vermassung ist übertrieben. ich muss pro Wand eine Masslinie haben und diese soll die Eckpunkte vermassen.»
 /* 1. Musterhaus: von selbst da, je Massstab */
 await mst(50);let L=await txt();
 ok(await imPlan()===L.length&&L.length===3,'1:50 ohne Befehl: '+L.length+' Innenketten im Plan');
 ok(L.some(k=>k.t.join('|')==='335|4.37|125|3.17|335'),'Kette je Wand mit Raumecken und Wandstärken bis zur Aussenseite');
 ok(L.some(k=>k.tuer&&k.t.join('|')==='335|2.635|80|235|125|935|80|235|125|75|125|1.285|90|1.385|335'&&k.h.join('|')==='2.00|2.00|2.10'),'Wand mit drei Türen: eine einzige Kette mit Ecken, Türbreite und Höhe');
 const seg=L.flatMap(k=>k.t.map(t=>k.keys.join()+t));ok(new Set(L.flatMap(k=>k.keys)).size===L.flatMap(k=>k.keys).length,'kein Mass doppelt');
 ok(await ev(()=>['T2','T3','T4','T5'].every(id=>document.querySelectorAll(`#svg [data-tx="o:${id}:w"]`).length===1)),'Türgrösse je Innentür nur einmal');
 ok(await ev(()=>!CAD.M.dims.length),'nichts davon ist gespeichert (rechnet laufend)');
 await mst(100);L=await txt();ok(L.length&&!L.some(k=>k.tuer)&&L.every(k=>k.t.every(t=>t!=='125')),'1:100: nur Raummasse, keine Wandstärken, keine Türketten');
 ok(L.some(k=>k.t.includes('5.97'))&&new Set(L.flatMap(k=>k.t)).size===L.flatMap(k=>k.t).length,'1:100: jedes Raummass genau einmal');
 await mst(200);ok(await imPlan()===0,'1:200: keine Innenmasse');
 // Zahlen liegen nicht aufeinander und nicht im Raumstempel
 for(const m of [50,100]){await mst(m);const n=await ev(()=>{const r=e=>e.getBoundingClientRect(),ov=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
  const T=[...document.querySelectorAll('#svg [data-innen] text')],N=[...document.querySelectorAll('#svg [data-tx^="r:"]')];let n=0;T.forEach((a,i)=>{T.slice(i+1).forEach(b=>{if(ov(r(a),r(b)))n++});N.forEach(b=>{if(ov(r(a),r(b)))n++})});return n});ok(n===0,'1:'+m+': keine Zahl auf einer anderen oder im Raumstempel ('+n+')')}

 /* 2. anklicken, ziehen, löschen, zurückholen */
 await mst(50);L=await txt();let K=L.find(k=>k.t.join('|')==='335|4.37|125|3.17|335');ok(K,'Kette der Ostwand da');
 const pt=(K,f)=>[K.a[0]+(K.b[0]-K.a[0])*f,K.a[1]+(K.b[1]-K.a[1])*f];
 // die gezeichnete Kette kann einer Beschriftung ausweichen: quer dazu gilt die Lage auf dem Bildschirm
 const auf=async K=>{const q=await S(pt(K,.12)),x=await ev(()=>{const g=[...document.querySelectorAll('#svg [data-innen]')].find(g=>/4\.37/.test(g.textContent)&&/3\.17/.test(g.textContent)),l=g&&[...g.querySelectorAll('line')].map(l=>l.getBoundingClientRect()).sort((a,b)=>b.height-a.height)[0];return l&&l.left+l.width/2});return[x??q[0],q[1]]};
 let q=await auf(K);await p.mouse.click(...q);await p.waitForTimeout(150);
 ok(await ev(()=>!!CAD.innenmass.wahl&&!CAD.M.dims.length),'Klick wählt das Innenmass');
 await p.mouse.move(...q);await p.mouse.down();await p.mouse.move(q[0]-30,q[1],{steps:4});await p.mouse.move(q[0]-60,q[1],{steps:4});await p.mouse.up();await p.waitForTimeout(200);
 let d=await ev(()=>CAD.M.dims.map(d=>({id:d.id,ia:d.ia,pts:d.pts,base:d.base})));ok(d.length===1&&d[0].ia.length===1,'Ziehen macht eine bleibende Kette daraus');
 ok(K.a[0]-d[0].base[0]>.3,'sie liegt am neuen Ort');
 ok(!(await txt()).some(k=>k.t.join('|')==='335|4.37|125|3.17|335'),'das automatische Mass steht nicht nochmals da');
 // Wand verschieben: die festgehaltene Kette läuft mit
 const w6=d[0].pts;await ev(()=>{const w=CAD.M.walls.find(w=>w.id==='W5');w.a[1]+=.5;w.b[1]+=.5;CAD.refitRooms=true;CAD.commit()});
 d=await ev(()=>CAD.M.dims.map(d=>CAD.chainGeo(d).ts));ok([4.87,.125,2.67].every((v,i)=>Math.abs(d[0][i+2]-d[0][i+1]-v)<.0021),'Wand 50 cm verschoben, Mass läuft mit: '+JSON.stringify(d[0]));
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 // gelöscht bleibt gelöscht
 const id=await ev(()=>CAD.M.dims[0].id);await ev(id=>CAD.select(id),id);await p.keyboard.press('Delete');await p.waitForTimeout(200);
 ok(await ev(()=>!CAD.M.dims.length&&CAD.M.innenAus.length===1),'festgehaltene Kette gelöscht');
 ok(!(await txt()).some(k=>k.keys.some(x=>x==='m:W2')),'sie kommt auch nicht automatisch wieder');
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);ok(await ev(()=>CAD.M.dims.length===1&&!(CAD.M.innenAus||[]).length),'Ctrl+Z holt sie zurück');await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 ok((await txt()).some(k=>k.t.join('|')==='335|4.37|125|3.17|335')&&await ev(()=>!CAD.M.dims.length),'nochmals Ctrl+Z: wieder automatisch');
 K=(await txt()).find(k=>k.t.join('|')==='335|4.37|125|3.17|335');q=await auf(K);await p.mouse.click(...q);await p.waitForTimeout(120);await p.keyboard.press('Delete');await p.waitForTimeout(200);
 ok(!(await txt()).some(k=>k.t.join('|')==='335|4.37|125|3.17|335'),'automatisches Mass mit Entf gelöscht');
 await p.fill('#cmd','innenmasse');await p.press('#cmd','Enter');await p.waitForTimeout(300);
 if(!(await txt()).some(k=>k.t.join('|')==='335|4.37|125|3.17|335')){await p.click('#cmdf button[type=submit],#cmdf button:last-of-type');await p.waitForTimeout(300)}
 ok((await txt()).some(k=>k.t.join('|')==='335|4.37|125|3.17|335')&&await ev(()=>!CAD.M.innenAus),'«Innenmasse» holt gelöschte zurück');
 // Zahl der Tür antippen: Breite ändert, Lage bleibt
 q=await ev(()=>{const t=[...document.querySelectorAll('#svg [data-innen] text')].find(t=>t.dataset.tx==='o:T4:rw').getBoundingClientRect();return[t.left+t.width*.7,t.top+t.height/2]});
 const t4=await ev(()=>({...CAD.M.open.find(o=>o.id==='T4')}));await p.mouse.click(...q);await p.waitForTimeout(250);await p.keyboard.type('1.00');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 const t4b=await ev(()=>({...CAD.M.open.find(o=>o.id==='T4')}));ok(Math.abs(t4b.w-1)<1e-6&&Math.abs(Math.abs(t4b.t-t4.t)-.05)<2e-3,'Türmass antippen, 1.00: Tür wird breiter ('+t4.w+' → '+t4b.w+'), eine Kante bleibt');
 await p.keyboard.press('Escape');await p.keyboard.press('Control+z');

 /* 3. «Vermassen» neben «Messen» */
 const kn=await ev(()=>{const b=[...document.querySelectorAll('.tool[data-t="messen"],.tool[data-t="mass"]')].filter(b=>b.offsetParent);const r=b.map(x=>x.getBoundingClientRect());return{n:b.map(x=>x.textContent.trim()),dx:Math.abs(r[1]?r[1].left-r[0].left:999),y:r[1]&&Math.abs(r[1].top-r[0].top)}});
 ok(kn.n.length===2&&/Messen/.test(kn.n[0])&&/Vermassen/.test(kn.n[1])&&kn.dx<90&&kn.y<30,/* zweizeilige Gruppe: darunter */'«Vermassen» steht direkt neben «Messen» '+JSON.stringify(kn));

 /* 4. schräges Haus: Kette läuft mit der Wand, Winkel einmal, Handmass schräg */
 await ev(()=>{const C=CAD;C.setModel(C.blank());C.M.cur='EG';const W=(a,b,t)=>C.addWall('EG',a,b,t||'AW36');W([0,0],[6,0]);W([6,0],[6,4]);W([6,4],[0,6.2]);W([0,6.2],[0,0]);W([3,0],[3,5.1],'IW15');
  const c=Math.cos(Math.PI/9),s=Math.sin(Math.PI/9),T=(x,y)=>[9+x*c-y*s,x*s+y*c];W(T(0,0),T(7,0));W(T(7,0),T(7,5));W(T(7,5),T(0,5));W(T(0,5),T(0,0));W(T(3,0),T(3,5),'IW15');C.commit();return C.raum5.bereit()});
 await ev(()=>{const C=CAD;[[1.5,2],[4.5,2]].concat([[1.5,2.5],[5,2.5]].map(([x,y])=>{const a=Math.PI/9;return[9+x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]})).forEach((q,i)=>{if(C.M.rooms.some(r=>C.inPoly(q,r.poly)))return;const f=C.raum5.felder('EG').F.find(f=>C.inPoly(q,f.poly));C.addRoom('EG',f.poly,null,'Zimmer '+(i+1),'auto')});C.commit()});
 await mst(50);L=await txt();
 ok(L.some(k=>k.t.join('|')==='335|2.77|125|3.77|335'&&Math.abs(k.u[1]/k.u[0]-Math.tan(Math.PI/9))<1e-3),'Kette im 20° gedrehten Teil läuft mit der Wand');
 ok(L.filter(k=>k.art==='winkel').length===3&&await ev(()=>document.querySelectorAll('#svg [data-iawinkel]').length)===3,'Winkel an beiden schiefen Aussenecken und an der Innenwand, je Wandpaar einmal, rechte Winkel ohne Angabe (Christian 26.12.2026)');
 ok(await ev(()=>/^(110\.1|69\.9)$/.test(document.querySelector('#svg [data-iawinkel]').dataset.iawinkel)),'Winkel stimmt');
 ok(L.some(k=>k.t.join('|')==='2.95|135|2.95'),'schräge Wand: eine Masslinie mit beiden Räumen, keine parallelen Zwischenmasse');
 ok(L.filter(k=>k.art==='kette').every(k=>k.keys.every(x=>x.startsWith('m:')))&&L.filter(k=>k.art==='kette').length<=await ev(()=>CAD.M.walls.length),'höchstens eine Kette je Wand');
 // Winkel ziehen → bleibendes Winkelmass, automatisches weg
 q=await ev(()=>{const h=document.querySelector('#svg [data-iawinkel] [data-iahit]').getAttribute('points').split(' ')[8].split(',').map(Number),r=CAD.svg.getBoundingClientRect();return[r.left+h[0],r.top+h[1]]});
 await p.mouse.move(...q);await p.mouse.down();await p.mouse.move(q[0]-8,q[1]+14,{steps:4});await p.mouse.up();await p.waitForTimeout(200);
 ok(await ev(()=>CAD.M.angs.length===1&&document.querySelectorAll('#svg [data-iawinkel]').length===2),'Winkel gezogen: bleibt als Winkelmass, an dieser Ecke kein zweiter, die anderen behalten ihren');
 // Handmass zwischen zwei Ecken der schrägen Wand: Kette parallel zur Wand
 const E=await ev(()=>{const r=CAD.M.rooms.find(r=>r.name==='Zimmer 4')||CAD.M.rooms[CAD.M.rooms.length-1];const P=r.poly;let b=[0,0];for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>b[0])b=[l,a,c]}return b});
 await ev(()=>{CAD.select(null);CAD.setTool('mass');CAD.fitPlan();CAD.renderPlan()});await p.waitForTimeout(400);await ev(()=>{CAD.fitPlan();CAD.renderPlan()});for(const x of [E[1],E[2]]){const s=await S(x);await p.mouse.move(...s);await p.waitForTimeout(60);await p.mouse.click(...s);await p.waitForTimeout(120)}
 await p.keyboard.press('Enter');const mi=await S([(E[1][0]+E[2][0])/2+.3,(E[1][1]+E[2][1])/2+.6]);await p.mouse.move(...mi);await p.waitForTimeout(80);await p.mouse.click(...mi);await p.waitForTimeout(200);
 const hd=await ev(()=>{const d=CAD.M.dims[CAD.M.dims.length-1];const t=CAD.chainGeo(d).ts;return d&&{l:t[t.length-1]-t[0],dir:d.dir}});ok(hd&&Math.abs(hd.l-E[0])<.006,'von Hand vermasst: echte Länge an der schrägen Wand '+JSON.stringify(hd)+' soll '+E[0].toFixed(3));

 /* 5. DXF */
 const dx=await ev(()=>CAD.dxfText());ok(/110\.1%%d|69\.9%%d/.test(dx),'DXF enthält den Winkel');ok((dx.match(/EG_MASS/g)||[]).length>40,'DXF enthält die Innenketten');
}catch(e){console.log(String(e.stack||e));errs.push(String(e))}
console.log('errs',JSON.stringify(errs));await zu()})();
