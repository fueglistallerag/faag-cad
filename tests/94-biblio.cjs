// mod:biblio – Büro-Bibliothek: IFC eines Herstellers (erfunden: Muster AG) importieren, Kategorie und Masse aus dem Pset,
// speichern, suchen, als Öffnung in eine Wand setzen (Hersteller-Eigenschaft, Breite, Fensterliste, 3D-Körper);
// DXF-Block als Symbol an eine Wand setzen (Shift = weitersetzen); ZIP wählt IFC; RFA gibt eine Meldung; Export/Import .bzlib.
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
try{
const FX=n=>path.join(__dirname,'fixtures',n);
const knopf=async re=>p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('button')].find(x=>re.test(x.textContent.replace(/­/g,'').trim()));if(!b)return null;b.id=b.id||('k'+Math.random().toString(36).slice(2));return '#'+b.id},re.source);
const laden=async(f)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#bibp [data-bib="laden"]')]);await fc.setFiles(f)};
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
/* ---------- 1. Bibliothek öffnen (Einfügen › Bibliothek) ---------- */
const kb=await knopf(/^Bibliothek$/);ok(!!kb,'Leiste: ein Knopf «Bibliothek» (mod:bibliothek1)');
await p.click(kb);await p.waitForSelector('#topt [data-bibmgr]',{timeout:5000});
ok(await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.textContent.replace(/\u00ad/g,'').trim()==='Bibliothek').length===1),'nur ein Knopf «Bibliothek»');
await p.click('#topt [data-bibmgr]');await p.waitForSelector('#bibp.on',{timeout:5000});
ok(await p.evaluate(()=>/Noch keine Objekte/.test(document.querySelector('#bibp').textContent)),'leere Bibliothek: kein vorbefüllter Herstellerkatalog');
/* ---------- 2. IFC importieren ---------- */
await laden(FX('muster-fenster-mf80.ifc'));
await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});
const d=await p.evaluate(()=>{const v=k=>document.querySelector(`#bibd [data-bibf="${k}"]`).value;return{kat:v('kat'),hs:v('hs'),prod:v('prod'),w:+v('w'),h:+v('h'),kw:v('kw'),sill:+v('sill'),vw:document.querySelectorAll('#bibd .vw path').length}});console.log(JSON.stringify(d));
ok(d.kat==='Fenster','Dialog: Kategorie Fenster vorgeschlagen (IfcWindow)');
ok(d.w===120&&d.h===140,'Masse aus dem Pset: 120/140 cm (Körper 118/138)');
ok(d.hs==='Muster AG'&&/MF-80/.test(d.prod),'Hersteller und Produkt aus Pset_ManufacturerTypeInformation');
ok(/Uw = 0.82/.test(d.kw)&&/Rw = 38 dB/.test(d.kw),'Kennwerte Uw und Rw aus Pset_WindowCommon');
ok(d.vw===1,'Vorschaubild aus dem 3D-Körper');
await p.fill('#bibd [data-bibf="quelle"]','Herstellerseite');
await p.screenshot({path:'/tmp/bib-dialog.png'});
await p.click('#bibd [data-bibd="ok"]');await p.waitForSelector('#bibp.on [data-bibo]',{timeout:5000});
ok(await p.evaluate(()=>document.querySelectorAll('#bibp [data-bibo]').length===1&&/MF-80/.test(document.querySelector('#bibp [data-bibo]').textContent)),'in der Bibliothek sichtbar');
await p.fill('#bibp [data-bibq]','uw 0.82');await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.querySelectorAll('#bibp [data-bibo]').length===1),'Suche nach Kennwert findet es');
await p.fill('#bibp [data-bibq]','Briefkasten');await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.querySelectorAll('#bibp [data-bibo]').length===0&&/Nichts gefunden/.test(document.querySelector('#bibp').textContent)),'Suche ohne Treffer');
await p.fill('#bibp [data-bibq]','muster');await p.click('#bibp [data-bibk="Sanitär"]');await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.querySelectorAll('#bibp [data-bibo]').length===0),'Filter Sanitär blendet das Fenster aus');
await p.click('#bibp [data-bibk="Fenster"]');await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.querySelectorAll('#bibp [data-bibo]').length===1),'Filter Fenster zeigt es');
await p.screenshot({path:'/tmp/bib-liste.png'});
/* ---------- 3. als Öffnung in eine Aussenwand ---------- */
await p.click('#bibp [data-bibset]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!document.querySelector('#bibp.on')&&!!CAD.biblio.PLACE),'Einsetzen: Bibliothek schliesst, Setzen läuft');
const box=await p.locator('#svg').boundingBox();
const sp=await p.evaluate(()=>{const C=CAD;C.joints();const ws=C.M.walls.filter(w=>w.lv===C.M.cur&&w.type.startsWith('AW')).map(w=>({w,I:C.infC.get(w.id)})).filter(x=>Math.abs(x.I.u[1])<.01).sort((a,b)=>Math.min(a.w.a[1],a.w.b[1])-Math.min(b.w.a[1],b.w.b[1]));
 for(const {w,I} of ws)for(let t=1;t<I.L-1;t+=.1){const f=C.fitOpening(w,t,1.2);if(!f.err&&Math.abs(f.t-t)<.01){const q=C.pt(I,t,0);C.pv.cx=q[0];C.pv.cy=q[1]+1;C.pv.s=55;C.renderPlan();return C.W2S(C.pt(I,t,0))}}return null});
ok(!!sp,'freie Stelle in einer Aussenwand');
await p.mouse.move(box.x+sp[0]-25,box.y+sp[1]);await p.mouse.move(box.x+sp[0],box.y+sp[1],{steps:4});await p.mouse.click(box.x+sp[0],box.y+sp[1]);await p.waitForTimeout(300);
const o=await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.bib);return o&&{id:o.id,kind:o.kind,w:o.w,h:o.h,sill:o.sill,uw:o.uw,hs:o.bib.hs,prod:o.bib.prod,typ:o.typName}});console.log(JSON.stringify(o));
ok(o&&o.kind==='fenster'&&Math.abs(o.w-1.2)<1e-6&&Math.abs(o.h-1.4)<1e-6&&Math.abs(o.sill-.9)<1e-6,'Öffnung (Fenster) 1.20 × 1.40 m, Brüstung 90 cm in der Wand');
ok(o&&o.hs==='Muster AG'&&/MF-80/.test(o.prod)&&o.uw===.82,'Eigenschaften: Hersteller, Produkt, Uw 0.82');
ok(await p.evaluate(()=>{const t=document.querySelector('#props').textContent;return /Herstellerobjekt/.test(t)&&/Muster AG/.test(t)&&/0.82 W/.test(t)}),'Eigenschaftenfeld zeigt Herstellerobjekt mit Kennwerten');
const lab=await p.evaluate(id=>(document.querySelector(`#svg [data-biblab="${id}"]`)||{}).textContent||'',o&&o.id);ok(/Muster AG MF-80/.test(lab),'Grundriss: Beschriftung «'+lab+'»');
await p.mouse.click(box.x+20,box.y+box.height-20);await p.waitForTimeout(150);
await p.evaluate(id=>{const o=CAD.M.open.find(x=>x.id===id),w=CAD.M.walls.find(v=>v.id===o.wall),I=CAD.infC.get(w.id),q=CAD.pt(I,o.t,0);CAD.scale=50;CAD.pv.cx=q[0];CAD.pv.cy=q[1];CAD.pv.s=130;CAD.renderPlan()},o.id);await p.waitForTimeout(200);await p.screenshot({path:'/tmp/bib-fenster.png'});await p.evaluate(()=>{CAD.scale=100;CAD.renderPlan()});
const li=await p.evaluate(id=>{const L=CAD.listen.LISTS.fenster;const r=L.rows().find(r=>r.id===id);return r&&{hs:r.v.hs,prod:r.v.prod,u:r.v.u,typ:r.v.typ,cols:L.cols.map(c=>c.k).join(',')}},o&&o.id);console.log(JSON.stringify(li));
ok(li&&li.hs==='Muster AG'&&/MF-80/.test(li.prod)&&li.u===.82&&/hs,prod,bem$/.test(li.cols),'Fensterliste: Hersteller, Produkt, U-Wert');
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);ok(await p.evaluate(()=>CAD.viewMode==='d3'),'3D-Ansicht');
const m3=await p.evaluate(id=>{let n=0;CAD.scene.traverse(m=>{const ids=m.userData&&m.userData.ids;if(ids)for(const x of ids)if(x===id)n++});return n},o&&o.id);
ok(m3>=12,'3D: Körper aus der IFC-Datei ('+m3+' Dreiecke)');
await p.screenshot({path:'/tmp/bib-3d.png'});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
/* ---------- 4. DXF-Block als Symbol ---------- */
await p.evaluate(()=>{if(CAD.tool!=='symbol')CAD.setTool('symbol');CAD.toolOpt&&CAD.toolOpt()});await p.click('#topt [data-bibmgr]');await p.waitForSelector('#bibp.on',{timeout:5000});
await p.click('#bibp [data-bibk=""]');await p.fill('#bibp [data-bibq]','');
await laden(FX('muster-waschtisch-wt60.dxf'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});
const d2=await p.evaluate(()=>{const v=k=>document.querySelector(`#bibd [data-bibf="${k}"]`).value;return{kat:v('kat'),hs:v('hs'),prod:v('prod'),w:+v('w'),d:+v('d'),sub:document.querySelector('#bibd .sub').textContent}});console.log(JSON.stringify(d2));
ok(d2.kat==='Sanitär'&&d2.hs==='Muster AG'&&d2.prod==='Waschtisch WT-60'&&d2.w===60&&d2.d===45&&/Masse aus der Datei/.test(d2.sub),'DXF: Sanitär, Muster AG, 60×45 cm (Einheit mm aus der Datei)');
await p.click('#bibd [data-bibd="okset"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!!CAD.biblio.PLACE&&CAD.biblio.PLACE.o.kat==='Sanitär'),'Speichern und einsetzen');
const wp=await p.evaluate(()=>{const C=CAD;C.joints();const ws=C.M.walls.filter(w=>w.lv===C.M.cur&&!w.type.startsWith('AW')).map(w=>({w,I:C.infC.get(w.id)})).filter(x=>x.I.L>2).sort((a,b)=>b.I.L-a.I.L);
 for(const {w,I} of ws){const n=I.ly.length,mid=(I.d[0]+I.d[n])/2,face=I.d[0],dir=Math.sign(face-mid)||1;const fr=t=>{const q=C.pt(I,t,face+dir*.3),h=C.wallAt(q,.65);return h&&h.w.id===w.id?q:null};
  const T=[];for(let t=.3;t<I.L-.3;t+=.05)if(fr(t))T.push(t);const t0=T[Math.floor(T.length/2)],t1=T.find(t=>Math.abs(t-t0)>=.7);if(t0==null||t1==null)continue;
  const q=fr(t0),q2=fr(t1);C.pv.cx=q[0];C.pv.cy=q[1];C.pv.s=60;C.renderPlan();return{a:C.W2S(q),q2,wid:w.id,face,dir}}return null});
const box2=await p.locator('#svg').boundingBox();Object.assign(box,box2);
await p.mouse.move(box.x+wp.a[0]-20,box.y+wp.a[1]);await p.mouse.move(box.x+wp.a[0],box.y+wp.a[1],{steps:3});
await p.keyboard.down('Shift');await p.mouse.click(box.x+wp.a[0],box.y+wp.a[1]);await p.keyboard.up('Shift');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!!CAD.biblio.PLACE&&(CAD.M.bib||[]).length===1),'Shift-Klick: weitersetzen');
await p.waitForTimeout(200);Object.assign(box,await p.locator('#svg').boundingBox());wp.b=await p.evaluate(q=>CAD.W2S(q),wp.q2);
await p.mouse.move(box.x+wp.b[0],box.y+wp.b[1],{steps:3});await p.mouse.click(box.x+wp.b[0],box.y+wp.b[1]);await p.waitForTimeout(200);
const es=await p.evaluate(w=>{const C=CAD,I=C.infC.get(w.wid);return(C.M.bib||[]).map(e=>{const off=(e.p[0]-I.a[0])*I.n[0]+(e.p[1]-I.a[1])*I.n[1];return{id:e.id,abst:Math.abs(off-w.face),rot:e.rot,sym:(e.sym||[]).length,hs:e.bib.hs}})},wp);console.log(JSON.stringify(es));
ok(es.length===2&&es.every(e=>Math.abs(e.abst-.225)<.01&&e.sym>40&&e.hs==='Muster AG')&&!(await p.evaluate(()=>!!CAD.biblio.PLACE)),'zwei Waschtische an der Wand ausgerichtet (Hinterkante an der Wand), dann fertig');
const lines=await p.evaluate(id=>{const g=document.querySelector(`#svg g[data-id="${id}"]`);return g?(g.querySelector('path')||{getAttribute:()=>''}).getAttribute('d').split('M').length-1:0},es[0]&&es[0].id);ok(lines>30,'Grundriss: Symbol aus dem DXF-Block ('+lines+' Linien)');
ok(await p.evaluate(()=>/Waschtisch WT-60/.test(document.querySelector('#props').textContent)&&!!document.querySelector('#props [data-biba="rot"]')),'Eigenschaften: Produkt, Drehen');
const r0=await p.evaluate(()=>CAD.findAny(CAD.sel).rot);await p.click('#props [data-biba="rot"]');await p.waitForTimeout(100);
ok(await p.evaluate(r=>Math.abs(((CAD.findAny(CAD.sel).rot-r+360)%360)-90)<1e-6,r0),'Drehen 90°');await p.click('#props [data-biba="rot"]');await p.click('#props [data-biba="rot"]');await p.click('#props [data-biba="rot"]');
await p.evaluate(()=>{const e=CAD.M.bib[0];CAD.scale=50;CAD.pv.cx=e.p[0];CAD.pv.cy=e.p[1];CAD.pv.s=160;CAD.renderPlan()});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/bib-waschtisch.png'});await p.evaluate(()=>{CAD.scale=100;CAD.renderPlan()});
ok(await p.evaluate(()=>CAD.listen.LISTS.bib.rows().length===2),'Liste «Objekte aus der Bibliothek»: 2 Zeilen');
/* ---------- 5. ZIP wählt IFC, RFA gibt Meldung ---------- */
await p.evaluate(()=>{if(CAD.tool!=='symbol')CAD.setTool('symbol');CAD.toolOpt&&CAD.toolOpt()});await p.click('#topt [data-bibmgr]');await p.waitForSelector('#bibp.on',{timeout:5000});
await laden(FX('muster-fenster-mf80.zip'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});
const zt=await p.evaluate(()=>document.querySelector('#bibd .sub').textContent);console.log(zt);
ok(/IFC gewählt/.test(zt)&&/^muster-fenster-mf80\.ifc · IFC/.test(zt),'ZIP: IFC gewählt (DXF und TXT übergangen)');
await p.click('#bibd [data-bibd="zu"]');
fs.writeFileSync('/tmp/bib-tuer.rfa','Revit Family');await laden('/tmp/bib-tuer.rfa');await p.waitForSelector('#bibd.on [data-bibwarn]',{timeout:10000});
const rw=await p.evaluate(()=>document.querySelector('#bibd [data-bibwarn]').textContent);ok(/IFC oder DWG/.test(rw),'RFA: «'+rw+'»');
await p.click('#bibd [data-bibd="zu"]');
/* ---------- 6. Export / Import ---------- */
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#bibp [data-bib="export"]')]);await dl.saveAs('/tmp/bib-export.bzlib');
const ex=JSON.parse(fs.readFileSync('/tmp/bib-export.bzlib','utf8'));ok(ex.format==='bzlib'&&ex.objekte.length===2&&ex.objekte.some(o=>o.geo),'Export: .bzlib mit 2 Objekten (inkl. 3D-Körper)');
p.on('dialog',dg=>dg.accept());
for(let i=0;i<2;i++){await p.click('#bibp [data-bibdel]');await p.click('#cfFrage [data-f="ok"]');await p.waitForTimeout(250)}// mod:artif – eigener Dialog
ok(await p.evaluate(()=>CAD.biblio.LIB.length===0&&/Noch keine Objekte/.test(document.querySelector('#bibp').textContent)),'beide gelöscht');
ok(await p.evaluate(()=>(CAD.M.bib||[]).length===2),'gesetzte Objekte bleiben im Plan');
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#bibp [data-bib="import"]')]);await fc.setFiles('/tmp/bib-export.bzlib');await p.waitForTimeout(500);
ok(await p.evaluate(()=>CAD.biblio.LIB.length===2&&document.querySelectorAll('#bibp [data-bibo]').length===2),'Import: wieder 2 Objekte');
await p.screenshot({path:'/tmp/bib-import.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(100);ok(await p.evaluate(()=>!document.querySelector('#bibp.on')),'Esc schliesst');
// PDF-Datenblatt: Kennwerte aus dem Text
const kt=await p.evaluate(()=>CAD.biblio.kwAusText('Technische Daten: Uw = 0,78 W/m2K, Ug 0.5, g-Wert: 0.52, Rw (C;Ctr) 42 dB, EI30, RC2').map(q=>q.join(' ')).join(' · '));
ok(kt==='Uw 0.78 W/m²K · Ug 0.5 W/m²K · g 0.52 · Rw 42 dB · EI 30 · RC 2','Datenblatt-Text: '+kt);
// nach Neuladen: Bibliothek aus dem Browser-Speicher, Objekt im Modell
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.biblio,null,{timeout:20000});await p.evaluate(()=>CAD.biblio.READY);
ok(await p.evaluate(()=>CAD.biblio.LIB.length===2),'Bibliothek bleibt nach Neuladen (IndexedDB)');
}catch(e){errs.push(String(e&&e.stack||e))}
console.log('errs',errs);await zu()})();
