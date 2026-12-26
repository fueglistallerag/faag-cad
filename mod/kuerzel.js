// mod:kuerzel – Revit-Tastenkürzel und Kontextleiste (Christian 20.12.2026, verbindlich)
//  1. Zweibuchstaben-Kürzel wie Revit (WA, DR, MV, HH, ZA, SE …): zweite Taste innerhalb 1 s. Nur wenn kein Eingabefeld aktiv ist
//     und kein Werkzeug gerade eine Zahl erwartet (mod/eingabe.js: Ziffern/Einheiten nie Kürzel). Eine Einzeltaste (W = Wand) wirkt
//     sofort, wenn sie kein Anfang eines Zweierkürzels ist; sonst nach der zweiten Taste, nach 600 ms ohne Folgetaste, bei einem Klick
//     oder einer anderen Taste. Testhilfe: C.kuerzel.aufloesen() (tests/hilfe.cjs ruft sie vor jedem evaluate/Klick).
//     Strg+Shift+K: Liste aller Kürzel, je Benutzer änderbar (localStorage bzcad-tastenkuerzel[-Kürzel]), Import Revit KeyboardShortcuts.xml.
//     Tooltip jedes Werkzeugknopfs nennt das Kürzel. Ersetzt die Zweitasten-Logik aus mod/plankopf2.js (dort abgeschaltet).
//  2. Kontextleiste: Werkzeug oder Element gewählt → die linke Leiste (Pläne/Ansichten) gleitet zur Seite und zeigt die Optionen
//     (das frühere abgesetzte Menü #topt wohnt jetzt dort: Wand zusammenstellen, Fenster-/Tür-Vorlage, Treppe, Raum …).
//     Gewähltes Element: Wand = Wand zusammenstellen (ändert den Typ der Wand), Fenster/Tür = Vorlage, Treppe = Breite, Raum = Name/Nutzung.
//     Esc oder «‹ Pläne» bringt die Pläne zurück. Keine Breite verloren.
import './kuerzel-liste.js';
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const L=C.kuerzelListe;// Befehlsliste (mod/kuerzel-liste.js)

/* ================================================================ Kürzel je Benutzer */
const lsKey=()=>'bzcad-tastenkuerzel'+(C.benutzer&&C.benutzer.kuerzel?'-'+C.benutzer.kuerzel:'');// BZ_SERVER: später pro Benutzer auf dem Server
function eigene(){try{return JSON.parse(localStorage.getItem(lsKey())||'{}')||{}}catch(e){return{}}}
function eigeneSet(o){try{localStorage.setItem(lsKey(),JSON.stringify(o))}catch(e){}MAP=null}
let MAP=null;// Code → Befehl
function codesOf(c){const o=eigene();return o[c.id]?o[c.id].slice():c.codes.slice()}
function map(){if(MAP)return MAP;MAP=new Map();for(const c of L.CMDS)for(const k of codesOf(c))if(/^[A-Z]{2}$/.test(k)&&!MAP.has(k))MAP.set(k,c);return MAP}
const isPrefix=k=>{for(const code of map().keys())if(code[0]===k.toUpperCase())return true;return false};

/* ================================================================ Tasten */
const SYN=new WeakSet();
let PEND=null,LASTNUM=0;
const isInput=t=>!!(t&&t.matches&&(t.matches('input,select,textarea')||t.isContentEditable));
function blockiert(e){
 if(C.eingabe&&C.eingabe.BOX)return true;
 const B=C.bearbeiten&&C.bearbeiten.DRAG,D=C.praezis&&C.praezis.DF;if((B&&B.buf)||(D&&D.buf))return true;// Zahlen-Puffer beim Ziehen
 if(C.kontext&&(C.kontext.MODE||C.kontext.MENU))return true;// Verschieben/Drehen: Zahl in die Befehlszeile; Menü offen
 if(C.treppe3&&(C.treppe3.RT||C.treppe3.AL))return true;
 if(/^[mc]$/i.test(e.key)&&performance.now()-LASTNUM<1500&&C.tool&&C.tool!=='sel')return true;// «9.23 m»
 if(document.getElementById('kxDel')||$('.kimodal.on')||$('#help.on')||$('#list.on')||$('#kzDlg.on'))return true;
 return false}
function aufloesen(){if(!PEND)return false;const k=PEND.k;clearTimeout(PEND.tm);PEND=null;
 const ev=new KeyboardEvent('keydown',{key:k,code:'Key'+k.toUpperCase(),bubbles:true,cancelable:true});SYN.add(ev);
 (document.activeElement&&document.activeElement!==document.body&&!isInput(document.activeElement)?document.activeElement:document.body).dispatchEvent(ev);return true}
function tip(t){let d=$('#pk2kb');if(!d){d=document.createElement('div');d.id='pk2kb';d.style.cssText='position:fixed;left:50%;top:84px;transform:translateX(-50%);background:#16181d;color:#fff;font:600 13px Arial,sans-serif;padding:5px 12px;border-radius:6px;z-index:70;pointer-events:none';document.body.appendChild(d)}
 d.textContent=t;d.style.display='block';clearTimeout(tip.t);tip.t=setTimeout(()=>{d.style.display='none'},1400)}
function ausfuehren(c,code){tip(code+' '+c.name);try{c.run()}catch(err){console.warn(err);C.say('Kürzel '+code+': '+err.message)}}
function onKey(e){
 if(SYN.has(e))return;
 if((e.ctrlKey||e.metaKey)&&e.shiftKey&&!e.altKey&&(e.key==='K'||e.key==='k')){e.preventDefault();e.stopImmediatePropagation();aufloesen();dlgAuf();return}
 if(e.key==='Escape'&&$('#kzDlg.on')){e.preventDefault();e.stopImmediatePropagation();dlgZu();return}
 if(isInput(e.target)){if(PEND)aufloesen();return}
 if(/^[0-9.,\-]$/.test(e.key))LASTNUM=performance.now();
 const letter=e.key&&e.key.length===1&&/[a-z]/i.test(e.key);
 if(!letter||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.repeat){if(PEND&&!['Shift','Control','Alt','Meta'].includes(e.key))aufloesen();return}
 if($('#kzDlg.on'))return;
 const k=e.key.toLowerCase();
 if(PEND){const code=(PEND.k+k).toUpperCase(),c=map().get(code);
  if(c){clearTimeout(PEND.tm);PEND=null;e.preventDefault();e.stopImmediatePropagation();ausfuehren(c,code);return}
  aufloesen()}
 if(blockiert(e))return;
 if(isPrefix(k)){e.preventDefault();e.stopImmediatePropagation();PEND={k,tm:setTimeout(aufloesen,600)}}}
window.addEventListener('keydown',onKey,true);// mod/index.js lädt dieses Modul zuerst: vor allen anderen Tastenhaken
window.addEventListener('pointerdown',()=>{if(PEND)aufloesen()},true);// Klick = die Einzeltaste war gemeint

/* ================================================================ Liste / Ändern (Strg+Shift+K) */
let DLGQ='',IMPRES='';
function dlgAuf(){let d=$('#kzDlg');if(!d){d=document.createElement('div');d.id='kzDlg';d.className='kzmodal';document.body.appendChild(d);
  d.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target===d)dlgZu()});
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();dlgZu()}if(e.key==='Enter'&&e.target.dataset.kzc)e.target.blur()});
  d.addEventListener('input',e=>{if(e.target.id==='kzQ'){DLGQ=e.target.value;filter()}});
  d.addEventListener('change',e=>{const t=e.target;if(t.dataset.kzc)codeSet(t.dataset.kzc,t.value);if(t.id==='kzFile'&&t.files[0]){const f=t.files[0];t.value='';f.text().then(x=>{IMPRES=importXml(x);dlgUI();C.say(IMPRES.replace(/<[^>]+>/g,' '))})}});
  d.addEventListener('click',e=>{const b=e.target.closest('[data-kzd]');if(!b)return;const a=b.dataset.kzd;
   if(a==='zu')dlgZu();if(a==='std'){eigeneSet({});IMPRES='Alle Kürzel auf Standard (Revit) zurückgesetzt.';dlgUI()}if(a==='imp')$('#kzFile').click()})}
 dlgUI();d.classList.add('on');setTimeout(()=>{const q=$('#kzQ');if(q)q.focus()},20)}
function dlgZu(){const d=$('#kzDlg');if(d)d.classList.remove('on')}
function konflikte(){const z=new Map();for(const c of L.CMDS)for(const k of codesOf(c)){if(!z.has(k))z.set(k,[]);z.get(k).push(c)}return z}
function dlgUI(){const d=$('#kzDlg');if(!d)return;const o=eigene(),K=konflikte();
 let h=`<div><h2>Tastenkürzel</h2><p class="sub">Zwei Buchstaben kurz nacheinander tippen (wie Revit). Ändern: Feld anklicken, z. B. «WA» oder «WA, WW», Enter. Gilt für dich auf diesem Gerät.</p>
 <div class="kzbar"><input id="kzQ" placeholder="Befehl oder Kürzel suchen" value="${esc(DLGQ)}"><button class="ib" data-kzd="imp" title="Revit: Ansicht › Benutzeroberfläche › Tastaturbefehle › Exportieren">Revit-Datei importieren (KeyboardShortcuts.xml)</button><button class="ib" data-kzd="std">Standard</button><button class="ib pri" data-kzd="zu">Schliessen</button><input type="file" id="kzFile" accept=".xml,text/xml" style="display:none"></div>
 ${IMPRES?`<div class="kzimp" id="kzImpRes">${IMPRES}</div>`:''}<div class="kzscr"><table class="kzt">`;
 for(const g of L.GRUPPEN){h+=`<tr class="kzg"><th colspan="3">${esc(g)}</th></tr>`;
  for(const c of L.CMDS.filter(x=>x.grp===g)){const cs=codesOf(c),dup=cs.filter(k=>(K.get(k)||[]).length>1);
   h+=`<tr data-kzrow="${c.id}"><td>${esc(c.name)}${c.info?`<small>${esc(c.info)}</small>`:''}</td><td><input data-kzc="${c.id}" value="${esc(cs.join(', '))}" class="${o[c.id]?'eig':''}${dup.length?' dup':''}" title="${dup.length?'Doppelt: '+dup.join(', ')+' – gilt für den ersten Befehl in der Liste':'Kürzel, mit Komma getrennt'}"></td><td class="std">${o[c.id]?'Standard: '+esc(c.codes.join(', ')):''}</td></tr>`}}
 h+=`<tr class="kzg"><th colspan="3">Sondertasten</th></tr>`+L.SONDER.map(([k,t])=>`<tr><td>${esc(t)}</td><td><kbd>${esc(k)}</kbd></td><td></td></tr>`).join('');
 d.innerHTML=h+'</table></div></div>';filter()}
function filter(){const q=DLGQ.toLowerCase().trim();document.querySelectorAll('#kzDlg tr[data-kzrow]').forEach(r=>{const t=(r.textContent+' '+(r.querySelector('input')||{}).value).toLowerCase();r.style.display=!q||t.includes(q)?'':'none'})}
function codeSet(id,v){const c=L.CMDS.find(x=>x.id===id);if(!c)return;const cs=String(v).toUpperCase().split(/[\s,;\/#]+/).filter(Boolean);
 const bad=cs.filter(k=>!/^[A-Z]{2}$/.test(k));if(bad.length){IMPRES='«'+esc(bad.join(', '))+'»: ein Kürzel hat genau zwei Buchstaben (A–Z).';dlgUI();return}
 const o=eigene();if(cs.join()===c.codes.join())delete o[id];else o[id]=cs;eigeneSet(o);IMPRES='«'+esc(c.name)+'»: '+(cs.length?esc(cs.join(', ')):'kein Kürzel')+'.';dlgUI();titel(true)}
// Revit KeyboardShortcuts.xml: <ShortcutItem CommandName="Wall" CommandId="ID_OBJECTS_WALL" Shortcuts="WA#WW" Paths="…"/>
function importXml(txt){let doc;try{doc=new DOMParser().parseFromString(txt,'application/xml')}catch(e){doc=null}
 if(!doc||doc.querySelector('parsererror'))return 'Die Datei ist kein gültiges XML.';
 const items=[...doc.getElementsByTagName('ShortcutItem')];if(!items.length)return 'Keine Revit-Tastaturbefehle gefunden (ShortcutItem fehlt).';
 const o=eigene(),neu={},unb=[],kurz=[];let n=0;
 for(const it of items){const sc=(it.getAttribute('Shortcuts')||'').trim();if(!sc)continue;const name=it.getAttribute('CommandName')||'',cid=it.getAttribute('CommandId')||'';
  const c=L.revitBefehl(cid,name);const cs=sc.toUpperCase().split('#').map(s=>s.trim()).filter(Boolean);
  if(!c){unb.push(name||cid);continue}
  const ok=cs.filter(k=>/^[A-Z]{2}$/.test(k));cs.filter(k=>!/^[A-Z]{2}$/.test(k)).forEach(k=>kurz.push(k+' ('+(name||cid)+')'));
  if(!ok.length)continue;(neu[c.id]=neu[c.id]||[]).push(...ok);n++}
 for(const [id,cs] of Object.entries(neu))o[id]=[...new Set(cs)];eigeneSet(o);titel(true);
 return `<b>${n} Revit-Befehle übernommen</b> (${Object.keys(neu).length} unserer Befehle).`+(unb.length?`<br>Unbekannt, nicht übernommen (${unb.length}): ${esc(unb.slice(0,12).join(', '))}${unb.length>12?' …':''}`:'')+(kurz.length?`<br>Nur Kürzel mit genau zwei Buchstaben: ${esc(kurz.slice(0,8).join(', '))} übersprungen.`:'')}

/* ================================================================ Tooltips */
let TTT=0;
function titel(force){if(force){MAPV++}clearTimeout(TTT);TTT=setTimeout(titel0,0)}
let MAPV=0;
function titel0(){document.querySelectorAll('#rb [data-t]').forEach(b=>{const t=b.dataset.t,tt=C.TOOLS.find(x=>x[0]===t);
  if(b.dataset.kzv===String(MAPV)&&b.title===b.dataset.kzt)return;
  if(b.title!==b.dataset.kzt)b.dataset.kzBase=(b.title||'').replace(/\s*\([^()]{0,3}\)\s*$/,'');
  const cs=[];for(const [k,c] of map())if(c.tool===t)cs.push(k);
  const one=tt&&tt[2];const s=[cs.length?'Kürzel '+cs.join(' / '):'',one?'Taste '+one:''].filter(Boolean).join(' · ');
  b.title=(b.dataset.kzBase||(tt?tt[1]:t))+(s?' – '+s:'');b.dataset.kzt=b.title;b.dataset.kzv=String(MAPV)})}

/* ================================================================ Kontextleiste */
let CTXOFF=null,CTXKEY=null,SELW=null,WT0=null;
const KN={wall:'Wand',open:'Öffnung',room:'Raum',stair:'Treppe'};
const OPTAN=['plan','schnitt','ansicht','d3','beide'];// mod:spalte Aufbau und Vorlage auch in Schnitt, Fassade und 3D
function selEl(){if(C.tool!=='sel'||!OPTAN.includes(C.viewMode)||!C.sel||C.hl.size)return null;const id=C.sel,k=C.kindOf(id),el=C.findAny(id);
 if(!el||!['wall','open','room','stair'].includes(k))return null;if(k==='open'&&!['fenster','tuer'].includes(el.kind))return null;return{id,k,el}}
let VOFF=null;// Vorlagenliste offen für dieses Bauteil
function elTitel(s){if(s.k==='stair'&&C.treppenloch&&C.treppenloch.an())return'Treppenloch';if(s.k==='wall'){const t=C.WT[s.el.type];return 'Wand '+(t?t.kurz||s.el.type:s.el.type)}if(s.k==='open')return s.el.kind==='fenster'?'Fenster':'Tür';if(s.k==='room')return 'Raum '+(s.el.name||'');return 'Treppe'}
// Optionen des gewählten Elements (in #topt, über HOOKS.toolOpt)
function elOpt(){const s=selEl();
 if(!s||s.k!=='wall'){if(SELW){SELW=null;if(WT0&&C.WT[WT0])C.wtype=WT0;WT0=null}}
 if(!s)return '';
 if(s.k==='wall'){const w=s.el;
  if(SELW&&SELW.id===w.id&&C.wtype!==SELW.type&&C.WT[C.wtype]&&w.type!==C.wtype){const k=C.wtype;w.type=k;queueMicrotask(()=>{C.commit();C.say('Wand '+(C.WT[k].kurz||k)+' – '+C.WT[k].name+'.')})}
  if(!SELW||SELW.id!==w.id){if(!SELW)WT0=C.wtype}
  if(C.WT[w.type])C.wtype=w.type;SELW={id:w.id,type:C.wtype};
  const bx=(H.wtBox||[]).map(f=>f('wall')).find(Boolean);
  return (bx?bx.replace('Wand zusammenstellen','Diese Wand'):'')}
 if(s.k==='open'){const o=s.el,T=o.kind==='fenster'?C.FTPL:C.TTPL;
  // mod:spalte: gewählte Vorlage oben, die ganze Liste erst auf Klick; Masse und Anschlag stehen einmal, in den Eigenschaften darunter
  const auf=VOFF===o.id,akt=T.find(t=>t.id===o.tpl),kn=t=>`<button class="tpl ${t.id===o.tpl?'on':''}" data-kzft="${esc(t.id)}">${esc(t.name)}${t.sill!=null&&o.kind==='fenster'?`<small>Brüstung ${Math.round(t.sill*100)} cm</small>`:''}</button>`;
  return `<h4>Vorlage</h4>`+(auf?T.map(kn).join(''):akt?kn(akt):'')+`<button class="kzmehr" data-kzvl="${esc(o.id)}">${auf?'Liste schliessen ▴':akt?'Andere Vorlage ▾':'Freie Masse · Vorlage wählen ▾'}</button>`}
 if(s.k==='room'){const r=s.el;return `<div class="kzrow"><label style="flex:1">Name <input data-kzf="rn" value="${esc(r.name||'')}" style="width:100%"></label></div><div class="kzchips" title="Nutzung (SIA 416)">`+Object.keys(C.NUTZ||{}).map(n=>`<button class="${r.nutz===n?'on':''}" data-kznutz="${esc(n)}" title="${esc(C.NUTZ[n])} nach SIA 416">${esc(n)}</button>`).join('')+'</div>'}
 return ''}
H.toolOpt.push(t=>t==='sel'?elOpt():'');
function ctxClick(e){const b=e.target.closest('[data-kzft],[data-kznutz],[data-kzvl]');if(!b)return;const s=selEl();if(!s)return;
 if(b.dataset.kzvl){VOFF=VOFF===b.dataset.kzvl?null:b.dataset.kzvl;C.toolOpt();return}
 if(b.dataset.kznutz){s.el.nutz=b.dataset.kznutz;C.commit();C.toolOpt();return}
 const o=s.el,v=b.dataset.kzft;if(v===o.tpl&&VOFF!==o.id){VOFF=o.id;C.toolOpt();return}VOFF=null;if(vorlage(o,v)){C.toolOpt();C.say((o.kind==='fenster'?'Fenster: ':'Tür: ')+(o.kind==='fenster'?C.FTPL:C.TTPL).find(t=>t.id===v).name+'.')}}
// Vorlage wechseln: ein Weg für linke Spalte, Rechtsklick und Leiste
function vorlage(o,v){let T=(o.kind==='fenster'?C.FTPL:C.TTPL).find(t=>t.id===v);if(!T)return false;
 const w=C.findAny(o.wall);if(o.kind==='tuer')T=C.tuerRoh(w,T,{leibd:o.leibd,ans:o.ans||0,bl:o.bl});/* mod:leibung */const f=w&&C.fitOpening?C.fitOpening(w,o.t,T.w,o):{t:o.t};
 const hg=o.hinge,sw=o.swing;if(T.dg)o.dg=1;else delete o.dg;Object.assign(o,{tpl:T.id,w:T.w,h:T.h,art:undefined,oa:undefined,lauf:undefined,tief:undefined},o.kind==='fenster'?{sill:T.sill}:{sill:T.sill||0},T.x||{});if(o.kind==='fenster')C.rahmenverb.dazu(o);/* mod:rahmenverb */if(hg)o.hinge=hg;if(sw)o.swing=sw;(H.openFit||[]).forEach(g=>g(o));if(f&&f.t!=null)o.t=f.t;/* mod:phasen2 Typ tauschen: Reste der alten Vorlage weg, Lage und Anschlag bleiben */C.commit();return true}/* breiter als der Platz: openFit (mod:waende2) begrenzt und sagt es */
C.vorlage=vorlage;
function ctxChange(e){const i=e.target.closest('[data-kzf]');if(!i)return;const s=selEl();if(!s)return;const f=i.dataset.kzf;
 if(f==='rn'){s.el.name=i.value.trim()||s.el.name;C.commit();C.toolOpt();return}
 C.toolOpt()}
function ctxEnsure(){let c=$('#kzCtx');if(c)return c;const pb=$('#pb');if(!pb)return null;
 c=document.createElement('div');c.id='kzCtx';c.innerHTML='<div class="kzch"><button type="button" class="kzback" data-kzback title="Zurück zu Plänen und Ansichten (Esc)">‹ Pläne</button><b class="kzct"></b></div><div class="kzcb"></div>';
 pb.insertBefore(c,pb.firstChild);const o=document.createElement('button');o.type='button';o.id='kzOpen';o.dataset.kzopen='';pb.insertBefore(o,c.nextSibling);
 c.querySelector('[data-kzback]').addEventListener('click',()=>{CTXOFF=CTXKEY;ctxUpdate()});o.addEventListener('click',()=>{CTXOFF=null;ctxUpdate()});
 const t=$('#topt');if(t){c.querySelector('.kzcb').appendChild(t);t.addEventListener('click',ctxClick);t.addEventListener('change',ctxChange);t.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-kzf]')){e.preventDefault();e.stopPropagation();e.target.blur()}})}
 return c}
// mod:spalte (Christian 26.12.2026: «dann muss ich es rechts nicht auch nochmal haben»): alles zum Gewählten steht links, in jeder Ansicht
function ctxState(){const t=$('#topt');const vm=C.viewMode;if(!t)return null;
 if(C.tool&&C.tool!=='sel'){if(vm!=='plan'&&vm!=='d3'||!t.innerHTML.trim())return null;const tt=C.TOOLS.find(x=>x[0]===C.tool);return{key:'t:'+C.tool,titel:tt?tt[1]:C.tool}}
 let x=null;if(!C.sel)for(const f of H.auswahl||[])if(x=f())break;/* eigene Auswahl eines Moduls ohne C.sel, z. B. Kamera */
 if(OPTAN.includes(vm)&&(C.sel||x||C.hl.size>1)||C.sel&&C.blattEdit&&C.blattEdit.cur(vm)/* Detailblatt 1:20 */){const s=selEl(),p=$('#props .ttl');return{key:'e:'+(C.sel||x||'mehrere'),el:1,titel:s?elTitel(s):p?p.textContent:'Auswahl'}}
 return vm==='plan'&&t.innerHTML.trim()?{key:'t:sel',titel:'Optionen'}:null}
let ctxBusy=false;
function ctxUpdate(){if(ctxBusy)return;const c=ctxEnsure();if(!c)return;const st=ctxState(),pb=$('#pb');
 if(!st||st.key!==CTXKEY){if(CTXOFF&&(!st||st.key!==CTXOFF))CTXOFF=null}
 CTXKEY=st?st.key:null;const on=!!st&&CTXOFF!==st.key;
 if(on){const tt=c.querySelector('.kzct');if(tt.textContent!==st.titel)tt.textContent=st.titel}
 const op=$('#kzOpen');if(op){op.style.display=st&&!on?'':'none';/* mod:spalte */if(st)op.textContent='Optionen: '+st.titel+' ›'}
 if(pb.classList.contains('kzon')!==on){pb.classList.toggle('kzon',on);if(on)pb.scrollTop=0}
 (H.ctxNeu||[]).forEach(f=>f(st,on))}
let SELK=null;
function selWatch(){const s=selEl(),k=s?s.id+'|'+(s.k==='wall'?s.el.type:''):null;if(k!==SELK){SELK=k;if(C.tool==='sel'){ctxBusy=true;try{C.toolOpt()}finally{ctxBusy=false}}}ctxUpdate()}
(C.HOOKS.vorWahl=C.HOOKS.vorWahl||[]).unshift(()=>selWatch());// mod:tempo linke Spalte vor dem Zeichnen umstellen

/* ================================================================ temporär ausblenden / isolieren, feine Linien, Zoom zurück, Fang einmalig */
const TMP={hide:new Set(),iso:null,rh:false};
function tmpCss(){let st=$('#kzTmpCss');if(!st){st=document.createElement('style');st.id='kzTmpCss';document.head.appendChild(st)}
 const q=id=>`[data-id="${CSS.escape(id)}"]`,r=TMP.rh?'{opacity:.28;outline:none}':'{display:none}';let css='';
 if(TMP.hide.size)css+=[...TMP.hide].map(id=>'#svg '+q(id)).join(',')+r;
 if(TMP.iso)css+=`#svg [data-id]:not(:is(${[...TMP.iso].map(q).join(',')||'[data-x]'}))`+r;
 st.textContent=css;const on=!!(TMP.hide.size||TMP.iso);let f=$('#kzTmp');
 if(!f&&(on||TMP.rh)){f=document.createElement('div');f.id='kzTmp';($('#plan')||document.body).appendChild(f)}
 if(f){f.style.display=on||TMP.rh?'block':'none';f.classList.toggle('rh',TMP.rh);f.innerHTML='<span>'+(TMP.rh?'Verdeckte Elemente sichtbar · RH blendet sie wieder aus':(TMP.iso?'Temporär isoliert':'Temporär ausgeblendet')+' · HR setzt zurück')+'</span>'}}
C.kuerzel={};C.ctxState=ctxState;C.ctxAuf=()=>{CTXOFF=null;ctxUpdate()};C.ctxUpdate=()=>ctxUpdate();
H.start.push(()=>{
 // Kontextleiste
 ctxEnsure();ctxUpdate();titel(true);
 if($('#topt'))new MutationObserver(()=>ctxUpdate()).observe($('#topt'),{childList:true});
 {const r=$('#rb');if(r)new MutationObserver(()=>titel()).observe(r,{childList:true,subtree:true})}
 // Tastenhaken: Esc beendet Spiegeln/Typ übertragen
 H.keys.unshift((e,k)=>{if(k==='escape'&&L.modus()){L.modusEnde('Abgebrochen.');return true}return false});
 H.down.unshift((e,p)=>L.down(e,p));
 // Testhilfe-Erweiterung: Ziel in der weggeglittenen Pläne-Liste → «‹ Pläne» bzw. Optionen wieder öffnen
 const prev=C.rbReveal;C.rbReveal=sel=>{let el=null;try{el=document.querySelector(sel)}catch(e){}const pb=$('#pb');
  if(pb&&!el&&/#pbtree\b/.test(sel)&&pb.classList.contains('kzon'))return '#kzCtx [data-kzback]';// Playwright-Selektor «#pbtree >> text=…»
  if(el&&pb){if(pb.classList.contains('kzon')&&el.closest('#pbtree'))return '#kzCtx [data-kzback]';if(!pb.classList.contains('kzon')&&el.closest('#kzCtx')&&$('#kzOpen')&&$('#kzOpen').style.display!=='none')return '#kzOpen'}
  return prev?prev(sel):null}});
H.refresh.push(()=>{selWatch();titel()});
H.planDraw.push(lv=>{selWatch();return L.plan(lv)});
H.vorCommit=H.vorCommit||[];H.vorCommit.push(()=>L.pinPruef());
Object.defineProperties(C.kuerzel,Object.getOwnPropertyDescriptors({aufloesen,get PEND(){return PEND&&PEND.k},map:()=>map(),codesOf,dlgAuf,dlgZu,importXml,TMP,tmpCss,ctxUpdate,get ctxOn(){return $('#pb')&&$('#pb').classList.contains('kzon')},eigeneSet,eigene}));
H.start.push(()=>{C.revitKuerzel=L.CMDS.flatMap(c=>c.codes.map(k=>[k,c.name]))});// nach mod/plankopf2.js

/* ================================================================ Oberfläche */
{const s=document.createElement('style');s.textContent=`
#pb{position:relative;overflow-x:hidden}
#kzCtx{display:none}#pb.kzon #kzCtx{display:block;position:relative;animation:kzIn .22s ease-out}#pb.kzon #pbtree{display:none}#pb:not(.kzon) #pbtree{position:relative;animation:kzIn2 .22s ease-out}
/* mit left statt transform: Die schwebende Leiste (#fxbar, position:fixed) sitzt in #props und spränge sonst, solange die Spalte einfährt */@keyframes kzIn{from{left:-40px;opacity:0}to{left:0;opacity:1}}@keyframes kzIn2{from{left:40px;opacity:0}to{left:0;opacity:1}}
#kzCtx .kzch{display:flex;align-items:center;gap:6px;margin:0 0 6px;position:sticky;top:-6px;background:var(--panel,#fff);padding:4px 0;z-index:1;border-bottom:1px solid var(--rand,#e3e6ea)}
#kzCtx .kzback{border:1px solid var(--rand,#d5dbe2);background:#fff;border-radius:6px;padding:2px 7px;font-size:12px;cursor:pointer;color:var(--akzent,#1f4e79);flex:none}#kzCtx .kzback:hover{background:#eef4ff}
#kzCtx .kzct{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pb #topt{position:static;max-width:none;width:auto;box-shadow:none;border:0;border-radius:0;padding:0;max-height:none;overflow:visible;background:none;font-size:12px}
#pb #topt:has(.bk){max-width:none;width:auto;max-height:none}
#pb #topt .tpl{width:100%;box-sizing:border-box}
#kzOpen{display:block;width:100%;margin:0 0 6px;border:1px dashed var(--akzent,#1f4e79);background:#f5f9ff;color:var(--akzent,#1f4e79);border-radius:6px;padding:3px 6px;font-size:12px;cursor:pointer;text-align:left}
#topt .kzrow{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}#topt .kzrow label{font-size:11px;color:#556;display:flex;align-items:center;gap:3px}#topt .kzrow input{width:44px;font:12px system-ui,sans-serif;border:1px solid #c9d2dc;border-radius:5px;padding:2px 4px}
#topt .kzmehr{border:0;background:none;color:var(--akzent);font:inherit;font-size:12px;padding:3px 0;cursor:pointer}#topt .kzchips{display:flex;flex-wrap:wrap;gap:3px;margin:2px 0 6px}#topt .kzchips button{border:1px solid var(--rand);background:#fff;border-radius:6px;padding:3px 7px;font:inherit;font-size:12px;cursor:pointer;color:var(--ink)}#topt .kzchips button.on{background:var(--akzent);border-color:var(--akzent);color:#fff}
#topt .kzsub{font-size:11px;color:#667;margin:6px 0 0}
#kzTmp{position:absolute;inset:0;border:3px solid #0fa3a3;pointer-events:none;z-index:2;display:none;box-sizing:border-box}#kzTmp.rh{border-color:#c026d3}
#kzTmp span{position:absolute;top:0;left:50%;transform:translateX(-50%);background:#0fa3a3;color:#fff;font:600 12px system-ui,sans-serif;padding:2px 10px;border-radius:0 0 6px 6px;white-space:nowrap}#kzTmp.rh span{background:#c026d3}
body.kzTL #svg *{stroke-width:.6px!important}
.kzmodal{position:fixed;inset:0;background:#0006;display:none;align-items:center;justify-content:center;z-index:80}.kzmodal.on{display:flex}
.kzmodal>div{background:#fff;border-radius:14px;padding:16px 20px;width:min(760px,94vw);max-height:88vh;display:flex;flex-direction:column}.kzmodal h2{margin:0 0 4px;font-size:19px}.kzmodal .sub{color:#667;font-size:12.5px;margin:2px 0 8px}
.kzbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.kzbar #kzQ{flex:1;min-width:160px;font:inherit;font-size:13px;padding:6px 8px;border:1px solid #c9d2dc;border-radius:8px}
.kzimp{background:#eef6ee;border:1px solid #bfe0bf;border-radius:8px;padding:6px 10px;font-size:12.5px;margin-bottom:8px}
.kzscr{overflow:auto;border:1px solid #e3e6ea;border-radius:8px}.kzt{border-collapse:collapse;width:100%;font-size:12.5px}.kzt td,.kzt th{padding:3px 8px;border-top:1px solid #f0f2f5;text-align:left}
.kzt tr.kzg th{background:#f6f8fa;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#667;position:sticky;top:0}.kzt td small{display:block;color:#889;font-size:11px}
.kzt input{width:110px;font:12.5px ui-monospace,monospace;text-transform:uppercase;border:1px solid #c9d2dc;border-radius:5px;padding:2px 5px}.kzt input.eig{border-color:#1f4e79;background:#f2f7fd}.kzt input.dup{border-color:#d97706;background:#fff7e6}.kzt td.std{color:#889;font-size:11px}
.kzt kbd{font:12px ui-monospace,monospace;border:1px solid #c9d2dc;border-radius:4px;padding:0 4px;background:#f6f8fa}`;document.head.appendChild(s)}
