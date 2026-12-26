// mod:raumfenster – Christian 20.12.2026
// 1. Raum: «wenn ich eine Raumbezeichnung lösche, ist der Raum weiss und leer». Jede von Wänden umschlossene Fläche ist ein Raum.
//    Entf auf den Raum(stempel) löscht nur den Namen: Raum bleibt mit Fläche, Stempel «Raum ?» (Name antippen und eintippen).
//    Umschlossene Flächen ohne Raum (früher gelöscht) bekommen beim Laden wieder einen Raum «Raum ?».
//    Kern: del(id,hart) fragt HOOKS.raumDel (hart = wirklich löschen, z. B. Kopie abgebrochen).
// 2. Fenster: Flügelzahl von selbst aus der Breite (max. Flügelbreite 1.20 m, Bürostandard), von Hand gesetzt = fix (o.flFix).
//    Festteil links/rechts (o.fest='l'|'r'): dieser Flügel ohne Öffnungssymbol. Kern: HOOKS.vorCommit (vor Speichern/Rückgängig).
// 3. 3D-Hilfetext (#three .vlabel) nie unter der Knopfleiste #d3bar: bei wenig Platz unten rechts, sonst ausgeblendet.
//    AR-Hinweis: Knopf «Im Browser öffnen» (mod/ar.js).
const C=window.CAD;const H=C.HOOKS;
H.raumDel=H.raumDel||[];H.vorCommit=H.vorCommit||[];H.winElev=H.winElev||[];

/* ================= 1. Raum bleibt ================= */
const RAUM0='Raum ?';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function segD(p,a,b){const v=sub(b,a),l2=dot(v,v)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),v)/l2));return Math.hypot(p[0]-a[0]-v[0]*t,p[1]-a[1]-v[1]*t)}
// Umriss einer Wand ohne Öffnungen (wie magicRoom im Kern: äussere Schichtkanten mit Gehrung)
function wallOutline(w){const I=C.infC.get(w.id),E=C.J&&C.J.get(w.id);if(!I||!E||!E[0]||!E[1])return null;const n=I.ly.length;
 try{return[C.pt(I,E[0].lay[0][0],I.d[0]),C.pt(I,E[1].lay[0][0],I.d[0]),C.pt(I,E[1].lay[n-1][1],I.d[n]),C.pt(I,E[0].lay[n-1][1],I.d[n])]}catch(e){return null}}
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */;
// Flächen, die rundum von Wänden umschlossen sind: Zellraster (Linien an den Wandkanten, sonst ≤ 10 cm), von aussen fluten
const FC=new Map();
function faces(lv){C.joints();const ws=C.M.walls.filter(w=>w.lv===lv);const sig=ws.map(w=>w.id+w.a+w.b+w.type).join('|');const c=FC.get(lv);if(c&&c.sig===sig)return c.res;
 const P=ws.map(wallOutline).filter(Boolean);let res=[];
 if(P.length>=3){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P)for(const v of q){x0=Math.min(x0,v[0]);y0=Math.min(y0,v[1]);x1=Math.max(x1,v[0]);y1=Math.max(y1,v[1])}
  if(x1-x0<200&&y1-y0<200){
  const lines=(k,a,b)=>{const s=new Set([r4(a-.5),r4(b+.5)]);for(const q of P)for(const v of q)s.add(r4(v[k]));const L=[...s].sort((u,v)=>u-v),out=[L[0]];for(let i=1;i<L.length;i++){const d=L[i]-L[i-1];if(d<1e-4)continue;const m=Math.ceil(d/.1-1e-9);for(let j=1;j<m;j++)out.push(L[i-1]+d*j/m);out.push(L[i])}return out};
  const xs=lines(0,x0,x1),ys=lines(1,y0,y1),nx=xs.length-1,ny=ys.length-1;
  if(nx*ny<400000){
   const G=new Uint8Array(nx*ny);// 1 = Wand, 2 = aussen
   const fi=(arr,v)=>{let lo=0,hi=arr.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(arr[m]<=v)lo=m;else hi=m-1}return lo};
   for(const q of P){let a0=1e9,b0=1e9,a1=-1e9,b1=-1e9;for(const v of q){a0=Math.min(a0,v[0]);b0=Math.min(b0,v[1]);a1=Math.max(a1,v[0]);b1=Math.max(b1,v[1])}
    const i0=Math.max(0,fi(xs,a0-.02)),i1=Math.min(nx-1,fi(xs,a1+.02)),j0=Math.max(0,fi(ys,b0-.02)),j1=Math.min(ny-1,fi(ys,b1+.02));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i*ny+j;if(G[k])continue;const p=[(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2];
     if(C.inPoly(p,q)||q.some((v,m)=>segD(p,v,q[(m+1)%4])<.012))G[k]=1}}
   const st=[];const push=(i,j)=>{if(i<0||j<0||i>=nx||j>=ny)return;const k=i*ny+j;if(G[k])return;G[k]=2;st.push(k)};
   for(let i=0;i<nx;i++){push(i,0);push(i,ny-1)}for(let j=0;j<ny;j++){push(0,j);push(nx-1,j)}
   while(st.length){const k=st.pop(),i=(k/ny)|0,j=k%ny;push(i+1,j);push(i-1,j);push(i,j+1);push(i,j-1)}
   const seen=new Uint8Array(nx*ny);
   for(let s=0;s<nx*ny;s++){if(G[s]||seen[s])continue;const cells=[s];seen[s]=1;
    for(let m=0;m<cells.length;m++){const k=cells[m],i=(k/ny)|0,j=k%ny;for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(a<0||b<0||a>=nx||b>=ny)continue;const kk=a*ny+b;if(G[kk]||seen[kk])continue;seen[kk]=1;cells.push(kk)}}
    let A=0;for(const k of cells){const i=(k/ny)|0,j=k%ny;A+=(xs[i+1]-xs[i])*(ys[j+1]-ys[j])}
    res.push({cells,A,xs,ys,nx,ny})}}}}
 FC.set(lv,{sig,res});return res}
function cellC(f,k){const i=(k/f.ny)|0,j=k%f.ny;return[(f.xs[i]+f.xs[i+1])/2,(f.ys[j]+f.ys[j+1])/2]}
function faceAt(lv,p){for(const f of faces(lv)){const i=lower(f.xs,p[0]),j=lower(f.ys,p[1]);if(i<0||j<0||i>=f.nx||j>=f.ny)continue;const k=i*f.ny+j;if(f.set||(f.set=new Set(f.cells)),f.set.has(k))return f}return null}
function lower(arr,v){if(v<arr[0]||v>arr[arr.length-1])return -1;let lo=0,hi=arr.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(arr[m]<=v)lo=m;else hi=m-1}return Math.min(lo,arr.length-2)}
// Umriss der Zellen (äussere Schleife), Punkte auf einer Geraden entfernt
function outline(f){const set=new Set(f.cells),E=new Map(),key=p=>p[0]+','+p[1],has=(i,j)=>i>=0&&j>=0&&i<f.nx&&j<f.ny&&set.has(i*f.ny+j);
 for(const k of f.cells){const i=(k/f.ny)|0,j=k%f.ny,A=[f.xs[i],f.ys[j]],B=[f.xs[i+1],f.ys[j]],Cc=[f.xs[i+1],f.ys[j+1]],D=[f.xs[i],f.ys[j+1]];
  if(!has(i,j-1))E.set(key(A),B);if(!has(i+1,j))E.set(key(B),Cc);if(!has(i,j+1))E.set(key(Cc),D);if(!has(i-1,j))E.set(key(D),A)}
 let best=null,ba=0;while(E.size){const [k0,first]=E.entries().next().value;const loop=[k0.split(',').map(Number)];E.delete(k0);let nx=first,g=0;
  while(nx&&key(nx)!==k0&&g++<1e6){loop.push(nx);const n2=E.get(key(nx));E.delete(key(nx));nx=n2}
  const pl=loop.filter((p,i)=>{const a=loop[(i-1+loop.length)%loop.length],b=loop[(i+1)%loop.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-9});
  const a=Math.abs(C.polyArea(pl));if(pl.length>=3&&a>ba){ba=a;best=pl}}
 return best&&best.map(q=>[r4(q[0]),r4(q[1])])}
const enclosed=r=>{const p=C.labelPt(r.poly);return !!faceAt(r.lv,p)};
// Entf auf einen Raum: nur der Name geht weg, solange Wände die Fläche umschliessen
H.raumDel.push(r=>{if(!r||!r.poly||r.poly.length<3)return false;let ok=false;try{ok=enclosed(r)}catch(e){ok=false}if(!ok)return false;
 const war=r.name;r.name=RAUM0;
 setTimeout(()=>C.say(war===RAUM0?'Raum bleibt – Fläche aus den Wänden. Weg geht er nur mit den Wänden.':'Name gelöscht – Raum bleibt (Fläche aus den Wänden). Namen antippen und eintippen.'),0);
 return true});
// Umschlossene Flächen ohne Raum bekommen wieder einen Raum «Raum ?»
function raeumeFuellen(lvs){let n=0;const M=C.M;if(!M||!M.walls||!M.rooms)return 0;
 for(const lv of lvs||M.levels.map(l=>l.id)){let fs;try{fs=faces(lv)}catch(e){continue}const rs=M.rooms.filter(r=>r.lv===lv);
  const st=(M.stairs||[]).filter(s=>s.lv===lv);
  for(const f of fs){if(f.A<2)continue;let cov=0,tot=0;const step=Math.max(1,Math.floor(f.cells.length/400));
   for(let m=0;m<f.cells.length;m+=step){const p=cellC(f,f.cells[m]);tot++;if(rs.some(r=>C.inPoly(p,r.poly)))cov++}
   if(cov/tot>.05)continue;const poly=outline(f);if(!poly||Math.abs(C.polyArea(poly))<2)continue;
   const c=C.labelPt(poly);if(st.some(s=>s.poly&&C.inPoly(c,s.poly)))continue;
   if(C.polyArea(poly)<0)poly.reverse();M.rooms.push({id:C.nid('R'),lv,name:RAUM0,nutz:'Wohnen',poly});n++}}
 return n}
// Neue Modelle aus C.blank()/C.sample() (KI, Erweiterungen, Tests) gelten als geprüft: aufgefüllt werden nur gespeicherte Projekte von früher
for(const k of ['blank','sample']){const f=C[k];if(typeof f==='function')C[k]=(...a)=>{const m=f(...a);if(m&&typeof m==='object')m.rfOk=1;return m}}
let LASTM=null;
function nachLaden(){if(C.M===LASTM)return;LASTM=C.M;let n=0,nf=0;try{nf=flSync()}catch(e){}if(!C.M.rfOk){try{n=raeumeFuellen()}catch(e){console.warn('raumfenster',e)}C.M.rfOk=1}/* einmal je Projekt (alte Stände); Rückgängig/Wiederholen laden kein neues Projekt */if(n){C.commit();C.say(n+(n===1?' Fläche':' Flächen')+' zwischen Wänden ohne Raum: wieder als «'+RAUM0+'» eingesetzt. Namen antippen und eintippen.')}else if(nf&&C.viewMode)setTimeout(()=>C.refresh(),0)}

// Räume entstehen von selbst (Christian 21.12.2026: «Wieso werden die Räume nicht mehr angezeigt? … keine Flächen und im Schnitt … keine Decke»):
// Wände frei gezeichnet → umschlossene Fläche ohne Raum bekommt beim Speichern einen Raum «Raum ?» (gleicher Rückgängig-Schritt). Decke folgt aus dem Raum.
let WSIG={};
const wSig=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.bg).map(w=>w.id+':'+w.a.map(v=>v.toFixed(2))+':'+w.b.map(v=>v.toFixed(2))+':'+(w.type||'')).join('|');
let WM=null;
H.vorCommit.push(()=>{try{const M=C.M;if(!M||!M.walls)return;if(C.raum5&&C.raum5.aktiv)return;// mod:raum5 rechnet die Räume genau (Polygone statt Raster)
 if(WM!==M){WM=M;WSIG={};for(const l of M.levels)WSIG[l.id]=wSig(l.id)}const lvs=[];for(const l of M.levels){const s=wSig(l.id);if(WSIG[l.id]!==s){lvs.push(l.id);WSIG[l.id]=s}}
 if(lvs.length){teilen(lvs);const n=raeumeFuellen(lvs);if(n)setTimeout(()=>C.say(n+(n===1?' Raum':' Räume')+' aus den Wänden erkannt («Raum ?», Namen antippen).'),0)}}catch(e){console.warn('raumfenster auto',e)}});
// Raum über mehrere umschlossene Flächen (neue Wand quer durch): Raum behält Name und Werte auf der grössten Fläche, die übrigen werden «Raum ?»
function teilen(lvs){const M=C.M;for(const lv of lvs){let fs;try{fs=faces(lv)}catch(e){continue}fs=fs.filter(f=>f.A>=2);
 for(const r of M.rooms.filter(r=>r.lv===lv)){const hit=[];for(const f of fs){let cov=0,tot=0;const step=Math.max(1,Math.floor(f.cells.length/300));
   for(let m=0;m<f.cells.length;m+=step){tot++;if(C.inPoly(cellC(f,f.cells[m]),r.poly))cov++}if(tot&&cov/tot>.6)hit.push(f)}
  if(hit.length<2)continue;hit.sort((x,y)=>y.A-x.A);const poly=outline(hit[0]);if(!poly)continue;if(C.polyArea(poly)<0)poly.reverse();r.poly=poly}}}
C.raeumeFuellen=raeumeFuellen;

/* ================= 2. Fenster: Flügel ================= */
const FMAX=1.2;// Bürostandard: max. Flügelbreite
const ftTyp=o=>{try{return o.ft&&C.ftypen?C.ftypen.typ(o.ft):null}catch(e){return null}};
const eigen=o=>o.kind!=='fenster'||o.art||o.oa==='s'||o.tpl==='HS300'||o.oa==='fest'||(ftTyp(o)||{}).art==='hs';// eigene Logik: Hebe-Schiebe, Festverglasung
function flAuto(o){return Math.max(1,Math.min(6,Math.ceil((C.fenL?C.fenL(o).w:o.w)/FMAX-1e-6)))}// Verbreiterung zählt nicht zum Flügel (mod:rahmenverb)
function flSync(){let n=0;for(const o of C.M.open||[]){if(o.flFix||eigen(o))continue;const v=flAuto(o);if(+o.fl!==v){o.fl=v;n++}if(o.fest&&v<2)delete o.fest}return n}
H.vorCommit.push(()=>{try{flSync()}catch(e){}});
// Festteil: Öffnungssymbol dieses Flügels in Fassade/Schnitt weglassen (vor den anderen Haken)
H.winElev.unshift((i,a)=>{const o=i&&i.o;if(!o||!o.fest||!a||a.nf<2)return null;return(o.fest==='l'&&a.f===0)||(o.fest==='r'&&a.f===a.nf-1)?'':null});
C.flAuto=flAuto;C.flSync=flSync;
function setFl(o,n){o.fl=n;o.flFix=1;if(n>1)o.teil=1;else{delete o.teil;delete o.fest}}
function setAuto(o){delete o.flFix;flSync()}
const nFl=o=>o.oa==='fest'&&!o.teil?1:Math.max(1,Math.min(6,+o.fl||flAuto(o)));
function apply(o,fn,msg){const ids=C.kontext&&C.kontext.selIds?C.kontext.selIds():[o.id];const L=ids.map(id=>C.M.open.find(x=>x.id===id)).filter(x=>x&&x.kind===o.kind);const T=L.length?L:[o];T.forEach(fn);C.commit();C.say((T.length>1?T.length+' Fenster':C.on(o))+': '+msg+'. Ctrl+Z holt zurück.')}
// Rechtsklick: Flügel 1–4, automatisch, Festteil (mod/fenstermenu.js ruft ctxFl statt des alten Eintrags «Flügel»)
function ctxFl(o){const fe=(o.oa||'')==='fest',cur=nFl(o),hs=o.oa==='s'||o.tpl==='HS300';if(fe||hs)return null;
 return{t:'Flügel: '+cur+(o.flFix?'':' (auto)')+(o.fest?' · Festteil '+(o.fest==='l'?'links':'rechts'):''),key:'›',sub:()=>[
  {t:'automatisch aus Breite ('+flAuto(o)+')'+(o.flFix?'':' ✓'),f:()=>apply(o,setAuto,'Flügel automatisch (max. 1.20 m je Flügel)')},
  ...[1,2,3,4].map(n=>({t:n+' Flügel'+(o.flFix&&cur===n?' ✓':''),f:()=>apply(o,x=>setFl(x,n),n+'-flüglig (fix)')})),
  {t:'Festteil links'+(o.fest==='l'?' ✓':''),f:()=>apply(o,x=>{if(nFl(x)<2)setFl(x,2);x.fest='l'},'Festteil links')},
  {t:'Festteil rechts'+(o.fest==='r'?' ✓':''),f:()=>apply(o,x=>{if(nFl(x)<2)setFl(x,2);x.fest='r'},'Festteil rechts')},
  ...(o.fest?[{t:'ohne Festteil',f:()=>apply(o,x=>{delete x.fest},'ohne Festteil')}]:[])]}}
// Schnellfeld (Doppelklick, mod/fenstermenu.js): Zeilen «Flügel» auto/1–4 und «Festteil»; Klick kommt als data-g="rff" zurück
function quickHtml(o){const cur=nFl(o),esc=C.esc;const b=(v,t,on)=>`<button type="button" data-v="${v}" class="${on?'on':''}">${esc(String(t))}</button>`;
 return `<div class="bt" data-g="rff"><span>Flügel</span>${b('a','auto',!o.flFix)}${[1,2,3,4].map(n=>b(n,n,!!o.flFix&&cur===n)).join('')}</div>`+
  (cur>1?`<div class="bt" data-g="rff"><span>Festteil</span>${b('fl','links',o.fest==='l')}${b('fr','rechts',o.fest==='r')}${b('f0','keiner',!o.fest)}</div>`:'')}
function quick(o,v){if(v==='a'){delete o.flFix;if(!eigen(o))o.fl=flAuto(o)}else if(v==='fl'||v==='fr'){if(nFl(o)<2)setFl(o,2);o.fest=v==='fl'?'l':'r'}else if(v==='f0')delete o.fest;else setFl(o,+v)}
const QCSS=`#three.vlUnten>.vlabel{top:auto;bottom:8px}#three.vlWeg>.vlabel{display:none}
.hw .arweb{display:inline-block;margin-top:6px;padding:4px 10px;border-radius:6px;background:#0a84ff;color:#fff!important;text-decoration:none;font-weight:600}`;
{const s=document.createElement('style');s.textContent=QCSS;document.head.appendChild(s)}

/* ================= 3. 3D-Hilfetext nie unter der Knopfleiste ================= */
const ov=(a,b)=>a.width>0&&b.width>0&&a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
function vlCheck(){const th=document.getElementById('three'),v=th&&th.querySelector(':scope>.vlabel'),bar=document.getElementById('d3bar');if(!v||!bar)return;
 th.classList.remove('vlUnten','vlWeg');if(!th.offsetParent||getComputedStyle(bar).display==='none')return;
 const hit=()=>{const r=v.getBoundingClientRect();if(!r.width)return false;const els=[...bar.querySelectorAll('button,input,select,span,b')].filter(e=>e.offsetParent);
  const tr=th.getBoundingClientRect();if(r.left<tr.left-1)return true;return els.some(e=>ov(r,e.getBoundingClientRect()))||[...th.querySelectorAll(':scope>div,:scope>canvas+div')].some(d=>d!==bar&&d.offsetParent&&getComputedStyle(d).position==='absolute'&&d.querySelector('button')&&ov(r,d.getBoundingClientRect()))};
 if(!hit())return;th.classList.add('vlUnten');if(!hit())return;th.classList.remove('vlUnten');th.classList.add('vlWeg')}
C.vlCheck=vlCheck;
let VLT=0;const vlLater=()=>{clearTimeout(VLT);VLT=setTimeout(vlCheck,60)};
addEventListener('resize',vlLater);
{const th=document.getElementById('three');if(th&&window.ResizeObserver){const ro=new ResizeObserver(vlLater);ro.observe(th);const bar=document.getElementById('d3bar');if(bar)ro.observe(bar);const v=th.querySelector('.vlabel');if(v)new MutationObserver(vlLater).observe(v,{childList:true,characterData:true,subtree:true})}}

/* ================= Start / Neuzeichnen ================= */
H.start.push(()=>{nachLaden();vlLater()});
H.refresh.push(()=>{if(C.M!==LASTM)setTimeout(nachLaden,0);vlLater()});
C.raumfenster={faces,raeumeFuellen,enclosed,flAuto,flSync,ctxFl,quickHtml,quick,nFl,vlCheck,RAUM0};
