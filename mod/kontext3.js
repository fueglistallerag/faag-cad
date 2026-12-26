// mod:kontext3 – Befehle direkt am Element (Christian 21.12.2026)
// 1. Minileiste wie Excel: wer ein Element anklickt, bekommt daneben eine kompakte Symbolleiste (2 Zeilen, Tooltip mit Kürzel):
//    Verschieben MV, Kopieren CO, Drehen RO (+ Winkel, Drehpunkt), Spiegeln MM (↕, Achse), Versetzen OF (+ Abstand),
//    Reihe AR (+ Anzahl × Abstand), Stutzen/Verbinden TR, Teilen SL, Ausrichten AL, Löschen. Sie steht neben dem Element,
//    nie darüber und nie über den blauen Massen. Das frühere Feld «Bearbeiten» rechts gibt es nicht mehr doppelt:
//    die Leiste ist dasselbe Element (#fxbar, gleiche Knöpfe/Felder), nur frei schwebend.
//    Rechtsklick: kurzes Menü (Verschieben, Kopieren, Drehen, Spiegeln, Phase, Eigenschaften, Löschen), Rest unter «Mehr …».
// 2. Verschieben mit Abstand: während MV Richtung mit der Maus zeigen, «1.20» + Enter (oder «1.20 45°», «x y»).
//    Reihe auch für Fenster/Türen (der Wand entlang). Versatz/Reihe mit Abstand in der Leiste.
// 3. Türaufschlag: Griff am Ende des Türblatts ziehen (rastet am Wandanschlag und an 90°), Winkel antippen = eintippen.
//    Ein bewusst gesetzter Winkel bis zum Anschlag ist keine Warnung mehr; Schnellkorrektur «Winkel übernehmen».
// 4. Tür in der Aussenwand: Blockrahmen statt Zarge, innen wandbündig (1:50 und 1:20), ohne Auswahl.
// 5. Auswahlmasse weichen Beschriftungen aus (Hebeschiebefenster: Mass 3.00 nicht über «UK.F.ST.»), Haken edOff im Kern.
const C=window.CAD,H=C.HOOKS;
H.ctxKurz=H.ctxKurz||[];H.edOff=H.edOff||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,BLAU='#0a84ff',esc=s=>C.esc(String(s??'')),fm=v=>C.fm(v),f1=v=>(+v).toFixed(1);
const $=s=>document.querySelector(s);
const inPlan=()=>C.viewMode==='plan'&&!C.blatt;
function selIds(){return C.kontext&&C.kontext.selIds?C.kontext.selIds():(C.hl.size?[...C.hl]:C.sel?[C.sel]:[])}

/* ================================================================ 1. Minileiste */
const ICON={
 mv:'M8 1v14M1 8h14M8 1l-2.5 2.5M8 1l2.5 2.5M8 15l-2.5-2.5M8 15l2.5-2.5M1 8l2.5-2.5M1 8l2.5 2.5M15 8l-2.5-2.5M15 8l-2.5 2.5',
 co:'M5 5h9v9H5zM2 11V2h9',
 ro:'M13 8a5 5 0 1 1-1.5-3.6M13 2v3h-3',
 dp:'M8 2v12M2 8h12M8 5.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5',
 mm:'M8 1v14M6 4L2 8l4 4zM10 4l4 4-4 4z',
 mw:'M1 8h14M4 6L8 2l4 4zM4 10l4 4 4-4z',
 ma:'M2 14L14 2M5 13l-3-1 1-3M11 3l3 1-1 3',
 of:'M2 3h12M2 11h12M8 5v4M6.5 7.5L8 9l1.5-1.5',
 ar:'M2 5h3v6H2zM6.5 5h3v6h-3zM11 5h3v6h-3z',
 tr:'M2 12h7V3M9 12h5M12 10l2 2-2 2',
 ab:'M2 14V9a7 7 0 0 1 7-7h5',
 sl:'M1 8h5M10 8h5M8 3v10',
 al:'M2 2v12M5 4h9M5 8h6M5 12h8',
 del:'M3 4h10M6 4V2h4v2M4.5 4l.8 10h5.4l.8-10',
};
const ic=k=>`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[k]}"/></svg>`;
// gemerkte Werte der Felder (die Leiste wird bei jedem Neuzeichnen neu gebaut)
const V={fx_w:'90',fx_d:'120',fx_n:'3',fx_a:'250',fx_k:false};
document.addEventListener('input',e=>{const t=e.target;if(t&&t.closest&&t.closest('#fxbar')&&t.id in V)V[t.id]=t.type==='checkbox'?t.checked:t.value},true);
document.addEventListener('change',e=>{const t=e.target;if(t&&t.closest&&t.closest('#fxbar')&&t.id in V)V[t.id]=t.type==='checkbox'?t.checked:t.value},true);
const K3CSS=`#fxbar.k3bar{position:fixed;z-index:55;/* unter Dialogen (z 60) */background:#fff;border:1px solid #cfd6de;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.16);padding:3px 4px;display:flex;flex-direction:column;gap:2px;margin:0;user-select:none;width:max-content}
#fxbar.k3bar .k3r{display:flex;align-items:center;gap:1px}
#fxbar.k3bar .k3c{display:inline-flex;align-items:center;gap:1px}
#fxbar.k3bar .k3sep{width:1px;height:18px;background:#e3e6ea;margin:0 3px}
#fxbar.k3bar button{width:26px;height:26px;min-width:0;padding:0;margin:0;border:1px solid transparent;border-radius:5px;background:none;color:#2b3440;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;font-size:11px}
#fxbar.k3bar button:hover{background:#eaf2ff;border-color:#cfe3ff}#fxbar.k3bar button.rot{color:#c0392b}#fxbar.k3bar button:disabled{opacity:.3;pointer-events:none}
#fxbar.k3bar input[type=number]{width:40px;height:22px;padding:0 3px;font-size:11.5px;border:1px solid #d5dbe2;border-radius:4px;margin:0;flex:none;-moz-appearance:textfield}
#fxbar.k3bar input[type=number]::-webkit-inner-spin-button{display:none}
#fxbar.k3bar .u{font-size:11px;color:#6b7280;margin:0 2px 0 1px}
#fxbar.k3bar label{display:inline-flex;align-items:center;gap:2px;font-size:11px;color:#6b7280;margin:0 2px}#fxbar.k3bar label input{width:auto;margin:0}
#fxbar.k3bar.weg{visibility:hidden;pointer-events:none}`;
{const st=document.createElement('style');st.textContent=K3CSS;document.head.appendChild(st)}

// Kürzel aus der Kürzelliste (je Benutzer änderbar) für den Tooltip
function kz(id,def){try{const L=C.kuerzelListe&&C.kuerzelListe.CMDS;const c=L&&L.find(x=>x.id===id);const m=C.kuerzel&&C.kuerzel.codeOf?C.kuerzel.codeOf(id):null;return m||(c&&c.codes&&c.codes[0])||def}catch(_){return def}}
function barHtml(ids){const k=ids.map(C.kindOf),walls=k.filter(x=>x==='wall').length,opens=k.every(x=>x==='open');
 const B=(attr,icon,ti,code,dis,cls)=>`<span class="k3c"><button ${attr} title="${esc(ti)}${code?' ('+code+')':''}"${dis?' disabled':''}${cls?` class="${cls}"`:''}>${ic(icon)}</button></span>`;
 const I=(id,t,u,w=40)=>`<input id="${id}" type="number" value="${esc(V[id])}" title="${esc(t)}" style="width:${w}px">${u?`<span class="u">${u}</span>`:''}`;
 const sep='<span class="k3sep"></span>';
 if(opens){// Fenster/Tür: der Wand entlang
  return `<div class="k3r">${B('data-k3="mv"','mv','Verschieben – der Wand entlang, Abstand tippen',kz('move','MV'))}${B('data-k3="co"','co','Kopieren',kz('copy','CO'))}${sep}`+
   `<span class="k3c">${B('data-k3="arop"','ar','Reihe: Kopien der Wand entlang (Anzahl × Abstand, negativ = andere Richtung)',kz('array','AR'))}${I('fx_n','Anzahl Kopien','×',30)}${I('fx_a','Abstand Achse–Achse in cm','cm')}</span>${sep}${B('data-k3="del"','del','Löschen','Entf',0,'rot')}</div>`}
 return `<div class="k3r">${B('data-k3="mv"','mv','Verschieben – Richtung mit der Maus, Abstand tippen «1.20» + Enter',kz('move','MV'))}${B('data-k3="co"','co','Kopieren – Richtung zeigen, Abstand tippen',kz('copy','CO'))}${sep}`+
  `<span class="k3c">${B('data-fx="dreh"','ro','Drehen mit der Maus um die Mitte: rastet bei 45°/90° und parallel zu Wänden und Parzelle, Winkel tippen + Enter',kz('rotate','RO'))}${I('fx_w','Winkel ° (gegen den Uhrzeigersinn)','°',34)}</span>${B('data-f2fx="drehpkt"','dp','Drehpunkt im Plan klicken, dann drehen')}${sep}`+
  `${B('data-fx="spiegeln"','mm','Spiegeln an der senkrechten Achse durch die Mitte',kz('mirrorpick','MM'))}${B('data-f2fx="spw"','mw','Spiegeln an der waagrechten Achse')}${B('data-f2fx="spa"','ma','Spiegeln: Achse aus zwei Punkten klicken')}<span class="k3c"><label title="Original behalten, gespiegelte Kopie erstellen"><input id="fx_k" type="checkbox"${V.fx_k?' checked':''}>Kopie</label></span></div>`+
  `<div class="k3r"><span class="k3c">${B('data-fx="versatz"','of','Versetzen: Kopie parallel im Abstand – Abstand tippen, dann Seite klicken',kz('offset','OF'),!walls)}${I('fx_d','Abstand cm','cm')}</span>${sep}`+
  `<span class="k3c">${B('data-fx="reihe"','ar','Reihe: Kopien im gleichen Abstand – Anzahl × Abstand, dann Richtung klicken',kz('array','AR'))}${I('fx_n','Anzahl Kopien','×',30)}${I('fx_a','Abstand cm','cm')}</span>${sep}`+
  `${B('data-fx="stutzen"','tr',walls===2?'Verbinden: beide Wände bis Ecke/T':'Stutzen/Verlängern bis an eine andere Wand (zwei Wände gewählt = Verbinden)',kz('trim','TR'),!walls)}${walls?B('data-fx="runden"','ab','Abrunden: zweite Wand anklicken – Radius 0 = Ecke, Radius tippen = Bogenwand',kz('fillet','AB'),walls>2):''}${B('data-fx="teilen"','sl','Teilen: Punkt auf der Wand klicken',kz('split','SL'),walls!==1||ids.length!==1)}${B('data-fx="ausrichten"','al','Ausrichten an der Flucht einer anderen Wand',kz('align','AL'),!walls)}${sep}${B('data-k3="del"','del','Löschen','Entf',0,'rot')}</div>`}
function busy(){const m=C.kontext&&(C.kontext.MODE||C.kontext.MENU);return !!(SHIFT||m||C.drag||(C.kuerzelListe&&C.kuerzelListe.modus&&C.kuerzelListe.modus())||DG)}
function buildBar(){const P=$('#props');const old=document.getElementById('fxbar');if(old)old.remove();
 if(!P||!inPlan()||C.tool!=='sel')return;const ids=selIds().filter(id=>id!=='PK'&&id!=='DACH');if(!ids.length)return;
 if(ids.some(id=>['roof','pk'].includes(C.kindOf(id))))return;
 const d=document.createElement('div');d.id='fxbar';d.className='k3bar';d.dataset.f2='1';d.innerHTML=barHtml(ids);d.dataset.ids=ids.join(',');P.appendChild(d);
 d.addEventListener('pointerdown',e=>e.stopPropagation());
 place()}
H.refresh.unshift(()=>{try{buildBar()}catch(e){console.warn(e)}});
// Bei Zoom/Verschieben des Plans mitwandern
H.planDraw.push(lv=>{if(lv===C.M.cur)requestAnimationFrame(place);return ''});

// Lage: neben dem Element, nicht darüber, nicht über Massen/Beschriftungen
let LASTCLICK=null;
document.addEventListener('pointerdown',e=>{if(e.button===2){const d=document.getElementById('fxbar');if(d)d.classList.add('weg')}if(e.button===0&&e.target&&e.target.closest&&e.target.closest('#svg'))LASTCLICK=[e.clientX,e.clientY]},true);
function selShapes(ids){// Bildschirm-Polygone der gewählten Elemente
 const out=[];C.joints();
 for(const id of ids){const k=C.kindOf(id),e=C.findAny(id);if(!e)continue;
  if(k==='wall'){const I=C.infC.get(e.id)||C.info(e);const q=[C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0]),C.pt(I,I.L,I.d[I.d.length-1]),C.pt(I,0,I.d[I.d.length-1])].map(C.W2S);out.push(q);continue}
  if(k==='open'){const w=C.M.walls.find(x=>x.id===e.wall);if(!w)continue;const I=C.infC.get(w.id)||C.info(w),lo=e.t-e.w/2,hi=e.t+e.w/2,R=e.kind==='tuer'?e.w:0;
   const d0=Math.min(...I.d)-R,d1=Math.max(...I.d)+R;out.push([C.pt(I,lo,d0),C.pt(I,hi,d0),C.pt(I,hi,d1),C.pt(I,lo,d1)].map(C.W2S));continue}
  for(const g of document.querySelectorAll(`#svg [data-id="${CSS.escape(id)}"]`)){const r=g.getBoundingClientRect(),s=C.svg.getBoundingClientRect();if(r.width>4000)continue;
   out.push([[r.left-s.left,r.top-s.top],[r.right-s.left,r.top-s.top],[r.right-s.left,r.bottom-s.top],[r.left-s.left,r.bottom-s.top]])}}
 return out}
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function obstRects(s){const out=[];// Massbeschriftungen, Griffe, Texte im Plan (Bildschirm, relativ zum SVG)
 for(const el of document.querySelectorAll('#svg [data-ed], #svg [data-amed], #svg [data-m2ed], #svg [data-b2ed], #svg [data-grip], #svg [data-door], #svg [data-zg], #svg [data-tr2], #svg text:not([data-awl] text), #svg [data-k3ang]')){const r=el.getBoundingClientRect();if(!r.width||r.width>900)continue;out.push([r.left-s.left-8,r.top-s.top-8,r.right-s.left+8,r.bottom-s.top+8])}
 return out}
// Gleiche Auswahl, gleiche Mitte, gleicher Ausschnitt: die Leiste bleibt stehen, auch nach Drehen und Spiegeln (Christian 26.12.2026: «immer am gleichen Ort»)
// Nur bei Elementen mit dem Werkzeug in der Mitte oder nach einem Klick in die Leiste selbst; sonst sucht sie wie bisher den besten Platz (nicht im Weg beim Weiterzeichnen).
let FEST=null,INLEISTE=false;document.addEventListener('pointerdown',e=>{INLEISTE=!!(e.target.closest&&e.target.closest('#fxbar'))},true);
function place(){const d=document.getElementById('fxbar');if(!d||!d.classList.contains('k3bar'))return;
 if(busy()||!inPlan()){d.classList.add('weg');return}
 const ids=(d.dataset.ids||'').split(',').filter(Boolean);if(!ids.length){d.classList.add('weg');return}
 const s=C.svg.getBoundingClientRect(),W=d.offsetWidth,Hh=d.offsetHeight;if(!W)return;
 const shapes=selShapes(ids);if(!shapes.length){d.classList.add('weg');return}
 const dg=document.querySelector('#svg [data-zg="rot"] circle,#svg [data-tr2="rot"] circle'),MI=dg?C.S2W(+dg.getAttribute('cx'),+dg.getAttribute('cy')):C.kontext&&C.kontext.center?C.kontext.center(ids):null,KEY=ids.join()+'|'+[C.pv.s,...C.W2S([0,0]),s.width,s.height,s.left,s.top,W,Hh,document.querySelectorAll('#svg [data-f2verb]').length/* Knopf «Verbinden» kommt dazu: Leiste weicht aus */].map(v=>Math.round(v*10)/10).join();
 if(FEST&&MI&&(dg||INLEISTE)&&FEST.key===KEY&&dist(FEST.mi,MI)<.06){FEST.mi=MI;d.style.left=FEST.x;d.style.top=FEST.y;d.dataset.pen=FEST.pen;d.classList.remove('weg');return}
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const P of shapes)for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
 x0=Math.max(x0,0);y0=Math.max(y0,0);x1=Math.min(x1,s.width);y1=Math.min(y1,s.height);
 let A=LASTCLICK?[LASTCLICK[0]-s.left,LASTCLICK[1]-s.top]:null;
 if(!A||A[0]<x0-60||A[0]>x1+60||A[1]<y0-60||A[1]>y1+60)A=[(x0+x1)/2,(y0+y1)/2];
 const R=obstRects(s),G=16,cands=[];
 for(const k of [1,2,3.5,5.5])for(const [dx,dy] of [[G,-Hh-G],[G,G],[-W-G,-Hh-G],[-W-G,G],[-W/2,-Hh-2*G],[-W/2,2*G],[2*G,-Hh/2],[-W-2*G,-Hh/2]])cands.push([A[0]+dx*k+(dx<0&&dx!==-W/2?-W*(k-1)*0:0),A[1]+dy*k]);
 cands.push([x1+G,(y0+y1)/2-Hh/2],[x0-W-G,(y0+y1)/2-Hh/2],[(x0+x1)/2-W/2,y0-Hh-G],[(x0+x1)/2-W/2,y1+G]);
 let best=null;
 for(let [cx,cy] of cands){cx=Math.max(4,Math.min(cx,s.width-W-4));cy=Math.max(4,Math.min(cy,s.height-Hh-4));
  let pen=0;const N=6,M=3;
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const p=[cx+W*i/N,cy+Hh*j/M];for(const P of shapes)if(inPoly(p,P)){pen+=3;break}}
  for(const r of R){const ox=Math.min(cx+W,r[2])-Math.max(cx,r[0]),oy=Math.min(cy+Hh,r[3])-Math.max(cy,r[1]);if(ox>0&&oy>0)pen+=1+ox*oy/400}
  const sc=pen*1000+Math.hypot(cx+W/2-A[0],cy+Hh/2-A[1]);if(!best||sc<best.sc)best={sc,cx,cy,pen}}
 d.style.left=Math.round(s.left+best.cx)+'px';d.style.top=Math.round(s.top+best.cy)+'px';d.classList.remove('weg');d.dataset.pen=best.pen;FEST=MI?{key:KEY,mi:MI,x:d.style.left,y:d.style.top,pen:best.pen}:null}
window.addEventListener('resize',()=>requestAnimationFrame(place));

// Knöpfe ohne Gegenstück in mod/fang.js/fang2.js
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#fxbar [data-k3]');if(!b)return;e.stopPropagation();e.preventDefault();
 const a=b.dataset.k3,ids=selIds();if(!ids.length)return C.say('Zuerst ein Element wählen.');
 if(a==='mv'||a==='co'){let c=C.kontext.center(ids)||C.cursor;if(LASTCLICK){const r=C.svg.getBoundingClientRect();c=C.S2W(LASTCLICK[0]-r.left,LASTCLICK[1]-r.top)}/* Bezugspunkt = wo das Element angeklickt wurde */if(a==='co')C.kontext.doCopy(c);else C.kontext.startMove(ids,c,false);
  if(!(ids.length===1&&C.kindOf(ids[0])==='open'))C.say((a==='co'?'Kopieren':'Verschieben')+': Richtung mit der Maus zeigen, Abstand tippen «1.20» + Enter (oder «1.20 45°», «x y»). Klick setzt ab, Esc bricht ab.');
  const d=document.getElementById('fxbar');if(d)d.classList.add('weg');return}
 if(a==='del'){C.kontext.delSel(false);return}
 if(a==='arop'){C.say(reiheOpen(+C.numv(V.fx_n),C.numv(V.fx_a)/100));return}},true);
// Enter in den Feldern Abstand/Anzahl löst den Befehl aus (Drehen macht mod/fang2.js)
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const t=e.target;if(!t||!t.closest||!t.closest('#fxbar'))return;
 if(t.id==='fx_d'){e.preventDefault();e.stopPropagation();C.fang.fxStart('versatz')}
 else if(t.id==='fx_n'||t.id==='fx_a'){e.preventDefault();e.stopPropagation();const ids=selIds();if(ids.length&&ids.every(i=>C.kindOf(i)==='open'))C.say(reiheOpen(+C.numv(V.fx_n),C.numv(V.fx_a)/100));else C.fang.fxStart('reihe')}},true);

/* ---------- Rechtsklick: kurzes Menü, Rest unter «Mehr …» ---------- */
// Ins «Mehr …» wandern die allgemeinen, selten gebrauchten Einträge (Spiegeln waagrecht, Abbruch Stück, Stich, Eigenschaften).
// Was ein Modul für genau diese Bauteilart anbietet (Öffnungsart, Flügel, Grösse, Vorhangschiene …), bleibt oben: das ist das Wichtigste.
const MEHR=[/^Spiegeln ↕$/,/^Aufbauten als Tabelle/,/^Typ bearbeiten/,/^Abbruch \(Stück\)$/,/^Stich ändern/,/^Eigenschaften$/];
H.ctxKurz.push((L,ctx)=>{if(!ctx.id)return L;const mehr=L.filter(r=>r&&r.t&&MEHR.some(re=>re.test(r.t)));if(mehr.length<2)return L;
 const rest=L.filter(r=>!mehr.includes(r)),i=rest.findIndex(r=>r&&r.t&&/^(Löschen|Abbruch \(gelb\))$/.test(r.t));
 const out=i>=0?[...rest.slice(0,i),{t:'Mehr …',key:'›',sub:()=>mehr},'-',...rest.slice(i)]:[...rest,'-',{t:'Mehr …',key:'›',sub:()=>mehr}];
 return out.filter((r,k)=>!(r==='-'&&out[k-1]==='-'))});

/* ================================================================ 2. Verschieben mit Abstand, Reihe für Öffnungen */
H.commands.unshift((s,q)=>{const K=C.kontext,m=K&&K.MODE;if(!m||m.k!=='mov')return null;
 const t=(q||s).trim().toLowerCase().replace(/,/g,'.');
 const r=t.match(/^(-?\d+(?:\.\d+)?)\s*(cm|m)?(?:\s+(-?\d+(?:\.\d+)?)\s*°)?$/);if(!r)return null;
 let d=+r[1];if(r[2]==='cm'||(!r[2]&&C.einheit&&C.einheit()==='cm'))d/=100;
 let u;if(r[3]!=null){const a=+r[3]*DEG;u=[Math.cos(a),Math.sin(a)]}
 else{if(len(m.d)<1e-3)return 'Zuerst mit der Maus die Richtung zeigen, dann den Abstand tippen.';const a=Math.round(Math.atan2(m.d[1],m.d[0])/(15*DEG))*15*DEG;u=[Math.cos(a),Math.sin(a)]}
 const v=mul(u,d);m.d=v;K.restore(m.S);K.xform(m.S,p=>[p[0]+v[0],p[1]+v[1]],x=>x,0,null);/* mod:genau ohne Rundung je Punkt */
 if(K.modeDone)K.modeDone();return (m.copy?'Kopie':'Verschoben')+' um '+fm(Math.abs(d))+' m ('+Math.round(Math.atan2(u[1],u[0])/DEG)+'°).'});
function reiheOpen(n,a,_z){const ids=selIds();const o=ids.length===1&&C.findAny(ids[0]);if(!o||C.kindOf(o.id)!=='open')return 'Ein Fenster oder eine Tür wählen.';
 if(!(n>=1&&n<=50))return 'Anzahl 1 bis 50.';if(!a||Math.abs(a)<o.w+.02)return 'Abstand grösser als die Breite ('+fm(o.w)+' m) wählen.';
 const w=C.M.walls.find(x=>x.id===o.wall);let k=0;
 for(let i=1;i<=n;i++){const t=o.t+i*a,c=JSON.parse(JSON.stringify(o));delete c.nr;delete c.hide;let j=1;const pre=o.kind==='fenster'?'F':'T';while(C.findAny(pre+j))j++;c.id=pre+j;
  const f=C.fitOpening(w,t,c.w,c);if(f.err||f.t===undefined||Math.abs(f.t-t)>.005)break;c.t=f.t;C.M.open.push(c);k++}
 if(!k){if(!_z)return reiheOpen(n,-a,1);return 'Kein Platz in der Wand für eine Kopie im Abstand '+fm(Math.abs(a))+' m.'}C.commit();
 return k+' Kopie'+(k>1?'n':'')+' im Abstand '+fm(Math.abs(a))+' m'+(k<n?' (mehr hat in der Wand keinen Platz)':'')+(_z?' – in der Gegenrichtung, dort hat es Platz':'')+'.'}
H.commands.unshift(s=>{const m=s.match(/^reihe\s+(\d+)\s+(-?\d+(?:[.,]\d+)?)$/);if(!m)return null;const ids=selIds();if(!ids.length||!ids.every(i=>C.kindOf(i)==='open'))return null;return reiheOpen(+m[1],C.numv(m[2]))});

/* ================================================================ 3. Türaufschlag: Griff und Eintippen */
const isDreh=o=>o&&o.kind==='tuer'&&!o.art&&o.ea!=='garage'&&o.oa!=='s'&&!/schiebe|HS/i.test(o.tpl||'');
function dGeo(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,tb=C.tuerB?C.tuerB(o):0/* mod:leibung */,lo=o.t-o.w/2+tb,hi=o.t+o.w/2-tb,sg=o.swing==='out'?-1:1,face=sg>0?I.d[0]:I.d[n];
 const hs=o.hinge==='r'?hi:lo,os=o.hinge==='r'?lo:hi;return{I,h0:C.pt(I,hs,face),cd:mul(I.u,os>hs?1:-1),ld:mul(I.n,sg),R:o.w-2*tb}}
const lim=o=>{try{return C.masse2?C.masse2.doorLimit(o):90}catch(_){return 90}};
const angNow=o=>Math.min(lim(o),o.ang>0?o.ang:90);
let DG=null;
H.planDraw.push(lv=>{if(lv!==C.M.cur||!inPlan()||C.tool!=='sel')return '';const o=C.sel&&C.findAny(C.sel);if(!isDreh(o)||C.hl.size)return '';const G=dGeo(o);if(!G)return '';
 const a=DG?DG.a:angNow(o),r=a*DEG,dir=add(mul(G.cd,Math.cos(r)),mul(G.ld,Math.sin(r))),tip=C.W2S(add(G.h0,mul(dir,G.R))),lab=C.W2S(add(G.h0,mul(dir,G.R+Math.max(.18,26/C.pv.s))));
 const tx=Math.round(a)+'°',wd=tx.length*7.4+12;
 return `<g data-k3ang="${esc(o.id)}" style="cursor:grab"><title>Öffnungswinkel ziehen (rastet 5 cm vor der Wand und bei 90°)</title><circle cx="${f1(tip[0])}" cy="${f1(tip[1])}" r="16" fill="#fff" fill-opacity=".01"/><circle cx="${f1(tip[0])}" cy="${f1(tip[1])}" r="10" fill="${BLAU}" stroke="#fff" stroke-width="2"/><path d="M${f1(tip[0]-4.5)} ${f1(tip[1]+2)}a4.6 4.6 0 1 1 2 3.4M${f1(tip[0]-4.5)} ${f1(tip[1]+2)}l-.6-3.2M${f1(tip[0]-4.5)} ${f1(tip[1]+2)}l3-.9" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></g>`+/* mod:tuer5 Griff gross und gefüllt, mit Drehpfeil */
  `<g data-k3angt="${esc(o.id)}" style="cursor:text"><title>Winkel eintippen</title><rect x="${f1(lab[0]-wd/2)}" y="${f1(lab[1]-9)}" width="${f1(wd)}" height="18" rx="5" fill="#fff" stroke="${BLAU}" stroke-width="1.3"/><text x="${f1(lab[0])}" y="${f1(lab[1]+4)}" text-anchor="middle" font-size="12" font-weight="600" fill="${BLAU}">${tx}</text></g>`});
function setAng(o,a){const L=lim(o);a=Math.max(10,Math.min(180,Math.round(a)));if(a>=90&&L>=89.5){delete o.ang}else o.ang=Math.min(a,Math.max(L,a>=90?90:a));if(o.ang>=90&&L>=89.5)delete o.ang;
 C.commit();const n=angNow(o);return 'Öffnungswinkel '+Math.round(n)+'°'+(a>L+.5&&L<89.5?' – mehr geht nicht, das Türblatt schlägt bei '+L+'° an die Wand.':'.')}
H.down.unshift((e,p)=>{if(e.button!==0||!inPlan())return false;const g=e.target.closest&&e.target.closest('[data-k3ang],[data-k3angt]');if(!g)return false;const o=C.findAny(g.dataset.k3ang||g.dataset.k3angt);if(!o)return false;
 if(g.dataset.k3angt){C.frage({titel:'Öffnungswinkel '+C.on(o),text:'Grad (Anschlag an der Wand bei '+lim(o)+'°).',wert:String(Math.round(angNow(o))),ok:'Übernehmen'}).then(v=>{if(v==null)return;const x=C.numv(v);if(!isNaN(x))C.say(setAng(o,x))});return true}
 DG={o,a:angNow(o)};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(!DG)return false;const G=dGeo(DG.o);if(!G)return true;const v=sub(p,G.h0);let a=Math.atan2(dot(v,G.ld),dot(v,G.cd))/DEG;a=Math.max(10,Math.min(180,a));
 const L=lim(DG.o);if(Math.abs(a-L)<4)a=L;else if(Math.abs(a-90)<4)a=90;if(a>L)a=L;DG.a=Math.round(a);C.renderPlan();return true});
H.up.unshift((e,p)=>{if(!DG)return false;const d=DG;DG=null;C.say(setAng(d.o,d.a));return true});
H.commands.unshift(s=>{const m=s.match(/^(?:winkel|öffnungswinkel|aufschlag)\s+(\d+(?:[.,]\d+)?)\s*°?$/);if(!m)return null;const o=C.sel&&C.findAny(C.sel);if(!isDreh(o))return null;return setAng(o,C.numv(m[1]))});
// Schnellkorrektur «Winkel übernehmen» neben «Anschlag wechseln»
H.refresh.push(()=>{const b=document.querySelector('#props [data-m2box]');if(!b||b.querySelector('[data-k3fix]'))return;const o=C.findAny(b.dataset.m2box);if(!isDreh(o))return;const L=lim(o);if(L>=89.5)return;
 const r=b.querySelector('.r')||b;r.insertAdjacentHTML('beforeend',`<button data-k3fix="ang">${L}° übernehmen</button>`)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-k3fix="ang"]');if(!b)return;e.stopPropagation();const o=C.sel&&C.findAny(C.sel);if(!isDreh(o))return;o.ang=lim(o);C.commit();C.say('Öffnungswinkel '+o.ang+'° übernommen (Türstopper vorsehen).')},true);

/* ================================================================ 4. Blockrahmen in der Aussenwand */
const isAW=w=>/^AW/.test(w.type||'')||!!(C.WT[w.type]||{}).aw||((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm');
function innenSeite(w,I,o){// +1: Seite d>0 ist innen
 for(const sg of [1,-1]){const q=C.pt(I,o.t,sg*(I.T/2+.4));if(C.M.rooms.some(r=>r.lv===w.lv&&r.poly&&C.inPoly(q,r.poly)))return sg}
 let s=0;I.ly.forEach((l,i)=>{if(l[0]==='daemm')s+=(I.d[i]+I.d[i+1])/2});return s?-Math.sign(s):1}
const blockOn=(x,w)=>x&&x.kind==='tuer'&&!x.art&&!x.ea&&x.oa!=='s'&&!/schiebe|HS/i.test(x.tpl||'')&&w&&isAW(w)&&C.scale<=50;
function blockDoor(x,w,isS){const I=C.infC.get(w.id)||C.info(w);if(!I)return null;const n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,Q=(t,d)=>C.pt(I,t,d),lw=C.lw,pc=C.phCol(x),col=isS?BLAU:(pc&&pc!==C.phCol(w))?pc:'#111';
 const si=innenSeite(w,I,x);
 // innen wandbündig: Blockrahmen bündig mit der inneren Fläche des Mauerwerks (Putz läuft an den Rahmen)
 const LA=C.leibO?C.leibO(x):null,kIn=LA&&LA.as?LA.f0/* mod:tueranschluss Rahmen hinter dem Anschlagstein */:si>0?I.d[I.core]:I.d[I.core+1];
 const BT=.11,BB=C.tuerR?C.tuerR(x):.06/* mod:leibung */,FA=.012;// Rahmentiefe, Rahmenbreite, Falz
 const PS=pts=>C.PL(pts.map(q=>Q(q[0],q[1]))),P=(pts,fill,sw,extra='')=>`<polygon points="${PS(pts)}" fill="${fill}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="miter"${extra} pointer-events="none"/>`,Ln=(a,b,sw)=>{const A=C.W2S(Q(a[0],a[1])),B=C.W2S(Q(b[0],b[1]));return `<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${col}" stroke-width="${sw}" pointer-events="none"/>`};
 const dB=kIn-si*BT;// Rahmen von kIn bis dB (in die Wand)
 let s=`<polygon data-id="${x.id}" points="${PS([[lo,I.d[0]],[hi,I.d[0]],[hi,I.d[n]],[lo,I.d[n]]])}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="none"/>`;
 if(!(C.leibO&&C.leibO(x)))s+=Ln([lo,I.d[0]],[lo,I.d[n]],lw(.25))+Ln([hi,I.d[0]],[hi,I.d[n]],lw(.25));// mod:leibung sonst zeichnet die Wand die Leibung
 // Blockrahmen mit Falz (Falz innen, Türblatt schlägt nach innen auf)
 for(const [t0,k] of [[lo,1],[hi,-1]])s+=P([[t0,kIn],[t0+k*BB,kIn],[t0+k*BB,kIn-si*(BT-.045)],[t0+k*(BB-FA),kIn-si*(BT-.045)],[t0+k*(BB-FA),dB],[t0,dB]],'#fff',lw(.25),' data-k3="blockrahmen"');
 // Schwelle aussen
 s+=Ln([lo+BB-FA,dB],[hi-BB+FA,dB],lw(.18));
 // Türblatt 6.8 cm, nach innen offen (Winkel aus mod/masse2: Anschlag an der Wand)
 const hs=x.hinge==='r'?hi:lo,os=x.hinge==='r'?lo:hi,k=x.hinge==='r'?-1:1,wl=Math.max(.3,x.w-2*BB+.02),ht=hs+k*(BB-FA),d0=kIn-si*(BT-.045);
 const a=Math.max(10,angNow(x))*DEG,cd=mul(I.u,k),ld=mul(I.n,si),h0=Q(ht,d0),dir=add(mul(cd,Math.cos(a)),mul(ld,Math.sin(a))),nd=add(mul(cd,-Math.sin(a)),mul(ld,Math.cos(a))),tB=.068;
 const leaf=[h0,add(h0,mul(dir,wl)),add(add(h0,mul(dir,wl)),mul(nd,-tB)),add(h0,mul(nd,-tB))];
 s+=`<polygon data-ft="blatt" points="${C.PL(leaf)}" fill="#fff" stroke="${col}" stroke-width="${lw(.25)}" pointer-events="none"/>`;
 s+=C.griffSym(h0,dir,mul(nd,-1),wl,tB,col,C.tueran&&C.tueran.aussen(x,w)&&C.tueran.griff(x)==='s'?1:0);
 const tip=C.W2S(add(h0,mul(dir,wl))),o0=C.W2S(Q(os-k*(BB-FA),d0)),r=wl*C.pv.s,sw=cr(mul(dir,wl),sub(Q(os-k*(BB-FA),d0),h0))>0?0:1;
 s+=`<path data-ft="bogen" d="M${f1(tip[0])} ${f1(tip[1])}A${f1(r)} ${f1(r)} 0 0 ${sw} ${f1(o0[0])} ${f1(o0[1])}" fill="none" stroke="${col}" stroke-width="${lw(.13)}" pointer-events="none"/>`;
 // Bruch Breite/Höhe auf der Innenseite
 const fs=C.T(2.0);if(fs>=5){const tp=C.W2S(Q(x.t,kIn+si*C.pm(5.4)));let ang=Math.atan2(-I.u[1],I.u[0])/DEG;if(ang>90)ang-=180;if(ang<=-90)ang+=180;
  s+=`<g pointer-events="none" data-k3="bruch" font-family="${C.FONT}" font-size="${f1(fs)}" fill="${isS?BLAU:'#111'}" text-anchor="middle" transform="translate(${f1(tp[0])},${f1(tp[1])}) rotate(${f1(ang)})">${C.scale<=50&&x.kind==='tuer'&&C.werk50?C.werk50.tuerText(x,fs,'#9a5b13')/* mod:schluss Aussentür: gleiche Nummer wie in der Türliste */:x.nr?`<text y="${f1(-fs*1.3)}" fill="#9a5b13" data-tx="o:${x.id}:nr">${esc(x.nr)}</text>`:''}<text y="${f1(-fs*.15)}" data-tx="o:${x.id}:w">${C.tuerLD(x)}${C.fmD(C.tuerMass(x,'w'))}</text><line x1="${f1(-fs*1.1)}" x2="${f1(fs*1.1)}" y1="${f1(fs*.2)}" y2="${f1(fs*.2)}" stroke="currentColor" stroke-width="${lw(.13)}"/><text y="${f1(fs*1.15)}" data-tx="o:${x.id}:h">${C.fmD(C.tuerMass(x,'h'))}</text>${C.tuerZeile(x,fs)/* mod:leibung */}</g>`}
 return `<g data-id="${x.id}" data-k3block="1">${s}</g>`}
// Reihenfolge: vor mod/zargeklick (1:20) und mod/detail50 (1:50)
const blockHook=(x,w,isS)=>{if(!blockOn(x,w)||(C.M.d50&&C.M.d50.aus===true))return null;try{return blockDoor(x,w,isS)}catch(e){console.warn(e);return null}};
H.start.push(()=>{const L=H.openSym;if(!L.includes(blockHook))L.unshift(blockHook)});// vor allen: mod/masse2 lässt Blockrahmentüren aus, der Winkel kommt hier aus angNow()
H.propsAdd=H.propsAdd||[];H.propsAdd.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='open'||el.kind!=='tuer')return '';const w=C.M.walls.find(x=>x.id===el.wall);if(!w||!isAW(w)||el.art||el.ea)return '';
 return `<p class="sub" data-k3="blockinfo"><b>Blockrahmen</b> (Aussentür, automatisch): innen wandbündig, Falz innen, Schwelle aussen. Sichtbar ab 1:50.</p>`});

/* ================================================================ 5. Auswahlmasse weichen Beschriftungen aus */
const OFF=new Map();// Schlüssel id|Massstab|key → Versatz (m)
H.edOff.push((key,el,off)=>{if(!el||!['ow','ol','or'].includes(key))return off;const v=OFF.get(el.id+'|'+C.scale+'|'+key);return v!=null?v:off});
function ausweichen(){if(!inPlan()||!C.sel||C.kindOf(C.sel)!=='open')return;const o=C.findAny(C.sel);if(!o)return;const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return;
 const s=C.svg.getBoundingClientRect(),I=C.infC.get(w.id)||C.info(w);let changed=false;
 const txt=[...document.querySelectorAll('#svg text')].filter(t=>!t.closest('[data-ed]')&&!t.closest('[data-k3angt]')&&!t.closest('.hint')&&t.textContent.trim());
 for(const g of document.querySelectorAll('#svg [data-ed="ow"],#svg [data-ed="ol"],#svg [data-ed="or"]')){const key=g.dataset.ed,r=g.getBoundingClientRect();
  const hit=txt.filter(t=>{const q=t.getBoundingClientRect();return q.width&&q.right>r.left-2&&q.left<r.right+2&&q.bottom>r.top-2&&q.top<r.bottom+2});if(!hit.length)continue;
  // Abstand der Masslinie von der Wandfläche (wie im Kern): ow ab Aussenfläche nach aussen (−n), ol/or ab Innenfläche (+n)
  const face=key==='ow'?I.d[I.ly.length]:I.d[0],sg=key==='ow'?-1:1;let far=0;
  for(const t of txt){const q=t.getBoundingClientRect();if(!q.width)continue;const cs=[[q.left,q.top],[q.right,q.top],[q.left,q.bottom],[q.right,q.bottom]].map(c=>C.S2W(c[0]-s.left,c[1]-s.top));
   const al=cs.map(c=>dot(sub(c,I.a),I.u)),dd=cs.map(c=>sg*(dot(sub(c,I.a),I.n)-face));
   if(Math.max(...al)<o.t-o.w/2-.1||Math.min(...al)>o.t+o.w/2+.1)continue;if(Math.max(...dd)<0||Math.min(...dd)>3)continue;far=Math.max(far,...dd)}
  const k=o.id+'|'+C.scale+'|'+key,cur=Math.abs(OFF.get(k)??.45),nv=far+14/C.pv.s;if(nv>cur+.005&&nv<4){OFF.set(k,sg*nv);changed=true}}
 if(changed&&!ausweichen.busy){ausweichen.busy=true;try{C.nachfuehren()}finally{ausweichen.busy=false}}}
H.refresh.push(()=>requestAnimationFrame(()=>{try{ausweichen()}catch(e){console.warn(e)}}));

C.kontext3={buildBar,place,reiheOpen,setAng,angNow,blockDoor,blockOn,isAW,OFF,get DG(){return DG}};
// Zahl während Verschieben/Drehen/Bogen (mod/kontext): sofort ausführen, nicht über die KI-Vorschau (mod/ki.js), die den laufenden Modus verliert
H.run=H.run||[];H.run.unshift(q=>{const m=C.kontext&&C.kontext.MODE;if(!m)return false;const t=String(q).trim().toLowerCase().replace(/,/g,'.');
 if(!/^-?\d+(\.\d+)?\s*(cm|m)?(\s+-?\d+(\.\d+)?\s*°?)?$/.test(t))return false;let r=null;try{r=C.local(q)}catch(e){console.warn(e)}if(r)C.say(r);return true});
// Shift gedrückt (Mehrfachauswahl): Leiste weg, damit sie kein Element verdeckt, das man dazuklicken will
let SHIFT=false;
document.addEventListener('keydown',e=>{if(e.key==='Shift'&&!SHIFT){SHIFT=true;const d=document.getElementById('fxbar');if(d&&d.classList.contains('k3bar'))d.classList.add('weg')}},true);
document.addEventListener('keyup',e=>{if(e.key==='Shift'){SHIFT=false;requestAnimationFrame(place)}},true);
window.addEventListener('blur',()=>{SHIFT=false});
