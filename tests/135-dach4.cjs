// Test 135 (mod:dach4): Dach bearbeitbar – Flachdach über schrägem Grundriss folgt der Aussenkante (kein Dreieck mehr),
// altes Flachdach (Vorsprung 0.50 ohne Wirkung) wird bündig umgewandelt, Dach im Grundriss anklicken, Vorsprung 60 für alle Kanten
// in der Kontextleiste, eine Kante einzeln (Zahl an der Kante antippen), Kante ziehen (Fang 5 cm), Rechtsklick, 3D und Fassade anwählbar,
// Satteldach am schrägen Grundriss abgeschnitten.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();p.setDefaultTimeout(60000);
const F=m=>console.log('FEHLER',m),ok=(c,m)=>{if(!c)F(m);else console.log('ok',m)};
await p.waitForTimeout(1500);
// Obergeschoss mit schräger Nordwand (Ost 6.50, West 8.00), altes Flachdach (Vorsprung 0.50 aus dem Standard, ohne d4)
await p.evaluate(()=>{const C=CAD,M=C.M,W=id=>M.walls.find(w=>w.id===id);W('W10').b=[10,6.5];W('W11').a=[10,6.5];
 const weg=['W15','W16'];M.walls=M.walls.filter(w=>!weg.includes(w.id));if(M.store)M.store.walls=M.store.walls.filter(w=>!weg.includes(w.id));M.open=M.open.filter(o=>!weg.includes(o.wall));
 M.roof={typ:'flach',neig:35,first:'x',vor:.5,knie:0,dicke:.41,df:[]};C.setLevel('OG');C.commit();C.select(null)});
await p.waitForTimeout(700);
const geo=()=>p.evaluate(()=>{const g=CAD.roofGeo(),r=CAD.M.roof;return{typ:g.typ,poly:g.poly,base:g.base,vors:g.vors,vor:r.vor,vk:(r.vk||[]).length,sel:CAD.sel,
 sol:g.solids.filter(s=>s.dach).flatMap(s=>s.bot.map(q=>[q[0],q[1]]))}});
let g=await geo();console.log(JSON.stringify({poly:g.poly,vor:g.vor}));
ok(g.vor===0&&g.vors.every(v=>v===0),'altes Flachdach umgewandelt: ohne Vorsprung bündig');
// Umriss = Aussenkante: 4 Ecken, NO-Ecke an der schrägen Wand (nicht das Rechteck bis y 8.19), Nordkante parallel zur Wand
const ne=g.poly.reduce((a,q)=>q[0]>9&&q[1]>a[1]?q:a,[0,-1e9]),nw=g.poly.reduce((a,q)=>q[0]<1&&q[1]>a[1]?q:a,[0,-1e9]);
const sl=(nw[1]-ne[1])/(nw[0]-ne[0]),slW=(8-6.5)/(0-10);
ok(g.poly.length===4&&ne[1]<7&&nw[1]>8,'Dachumriss folgt der schrägen Wand (NO '+ne.map(v=>v.toFixed(2))+', NW '+nw.map(v=>v.toFixed(2))+')');
ok(Math.abs(sl-slW)<1e-6,'Nordkante parallel zur schrägen Wand');
// Abstand Nordkante zur Wandachse = halbe Wand bis Aussenputz (wie an den geraden Wänden: 0.1675)
{const u=[-10,1.5],L=Math.hypot(...u),n=[u[1]/L,-u[0]/L],d=((ne[0]-10)*n[0]+(ne[1]-6.5)*n[1]);ok(Math.abs(Math.abs(d)-.1675)<.003,'Nordkante auf der Aussenkante der schrägen Wand ('+Math.abs(d).toFixed(4)+')')}
ok(g.sol.every(q=>q[1]<=8.2&&!(q[0]>9.5&&q[1]>6.8)),'Dachkörper ohne vorstehendes Dreieck');
// 1. Dach im Grundriss anklicken: knapp ausserhalb der Mitte der schrägen Wand
const scr=q=>p.evaluate(q=>{const s=CAD.W2S(q),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},q);
const klickDach=async()=>{const P=(await geo()).poly,a=P.reduce((x,q)=>q[0]>9&&q[1]>x[1]?q:x,[0,-1e9]),c=P.reduce((x,q)=>q[0]<1&&q[1]>x[1]?q:x,[0,-1e9]);
 const m=[a[0]*.08+c[0]*.92,a[1]*.08+c[1]*.92]/* neben den Masszahlen und der Absturzkante */,L=Math.hypot(10,1.5),n=[1.5/L,10/L];// knapp nach aussen (Norden)
 const pxm=await p.evaluate(()=>CAD.pv.s);const q=[m[0]+n[0]*4/pxm,m[1]+n[1]*4/pxm];const s=await scr(q);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(500)};
await klickDach();
g=await geo();ok(g.sel==='DACH','Dach im Grundriss angeklickt (Kante aussen)');
let st=await p.evaluate(()=>({ctx:document.querySelector('#pb').classList.contains('kzon'),txt:document.querySelector('#topt').innerText,grips:document.querySelectorAll('#svg [data-d4c]').length,labs:document.querySelectorAll('#svg [data-d4v]').length}));
ok(st.ctx&&/Dachform/.test(st.txt)&&/Vorsprung alle Kanten/.test(st.txt),'Optionen in der Kontextleiste links');ok(st.grips===4&&st.labs===4,'Griffe an den 4 Ecken, Vorsprung an jeder Kante');
await p.screenshot({path:'/tmp/dach4-a.png'});
// 2. Vorsprung alle Kanten: 60 eintippen
await p.click('#topt [data-d4i="vor"]');await p.keyboard.press('Control+a');await p.keyboard.type('60');await p.keyboard.press('Enter');await p.waitForTimeout(700);
const g0=g;g=await geo();console.log(JSON.stringify({vors:g.vors,poly:g.poly}));
ok(g.vor===.6&&g.vors.every(v=>Math.abs(v-.6)<1e-9),'Vorsprung 60 cm an allen Kanten');
{const segD=(A,B,P)=>{const v=[B[0]-A[0],B[1]-A[1]],L=Math.hypot(...v);return Math.abs((P[0]-A[0])*v[1]-(P[1]-A[1])*v[0])/L};
 const ds=g.base.map((a,i)=>segD(a,g.base[(i+1)%4],g.poly[i]));// Ecke i liegt um 0.60 neben Kante i des Wandumrisses
 ok(ds.every(d=>Math.abs(d-.6)<.002),'Dachkanten je 0.60 vor der Aussenkante ('+ds.map(d=>d.toFixed(3))+')')}
// 3. Eine Kante einzeln: Zahl an der Ostkante antippen, 80 eintippen
const iO=await p.evaluate(()=>{const g=CAD.roofGeo();return g.edges.findIndex(e=>e.n[0]>.9)});
{const b=await p.locator(`#svg [data-d4v="${iO}"]`).boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!!document.querySelector('#d4in')),'Eingabefeld an der Kante');await p.keyboard.press('Control+a');await p.keyboard.type('80');await p.keyboard.press('Enter');await p.waitForTimeout(700)}
g=await geo();ok(Math.abs(g.vors[iO]-.8)<1e-9&&g.vors.filter((v,i)=>i!==iO).every(v=>Math.abs(v-.6)<1e-9)&&g.vk===1,'Ostkante 0.80, übrige 0.60 ('+g.vors+')');
ok(await p.evaluate(i=>document.querySelector(`#topt [data-d4k="${i}"]`).value,iO)==='80','Kantenliste links zeigt 80');
// 4. Südkante ziehen: Griff 1 m nach aussen (Fang 5 cm)
const iS=await p.evaluate(()=>CAD.roofGeo().edges.findIndex(e=>e.n[1]<-.9));
{const b=await p.locator(`#svg rect[data-d4e="${iS}"]`).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,pxm=await p.evaluate(()=>CAD.pv.s);
 await p.mouse.move(x,y);await p.mouse.down();for(let k=1;k<=6;k++){await p.mouse.move(x,y+pxm*.4*k/6+.3);await p.waitForTimeout(40)}await p.mouse.up();await p.waitForTimeout(600)}
g=await geo();ok(Math.abs(g.vors[iS]-1.0)<.051&&Math.abs(g.vors[iS]*20-Math.round(g.vors[iS]*20))<1e-6,'Südkante gezogen auf '+g.vors[iS]+' m (5-cm-Fang)');
// Rückgängig holt den alten Wert
await p.keyboard.press('Control+z');await p.waitForTimeout(500);g=await geo();ok(Math.abs(g.vors[iS]-.6)<1e-9,'Ctrl+Z: Südkante wieder 0.60');
await klickDach();ok((await geo()).sel==='DACH','Dach wieder gewählt');
// 5. Rechtsklick an der Westkante: Eintrag «Vorsprung Kante …» und «bündig»
const iW=await p.evaluate(()=>CAD.roofGeo().edges.findIndex(e=>e.n[0]<-.9));
{const b=await p.locator(`#svg rect[data-d4e="${iW}"]`).boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2,{button:'right'});await p.waitForTimeout(400);
 const items=await p.evaluate(()=>[...document.querySelectorAll('#kxMenu .it span')].map(e=>e.textContent));console.log(items.join(' | '));
 ok(items.some(t=>/^Vorsprung Kante \d+ \(West\)/.test(t))&&items.some(t=>/bündig/.test(t)),'Rechtsklick an der Kante: Vorsprung/bündig');
 const it=p.locator('#kxMenu .it',{hasText:'bündig an der Wand'});await it.click();await p.waitForTimeout(500)}
g=await geo();ok(Math.abs(g.vors[iW])<1e-9,'Westkante bündig per Rechtsklick');
await p.screenshot({path:'/tmp/dach4-ergebnis.png'});
// 6. Fassade Süd: Dach anklicken
await p.evaluate(()=>CAD.select(null));await p.click('#pbtree >> text=Fassade Süd');await p.waitForTimeout(900);
{const b=await p.locator('#svg [data-bhit] [data-id="DACH"]').first().boundingBox();console.log('Treffer Dach in der Fassade',JSON.stringify(b));
 await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(500);const v=await p.evaluate(()=>({sel:CAD.sel,vm:CAD.viewMode}));console.log(JSON.stringify(v));ok(v.sel==='DACH'&&v.vm==='ansicht','Dach in der Fassade angewählt')}
// 7. 3D: Dach anklicken
await p.evaluate(()=>CAD.select(null));await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);
await p.evaluate(()=>{const C=CAD;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(5,4,5));C.cam.position.copy(C.T3(5,-14,20));C.ctl.update();if(C.sketch&&C.sketch.CUT&&C.sketch.CUT.on)C.sketch.cut(false)});await p.waitForTimeout(600);
{const s=await p.evaluate(()=>{const C=CAD,g=C.roofGeo(),v=C.T3(4,3.5,g.zF).project(C.cam),r=C.renderer.domElement.getBoundingClientRect();return[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]});
 await p.mouse.click(s[0],s[1]);await p.waitForTimeout(700);const v=await p.evaluate(()=>CAD.sel);ok(v==='DACH','Dach im 3D angewählt ('+v+')')}
await p.screenshot({path:'/tmp/dach4-3d.png'});
// 8. Satteldach (Kontextleiste) am schrägen Grundriss: Dachflächen am Umriss abgeschnitten
await p.click('#pbtree >> text=Obergeschoss');await p.waitForTimeout(700);await p.evaluate(()=>CAD.select('DACH'));await p.waitForTimeout(400);
console.log(JSON.stringify(await p.evaluate(()=>({vm:CAD.viewMode,cur:CAD.M.cur,sel:CAD.sel,tool:CAD.tool,kz:document.querySelector('#pb').classList.contains('kzon'),t:document.querySelector('#topt').innerText.slice(0,40)}))));
await p.click('#topt [data-d4f="sattel"]');await p.waitForTimeout(1200);
g=await geo();console.log(JSON.stringify({typ:g.typ,poly:g.poly.map(q=>q.map(v=>+v.toFixed(2)))}));
{const ne2=g.poly.reduce((a,q)=>q[0]>9&&q[1]>a[1]?q:a,[0,-1e9]);ok(g.typ==='sattel'&&g.poly.length===4&&ne2[1]<7.8,'Satteldach folgt dem schrägen Umriss (NO '+ne2.map(v=>v.toFixed(2))+')');
 ok(g.sol.every(q=>!(q[0]>10&&q[1]>ne2[1]+.01)),'Satteldach: keine Dachfläche vor der schrägen Kante')}
// 9. Befehl «vorsprung 40» = alle Kanten, eigene Kantenwerte weg
await p.fill('#cmd','vorsprung 40');await p.press('#cmd','Enter');await p.waitForTimeout(800);g=await geo();ok(g.vors.every(v=>Math.abs(v-.4)<1e-9)&&g.vk===0,'Befehl «vorsprung 40»: alle Kanten 0.40');
console.log('errs',errs);await zu()})();
