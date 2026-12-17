// mod:btypen – Bauteiltypen-Dialog (Register-Reihe statt Kacheln, Liste ohne Überlappung, Schichtbild je Typ),
// Rolle Administrator/Zeichner unter Datei › Einstellungen, Bürostandards ohne Grundregeln, «Grundriss-Vorschläge» entfernt
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});const fail=[];
const ok=(c,m)=>{if(!c){fail.push(m);console.log('FEHLER',m)}else console.log('ok',m)};const ev=f=>p.evaluate(f);
try{
 // 1) Dialog über die Leiste öffnen
 await p.click('.rbb[title^="Bauteiltypen"]');await p.waitForTimeout(250);ok(await p.isVisible('#tyDlg'),'Dialog offen');
 // Register-Reihe oben über die ganze Breite, nicht 2×2
 let r=await ev(()=>{const dl=document.querySelector('#tyDlg').getBoundingClientRect(),tc=document.querySelector('#tyDlg .tyc'),bs=[...tc.querySelectorAll('button')].map(b=>b.getBoundingClientRect()),ls=document.querySelector('#tyDlg .tyl').getBoundingClientRect(),t=tc.getBoundingClientRect();
  return{n:bs.length,y:bs.map(b=>Math.round(b.top)),w:t.width/dl.width,abList:t.bottom<=ls.top+1,inList:!!document.querySelector('#tyDlg .tyl .tyc'),names:[...tc.querySelectorAll('button')].map(b=>b.textContent)}});
 ok(r.n>=4&&new Set(r.y).size===1,'Register in einer Reihe ('+r.names.join(' | ')+')');
 ok(r.w>.95&&r.abList&&!r.inList,'Register-Reihe über die ganze Breite, über der Liste');
 // keine Überlappung von Kürzel und Beschreibung (alle Register)
 for(const c of ['wand','decke','dach','unter']){await p.click(`#tyDlg [data-tc="${c}"]`);await p.waitForTimeout(150);
  r=await ev(()=>{const bad=[];let n=0,strips=0;for(const it of document.querySelectorAll('#tyDlg .tyi')){n++;const b=it.querySelector('b').getBoundingClientRect(),s=it.querySelector('small').getBoundingClientRect(),g=it.querySelector('svg[data-tystrip]'),R=it.getBoundingClientRect();
    if(g){strips++;const q=g.getBoundingClientRect();if(q.right>b.left+.5||q.right>s.left+.5)bad.push(it.dataset.tk+': Bild')}
    const ov=Math.min(b.right,s.right)-Math.max(b.left,s.left)>0&&Math.min(b.bottom,s.bottom)-Math.max(b.top,s.top)>.5;if(ov)bad.push(it.dataset.tk);
    if(s.right>R.right+.5||b.right>R.right+.5)bad.push(it.dataset.tk+': zu breit');
    if(g&&!g.querySelectorAll('rect').length)bad.push(it.dataset.tk+': leer')}
   return{n,strips,bad,on:document.querySelector('#tyDlg .tyc button.on').dataset.tc}});
  ok(r.on===c,'Register '+c+' aktiv');ok(r.n>0&&!r.bad.length,c+': '+r.n+' Einträge, keine Überlappung '+(r.bad.join(',')));ok(r.strips===r.n,c+': Schichtbild je Eintrag ('+r.strips+')')}
 await p.click('#tyDlg [data-tc="wand"]');await p.waitForTimeout(150);
 // Schichtbild AW 37.5 ZM: 4 Schichten, Backstein schraffiert, Titel mit voller Beschreibung
 r=await ev(()=>{const it=document.querySelector('#tyDlg [data-tk="AWZ"]'),rs=[...it.querySelectorAll('svg rect')];return{n:rs.length,f:rs.map(x=>x.getAttribute('fill')),t:it.title}});
 ok(r.n===4&&/url\(#tys_mauer\)/.test(r.f[0])&&/tys_daemm/.test(r.f[1]),'Schichtbild AW 37.5 ZM: '+r.f.join(' '));ok(/Zweischalenmauerwerk BA 15/.test(r.t),'volle Beschreibung im Titel');
 await p.locator('#tyDlg').screenshot({path:'/tmp/cadtest-btypen-1.png'});
 await p.click('#tyDlg [data-tc="decke"]');await p.waitForTimeout(150);await p.locator('#tyDlg').screenshot({path:'/tmp/cadtest-btypen-2.png'});
 // Klick auf einen Eintrag wählt ihn
 await p.click('#tyDlg [data-tk="D28S"]');await p.waitForTimeout(150);ok(await ev(()=>document.querySelector('#tyDlg input[data-f="name"]').value.startsWith('Decke Schichtex')),'Eintrag anklicken öffnet den Typ');
 ok(await p.isVisible('#tyDlg [data-ta="buero"]')&&await p.isVisible('#tyDlg [data-ta="exp"]'),'Administrator: Bürovorgabe speichern und Export sichtbar');
 await p.click('#tyDlg [data-ta="zu"]');

 // 2) Rolle Zeichner über Datei › Einstellungen
 await p.click('#dmenu');await p.waitForSelector('#dmenuL [data-bset="rolle:zeichner"]',{state:'visible'});
 ok(/im Büro kommt die Rolle aus BAUZENTRO/i.test(await p.textContent('#dmenuL')),'Hinweis: Rolle kommt aus BAUZENTRO');
 await p.screenshot({path:'/tmp/cadtest-btypen-menu.png',clip:{x:0,y:0,width:520,height:820}});
 await p.click('#dmenuL [data-bset="rolle:zeichner"]');await p.waitForTimeout(200);
 ok(await ev(()=>CAD.rolle==='zeichner'&&localStorage.getItem('bzcad-rolle')==='zeichner'&&document.body.classList.contains('rolle-zeichner')),'Rolle Zeichner gesetzt');
 await p.click('.rbb[title^="Bauteiltypen"]');await p.waitForTimeout(250);
 ok(await p.locator('#tyDlg [data-ta="buero"]').count()===0,'Zeichner: «Als Bürovorgabe speichern» ausgeblendet');
 ok(await p.locator('#tyDlg [data-ta="exp"]').count()===0&&await p.locator('#tyDlg [data-ta="imp"]').count()===0,'Zeichner: Bürovorgaben importieren/exportieren ausgeblendet');
 ok(await p.isVisible('#tyDlg .tyro'),'Zeichner: Hinweis «nur lesen»');
 ok(await ev(()=>CAD.typen.importJSON('{"typen":[]}')===0),'Import über die Schnittstelle gesperrt');
 await p.locator('#tyDlg').screenshot({path:'/tmp/cadtest-btypen-3.png'});
 await p.click('#tyDlg [data-ta="zu"]');
 // Bürostandards: nur lesen
 await p.click('#dmenu');await p.click('#dmenuL [data-bset="sk"]');await p.waitForTimeout(250);ok(await p.isVisible('#kiSk'),'Bürostandards aus Datei › Einstellungen');
 r=await ev(()=>({ro:!!document.querySelector('#kiSk [data-skro]'),dis:document.querySelector('#kiSkT').disabled&&document.querySelector('#kiSkX').disabled,imp:!!document.querySelector('#kiSkI'),neu:!!document.querySelector('#kiSk [data-sk="+"]'),
  t:[...document.querySelectorAll('#kiSk .kisl li span')].map(e=>e.textContent),grund:document.querySelector('#kiSk .kigrund').textContent}));
 ok(r.ro&&r.dis&&!r.imp&&!r.neu,'Zeichner: Bürostandards nur lesend');
 ok(!r.t.some(t=>/Mauerecken|Vermassung|Grundriss-Regeln/.test(t))&&r.t.includes('Fensterlage'),'Grundregeln nicht mehr in den Bürostandards: '+r.t.join(', '));
 ok(/Dämmung läuft durchgehend um die Ecke/.test(r.grund),'Grundregeln als «fest im Programm» genannt');
 await p.screenshot({path:'/tmp/cadtest-btypen-4.png'});
 await p.click('#kiSkC');
 // zurück auf Administrator
 await p.click('#dmenu');await p.click('#dmenuL [data-bset="rolle:admin"]');await p.waitForTimeout(200);
 ok(await ev(()=>CAD.rolle==='admin'&&!document.body.classList.contains('rolle-zeichner')),'zurück auf Administrator');

 // 3) «Vorschläge» nicht mehr sichtbar
 r=await ev(()=>{const vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0};return{pb:document.querySelectorAll('[data-pb="ki:gr"],[data-pb="ki:sk"],#kiGrB,#kiSkB').length,
  txt:[...document.querySelectorAll('button,.rbb,[data-pb]')].filter(e=>/Vorschläge/.test(e.textContent+' '+(e.title||''))).map(e=>e.textContent.trim())}});
 ok(r.pb===0,'kein Eintrag Grundriss-Vorschläge/Bürostandards in Leiste oder KI-Verlauf');ok(!r.txt.length,'kein Knopf «Vorschläge» ('+r.txt.join('|')+')');
 // auch nicht in den Registern
 const tabs=await ev(()=>[...document.querySelectorAll('[data-rbtab]')].map(e=>e.dataset.rbtab));let hit=[];
 for(const t of tabs){await p.click(`[data-rbtab="${t}"]`);await p.waitForTimeout(80);hit=hit.concat(await ev(()=>[...document.querySelectorAll('.rbb')].filter(e=>e.offsetParent&&/Vorschläge/.test(e.textContent+(e.title||''))).map(e=>e.textContent)))}
 ok(tabs.length>0&&!hit.length,'kein «Vorschläge» in '+tabs.length+' Registern '+hit.join('|'));
 // Hilfe
 await p.click('#hbtn');await p.waitForTimeout(150);r=await ev(()=>document.querySelector('#help').textContent);
 ok(/Bürostandards, Rolle/.test(r)&&!/Grundriss-Vorschläge/.test(r),'Hilfe nachgeführt');
}catch(e){fail.push(String(e&&e.message||e));console.log('FEHLER',e)}
console.log('fehler',fail);if(fail.length)errs.push(...fail);console.log('errs',errs);await zu()})();
