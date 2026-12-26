// mod:biblio (formate3d) – Büro-Bibliothek liest 3D-Formate: OBJ (cm, Y oben), STL (mm, Z oben), GLB (m), 3DS; Einheit und
// Rückseite automatisch, im Dialog korrigierbar (Einheit, Drehen); speichern, einsetzen, Umriss im Grundriss, Körper in 3D;
// SKP gibt eine Meldung; ZIP mit OBJ + MTL wählt OBJ. Testdateien: tests/fixtures/sessel.gen.cjs (erfunden: «Muster AG Sessel»).
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
try{
const FX=n=>path.join(__dirname,'fixtures',n);
const laden=async f=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#bibp [data-bib="laden"]')]);await fc.setFiles(f)};
const dlg=()=>p.evaluate(()=>{const v=k=>{const e=document.querySelector(`#bibd [data-bibf="${k}"]`);return e?e.value:null};const s=document.querySelector('#bibd .sub'),i=document.querySelector('#bibd [data-bib3info]');
 return{kat:v('kat'),hs:v('hs'),prod:v('prod'),w:+v('w'),d:+v('d'),h:+v('h'),sub:s?s.textContent:'',info:i?i.textContent:'',vw:document.querySelectorAll('#bibd .vw path,#bibd .vw polygon').length}});
const offen=async()=>{await p.evaluate(()=>{if(CAD.tool!=='symbol')CAD.setTool('symbol');CAD.toolOpt&&CAD.toolOpt()});await p.click('#topt [data-bibmgr]');await p.waitForSelector('#bibp.on',{timeout:5000})};
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
await offen();
/* ---------- 1. OBJ in cm, Y oben ---------- */
await laden(FX('muster-sessel.obj'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});
let d=await dlg();console.log(JSON.stringify(d));
ok(d.w===80&&d.d===85&&d.h===78,'OBJ: 80 × 85 × 78 cm (Einheit cm erkannt, Y oben gedreht, Rückenlehne an der Wandseite)');
ok(/OBJ/.test(d.sub)&&/cm, geschätzt/.test(d.sub),'OBJ: «Masse cm, geschätzt» angezeigt');
ok(d.kat==='Möbel'&&d.hs==='Muster AG'&&d.prod==='Sessel','OBJ: Möbel, Hersteller Muster AG, Produkt Sessel (aus dem Objektnamen)');
ok(/B × T × H 80 × 85 × 78 cm/.test(d.info)&&/96 Dreiecke/.test(d.info)&&/Umriss von oben/.test(d.info),'Dialog: «'+d.info.slice(0,60)+'…»');
ok(d.vw>=1,'Vorschaubild aus dem 3D-Körper');
await p.screenshot({path:'/tmp/f3d-dialog.png'});
// Einheit von Hand: mm → 0.8 cm; zurück auf automatisch
await p.selectOption('#bibd [data-bib3="u"]','0.001');await p.waitForTimeout(150);d=await dlg();
ok(d.w===8&&d.h===8&&/mm, von Hand/.test(d.sub),'Einheit von Hand «mm»: Masse 8 × 8 cm (Zahlen der Datei als mm)');
await p.selectOption('#bibd [data-bib3="u"]','');await p.waitForTimeout(150);d=await dlg();ok(d.w===80&&d.d===85,'zurück auf «automatisch»: 80 × 85 cm');
// Drehen: Rückseite weiter, Breite und Tiefe tauschen
await p.click('#bibd [data-bib3="rot"]');await p.waitForTimeout(150);d=await dlg();ok(d.w===85&&d.d===80,'Drehen 90°: 85 × 80 cm');
for(let i=0;i<3;i++){await p.click('#bibd [data-bib3="rot"]');await p.waitForTimeout(120)}d=await dlg();ok(d.w===80&&d.d===85,'4 × Drehen: wieder 80 × 85 cm');
// Achse: Z oben ergibt liegende Masse (85 hoch)
await p.selectOption('#bibd [data-bib3="ax"]','z');await p.waitForTimeout(150);d=await dlg();ok(d.h===85,'«Z oben» von Hand: Höhe 85 cm (Datei liegt)');
await p.selectOption('#bibd [data-bib3="ax"]','y');await p.waitForTimeout(150);d=await dlg();ok(d.h===78,'«Y oben»: Höhe 78 cm');
await p.click('#bibd [data-bibd="ok"]');await p.waitForSelector('#bibp.on [data-bibo]',{timeout:5000});
/* ---------- 2. STL (ASCII) in mm ---------- */
await laden(FX('muster-sessel.stl'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});d=await dlg();console.log(JSON.stringify(d));
ok(d.w===80&&d.d===85&&d.h===78&&/STL/.test(d.sub)&&/mm, geschätzt/.test(d.sub),'STL: 80 × 85 × 78 cm (Einheit mm erkannt, Z oben)');
ok(d.hs==='Muster AG'&&d.prod==='Sessel','STL: Name aus «solid Muster_AG_Sessel»');
await p.click('#bibd [data-bibd="ok"]');await p.waitForTimeout(300);
/* ---------- 3. 3DS (mm, Z oben) ---------- */
await laden(FX('muster-sessel.3ds'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});d=await dlg();console.log(JSON.stringify(d));
ok(d.w===80&&d.d===85&&d.h===78&&/3DS/.test(d.sub),'3DS: 80 × 85 × 78 cm');
await p.click('#bibd [data-bibd="zu"]');await p.waitForTimeout(150);
/* ---------- 4. ZIP mit OBJ + MTL ---------- */
await laden(FX('muster-sessel-obj.zip'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});d=await dlg();console.log(d.sub);
ok(/OBJ gewählt/.test(d.sub)&&/MTL/.test(d.sub)&&/^muster-sessel\.obj · OBJ/.test(d.sub)&&d.w===80,'ZIP: OBJ gewählt (MTL, TXT dabei), 80 cm');
await p.click('#bibd [data-bibd="zu"]');await p.waitForTimeout(150);
/* ---------- 5. SKP: Meldung ---------- */
fs.writeFileSync('/tmp/f3d-sessel.skp','SketchUp Model');await laden('/tmp/f3d-sessel.skp');await p.waitForSelector('#bibd.on [data-bibwarn]',{timeout:10000});
const sw=await p.evaluate(()=>document.querySelector('#bibd [data-bibwarn]').textContent);ok(/DAE, OBJ oder 3DS exportieren/.test(sw),'SKP: «'+sw.slice(0,70)+'…»');
await p.click('#bibd [data-bibd="zu"]');await p.waitForTimeout(150);
/* ---------- 6. GLB in m: speichern und einsetzen ---------- */
await laden(FX('muster-sessel.glb'));await p.waitForSelector('#bibd.on [data-bibd="ok"]',{timeout:30000});d=await dlg();console.log(JSON.stringify(d));
ok(d.w===80&&d.d===85&&d.h===78&&/GLB/.test(d.sub)&&/m, aus der Datei/.test(d.sub),'GLB: 80 × 85 × 78 cm (Meter aus der Datei)');
await p.click('#bibd [data-bibd="okset"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>!!CAD.biblio.PLACE&&CAD.biblio.PLACE.o.fmt==='GLB'),'Speichern und einsetzen');
ok(await p.evaluate(()=>CAD.biblio.LIB.length===3&&CAD.biblio.LIB.every(o=>o.geo&&o.ol&&o.fv)),'Bibliothek: 3 Objekte mit Körper, Umriss und Vorschaubild');
// freie Stelle in einem Raum, weit weg von Wänden
const pt=await p.evaluate(()=>{const C=CAD;C.joints();const rs=C.M.rooms.filter(r=>r.lv===C.M.cur&&r.poly).map(r=>{const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]);return{c:[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2],a:(Math.max(...xs)-Math.min(...xs))*(Math.max(...ys)-Math.min(...ys))}}).sort((a,b)=>b.a-a.a);
 for(const r0 of rs)for(const dx of [1.6,-1.6,0]){const r={c:[r0.c[0]+dx,r0.c[1]-.6]};if(C.wallAt(r.c,1.2))continue;C.pv.cx=r.c[0];C.pv.cy=r.c[1];C.pv.s=60;C.renderPlan();return{q:r.c,s:C.W2S(r.c)}}return null});
ok(!!pt,'freie Stelle im grössten Raum');
const box=await p.locator('#svg').boundingBox();
await p.mouse.move(box.x+pt.s[0]-30,box.y+pt.s[1]);await p.mouse.move(box.x+pt.s[0],box.y+pt.s[1],{steps:4});await p.waitForTimeout(100);
ok(await p.evaluate(()=>!!document.querySelector('#svg g[opacity=".75"] polygon')),'Vorschau beim Fahren über den Plan');
await p.mouse.click(box.x+pt.s[0],box.y+pt.s[1]);await p.waitForTimeout(300);
const e=await p.evaluate(()=>{const e=(CAD.M.bib||[]).slice(-1)[0];return e&&{id:e.id,w:e.w,d:e.d,h:e.h,ol:(e.ol||[]).length,hs:e.bib.hs,prod:e.bib.prod,pts:e.ol&&e.ol[0].length}});console.log(JSON.stringify(e));
ok(e&&Math.abs(e.w-.8)<.002&&Math.abs(e.d-.85)<.002&&Math.abs(e.h-.78)<.002&&e.hs==='Muster AG'&&e.prod==='Sessel','gesetzt: Sessel 80 × 85 × 78 cm, Muster AG');
const g=await p.evaluate(id=>{const g=document.querySelector(`#svg g[data-id="${id}"]`);return g?g.querySelectorAll('polygon').length:0},e&&e.id);
ok(g>=2&&e.ol>=1&&e.pts>=4,'Grundriss: Umriss von oben als Symbol ('+e.pts+' Ecken)');
await p.mouse.click(box.x+20,box.y+box.height-20);await p.waitForTimeout(150);
await p.evaluate(q=>{CAD.scale=50;CAD.pv.cx=q[0];CAD.pv.cy=q[1];CAD.pv.s=150;CAD.renderPlan()},pt.q);await p.waitForTimeout(200);await p.screenshot({path:'/tmp/f3d-plan.png'});await p.evaluate(()=>{CAD.scale=100;CAD.renderPlan()});
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);ok(await p.evaluate(()=>CAD.viewMode==='d3'),'3D-Ansicht');
const m3=await p.evaluate(id=>{let n=0,z=[1e9,-1e9];CAD.scene.traverse(m=>{const ids=m.userData&&m.userData.ids;if(!ids)return;const pa=m.geometry&&m.geometry.attributes.position;ids.forEach((x,i)=>{if(x!==id)return;n++;for(let k=0;k<3;k++){const y=pa.getY(i*3+k);z[0]=Math.min(z[0],y);z[1]=Math.max(z[1],y)}})});return{n,hz:+(z[1]-z[0]).toFixed(3)}},e&&e.id);console.log(JSON.stringify(m3));
ok(m3.n>=90&&Math.abs(m3.hz-.78)<.01,'3D: Körper aus der GLB-Datei ('+m3.n+' Dreiecke, '+Math.round(m3.hz*100)+' cm hoch)');
await p.evaluate(id=>{const e=CAD.findAny(id);if(CAD.focus3)CAD.focus3(id)},e&&e.id);await p.screenshot({path:'/tmp/f3d-3d.png'});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
await offen();await p.screenshot({path:'/tmp/f3d-liste.png'});
ok(await p.evaluate(()=>document.querySelectorAll('#bibp [data-bibo]').length===3&&[...document.querySelectorAll('#bibp [data-bibo] .th svg path')].length>=3),'Bibliothek: 3 Sessel mit Vorschaubild');
await p.keyboard.press('Escape');
// Einheit geschätzt (Grösse): mm/cm/m
const es=await p.evaluate(()=>[850,85,.85,2100,350,30].map(m=>CAD.formate3d.schaetzen(m)).join(','));ok(es==='0.001,0.01,1,0.001,0.001,0.01','Einheit aus der Grösse: '+es);
// STEP/IGES: Leser vorhanden (occt-import-js), wenn die lokale Kopie da ist
const stp='/tmp/cdn/occt-import-js@0.0.23/package/test/testfiles/cax-if/as1-oc-214.stp';
if(fs.existsSync(stp)){const r=await p.evaluate(async b=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));const A=await CAD.biblio.lesen(new File([u],'as1-oc-214.stp'));return{fmt:A.fmt,w:A.w,e:A.einheit,n:A.ntri}},fs.readFileSync(stp).toString('base64'));console.log(JSON.stringify(r));
 ok(r.fmt==='STEP'&&Math.abs(r.w-.15)<.01&&/aus der Datei/.test(r.e)&&r.n>100,'STEP über occt-import-js: Baugruppe 15 cm breit');}
else console.log('(STEP-Prüfung übersprungen: occt-import-js nicht in /tmp/cdn)');
}catch(e){errs.push(String(e&&e.stack||e))}
console.log('errs',errs);await zu()})();
