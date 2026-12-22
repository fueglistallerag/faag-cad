// mod:import2 – DTM aus LandXML (Dreiecke des Geometers), DWG-Hinweis, Briefkasten aus Herstellerdatei (DXF-Ansicht)
// freistehend und eingelassen: Masse aus der Datei, Fassade zeigt die Ansicht, Grundriss Rechteck mit Bezeichnung
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
try{
const knopf=async re=>p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('button')].find(x=>re.test(x.textContent.replace(/­/g,'').trim()));if(!b)return null;b.id=b.id||('k'+Math.random().toString(36).slice(2));return '#'+b.id},re.source);
/* ---------- 1. LandXML ---------- */
const dtm=await knopf(/DTM laden$/);ok(!!dtm,'Knopf «Geometer / DTM laden»');let fc;/* mod:menue7 ein Knopf, Art wird erkannt */
await p.click(dtm);await p.setInputFiles('#geofile',path.join(__dirname,'fixtures','dgm.xml'));
await p.waitForSelector('#geox [data-geo="ok"]',{timeout:20000});/* mod:menue7 LandXML über den Geometer-Import (gleiche Dreiecke) */
const txt=await p.evaluate(()=>document.querySelector('#geox').textContent);console.log(txt.slice(0,300));
ok(/LandXML \(121 Punkte, 200 Dreiecke, 1 Bruchkante\)/.test(txt)&&/LV95/.test(txt),'Vorschau: LandXML mit Punkten, Dreiecken, Bruchkante, LV95');
await p.click('#geox [data-geo="ok"]');await p.waitForTimeout(500);
const g=await p.evaluate(()=>{const g=CAD.GEL.G(),t=CAD.GEL.tinOf('gew');return{n:g.tp.gew.length,tri:g.tri&&g.tri.T.length,same:!!(g.tri&&t.T===g.tri.T)}});console.log(JSON.stringify(g));
ok(g.n===132&&g.tri===200&&g.same,'Dreiecke des Geometers übernommen (200), Terrain daraus');
const dz=await p.evaluate(()=>{const H=CAD.GEL.footHull(),ys=H.map(q=>q[1]),xs=H.map(q=>q[0]),cx=(Math.min(...xs)+Math.max(...xs))/2;return CAD.GEL.hAt('gew',[cx,Math.max(...ys)+3])-CAD.GEL.hAt('gew',[cx,Math.min(...ys)-3])});
ok(dz>0.8,'Gefälle: Nord höher als Süd ('+dz.toFixed(2)+' m)');
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(700);await p.screenshot({path:'/tmp/i2-dgm-ost.png'});
/* ---------- 2. DWG ohne gültigen Inhalt → klare Meldung ---------- */
fs.writeFileSync('/tmp/i2-kaputt.dwg','AC1032 kein echter Inhalt');await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
await p.click(await knopf(/DTM laden$/));await p.setInputFiles('#geofile','/tmp/i2-kaputt.dwg');/* mod:menue7 DWG → Geometer-Import (gleicher DWG-Leser) */
await p.waitForFunction(()=>/DXF/.test((document.querySelector('#geox .warn')||{}).textContent||''),null,{timeout:60000});
ok(true,'DWG nicht lesbar: «'+await p.evaluate(()=>document.querySelector('#geox .warn').textContent)+'»');
await p.click('#geox [data-geo="zu"]');
/* ---------- 3. Briefkasten aus Herstellerdatei, freistehend ---------- */
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
await p.mouse.click(300,300);await p.keyboard.press('Escape');
await p.keyboard.press('e');await p.waitForTimeout(300);
ok(await p.evaluate(()=>!!document.querySelector('#eakat.on [data-eac="bk_her"]')),'Katalog: «Herstellerdatei laden» bei den Briefkästen');
[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-eac="bk_her"]')]);await fc.setFiles(path.join(__dirname,'fixtures','briefkasten.dxf'));
await p.waitForSelector('#i2her [data-i2="setzen"]',{timeout:20000});
const d=await p.evaluate(()=>{const v=k=>document.querySelector(`#i2her [data-i2f="${k}"]`).value;return{name:v('name'),hs:v('hersteller'),w:+v('w'),h:+v('h'),lin:document.querySelectorAll('#i2her [data-i2vw] path').length}});console.log(JSON.stringify(d));
ok(d.w===118&&d.h===150,'Masse aus der Datei: 118/150 cm');ok(/Briefkastenanlage MINIMUM/.test(d.name)&&d.hs==='Ernst Schweizer AG','Bezeichnung und Hersteller aus dem Text der Datei');
ok(d.lin===1,'Vorschau der Ansicht');
await p.screenshot({path:'/tmp/i2-dialog.png'});
await p.click('#i2her [data-i2="setzen"]');await p.waitForTimeout(200);
// Punkt südlich des Gebäudes
const box=await p.locator('#svg').boundingBox();
const pt=await p.evaluate(()=>{const C=CAD,H=C.GEL.footHull(),xs=H.map(q=>q[0]),ys=H.map(q=>q[1]);const w=[(Math.min(...xs)+Math.max(...xs))/2,Math.min(...ys)-2.5];C.pv.cx=w[0];C.pv.cy=w[1]+3;C.pv.s=55;C.renderPlan();return C.W2S(w)});
await p.mouse.move(box.x+pt[0]-30,box.y+pt[1]);await p.mouse.move(box.x+pt[0],box.y+pt[1],{steps:4});await p.mouse.click(box.x+pt[0],box.y+pt[1]);await p.waitForTimeout(300);
const e=await p.evaluate(()=>{const e=(CAD.M.ebk||[]).find(x=>x.her);return e&&{id:e.id,w:e.w,h:e.h,uk:e.uk,name:e.her.name,v:(e.her.v||[]).length}});console.log(JSON.stringify(e));
ok(e&&Math.abs(e.w-1.18)<1e-6&&Math.abs(e.h-1.5)<1e-6&&e.uk===0&&e.v>40,'freistehend gesetzt: 1.18 × 1.50 m, ab Boden, Ansicht gespeichert');
const lab=await p.evaluate(id=>[...document.querySelectorAll(`#svg text`)].map(t=>t.textContent).find(t=>/^BK Briefkastenanlage/.test(t))||'',e&&e.id);
ok(/BK Briefkastenanlage MINIMUM 3x2 118\/150/.test(lab),'Grundriss: Rechteck mit Bezeichnung «'+lab+'»');
ok(await p.evaluate(()=>/Herstellerdatei/.test(document.querySelector('#props').textContent)&&!!document.querySelector('#props [data-i2k="name"]')),'Eigenschaften: Herstellerdatei, Bezeichnung änderbar');
await p.screenshot({path:'/tmp/i2-grundriss.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(800);
const an=await p.evaluate(id=>{const pa=document.querySelector(`#svg [data-i2ans="${id}"]`);if(!pa)return null;const b=pa.getBBox();return{w:b.width,h:b.height,n:(pa.getAttribute('d').match(/M/g)||[]).length}},e&&e.id);console.log(JSON.stringify(an));
const k=await p.evaluate(()=>CAD.W2S([1,0])[0]-CAD.W2S([0,0])[0]);
ok(an&&an.n>40&&Math.abs(an.w/an.h-1.18/1.5)<.03&&Math.abs(an.w-1.18*k)<2,'Fassade Süd: Ansicht aus der Datei in richtiger Grösse');
await p.screenshot({path:'/tmp/i2-fassade.png'});
/* ---------- 4. eingelassen in eine Wand ---------- */
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
// mod:schiene4: nicht mehr in Import/Export, sondern Bauteil ▾ › Einbauteile › «Briefkasten vom Hersteller»
ok(!(await knopf(/^Briefkasten \(Hersteller\)$/)),'Import/Export ohne «Briefkasten (Hersteller)»');
await p.click('#rb .lsdd[data-lsgal="bauteil"]');await p.waitForTimeout(300);
[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#lsGal .lsgi:has-text("Briefkasten vom Hersteller")')]);await fc.setFiles(path.join(__dirname,'fixtures','briefkasten.dxf'));
await p.waitForSelector('#i2her [data-i2="setzen"]',{timeout:20000});
await p.selectOption('#i2her [data-i2f="art"]','wand');await p.waitForTimeout(100);
const sill=await p.evaluate(()=>+document.querySelector('#i2her [data-i2f="uk"]').value);ok(sill>=0&&sill<=20,'Brüstung vorgeschlagen '+sill+' cm');
await p.click('#i2her [data-i2="setzen"]');await p.waitForTimeout(200);
const sp=await p.evaluate(()=>{const C=CAD;C.joints();const ws=C.M.walls.filter(w=>w.lv===C.M.cur&&w.type.startsWith('AW')).map(w=>({w,I:C.infC.get(w.id)})).filter(x=>Math.abs(x.I.u[1])<.01).sort((a,b)=>Math.min(a.w.a[1],a.w.b[1])-Math.min(b.w.a[1],b.w.b[1]));
 for(const {w,I} of ws)for(let t=1;t<I.L-1;t+=.1){const f=C.fitOpening(w,t,1.18);if(!f.err&&Math.abs(f.t-t)<.01){const q=C.pt(I,t,0);C.pv.cx=q[0];C.pv.cy=q[1]+1;C.pv.s=55;C.renderPlan();return C.W2S(C.pt(I,t,0))}}return null});
ok(!!sp,'freie Stelle in einer Aussenwand');
await p.mouse.move(box.x+sp[0]-25,box.y+sp[1]);await p.mouse.move(box.x+sp[0],box.y+sp[1],{steps:4});await p.mouse.click(box.x+sp[0],box.y+sp[1]);await p.waitForTimeout(300);
const o=await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.her);return o&&{id:o.id,w:o.w,h:o.h,ea:o.ea,sill:o.sill}});console.log(JSON.stringify(o));
ok(o&&o.ea==='briefkasten'&&Math.abs(o.w-1.18)<1e-6&&Math.abs(o.h-1.5)<1e-6,'eingelassen gesetzt: Öffnung 1.18 × 1.50 m');
const lab2=await p.evaluate(id=>[...document.querySelectorAll(`#svg [data-id="${id}"] text`)].map(t=>t.textContent).join('|'),o&&o.id);
ok(/BK Briefkastenanlage MINIMUM 3x2 118\/150/.test(lab2),'Grundriss: Beschriftung der Öffnung «'+lab2+'»');
await p.screenshot({path:'/tmp/i2-wand.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(800);
ok(await p.evaluate(id=>!!document.querySelector(`#svg [data-i2ans="${id}"]`),o&&o.id),'Fassade: Ansicht in der Wand');
await p.screenshot({path:'/tmp/i2-fassade2.png'});
// Bild als Ansicht: Breite eintippen, Höhe folgt
const A=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=200;c.height=100;const x=c.getContext('2d');x.fillStyle='#888';x.fillRect(10,10,180,80);const b=await new Promise(r=>c.toBlob(r,'image/png'));return (await CAD.import2.herLesen(new File([b],'BK Ansicht.png',{type:'image/png'})))});
ok(A&&A.img&&Math.abs(A.h/A.w-.5)<1e-6&&A.name==='BK Ansicht','Bild: Seitenverhältnis 2:1, Bezeichnung aus Dateiname');
// STEP: Meldung
const st=await p.evaluate(async()=>{try{await CAD.import2.herLesen(new File(['ISO-10303-21;'],'a.stp'))}catch(e){return e.message}});ok(/IFC oder DXF/.test(st||''),'STEP: klare Meldung');
}catch(e){errs.push(String(e&&e.stack||e))}
console.log('errs',errs);await zu()})();
