// mod:bzspeicher – die Zeichnung im BAUZENTRO speichern (Christian 22.12.2026: «Speicher in Bauzentro ja»).
// Offen im BAUZENTRO unter /cad?projekt=<id> speichert das CAD von selbst je Projekt (Brücke CAD.bauzentro.stand →
// /api/cad/stand, faag-automate docs/CAD-IM-BAUZENTRO.md), samt Unterlagen (Pläne, Geometerplan, Foto, Masszeichnungen).
// Regeln:
// 1. Zuerst immer im Browser (bzcad-bz-<id>, dazu IndexedDB), dann im BAUZENTRO. Ohne Verbindung geht es im Browser weiter.
// 2. Gespeichert wird nur auf den Stand, auf dem dieses Fenster aufbaut (Version). Ist im BAUZENTRO inzwischen ein anderer,
//    entscheidet die Person, und der andere Stand bleibt unter «Frühere Stände». Nie still überschreiben.
// 3. Was vor dem ersten Speichern im Browser liegt, geht zuerst unverändert ins BAUZENTRO (Art UEBERNAHME, bleibt für immer).
// 4. Nur anschauen ist keine Änderung: Geschoss, Ansicht, Variante wählen speichert nichts.
// Merkzettel je Projekt (bzcad-bz-m-<id>): {h Prüfzahl des Browser-Stands, v Version, fp Inhalt beim letzten Speichern, anl}.
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const BK=id=>'bzcad-bz-'+id,MK=id=>'bzcad-bz-m-'+id;
const lsG=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsS=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const lsD=k=>{try{localStorage.removeItem(k)}catch(e){}};
const jp=s=>{try{return s?JSON.parse(s):null}catch(e){return null}};
const P=()=>window.BZ_SERVER&&window.BZ_SERVER.projekt||null;
// Fehler auf dem Weg zu BAUZENTRO tragen `netz`, damit ein Fehler im CAD selbst nie als «keine Verbindung» erscheint (Projekt 911, 24.12.2026)
const WEGE=new WeakMap();
const api=()=>{const b=C.bauzentro||window.BZ_BRUECKE,s=b&&b.stand;if(!s)return null;
 if(!WEGE.has(s))WEGE.set(s,new Proxy(s,{get:(o,k)=>typeof o[k]!=='function'?o[k]:async(...a)=>{try{return await o[k](...a)}catch(e){if(e&&typeof e==='object'&&!e.status)e.netz=true;throw e}}}));return WEGE.get(s)};
const meins=()=>{const p=P();return!!(p&&p.id&&C.M&&C.M.bzId===p.id)};
const U=()=>window.UNTERLAGE;
// Prüfzahl (53 Bit, schnell): nur zum Vergleichen, keine Sicherheit
function hz(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)+s.length.toString(36)}
const zeit=t=>{const d=new Date(t),z=d.toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===new Date().toDateString()?z:d.toLocaleDateString('de-CH',{day:'2-digit',month:'2-digit'})+' '+z};

/* ================= Zustand ================= */
const S={bereit:false,v:0,fp:null,am:null,anl:{},offen:null/* Unterlagen, die noch geladen werden */,ruhig:true/* nichts gespeichert, seit nichts getan wurde */,schmutz:false,tat:0/* zuletzt hier gezeichnet */,
 laeuft:null,nochmal:false,konf:null,fehler:null/* {art,text} */,lokOk:true,art:null/* Art des nächsten Speicherns */,warte:0};
let EINGABE=0;for(const t of['pointerdown','keydown','drop','paste'])window.addEventListener(t,e=>{if(e.isTrusted&&document.documentElement.classList.contains('bereit'))EINGABE=Date.now()},true);// Klick oder Taste, solange noch die Ladeansicht steht, ist kein Zeichnen

/* ================= Browser: IndexedDB als zweiter Ort ================= */
let dbP=null;
const db=()=>dbP||(dbP=new Promise((q,x)=>{const r=indexedDB.open('bzcad-speicher',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>q(r.result);r.onerror=()=>x(r.error)}));
async function idb(mode,f){const d=await db();return new Promise((q,x)=>{const t=d.transaction('s',mode),r=f(t.objectStore('s'));t.oncomplete=()=>q(r&&r.result);t.onerror=t.onabort=()=>x(t.error)})}
async function fremd(name,store,mode,f){const d=await new Promise((q,x)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(store);r.onsuccess=()=>q(r.result);r.onerror=()=>x(r.error)});
 try{return await new Promise((q,x)=>{const t=d.transaction(store,mode),r=f(t.objectStore(store));t.oncomplete=()=>q(r&&r.result);t.onerror=t.onabort=()=>x(t.error)})}finally{d.close()}}

/* ================= Vergleichen: was zählt als Änderung ================= */
const NUR_SICHT=new Set(['cur','ans','secA','av','pv','curSheet']);
function fpModell(m,alt){const kin=C.KINDS||[];return hz(JSON.stringify(m,function(k,v){return this===m&&(NUR_SICHT.has(k)&&!(alt&&k==='secA')||kin.includes(k))?undefined:v}))}/* alt: Prüfzahl bis 25.12.2026, da zählte der gewählte Schnitt noch mit */
const ulKurz=()=>{const L=U()&&U().UL;if(!L)return'';return JSON.stringify(L,(k,v)=>k[0]==='_'||k==='vis'||k==='fehlt'||k==='daten'?undefined:k==='ents'&&Array.isArray(v)?v.length:k==='src'?undefined:Array.isArray(v)&&!v.length?undefined:v)};
async function fpJetzt(){const m=fpModell(C.M),u=S.offen?'offen':hz(ulKurz());return m+'.'+u+'.'+(await fotoZahl())}
async function fotoZahl(){try{const f=C.fotoab&&C.fotoab.ablage?await C.fotoab.ablage.holen():null;return f?hz(JSON.stringify([f.name,f.blob&&f.blob.size,f.p,f.pins,f.hell,f.vg&&f.vg.size])):'0'}catch(e){return'0'}}
function leer(m){const s=m&&(m.store||m);if(!s)return true;return!(C.KINDS||[]).some(k=>Array.isArray(s[k])&&s[k].length)}

/* ================= Browser-Stand schreiben und lesen ================= */
function merken(h){return lsS(MK(P().id),JSON.stringify({h,v:S.v,fp:S.fp,am:S.am,anl:S.anl,tat:S.tat}))}
let LETZT=null;
function lokal(){if(!S.bereit||!meins())return;const id=P().id,s=C.snap(),h=hz(s);if(h===LETZT)return;LETZT=h;
 let ok=lsS(BK(id),s);if(!ok)lsD(BK(id));/* nie einen alten Stand stehen lassen, der beim nächsten Öffnen für den neuesten gehalten wird */
 merken(h);S.lokOk=ok||S.lokOk;
 idb('readwrite',t=>t.put({s,h,am:Date.now()},'stand:'+id)).then(()=>{S.lokOk=true},()=>{S.lokOk=ok;kopf()})}
// Welcher Stand im Browser gilt? Der, dessen Prüfzahl auf dem Merkzettel steht. Ohne Merkzettel (vor dem 22.12.2026) wie bisher.
function lokalLesen(){const id=P().id,z=jp(lsG(MK(id))),bk=lsG(BK(id)),pr=lsG('bzcad-proto-v4'),pm=jp(pr),proto=pm&&pm.bzId===id?pr:null;
 if(!z){if(proto||bk)idb('readwrite',t=>t.put({proto,bk,am:Date.now()},'rettung:'+id)).catch(()=>{});
  return{s:proto||bk,z:null,neben:proto&&bk&&bk!==proto?bk:null}}
 for(const s of[bk,proto])if(s&&hz(s)===z.h)return{s,z};
 return{s:null,z,suche:true,not:bk||proto}}

/* ================= Start ================= */
// Wird von mod:bzserver beim Start gerufen, bevor irgendetwas gezeichnet wird. true = das Modell wurde gewechselt.
function start(){const p=P();if(!p||!p.id)return false;
 const L=lokalLesen(),srv=window.BZ_SERVER.stand;let neu=false;
 if(L.s){const m=jp(L.s);if(m&&m.levels){if(!(C.M&&C.M.bzId===p.id&&lsG('bzcad-proto-v4')===L.s)){try{C.setModel(m)}catch(e){C.setModel(C.blank());defekt(e);return true}neu=true}}else L.s=null}
 if(!L.s){C.setModel(C.blank());const k=C.pkGet();k.projekt=p.name||'';k.projnr=p.nummer||'';k.adresse='';k.bauherr='';k.parzelle=p.parzelle||'';k.gemeinde='';neu=true}
 C.M.bzId=p.id;C.M.projId='BZ'+p.id;
 if(L.z){S.v=L.z.v||0;S.fp=L.z.fp||null;S.am=L.z.am||null;S.anl=L.z.anl||{};S.tat=L.z.tat||0}
 // Steht im BAUZENTRO etwas, das hier fehlt, zuerst laden, dann zeichnen lassen.
 if(L.suche||(srv&&(!L.s||(S.v&&srv.version>S.v))))decke('Zeichnung wird aus BAUZENTRO geladen …');
 setTimeout(()=>los(L,srv),0);
 return neu}
// Ohne die Zeichnung (weder hier noch aus BAUZENTRO) gibt es kein leeres Blatt, sondern einen neuen Versuch
function los(L,srv){return anfang(L,srv).catch(e=>{console.warn('bzspeicher',e);if(S.defekt)return;if(!S.bereit&&!L.s){spaeter(e,()=>los(L,srv));return}aufdecken();S.bereit=true;stoerung(e)})}
async function anfang(L,srv){const p=P(),a=api();
 if(L.suche){L.suche=false;let r=null;try{r=await idb('readonly',t=>t.get('stand:'+p.id))}catch(e){}
  if(r&&r.h===L.z.h){L.s=r.s;ersetzen(jp(r.s))}
  else if(L.not&&jp(L.not)){L.s=L.not;ersetzen(jp(L.not));S.v=0;S.fp=null}/* unklar, wie alt: wie ein eigener Stand behandeln, nie still speichern */
  else{L.s=null;S.v=0;S.fp=null}}
 if(!a){aufdecken();S.bereit=true;S.fehler={art:'alt'};lokal();kopf();return}
 if(srv===undefined){try{srv=await a.aktuell()}catch(e){if(!L.s&&e.status!==404)throw e;aufdecken();S.bereit=true;S.schmutz=true;stoerung(e);return}}
 await bilderDa();
 if(!srv){// im BAUZENTRO noch nichts
  S.v=0;S.fehler=null;S.warte=0;
  if(L.s&&(!leer(jp(L.s))||anlagenDa())){
   if(L.neben&&jp(L.neben)&&fpModell(jp(L.neben))!==fpModell(jp(L.s)))try{await sichern(L.neben,0,'NEBEN')}catch(e){}
   S.uebernahme=L.s;S.schmutz=true;S.ruhig=false}
  else{S.fp=await fpJetzt();S.ruhig=true}
  S.bereit=true;aufdecken();lokal();kopf();if(S.uebernahme)await senden();return}
 const jetzt=await fpJetzt();
 // Führt das CAD beim Öffnen selbst etwas nach, ist das keine Änderung: es zählt, ob der Browser-Stand dem letzten Speichern entspricht
 if(L.s&&S.fp&&S.fp!==jetzt&&[false,true].some(alt=>[fpModell(jp(L.s),alt),...jetzt.split('.').slice(1)].join('.')===S.fp)){S.fp=jetzt;merken(L.z.h)}
 if(!L.s||(leer(jp(L.s))&&!anlagenDa()&&!S.v)){await laden(srv);return}
 if(srv.version===S.v){const geaendert=S.fp!==jetzt;S.bereit=true;aufdecken();S.ruhig=!geaendert;S.schmutz=geaendert;kopf();if(geaendert)await senden();nachholen();return}
 if(S.v&&srv.version>S.v&&S.fp===jetzt){await laden(srv);return}
 S.bereit=true;aufdecken();await zusammentreffen(srv)}
const anlagenDa=()=>{const L=U()&&U().UL;return!!L&&Object.values(L).some(a=>a.length)};
// Bilder der Unterlagen kommen beim Start aus IndexedDB: kurz warten, damit nichts als «fehlt» gilt
async function bilderDa(){for(let i=0;i<30&&U()&&Object.values(U().UL||{}).flat().some(u=>u.kind==='img'&&u.img&&!u.img.src);i++)await new Promise(q=>setTimeout(q,100))}

function ersetzen(m,still){const sicht=still&&C.zuletzt?C.zuletzt.lesen():null,cur=C.M&&C.M.cur;if(!m||!m.levels)throw new Error('Zeichnung nicht lesbar.');
 try{C.setModel(m)}catch(e){defekt(e);throw e}
 C.M.bzId=P().id;C.M.projId='BZ'+P().id;if(cur&&m.levels.some(l=>l.id===cur))C.M.cur=cur;
 C.sel=null;if(C.hl)C.hl.clear();C.drawPts=[];C.lastSnap=C.snap();try{C.commit()}catch(e){zeichenfehler(e)}C.undoS=[];C.redoS=[];/* Rückgängig führt nie in den ersetzten Stand zurück */
 if(sicht){C.zuletzt.anwenden(sicht);return}/* Neues von jemand anderem: Ansicht und Ausschnitt bleiben */
 try{window.__cad.fitPlan();C.renderPlan();if(C.fit3)C.fit3()}catch(e){}}

// Die Zeichnung ist da und vollständig, nur ein Teil der Ansicht bricht beim Zeichnen ab: sagen, was es ist, und normal weiterspeichern
function zeichenfehler(e){console.warn('bzspeicher: Zeichnen',e);S.zf=String(e&&e.message||e);setTimeout(()=>C.say('Ein Teil der Ansicht liess sich nicht zeichnen ('+esc(S.zf)+'). Die Zeichnung selbst ist vollständig geladen.'),0)}
// Die Zeichnung lässt sich gar nicht öffnen: nichts mehr schreiben, weder hier noch in BAUZENTRO
function defekt(e){console.warn('bzspeicher: Öffnen',e);S.bereit=false;S.defekt=String(e&&e.message||e);
 decke('Die Zeichnung ist noch da, liess sich hier aber nicht öffnen: '+S.defekt+'. Es wird nichts überschrieben.',()=>location.reload(),'Seite neu laden')}
// Noch nichts geladen und BAUZENTRO antwortet nicht: Decke lassen, von selbst wieder versuchen (auch sobald das Netz oder das Fenster zurück ist)
let WIEDER=null,ZW=0;
function spaeter(e,fn){const st=e&&e.status,ab=st===401,netz=ab||e&&e.netz||st>=500||st===429,los=()=>{if(WIEDER!==los)return;WIEDER=null;clearTimeout(ZW);decke('Zeichnung wird aus BAUZENTRO geladen …');fn()};
 clearTimeout(ZW);WIEDER=los;S.fehler=ab?{art:'anmelden'}:netz?{art:'netz'}:{art:'fehler',text:String(e&&e.message||e)};S.warte=Math.min(60e3,(S.warte||2500)*2);if(netz)ZW=setTimeout(los,S.warte);
 decke(ab?'Die Anmeldung in BAUZENTRO ist abgelaufen. Nach dem Anmelden im neuen Fenster geht es hier von selbst weiter.':netz?'BAUZENTRO ist gerade nicht erreichbar. Deine Zeichnung ist nicht weg, sie wird geladen, sobald die Verbindung da ist.':'Die Zeichnung konnte nicht aus BAUZENTRO geladen werden: '+(e&&e.message||e),
  ab?()=>window.open('/anmelden','_blank'):los,ab?'Neu anmelden':'');kopf()}

/* ================= Packen: grosse Teile einzeln, nach Prüfsumme ================= */
const enc=new TextEncoder(),dec=new TextDecoder();
const gz=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const ungz=async b=>new Uint8Array(await new Response((b instanceof Blob?b:new Blob([b])).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const TA={Float64Array,Float32Array,Int32Array,Uint32Array,Uint8Array,Uint16Array,Int16Array};
// beliebiger Wert (auch Typed Arrays, ArrayBuffer, Blob) → Bytes: 4 Bytes Länge, JSON, dann die Binärteile (je auf 8 Bytes ausgerichtet)
async function packe(v){const T=[];const lauf=async x=>{if(x instanceof Blob){T.push(new Uint8Array(await x.arrayBuffer()));return{$b:T.length-1,t:'Blob',m:x.type}}
  if(x instanceof ArrayBuffer){T.push(new Uint8Array(x));return{$b:T.length-1,t:'ArrayBuffer'}}
  if(ArrayBuffer.isView(x)){T.push(new Uint8Array(x.buffer,x.byteOffset,x.byteLength));return{$b:T.length-1,t:x.constructor.name}}
  if(Array.isArray(x)){if(!x.length||typeof x[0]!=='object')return x;const o=[];for(const y of x)o.push(await lauf(y));return o}
  if(x&&typeof x==='object'){const o={};for(const k in x)o[k]=await lauf(x[k]);return o}return x};
 const flach=typeof v==='string'||(Array.isArray(v)&&!v.some(x=>x instanceof Blob));const w=flach?v:await lauf(v);
 const K=enc.encode(JSON.stringify({w,n:T.map(t=>t.length)})),teile=[new Uint8Array(new Uint32Array([K.length]).buffer),K];
 let pos=4+K.length;for(const t of T){const f=(8-pos%8)%8;teile.push(new Uint8Array(f),t);pos+=f+t.length}
 return new Uint8Array(await new Blob(teile).arrayBuffer())}
function entpacke(b){const n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),{w,n:L}=JSON.parse(dec.decode(b.subarray(4,4+n)));let pos=4+n;
 const T=L.map(l=>{pos+=(8-pos%8)%8;const t=b.slice(pos,pos+l);pos+=l;return t});if(!T.length)return w;
 const lauf=x=>{if(Array.isArray(x))return x.map(lauf);if(x&&typeof x==='object'){if(x.$b!==undefined){const t=T[x.$b];return x.t==='Blob'?new Blob([t],{type:x.m}):x.t==='ArrayBuffer'?t.buffer:new TA[x.t](t.buffer)}
   const o={};for(const k in x)o[k]=lauf(x[k]);return o}return x};return lauf(w)}

const PAK=new Map();// Prüfsumme → gepackte Bytes, bis BAUZENTRO sie hat
const GROSS=55*1024*1024;let ZUGROSS=[];
// Teil ablegen; key+sig = unverändert seit dem letzten Mal → nicht nochmals packen
async function teil(key,sig,holen,name){const a=S.anl[key];if(a&&a.s===sig)return{$datei:a.h};
 const v=await holen();if(v==null)return a?{$datei:a.h}:null;/* hier nicht (mehr) da: der Verweis bleibt, nichts geht verloren */
 const b=await gz(await packe(v));if(b.length>GROSS){ZUGROSS.push(name);return a?{$datei:a.h}:null}
 const h=await sha(b);PAK.set(h,b);S.anl[key]={s:sig,h};return{$datei:h}}
async function anlagen(s=C.snap()){if(S.offen)return S.offen;ZUGROSS=[];const A=[],L=U()&&U().UL||{};
 const UL={};let n=0;for(const lv in L){UL[lv]=[];for(const u of L[lv]){n++;const o={};for(const k in u)if(k[0]!=='_')o[k]=u[k];
  if(u.kind==='img'&&u.img)o.img={...u.img,src:await teil('i:'+u.id,String(u.img.src?u.img.src.length+'|'+(u.page||0):(S.anl['i:'+u.id]||{}).s),async()=>u.img.src||await fremd('bzcad-unterlage','img','readonly',t=>t.get(u.id)).catch(()=>null),u.name)};
  if(u.dxf){o.dxf={...u.dxf};if(u.dxf.ents&&u.dxf.ents.length>200)o.dxf.ents=await teil('e:'+u.id,u.dxf.ents.length+'|'+JSON.stringify(u.dxf.bb),async()=>u.dxf.ents,u.name)}
  if(u.g3)o.g3={...u.g3,fehlt:undefined,daten:await teil('g:'+u.id,'1',async()=>await fremd('bzcad-unterlage3','d','readonly',t=>t.get(u.id)).catch(()=>null),u.name)};
  UL[lv].push(o)}}
 if(n)A.push({art:'unterlagen',daten:UL});
 try{const f=C.fotoab&&C.fotoab.ablage?await C.fotoab.ablage.holen():null;if(f){const d=await teil('foto',await fotoZahl(),async()=>f,'Foto');if(d)A.push({art:'foto',daten:d})}}catch(e){}
 const mz=C.M.apparate&&C.M.apparate.msz;if(mz){const d=await teil('msz',mz.datei+'|'+mz.am,async()=>{const o=await fremd('bzcad-sanitas','pdf','readonly',t=>t.get('msz')).catch(()=>null);return o&&o.datei===mz.datei?o:null},mz.datei);if(d)A.push({art:'masszeichnungen',daten:d})}
 // Bibliothek: nur die Objekte, Materialien und Farben, die in dieser Zeichnung vorkommen
 const bi=C.biblio;if(bi&&bi.ablegen){await bi.READY;const L=[];for(const o of bi.LIB)if(s.includes('"'+o.id+'"')){let z=BIBZ.get(o);if(!z)BIBZ.set(o,z=hz(JSON.stringify(o)));const d=await teil('b:'+o.id,z,async()=>o,o.prod||'Bibliothek');if(d)L.push({id:o.id,daten:d})}
  if(L.length)A.push({art:'bibliothek',daten:L})}
 return A}
const BIBZ=new WeakMap();// Bibliotheksobjekt → Prüfzahl
async function paket(s){const A=await anlagen(s);return gz(enc.encode('{"format":"bzcad-stand","version":1,"modell":'+s+',"anlagen":'+JSON.stringify(A)+'}'))}

/* ================= Unterlagen zurückholen ================= */
const holeTeil=async d=>d&&d.$datei?entpacke(await ungz(await api().datei(d.$datei))):null;
async function anlagenSetzen(A,mid,seit){if(!A)return;
 const uls=(A.find(a=>a.art==='unterlagen')||{}).daten||{};
 for(const lv in uls)for(const u of uls[lv]){
  if(u.img&&u.img.src){const h=u.img.src.$datei,v=await holeTeil(u.img.src);u.img.src=v;if(v){S.anl['i:'+u.id]={s:v.length+'|'+(u.page||0),h};await fremd('bzcad-unterlage','img','readwrite',t=>t.put(v,u.id)).catch(()=>{})}}
  if(u.dxf&&u.dxf.ents&&u.dxf.ents.$datei){const h=u.dxf.ents.$datei;u.dxf.ents=await holeTeil(u.dxf.ents)||[];S.anl['e:'+u.id]={s:u.dxf.ents.length+'|'+JSON.stringify(u.dxf.bb),h}}
  if(u.g3&&u.g3.daten){const h=u.g3.daten.$datei,da=await fremd('bzcad-unterlage3','d','readonly',t=>t.getKey(u.id)).catch(()=>null);
   if(!da||(S.anl['g:'+u.id]||{}).h!==h){const v=await holeTeil(u.g3.daten);if(v)await fremd('bzcad-unterlage3','d','readwrite',t=>t.put(v,u.id))}S.anl['g:'+u.id]={s:'1',h};delete u.g3.daten}}
 const f=A.find(a=>a.art==='foto');if(f&&C.fotoab&&C.fotoab.ablage){const v=await holeTeil(f.daten);if(v){await C.fotoab.ablage.setzen(v);S.anl.foto={s:await fotoZahl(),h:f.daten.$datei}}}
 const m=A.find(a=>a.art==='masszeichnungen');if(m){const v=await holeTeil(m.daten),mz=C.M.apparate&&C.M.apparate.msz;if(v){await fremd('bzcad-sanitas','pdf','readwrite',t=>t.put(v,'msz')).catch(()=>{});if(mz)S.anl.msz={s:mz.datei+'|'+mz.am,h:m.daten.$datei}}}
 const bi=A.find(a=>a.art==='bibliothek');if(bi&&C.biblio&&C.biblio.ablegen){await C.biblio.READY;let neu=false;for(const x of bi.daten)if(!C.biblio.LIB.some(o=>o.id===x.id)){const o=await holeTeil(x.daten);if(o){await C.biblio.ablegen(o);neu=true}}if(neu)C.refresh()}
 if(S.lade!==mid)return;/* inzwischen ein anderer Stand geladen */
 if(U()&&U().setzen)U().setzen(uls,seit)}
// Fehlt eine Unterlage in diesem Browser (z. B. von einem anderen Projekt aufgeräumt), aus BAUZENTRO nachholen
async function nachholen(){try{for(const u of Object.values(U()&&U().UL||{}).flat()){const g=S.anl['g:'+u.id],i=S.anl['i:'+u.id];
  if(u.g3&&g&&!await fremd('bzcad-unterlage3','d','readonly',t=>t.getKey(u.id)).catch(()=>1)){const v=await holeTeil({$datei:g.h});if(v){await fremd('bzcad-unterlage3','d','readwrite',t=>t.put(v,u.id));delete u.g3.fehlt;if(U().nachladen)U().nachladen()}}
  if(u.kind==='img'&&u.img&&!u.img.src&&i){const v=await holeTeil({$datei:i.h});if(v){u.img.src=v;U().bild(u)}}}}catch(e){console.warn('bzspeicher nachholen',e)}}

/* ================= Laden ================= */
async function holen(k){const t=JSON.parse(dec.decode(await ungz(await api().holen(k.id))));if(!t||t.format!=='bzcad-stand'||!t.modell||!t.modell.levels)throw new Error('Die Zeichnung aus BAUZENTRO ist nicht lesbar.');return t}
// k = Kopf des Stands. zurueck: früherer Stand, die Version bleibt die aktuelle und wird danach neu gespeichert
async function laden(k,o={}){if(!o.still)decke('Zeichnung wird aus BAUZENTRO geladen …');
 let t;try{t=o.t||await holen(k)}catch(e){// Ohne die Zeichnung aus BAUZENTRO nie auf einem leeren Blatt anfangen lassen
  if(o.still||S.bereit){aufdecken();throw e}
  spaeter(e,()=>laden(k,o).catch(x=>console.warn('bzspeicher',x)));return}
 const mid=S.lade=Math.random(),seit=Date.now();S.offen=t.anlagen||[];EINGABE=0;S.ruhig=true;S.schmutz=false;S.bereit=true;
 ersetzen(t.modell,o.still);if(!o.still&&!o.zurueck&&C.viewMode==='sit'&&!leer(C.M))try{(C.setView||window.__cad.setView)('plan')}catch(e){}
 if(o.zurueck){S.art='ZURUECK';S.schmutz=true;S.ruhig=false}
 if(!o.zurueck){S.v=k.version;S.am=k.am}S.konf=null;S.fehler=null;S.warte=0;S.uebernahme=null;
 aufdecken();kopf();
 for(let i=0;S.offen&&S.lade===mid;i++){try{await anlagenSetzen(JSON.parse(JSON.stringify(S.offen)),mid,seit);if(S.lade===mid)S.offen=null}
  catch(e){console.warn('Unterlagen',e);if(i>4){C.say('Die Unterlagen (Pläne) zu dieser Zeichnung liessen sich noch nicht laden. Sie bleiben in BAUZENTRO; Seite neu laden versucht es nochmals.');break}await new Promise(q=>setTimeout(q,3000*(i+1)))}}
 if(S.lade!==mid)return;
 if(!o.zurueck&&!S.schmutz&&!S.laeuft&&!S.offen)S.fp=await fpJetzt();
 LETZT=null;lokal();kopf()}

/* ================= Speichern ================= */
async function senden1(b,basis,art){const a=api();for(let i=0;i<3;i++){try{return await a.sichern(new Blob([b]),{basis,art})}
  catch(e){if(e.status!==422||!e.fehlt)throw e;for(const h of e.fehlt){let x=PAK.get(h);if(!x){// Verweis ohne Inhalt: neu packen lassen
     for(const k in S.anl)if(S.anl[k].h===h)delete S.anl[k];const f=new Error('neu packen');f.neu=true;throw f}
    await a.dateiSenden(h,new Blob([x]))}}}throw new Error('Unterlagen kamen nicht an.')}
async function sichern(s,basis,art){for(let i=0;;i++)try{const k=C.M.ulKey,b=await paket(s);if(!meins()||C.M.ulKey!==k)throw new Error('Die Zeichnung wurde gewechselt.');/* Unterlagen nie mit einer anderen Zeichnung mischen */return await senden1(b,basis,art)}catch(e){if(e.neu&&i<1)continue;throw e}}
function senden(){if(S.laeuft){S.nochmal=true;return S.laeuft}clearTimeout(ZS);
 return S.laeuft=(async()=>{try{await sendenEinmal()}finally{S.laeuft=null;kopf();if(S.nochmal){S.nochmal=false;plane(300)}}})()}
async function sendenEinmal(){const a=api();if(!a||!S.bereit||!meins()||S.konf)return;if(window.BZ_SERVER.darfSpeichern===false){S.fehler={art:'lesen'};return}
 lokal();const art=S.uebernahme?'UEBERNAHME':S.art||'AUTO';let s=S.uebernahme||C.snap(),fp=await fpJetzt();
 if(S.uebernahme){if(fpModell(jp(s))!==fp.split('.')[0])fp=null}/* hat das CAD beim Öffnen etwas nachgeführt, geht der heutige Stand danach als eigene Version */
 else if(fp===S.fp&&!S.art){S.schmutz=false;S.fehler=null;return}
 if(!S.art&&!S.uebernahme&&S.ruhig&&!EINGABE){S.fp=fp;S.schmutz=false;merken(LETZT||'');return}/* nur vom CAD selbst nachgeführt, niemand hat gezeichnet */
 S.schmutz=false;kopf();
 try{const k=await sichern(s,S.v,art);
  S.v=k.version;S.am=k.am;S.fp=fp;S.fehler=null;S.warte=0;S.ruhig=false;if(S.uebernahme)S.uebernahme=null;if(S.art===art)S.art=null;PAK.clear();
  merken(LETZT||'');if(fp===null)S.nochmal=true;
  if(ZUGROSS.length)C.say('Zu gross für BAUZENTRO (über 55 MB), nur in diesem Browser: '+ZUGROSS.map(esc).join(', ')+'.')}
 catch(e){S.schmutz=true;if(e.status===409){let akt=e.aktuell;if(!akt)akt=await a.aktuell().catch(()=>null);if(akt)return zusammentreffen(akt);S.v=0}
  stoerung(e)}}
function stoerung(e){const st=e&&e.status;S.fehler=st===401?{art:'anmelden'}:st===403?{art:'lesen'}:st===404?{art:'alt'}:st===400||st===413?{art:'nein',text:String(e.message||e)}:st||e&&e.netz?{art:'netz'}:{art:'fehler',text:String(e&&e.message||e)};
 S.warte=Math.min(120e3,(S.warte||5e3)*2);if(S.fehler.art!=='alt'&&S.fehler.art!=='lesen')plane(S.warte);kopf()}
let ZS=0,ZL=0,ERST=0;
function plane(ms){clearTimeout(ZS);ZS=setTimeout(()=>{if(C.drag||(C.drawPts&&C.drawPts.length&&Date.now()-ERST<60e3)){plane(700);return}ERST=0;(window.requestIdleCallback||(f=>setTimeout(f,0)))(()=>senden().catch(e=>console.warn('bzspeicher',e)),{timeout:2000})},ms)}
let LV=-1,LU='';
function geaendert(){if(!S.bereit||!meins())return;const u=ulKurz();if(C.VER===LV&&u===LU)return;LV=C.VER;LU=u;
 clearTimeout(ZL);ZL=setTimeout(lokal,400);if(!api()||S.fehler&&S.fehler.art==='lesen')return;if(S.ruhig&&!EINGABE)return plane(2500);
 S.schmutz=true;S.tat=Date.now();ERST=ERST||Date.now();if(!(S.fehler&&S.fehler.art==='netz'))plane(Date.now()-ERST>20e3?200:2500);kopf()}
H.refresh.push(geaendert);

/* ================= Jemand anders hat gespeichert ================= */
async function zusammentreffen(k){S.fehler=null;lokal();
 // Gleicher Inhalt? Dann ist nichts zu entscheiden.
 let t=null;try{t=await holen(k)}catch(e){if(e&&e.status!==404){stoerung(e);return}}
 if(t&&fpModell(t.modell)===fpModell(C.M)&&JSON.stringify((t.anlagen||[]).map(a=>a.art))===JSON.stringify((await anlagen()).map(a=>a.art))){S.v=k.version;S.am=k.am;S.fp=await fpJetzt();S.schmutz=false;merken(LETZT||'');kopf();return}
 S.konf=k;S.schmutz=true;kopf();wahl()}
const wer=k=>k.ich?'dir (anderes Fenster oder anderer PC)':(k.von||'einer anderen Person');
const inhalt=i=>i?`${i.waende} Wände, ${i.raeume} Räume, ${i.oeffnungen} Fenster/Türen`:'';
function hier(){const s=C.M.store||C.M,n=k=>(s[k]||[]).length;return{waende:n('walls'),raeume:n('rooms'),oeffnungen:n('open')}}
function wahl(){const k=S.konf;if(!k)return;const d=fenster('bzKonf',`<h3>Es gibt zwei Stände dieser Zeichnung</h3>
 <p>In BAUZENTRO liegt ein Stand, der hier noch nicht drin ist. Es wurde nichts überschrieben. Mit welchem willst du weiterzeichnen? Der andere bleibt unter «Datei › Frühere Stände».</p>
 <div class="zwei"><button data-bzs="mein"><b>Stand in diesem Fenster</b>${S.tat?`<span>zuletzt gezeichnet ${zeit(S.tat)}</span>`:''}<span>${inhalt(hier())}</span></button>
 <button data-bzs="ihr"><b>Stand in BAUZENTRO</b><span>von ${esc(wer(k))}, ${zeit(k.am)}</span><span>${inhalt(k.info)}</span></button></div>
 <div class="fuss"><button data-bzs="spaeter">Später entscheiden</button></div>`);
 d.onclick=async e=>{const b=e.target.closest('[data-bzs]');if(!b||d.dataset.zu)return;const w=b.dataset.bzs;if(w==='spaeter'){d.remove();kopf();return}
  d.dataset.zu=1;d.querySelectorAll('button').forEach(x=>x.disabled=true);
  try{if(w==='mein'){S.v=k.version;S.konf=null;S.art='UEBERNAHME';d.remove();await senden();if(!S.fehler&&!S.konf)C.say('Dein Stand gilt jetzt. Der andere von '+zeit(k.am)+' liegt unter Datei › Frühere Stände.')}
   else{await sichern(C.snap(),0,'NEBEN');/* zuerst den eigenen sichern, erst dann ersetzen */
    const akt=await api().aktuell();S.schmutz=false;await laden(akt||k);d.remove();C.say('Stand aus BAUZENTRO geladen. Dein bisheriger liegt unter Datei › Frühere Stände.')}}
  catch(x){d.remove();S.konf=k;S.schmutz=true;kopf();C.say('Das ging nicht: '+esc(x&&x.message||x)+' Es wurde nichts ersetzt.')}}}
// Alle 20 s (und beim Zurückkommen ins Fenster) nachsehen, ob jemand anders gespeichert hat
async function schauen(){if(document.hidden||!S.bereit||!meins()||S.laeuft||S.konf||S.offen||!api()||(S.fehler&&S.fehler.art==='alt'))return;
 geaendert();if(S.schmutz)return;/* das nächste Speichern merkt es selbst */
 let k;const v=S.v;try{k=await api().aktuell()}catch(e){if(e&&e.status===401){S.fehler={art:'anmelden'};kopf()}return}
 if(S.fehler&&S.fehler.art==='anmelden'){S.fehler=null;kopf()}
 if(!k||k.version<=v||S.v!==v||S.laeuft||S.schmutz)return;
 if(await fpJetzt()!==S.fp&&!(S.ruhig&&!EINGABE)){await zusammentreffen(k);return}
 if(C.drag||(C.drawPts&&C.drawPts.length)||Date.now()-EINGABE<3000)return;/* mitten im Zeichnen nichts austauschen */
 try{const t=await holen(k);if(S.schmutz||S.laeuft||S.v!==v||C.drag||(C.drawPts&&C.drawPts.length))return;await laden(k,{still:true,t});C.say('Neuer Stand geladen, gespeichert von '+esc(wer(k))+' um '+zeit(k.am)+'.')}catch(e){}}

/* ================= Frühere Stände ================= */
const ART={UEBERNAHME:'bleibt immer',ZURUECK:'zurückgeholt',NEBEN:'zur Seite gelegt'};
async function fruehere(){if(!api()||!meins())return C.say('Frühere Stände gibt es, wenn das CAD aus einem Projekt in BAUZENTRO geöffnet ist.');
 const d=fenster('bzStaende','<h3>Frühere Stände</h3><p>Wird geladen …</p>');
 let L;try{L=await api().liste()}catch(e){d.querySelector('p').textContent='Nicht erreichbar: '+(e&&e.message||e);return}if(!d.isConnected)return;
 const akt=Math.max(0,...L.map(s=>s.version||0));
 d.firstElementChild.innerHTML=`<h3>Frühere Stände</h3><p>${L.length?'Zurückholen ersetzt nichts endgültig: Der heutige Stand bleibt in dieser Liste.':'Noch nichts gespeichert.'}</p><div class="liste">`+
  L.map(s=>{const a=s.version===akt&&s.version;return`<div class="z"><span><b>${zeit(s.am)}</b> ${esc(s.von||'')}${ART[s.art]?` <i>${ART[s.art]}</i>`:''}<small>${inhalt(s.info)}</small></span>${a?'<em>aktuell</em>':`<button data-bzz="${esc(s.id)}">Zurückholen</button>`}</div>`}).join('')+
  '</div><div class="fuss"><button data-bzs="zu">Schliessen</button></div>';
 d.onclick=async e=>{if(e.target===d||e.target.closest('[data-bzs="zu"]')){d.remove();return}const b=e.target.closest('[data-bzz]');if(!b)return;const s=L.find(x=>x.id===b.dataset.bzz);
  d.querySelectorAll('button').forEach(x=>x.disabled=true);await zurueck(s);d.remove()}}
async function zurueck(s){try{if(S.konf)throw new Error('Zuerst oben zwischen den zwei Ständen wählen.');
  if(S.laeuft)await S.laeuft;await senden();if(S.konf||S.fehler)throw new Error('Der heutige Stand ist noch nicht in BAUZENTRO gespeichert.');
  await laden(s,{zurueck:true});await senden();C.say('Stand von '+zeit(s.am)+' zurückgeholt.'+(S.fehler||S.konf?' Er ist noch nicht in BAUZENTRO gespeichert.':' Der vorherige bleibt unter Datei › Frühere Stände.'))}
 catch(e){C.say('Zurückholen ging nicht: '+esc(e&&e.message||e))}}

/* ================= Anzeige ================= */
document.head.insertAdjacentHTML('beforeend',`<style>.bzsF{position:fixed;inset:0;background:rgba(20,20,20,.45);z-index:9100;display:flex;align-items:center;justify-content:center;font-size:13.5px}
.bzsF>div{background:#fff;color:#222;border-radius:8px;padding:18px 20px;width:min(560px,94vw);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 8px 30px rgba(0,0,0,.3)}.bzsF h3{margin:0 0 6px;font-size:16px}.bzsF p{margin:0 0 12px;line-height:1.45;color:#444}
.bzsF button{font:inherit;border:1px solid #c5ccd6;background:#fff;border-radius:6px;padding:6px 12px;cursor:pointer;color:#222}.bzsF button:hover{border-color:#1f4e79}.bzsF button:disabled{opacity:.5;cursor:default}
.bzsF .zwei{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bzsF .zwei button{text-align:left;padding:12px;display:flex;flex-direction:column;gap:3px}.bzsF .zwei span{color:#555;font-size:12.5px}
.bzsF .fuss{display:flex;justify-content:flex-end;margin-top:12px}.bzsF .liste{overflow:auto;border-top:1px solid #e3e7ec}.bzsF .z{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:7px 2px;border-bottom:1px solid #e3e7ec}
.bzsF .z small{display:block;color:#666}.bzsF .z i{font-style:normal;background:#eef2f7;border-radius:4px;padding:1px 6px;font-size:11.5px;margin-left:4px}.bzsF .z em{font-style:normal;color:#2e7d32;font-weight:600;padding-right:8px}#pjst.klick{cursor:pointer}#pjst.klick:hover{text-decoration:underline}</style>`);
function fenster(id,html){const alt=document.getElementById(id);if(alt)alt.remove();const d=document.createElement('div');d.id=id;d.className='bzsF';d.innerHTML='<div role="dialog" aria-modal="true">'+html+'</div>';document.body.appendChild(d);return d}
function decke(t,nochmals,knopf){const d=fenster('bzDecke',`<p style="margin:0">${esc(t)}</p>${nochmals?'<div class="fuss"><button data-bzs="nochmals">'+esc(knopf||'Nochmals versuchen')+'</button></div>':''}`);if(nochmals)d.querySelector('button').onclick=nochmals}
function aufdecken(){const d=$('#bzDecke');if(d)d.remove()}
// Was oben neben dem Projektnamen steht (mod/oberflaeche.js head()). null = nicht im BAUZENTRO, dann gilt die bisherige Anzeige.
function status(){if(!P())return null;const f=S.fehler,ok=(t,h)=>({t,c:'ok',h}),gelb=(t,h)=>({t,c:'alt',h}),rot=(t,h)=>({t,c:'warn',h});
 if(S.defekt)return rot('nicht geöffnet','Die Zeichnung liess sich nicht öffnen: '+S.defekt+'. Es wird nichts überschrieben.');
 if(!meins())return gelb('nur in diesem Browser, nicht im Projekt gespeichert','Diese Zeichnung gehört nicht zum gewählten Projekt. Oben das Projekt wählen, um dort weiterzuzeichnen.');
 if(!S.bereit)return gelb('wird geladen …','');
 const nurHier=S.lokOk?'nur in diesem Browser':'NICHT gespeichert';
 if(S.konf)return rot('zwei Stände – wählen','In BAUZENTRO liegt ein anderer Stand. Klicken zum Wählen. Deine Änderungen sind bis dahin '+nurHier+(S.lokOk?' gespeichert.':'.'));
 if(f&&f.art==='anmelden')return rot(nurHier+' – neu anmelden','Die Anmeldung in BAUZENTRO ist abgelaufen. Klicken öffnet die Anmeldung in einem neuen Fenster, danach geht es hier von selbst weiter.');
 if(f&&f.art==='lesen')return gelb('nur lesen – wird nicht gespeichert','Dein Zugang in BAUZENTRO darf nur lesen.');
 if(f&&f.art==='nein')return rot(nurHier+' – nicht angenommen',f.text);
 if(f&&f.art==='fehler')return rot(nurHier+' – Fehler beim Speichern','Im CAD ging beim Speichern etwas schief: '+f.text+'. Es wird von selbst nochmals versucht.');
 if(f&&f.art==='netz')return rot(nurHier+' – keine Verbindung','BAUZENTRO ist nicht erreichbar. Weiterzeichnen geht; sobald die Verbindung da ist, wird von selbst gespeichert.');
 if(!api()||f&&f.art==='alt')return gelb(S.lokOk?'nur in diesem Browser gespeichert':nurHier,'Das Speichern in BAUZENTRO kommt mit dem nächsten Aufspielen von BAUZENTRO. Bis dahin liegt die Zeichnung nur in diesem Browser.');
 if(S.laeuft||S.schmutz)return gelb('wird in BAUZENTRO gespeichert …','Im Browser ist die Änderung schon gesichert.');
 if(!S.v)return ok('BAUZENTRO, noch nichts gezeichnet','Sobald du zeichnest, wird von selbst in BAUZENTRO gespeichert.');
 return ok('in BAUZENTRO gespeichert, '+zeit(S.am),'Jede Änderung wird von selbst in BAUZENTRO gespeichert. Klicken zeigt frühere Stände.')}
function kopf(){try{if(C.RB&&C.RB.datei&&C.RB.datei.kopf)C.RB.datei.kopf()}catch(e){}}
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#pjst')||!P()||!meins())return;const f=S.fehler;
 if(S.konf)wahl();else if(f&&f.art==='anmelden')window.open('/anmelden','_blank');else if(f&&(f.art==='netz'||f.art==='fehler')){S.warte=0;senden()}else if(api()&&!(f&&f.art==='alt'))fruehere()});

/* ================= Fenster schliessen, wechseln, wiederkommen ================= */
window.addEventListener('beforeunload',e=>{if(!S.bereit||!meins()||!api()||S.fehler&&['alt','lesen'].includes(S.fehler.art)){if(S.bereit&&meins()&&S.schmutz)lokal();return}
 if(S.schmutz||S.laeuft){lokal();if(!S.konf)senden();if(!S.wechsel){e.preventDefault();e.returnValue=''}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S.schmutz&&!S.konf){lokal();senden()}}else schauen()});
window.addEventListener('focus',()=>{if(WIEDER)WIEDER();else schauen()});window.addEventListener('online',()=>{if(WIEDER){WIEDER();return}if(S.schmutz){S.warte=0;senden()}});
// Vor dem Wechsel in ein anderes Projekt: speichern, höchstens 2 s warten (im Browser ist es auf jeden Fall)
async function vorWechsel(){lokal();if(api()&&S.schmutz&&!S.konf)await Promise.race([senden(),new Promise(q=>setTimeout(q,2000))]).catch(()=>{});S.wechsel=true;setTimeout(()=>{S.wechsel=false},4000)}
// Ctrl+S: sofort speichern und sagen, wie es steht
async function jetzt(){S.warte=0;lokal();await senden();if(S.nochmal||S.schmutz&&!S.fehler&&!S.konf)await senden();const s=status();return s?s.t:''}
H.start.push(()=>{if(P())setInterval(schauen,20000)});
H.commands.push(s=>{if(/^(frühere stände|fruehere staende|versionen|verlauf bauzentro)$/.test(s)){fruehere();return'Frühere Stände …'}});
C.bzSpeicher={start,status,lokal,jetzt,vorWechsel,fruehere,zurueck,schauen,get aktiv(){return!!(P()&&api())},get S(){return S},
 /* nach «Datei öffnen» im Projekt: eigener Stand, der vorherige bleibt auf jeden Fall in der Liste */neuerStand(){S.art='UEBERNAHME';S.ruhig=false;S.schmutz=true;plane(300)},packe,entpacke};
