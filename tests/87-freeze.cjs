// Plan-Freeze: Freeze A, Fenster breiter, Wand löschen, Wolken, Liste, Grund, Freeze B mit Index im Plankopf, Overlay, Blatt/PDF
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);
await ev(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan');localStorage.setItem('bzcad-user','Christian Füglistaller')});await p.reload();
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
const scr=async(sel)=>p.evaluate(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
const wpt=async m=>p.evaluate(m=>{const q=CAD.W2S(m),R=CAD.svg.getBoundingClientRect();return[q[0]+R.left,q[1]+R.top]},m);

// Blatt mit Grundriss EG
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);
await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
const sid=await ev(()=>CAD.shCur().id);
ok(await ev(()=>CAD.shCur().vps.length===1),'Blatt mit Grundriss EG');

// ---------- 1. Freeze A über die Leiste ----------
await p.click('#rb button[title^="Plan-Freeze"]');await p.waitForSelector('#frzDlg',{state:'visible'});
ok(await ev(()=>/Plan-Freeze A/.test(document.querySelector('#frzDlg').textContent)),'Dialog «Plan-Freeze A»');
await p.click('#frzDlg [data-frzv="Baugesuch eingereicht"]');await p.click('#frzDlg [data-frzd="ok"]');await p.waitForTimeout(300);
let r=await ev(()=>{const F=CAD.M.freezes;return{n:F.length,i:F[0].i,a:F[0].anlass,k:F[0].k,st:Object.keys(F[0].stand.els).length,frz:CAD.shCur().frz,idx:CAD.shCur().idx,aend:CAD.M.aend.map(a=>a.i+':'+a.t)}});
ok(r.n===1&&r.i==='A'&&r.a==='Baugesuch eingereicht'&&r.k==='CF'&&r.st>40,'Freeze A mit Anlass, Kürzel CF, Modellstand '+JSON.stringify(r));
ok(r.frz==='A'&&r.idx==='A','Blatt merkt sich Freeze A, Index A');
ok(await ev(()=>/Index/.test(document.querySelector('#svg [data-pk]').textContent)&&[...document.querySelectorAll('#svg [data-pk3="index"]')].some(t=>t.textContent==='A')),'Plankopf zeigt Index A');
ok(await ev(()=>!!document.querySelector('#frzBox')&&/Änderungen seit Freeze A/.test(document.querySelector('#frzBox').textContent)&&document.querySelector('#frzBox [data-frzn]').dataset.frzn==='0'),'Liste «Änderungen seit Freeze A» (0)');

// ---------- 2. Fenster breiter (echt: anklicken, Breite tippen) ----------
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
ok(await ev(()=>CAD.viewMode==='plan'&&CAD.M.cur==='EG'),'Grundriss EG offen');
let fp=await ev(()=>{const o=CAD.M.open.find(x=>x.id==='F2'),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.infC.get(w.id),q=CAD.pt(I,o.t,0),s=CAD.W2S(q),R=CAD.svg.getBoundingClientRect();return[s[0]+R.left,s[1]+R.top]});
await p.mouse.click(fp[0],fp[1]);await p.waitForTimeout(300);
ok(await ev(()=>CAD.sel==='F2'),'Fenster F2 angeklickt');
await p.fill('#props [data-k="w"]','140');await p.press('#props [data-k="w"]','Enter');await p.waitForTimeout(400);
ok(await ev(()=>Math.abs(CAD.M.open.find(x=>x.id==='F2').w-1.4)<1e-6),'Fenster 1.20 → 1.40');
await p.keyboard.press('Escape');await p.waitForTimeout(150);

// ---------- 3. Wand W8 löschen (Rückfrage: ganz weg) ----------
const wp=await ev(()=>{const w=CAD.M.walls.find(x=>x.id==='W8');return[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]});
let q=await wpt(wp);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(250);
ok(await ev(()=>CAD.sel==='W8'),'Wand W8 gewählt');
await p.keyboard.press('Delete');await p.waitForSelector('#kxDel',{state:'visible'});
await p.click('#kxDel [data-d="weg"]');await p.waitForTimeout(400);
ok(await ev(()=>!CAD.M.store.walls.some(w=>w.id==='W8')),'Wand W8 ganz weg');

// ---------- Wolken und Liste ----------
r=await ev(()=>({w:[...document.querySelectorAll('#svg [data-freeze-wolke]')].map(g=>g.dataset.freezeWolke+':'+g.dataset.frzArt),tri:[...document.querySelectorAll('#svg [data-freeze-wolke] text')].map(t=>t.textContent),d:CAD.freeze.diff().map(q=>q.was),pe:[...document.querySelectorAll('#svg [data-freeze-wolke]')].every(g=>g.getAttribute('pointer-events')==='none')}));
console.log(JSON.stringify(r));
ok(r.w.includes('F2:geaendert')&&r.w.includes('W8:weg'),'Wolken um Fenster F2 und an der Stelle der gelöschten Wand');
ok(r.tri.length>=2&&r.tri.every(t=>t==='B')&&r.pe,'Index-Dreieck «B», Wolken fangen keine Klicks');
ok(await ev(()=>document.querySelector('#frzBox [data-frzn]').dataset.frzn==='4'&&document.querySelectorAll('#frzBox .frzit').length===4),'Liste zeigt 4 Änderungen (Fenster, Wand und die zwei Räume, die ohne Wand zusammengelegt sind)');
r=await ev(()=>[...document.querySelectorAll('#frzBox .frzit')].map(x=>x.textContent));
ok(r.some(t=>/Fenster.*breiter 1\.20 → 1\.40/.test(t))&&r.some(t=>/Wand W8.*gelöscht/.test(t))&&r.every(t=>/CF/.test(t)),'Einträge: was, wer (CF), wann '+JSON.stringify(r));
await p.screenshot({path:'/tmp/frz-wolken.png'});
// Klick zoomt hin
await ev(()=>{CAD.pv.cx=40;CAD.pv.cy=40;CAD.renderPlan()});
await p.click('#frzBox [data-frzgo="F2"]');await p.waitForTimeout(300);
r=await ev(()=>{const g=document.querySelector('#svg [data-freeze-wolke="F2"]').getBoundingClientRect(),R=CAD.svg.getBoundingClientRect();return{sel:CAD.sel,in:g.left>R.left&&g.right<R.right&&g.top>R.top&&g.bottom<R.bottom}});
ok(r.sel==='F2'&&r.in,'Klick in der Liste zoomt hin und wählt das Fenster '+JSON.stringify(r));
// Warnung: Blatt betroffen
ok(await p.evaluate(id=>{const li=document.querySelector(`#pbtree [data-pb="p:${id}"]`);return li&&li.classList.contains('frzbetr')&&/betroffen/.test(li.title)},sid),'Planliste: Blatt als betroffen markiert');
ok(await ev(()=>/Plan 101 .*betroffen/.test(document.querySelector('#frzBox [data-frz-betr]').textContent)),'Hinweis «Plan 101 … betroffen»');

// ---------- Grund eintragen (beide gewählt, ein Grund) ----------
await p.check('#frzBox [data-frzc="F2"]');await p.check('#frzBox [data-frzc="W8"]');
await p.fill('#frzGrund','Bauherr will grösseres Fenster');await p.click('#frzBox [data-frz="grund"]');await p.waitForTimeout(300);
r=await ev(()=>CAD.freeze.diff().filter(q=>/^(Fenster|Wand)/.test(q.was)).map(q=>q.g));
ok(r.length===2&&r.every(g=>g==='Bauherr will grösseres Fenster'),'Grund für beide gesetzt');
// einzeln ändern
await p.fill('#frzBox [data-frzg="W8"]','Küche offen');await p.press('#frzBox [data-frzg="W8"]','Tab');await p.waitForTimeout(300);
ok(await ev(()=>CAD.freeze.diff().find(q=>q.id==='W8').g==='Küche offen'),'Grund einzeln geändert');

// ---------- Overlay grau ein/aus ----------
await p.click('#frzBox [data-frz="ovl"]');await p.waitForTimeout(250);
r=await ev(()=>{const g=document.querySelector('#svg [data-freeze-alt]');return{on:CAD.freeze.OVL,n:g?g.querySelectorAll('polygon').length:0}});
ok(r.on&&r.n>10,'Alter Stand grau unterlegt '+JSON.stringify(r));
await p.screenshot({path:'/tmp/frz-overlay.png'});
await p.click('#frzBox [data-frz="ovl"]');await p.waitForTimeout(250);
ok(await ev(()=>!CAD.freeze.OVL&&!document.querySelector('#svg [data-freeze-alt]')),'Alter Stand wieder aus');
ok(/grau/.test(await ev(()=>CAD.local('änderungen seit freeze')))&&await ev(()=>!!document.querySelector('#svg [data-freeze-alt]')),'Befehl «änderungen seit freeze» legt den alten Stand unter');
await ev(()=>CAD.local('alter stand aus'));

// ---------- Blatt / PDF enthält die Wolke ----------
await p.click(`[data-pb="p:${sid}"]`);await p.waitForTimeout(500);
r=await ev(()=>{const S=CAD.shCur(),s=CAD.paperSvg(S,true);return{w:(s.match(/data-freeze-wolke=/g)||[]).length,alt:/data-freeze-alt/.test(s),hin:/data-frz-hinweis/.test(s),scr:!!document.querySelector('#svg [data-frz-hinweis]'),scrW:document.querySelectorAll('#svg [data-freeze-wolke]').length}});
ok(r.w>=2&&!r.alt&&!r.hin,'Blatt (Export) enthält die Wolken, nicht den alten Stand '+JSON.stringify(r));
ok(r.scr&&r.scrW>=2,'Blatt am Bildschirm: Wolken und Hinweis «seit Freeze A geändert»');
await p.screenshot({path:'/tmp/frz-blatt.png'});
let [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),ev(()=>CAD.exportProfil.pdf('BP','blatt'))]);
let pd=fs.readFileSync(await d.path());ok(pd.slice(0,4).toString()==='%PDF'&&pd.length>5000,'PDF des Blatts ('+pd.length+' B)');
fs.writeFileSync('/tmp/frz-blatt.svg',await ev(()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CAD.shDim(CAD.shCur()).join(' ')}" width="841mm" height="594mm">${CAD.paperSvg(CAD.shCur(),true)}</svg>`));

// ---------- 5. Freeze B per Rechtsklick auf das Blatt ----------
const li=await scr(`#pbtree [data-pb="p:${sid}"]`);await p.mouse.click(li[0],li[1],{button:'right'});await p.waitForTimeout(200);
await p.click('#rbctx [data-frzctx]');await p.waitForSelector('#frzDlg',{state:'visible'});
ok(await ev(()=>/Plan-Freeze B/.test(document.querySelector('#frzDlg').textContent)),'Rechtsklick › Freeze B …');
await p.fill('#frzAnlass','Werkplan an Unternehmer');await p.click('#frzDlg [data-frzd="ok"]');await p.waitForTimeout(400);
r=await ev(()=>({i:CAD.M.freezes.map(f=>f.i),idx:CAD.shCur().idx,frz:CAD.shCur().frz,aend:CAD.M.aend.map(a=>a.i+'|'+a.k+'|'+a.t),pk:[...document.querySelectorAll('#svg [data-pk3="index"]')].map(t=>t.textContent),al:(document.querySelector('#svg [data-pk2aend]')||{}).textContent||'',w:document.querySelectorAll('#svg [data-freeze-wolke]').length,n:CAD.freeze.diff().length}));
console.log(JSON.stringify(r));
ok(r.i.join()==='A,B'&&r.idx==='B'&&r.frz==='B'&&r.pk.includes('B'),'Freeze B: Index B im Plankopf');
ok(r.aend.some(a=>/^B\|CF\|Bauherr will grösseres Fenster/.test(a))&&r.aend.some(a=>/^B\|CF\|Küche offen/.test(a)),'Änderungsliste enthält die Gründe mit Index B');
ok(/Bauherr will grösseres Fenster/.test(r.al),'Änderungsliste auf dem Blatt zeigt den Grund');
ok(r.w===0&&r.n===0,'Wolken weg nach Freeze B');
ok(await p.evaluate(id=>!document.querySelector(`#pbtree [data-pb="p:${id}"]`).classList.contains('frzbetr'),sid),'Blatt nicht mehr betroffen');
await p.screenshot({path:'/tmp/frz-b.png'});
// Befehl «freeze Anlass» und Neuladen
ok(/Freeze C/.test(await ev(()=>CAD.local('freeze Vorabzug Bauherrschaft'))),'Befehl «freeze …» legt Freeze C an');
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(600);
r=await ev(()=>({i:CAD.M.freezes.map(f=>f.i).join(),stand:CAD.M.freezes.filter(f=>f.stand).length,box:!!document.querySelector('#frzBox')}));
ok(r.i==='A,B,C'&&r.stand===3&&r.box,'nach Neuladen: Freezes A, B, C erhalten '+JSON.stringify(r));
// Tempo
r=await ev(()=>{CAD.M.open.find(x=>x.id==='F2').w=1.6;CAD.commit();const t=performance.now();for(let i=0;i<20;i++){CAD.VER++;CAD.freeze.diff()}return(performance.now()-t)/20});
ok(r<15,'Vergleich schnell: '+r.toFixed(2)+' ms');
console.log('fehler',fehler);console.log('errs',errs);await zu()})();
