// Test 175 (mod:bzspeicher): die Zeichnung im BAUZENTRO speichern (Christian 22.12.2026: «Speicher in Bauzentro ja»).
// BAUZENTRO ist eine Attrappe mit denselben Regeln wie /api/cad/stand (Version, 409, 422), geteilt von zwei «PCs»
// (zwei getrennte Browser-Profile). Alles erfunden (Musterhaus, 1234 Musterhausen).
//  1) Zeichnung, die bisher nur im Browser lag, geht unverändert als erster Stand ins BAUZENTRO
//  2) Zeichnen speichert von selbst; nur anschauen (Geschoss) nicht
//  3) anderer PC bekommt Zeichnung und Unterlage; ohne eigene Änderung kommt Neues von selbst nach
//  4) beide zeichnen: Frage statt Überschreiben, beide Wege, der andere Stand bleibt
//  5) ohne Verbindung im Browser weiter, danach von selbst gespeichert; Seite neu laden dazwischen verliert nichts
//  6) früheren Stand zurückholen, der heutige bleibt
//  7) veralteter Browser-Stand (Merkzettel passt nicht) wird nie still gespeichert
//  9) Fall Projekt 911 (24.12.2026): ohne Verbindung beim Öffnen kein leeres Blatt, sondern warten und von selbst nachladen;
//     bricht das Zeichnen ab, heisst es nicht «keine Verbindung»; lässt sich der Stand nicht öffnen, wird nichts geschrieben
//  8) Projektwechsel gleich nach dem Zeichnen; altes BAUZENTRO ohne Speicher; Lesezugang
const zlib=require('zlib'),crypto=require('crypto');const {oeffnen}=require('./hilfe.cjs');
const ID='00000000-0000-4000-8000-000000000173',ID2='00000000-0000-4000-8000-000000000174';
const SRV={st:[],dat:new Map(),aus:false,alt:false,posts:0,dateien:0};
const kopf=(s,ich)=>({id:s.id,version:s.version,art:s.art,von:s.von,ich:s.von===ich,am:s.am,info:s.info,groesse:s.b.length});
const akt=pid=>SRV.st.filter(s=>s.pid===pid&&s.version).sort((a,b)=>b.version-a.version)[0]||null;
const lies=s=>JSON.parse(zlib.gunzipSync(s.b).toString());
let NR=0;
async function weg(r,ich){const q=r.request(),u=new URL(q.url()),g=k=>u.searchParams.get(k),J=(o,st=200)=>r.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)});
 if(SRV.aus)return r.abort('internetdisconnected');if(SRV.alt)return r.fulfill({status:404,contentType:'text/html',body:'<h1>404</h1>'});
 const pid=g('projekt');if(g('projektdaten'))return J({name:'Musterhaus',nummer:'901',parzelle:'4711',ort:'Musterhausen',plz:'1234'});
 if(u.pathname.endsWith('/datei')){if(q.method()==='POST'){const b=q.postDataBuffer();if(crypto.createHash('sha256').update(b).digest('hex')!==g('hash'))return J({fehler:'unvollständig'},400);SRV.dat.set(g('hash'),b);SRV.dateien++;return J({ok:true})}
  const b=SRV.dat.get(g('hash'));return b?r.fulfill({contentType:'application/octet-stream',body:b}):J({fehler:'weg'},404)}
 if(q.method()==='GET'){if(g('id')){const s=SRV.st.find(s=>s.id===g('id'));return s?r.fulfill({contentType:'application/octet-stream',body:s.b}):J({fehler:'weg'},404)}
  if(g('liste'))return J({staende:SRV.st.filter(s=>s.pid===pid).sort((a,b)=>b.am<a.am?-1:1).map(s=>kopf(s,ich))});const a=akt(pid);return J({aktuell:a?kopf(a,ich):null})}
 SRV.posts++;const b=q.postDataBuffer(),d=lies({b}),fehlt=[...new Set((JSON.stringify(d.anlagen).match(/"\$datei":"([0-9a-f]{64})"/g)||[]).map(x=>x.slice(10,74)))].filter(h=>!SRV.dat.has(h));
 if(d.format!=='bzcad-stand'||d.modell.bzId!==pid)return J({fehler:'falsch'},400);if(fehlt.length)return J({fehler:'fehlt',fehlt},422);
 const s=d.modell.store,neu={id:'s'+(++NR),pid,art:g('art'),von:ich,am:new Date().toISOString(),b,info:{waende:s.walls.length,raeume:s.rooms.length,oeffnungen:s.open.length}};
 if(neu.art==='NEBEN'){SRV.st.push({...neu,version:null});return J({stand:kopf(SRV.st[SRV.st.length-1],ich)})}
 const a=akt(pid);if((a?a.version:0)!==+g('basis'))return J({fehler:'anderer Stand',aktuell:a&&kopf(a,ich)},409);SRV.st.push({...neu,version:+g('basis')+1});return J({stand:kopf(SRV.st[SRV.st.length-1],ich)})}
// Brücke wie im BAUZENTRO (src/lib/cad-bruecke.ts), nur der Teil «stand»
const BRUECKE=([ID,ID2,name,lesen])=>{const pid=new URLSearchParams(location.search).get('projekt')||ID;
 window.BZ_SERVER={projekt:{id:pid,nummer:pid===ID?'901':'902',name:pid===ID?'Musterhaus':'Musterscheune'},projekte:[{id:ID,nummer:'901',name:'Musterhaus',ort:null},{id:ID2,nummer:'902',name:'Musterscheune',ort:null}],benutzer:{kuerzel:'EM',name},bueroName:'Musterbüro AG',ki:false,darfSpeichern:!lesen};
 const w=(r='')=>'/api/cad/stand'+r+'?projekt='+pid,js=async r=>{const j=await r.json().catch(()=>null);if(r.ok&&j)return j;const e=new Error(j&&j.fehler||'BAUZENTRO antwortet '+r.status);e.status=r.status;if(j){e.aktuell=j.aktuell;e.fehlt=j.fehlt}throw e},roh=async r=>r.ok?r.blob():js(r);
 const api={version:2,server:window.BZ_SERVER,projekt:async()=>sessionStorage.proj?fetch('/api/cad/stand?projektdaten=1&projekt='+pid).then(js):null,stand:{aktuell:async()=>{if(sessionStorage.nachf&&window.CAD&&CAD.M)CAD.M.nachf175=1;/* das CAD führt beim Öffnen selbst etwas nach */return fetch(w()).then(js).then(j=>j.aktuell)},liste:()=>fetch(w()+'&liste=1').then(js).then(j=>j.staende),holen:id=>fetch(w()+'&id='+id).then(roh),
  sichern:(b,o)=>fetch(w()+'&basis='+o.basis+'&art='+o.art,{method:'POST',body:b}).then(js).then(j=>j.stand),datei:h=>fetch(w('/datei')+'&hash='+h).then(roh),dateiSenden:(h,b)=>fetch(w('/datei')+'&hash='+h,{method:'POST',body:b}).then(js)}};
 window.BZ_BRUECKE=api;let wert;Object.defineProperty(window,'CAD',{configurable:true,get(){return wert},set(c){if(c)c.bauzentro=api;Object.defineProperty(window,'CAD',{value:c,writable:true,configurable:true})}})};
let fehler=0;const F=m=>{fehler++;console.log('FEHLER',m)},OK=m=>console.log('ok',m);
const da=p=>p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels&&CAD.bzSpeicher&&CAD.bzSpeicher.S.bereit&&!document.querySelector('#bzDecke'),null,{timeout:40000});
const text=p=>p.evaluate(()=>document.querySelector('#pjst').textContent);
const ruhe=(p,re=/^in BAUZENTRO gespeichert/)=>p.waitForFunction(r=>new RegExp(r).test(document.querySelector('#pjst').textContent),re.source,{timeout:30000}).catch(async()=>F('Anzeige bleibt «'+await text(p)+'» statt '+re));
const waende=p=>p.evaluate(()=>CAD.M.walls.length);
// Raum zeichnen wie ein Mensch: Werkzeug Raum, zwei Ecken im Plan
async function raum(p,x,y,b=4,h=3){const vor=await waende(p);await p.evaluate(([x,y])=>{if(CAD.viewMode!=='plan')(CAD.setView||__cad.setView)('plan');CAD.pv.cx=x+2;CAD.pv.cy=y+2;CAD.pv.s=40;CAD.renderPlan()},[x,y]);await p.werkzeug('room');await p.waitForTimeout(100);
 const q=await p.evaluate(([x,y,b,h])=>{const r=document.querySelector('#plan svg').getBoundingClientRect();return[[x,y],[x+b,y+h]].map(k=>{const s=CAD.W2S(k);return[r.left+s[0],r.top+s[1]]})},[x,y,b,h]);
 await p.mouse.move(q[0][0],q[0][1]);await p.mouse.click(q[0][0],q[0][1]);await p.mouse.move((q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2,{steps:3});await p.mouse.move(q[1][0],q[1][1],{steps:3});await p.mouse.click(q[1][0],q[1][1]);await p.waitForTimeout(100);await p.waehlen();if(await waende(p)<=vor)throw new Error('Raum bei '+x+'/'+y+' nicht gezeichnet')}
async function pc(name,lesen){const o=await oeffnen({viewport:{width:1440,height:860}});await o.p.route(u=>u.pathname.startsWith('/api/cad/stand'),r=>weg(r,name).catch(()=>{}));await o.p.addInitScript(BRUECKE,[ID,ID2,name,!!lesen]);o.neu=async()=>{await o.p.goto(o.url+'?projekt='+ID);await da(o.p)};return o}
(async()=>{const A=await pc('Erika Muster'),a=A.p;let B=null;const E=A.errs;
try{
// ---- 1) bestehende Zeichnung im Browser (ohne Merkzettel, wie bis 22.12.2026), mit Unterlage
await a.evaluate(async id=>{const m=JSON.parse(CAD.snap());m.bzId=id;m.projId='BZ'+id;m.levels[0].name='EG Bestand';const s=JSON.stringify(m);localStorage.setItem('bzcad-proto-v4',s);localStorage.setItem('bzcad-bz-'+id,s);window.__roh=s},ID);
const roh=await a.evaluate(()=>window.__roh),n0=JSON.parse(roh).store.walls.length;
await A.neu();await ruhe(a);
{const s=SRV.st[0];if(!s)F('nichts im BAUZENTRO');else{const m=lies(s).modell;if(s.art!=='UEBERNAHME'||s.version!==1)F('erster Stand nicht als Übernahme');if(JSON.stringify(m)!==roh)F('übernommener Stand ist nicht genau der aus dem Browser');else OK('Browser-Stand unverändert übernommen, '+n0+' Wände')}
 if(await waende(a)!==n0)F('Wände nach dem Öffnen: '+await waende(a))}
// ---- 2) zeichnen speichert, anschauen nicht
let v=akt(ID).version;await raum(a,20,0);const n1=await waende(a);if(n1<=n0)F('Raum nicht gezeichnet');await a.waitForFunction(v=>CAD.bzSpeicher.S.v>v&&!CAD.bzSpeicher.S.schmutz,v,{timeout:30000}).catch(()=>F('Zeichnen speichert nicht'));await ruhe(a);
if(lies(akt(ID)).modell.store.walls.length!==n1)F('gespeicherter Stand hat nicht alle Wände');else OK('gezeichnet und gespeichert, Version '+akt(ID).version);
v=akt(ID).version;await a.evaluate(()=>{const l=CAD.M.levels;CAD.setLevel(l[l.length-1].id)});await a.mouse.click(700,400);await a.evaluate(()=>{CAD.setLevel(CAD.M.levels[0].id);CAD.commit()});await a.waitForTimeout(4500);
if(akt(ID).version!==v)F('nur Geschoss gewählt, trotzdem neuer Stand');else OK('anschauen speichert nichts');
// Objekt aus der Büro-Bibliothek: nur das verwendete geht mit
await a.evaluate(async()=>{const o=(id,prod)=>({id,kat:'Tor',hs:'Muster AG',prod,name:prod,w:1,d:.3,h:1,kw:{}});await CAD.biblio.ablegen(o('BLmuster1','Mustertor'));await CAD.biblio.ablegen(o('BLmuster2','Nicht verwendet'));
 CAD.M.bib.push({id:CAD.nid('BB'),lv:CAD.M.cur,p:[22,8],rot:0,w:1,d:.3,h:1,bib:{lib:'BLmuster1',kat:'Tor',prod:'Mustertor'}});CAD.commit()});
// Unterlage (Bild) laden
await a.evaluate(async()=>{const b=await(await fetch('/tests/fixtures/probe-eg-100.png')).blob();await UNTERLAGE.laden(new File([b],'probe-eg-100.png',{type:'image/png'}))});await a.waitForFunction(()=>UNTERLAGE.cur()&&UNTERLAGE.cur().img.src,null,{timeout:30000});
await a.waitForFunction(v=>CAD.bzSpeicher.S.v>v&&!CAD.bzSpeicher.S.schmutz&&!CAD.bzSpeicher.S.laeuft,v,{timeout:30000}).catch(()=>F('Unterlage wird nicht gespeichert'));
const bild=await a.evaluate(()=>UNTERLAGE.cur().img.src);{const d=SRV.dateien;await raum(a,20,5);await a.waitForFunction(v=>CAD.bzSpeicher.S.v>v,akt(ID).version,{timeout:30000}).catch(()=>{});await ruhe(a);if(SRV.dateien!==d)F('Unterlage wird bei jedem Speichern nochmals geschickt')}
// ---- 3) anderer PC
B=await pc('Marc Muster');const b=B.p;await B.neu();await ruhe(b);
await b.waitForFunction(()=>Object.values(UNTERLAGE.UL).flat().some(u=>u.img&&u.img.src),null,{timeout:30000}).catch(()=>F('Unterlage fehlt am anderen PC'));
{const w=await waende(b),x=await b.evaluate(()=>Object.values(UNTERLAGE.UL).flat()[0].img.src);if(w!==await waende(a))F('anderer PC: '+w+' Wände');if(x!==bild)F('Unterlage kam verändert an');else OK('anderer PC hat Zeichnung und Unterlage')}
await a.screenshot({path:'/tmp/t173-gespeichert.png'});
v=akt(ID).version;await b.reload();await da(b);await ruhe(b);await b.waitForTimeout(3500);if(akt(ID).version!==v)F('Öffnen allein speichert einen neuen Stand');
await raum(b,26,0);await b.waitForFunction(v=>CAD.bzSpeicher.S.v>v,v,{timeout:30000}).catch(()=>F('PC 2 speichert nicht'));await ruhe(b);
await a.waitForTimeout(3200);await a.evaluate(()=>CAD.bzSpeicher.schauen());if(await waende(a)!==await waende(b))F('Änderung von Marc kommt nicht nach: '+await waende(a)+'/'+await waende(b));else OK('Änderung von Marc kam von selbst nach');
await a.evaluate(()=>{for(let i=0;i<3;i++)CAD.undo&&CAD.undo()});if(await waende(a)!==await waende(b))F('Rückgängig nimmt die Arbeit von Marc weg');
{const L=await b.waitForFunction(()=>CAD.biblio.LIB.length,null,{timeout:30000}).then(()=>b.evaluate(()=>CAD.biblio.LIB.map(o=>o.id+':'+o.prod).join())).catch(()=>'');if(L!=='BLmuster1:Mustertor')F('Bibliothek am anderen PC: «'+L+'»');else OK('Bibliotheksobjekt der Zeichnung ist am anderen PC')}
// zu, jemand anders zeichnet, wieder auf: hat hier niemand gezeichnet, kommt keine Frage, auch wenn das CAD beim Öffnen etwas nachführt
{await ruhe(a);await a.evaluate(()=>sessionStorage.nachf='1');await a.goto('about:blank');const v=akt(ID).version;await raum(b,34,5);await b.waitForFunction(v=>CAD.bzSpeicher.S.v>v&&!CAD.bzSpeicher.S.schmutz,v,{timeout:30000}).catch(()=>F('Marc speichert nicht'));await A.neu();await a.waitForTimeout(1500);
 if(await a.$('#bzKonf'))F('grundlose Frage nach dem Öffnen');else if(await waende(a)!==await waende(b))F('Stand von Marc fehlt nach dem Öffnen');else OK('nach dem Öffnen ohne Frage der neueste Stand');await a.evaluate(()=>sessionStorage.removeItem('nachf'));await ruhe(a)}
// ---- 4) beide zeichnen
await raum(b,26,5);await b.waitForFunction(v=>CAD.bzSpeicher.S.v>v,akt(ID).version,{timeout:30000}).catch(()=>{});await ruhe(b);const wb=await waende(b);
await raum(a,32,0,5,4);const wa=await waende(a);await a.waitForSelector('#bzKonf',{timeout:30000}).catch(()=>F('keine Frage bei zwei Ständen'));
if(lies(akt(ID)).modell.store.walls.length!==wb)F('Stand von Marc überschrieben');if(!/zwei Stände/.test(await text(a)))F('Anzeige bei zwei Ständen: '+await text(a));
await a.screenshot({path:'/tmp/t173-zwei.png'});await a.click('#bzKonf [data-bzs="mein"]');await ruhe(a);
if(lies(akt(ID)).modell.store.walls.length!==wa)F('eigener Stand gilt nicht');if(!SRV.st.some(s=>lies(s).modell.store.walls.length===wb&&s.von==='Marc Muster'))F('Stand von Marc verloren');else OK('«Stand in diesem Fenster»: gilt, der von Marc bleibt');
// jetzt hat B den alten Stand und zeichnet: diesmal den aus BAUZENTRO nehmen
await raum(b,2,14,3,3);const wb2=await waende(b);await b.waitForSelector('#bzKonf',{timeout:30000}).catch(()=>F('keine Frage an PC 2'));await b.click('#bzKonf [data-bzs="ihr"]');await ruhe(b);
if(await waende(b)!==wa)F('Stand aus BAUZENTRO nicht geladen');if(!SRV.st.some(s=>s.art==='NEBEN'&&lies(s).modell.store.walls.length===wb2))F('eigener Stand nicht zur Seite gelegt');else OK('«Stand in BAUZENTRO»: geladen, der eigene liegt zur Seite');
// ---- 5) ohne Verbindung
SRV.aus=true;v=akt(ID).version;await raum(a,32,6);const w5=await waende(a);await ruhe(a,/^nur in diesem Browser – keine Verbindung/);await a.screenshot({path:'/tmp/t173-ohne.png'});
await a.reload();await da(a);if(await waende(a)!==w5)F('ohne Verbindung neu geladen: Wand verloren '+await waende(a)+'/'+w5);await ruhe(a,/nur in diesem Browser – keine/);
SRV.aus=false;await a.click('#pjst');await ruhe(a);if(akt(ID).version!==v+1||lies(akt(ID)).modell.store.walls.length!==w5)F('nach dem Unterbruch nicht nachgespeichert');else OK('ohne Verbindung weitergezeichnet, danach von selbst gespeichert');
// ---- 6) früheren Stand zurückholen
await a.click('#dmenu');await a.click('#dmenuL [data-dm="staende"]');await a.waitForSelector('#bzStaende [data-bzz]');await a.screenshot({path:'/tmp/t173-staende.png'});
const erster=SRV.st[0].id;await a.click(`#bzStaende [data-bzz="${erster}"]`);await a.waitForFunction(n=>CAD.M.walls.length===n,n0,{timeout:30000}).catch(()=>F('früherer Stand nicht geladen'));await ruhe(a);
if(akt(ID).art!=='ZURUECK'||lies(akt(ID)).modell.store.walls.length!==n0)F('zurückgeholter Stand nicht gespeichert');if(!SRV.st.some(s=>s.version&&lies(s).modell.store.walls.length===w5))F('heutiger Stand verloren');else OK('früherer Stand zurückgeholt, der heutige bleibt');
if(!lies(SRV.st.filter(s=>s.version===v+1)[0]).anlagen.length)F('Unterlage fehlt im Stand davor');
// ---- 7) veralteter Browser-Stand: Browser-Speicher zeigt etwas anderes als der Merkzettel
v=akt(ID).version;await a.evaluate(async id=>{CAD.bzSpeicher.S.bereit=false;/* hier nicht mehr schreiben */const m=JSON.parse(CAD.snap());m.store.walls=m.store.walls.slice(0,2);const s=JSON.stringify(m);localStorage.setItem('bzcad-bz-'+id,s);localStorage.setItem('bzcad-proto-v4',s);await new Promise(q=>{const r=indexedDB.deleteDatabase('bzcad-speicher');r.onsuccess=r.onerror=r.onblocked=q})},ID);
await a.goto('about:blank');await a.goto(A.url+'?projekt='+ID);await a.waitForFunction(()=>window.CAD&&CAD.bzSpeicher&&(CAD.bzSpeicher.S.konf||/^in BAUZENTRO ges/.test(document.querySelector('#pjst').textContent)),null,{timeout:40000});await a.waitForTimeout(3500);
if(akt(ID).version!==v)F('veralteter Browser-Stand still gespeichert');else OK('veralteter Browser-Stand nicht still gespeichert');
if(await a.isVisible('#bzKonf'))await a.click('#bzKonf [data-bzs="ihr"]');await ruhe(a);if(await waende(a)!==n0)F('Stand aus BAUZENTRO nicht da');
// ---- 8) gleich nach dem Zeichnen das Projekt wechseln
await raum(a,20,0);const w8=await waende(a);await a.selectOption('#bzProj',ID2);await a.waitForURL(new RegExp('projekt='+ID2));await da(a);
if(lies(akt(ID)).modell.store.walls.length!==w8)F('Wechsel: letzte Änderung nicht gespeichert');if(await waende(a)!==0)F('anderes Projekt nicht leer');if(!/BAUZENTRO, noch nichts gezeichnet/.test(await text(a)))F('leeres Projekt: '+await text(a));if(akt(ID2))F('leeres Projekt speichert von selbst');else OK('Projektwechsel gleich nach dem Zeichnen');
SRV.alt=true;await B.neu();await raum(b,2,14,3,3);await b.waitForTimeout(600);if(!/^nur in diesem Browser gespeichert$/.test(await text(b)))F('altes BAUZENTRO: '+await text(b));else OK('altes BAUZENTRO: '+await text(b));SRV.alt=false;
// ---- 9) frischer PC, BAUZENTRO beim Öffnen weg
{const D=await pc('Doris Muster'),d=D.p;try{SRV.aus=true;await d.evaluate(()=>{sessionStorage.proj=1});await d.goto(D.url+'?projekt='+ID);await d.waitForSelector('#bzDecke [data-bzs="nochmals"]',{timeout:40000}).catch(()=>F('ohne Verbindung keine Meldung'));
 const t=await d.evaluate(()=>[document.querySelector('#bzDecke')?.textContent,CAD.bzSpeicher.S.bereit,CAD.M.walls.length]);await d.screenshot({path:'/tmp/t173-warten.png'});if(!/nicht erreichbar.*Nochmals versuchen$/.test(t[0].trim())||/[${}]/.test(t[0])||t[1])F('leeres Blatt freigegeben: '+JSON.stringify(t));
 const n=SRV.posts;SRV.aus=false;await da(d).catch(()=>F('lädt nicht von selbst nach'));await ruhe(d);if(await waende(d)!==w8)F('nach dem Warten: '+await waende(d)+' statt '+w8+' Wände');else OK('ohne Verbindung geöffnet: gewartet, dann von selbst geladen');
 await d.waitForFunction(()=>CAD.pkGet().parzelle==='4711',null,{timeout:30000}).catch(()=>F('Parzelle nicht von selbst nachgeholt'));if(SRV.posts!==n)F('nur geöffnet, trotzdem gespeichert');
 // Zeichnen bricht ab, sobald das Haus da ist
 const stoer=async(ein)=>{const N=await pc('Doris Muster');await N.p.route(/mod\/version\.js/,async r=>{const x=await r.fetch();await r.fulfill({response:x,body:await x.text()+'\n;'+ein})});await N.p.goto(N.url+'?projekt='+ID);return N};
 const D2=await stoer("window.CAD.HOOKS.refresh.unshift(()=>{if(window.CAD.M.bzId&&window.CAD.M.walls.length>2)throw new Error('PROBE Zeichnen')});");await da(D2.p);await D2.p.waitForTimeout(1500);
 let x=await text(D2.p);if(/Verbindung/.test(x)||!/^in BAUZENTRO gespeichert/.test(x))F('Abbruch beim Zeichnen heisst «'+x+'»');else OK('Abbruch beim Zeichnen: «'+x+'»');if(await waende(D2.p)!==w8)F('Abbruch beim Zeichnen: Wände fehlen');await D2.zu();
 const D3=await stoer("{const o=window.CAD.setModel;window.CAD.setModel=m=>{if(m.store&&m.store.walls.length>2)throw new Error('PROBE Öffnen');return o(m)}}");await D3.p.waitForFunction(()=>/liess sich hier aber nicht öffnen/.test(document.querySelector('#bzDecke')?.textContent||''),null,{timeout:40000}).catch(()=>F('nicht lesbarer Stand ohne Meldung'));
 await D3.p.waitForTimeout(4000);if(await D3.p.evaluate(id=>localStorage.getItem('bzcad-bz-'+id),ID)||SRV.posts!==n||akt(ID).version!==v&&lies(akt(ID)).modell.store.walls.length!==w8)F('nicht geöffnet, trotzdem geschrieben');else OK('nicht zu öffnen: nichts geschrieben');await D3.zu()}finally{SRV.aus=false;await D.zu()}}
// Binärteile (Geometerplan) verlustfrei
if(!await a.evaluate(async()=>{const v={P:new Float64Array([1.5,-2,3e9]),EC:new Uint8Array([1,2,3]),T:[{l:1,s:'ä'}],b:new Blob(['x'],{type:'image/png'}),n:null,r:[new Uint8Array([9]).buffer]},w=CAD.bzSpeicher.entpacke(await CAD.bzSpeicher.packe(v));return w.P[2]===3e9&&w.P.constructor===Float64Array&&w.EC[1]===2&&w.T[0].s==='ä'&&w.b.type==='image/png'&&w.b.size===1&&w.n===null&&new Uint8Array(w.r[0])[0]===9}))F('Binärteile kommen verändert zurück');
}catch(e){F('Abbruch '+e.message.split('\n')[0]+' '+(e.stack||'').split('\n').find(z=>/173/.test(z)));await a.screenshot({path:'/tmp/t173-abbruch.png'}).catch(()=>{})}
const errs=[...E,...(B?B.errs:[])].filter(x=>!/Failed to load resource|ERR_INTERNET/.test(x));if(fehler)errs.push(fehler+' Fehler');await A.zu();if(B)await B.zu();console.log('errs',JSON.stringify(errs))})();
