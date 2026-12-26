// FAAG-Plankopf wie die Büropläne: Felder automatisch, Lage auf A1/A3/A4, Elemente abschaltbar, PDF-Export
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),{execFileSync}=require('child_process');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan');localStorage.setItem('bzcad-user','Dora Beispiel')});await p.reload();
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
const heute=await ev(()=>new Date().toLocaleDateString('de-CH'));

// Blatt mit Grundriss
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);
const box=await p.locator('#plan svg').boundingBox();
await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);await p.mouse.click(box.x+8,box.y+8);await p.waitForTimeout(300);
ok(await ev(()=>!!document.querySelector('#svg [data-pk3]')&&CAD.pk3.aktiv(CAD.shCur())),'neues Blatt trägt den FAAG-Plankopf');

// Projektdaten im Fenster, Höhen und Plan-Nr. rechts
await p.click('[data-pkd="open"]');await p.waitForSelector('#pkDlg',{state:'visible'});await p.click('#pkDlg [data-pkedit]');await p.waitForSelector('#pkDlg [data-pkf="projekt"]');// mod:register Projektdaten nur anzeigen, im Prototyp bearbeiten
for(const [k,v] of [['projekt','Neubau MFH'],['bauherr','Muster AG | Musterstrasse 5 | 1234 Musterhausen'],['projnr','822'],['adresse','Musterstrasse 5'],['gemeinde','1234 Musterhausen']])await p.fill(`[data-pkf="${k}"]`,v);
await p.click('#pkOk');await p.waitForTimeout(300);
await ev(()=>{CAD.GEL.G().ref=478.87;CAD.commit()});// ±0.00 aus der Georeferenz
await p.fill('[data-pk3f="polyNr"]','7');await p.press('[data-pk3f="polyNr"]','Tab');
await p.fill('[data-pk3f="polyH"]','472.646');await p.press('[data-pk3f="polyH"]','Tab');
await p.fill('[data-lk="nr"]','019');await p.press('[data-lk="nr"]','Tab');await p.waitForTimeout(300);
await p.selectOption('[data-pk2f]','A3:0');await p.waitForTimeout(400);
ok(await ev(()=>!document.querySelector('#svg [data-pk3sig]')),'Werkplan: Unterschriften von selbst aus (gehören zur Baueingabe)');
for(const k of ['unterschr','phasen'])await p.check(`[data-pkk="${k}"]`);await p.waitForTimeout(300);
const txt=()=>ev(()=>{const g=document.querySelector('#svg [data-pk3]');return g?g.textContent.replace(/\s+/g,' '):''});
let t=await txt();const sc=await ev(()=>CAD.shCur().vps[0].sc);
ok(/Projektnummer/.test(t)&&/822/.test(t)&&/Plannummer/.test(t)&&/019/.test(t),'Projekt-Nr. und Plan-Nr.');
ok(t.includes('1 : '+sc)&&/Format/.test(t)&&/A3/.test(t)&&t.includes(heute)&&/Zeichner\/in/.test(t)&&/DB/.test(t),'Massstab, Format, Datum, Initialen automatisch');
ok(t.includes('Neubau MFH | Musterstrasse 5 | 1234 Musterhausen'),'Projekt mit Adresse');
ok(t.includes('Muster AG | Musterstrasse 5 | 1234 Musterhausen')&&/Grundriss Erdgeschoss/.test(t),'Bauherr und Planname aus den Ansichten');
ok(t.includes('OK FB = ± 0.00 = 478.87 m ü. M.')&&t.includes('Polygonpunkt Nr.7 = 472.646 m ü. M.'),'OK FB aus der Georeferenz, Polygonpunkt aus dem Feld');
ok(await ev(()=>{const i=document.querySelector('#svg [data-pk3logo] image');return !!i&&/^data:image\/jpeg/.test(i.getAttribute('href'))&&+i.getAttribute('width')>40})&&/Herrenbergstrasse 7/.test(t)&&/www\.fueglistallerag\.ch/.test(t),'Original-Logo (Bild) und Büroadresse');
ok(/Bestand/.test(t)&&/Abbruch/.test(t)&&/Neu/.test(t)&&/Werkplan/.test(t),'Legende Bestand/Abbruch/Neu, Planart');
ok(/Bauherrschaft \/ Grundeigentümer/.test(t)&&/Architekt/.test(t)&&/Musterhausen, Datum/.test(t),'Unterschriften mit Ort');
ok(/Index/.test(t)&&/Kürzel/.test(t)&&/Beschreibung/.test(t),'Änderungsliste-Zeile');
ok(await ev(()=>{const r=document.querySelectorAll('#svg [data-pk3leg] rect');return[...r].some(x=>x.getAttribute('fill')==='#FFBF00')&&[...r].some(x=>x.getAttribute('fill')==='#FF0000')}),'Legendenfarben Abbruch gelb-orange, Neu rot');
ok(await ev(()=>!!document.querySelector('#svg [data-pk3nord]')&&!!document.querySelector('#svg [data-pk3balken]')),'Nordpfeil und Massstabsbalken');
await p.screenshot({path:'/tmp/pk3-a3.png'});

// Lage in mm vom Blattrand (fest, skaliert nicht mit)
const lage=()=>ev(()=>{const S=CAD.shCur(),[W,H]=CAD.shDim(S),pap=document.querySelector('#svg > g[transform] > rect').getBoundingClientRect(),k=pap.width/W;
 const r=q=>{const e=document.querySelector('#svg '+q);if(!e)return null;const b=e.getBoundingClientRect();return{l:(b.left-pap.left)/k,r:(pap.right-b.right)/k,t:(b.top-pap.top)/k,b:(pap.bottom-b.bottom)/k}};
 const all=document.querySelector('#svg [data-pk3]').getBoundingClientRect();
 return{W,H,feld:r('[data-pk3feld]'),aend:r('[data-pk3aend]'),sig:r('[data-pk3sig]'),innen:all.left>=pap.left-1&&all.right<=pap.right+1&&all.top>=pap.top-1&&all.bottom<=pap.bottom+1}});
const nah=(a,b,d=.4)=>Math.abs(a-b)<d;
let L3=await lage();
ok(nah(L3.feld.r,11.03)&&nah(L3.feld.b,11.33)&&nah(L3.feld.l,L3.W-155.85),'A3 quer: rechte Spalte 11.0 mm vom Rand, Linie 11.3 mm über dem Rand '+JSON.stringify(L3.feld));
ok(nah(L3.aend.r,217.04)&&nah(L3.aend.b,7.45),'A3 quer: Änderungsliste unten links vom Plankopf '+JSON.stringify(L3.aend));
ok(L3.innen,'A3: Plankopf ganz auf dem Blatt');
await p.selectOption('[data-pk2f]','A1:0');await p.waitForTimeout(400);
let L1=await lage();
ok(L1.W===841&&nah(L1.feld.r,L3.feld.r,.05)&&nah(L1.feld.b,L3.feld.b,.05)&&nah(L1.aend.r,L3.aend.r,.05),'A1 quer: gleiche Lage und Grösse wie A3 '+JSON.stringify(L1.feld));
await p.selectOption('[data-pk2f]','A4:0');await p.waitForTimeout(400);
let L4=await lage();
ok(L4.innen&&L4.aend.b>L4.sig.b+30&&L4.aend.l>=5,'A4 quer: Änderungsliste über den Unterschriften, alles auf dem Blatt '+JSON.stringify(L4.aend));
await p.screenshot({path:'/tmp/pk3-a4q.png'});
await p.selectOption('[data-pk2f]','A4:1');await p.waitForTimeout(400);
L4=await lage();
ok(L4.innen&&L4.feld.l>5&&await ev(()=>/scale\(/.test(document.querySelector('#svg [data-pk3]').getAttribute('transform'))),'A4 hoch: leicht verkleinert, ganz auf dem Blatt '+JSON.stringify(L4.feld));
await p.screenshot({path:'/tmp/pk3-a4h.png'});
await p.selectOption('[data-pk2f]','A3:0');await p.waitForTimeout(300);

// Elemente abschaltbar
await p.uncheck('[data-pkk="polygon"]');await p.uncheck('[data-pkk="unterschr"]');await p.uncheck('[data-pkk="bueroadr"]');await p.waitForTimeout(300);
ok(await ev(()=>!document.querySelector('#svg [data-pk3pg]')&&!document.querySelector('#svg [data-pk3sig]')&&!document.querySelector('#svg [data-pk3adr]')&&!!document.querySelector('#svg [data-pk3ok]')),'Polygonpunkt, Unterschriften, Adresse weg, OK FB bleibt');
await p.uncheck('[data-pkk="okfb"]');await p.uncheck('[data-pkk="nord"]');await p.waitForTimeout(300);
ok(await ev(()=>!document.querySelector('#svg [data-pk3ok]')&&!document.querySelector('#svg [data-pk3nord]')),'OK FB und Nordpfeil weg');
for(const k of ['polygon','unterschr','bueroadr','okfb','nord'])await p.check(`[data-pkk="${k}"]`);await p.waitForTimeout(300);
ok(await ev(()=>!!document.querySelector('#svg [data-pk3pg]')&&!!document.querySelector('#svg [data-pk3sig]')),'wieder zugeschaltet');

// Änderungsliste und Index
await p.click('[data-pk2="neuidx"]');await p.waitForTimeout(250);await p.keyboard.type('Fenster verbreitert');await p.keyboard.press('Tab');await p.waitForTimeout(300);
t=await ev(()=>document.querySelector('#svg [data-pk3aend]').textContent);
ok(/Fenster verbreitert/.test(t)&&t.includes(heute)&&/DB/.test(t),'Änderung in der Liste mit Datum und Kürzel');
ok(await ev(()=>{const e=document.querySelector('#svg [data-pk3="index"]');return!!e&&e.textContent==='a'}),'Index a im Plankopf');

// Bürodaten
await p.click('[data-pk3buero] summary');await p.fill('[data-pk3f="b:n3"]','UND TEAM');await p.press('[data-pk3f="b:n3"]','Tab');await p.waitForTimeout(300);
ok(await ev(()=>/UNDTEAM/.test(document.querySelector('#svg [data-pk3logo]').textContent)&&JSON.parse(localStorage.getItem('bzcad-buero')).n3==='UND TEAM'),'Bürodaten: Unterzeile geändert und gespeichert');

// Planart aus dem Exportprofil
const pa=await ev(()=>({bp:/Baueingabe/.test(CAD.exportProfil.pages('BP','blatt')[0].svg),vp:/Vorprojekt/.test(CAD.exportProfil.pages('VP','blatt')[0].svg),blatt:CAD.shCur().planart}));
ok(pa.bp&&pa.vp&&pa.blatt==='Werkplan','Planart je Exportprofil (BP Baueingabe, VP Vorprojekt)');

// PDF-Export enthält den Plankopf
await p.click('#rb button[title="Exportprofile AP/BP/VP"]');await p.waitForSelector('#pk2Ex',{state:'visible'});
const [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-pk2x="pdf:BP"]')]);
const f=await d.path();fs.copyFileSync(f,'/tmp/pk3-t84.pdf');ok(fs.readFileSync(f).slice(0,4).toString()==='%PDF','PDF heruntergeladen: '+d.suggestedFilename());
let pt=null;try{pt=execFileSync('pdftotext',['-layout',f,'-']).toString()}catch(e){}
if(pt===null)console.log('übersprungen: Plankopf-Text im PDF (pdftotext auf diesem Rechner nicht vorhanden)');else ok(/Projektnummer/.test(pt)&&/Polygonpunkt/.test(pt)&&/Baueingabe/.test(pt)&&/Herrenbergstrasse/.test(pt)&&/OK FB/.test(pt),'PDF enthält den Plankopf (Text) '+pt.replace(/\s+/g,' ').slice(0,120));
// Auf GitHub ist poppler-utils eingerichtet: dort darf dieser Teil nie still wegfallen
if(process.env.CI)ok(pt!==null,'pdftotext ist im Prüflauf vorhanden');
if(pt!==null){
 // halbe Zentimeter: jedes Mass mit hochgestellter 5 im Plan steht mit der 5 auch im PDF
 const hm=await ev(()=>[...new Set([...document.querySelectorAll('#svg text')].filter(t=>t.querySelector('tspan')&&/^\d+\.\d\d5$/.test(t.textContent.trim())).map(t=>t.textContent.trim()))]);
 const roh=pt.replace(/[^\S\n]/g,''),fehlt=hm.filter(m=>!roh.includes(m));
 ok(hm.length>0&&!fehlt.length,'PDF: halbe Zentimeter vollständig ('+hm.join(', ')+')'+(fehlt.length?' fehlt '+fehlt.join(', '):''));
 ok(/–0\.12/.test(pt)&&!/"\d/.test(pt),'PDF: Kote unter null mit Minus, nicht als "0.12')}
const erg=await ev(()=>{const d=document.createElement('div');document.body.appendChild(d);d.innerHTML='<svg xmlns="http://www.w3.org/2000/svg"><text font-size="10">−1.20 ≥ 10.33⁵ m</text></svg>';CAD.pdfFlatten(d.firstChild);const r=[d.textContent,[...d.querySelectorAll('tspan')].map(t=>t.getAttribute('dy'))];d.remove();return r});
ok(erg[0]==='–1.20 >= 10.335 m'&&erg[1].join()===',-3.5,3.5','PDF: Zeichen, die der PDF-Schrift fehlen, werden ersetzt '+JSON.stringify(erg));
let pi='';try{pi=execFileSync('pdfinfo',[f]).toString()}catch(e){}
// ohne pdfinfo: Seitengrösse aus der MediaBox im PDF selbst (A3 quer = 1190.55 × 841.89 pt)
const mb=(fs.readFileSync(f,'latin1').match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/)||[]);
ok(/Page size:\s+1190\.\d+ x 841\.\d+/.test(pi)||/A3/.test(pi)||(Math.abs(+mb[1]-1190.55)<1&&Math.abs(+mb[2]-841.89)<1),'PDF im Format A3 quer '+(mb[0]||''));
await p.click('#pk2Ex [data-pk2x="zu"]');

// Befehl
ok(/Polygonpunkt Nr\. 12 = 455\.5/.test(await ev(()=>CAD.local('polygonpunkt 12 455.5'))),'Befehl «polygonpunkt 12 455.5»');
console.log('fehler',fehler);console.log('errs',errs);await zu()})();
