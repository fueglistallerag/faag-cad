// Register aufräumen (Christian 17.12.2026): Import/Export, ein Knopf «IFC importieren» mit Frage, Export mit einem IFC-Knopf,
// ein Listen-Dialog mit Registern, Projektdaten nur anzeigen, Beschriftung mit Häkchen je Art.
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:940}});const ev=(f,a)=>p.evaluate(f,a); /* Statusleiste unten: Plan 28 px kürzer, Befehlszeile mit Text nochmals 18 px, ohne mehr Höhe zeigt der Raumstempel nur den Namen */
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const FX=n=>path.join(__dirname,'fixtures',n);
const choose=async(sel,file)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles(file)};
const txt=s=>String(s||'').replace(/\u00ad/g,'').trim();
const knoepfe=i=>ev(i=>[...document.querySelectorAll(`#rb [data-rbp="${i}"] .rbb`)].map(b=>({t:b.textContent.replace(/\u00ad/g,'').trim(),title:b.title})),i);
try{
// ---------- 1. Register Import / Export ----------
const tabs=await ev(()=>[...document.querySelectorAll('#rb [data-rbtab]')].map(b=>b.textContent));
ok(tabs[1]==='Import/Export'&&!tabs.includes('Import')&&!tabs.includes('Export')&&!tabs.includes('Einfügen')&&!tabs.includes('Ausgabe'),'ein Register Import/Export (Christian 19.12.2026) '+tabs.join(','));
await p.click('#rb [data-rbtab="3"]');await p.waitForTimeout(150);
const ex=await knoepfe(3);console.log('Export:',ex.map(x=>x.t).join(' | '));
ok(ex.filter(x=>/^IFC/.test(x.t)).length===2&&ex.some(x=>x.t==='IFC')&&ex.some(x=>x.t==='IFC importieren'),'Import/Export: genau «IFC» und «IFC importieren»');
ok(!ex.some(x=>/Kosten nach BKP|BCF|Projektdaten|^Listen$|^Mengen$|^Apparate$/.test(x.t)),'Export: kein «Kosten nach BKP (CSV)», keine Listen, keine Projektdaten, kein BCF');
await p.click('#rb [data-rbtab="3"]');await p.waitForTimeout(150);
const im=await knoepfe(3);console.log('Import:',im.map(x=>x.t).join(' | '));

ok(['Geometer / DTM laden','Hersteller','Bestand / Unterlage'].every(n=>im.some(x=>x.t===n)),'Import: Geometer / DTM (ein Knopf, mod:menue7), Hersteller (mod:bibliothek1), Bestand/Unterlage');
const alle=await ev(()=>[...document.querySelectorAll('#rb .rbb')].map(b=>b.textContent+' '+b.title).join(' '));
ok(!/Revit|Archicad/.test(alle),'keine Fremdprogramm-Namen in der Leiste');
const dtm=await ev(()=>[...document.querySelectorAll('#rb .rbb')].filter(b=>/DTM laden$/.test(b.textContent.replace(/\u00ad/g,'').trim())).length);ok(dtm===1,'DTM laden nur einmal ('+dtm+')');
const bcf=await ev(()=>{const b=document.querySelector('#rb [data-pb="xa:bcf"]');return b&&b.title});ok(/Rückfragen\/Mängel mit Ansicht und Bauteil/.test(bcf||''),'BCF bei Zusammenarbeit mit Externen, mit Erklärung');

// ---------- 2. IFC importieren: Frage, beide Wege ----------
const nref=await ev(()=>CAD.austausch.REFS.length);
await choose('[data-pb="ein:ifc"]',FX('revit-ifc2x3.ifc'));await p.waitForSelector('#ifcQ [data-ifcq="ref"]',{state:'visible'});
ok(/Als Referenz einblenden/.test(await p.textContent('#ifcQ'))&&/Als eigene Bauteile übernehmen/.test(await p.textContent('#ifcQ')),'Frage nach der Dateiwahl: Referenz oder eigene Bauteile');
await p.screenshot({path:'/tmp/reg-ifcfrage.png'});
await p.click('#ifcQ [data-ifcq="ref"]');await p.waitForFunction(n=>CAD.austausch.REFS.length===n+1,nref,{timeout:60000});
ok(await ev(n=>{const R=CAD.austausch.REFS[n];return R&&R.objs&&R.objs.length>=10},nref),'Als Referenz: Modell im 3D eingeblendet');
const w0=await ev(()=>CAD.M.walls.length);
await choose('[data-pb="ein:ifc"]',FX('revit-ifc2x3.ifc'));await p.waitForSelector('#ifcQ [data-ifcq="own"]',{state:'visible'});
await p.click('#ifcQ [data-ifcq="own"]');await p.waitForSelector('#impx #ixsum',{timeout:30000});
ok(!(await p.isVisible('#impx [data-ix="ref"]')),'Vorschau ohne zweiten Referenz-Knopf');
await p.click('#impx [data-ix="ok"]');await p.waitForTimeout(500);
const w1=await ev(()=>CAD.M.walls.length);ok(w1>0&&w1!==w0,'Als eigene Bauteile: Wände übernommen ('+w0+' → '+w1+')');
await choose('[data-pb="ein:ifc"]',FX('revit-ifc2x3.ifc'));await p.waitForSelector('#ifcQ',{state:'visible'});await p.click('#ifcQ [data-ifcq="x"]');await p.waitForTimeout(200);
ok(!(await p.$('#ifcQ'))&&await ev(n=>CAD.M.walls.length===n,w1),'Abbrechen ändert nichts');
await p.click('#undo');await p.waitForTimeout(400);// Beispielhaus zurück

// ---------- 3. Listen: ein Dialog mit Registern ----------
await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs',{state:'visible'});
const lt=await ev(()=>[...document.querySelectorAll('#lstTabs [data-lst]')].map(b=>b.textContent));
ok(['Kosten BKP','Mengen','Apparate','Türen','Fenster','Räume'].every(n=>lt.includes(n)),'Listen-Dialog mit Registern '+lt.join(','));
ok(await ev(()=>document.querySelector('#lstTabs [data-lst="kosten"]').classList.contains('on'))&&await p.isVisible('#axp #axsum'),'Register Kosten BKP offen');
let [d]=await Promise.all([p.waitForEvent('download'),p.click('#axp [data-ax="kcsv"]')]);const csv=fs.readFileSync(await d.path(),'utf8');
ok(csv.replace('\ufeff','').startsWith('bkp;text;menge'),'Kosten BKP: CSV-Knopf in der Liste');
await p.screenshot({path:'/tmp/reg-listen-kosten.png'});
await p.click('#lstTabs [data-lst="mengen"]');await p.waitForSelector('#mgp',{state:'visible'});ok(!(await p.$('#axp')),'Register Mengen ersetzt Kosten');
await p.click('#lstTabs [data-lst="tuer"]');await p.waitForSelector('#lsP',{state:'visible'});ok(!(await p.$('#mgp'))&&await ev(()=>CAD.listen.cur==='tuer'),'Register Türen');
await p.click('#lstTabs [data-lst="apparate"]');await p.waitForSelector('#apl',{state:'visible'});ok(!(await p.$('#lsP')),'Register Apparate');
await p.screenshot({path:'/tmp/reg-listen-apparate.png'});
await p.click('#lstTabs .x');await p.waitForTimeout(200);ok(!(await p.isVisible('#lstTabs'))&&!(await p.$('#apl')),'× schliesst die Listen');
ok(await ev(()=>!!document.querySelector('#hgmb')),'Klappfeld Mengen/Kosten (Kopfzeile) bleibt');

// ---------- 4. Projektdaten nur anzeigen ----------
await p.click('#pjname');await p.waitForSelector('#pkDlg',{state:'visible'});
let r=await ev(()=>{const d=document.querySelector('#pkDlg');return{inp:[...d.querySelectorAll('input,select,textarea')].filter(e=>e.offsetParent).length,t:d.textContent}});
ok(r.inp===0,'Projektdaten ohne Eingabefelder ('+r.inp+')');ok(/Projektdaten kommen aus BAUZENTRO – dort ändern/.test(r.t),'Hinweis «kommen aus BAUZENTRO»');
ok(/Parzelle oben = Norden/.test(r.t)&&!/Nordrichtung/.test(r.t),'Norden aus der Georeferenz, nicht einstellbar');
await p.screenshot({path:'/tmp/reg-projektdaten.png'});
await p.click('#pkDlg [data-pkedit]');await p.waitForSelector('#pkDlg [data-pkf="projekt"]');
r=await ev(()=>({n:document.querySelectorAll('#pkDlg [data-pkf]').length,nord:!!document.querySelector('#pkDlg [data-pkf="nord"]'),proto:/Ohne BAUZENTRO/.test(document.querySelector('#pkDlg').textContent)&&!/Prototyp/.test(document.querySelector('#pkDlg').textContent)}));
ok(r.n>=7&&!r.nord&&r.proto,'«bearbeiten»: Felder, Hinweis ohne BAUZENTRO, kein «Prototyp», ohne Nordrichtung');
await p.click('#pkDlg #pkNo');
await p.click('[data-rbk="x:Grundlagen/Einstellungen"]');/* mod:menue7 */await p.waitForSelector('#einstDlg',{state:'visible'});
ok(/kommt aus BAUZENTRO/.test(await p.textContent('#einstDlg'))&&await ev(()=>!document.querySelector('#einstDlg input:not([data-mabst])')),'Grundlagen › Einstellungen: Benutzer aus BAUZENTRO, nur anzeigen');
await p.click('#einstDlg [data-es="edit"]');await p.fill('#einstDlg [data-esf="name"]','Mia Muster');await p.click('#einstDlg [data-es="ok"]');await p.waitForTimeout(200);
ok(await ev(()=>CAD.benutzer.kuerzel==='MM'&&CAD.projektDaten(null).gezeichnet==='MM'),'Kürzel = angemeldeter Benutzer, im Plankopf automatisch');

// ---------- 5. Beschriftung ----------
await ev(()=>{CAD.setLevel('EG');CAD.scale=50;CAD.fitPlan();CAD.renderPlan()});await p.waitForTimeout(300);
const masse=()=>ev(()=>[...document.querySelectorAll('#svg text')].filter(t=>/^\d{1,2}\.\d{2}/.test(t.textContent)&&!/m²/.test(t.textContent)&&!t.closest('[data-d50],[data-id^="F"],[data-id^="T"]')).length);
const namen=()=>ev(()=>document.querySelectorAll('#svg text[data-tx^="r:"][data-tx$=":name"]').length);
const m0=await masse(),n0=await namen();ok(m0>5&&n0>3,'Grundriss mit Massketten ('+m0+') und Raumnamen ('+n0+')');
await p.click('#rb [data-rbtab="0"]');await p.click('#rb .rbb[title^="Beschriftung ein"]');await p.waitForSelector('#bsxMenu.on');
ok(await ev(()=>document.querySelectorAll('#bsxMenu [data-bsx]').length>=8),'eine Häkchen-Liste aller Beschriftungsarten');
ok(!(await ev(()=>!!document.querySelector('#rb #chn')||!!document.querySelector('#rb #fbs'))),'keine Einzelknöpfe Massketten/Fensterbeschr. mehr');
await p.click('#bsxMenu [data-bsx="mass"]');await p.waitForTimeout(300);
ok(await masse()===0&&await ev(()=>CAD.M.beschr['l:EG'].mass===false),'Häkchen Massketten aus: Masse weg');
await p.screenshot({path:'/tmp/reg-beschriftung.png'});
await p.click('#bsxMenu [data-bsx="mass"]');await p.waitForTimeout(300);ok(await masse()===m0,'Häkchen Massketten ein: Masse wieder da');
await p.click('#bsxMenu [data-bsx="rname"]');await p.waitForTimeout(300);ok(await namen()===0,'Raumname aus');
await p.click('#bsxMenu [data-bsx="bb"]');await p.waitForTimeout(300);ok(await ev(()=>!document.querySelector('#svg text[data-tx$=":b"]'))&&await ev(()=>/BF/.test(document.querySelector('#svg').textContent)),'Baubeschrieb aus, Fläche bleibt');
await p.click('#bsxMenu [data-bsxauto]');await p.waitForTimeout(300);ok(await namen()===n0&&await ev(()=>!CAD.M.beschr['l:EG']),'«Automatisch» setzt zurück');
await p.keyboard.press('Escape');await ev(()=>{CAD.setLevel('OG')});await p.waitForTimeout(200);await p.click('#rb .rbb[title^="Beschriftung ein"]');await p.waitForSelector('#bsxMenu.on');
await p.click('#bsxMenu [data-bsx="mass"]');await p.waitForTimeout(200);await ev(()=>{CAD.setLevel('EG')});await p.waitForTimeout(200);
ok(await masse()===m0&&await ev(()=>CAD.M.beschr['l:OG'].mass===false),'Zustand je Grundriss (OG aus, EG bleibt)');
ok(await ev(()=>[...document.querySelectorAll('#help tr')].some(t=>/Import, Export, Listen, Beschriftung/.test(t.textContent))),'Hilfe-Zeile');
}catch(e){errs.push('FEHLER '+e.message)}
console.log('errs',errs);await zu()})();
