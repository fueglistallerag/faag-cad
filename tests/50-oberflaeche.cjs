// mod:oberflaeche – Register-Leiste oben, Projektbrowser nur mit Plänen, Rechtsklick, Datei/Projektname, rechte Spalte nach Bedarf
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:900}});
const fail=[];const ok=(c,t)=>{if(!c){fail.push(t);console.log('FEHLER',t)}else console.log('ok',t)};
const vis=s=>p.isVisible(s);
const S=async(x,y)=>p.evaluate(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return [r.left+q[0],r.top+q[1]]},[x,y]);
// 1. Nichts verloren: jedes Werkzeug und jeder Funktionseintrag der alten linken Leiste ist erreichbar
const fehlt=await p.evaluate(()=>{const C=CAD,out=[];const keys=[];const li=(a,t)=>{keys.push([a,t]);return ''},g=(id,t,i)=>i;
 for(const f of C.HOOKS.pb)try{f({li,g,vm:C.viewMode})}catch(e){}
 for(const t of C.TOOLS)if(t[0]!=='sel'/* mod:menue7 Wählen = Esc / Werkzeug nochmals anklicken */&&!document.querySelector(`#rb [data-t="${t[0]}"]`))out.push('Werkzeug '+t[0]);
 const ERS={'xa:kosten':'#rb .rbb[title^="Listen –"]','pkd:open':'#pjname','ein:ul':'#rb [data-t="unterlage"]','tm:4d':'#stbar [data-st="4d"]'/* mod:aufr */,'geo:pick':'#rb [data-rbk="x:Gelände/Koordinaten"]','geo:aplan':'#rb [data-rbk="x:Gelände/Koordinaten"]','aush:csv':'#rb [data-rbk="x:Gelände/Koordinaten"]','aush:bg':'#rb [data-rbk="x:Gelände/Koordinaten"]'/* mod:aushub Menü «Koordinaten ▾» */,'pn:menu':'#rb [data-rbk="x:Gelände/Projekt-norden"],#rb [data-rbk*="Projekt"]'/* mod:ausrichten eigener Knopf */};// mod:register an anderer Stelle
 for(const [a,t] of keys)if(!document.querySelector(`#rb [data-pb="${CSS.escape(a)}"],#pbtree [data-pb="${CSS.escape(a)}"]`)&&!(ERS[a]&&document.querySelector(ERS[a])))out.push('Eintrag '+a+' '+t);
 const nEx=document.querySelectorAll('#expm>button').length,nRb=[...document.querySelectorAll('#rb [data-rbp="4"] .rbb, #rb [data-rbp="3"] .rbb')].length;if(nRb<nEx)out.push('Export');return out});
ok(!fehlt.length,'alle bisherigen Funktionen in der Leiste oder links: '+fehlt.join(', '));
// links nur Pläne/Ansichten
const tree=await p.textContent('#pbtree');ok(!/Punktwolke|Aufmass|Kollision|BCF|Freiform|Vorhangfassade|Projektdaten/.test(tree)&&/Grundrisse/.test(tree)&&/Pläne/.test(tree)&&/Listen/.test(tree),'Projektbrowser nur mit Plänen, Ansichten und Listen (mod:menue7)');
// 2. Register: BCF und Kollisionsprüfung zusammen in «Zusammenarbeit mit Externen»
await p.click('#rb [data-rbtab="4"]');/* mod:aufr ohne Register Ansicht */await p.waitForTimeout(100);
ok(await vis('#rb [data-pb="xa:bcf"]')&&await vis('#rb [data-pb="xa:koll"]'),'BCF und Kollision sichtbar im Register Zusammenarbeit');
ok(await p.evaluate(()=>document.querySelector('#rb [data-pb="xa:bcf"]').closest('.rbg')===document.querySelector('#rb [data-pb="xa:koll"]').closest('.rbg')),'BCF und Kollision in derselben Gruppe');
ok(!(await vis('#rb [data-t="wall"]')),'Wand liegt im anderen Register (verdeckt)');
await p.click('#rb [data-rbtab="0"]');await p.click('#rb [data-t="mass"]');ok(await p.evaluate(()=>CAD.tool)==='mass','Mass über Register Zeichnen');
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.tool==='wall'&&document.querySelector('#rb [data-rbtab="0"]').classList.contains('on')),'Taste W zeigt Register Zeichnen');
await p.keyboard.press('Escape');await p.waehlen();// mod:menue7 kein Knopf «Wählen»
// Werkzeuge anderer Teams: neuer Eintrag mit tab erscheint ohne Codeänderung
await p.evaluate(()=>{const t=['probe','Probe','','<circle cx="12" cy="12" r="6"/>'];t.tab='Beschriften';CAD.TOOLS.push(t);CAD.toolsUI()});await p.waitForTimeout(50);
ok(await p.evaluate(()=>!!document.querySelector('#rb [data-rbp="0"] [data-t="probe"]')),'neues Werkzeug mit tab:Beschriften erscheint dort');
await p.evaluate(()=>{CAD.TOOLS.splice(CAD.TOOLS.findIndex(t=>t[0]==='probe'),1);CAD.toolsUI()});
// Freiform aus «Zeichnen» (gleicher Knopf wie früher tm:ff)
ok(await p.evaluate(()=>document.querySelectorAll('#rb [data-t="ff"]').length===1&&!!document.querySelector('#rb [data-t="ff"][data-pb="tm:ff"]')),'Freiform nur einmal');
// 3. Neues Planblatt über Register Ausgabe
await p.evaluate(()=>document.querySelector('#blatt').click());/* mod:aufr Planblatt nur in der Kopfzeile */await p.waitForTimeout(300);// mod:planblatt ein Knopf «Planblatt» (legt die aktuelle Ansicht aufs Blatt)
ok(await p.evaluate(()=>CAD.M.sheets.length===1&&CAD.viewMode==='layout'),'Neues Planblatt');
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);
// Rechtsklick: Erdgeschoss auf Planblatt
await p.click('#pbtree [data-pb="l:EG"]',{button:'right'});ok(await vis('#rbctx'),'Kontextmenü offen');
await p.screenshot({path:'/tmp/cadtest-ob-ctx.png'});
const nvp=await p.evaluate(()=>CAD.M.sheets[0].vps.length);
await p.click('#rbctx [data-cx="blatt"]');await p.click('#rbctx [data-cx="bl"]');await p.waitForTimeout(200);
ok(await p.evaluate(n=>CAD.M.sheets[0].vps.length===n+1&&CAD.M.sheets[0].vps[n].v==='l:EG',nvp),'Auf Planblatt eingefügt');
// Plan umbenennen, duplizieren, löschen mit Rückfrage
const pid=await p.evaluate(()=>CAD.M.sheets[0].id);
await p.click(`#pbtree [data-pb="p:${pid}"]`,{button:'right'});await p.click('#rbctx [data-cx="ren"]');await p.fill('#rbren','Grundrisse EG');await p.keyboard.press('Enter');await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.M.sheets[0].name)==='Grundrisse EG','Plan umbenannt');
await p.click(`#pbtree [data-pb="p:${pid}"]`,{button:'right'});await p.click('#rbctx [data-cx="dup"]');await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.M.sheets.length===2&&CAD.M.sheets[1].vps.length===CAD.M.sheets[0].vps.length),'Plan dupliziert');
const pid2=await p.evaluate(()=>CAD.M.sheets[1].id);
await p.click(`#pbtree [data-pb="p:${pid2}"]`,{button:'right'});await p.click('#rbctx [data-cx="del"]');ok(await p.evaluate(()=>CAD.M.sheets.length===2),'Löschen fragt zuerst');
await p.click('#rbctx [data-cx="delok"]');await p.waitForTimeout(100);ok(await p.evaluate(()=>CAD.M.sheets.length===1),'Plan gelöscht');
await p.click('#pbtree [data-pb="s:A"]',{button:'right'});await p.click('#rbctx [data-cx="dup"]');await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.M.secs.length===2&&!!document.querySelector('#pbtree [data-pb="s:B"]')),'Schnitt dupliziert');
await p.click('#pbtree [data-pb="l:OG"]',{button:'right'});await p.click('#rbctx [data-cx="ren"]');await p.fill('#rbren','1. Obergeschoss');await p.keyboard.press('Enter');
ok(await p.evaluate(()=>CAD.lvOf('OG').name)==='1. Obergeschoss','Geschoss umbenannt');
// Fassade: fester Name
await p.click('#pbtree [data-pb="a:sued"]',{button:'right'});ok(await p.isDisabled('#rbctx [data-cx="ren"]'),'Fassade ohne Umbenennen');await p.keyboard.press('Escape');
// 4. Kopfzeile: Projektname, Speicherstand, Datei
ok((await p.textContent('#pjname')).includes(await p.evaluate(()=>CAD.pkGet().projekt)),'Projektname oben');
ok(/gespeichert im Browser, \d\d:\d\d/.test(await p.textContent('#pjst')),'Speicherstand');
await p.click('#pjname');await p.waitForTimeout(200);ok(await vis('#pkDlg'),'Klick auf Namen öffnet Projektdaten');await p.keyboard.press('Escape');
await p.evaluate(()=>{const d=document.querySelector('#pkDlg');if(d){d.style.display='none';d.classList.remove('on')}});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);
await p.keyboard.press('Control+s');await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.RB.datei.list().length===1),'Ctrl+S speichert ins Projektverzeichnis des Browsers');
await p.click('#dmenu');await p.click('#dmenuL [data-dm="zul"]');ok(await vis('#dmenuL [data-dmz]'),'Zuletzt geöffnet im Menü');await p.keyboard.press('Escape');
await p.evaluate(()=>{window.showSaveFilePicker=undefined});// mod:menue7 ohne Speicherort-Dialog des Browsers: eigener Dialog mit Dateiname
await p.click('#dmenu');await p.click('#dmenuL [data-dm="saveas"]');await p.waitForSelector('#cfFrage input',{state:'visible'});
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#cfFrage [data-f="ok"]')]);const nm=d.suggestedFilename();const f=await d.path();
ok(/\.bzcad$/.test(nm),'Speichern unter: '+nm);fs.copyFileSync(f,'/tmp/cadtest-ob.bzcad');
ok((await p.textContent('#pjst')).includes(nm),'Status nennt die Datei');
const nW=await p.evaluate(()=>CAD.M.walls.length);
await p.click('#dmenu');await p.click('#dmenuL [data-dm="neu-leer"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.M.walls.length===0&&CAD.pkGet().projekt==='Neues Projekt'),'Neu: leeres Projekt');
await p.click('#dmenu');const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#dmenuL [data-dm="open"]')]);await fc.setFiles('/tmp/cadtest-ob.bzcad');await p.waitForTimeout(600);
ok(await p.evaluate(n=>CAD.M.walls.length===n,nW),'Öffnen: Projektdatei geladen');
await p.click('#dmenu');ok(await p.locator('#dmenuL [data-dmz]').count()===2,'zwei Projekte unter Zuletzt geöffnet');
await p.click('#dmenuL [data-dm="zul"]');await p.click('#dmenuL [data-dmz] >> nth=1');await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.pkGet().projekt==='Neues Projekt'),'Zuletzt geöffnet öffnet das andere Projekt');
await p.click('#dmenu');await p.click('#dmenuL [data-dm="zul"]');await p.click('#dmenuL [data-dmz]:has-text("Musterprojekt")');await p.waitForTimeout(300);ok(await p.evaluate(n=>CAD.M.walls.length===n,nW),'zurück zum Musterprojekt');
// 5. rechte Spalte nur bei Bedarf, Plan springt nicht
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);await p.evaluate(()=>{CAD.sel=null;CAD.hl.clear();CAD.refresh(false)});await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.body.classList.contains('rbzu')),'ohne Auswahl: Spalte eingeklappt');
const w=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.lv==='EG');return [(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2,w.id]});
const s0=await S(w[0],w[1]);await p.mouse.click(...s0);await p.waitForTimeout(250);
ok(await p.evaluate(()=>!!CAD.sel&&!!document.querySelector('#kzCtx #props')&&document.querySelector('#props').offsetWidth>0),'Auswahl: Eigenschaften erscheinen links');
const s1=await S(w[0],w[1]);ok(Math.abs(s1[0]-s0[0])<2&&Math.abs(s1[1]-s0[1])<2,'Plan bleibt am Ort ('+s0.map(Math.round)+' / '+s1.map(Math.round)+')');
await p.screenshot({path:'/tmp/cadtest-ob-1440sel.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(150);await p.evaluate(()=>{CAD.sel=null;CAD.hl.clear();CAD.refresh(false)});await p.waitForTimeout(100);
ok(await p.evaluate(()=>document.body.classList.contains('rbzu')),'wieder eingeklappt');
await p.click('#sidetog');ok(await vis('#checks'),'Streifen blendet Prüfung ein');await p.click('#sidex');
// 6. nichts verdeckt
const cov=await p.evaluate(()=>[...document.querySelectorAll('header button,header select,#rb .rbp.on .rbb,#rb [data-rbtab],#vbar select,#vbar button')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||e.classList.contains('pw-alt'))return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !(t&&(t===e||e.contains(t)))||r.right>innerWidth}).map(e=>e.id||e.textContent.trim().slice(0,20)));
ok(!cov.length,'1440: nichts verdeckt '+cov);
await p.screenshot({path:'/tmp/cadtest-ob-1440.png'});
await p.setViewportSize({width:1100,height:900});await p.waitForTimeout(300);
for(const i of [0,3,4,5,6]){await p.click(`#rb [data-rbtab="${i}"]`);const c=await p.evaluate(()=>[...document.querySelectorAll('header button,header select,#rb .rbp.on .rbb,#rb [data-rbtab],#vbar select,#vbar button')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||e.classList.contains('pw-alt'))return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !(t&&(t===e||e.contains(t)))||r.right>innerWidth}).map(e=>e.id||e.textContent.trim().slice(0,20)));
 ok(!c.length,'1100 Register '+i+': nichts verdeckt '+c);if(i===0||i===3)await p.screenshot({path:`/tmp/cadtest-ob-1100-${i}.png`})}
ok(await p.evaluate(()=>!!document.querySelector('#rb #tmProj')&&!!document.querySelector('#rb .rbb[title^="Beschriftung ein"]')&&!document.querySelector('#rb #chn')),'Team und «Beschriftung» (statt Massketten/Fensterbeschr.) in der Leiste');// mod:register
if(fail.length)errs.push('Fehler: '+fail.join('; '));
console.log('errs',errs);await zu()})();
