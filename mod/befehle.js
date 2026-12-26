// mod:befehle – Befehle des gewählten Bauteils fix in der Leiste oben (Christian 26.12.2026)
// «Diese Befehle sollen auch gleich in der fixen Menüleiste oben angezeigt werden … nur die auswählbaren sind farbig, die anderen grau.»
// 1. Eine Zeile unter den Registern, in jedem Register gleich und immer gleich hoch: der Plan springt nie.
// 2. Links die allgemeinen Befehle (Verschieben, Kopieren, Drehen, Spiegeln, Löschen) immer am gleichen Ort, grau wenn sie nicht gehen.
// 3. Daneben die Befehle des gewählten Bauteils, sie wechseln mit der Auswahl. Was keinen Platz hat, steht unter «Mehr ▾».
// Quelle ist das Rechtsklick-Menü selbst (C.kontext.itemsFor): keine zweite Liste, ein neuer Eintrag dort erscheint auch hier.
const C=window.CAD,H=C.HOOKS,K=C.kontext,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));

/* ---------- Allgemeine Befehle: Schlüssel (= Symbol und Knopf der Minileiste), Name, Eintrag im Rechtsklick-Menü ---------- */
const I0=C.kontext3.ICON;
const ALLG=[['mv','Verschieben',/^Verschieben$/],['co','Kopieren',/^Kopieren$/],0,
 ['r9','Drehen 90°',/^Drehen 90°$/],['ro','Drehen frei',/^Drehen frei/],['dp','Drehen um Punkt',/^Drehen um Punkt/],0,
 ['mm','Spiegeln ↔',/^Spiegeln( ↔)?$/],['mw','Spiegeln ↕',/^Spiegeln ↕$/],['ma','Spiegeln an Achse',/^Spiegeln an Achse/],['kop','Beim Drehen und Spiegeln das Original behalten',/^Spiegeln an Achse/],0,
 ['of','Versetzen',/^Versetzen/],['ar','Reihe',/^Reihe/],0,
 ['tr','Stutzen / Verlängern',/^(Stutzen|Verbinden)/],['ab','Abrunden',/^Abrunden/],['sl','Teilen',/^(Teilen|Wand teilen)/],['al','Ausrichten',/^Ausrichten an/],0,
 ['del','Löschen',/^(Löschen|Abbruch \(gelb\))$/]];
const AL=ALLG.filter(Boolean);
// Text neben dem Symbol, zwei Befehle übereinander (Christian 26.12.2026: «würde den Text schreiben, es können aber gut auch zwei übereinander sein»)
const TXT={dp:'Um Punkt',ma:'An Achse',kop:'Mit Kopie',tr:'Stutzen'};
// Reihenfolge der Bauteil-Befehle: Wichtiges zuerst, Seltenes zuletzt (landet bei wenig Platz unter «Mehr»)
const VORN=[/^Typ wechseln/,/^Tiefe Vorwand/,/^Innen\/Aussen tauschen/,/^Als Brüstung/,/^Öffnungsart/,/^Flügel/,/^Masse und Öffnung/,/^Eigenschaften übertragen/,/^Aufgehrichtung/,/^Anschlag/,/^Form /];
const HINTEN=[/Projektnorden/,/^An Linie ausrichten/,/^Bad-Trennwand/,/^Nur dieses Stück/,/^Vorhangfassade/,/^Abbruch \(Stück\)/];
const rang=t=>{let i=VORN.findIndex(r=>r.test(t));if(i>=0)return i;i=HINTEN.findIndex(r=>r.test(t));return i>=0?200+i:100};
// Symbol je Befehl des Bauteils, für die Minileiste ohne Text. Ohne Symbol steht der Befehl dort unter «⋯».
const BILD=[[/^Typ wechseln/,'M2 3h12v3H2zM2 10h12v3H2zM5 6v4M11 6v4'],[/^Tiefe Vorwand/,'M2 2v12M14 2v12M4 8h8M6 6L4 8l2 2M10 6l2 2-2 2'],[/^Innen\/Aussen tauschen/,'M2 3h12M2 13h12M5 11V5M3.5 6.5L5 5l1.5 1.5M11 5v6M9.5 9.5L11 11l1.5-1.5'],[/^Als Brüstung|^Brüstung/,'M2 14V8h12v6zM2 5V2M14 5V2'],[/^Nur dieses Stück/,'M1 14V4h4v5h6V4h4v10z'],
 [/^Öffnungsart/,'M3 2h10v12H3zM13 2L3 8l10 6'],[/^Türart/,'M3 14V2M3 2a11 11 0 0 1 11 12M1 14h14'],[/^Flügel/,'M2 2h12v12H2zM8 2v12'],[/^Lage:/,'M1 4h4v8H1M15 4h-4v8h4M5 6h6'],[/^Masse und Öffnung/,'M2 5h12v6H2zM5 5v3M8 5v3M11 5v3'],[/^Aufgehrichtung/,'M8 14V8M8 8a6 6 0 0 1 6-6M8 8a6 6 0 0 0-6-6M2 14h12'],[/^Anschlag/,'M3 14V3a11 11 0 0 1 5 5M13 14V3a11 11 0 0 0-5 5M1 14h14'],
 [/^Vorhangschiene/,'M1 3h14M3 3v11q2-3 0-11M7 3v11q2-3 0-11M12 3v11q2-3 0-11'],[/^Sonnenschutz/,'M2 2h12M3 5h10M3 8h10M3 11h10M8 11v3'],[/^Vorlage/,'M3 1h7l3 3v11H3zM10 1v3h3'],[/^Typ:/,'M2 2h6l6 6-6 6-6-6zM5 5h.01'],[/^Zarge/,'M3 14V2h10v12M5 14V4h6v10'],
 [/^Bogen erstellen|^Stich/,'M2 12a7 7 0 0 1 12 0'],[/^Gerade machen/,'M2 12L14 4'],[/^Vorhangfassade/,'M2 2h12v12H2zM6 2v12M10 2v12M2 8h12'],[/^Aussen bündig stellen/,'M3 1v14M6 2h5v5H6zM6 9h8v5H6z'],[/^An Wand ausrichten/,'M2 1v14M5 4h7v8H5z'],[/^Vorwand anstellen/,'M2 1h3v14H2zM8 3h5v10H8z'],[/^Als Projektnorden/,'M8 1l4 13-4-3-4 3z'],[/^An Linie ausrichten/,'M1 13L15 3M4 14l7-5'],[/^Bad-Trennwand: Vorwand/,'M7 1h2v14H7zM2 3h3v10H2zM11 3h3v10h-3z'],[/^Bad-Trennwand: zwei/,'M4 1h3v14H4zM9 1h3v14H9z'],
 [/^Oberflächen/,'M2 2h12v12H2zM2 8h12M8 2v6M5 8v6M11 8v6'],[/^Untersicht/,'M1 3h14M3 6h10M5 9h6'],[/^Raum (kalt|warm|beheizt)/,'M8 1v14M2 4.5l12 7M14 4.5l-12 7'],[/^Treppe umdrehen/,'M2 13h3v-3h3V7h3V4h3M3 5l2-2 2 2M5 3v4'],[/^Antritt/,'M2 14h4v-4h4V6h4M2 2h5v5H2z'],[/^Spiegeln links/,'M8 1v14M2 12h2v-3h2M14 12h-2v-3h-2'],[/^Form/,'M2 14V6h8V2h4M6 14v-4h8V6'],[/^Wandabstand/,'M2 1v14M5 8h9M7 6L5 8l2 2M14 3v10'],[/^Ummauern/,'M1 1h14v14H1zM5 5h6v6H5z'],
 [/^Einfügen/,'M5 3H3v11h10V3h-2M5 1.5h6v3H5zM8 7v5M5.5 9.5L8 12l2.5-2.5'],[/^Alles wählen/,'M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3M5 5h6v6H5z'],[/^Plan drehen/,'M13 5a6 6 0 1 0 1 4M13 1v4H9M6 6h4v4H6z'],[/^Plan gerade/,'M2 2h12v12H2zM8 11V5M6 7l2-2 2 2'],[/^Mit Umgebung/,'M1 5V1h4M11 1h4v4M15 11v4h-4M5 15H1v-4M4 8l4-3 4 3v4H4z'],
 [/^Geometerplan ganz/,'M2 2h12v12H2zM2 9l5-3 7 4M7 2v4'],[/^Ausschnitt/,'M4 1v11h11M1 4h11v11'],[/^Hausseite/,'M1 13L15 3M4 14l7-5'],
 [/^Typ bearbeiten/,'M2 14l1-4 8-8 3 3-8 8z'],[/^Eigenschaften übertragen/,'M3 13l.8-3L10.7 3 13 5.3 6 12.2zM9.2 4.5l2.3 2.3'],[/^Eigenschaften/,'M2 4h12M2 8h12M2 12h12M5 2.5v3M10 6.5v3M6 10.5v3'],[/^(Ausgezogen|Gestrichelt)/,'M1 5h14M1 11h3M6.5 11h3M12 11h3']];
const bild=t=>{const b=BILD.find(b=>b[0].test(t));return b?b[1]:''};
const sv=d=>`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const kurz=t=>t.length>24?t.replace(/\s*\([^)]*\)\s*$/,''):t;

/* ---------- Gerüst ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="bflcss">
#bfl{display:flex;align-items:center;gap:1px;height:44px;padding:0 8px;border-top:1px solid #e6e9ee;background:#fafbfd;overflow:hidden;white-space:nowrap;user-select:none}
#bfl button{border:1px solid transparent;background:none;border-radius:5px;height:21px;padding:0 6px;display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:12px;color:var(--ink);cursor:pointer;flex:none}
#bfl button svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none;color:var(--akzent)}
#bfl button:hover:not(:disabled){background:var(--akz2);border-color:#cfe0f2}
#bfl button:focus-visible{outline:2px solid var(--sel);outline-offset:-1px}
#bfl button.rot,#bfl button.rot svg{color:var(--rot)}
#bfl button:disabled,#bfl button:disabled svg{color:#b3b9c2;cursor:default}
#bfl .bfsep{width:1px;height:36px;background:var(--rand);margin:0 5px;flex:none;grid-row:span 2;align-self:center}
#bfl .bfn{font-size:12px;font-weight:700;color:var(--akzent);margin-right:6px;grid-row:span 2;align-self:center;max-width:210px;overflow:hidden;text-overflow:ellipsis}
#bfl .bfn.leer{font-weight:400;color:var(--leise);max-width:none}
#bfl i{font-style:normal;font-size:10px;color:var(--leise)}
#bfA,#bfK{display:grid;grid-template-rows:21px 21px;grid-auto-flow:column;gap:1px;justify-content:start}#bfA{flex:none}#bfK{flex:1 1 0;min-width:0;overflow:hidden}
#bfl .bfa[data-bfa="del"]{grid-row:span 2;align-self:center}
#bfl.kurz .bfa span{display:none}#bfl.kurz .bfa{padding:0 5px}/* zu wenig Platz: nur Symbole, Name im Hinweis (mod/ansichtsbefehle.js) */
#bfl button.an,#fxbar.k3bar button.an{background:var(--akz2);border-color:var(--akzent)}
#fxbar.k3bar button[hidden],#fxbar.k3bar .k3c:has(>button[hidden]),#fxbar.k3bar .k3r:has(>#fxK:only-child:empty){display:none}
#bfw{position:fixed;z-index:58;display:none;align-items:center;gap:5px;background:#fff;border:1px solid var(--akzent);border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.16);padding:5px 8px;font-size:12px;white-space:nowrap}#bfw.auf{display:flex}#bfw{pointer-events:none}#bfw input,#bfw button{pointer-events:auto}/* daneben geht der Klick in den Plan */
#bfw label{display:none;align-items:center;gap:4px}#bfw.reihe .r,#bfw.versatz .v{display:inline-flex}#bfw input[type=number]{width:58px;height:24px;padding:0 4px;font:inherit;border:1px solid #d5dbe2;border-radius:5px;margin:0}#bfw input#fx_n{width:44px}#bfw span{color:var(--leise)}
</style>`);
const Z=document.createElement('div');Z.id='bfl';Z.setAttribute('role','toolbar');Z.setAttribute('aria-label','Befehle zum gewählten Bauteil');
Z.innerHTML='<div id="bfA">'+ALLG.map(a=>a?`<button type="button" class="bfa${a[0]==='del'?' rot':''}" data-bfa="${a[0]}" title="${a[1]}" aria-label="${a[1]}" disabled>${sv(I0[a[0]])}<span>${TXT[a[0]]||a[1]}</span></button>`:'<span class="bfsep"></span>').join('')+'</div><span class="bfsep"></span><div id="bfK"></div>';
$('#rb').appendChild(Z);
const F=$('#bfK');

/* ---------- Inhalt ---------- */
let WL=null,LV='';// letzter Klick auf eine leere Stelle, dazu die Ansicht
let M0=null,BEF=[],REST=[],KEY='',WO=null;// Menü der Auswahl, sichtbare Befehle, Rest für «Mehr»
document.addEventListener('pointerdown',e=>{if(e.button===0&&e.target.closest&&e.target.closest('#svg')){const r=C.svg.getBoundingClientRect();WO=C.viewMode==='plan'?C.S2W(e.clientX-r.left,e.clientY-r.top):null;
 WL=C.tool==='sel'&&!e.target.closest('[data-id]')?C.S2W(e.clientX-r.left,e.clientY-r.top):null;LV=C.viewMode}},true);
document.addEventListener('pointerup',e=>{if(e.button===0&&WL)bald()},true);
const ANS=['plan','schnitt','ansicht','d3'];
function menue(){if(!ANS.includes(C.viewMode)||C.blatt||C.tool!=='sel')return null;const ids=K.selIds();if(!ids.length)return null;
 // Bezugspunkt wie beim Rechtsklick: dort, wo das Bauteil angeklickt wurde
 return K.itemsFor({id:ids[0],p:WO||K.center(ids)||[0,0]})}
// Nichts gewählt: die Befehle vom Rechtsklick auf die leere Fläche (Christian 26.12.2026). Was schon einen Knopf hat (Rückgängig oben,
// «Alles» unten), steht nicht doppelt; «hierher» braucht die Stelle unter der Maus und bleibt im Rechtsklick.
function leer(){if(!['plan','schnitt','ansicht','sit'].includes(C.viewMode)||C.blatt||C.tool!=='sel'||K.selIds().length)return null;
 const m=K.itemsFor({id:null,p:WL&&LV===C.viewMode?WL:[1e7,1e7]});m.L=m.L.filter(r=>r&&r.t&&!/^(Rückgängig|Alles zeigen|Auswahl aufheben)$|hierher/.test(r.t));return m.L.length?m:null}
const mehrL=m=>{const r=m&&m.L.find(r=>r&&r.t&&r.t.startsWith('Mehr')&&r.sub);return r?r.sub():[]};
const allg=(m,re)=>m&&[...m.L,...mehrL(m)].find(r=>r&&r.t&&re.test(r.t))||null;
const fxK=k=>document.querySelector(`#fxbar.k3bar [data-bfk="${k}"]`);// gleicher Befehl in der Minileiste
function zeichne(){const m=menue(),l=m?null:leer();M0=m||l;
 const nurO=m&&m.ids.every(i=>C.kindOf(i)==='open'),kop=$('#fx_k').checked;
 for(const [k,n,re] of AL){const b=Z.querySelector(`[data-bfa="${k}"]`),x=fxK(k),r=allg(m,re);b.disabled=!r;
  if(x){x.disabled=!r;x.hidden=!r&&nurO}
  b.title=r?(x&&x.title||n+(r.key?' ('+r.key+')':'')):n+(m?': geht hier nicht':': zuerst ein Bauteil anklicken');
  if(k==='kop'){b.classList.toggle('an',kop);if(x)x.classList.toggle('an',kop)}}
 const eig=l?l.L:m?m.L.filter(r=>r&&r!=='-'&&r.t&&!r.t.startsWith('Mehr')&&!AL.some(a=>a[2].test(r.t))):[];
 const mehr=mehrL(m).filter(r=>!r.t||!AL.some(a=>a[2].test(r.t))),ph=m?m.L.filter(r=>r&&r.ph!==undefined):[];
 const S=eig.map((r,i)=>[l?0:rang(r.t),i,r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
 const rot=S.filter(r=>r.cls==='rot');BEF=S.filter(r=>r.cls!=='rot');
 const immer=[...ph,...mehr,...rot];
 const h=M0?(l?'<span class="bfn leer">Nichts gewählt</span>':`<span class="bfn" title="${esc(m.hd)}">${esc(m.hd)}</span>`)+BEF.map((r,i)=>`<button type="button" data-bf="${i}" title="${esc(r.t)}${r.key&&r.key!=='›'?' ('+esc(r.key)+')':''}">${bild(r.t)?sv(bild(r.t)):''}${esc(kurz(r.t))}${r.sub?'<i>▾</i>':''}</button>`).join('')+'<button type="button" data-bfm="1" title="Weitere Befehle">Mehr<i>▾</i></button>'
  :'<span class="bfn leer">Bauteil anklicken: hier stehen seine Befehle</span>';
 if(h!==KEY){KEY=h;F.innerHTML=h}
 passe(immer);if(!l)mini(immer)}
// Minileiste am Bauteil: dieselben Befehle in derselben Reihenfolge, nur Symbole
let RMINI=[];
function mini(immer){const F2=$('#fxK');if(!F2)return;const zeig=BEF.map((r,i)=>[r,i]).filter(([r])=>bild(r.t)).slice(0,8),da=new Set(zeig.map(z=>z[0])),zu=BEF.filter(r=>!da.has(r));RMINI=[...zu,...(zu.length&&immer.length?['-']:[]),...immer];
 F2.innerHTML=zeig.map(([r,i])=>`<button data-bf="${i}" title="${esc(r.t)}${r.key&&r.key!=='›'?' ('+esc(r.key)+')':''}">${sv(bild(r.t))}</button>`).join('')+(RMINI.length?'<button data-bfm="1" title="Weitere Befehle"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3" cy="8" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="13" cy="8" r="1.4"/></svg></button>':'');
 C.kontext3.place()}
let IMM=[];
function passe(immer){if(immer)IMM=immer;REST=IMM;const mb=F.querySelector('[data-bfm]');if(!mb)return;
 const bs=[...F.querySelectorAll('[data-bf]')];for(const b of bs)b.hidden=false;mb.hidden=false;mb.style.display='';
 // zwei Befehle je Spalte: die Spalte ist so breit wie der breitere. «Mehr» belegt den nächsten Platz.
 bs.forEach(b=>b.style.display='');const W=F.clientWidth,x=F.firstElementChild.offsetWidth+7;
 F.style.justifyItems='start';const w=bs.map(b=>b.offsetWidth),wm=mb.offsetWidth;F.style.justifyItems='';
 const breit=n=>{const L=w.slice(0,n);if(n<w.length||IMM.length)L.push(wm);let s=x;for(let i=0;i<L.length;i+=2)s+=Math.max(L[i],L[i+1]||0)+1;return s};
 let n=bs.length;while(n>0&&breit(n)>W)n--;
 bs.forEach((b,i)=>{if(i>=n)b.style.display='none'});
 const zu=BEF.slice(n);REST=zu.length&&IMM.length?[...zu,'-',...IMM]:[...zu,...IMM];mb.style.display=REST.length?'':'none'}
// Erst nach dem Bild: das Anwählen wartet nie auf die Leiste
let RQ=0;function bald(){if(RQ)return;RQ=requestAnimationFrame(()=>{RQ=0;if(C.drag||K.MODE)return;try{zeichne()}catch(e){console.warn('Befehlsleiste',e)}})}
H.refresh.push(()=>{/* mod:befehle */bald()});
new MutationObserver(bald).observe($('#view'),{attributes:true,attributeFilter:['class']});// Ansicht gewechselt
new ResizeObserver(()=>passe()).observe(F);

/* ---------- Bedienung ---------- */
function klick(e){const b=e.target.closest('button');if(!b||b.disabled||b.closest('#bfv'))return;/* Knöpfe der Ansicht: mod/ansichtsbefehle.js */const q=b.getBoundingClientRect(),d=b.dataset,klein=!!b.closest('#fxbar');
 b.blur();// sonst löst Enter nach dem getippten Abstand den Knopf nochmals aus
 if(d.bfa==='kop'||d.bfkop){const k=$('#fx_k');k.checked=!k.checked;bald();C.say(k.checked?'Drehen und Spiegeln behalten das Original (Kopie).':'Drehen und Spiegeln ohne Kopie.');return}
 if(K.MODE)K.modeCancel();if(C.schieben6&&C.schieben6.MV)C.schieben6.cancel();// ein angefangenes Verschieben/Drehen zuerst abbrechen
 zeichne();if(!M0)return;const m=M0;
 const auf=(hd,L)=>K.menu({hd,L,id:m.id,ids:m.ids},q.left-2,q.bottom+1);
 if(d.bfm)return auf(m.hd,klein?RMINI:REST);
 if(d.bfa==='del'){K.delSel(false);bald();return}// wie Entf, im Umbau mit der Frage Abbruch/Löschen
 if(['dp','mm','mw','ma','of','ar','tr','ab','sl','al'].includes(d.bfa)){const x=fxK(d.bfa);if(x){WO2=b;x.click();bald();return}}
 const r=d.bfa?allg(m,AL.find(a=>a[0]===d.bfa)[2]):BEF[+d.bf];if(!r)return;
 if(r.sub)return auf(m.hd+' · '+kurz(r.t),r.sub());
 if(r.f)r.f();
 if((d.bfa==='mv'||d.bfa==='co')&&!(m.ids.length===1&&C.kindOf(m.ids[0])==='open'))C.say((d.bfa==='co'?'Kopieren':'Verschieben')+': Richtung mit der Maus zeigen, Abstand tippen «1.20» + Enter. Klick setzt ab, Esc bricht ab.');
 bald()}
Z.addEventListener('click',klick);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#fxbar button');if(!t)return;if(t.matches('[data-bfa],[data-bf],[data-bfm],[data-bfkop]')){e.stopPropagation();klick(e)}else if(e.isTrusted)WO2=t},true);

/* ---------- Versetzen und Reihe: Werte eintippen, dann im Plan klicken ---------- */
let WO2=null,OP='';// Knopf, unter dem das Feld aufgeht
document.body.insertAdjacentHTML('beforeend','<div id="bfw"><label class="r">Anzahl <input id="fx_n" type="number" value="3" min="1" max="50"></label><label class="r">Abstand <input id="fx_a" type="number" value="250"> cm</label><label class="v">Abstand <input id="fx_d" type="number" value="120"> cm</label><input id="fx_k" type="checkbox" hidden><span></span><button type="button" class="ib">Erstellen</button></div>');
const BW=$('#bfw');
function werte(op){OP=op;const offen=op==='arop',b=WO2&&WO2.isConnected&&WO2.offsetWidth?WO2:fxK(op==='versatz'?'of':'ar')||Z;WO2=null;
 BW.className='auf '+(op==='versatz'?'versatz':'reihe');BW.querySelector('span').textContent=offen?'':op==='versatz'?'dann Seite im Plan anklicken':'dann Richtung im Plan anklicken';BW.querySelector('button').hidden=!offen;
 const q=b.getBoundingClientRect(),oben=!!b.closest('#bfl');BW.style.left=Math.max(4,Math.min(q.left,innerWidth-BW.offsetWidth-6))+'px';const L=(oben?b:b.closest('#fxbar')||b).getBoundingClientRect(),u=L.bottom+4;BW.style.top=(oben||u+BW.offsetHeight<innerHeight-8?u:L.top-BW.offsetHeight-6)+'px';// unter der Leiste, damit die Seite am Bauteil anklickbar bleibt

 const f=$(op==='versatz'?'#fx_d':'#fx_n');f.focus();f.select()}
function werteZu(){BW.classList.remove('auf');OP=''}
function reihe(){const n=C.kontext3.zahl('fx_n'),a=C.kontext3.zahl('fx_a')/100;werteZu();C.say(C.kontext3.reiheOpen(n,a))}
BW.querySelector('button').onclick=reihe;
BW.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();if(OP==='arop')reihe();else e.target.blur()}
 else if(e.key==='Escape'){const o=OP;werteZu();e.target.blur();if(o!=='arop')C.svg.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}});
document.addEventListener('pointerdown',e=>{if(OP&&!e.target.closest('#bfw')&&(e.button===0||OP==='arop'))werteZu()},true);
document.addEventListener('keydown',e=>{if(OP&&e.key==='Escape'&&!e.target.closest?.('#bfw'))werteZu()},true);
C.befehle={zeichne,werte,get mini(){return RMINI},get m(){return M0},get rest(){return REST}};
bald();
