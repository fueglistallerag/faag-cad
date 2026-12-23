// Georeferenz: Adresse → LV95 (geo.admin.ch simuliert), Parzelle übernommen, Statuszeile LV95, Absteckpunkte-CSV, IFC mit Lage, DXF LV95, ohne Netz
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
const down=async(fn)=>{const [d]=await Promise.all([p.waitForEvent('download'),fn()]);return {name:d.suggestedFilename(),txt:fs.readFileSync(await d.path(),'utf8')}};
// Attrappe geo.admin.ch (erfundene Musteradresse)
const E0=2668150.40,N0=1245870.60;let calls=[];
await p.route('https://api3.geo.admin.ch/**',r=>{const u=new URL(r.request().url());calls.push(u.pathname);let b;
 if(/SearchServer/.test(u.pathname))b=/musterstrasse 5/i.test(u.searchParams.get('searchText'))?{results:[{attrs:{label:'Musterstrasse 5 <b>5610 Wohlen AG</b>',x:N0,y:E0,origin:'address'}}]}:{results:[]};
 else if(/identify/.test(u.pathname))b={results:[{layerBodId:'ch.kantone.cadastralwebmap-farbe',attributes:{number:'4711',egris_egrid:'CH000000000001',bfsnr:4082,ak:'AG'},geometry:{type:'Polygon',coordinates:[[[E0-15,N0-14],[E0+16,N0-14],[E0+16,N0+15],[E0-15,N0+15],[E0-15,N0-14]]]}}]};
 else if(/height/.test(u.pathname))b={height:'437.8'};else b={};
 r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(b)})});
// 1) ohne Lage: Kopfzeile «LV95 fehlt»
ok(await ev(()=>/fehlt/.test(document.querySelector('#geohd').textContent)),'Kopfzeile: LV95 fehlt');
// 2) Adresse in den Projektdaten eintragen (echt im Fenster)
await p.click('#pjname');await p.waitForSelector('#pkDlg',{state:'visible'});await p.click('#pkDlg [data-pkedit]');await p.waitForSelector('#pkDlg [data-pkf="projekt"]');// mod:register Projektdaten nur anzeigen, im Prototyp bearbeiten
await p.fill('[data-pkf="adresse"]','Musterstrasse 5');await p.fill('[data-pkf="gemeinde"]','');await p.fill('[data-pkf="parzelle"]','');
await p.click('#pkOk');await p.waitForFunction(()=>CAD.geo.ok&&!CAD.geo.busy,null,{timeout:30000});await p.waitForTimeout(300);
const g=await ev(()=>({E:CAD.geo.E,N:CAD.geo.N,H:CAD.geo.H,rot:CAD.geo.rot,pk:CAD.pkGet(),parz:CAD.GEL.G().parz.length,nr:CAD.GEL.G().nr,hd:document.querySelector('#geohd').textContent,lv95:CAD.M.lv95}));
console.log(JSON.stringify({E:g.E,N:g.N,H:g.H,hd:g.hd,parz:g.pk.parzelle,egrid:g.pk.egrid,bfs:g.pk.bfs,gem:g.pk.gemeinde}));
ok(g.E>2.6e6&&g.E<2.7e6&&g.N>1.2e6&&g.N<1.3e6,'C.geo gesetzt aus Adresse');
ok(g.pk.parzelle==='4711'&&g.pk.egrid==='CH000000000001'&&g.pk.bfs==='4082'&&/5610 Wohlen/.test(g.pk.gemeinde),'Parzelle, EGRID, BFS, Gemeinde übernommen');
ok(Math.abs(g.H-437.8)<1e-6,'±0.00 aus swissALTI3D vorgeschlagen (Vorgabe ersetzt)');
ok(g.parz===4&&g.nr==='4711','Parzellengrenze in der Situation');
ok(/LV95 E 2'668'/.test(g.hd)&&/437\.80/.test(g.hd),'Kopfzeile zeigt LV95 und ±0.00: '+g.hd);
ok(g.lv95&&Math.abs(g.lv95.e-g.E)<1e-6,'M.lv95 gespiegelt (eine Quelle)');
// Gebäudemitte liegt am Adresspunkt
ok(await ev(()=>{const H=CAD.GEL.footHull(),c=H.reduce((s,q)=>[s[0]+q[0]/H.length,s[1]+q[1]/H.length],[0,0]),L=CAD.geo.toLV(c);return Math.hypot(L[0]-2668150.40,L[1]-1245870.60)<0.01}),'Gebäudemitte = Adresspunkt');
// 3) Statuszeile: Maus über dem Plan, umschalten auf LV95
const box=await p.locator('#svg').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.waitForTimeout(100);
let xy=await ev(()=>document.querySelector('#geoxy').textContent);ok(/^x /.test(xy),'Mausposition lokal: '+xy);
await p.click('#geoxy');await p.mouse.move(box.x+box.width/2+20,box.y+box.height/2+10);await p.waitForTimeout(100);
xy=await ev(()=>document.querySelector('#geoxy').textContent);ok(/E 2'6\d\d'\d{3}\.\d\d\s+N 1'2\d\d'\d{3}/.test(xy),'Mausposition LV95: '+xy);
// 4) Koordinate abgreifen: Klick in den Plan
await p.locator('#rb [data-rbtab]',{hasText:'Gelände'}).first().click();await p.waitForTimeout(200);await p.click('#rb [data-rbk="x:Gelände/Koordinaten"]');await p.waitForTimeout(150);await p.click('#koMenu [data-ko="pick"]');await p.waitForTimeout(100);/* Gelände › Koordinaten ▾ (mod:aushub) */
await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await p.waitForTimeout(200);
const last=await ev(()=>CAD.geo.last);ok(last&&last.E>2.6e6&&last.N>1.2e6&&/LV95/.test(await ev(()=>document.querySelector('#ans').textContent)),'Koordinate abgegriffen: '+(last&&last.t));
// 5) Absteckpunkte per Befehl
const csv=await down(async()=>{await p.fill('#cmd','absteckpunkte');await p.click('#go')});
console.log(csv.name);console.log(csv.txt.split('\r\n').slice(0,4).join(' | '));
const kopf=/^Achtung;[^\r]*provisorisch[^\r]*\r\n/i,prov=await ev(()=>!!CAD.GEL.G().refProv);ok(kopf.test(csv.txt)===prov,'Zeile «Höhen provisorisch» genau solange ±0.00 nicht bestätigt ist ('+prov+')');csv.txt=csv.txt.replace(kopf,'');
const rows=csv.txt.trim().split('\r\n').slice(1).map(l=>l.split(';'));
ok(/^Punkt;E;N;H/.test(csv.txt)&&rows.length>=6,'CSV mit Kopf und Punkten ('+rows.length+')');
ok(rows.every(r=>+r[1]>2600000&&+r[1]<2700000&&+r[2]>1200000&&+r[2]<1300000),'alle Punkte im Bereich 2\'6xx\'xxx / 1\'2xx\'xxx');
const ecken=rows.filter(r=>/^E/.test(r[0]));ok(ecken.length>=4&&ecken.every(r=>Math.abs(+r[3]-437.8)<0.01),'Fassadenecken mit ±0.00 ('+ecken.length+')');
ok(rows.some(r=>/First|OK Dach|Traufe/.test(r[4])&&+r[3]>440),'Dachpunkte (OK Dach/First) mit Höhe');
const roh=rows.filter(r=>/^R/.test(r[0]));ok(roh.length===ecken.length&&roh.every(r=>/Rohbau/.test(r[4])),'Ecken Aussenkante Rohbau fürs Schnurgerüst ('+roh.length+')');
{const d=(a,b)=>Math.hypot(+a[1]-+b[1],+a[2]-+b[2]),m=roh.map(r=>Math.min(...ecken.map(e=>d(r,e))));ok(m.every(x=>x>0.1&&x<0.4),'Rohbau liegt innerhalb der fertigen Fassade ('+m.map(x=>x.toFixed(2)).join(' ')+' m)')}
const ap=await down(async()=>{await p.fill('#cmd','absteckplan');await p.click('#go')});
ok(/absteckplan\.svg$/.test(ap.name)&&/Absteckplan Schnurgerüst/.test(ap.txt)&&/Aussenkante Rohbau/.test(ap.txt)&&/±0\.00 = OK FB/.test(ap.txt)&&(ap.txt.match(/>R\d+ /g)||[]).length===roh.length,'Absteckplan mit Punktliste, Bezug und ±0.00');
// 6) IFC mit Lage
const ifc=await down(async()=>{await p.evaluate(()=>{const b=document.querySelector('#expm [data-axe="ifc"]');b.click()})});
ok(/IFCMAPCONVERSION\(#\d+,#\d+,2668\d+\.\d*,1245\d+\.\d*,437\.8/.test(ifc.txt)&&/EPSG:2056/.test(ifc.txt),'IFC: IfcMapConversion EPSG:2056');
ok(/IFCSITE\([^;]*\.ELEMENT\.,\(47,\d+,\d+,\d+\),\(8,\d+,\d+,\d+\),437\.8/.test(ifc.txt),'IFC: IfcSite RefLatitude/RefLongitude/RefElevation');
ok((ifc.txt.match(/IFCMAPCONVERSION/g)||[]).length===1,'nur eine IfcMapConversion');
// 7) DXF in LV95
const dxf=await down(async()=>{await p.click('[data-pb="geo:dxf"]')});
const xs=[...dxf.txt.matchAll(/\r\n10\r\n([0-9.]+)/g)].map(m=>+m[1]);ok(dxf.name.includes('lv95')&&xs.length>10&&xs.every(x=>x>2668100&&x<2668200),'DXF in LV95 ('+xs.length+' Punkte)');
// 8) von Hand ändern im Fenster: Drehung und E
await p.click('#geohd');await p.waitForSelector('#geoDlg',{state:'visible'});
await p.fill('[data-gi="rot"]','12');await p.fill('[data-gi="H"]','438.15');await p.click('[data-geo="save"]');await p.waitForTimeout(200);
const g2=await ev(()=>({rot:CAD.geo.rot,H:CAD.geo.H,E:CAD.geo.E,dlg:document.querySelector('#geoDlg').style.display,parzLV:CAD.geo.toLV(CAD.GEL.G().parz[0])}));
ok(g2.rot===12&&Math.abs(g2.H-438.15)<1e-6&&g2.dlg==='none','Drehung und ±0.00 von Hand gespeichert');
ok(Math.hypot(g2.parzLV[0]-(2668150.40-15),g2.parzLV[1]-(1245870.60-14))<0.01,'Parzelle bleibt in LV95 am Ort nach Drehung');
// 9) Abweichende Parzelle: nachfragen statt überschreiben
// Wartezeit 30 s: die Suche macht bis zu 4 Anfragen nacheinander (je bis 7 s); unter Last (Tests parallel) reichten 8 s nicht immer
await ev(()=>{CAD.pkGet().parzelle='999';CAD.commit()});await p.click('#geohd');await p.waitForSelector('#geoDlg',{state:'visible'});
await p.click('[data-geo="suchen"]');await p.waitForFunction(()=>!CAD.geo.busy&&CAD.geo.q.length>0,null,{timeout:30000});
ok(await ev(()=>CAD.pkGet().parzelle==='999'&&/999/.test(document.querySelector('#geoDlg').textContent)),'abweichende Parzelle: Rückfrage');
await p.screenshot({path:'/tmp/georef-dlg.png'});
await p.click('[data-geo^="qok:"]');await p.waitForTimeout(150);ok(await ev(()=>CAD.pkGet().parzelle==='4711'),'Übernehmen setzt Parzelle 4711');
await p.click('[data-geo="zu"]');
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(400);await p.mouse.move(box.x+300,box.y+200);await p.waitForTimeout(100);await p.screenshot({path:'/tmp/georef-sit.png'});
await p.click('[data-pb="l:EG"]').catch(()=>{});
// 10) ohne Netz: klare Meldung, Eingabe von Hand per Befehl
await p.unroute('https://api3.geo.admin.ch/**');await p.route('https://api3.geo.admin.ch/**',r=>r.abort());
await ev(()=>{CAD.pkGet().adresse='Musterweg 9';CAD.commit()});await p.waitForTimeout(1500);
ok(await ev(()=>/nicht erreichbar/.test(document.querySelector('#ans').textContent)),'ohne Netz: Meldung «nicht erreichbar»');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource: net::ERR_FAILED/.test(errs[i]))errs.splice(i,1);// absichtlich gesperrt
await p.fill('#cmd','lv95 2645000 / 1249000 / 401.50');await p.click('#go');await p.waitForTimeout(200);
ok(await ev(()=>CAD.geo.E===2645000&&CAD.geo.N===1249000&&CAD.geo.H===401.5),'LV95 von Hand per Befehl');
ok(await ev(()=>{const L=CAD.geo.toLV(CAD.GEL.G().parz[0]);return L[0]<2646000}),'grosser Sprung: Umgebung wandert mit');
console.log('fehler',fehler);console.log('errs',errs);await zu()})();
