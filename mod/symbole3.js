// mod:symbole3 – Symbole, Möbel, Prüfung, Nachbargeschoss (Christian 21.12.2026)
// 1. Werkzeug Symbol: links die ganze Liste mit Bildchen (gruppiert, Suchfeld), die Palette rechts gibt es nicht mehr doppelt.
//    Gesetztes Symbol anklicken: links dieselbe Liste, Klick tauscht das Symbol (Lage an der Rückseite und Drehung bleiben).
// 2. Prüfung: abgehakte (✓) oder bewusst akzeptierte (×, «Abhaken» an der Marke) Meldungen verschwinden aus Liste, Zähler und Plan.
//    Erst wenn sich das betroffene Element ändert (Signatur), kommen sie wieder. Haken HOOKS.chkFilter im Kern (checks()).
// 3. Möbel (lose, nicht eingebaut: Bett, Tisch, Stuhl, Sofa, TV-Möbel, Sideboard, Schrank frei stehend): im Plan fein und gestrichelt,
//    automatisch nach Art (mod/zeichnen2d.js drawS fragt C.symbole3.fein). Seit 26.12.2026 auch Einbauschränke, je Element umstellbar. Küche und Sanitär bleiben normal.
// 4. An der Wand ausrichten: Betten und Schränke drehen sich beim Ziehen an eine Wand auf die Wandrichtung (auch schräg, wie WC/Lavabo),
//    Tische/Stühle drehen sich nahe einer Wand auf deren Flucht. Minileiste (mod/kontext3.js) auch für Symbole: Drehen, Spiegeln,
//    «An Wand ausrichten».
// 5. Nachbargeschoss als Unterlage: hat das Geschoss darunter keine Wände und ist das aktive Geschoss leer oder ein Untergeschoss
//    (z. B. Untergeschoss nach dem EG gezeichnet), erscheint das Geschoss darüber grau und fein; Wände rasten an ihm ein. Rechtsklick auf die graue Unterlage (auch auf die vom
//    Geschoss darunter): «Aussenwände übernehmen», «Alle Wände übernehmen», «Diese Wand übernehmen» – exakt ins aktive Geschoss.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const DEG=Math.PI/180,r5=v=>Math.round(v*1e5)/1e5;
const isSym=id=>typeof id==='string'&&id.startsWith('ZS');
const SYM=Z&&Z.SYM||{};
H.ctxLeer=H.ctxLeer||[];H.chkFilter=H.chkFilter||[];H.symPlaceNach=H.symPlaceNach||[];H.fangLines=H.fangLines||[];H.ctx=H.ctx||[];
const S3=C.symbole3={};

/* ================================================================ 3. Möbel lose / eingebaut */
if(SYM.schrank)Object.assign(SYM.schrank,{n:'Schrank frei stehend',kw:'kasten garderobe'});
if(SYM.schrank&&!SYM.schrank_e){// Einbauschrank: gleich gezeichnet, aber eingebaut (kein Hindernis wie loses Möbel, mod/rollstuhl.js)
 const e=Object.entries(SYM),i=e.findIndex(x=>x[0]==='schrank');
 e.splice(i+1,0,['schrank_e',{...SYM.schrank,n:'Einbauschrank',einbau:1,kw:'wandschrank einbau garderobe reduit'}]);
 for(const [k] of e)delete SYM[k];for(const [k,v] of e)SYM[k]=v}
// lose = Möbel, nicht eingebaut
const lose=e=>{const S=e&&SYM[e.s];return !!(S&&S.g==='Möbel'&&!S.einbau)};
S3.lose=lose;
// Strichart im Plan: lose Möbel und Schränke fein gestrichelt, je Element umstellbar auf ausgezogen, z. B. wenn der Schrank erstellt wird (Christian 26.12.2026).
// Im eigenen Schrankplan 1:20 (mod/detailplan.js) bleibt der Schrank ausgezogen.
const kann=e=>!!e&&(lose(e)||e.s==='schrank_e'),fein=e=>kann(e)&&!e.az;
S3.fein=fein;
const schrankNr=e=>/^schrank/.test(e.s);
function strich(E,az){for(const e of E)if(az)e.az=1;else delete e.az;C.commit();C.renderProps()}
H.propsAdd=H.propsAdd||[];H.propsAdd.push((el,id)=>{if(!isSym(id)||!kann(el))return'';const n=schrankNr(el)?(C.M.symb||[]).filter(e=>schrankNr(e)&&!!e.az!==!!el.az).length:0;
 return C.row('Linie im Plan',`<select data-s3az="${esc(id)}"><option value="">gestrichelt</option><option value="1"${el.az?' selected':''}>ausgezogen</option></select>`)+(n?`<div class="btns"><button class="ib" data-s3azalle="${esc(id)}">Für alle Schränke</button></div>`:'')});
document.addEventListener('change',e=>{const id=e.target.dataset&&e.target.dataset.s3az,el=id&&C.findAny(id);if(!el)return;strich([el],!!e.target.value);C.say(el.az?'Ausgezogen gezeichnet.':'Gestrichelt gezeichnet.')});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-s3azalle]'),el=b&&C.findAny(b.dataset.s3azalle);if(!el)return;const E=(C.M.symb||[]).filter(schrankNr);strich(E,!!el.az);C.say(E.length+' Schränke '+(el.az?'ausgezogen':'gestrichelt')+' gezeichnet.')});
H.ctx.push((el,id)=>el&&isSym(id)&&kann(el)?[{t:el.az?'Gestrichelt zeichnen':'Ausgezogen zeichnen',f:()=>{strich([el],!el.az);C.say(el.az?'Ausgezogen gezeichnet.':'Gestrichelt gezeichnet.')}}]:null);
// Betten und frei stehende Schränke stehen mit der Rückseite (Kopfende) an der Wand
for(const k of Object.keys(SYM))if(/^bett/.test(k))SYM[k].wand=1;

/* ================================================================ 1. Liste links */
let Q='';// Suchtext (bleibt beim Neuzeichnen der Liste)
const norm=s=>String(s||'').toLowerCase();
function treffer(k,S,q){if(!q)return true;const t=k+' '+S.n+' '+(S.g||'')+' '+(S.g2||[]).join(' ')+' '+(S.kw||'');
 return C.moebelSuche?C.moebelSuche.treffer(t,q):norm(t).includes(norm(q))}
function liste(cur,tausch){const gs=new Map();for(const [k,S] of Object.entries(SYM))for(const g of [S.g,...(S.g2||[])]){if(!g)continue;if(!gs.has(g))gs.set(g,[]);gs.get(g).push([k,S])}
 let h=`<div class="s3such"><input type="search" data-s3q placeholder="Suchen, z. B. Sofa, WC" value="${esc(Q)}" autocomplete="off" aria-label="Symbol suchen"></div>`;
 if(tausch)h+=`<p class="sub s3hin">Klick tauscht das Symbol, Lage und Drehung bleiben.</p>`;
 for(const [g,l] of gs){h+=`<h4 class="s3g" data-s3g="${esc(g)}">${esc(g)}</h4><div class="s3l">`+l.map(([k,S])=>`<button class="tpl lsic s3i${k===cur?' on':''}" data-zsym="${k}" title="${esc(S.n)}">${Z.icon(k)}<span>${esc(S.n)}</span></button>`).join('')+'</div>'}
 return `<div class="s3box${tausch?' s3tausch':''}">${h}<p class="sub s3leer" style="display:none"></p></div>`}
function filtern(root){const box=root&&root.querySelector('.s3box');if(!box)return;const q=Q.trim();let n=0;
 for(const b of box.querySelectorAll('.s3i')){const k=b.dataset.zsym,ok=treffer(k,SYM[k]||{n:k},q);b.style.display=ok?'':'none';if(ok)n++}
 for(const h of box.querySelectorAll('.s3g')){const l=h.nextElementSibling,any=[...l.querySelectorAll('.s3i')].some(b=>b.style.display!=='none');h.style.display=any?'':'none';l.style.display=any?'':'none'}
 const le=box.querySelector('.s3leer');le.style.display=n||!q?'none':'';le.textContent=n?'':'Nichts gefunden für «'+q+'».'}
// Werkzeug Symbol: «Auswahl rechts in der Palette» → Liste
for(let i=0;i<H.toolOpt.length;i++){const f=H.toolOpt[i];H.toolOpt[i]=t=>{let x=f(t);
 if(t==='symbol'&&typeof x==='string'&&x.includes('Auswahl rechts in der Palette.'))x=x.replace('<p class="sub">Auswahl rechts in der Palette.</p>',liste(curSym(x)));return x}}
// gewähltes Symbol des Werkzeugs: aus dem Namen in der Kopfzeile (mod/zeichnen2d.js hält es intern)
function curSym(x){const m=x.match(/<p class="sub">([^<]*?)(?: · [^<]*)?<\/p>/);if(m){for(const [k,S] of Object.entries(SYM))if(esc(S.n)===m[1])return k}return S3.st||'wc'}
// die Palette rechts nicht mehr doppelt
for(let i=0;i<H.props.length;i++){const f=H.props[i];H.props[i]=(el,id)=>{const h=f(el,id);return (!el&&C.tool==='symbol'&&typeof h==='string'&&h.startsWith('<p class="ttl">Symbole</p>'))?null:h}}
// gewähltes Symbol: dieselbe Liste zum Tauschen
const einSym=()=>C.tool==='sel'&&C.viewMode==='plan'&&!C.blatt&&isSym(C.sel)&&!(C.hl&&C.hl.size)&&C.findAny(C.sel);
H.toolOpt.push(t=>{if(t!=='sel')return'';const e=einSym();if(!e||!SYM[e.s])return'';return `<details class="s3td"${TAUF===e.id?' open':''}><summary>Symbol tauschen</summary>${liste(e.s,true)}</details>`});
// zugeklappt, damit die Eigenschaften darüber sichtbar bleiben; offen nur, solange dasselbe Symbol gewählt ist
let TAUF=null;
document.addEventListener('toggle',ev=>{const d=ev.target;if(!d.matches||!d.matches('#topt .s3td')||!d.isConnected)return;const e=einSym();TAUF=d.open&&e?e.id:null;if(d.open)filtern(d)},true);
let SELK=null;
H.refresh.push(()=>{const e=einSym(),k=e?e.id+'|'+e.s:null;if(k!==SELK){SELK=k;if(C.tool==='sel')C.toolOpt()}filtern($('#topt'))});
// aktuelles Symbol des Werkzeugs merken (für die Markierung)
const topt=$('#topt');
if(topt){
 new MutationObserver(()=>filtern(topt)).observe(topt,{childList:true});
 topt.addEventListener('input',e=>{if(e.target.matches('[data-s3q]')){Q=e.target.value;filtern(topt)}});
 topt.addEventListener('keydown',e=>{if(!e.target.matches('[data-s3q]'))return;e.stopPropagation();
  if(e.key==='Enter'){e.preventDefault();const b=[...topt.querySelectorAll('.s3i')].find(x=>x.style.display!=='none');if(b)b.click();else C.say('Kein Treffer.')}
  if(e.key==='Escape'){if(Q){e.preventDefault();Q='';e.target.value='';filtern(topt)}else e.target.blur()}},true);
 topt.addEventListener('click',e=>{const b=e.target.closest('[data-zsym]');if(!b)return;e.stopPropagation();const k=b.dataset.zsym;
  const el=einSym();if(el){C.say(tauschen(el,k));return}
  S3.st=k;Z.pick(k);C.say((SYM[k]||{}).n+': in den Plan klicken.')},true)}
// Symbol tauschen: Mitte der Rückseite (an der Wand) und Drehung bleiben
function tauschen(el,k){const N=SYM[k],O=SYM[el.s];if(!N)return 'Unbekanntes Symbol.';if(el.s===k)return N.n+' ist schon gesetzt.';
 const [w0]=Z.symSize(el),a0=Z.symXf(el)([w0/2,0]);
 el.s=k;if(!N.vw)delete el.w;if(!N.vd)delete el.d;if(!N.nr)delete el.nr;if(N.sy&&el.mir)el.mir=false;delete el.mods;delete el.ecke;
 if(O&&O.vw&&N.vw&&el.w==null)el.w=N.w;
 const [w1]=Z.symSize(el),a1=Z.symXf(el)([w1/2,0]);el.p=[r5(el.p[0]+a0[0]-a1[0]),r5(el.p[1]+a0[1]-a1[1])];
 C.commit();return 'Getauscht: '+N.n+'.'}
S3.tauschen=tauschen;

/* ================================================================ 4. An der Wand ausrichten */
// Wandflächen des Geschosses: {a,b,u,n,L} – n zeigt von der Wand weg in den Raum
function faces(lv){const o=[];for(const w of C.M.walls){if(w.lv!==lv||w.arc)continue;const I=C.infC.get(w.id)||C.info(w);if(!I||!I.L)continue;const n=I.ly.length,dc=(I.d[0]+I.d[n])/2;
 for(const d of [I.d[0],I.d[n]]){const sg=d>dc?1:-1,a=C.pt(I,0,d),b=C.pt(I,I.L,d),nn=nrm(sub(C.pt(I,0,d+sg),a));o.push({a,b,u:nrm(sub(b,a)),n:nn,L:I.L,w})}}return o}
const angN=n=>((Math.atan2(n[0],-n[1])/DEG)%360+360)%360;
const dA=(a,b)=>Math.abs(((a-b)%360+540)%360-180);
// nächste Wandfläche zur Box des Symbols (Abstand Box–Fläche, Box auf der Raumseite)
function naechste(e,maxD){const b=Z.geoS(e).box;if(!b)return null;const c=mul(add(b[0],b[2]),.5);let best=null;
 for(const F of faces(e.lv)){const tc=dot(sub(c,F.a),F.u);if(tc<-.3||tc>F.L+.3)continue;const hc=dot(sub(c,F.a),F.n);if(hc<=0)continue;
  const hmin=Math.min(...b.map(q=>dot(sub(q,F.a),F.n)));if(hmin>maxD)continue;if(!best||hmin<best.h)best={F,h:hmin}}return best}
// Tische/Stühle (ohne Rückseite): nahe einer Wand auf deren Flucht drehen (nächste der vier Richtungen)
H.symPlaceNach.push((p,o,res,wf)=>{if(wf||o.free)return;const S=SYM[o.s];if(!S||S.wand||S.el||S.g!=='Möbel')return;
 const e={s:o.s,p:res.p,rot:res.rot||0,mir:!!o.mir,w:o.w,d:o.d,lv:C.M.cur};const N=naechste(e,.6);if(!N)return;
 const base=angN(N.F.n);let best=null;for(let k=0;k<4;k++){const a=(base+k*90)%360,d=dA(a,o.rot||0);if(!best||d<best.d)best={a,d}}
 if(best.d<1e-6||best.d>46)return;res.rot=Math.round(best.a*100)/100;res.lab=(res.lab?res.lab+' · ':'')+'Wandflucht'});
// «An Wand ausrichten» für jedes Symbol (Minileiste, Rechtsklick, Befehl)
function anWand(el){const S=SYM[el.s];if(!S)return 'Zuerst ein Symbol wählen.';const N=naechste(el,2.5);if(!N)return 'Keine Wand in der Nähe (bis 2.50 m).';const F=N.F;
 const [w,d]=Z.symSize(el);
 if(S.wand){el.rot=Math.round(angN(F.n)*100)/100;const t=dot(sub(el.p,F.a),F.u);el.p=add(add(F.a,mul(F.u,t)),mul(F.n,d/2)).map(r5);C.commit();return S.n+': an der Wand ausgerichtet.'}
 const base=angN(F.n);let best=null;for(let k=0;k<4;k++){const a=(base+k*90)%360,dd=dA(a,el.rot||0);if(!best||dd<best.dd)best={a,dd}}el.rot=Math.round(best.a*100)/100;
 const b=Z.geoS(el).box,hmin=Math.min(...b.map(q=>dot(sub(q,F.a),F.n)));if(hmin<0)el.p=add(el.p,mul(F.n,-hmin)).map(r5);// nicht in der Wand
 C.commit();return S.n+': parallel zur Wand gedreht.'}
S3.anWand=anWand;
H.ctx.push(x=>{const id=typeof x==='string'?x:(x&&x.id)||C.sel;if(!isSym(id))return[];const S=SYM[(C.findAny(id)||{}).s];if(!S||S.wand)return[];return[{t:'An Wand ausrichten',f:()=>C.say(anWand(C.findAny(id)))}]});
// Minileiste: Drehen/Spiegeln/Ausrichten auch für Symbole
const symIds=()=>{const ids=C.hl&&C.hl.size?[...C.hl]:C.sel?[C.sel]:[];return ids.length&&ids.every(isSym)?ids:null};
H.refresh.push(()=>{const fx=document.getElementById('fxbar');if(!fx||!fx.classList.contains('k3bar')||!symIds())return;
 for(const op of ['dreh','spiegeln']){const b=fx.querySelector(`[data-fx="${op}"]`);if(b&&b.parentElement)b.parentElement.style.display=''}
 for(const k of ['drehpkt','spa'])fx.querySelectorAll(`[data-f2fx="${k}"]`).forEach(b=>{b.style.display='none'});
 const lab=fx.querySelector('#fx_k');if(lab&&lab.closest('label'))lab.closest('label').style.display='none';
 const al=fx.querySelector('[data-fx="ausrichten"]');if(al){al.disabled=false;al.title='An Wand ausrichten: Rückseite an die nächste Wand, parallel zur Wandflucht (AL)';al.dataset.s3al='1'}});
function dreh(ids,an){const els=ids.map(C.findAny).filter(Boolean);if(!els.length)return;
 const c=els.length>1?mul(els.reduce((s,e)=>add(s,e.p),[0,0]),1/els.length):els[0].p,co=Math.cos(an*DEG),si=Math.sin(an*DEG);
 for(const e of els){const v=sub(e.p,c);e.p=[r5(c[0]+v[0]*co-v[1]*si),r5(c[1]+v[0]*si+v[1]*co)];e.rot=Math.round((((e.rot||0)+an)%360+360)%360*100)/100}C.commit()}
function spiegel(ids,waag){const els=ids.map(C.findAny).filter(Boolean);if(!els.length)return 'Nichts gewählt.';let n=0;
 const c=mul(els.reduce((s,e)=>add(s,e.p),[0,0]),1/els.length);
 for(const e of els){if(els.length>1){if(waag)e.p=[e.p[0],r5(2*c[1]-e.p[1])];else e.p=[r5(2*c[0]-e.p[0]),e.p[1]]}
  const S=SYM[e.s]||{};// waagrechte Achse = vorne/hinten tauschen (180° und links/rechts)
  if(waag){e.rot=((e.rot||0)+180)%360;if(!S.sy&&!S.el)e.mir=!e.mir;n++}else if(!S.sy&&!S.el){e.mir=!e.mir;n++}}
 C.commit();return n?'Gespiegelt.':'Symmetrisch – Spiegeln ändert nichts.'}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#fxbar [data-fx="dreh"],#fxbar [data-fx="spiegeln"],#fxbar [data-f2fx="spw"],#fxbar [data-s3al]');if(!t)return;const ids=symIds();if(!ids)return;
 e.stopImmediatePropagation();e.preventDefault();
 if(t.dataset.fx==='dreh'){const v=C.numv?C.numv((document.getElementById('fx_w')||{}).value||'90'):parseFloat((document.getElementById('fx_w')||{}).value||'90');const an=isNaN(v)?90:v;dreh(ids,an);C.say('Um '+an+'° gedreht.');return}
 if(t.dataset.fx==='spiegeln'){C.say(spiegel(ids,false));return}
 if(t.dataset.f2fx==='spw'){C.say(spiegel(ids,true));return}
 if(t.dataset.s3al){const r=ids.map(id=>anWand(C.findAny(id)));C.say(r[r.length-1])}},true);

/* ================================================================ 2. Prüfung: abhaken = weg, bis sich das Element ändert */
const QS=()=>C.M.pruefQuitt||(C.M.pruefQuitt={});
const qKey=c=>c[0]+'|'+(c[2]||'')+'|'+(c[2]?String(c[1]).replace(/[\d.,]+/g,'#'):c[1]);
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function sigOf(c){const id=c[2];if(!id)return 'p:'+hash(String(c[1]));const el=C.findAny(id);if(!el)return 'x';
 try{return hash(JSON.stringify(el,(k,v)=>k==='nr'||k==='hide'?undefined:v))}catch(e){return 'x'}}
const quittiert=c=>{const q=C.M&&C.M.pruefQuitt;if(!q)return false;const s=q[qKey(c)];return !!s&&s.sig===sigOf(c)};
H.chkFilter.push(L=>{const M=C.M;if(!M)return L;
 // alte Haken aus mod/pruefung.js (✓ erledigt, × ausgeblendet) gelten als abgehakt
 const ok=M.pruefOk;if(ok)for(const c of L){const k=c[0]+'|'+c[1];if(ok[k]){QS()[qKey(c)]={sig:sigOf(c),t:c[1],a:ok[k]};delete ok[k]}}
 const q=M.pruefQuitt;if(!q)return L;
 // veraltete Haken (Element geändert) aufräumen
 const out=[];for(const c of L){if(quittiert(c))continue;const k=qKey(c);if(q[k])delete q[k];out.push(c)}
 return out});
function abhaken(cs){const q=QS();for(const c of cs)q[qKey(c)]={sig:sigOf(c),t:c[1]};C.CHK=(C.CHK||[]).filter(c=>!quittiert(c));C.commit()}
// Haken über ein «Beheben» hinweg behalten (mod/hintergrund.js C.beheben): war die Meldung abgehakt und ist sie danach praktisch dieselbe
// (Zahlen höchstens 10 % oder 0.05 anders), bleibt sie abgehakt, auch wenn das Bauteil um Zentimeter mitgerückt ist
const zahlen=t=>(String(t).match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>+x.replace(',','.'));
const aehnlich=(a,b)=>{const x=zahlen(a),y=zahlen(b);return x.length===y.length&&x.every((v,i)=>Math.abs(v-y[i])<=Math.max(.05,Math.abs(v)*.1)+1e-9)};
S3.halten=()=>{const alt=new Map();for(const [k,s] of Object.entries(C.M.pruefQuitt||{})){const id=k.split('|')[1];if(s.sig===sigOf([,s.t,id]))alt.set(k,s)}
 return L=>{const q=QS();let n=0;const weg=new Set();for(const c of L){const k=qKey(c),s=alt.get(k);if(s&&aehnlich(s.t,c[1])){q[k]={...s,sig:sigOf(c),t:c[1]};weg.add(c);n++}}
  const da=new Set(L.map(qKey));for(const [k,s] of alt)if(!da.has(k)&&(!q[k]||q[k].sig===s.sig)){const sig=sigOf([,s.t,k.split('|')[1]]);if(sig!==s.sig){q[k]={...s,sig};n++}}
  if(!n)return L;const R=L.filter(c=>!weg.has(c));C.lastSnap=C.snap();C.save(C.lastSnap);C.checks();return R}};
S3.abhaken=abhaken;S3.quittiert=quittiert;/* mod:schluss */
// Liste rechts: ✓ und × wirken sofort als «abgehakt» (verschwindet), unten «n abgehakt · zeigen» mit «wieder anzeigen»
let ZEIGQ=false;
function quittListe(){const ch=$('#checks');if(!ch||!C.M)return;const q=C.M.pruefQuitt||{},ks=Object.keys(q);let d=ch.querySelector('.s3q');
 if(!ks.length){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.className='pqm s3q';ch.appendChild(d)}
 d.innerHTML=`${ks.length} abgehakt (bleiben weg, bis sich das Bauteil ändert) · <button data-s3qz>${ZEIGQ?'verbergen':'zeigen'}</button>`+(ZEIGQ?'<div class="s3ql">'+ks.map(k=>`<div class="chk erl"><span class="ct">${esc(q[k].t||k)}</span> <button data-s3qa="${esc(k)}" title="wieder anzeigen">↺</button></div>`).join('')+'</div>':'')}
H.refresh.push(quittListe);(H.chkDone=H.chkDone||[]).push(quittListe);
document.addEventListener('click',e=>{const ch=$('#checks');if(!ch||!ch.contains(e.target))return;const b=e.target.closest('[data-s3qz],[data-s3qa],[data-pqa]');if(!b)return;
 if(b.dataset.s3qz!=null){e.stopImmediatePropagation();ZEIGQ=!ZEIGQ;quittListe();return}
 if(b.dataset.s3qa){e.stopImmediatePropagation();delete QS()[b.dataset.s3qa];C.commit();C.say('Meldung wieder offen.');return}
 const a=b.dataset.pqa;if(a!=='ok'&&a!=='aus')return;const d=b.closest('.chk'),c=d&&(C.CHK||[])[d.dataset.i];if(!c)return;e.stopImmediatePropagation();
 abhaken([c]);C.say('Abgehakt – die Meldung bleibt weg, bis sich das Bauteil ändert. Unten «zeigen» holt sie zurück.')},true);
// Marke im Plan (mod/hintergrund.js #hgpop): je Meldung «Abhaken»
function popPlus(d){if(!d||d.querySelector('[data-s3ab]'))return;const id=d.dataset.id;const L=(C.CHK||[]).filter(c=>c[2]===id).sort((a,b)=>'fwi'.indexOf(a[0])-'fwi'.indexOf(b[0]));
 d.querySelectorAll('.hgpi').forEach((it,i)=>{const c=L[i];if(!c)return;it.insertAdjacentHTML('beforeend',`<button class="hgfix s3ab" data-s3ab="${i}" title="Meldung ist so gewollt bzw. erledigt: verschwindet, bis sich das Bauteil ändert">✓ Abhaken (ist so gewollt)</button>`)})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#hgpop [data-s3ab]');if(!b)return;e.stopImmediatePropagation();const d=$('#hgpop'),id=d&&d.dataset.id;
 const L=(C.CHK||[]).filter(c=>c[2]===id).sort((a,b)=>'fwi'.indexOf(a[0])-'fwi'.indexOf(b[0]));const c=L[+b.dataset.s3ab];if(!c)return;d.remove();abhaken([c]);C.say('Abgehakt: «'+c[1].slice(0,60)+(c[1].length>60?'…':'')+'» – kommt erst wieder, wenn sich '+(c[2]||'das Projekt')+' ändert.')},true);
const POPS=new WeakSet();
H.start.push(()=>{const pl=$('#plan');if(pl)new MutationObserver(()=>{const d=$('#hgpop');if(!d)return;if(!POPS.has(d)){POPS.add(d);new MutationObserver(()=>popPlus(d)).observe(d,{childList:true})}popPlus(d)}).observe(pl,{childList:true})});

/* ================================================================ 5. Nachbargeschoss als Unterlage */
const wallsOf=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.bg);
// Geschoss, das der Kern nicht schon zeigt: darüber, wenn darunter keines (mit Wänden) ist
function oben(lv){const M=C.M,i=M.levels.findIndex(l=>l.id===lv);if(i<0)return null;const below=i>0?M.levels[i-1]:null;if(below&&wallsOf(below.id).length)return null;
 const up=M.levels[i+1];if(!up||!wallsOf(up.id).length)return null;
 // nur im leeren Geschoss oder in einem Untergeschoss (unter Terrain): ein volles EG/OG bekommt keine zweite Unterlage, sein Fang bleibt ruhig
 return !wallsOf(lv).length||(M.levels[i].z||0)<-0.01?up:null}
// Quelle für «Wände übernehmen»: die sichtbare Unterlage (darüber oder darunter)
function quelle(lv){const M=C.M,i=M.levels.findIndex(l=>l.id===lv);const o=oben(lv);if(o)return o;const below=i>0?M.levels[i-1]:null;return below&&wallsOf(below.id).length?below:null}
S3.unterlage=lv=>{const q=quelle(lv||C.M.cur);return q&&q.id};
H.planUnder=H.planUnder||[];
H.planUnder.push(lv=>{if(C.viewMode!=='plan'||C.blatt||C.PRINTING)return'';const up=oben(lv);if(!up)return'';let u='';
 for(const w of wallsOf(up.id))C.wallPieces(w,(i,p,m)=>{if(i===0||i===m.I.ly.length-1)u+=`<polygon points="${C.PL(p)}"/>`});
 const t=C.tool==='wall'||C.tool==='room';
 return `<g class="s3ul" data-s3ul="${esc(up.id)}" fill="${t?'rgba(143,166,191,.10)':'rgba(201,211,222,.12)'}" stroke="${t?'#8fa6bf':'#aebbc8'}" stroke-width="1" stroke-dasharray="6 2 1.5 2" pointer-events="none">${u}</g>`});
// Fang: Kanten, Ecken und Achse der Wände darüber (wie mod/masse2.js für das Geschoss darunter)
H.fangLines.push((lv,L)=>{const up=oben(lv);if(!up)return;
 for(const w of wallsOf(up.id)){const I=C.infC.get(w.id)||C.info(w);if(!I)continue;const n=I.ly.length,lab=t=>t+' · Wand darüber';
  for(const d of [I.d[0],I.d[n]]){const a=C.pt(I,0,d),b=C.pt(I,I.L,d);L.push({a,b,k:'hilfs',lab:lab('Kante'),pts:[[a,'ecke',1.05],[b,'ecke',1.05]],m2:'oben'})}
  L.push({a:w.a,b:w.b,k:'hilfs',lab:lab('Achse'),m2:'oben'})}});
H.snapPts.push((p,tol)=>{if(!C.M||C.viewMode!=='plan')return[];const up=oben(C.M.cur);if(!up)return[];const o=[];
 for(const w of wallsOf(up.id)){C.wallPieces(w,(i,q,m)=>{if(i===0)o.push(q[0],q[1]);if(i===m.I.ly.length-1)o.push(q[2],q[3])});o.push(w.a,w.b)}
 return o.filter(q=>len(sub(q,p))<tol)});
// Wände übernehmen
// Aussenwand = Wand am Hausumriss (Christian 22.12.2026, 911: schräge Aussenwand fehlte, gedämmte Garagenwand kam mit).
// Früher nach Wandtyp (AW…/Dämmung). Jetzt aus der Lage, exakt ohne Raster: von der Wandfläche aus Strahlen nach aussen;
// entkommt einer ohne eine andere Wand desselben Geschosses zu treffen, liegt die Wand am Umriss.
function aussenAus(ws){const set=new Set(),seg=ws.map(w=>({w,a:w.a,b:w.b}));
 const hit=(o,d,self)=>{for(const s of seg){if(s.w===self)continue;const e=sub(s.b,s.a),den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-12)continue;const r=sub(s.a,o);
   const t=(r[0]*e[1]-r[1]*e[0])/den,u=(r[0]*d[1]-r[1]*d[0])/den;const T=(C.tw?C.tw(s.w):.3)/2/Math.max(len(e),1e-9);if(t>1e-6&&u>=-T&&u<=1+T)return true}return false};
 for(const w of ws){const L=len(sub(w.b,w.a));if(L<.05)continue;const u=mul(sub(w.b,w.a),1/L),n=[-u[1],u[0]],h=(C.tw?C.tw(w):.3)/2+.02;let aus=false;
  for(const sg of [1,-1]){if(aus)break;for(const f of [.2,.5,.8]){if(aus)break;const o=add(add(w.a,mul(u,L*f)),mul(n,sg*h));
    for(const ang of [0,25,-25,50,-50,70,-70]){const c=Math.cos(ang*Math.PI/180),si=Math.sin(ang*Math.PI/180),nn=mul(n,sg),d=[nn[0]*c-nn[1]*si,nn[0]*si+nn[1]*c];if(!hit(o,d,w)){aus=true;break}}}}
  if(aus)set.add(w)}
 return set}
const istAussenIn=(ws)=>{const S=aussenAus(ws);return w=>S.has(w)};
C.aussenWaende=lv=>{const ws=C.M.walls.filter(w=>w.lv===lv&&!w.hide);const S=aussenAus(ws);return ws.filter(w=>S.has(w))};
function uebernehmen(src,ws){const M=C.M,lv=M.cur;let n=0,dup=0;
 for(const w of ws){if(M.walls.some(x=>x.lv===lv&&len(sub(x.a,w.a))<.002&&len(sub(x.b,w.b))<.002||x.lv===lv&&len(sub(x.a,w.b))<.002&&len(sub(x.b,w.a))<.002)){dup++;continue}
  const c=JSON.parse(JSON.stringify(w));delete c.id;delete c.ph;delete c.ab;delete c.var;delete c.hide;c.id=C.nid('W');c.lv=lv;M.walls.push(c);n++}
 if(n){C.commit()}
 return n?n+(n===1?' Wand':' Wände')+' aus «'+src.name+'» übernommen'+(dup?' ('+dup+' schon da)':'')+'. Rückgängig: Ctrl+Z.':(dup?'Diese Wände sind schon da.':'Keine Wände zum Übernehmen.')}
S3.uebernehmen=(art,id)=>{const src=quelle(C.M.cur);if(!src)return 'Keine Unterlage aus einem Nachbargeschoss.';const all=wallsOf(src.id);
 return uebernehmen(src,art==='eine'?all.filter(w=>w.id===id):art==='alle'?all:all.filter(istAussenIn(all)))};
function wandBei(src,p){let best=null;for(const w of wallsOf(src.id)){const I=C.infC.get(w.id)||C.info(w);if(!I)continue;const r=sub(p,I.a),t=dot(r,I.u);if(t<-.05||t>I.L+.05)continue;
  const h=Math.abs(r[0]*I.u[1]-r[1]*I.u[0]);const lim=I.T/2+8/C.pv.s;if(h<lim&&(!best||h<best.h))best={w,h}}return best&&best.w}
H.ctxLeer.push(p=>{if(C.viewMode!=='plan'||C.blatt||!p)return[];const src=quelle(C.M.cur);if(!src)return[];const w=wandBei(src,p);if(!w)return[];
 const nA=wallsOf(src.id).filter(istAussenIn(wallsOf(src.id))).length;
 return[{t:'Diese Wand aus «'+src.name+'» übernehmen',f:()=>C.say(S3.uebernehmen('eine',w.id))},
  ...(nA?[{t:'Aussenwände übernehmen ('+nA+')',f:()=>C.say(S3.uebernehmen('aussen'))}]:[]),
  {t:'Alle Wände übernehmen ('+wallsOf(src.id).length+')',f:()=>C.say(S3.uebernehmen('alle'))}]});
H.commands.push(s=>{if(/^(aussenwände|aussenwaende) übernehmen$/.test(s))return S3.uebernehmen('aussen');if(/^(alle )?wände übernehmen$|^waende uebernehmen$/.test(s))return S3.uebernehmen(/alle/.test(s)?'alle':'aussen')});

/* ================================================================ Stil */
{const st=document.createElement('style');st.textContent=
 '#topt .s3such{position:sticky;top:22px;z-index:1;background:var(--panel,#fff);padding:8px 0 4px;margin-top:-6px}#topt .s3such input{width:100%;box-sizing:border-box;font-size:12px;padding:4px 6px;border:1px solid #cfd6de;border-radius:6px}'+
 '#topt h4.s3g{margin:8px 0 2px;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#6b7280}#topt .s3i span{font-size:11.5px;line-height:1.2}#topt .s3hin{margin:2px 0 4px}'+
 '#hgpop .hgpi .hgfix.s3ab{background:#fff;color:#1f6f3f;border:1px solid #9cc9ad;margin-top:4px}#hgpop .hgpi .hgfix.s3ab:hover{background:#eef8f1}'+
 '#checks .s3q button{font:inherit;font-size:11px;border:0;background:none;color:var(--akzent);cursor:pointer;padding:0}#checks .s3ql .chk{padding-right:28px;position:relative}#checks .s3ql .chk button{position:absolute;right:4px;top:3px;border:1px solid #bbb;border-radius:6px;padding:1px 5px;background:#fff}';
 document.head.appendChild(st)}
