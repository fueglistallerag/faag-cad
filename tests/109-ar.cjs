// Test 109 (mod:ar): Haus in AR zeigen. Statusleiste › AR (echt geklickt, nicht verdeckt), Dialog Tisch/Vor Ort,
// Bezugspunkte (Hausecken, Grenzpunkte), Ausrichten an zwei Punkten (Rechnung), Modell ohne Schnitt, Dateien USDZ/GLB,
// Gerät mit WebXR (Attrappe) gibt «AR starten» frei. Echtes AR auf Tablet/Handy lässt sich hier nicht prüfen.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
// 1. Knopf AR in der Statusleiste, nicht verdeckt
const sel='#stbar [data-st="ar"]';
ok(await p.locator(sel).isVisible(),'Knopf AR in der Statusleiste');
const frei=await ev(s=>{const b=document.querySelector(s),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&b.contains(e)},sel);
ok(frei,'AR-Knopf nicht verdeckt');
await p.click(sel);await W(500);
ok(await p.locator('#arDlg').isVisible(),'Dialog «Haus in AR zeigen» offen');
// Am PC ohne Kamera: Hinweis, «AR starten» gesperrt, Dateien gehen
ok(await ev(()=>document.querySelector('#arDlg [data-ar="start"]').disabled&&/Tablet oder Handy/.test(document.querySelector('#arDlg .hw').textContent)),'PC: Hinweis Tablet, AR starten gesperrt');
ok(await ev(()=>/Massstab/.test(document.querySelector('#arDlg').textContent)),'Tisch: Massstab wählbar');
await p.selectOption('#arDlg [data-arw="mst"]','200');ok(await ev(()=>CAD.ar.ST.mst===200),'Massstab 1:200 gewählt');
// 2. Vor Ort: Bezugspunkte
await p.click('#arDlg [data-ar="ort"]');await W(200);
const P=await ev(()=>CAD.ar.punkte());console.log('Punkte',P.map(q=>q.lab).join(', '));
ok(P.filter(q=>q.art==='Baugespann').length>=4,'Hausecken als Bezugspunkte ('+P.filter(q=>q.art==='Baugespann').length+')');
ok(P.every(q=>/^Hausecke (Nord|Süd|Ost|West)/.test(q.lab)||/^Grenzpunkt \d+$/.test(q.lab)),'Namen nach Himmelsrichtung');
const opts=await p.locator('#arDlg [data-arw="a"] option').count();ok(opts===P.length,'Auswahl Punkt A mit allen Punkten');
await p.selectOption('#arDlg [data-arw="b"]',P[2].id);await W(150);
ok(await ev(id=>CAD.ar.ST.b===id,P[2].id)&&/Abstand A–B im Plan: \d+\.\d\d m/.test(await p.locator('#arDlg').textContent()),'Punkt B gewählt, Abstand angezeigt');
// Grenzpunkte aus dem Geometer erscheinen
await ev(()=>{const g=CAD.GEL.G();g.parz=[[-6,-6],[22,-6],[22,18],[-6,18]]});await p.click('#arDlg [data-ar="tisch"]');await p.click('#arDlg [data-ar="ort"]');await W(150);
ok((await ev(()=>CAD.ar.punkte())).filter(q=>q.art==='Grenzpunkt').length===4,'Grenzpunkte der Parzelle als Bezugspunkte');
// 3. Ausrichten: Modell beliebig gedreht/verschoben im AR-Raum → beide Punkte treffen, Höhe = Terrain bei A
const r=await ev(()=>{const T=CAD.THREE,pA=[2,3],pB=[14,9],th0=0.7,off=new T.Vector3(5,-1.4,-2),hA=-0.3;
 const w=p=>new T.Vector3(p[0],hA,-p[1]).applyAxisAngle(new T.Vector3(0,1,0),th0).add(off);const wA=w(pA),wB=w(pB);
 const a=CAD.ar.ausrichten(pA,pB,wA,wB,hA),g=new T.Group();g.rotation.y=a.th;g.position.set(a.pos.x,a.pos.y,a.pos.z);g.updateMatrixWorld();
 const q=p=>new T.Vector3(p[0],hA,-p[1]).applyMatrix4(g.matrixWorld);const eA=q(pA).distanceTo(wA),eB=q(pB).distanceTo(wB);
 const z0=new T.Vector3(0,0,0).applyMatrix4(g.matrixWorld).y;return{eA,eB,diff:a.diff,z0,off:off.y}});
console.log(JSON.stringify(r));
ok(r.eA<1e-6&&r.eB<1e-6,'zwei Punkte: Plan deckt sich mit gemessenen Punkten');
ok(Math.abs(r.diff)<1e-9,'Abstandskontrolle 0 cm bei exakter Messung');
ok(Math.abs(r.z0-r.off)<1e-6,'±0.00 liegt um Terrain bei A über dem Boden');
// 4. Modell fürs AR: Kopie ohne Schnittebenen, gleich viele Teile
const m=await ev(()=>{CAD.sketch&&CAD.sketch.cut(true,CAD.M.cur);const g=CAD.ar.modell();let n=0,clip=0;g.traverse(o=>{if(o.isMesh){n++;for(const x of [].concat(o.material))if(x.clippingPlanes&&x.clippingPlanes.length)clip++}});
 let n0=0;CAD.model3.traverse(o=>{if(o.isMesh&&o.visible)n0++});const b=new CAD.THREE.Box3();g.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrix))}});
 return{n,n0,clip,h:b.max.y-b.min.y}});
console.log(JSON.stringify(m));
ok(m.n>0&&m.n===m.n0&&m.clip===0,'AR-Modell: alle Teile, ganzes Haus (kein Schnitt)');
ok(m.h>4,'AR-Modell mit voller Höhe ('+m.h.toFixed(2)+' m)');
// 5. Dateien
const f=await ev(async()=>{const u=await CAD.ar.usdz(),g=await CAD.ar.glb();const h=new Uint8Array(await g.slice(0,4).arrayBuffer());return{u:u.size,g:g.size,magic:String.fromCharCode(...h),uz:Array.from(new Uint8Array(await u.slice(0,2).arrayBuffer()))}});
console.log(JSON.stringify(f));
ok(f.u>2000&&f.uz[0]===0x50&&f.uz[1]===0x4b,'USDZ fürs iPad erzeugt ('+f.u+' B)');
ok(f.g>2000&&f.magic==='glTF','GLB erzeugt ('+f.g+' B)');
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:20000}).catch(()=>null),p.click('#arDlg [data-ar="usdz"]')]);
ok(dl&&/\.usdz(\.zip)?$/.test(dl.suggestedFilename()),'Knopf «Datei fürs iPad» lädt .usdz herunter'+(dl?' ('+dl.suggestedFilename()+')':''));
await p.click('#arDlg [data-ar="zu"]');await W(150);ok(!(await p.locator('#arDlg').count()),'Schliessen');
await p.click('#ar_btn');await W(300);ok(await p.locator('#arDlg').isVisible(),'AR auch oben in der 3D-Leiste');await p.click('#arDlg [data-ar="zu"]');await W(150);
// 6. Gerät mit WebXR (Attrappe): «AR starten» frei, Hinweis wie es geht
await ev(()=>{Object.defineProperty(navigator,'xr',{configurable:true,value:{isSessionSupported:async m=>m==='immersive-ar',requestSession:async()=>{throw new Error('Attrappe')}}})});
await p.click(sel);await W(400);
ok(await ev(()=>!document.querySelector('#arDlg [data-ar="start"]').disabled&&/Punkt setzen/.test(document.querySelector('#arDlg .ok').textContent)),'Tablet mit AR: «AR starten» frei, Anleitung Punkt A/B');
await p.click('#arDlg [data-ar="start"]');await W(400);
ok(!(await p.locator('#arOv').count())&&/AR liess sich nicht starten/.test(await p.locator('#ans').textContent()),'Abgelehnte Sitzung: Overlay weg, Meldung');
await p.screenshot({path:'/tmp/ar109.png'});
// 7. Tempo (Christian 19.12.2026 «brutal langsam»): 3D zeichnet im Leerlauf nicht mehr 60× pro Sekunde, beim Drehen sofort
{await ev(()=>{if(CAD.viewMode!=='d3'&&CAD.status)CAD.status.act&&0});const fr=()=>ev(()=>CAD.n3);
 await W(1200);const f0=await fr();await W(2000);const f1=await fr();ok(f1-f0<=4,'Leerlauf: höchstens 1 Bild je Sekunde ('+(f1-f0)+' in 2 s)');
 const cv=await p.locator('#three canvas').boundingBox();await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height/2);await p.keyboard.down('Alt');await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(cv.x+cv.width/2+i*10,cv.y+cv.height/2);await W(30)}await p.mouse.up();await p.keyboard.up('Alt');
 const f2=await fr();ok(f2-f1>=5,'beim Drehen wird gezeichnet ('+(f2-f1)+' Bilder)')}
const e2=errs.filter(e=>!/Failed to load resource/.test(e));console.log('errs',e2);await zu()})();
