// mod:register – Register aufräumen (Christian 17.12.2026 abends): «ich erwarte, dass du da ein bisschen mitdenkst …
// das haben wir zweimal drin oder dreimal, die Daten kommen von dort und müssen wir nicht noch mal drin haben.»
// Jede Funktion an genau einem Ort (Einordnung der Knöpfe: Tabelle ORT in mod/oberflaeche.js). Hier:
// 1. «IFC importieren» (Import › Modelle): nach der Dateiwahl eine Frage – als Referenz einblenden (nicht bearbeitbar,
//    Rolle Architektur/Ingenieur/Fachplaner aus dem Inhalt) oder als eigene Bauteile übernehmen (mod/importe.js).
// 2. «Listen» (Beschriften › Listen): ein Dialog mit Registern Kosten BKP, Mengen, Apparate, Türen, Fenster, Räume,
//    Pläne, AZ, GF, Material. Die Listen selbst bleiben in ihren Modulen (austausch, mengen, sanitas, listen); hier nur
//    die gemeinsame Registerleiste darüber. Export CSV/Excel steht in der jeweiligen Liste.
// 3. «Beschriftung» (Beschriften › Darstellung): Häkchen je Beschriftungsart, Vorgabe automatisch je Massstab,
//    Häkchen übersteuern, gespeichert je Grundriss bzw. Planblatt (C.M.beschr), «Automatisch» setzt zurück.
// 4. Benutzer (C.benutzer {name, kuerzel}) kommt aus BAUZENTRO; Datei › Einstellungen zeigt ihn an.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return''};

/* ---------- Aussehen ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="rgcss">
.rgdlg{position:fixed;inset:0;background:rgba(20,30,40,.35);display:flex;align-items:center;justify-content:center;z-index:80}
.rgbox{background:#fff;border-radius:10px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-size:13px;width:min(470px,94vw)}
.rgbox h3{margin:0 0 2px;font-size:15px}.rgbox .sub{color:#666;font-size:12px;margin:0 0 10px;overflow-wrap:anywhere}
.rgopt{display:block;width:100%;text-align:left;border:1px solid #d5dbe2;background:#fff;border-radius:8px;padding:9px 12px;margin:0 0 8px;cursor:pointer;font:inherit}
.rgopt:hover,.rgopt:focus-visible{border-color:#0a84ff;background:#f3f8ff;outline:none}.rgopt b{display:block;font-size:13.5px}.rgopt small{color:#666;font-size:12px}
.rgbox .rgbz{margin:4px 0 10px;padding:6px 10px;background:#eef5ff;border:1px solid #c9dcf3;border-radius:8px;font-size:12.5px;color:#1f4d80}
.rgbox table{border-collapse:collapse;width:100%}.rgbox th{text-align:left;font-weight:500;color:#667;padding:4px 12px 4px 0;width:110px}.rgbox td{padding:4px 0;border-bottom:1px solid #eef1f4}
.rgbox .rgproto{font-size:11.5px;color:#8a6d00;text-decoration:underline dotted;margin-left:6px}.rgbox input{padding:5px 6px;border:1px solid #bbb;border-radius:4px;font:inherit;width:100%;box-sizing:border-box}
/* Listen: eine Registerleiste über der jeweiligen Liste */
#lstTabs{position:absolute;top:10px;right:10px;width:min(760px,calc(100% - 20px));box-sizing:border-box;height:38px;background:#f4f6f9;border:1px solid var(--rand,#ddd);border-bottom:0;border-radius:12px 12px 0 0;z-index:7;display:none;align-items:flex-end;gap:1px;padding:0 6px;font-size:12.5px}
body.lstOn #lstTabs{display:flex}
#lstTabs button[data-lst]{border:1px solid transparent;border-bottom:0;background:none;border-radius:7px 7px 0 0;padding:6px 9px;font:inherit;font-weight:600;color:var(--leise,#667);cursor:pointer;white-space:nowrap;margin-bottom:-1px}
#lstTabs button[data-lst]:hover{color:var(--ink,#111);background:#e8edf3}#lstTabs button[data-lst].on{background:#fff;border-color:var(--rand,#ddd);color:var(--akzent,#1f4d80)}
#lstTabs .x{margin:0 0 6px auto;border:0;background:none;font-size:18px;line-height:1;cursor:pointer;color:#666;padding:2px 6px}
body.lstOn #lsP,body.lstOn #mgp,body.lstOn #apl,body.lstOn #axp:has(.axh [data-tab="kosten"].on){top:47px!important;width:min(760px,calc(100% - 20px))!important;border-radius:0 0 12px 12px!important}
#axp:has(.axh [data-tab="kosten"].on) .axh [data-tab]:not([data-tab="kosten"]){display:none}
#axp:not(:has(.axh [data-tab="kosten"].on)) .axh [data-tab="kosten"]{display:none}
/* IFC: Laden nur noch über Import › IFC importieren, Export nur über Export › IFC */
#axp h4:has(+ .btns [data-ax="xifc"]),#axp .btns:has([data-ax="xifc"]),#axp .row2:has([data-ax="e"]),#axp .row2:has([data-ax="e"]) + p.sub,
#axp h4:has(+ .btns [data-ax="larch"]),#axp .btns:has([data-ax="larch"]),#axp .btns:has([data-ax="larch"]) + p.sub{display:none}
#axp:has(.axh [data-tab="ifc"].on) .axb::before{content:'Referenzmodelle laden: Register Import › «IFC importieren» › «Als Referenz einblenden».';display:block;color:#666;font-size:12px;margin:0 0 6px}
#impx [data-ix="ref"]{display:none}
/* Export-Menü der Kopfzeile: nur was rausgeht (Laden → Import, Kosten-CSV → Listen, BCF → Zusammenarbeit mit Externen) */
#expm [data-axe="kcsv"],#expm [data-axe="laden"],#expm [data-axe="bcf"],#expm [data-imp]{display:none!important}
/* mod:aufr Kopfzeile ohne «Export ▾»: Register Export ist der einzige Ort (das Menü #expm bleibt unsichtbar als Quelle der Knöpfe) */
header #exp{display:none!important}#expm.on{display:none!important}
/* mod:aufr Listen: nur die Registerleiste oben (mit ×), nicht noch die eigene Kopfzeile jeder Liste darunter */
body.lstOn #lsP,body.lstOn #mgp,body.lstOn #apl,body.lstOn #axp:has(.axh [data-tab="kosten"].on){bottom:38px!important}/* Statusleiste frei */
body.lstOn #lsP>.lsh,body.lstOn #mgp>.mgh,body.lstOn #apl>.aph,body.lstOn #axp:has(.axh [data-tab="kosten"].on)>.axh{display:none!important}
/* Beschriftung */
#bsxMenu{min-width:250px}#bsxMenu label{color:var(--ink,#111);font-size:12.5px;justify-content:flex-start}#bsxMenu label em{margin-left:auto;font-style:normal;font-size:10.5px;color:#8a96a3}
#bsxMenu label.hand em{color:#b06d00}#bsxMenu .bsxk{padding:2px 10px 4px;font-size:11px;color:var(--leise,#667)}
</style>`);

/* ================= Benutzer (aus BAUZENTRO) ================= */
function ini(n){const w=String(n||'').trim().split(/[\s\-_.]+/).filter(Boolean);if(!w.length)return'';if(w.length===1)return w[0].slice(0,2).toUpperCase();return w.slice(0,3).map(x=>x[0].toUpperCase()).join('')}
Object.defineProperty(C,'benutzer',{configurable:true,
 get(){const name=ls('bzcad-user');const P=C.pkGet?C.pkGet():{};return{name,kuerzel:ls('bzcad-kuerzel').trim()||String(P.gez||'').trim()||ini(name)}},
 set(v){if(!v)return;if(v.name!=null&&String(v.name).trim()){const n=String(v.name).trim().slice(0,40);if(C.team&&C.team.setName)C.team.setName(n);else ls('bzcad-user',n)}
  if(v.kuerzel!=null)ls('bzcad-kuerzel',String(v.kuerzel).trim().slice(0,4)||null);if(C.M)C.refresh&&C.refresh(false)}});
function einstellungen(edit){let d=$('#einstDlg');if(!d){d=document.createElement('div');d.id='einstDlg';d.className='rgdlg';document.body.appendChild(d);
  d.addEventListener('click',e=>{const a=e.target.closest('[data-es]');if(e.target===d||(a&&a.dataset.es==='zu')){d.style.display='none';return}if(!a)return;e.preventDefault();
   if(a.dataset.es==='edit')return einstellungen(true);
   if(a.dataset.es==='ok'){C.benutzer={name:d.querySelector('[data-esf="name"]').value,kuerzel:d.querySelector('[data-esf="kuerzel"]').value};d.style.display='none';C.say('Benutzer: '+C.benutzer.name+' ('+C.benutzer.kuerzel+'). Kürzel steht automatisch im Plankopf und in der Änderungsliste.')}});
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')d.style.display='none'})}
 const B=C.benutzer;
 d.innerHTML=edit?`<div class="rgbox"><h3>Einstellungen <span class="pk-tag">Prototyp</span></h3><p class="sub">Nur im Prototyp ohne BAUZENTRO. Im Büro kommt der Benutzer aus der Anmeldung in BAUZENTRO.</p>
 <table><tr><th>Name</th><td><input data-esf="name" value="${esc(B.name)}" placeholder="Vorname Nachname"></td></tr><tr><th>Kürzel</th><td><input data-esf="kuerzel" value="${esc(ls('bzcad-kuerzel'))}" placeholder="${esc(ini(B.name)||'automatisch aus dem Namen')}"></td></tr></table>
 <div class="btns" style="margin-top:10px"><button class="ib pri" data-es="ok">Speichern</button><button class="ib" data-es="zu">Abbrechen</button></div></div>`
 :`<div class="rgbox"><h3>Einstellungen</h3><p class="rgbz">Angemeldeter Benutzer – kommt aus BAUZENTRO.</p>
 <table><tr><th>Name</th><td data-esv="name">${esc(B.name||'–')}</td></tr><tr><th>Kürzel</th><td data-esv="kuerzel">${esc(B.kuerzel||'–')}</td></tr></table>
 <p class="sub" style="margin:8px 0 0">Das Kürzel steht automatisch im Plankopf («Gezeichnet») und in der Änderungsliste.</p>
 <div class="btns" style="margin-top:10px;align-items:center"><button class="ib pri" data-es="zu">Schliessen</button><a href="#" class="rgproto" data-es="edit">im Prototyp bearbeiten</a></div></div>`;
 d.style.display='flex'}
C.einstellungen=einstellungen;

/* ================= IFC importieren ================= */
function ifcWaehlen(){const i=document.createElement('input');i.type='file';i.accept='.ifc,.ifczip,.ifcxml,.rvt,.rfa,.pln,.pla,.tpl';i.style.display='none';i.id='rgifc';document.body.appendChild(i);
 i.onchange=()=>{const f=i.files[0];i.remove();if(f)ifcDatei(f)};i.click()}
function ifcFrage(name){return new Promise(res=>{let d=$('#ifcQ');if(d)d.remove();d=document.createElement('div');d.id='ifcQ';d.className='rgdlg';
 d.innerHTML=`<div class="rgbox" role="dialog" aria-label="IFC importieren"><h3>IFC importieren</h3><p class="sub">${esc(name)}</p>
 <button type="button" class="rgopt" data-ifcq="ref"><b>Als Referenz einblenden</b><small>z. B. Ingenieur- oder Fachplanermodell, nicht bearbeitbar – im 3D halbtransparent, für die Kollisionsprüfung</small></button>
 <button type="button" class="rgopt" data-ifcq="own"><b>Als eigene Bauteile übernehmen</b><small>bearbeitbar: Geschosse, Wände mit Schichten, Fenster, Türen, Räume – vorher Vorschau</small></button>
 <div class="btns"><button type="button" class="ib" data-ifcq="x">Abbrechen</button></div></div>`;document.body.appendChild(d);
 const fertig=v=>{d.remove();res(v)};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-ifcq]');if(e.target===d)return fertig(null);if(b)fertig(b.dataset.ifcq==='x'?null:b.dataset.ifcq)});
 d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')fertig(null)});setTimeout(()=>{const b=d.querySelector('[data-ifcq="ref"]');if(b)b.focus()},20)})}
// Rolle aus dem Inhalt: Leitungen → Fachplaner, Tragwerk ohne Räume/Fenster → Ingenieur, sonst Architektur
function rolleAus(t){const n=re=>(t.match(re)||[]).length;
 if(n(/=\s*IFC(FLOWSEGMENT|PIPESEGMENT|DUCTSEGMENT|CABLECARRIERSEGMENT|CABLESEGMENT|FLOWTERMINAL|FLOWFITTING|PIPEFITTING|DUCTFITTING)\s*\(/gi)>2)return'fach';
 const trag=n(/=\s*IFC(BEAM|COLUMN|FOOTING|REINFORCINGBAR|PILE)\s*\(/gi),arch=n(/=\s*IFC(WINDOW|DOOR|SPACE)\s*\(/gi);return trag>arch?'ing':'arch'}
const RN={arch:'Architektur',ing:'Ingenieur',fach:'Fachplaner'};
async function ifcDatei(f){const ext=(f.name.split('.').pop()||'').toLowerCase();
 if(ext!=='ifc'){if(C.importe)return C.importe.oeffnen(f);return C.say('Bitte eine IFC-Datei wählen.')}
 const a=await ifcFrage(f.name);if(!a){C.say('IFC-Import abgebrochen.');return}
 if(a==='own'){if(C.importe)C.importe.oeffnen(f);else C.say('Übernehmen nicht verfügbar (mod/importe.js fehlt).');return}
 if(!C.austausch||!C.austausch.loadIfc){C.say('Referenz nicht verfügbar (mod/austausch.js fehlt).');return}
 C.say('IFC wird als Referenz gelesen …');let buf,rolle='arch';
 try{buf=await f.arrayBuffer();rolle=rolleAus(new TextDecoder().decode(buf.slice(0,Math.min(buf.byteLength,12e6))))}catch(e){return C.say('IFC konnte nicht gelesen werden: '+(e&&e.message||e))}
 // zuerst web-ifc (mod/austausch.js: genaue Körper, «Wände übernehmen», Kollisionen); ist WASM gesperrt (CSP im claude.ai-Artifact), der eigene STEP-Leser von mod/importe.js
 try{const R0=await C.austausch.loadIfc(buf,f.name,rolle);C.refresh(true);
  C.say(`«${f.name}» als Referenz eingeblendet (${RN[rolle]}${R0&&R0.objs?', '+R0.objs.length+' Körper':''}), im 3D halbtransparent. Verwalten: Zusammenarbeit mit Externen › Referenzmodelle.`)}
 catch(e){if(await refErsatz(f,rolle))return;C.say('IFC konnte nicht gelesen werden: '+(e&&e.message||e))}}
async function refErsatz(f,rolle){if(!C.importe||!C.austausch)return false;const RF=C.austausch.REFS,n=RF.length;try{await C.importe.oeffnen(f)}catch(e){return false}
 for(let i=0;i<300;i++){const b=document.querySelector('#impx [data-ix="ref"]');if(b&&C.importe.X){b.click();break}if(!document.querySelector('#impx'))break;await new Promise(r=>setTimeout(r,100))}
 const x=document.querySelector('#impx [data-ix="zu"]');if(RF.length<=n||!RF[RF.length-1].objs.length){if(RF.length>n)RF.splice(n);if(x)x.click();return false}
 RF[RF.length-1].rolle=rolle;C.refresh(true);C.say(`«${f.name}» als Referenz eingeblendet (${RN[rolle]}, ${RF[RF.length-1].objs.length} Körper), im 3D halbtransparent. Verwalten: Zusammenarbeit mit Externen › Referenzmodelle.`);return true}
H.pbClick.unshift((k,v)=>{if(k==='ein'&&v==='ifc'){ifcWaehlen();return true}return false});
H.commands.unshift(s=>{if(/^(ifc import(ieren)?|importiere ifc|ifc laden)$/.test(s)){setTimeout(ifcWaehlen,0);return'IFC-Datei wählen – danach: als Referenz oder als eigene Bauteile.'}return null});

/* ================= Listen: ein Dialog ================= */
const LT=[['kosten','Kosten BKP'],['mengen','Mengen'],['apparate','Apparate'],['tuer','Türen'],['fenster','Fenster'],['raum','Räume'],['plan','Pläne'],['az','AZ'],['gf','GF'],['mat','Material']];
const MAT=['mw','md','mt'];
const axKosten=()=>!!$('#axp .axh [data-tab="kosten"].on');
function extraRun(label){for(const f of (C.RB&&C.RB.extra)||[]){let r;try{r=typeof f==='function'?f():f}catch(e){continue}for(const it of [].concat(r||[]))if(it&&it.label===label&&(it.tab==='Ausgabe'||it.tab==='Export')){it.run();return true}}return false}
function lstCur(){if($('#lsP')&&C.listen){const c=C.listen.cur;return MAT.includes(c)||!LT.some(x=>x[0]===c)?'mat':c}if($('#mgp'))return'mengen';if($('#apl'))return'apparate';if(axKosten())return'kosten';return null}
function lstZu(){if($('#lsP')&&C.listen)C.listen.schliessen();const m=$('#mgp [data-mgx="x"]');if(m)m.click();const a=$('#apl [data-apl="x"]');if(a)a.click();if(axKosten()){const x=$('#axp [data-ax="close"]');if(x)x.click()}stripUpd()}
let LLAST=ls('bzcad-lst')||'kosten',LMAT='mw';
function lstOffen(id){id=id||LLAST;if(!LT.some(x=>x[0]===id))id='kosten';if(lstCur()===id)return;lstZu();LLAST=id;ls('bzcad-lst',id);
 if(id==='kosten'){if(C.austausch)C.austausch.openAx('kosten')}
 else if(id==='mengen')extraRun('Mengen');
 else if(id==='apparate')extraRun('Apparate');
 else if(C.listen)C.listen.oeffnen(id==='mat'?LMAT:id);
 stripUpd();C.RB&&C.RB.render&&C.RB.render()}
function strip(){let s=$('#lstTabs');if(!s){s=document.createElement('div');s.id='lstTabs';s.setAttribute('role','tablist');$('#view').appendChild(s);
  s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.lst)lstOffen(b.dataset.lst);else if(b.classList.contains('x'))lstZu()});
  s.addEventListener('pointerdown',e=>e.stopPropagation())}return s}
let SK='';
function stripUpd(){const cur=lstCur();document.body.classList.toggle('lstOn',!!cur);if(!cur){SK='';return}if(cur==='mat'&&C.listen&&C.listen.cur)LMAT=C.listen.cur;
 const k=cur;if(k===SK&&$('#lstTabs'))return;SK=k;const s=strip();
 s.innerHTML=LT.map(([id,n])=>`<button type="button" role="tab" data-lst="${id}" class="${id===cur?'on':''}" aria-selected="${id===cur}">${esc(n)}</button>`).join('')+'<button type="button" class="x" title="Listen schliessen">×</button>'}
{const v=$('#view');let axo=null;
 new MutationObserver(()=>{const ax=$('#axp');if(ax&&(!axo||axo.el!==ax)){if(axo)axo.mo.disconnect();const mo=new MutationObserver(stripUpd);mo.observe(ax,{childList:true});axo={el:ax,mo}}stripUpd()}).observe(v,{childList:true})}
document.addEventListener('change',e=>{if(e.target&&e.target.dataset&&e.target.dataset.lssel!==undefined)setTimeout(stripUpd,0)});
H.refresh.push(stripUpd);
if(C.RB)C.RB.extra.push(()=>({tab:'Beschriften',group:'Listen',icon:'<path d="M4 4h16v16H4z"/><path d="M4 9h16M4 14h16M10 4v16"/>',label:'Listen',
 title:'Listen – Kosten nach BKP, Mengen, Apparate, Tür-, Fenster-, Raum-, Plan-, AZ-, GF- und Materiallisten in einem Fenster; Export CSV/Excel in der jeweiligen Liste',
 run(){lstCur()?lstZu():lstOffen()},on:()=>!!lstCur()}));
C.listenDialog={offen:lstOffen,zu:lstZu,get cur(){return lstCur()},TABS:LT};

/* ================= Beschriftung ein-/ausblenden ================= */
const KAT=[['mass','Massketten'],['oeff','Fenster/Türen'],['rname','Raumname'],['rstempel','Raumstempel (Nr., Fläche)'],['bb','Baubeschrieb (B/W/D)'],
 ['koten','Koten'],['bauteil','Bauteiltexte (Aufbauten, Treppe)'],['texte','Freie Texte'],['achsen','Achsen'],['wolken','Wolken']];
let INVP=null;
const vkey=()=>INVP||C.viewMode==='layout'?'p:'+(C.M.curSheet||''):'l:'+C.M.cur;
// Vorgabe je Massstab (Leitbild: Darstellung automatisch). Was der Kern je Massstab ohnehin weglässt (Raumstempel 1:200), bleibt weg.
function auto(k,sc){if(sc>=200&&(k==='oeff'||k==='bauteil'||k==='bb'))return false;return true}
const stOf=key=>(C.M&&C.M.beschr&&C.M.beschr[key])||null;
function isOn(k,key,sc){const st=stOf(key||vkey());if(st&&st[k]!==undefined)return !!st[k];return auto(k,sc==null?C.scale:sc)}
function offSet(){const S=new Set();for(const [k] of KAT)if(!isOn(k,null,C.scale))S.add(k);return S}
function stamps(svg){const out=new Set();for(const t of svg.querySelectorAll('text[data-tx^="r:"][data-tx$=":name"]')){const g=t.parentElement;if(g&&g.tagName==='g'&&g!==svg&&!g.hasAttribute('data-id'))out.add(g)}return out}
function anwenden(svg,off){const rm=el=>{if(el&&el.parentNode)el.parentNode.removeChild(el)},all=s=>svg.querySelectorAll(s);
 if(off.has('oeff')){const ids=new Set((C.M.open||[]).map(o=>o.id));for(const t of all('g[data-id] text')){const g=t.closest('[data-id]');if(g&&ids.has(g.dataset.id))rm(t)}}
 if(off.has('rstempel')||off.has('bb')||off.has('rname')){
  for(const g of stamps(svg)){const K=[...g.children],role=new Map();
   K.forEach((el,i)=>{if(role.has(el)||el.tagName!=='text')return;const tx=el.textContent.trim(),d=el.dataset.tx||'';
    if(/:name$/.test(d)){role.set(el,'rname');return}
    if(/^(B|W|D)$/.test(tx)&&K[i+1]){role.set(el,'bb');role.set(K[i+1],'bb');return}
    if(/^(BF|FF)$/.test(tx)&&K[i+1]){role.set(el,'rstempel');role.set(K[i+1],'rstempel');return}
    if(/:(b|w|d)$/.test(d)){role.set(el,'bb');return}});
   for(const el of K){const r=role.get(el)||'rstempel';if(off.has(r))rm(el)}}
  if(off.has('rname'))for(const t of all('text[data-tx^="r:"][data-tx$=":name"]'))rm(t);
  if(off.has('bb'))for(const t of all('text[data-tx^="r:"][data-tx$=":b"],text[data-tx^="r:"][data-tx$=":w"],text[data-tx^="r:"][data-tx$=":d"]'))rm(t)}
 const S={koten:'[data-hk],[data-geokote]',bauteil:'[data-aufk],[data-auftab],[data-tyu],[data-d50="2sa"],[data-d50="podest"],[data-d50="tv"],[data-rw] text',
  texte:'text[data-tx^="t:"]',achsen:'[data-fang="achse"],[data-raster],[data-rgspan]',wolken:'.pa-wolke'};
 for(const [k,sel] of Object.entries(S))if(off.has(k))for(const el of all(sel))rm(el)}
H.planPost=H.planPost||[];
H.planPost.push(()=>{if(!C.M||C.viewMode!=='plan')return;const off=offSet();if(off.size)try{anwenden(C.svg,off)}catch(e){console.warn('Beschriftung',e)}});
let VXOK=false;
function vxHaken(){const VX=C.VX;if(VXOK||!VX)return;VXOK=true;
 const g0=VX.gx;VX.gx=(k,e)=>{const g=g0?g0(k,e):null;if(k==='dims'&&C.M&&C.viewMode==='plan'&&!isOn('mass'))return Object.assign({},g||{},{hide:true});return g};
 const k0=VX.key;VX.key=()=>(k0?k0():'')+'/bsx:'+JSON.stringify(stOf('p:'+(C.M&&C.M.curSheet||''))||'');
 const i0=VX.vpIn,o0=VX.vpOut;VX.vpIn=vp=>{INVP=vp||true;if(i0)i0(vp)};VX.vpOut=()=>{if(o0)o0();INVP=null}}
vxHaken();H.start.push(vxHaken);
function ortName(){if(C.viewMode==='layout'){const S=C.shCur&&C.shCur();return S?'Plan '+S.nr+' '+S.name:'Planblatt'}const l=C.lvOf(C.M.cur);return'Grundriss '+(l?l.name:'')+' · 1:'+C.scale}
function menuZeichnen(){const m=$('#bsxMenu');if(!m)return;const key=vkey(),st=stOf(key)||{},elev=C.viewMode!=='plan'&&C.viewMode!=='layout';
 m.innerHTML=`<h5>Beschriftung</h5><div class="bsxk">${esc(ortName())}${elev?' – gilt im Grundriss und auf Planblättern':''}</div>`+
  KAT.map(([k,n])=>{const hand=st[k]!==undefined;return`<label class="${hand?'hand':''}"><input type="checkbox" data-bsx="${k}" ${isOn(k,key)?'checked':''}> ${esc(n)}<em>${hand?'von Hand':'auto'}</em></label>`}).join('')+
  `<hr><button type="button" data-bsxauto="1" ${Object.keys(st).length?'':'disabled'}>Automatisch<small>Vorgabe je Massstab, Häkchen von Hand zurücksetzen</small></button>`}
function menuAuf(){let m=$('#bsxMenu');if(!m){m=document.createElement('div');m.id='bsxMenu';m.className='rbmenu';m.setAttribute('role','menu');document.body.appendChild(m);
  m.addEventListener('change',e=>{const k=e.target.dataset.bsx;if(!k)return;const M=C.M,key=vkey();M.beschr=M.beschr||{};const st=M.beschr[key]=M.beschr[key]||{};st[k]=e.target.checked;C.commit();menuZeichnen()});
  m.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-bsxauto]');if(!b)return;const M=C.M;if(M.beschr){delete M.beschr[vkey()]}C.commit();menuZeichnen();C.say('Beschriftung wieder automatisch (je Massstab).')})}
 menuZeichnen();const b=[...document.querySelectorAll('#rb .rbb')].find(x=>/^Beschriftung ein/.test(x.title));const r=b?b.getBoundingClientRect():{left:200,bottom:120};
 m.style.left=Math.min(r.left,innerWidth-270)+'px';m.style.top=(r.bottom+4)+'px';m.classList.add('on')}
const menuZu=()=>{const m=$('#bsxMenu');if(m)m.classList.remove('on')};
document.addEventListener('click',e=>{if(!e.target.closest||e.target.closest('#bsxMenu,.rbb[title^="Beschriftung ein"]'))return;menuZu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menuZu()});
H.refresh.push(()=>{const m=$('#bsxMenu');if(m&&m.classList.contains('on')&&!m.contains(document.activeElement))menuZeichnen()});
if(C.RB)C.RB.extra.push(()=>({tab:'Beschriften',group:'Darstellung',icon:'<path d="M4 7V5h12v2M10 5v14M7 19h6"/><path d="M15 13l2 2 4-4"/>',label:'Beschriftung',
 title:'Beschriftung ein-/ausblenden: Massketten, Fenster/Türen, Raumname, Raumstempel, Baubeschrieb, Koten, Texte, Achsen, Wolken – automatisch je Massstab',
 run(){const m=$('#bsxMenu');if(m&&m.classList.contains('on'))menuZu();else menuAuf()},on:()=>!!stOf(vkey())}));
C.beschriftung={KAT,isOn,auto,offen:menuAuf,zu:menuZu,set(k,v){const M=C.M,key=vkey();M.beschr=M.beschr||{};(M.beschr[key]=M.beschr[key]||{})[k]=!!v;C.commit()},automatisch(){if(C.M.beschr)delete C.M.beschr[vkey()];C.commit()}};
H.commands.push(s=>{const m=s.match(/^(massketten|masse|fensterbeschriftung|raumnamen?|raumstempel|baubeschrieb|koten|texte|achsen|wolken) (aus|ein)(blenden)?$/);if(!m)return null;
 const k={massketten:'mass',masse:'mass',fensterbeschriftung:'oeff',raumname:'rname',raumnamen:'rname',raumstempel:'rstempel',baubeschrieb:'bb',koten:'koten',texte:'texte',achsen:'achsen',wolken:'wolken'}[m[1]];
 C.beschriftung.set(k,m[2]==='ein');return (KAT.find(x=>x[0]===k)||[,k])[1]+' '+(m[2]==='ein'?'eingeblendet':'ausgeblendet')+' ('+ortName()+'). Beschriften › Beschriftung › «Automatisch» setzt zurück.'});
// mod:aufr Ctrl+P = Drucken / PDF (wie bisher über Export › Drucken; die Kopfzeile hat kein «Export ▾» mehr)
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='p'){const b=document.querySelector('#expm [data-ex="print"]');if(!b)return;e.preventDefault();e.stopPropagation();b.click()}},true);
