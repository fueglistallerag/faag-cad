// mod:bild3 – 3D-Bild auf dem Planblatt (Christian 25.12.2026): aufs Blatt setzen, schnelles Bild, beim PDF schön gerechnet,
// unverändert nicht nochmals, nach einer Änderung am Modell neu, Abbrechen exportiert nichts.
const {oeffnen}=require('./hilfe.cjs'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1100,height:700}}),ok=(c,t)=>{console.log(c?'ok  ':'FEHLT',t);if(!c)errs.push('FEHLER '+t)};
const st=id=>p.evaluate(id=>{const b=CAD.bild3.bilder.get(id);return b?{fein:b.fein,w:b.w,k:b.k,akt:b.k===CAD.bild3.schluessel(id),n:b.url.length}:null},id),ruhe=()=>p.waitForFunction(()=>!CAD.bild3.laeuft&&CAD.viewMode==='layout',null,{timeout:90000});
await p.evaluate(()=>{CAD.bild3.zeit=4000;CAD.bild3.hinten=false;CAD.M.kameras=[{id:'KA1',n:'Stube',lv:'EG',p:[5.7,.6],r:146,neig:0,h:1.6,w:74,f:'3:2',senk:true,datum:'06-21',std:15,hell:0,kunst:false}];return CAD.kamera.oeffnen('KA1')});
const feld=await p.evaluate(()=>JSON.stringify([CAD.cam.fov]));
await p.click('#rdp [data-b3="blatt"]');await p.waitForTimeout(300);await ruhe();
let b=await st('KA1');ok(b&&!b.fein&&b.akt,'aufs Planblatt mit schnellem Bild');
const s=await p.evaluate(()=>{const S=CAD.shCur(),x=CAD.paperSvg(S,true);return{v:S.vps.map(v=>v.v),bild:/<image[^>]*href="data:image\/jpeg/.test(x),t:x.includes('Stube'),ms:/>1:\d+</.test(x.replace(/<image[^>]*>/,'')),ka:!!CAD.kamera.an,viz:CAD.viz}});
ok(s.v.join()==='vis:KA1'&&s.bild&&s.t,'Bild und Titel auf dem Blatt');ok(!s.ms,'kein Massstab beim 3D-Bild');ok(!s.ka&&!s.viz,'Kamera zu, Visualisierung wie vorher');
// Breite am Blatt
await p.evaluate(()=>{CAD.LSEL=0;CAD.renderProps()});await p.fill('[data-b3="bb"]','50');await p.press('[data-b3="bb"]','Tab');await p.waitForTimeout(200);
const w=await p.evaluate(()=>CAD.renderVP(CAD.shCur().vps[0]));ok(Math.abs(w.w-50)<1&&Math.abs(w.h-33.3)<1,'Breite 50 mm '+w.w.toFixed(1)+' × '+w.h.toFixed(1));ok((await st('KA1')).akt,'Schieben und Breite am Blatt machen das Bild nicht alt');
// PDF rechnet zuerst schön
const pdf=async()=>{const t=Date.now(),D=p.waitForEvent('download',{timeout:90000});p.evaluate(()=>{CAD.pdfExport()});let bar=0;p.waitForSelector('#b3bar',{timeout:60000}).then(()=>bar=1,()=>0);const d=await D;await ruhe();return{bar,t:Date.now()-t,g:fs.statSync(await d.path()).size,n:d.suggestedFilename()}};
let r=await pdf();b=await st('KA1');ok(r.bar===1&&b.fein&&b.akt&&b.w===433&&/\.pdf$/.test(r.n)&&r.g>15000,'PDF mit schön gerechnetem Bild, Fortschritt sichtbar '+JSON.stringify(r));ok(await p.locator('#b3bar').count()===0,'Fortschritt weg');
fs.writeFileSync('/tmp/cadtest-b3.jpg',Buffer.from(await p.evaluate(()=>CAD.bild3.bilder.get('KA1').url.split(',')[1]),'base64'));
const k1=b.k;r=await pdf();ok(r.bar===0&&(await st('KA1')).k===k1,'unverändert: nicht nochmals gerechnet ('+r.t+' ms)');
// Modell ändern: nie das alte Bild drucken
await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.kind==='fenster');o.w=+(o.w-.2).toFixed(2);CAD.commit()});ok(!(await st('KA1')).akt,'Änderung am Modell macht das Bild alt');
r=await pdf();b=await st('KA1');ok(r.bar===1&&b.akt&&b.k!==k1,'nach der Änderung neu gerechnet');
await p.evaluate(()=>{CAD.M.kameras[0].std=18;CAD.commit()});ok(!(await st('KA1')).akt,'andere Uhrzeit macht das Bild alt');
// Abbrechen: kein PDF
let dl=0;p.on('download',()=>dl++);await p.evaluate(()=>{CAD.bild3.zeit=60000;window.__r=CAD.pdfExport()});await p.waitForSelector('#b3bar.vorne');await p.click('#b3bar [data-b3l="ab"]',{timeout:20000});const t=await p.evaluate(()=>window.__r);await ruhe();ok(dl===0&&/Kein PDF/.test(t)&&!(await st('KA1')).akt,'Abbrechen: kein PDF');
// Aussenansicht als zweites Bild
await p.evaluate(async()=>{CAD.bild3.zeit=4000;(CAD.setView||__cad.setView)('d3');await CAD.setViz(true);CAD.render.goView('auge');CAD.render.panel('viz')});await p.click('#rdp [data-b3="blatt"]');await p.waitForTimeout(300);await ruhe();
const v=await p.evaluate(()=>({v:CAD.shCur().vps.map(v=>v.v),s:CAD.M.render.views.map(v=>v.id+' '+v.n)}));b=await st('SP1');ok(v.v.join()==='vis:KA1,vis:SP1'&&b&&b.akt,'Aussenansicht aufs Blatt '+JSON.stringify(v));
// ohne Grafikkarte: am Bildschirm wird nicht verfeinert, Klicks warten nie
ok(await p.evaluate(()=>{const S=CAD.fein.S;return S.probe>25?S.langsam===true:S.probe>0}),'langsamer Rechner erkannt');
// Im Hintergrund: kleiner Hinweis, dazwischen wird gezeichnet, Bild kommt von selbst aufs Blatt; ändert sich das Modell, hört es auf
await p.evaluate(()=>{CAD.LSEL=0;CAD.renderProps()});await p.click('[data-b3="fein"]');await p.waitForFunction(()=>CAD.bild3.rechnet&&CAD.viewMode==='layout'&&!CAD.bild3.laeuft,null,{timeout:60000});
ok(await p.evaluate(()=>{const b=document.querySelector('#b3bar');return b&&!b.classList.contains('vorne')&&/noch|vorbereitet|gleich/.test(b.textContent)}),'Hintergrund: Hinweis mit Restzeit, Fenster bleibt frei');
await p.evaluate(()=>(CAD.setView||__cad.setView)('plan'));await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.viewMode==='plan'&&CAD.bild3.rechnet),'Grundriss offen, Bild rechnet weiter');
await p.waitForFunction(()=>!CAD.bild3.rechnet,null,{timeout:90000});b=await st('KA1');ok(b.fein&&b.akt,'im Hintergrund fertig');
await p.evaluate(()=>{CAD.bild3.zeit=60000;return CAD.bild3.einreihen([{a:'SP1',w:500}])});await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.kind==='fenster');o.w=+(o.w-.1).toFixed(2);CAD.commit()});await p.waitForFunction(()=>!CAD.bild3.rechnet,null,{timeout:30000});ok(!(await st('SP1')).fein&&!(await p.locator('#b3bar').count()),'Modell geändert: Rechnung im Hintergrund hört auf');
// mehrere Bilder in einem Rutsch (innen und aussen): jedes mit seinen eigenen Raumwerten, also gleich wie einzeln gerechnet
const gl=await p.evaluate(async()=>{const z=CAD.bild3.zeit;CAD.bild3.zeit=1;const r=async L=>{await Promise.all((await CAD.bild3.einreihen(L.map(a=>({a,w:120})))).map(o=>o.p));return CAD.bild3.bilder.get('KA1').url};const a=await r(['KA1','SP1']),b=await r(['KA1']);CAD.bild3.zeit=z;const P=async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height).data},A=await P(a),B=await P(b);let d=0;for(let i=0;i<A.length;i++)d+=Math.abs(A[i]-B[i]);return d/A.length});ok(gl<1.5,'Innen- und Aussenbild zusammen gerechnet = einzeln gerechnet, Unterschied '+gl.toFixed(2));
await p.evaluate(()=>(CAD.setView||__cad.setView)('layout'));await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-b3.png'});console.log('errs',errs);await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log(String(e).slice(0,900));console.log('errs ["ABBRUCH"]');process.exit(1)});
