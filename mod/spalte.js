// mod:spalte – Aufteilung links/rechts (Christian 26.12.2026): «ich habe ja auf der linken Seite dann genau das Gleiche … dann muss ich
// es rechts nicht auch nochmal haben», «ein bisschen breiter … oder ich will es selber verschieben können».
//  Links: alles zum gewählten Bauteil. #props (Kern, HOOKS.props/propsAdd) wohnt dafür in der Kontextleiste (mod/kuerzel.js), unter dem Aufbau
//         bzw. der Vorlage (#topt). Ist nichts gewählt, stehen dort die Pläne.
//  Rechts: die Prüfung. Darüber nur, was zur offenen Ansicht gehört (Planblatt, Nachweis, Situation, 4D …).
//  Beide Spalten: Rand ziehen ändert die Breite, Doppelklick stellt sie zurück; gemerkt je Gerät. Beim Wählen ändert keine Spalte die
//  Breite, der Plan bleibt stehen.
//  Wieder an einem Ort: Löschen, Drehen, Tauschen stehen in der Leiste und im Rechtsklick, darum in #props links ausgeblendet.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s);
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}};
const side=$('#side'),pb=$('#pb'),props=$('#props'),app=$('#app');

{const s=document.createElement('style');s.textContent=`
#side,#pb{position:relative}
#side #props>.grhin,#side #props>.ttl:first-child:has(+.sub+.grhin),#side #props>.sub:has(+.grhin){display:none}/* nichts gewählt */
#side.ohne #propsh,#side.ohne #props{display:none}
#side h3{display:flex;align-items:center}#sidex{margin-left:auto;border:0;background:none;cursor:pointer;color:var(--leise);font-size:17px;line-height:1;padding:2px 6px;border-radius:5px}#sidex:hover{color:var(--ink);background:var(--akz2)}
aside#side{padding:8px 12px;font-size:12.5px}
#side #checks .chk{font-size:12.5px;line-height:1.4;margin:0 0 6px;border-radius:8px;padding:7px 58px 7px 10px}#side #checks .chk small{font-size:11px;margin-top:3px}
#side #checks .pqg{margin:14px 0 5px}#side #pq .pqb button{font-size:12px;padding:3px 10px}
.spz{position:fixed;width:9px;z-index:20;cursor:col-resize;touch-action:none}.spz::after{content:'';position:absolute;left:4px;top:0;bottom:0;width:2px;background:transparent;transition:background .12s}.spz:hover::after,.spz.an::after{background:var(--sel,#0a84ff)}
body.spzieh,body.spzieh *{cursor:col-resize!important;user-select:none!important}
#kzCtx #props{margin-top:8px;padding-top:4px;border-top:1px solid var(--rand)}#kzCtx #topt:empty+#props{border-top:0;margin-top:0}
#kzCtx #props>.ttl:first-child{display:none}#kzCtx #props :is([data-act="del"],[data-fang-act="del"],[data-hua="del"],[data-pk2rdel],[data-tma="ffdel"],[data-za="del"],[data-zsact="del"],[data-kap="weg"]){display:none}
/* Dach im Grundriss: Form, Neigung, Vorsprung stehen oben (mod/dach4.js); in Fassade, Schnitt und 3D nur hier */
#kzCtx #topt:has([data-d4f])~#props .row:has([data-k="rtyp"],[data-k="rneig"],[data-k="rvor"]){display:none}
#kzCtx #props .row{grid-template-columns:minmax(0,102px) minmax(0,1fr)}#kzCtx #props .row label{overflow-wrap:break-word;min-width:0;hyphens:auto}
#topt .s3td{margin-top:10px;padding-top:8px;border-top:1px solid var(--rand)}#topt .s3td>summary{cursor:pointer;font-weight:600;font-size:12.5px;padding:3px 0}
#kzCtx #props .btns{flex-wrap:wrap}#kzCtx #props .btns .ib{font-size:12px;padding:4px 8px}
#kzCtx #props .btns:not(:has(>:not([data-act="del"]))){display:none}
.bk .bkm{margin-top:3px}
.nw416{width:100%;border-collapse:collapse;font-size:12px;margin:4px 0}.nw416 th,.nw416 td{text-align:right;padding:2px 0 2px 6px;border-bottom:1px solid #eef1f4;font-variant-numeric:tabular-nums}.nw416 th:first-child,.nw416 td:first-child{text-align:left;padding-left:0}
@media(max-width:900px){.spz{display:none}}`;document.head.appendChild(s)}

/* ================= Wo #props steht ================= */
/* .grhin = Geschosshöhe und Decke, steht im Register Grundlagen */
const leer=()=>{const s=props.querySelector('.sub');return !!(s&&/^Nichts gewählt/.test(s.textContent)&&![...props.children].some(e=>!e.matches('.ttl,.sub,.grhin')))||props.textContent.trim()===''};
let LINKS=false,ST=null,WZ=false;
function ort(st){ST=st;const wz=!!st&&!st.el&&st.key!=='t:sel'&&!leer()/* Werkzeug mit eigenen Einstellungen, z. B. Parkfeld */,l=!!(st&&st.el)||wz;if(l!==LINKS||l&&props.parentNode.lastElementChild!==props)C.feldOffen();/* Umhängen nähme dem Feld den Fokus: Eingabe gilt vorher noch für das bisherige Bauteil */
 if(l!==LINKS){LINKS=l;if(l)$('#kzCtx .kzcb').appendChild(props);else $('#propsh').after(props)}
 if(l){const cb=$('#kzCtx .kzcb'),t=$('#topt'),sym=/^ZS/.test(C.sel||'')||wz;if(sym?cb.lastElementChild!==t:cb.lastElementChild!==props)cb.appendChild(sym?t:props)}/* Symbol: zuerst die Masse, dann die Liste zum Tauschen */
 if(wz&&!WZ){pb.scrollTop=0;$('#kzCtx .kzcb').scrollTop=0}/* sonst stehen die Einstellungen über der weit gescrollten Liste */WZ=wz;
 auf()}
(H.ctxNeu=H.ctxNeu||[]).push(st=>ort(st));

/* ================= Rechte Spalte auf/zu ================= */
let AUF=(ls('bzcad-spalte')||(innerWidth<1600?'zu':'auf'))==='auf';/* Laptop, Tablet: zuerst zu, sonst bleibt zu wenig Plan */
const muss=()=>C.viewMode==='layout'||!LINKS&&!leer()&&!/^(schnitt|ansicht|plan|d3|beide)$/.test(C.viewMode);/* Schnitt und Fassade zeigen rechts nur Höhen zum Nachlesen: geht nicht von selbst auf */
// Plan bleibt am Ort: ändert eine Spalte ihre Breite, rückt die Mitte der Ansicht um den halben Unterschied nach
function halten(f){const v=$('#view'),a=v.getBoundingClientRect();f();const b=v.getBoundingClientRect(),pv=C.pv,vm=C.viewMode;if(!pv||!pv.s||vm==='layout'||vm==='d3')return;
 const dx=(b.left-a.left)+(b.width-a.width)/2;if(Math.abs(dx)<.5)return;const A=[pv.cx,pv.cy],o=C.W2S(A),ex=C.W2S([A[0]+1,A[1]]),ey=C.W2S([A[0],A[1]+1]),
 m=[ex[0]-o[0],ey[0]-o[0],ex[1]-o[1],ey[1]-o[1]],d=m[0]*m[3]-m[1]*m[2];if(Math.abs(d)<1e-9)return;pv.cx+=m[3]*dx/d;pv.cy-=m[2]*dx/d}
// beim Abwählen ist #props kurz noch voll: erst am Ende des Ablaufs entscheiden, sonst geht die Spalte auf und wieder zu und der Plan rutscht
let WART=false;function auf(){if(WART)return;WART=true;queueMicrotask(()=>{WART=false;stellen()})}
function stellen(){side.classList.toggle('ohne',LINKS||leer());const an=AUF||muss(),B=document.body;
 if(B.classList.contains('rbzu')===an)halten(()=>{B.classList.toggle('rbzu',!an);B.classList.toggle('rbside',an)});
 const f=document.querySelectorAll('#checks .chk.f:not(.erl)').length,w=document.querySelectorAll('#checks .chk.w:not(.erl)').length;
 $('#sidetog').innerHTML=`<span>Prüfung</span>${f?`<b title="${f} Fehler">${f}</b>`:w?`<b class="w" title="${w} Warnungen">${w}</b>`:''}`;$('#sidex').style.display=muss()?'none':'';griffe()}
side.insertAdjacentHTML('afterbegin','<button type="button" id="sidetog" title="Prüfung einblenden"></button>');
$('#checksh').insertAdjacentHTML('beforeend','<button type="button" id="sidex" title="Prüfung ausblenden">›</button>');
$('#sidetog').onclick=()=>{AUF=true;ls('bzcad-spalte','auf');auf()};
$('#sidex').onclick=()=>{AUF=false;ls('bzcad-spalte','zu');auf()};
new MutationObserver(()=>{if(ST&&ST.el){if(props.querySelector('.ttl'))C.ctxUpdate()}else ort(ST)}).observe(props,{childList:true});
new MutationObserver(()=>auf()).observe($('#checks'),{childList:true});

/* ================= Breite ziehen ================= */
const SP={pb:{k:'bzcad-breite-links',v:'--pw',std:240,min:180,max:480},side:{k:'bzcad-breite-rechts',v:'--sw',std:330,min:240,max:640}};
const breite=(n,b)=>{const S=SP[n];S.b=Math.round(Math.max(S.min,Math.min(S.max,innerWidth*.4,b)));app.style.setProperty(S.v,S.b+'px')};
function griffe(){for(const n in SP){const S=SP[n];if(!S.g)continue;const r=(n==='pb'?pb:side).getBoundingClientRect(),zu=n==='side'&&document.body.classList.contains('rbzu');
  S.g.style.cssText=`display:${zu||!r.width?'none':''};left:${(n==='pb'?r.right:r.left)-5}px;top:${r.top}px;height:${r.height}px`}}
for(const n in SP){const S=SP[n];breite(n,+ls(S.k)||S.std);const g=S.g=document.createElement('div');g.className='spz';g.dataset.spz=n;g.title='Ziehen: Breite ändern · Doppelklick: zurücksetzen';document.body.appendChild(g);
 let x0=null,b0=0;
 g.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();x0=e.clientX;b0=S.b;g.setPointerCapture(e.pointerId);g.classList.add('an');document.body.classList.add('spzieh')});
 g.addEventListener('pointermove',e=>{if(x0===null)return;halten(()=>breite(n,b0+(n==='pb'?1:-1)*(e.clientX-x0)));griffe()});
 const los=()=>{if(x0===null)return;x0=null;g.classList.remove('an');document.body.classList.remove('spzieh');ls(S.k,S.b)};
 g.addEventListener('pointerup',los);g.addEventListener('pointercancel',los);
 g.addEventListener('dblclick',()=>{halten(()=>breite(n,S.std));ls(S.k,null);griffe()})}
new ResizeObserver(griffe).observe($('#view'));addEventListener('resize',()=>{for(const n in SP)breite(n,+ls(SP[n].k)||SP[n].std);griffe()});

H.refresh.push(()=>auf());H.start.push(()=>auf());
C.spalte={zeigen(){C.ctxAuf();if(!LINKS&&!AUF){AUF=true;auf()}},get links(){return LINKS},get breite(){return{links:SP.pb.b,rechts:SP.side.b}}};
