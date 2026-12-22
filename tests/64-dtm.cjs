// mod:dtm – DTM laden (swissALTI3D XYZ) → gewachsenes Terrain: Terrainlinie in der Fassade schräg, Gelände im 3D, Höhenlinien im Grundriss
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
const FX=path.join(__dirname,'fixtures','dtm.xyz');
// Knopf in der Leiste (Einfügen › Modelle)
const btn=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/DTM laden$/.test(x.textContent.replace(/­/g,'').trim()));if(!b)return null;b.id=b.id||'dtmknopf';return '#'+b.id});
ok(!!btn,'Knopf «Geometer / DTM laden» in der Leiste (mod:menue7)');
await p.click(btn);await p.setInputFiles('#geofile',FX);/* mod:menue7 ein Knopf, Art wird erkannt */
await p.waitForSelector('#dtmx [data-dtm="ok"]',{timeout:20000});
const txt=await p.evaluate(()=>document.querySelector('#dtmx').textContent);console.log(txt.slice(0,400));
ok(/3[’']?721 gelesen/.test(txt)&&/LV95/.test(txt)&&/120\.0 × 120\.0 m/.test(txt),'Vorschau: Punkte, LV95, Ausdehnung');
ok(/43\d\.\d\d – 4\d\d\.\d\d m ü\. M\./.test(txt),'Vorschau: Höhenbereich');
const vor=await p.evaluate(()=>+document.querySelector('#dtmx [data-dtm="ref"]').value);ok(vor>440&&vor<450,'Vorschlag ±0.00 = Terrain am Gebäude '+vor);
await p.screenshot({path:'/tmp/dtm-dialog.png'});
await p.fill('#dtmx [data-dtm="ref"]',(vor+0.2).toFixed(2));
await p.click('#dtmx [data-dtm="ok"]');await p.waitForTimeout(500);
const g=await p.evaluate(()=>{const g=CAD.GEL.G();return{n:g.tp.gew.length,ref:g.ref,o:g.o,dtm:g.dtm}});console.log(JSON.stringify(g).slice(0,300));
ok(g.n>500&&g.n<=3150&&Math.abs(g.ref-(vor+0.2))<0.006&&g.o&&g.dtm,'als gewachsenes Terrain übernommen, ±0.00 gesetzt, Projektnullpunkt LV95');
ok(await p.evaluate(()=>/DTM übernommen/.test(document.querySelector('#ans').textContent)),'Meldung mit Punkten und Höhen');
// Gefälle nach Süden: Terrain Nord höher als Süd (8 %)
const dz=await p.evaluate(()=>{const H=CAD.GEL.footHull(),ys=H.map(q=>q[1]),xs=H.map(q=>q[0]),cx=(Math.min(...xs)+Math.max(...xs))/2;return CAD.GEL.hAt('gew',[cx,Math.max(...ys)+5])-CAD.GEL.hAt('gew',[cx,Math.min(...ys)-5])});
ok(dz>0.5,'Gelände steigt nach Norden ('+dz.toFixed(2)+' m)');
// Grundriss: Höhenlinien fein grau
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(500);
const hl=await p.evaluate(()=>{const g=document.querySelector('#plan svg [data-dtmhl]');return g?g.querySelectorAll('text').length:0});ok(hl>=3,'Grundriss EG: Höhenlinien ('+hl+' Beschriftungen)');
await p.screenshot({path:'/tmp/dtm-plan.png'});
// Höhenlinien gerundet, aber auf der echten Höhe (Christian 22.12.2026: genau auf 0.1 m): jeder Punkt höchstens 6 cm daneben
const hd=await p.evaluate(()=>{const t=CAD.GEL.tinOf('gew');let mx=0,n=0;for(const L of [...new Set(t.P.map(q=>Math.round(q[2])))]){for(const l of CAD.GEL.hlKetten(t,L))for(const q of l){const h=CAD.GEL.hAt('gew',q);if(h==null)continue;mx=Math.max(mx,Math.abs(h-L));n++}}return{mx,n}});
ok(hd.n>20&&hd.mx<0.061,'Höhenlinien auf der Höhe ('+hd.n+' Punkte, max '+hd.mx.toFixed(3)+' m)');
// Fassade Ost: Terrainlinie schräg (Blick quer zum Gefälle)
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(800);
const sl=await p.evaluate(()=>{let best=0;for(const pl of document.querySelectorAll('#plan svg polyline')){const pts=pl.getAttribute('points').trim().split(/\s+/).map(s=>s.split(',').map(Number));if(pts.length<40)continue;const ys=pts.map(q=>q[1]);best=Math.max(best,Math.max(...ys)-Math.min(...ys))}return best});
ok(sl>15,'Fassade Ost: Terrainlinie schräg ('+sl.toFixed(0)+' px Höhenunterschied)');
await p.screenshot({path:'/tmp/dtm-fassade.png'});
// Schnitt: Terrain aus dem DTM
await p.click('[data-pb="s:A"]');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/dtm-schnitt.png'});
// 3D: Geländefläche
await p.click('[data-pb="3:"]',{timeout:120000});await p.waitForTimeout(1200);
ok(await p.evaluate(()=>{const t=CAD.scene.getObjectByName('gelaende');if(!t)return false;let n=0;t.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count});return n>100&&CAD.ground.visible===false}),'3D: Geländefläche aus dem DTM');
await p.screenshot({path:'/tmp/dtm-3d.png'});
// Situation: Knopf im Gelände-Bereich, Info zum DTM
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>!!document.querySelector('#props [data-dtmbtn]')&&/DTM: dtm\.xyz/.test(document.querySelector('#props').textContent)),'Situation: «DTM laden» und Angaben');
await p.screenshot({path:'/tmp/dtm-sit.png'});
// weitere Formate (Datenprüfung): ESRI ASCII Grid, CSV mit Semikolon und Komma, DXF mit 3DFACE/Höhenlinie, GeoTIFF-Hinweis
const r=await p.evaluate(()=>{const o={};
 o.asc=CAD.dtm.lesen('ncols 3\nnrows 2\nxllcorner 2600000\nyllcorner 1200000\ncellsize 2\nNODATA_value -9999\n1 2 3\n4 -9999 6\n','a.asc').Z.join(',');
 o.csv=CAD.dtm.lesen('Nr;E;N;H\n1;2600000,5;1200000,5;450,25\n2;2600002,5;1200000,5;450,75\n','p.csv').X.join(',')+'|'+CAD.dtm.lesen('Nr;E;N;H\n1;2600000,5;1200000,5;450,25\n','p.csv').Z[0];
 o.dxf=CAD.dtm.lesen('0\nSECTION\n2\nENTITIES\n0\n3DFACE\n8\nT\n10\n1\n20\n1\n30\n5\n11\n2\n21\n1\n31\n6\n12\n2\n22\n2\n32\n7\n13\n2\n23\n2\n33\n7\n0\nLWPOLYLINE\n8\nHL\n38\n9\n10\n0\n20\n0\n10\n3\n20\n0\n0\nENDSEC\n0\nEOF\n','t.dxf').Z.join(',');
 try{CAD.dtm.lesen('x','a.tif')}catch(e){o.tif=e.message}return o});console.log(r);
ok(r.asc==='4,6,1,2,3'||r.asc==='1,2,3,4,6','ESRI ASCII Grid gelesen');ok(r.csv==='2600000.5,2600002.5|450.25','CSV mit Semikolon/Komma gelesen');
ok(r.dxf==='5,6,7,9,9','DXF: 3DFACE und Höhenlinie mit Elevation');ok(/als XYZ exportieren/.test(r.tif||''),'GeoTIFF: klare Meldung');
console.log('errs',errs);await zu()})();
