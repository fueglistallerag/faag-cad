// mod:plankopf – Projektdaten zentral, Plankopf automatisch, Nordpfeil beim Plankopf, PDF ohne Druckdialog, Diktat.
//
// 1. Projektdaten (Projekt, Bauherrschaft, Projekt-Nr., Adresse, Parzelle, Gemeinde, Büro) einmal je Projekt
//    im Fenster «Projektdaten» (Pläne › Blatt › «Projektdaten …», Projektbrowser «Projekt», Befehl «projektdaten»).
//    Der Plankopf zeigt sie nur an. Übernahme aus BAUZENTRO:
//      CAD.projektDaten({projekt, bauherr|bauherrschaft, projnr|projektnummer, adresse, parzelle, gemeinde, buero})
//      eingebettet: postMessage({typ:'bzcad', id, befehl:'set_project', args:{…}}) (Schnittstelle aus mod/team.js)
//      lesen: befehl 'get_project'.
// 2. Planinhalt automatisch aus den Ansichten auf dem Blatt («Grundrisse, Schnitt», «Grundriss EG», «Fassaden» …),
//    je Blatt überschreibbar. «Gezeichnet» = Initialen aus dem Namen (Verlauf, mod/team.js), Datum automatisch.
// 3. Nordpfeil links neben dem Plankopf, gedreht nach der Nordrichtung des Projekts (Situation › «Lage drehen»,
//    sonst Sonne › «Nord», sonst Projektdaten › «Nordrichtung»).
// 4. Export › «PDF herunterladen»: Blatt bzw. aktuelle Ansicht im Massstab direkt als PDF (jsPDF + svg2pdf.js),
//    ohne Druckdialog; Schraffuren (SVG-Pattern) werden vorher in Linien mit Clip umgewandelt.
// 5. Diktat (#mic): window.claude.use('dictation'), Zustand sichtbar (hört zu / verarbeitet / nicht verfügbar),
//    erkannter Text wird ausgeführt.
const C=window.CAD;
/* aus BAUZENTRO geöffnet: Link ins Projekt statt «bearbeiten» (Christian 22.12.2026) */
const bzLink=()=>{try{const id=C.M&&C.M.bzId;return id&&C.bzserver&&C.bzserver.aktiv()?location.origin+'/projekte/'+encodeURIComponent(id):''}catch(e){return''}};
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const heute=()=>new Date().toLocaleDateString('de-CH');

/* ================= Projektdaten ================= */
const PF=[['projekt','Projekt'],['bauherr','Bauherrschaft'],['projnr','Projekt-Nr.'],['adresse','Adresse'],['parzelle','Parzelle'],['gemeinde','Gemeinde'],['buero','Büro']];
const ALIAS={bauherradr:['bauherradr','bauherr_adresse','bauherranschrift'],/* Strasse, PLZ Ort der Bauherrschaft (Christian 25.12.2026) */projekt:['projekt','name','titel','projektname','bezeichnung'],bauherr:['bauherr','bauherrschaft','auftraggeber','kunde'],projnr:['projnr','projektnummer','projekt_nr','nummer','nr'],
 adresse:['adresse','strasse','bauort'],parzelle:['parzelle','parzellennr','parzelle_nr','kataster'],gemeinde:['gemeinde','ort','plz_ort'],buero:['buero','büro'],gez:['gez','gezeichnet','initialen']};
const P=()=>C.pkGet();
function projektDaten(o){const p=P();if(o&&typeof o==='object'){let n=0;
  for(const [k,al] of Object.entries(ALIAS)){const a=al.find(x=>o[x]!=null&&String(o[x]).trim()!=='');if(a){p[k]=String(o[a]).trim().slice(0,120);n++}}
  if(o.nord!=null&&isFinite(+o.nord))p.nord=+o.nord;
  if(n){p.quelle=o.quelle||'BAUZENTRO';p.qdat=heute();C.commit();if(C.viewMode==='layout')C.renderProps()}}
 return Object.fromEntries([...PF,['bauherradr','Adresse Bauherrschaft'],['gez','Gezeichnet']].map(([k])=>[k,p[k]||'']).concat([['gezeichnet',gez()],['quelle',p.quelle||''],['nord_grad',nordWinkel()]]))}
C.projektDaten=projektDaten;

// Initialen aus dem Benutzernamen («Christian Füglistaller» → CF, «Marc» → MA)
const user=()=>{try{return localStorage.getItem('bzcad-user')||''}catch(e){return''}};
function initialen(n){const w=String(n||'').trim().split(/[\s\-_.]+/).filter(Boolean);if(!w.length)return'';if(w.length===1)return w[0].slice(0,2).toUpperCase();return w.slice(0,3).map(x=>x[0].toUpperCase()).join('')}
const gez=()=>C.benutzer?C.benutzer.kuerzel:String(P().gez||'').trim()||initialen(user());// mod:register Kürzel = angemeldeter Benutzer

/* ================= Planinhalt ================= */
const FASN={nord:'Nord',ost:'Ost',sued:'Süd',west:'West'};
function inhaltAuto(S){const seen=new Set(),G={};for(const vp of S.vps){if(seen.has(vp.v))continue;seen.add(vp.v);const [k,a]=vp.v.split(':');(G[k]=G[k]||[]).push(a)}
 const out=[],n=k=>(G[k]||[]).length;
 if(n('sit'))out.push('Situation');
 if(n('l'))out.push(n('l')>1?'Grundrisse':'Grundriss '+(C.lvOf(G.l[0])||{name:''}).name);
 if(n('s'))out.push(n('s')>1?'Schnitte':C.vpTitle({v:'s:'+G.s[0]}));
 if(n('a'))out.push(n('a')>1?'Fassaden':'Fassade '+(FASN[G.a[0]]||''));
 if(n('det'))out.push(n('det')>1?'Details':'Detail');
 if(n('abw'))out.push(n('abw')>1?'Abwicklungen':C.vpTitle({v:'abw:'+G.abw[0]}));
 for(const k of Object.keys(G))if(!['sit','l','s','a','det','abw'].includes(k))for(const a of G[k]){try{out.push(C.vpTitle({v:k+':'+a}))}catch(e){}}
 return [...new Set(out)].join(', ')}
const inhalt=S=>String(S.inhalt||'').trim()||inhaltAuto(S)||S.name;
C.pkInhalt=inhalt;// mod:plankopf3

/* ================= Nordpfeil ================= */
// Winkel im Uhrzeigersinn (SVG), um den Norden gegenüber «oben im Plan» gedreht ist.
function nordWinkel(){const M=C.M,g=M.gel,r=M.render;if(g&&+g.rot)return +g.rot;/* gleiche Richtung wie gelaende nordpfeil */if(r&&+r.nord)return +r.nord;return +(P().nord||0)}
function nordQuelle(){const M=C.M;if(M.gel&&+M.gel.rot)return'aus der Situation («Lage drehen»)';if(M.render&&+M.render.nord)return'aus «Sonne › Nord»';return'von Hand'}
function nordSvg(cx,cy,r){const a=nordWinkel(),F=C.FONT;
 return`<g data-pknord="1" transform="translate(${cx} ${cy}) rotate(${(+a).toFixed(1)})"><circle r="${r}" fill="#fff" stroke="#111" stroke-width=".35"/><line x1="0" y1="${r}" x2="0" y2="${-r}" stroke="#111" stroke-width=".18"/>`+
  `<path d="M0 ${-r-r*.3}L${r*.36} ${r*.5}L0 ${r*.18}L${-r*.36} ${r*.5}Z" fill="#111"/><text x="0" y="${(-r-r*.45).toFixed(2)}" text-anchor="middle" font-size="${(r*.5).toFixed(2)}" font-family="${F}" font-weight="700">N</text></g>`}
function ortZeile(){const p=P();return[p.adresse,p.gemeinde,p.parzelle?'Parz. '+p.parzelle:''].map(x=>String(x||'').trim()).filter(Boolean).join(' · ')}
function kopfSvg(X0,Y0,on,nordAt){let o='';const F=C.FONT,z=ortZeile();
 if(on('ort')&&z)o+=`<text data-pkort="1" x="${X0+178}" y="${Y0+8.3}" text-anchor="end" font-size="2.6" font-family="${F}" fill="#333">${esc(z.length>62?z.slice(0,61)+'…':z)}</text>`;
 if(nordAt)o+=nordSvg(nordAt[0],nordAt[1],7);
 return o}
C.PKEL.push(['ort','Adresse / Parzelle']);
C.HOOKS.pkVals.push((S,c)=>{
 if(S){const v=k=>S.pk[k]!==false,ok=S.vps.some(q=>/^(l|sit):/.test(q.v));
  const leg=v('legende')||(v('phasen')&&(!C.umbauProjekt||C.umbauProjekt()));let at=v('nord')&&ok?[c.X0-(leg?76:14),c.Y0+16]:null;if(at&&at[0]<30)at=[c.W-28,27];// mod:plankopf2 schmales Blatt (A4 hoch): Nordpfeil oben rechts
  return{inhalt:inhalt(S),gez:gez(),nord:false,svg:kopfSvg(c.X0,c.Y0,v,at)}}
 // Blatt der aktuellen Ansicht (ohne Planblatt): Legende steht immer links vom Plankopf
 const vm=C.viewMode,t=vm==='plan'?'Grundriss '+C.lvOf(C.M.cur).name:null;
 return{inhalt:t,gez:gez(),nord:false,svg:kopfSvg(c.X0,c.Y0,()=>true,c.nord?[c.X0-76,c.Y0+16]:null)}});

/* ================= Blatt-Eigenschaften ================= */
C.HOOKS.pkProps.push(S=>{const p=P(),z=ortZeile(),g=gez(),u=user();
 return`<p class="sub" style="margin-top:10px"><b>Projektdaten</b> · gelten für alle Pläne${p.quelle?' · aus '+esc(p.quelle)+(p.qdat?' ('+esc(p.qdat)+')':''):''}</p>`+
 `<div class="pk-info" data-pkinfo="1"><b>${esc(p.projekt||'–')}</b><br>${esc(p.bauherr||'Bauherrschaft fehlt')} · Nr. ${esc(p.projnr||'–')}${z?'<br>'+esc(z):''}</div>`+
 `<div class="btns"><button class="ib" data-pkd="open">Projektdaten …</button></div>`+
 C.row('Planinhalt',`<input data-pkin="1" value="${esc(S.inhalt||'')}" placeholder="${esc(inhaltAuto(S)||S.name)}">`)+
 `<p class="sub" style="margin:-2px 0 4px">Leer = automatisch aus den Ansichten (${esc(inhaltAuto(S)||'noch keine')}).</p>`+
 C.row('Gezeichnet',`<span data-pkgez="1" style="font-weight:600">${esc(g||'–')}</span>`)+
 `<p class="sub" style="margin:-2px 0 4px">${p.gez?'Von Hand in den Projektdaten.':u?'Initialen aus deinem Namen «'+esc(u)+'».':'Namen unter Grundlagen › Verlauf eintragen, dann stehen die Initialen hier.'} Datum: ${esc(S.datum||heute())}.</p>`+
 C.row('Index',`<input data-lpk="index" value="${esc(p.index)}">`)});
$('#props').addEventListener('change',e=>{if(C.viewMode!=='layout'||!e.target.dataset.pkin)return;const S=C.shCur();if(!S)return;S.inhalt=e.target.value.trim()||undefined;C.commit();C.renderProps()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pkd]');if(!b)return;e.preventDefault();if(b.dataset.pkd==='open')dlgOpen()});
C.HOOKS.propsAdd.push((el,id)=>id==='PK'?`<div class="btns"><button class="ib" data-pkd="open">Projektdaten …</button></div><p class="sub">Initialen «${esc(gez()||'–')}» automatisch aus deinem Namen.</p>`:'');

/* ================= Fenster Projektdaten ================= */
// mod:register – Projektdaten nur anzeigen (Christian 17.12.2026: «wenn ich dort etwas ändere, dann ändert es mir es auch im
// Bauzentrum … komisch, dass man dort etwas ändern kann»). Sie kommen aus BAUZENTRO; Norden ergibt sich aus der Georeferenz
// (Parzelle oben = Norden), das Kürzel aus dem angemeldeten Benutzer. Im Prototyp ohne BAUZENTRO: Link «im Prototyp bearbeiten».
function dlgOpen(edit){let d=$('#pkDlg');if(!d){d=document.createElement('div');d.id='pkDlg';document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='pkNo')d.style.display='none';if(e.target.id==='pkOk')dlgSave();if(e.target.closest('[data-pkedit]')){e.preventDefault();dlgOpen(true)}});
  d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();dlgSave()}if(e.key==='Escape')d.style.display='none'})}
 const p=P(),nw=Math.round(nordWinkel()),B=C.benutzer||{name:user(),kuerzel:gez()};
 const nord='Parzelle oben = Norden (aus der Georeferenz)'+(nw?' · Plan gedreht um '+nw+'° (Situation › «Lage drehen»), Nordpfeil folgt':'');
 const quelle=p.quelle?' · zuletzt '+esc(p.quelle)+(p.qdat?', '+esc(p.qdat):''):'';
 if(!edit){d.innerHTML=`<div class="pk-box pk-view"><p style="margin:0 0 2px;font-weight:700;font-size:15px">Projektdaten</p>
 <p class="pk-bz">Projektdaten kommen aus BAUZENTRO – dort ändern.</p>
 <table class="pk-tab">${PF.map(([k,n])=>`<tr><th>${n}</th><td data-pkv="${k}">${esc(p[k]||'–')}</td></tr>`).join('')}
 <tr><th>Gezeichnet</th><td data-pkv="gez">${esc(B.kuerzel||'–')}<span class="sub"> · angemeldet: ${esc(B.name||'–')}</span></td></tr>
 <tr><th>Norden</th><td data-pkv="nord">${esc(nord)}</td></tr></table>
 <div class="btns" style="margin-top:10px;align-items:center"><button class="ib pri" id="pkNo">Schliessen</button>${bzLink()?`<a class="pk-proto" href="${bzLink()}" target="_blank" rel="noopener" data-pkbz="1" title="Projekt in BAUZENTRO öffnen, dort ändern">in BAUZENTRO öffnen</a>`:`<a href="#" class="pk-proto" data-pkedit="1" title="Ohne BAUZENTRO: Projektdaten hier im Browser ändern">bearbeiten</a>`}<span class="sub">${quelle}</span></div></div>`;
  d.style.display='flex';d.querySelector('#pkNo').focus();return}
 d.innerHTML=`<div class="pk-box"><p style="margin:0 0 2px;font-weight:700;font-size:15px">Projektdaten</p><p class="sub" style="margin:0 0 8px">Ohne BAUZENTRO: Änderungen gelten hier im Browser. Im Büro kommen die Daten aus BAUZENTRO${quelle}.</p>
 <div class="pk-grid">${PF.map(([k,n])=>`<label>${n}<input data-pkf="${k}" value="${esc(p[k]||'')}"></label>`).join('')}</div>
 <p class="sub" style="margin:8px 0 0">Gezeichnet: ${esc(B.kuerzel||'–')} (angemeldeter Benutzer, Grundlagen › Einstellungen) · Norden: ${esc(nord)}</p>
 <div class="btns" style="margin-top:10px"><button class="ib pri" id="pkOk">Speichern</button><button class="ib" id="pkNo">Abbrechen</button></div></div>`;
 d.style.display='flex';d.querySelector('[data-pkf="projekt"]').focus()}// sofort, nicht verzögert: sonst springt der Cursor weg, wenn schon in ein anderes Feld getippt wird (Test 76)
function dlgSave(){const d=$('#pkDlg'),p=P();d.querySelectorAll('[data-pkf]').forEach(i=>{const k=i.dataset.pkf;if(i.disabled)return;p[k]=k==='nord'?(+i.value||0):i.value.trim()});
 const ui=$('#pkUser'),u=ui?ui.value.trim():'';if(u&&u!==user()){if(C.team&&C.team.setName)C.team.setName(u);else try{localStorage.setItem('bzcad-user',u)}catch(e){}}
 p.quelle=p.quelle&&p.quelle!=='von Hand'?p.quelle+' (angepasst)':'von Hand';p.qdat=heute();
 d.style.display='none';C.commit();C.renderProps();C.say('Projektdaten gespeichert – alle Pläne zeigen sie im Plankopf.')}

C.HOOKS.pb.push(({li,g})=>g('pkp','Projekt',li('pkd:open','Projektdaten',false)));
C.HOOKS.pbClick.push((k)=>{if(k!=='pkd')return false;dlgOpen();return true});
C.HOOKS.commands.push(s=>{if(/^projekt(daten)?$/.test(s)){dlgOpen();return'Projektdaten geöffnet.'}
 if(/^(pdf|als pdf|pdf export|pdf exportieren)$/.test(s)){pdfExport().then(r=>C.say(r));return'PDF wird erstellt …'}});
C.HOOKS.start.push(()=>{for(const S of C.sheets())if(S.pk&&S.pk.ort===undefined)S.pk.ort=true});

// BAUZENTRO-Schnittstelle (mod/team.js: CAD.api, postMessage {typ:'bzcad'})
if(C.api){const call0=C.api.call,tools0=C.api.tools;
 const T=[{name:'set_project',description:'Setzt die Projektdaten für den Plankopf (aus BAUZENTRO): projekt, bauherrschaft, projektnummer, adresse, parzelle, gemeinde, buero, gezeichnet.',inputSchema:{type:'object',properties:{projekt:{type:'string'},bauherrschaft:{type:'string'},projektnummer:{type:'string'},adresse:{type:'string'},parzelle:{type:'string'},gemeinde:{type:'string'},buero:{type:'string'},gezeichnet:{type:'string'}}},run:a=>projektDaten(a)},
  {name:'get_project',description:'Liest die Projektdaten des Plankopfs.',inputSchema:{type:'object',properties:{}},run:()=>projektDaten(null)}];
 C.api.call=(n,a)=>{const t=T.find(x=>x.name===n);if(!t)return call0(n,a);try{return{ok:true,ergebnis:t.run(a||{})}}catch(e){return{ok:false,fehler:e.message||String(e)}}};
 C.api.tools=()=>tools0().concat(T.map(({name,description,inputSchema})=>({name,description,inputSchema})));
 T.forEach(t=>{C.api[t.name]=a=>t.run(a||{})})}

/* ================= PDF ohne Druckdialog ================= */
function loadScript(src){return new Promise((res,rej)=>{const s0=document.querySelector(`script[src="${src}"]`);if(s0&&s0.dataset.ok)return res();const s=document.createElement('script');s.src=src;s.onload=()=>{s.dataset.ok=1;res()};s.onerror=()=>rej(new Error('lädt nicht: '+src));document.head.appendChild(s)})}
async function pdfLibs(){if(!(window.jspdf&&window.jspdf.jsPDF))await loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js');
 if(!(window.jspdf.jsPDF.API&&window.jspdf.jsPDF.API.svg))await loadScript('https://cdn.jsdelivr.net/npm/svg2pdf.js@2.2.4/dist/svg2pdf.umd.min.js')}
const NS='http://www.w3.org/2000/svg';
const fillRef=el=>{const f=(el.getAttribute('fill')||'')+' '+(el.style&&el.style.fill||'');const m=f.match(/url\(["']?#([^"')]+)["']?\)/);return m?m[1]:null};
// Die Schriften im PDF (Helvetica, WinAnsi) kennen diese Zeichen nicht und druckten etwas Falsches: −0.12 stand als "0.12 auf dem Plan
const PDFZ={'−':'–','─':'–','⌀':'Ø','→':'->','←':'<-','↔':'<->','≥':'>=','≤':'<=','≈':'ca. ','Δ':'Diff. ','∠':'Winkel ','✓':'ok','✕':'×','\u202f':'\u00a0','\u2009':'\u00a0'},PDFR=new RegExp('['+Object.keys(PDFZ).join('')+']','g');
function pdfZeichen(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())if(w.currentNode.parentNode.closest('text'))L.push(w.currentNode);
 for(const n of L){const t=n.data.replace(PDFR,c=>PDFZ[c]);if(t!==n.data)n.data=t;
  // hochgestellte Ziffer als Zeichen (10.33⁵) → eigene kleine Ziffer; ¹ ² ³ kann die Schrift selbst
  const T=n.data.split(/([⁰⁴-⁹])/);if(T.length<2)continue;const f=parseFloat(getComputedStyle(n.parentNode).fontSize)||10,h=+(f*.35).toFixed(4);let runter=0;
  for(const x of T){if(!x)continue;const s=document.createElementNS(NS,'tspan'),hoch=/[⁰⁴-⁹]/.test(x);s.textContent=hoch?'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(x):x;if(hoch){s.setAttribute('font-size',+(f*.7).toFixed(4));if(!runter)s.setAttribute('dy',-h);runter=1}else if(runter){s.setAttribute('dy',h);runter=0}n.before(s)}
  n.remove()}}
// Pattern-Füllungen in echte Linien mit Clip umwandeln (svg2pdf zeigt Pattern oft nicht); Bedienelemente entfernen.
function pdfFlatten(root){root.querySelectorAll('.hint,.grip,[data-hit],.blmask,[data-ed],#pkDlg').forEach(n=>n.remove());
 // svg2pdf kennt paint-order nicht: weisser Hof als eigener Text darunter, sonst deckt er die Zahl zu
 root.querySelectorAll('text[paint-order="stroke"][stroke]').forEach(t=>{const w=/^(#fff|#ffffff|white)$/i.test(t.getAttribute('stroke')||'');if(!w){const h=t.cloneNode(true);h.setAttribute('fill',t.getAttribute('stroke'));h.removeAttribute('paint-order');t.before(h)}for(const a of ['stroke','stroke-width','stroke-linejoin','paint-order'])t.removeAttribute(a)});// weisser Hof fällt weg (Christian 25.12.2026 «ohne Weiss»), farbiger bleibt als Text darunter
 // svg2pdf rechnet Schriftgrössen in % nicht um: die hochgestellte 5 (halbe cm) fiel weg, 1.97⁵ stand als 1.97 auf dem Plan
 root.querySelectorAll('tspan[font-size$="%"]').forEach(t=>{const p=parseFloat(t.getAttribute('font-size'))/100,f=parseFloat(getComputedStyle(t.parentNode).fontSize)||0;if(!f)return;t.setAttribute('font-size',+(f*p).toFixed(4));const d=t.getAttribute('dy')||'';if(/em$/.test(d))t.setAttribute('dy',+(parseFloat(d)*f*p).toFixed(4))});
 pdfZeichen(root);
 // Christian 25.12.2026 (Probeausdruck «weniger präzise als ein CAD-Plan»): fast schwarze Linien (#111 = 93 % Schwarz) rastert der Drucker in Punkte.
 // Im PDF darum reines Schwarz, wie in den Büroplänen 597/617 (0 0 0 RG).
 const FAST=v=>{v=(v||'').trim().toLowerCase();let c=null,m;if(m=v.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/))c=[m[1],m[2],m[3]].map(h=>parseInt(h+h,16));else if(m=v.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/))c=[m[1],m[2],m[3]].map(h=>parseInt(h,16));else if(m=v.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/))c=[+m[1],+m[2],+m[3]];
  return !!c&&Math.max(...c)<=0x30&&Math.max(...c)-Math.min(...c)<=8};// nur fast schwarzes Grau, keine dunklen Farben
 for(const e of root.querySelectorAll('*'))for(const k of ['stroke','fill']){const v=e.getAttribute(k);if(v&&FAST(v))e.setAttribute(k,'#000');else if(!v&&e.style&&e.style[k]&&FAST(e.style[k]))e.style[k]='#000'}
 // svg2pdf kennt nur normal/bold: 500–900 → bold (sonst Ersatzschrift Times)
 root.querySelectorAll('[font-weight]').forEach(t=>{const w=+t.getAttribute('font-weight');if(w)t.setAttribute('font-weight',w>=600?'bold':'normal')});
 const pats=new Map();root.querySelectorAll('pattern').forEach(p=>pats.set(p.id,p));if(!pats.size)return 0;let n=0,uid=0,budget=60000;
 for(const el of [...root.querySelectorAll('[fill*="url("],[style*="url("]')]){const id=fillRef(el),pat=id&&pats.get(id);if(!pat)continue;
  let bb;try{bb=el.getBBox()}catch(e){bb=null}
  const pw=+pat.getAttribute('width')||0,ph=+pat.getAttribute('height')||0,tile=[...pat.children];
  const bgR=tile.find(t=>t.tagName==='rect'&&Math.abs((+t.getAttribute('width')||0)-pw)<1e-6&&Math.abs((+t.getAttribute('height')||0)-ph)<1e-6),bg=bgR?bgR.getAttribute('fill'):'none';
  el.setAttribute('fill',bg||'none');if(el.style)el.style.fill='';
  if(!bb||!bb.width||!bb.height||!pw||!ph||(pat.getAttribute('patternUnits')||'objectBoundingBox')!=='userSpaceOnUse')continue;
  // Bereich in Pattern-Koordinaten (inverse patternTransform)
  const pt=pat.getAttribute('patternTransform')||'';let M=new DOMMatrix();try{if(pt)M=new DOMMatrix(pt.replace(/rotate\(([-\d.e]+)\)/g,'rotate($1deg)').replace(/,/g,' ').replace(/\)\s*(?=\w)/g,') '))}catch(e){M=new DOMMatrix()}
  const I=M.inverse(),cs=[[bb.x,bb.y],[bb.x+bb.width,bb.y],[bb.x,bb.y+bb.height],[bb.x+bb.width,bb.y+bb.height]].map(([x,y])=>{const q=I.transformPoint({x,y});return[q.x,q.y]});
  const x0=Math.floor(Math.min(...cs.map(c=>c[0]))/pw)-1,x1=Math.ceil(Math.max(...cs.map(c=>c[0]))/pw)+1,y0=Math.floor(Math.min(...cs.map(c=>c[1]))/ph)-1,y1=Math.ceil(Math.max(...cs.map(c=>c[1]))/ph)+1;
  const cid='pkclip'+(uid++)+'_'+Math.random().toString(36).slice(2,6);
  const cp=document.createElementNS(NS,'clipPath');cp.setAttribute('id',cid);const sh=el.cloneNode(false);['fill','stroke','style','transform','class','data-id','stroke-width'].forEach(a=>sh.removeAttribute(a));cp.appendChild(sh);
  const g=document.createElementNS(NS,'g');g.setAttribute('clip-path',`url(#${cid})`);if(el.getAttribute('transform'))g.setAttribute('transform',el.getAttribute('transform'));
  const gi=document.createElementNS(NS,'g');if(pt)gi.setAttribute('transform',pt);g.appendChild(gi);let parts='';
  for(const t of tile){if(t===bgR)continue;const A=k=>+t.getAttribute(k)||0,st=`stroke="${t.getAttribute('stroke')||'#000'}" stroke-width="${t.getAttribute('stroke-width')||1}"`;
   if(t.tagName==='line'&&A('x1')===A('x2')&&Math.abs(Math.abs(A('y2')-A('y1'))-ph)<1e-6){for(let i=x0;i<=x1;i++){const x=i*pw+A('x1');parts+=`<line x1="${x}" y1="${y0*ph}" x2="${x}" y2="${(y1+1)*ph}" ${st}/>`}}
   else if(t.tagName==='line'&&A('y1')===A('y2')&&Math.abs(Math.abs(A('x2')-A('x1'))-pw)<1e-6){for(let j=y0;j<=y1;j++){const y=j*ph+A('y1');parts+=`<line x1="${x0*pw}" y1="${y}" x2="${(x1+1)*pw}" y2="${y}" ${st}/>`}}
   else{const cnt=(x1-x0+1)*(y1-y0+1);if(cnt>budget)continue;budget-=cnt;const s=new XMLSerializer().serializeToString(t).replace(/ xmlns="[^"]*"/,'');for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)parts+=`<g transform="translate(${i*pw} ${j*ph})">${s}</g>`}}
  gi.innerHTML=parts;
  // Umriss oben drüber
  const top=el.cloneNode(false);top.setAttribute('fill','none');top.removeAttribute('data-id');
  const defs=root.querySelector('defs')||root.insertBefore(document.createElementNS(NS,'defs'),root.firstChild);defs.appendChild(cp);
  el.setAttribute('stroke','none');el.after(g);g.after(top);n++}
 return n}
C.pdfFlatten=pdfFlatten;

async function svgToPdf(svgText,W,H,doc){const box=document.createElement('div');box.style.cssText='position:absolute;left:-30000px;top:0;width:800px;height:600px;overflow:hidden';document.body.appendChild(box);
 try{box.innerHTML=svgText;const el=box.firstElementChild;pdfFlatten(el);const o=W>H?'landscape':'portrait';
  if(!doc)doc=new window.jspdf.jsPDF({unit:'mm',format:[W,H],orientation:o,compress:true});else doc.addPage([W,H],o);
  await doc.svg(el,{x:0,y:0,width:W,height:H});return doc}finally{box.remove()}}
const fname=s=>String(s).replace(/[^\w\-äöüÄÖÜ.]+/g,'_');
async function pdfExport(){try{await pdfLibs()}catch(e){return'PDF-Bibliothek nicht erreichbar (offline?). Stattdessen «SVG herunterladen».'}
 if(C.bild3&&C.viewMode==='layout'&&!await C.bild3.vorExport([C.shCur()]))return'Kein PDF erstellt.';
 const sel=C.sel,hl=new Set(C.hl);C.sel=null;C.hl.clear();let m,W,H,name;
 try{if(C.viewMode==='layout'){const S=C.shCur();if(!S)return'Kein Planblatt offen.';if(C.blattFit)C.blattFit(S);/* mod:blattpass */[W,H]=C.shDim(S);m=`<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">${C.paperSvg(S,true)}</svg>`;name=S.nr+'_'+S.name}
  else{m=C.sheetMarkup();if(!m)return'Keine Ansicht zum Exportieren.';const f=C.SHEET.fmt;W=f[1];H=f[2];const S=C.SHEET.S;name=S?S.nr+'_'+S.name:C.viewMode==='plan'?'Grundriss_'+C.lvOf(C.M.cur).name:C.viewMode}}
 finally{C.sel=sel;C.hl=hl;C.renderPlan()}
 try{const doc=await svgToPdf(m,W,H);const nm=fname((P().projnr||'plan')+'_'+name)+'.pdf';
  return await C.dl(nm,doc.output('blob'),'application/pdf')?'PDF gespeichert: '+nm+' ('+(W>H?'quer':'hoch')+', '+W+' × '+H+' mm).':'PDF konnte nicht gespeichert werden.'}
 catch(e){console.warn(e);return'PDF fehlgeschlagen ('+(e&&e.message||e)+').'}}
C.pdfExport=pdfExport;
{const em=$('#expm');if(em){em.insertAdjacentHTML('afterbegin','<button data-pkx="pdf">PDF herunterladen<small>Blatt bzw. aktuelle Ansicht im Massstab mit Plankopf</small></button>');
 const pb=em.querySelector('[data-ex="print"]');if(pb)pb.innerHTML='Drucken<small>Druckdialog des Browsers (im eingebetteten Fenster gesperrt)</small>';
 em.addEventListener('click',async e=>{const b=e.target.closest('[data-pkx]');if(!b)return;e.stopPropagation();em.classList.remove('on');C.say('PDF wird erstellt …');C.say(await pdfExport())},true)}}
// «Drucken / PDF» beim Plankopf (Eigenschaften) erzeugt das PDF direkt
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-act="exprint"]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();C.say('PDF wird erstellt …');C.say(await pdfExport())},true);

/* ================= Diktat ================= */
const MIC={st:'init',why:'',d:null,sr:null,rec:null,base:'',got:'',part:'',ran:false,tm:null};
const txt=x=>typeof x==='string'?x:x&&(x.text||x.transcript||x.value)||'';
const join=(...a)=>a.map(s=>String(s||'').trim()).filter(Boolean).join(' ');
function micUI(st,info){MIC.st=st;const m=$('#mic');if(!m)return;let l=$('#micSt');if(!l){m.insertAdjacentHTML('afterend','<span id="micSt" role="status" aria-live="polite"></span>');l=$('#micSt')}
 m.classList.toggle('live',st==='hoert');m.classList.toggle('busy',st==='verarbeitet');m.classList.toggle('off',st==='aus');m.style.display='flex';
 const T={hoert:'hört zu …',verarbeitet:'verarbeitet …',aus:'nicht verfügbar',bereit:'',init:'',fertig:''};
 const s=st==='aus'||st==='init'?'':info||T[st]||'';l.textContent=s;/* mod:artif – «nicht verfügbar» nicht mehr einblenden (überdeckte die Leiste), nur title und Platzhalter */l.className=s?'on '+st:'';m.title=st==='aus'?'Diktat nicht verfügbar: '+MIC.why:st==='hoert'?'Zuhören beenden':'Sprechen (Befehl diktieren)';
 clearTimeout(micUI.t);if(st==='fertig'||st==='bereit')micUI.t=setTimeout(()=>{if(MIC.st===st){l.textContent='';l.className=''}},5000)}
function aus(why){MIC.why=why;micUI('aus','nicht verfügbar: '+why);micPh()}
// mod:artif – Hinweis im Platzhalter des Befehlsfelds (mod/suchfeld.js setzt ihn beim Start; darum auch bei refresh nachziehen)
const MICPH=' (Diktat hier nicht verfügbar)';
function micPh(){if(MIC.st!=='aus')return;const c=$('#cmd');if(c&&!c.placeholder.includes(MICPH))c.placeholder=(c.placeholder||'Befehl tippen …').replace(/\s*\(Ctrl\+K\)$/,'')+MICPH}
C.HOOKS.refresh.push(micPh);
async function micInit(){const inFrame=(()=>{try{return window.top!==window}catch(e){return true}})();
 if(window.claude&&window.claude.use){micUI('init','Mikrofon wird vorbereitet …');
  try{const d=await window.claude.use('dictation');if(d){MIC.d=d;wire(d);micUI('bereit');return}aus('Diktat gibt es nur in Chrome/Edge oder in der Claude-App.');return}
  catch(e){aus(e&&e.code==='not_granted'?'Mikrofon für diese Seite nicht freigegeben.':'Diktat-Schnittstelle antwortet nicht.');return}}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){aus('dieser Browser kann kein Diktat (Chrome oder Edge verwenden).');return}
 if(inFrame){aus('im eingebetteten Fenster ohne Diktat-Freigabe gesperrt – Seite in claude.ai bzw. einzeln öffnen.');return}
 MIC.sr=SR;micUI('bereit')}
function wire(d){const on=(f,cb)=>{try{if(typeof d[f]==='function')d[f](cb)}catch(e){}};
 on('onPartial',x=>{MIC.part=txt(x);$('#cmd').value=join(MIC.base,MIC.got,MIC.part);if(MIC.st==='hoert')micUI('hoert','hört zu: «'+join(MIC.got,MIC.part).slice(-40)+'»');else if(MIC.st==='verarbeitet')planRun()});
 on('onFinal',x=>{MIC.got=join(MIC.got,txt(x));MIC.part='';$('#cmd').value=join(MIC.base,MIC.got);if(MIC.st!=='hoert')planRun()});
 on('onState',x=>{const s=String(typeof x==='string'?x:x&&(x.state||x.status)||'').toLowerCase();
  if(/listen|record|active|start/.test(s)){if(MIC.st!=='hoert')micUI('hoert')}
  else if(/process|transcrib|final/.test(s)){micUI('verarbeitet');planRun(1500)}
  else if(/idle|stop|end|inactive|done/.test(s)){if(MIC.st==='hoert'||MIC.st==='verarbeitet')micUI('verarbeitet');planRun()}
  else if(/error|denied|fail/.test(s)){micUI('bereit','Diktat abgebrochen.')}});
 on('onError',e=>{micUI('bereit','Diktat-Fehler: '+(e&&e.message||e))})}
// Ausführen, sobald nichts mehr nachkommt (Schluss-Satz kann nach «idle» eintreffen)
function planRun(ms=450){clearTimeout(MIC.tm);MIC.tm=setTimeout(execDiktat,ms)}
async function execDiktat(){if(MIC.ran)return;const t=join(MIC.got,MIC.part);if(!t){micUI('bereit','Nichts verstanden – nochmals versuchen.');return}
 MIC.ran=true;$('#cmd').value=join(MIC.base,t);micUI('verarbeitet','führe aus: «'+t.slice(0,40)+'»');
 try{await C.run()}catch(e){console.warn(e)}
 const pv=$('#kiPrev');micUI('fertig',pv&&pv.offsetParent!==null&&getComputedStyle(pv).display!=='none'?'Vorschau: «Ausführen» klicken':'ausgeführt: «'+t.slice(0,40)+'»')}
function micStart(){MIC.base=$('#cmd').value;MIC.got='';MIC.part='';MIC.ran=false;clearTimeout(MIC.tm);
 if(MIC.d){micUI('hoert');let r;try{r=MIC.d.start()}catch(e){r=Promise.reject(e)}
  if(r&&r.catch)r.catch(e=>{if(e&&e.code==='not_granted')aus('Mikrofon nicht erlaubt (in den Browser-Einstellungen freigeben).');else micUI('bereit','Diktat startet nicht'+(e&&e.message?': '+e.message:'')+'.')});return}
 if(MIC.sr){try{const r=new MIC.sr();MIC.rec=r;r.lang='de-CH';r.interimResults=true;r.continuous=false;
   r.onresult=ev=>{let f='',p='';for(const x of ev.results)(x.isFinal?(f+=' '+x[0].transcript):(p+=' '+x[0].transcript));MIC.got=f.trim();MIC.part=p.trim();$('#cmd').value=join(MIC.base,MIC.got,MIC.part);micUI('hoert','hört zu: «'+join(MIC.got,MIC.part).slice(-40)+'»')};
   r.onend=()=>{MIC.rec=null;if(MIC.st!=='aus'){micUI('verarbeitet');planRun()}};
   r.onerror=ev=>{MIC.rec=null;if(ev&&/not-allowed|service-not-allowed/.test(ev.error))aus('Mikrofon nicht erlaubt.');else micUI('bereit','Nicht verstanden ('+(ev&&ev.error||'Fehler')+').')};
   r.start();micUI('hoert')}catch(e){aus('Diktat startet nicht.')}}}
function micStop(){if(MIC.d){try{const r=MIC.d.stop();if(r&&r.catch)r.catch(()=>{})}catch(e){}micUI('verarbeitet');planRun(1500);return}if(MIC.rec)try{MIC.rec.stop()}catch(e){}}
{const m=$('#mic');if(m){m.onclick=null;m.addEventListener('click',e=>{e.preventDefault();
  if(MIC.st==='aus'){micUI('aus','nicht verfügbar: '+MIC.why);C.say('Diktat nicht verfügbar: '+MIC.why);return}
  if(MIC.st==='init'){C.say('Mikrofon wird noch vorbereitet – gleich nochmals tippen.');return}
  if(MIC.st==='hoert'){micStop();return}
  micStart()})}}
C.HOOKS.start.push(()=>{micInit()});
C.diktat={get st(){return MIC.st},get why(){return MIC.why},init:micInit};

/* ================= Stil ================= */
{const st=document.createElement('style');st.textContent=`#pkDlg{position:fixed;inset:0;background:rgba(20,30,40,.35);display:none;align-items:center;justify-content:center;z-index:60}
.pk-box{background:#fff;border-radius:8px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-size:13px;width:min(560px,94vw)}
.pk-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px}.pk-grid label{display:flex;flex-direction:column;gap:2px;font-size:12px;color:#444}
.pk-grid input{padding:5px 6px;border:1px solid #bbb;border-radius:4px;font:inherit;color:#111}.pk-grid input:disabled{background:#f2f2f2;color:#888}
.pk-info{font-size:12px;line-height:1.4;background:#f4f6f8;border-radius:6px;padding:5px 8px;margin:2px 0 4px}
#cmdf{position:relative}#micSt{position:absolute;left:0;bottom:calc(100% + 4px);font-size:12px;background:#fff;border:1px solid var(--rand);border-radius:6px;padding:2px 8px;white-space:nowrap;display:none;box-shadow:0 2px 8px #0001;z-index:5;max-width:70vw;overflow:hidden;text-overflow:ellipsis}
#micSt.on{display:block}#micSt.hoert{color:var(--rot);border-color:var(--rot)}#micSt.verarbeitet{color:var(--akzent)}#micSt.aus{color:#777}
#mic.busy{border-color:var(--akzent);animation:pkpuls 1s infinite}#mic.off{opacity:.45}#mic.off svg{stroke:#777}
@keyframes pkpuls{50%{box-shadow:0 0 0 4px #1f4e7933}}
#pkDlg .pk-bz{margin:4px 0 10px;padding:6px 10px;background:#eef5ff;border:1px solid #c9dcf3;border-radius:8px;font-size:12.5px;color:#1f4d80}
#pkDlg .pk-tab{border-collapse:collapse;width:100%;font-size:13px}#pkDlg .pk-tab th{text-align:left;font-weight:500;color:#667;padding:4px 12px 4px 0;white-space:nowrap;vertical-align:top;width:120px}#pkDlg .pk-tab td{padding:4px 0;border-bottom:1px solid #eef1f4}
#pkDlg .pk-proto{font-size:11.5px;color:#8a6d00;text-decoration:underline dotted;margin-left:6px}#pkDlg .pk-tag{font-size:10.5px;font-weight:600;background:#fff3c4;color:#7a5d00;border:1px solid #e8d48a;border-radius:4px;padding:1px 5px;vertical-align:middle}
@media print{#pkDlg,#micSt{display:none!important}}`;document.head.appendChild(st)}// mod:register Anzeige
