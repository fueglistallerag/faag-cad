// mod:fenstermenu – Fenster und Türen direkt im Plan einstellen statt nur rechts in den Eigenschaften.
// Christian 12.2026: «Fensteröffnungswechsel oder Einstellungen, wie die kommen, habe ich noch nicht gesehen.»
// 1. Rechtsklick auf Fenster: Öffnungsart, Flügel, Lage (dazu «Anschlag links/rechts» aus mod/kontext.js).
//    Rechtsklick auf Tür: Türart (Anschlag und Aufgehrichtung kommen aus mod/kontext.js).
// 2. Doppelklick auf Fenster/Tür: Schnellfeld beim Element mit Breite, Höhe, Brüstung und Knöpfen; Enter übernimmt, Esc bricht ab.
// 3. Fassade: Öffnungsdreieck wie in den Büroplänen (Christian 17.12.2026: «Drehfunktion ist andersrum»): Spitze zur Griffseite, Kipp = Spitze oben; 1:50 und 1:100 (HOOKS.winElev).
//    Grundriss 1:100: gewähltes Fenster zeigt Flügel und Aufschlag gestrichelt (1:50 zeichnet der Kern immer).
const C=window.CAD;const H=C.HOOKS;
H.ctx=H.ctx||[];H.winElev=H.winElev||[];
const esc=s=>C.esc(String(s)),cmv=x=>Math.round(x*100);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],cr=(a,b)=>a[0]*b[1]-a[1]*b[0];

/* ---------- Werte ---------- */
const oaOf=o=>o.oa||(o.tpl==='HS300'?'s':'dk');
const OA=o=>[['dk','Dreh-Kipp'],['d','Dreh'],['k','Kipp'],['fest','Fest'],['s',o.sill<.05?'Hebeschiebe':'Schiebe']];
const OAK={dk:'DK',d:'D',k:'K',fest:'Fest',s:'S'};
const flOf=o=>o.oa==='fest'&&!o.teil?1:Math.max(1,Math.min(6,+o.fl||(o.w>1.6?2:1)));// mod:raumfenster bis 6; mod:baukasten Festverglasung: Teilung nur wenn gewählt
const LAGEN=[['mw','aussen bündig (Mauerwerk)'],['daemm','aussen bündig (Dämmung)'],['innen','innen bündig']];
const ARTEN=[['','Tür (Drehflügel)'],['schiebe','Schiebetür'],['durchbruch','Durchbruch'],['nische','Nische']];
function setOa(o,v){if(v==='fest'&&o.oa!=='fest'){o.fl=1;delete o.teil}/* mod:baukasten Fest = ohne Teilung */o.oa=v;if(o.tpl==='HS300'&&v!=='s')o.tpl='frei'}
const setFl=(x,n)=>{x.fl=n;x.flFix=1;/* mod:raumfenster von Hand = fix */if(n>1)x.teil=1;else{delete x.teil;delete x.fest}};// mod:baukasten Teilung gewählt
function setArt(o,v){o.art=v||undefined;o.tpl='frei';// wie mod/bauteile.js beim Feld «Art»
 if(v==='nische'){o.tief=o.tief||.15;o.sill=o.sill||1;if(o.h>1.2)o.h=.8}else if(v==='schiebe')o.lauf=o.lauf||'wand';else if(v==='')o.sill=0}
// Ziel: alle gewählten Öffnungen derselben Art (Rechtsklick auf eine von mehreren gewählten wirkt auf alle)
function targets(o){const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[o.id];const L=ids.map(id=>C.M.open.find(x=>x.id===id)).filter(x=>x&&x.kind===o.kind);return L.length?L:[o]}
function apply(o,fn,msg){const L=targets(o);L.forEach(fn);C.commit();C.say((L.length>1?L.length+' '+(o.kind==='fenster'?'Fenster':'Türen'):C.on(o))+': '+msg+'. Ctrl+Z holt zurück.')}
const it=(t,f,key)=>({t,f,key});

/* ---------- 1. Rechtsklick ---------- */
H.ctx.push((el,id)=>{if(!el||C.kindOf(id)!=='open')return null;const o=el,L=[];
 if(o.kind==='fenster'){const cur=oaOf(o);
  L.push({t:'Öffnungsart: '+OA(o).find(q=>q[0]===cur)[1],key:'›',sub:()=>OA(o).map(([v,n])=>it(n+(cur===v?' ✓':''),()=>apply(o,x=>setOa(x,v),n)))});
  const fl=flOf(o),fe=oaOf(o)==='fest',rf=!fe&&C.raumfenster&&C.raumfenster.ctxFl(o);if(rf)L.push(rf);/* mod:raumfenster Flügel auto/1–4, Festteil */else L.push({t:(fe?'Teilung: ':'Flügel: ')+(fe&&fl===1?'keine':fl),key:'›',sub:()=>[1,2,3].map(n=>it((fe?(n===1?'keine Teilung':n+' Felder'):n+' Flügel')+(fl===n?' ✓':''),()=>apply(o,x=>setFl(x,n),fe?(n===1?'ohne Teilung':n+' Felder'):n+'-flüglig')))});// mod:baukasten
  const lg=o.lage||'mw';L.push({t:'Lage: '+(lg==='innen'?'innen bündig':'aussen bündig'),key:'›',sub:()=>LAGEN.map(([v,n])=>it(n+(lg===v?' ✓':''),()=>apply(o,x=>{x.lage=v},n)))});
 }else{const a=o.art||'';
  L.push({t:'Türart: '+ARTEN.find(q=>q[0]===a)[1],key:'›',sub:()=>ARTEN.map(([v,n])=>it(n+(a===v?' ✓':''),()=>apply(o,x=>setArt(x,v),n)))})}
 L.push(it('Masse und Öffnung …',()=>openQuick(o),'Doppelklick'));
 return L});

/* ---------- 2. Schnellfeld ---------- */
const CSS=`#fmQuick{position:fixed;z-index:1900;background:#fff;border:1.5px solid #0a84ff;border-radius:10px;box-shadow:0 10px 28px rgba(10,132,255,.22);padding:8px 10px 7px;font:12.5px/1.3 system-ui,sans-serif;color:#0a2540;user-select:none}
#fmQuick .hd{font-weight:600;margin-bottom:6px;display:flex;justify-content:space-between;gap:14px}#fmQuick .hd small{font-weight:400;color:#6b7280}
#fmQuick .ms{display:flex;gap:6px;margin-bottom:6px}#fmQuick label{display:flex;flex-direction:column;font-size:11px;color:#6b7280}
#fmQuick input{width:58px;border:1px solid #c9d2dc;border-radius:5px;padding:3px 5px;font:13px system-ui,sans-serif;color:#0a2540}#fmQuick input:focus{outline:none;border-color:#0a84ff;box-shadow:0 0 0 2px #0a84ff33}
#fmQuick .bt{display:flex;align-items:center;gap:3px;margin:3px 0}#fmQuick .bt span{width:62px;color:#6b7280;font-size:11.5px}
#fmQuick .bt button{border:1px solid #d5dbe2;background:#fff;border-radius:6px;padding:3px 7px;font-size:12px;cursor:pointer;color:#0a2540}#fmQuick .bt button.on{background:#0a84ff;border-color:#0a84ff;color:#fff}
#fmQuick .ft{display:flex;justify-content:space-between;align-items:center;margin-top:6px;color:#6b7280;font-size:11px}#fmQuick .ft button{border:0;background:#0a84ff;color:#fff;border-radius:6px;padding:4px 12px;cursor:pointer;font-size:12px}`;
{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
let Q=null;// {o, S:Schnappschuss, box}
function snap(o){return JSON.parse(JSON.stringify(o))}
function restore(o,S){Object.keys(o).forEach(k=>delete o[k]);Object.assign(o,S)}
function screenOf(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;C.joints();const I=C.infC.get(w.id)||C.info(w);const q=C.W2S(C.pt(I,o.t,0)),r=C.svg.getBoundingClientRect();return[r.left+q[0],r.top+q[1]]}
function btns(k,list,cur){return `<div class="bt" data-g="${k}"><span>${esc(list.lbl)}</span>${list.map(([v,n])=>`<button type="button" data-v="${esc(v)}" class="${String(cur)===String(v)?'on':''}">${esc(n)}</button>`).join('')}</div>`}
function body(){const o=Q.o,F=o.kind==='fenster';let h=`<div class="hd"><span>${esc(C.on(o))}</span><small>Masse in cm</small></div><div class="ms">`+
  `<label>${!F&&C.tuerZu(o).w?'Durchgang':'Breite'}<input data-f="w" value="${cmv(C.tuerMass(o,'w'))}"></label><label>Höhe<input data-f="h" value="${cmv(C.tuerMass(o,'h'))}"></label>`+
  (F||o.art==='nische'||o.art==='durchbruch'?`<label>Brüstung<input data-f="sill" value="${cmv(o.sill||0)}"></label>`:'')+'</div>';
 const B=(k,lbl,list,cur)=>{list.lbl=lbl;return btns(k,list,cur)};
 if(F){h+=B('oa','Öffnung',OA(o).map(([v,n])=>[v,v==='s'?n:OAK[v]]),oaOf(o));
  const oa=oaOf(o);if(oa!=='fest')h+=B('hinge',oa==='s'?'Läuft nach':'Anschlag',[['l','links'],['r','rechts']],o.hinge||'l');
  h+=oa==='fest'?B('fl','Teilung',[[1,'keine'],[2,'2'],[3,'3']],flOf(o)):oa!=='s'&&C.raumfenster?C.raumfenster.quickHtml(o)/* mod:raumfenster */:B('fl','Flügel',[[1,'1'],[2,'2'],[3,'3']],flOf(o))}// mod:baukasten
 else{h+=B('art','Art',[['','Tür'],['schiebe','Schiebe'],['durchbruch','Durchbr.'],['nische','Nische']],o.art||'');
  if(!o.art||o.art==='schiebe')h+=B('hinge',o.art==='schiebe'?'Läuft nach':'Anschlag',[['l','links'],['r','rechts']],o.hinge||'l');
  if(!o.art)h+=B('swing','Aufgehen',[['in','innen'],['out','aussen']],o.swing||'in')}
 h+=(H.fmQuickAdd||[]).map(f=>{try{return f(o)||''}catch(_){return ''}}).join('');// mod:schienen Zusatz im Schnellfeld (Vorhangschiene)
 return h+`<div class="ft"><span>Enter übernimmt · Esc bricht ab</span><button type="button" data-ok="1">OK</button></div>`}
function place(){const d=Q.box,s=Q.xy||screenOf(Q.o);/* mod:bearbeiten Q.xy: Lage aus Fassade/3D */if(!s)return;const r=d.getBoundingClientRect(),W=window.innerWidth,Hh=window.innerHeight;
 let x=s[0]+18,y=s[1]+18;if(x+r.width>W-6)x=s[0]-r.width-18;if(y+r.height>Hh-6)y=s[1]-r.height-18;d.style.left=Math.max(4,x)+'px';d.style.top=Math.max(4,y)+'px'}
function draw(focus){const vals={};Q.box.querySelectorAll('input[data-f]').forEach(i=>vals[i.dataset.f]=i.value);const fk=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.f:null;
 Q.box.innerHTML=body();for(const k in vals){const i=Q.box.querySelector(`input[data-f="${k}"]`);if(i)i.value=vals[k]}
 const f=Q.box.querySelector(`input[data-f="${focus||fk||'w'}"]`)||Q.box.querySelector('input');if(f){f.focus();if(focus)f.select()}}
function openQuick(o){closeQuick(false);if(!o)return;if(C.sel!==o.id)C.select(o.id);
 const d=document.createElement('div');d.id='fmQuick';document.body.appendChild(d);Q={o,S:snap(o),box:d};draw('w');place();
 d.addEventListener('pointerdown',e=>e.stopPropagation());d.addEventListener('contextmenu',e=>e.preventDefault());
 d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();quickOk()}else if(e.key==='Escape'){e.preventDefault();closeQuick(true)}});
 d.addEventListener('click',e=>{const ok=e.target.closest('[data-ok]');if(ok){quickOk();return}const b=e.target.closest('button[data-v]');if(!b)return;const g=b.parentNode.dataset.g,v=b.dataset.v,x=Q.o;
  // Knöpfe wirken sofort als Vorschau; Esc stellt alles zurück
  if(g==='oa')setOa(x,v);else if(g==='rff')C.raumfenster.quick(x,v);/* mod:raumfenster */else if(g==='fl')setFl(x,+v);/* mod:baukasten */else if(g==='art')setArt(x,v);else x[g]=v;
  C.renderPlan();draw();place()});
 C.say(C.on(o)+': Masse eintippen, Öffnung wählen. Enter übernimmt, Esc bricht ab.')}
function readNum(v){const s=String(v).trim();if(!s)return null;let n=C.numv(s);if(isNaN(n))return NaN;if(n>=20||!/[.,]/.test(s)&&n>=5)n/=100;return n}// «140» = cm, «1.40» = m
function quickOk(){if(!Q)return;const o=Q.o,S=Q.S,box=Q.box,err=[];const val={};box.querySelectorAll('input[data-f]').forEach(i=>val[i.dataset.f]=readNum(i.value));
 const w=C.M.walls.find(x=>x.id===o.wall);{const z=C.tuerZu(o);for(const k of ['w','h'])if(z[k]&&val[k]>0){val[k]=Math.round((val[k]+z[k])*1e5)/1e5;if(Math.abs(val[k]-o[k])>1e-6)o.dg=1}}/* mod:leibung getippt = Durchgang */
 if(val.h!=null){if(isNaN(val.h)||val.h<.2||val.h>4)err.push('Höhe zwischen 20 und 400 cm');else if(Math.abs(val.h-o.h)>1e-6){o.h=val.h;o.tpl='frei'}}
 if(val.sill!=null){if(isNaN(val.sill)||val.sill<0||val.sill>3)err.push('Brüstung zwischen 0 und 300 cm');else if(Math.abs(val.sill-(o.sill||0))>1e-6){o.sill=val.sill;o.tpl='frei'}}
 if(val.w!=null){if(isNaN(val.w)||val.w<.3||val.w>8)err.push('Breite zwischen 30 und 800 cm');else if(Math.abs(val.w-o.w)>1e-6){const old=o.w;o.w=val.w;o.tpl='frei';const f=w?C.fitOpening(w,o.t,o.w,o):{t:o.t};
   if(f.err){if((H.openFit||[]).length)H.openFit.forEach(g=>g(o));else{o.w=old;err.push(f.err)}}else if(f.t!==undefined)o.t=f.t}}
 const changed=JSON.stringify(o)!==JSON.stringify(S);closeQuick(false);
 if(changed){C.commit();C.say(C.on(o)+': '+cmv(C.tuerMass(o,'w'))+'/'+cmv(C.tuerMass(o,'h'))+(o.kind==='fenster'?', Brüstung '+cmv(o.sill||0):'')+(err.length?' – nicht übernommen: '+err.join(', '):'')+'. Ctrl+Z holt zurück.')}
 else{C.refresh();if(err.length)C.say('Nicht übernommen: '+err.join(', ')+'.')}}
function closeQuick(revert){if(!Q)return;const q=Q;Q=null;q.box.remove();if(revert){restore(q.o,q.S);C.refresh();C.say('Abgebrochen.')}}
document.addEventListener('pointerdown',e=>{if(Q&&!Q.box.contains(e.target))quickOk()},true);
window.addEventListener('blur',()=>{});

// Doppelklick: eigene Erkennung (der erste Klick wählt und zeichnet neu, der Browser meldet dann oft kein dblclick)
let LAST={t:-1e4,x:0,y:0,id:null};
function openHit(e){if(!C.svg||!C.svg.contains(e.target))return null;if(C.viewMode!=='plan'||C.tool!=='sel')return null;let id=null;const p=C.evW(e);
 try{id=C.kontext&&C.kontext.hitAt?C.kontext.hitAt(e,p):C.hitId(e)}catch(_){}return id&&C.kindOf(id)==='open'?C.M.open.find(o=>o.id===id):null}
document.addEventListener('pointerdown',e=>{if(e.button!==0||e.shiftKey||!C.svg||!C.svg.contains(e.target)){return}
 if(e.target.closest&&e.target.closest('[data-door],[data-tx]'))return;
 const now=e.timeStamp/* Zeitpunkt des Klicks, nicht der Verarbeitung: sonst zählt das Neuzeichnen nach dem ersten Klick mit */,o=openHit(e),dbl=o&&LAST.id===o.id&&now-LAST.t<450&&Math.hypot(e.clientX-LAST.x,e.clientY-LAST.y)<6;
 LAST={t:dbl?-1e4:now,x:e.clientX,y:e.clientY,id:o?o.id:null};
 PEND=dbl?{o,x:e.clientX,y:e.clientY}:null},true);
// erst beim Loslassen öffnen: zweimal klicken und dann ziehen bleibt Verschieben
let PEND=null;
document.addEventListener('pointerup',e=>{const q=PEND;PEND=null;if(!q||e.button!==0)return;if(Math.hypot(e.clientX-q.x,e.clientY-q.y)>4)return;if(!C.M.open.includes(q.o))return;setTimeout(()=>openQuick(q.o),0)},true);
H.dbl.unshift(e=>{if(Q)return true;const o=openHit(e);if(!o)return false;openQuick(o);return true});
// mod:bearbeiten – Schnellfeld auch aus Fassade, Schnitt und 3D (xy = Bildschirmpunkt)
C.fmQuick=(o,xy)=>{openQuick(o);if(Q&&xy){Q.xy=xy;place()}};
H.refresh.push(()=>{if(Q){if(!C.M.open.includes(Q.o)){Q.box.remove();Q=null}else place()}});

/* ---------- 3. Fassade: Öffnungssymbol nach SIA 400 ---------- */
// Dreh: Linien von den Ecken der Scharnierseite zur Mitte der Griffseite (Spitze zur Griffseite, wie FAAG-Revit).
// Kipp: Linien von den unteren Ecken (Kippachse) zur Mitte oben (Spitze oben). Fest: kein Symbol. Schiebe: Pfeil in Laufrichtung.
H.winElev.push((i,{f,nf,g0,g1,h0,h1,ft})=>{const o=i.o;if(!o)return null;if(C.scale>100)return '';
 const w=C.M.walls.find(x=>x.id===o.wall),I=w&&C.infC.get(w.id);let flip=false;try{const E=C.elevSetup();flip=I?dot(I.u,E.u)<0:false}catch(_){}
 const oa=oaOf(o),P=(u,z)=>C.W2S([u,z]).map(v=>v.toFixed(1)).join(','),lw=C.lw(.13),da=`stroke-dasharray="${C.T(1.2)} ${C.T(.8)}"`,hg=o.hinge||'l';
 const tf=flip?nf-1-f:f,ht=nf>=2?(tf===0?'l':tf===nf-1?'r':hg):hg,lowU=(ht==='l')!==flip,hx=lowU?g0:g1,ox=lowU?g1:g0,mz=(h0+h1)/2,mu=(g0+g1)/2;let s='';
 if(oa==='fest')return '';
 if(oa==='s'){const toLow=(hg==='l')!==flip,mov=toLow?nf-1:0;if(f!==mov)return '';const d=toLow?-1:1,a=mu-d*(g1-g0)*.32,b=mu+d*(g1-g0)*.32,k=Math.min(.12,(g1-g0)*.12);
  return `<path data-fm="s" d="M${P(a,mz)}L${P(b,mz)}M${P(b-d*k,mz+k*.7)}L${P(b,mz)}L${P(b-d*k,mz-k*.7)}" fill="none" stroke="#222" stroke-width="${C.lw(.18)}" pointer-events="none"/>`}
 if(oa==='d'||oa==='dk')s+=`<path data-fm="d" d="M${P(hx,h0)}L${P(ox,mz)}L${P(hx,h1)}" fill="none" stroke="#222" stroke-width="${lw}" pointer-events="none"/>`;
 const kip=C.kippAn(o,tf,nf,oa);// mod:zeichen gleich wie im Grundriss, auch bodentief (597 Attika)
 if(kip)s+=`<path data-fm="k" d="M${P(g0,h0)}L${P(mu,h1)}L${P(g1,h0)}" fill="none" stroke="#222" stroke-width="${lw}" pointer-events="none"/>`;
 return s});

/* ---------- Grundriss 1:100: gewähltes Fenster zeigt Flügel ---------- */
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||lv!==C.M.cur||C.scale<=50)return '';const ids=new Set([C.sel,...C.hl]);if(Q)ids.add(Q.o.id);let s='';
 for(const x of C.M.open){if(!ids.has(x.id)||x.kind!=='fenster')continue;const oa=oaOf(x);if(oa==='fest'||oa==='k'||oa==='s')continue;const w=C.M.walls.find(v=>v.id===x.wall);if(!w||w.lv!==lv)continue;C.joints();const I=C.infC.get(w.id);if(!I)continue;
  const n=I.ly.length,f0=x.lage==='innen'?I.d[I.core]-.07:x.lage==='daemm'?I.d[I.ly[n-1][0]==='putz'?n-1:n]:I.d[I.core+1];
  const lo=x.t-x.w/2,sg=Math.sign(I.d[0]-I.d[n])||-1,inD=mul(I.n,sg),fr=.06,nf=flOf(x),wf=(x.w-2*fr)/nf,col='#0a84ff',da=`stroke-dasharray="4 3"`;
  for(let f=0;f<nf;f++){if(nf>1&&((x.fest==='l'&&f===0)||(x.fest==='r'&&f===nf-1)))continue;/* mod:raumfenster Festteil */const a=lo+fr+f*wf,b=a+wf,hl=nf>=2?(f===0?'l':f===nf-1?'r':(x.hinge||'l')):(x.hinge||'l'),ht=hl==='l'?a:b,ot=hl==='l'?b:a,h0=C.pt(I,ht,f0),le=add(h0,mul(inD,wf)),o0=C.pt(I,ot,f0);
   const A=C.W2S(h0),Bq=C.W2S(le),O=C.W2S(o0),r=wf*C.pv.s,sw=(cr(sub(le,h0),sub(o0,h0))>0)?0:1;
   s+=`<line data-fm="w100" x1="${A[0]}" y1="${A[1]}" x2="${Bq[0]}" y2="${Bq[1]}" stroke="${col}" stroke-width="1" ${da}/><path d="M${Bq[0]} ${Bq[1]}A${r} ${r} 0 0 ${sw} ${O[0]} ${O[1]}" fill="none" stroke="${col}" stroke-width="1" ${da}/><circle cx="${A[0]}" cy="${A[1]}" r="2.2" fill="${col}"/>`}}
 return s?`<g pointer-events="none">${s}</g>`:''});

C.fenstermenu={openQuick,closeQuick,quickOk,get Q(){return Q},oaOf,flOf};
