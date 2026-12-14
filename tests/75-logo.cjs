// mod:logo – Kopfzeile mit Logo und Name, Favicon, Tab-Titel, Umschalten der Variante (Menü und Befehl), Planblatt
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
let r=await ev(()=>{const b=document.querySelector('header .brand');return{svg:!!b.querySelector('svg rect[fill="#B19C0F"]'),paths:b.querySelectorAll('svg path').length,txt:b.textContent,title:document.title,fav:(document.querySelector('link[rel="icon"]')||{}).href||''}});
ok(r.svg&&r.paths===4,'Kopfzeile zeigt Logo-SVG (4 Winkel, goldenes Quadrat)');
ok(/BAUZENTRO\s*CAD/.test(r.txt),'Kopfzeile zeigt Namen: '+r.txt);
ok(r.title==='BAUZENTRO | CAD','Tab-Titel (Vorgabe mit Trennstrich): '+r.title);
ok(r.fav.startsWith('data:image/svg+xml')&&decodeURIComponent(r.fav).includes('#B19C0F'),'Favicon als SVG gesetzt');
await p.locator('header').screenshot({path:'/tmp/logo-kopf-voll.png'});
// Datei › Einstellungen: Logo › BZ CAD (echte Klicks)
await p.click('#dmenu');await p.waitForSelector('#dmenuL [data-logo="bz"]',{state:'visible'});
await p.screenshot({path:'/tmp/logo-menu.png',clip:{x:0,y:0,width:520,height:560}});
await p.click('#dmenuL [data-logo="bz"]');await p.waitForTimeout(200);
r=await ev(()=>({txt:document.querySelector('header .brand').textContent,title:document.title,ls:localStorage.getItem('bzcad-logo'),zu:!document.querySelector('#dmenuL').classList.contains('on')}));
ok(/^BZ\s*CAD/.test(r.txt)&&r.title==='BZ CAD'&&r.ls==='bz','Umschalten auf «BZ CAD» ändert Kopfzeile: '+r.txt);
ok(r.zu,'Menü schliesst nach der Wahl');
await p.locator('header').screenshot({path:'/tmp/logo-kopf-bz.png'});
// bleibt nach Neuladen
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(600);
ok(await ev(()=>/^BZ\s*CAD/.test(document.querySelector('header .brand').textContent)),'Wahl bleibt nach Neuladen');
// Befehl
await p.fill('#cmd','logo strich');await p.press('#cmd','Enter');await p.waitForTimeout(400);
r=await ev(()=>({txt:document.querySelector('header .brand').textContent,strich:!!document.querySelector('header .brand .lgs'),ans:document.querySelector('#ans').textContent}));
ok(r.strich&&/BAUZENTRO/.test(r.txt)&&/BAUZENTRO \| CAD/.test(r.ans),'Befehl «logo strich»: '+r.ans);
await p.locator('header').screenshot({path:'/tmp/logo-kopf-strich.png'});
await p.fill('#cmd','logo bauzentro');await p.press('#cmd','Enter');await p.waitForTimeout(400);
ok(await ev(()=>document.title==='BAUZENTRO CAD'),'Befehl «logo bauzentro» = Variante ohne Strich');
// Hilfe
await p.click('#hbtn');await p.waitForTimeout(200);
ok(await ev(()=>{const k=document.querySelector('#help .lghd');return !!k&&!!k.querySelector('svg')&&/Logo \/ Name/.test(document.querySelector('#help').textContent)}),'Hilfe mit Logo und Zeile «Logo / Name»');
await p.click('#hclose');
// Planblatt: «erstellt mit BAUZENTRO CAD» klein unten rechts, ausserhalb des Plankopfs
await p.click('[data-pb="p+:"]');await p.waitForTimeout(500);
r=await ev(()=>{const g=document.querySelector('#svg [data-lgpk]'),k=document.querySelector('#svg [data-pk] rect');if(!g||!k)return null;const a=g.getBoundingClientRect(),b=k.getBoundingClientRect();return{t:g.textContent,unter:a.top>=b.bottom-0.5,rechts:Math.abs(a.right-b.right)<3}});
ok(r&&/erstellt mit BAUZENTRO CAD/.test(r.t)&&r.unter&&r.rechts,'Planblatt: Hinweis unter dem Plankopf '+JSON.stringify(r));
ok(await ev(()=>/erstellt mit BAUZENTRO CAD/.test(CAD.paperSvg(CAD.shCur(),true))),'auch im Export/PDF');
await p.screenshot({path:'/tmp/logo-blatt.png'});
console.log('errs',JSON.stringify(errs));await zu()})();
