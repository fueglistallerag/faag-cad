// Artifact-Grenzen (Christian 17.12.2026): Downloads nur mit erlaubten Endungen (DXF → ZIP), Bild aus dem Plan, Georeferenz ohne fetch
// (JSONP gesperrt → Link aus map.geo.admin.ch einfügen), Diktat-Hinweis ohne Einblendung, kein prompt/alert/confirm im Code.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),path=require('path');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
// ZIP (eine Datei, STORE) in Node lesen
function unzip1(u){const b=Buffer.from(u);if(b.readUInt32LE(0)!==0x04034b50)return null;const meth=b.readUInt16LE(8),cs=b.readUInt32LE(18),nl=b.readUInt16LE(26),xl=b.readUInt16LE(28);
 const name=b.slice(30,30+nl).toString('utf8'),data=b.slice(30+nl+xl,30+nl+xl+cs);const eocd=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));return{name,meth,data,eocd:eocd>0}}
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
// Attrappe window.claude.use('downloads') wie im Artifact: nur erlaubte Endungen
await ev(()=>{const OK=/\.(gif|png|jpe?g|webp|mp4|webm|mov|txt|json|md|docx|pptx|epub|csv|ttf|html|svg|pdf|xlsx|zip|fig|ics|mp3|m4a|tiff?|otf|woff2|psd|ai|sketch|step|stp|stl)$/i;
 window.__saved=[];window.__mode='ok';
 window.claude={use:async k=>k==='downloads'?{save:async({filename,data})=>{if(window.__mode==='declined')throw {code:'declined'};if(!OK.test(filename))throw {code:'rejected_extension'};
  const bytes=typeof data==='string'?Array.from(new TextEncoder().encode(data)):Array.from(new Uint8Array(await (data.arrayBuffer?data.arrayBuffer():new Blob([data]).arrayBuffer())));window.__saved.push({filename,bytes});return true}}:null}});
// 1) DXF über das Export-Menü (echte Klicks)
await p.click('#rb [data-rbk="ex:dxf"]');/* mod:aufr */await p.waitForFunction(()=>window.__saved.length>0,null,{timeout:8000});await p.waitForTimeout(100);
let s=await ev(()=>({f:window.__saved.map(x=>x.filename),b:window.__saved[0].bytes,ans:document.querySelector('#ans').textContent}));
console.log(JSON.stringify({f:s.f,ans:s.ans}));
ok(s.f.length===1&&/_grundrisse\.dxf\.zip$/.test(s.f[0]),'DXF als .dxf.zip gespeichert: '+s.f[0]);
const z=unzip1(s.b);
ok(z&&/_grundrisse\.dxf$/.test(z.name)&&z.meth===0&&z.eocd,'ZIP enthält die DXF (STORE): '+(z&&z.name));
ok(z&&/^0\r\nSECTION/.test(z.data.toString('latin1'))&&/EOF$/.test(z.data.toString('latin1').trim()),'DXF-Inhalt im ZIP vollständig ('+(z&&z.data.length)+' Bytes)');
ok(/DXF gespeichert/.test(s.ans)&&/Als ZIP gespeichert/.test(s.ans)&&/im ZIP/.test(s.ans),'Hinweis «als ZIP gespeichert (… im ZIP)»');
// 2) Bild (PNG) aus dem Grundriss: früher nur ein Hinweis, jetzt ein Bild des Blatts
await ev(()=>{window.__saved=[]});await p.click('#rb [data-rbk="ex:png"]');await p.waitForFunction(()=>window.__saved.length>0,null,{timeout:15000});
s=await ev(()=>({f:window.__saved[0].filename,h:window.__saved[0].bytes.slice(0,8),n:window.__saved[0].bytes.length,ans:document.querySelector('#ans').textContent}));
ok(/\.png$/.test(s.f)&&s.h[0]===0x89&&s.h[1]===0x50&&s.n>5000,'Bild (PNG) aus dem Plan gespeichert: '+s.f+', '+s.n+' Bytes');
fs.writeFileSync('/tmp/artif-bild.png',Buffer.from(await ev(()=>window.__saved[0].bytes)));
await ev(()=>{if(CAD.setBlatt)CAD.setBlatt(false);CAD.renderPlan()});
// 3) erlaubte Endung direkt, ohne ZIP; «declined» = still «Abgebrochen.»
await ev(()=>{window.__saved=[]});const r3=await ev(async()=>{const a=await CAD.dl('liste.csv','a;b','text/csv');return{a,f:window.__saved.map(x=>x.filename)}});
ok(r3.a&&r3.f[0]==='liste.csv','CSV direkt gespeichert (kein ZIP)');
const r4=await ev(async()=>{window.__mode='declined';const a=await CAD.dl('x.dxf','0\r\nEOF','application/dxf');window.__mode='ok';return{a,ans:document.querySelector('#ans').textContent}});
ok(r4.a===false&&/Abgebrochen\./.test(r4.ans)&&!/ZIP/.test(r4.ans),'Abbruch durch den Benutzer: nur «Abgebrochen.»');
// Projektdatei .bzcad (Datei › Speichern) kommt als ZIP
await ev(()=>{window.__saved=[]});const r5=await ev(async()=>{await CAD.dl('projekt.bzcad','{"a":1}','application/json');return window.__saved.map(x=>x.filename)});
ok(r5[0]==='projekt.bzcad.zip','.bzcad als ZIP');
// 4) eigener Dialog statt prompt/confirm
let fr=ev(()=>CAD.frage('Name der Darstellung:',{wert:'Meine Darstellung',ok:'Speichern'}));await p.waitForSelector('#cfFrage input');
await p.fill('#cfFrage input','Ausführung 1:50');await p.click('#cfFrage [data-f="ok"]');ok(await fr==='Ausführung 1:50','Dialog mit Eingabe liefert den Text');
fr=ev(()=>CAD.frage('Schnitt A löschen?',{ok:'Löschen',gefahr:true}));await p.waitForSelector('#cfFrage');await p.screenshot({path:'/tmp/artif-frage.png'});
await p.keyboard.press('Escape');ok(await fr===false&&!(await ev(()=>!!document.querySelector('#cfFrage'))),'Esc schliesst die Rückfrage mit «nein»');
// 5) Georeferenz ohne fetch (CSP) und ohne JSONP-Antwort → Ersatzweg mit Link
await p.route('https://api3.geo.admin.ch/**',r=>r.fulfill({contentType:'application/javascript',body:''}));// Skript lädt, ruft aber nie zurück
await ev(()=>{const f0=window.fetch;window.fetch=(u,...a)=>/geo\.admin\.ch/.test(String(u))?Promise.reject(new TypeError('Failed to fetch')):f0(u,...a)});
await p.click('#geohd');await p.waitForSelector('#geoDlg [data-gi="adresse"]');
await p.fill('#geoDlg [data-gi="adresse"]','Musterstrasse 5');await p.fill('#geoDlg [data-gi="gemeinde"]','1234 Musterhausen');
await p.click('#geoDlg [data-geo="suchen"]');await p.waitForFunction(()=>!CAD.geo.busy,null,{timeout:9000});await p.waitForTimeout(100);
const g1=await ev(()=>{const m=document.querySelector('#geoMsg'),a=document.querySelector('#geoMap');return{t:m.textContent,col:getComputedStyle(m).color,href:a&&a.href,tg:a&&a.target,ph:document.querySelector('#geoDlg [data-gi="link"]').placeholder}});
console.log(JSON.stringify(g1));
ok(/map\.geo\.admin\.ch/.test(g1.t)&&!/Failed to fetch/.test(g1.t)&&!/rgb\((1[5-9]\d|2\d\d), ?\d{1,2}, ?\d{1,2}\)/.test(g1.col),'ruhiger Hinweis mit Ersatzweg, nicht rot: '+g1.t);
ok(/^https:\/\/map\.geo\.admin\.ch\//.test(g1.href)&&/swisssearch=Musterstrasse/.test(g1.href)&&g1.tg==='_blank','Link «Adresse in map.geo.admin.ch suchen» (neues Fenster)');
await p.screenshot({path:'/tmp/artif-georef.png'});
await p.fill('#geoDlg [data-gi="link"]','https://map.geo.admin.ch/#/map?lang=de&center=2668000.5,1245000.25&z=12&topic=ech&layers=ch.swisstopo.zeitreihen&bgLayer=ch.swisstopo.pixelkarte-farbe');
await p.click('#geoDlg [data-geo="link"]');await p.waitForTimeout(200);
const g2=await ev(()=>{const H=CAD.GEL.footHull(),c=H.reduce((s,q)=>[s[0]+q[0]/H.length,s[1]+q[1]/H.length],[0,0]),L=CAD.geo.toLV(c);return{L,hd:document.querySelector('#geohd').textContent,msg:document.querySelector('#geoMsg').textContent}});
console.log(JSON.stringify(g2));
ok(g2.L&&Math.abs(g2.L[0]-2668000.5)<0.01&&Math.abs(g2.L[1]-1245000.25)<0.01,'eingefügter map.geo.admin.ch-Link setzt die Koordinate (Gebäudemitte)');
ok(/LV95 E 2'66/.test(g2.hd)&&/übernommen/.test(g2.msg),'Kopfzeile LV95 und Meldung');
const la=await ev(()=>[CAD.geo.lageAus("2'668'000 / 1'245'000"),CAD.geo.lageAus('https://map.geo.admin.ch/?E=2600000&N=1200000&zoom=8'),CAD.geo.lageAus('https://map.geo.admin.ch/?Y=668000&X=245000'),
 CAD.geo.lageAus('https://www.swisstopo.admin.ch/?lat=46.95108&lon=7.43864'),CAD.geo.lageAus('hallo')]);
console.log(JSON.stringify(la));
ok(la[0][0]===2668000&&la[0][1]===1245000,'getippte Koordinaten mit Apostroph');
ok(la[1][0]===2600000&&la[2][0]===2668000&&la[2][1]===1245000,'Link mit E=/N= und LV03 Y=/X=');
ok(Math.abs(la[3][0]-2600000)<5&&Math.abs(la[3][1]-1200000)<5&&la[4]===null,'lat/lon nach LV95 (Bern), Unsinn → nichts');
await p.click('#geoDlg [data-geo="zu"]');
// 6) Diktat nicht verfügbar: keine Einblendung über der Leiste, Hinweis nur als title und Platzhalter
await ev(()=>{window.claude.use=async k=>k==='dictation'?null:null;return CAD.diktat.init()});await p.waitForTimeout(150);
const d=await ev(()=>{const l=document.querySelector('#micSt');return{st:CAD.diktat.st,txt:l?l.textContent:'',vis:l?getComputedStyle(l).display:'none',title:document.querySelector('#mic').title,ph:document.querySelector('#cmd').placeholder}});
console.log(JSON.stringify(d));
ok(d.st==='aus'&&!d.txt&&d.vis==='none','keine Einblendung «nicht verfügbar» mehr');
ok(/nicht verfügbar/.test(d.title)&&/Diktat hier nicht verfügbar/.test(d.ph),'Hinweis als title am Mikrofon und im Platzhalter: '+d.ph);
await ev(()=>CAD.renderPlan());ok(/Diktat hier nicht verfügbar/.test(await ev(()=>document.querySelector('#cmd').placeholder)),'Platzhalter bleibt nach dem Neuzeichnen');
await p.screenshot({path:'/tmp/artif-diktat.png',clip:{x:0,y:0,width:1440,height:860}});
// 7) kein prompt/alert/confirm im Code
const R=path.resolve(__dirname,'..'),files=['index.html',...fs.readdirSync(path.join(R,'mod')).filter(f=>f.endsWith('.js')).map(f=>'mod/'+f)],hits=[];
for(const f of files){const t=fs.readFileSync(path.join(R,f),'utf8');t.split('\n').forEach((l,i)=>{if(/^\s*\/\//.test(l))return;/* reine Kommentarzeile */if(/(^|[^.\w$])(prompt|alert|confirm)\s*\(|window\.(prompt|alert|confirm)\b/.test(l))hits.push(f+':'+(i+1))})}
ok(!hits.length,'kein prompt/alert/confirm im Code'+(hits.length?': '+hits.join(', '):''));
// Netzfehler der gesperrten geo.admin.ch-Abfrage sind gewollt
const e2=errs.filter(e=>!/Failed to load resource/.test(e));console.log('errs',e2);await zu()})();
