// Test 320 (mod:zuletzt, Christian 25.12.2026: «wenn ich mit F5 neu lade, springt es immer auf das 3D. Statt an der aktuellen Stelle zu bleiben»).
// Aus BAUZENTRO (Attrappe), mit und ohne Zeichnung im Browser. Alles erfunden.
//  1) jede Ansicht: nach F5 gleiche Ansicht, Geschoss, Massstab, Ausschnitt; Mausrad/Taste/Klick während des Ladens ändert nichts
//  2) Anschauen speichert nichts und fragt nichts  3) Ansicht gelöscht → Grundriss  4) selbsttätiges Neuladen (fehlende Datei) → gleiche Stelle
//  5) wer nach dem Laden selbst wechselt, bleibt dort
const zlib=require('zlib');const {oeffnen}=require('./hilfe.cjs');
const ID='00000000-0000-4000-8000-000000000320';let fehler=0;const ok=(b,t)=>{console.log(b?'ok':'FEHLER',t);if(!b)fehler++};
const SRV={v:1,b:null,posts:0,warte:0};
(async()=>{const A=await oeffnen({viewport:{width:1500,height:860},modus:null}),p=A.p;
// Zeichnung: zwei Geschosse, zwei Schnitte, zwei Blätter, eine Kamera
const m=await p.evaluate(id=>{const C=CAD,M=C.M;C.secGet();if(M.levels.length<2)throw new Error('ein Geschoss');M.secs=[M.secs[0],{id:'B',a:[2,-3],b:[2,9]}];const lv=M.levels[0].id;
 for(const n of [1,2])C.RB.pbRun('p+:');M.sheets.forEach((S,i)=>{S.id='S'+(i+1)});M.curSheet='S1';__cad.setView('plan');
 M.kameras=[{id:'KA1',n:'Wohnen',lv,p:[3,2],r:40,neig:0,h:1.6,w:74,f:'3:2',senk:true,datum:'06-21',std:15,hell:0,kunst:false}];M.bzId=id;M.projId='BZ'+id;/* wie jede in BAUZENTRO gespeicherte Zeichnung */return JSON.parse(C.snap())},ID);
SRV.b=zlib.gzipSync(JSON.stringify({format:'bzcad-stand',modell:m,anlagen:[]}));
const kopf=()=>({id:'s',version:SRV.v,am:'2026-12-25T10:00:00Z',ich:true,von:'E',info:{}});
await p.route(u=>u.pathname.startsWith('/api/cad/stand'),async r=>{const q=r.request(),J=o=>r.fulfill({contentType:'application/json',body:JSON.stringify(o)});if(SRV.warte)await new Promise(x=>setTimeout(x,SRV.warte));if(q.method()==='POST'){SRV.posts++;SRV.v++;SRV.b=q.postDataBuffer();return J({stand:kopf()})}return /[?&]id=/.test(q.url())?r.fulfill({body:SRV.b,contentType:'application/octet-stream'}):J({aktuell:kopf()})});
await p.addInitScript(ID=>{const w=(r='')=>'/api/cad/stand?projekt='+ID+r,js=r=>r.json();window.BZ_SERVER={projekt:{id:ID,nummer:'901',name:'Musterhaus'},projekte:[],darfSpeichern:true};
 window.BZ_BRUECKE={projekt:async()=>null,stand:{aktuell:()=>fetch(w()).then(js).then(j=>j.aktuell),holen:()=>fetch(w('&id=s')).then(r=>r.blob()),liste:async()=>[],sichern:b=>fetch(w(),{method:'POST',body:b}).then(js).then(j=>j.stand),datei:async()=>new Blob([]),dateiSenden:async()=>({})}}},ID);
const bereit=async()=>{await p.waitForFunction(()=>window.CAD&&CAD.bzSpeicher&&CAD.bzSpeicher.S.bereit&&!document.querySelector('#bzDecke')&&document.documentElement.classList.contains('bereit'),null,{timeout:60000});await p.waitForTimeout(1200)};
const lage=()=>p.evaluate(()=>{const o=CAD.zuletzt.lesen(),r=x=>+x.toFixed(2);if(o.pv)o.pv=Object.values(o.pv).map(r);if(o.lpv)o.lpv=Object.values(o.lpv).map(r);if(o.cam)o.cam=[...o.cam.p,...o.cam.t].map(x=>+x.toFixed(1));delete o.secA;delete o.sheet;return JSON.stringify(o)});
const unruhe=async wie=>{if(!wie)return;await p.waitForFunction(()=>window.CAD&&CAD.zuletzt,null,{polling:5,timeout:30000});await p.mouse.move(650,420);if(wie==='rad')await p.mouse.wheel(0,120);if(wie==='taste')await p.keyboard.press('a');if(wie==='klick')await p.mouse.click(1000,845)};
await p.evaluate(()=>{localStorage.clear();sessionStorage.clear();localStorage.setItem('bzcad-op-zeigen-x','')});await p.goto(A.url+'?projekt='+ID);await bereit();
ok(await p.evaluate(()=>CAD.viewMode)==='plan','erstes Öffnen: Grundriss, nicht 3D');
const N={'Grundriss OG':()=>{const L=CAD.M.levels;__cad.setView('plan');CAD.setLevel(L[1].id);CAD.setScale(100);Object.assign(CAD.pv,{cx:4,cy:3,s:91});CAD.renderPlan()},
 'Schnitt B':()=>CAD.RB.pbRun('s:B'),'Fassade Ost':()=>CAD.RB.pbRun('a:ost'),'Situation':()=>CAD.GEL.openSit(),'Planblatt 02':()=>CAD.RB.pbRun('p:S2'),'3D':()=>__cad.setView('d3'),'Kamera':()=>CAD.kamera.oeffnen('KA1'),'nebeneinander':()=>CAD.status.act('neben')};
const stelle={'Schnitt B':1,'Fassade Ost':1,'Situation':1};let i=0;const wie=['rad','taste','klick',''];
const p0=SRV.posts;
for(const n in N){if(n==='nebeneinander')await p.evaluate(()=>{CAD.kamera.zu();__cad.setView('plan')});await p.evaluate(N[n]);await p.waitForTimeout(900);
 if(stelle[n])await p.evaluate(()=>{CAD.pv.s*=1.7;CAD.pv.cx+=1;CAD.renderPlan()});if(n==='Planblatt 02')await p.evaluate(()=>{CAD.LPV.s*=1.5;CAD.LPV.ox-=80;CAD.renderPlan()});if(n==='3D')await p.evaluate(()=>{CAD.cam.position.set(18,9,14);CAD.ctl.target.set(4,2,-3);CAD.ctl.update()});await p.waitForTimeout(500);
 const vor=await lage(),w=wie[i++%4];await p.reload({waitUntil:'commit'});await unruhe(w);await bereit();const nach=await lage();ok(vor===nach,n+' nach F5'+(w?' mit '+w:'')+(vor===nach?'':'\n   '+vor+'\n   '+nach));await p.screenshot({path:'/tmp/t320-'+i+'.png'});
 if(n==='nebeneinander')await p.evaluate(()=>CAD.status.act('einz'))}
await p.waitForTimeout(3500);ok(SRV.posts===p0&&!await p.$('#bzKonf'),'angeschaut: nichts gespeichert, keine Frage ('+(SRV.posts-p0)+')');
ok(await p.evaluate(()=>!('notizen' in (CAD.M.store||CAD.M))&&!('notizen' in CAD.M)),'angeschaut: die Liste der offenen Punkte schreibt nichts in die Zeichnung');
// Register
await p.click('#rb [data-rbtab="2"]');await p.evaluate(()=>CAD.RB.pbRun('s:B'));await p.waitForTimeout(700);
// Browser hat die Zeichnung nicht mehr: sie kommt langsam aus BAUZENTRO
await p.evaluate(async()=>{for(const k of Object.keys(localStorage))if(/^bzcad-(bz-|proto)/.test(k))localStorage.removeItem(k);CAD.bzSpeicher.S.bereit=false;await new Promise(q=>{const r=indexedDB.deleteDatabase('bzcad-speicher');r.onsuccess=r.onerror=r.onblocked=q})});
let vor=await lage();SRV.warte=1500;await p.addInitScript(()=>{for(const k of Object.keys(localStorage))if(/^bzcad-(bz-|proto)/.test(k)&&!sessionStorage.x320)localStorage.removeItem(k)});await p.reload({waitUntil:'commit'});await unruhe('rad');await bereit();SRV.warte=0;await p.evaluate(()=>{sessionStorage.x320=1});
let nach=await lage();ok(vor===nach,'Zeichnung kommt langsam aus BAUZENTRO: gleiche Stelle'+(vor===nach?'':'\n   '+vor+'\n   '+nach));ok(await p.evaluate(()=>document.querySelector('#rb [data-rbtab="2"]').classList.contains('on')),'Register gleich');
// selbsttätiges Neuladen, wenn eine Datei fehlt
let weg=1;await p.route(/mod\/zuletzt\.js|mod\/raster\.js/,r=>weg-->0?r.fulfill({status:503,body:''}):r.fallback());vor=await lage();await p.reload({waitUntil:'commit'});await p.waitForTimeout(2500);await bereit();nach=await lage();ok(weg<0&&vor===nach,'selbsttätig neu geladen: gleiche Stelle'+(vor===nach?'':'\n   '+vor+'\n   '+nach));
// selbst gewechselt bleibt, auch in einem neuen Fenster
await p.click('#pbtree [data-pb="a:nord"]');await p.waitForTimeout(2500);ok(await p.evaluate(()=>CAD.viewMode+CAD.M.ans)==='ansichtnord','selbst gewechselt');
await p.evaluate(()=>window.addEventListener('pagehide',()=>sessionStorage.clear()));await p.reload();await bereit();ok(await p.evaluate(()=>CAD.viewMode+CAD.M.ans)==='ansichtnord','neues Fenster: zuletzt benützte Stelle');
// Ansicht gibt es nicht mehr
await p.evaluate(()=>{CAD.zuletzt.merken=()=>{};window.addEventListener('pagehide',()=>{for(const l of [localStorage,sessionStorage])l.setItem('bzcad-sicht:'+BZ_SERVER.projekt.id,JSON.stringify({vm:'layout',sheet:'weg',cur:'weg',pv:{cx:0,cy:0,s:1}}))})});
await p.reload();await bereit();ok(await p.evaluate(()=>CAD.viewMode==='plan'&&CAD.pv.s>5),'Blatt gelöscht: Grundriss');
const errs=A.errs.filter(x=>!/Failed to load resource/.test(x));if(fehler)errs.push(fehler+' Fehler');await A.zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.stack);console.log('errs',JSON.stringify([e.message]));process.exit(1)});
