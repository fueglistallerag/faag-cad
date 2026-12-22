// mod:menue7 – Entscheide Christian 21.12.2026: Datei-Menü nur Neu/Öffnen/Speichern unter/Zuletzt geöffnet, Speichern unter fragt
// nach dem Ort (showSaveFilePicker, sonst eigener Dialog), Bürostandards/Bauteiltypen/Stifte/Einstellungen im Register Grundlagen,
// Listen links (anklicken öffnet, aufs Blatt ziehen), kein Knopf «Wählen» (Esc oder erneuter Klick beendet das Werkzeug),
// ein Knopf «Geometer / DTM laden» (erkennt die Datei), Briefkasten unter Bauteile.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),path=require('path');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const W=ms=>p.waitForTimeout(ms),ev=(f,a)=>p.evaluate(f,a);const FX=path.join(__dirname,'fixtures');
const txt=s=>String(s||'').replace(/\u00ad/g,'').replace(/\s+/g,' ').trim();

// ---------- 1. Datei-Menü: genau 4 Einträge ----------
await p.click('#dmenu');await W(200);
let m=await ev(()=>({b:[...document.querySelectorAll('#dmenuL > button')].filter(b=>b.offsetParent).map(b=>b.textContent.replace(/▸/,'').trim()),
 logo:!!document.querySelector('#dmenuL [data-logo]'),bset:!!document.querySelector('#dmenuL [data-bset]'),alt:!!document.querySelector('#dmenuL [data-dm="pk"],#dmenuL [data-dm="einst"],#dmenuL [data-dm="save"],#dmauch'),t:document.querySelector('#dmenuL').innerText}));
ok(m.b.length===4&&m.b[0]==='Neu'&&/^Öffnen/.test(m.b[1])&&/^Speichern unter/.test(m.b[2])&&/^Zuletzt geöffnet/.test(m.b[3]),'Datei: genau Neu, Öffnen, Speichern unter, Zuletzt geöffnet ('+m.b.join(' | ')+')');
ok(!m.logo&&!m.bset&&!m.alt&&!/Administrator|Zeichner|Logo|Projektdaten|Einstellungen|Bürostandards/.test(m.t),'kein Logo, keine Rolle, keine Projektdaten/Einstellungen im Menü');
await p.screenshot({path:'/tmp/menue7-datei.png',clip:{x:0,y:0,width:720,height:260}});
await p.keyboard.press('Escape');
ok(await ev(()=>/BAUZENTRO/.test(document.querySelector('header .brand').textContent)&&!!document.querySelector('header .brand .lgs')&&document.title==='BAUZENTRO | CAD'),'Logo fest «BAUZENTRO | CAD»');
await p.fill('#cmd','logo bz');await p.press('#cmd','Enter');await W(400);let a=await ev(()=>({ans:document.querySelector('#ans').textContent,t:document.title}));
ok(a.t==='BAUZENTRO | CAD'&&/fest/.test(a.ans),'Befehl «logo bz» ändert das Logo nicht mehr ('+a.ans.slice(0,60)+')');

// ---------- 2. Speichern unter: Dateiname im eigenen Dialog (ohne showSaveFilePicker) ----------
await ev(()=>{window.__sfp=window.showSaveFilePicker;try{delete window.showSaveFilePicker}catch(e){}window.showSaveFilePicker=undefined});
await p.click('#dmenu');await p.click('#dmenuL [data-dm="saveas"]');await p.waitForSelector('#cfFrage input',{state:'visible'});
ok(/\.bzcad$/.test(await p.inputValue('#cfFrage input'))&&/Speichern unter/.test(await p.textContent('#cfFrage')),'eigener Dialog «Speichern unter» mit Dateiname (kein prompt)');
await p.fill('#cfFrage input','Umbau Muster');
let [d]=await Promise.all([p.waitForEvent('download'),p.click('#cfFrage [data-f="ok"]')]);
ok(d.suggestedFilename()==='Umbau Muster.bzcad','Download mit eingegebenem Namen: '+d.suggestedFilename());
const inh=fs.readFileSync(await d.path(),'utf8');ok(/"format":"bzcad"/.test(inh),'Inhalt ist eine Projektdatei');
// mit showSaveFilePicker: Ort wählen, danach speichert Ctrl+S in dieselbe Datei
await ev(()=>{window.__sw=[];window.showSaveFilePicker=async o=>{window.__sp=o;return{name:'Projekt am Ort.bzcad',createWritable:async()=>{let b='';return{write:async x=>{b=await x.text()},close:async()=>{window.__sw.push(b)}}}}}});
await p.click('#dmenu');await p.click('#dmenuL [data-dm="saveas"]');await W(300);
a=await ev(()=>({n:window.__sw.length,f:(window.__sw[0]||'').slice(0,40),sug:window.__sp&&window.__sp.suggestedName,st:document.querySelector('#pjst').textContent}));
ok(a.n===1&&/bzcad/.test(a.f)&&/\.bzcad$/.test(a.sug)&&/Projekt am Ort\.bzcad/.test(a.st),'showSaveFilePicker: Ort gewählt, Datei geschrieben, Kopfzeile nennt sie');
await p.mouse.click(700,500);await p.keyboard.press('Escape');await p.keyboard.press('Control+s');await W(300);
ok(await ev(()=>window.__sw.length===2),'Ctrl+S speichert auch in die gewählte Datei');
// abgebrochen: nichts passiert
await ev(()=>{window.showSaveFilePicker=async()=>{const e=new Error('abgebrochen');e.name='AbortError';throw e}});
await p.click('#dmenu');await p.click('#dmenuL [data-dm="saveas"]');await W(200);
ok(await ev(()=>!document.querySelector('#cfFrage')&&/abgebrochen/.test(document.querySelector('#ans').textContent)),'Abbrechen im Speicherort-Dialog: nichts gespeichert');
// Zuletzt geöffnet: Nummer + Name
await ev(()=>{const P=CAD.pkGet();P.projnr='2412';CAD.commit()});await p.keyboard.press('Control+s');await W(200);
await p.click('#dmenu');await p.click('#dmenuL [data-dm="zul"]');await W(150);
a=await ev(()=>{const b=document.querySelector('#dmenuL [data-dmz]');return b&&b.offsetParent?b.textContent:''});
ok(/2412/.test(a)&&/Musterprojekt/.test(a)&&a.indexOf('2412')<a.indexOf('Musterprojekt'),'Zuletzt geöffnet: Projektnummer + Name ('+a.slice(0,50)+')');
await p.screenshot({path:'/tmp/menue7-zuletzt.png',clip:{x:0,y:0,width:820,height:260}});
await p.keyboard.press('Escape');await p.mouse.click(700,500);

// ---------- 3. Register Grundlagen: Bürostandards, Bauteiltypen, Stifte, Einstellungen ----------
await p.click('#rb [data-rbtab="6"]');await W(250);
await ev(()=>{if(CAD.grundlagen&&CAD.grundlagen.offen)CAD.grundlagen.schliessen()});await W(100);
a=await ev(()=>[...document.querySelectorAll('#rb .rbp.on .rbb')].filter(b=>b.offsetParent).map(b=>b.textContent.replace(/\u00ad/g,'').trim()));
ok(['Bürostandards','Bauteiltypen','Stifte und Muster','Einstellungen'].every(n=>a.includes(n)),'Grundlagen: '+a.join(', '));
await p.screenshot({path:'/tmp/menue7-grundlagen.png',clip:{x:0,y:0,width:1100,height:160}});
await p.click('#rb .rbp.on .rbb:has-text("standards")');await W(250);ok(await p.isVisible('#kiSk'),'Bürostandards öffnen');
await ev(()=>{const d=document.querySelector('#kiSk');if(d){d.classList.remove('on');d.style.display='none'}});
await p.click('#rb .rbp.on .rbb:has-text("Stifte und Muster")');await p.waitForSelector('#pk2St',{state:'visible'});ok(true,'Stifte und Muster öffnen');
await ev(()=>{const d=document.querySelector('#pk2St');if(d)d.style.display='none'});
await p.click('#rb .rbp.on .rbb:has-text("Einstellungen")');await p.waitForSelector('#einstDlg',{state:'visible'});ok(/kommt aus BAUZENTRO/.test(await p.textContent('#einstDlg')),'Einstellungen (Benutzer) öffnen');
await ev(()=>{document.querySelector('#einstDlg').style.display='none'});
await p.click('#rb .rbp.on .rbb:has-text("Bauteiltypen")');await W(300);ok(await ev(()=>!!document.querySelector('#tyDlg')),'Bauteiltypen öffnen');
await p.keyboard.press('Escape');await W(100);ok(await ev(()=>!document.querySelector('#tyDlg')||!document.querySelector('#tyDlg').offsetParent),'Esc schliesst Bauteiltypen');
await p.fill('#cmd','rolle zeichner');await p.press('#cmd','Enter');await W(300);a=await ev(()=>{const z=CAD.rolle;CAD.rolle='admin';return z});
ok(a==='zeichner','Rolle zum Ausprobieren per Befehl «rolle zeichner»');

// ---------- 4. Listen links ----------
a=await ev(()=>[...document.querySelectorAll('#pbtree [data-g="lst"] li')].map(l=>l.textContent));
ok(['Türliste','Fensterliste','Raumliste','Fensterliste nach Typ','Planliste','AZ-Liste','GF-Liste'].every(n=>a.includes(n))&&a.some(n=>/Material/.test(n)),'Gruppe Listen links: '+a.join(', '));
await p.click('#rb [data-rbtab="3"]');await W(150);
a=await ev(()=>[...document.querySelectorAll('#rb .rbp.on .rbb')].map(b=>b.textContent.replace(/\u00ad/g,'').trim()));
ok(!a.some(t=>/^(Türliste|Fensterliste|Planliste)/.test(t)),'Import/Export ohne Türliste, Fensterliste, Planliste');
await ev(()=>{for(const o of CAD.M.open)if(o.kind==='fenster')o.nr='';CAD.commit()});
await p.click('#pbtree [data-pb="lst:fenster"]');await p.waitForSelector('#lsP',{state:'visible'});
a=await ev(()=>({sel:document.querySelector('#lsP [data-lssel]').value,nr:CAD.M.open.filter(o=>o.kind==='fenster').every(o=>o.nr),on:!!document.querySelector('#pbtree [data-pb="lst:fenster"].on')}));
ok(a.sel==='fenster'&&a.nr&&a.on,'Fensterliste öffnet, Fensternummern automatisch, Eintrag links markiert');
await p.click('#pbtree [data-pb="lst:plan"]');await W(200);
ok(await ev(()=>document.querySelector('#lsP [data-lssel]').value==='plan'),'Planliste öffnet');
await p.click('#lsP [data-m7="pa"]');await W(250);ok(await p.isVisible('#paList'),'Planliste: «Ausgabe, Freigabe …» (PDF, Druck, ZIP) aus der Liste');
await ev(()=>{const o=document.querySelector('#paList');if(o)o.style.display='none';CAD.listen.schliessen()});
// aufs Planblatt ziehen
await p.click('#pbtree [data-pb="p+:"]');await p.waitForFunction(()=>CAD.viewMode==='layout');await W(300);
const z=await ev(()=>{const S=CAD.shCur(),r=CAD.svg.getBoundingClientRect();const L=CAD.LPV,mm=[40,40];
 // Bildschirmpunkt zu 40/40 mm suchen
 for(let x=10;x<r.width;x+=4)for(let y=10;y<r.height;y+=4){const q=CAD.lmm({clientX:r.left+x,clientY:r.top+y});if(Math.abs(q[0]-mm[0])<2&&Math.abs(q[1]-mm[1])<2)return{px:x,py:y,id:S.id}}return{px:200,py:200,id:S.id}});
await p.dragAndDrop('#pbtree [data-pb="lst:raum"]','#svg',{targetPosition:{x:z.px,y:z.py}});await W(400);
a=await ev(()=>{const S=CAD.shCur();return{lt:S&&S.ltabs,n:document.querySelectorAll('#plan [data-lstab]').length}});
ok(a.lt&&a.lt.length===1&&a.lt[0].l==='raum'&&Math.abs(a.lt[0].x-40)<4&&Math.abs(a.lt[0].y-40)<4&&a.n===1,'Raumliste aufs Blatt gezogen, liegt an der Stelle '+JSON.stringify(a.lt));
await p.dragAndDrop('#pbtree [data-pb="lst:tuer"]','#svg',{targetPosition:{x:z.px+300,y:z.py}});await W(400);
a=await ev(()=>({lt:CAD.shCur().ltabs.map(t=>t.l),nr:CAD.M.open.filter(o=>o.kind==='tuer').every(o=>o.nr)}));
ok(a.lt.join()==='raum,tuer'&&a.nr,'Türliste dazu, nummeriert');
await p.screenshot({path:'/tmp/menue7-blatt.png'});

// ---------- 5. kein «Wählen», erneuter Klick beendet das Werkzeug ----------
await p.click('#pbtree [data-pb="l:EG"]');await W(300);
a=await ev(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&/^Wählen$/.test(b.textContent.replace(/\u00ad/g,'').trim())).length);
ok(a===0,'kein sichtbarer Knopf «Wählen»');
await p.click('#rb [data-rbtab="0"]');await p.click('#rb .tool[data-t="wall"]');await W(100);ok(await ev(()=>CAD.tool==='wall'),'Wand gewählt');
await p.click('#rb .tool[data-t="wall"]');await W(100);ok(await ev(()=>CAD.tool==='sel'),'nochmals auf Wand: Werkzeug beendet, zurück zur Auswahl');
await p.click('#rb .tool[data-t="room"]');await W(100);await p.mouse.move(700,450);a=await ev(()=>[CAD.tool]);await p.keyboard.press('Escape');await W(100);ok(await ev(()=>CAD.tool==='sel'),'Esc beendet das Werkzeug '+a.join(' '));

// ---------- 6. ein Knopf «Geometer / DTM laden» ----------
await p.click('#rb [data-rbtab="3"]');await W(150);
a=await ev(()=>[...document.querySelectorAll('#rb .rbb')].map(b=>b.textContent.replace(/\u00ad/g,'').trim()).filter(t=>/Geometer|DTM/.test(t)&&!/Geometerplan|Geometer-Höhen/.test(t)));
ok(a.length===1&&a[0]==='Geometer / DTM laden','ein Knopf: '+a.join(' | '));
await p.screenshot({path:'/tmp/menue7-import.png',clip:{x:0,y:0,width:1440,height:160}});
const knopf='#rb .rbp.on .rbb:has-text("Geometer / DTM")';
await p.click(knopf);await p.waitForSelector('#geox',{state:'visible'});
ok(/Geometer \/ DTM laden/.test(await p.textContent('#geox h3'))&&/\.xyz/.test(await p.getAttribute('#geofile','accept')),'Dialog nimmt alle Formate');
await p.setInputFiles('#geofile',path.join(FX,'dtm.xyz'));await p.waitForSelector('#dtmx',{state:'visible'});
await p.waitForSelector('#dtmx [data-dtm="ok"]',{state:'visible'});
ok(await ev(()=>/DTM laden/.test(document.querySelector('#dtmx').textContent)&&getComputedStyle(document.querySelector('#geox')).display==='none'),'XYZ → DTM-Import');
await p.click('#dtmx [data-dtm="zu"]');await W(100);
await p.click(knopf);await p.setInputFiles('#geofile',path.join(FX,'geometer-punkte.csv'));await W(500);
ok(await ev(()=>/Höhenpunkte/.test(document.querySelector('#geox').textContent)&&!!document.querySelector('#geox [data-geon]')),'Punkte-CSV → Geometer-Import');
await p.click('#geox [data-geo="zu"]');await W(100);
await p.click(knopf);await p.setInputFiles('#geofile',path.join(FX,'dgm.xml'));await p.waitForSelector('#geox [data-geon]');
ok(await ev(()=>/LandXML \(121 Punkte, 200 Dreiecke/.test(document.querySelector('#geox').textContent)),'LandXML → Geometer-Import mit Dreiecken (mod/import2)');
await p.click('#geox [data-geo="zu"]');await W(100);
fs.writeFileSync('/tmp/menue7-test.itf','SCNT\nTest\n////\nMTID INTERLIS1\n');
await p.click(knopf);await p.setInputFiles('#geofile','/tmp/menue7-test.itf');await W(300);
ok(await ev(()=>/Interlis/.test(document.querySelector('#geox [data-m7warn]')?.textContent||'')),'Interlis: klare Meldung statt Fehler');
await p.screenshot({path:'/tmp/menue7-geox.png'});await p.click('#geox [data-geo="zu"]');await W(100);
await p.click(knopf);await p.setInputFiles('#geofile',path.join(FX,'geometer-lv95.dxf'));
await p.waitForSelector('#cfFrage [data-f="ok"]',{timeout:20000}).catch(()=>{});console.log(await ev(()=>[document.querySelector('#ans').textContent,document.querySelector('#cfFrage')?.textContent,getComputedStyle(document.querySelector('#geox')).display,document.querySelector('#geox').textContent.slice(0,200)]));
if(await p.$('#cfFrage [data-f="ok"]'))await p.click('#cfFrage [data-f="ok"]');
await p.waitForFunction(()=>window.UNTERLAGE&&UNTERLAGE.cur&&UNTERLAGE.cur()&&UNTERLAGE.cur().g3,null,{timeout:30000}).catch(()=>{});
ok(await ev(()=>CAD.tool==='unterlage'&&!!(UNTERLAGE.cur()&&UNTERLAGE.cur().g3)),'DXF ohne Höhen → Geometerplan (Unterlage)');
await p.keyboard.press('Escape');

// ---------- 7. Briefkasten unter Bauteile ----------
ok(await ev(()=>!!(CAD.EA&&CAD.EA.CAT.find(c=>c.id==='bk_her'&&c.grp==='Briefkästen'))),'Briefkasten (Herstellerdatei) im Katalog Bauteile › Einbauteile › Briefkästen');

await p.screenshot({path:'/tmp/menue7-ergebnis.png'});
console.log('errs',errs);await zu()})();
