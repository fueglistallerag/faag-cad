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
// 8. Baustelle: Ecken im Plan antippen (echt geklickt), Ausgleich mit mehreren Punkten, Geschoss abgeschnitten, Mängel
await ev(()=>CAD.ar.zu());await p.click(sel);await W(300);await p.click('#arDlg [data-ar="bau"]');await W(200);
ok(await ev(()=>/Baustelle/.test(document.querySelector('#arDlg').textContent)&&document.querySelector('#arDlg [data-ar="start"]').disabled),'Baustelle: ohne Ecken gesperrt');
await p.selectOption('#arDlg [data-arw="lv"]','EG');await W(150);
await p.click('#arDlg [data-ar="pick"]');await W(500);
ok(await ev(()=>CAD.viewMode==='plan'&&!!document.querySelector('#arPick')),'Wahl im Plan: Grundriss, Hinweis oben');
// zwei Raumecken des EG: Bildschirmlage berechnen und echt antippen
const ecken=await ev(()=>{const r=CAD.M.rooms.filter(x=>x.lv==='EG').sort((a,b)=>Math.abs(CAD.polyArea(b.poly))-Math.abs(CAD.polyArea(a.poly)))[0];return r.poly.slice(0,3).map(q=>{const s=CAD.W2S(q),b=CAD.svg.getBoundingClientRect();return{q,x:b.left+s[0],y:b.top+s[1]}})});
for(const e of ecken){await p.mouse.click(e.x,e.y);await W(250)}
const bp=await ev(()=>CAD.M.arbau);console.log(JSON.stringify(bp));
ok(bp.pts.length===3&&bp.pts.every((q,i)=>Math.hypot(q.p[0]-ecken[i].q[0],q.p[1]-ecken[i].q[1])<.02),'3 Ecken im Plan gewählt, auf die Raumecke gefangen');
ok(bp.pts.every(q=>/^Ecke /.test(q.lab)),'Ecken benannt ('+bp.pts.map(q=>q.lab).join(', ')+')');
ok(await ev(()=>document.querySelectorAll('#arPickG circle').length===3),'gewählte Ecken im Plan nummeriert');
await p.click('#arPick button');await W(300);
ok(await ev(()=>!!document.querySelector('#arDlg')&&document.querySelectorAll('#arDlg .arpk li').length===3),'Fertig: Dialog mit 3 Ecken');
// Ausgleich: AR-Messung mit Drehung, Verschiebung und 1 cm Messfehler
const rN=await ev(()=>{const T=CAD.THREE,P=CAD.M.arbau.pts.map(q=>q.p),th0=-1.1,off=new T.Vector3(-3,0.2,7),z=0,noise=[[.01,0],[-.01,.005],[0,-.01]];
 const W=P.map((p,i)=>new T.Vector3(p[0],z,-p[1]).applyAxisAngle(new T.Vector3(0,1,0),th0).add(off).add(new T.Vector3(noise[i][0],0,noise[i][1])));
 const a=CAD.ar.ausrichtenN(P,W,0);return{th:a.th,th0,max:a.max,rest:a.rest,dy:a.pos.y-0.2}});
console.log(JSON.stringify(rN));
ok(Math.abs(((rN.th-rN.th0+Math.PI*3)%(Math.PI*2))-Math.PI)<.01&&rN.max<.02&&Math.abs(rN.dy)<1e-9,'Ausgleich 3 Ecken: Drehung stimmt, Restfehler je Ecke < 2 cm ('+rN.rest.map(v=>(v*100).toFixed(1)).join('/')+' cm)');
const cl=await ev(()=>{const g=CAD.ar.modell(CAD.ar.lvClip('EG'));let c=0,n=0;g.traverse(o=>{if(o.isMesh){n++;if([].concat(o.material).every(m=>m.clippingPlanes&&m.clippingPlanes.length===2))c++}});return{c,n,cl:CAD.ar.lvClip('EG')}});
ok(cl.n>0&&cl.c===cl.n&&cl.cl.hi<2.8&&cl.cl.lo<0,'Geschoss EG: Modell oben und unten abgeschnitten ('+JSON.stringify(cl.cl)+')');
// Mangel speichern → BCF-Thema Typ Mangel, Nadel im 3D, Übergabe an BAUZENTRO (Attrappe)
const mg=await ev(async()=>{const w=CAD.M.walls.find(x=>x.lv==='EG');const t=CAD.ar.neuerMangel({title:'Steckdose fehlt',desc:'neben Tür',pos:[2,1,-3],cam:[0,1.6,0],id:w.id,lv:'EG',ort:'Erdgeschoss, Wand'});
 CAD.build3();let pins=0;CAD.model3.traverse(o=>{if(o.userData.mangel===t.guid)pins++});
 const sent=[];CAD.bauzentro={mangel:async m=>{sent.push(m);return{id:'BZ-'+sent.length}}};const n=await CAD.ar.anBauzentro();const n2=await CAD.ar.anBauzentro();
 return{bcf:CAD.M.bcf.filter(x=>x.typ==='Mangel').length,comp:t.comps[0]&&t.comps[0].id===w.id,pins,n,n2,sent:sent[0],bz:t.bz}});
console.log(JSON.stringify(mg));
ok(mg.bcf===1&&mg.comp,'Mangel als BCF-Thema «Mangel» mit Bauteil');
ok(mg.pins>0,'rote Nadel im 3D');
ok(mg.n===1&&mg.n2===0&&mg.bz==='BZ-1'&&mg.sent.titel==='Steckdose fehlt'&&mg.sent.geschoss==='Erdgeschoss'&&mg.sent.bauteil,'Übergabe ans BAUZENTRO einmal je Mangel, mit Titel, Geschoss, Bauteil');
await ev(()=>CAD.ar.zu());await p.click(sel);await W(300);
ok(await ev(()=>/Mängel \(1\)/.test(document.querySelector('#arDlg').textContent)&&/✓ BAUZENTRO/.test(document.querySelector('#arDlg').textContent)),'Mängelliste im Dialog mit Haken BAUZENTRO');
await p.screenshot({path:'/tmp/ar109-bau.png'});await ev(()=>CAD.ar.zu());
const AA=await ev(()=>CAD.ar.modell());const nM=await ev(()=>{let n=0;CAD.ar.modell().traverse(o=>{if(o.isMesh&&o.userData.mangel)n++});return n});ok(nM===0,'Nadeln nicht im AR-Modell doppelt');
// 7. Tempo: siehe 109b-ar2.cjs (eigener Browser, auf GitHub stürzte der lange Lauf ab)
const e2=errs.filter(e=>!/Failed to load resource/.test(e));console.log('errs',e2);await zu()})();
