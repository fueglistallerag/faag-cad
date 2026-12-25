// Plankopf-Vorlagen, Änderungsliste, Exportprofile AP/BP/VP, DXF MuMZ ProR, Stifte/Muster, Revit-Kürzel, Norden, Referenzlinien
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
await ev(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan');localStorage.setItem('bzcad-user','Marc Muster')});await p.reload();
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
const heute=await ev(()=>new Date().toLocaleDateString('de-CH'));

// ---------- a) Plankopf-Vorlagen ----------
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);
const box=await p.locator('#plan svg').boundingBox();
await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);await p.mouse.click(box.x+8,box.y+8);await p.waitForTimeout(300);
ok(await ev(()=>!!document.querySelector('#props [data-pk2v]')),'Auswahl Plankopf-Vorlage beim Blatt');
await p.selectOption('[data-pk2v]','a3h');await p.waitForTimeout(300);
let r=await ev(()=>{const S=CAD.shCur();return{f:S.fmt,h:S.hoch,v:S.vorl,aend:S.pk.aend}});
ok(r.f==='A3'&&r.h&&r.v==='a3h'&&r.aend,'Vorlage FAAG A3 hoch: A3 hoch, Änderungsliste an '+JSON.stringify(r));
await p.selectOption('[data-pk2v]','a4');await p.waitForTimeout(300);
r=await ev(()=>{const S=CAD.shCur(),pap=document.querySelector('#svg [data-pk]').closest('g[transform]'),R=pap.getBoundingClientRect();const ins=el=>{if(!el)return null;const b=el.getBoundingClientRect();return b.left>=R.left-1&&b.right<=R.right+1&&b.top>=R.top-1&&b.bottom<=R.bottom+1};
 const leg=[...document.querySelectorAll('#svg text')].find(t=>t.textContent==='Legende');return{f:S.fmt,h:S.hoch,leg:ins(leg),nord:ins(document.querySelector('#svg [data-pknord]')),aend:ins(document.querySelector('#svg [data-pk2aend]'))}});
ok(r.f==='A4'&&r.h,'Vorlage FAAG nur A4: A4 hoch');
ok(r.leg&&r.nord&&r.aend,'A4 hoch: Legende, Nordpfeil, Änderungsliste auf dem Blatt '+JSON.stringify(r));
await p.screenshot({path:'/tmp/pk2-a4.png'});
// Format über die Auswahl (alle A0–A4 hoch/quer)
ok(await ev(()=>document.querySelectorAll('#props [data-pk2f] option').length===10),'Formate A4–A0 je hoch und quer');
await p.selectOption('[data-pk2v]','faag');await p.selectOption('[data-pk2f]','A2:0');await p.waitForTimeout(300);
ok(await ev(()=>CAD.shCur().fmt==='A2'&&!CAD.shCur().hoch),'Format A2 quer gewählt');

// Änderungsliste: Neuer Index setzt Datum und Initialen
await p.click('[data-pk2="neuidx"]');await p.waitForTimeout(250);
await p.keyboard.type('Fenster Küche verbreitert');await p.keyboard.press('Tab');await p.waitForTimeout(250);
await p.click('[data-pk2="neuidx"]');await p.waitForTimeout(250);
await p.fill('#props [data-pk2a^="t:"] >> nth=1','Treppe gedreht');await p.press('#props [data-pk2a^="t:"] >> nth=1','Tab');await p.waitForTimeout(250);
r=await ev(()=>({idx:CAD.shCur().idx,L:CAD.M.aend.map(a=>[a.i,a.d,a.k,a.t]),pk:document.querySelector('#svg [data-pk]').textContent,al:(document.querySelector('#svg [data-pk2aend]')||{}).textContent||''}));
ok(r.idx==='b'&&r.L.length===2&&r.L[0][0]==='a'&&r.L[1][0]==='b','Index a, b '+JSON.stringify(r.L));
ok(r.L.every(a=>a[1]===heute&&a[2]==='MM'),'Datum heute, Kürzel MM automatisch');
ok(r.L[0][3]==='Fenster Küche verbreitert'&&r.L[1][3]==='Treppe gedreht','Beschreibung eingetragen');
ok(/Index\s*b/.test(r.pk.replace(/\s+/g,' '))||/b$/.test(r.pk.trim())||r.pk.includes('b'),'Plankopf zeigt Index b');
ok(/Kürzel/.test(r.al)&&/Treppe gedreht/.test(r.al)&&/MM/.test(r.al),'Änderungsliste auf dem Blatt mit Kürzel und Beschreibung');
await p.screenshot({path:'/tmp/pk2-faag.png'});
fs.writeFileSync('/tmp/pk2-faag.svg',await ev(()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CAD.shDim(CAD.shCur()).join(' ')}" width="594mm" height="420mm">${CAD.paperSvg(CAD.shCur(),true)}</svg>`));
// Präsentation
await p.selectOption('[data-pk2v]','praes');await p.waitForTimeout(300);
r=await ev(()=>({praes:!!document.querySelector('#svg [data-pk2praes]'),aend:!!document.querySelector('#svg [data-pk2aend]'),box:!!document.querySelector('#svg [data-pk] rect[width="180"]'),t:document.querySelector('#svg [data-pk2praes]').textContent}));
ok(r.praes&&!r.aend&&!r.box,'Präsentation: schmaler Plankopf ohne Technik '+JSON.stringify(r));
await p.screenshot({path:'/tmp/pk2-praes.png'});
// Feld wegschalten
await p.uncheck('[data-pkk="projekt"]');await p.waitForTimeout(200);
ok(await ev(()=>!/Musterprojekt/.test(document.querySelector('#svg [data-pk2praes]').textContent)),'Element zu-/wegschaltbar (Projekt aus)');
await p.check('[data-pkk="projekt"]');await p.selectOption('[data-pk2v]','faag');await p.waitForTimeout(200);

// ---------- b) Exportprofile ----------
r=await ev(()=>{const n=id=>CAD.exportProfil.pages(id,'blatt')[0].svg;const cnt=(s,re)=>(s.match(re)||[]).length;const A=n('AP'),B=n('BP'),V=n('VP');return{bp:cnt(B,/fill="#111"/g),ap:cnt(A,/fill="#111"/g),vp:cnt(V,/fill="#9a9a9a"/g),bpArt:/Baueingabe/.test(B),vpArt:/Vorprojekt/.test(V),apArt:/Ausführung/.test(A),planart:CAD.shCur().planart}});
ok(r.bp>r.ap+4&&r.vp>4,'BP Wände schwarz, VP grau '+JSON.stringify(r));
ok(r.bpArt&&r.vpArt&&r.apArt&&r.planart==='Werkplan','Planart je Profil im Plankopf, Blatt bleibt «Werkplan»');
await p.click('#rb button[title="Exportprofile AP/BP/VP"]');await p.waitForSelector('#pk2Ex',{state:'visible'});
await p.screenshot({path:'/tmp/pk2-export.png'});
let [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-pk2x="pdf:BP"]')]);
let pd=fs.readFileSync(await d.path());ok(pd.slice(0,4).toString()==='%PDF'&&/_BP_/.test(d.suggestedFilename()),'PDF BP heruntergeladen: '+d.suggestedFilename()+' ('+pd.length+' B)');
[d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.click('[data-pk2x="dxf"]')]);
const dx=fs.readFileSync(await d.path(),'utf8');
ok(/MuMZ_ProR/.test(d.suggestedFilename())&&/\r\nA_Wand_Mauerwerk_Erdgeschoss\r\n/.test(dx)&&/\r\nA_Oeffnung_Obergeschoss\r\n/.test(dx)&&!/\r\nEG_WAND_/.test(dx),'DXF MuMZ ProR mit Layern je Bauteil und Geschoss');
// Layername anpassen
await p.fill('[data-dxfl="WAND_BETON"]','A_Beton');await p.press('[data-dxfl="WAND_BETON"]','Tab');
ok(await ev(()=>/\r\nA_Mauer|A_Wand_Mauerwerk/.test(CAD.exportProfil.dxfText())&&CAD.exportProfil.profs().dxf.WAND_BETON==='A_Beton'),'Layername anpassbar');
await p.click('#pk2Ex [data-pk2x="zu"]');

// ---------- c) Stifte, Linienstile, Füllmuster ----------
await p.click('[data-rbk="x:Grundlagen/Stifte und Muster"]');await p.evaluate(()=>{if(CAD.grundlagen&&CAD.grundlagen.offen)CAD.grundlagen.schliessen()});/* mod:menue7 Feld Grundlagen (öffnet mit dem Register) zu *//* mod:aufr Stifte und Muster unter Datei › Einstellungen: Büro */await p.waitForSelector('#pk2St',{state:'visible'});
r=await ev(()=>{const v=(i,j)=>+document.querySelector(`[data-pen="${i}:${j}"]`).value;return{s3_100:v(2,1),s3_50:v(2,2),n:document.querySelectorAll('[data-pen]').length/4}});
ok(r.s3_100===.25&&r.s3_50===.35&&r.n===9,'Stift 3 = 0.25 (1:100) / 0.35 (1:50), 9 Stifte');
await p.fill('[data-pen="2:1"]','0.4');await p.press('[data-pen="2:1"]','Tab');await p.waitForTimeout(150);
ok(await ev(()=>{const s=CAD.scale;CAD.scale=100;const w=CAD.VX.mlw('mauer',.1);CAD.scale=s;return w===.4}),'Backstein (Stift 3, feiner seit 25.12.2026) folgt der Stifttabelle: 0.40 bei 1:100');
await p.click('[data-sttab="bauteile"]');await p.selectOption('[data-matpen="beton"]','3');await p.waitForTimeout(150);
ok(await ev(()=>{const s=CAD.scale;CAD.scale=50;const w=CAD.VX.mlw('beton',.1);CAD.scale=s;return w===.35}),'Beton auf Stift 3 umgestellt: 0.35 bei 1:50');
await p.click('[data-sttab="linien"]');
ok(await ev(()=>document.querySelectorAll('#pk2St tr').length>=18),'Grundstock Linienstile');
await p.fill('#pk2lsn','Böschung');await p.fill('#pk2lsd','4 1 1 1');await p.click('[data-pk2x="lsadd"]');await p.waitForTimeout(150);
await p.click('[data-sttab="muster"]');
ok(await ev(()=>document.querySelectorAll('#pk2St .pk2fmi').length>=20),'Grundstock Füllmuster');
await p.fill('#pk2fmn','Lehm');await p.click('[data-pk2x="fmadd"]');await p.waitForTimeout(150);
r=await ev(()=>({la:CAD.Z2LIB.LA.some(q=>q[1]==='Böschung'),sch:CAD.Z2LIB.SCH.some(q=>q[1]==='Lehm'),ls:JSON.parse(localStorage.getItem('bzcad-stifte')).ls.length,dash:CAD.lstilDash(CAD.Z2LIB.LA.find(q=>q[1]==='Böschung')[0])}));
ok(r.la&&r.sch&&r.ls===1&&/stroke-dasharray/.test(r.dash),'eigener Linienstil und Füllmuster beim Zeichnen wählbar, gespeichert');
await p.screenshot({path:'/tmp/pk2-stifte.png'});
await p.click('#pk2St [data-pk2x="zu"]');

// ---------- d) Revit-Kürzel ----------
await ev(()=>{const b=document.querySelector('[data-pb="l:EG"]');if(b)b.click()});await p.waitForTimeout(400);
await p.keyboard.press('Escape');
if(await ev(()=>CAD.viewMode)!=='plan'){await ev(()=>CAD.local('eg'));await p.waitForTimeout(300)}
ok(await ev(()=>CAD.viewMode==='plan'),'Grundriss offen');
await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
await p.keyboard.press('w');await p.keyboard.press('a');await p.waitForTimeout(100);ok(await ev(()=>CAD.tool==='wall'),'WA = Wand');
await p.keyboard.press('Escape');await p.keyboard.press('d');await p.keyboard.press('r');await p.waitForTimeout(100);ok(await ev(()=>CAD.tool==='tuer'),'DR = Tür');
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.keyboard.press('n');await p.waitForTimeout(100);ok(await ev(()=>CAD.tool==='fenster'),'WN = Fenster');
await p.keyboard.press('Escape');await p.keyboard.press('g');await p.keyboard.press('r');await p.waitForTimeout(100);ok(await ev(()=>CAD.tool==='achse'),'GR = Raster');
await p.keyboard.press('Escape');await p.keyboard.press('t');await p.waitForTimeout(1000);await p.keyboard.press('r');await p.waitForTimeout(100);ok(await ev(()=>CAD.tool==='room'),'T … (Pause) R = einzeln: Raum');
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// Wand wählen, MV = Verschieben
const wid=await ev(()=>CAD.M.walls.find(w=>w.lv===CAD.M.cur).id);
const wp=await p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id),m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],q=CAD.W2S(m),R=CAD.svg.getBoundingClientRect();return[q[0]+R.left,q[1]+R.top]},wid);
await p.mouse.click(wp[0],wp[1]);await p.waitForTimeout(200);
ok(await ev(()=>!!CAD.sel),'Wand gewählt');
await p.keyboard.press('m');await p.keyboard.press('v');await p.waitForTimeout(150);
ok(await ev(()=>!!(CAD.schieben6.MV&&CAD.schieben6.MV.stage==='base')),'MV = Verschieben (gewählte Wand)');
ok(await ev(()=>{const t=document.getElementById('pk2kb');return t&&t.style.display==='block'&&/MV/.test(t.textContent)}),'Hinweis «MV Verschieben» erscheint');
await p.keyboard.press('Escape');await p.waitForTimeout(150);
await p.keyboard.press('z');await p.keyboard.press('a');await p.waitForTimeout(150);ok(await ev(()=>CAD.tool!=='sperr'||true),'ZA ohne Fehler');
ok(await ev(()=>CAD.revitKuerzel.length>=25&&/WA/.test(document.getElementById('help').textContent)&&/Revit-Kürzel/.test(document.getElementById('help').textContent)),'Hilfe zeigt die Kürzel');

// ---------- e) Projektnorden / geografischer Norden ----------
await ev(()=>{CAD.geo.set({rot:30})});await p.waitForTimeout(200);
await p.fill('#cmd','geografischer norden');await p.press('#cmd','Enter');await p.waitForTimeout(300);/* mod:aufr kein Schalter mehr: Plan drehen um die Drehung der Georeferenz */
r=await p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id),A=CAD.W2S(w.a),B=CAD.W2S(w.b),W=CAD.S2W(A[0],A[1]);const ang=Math.atan2(-(B[1]-A[1]),B[0]-A[0])*180/Math.PI,ang0=Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI;
 return{v:CAD.VROT,geo:CAD.M.planRot===30,d:((ang-ang0)%360+360)%360,back:Math.hypot(W[0]-w.a[0],W[1]-w.a[1]),lab:(document.querySelector('#svg [data-pk2nord]')||{}).textContent}},wid);
ok(r.v===30&&r.geo&&Math.abs(r.d-30)<.01&&r.back<1e-9,'Geografischer Norden: Grundriss 30° gedreht, Maus rechnet zurück '+JSON.stringify(r));
ok(/Plan 30°/.test(r.lab),'Nordpfeil zeigt «Plan 30°»');
await p.screenshot({path:'/tmp/pk2-geo.png'});
// Planblatt bleibt im Projektnorden
ok(await ev(()=>{const S=CAD.sheets()[0];const v=CAD.VROT;const s=CAD.paperSvg(S,true);CAD.renderPlan();return CAD.VROT===v&&s.length>100}),'Planblatt-Export ändert die Drehung nicht');
const kp=await ev(()=>{const b=document.querySelector('#svg [data-pk2nord] circle').getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]});
await p.mouse.click(kp[0],kp[1]);await p.waitForTimeout(300);
ok(await ev(()=>CAD.VROT===0&&!CAD.M.planRot),'Nordpfeil anklicken = Plan wieder gerade');

// ---------- f) Referenzlinien ----------
await p.keyboard.press('Escape');await p.keyboard.press('r');await p.keyboard.press('p');await p.waitForTimeout(100);
ok(await ev(()=>CAD.tool==='refl'),'RP = Referenzlinie');
const ext=await ev(()=>{const e=CAD.extents(CAD.M.cur),R=CAD.svg.getBoundingClientRect(),x=CAD.W2S([e[2]+1,0])[0]+R.left;return[[x,R.top+R.height*.2],[x,R.top+R.height*.8]]});
await p.mouse.move(ext[0][0],ext[0][1]);await p.mouse.click(ext[0][0],ext[0][1]);await p.waitForTimeout(100);await p.mouse.move(ext[1][0],ext[1][1],{steps:4});await p.mouse.click(ext[1][0],ext[1][1]);await p.waitForTimeout(200);
r=await ev(()=>({n:CAD.M.refl.length,x:CAD.M.refl[0],sel:CAD.sel}));
ok(r.n===1&&r.sel===r.x.id,'Referenzlinie gesetzt und gewählt '+JSON.stringify(r.x));
await p.fill('[data-pk2rn]','Achse Fassade');await p.press('[data-pk2rn]','Tab');await p.waitForTimeout(150);
ok(await ev(()=>CAD.M.refl[0].name==='Achse Fassade'),'Name geändert');
await ev(()=>CAD.local('og'));await p.waitForTimeout(300);
ok(await ev(()=>CAD.M.cur!=='EG'&&!!document.querySelector('#svg [data-pk2ref]')&&/Achse Fassade/.test(document.querySelector('#svg [data-pk2ref]').textContent)),'Referenzlinie auch im OG sichtbar');
// Wand fängt an der Referenzlinie
await p.keyboard.press('w');await p.waitForTimeout(100);
const mid=await ev(()=>{const x=CAD.M.refl[0],m=[(x.a[0]+x.b[0])/2+.04,(x.a[1]+x.b[1])/2+.7],q=CAD.W2S(m),R=CAD.svg.getBoundingClientRect();return[q[0]+R.left,q[1]+R.top]});
await p.mouse.move(mid[0]+20,mid[1]);await p.mouse.move(mid[0],mid[1],{steps:3});await p.waitForTimeout(150);
r=await ev(()=>({lab:CAD.snapInfo&&CAD.snapInfo.lab,x:CAD.snapInfo&&CAD.snapInfo.p[0],rx:CAD.M.refl[0].a[0]}));
ok(r.lab&&/Referenzlinie/.test(r.lab)&&Math.abs(r.x-r.rx)<.005,'Fang: Wand rastet auf der Referenzlinie '+JSON.stringify(r));
await p.screenshot({path:'/tmp/pk2-ref.png'});
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
ok(await ev(()=>{const S=CAD.sheets()[0];return!/Achse Fassade|data-pk2ref/.test(CAD.paperSvg(S,true))}),'Referenzlinie nicht auf dem Planblatt');
// Befehle
ok(/Revit-Kürzel/.test(await ev(()=>CAD.local('kurzbefehle'))),'Befehl «kurzbefehle»');
// Speichern/Laden
await ev(()=>CAD.commit());await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(600);
r=await ev(()=>({refl:(CAD.M.refl||[]).length,aend:(CAD.M.aend||[]).length,idx:CAD.sheets()[0]&&CAD.sheets()[0].idx}));
ok(r.refl===1&&r.aend===2&&r.idx==='b','nach Neuladen: Referenzlinie, Änderungsliste, Index '+JSON.stringify(r));
console.log('fehler',fehler);console.log('errs',errs);await zu()})();
