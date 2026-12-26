// mod:team – Zusammenarbeit, Anbindung, Aufnahme und Sonderformen
//
// 1. Verlauf «wer hat was geändert»: jede Änderung mit Zeit, Person und Kurzbeschreibung (Grundlagen › Verlauf).
//    Früheren Stand ansehen, daraus eine Variante abzweigen. Projekt als Datei (.bzcad) speichern/öffnen,
//    zwei Dateien zusammenführen (Dreiweg-Abgleich je Bauteil-ID, Konflikte markiert, wählen).
//    Live-Abgleich zwischen Browser-Tabs (BroadcastChannel) als Vorstufe für echtes Mehrbenutzer-Arbeiten:
//    es werden nur geänderte Bauteile (per ID) verschickt, wie später über einen Server (Yjs-artig).
// 2. Schnittstelle für andere Programme: window.CAD.api (JSON-Befehle) und mod/mcp-tools.json (MCP-Werkzeuge).
//      CAD.api.tools()                 -> Werkzeugbeschreibungen (gleich wie mcp-tools.json)
//      CAD.api.call(name, args)        -> {ok:true, ergebnis} oder {ok:false, fehler}
//      CAD.api.get_model() usw.        -> direkt
//    Eingebettet (iframe): postMessage({typ:'bzcad', id, befehl, args}) -> Antwort {typ:'bzcad-antwort', id, ok, ergebnis|fehler}.
//    Angenommen werden Nachrichten derselben Herkunft und aus localStorage 'bzcad-api-herkunft' (Komma-Liste).
//    Beim Start meldet sich die Seite beim einbettenden Fenster mit {typ:'bzcad-bereit', werkzeuge:[…]}.
//    Ein MCP-Server (BAUZENTRO) bietet die Werkzeuge aus mcp-tools.json 1:1 an und leitet Aufrufe per postMessage
//    oder über einen Browser-Automaten an CAD.api.call weiter. Claude ist im Kern eingebunden (askClaude/TOOLDEFS).
//    GitHub Copilot/Microsoft Copilot: als Option möglich, sobald sie MCP-Werkzeuge nutzen können – dieselbe
//    mcp-tools.json eintragen; im Prototyp nicht eingebaut.
// 3. Punktwolke (.xyz/.txt/.ply ASCII) als 3D-Referenz und Horizontalschnitt im Grundriss, Aufmass-Modus für Tablet.
// 4. Sonderformen: Vorhangfassade (Wandtyp VF), Freiform-Körper, Tragwerk-Anzeige (Schnittstelle), 4D-Bauablauf.
import {packer,auspacken} from './verlaufpack.js';
const C=window.CAD;
const $=s=>document.querySelector(s);
const esc=s=>C.esc(s==null?'':s);
const f2=x=>C.fm(x);
const setView=v=>window.__cad.setView(v);
const VIEWK=['cur','ans','curSheet','pv','av','seq','store'];
const pad=n=>String(n).padStart(2,'0');
const zeit=t=>{const d=new Date(t);return pad(d.getHours())+':'+pad(d.getMinutes())};
const datum=t=>{const d=new Date(t);return pad(d.getDate())+'.'+pad(d.getMonth()+1)+'. '+zeit(t)};
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
let PANEL=null;// eigene Ansicht rechts, wenn nichts gewählt ist: 'verlauf'|'konflikt'|'4d'|'pc'|'api'|'tw'
const showPanel=p=>{PANEL=p;C.sel=null;C.hl.clear();C.refresh(false)};

/* ---------- Wandtyp Vorhangfassade, Freiformen ---------- */
// mod:vorhang – neue Vorhangfassaden (vor der Wand, mit Art/Raster) in mod/vorhang.js; Wandtyp VF bleibt für bestehende Modelle
C.WT.VF={name:'Vorhangfassade Pfosten-Riegel 15',kurz:'VF 15',layers:[['glas',.15]],vf:{ax:1.25,rz:[1.1]}};
const isVF=w=>w&&C.WT[w.type]&&C.WT[w.type].vf;
C.KINDS.push('forms');C.XK.push({k:'forms',pre:'FF',name:'Freiformen'});
C.TOOLS.push(['ff','Freiform','J','<path d="M5 19l2-11 6-4 6 6-3 9z"/><path d="M7 8l9 11" opacity=".4"/>']);
C.toolsUI();

/* ---------- Stil, Menü, Bereiche ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
#tmMenu{position:fixed;top:46px;right:110px;background:#fff;border:1px solid #d5dbe2;border-radius:6px;box-shadow:0 6px 20px rgba(0,0,0,.12);z-index:55;display:none;min-width:240px;padding:4px}#tmMenu.on{display:block}
#tmMenu button{display:block;width:100%;text-align:left;border:0;background:none;padding:6px 10px;font:inherit;font-size:13px;cursor:pointer;border-radius:4px}#tmMenu button:hover{background:var(--akz2)}#tmMenu small{display:block;color:var(--leise);font-size:11px}
#vlDlg{position:fixed;left:50%;top:90px;transform:translateX(-50%);z-index:65;width:min(760px,94vw);background:#fff;border:1px solid #d5dbe2;border-radius:12px;box-shadow:0 10px 40px #0003;padding:12px 16px;display:none;font-size:13px}#vlDlg.on{display:block}
#vlDlg .vlh{display:flex;align-items:center;gap:12px}#vlDlg .vlh b{font-size:16px}#vlDlg .vlh span{flex:1}#vlDlg .vlb{display:grid;grid-template-columns:3fr 2fr;gap:16px}#vlDlg h4{margin:10px 0 4px;font-size:13px}#vlDlg .tmk{background:#f6f9fc;border-color:var(--rand)}#vlDlg .sub{color:var(--leise);font-size:12px}#vlDlg #kiHist{max-height:300px;overflow-y:auto}
#tmVl{max-height:min(60vh,520px);overflow-y:auto;border:1px solid var(--rand);border-radius:6px}
#tmVl .e{display:grid;grid-template-columns:40px 1fr;gap:4px;padding:4px 6px;border-bottom:1px solid #eef1f4;cursor:pointer}#tmVl .e:hover{background:var(--akz2)}#tmVl .e.on{background:#fff4d6}
#tmVl .e b{font-weight:600}#tmVl .e span{color:var(--leise)}
#tmVb{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0}
.tmuser{display:flex;gap:4px;margin:4px 0}.tmuser input{flex:1;border:1px solid var(--rand);border-radius:6px;padding:4px 6px}
.tmk{border:1px solid #f3c7c3;background:#fff6f5;border-radius:6px;padding:6px;margin:4px 0}.tmk .btns{margin-top:4px}
.tmk button.on{background:var(--akzent);color:#fff}
#tmAuf{position:fixed;inset:0;background:#f4f6f8;z-index:60;display:none;flex-direction:column;font-size:18px}#tmAuf.on{display:flex}
#tmAuf header{display:flex;align-items:center;gap:12px;padding:10px 16px;background:#fff;border-bottom:1px solid var(--rand);height:auto}
#tmAuf h2{margin:0;font-size:22px;flex:1}
#tmAuf .body{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px}
#tmAuf .big{min-height:56px;font-size:19px;border-radius:12px;border:1px solid var(--rand);background:#fff;padding:10px 18px;cursor:pointer}
#tmAuf .big.pri{background:var(--akzent);color:#fff;border-color:var(--akzent)}
#tmAuf .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
#tmAuf .wand{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(110px,1fr) 56px 56px minmax(70px,.6fr);gap:8px;align-items:center;background:#fff;border:1px solid var(--rand);border-radius:12px;padding:8px 10px}
#tmAuf input,#tmAuf select{font-size:20px;min-height:52px;border:1px solid var(--rand);border-radius:10px;padding:6px 10px;width:100%}
#tmAuf .ico{width:56px;height:52px;display:flex;align-items:center;justify-content:center;padding:0}#tmAuf svg{width:26px;height:26px;stroke:currentColor;fill:none;stroke-width:1.8;flex:none}
#tmAuf .d{font-size:15px}#tmAuf .d.w{color:var(--rot);font-weight:600}#tmAuf .d.ok{color:var(--ok)}
#tmAuf .msg{font-size:16px;color:var(--leise)}#tmAuf .fotos{display:flex;gap:6px;flex-wrap:wrap}#tmAuf .fotos img{height:64px;border-radius:6px;border:1px solid var(--rand)}
#tmAuf label.big{display:inline-flex;align-items:center}
#tm4bar{display:none;align-items:center;gap:6px;background:#fff;border:1px solid var(--rand);border-radius:9px;padding:2px 8px;font-size:12px}#tm4bar.on{display:flex}
.tm4t{width:100%;border-collapse:collapse}.tm4t td{padding:1px 2px;width:50%}.tm4t input{width:100%;font-size:11px;border:1px solid var(--rand);border-radius:4px;padding:2px}
</style>`);
{const b=document.createElement('button');b.className='ib';b.id='tmProj';b.title='Projekt speichern, öffnen, zusammenführen, Live-Abgleich';b.textContent='Projekt ▾';const ex=$('#exp');ex.parentNode.insertBefore(b,ex);}
document.body.insertAdjacentHTML('beforeend',`<div id="tmMenu">
<button data-tm="save">Projekt speichern<small>Datei .bzcad mit Verlauf und Fotos</small></button>
<button data-tm="open">Projekt öffnen …<small>.bzcad-Datei laden</small></button>
<button data-tm="merge">Zusammenführen …<small>Datei einer anderen Person übernehmen, Konflikte wählen</small></button>
<button data-tm="live">Live-Abgleich (Tabs) <span id="tmLiveSt">aus</span><small>Änderungen sofort an andere offene Tabs</small></button>
<button data-tm="api">Schnittstelle (API, MCP)<small>Anbindung anderer Programme</small></button>
</div>
<input type="file" id="tmFile" accept=".bzcad,.json" style="display:none"><input type="file" id="tmMergeF" accept=".bzcad,.json" style="display:none">
<input type="file" id="tmPcF" accept=".xyz,.txt,.ply,.pts,.csv" style="display:none"><input type="file" id="tmTwF" accept=".json" style="display:none">
<div id="tmAuf"></div>`);
// mod:spalte (Christian 26.12.2026: «Verlauf, das muss eigentlich nicht dort stehen … wenn ich etwas nachschaue»): Fenster über Grundlagen › Verlauf
document.body.insertAdjacentHTML('beforeend','<div id="vlDlg" role="dialog" aria-label="Verlauf"><div class="vlh"><b>Verlauf</b><span id="tmVu"></span><button class="ib" data-vlx title="Schliessen (Esc)">×</button></div><div class="vlb"><div><h4>Änderungen</h4><div id="tmVl"></div></div><div><div id="tmVs"></div><h4>KI-Schritte</h4><div id="kiHist"></div></div></div></div>');
const VLD=$('#vlDlg');
function verlaufAuf(){if(C.grundlagen&&C.grundlagen.offen)C.grundlagen.schliessen();/* der Klick im Register öffnet das Feld Grundlagen */nachtrag();renderVl();VLD.classList.add('on')}
VLD.addEventListener('click',e=>{if(e.target.closest('[data-vlx]')){VLD.classList.remove('on');return}
 const t=e.target.closest('[data-tmv],[data-tme],[data-tma],[data-vlst]');if(!t)return;e.preventDefault();
 if(t.dataset.tme){VSEL=t.dataset.tme;renderVl();return}if('vlst' in t.dataset){VLD.classList.remove('on');C.bzSpeicher.fruehere();return}
 if(t.dataset.tmv==='einst'){VLD.classList.remove('on');if(C.einstellungen)C.einstellungen();return}
 const x=VSEL&&entryById(VSEL);if(t.dataset.tma==='goto')gotoEntry(x);else if(t.dataset.tma==='var')variantFrom(x);VLD.classList.remove('on')});
addEventListener('keydown',e=>{if(e.key==='Escape'&&VLD.classList.contains('on')){e.preventDefault();e.stopImmediatePropagation();VLD.classList.remove('on')}},true);
$('#d3bar').insertAdjacentHTML('beforeend','<button class="ib" id="tm4d" title="Bauablauf: Baufortschritt mit Zeitregler zeigen">4D</button><span id="tm4bar"><input type="range" id="tm4r" min="0" max="1000" value="1000" style="width:170px" aria-label="Bauablauf Datum"><b id="tm4l"></b></span>');
$('#tmProj').onclick=e=>{e.stopPropagation();$('#tmMenu').classList.toggle('on')};
document.addEventListener('click',e=>{if(!e.target.closest('#tmMenu,#tmProj'))$('#tmMenu').classList.remove('on')});
$('#tmMenu').onclick=e=>{const b=e.target.closest('[data-tm]');if(!b)return;$('#tmMenu').classList.remove('on');const a=b.dataset.tm;
 if(a==='save')saveFile();else if(a==='open')$('#tmFile').click();else if(a==='merge')$('#tmMergeF').click();else if(a==='live')setLive(!LIVE);else if(a==='api')showPanel('api')};
const readFile=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsText(f)});
function download(name,text,type='application/json'){return C.dl(name,text,type)}// mod:artif – über dl() (Artifact: ZIP bei nicht erlaubter Endung)

/* ---------- Verlauf ---------- */
let H={entries:[]},lastRec=null,pendingLabel=null,applying=false;
let USER0='';try{USER0=localStorage.getItem('bzcad-user')||''}catch(e){}
// mod:aufr Name für Verlauf/Team = angemeldeter Benutzer (C.benutzer, aus BAUZENTRO; Prototyp: Datei › Einstellungen) – keine eigene Abfrage mehr
const who=()=>{try{const b=C.benutzer;if(b&&b.name)return b.name}catch(e){}return USER0};
// Verlauf je Projekt aus BAUZENTRO, gleiche Teile nur einmal (mod:verlaufpack, 24.12.2026). Vorher gab es einen für alle Projekte zusammen.
const PID=window.BZ_SERVER&&window.BZ_SERVER.projekt&&window.BZ_SERVER.projekt.id||'',HK='bzcad-verlauf'+(PID?'-'+PID:'');
const PK=packer(),packen=L=>{const r=PK.packen(L);return{entries:r.verlauf,teile:r.teile}};
const lesen=k=>{try{const h=JSON.parse(localStorage.getItem(k));return h&&Array.isArray(h.entries)?{...h,entries:auspacken(h.entries,h.teile)}:null}catch(e){return null}};
const vonHier=e=>{try{return!e.snap||JSON.parse(e.snap).bzId===PID}catch(x){return false}};
{const eig=lesen(HK),alt=PID&&!eig?lesen('bzcad-verlauf'):null;H=eig?{entries:eig.entries}:{entries:[]};
 if(alt){/* gemeinsamer Verlauf von früher: nur was zu diesem Projekt gehört; ohne Abbild nur, wenn alle Abbilder von hier sind */
  const st=alt.entries.filter(e=>e.snap);H.entries=st.length&&st.every(vonHier)?alt.entries:st.filter(vonHier);
  try{localStorage.setItem('bzcad-verlauf',JSON.stringify(packen(alt.entries)))}catch(e){}/* bleibt für die anderen Projekte, aber klein */}}
let FOTOS={};try{FOTOS=JSON.parse(localStorage.getItem('bzcad-fotos'))||{}}catch(e){}
const MAXE=40;
function saveH(){while(H.entries.length>MAXE)H.entries.shift();
 for(let n=0;n<50;n++){try{localStorage.setItem(HK,JSON.stringify(packen(H.entries)));return}catch(e){const i=H.entries.findIndex((x,j)=>x.snap&&j<H.entries.length-1);if(i<0)return;delete H.entries[i].snap}}}
const keyOf=e=>e.id+'|'+(e.var||'');
const mapOf=(m,k)=>{const r=new Map();for(const e of (m&&m.store&&m.store[k])||[])r.set(keyOf(e),e);return r};
const KN={walls:['Wand','Wände'],rooms:['Raum','Räume'],dims:['Mass','Masse'],texts:['Text','Texte'],stairs:['Treppe','Treppen'],forms:['Freiform','Freiformen']};
const elName=(k,e,pl)=>{if(k==='open'){const f=e&&e.kind==='fenster';return pl?(f?'Fenster':'Türen'):(f?'Fenster':'Tür')}const n=KN[k]||[k,k];return pl?n[1]:n[0]};
const J=x=>x===undefined?'':JSON.stringify(x);
const strip=x=>{if(!x)return '';const c=JSON.parse(JSON.stringify(x));delete c.hide;return JSON.stringify(c)};
function verb(k,a,b){
 if(J(a.hide)!==J(b.hide)&&strip(a)===strip(b))return 'in Variante ausgeblendet';
 if((a.ab||false)!==(b.ab||false))return b.ab?'auf Abbruch gesetzt':'Abbruch aufgehoben';
 if(k==='walls'){if(J(a.a)!==J(b.a)||J(a.b)!==J(b.b)){const L=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return Math.abs(L(a)-L(b))<.001?'verschoben':'verlängert/gekürzt'}if(a.type!==b.type)return 'Wandtyp geändert'}
 if(k==='open'){if(a.t!==b.t||a.wall!==b.wall)return 'verschoben';if(a.w!==b.w||a.h!==b.h||a.sill!==b.sill)return 'Grösse geändert'}
 if(k==='rooms'){if(a.name!==b.name)return 'umbenannt';if(J(a.poly)!==J(b.poly))return 'Grösse geändert';if(J(a.aufmass)!==J(b.aufmass))return 'aufgemessen';if(J(a.fotos)!==J(b.fotos))return 'Foto angehängt'}
 if(k==='stairs'||k==='forms'||k==='dims'||k==='texts'){if(J(a.a)!==J(b.a)||J(a.p)!==J(b.p)||J(a.poly)!==J(b.poly)||J(a.pts)!==J(b.pts))return 'verschoben'}
 if(a.etappe!==b.etappe)return 'Bauetappe zugeordnet';
 return 'geändert'}
const METAN={sec:'Schnittlinie',roof:'Dach',levels:'Geschosse',kamine:'Kamin',sheets:'Pläne',variants:'Varianten',bauablauf:'Bauablauf',tragwerk:'Tragwerk',pk:'Plankopf'};
function diff(a,b){const items=[],meta=[];
 for(const k of C.KINDS){const A=mapOf(a,k),B=mapOf(b,k);
  for(const [key,e] of B){const o=A.get(key);if(!o)items.push({k,key,op:'neu',el:e});else if(J(o)!==J(e))items.push({k,key,op:'mod',el:e,verb:verb(k,o,e)})}
  for(const [key,o] of A)if(!B.has(key))items.push({k,key,op:'weg',old:o})}
 const keys=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);
 for(const k of keys){if(VIEWK.includes(k)||C.KINDS.includes(k))continue;if(J((a||{})[k])!==J((b||{})[k]))meta.push(k)}
 return {items,meta,text:diffText(items,meta.filter(k=>a&&a[k]!==undefined&&!(k==='sec'&&items.length)))}}
function diffText(items,meta){const parts=[],grp=new Map();
 for(const i of items){const el=i.el||i.old,g=i.k+'|'+(i.k==='open'?el.kind:'')+'|'+i.op+'|'+(i.verb||'');if(!grp.has(g))grp.set(g,[]);grp.get(g).push(i)}
 const ord=['walls','open','rooms','stairs','forms','dims','texts'];
 const gs=[...grp.entries()].sort((x,y)=>ord.indexOf(x[1][0].k)-ord.indexOf(y[1][0].k));
 // Räume, die nur wegen einer Wand mitwandern, nicht einzeln nennen
 const wallMoved=items.some(i=>i.k==='walls');
 for(const [g,l] of gs){const i=l[0],el=i.el||i.old,n=l.length;
  if(wallMoved&&i.k==='rooms'&&i.op==='mod'&&i.verb==='Grösse geändert')continue;
  if(i.k==='open'&&i.op==='mod'&&i.verb==='geändert'&&wallMoved)continue;
  const v=i.op==='neu'?'gesetzt':i.op==='weg'?'gelöscht':i.verb;
  parts.push(n===1?elName(i.k,el)+' '+(el.nr&&i.k==='open'?el.nr:el.name&&i.k==='rooms'?el.name:el.id)+' '+v:n+' '+elName(i.k,el,true)+' '+v)}
 for(const m of meta)parts.push((METAN[m]||'Einstellungen')+' geändert');
 const u=[...new Set(parts)];return u.length>3?u.slice(0,3).join(', ')+' …':u.join(', ')}
// mod:tempo – beim Zeichnen nur vormerken; Vergleich und Speichern des Verlaufs erst, wenn Maus und Tasten ruhen.
// Jeder Schritt bleibt ein eigener Eintrag mit seiner Zeit. Wer den Verlauf liest, bekommt ihn vollständig (nachtrag()).
let RQ=[],RT=0;
function record(){const s=C.lastSnap;if(!s)return;const vor=RQ.length?RQ[RQ.length-1].s:lastRec;if(s===vor&&!pendingLabel)return;
 if(vor===null||pendingLabel||LIVE){nachtrag();recNow(s);return}
 RQ.push({s,t:Date.now(),u:who()||'Unbekannt'});clearTimeout(RT);RT=setTimeout(warte,900)}
function warte(){if(C.drag||!C.tempo.ruhe(800)){RT=setTimeout(warte,400);return}nachtrag()}
function nachtrag(){clearTimeout(RT);if(!RQ.length)return;const L=RQ,lb=pendingLabel;RQ=[];pendingLabel=null;L.forEach((q,i)=>recNow(q.s,q,i<L.length-1));pendingLabel=lb;renderVl()}
addEventListener('pagehide',()=>nachtrag());document.addEventListener('visibilitychange',()=>{if(document.hidden)nachtrag()});
function recNow(s,q,mehr){const prev=lastRec;lastRec=s;
 if(prev===null){if(!H.entries.length||H.entries[H.entries.length-1].snap!==s){H.entries.push({id:rid(),t:Date.now(),user:(who()||'Unbekannt'),desc:H.entries.length?'Stand beim Öffnen':'Projekt geöffnet',snap:s});saveH()}renderVl();return}
 let A,B;try{A=JSON.parse(prev);B=JSON.parse(s)}catch(e){return}
 const d=diff(A,B);const label=pendingLabel;pendingLabel=null;
 if(!d.items.length&&!d.meta.length&&!label){const L=H.entries[H.entries.length-1];if(L){L.snap=s;if(!mehr)saveH()}return}
 const e={id:rid(),t:q?q.t:Date.now(),user:q?q.u:(who()||'Unbekannt'),desc:label||d.text||'geändert',snap:s};H.entries.push(e);if(!mehr)saveH();if(!q)renderVl();
 if(LIVE)liveSend(d,B,e)}
function renderVl(){const u=$('#tmVu'),l=$('#tmVl');if(!u||!l)return;
 const USER=who();u.innerHTML=USER?`<div class="sub" style="font-size:11px;color:var(--leise)" title="Angemeldeter Benutzer aus BAUZENTRO (ohne BAUZENTRO: Grundlagen › Einstellungen)">Du arbeitest als <b>${esc(USER)}</b>${LIVE?' · <b style="color:var(--ok)">Live</b>'+(PEERS.size?' mit '+esc([...PEERS.values()].join(', ')):''):''}</div>`:`<div class="sub" style="font-size:11px;color:var(--leise)">Nicht angemeldet – Name kommt aus BAUZENTRO (ohne BAUZENTRO: <a href="#" data-tmv="einst">Grundlagen › Einstellungen</a>)${LIVE?' · <b style="color:var(--ok)">Live</b>':''}</div>`;
 l.innerHTML=H.entries.slice().reverse().map(e=>`<div class="e${VSEL===e.id?' on':''}" data-tme="${e.id}" title="${esc(datum(e.t))}"><span>${zeit(e.t)}</span><div><b>${esc(e.user)}</b> ${esc(e.desc)}</div></div>`).join('')||'<div class="e"><span></span><div>Noch keine Änderungen.</div></div>';
 const d=$('#tmVs');if(d)d.innerHTML=standHtml()}
let VSEL=null;
function setName(v){v=String(v||'').trim();if(!v)return;USER0=v.slice(0,40);try{localStorage.setItem('bzcad-user',USER0)}catch(e){}renderVl();C.say('Verlauf: Änderungen werden ab jetzt mit «'+USER0+'» vermerkt.')}
function entryById(id){nachtrag();return H.entries.find(e=>e.id===id)}
function gotoEntry(e){if(!e||!e.snap)return C.say('Für diesen Stand ist kein Abbild mehr gespeichert.');
 C.setModel(JSON.parse(e.snap));C.sel=null;pendingLabel='Zurück auf Stand '+zeit(e.t)+' ('+e.desc+')';C.commit();C.say('Stand von '+datum(e.t)+' wiederhergestellt. Ctrl+Z holt den vorherigen Stand zurück.')}
function nextVar(){let n=1;while(C.M.variants.includes('V'+n))n++;return 'V'+n}
function variantFrom(e){if(!e||!e.snap)return C.say('Für diesen Stand ist kein Abbild mehr gespeichert.');
 const old=JSON.parse(e.snap),M=C.M,V=nextVar();let n=0;
 const st2=x=>{const c=JSON.parse(JSON.stringify(x));delete c.hide;delete c.var;return JSON.stringify(c)};
 for(const k of C.KINDS){const st=M.store[k]||(M.store[k]=[]);const oldB=((old.store||{})[k]||[]).filter(x=>!x.var),om=new Map(oldB.map(x=>[x.id,x]));const curB=st.filter(x=>!x.var),cm=new Map(curB.map(x=>[x.id,x]));
  for(const x of curB){const o=om.get(x.id);if(!o||st2(o)!==st2(x)){x.hide=(x.hide||[]).concat(V);n++}}
  for(const o of oldB){const x=cm.get(o.id);if(!x||st2(o)!==st2(x)){const c=JSON.parse(JSON.stringify(o));delete c.hide;c.var=V;st.push(c);n++}}}
 M.variants.push(V);M.av=V;C.buildView();if(C.sel&&!C.findAny(C.sel))C.sel=null;/* im früheren Stand gab es das Gewählte noch nicht */pendingLabel='Variante '+V+' aus Stand '+zeit(e.t)+' abgezweigt';C.commit();
 C.say('Variante '+V+' zeigt den Stand von '+datum(e.t)+' ('+n+' Bauteile anders als die Basis). Die Basis bleibt unverändert; oben bei «Variante» umschalten.')}
function standHtml(){const e=VSEL&&H.entries.find(x=>x.id===VSEL),bz=C.bzSpeicher&&C.bzSpeicher.aktiv?'<p class="sub"><a href="#" data-vlst>Frühere Stände aus BAUZENTRO …</a></p>':'';
 if(!e)return `<p class="sub">Änderung anklicken, um zu diesem Stand zurückzugehen. Gespeichert sind die letzten ${MAXE}.</p>`+bz;const akt=e===H.entries[H.entries.length-1];
 return `<div class="tmk"><b>${esc(datum(e.t))} · ${esc(e.user)}</b><br>${esc(e.desc)}${akt?'<br><i>aktueller Stand</i>':''}
  <div class="btns"><button class="ib" data-tma="goto" ${e.snap&&!akt?'':'disabled'}>Zu diesem Stand zurück</button><button class="ib" data-tma="var" ${e.snap?'':'disabled'}>Als Variante abzweigen</button></div></div>`+bz}

/* ---------- Datei, Zusammenführen ---------- */
function usedFotos(m){const r={};for(const k of C.KINDS)for(const e of ((m.store||{})[k]||[]))for(const f of e.fotos||[])if(FOTOS[f.id])r[f.id]=FOTOS[f.id];return r}
function fileData(){nachtrag();const m=JSON.parse(C.snap()),v=packer().packen(H.entries);return {format:'bzcad',version:1,gespeichert:new Date().toISOString(),von:(who()||'Unbekannt'),model:m,verlauf:v.verlauf,teile:v.teile,fotos:usedFotos(m)}}
function saveFile(){const P=C.pkGet?C.pkGet():{};const nm=((P.projnr||P.projekt||'projekt')+'').replace(/[^\wäöüÄÖÜ.-]+/g,'_')+'_'+new Date().toISOString().slice(0,10)+'.bzcad';
 download(nm,JSON.stringify(fileData()));C.say('Projekt gespeichert: '+nm+' (mit Verlauf und Fotos). Weitergeben und später mit «Zusammenführen» wieder übernehmen.');return nm}
function parseFile(txt){const d=JSON.parse(txt);if(d&&d.format==='bzcad'&&d.model)return d;if(d&&d.levels)return {format:'bzcad',model:d,verlauf:[],von:'?'};throw new Error('Keine BAUZENTRO-CAD-Datei.')}
function openData(d,name){nachtrag();Object.assign(FOTOS,d.fotos||{});saveFotos();H={entries:auspacken(d.verlauf,d.teile).slice(-MAXE)};lastRec=(H.entries.length&&H.entries[H.entries.length-1].snap)||null;
 C.setModel(d.model);C.sel=null;C.hl.clear();CONF=[];pendingLabel='Projekt geöffnet'+(name?' ('+name+')':'');if(lastRec===null)lastRec=C.snap();C.commit();saveH();renderVl();window.__cad.fitPlan();C.say('Projekt geöffnet'+(name?': '+name:'')+'. Verlauf mit '+H.entries.length+' Einträgen übernommen.')}
$('#tmFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{openData(parseFile(await readFile(f)),f.name)}catch(err){C.say('Datei nicht lesbar: '+err.message)}};
$('#tmMergeF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{mergeData(parseFile(await readFile(f)),f.name)}catch(err){C.say('Zusammenführen nicht möglich: '+err.message)}};
let CONF=[];
function findBase(d){nachtrag();const mine=new Map(H.entries.map(e=>[e.id,e]));const th=auspacken(d.verlauf,d.teile);
 for(let i=th.length-1;i>=0;i--){const a=th[i],b=mine.get(a.id);if(!b)continue;const s=b.snap||a.snap;if(s)return {snap:JSON.parse(s),e:b}}return null}
function mergeData(d,name){const mine=JSON.parse(C.snap()),theirs=d.model,B=findBase(d),base=B?B.snap:null,who=d.von||'andere Person';
 CONF=[];let nT=0;const M=C.M;
 const kinds=new Set([...C.KINDS,...Object.keys(theirs.store||{})]);
 for(const k of kinds){const Mm=mapOf(mine,k),Tm=mapOf(theirs,k),Bm=base?mapOf(base,k):new Map();const out=new Map(Mm);
  for(const key of new Set([...Mm.keys(),...Tm.keys(),...Bm.keys()])){const m=Mm.get(key),t=Tm.get(key),b=Bm.get(key);
   if(J(m)===J(t))continue;if(J(m)===J(b)){nT++;if(t)out.set(key,t);else out.delete(key);continue}if(J(t)===J(b))continue;
   CONF.push({k,key,id:(m||t).id,m,t,b,who,w:'m'})}
  M.store[k]=[...out.values()]}
 const keys=new Set([...Object.keys(mine),...Object.keys(theirs)]);
 for(const k of keys){if(VIEWK.includes(k)||C.KINDS.includes(k))continue;const m=mine[k],t=theirs[k],b=base?base[k]:undefined;
  if(J(m)===J(t))continue;if(J(m)===J(b)){nT++;if(t===undefined)delete M[k];else M[k]=JSON.parse(JSON.stringify(t));continue}if(J(t)===J(b))continue;
  CONF.push({meta:k,id:k,m,t,b,who,w:'m'})}
 Object.assign(FOTOS,d.fotos||{});saveFotos();
 C.buildView();C.sel=null;C.hl.clear();pendingLabel='Zusammengeführt mit Datei von '+who+' ('+nT+' übernommen, '+CONF.length+' Konflikte)';C.commit();
 PANEL=CONF.length?'konflikt':null;C.refresh(false);
 C.say('Zusammengeführt mit '+(name||'Datei')+' von '+who+': '+nT+' Änderungen übernommen'+(CONF.length?', '+CONF.length+' Konflikte (rot markiert) – rechts wählen, welche Fassung gilt.':', keine Konflikte.')+(B?'':' (Kein gemeinsamer Stand gefunden: alles, was sich unterscheidet, ist ein Konflikt.)'));
 return {uebernommen:nT,konflikte:CONF.length}}
function confLabel(c){if(c.meta)return METAN[c.meta]||c.meta;const el=c.m||c.t;return elName(c.k,el)+' '+(el.nr||el.name||el.id)}
function confWhat(c,x){if(!x)return c.b?'gelöscht':'—';if(!c.b)return 'neu';if(c.meta)return 'geändert';return verb(c.k,c.b,x)}
function confPanel(){if(!CONF.length)return `<p class="ttl">Zusammenführen</p><p class="sub">Keine offenen Konflikte.</p>`;
 return `<p class="ttl">${CONF.length} Konflikte</p><p class="sub">Dasselbe Bauteil wurde von dir und von ${esc(CONF[0].who)} geändert. Wähle je Bauteil, welche Fassung gilt (im Plan rot markiert).</p>`+
  CONF.map((c,i)=>`<div class="tmk"><b>${esc(confLabel(c))}</b><div class="btns"><button class="ib${c.w==='m'?' on':''}" data-tmc="${i}:m">Meine: ${esc(confWhat(c,c.m))}</button><button class="ib${c.w==='t'?' on':''}" data-tmc="${i}:t">${esc(c.who)}: ${esc(confWhat(c,c.t))}</button></div></div>`).join('')+
  `<div class="btns"><button class="ib" data-tma="call:m">Alle meine</button><button class="ib" data-tma="call:t">Alle von ${esc(CONF[0].who)}</button><button class="ib" data-tma="cok" style="background:var(--akzent);color:#fff">Fertig</button></div>`}
function confChoose(i,w){const c=CONF[i];if(!c||c.w===w)return;c.w=w;const x=w==='t'?c.t:c.m;const M=C.M;
 if(c.meta){if(x===undefined)delete M[c.meta];else M[c.meta]=JSON.parse(JSON.stringify(x))}
 else{const st=M.store[c.k];const j=st.findIndex(e=>keyOf(e)===c.key);if(x){const v=JSON.parse(JSON.stringify(x));if(j>=0)st[j]=v;else st.push(v)}else if(j>=0)st.splice(j,1)}
 C.buildView();pendingLabel='Konflikt '+confLabel(c)+': Fassung '+(w==='t'?c.who:'meine');C.commit()}

/* ---------- Live-Abgleich zwischen Tabs ---------- */
let LIVE=false,BC=null,WAIT=false;const TAB=rid(),PEERS=new Map();
function setLive(on){LIVE=on;$('#tmLiveSt').textContent=on?'ein':'aus';
 if(on){if(typeof BroadcastChannel==='undefined'){LIVE=false;return C.say('Dieser Browser kann keinen Live-Abgleich zwischen Tabs.')}BC=new BroadcastChannel('bzcad-live');BC.onmessage=ev=>liveRecv(ev.data);WAIT=true;BC.postMessage({typ:'hallo',from:TAB,user:(who()||'Unbekannt')});setTimeout(()=>{WAIT=false},1500);C.say('Live-Abgleich ein: Änderungen gehen sofort an andere Tabs mit Live-Abgleich (nur geänderte Bauteile). Mit Server später auch zwischen Computern.')}
 else{if(BC){BC.postMessage({typ:'tschuess',from:TAB});BC.close()}BC=null;PEERS.clear();C.say('Live-Abgleich aus.')}
 renderVl()}
function liveSend(d,B,e){if(!BC)return;const ops=d.items.map(i=>({k:i.k,key:i.key,el:i.op==='weg'?null:i.el}));const meta=d.meta.map(k=>B[k]===undefined?{k,del:1}:{k,v:B[k]});
 BC.postMessage({typ:'ops',from:TAB,user:(who()||'Unbekannt'),desc:e.desc,ops,meta})}
function liveRecv(m){if(!m||m.from===TAB)return;nachtrag();
 if(m.typ==='hallo'){PEERS.set(m.from,m.user);BC.postMessage({typ:'stand',from:TAB,to:m.from,user:(who()||'Unbekannt'),snap:C.snap()});renderVl();C.say(m.user+' arbeitet jetzt live mit.');return}
 if(m.typ==='tschuess'){PEERS.delete(m.from);renderVl();return}
 if(m.typ==='stand'){PEERS.set(m.from,m.user);if(m.to===TAB&&WAIT){WAIT=false;C.undoS.push(C.lastSnap);C.setModel(JSON.parse(m.snap));C.sel=null;C.lastSnap=C.snap();pendingLabel='Live-Stand von '+m.user+' übernommen';H.entries.push({id:rid(),t:Date.now(),user:m.user,desc:pendingLabel,snap:C.lastSnap});pendingLabel=null;lastRec=C.lastSnap;saveH();C.save();C.refresh(true)}renderVl();return}
 if(m.typ==='ops'){PEERS.set(m.from,m.user);const M=C.M;
  for(const o of m.ops){const st=M.store[o.k]||(M.store[o.k]=[]);const i=st.findIndex(e=>keyOf(e)===o.key);if(o.el){if(i>=0)st[i]=o.el;else st.push(o.el)}else if(i>=0)st.splice(i,1)}
  for(const x of m.meta||[]){if(x.del)delete M[x.k];else M[x.k]=x.v}
  C.buildView();if(C.sel&&!C.findAny(C.sel))C.sel=null;C.undoS.push(C.lastSnap);C.redoS=[];C.lastSnap=C.snap();lastRec=C.lastSnap;
  H.entries.push({id:rid(),t:Date.now(),user:m.user,desc:m.desc+' (live)',snap:lastRec});saveH();C.save();C.refresh(true);renderVl()}}

/* ---------- IFC (einfach, IFC4) ---------- */
function ifcText(){if(typeof C.ifcText==='function')return C.ifcText();// liefert das Team «austausch» einen besseren Export, wird dieser genommen
 C.joints();const L=[];let n=0;const E=s=>{n++;L.push('#'+n+'='+s+';');return '#'+n};
 const G=()=>{const ch='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';let s=ch[Math.floor(Math.random()*4)];for(let i=1;i<22;i++)s+=ch[Math.floor(Math.random()*64)];return "'"+s+"'"};
 const S=s=>"'"+String(s).replace(/\\/g,'\\\\').replace(/'/g,"''").replace(/[^\x20-\x7e]/g,c=>'\\X2\\'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')+'\\X0\\')+"'";
 const F=x=>{let s=(+x).toFixed(4);s=s.replace(/0+$/,'');return s.endsWith('.')?s:(s.includes('.')?s:s+'.')};
 const P3=(x,y,z)=>E(`IFCCARTESIANPOINT((${F(x)},${F(y)},${F(z)}))`),P2=(x,y)=>E(`IFCCARTESIANPOINT((${F(x)},${F(y)}))`),D3=(x,y,z)=>E(`IFCDIRECTION((${F(x)},${F(y)},${F(z)}))`);
 const zd=D3(0,0,1),wcs=E(`IFCAXIS2PLACEMENT3D(${P3(0,0,0)},$,$)`);
 const ctx=E(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,${wcs},$)`),body=E(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
 const ua=E(`IFCUNITASSIGNMENT((${E('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)')},${E('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)')},${E('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)')},${E('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)')}))`);
 const pk=C.pkGet?C.pkGet():{};const proj=E(`IFCPROJECT(${G()},$,${S(pk.projekt||'BAUZENTRO CAD Projekt')},$,$,$,$,(${ctx}),${ua})`);
 const LP=(rel,x,y,z,dx,dy)=>E(`IFCLOCALPLACEMENT(${rel||'$'},${E(`IFCAXIS2PLACEMENT3D(${P3(x,y,z)},${dx==null?'$':zd},${dx==null?'$':D3(dx,dy,0)})`)})`);
 const sitePl=LP(null,0,0,0),site=E(`IFCSITE(${G()},$,${S('Grundstück')},$,$,${sitePl},$,$,.ELEMENT.,$,$,$,$,$)`);
 const bPl=LP(sitePl,0,0,0),bld=E(`IFCBUILDING(${G()},$,${S('Gebäude')},$,$,${bPl},$,$,.ELEMENT.,$,$,$)`);
 E(`IFCRELAGGREGATES(${G()},$,$,$,${proj},(${site}))`);E(`IFCRELAGGREGATES(${G()},$,$,$,${site},(${bld}))`);
 const shape=(solid)=>E(`IFCPRODUCTDEFINITIONSHAPE($,$,(${E(`IFCSHAPEREPRESENTATION(${body},'Body','SweptSolid',(${solid}))`)}))`);
 const extr=(prof,h)=>E(`IFCEXTRUDEDAREASOLID(${prof},${E(`IFCAXIS2PLACEMENT3D(${P3(0,0,0)},$,$)`)},${zd},${F(h)})`);
 const poly=pts=>E(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${E(`IFCPOLYLINE((${pts.concat([pts[0]]).map(p=>P2(p[0],p[1])).join(',')}))`)})`);
 const sts=[];let nW=0,nR=0,nF=0;
 for(const lv of C.M.levels){const sPl=LP(bPl,0,0,lv.z),st=E(`IFCBUILDINGSTOREY(${G()},$,${S(lv.name)},$,$,${sPl},$,$,.ELEMENT.,${F(lv.z)})`);sts.push(st);const els=[],sp=[];
  for(const w of C.M.walls.filter(w=>w.lv===lv.id)){const I=C.infC.get(w.id)||C.info(w);const pl=LP(sPl,w.a[0],w.a[1],0,I.u[0],I.u[1]);
   const prof=E(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${E(`IFCAXIS2PLACEMENT2D(${P2(I.L/2,(I.d[0]+I.d[I.d.length-1])/2)},$)`)},${F(I.L)},${F(I.T)})`);
   els.push(E(`${isVF(w)?'IFCCURTAINWALL':'IFCWALL'}(${G()},$,${S(C.WT[w.type].name)},$,$,${pl},${shape(extr(prof,C.wandTief(w)?w.h:lv.h))},${S(w.id)},${isVF(w)?'.NOTDEFINED.':'.STANDARD.'})`));nW++}
  for(const f of (C.M.forms||[]).filter(x=>x.lv===lv.id&&x.poly&&x.poly.length>2)){els.push(E(`IFCBUILDINGELEMENTPROXY(${G()},$,${S(f.name||'Freiform')},$,$,${LP(sPl,0,0,f.z0||0)},${shape(extr(poly(f.poly),f.h||1))},${S(f.id)},.NOTDEFINED.)`));nF++}
  for(const r of C.M.rooms.filter(r=>r.lv===lv.id)){sp.push(E(`IFCSPACE(${G()},$,${S(r.name||r.id)},$,$,${LP(sPl,0,0,0)},${shape(extr(poly(r.poly),lv.h))},${S(r.nutz||'')},.ELEMENT.,.SPACE.,$)`));nR++}
  if(els.length)E(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${G()},$,$,$,(${els.join(',')}),${st})`);if(sp.length)E(`IFCRELAGGREGATES(${G()},$,$,$,${st},(${sp.join(',')}))`)}
 if(sts.length)E(`IFCRELAGGREGATES(${G()},$,$,$,${bld},(${sts.join(',')}))`);
 const now=new Date().toISOString().slice(0,19);
 const txt=`ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');\nFILE_NAME('modell.ifc','${now}',(${S(who()||'')}),(''),'BAUZENTRO CAD','BAUZENTRO | CAD','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n${L.join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
 ifcText.last={waende:nW,raeume:nR,freiformen:nF};return txt}

/* ---------- Schnittstelle window.CAD.api ---------- */
const S_=(p,req=[])=>({type:'object',properties:p,required:req});
const lvIn=a=>a&&a.geschoss&&C.lvOf(a.geschoss)?a.geschoss:C.M.cur;
const elOut=(k,e)=>{const o={id:e.id,art:k==='open'?e.kind:{walls:'wand',rooms:'raum',stairs:'treppe',dims:'mass',texts:'text',forms:'freiform'}[k]||k};
 const w=k==='open'?C.M.walls.find(x=>x.id===e.wall):null;o.geschoss=e.lv||(w&&w.lv)||null;
 if(k==='walls'){o.wandtyp=e.type;o.a=e.a;o.b=e.b;o.laenge_m=+Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]).toFixed(3)}
 if(k==='rooms'){o.name=e.name;o.nutzung=e.nutz;o.flaeche_m2=+Math.abs(C.polyArea(e.poly)).toFixed(2);o.polygon=e.poly}
 if(k==='open'){o.wand=e.wall;o.breite_cm=C.cm(e.w);o.hoehe_cm=C.cm(e.h);o.bruestung_cm=C.cm(e.sill||0);o.nr=e.nr||null}
 if(k==='forms'){o.name=e.name;o.polygon=e.poly;o.hoehe_m=e.h}
 if(e.ph)o.phase=e.ab?'abbruch':e.ph==='b'?'bestand':'neu';if(e.etappe)o.bauetappe=e.etappe;return o};
const API=[
 {name:'get_model',description:'Gibt das Modell als Übersicht zurück: Geschosse, Anzahl Bauteile je Art, Phase, Variante, Dach. Koordinaten in Metern, Norden = +y.',inputSchema:S_({}),run(){const M=C.M;return {geschosse:M.levels.map(l=>({id:l.id,name:l.name,kote_m:l.z,hoehe_m:l.h})),anzahl:Object.fromEntries(C.KINDS.map(k=>[k,(M[k]||[]).length])),phase:M.pv,variante:M.av,varianten:M.variants,dach:M.roof&&{form:M.roof.typ,neigung:M.roof.neig},wandtypen:Object.fromEntries(Object.entries(C.WT).map(([k,t])=>[k,t.name]))}}},
 {name:'list_elements',description:'Listet Bauteile der sichtbaren Phase/Variante. art: wand, raum, fenster, tuer, treppe, freiform, mass, text (leer = alle); geschoss optional (z.B. EG).',inputSchema:S_({art:{type:'string',enum:['wand','raum','fenster','tuer','treppe','freiform','mass','text']},geschoss:{type:'string'}}),
  run(a={}){const out=[];for(const k of C.KINDS)for(const e of C.M[k]||[]){const o=elOut(k,e);if(a.art&&o.art!==a.art)continue;if(a.geschoss&&o.geschoss!==a.geschoss)continue;out.push(o)}return out}},
 {name:'add_wall',description:'Zeichnet eine gerade Wand von (x1,y1) nach (x2,y2) in Metern (Wandachse). wandtyp z.B. AW36, IW15, VF (Vorhangfassade).',inputSchema:S_({geschoss:{type:'string'},x1:{type:'number'},y1:{type:'number'},x2:{type:'number'},y2:{type:'number'},wandtyp:{type:'string'}},['x1','y1','x2','y2']),
  run(a){const t=a.wandtyp&&C.WT[a.wandtyp]?a.wandtyp:'IW15',lv=lvIn(a);const w=C.addWall(lv,[a.x1,a.y1],[a.x2,a.y2],t);if(!w)throw new Error('Wand zu kurz');C.commit();return {id:w.id}}},
 {name:'add_room',description:'Legt einen rechteckigen Raum an (Nettomass in Metern, x0/y0 = linke untere Ecke innen). Wände rundherum entstehen automatisch.',inputSchema:S_({geschoss:{type:'string'},name:{type:'string'},nutzung:{type:'string',enum:Object.keys(C.NUTZ)},x0:{type:'number'},y0:{type:'number'},breite:{type:'number'},tiefe:{type:'number'},wandtyp:{type:'string'}},['x0','y0','breite','tiefe']),
  run(a){const lv=lvIn(a);const r=C.addRoom(lv,[[a.x0,a.y0],[a.x0+a.breite,a.y0],[a.x0+a.breite,a.y0+a.tiefe],[a.x0,a.y0+a.tiefe]],a.name,a.nutzung,a.wandtyp&&C.WT[a.wandtyp]?a.wandtyp:'IW15');if(!r)throw new Error('Raum zu klein');C.commit();return {id:r.id}}},
 {name:'add_opening',description:'Setzt ein Fenster oder eine Tür in eine Wand. position_m = Mitte ab Wandanfang (leer = Wandmitte). Masse in cm.',inputSchema:S_({art:{type:'string',enum:['fenster','tuer']},wand_id:{type:'string'},position_m:{type:'number'},breite_cm:{type:'number'},hoehe_cm:{type:'number'},bruestung_cm:{type:'number'}},['art','wand_id','breite_cm','hoehe_cm']),
  run(a){C.joints();const w=C.M.walls.find(x=>x.id===a.wand_id);if(!w)throw new Error('Wand unbekannt');const t=a.position_m!=null?a.position_m:C.info(w).L/2;
   const r=C.placeOpening(w,a.art,'frei',t,{w:a.breite_cm/100,h:a.hoehe_cm/100,sill:a.art==='fenster'?(a.bruestung_cm??90)/100:0});if(r.err)throw new Error(r.err);C.commit();return {id:r.o.id}}},
 {name:'set_property',description:'Ändert eine Eigenschaft eines Bauteils per id. eigenschaft: name, nutzung, wandtyp, breite_cm, hoehe_cm, bruestung_cm, material, phase (neu|bestand|abbruch), bauetappe.',inputSchema:S_({id:{type:'string'},eigenschaft:{type:'string',enum:['name','nutzung','wandtyp','breite_cm','hoehe_cm','bruestung_cm','material','phase','bauetappe']},wert:{type:['string','number']}},['id','eigenschaft','wert']),
  run(a){const e=C.findAny(a.id);if(!e)throw new Error('Bauteil unbekannt');const v=a.wert;
   switch(a.eigenschaft){case 'name':e.name=String(v);break;case 'nutzung':if(!C.NUTZ[v])throw new Error('Nutzung unbekannt');e.nutz=v;break;case 'wandtyp':if(!C.WT[v])throw new Error('Wandtyp unbekannt');e.type=v;break;
    case 'breite_cm':e.w=+v/100;break;case 'hoehe_cm':e.h=+v/100;break;case 'bruestung_cm':e.sill=+v/100;break;case 'material':e.mat=String(v);break;
    case 'phase':e.ph=v==='neu'?'n':'b';e.ab=v==='abbruch'||undefined;break;case 'bauetappe':e.etappe=String(v);break}
   C.commit();return {id:e.id}}},
 {name:'delete_elements',description:'Löscht Bauteile per id (eine Wand löscht ihre Öffnungen mit).',inputSchema:S_({ids:{type:'array',items:{type:'string'}}},['ids']),run(a){let n=0;a.ids.forEach(id=>{if(C.del(id))n++});C.sel=null;C.commit();return {geloescht:n}}},
 {name:'select_elements',description:'Hebt Bauteile im Plan und im 3D hervor.',inputSchema:S_({ids:{type:'array',items:{type:'string'}}},['ids']),run(a){C.sel=null;C.hl=new Set(a.ids);C.refresh();return {markiert:a.ids.length}}},
 {name:'export_ifc',description:'Exportiert das Modell als IFC4 (Wände, Vorhangfassaden, Räume, Freiformen, Geschosse). Gibt den Dateiinhalt zurück; herunterladen=true speichert die Datei.',inputSchema:S_({herunterladen:{type:'boolean'}}),run(a={}){const t=ifcText();if(a.herunterladen)download('modell.ifc',t,'application/x-step');return {dateiname:'modell.ifc',inhalt:t,anzahl:ifcText.last||null}}},
 {name:'export_dxf',description:'Exportiert alle Geschosse als DXF (Layer je Material, Meter). Gibt den Dateiinhalt zurück.',inputSchema:S_({}),run(){return {dateiname:'modell.dxf',inhalt:C.dxfText()}}},
 {name:'get_history',description:'Gibt den Änderungsverlauf zurück (Zeit, Person, Beschreibung), neuester zuletzt.',inputSchema:S_({anzahl:{type:'number'}}),run(a={}){nachtrag();return H.entries.slice(-(a.anzahl||40)).map(e=>({id:e.id,zeit:new Date(e.t).toISOString(),person:e.user,beschreibung:e.desc}))}},
 {name:'set_structure',description:'Zeigt ein Tragwerk (z.B. aus dem IFC des Ingenieurs) als Überlagerung im Grundriss und 3D. elemente: [{typ:stuetze|traeger|platte, a:[x,y,z], b:[x,y,z], breite_m, hoehe_m, polygon, dicke_m}].',inputSchema:S_({elemente:{type:'array',items:{type:'object'}},quelle:{type:'string'}},['elemente']),run(a){return C.tragwerk.laden(a.elemente,a.quelle)}}
];
C.api={version:1,
 tools:()=>API.map(t=>({name:t.name,description:t.description,inputSchema:t.inputSchema})),
 call(name,args){const t=API.find(x=>x.name===name);if(!t)return {ok:false,fehler:'Unbekannter Befehl: '+name};try{return {ok:true,ergebnis:t.run(args||{})}}catch(e){return {ok:false,fehler:e.message||String(e)}}},
 ifcText};
API.forEach(t=>{C.api[t.name]=a=>t.run(a||{})});
const herkunft=()=>{let l=[location.origin];try{l=l.concat((localStorage.getItem('bzcad-api-herkunft')||'').split(',').map(s=>s.trim()).filter(Boolean))}catch(e){}return l};
window.addEventListener('message',e=>{const d=e.data;if(!d||d.typ!=='bzcad')return;if(!herkunft().includes(e.origin)&&!(e.origin==='null'&&location.origin==='null'))return;
 const r=C.api.call(d.befehl,d.args);const ans={typ:'bzcad-antwort',id:d.id,...r};try{(e.source||window.parent).postMessage(ans,e.origin==='null'?'*':e.origin)}catch(err){}});
function apiPanel(){return `<p class="ttl">Schnittstelle für andere Programme</p><p class="sub">Andere Programme (BAUZENTRO, ein MCP-Server, Skripte) steuern das Modell über <b>window.CAD.api</b> oder eingebettet per postMessage. Die Werkzeuge stehen in <b>mod/mcp-tools.json</b> im MCP-Format.</p>
 <div class="kz">${API.map(t=>`<span style="font-family:monospace">${t.name}</span><b style="font-weight:400">${esc(t.description.split('.')[0])}</b>`).join('')}</div>
 <p class="sub">Claude ist eingebaut (Befehlszeile unten). Copilot o.ä. lässt sich später über dieselbe MCP-Beschreibung anbinden.</p><div class="btns"><button class="ib" data-tma="ifc">IFC herunterladen</button><button class="ib" data-tma="mcp">Werkzeuge (JSON)</button></div>`}

/* ---------- Punktwolke ---------- */
let PC=null;const MAXP=250000;
function parsePC(text,name){let lines,ix=0,iy=1,iz=2,ir=-1,ig=-1,ib=-1,cnt=null;
 if(/^ply/.test(text)){const he=text.indexOf('end_header');if(he<0)throw new Error('PLY ohne Kopf');const head=text.slice(0,he);if(!/format\s+ascii/.test(head))throw new Error('Nur PLY im Textformat (ASCII) – binäre PLY bitte als ASCII exportieren.');
  const hl=head.split(/\r?\n/);let inV=false,props=[];for(const l of hl){const t=l.trim().split(/\s+/);if(t[0]==='element'){inV=t[1]==='vertex';if(inV)cnt=+t[2]}else if(t[0]==='property'&&inV)props.push(t[t.length-1])}
  ix=props.indexOf('x');iy=props.indexOf('y');iz=props.indexOf('z');ir=props.indexOf('red');ig=props.indexOf('green');ib=props.indexOf('blue');lines=text.slice(he+10).split(/\r?\n/).filter(l=>l.trim()).slice(0,cnt)}
 else lines=text.split(/\r?\n/);
 const N=lines.length,step=Math.max(1,Math.ceil(N/MAXP));const xyz=[],rgb=[];let col=ir>=0;
 for(let i=0;i<N;i+=step){const t=lines[i].trim().split(/[\s,;]+/);if(t.length<3)continue;const x=+t[ix],y=+t[iy],z=+t[iz];if(!isFinite(x)||!isFinite(y)||!isFinite(z))continue;xyz.push(x,y,z);
  if(ir<0&&cnt===null&&t.length>=6&&i===0)col=true;if(col){const r=+t[ir>=0?ir:3],g=+t[ig>=0?ig:4],b=+t[ib>=0?ib:5];rgb.push(r,g,b)}}
 const n=xyz.length/3;if(!n)throw new Error('Keine Punkte gefunden (erwartet: x y z je Zeile).');
 let mx=1e18,my=1e18,mz=1e18;for(let i=0;i<n;i++){mx=Math.min(mx,xyz[3*i]);my=Math.min(my,xyz[3*i+1]);mz=Math.min(mz,xyz[3*i+2])}
 const off=[Math.abs(mx)>1e4?Math.floor(mx):0,Math.abs(my)>1e4?Math.floor(my):0,mz>50?Math.floor(mz*100)/100:0];
 const P=new Float32Array(n*3);for(let i=0;i<n;i++){P[3*i]=xyz[3*i]-off[0];P[3*i+1]=xyz[3*i+1]-off[1];P[3*i+2]=xyz[3*i+2]-off[2]}
 let R=null;if(col&&rgb.length===n*3){const mxc=Math.max(...rgb.slice(0,3000));R=new Uint8Array(n*3);for(let i=0;i<n*3;i++)R[i]=mxc<=1?rgb[i]*255:rgb[i]}
 return {name,n,total:N,step,xyz:P,rgb:R,off,dx:0,dy:0,dz:0,band:[1.0,1.3],show3:true,showPlan:true}}
async function loadPC(file){try{C.say('Punktwolke wird gelesen …');const t=await readFile(file);PC=parsePC(t,file.name);
 C.say('Punktwolke '+file.name+': '+PC.n.toLocaleString('de-CH')+' Punkte'+(PC.step>1?' (jeder '+PC.step+'. von '+PC.total.toLocaleString('de-CH')+')':'')+(PC.off[0]||PC.off[1]?', Landeskoordinaten auf den Nullpunkt verschoben':'')+'. Im Grundriss erscheint der Horizontalschnitt zum Nachzeichnen, im 3D die ganze Wolke.');
 showPanel('pc');C.refresh(true)}catch(err){C.say('Punktwolke nicht lesbar: '+err.message)}}
$('#tmPcF').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadPC(f)};
function pcPlan(lv){if(!PC||!PC.showPlan)return '';const L=C.lvOf(lv),z0=L.z+PC.band[0]-PC.dz,z1=L.z+PC.band[1]-PC.dz,P=PC.xyz,s=Math.max(1.2,Math.min(3,C.pv.s*.012));
 let d='',k=0;const lim=40000;const pts=[];for(let i=0;i<PC.n;i++){const z=P[3*i+2];if(z>=z0&&z<=z1)pts.push(i)}const st=Math.max(1,Math.ceil(pts.length/lim));
 for(let j=0;j<pts.length;j+=st){const i=pts[j];const q=C.W2S([P[3*i]+PC.dx,P[3*i+1]+PC.dy]);d+=`M${q[0].toFixed(1)} ${q[1].toFixed(1)}h${s.toFixed(1)}v${s.toFixed(1)}h-${s.toFixed(1)}z`;k++}
 PC.inBand=pts.length;return `<path data-pc="1" d="${d}" fill="#7a3fb5" fill-opacity=".55" pointer-events="none"/>`}
function pcPanel(){if(!PC)return `<p class="ttl">Punktwolke</p><p class="sub">Noch keine geladen.</p><div class="btns"><button class="ib" data-tma="pcload">Punktwolke laden …</button></div>`;
 return `<p class="ttl">Punktwolke</p><p class="sub">${esc(PC.name)} · ${PC.n.toLocaleString('de-CH')} Punkte${PC.step>1?' (unterabgetastet, jeder '+PC.step+'.)':''}${PC.off[0]||PC.off[1]||PC.off[2]?'<br>Verschoben um '+PC.off.map(v=>v.toFixed(2)).join(' / ')+' m':''}</p>
 <div class="row"><label>Schnitt ab Boden</label><input type="number" step="5" data-tp="b0" value="${C.cm(PC.band[0])}"></div><div class="row"><label>bis</label><input type="number" step="5" data-tp="b1" value="${C.cm(PC.band[1])}"></div>
 <p class="sub">Punkte in diesem Höhenband (cm über dem gewählten Geschoss) erscheinen violett im Grundriss: mit Wand- und Raumwerkzeug nachzeichnen.${PC.inBand!=null?' Zurzeit '+PC.inBand.toLocaleString('de-CH')+' Punkte im Band.':''}</p>
 <div class="row"><label>Verschieben x</label><input type="number" step="1" data-tp="dx" value="${C.cm(PC.dx)}"></div><div class="row"><label>Verschieben y</label><input type="number" step="1" data-tp="dy" value="${C.cm(PC.dy)}"></div><div class="row"><label>Verschieben z</label><input type="number" step="1" data-tp="dz" value="${C.cm(PC.dz)}"></div>
 <div class="row"><label>Im Grundriss</label><input type="checkbox" data-tp="showPlan" ${PC.showPlan?'checked':''}></div><div class="row"><label>Im 3D</label><input type="checkbox" data-tp="show3" ${PC.show3?'checked':''}></div>
 <div class="btns"><button class="ib" data-tma="pcload">Andere laden …</button><button class="ib rot" data-tma="pcdel">Entfernen</button></div><p class="sub">Die Punktwolke wird nicht im Projekt gespeichert (zu gross für den Browser); nach dem Neuladen wieder laden.</p>`}

/* ---------- Aufmass (Tablet/Handy) ---------- */
let AUF={step:'raum'};
const MIC='<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',CAM='<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const NUMW={null:0,eins:1,ein:1,eine:1,zwei:2,zwo:2,drei:3,vier:4,fünf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwölf:12,dreizehn:13,vierzehn:14,fünfzehn:15,sechzehn:16,siebzehn:17,achtzehn:18,neunzehn:19,zwanzig:20,dreissig:30,dreißig:30,vierzig:40,fünfzig:50,sechzig:60,siebzig:70,achtzig:80,neunzig:90,hundert:100};
function wordNum(w){if(NUMW[w]!=null)return NUMW[w];const m=w.match(/^(\p{L}+?)und(\p{L}+)$/u);if(m&&NUMW[m[1]]!=null&&NUMW[m[2]]!=null)return NUMW[m[1]]+NUMW[m[2]];return null}
function parseMass(s){s=String(s||'').toLowerCase().replace(/ß/g,'ss').trim();if(!s)return null;
 s=s.replace(/(\d)\s*,\s*(\d)/g,'$1.$2').replace(/\s+komma\s+/g,' . ');
 const tok=s.split(/\s+/).map(t=>t.replace(/[^\p{L}\d.]/gu,'')).filter(Boolean).map(t=>{if(/^\d+(\.\d+)?$/.test(t))return t;if(t==='.')return t;if(/^(m|meter|metern)$/.test(t))return 'm';if(/^(cm|zentimeter)$/.test(t))return 'cm';if(/^(mm|millimeter)$/.test(t))return 'mm';const n=wordNum(t);return n!=null?String(n):null}).filter(x=>x!=null);
 // «drei . vier fünf» -> 3.45
 const j=[];for(let i=0;i<tok.length;i++){if(tok[i]==='.'&&j.length&&i+1<tok.length){let d='';while(i+1<tok.length&&/^\d$/.test(tok[i+1]))d+=tok[++i];j.push(j.pop()+'.'+d)}else j.push(tok[i])}
 const mi=j.indexOf('m');if(mi>0){const a=parseFloat(j[mi-1]);const b=j[mi+1]&&/^\d+$/.test(j[mi+1])?+j[mi+1]:0;return a+b/100}
 const n=parseFloat(j[0]);if(!isFinite(n))return null;if(j[1]==='cm')return n/100;if(j[1]==='mm')return n/1000;if(String(j[0]).includes('.'))return n;return n>=20?n/100:n}
function roomEdges(r){return r.poly.map((p,i)=>{const q=r.poly[(i+1)%r.poly.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]),dx=q[0]-p[0],dy=q[1]-p[1],nx=dy,ny=-dx;// Aussenseite bei ccw: rechts
 const side=Math.abs(nx)>Math.abs(ny)?(nx>0?'Ost':'West'):(ny>0?'Nord':'Süd');return {i,L,side,ax:Math.abs(dx)>Math.abs(dy)?0:1}})}
function aufOpen(){AUF={step:'raum'};$('#tmAuf').classList.add('on');renderAuf()}
function aufClose(){$('#tmAuf').classList.remove('on');C.refresh(true)}
function renderAuf(){const M=C.M,lv=C.lvOf(M.cur),el=$('#tmAuf');let h=`<header><button class="big" data-au="${AUF.step==='raum'?'zu':'back'}">${AUF.step==='raum'?'Schliessen':'‹ Zurück'}</button><h2>Aufmass · ${esc(lv.name)}</h2>${M.levels.map(l=>`<button class="big${l.id===M.cur?' pri':''}" data-au="lv:${l.id}">${esc(l.id)}</button>`).join('')}</header><div class="body">`;
 if(AUF.step==='raum'){const rs=M.rooms.filter(r=>r.lv===M.cur);
  h+=`<div class="msg">Raum wählen, dann Wand für Wand die Laser-Masse eintippen oder diktieren («vier Meter zwölf», «4.12», «412»). Fotos je Wand anhängen.</div><div class="grid">${rs.map(r=>`<button class="big" data-au="r:${r.id}"><b>${esc(r.name||r.id)}</b><br><small>${f2(Math.abs(C.polyArea(r.poly)))} m²${r.aufmass?' · aufgemessen':''}</small></button>`).join('')}<button class="big pri" data-au="neu">+ Neuer Raum aus Massen</button></div>`}
 else if(AUF.step==='mess'){const r=M.rooms.find(x=>x.id===AUF.rid);if(!r){AUF.step='raum';return renderAuf()}const E=roomEdges(r);AUF.werte=AUF.werte||E.map((e,i)=>r.aufmass&&r.aufmass.werte[i]!=null?String(r.aufmass.werte[i]):'');
  h+=`<div class="msg"><b>${esc(r.name||r.id)}</b> – lichte Masse wie mit dem Laser gemessen (Rohbau ohne Putz oder fertig, je nach Stand).</div>`;
  E.forEach((e,i)=>{const v=parseMass(AUF.werte[i]),d=v!=null?v-e.L:null;const fs=(r.fotos||[]).filter(f=>f.wand===i&&FOTOS[f.id]);
   h+=`<div class="wand"><div><b>Wand ${i+1}</b> · ${e.side}<br><span class="d">Plan ${f2(e.L)} m</span></div><input inputmode="decimal" data-aw="${i}" value="${esc(AUF.werte[i])}" placeholder="Mass"><button class="big ico" data-au="mic:${i}" title="Diktieren">${MIC}</button><label class="big ico" title="Foto">${CAM}<input type="file" accept="image/*" capture="environment" data-af="${i}" style="display:none"></label><span class="d ${d==null?'':Math.abs(d)>.02?'w':'ok'}" data-ad="${i}">${d==null?'':(d>=0?'+':'')+Math.round(d*100)+' cm'}</span></div>${fs.length?`<div class="fotos">${fs.map(f=>`<img src="${FOTOS[f.id]}" alt="Foto Wand ${i+1}">`).join('')}</div>`:''}`});
  const fr=(r.fotos||[]).filter(f=>f.wand==null&&FOTOS[f.id]);
  h+=`<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="big">${CAM}&nbsp;Foto zum Raum<input type="file" accept="image/*" capture="environment" data-af="r" style="display:none"></label>${fr.map(f=>`<img src="${FOTOS[f.id]}" style="height:56px;border-radius:6px">`).join('')}</div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="big pri" data-au="save">Masse speichern</button>${C.isRect(r.poly)?'<button class="big" data-au="fit">Plan auf Messwerte anpassen</button>':''}</div><div class="msg" id="tmAm"></div>`}
 else if(AUF.step==='neu'){const N=AUF.neu;
  h+=`<div class="msg">Wand für Wand im Uhrzeigersinn messen. Bei einem Rechteck genügen zwei Masse.</div><div style="display:flex;gap:10px;flex-wrap:wrap"><input data-an="name" value="${esc(N.name)}" placeholder="Raumname" style="max-width:320px"><select data-an="nutz" style="max-width:220px">${Object.keys(C.NUTZ).map(k=>`<option ${k===N.nutz?'selected':''}>${k}</option>`).join('')}</select></div>`;
  N.l.forEach((v,i)=>{h+=`<div class="wand"><div><b>Wand ${i+1}</b>${i?`<br><span class="d">${N.d[i]==='l'?'links abgebogen':'rechts abgebogen'}</span>`:''}</div><input inputmode="decimal" data-anl="${i}" value="${esc(v)}" placeholder="Länge"><button class="big ico" data-au="nmic:${i}" title="Diktieren">${MIC}</button>${i?`<button class="big ico" data-au="dreh:${i}" title="Richtung wechseln">${N.d[i]==='l'?'↰':'↱'}</button>`:'<span></span>'}<span class="d">${parseMass(v)!=null?f2(parseMass(v))+' m':''}</span></div>`});
  h+=`<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="big" data-au="nplus">+ Wand</button><button class="big pri" data-au="nmake">Raum erzeugen</button></div><div class="msg" id="tmAm"></div>`}
 el.innerHTML=h+'</div>'}
function aufMsg(t){const m=$('#tmAm');if(m)m.textContent=t;C.say(t)}
function listen(cb){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){aufMsg('Diktat geht in diesem Browser nicht – Zahl eintippen. Am Tablet in Chrome/Edge/Safari das Mikrofon erlauben.');return}
 try{const r=new SR();r.lang='de-CH';r.interimResults=false;r.onresult=ev=>cb(ev.results[0][0].transcript);r.onerror=()=>aufMsg('Nicht verstanden – bitte nochmals oder eintippen.');r.start();aufMsg('Sprich das Mass …')}catch(e){aufMsg('Diktat nicht verfügbar.')}}
function aufMake(){const N=AUF.neu,L=N.l.map(parseMass);if(L.some(v=>v==null||v<=0))return aufMsg('Bitte alle Längen eingeben.');
 let poly;if(L.length===2)poly=[[0,0],[L[0],0],[L[0],-L[1]],[0,-L[1]]];
 else{if(L.length<3)return aufMsg('Mindestens zwei Masse (Rechteck) oder drei Wände.');let p=[0,0],a=0;poly=[[0,0]];for(let i=0;i<L.length;i++){if(i)a+=N.d[i]==='l'?Math.PI/2:-Math.PI/2;p=[p[0]+Math.round(Math.cos(a))*L[i],p[1]+Math.round(Math.sin(a))*L[i]];poly.push(p)}
  const gap=Math.hypot(p[0],p[1]);if(gap>.05)return aufMsg('Der Raum schliesst nicht (Lücke '+Math.round(gap*100)+' cm). Masse oder Richtungen prüfen; die letzte Wand führt zurück zum Anfang.');poly.pop()}
 const lv=C.M.cur,e=C.extents(lv),xs=poly.map(q=>q[0]),ys=poly.map(q=>q[1]),x0=e?e[2]+1.5:0,y1=e?e[3]:6;poly=poly.map(q=>[+(q[0]-Math.min(...xs)+x0).toFixed(4),+(q[1]-Math.max(...ys)+y1).toFixed(4)]);
 const r=C.addRoom(lv,poly,N.name||C.nextName(lv),N.nutz,'auto');if(!r)return aufMsg('Raum zu klein.');r.aufmass={t:Date.now(),user:(who()||'Unbekannt'),werte:poly.map((p,i)=>+Math.hypot(poly[(i+1)%poly.length][0]-p[0],poly[(i+1)%poly.length][1]-p[1]).toFixed(3))};
 pendingLabel='Raum '+(r.name||r.id)+' aus Aufmass erzeugt';C.commit();AUF={step:'mess',rid:r.id};renderAuf();aufMsg('Raum «'+(r.name||r.id)+'» erzeugt, rechts neben dem Haus. Im Grundriss an den richtigen Ort ziehen.')}
function aufSave(fit){const r=C.M.rooms.find(x=>x.id===AUF.rid);if(!r)return;const E=roomEdges(r),v=AUF.werte.map(parseMass);if(v.every(x=>x==null))return aufMsg('Noch keine Masse eingegeben.');
 r.aufmass={t:Date.now(),user:(who()||'Unbekannt'),werte:v.map(x=>x==null?null:+x.toFixed(3))};let t='Masse für '+(r.name||r.id)+' gespeichert.';
 if(fit){const ax=[[],[]];E.forEach((e,i)=>{if(v[i]!=null)ax[e.ax].push(v[i])});let n=0;for(const a of [0,1])if(ax[a].length){C.resizeRoom(r,a,ax[a].reduce((s,x)=>s+x,0)/ax[a].length);n++}if(n){C.refitRooms=true;t='Plan von '+(r.name||r.id)+' auf die Messwerte angepasst (Mittel gegenüberliegender Wände); die Wände sind mitgewandert.'}}
 pendingLabel=(fit?'Raum '+(r.name||r.id)+' auf Aufmass angepasst':'Raum '+(r.name||r.id)+' aufgemessen');C.commit();AUF.werte=null;renderAuf();aufMsg(t)}
function saveFotos(){try{localStorage.setItem('bzcad-fotos',JSON.stringify(FOTOS));return true}catch(e){return false}}
function addFoto(file,wand){const r=C.M.rooms.find(x=>x.id===AUF.rid);if(!r||!file)return;const img=new Image(),u=URL.createObjectURL(file);
 img.onload=()=>{const k=Math.min(1,1024/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const id='P'+rid();FOTOS[id]=c.toDataURL('image/jpeg',.72);if(!saveFotos()){delete FOTOS[id];return aufMsg('Browser-Speicher voll – Projekt speichern und ältere Fotos entfernen.')}
  r.fotos=(r.fotos||[]).concat({id,wand:wand==='r'?null:+wand,t:Date.now(),user:(who()||'Unbekannt')});pendingLabel='Foto an '+(r.name||r.id)+(wand==='r'?'':' Wand '+(+wand+1))+' angehängt';C.commit();renderAuf();aufMsg('Foto angehängt.')};
 img.onerror=()=>aufMsg('Bild nicht lesbar.');img.src=u}
$('#tmAuf').addEventListener('click',e=>{const b=e.target.closest('[data-au]');if(!b)return;const a=b.dataset.au;
 if(a==='zu')return aufClose();if(a==='back'){AUF={step:'raum'};return renderAuf()}
 if(a.startsWith('lv:')){C.M.cur=a.slice(3);AUF={step:'raum'};return renderAuf()}
 if(a.startsWith('r:')){AUF={step:'mess',rid:a.slice(2)};return renderAuf()}
 if(a==='neu'){AUF={step:'neu',neu:{name:'',nutz:'Wohnen',l:['',''],d:['r','r']}};return renderAuf()}
 if(a.startsWith('mic:')){const i=+a.slice(4);return listen(t=>{AUF.werte[i]=t;renderAuf()})}
 if(a.startsWith('nmic:')){const i=+a.slice(5);return listen(t=>{AUF.neu.l[i]=t;renderAuf()})}
 if(a.startsWith('dreh:')){const i=+a.slice(5);AUF.neu.d[i]=AUF.neu.d[i]==='l'?'r':'l';return renderAuf()}
 if(a==='nplus'){AUF.neu.l.push('');AUF.neu.d.push('r');renderAuf();const ins=document.querySelectorAll('[data-anl]');ins[ins.length-1].focus();return}
 if(a==='nmake')return aufMake();if(a==='save')return aufSave(false);if(a==='fit')return aufSave(true)});
$('#tmAuf').addEventListener('input',e=>{const t=e.target;
 if(t.dataset.aw!=null){const i=+t.dataset.aw;AUF.werte[i]=t.value;const r=C.M.rooms.find(x=>x.id===AUF.rid),E=roomEdges(r),v=parseMass(t.value),d=v!=null?v-E[i].L:null,s=$(`[data-ad="${i}"]`);if(s){s.textContent=d==null?'':(d>=0?'+':'')+Math.round(d*100)+' cm';s.className='d '+(d==null?'':Math.abs(d)>.02?'w':'ok')}}
 if(t.dataset.anl!=null)AUF.neu.l[+t.dataset.anl]=t.value;if(t.dataset.an)AUF.neu[t.dataset.an]=t.value});
$('#tmAuf').addEventListener('change',e=>{const t=e.target;if(t.dataset.af!=null&&t.files[0])addFoto(t.files[0],t.dataset.af);if(t.dataset.an)AUF.neu[t.dataset.an]=t.value});
$('#tmAuf').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input[data-aw],input[data-anl]')){e.preventDefault();const ins=[...document.querySelectorAll('#tmAuf input[data-aw],#tmAuf input[data-anl]')],i=ins.indexOf(e.target);if(ins[i+1])ins[i+1].focus();else if(e.target.dataset.anl!=null){AUF.neu.l.push('');AUF.neu.d.push('r');renderAuf();const n=document.querySelectorAll('[data-anl]');n[n.length-1].focus()}}e.stopPropagation()});

/* ---------- Freiformen ---------- */
let FFP=[];// Punkte beim Zeichnen
const ffSnap=p=>{const g=C.gs();const s=C.snapPoint(p,{faces:true,ends:true});const q=s&&(s.p||(Array.isArray(s)?s:null));return q?[q[0],q[1]]:[Math.round(p[0]/g)*g,Math.round(p[1]/g)*g]};
function ffFinish(){if(FFP.length<3){FFP=[];C.renderPlan();return C.say('Freiform braucht mindestens drei Punkte.')}
 const f={id:C.nid('FF'),lv:C.M.cur,poly:FFP.map(p=>[+p[0].toFixed(4),+p[1].toFixed(4)]),z0:0,h:1,top:1,mat:'beton',name:'Sonderbauteil'};if(C.polyArea(f.poly)<0)f.poly.reverse();FFP=[];C.M.forms.push(f);pendingLabel='Freiform '+f.id+' gezeichnet';C.commitSel(f.id);C.setTool('sel');C.select(f.id);
 C.say('Freiform '+f.id+' gezeichnet. Rechts Höhe, Unterkante, Verjüngung oben und Material einstellen.')}
let FFT=0,FFXY=[0,0];
C.HOOKS.down.push((e,p)=>{if(C.tool!=='ff'||e.button!==0)return false;const q=ffSnap(p);const now=Date.now(),dbl=now-FFT<450&&Math.hypot(e.clientX-FFXY[0],e.clientY-FFXY[1])<6;FFT=now;FFXY=[e.clientX,e.clientY];if(dbl&&FFP.length>=3){FFT=0;ffFinish();return true}if(dbl)return true;if(FFP.length>2&&Math.hypot(q[0]-FFP[0][0],q[1]-FFP[0][1])*C.pv.s<8){ffFinish();return true}FFP.push(q);C.renderPlan();C.hint&&C.hint();return true});
C.HOOKS.move.push((e,p)=>{if(C.tool!=='ff'||!FFP.length)return false;FFP.cur=ffSnap(p);C.renderPlan();return false});
C.HOOKS.dbl.push((e,p)=>{if(C.tool!=='ff')return false;if(FFP.length>1&&Math.hypot(FFP[FFP.length-1][0]-FFP[FFP.length-2][0],FFP[FFP.length-1][1]-FFP[FFP.length-2][1])<1e-6)FFP.pop();ffFinish();return true});
C.HOOKS.keys.push((e,k)=>{if(C.tool==='ff'){if(k==='enter'){ffFinish();return true}if(k==='escape'){FFP=[];C.setTool('sel');return true}}return false});
C.HOOKS.toolOpt.push(t=>t==='ff'&&!C.freiform/* mod:freiform */?'<span class="sub" style="padding:4px 8px">Freiform: Ecken klicken, Doppelklick oder Enter beendet. Höhe und Form rechts.</span>':'');
const scl=(f,k)=>{const c=C.centroid(f.poly);return f.poly.map(p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k])};
function ffPlan(lv){let o='';const L=C.lvOf(lv);
 for(const f of (C.M.forms||[]).filter(x=>x.lv===lv&&!x.art/* mod:freiform zeichnet sie */)){const on=C.sel===f.id||C.hl.has(f.id),cut=f.z0<=1&&f.z0+f.h>=1;
  o+=`<g data-id="${f.id}"><polygon points="${f.poly.map(C.P).join(' ')}" fill="${cut?C.fillOf(f.mat||'beton'):'#fff'}" fill-opacity="${cut?1:.6}" stroke="${on?'#0a84ff':'#111'}" stroke-width="${C.lw(cut?.5:.25)}" ${cut?'':'stroke-dasharray="6 3"'}/>`;
  if((f.top??1)!==1)o+=`<polygon points="${scl(f,f.top).map(C.P).join(' ')}" fill="none" stroke="#555" stroke-width="${C.lw(.18)}" stroke-dasharray="3 2" pointer-events="none"/>`;
  const c=C.W2S(C.centroid(f.poly));o+=`<text x="${c[0]}" y="${c[1]}" text-anchor="middle" font-size="${Math.max(10,C.T(2))}" fill="#333" pointer-events="none">${esc(f.name||'')}</text></g>`}
 if(C.tool==='ff'&&FFP.length&&lv===C.M.cur){const pts=FFP.concat(FFP.cur?[FFP.cur]:[]);o+=`<polyline points="${pts.map(C.P).join(' ')}" fill="rgba(10,132,255,.08)" stroke="#0a84ff" stroke-width="1.5" stroke-dasharray="5 3" pointer-events="none"/>`+FFP.map(p=>{const q=C.W2S(p);return `<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="#0a84ff" pointer-events="none"/>`}).join('')}
 return o}
function ffProps(f){const MATS=['beton','mauer','holz','andere','glas','daemm'];
 return `<p class="ttl">Freiform ${esc(f.id)}</p><p class="sub">Sonderbauteil als Körper aus dem Grundriss-Polygon (Extrusion; mit Verjüngung oben = Loft).</p>
 <div class="row"><label>Name</label><input data-tf="name" value="${esc(f.name||'')}"></div>
 <div class="row"><label>Unterkante (cm)</label><input type="number" data-tf="z0" value="${C.cm(f.z0||0)}"></div>
 <div class="row"><label>Höhe (cm)</label><input type="number" data-tf="h" value="${C.cm(f.h||1)}"></div>
 <div class="row"><label>Oben (%)</label><input type="number" data-tf="top" step="5" value="${Math.round((f.top??1)*100)}"></div>
 <div class="row"><label>Material</label><select data-tf="mat">${MATS.map(m=>`<option value="${m}" ${m===f.mat?'selected':''}>${esc(C.MATNAME[m]||m)}</option>`).join('')}</select></div>
 ${etRow(f)}<div class="btns"><button class="ib rot" data-tma="ffdel">Löschen</button></div><p class="sub">Fläche ${f2(Math.abs(C.polyArea(f.poly)))} m² · Volumen ca. ${f2(Math.abs(C.polyArea(f.poly))*(f.h||1)*(1+(f.top??1)+(f.top??1)**2)/3)} m³</p>`}

/* ---------- Tragwerk (Anzeige-Schnittstelle) ---------- */
C.tragwerk={laden(list,quelle){if(!Array.isArray(list))throw new Error('Liste erwartet');const L=list.map((x,i)=>({id:'TW'+(i+1),typ:x.typ||x.type||'traeger',a:x.a,b:x.b,bq:x.breite_m||x.b_m||.3,hq:x.hoehe_m||x.h_m||.3,poly:x.polygon||x.poly,z:x.z,d:x.dicke_m||.25,name:x.name||''})).filter(x=>(x.a&&x.b)||x.poly);
  C.M.tragwerk={quelle:quelle||'Ingenieur',el:L,zeigen:true};pendingLabel='Tragwerk geladen ('+L.length+' Elemente, '+(quelle||'Ingenieur')+')';C.commit();return {geladen:L.length}},
 leeren(){delete C.M.tragwerk;C.commit()},get liste(){return (C.M.tragwerk||{}).el||[]}};
const twOn=()=>C.M.tragwerk&&C.M.tragwerk.zeigen;
function twPlan(lv){if(!twOn())return '';const L=C.lvOf(lv),z0=L.z,z1=L.z+L.h;let o='';
 for(const t of C.M.tragwerk.el){if(t.typ==='stuetze'&&t.a&&t.b){const za=Math.min(t.a[2],t.b[2]),zb=Math.max(t.a[2],t.b[2]);if(zb<=z0+.01||za>=z1-.01)continue;const h=t.bq/2,c=t.a;const pts=[[c[0]-h,c[1]-h],[c[0]+h,c[1]-h],[c[0]+h,c[1]+h],[c[0]-h,c[1]+h]];o+=`<polygon points="${pts.map(C.P).join(' ')}" fill="#cfe3ff" stroke="#1d4ed8" stroke-width="${C.lw(.35)}"/><path d="M${C.P(pts[0])}L${C.P(pts[2])}M${C.P(pts[1])}L${C.P(pts[3])}" stroke="#1d4ed8" stroke-width="${C.lw(.18)}"/>`}
  else if(t.typ==='traeger'&&t.a&&t.b){const z=(t.a[2]+t.b[2])/2;if(z<z0+.5||z>z1+.3)continue;o+=`<line x1="${C.W2S(t.a)[0]}" y1="${C.W2S(t.a)[1]}" x2="${C.W2S(t.b)[0]}" y2="${C.W2S(t.b)[1]}" stroke="#1d4ed8" stroke-width="${C.lw(.5)}" stroke-dasharray="14 3 2 3"/>`}
  else if(t.typ==='platte'&&t.poly){if(t.z==null||t.z<z0+.5||t.z>z1+.3)continue;o+=`<polygon points="${t.poly.map(C.P).join(' ')}" fill="none" stroke="#1d4ed8" stroke-width="${C.lw(.25)}" stroke-dasharray="14 3 2 3"/>`}}
 return o?`<g data-tw="1" pointer-events="none">${o}</g>`:''}
function twPanel(){const T=C.M.tragwerk;return `<p class="ttl">Tragwerk</p><p class="sub">${T?T.el.length+' Elemente aus '+esc(T.quelle):'Kein Tragwerk geladen.'} Anzeige des Ingenieur-Modells als Überlagerung (blau): Stützen, Träger, Platten. Liefert der IFC-Import die Tragelemente, ruft er <b>CAD.tragwerk.laden(liste)</b> auf; jetzt auch als JSON-Datei.</p>
 ${T?`<div class="row"><label>Zeigen</label><input type="checkbox" data-tw="zeigen" ${T.zeigen?'checked':''}></div>`:''}<div class="btns"><button class="ib" data-tma="twload">Tragwerk (JSON) laden …</button>${T?'<button class="ib rot" data-tma="twdel">Entfernen</button>':''}</div>`}
$('#tmTwF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=JSON.parse(await readFile(f));const r=C.tragwerk.laden(Array.isArray(d)?d:d.elemente||d.el,f.name);C.say('Tragwerk geladen: '+r.geladen+' Elemente.')}catch(err){C.say('Tragwerk nicht lesbar: '+err.message)}};

/* ---------- 4D-Bauablauf ---------- */
const A4={on:false,date:null};
const DAY=864e5,iso=t=>new Date(t).toISOString().slice(0,10),pd=s=>Date.parse(s+'T00:00:00Z');
function defEtappen(){let t=pd(iso(Date.now()+30*DAY));const E=[],add=(id,name,w)=>{E.push({id,name,von:iso(t),bis:iso(t+w*7*DAY-DAY)});t+=w*7*DAY};
 add('FU','Baugrube, Fundament',3);C.M.levels.forEach(l=>add('RB_'+l.id,'Rohbau '+l.name,4));add('DA','Dach',3);add('FE','Fenster, Fassade',3);add('AU','Ausbau',8);return E}
function etappen(){return (C.M.bauablauf&&C.M.bauablauf.et)||[]}
function etRow(el){if(!C.M.bauablauf)return '';return `<div class="row" data-tmrow="et"><label>Bauetappe</label><select data-tme4="${esc(el.id)}"><option value="">automatisch (${esc((etappen().find(e=>e.id===etAuto(el))||{}).name||'–')})</option>${etappen().map(e=>`<option value="${esc(e.id)}" ${el.etappe===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select></div>`}
function etAuto(el,k){k=k||C.kindOf(el.id);const w=k==='open'?C.M.walls.find(x=>x.id===el.wall):null,lv=el.lv||(w&&w.lv);
 if(k==='walls'||k==='wall')return isVF(el)?'FE':'RB_'+lv;if(k==='open')return el.kind==='fenster'?'FE':'AU';if(k==='room'||k==='rooms')return 'AU';if(k==='stair'||k==='forms')return 'RB_'+lv;if(k==='kamin'||k==='roof')return 'DA';return null}
function etOfTri(id,z,EL){if(id==='DACH')return (C.M.roof&&C.M.roof.etappe)||'DA';if(!id){const L=C.M.levels;if(z<=L[0].z+.005)return 'FU';let best=null,bd=1e9;for(const l of L){const d=Math.abs(z-(l.z+l.h-.1));if(d<bd){bd=d;best=l}}return 'RB_'+best.id}
 const x=EL.get(id);if(x)return x.etappe||etAuto(x.el,x.k);if(id[0]==='K')return 'DA';return null}
function st4(et,D){const e=etappen().find(x=>x.id===et);if(!e)return 2;const a=pd(e.von),b=pd(e.bis)+DAY;return D>=b?2:D>=a?1:0}
function range4(){const E=etappen();if(!E.length)return [Date.now(),Date.now()];return [Math.min(...E.map(e=>pd(e.von))),Math.max(...E.map(e=>pd(e.bis)+DAY))]}
let MESHES=[];
function setTris(m,keep){const ids=m.userData.tmIds,idx=[],nid=[];for(let i=0;i<ids.length;i++)if(keep[i]){idx.push(3*i,3*i+1,3*i+2);nid.push(ids[i])}m.geometry.setIndex(idx);m.userData.ids=nid;m.visible=nid.length>0}
let OVL=null;
function apply4D(){if(OVL){OVL.parent&&OVL.parent.remove(OVL);OVL.geometry.dispose();OVL=null}
 const D=A4.date,arrO=[];for(const m of MESHES){const ids=m.userData.tmIds,base=m.userData.tmBase,cls=m.userData.tmCls,keep=new Uint8Array(ids.length);const p=m.geometry.attributes.position.array;
  for(let i=0;i<ids.length;i++){if(!base[i])continue;if(!A4.on){keep[i]=1;continue}const s=st4(cls[i],D);if(s>0)keep[i]=1;if(s===1)for(let j=0;j<9;j++)arrO.push(p[9*i+j])}setTris(m,keep)}
 if(A4.on&&arrO.length){const g=new C.THREE.BufferGeometry();g.setAttribute('position',new C.THREE.Float32BufferAttribute(arrO,3));g.computeVertexNormals();OVL=new C.THREE.Mesh(g,new C.THREE.MeshStandardMaterial({color:0xff9f1a,transparent:true,opacity:.55,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));OVL.userData.tm4=1;C.model3.add(OVL)}
 if(A4.on){const E=etappen().filter(e=>st4(e.id,D)===1).map(e=>e.name);$('#tm4l').textContent=new Date(D).toLocaleDateString('de-CH')+(E.length?' · '+E.join(', '):'')}}
function set4D(on){if(on&&!C.M.bauablauf){C.M.bauablauf={et:defEtappen()};pendingLabel='Bauablauf angelegt';C.commit()}A4.on=on;$('#tm4d').classList.toggle('on',on);$('#tm4d').style.background=on?'var(--akzent)':'';$('#tm4d').style.color=on?'#fff':'';$('#tm4bar').classList.toggle('on',on);
 if(on){const [a,b]=range4();if(A4.date==null)A4.date=b;$('#tm4r').value=Math.round((A4.date-a)/(b-a)*1000);if(C.viewMode==='plan')setView('d3')}apply4D()}
$('#tm4d').onclick=()=>{set4D(!A4.on);if(A4.on){PANEL='4d';C.sel=null;C.refresh(false);C.say('4D: Zeitregler oben ziehen – fertige Bauteile normal, laufende Etappe orange, spätere ausgeblendet. Etappen und Termine rechts.')}};
$('#tm4r').oninput=e=>{const [a,b]=range4();A4.date=a+(b-a)*e.target.value/1000;apply4D()};
function panel4d(){const E=etappen();return `<p class="ttl">Bauablauf 4D</p><p class="sub">Bauteile werden den Etappen automatisch zugeordnet (Geschoss, Art); einzelne Bauteile links bei «Bauetappe» ändern. Im 3D «4D» und Zeitregler.</p>
 <table class="tm4t">${E.map((e,i)=>`<tr><td colspan="2"><input data-t4="${i}:name" value="${esc(e.name)}" style="font-weight:600"></td></tr><tr><td><input type="date" data-t4="${i}:von" value="${e.von}" title="von"></td><td><input type="date" data-t4="${i}:bis" value="${e.bis}" title="bis"></td></tr>`).join('')}</table>
 <div class="btns"><button class="ib" data-tma="e4add">+ Etappe</button><button class="ib" data-tma="e4def">Standard-Etappen</button><button class="ib" data-tma="e4on">${A4.on?'4D aus':'4D im 3D zeigen'}</button></div>`}

/* ---------- Haken ---------- */
C.HOOKS.start.push(()=>{if(!C.M.store.forms)C.M.store.forms=[];C.buildView()});
C.HOOKS.refresh.push(()=>{record();renderVl();$('#tmLiveSt').textContent=LIVE?'ein':'aus'});
C.HOOKS.planDraw.push(lv=>{let o=pcPlan(lv)+twPlan(lv)+ffPlan(lv);C.joints;
 // Vorhangfassade: Pfosten und Glaslinie
 for(const w of C.M.walls.filter(w=>w.lv===lv&&isVF(w))){const I=C.infC.get(w.id);if(!I)continue;const V=w.vf||C.WT[w.type].vf,n=Math.max(1,Math.round(I.L/V.ax)),pw=.05,d0=I.d[0],d1=I.d[I.d.length-1];
  o+=`<line x1="${C.W2S(C.pt(I,0,0))[0]}" y1="${C.W2S(C.pt(I,0,0))[1]}" x2="${C.W2S(C.pt(I,I.L,0))[0]}" y2="${C.W2S(C.pt(I,I.L,0))[1]}" stroke="#2b6cb0" stroke-width="${C.lw(.25)}" pointer-events="none"/>`;
  for(let i=0;i<=n;i++){const s=Math.min(I.L-pw/2,Math.max(pw/2,I.L*i/n));o+=`<polygon points="${[C.pt(I,s-pw/2,d0),C.pt(I,s+pw/2,d0),C.pt(I,s+pw/2,d1),C.pt(I,s-pw/2,d1)].map(C.P).join(' ')}" fill="#333" pointer-events="none"/>`}}
 // Konflikte nach dem Zusammenführen
 for(const c of CONF){if(c.meta||c.w==='t')continue;const e=C.findAny(c.id);if(!e)continue;let pts=null;if(e.poly)pts=e.poly;else if(e.a&&e.b)pts=[e.a,e.b];else if(e.wall){const w=C.M.walls.find(x=>x.id===e.wall);if(w&&w.lv===lv){const I=C.infC.get(w.id);if(I)pts=[C.pt(I,e.t-e.w/2,0),C.pt(I,e.t+e.w/2,0)]}}
  if(!pts||(e.lv&&e.lv!==lv))continue;const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),a=C.W2S([Math.min(...xs)-.3,Math.max(...ys)+.3]),b=C.W2S([Math.max(...xs)+.3,Math.min(...ys)-.3]);
  o+=`<g data-konflikt="${esc(c.id)}" pointer-events="none"><rect x="${a[0]}" y="${a[1]}" width="${b[0]-a[0]}" height="${b[1]-a[1]}" fill="rgba(225,6,0,.06)" stroke="#e10600" stroke-width="2" stroke-dasharray="6 3" rx="4"/><text x="${a[0]+4}" y="${a[1]-4}" font-size="11" fill="#e10600" font-weight="600">Konflikt ${esc(c.id)}</text></g>`}
 return o});
C.HOOKS.elevDraw.push(D=>{if(!D||!D.E||D.E.cut)return '';const E=D.E,U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1];
 const ds=(D.items||[]).filter(i=>i.t==='f').map(i=>i.d);const dmin=ds.length?Math.min(...ds):-1e9;let o='';
 for(const w of C.M.walls.filter(isVF)){const I=C.infC.get(w.id)||C.info(w);if(Math.abs(I.u[0]*E.u[0]+I.u[1]*E.u[1])<.7)continue;const dd=Math.min(Dp(C.pt(I,I.L/2,I.d[0])),Dp(C.pt(I,I.L/2,I.d[I.d.length-1])));if(dd>dmin+.6)continue;
  const lv=C.lvOf(w.lv),V=w.vf||C.WT[w.type].vf,u0=U(w.a),u1=U(w.b),ua=Math.min(u0,u1),ub=Math.max(u0,u1),z0=lv.z,z1=lv.z+lv.h,n=Math.max(1,Math.round((ub-ua)/V.ax)),pw=.05;
  const R=(a,b,c,d,f,sw)=>{const p=C.W2S([a,d]),q=C.W2S([b,c]);return `<rect x="${p[0]}" y="${p[1]}" width="${q[0]-p[0]}" height="${q[1]-p[1]}" fill="${f}" stroke="#222" stroke-width="${C.lw(sw)}"/>`};
  o+=R(ua,ub,z0,z1,'#dbeaf6',.25);for(let i=0;i<=n;i++){const u=Math.min(ub-pw/2,Math.max(ua+pw/2,ua+(ub-ua)*i/n));o+=R(u-pw/2,u+pw/2,z0,z1,'#555',.13)}
  for(const z of [z0,...(V.rz||[]).map(r=>z0+r),z1-pw])o+=R(ua,ub,z,Math.min(z1,z+pw),'#555',.13)}
 return o?`<g data-vfe="1">${o}</g>`:''});
C.HOOKS.build3.push((model3,ctx)=>{const T=C.THREE,M=C.M;MESHES=[];OVL=null;
 const vf=new Set(M.walls.filter(isVF).map(w=>w.id)),EL=new Map();for(const k of C.KINDS)for(const e of M[k]||[])EL.set(e.id,{el:e,k});(M.kamine||[]).forEach(K=>EL.set(K.id,{el:K,k:'kamin'}));
 for(const m of model3.children.slice()){if(!m.isMesh||!m.userData.ids)continue;const ids=m.userData.ids;m.userData.tmIds=ids;const base=new Uint8Array(ids.length),cls=new Array(ids.length),p=m.geometry.attributes.position.array;let any=false;
  for(let i=0;i<ids.length;i++){base[i]=vf.has(ids[i])?0:1;if(!base[i])any=true;cls[i]=etOfTri(ids[i],(p[9*i+1]+p[9*i+4]+p[9*i+7])/3,EL)}
  m.userData.tmBase=base;m.userData.tmCls=cls;MESHES.push(m);if(any)setTris(m,base)}
 const mk=(arr,ids,mat,pk)=>{if(!arr.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;m.userData.ids=ids;m.userData.std=mat;model3.add(m);if(pk)ctx.pick.push(m);
  const cls=ids.map(id=>etOfTri(id,0,EL));m.userData.tmIds=ids;m.userData.tmBase=new Uint8Array(ids.length).fill(1);m.userData.tmCls=cls;MESHES.push(m);return m};
 const li=ctx.li,cut=C.cutTop;
 // Vorhangfassade
 {const fa=[],fi=[],ga=[],gi=[];for(const w of M.walls.filter(isVF)){const lvi=M.levels.findIndex(l=>l.id===w.lv);if(cut&&lvi>li)continue;const lv=M.levels[lvi],I=C.infC.get(w.id),V=w.vf||C.WT[w.type].vf,d0=I.d[0],d1=I.d[I.d.length-1],z0=lv.z,z1=lv.z+lv.h,pw=.05,n=Math.max(1,Math.round(I.L/V.ax));
   const box=(s0,s1,a0,a1,za,zb,A,ID)=>C.prism(A,ID,w.id,[C.pt(I,s0,a0),C.pt(I,s1,a0),C.pt(I,s1,a1),C.pt(I,s0,a1)],za,zb);
   for(let i=0;i<=n;i++){const s=Math.min(I.L-pw/2,Math.max(pw/2,I.L*i/n));box(s-pw/2,s+pw/2,d0,d1,z0,z1,fa,fi)}
   const zs=[z0,...(V.rz||[]).map(r=>z0+r),z1-pw];zs.forEach(z=>box(0,I.L,d0*.6,d1*.6,z,Math.min(z1,z+pw),fa,fi));
   box(0,I.L,.006,-.006,z0,z1,ga,gi)}
  mk(fa,fi,new T.MeshStandardMaterial({color:0x3b4048,roughness:.5,metalness:.3}),true);mk(ga,gi,new T.MeshStandardMaterial({color:0xa9d3f0,transparent:true,opacity:.35,roughness:.05,metalness:.1}),false)}
 // Freiformen
 {const by={};for(const f of M.forms||[]){if(!f.poly||f.poly.length<3||f.art==='schacht'/* mod:freiform Schacht = nur Loch */)continue;const lvi=M.levels.findIndex(l=>l.id===f.lv);if(lvi<0||(cut&&lvi>li))continue;const z=M.levels[lvi].z+(f.z0||0),b=by[f.mat||'beton']=by[f.mat||'beton']||{a:[],i:[]};const k=f.top??1;
   const bot=f.poly.map(p=>[p[0],p[1],z]),top=(k===1?f.poly:scl(f,k)).map(p=>[p[0],p[1],z+(f.h||1)]);const sel=C.sel===f.id||C.hl.has(f.id);(sel?(by._sel=by._sel||{a:[],i:[]}):b);C.solid3(sel?by._sel.a:b.a,sel?by._sel.i:b.i,f.id,bot,top)}
  for(const [m,b] of Object.entries(by))mk(b.a,b.i,new T.MeshStandardMaterial({color:m==='_sel'?0x7fb6ff:(C.COL3[m]||0xcccccc),roughness:.8,side:T.DoubleSide}),true)}
 // Tragwerk
 if(twOn()){const a=[],ids=[];for(const t of M.tragwerk.el){if(t.a&&t.b){const dx=t.b[0]-t.a[0],dy=t.b[1]-t.a[1],L=Math.hypot(dx,dy);if(t.typ==='stuetze'||L<1e-3){const h=t.bq/2,c=t.a;C.prism(a,ids,t.id,[[c[0]-h,c[1]-h],[c[0]+h,c[1]-h],[c[0]+h,c[1]+h],[c[0]-h,c[1]+h]],Math.min(t.a[2],t.b[2]),Math.max(t.a[2],t.b[2]))}
    else{const u=[dx/L,dy/L],n=[-u[1]*t.bq/2,u[0]*t.bq/2],z=Math.max(t.a[2],t.b[2]);C.prism(a,ids,t.id,[[t.a[0]+n[0],t.a[1]+n[1]],[t.b[0]+n[0],t.b[1]+n[1]],[t.b[0]-n[0],t.b[1]-n[1]],[t.a[0]-n[0],t.a[1]-n[1]]],z-t.hq,z)}}
   else if(t.poly&&t.z!=null)C.prism(a,ids,t.id,t.poly,t.z-t.d,t.z)}
  const m=mk(a,ids,new T.MeshStandardMaterial({color:0x2563eb,transparent:true,opacity:.6,depthWrite:false}),false);if(m){m.userData.tw=1;m.renderOrder=2}}
 // Punktwolke
 if(PC&&PC.show3){const P=PC.xyz,n=PC.n,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[3*i]=P[3*i]+PC.dx;pos[3*i+1]=P[3*i+2]+PC.dz;pos[3*i+2]=-(P[3*i+1]+PC.dy)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));let mat;if(PC.rgb){const c=new Float32Array(n*3);for(let i=0;i<n*3;i++)c[i]=PC.rgb[i]/255;g.setAttribute('color',new T.BufferAttribute(c,3));mat=new T.PointsMaterial({size:.025,vertexColors:true})}else mat=new T.PointsMaterial({size:.025,color:0x7a3fb5});
  const pts=new T.Points(g,mat);pts.userData.pc=1;model3.add(pts)}
 apply4D()});
C.HOOKS.props.push((el,sel)=>{if(el&&sel&&C.kindOf(sel)==='forms')return ffProps(el);if(sel||C.hl.size)return null;
 if(PANEL==='konflikt')return confPanel();if(PANEL==='4d')return panel4d();if(PANEL==='pc')return pcPanel();if(PANEL==='api')return apiPanel();if(PANEL==='tw')return twPanel();return null});
C.HOOKS.pb.push(({li,g})=>g('tm','Aufnahme & Sonderformen',li('tm:pc',PC?'Punktwolke ('+PC.n.toLocaleString('de-CH')+')':'Punktwolke laden …',PANEL==='pc')+li('tm:auf','Aufmass (Tablet)',false)+li('tm:ff','+ Freiform',C.tool==='ff')+li('tm:vf','+ Vorhangfassade',false)+li('tm:4d','Bauablauf 4D',PANEL==='4d')+li('tm:tw',C.M.tragwerk?'Tragwerk ('+C.M.tragwerk.el.length+')':'Tragwerk',PANEL==='tw')));
C.HOOKS.pbClick.push((k,v)=>{if(k!=='tm')return false;
 if(v==='pc'){if(PC)showPanel('pc');else $('#tmPcF').click()}else if(v==='auf')aufOpen();else if(v==='ff'){if(C.viewMode!=='plan')setView('plan');C.setTool('ff');C.say('Freiform: Ecken im Grundriss klicken, Doppelklick oder Enter beendet.')}
 else if(v==='vf'){if(C.viewMode!=='plan')setView('plan');C.wtype='VF';C.setTool('wall');C.say('Vorhangfassade: wie eine Wand zeichnen. Pfostenabstand und Riegel rechts bei der gewählten Wand.')}
 else if(v==='4d'){if(!C.M.bauablauf){C.M.bauablauf={et:defEtappen()};pendingLabel='Bauablauf angelegt';C.commit()}showPanel('4d')}else if(v==='tw')showPanel('tw');return true});
C.HOOKS.checks.push(()=>{const out=[];CONF.filter(c=>c.w==='m').forEach(c=>out.push(['w','Konflikt beim Zusammenführen: '+confLabel(c)+' – rechts wählen',c.meta?null:c.id]));
 for(const r of C.M.rooms){if(!r.aufmass||!r.aufmass.werte)continue;const E=roomEdges(r);const bad=r.aufmass.werte.map((v,i)=>v!=null&&E[i]&&Math.abs(v-E[i].L)>.02?i:-1).filter(i=>i>=0);if(bad.length)out.push(['i',(r.name||r.id)+': Aufmass weicht vom Plan ab (Wand '+bad.map(i=>i+1).join(', ')+')',r.id])}
 for(const w of C.M.walls.filter(isVF))if(C.opsOf(w).length)out.push(['w','Vorhangfassade '+w.id+': Fenster/Türen darin werden als Glasfelder gezeichnet – besser Raster anpassen.',w.id]);
 return out});
C.HOOKS.commands.push((s)=>{
 if(/^verlauf$/.test(s)){verlaufAuf();return 'Verlauf.'}
 if(/^(projekt\s+)?speichern$/.test(s)){return 'Gespeichert: '+saveFile()}
 if(/^aufmass$/.test(s)){aufOpen();return 'Aufmass geöffnet.'}
 if(/^punktwolke/.test(s)){$('#tmPcF').click();return 'Punktwolke wählen (.xyz, .txt, .ply).'}
 if(/^(4d|bauablauf)$/.test(s)){set4D(true);PANEL='4d';C.refresh(false);return 'Bauablauf 4D.'}
 if(/^freiform$/.test(s)){C.setTool('ff');return 'Freiform: Ecken klicken.'}
 if(/^vorhangfassade$/.test(s)){C.wtype='VF';C.setTool('wall');return 'Vorhangfassade zeichnen.'}
 if(/^(ifc|ifc export)$/.test(s)){download('modell.ifc',ifcText(),'application/x-step');return 'IFC exportiert.'}
 if(/^live$/.test(s)){setLive(!LIVE);return LIVE?'Live-Abgleich ein.':'Live-Abgleich aus.'}
 return null});
$('#props').addEventListener('click',e=>{const t=e.target.closest('[data-tma],[data-tmc]');if(!t)return;
 if(t.dataset.tmc){const [i,w]=t.dataset.tmc.split(':');confChoose(+i,w);PANEL='konflikt';C.refresh(false);return}
 const a=t.dataset.tma;
 if(a==='save')saveFile();else if(a==='merge')$('#tmMergeF').click();else if(a==='live')setLive(!LIVE);
 else if(a.startsWith('call:')){const w=a.slice(5);CONF.forEach((c,i)=>confChoose(i,w));PANEL='konflikt';C.refresh(false)}
 else if(a==='cok'){const n=CONF.length;CONF=[];C.hl.clear();PANEL=null;C.refresh(false);C.say(n+' Konflikte entschieden.')}
 else if(a==='ifc'){download('modell.ifc',ifcText(),'application/x-step');C.say('IFC4 exportiert: '+JSON.stringify(ifcText.last))}
 else if(a==='mcp')download('mcp-tools.json',JSON.stringify({name:'bauzentro-cad',version:'1',tools:C.api.tools()},null,1));
 else if(a==='pcload')$('#tmPcF').click();else if(a==='pcdel'){PC=null;PANEL=null;C.refresh(true)}
 else if(a==='twload')$('#tmTwF').click();else if(a==='twdel'){C.tragwerk.leeren();PANEL='tw';C.refresh(false)}
 else if(a==='ffdel'){C.del(C.sel);C.sel=null;C.commit()}
 else if(a==='e4add'){const E=etappen();const l=E[E.length-1];const t=l?pd(l.bis)+DAY:Date.now();let n=1;while(E.some(e=>e.id==='E'+n))n++;E.push({id:'E'+n,name:'Etappe '+n,von:iso(t),bis:iso(t+14*DAY)});pendingLabel='Bauetappe hinzugefügt';C.commit();PANEL='4d';C.refresh(false)}
 else if(a==='e4def'){C.M.bauablauf={et:defEtappen()};pendingLabel='Bauablauf zurückgesetzt';C.commit();PANEL='4d';C.refresh(false)}
 else if(a==='e4on'){set4D(!A4.on);PANEL='4d';C.refresh(false)}});
$('#props').addEventListener('change',e=>{const t=e.target;
 if(t.dataset.tf){const f=C.findAny(C.sel);if(!f)return;const k=t.dataset.tf,v=t.value;if(k==='name'||k==='mat')f[k]=v;else if(k==='top')f.top=Math.max(0,+v/100);else f[k]=Math.max(k==='h'?.01:-50,+v/100);C.commit();return}
 if(t.dataset.tp&&PC){const k=t.dataset.tp;if(k==='show3'||k==='showPlan')PC[k]=t.checked;else if(k==='b0')PC.band[0]=+t.value/100;else if(k==='b1')PC.band[1]=+t.value/100;else PC[k]=+t.value/100;PANEL='pc';C.refresh(true);return}
 if(t.dataset.tw==='zeigen'&&C.M.tragwerk){C.M.tragwerk.zeigen=t.checked;C.commit();return}
 if(t.dataset.t4){const [i,k]=t.dataset.t4.split(':');const E=etappen();if(E[+i]){E[+i][k]=t.value;pendingLabel='Bauablauf: '+E[+i].name+' geändert';C.commit();PANEL='4d';C.refresh(false)}return}
 if(t.dataset.tme4){const x=C.findAny(t.dataset.tme4);if(x){if(t.value)x.etappe=t.value;else delete x.etappe;C.commit()}return}
 if(t.dataset.tvf){const w=C.findAny(C.sel);if(!w)return;const V=w.vf||{...C.WT[w.type].vf};if(t.dataset.tvf==='ax')V.ax=Math.max(.3,+t.value/100);else V.rz=t.value.split(/[;,\s]+/).map(x=>+x/100).filter(x=>x>0);w.vf=V;C.commit();return}});
// Zusatzzeilen im Eigenschaftenfeld des Kerns (Bauetappe, Raster der Vorhangfassade, Fotos/Aufmass)
new MutationObserver(()=>{const p=$('#props');if(!p||p.querySelector('[data-tmx]'))return;const id=C.sel;if(!id)return;const k=C.kindOf(id);if(k==='forms')return;const el=C.findAny(id);if(!el||!['wall','room','open','stair'].includes(k))return;
 let h='';if(k==='wall'&&isVF(el)){const V=el.vf||C.WT[el.type].vf;h+=`<div class="row"><label>Pfostenabstand (cm)</label><input type="number" data-tvf="ax" value="${C.cm(V.ax)}"></div><div class="row"><label>Riegel (cm ab Boden)</label><input data-tvf="rz" value="${(V.rz||[]).map(C.cm).join('; ')}"></div>`}
 if(k==='room'&&(el.aufmass||(el.fotos||[]).length)){h+=`<p class="sub">${el.aufmass?'Aufgemessen '+esc(datum(el.aufmass.t))+' von '+esc(el.aufmass.user)+': '+el.aufmass.werte.map(v=>v==null?'–':f2(v)).join(' / ')+' m':''}${(el.fotos||[]).length?' · '+el.fotos.length+' Foto(s)':''}</p>`}
 h+=etRow(el);if(h)p.insertAdjacentHTML('beforeend',`<div data-tmx="1">${h}</div>`)}).observe($('#props'),{childList:true});
C.TOOLDEFS.push({name:'cad_api',description:'Ruft einen Befehl der CAD-Schnittstelle auf (get_model, list_elements, add_wall, add_room, add_opening, set_property, delete_elements, export_ifc, get_history, set_structure).',inputSchema:{type:'object',properties:{befehl:{type:'string'},args:{type:'object'}},required:['befehl']},
 execute(a){const r=C.api.call(a.befehl,a.args||{});if(!r.ok)throw new Error(r.fehler);const s=JSON.stringify(r.ergebnis);return C.ok?C.ok(s.length>4000?s.slice(0,4000)+' …':s):s}});
// Beim einbettenden Fenster melden
setTimeout(()=>{try{if(window.parent&&window.parent!==window)window.parent.postMessage({typ:'bzcad-bereit',werkzeuge:API.map(t=>t.name)},'*')}catch(e){}},0);
C.team={verlaufAuf,diff,parseMass,parsePC,mergeData,openData,fileData,variantFrom,gotoEntry,get H(){nachtrag();return H},get PC(){return PC},get CONF(){return CONF},setName,setLive,ifcText,set4D,A4,aufOpen};
