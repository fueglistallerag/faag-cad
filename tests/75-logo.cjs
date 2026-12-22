// mod:logo – Kopfzeile mit Logo und Name, Favicon, Tab-Titel, fest «BAUZENTRO | CAD» (mod:menue7), Planblatt
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
let r=await ev(()=>{const b=document.querySelector('header .brand');return{svg:!!b.querySelector('svg rect[fill="#B19C0F"]'),paths:b.querySelectorAll('svg path').length,txt:b.textContent,title:document.title,fav:(document.querySelector('link[rel="icon"]')||{}).href||''}});
ok(r.svg&&r.paths===4,'Kopfzeile zeigt Logo-SVG (4 Winkel, goldenes Quadrat)');
ok(/BAUZENTRO\s*CAD/.test(r.txt),'Kopfzeile zeigt Namen: '+r.txt);
ok(r.title==='BAUZENTRO | CAD','Tab-Titel (Vorgabe mit Trennstrich): '+r.title);
ok(r.fav.startsWith('data:image/svg+xml')&&decodeURIComponent(r.fav).includes('#B19C0F'),'Favicon als SVG gesetzt');
await p.locator('header').screenshot({path:'/tmp/logo-kopf-voll.png'});
// mod:menue7 – Logo fest «BAUZENTRO | CAD» (Christian 21.12.2026): keine Auswahl im Datei-Menü, alte Wahl und Befehl ändern nichts
await p.click('#dmenu');await p.waitForSelector('#dmenuL.on');
ok(!(await p.$('#dmenuL [data-logo]'))&&!/Logo/.test(await p.textContent('#dmenuL')),'keine Logo-Auswahl im Datei-Menü');await p.keyboard.press('Escape');
await ev(()=>localStorage.setItem('bzcad-logo','bz'));await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(600);
ok(await ev(()=>document.title==='BAUZENTRO | CAD'&&!!document.querySelector('header .brand .lgs')),'alte Wahl «BZ CAD» im Browser gilt nicht mehr');
await p.fill('#cmd','logo bz');await p.press('#cmd','Enter');await p.waitForTimeout(400);
r=await ev(()=>({t:document.title,ans:document.querySelector('#ans').textContent}));
ok(r.t==='BAUZENTRO | CAD'&&/fest/.test(r.ans),'Befehl «logo bz»: Logo bleibt ('+r.ans+')');
await p.locator('header').screenshot({path:'/tmp/logo-kopf-strich.png'});
// Hilfe
await p.click('#hbtn');await p.waitForTimeout(200);
ok(await ev(()=>{const k=document.querySelector('#help .lghd');return !!k&&!!k.querySelector('svg')&&/Logo \/ Name/.test(document.querySelector('#help').textContent)}),'Hilfe mit Logo und Zeile «Logo / Name»');
await p.click('#hclose');
// Planblatt: «erstellt mit BAUZENTRO CAD» klein unten rechts, ausserhalb des Plankopfs
await p.click('[data-pb="p+:"]');await p.waitForTimeout(500);
r=await ev(()=>{const g=document.querySelector('#svg [data-lgpk]'),k=document.querySelector('#svg [data-pk] rect');if(!g||!k)return null;const a=g.getBoundingClientRect(),b=k.getBoundingClientRect();return{t:g.textContent,unter:a.top>=b.bottom-0.5,rechts:Math.abs(a.right-b.right)<3}});
ok(r&&/erstellt mit BAUZENTRO \| CAD/.test(r.t)&&r.unter&&r.rechts,'Planblatt: Hinweis unter dem Plankopf '+JSON.stringify(r));
ok(await ev(()=>/erstellt mit BAUZENTRO \| CAD/.test(CAD.paperSvg(CAD.shCur(),true))),'auch im Export/PDF');
await p.screenshot({path:'/tmp/logo-blatt.png'});
console.log('errs',JSON.stringify(errs));await zu()})();
