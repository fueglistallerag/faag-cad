// Plankopf: Projektdaten zentral, Planinhalt/Initialen automatisch, Nordpfeil beim Plankopf, PDF ohne Druckdialog, Diktat
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
// Attrappe der Diktat-Schnittstelle des Artifacts (vor dem Laden der Seite)
await p.addInitScript(()=>{const cb={};window.__dikt={starts:0};
 const d={onPartial:f=>{cb.p=f},onFinal:f=>{cb.f=f},onState:f=>{cb.s=f},
  start(){window.__dikt.starts++;const t=window.__dikt.text||'OG';cb.s({state:'listening'});
   setTimeout(()=>cb.p({text:t.split(' ')[0]}),80);setTimeout(()=>cb.p({text:t}),160);setTimeout(()=>{cb.s({state:'processing'})},240);
   setTimeout(()=>{cb.f({text:t});cb.s({state:'idle'})},320);return Promise.resolve()},
  stop(){cb.s({state:'idle'});return Promise.resolve()}};
 window.claude={use:async k=>k==='dictation'?d:null}});
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan');localStorage.setItem('bzcad-user','Christian Füglistaller')});await p.reload();
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);

// 1) Blatt mit zwei Grundrissen und einem Schnitt
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);
const box=await p.locator('#plan svg').boundingBox();
for(const v of ['l:EG','l:OG','s:A']){await p.selectOption('#lvadd',v);await p.click('[data-la="vadd"]');await p.waitForTimeout(400);await p.mouse.click(box.x+8,box.y+8);await p.waitForTimeout(300)}
let r=await ev(()=>({pk:document.querySelector('#svg [data-pk]').textContent,old:!!document.querySelector('#props [data-lpk="projekt"]'),info:!!document.querySelector('[data-pkinfo]')}));
ok(/Grundrisse, Schnitt/.test(r.pk),'Planinhalt zusammengefasst: «Grundrisse, Schnitt»');
ok(/CF/.test(r.pk),'Gezeichnet = Initialen CF');
ok(!r.old&&r.info,'Projektfelder nicht mehr je Blatt, Projektdaten-Übersicht da');
// Nordpfeil beim Plankopf (nicht mehr oben rechts)
r=await ev(()=>{const n=document.querySelector('#svg [data-pknord]'),k=document.querySelector('#svg [data-pk] rect');if(!n||!k)return null;const a=n.getBoundingClientRect(),b=k.getBoundingClientRect();return{dx:b.left-a.right,dy:Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2),bh:b.height}});
ok(r&&r.dx>0&&r.dx<b2(r)&&r.dy<r.bh||r&&await ev(()=>{const n=document.querySelector('#svg [data-pknord]'),k=document.querySelector('#svg [data-pk3feld]');if(!n||!k)return false;const a=n.getBoundingClientRect(),b=k.getBoundingClientRect();return a.right<b.right&&a.bottom<=b.top+2&&a.left>b.left-10}),'Nordpfeil beim Plankopf (mod:plankopf3: über der Projektzeile wie im Büroplan) '+JSON.stringify(r));
function b2(r){return r.bh*2}
// Drehung aus der Situation
await ev(()=>{CAD.M.gel=CAD.M.gel||{};CAD.M.gel.rot=-30;CAD.commit()});await p.waitForTimeout(200);
ok(await ev(()=>/rotate\(-30/.test(document.querySelector('#svg [data-pknord]').getAttribute('transform'))),'Nordpfeil folgt der Drehung (rot -30 → Pfeil 30° gegen den Uhrzeiger)');
await ev(()=>{CAD.M.gel.rot=0;CAD.commit()});

// 2) Planinhalt überschreiben
await p.fill('[data-pkin]','Grundrisse und Schnitt A');await p.press('[data-pkin]','Tab');await p.waitForTimeout(300);
ok(await ev(()=>/Grundrisse und Schnitt A/.test(document.querySelector('#svg [data-pk]').textContent)),'Planinhalt von Hand');
await p.fill('[data-pkin]','');await p.press('[data-pkin]','Tab');await p.waitForTimeout(300);
ok(await ev(()=>/Grundrisse, Schnitt/.test(document.querySelector('#svg [data-pk]').textContent)),'leer = wieder automatisch');

// 3) Projektdaten im Fenster
await p.click('[data-pkd="open"]');await p.waitForSelector('#pkDlg',{state:'visible'});await p.click('#pkDlg [data-pkedit]');await p.waitForSelector('#pkDlg [data-pkf="projekt"]');// mod:register Projektdaten nur anzeigen, im Prototyp bearbeiten
await p.fill('[data-pkf="projekt"]','Neubau MFH Musterstrasse');await p.fill('[data-pkf="adresse"]','Musterstrasse 5');await p.fill('[data-pkf="gemeinde"]','1234 Musterhausen');await p.fill('[data-pkf="parzelle"]','999');
await p.screenshot({path:'/tmp/pk-dialog.png'});
await p.click('#pkOk');await p.waitForTimeout(300);
r=await ev(()=>document.querySelector('#svg [data-pk]').textContent+'|'+(document.querySelector('#svg [data-pkort]')||{}).textContent);
ok(/Neubau MFH Musterstrasse/.test(r)&&(/Musterhausen · Parz\. 999/.test(r)||/\| Musterstrasse 5 \| 1234 Musterhausen/.test(r)),/* mod:plankopf3 Projektzeile wie im Büroplan */'Projektdaten im Plankopf: '+r.slice(0,80));
// BAUZENTRO: postMessage-Schnittstelle
r=await ev(()=>new Promise(res=>{window.addEventListener('message',e=>{if(e.data&&e.data.typ==='bzcad-antwort'&&e.data.id==='t1')res(e.data)});window.postMessage({typ:'bzcad',id:'t1',befehl:'set_project',args:{projekt:'Umbau EFH',bauherrschaft:'Bauherrschaft Muster',projektnummer:'2026-17'}},location.origin)}));
ok(r.ok&&r.ergebnis.projnr==='2026-17',"set_project per postMessage");
await p.waitForTimeout(200);
ok(await ev(()=>{const t=document.querySelector('#svg [data-pk]').textContent;return/Umbau EFH/.test(t)&&/2026-17/.test(t)&&/Bauherrschaft Muster/.test(t)}),'Plankopf zeigt BAUZENTRO-Daten');
ok(await ev(()=>CAD.api.tools().some(t=>t.name==='set_project')&&CAD.projektDaten().gezeichnet==='CF'),'Werkzeug set_project, get gezeichnet');
await p.screenshot({path:'/tmp/pk-blatt.png'});
fs.writeFileSync('/tmp/pk-blatt.svg',await ev(()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CAD.shDim(CAD.shCur()).join(' ')}" width="841mm" height="594mm">${CAD.paperSvg(CAD.shCur(),true)}</svg>`));

// 4) PDF über Export-Menü, ohne Druckdialog
await ev(()=>{window.print=()=>{window.__gedruckt=1}});
let [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('#rb [data-rbk="ex:pdf"]')/* mod:aufr */]);
let pd=fs.readFileSync(await d.path());fs.writeFileSync('/tmp/pk-blatt.pdf',pd);
ok(pd.slice(0,4).toString()==='%PDF'&&!(await ev(()=>window.__gedruckt)),'Blatt-PDF ohne Druckdialog ('+pd.length+' B, '+d.suggestedFilename()+')');
// Schraffuren: Pattern ersetzt durch Linien mit Clip
r=await ev(()=>{const b=document.createElement('div');b.style.cssText='position:absolute;left:-30000px';document.body.appendChild(b);const S=CAD.shCur(),[W,H]=CAD.shDim(S);b.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${CAD.paperSvg(S,true)}</svg>`;const el=b.firstElementChild;const vor=el.querySelectorAll('[fill^="url("]').length;const n=CAD.pdfFlatten(el);const nach=el.querySelectorAll('[fill^="url("]').length,cl=el.querySelectorAll('[clip-path^="url(#pkclip"]').length;b.remove();return{vor,n,nach,cl}});
ok(r.vor>0&&r.n>0&&r.nach===0&&r.cl===r.n,'Schraffuren umgewandelt '+JSON.stringify(r));
// Grundriss ohne Blatt
const nSh=await ev(()=>CAD.sheets().length);
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);await ev(()=>{CAD.sel=CAD.M.walls[0].id;CAD.renderPlan()});
[d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('#rb [data-rbk="ex:pdf"]')/* mod:aufr */]);
pd=fs.readFileSync(await d.path());fs.writeFileSync('/tmp/pk-grundriss.pdf',pd);
ok(pd.slice(0,4).toString()==='%PDF'&&/Grundriss_Erdgeschoss/.test(d.suggestedFilename()),'Grundriss-PDF ohne Blatt: '+d.suggestedFilename());
ok(await p.evaluate(n=>{const S=CAD.sheets().find(S=>S.vps.length===1&&S.vps[0].v==='l:EG');return!!S&&CAD.sheets().length<=n+1&&CAD.viewMode==='plan'&&/data-pknord/.test(CAD.paperSvg(S,true))&&CAD.pkInhalt(S)==='Grundriss Erdgeschoss'},nSh),'eigenes Planblatt angelegt, Ansicht bleibt offen, Nordpfeil beim Plankopf, Planinhalt «Grundriss Erdgeschoss»');
ok(await ev(()=>CAD.sel===CAD.M.walls[0].id),'Auswahl nach Export wieder da');
await p.screenshot({path:'/tmp/pk-grundriss.png'});

// 5) Diktat: Mikrofon tippen, Befehl «OG» läuft
ok(await ev(()=>CAD.diktat.st==='bereit'),'Diktat bereit (Attrappe)');
const lv0=await ev(()=>CAD.M.cur);
await p.click('#mic');await p.waitForTimeout(100);
ok(await ev(()=>document.querySelector('#mic').classList.contains('live')&&/hört zu/.test(document.querySelector('#micSt').textContent)),'Zustand «hört zu»');
await p.waitForTimeout(1200);
r=await ev(()=>({cur:CAD.M.cur,st:document.querySelector('#micSt').textContent,starts:window.__dikt.starts,cmd:document.querySelector('#cmd').value}));
ok(r.cur!==lv0&&r.starts===1&&/ausgeführt/.test(r.st)&&r.cmd==='','Diktierter Befehl ausgeführt '+JSON.stringify(r));
await p.screenshot({path:'/tmp/pk-diktat.png'});
// zweiter Befehl
await ev(()=>{window.__dikt.text='EG'});await p.click('#mic');await p.waitForTimeout(1200);
ok(await ev(()=>CAD.M.cur==='EG'),'zweites Diktat «EG» ausgeführt');
// ohne Diktat-Schnittstelle: Grund sichtbar
await ev(()=>{window.claude={use:async()=>null};return CAD.diktat.init()});await p.waitForTimeout(100);
await p.click('#mic');await p.waitForTimeout(200);
ok(await ev(()=>CAD.diktat.st==='aus'&&/nicht verfügbar/.test(document.querySelector('#mic').title)&&/Diktat hier nicht verfügbar/.test(document.querySelector('#cmd').placeholder)&&!document.querySelector('#micSt').textContent),'nicht verfügbar: Grund im title und Platzhalter, keine Einblendung');// mod:artif
console.log('errs',errs);await zu()})();
