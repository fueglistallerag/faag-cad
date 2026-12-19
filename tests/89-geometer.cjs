// Gelände und Höhen aus Geometer-Daten (mod:geometer): CSV und DXF über den Knopf laden, Vorschau, übernehmen,
// Terrainlinie in der Fassade, Höhenkurven im Grundriss, Koten m ü. M. an den Gebäudeecken, zweites Terrain «ursprünglich», massgebend umschalten.
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
const FX=n=>path.join(__dirname,'fixtures',n);
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLER: '+t);console.log((c?'ok  ':'XX  ')+t)};
// Register Gelände › Geometer-Daten
await p.click('#rb [data-rbtab="5"]');await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.querySelector('#rb [data-rbtab="5"]').textContent==='Gelände'),'Register Gelände');
await p.click('#rb [data-rbtab="3"]');await p.click('#rb .rbp.on .rbb:has-text("Geometer")');/* mod:register Geometer-Daten unter Import */await p.waitForTimeout(200);
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#geox')).display==='flex'&&/hierher ziehen/.test(document.querySelector('#geox').textContent)),'Dialog mit Ablagefeld');
// 1. CSV gewachsen heute
await p.setInputFiles('#geofile',FX('geometer-punkte.csv'));await p.waitForSelector('#geox [data-geon]');
const v1=await p.evaluate(()=>({n:+document.querySelector('#geox [data-geon]').dataset.geon,z:document.querySelector('#geox [data-geoz]').textContent,t:document.querySelector('#geox').textContent,mini:document.querySelectorAll('#geox [data-geomini] circle').length}));
console.log('Vorschau CSV',v1.n,v1.z,v1.mini);ok(v1.n===169,'Vorschau zeigt 169 Höhenpunkte');ok(/44\d\.\d\d – 45\d\.\d\d/.test(v1.z),'Höhenbereich um 450 m ü. M.');ok(/LV95/.test(v1.t)&&/Gebäude liegt im Datenbereich/.test(v1.t),'Lage LV95, Gebäude im Datenbereich');ok(v1.mini>100,'Vorschaubild mit Punkten');
await p.screenshot({path:'/tmp/geo-vorschau.png'});
ok(await p.evaluate(()=>document.querySelector('#geox [name="geokind"][value="gew"]').checked),'Vorgabe: gewachsenes Terrain heute');
await p.click('#geox [data-geo="ok"]');await p.waitForTimeout(500);
const s1=await p.evaluate(()=>{const g=CAD.GEL.G();return{n:g.tp.gew.length,o:g.o,ref:g.ref,mass:g.mass,imp:g.geoImp&&g.geoImp.gew}});console.log('nach CSV',JSON.stringify(s1).slice(0,200));
ok(s1.n>=150&&s1.o&&s1.o[0]>2.6e6&&s1.mass==='gew','Terrain heute übernommen, Lage LV95 gesetzt');
// Plausibel: Terrain an einer Ecke = Formel des Fixtures
const chk=await p.evaluate(()=>{const g=CAD.GEL.G(),e=CAD.geometer.ecken()[0].p,E=[g.o[0]+e[0],g.o[1]+e[1]],dx=E[0]-2668050,dy=E[1]-1251040;return{z:CAD.GEL.hAt('gew',e),soll:450+0.03*dx+0.08*dy+0.15*Math.sin(dx/7)*Math.cos(dy/9)}});
console.log('Ecke',chk);ok(Math.abs(chk.z-chk.soll)<0.1,'Terrain an der Gebäudeecke stimmt (±0.10 m)');
// Grundriss EG: Höhenkurven und Koten an den Ecken
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
const pl=await p.evaluate(()=>({hl:(document.querySelector('#plan svg [data-dtmhl] path')||{getAttribute:()=>''}).getAttribute('d').length,k:[...document.querySelectorAll('#plan svg [data-geokote="plan"] text')].map(t=>t.textContent)}));
console.log('Grundriss',pl.hl,pl.k);ok(pl.hl>50,'Höhenkurven im Grundriss');ok(pl.k.length>=4&&pl.k.every(t=>{const z=parseFloat(t.slice(2));return /^T \d{3}\.\d\d$/.test(t)&&z>446&&z<454}),'Koten m ü. M. an den Gebäudeecken plausibel');
await p.screenshot({path:'/tmp/geo-grundriss.png'});
// Fassade: Terrainlinie aus der Fläche (nicht gerade), Koten an den Ecken
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(600);
const fa=await p.evaluate(()=>{const pl=[...document.querySelectorAll('#plan svg polyline')].filter(e=>e.getAttribute('stroke')==='#111');const ys=pl.length?pl[0].getAttribute('points').split(' ').map(q=>+q.split(',')[1]):[];return{n:pl.length,dy:ys.length?Math.max(...ys)-Math.min(...ys):0,np:ys.length,k:[...document.querySelectorAll('#plan svg [data-geokote="ans"] text')].map(t=>t.textContent),ivhb:[...document.querySelectorAll('#plan svg text')].map(t=>t.textContent).filter(t=>/IVHB gegen/.test(t))}});
console.log('Fassade',JSON.stringify(fa));ok(fa.n>=1&&fa.np>20&&fa.dy>0.5,'Fassade: Terrainlinie aus der Fläche');ok(fa.k.length===2,'Fassade: Koten an beiden Gebäudeecken');ok(/gewachsenes Terrain \(heute\)/.test(fa.ivhb[0]||''),'Höhen IVHB gegen Terrain heute');
await p.screenshot({path:'/tmp/geo-fassade1.png'});
// 2. DXF als ursprünglich gewachsen
await p.click('#rb [data-rbtab="3"]');await p.click('#rb .rbp.on .rbb:has-text("Geometer")');await p.waitForTimeout(200);
ok(await p.evaluate(()=>/gewachsenes Terrain heute/.test(document.querySelector('#geox').textContent)),'Dialog listet Terrain heute');
await p.setInputFiles('#geofile',FX('geometer-urspruenglich.dxf'));await p.waitForSelector('#geox [data-geon]');
const v2=await p.evaluate(()=>({n:+document.querySelector('#geox [data-geon]').dataset.geon,k:+(document.querySelector('#geox [data-geok]')||{dataset:{}}).dataset.geok,t:document.querySelector('#geox').textContent,urs:document.querySelector('#geox [name="geokind"][value="urs"]').checked}));
console.log('Vorschau DXF',v2.n,v2.k,v2.t.match(/DXF \([^)]*\)/));ok(v2.n===31,'DXF: 25 Punkte + 6 Blöcke mit Kote als Text');ok(v2.k>=5,'DXF: Höhenkurven erkannt');ok(/Koten als Text/.test(v2.t),'Koten aus Text');ok(v2.urs,'Vorgabe jetzt: ursprünglich');
await p.click('#geox [name="geokind"][value="urs"]');await p.click('#geox [data-geo="ok"]');await p.waitForTimeout(500);
const s2=await p.evaluate(()=>{const g=CAD.GEL.G();return{gew:g.tp.gew.length,urs:g.tp.urs.length,mass:g.mass}});console.log(s2);ok(s2.gew>=150&&s2.urs>=30&&s2.mass==='gew','Beide Terrains im Modell, massgebend bleibt heute');
const hz=await p.evaluate(()=>{const g=CAD.GEL.G(),e=CAD.geometer.ecken()[0].p,dx=g.o[0]+e[0]-2668050,dy=g.o[1]+e[1]-1251040;return[CAD.GEL.hAt('urs',e),449.6+0.03*dx+0.07*dy]});ok(Math.abs(hz[0]-hz[1])<0.1,'Ursprüngliches Terrain an der Ecke stimmt '+hz.map(v=>v.toFixed(2)).join(' / '));
// Fassade zeigt beide Linien, unterschiedlich gestrichelt
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);
const h0=await p.evaluate(()=>CAD.GEL.hoehen().gh.h);
const fb=await p.evaluate(()=>[...document.querySelectorAll('#plan svg polyline')].filter(e=>e.getAttribute('points').split(' ').length>20).map(e=>e.getAttribute('stroke-dasharray')||'voll'));console.log('Linien',fb);
ok(fb.includes('voll')&&fb.some(d=>d!=='voll'&&d.split(' ').length===4),'Fassade: Terrain heute ausgezogen, ursprünglich strichpunktiert');
// massgebend umschalten über die Leiste
await p.click('#rb [data-rbtab="5"]');await p.click('#rb .rbp.on .rbb:has-text("Massgebend")');await p.waitForTimeout(500);
const s3=await p.evaluate(()=>({mass:CAD.GEL.G().mass,src:CAD.GEL.hoehen().src,gh:CAD.GEL.hoehen().gh.h,ivhb:[...document.querySelectorAll('#plan svg text')].map(t=>t.textContent).find(t=>/IVHB gegen/.test(t)),lbl:document.querySelector('#rb .rbp.on').textContent}));
console.log('massgebend',s3.mass,s3.gh.toFixed(2),h0.toFixed(2),s3.ivhb);ok(s3.mass==='urs'&&s3.src==='urs'&&/ursprünglich/.test(s3.ivhb||''),'Massgebend: ursprünglich, Fassade misst dagegen');ok(s3.gh>h0+0.1,'Gesamthöhe ab ursprünglichem (tieferem) Terrain grösser');ok(/Massgebend: ursprünglich/.test(s3.lbl),'Knopf zeigt massgebend ursprünglich');
await p.screenshot({path:'/tmp/geo-fassade2.png'});
// und im Dialog zurück auf heute
await p.click('#rb [data-rbtab="3"]');await p.click('#rb .rbp.on .rbb:has-text("Geometer")');await p.waitForTimeout(200);await p.click('#geox [data-geom="gew"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.GEL.G().mass==='gew'),'Im Dialog massgebend wieder heute');await p.click('#geox [data-geo="zu"]');
// Rückgängig: ein Schritt je Import
const u=await p.evaluate(()=>{CAD.undo();CAD.undo();const a=CAD.GEL.G().tp.urs.length;CAD.undo();return[a,CAD.GEL.G().tp.urs.length,CAD.GEL.G().tp.gew.length]});ok(u[0]>0&&u[1]===0&&u[2]>0,'Rückgängig: zweimal Umschalten, dann der ganze DXF-Import in einem Schritt');
// LandXML als drittes Format (ursprünglich), über Befehl geöffnet
await p.evaluate(()=>CAD.geometer.start());await p.setInputFiles('#geofile',FX('geometer-urspruenglich.xml'));await p.waitForSelector('#geox [data-geon]');
ok(await p.evaluate(()=>+document.querySelector('#geox [data-geon]').dataset.geon===81),'LandXML: 81 Punkte');await p.click('#geox [data-geo="zu"]');
// Situation ohne Kreuze der importierten Punkte
await p.click('#rb [data-rbtab="5"]');await p.click('#rb .rbp.on .rbb:has-text("Situation")');await p.waitForTimeout(600);
ok(await p.evaluate(()=>CAD.viewMode==='sit'&&document.querySelectorAll('#plan svg [data-stp]').length===0),'Situation: importierte Punkte nur als Höhenkurven');
await p.screenshot({path:'/tmp/geo-sit.png'});
console.log('errs',errs);await zu();})();
