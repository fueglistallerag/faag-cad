// mod:freeze – Plan-Freeze (Christian 16.12.2026: «Wenn ein Plan gefreezt ist, ist jede Änderung markiert, so wissen wir
// genau, was der Stand ist.»). Baut auf mod/plankopf2.js / mod/plankopf3.js (Änderungsliste M.aend, Index S.idx) und
// mod/planausgabe.js (Wolkenbild wie die Änderungswolke) auf.
//  1. «Freeze» (Ausgabe › Pläne, Blatt rechts, Rechtsklick auf ein Blatt, Befehl «freeze [Anlass]») friert den Modellstand
//     mit Index A, B, C …, Datum, Kürzel und Anlass ein (M.freezes). Alle Blätter merken sich ihren Freeze (S.frz).
//  2. Danach vergleicht das System bei jedem Speichern (einmal je Modellstand C.VER) je Bauteil-ID: neu, gelöscht, geändert
//     (Geometrie, Typ, Masse, Phase). Revisionswolke mit Index-Dreieck um jede Änderung, im Grundriss und auf den Blättern.
//  3. Liste «Änderungen seit Freeze A» im linken Seitenrand: was, wer, wann, Grund (tippen oder diktieren, auch für mehrere).
//  4. «Alter Stand grau»: Stand des Freeze grau unter dem aktuellen Grundriss.
//  5. Nächster Freeze: Index steigt, Wolken verschwinden, Gründe kommen als Zeilen in die Änderungsliste des Plankopfs.
//  6. Eingefrorene Blätter, die eine Änderung betrifft, sind in der Planliste und auf dem Blatt markiert.
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const FC='#c2007a';// Wolkenfarbe: Magenta (rot = Neu, gelb = Abbruch sind im Umbau schon belegt)
const heute=()=>new Date().toLocaleDateString('de-CH');
const jetzt=()=>{const d=new Date();return heute()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const f2=v=>(+v).toFixed(2);
const ANLASS=['Baugesuch eingereicht','Werkplan an Unternehmer','Vorprojekt an Bauherrschaft','Bauprojekt / Kostenvoranschlag'];
const kuerzel=()=>{try{return C.projektDaten(null).gezeichnet||''}catch(e){return''}};

/* ---------------------------------------------------------------- Zustand */
const FZ=()=>C.M.freezes||(C.M.freezes=[]);
const last=()=>{const L=FZ();for(let i=L.length-1;i>=0;i--)if(L[i].stand)return L[i];return null};
const meta=()=>C.M.frzMeta||(C.M.frzMeta={});
function nextIdx(i){if(!i)return'A';if(/^[A-Y]$/.test(i))return String.fromCharCode(i.charCodeAt(0)+1);if(i==='Z')return'AA';
 const a=i.split('');let k=a.length-1;while(k>=0&&a[k]==='Z'){a[k]='A';k--}if(k<0)a.unshift('A');else a[k]=String.fromCharCode(a[k].charCodeAt(0)+1);return a.join('')}
const idxNeu=()=>nextIdx(FZ().length?FZ()[FZ().length-1].i:'');
let OVL=false,INVP=false;

// stabiler Text eines Bauteils (Schlüssel sortiert, _hilfsfelder weg; Lage des Raumstempels stpl ist keine Änderung am Bau)
function sj(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return'['+v.map(sj).join(',')+']';
 return'{'+Object.keys(v).filter(k=>k[0]!=='_'&&k!=='stpl'&&v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+sj(v[k])).join(',')+'}'}
// alle Bauteile mit ID: Listen des Modells (C.KINDS, auch Varianten), Kamine, Dach
function allEls(){const M=C.M,o=new Map();
 for(const k of C.KINDS)for(const e of (M.store&&M.store[k])||M[k]||[])if(e&&e.id)o.set(e.id,{k,e});
 for(const e of M.kamine||[])if(e&&e.id)o.set(e.id,{k:'kamin',e});
 if(M.roof)o.set('DACH',{k:'roof',e:M.roof});
 return o}
function capture(){const els={};for(const [id,{k,e}] of allEls())els[id]={k,j:sj(e)};
 return{els,lv:sj(C.M.levels||[])}}

/* ---------------------------------------------------------------- Vergleich */
let CACHE={key:'',items:[]},OLD={ts:null,map:null};
function oldMap(F){if(OLD.ts!==F.ts){const m=new Map();for(const id in F.stand.els){const x=F.stand.els[id];try{m.set(id,{k:x.k,e:JSON.parse(x.j),j:x.j})}catch(e){}}OLD={ts:F.ts,map:m}}return OLD.map}
const PH=e=>e.ab?'Abbruch':e.ph==='b'?'Bestand':'Neu';
function nameOf(k,e){if(!e)return'?';
 if(k==='open'){const n=e.nr||C.on(e);return /^(Fenster|Tür|Durchbruch|Nische|Schiebetür)/.test(n)?n:(e.kind==='fenster'?'Fenster ':'Tür ')+n}
 if(k==='walls')return'Wand '+e.id+(e.type?' '+e.type:'');
 if(k==='rooms')return'Raum '+(e.name||e.id);if(k==='stairs')return'Treppe '+e.id;if(k==='kamin')return'Kamin '+e.id;if(k==='roof')return'Dach';
 if(k==='dims')return'Masskette '+e.id;if(k==='texts')return'Text «'+String(e.txt||'').slice(0,20)+'»';
 const x=C.XK.find(q=>q.k===k);return(x?x.name:k)+' '+e.id}
const GEO=['a','b','poly','p','pts','pos','c','x','y','t','r','rot','dir'];
function wasOf(k,o,n){const out=[],ks=new Set([...Object.keys(o),...Object.keys(n)].filter(q=>q[0]!=='_'));const ch=q=>sj(o[q])!==sj(n[q]);
 if(ks.has('w')&&ch('w')&&typeof n.w==='number'&&typeof o.w==='number')out.push((n.w>o.w?'breiter ':'schmaler ')+f2(o.w)+' → '+f2(n.w));
 if(ks.has('h')&&ch('h')&&typeof n.h==='number'&&typeof o.h==='number')out.push((n.h>o.h?'höher ':'niedriger ')+f2(o.h)+' → '+f2(n.h));
 if(ch('sill')&&typeof n.sill==='number')out.push('Brüstung '+f2(o.sill||0)+' → '+f2(n.sill));
 for(const [q,t] of [['rvo','oben'],['rvu','unten'],['rvl','seitlich'],['rvr','seitlich']])if(ch(q))out.push('Rahmenverbreiterung '+t+' '+f2(o[q]||0)+' → '+f2(n[q]||0));/* mod:rahmenverb */
 for(const q of ['type','tpl','typ','ft','art','mat'])if(ks.has(q)&&ch(q)&&!(q==='tpl'&&n[q]==='frei'))out.push((q==='mat'?'Material ':'Typ ')+(o[q]||'–')+' → '+(n[q]||'–'));
 if((ch('ph')||ch('ab'))&&(k==='walls'||k==='open'||k==='stairs'||k==='symb'||o.ph||n.ph))out.push('Phase '+PH(o)+' → '+PH(n));
 if(ch('name'))out.push('umbenannt «'+(o.name||'')+'» → «'+(n.name||'')+'»');
 if(k==='walls'&&(ch('a')||ch('b'))&&o.a&&o.b&&n.a&&n.b){const l0=Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1]),l1=Math.hypot(n.b[0]-n.a[0],n.b[1]-n.a[1]);
  out.push(Math.abs(l1-l0)>.005?(l1>l0?'länger ':'kürzer ')+f2(l0)+' → '+f2(l1):'verschoben')}
 else if(GEO.some(q=>ks.has(q)&&ch(q))&&!out.some(s=>/breiter|schmaler/.test(s)))out.push(k==='rooms'?'Fläche/Form geändert':'verschoben');
 if(!out.length){const rest=[...ks].filter(ch).filter(q=>!['hide','var'].includes(q));out.push(rest.length?'geändert ('+rest.slice(0,3).join(', ')+')':'geändert')}
 return out.slice(0,3).join(', ')}
// Lage eines Bauteils: [lv|null, [x0,y0,x1,y1]] in Metern; src = Map der Bauteile (für die Wand einer Öffnung)
function ptsOf(v,out,d=0){if(!v||d>4)return;if(Array.isArray(v)){if(v.length>=2&&typeof v[0]==='number'&&typeof v[1]==='number'&&v.length<=3){out.push([v[0],v[1]]);return}for(const q of v)ptsOf(q,out,d+1);return}
 if(typeof v==='object')for(const q of ['a','b','p','poly','pts','pos','c','pt','points','ring'])if(v[q])ptsOf(v[q],out,d+1)}
const twOf=w=>{try{return C.tw(w)}catch(e){return .3}};
function lageOf(k,e,src){if(!e)return null;
 if(k==='open'){const w=src.get(e.wall);if(!w||!w.e.a)return null;const W=w.e,L=Math.hypot(W.b[0]-W.a[0],W.b[1]-W.a[1])||1,u=[(W.b[0]-W.a[0])/L,(W.b[1]-W.a[1])/L],c=[W.a[0]+u[0]*e.t,W.a[1]+u[1]*e.t],h=(e.w||1)/2,m=Math.max(.35,twOf(W)/2+.25);
  const P=[[c[0]-u[0]*h,c[1]-u[1]*h],[c[0]+u[0]*h,c[1]+u[1]*h]];return[W.lv,box(P,m)]}
 if(k==='roof')return null;
 const P=[];ptsOf(e,P);if(!P.length&&typeof e.x==='number'&&typeof e.y==='number'){const b=(e.b||.4)/2,t=(e.t||e.b||.4)/2;P.push([e.x-b,e.y-t],[e.x+b,e.y+t])}
 if(!P.length)return null;return[e.lv||null,box(P,k==='walls'?twOf(e)/2+.25:.3)]}
function box(P,m){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of P){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}return[x0-m,y0-m,x1+m,y1+m]}
const touch=(a,b)=>a&&b&&a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
function diff(){const F=last();if(!F)return[];const key=C.VER+'|'+F.ts+'|'+FZ().length;if(CACHE.key===key)return CACHE.items;
 const t0=performance.now();
 const old=oldMap(F),cur=allEls(),curJ=new Map(),items=[];
 for(const [id,x] of cur)curJ.set(id,sj(x.e));
 for(const [id,x] of cur){const o=old.get(id),j=curJ.get(id);
  if(!o){const L=lageOf(x.k,x.e,cur);items.push({id,art:'neu',k:x.k,lv:L&&L[0],b:L&&L[1],was:nameOf(x.k,x.e)+' neu',h:j});continue}
  if(o.j!==j){const L=lageOf(x.k,x.e,cur),L0=lageOf(o.k,o.e,old);let b=L&&L[1];if(b&&L0&&L0[1]&&(L0[0]||null)===(L[0]||null))b=[Math.min(b[0],L0[1][0]),Math.min(b[1],L0[1][1]),Math.max(b[2],L0[1][2]),Math.max(b[3],L0[1][3])];
   items.push({id,art:'geaendert',k:x.k,lv:L?L[0]:L0&&L0[0],b:b||(L0&&L0[1]),was:nameOf(o.k,o.e)+' '+wasOf(x.k,o.e,x.e),h:j})}}
 for(const [id,o] of old)if(!cur.has(id)){const L=lageOf(o.k,o.e,old);items.push({id,art:'weg',k:o.k,lv:L&&L[0],b:L&&L[1],was:nameOf(o.k,o.e)+' gelöscht',h:'weg'})}
 if(sj(C.M.levels||[])!==F.stand.lv)items.push({id:'LV',art:'geaendert',k:'levels',lv:null,b:null,was:'Geschosse (Höhen/Koten) geändert',h:sj(C.M.levels||[])});
 // mod:pruef7 Raum nur umbenannt/anders beschriftet (Umriss gleich): Wolke nur um den Raumstempel, nicht um den ganzen Raum
 for(const q of items){if(q.k!=='rooms'||q.art!=='geaendert')continue;const o=old.get(q.id),n=cur.get(q.id);if(!o||!n||sj(o.e.poly)!==sj(n.e.poly)||!n.e.poly)continue;
  let c=null;try{c=n.e.lp&&C.inPoly(n.e.lp,n.e.poly)?n.e.lp:C.labelPt(n.e.poly)}catch(e){}if(c){q.st=1;q.b=[c[0]-.3,c[1]-.3,c[0]+.3,c[1]+.3]}}
 // Folgen zusammenfassen: Öffnungen einer gelöschten Wand, Räume, die sich nur wegen einer Wand mitbewegen
 const byId=new Map(items.map(q=>[q.id,q]));
 for(const q of items.slice()){if(q.art==='weg'&&q.k==='open'){const o=old.get(q.id),w=o&&byId.get(o.e.wall);if(w&&w.art==='weg'){(w.sub=w.sub||[]).push(q.id);q.drop=1}}
  if(q.art==='geaendert'&&q.k==='rooms'){const o=old.get(q.id),n=cur.get(q.id);const only=o&&n&&Object.keys({...o.e,...n.e}).every(f=>f==='poly'||sj(o.e[f])===sj(n.e[f]));
   const w=only&&items.find(z=>z!==q&&!z.drop&&z.k==='walls'&&(z.lv===q.lv)&&touch(z.b,q.b));if(w){(w.sub=w.sub||[]).push(q.id);q.drop=1}}}
 const out=items.filter(q=>!q.drop);
 for(const q of out)if(q.sub)q.was+=' (mit '+q.sub.map(id=>{const z=byId.get(id),o=old.get(id),n=cur.get(id);return z.k==='rooms'?nameOf('rooms',(n||o).e):nameOf(o?o.k:n.k,(o||n).e)}).join(', ')+')';
 // wer/wann: beim ersten Erkennen bzw. bei jeder weiteren Änderung desselben Bauteils
 const Mt=meta(),seen=new Set();
 for(const q of out){seen.add(q.id);const m=Mt[q.id];if(!m||m.h!==q.h)Mt[q.id]={h:q.h,k:kuerzel(),d:jetzt(),g:m?m.g||'':''};q.wer=Mt[q.id].k;q.wann=Mt[q.id].d;q.g=Mt[q.id].g||''}
 for(const id of Object.keys(Mt))if(!seen.has(id))delete Mt[id];
 CACHE={key,items:out,ms:performance.now()-t0};return out}

/* ---------------------------------------------------------------- betroffene Blätter */
function betroffen(){const it=diff();if(!it.length)return[];const lvs=new Set(it.map(q=>q.lv)),alle=lvs.has(null)||it.some(q=>q.k==='roof'||q.k==='levels');
 return C.sheets().filter(S=>S.frz&&S.vps.some(vp=>{const [k,a]=vp.v.split(':');return k==='l'?alle||lvs.has(a):true}))}
const shName=S=>'Plan '+S.nr+' '+S.name;

/* ---------------------------------------------------------------- Zeichnen */
function cloudPath(x0,y0,x1,y1,st){const xa=Math.min(x0,x1),xb=Math.max(x0,x1),ya=Math.min(y0,y1),yb=Math.max(y0,y1);
 const P=[[xa,ya],[xb,ya],[xb,yb],[xa,yb]];let d=`M${xa.toFixed(2)} ${ya.toFixed(2)}`;
 for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/st)),c=L/n,r=(c*.6).toFixed(2);
  for(let j=1;j<=n;j++)d+=`A${r} ${r} 0 0 1 ${(a[0]+(b[0]-a[0])*j/n).toFixed(2)} ${(a[1]+(b[1]-a[1])*j/n).toFixed(2)}`}
 return d+'Z'}
function wolke(q,idx){const k=C.ppmm(),bb=q.b.slice(),mn=.9;for(const i of [0,1]){const d=mn-(bb[i+2]-bb[i]);if(d>0){bb[i]-=d/2;bb[i+2]+=d/2}}// schmale Bauteile: Wolke mind. 0.90 m
 const A=C.W2S([bb[0],bb[3]]),B=C.W2S([bb[2],bb[1]]);return wolkeR(q.id,q.art,idx,Math.min(A[0],B[0]),Math.min(A[1],B[1]),Math.max(A[0],B[0]),Math.max(A[1],B[1]),q.st)}
function wolkeR(id,art,idx,x0,y0,x1,y1,nurSt){const k=C.ppmm();// mod:pruef7 Wolke aus einem Bildschirm-Rechteck
 const st=Math.max(3,Math.min(4.5*k,Math.min(x1-x0,y1-y0)/2.5)),sw=Math.max(.8,.35*k),s=Math.max(5,2.6*k),tx=x1+s*.5,ty=y0-s*.3;
 return`<g data-freeze-wolke="${esc(id)}" data-frz-art="${art}" data-frz-idx="${esc(idx)}"${nurSt?' data-frz-st="1"':''} data-frz-r="${[x0,y0,x1,y1].map(v=>v.toFixed(1)).join(',')}" pointer-events="none"><path d="${cloudPath(x0,y0,x1,y1,st)}" fill="none" stroke="${FC}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round"/>`+
  `<path d="M${tx.toFixed(1)} ${(ty-s).toFixed(1)}L${(tx+s).toFixed(1)} ${(ty+s*.75).toFixed(1)}L${(tx-s).toFixed(1)} ${(ty+s*.75).toFixed(1)}Z" fill="#fff" stroke="${FC}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round"/>`+
  `<text x="${tx.toFixed(1)}" y="${(ty+s*.55).toFixed(1)}" text-anchor="middle" font-size="${(s*.95).toFixed(1)}" font-family="${C.FONT}" font-weight="700" fill="${FC}">${esc(idx)}</text></g>`}
// alter Stand eines Bauteils als graue Fläche (Wände als Band, sonst Umriss)
function altSvg(k,e,src,col,op){if(k==='walls'&&e.a&&e.b){const L=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])||1,n=[-(e.b[1]-e.a[1])/L,(e.b[0]-e.a[0])/L],t=twOf(e)/2;
  const P=[[e.a[0]+n[0]*t,e.a[1]+n[1]*t],[e.b[0]+n[0]*t,e.b[1]+n[1]*t],[e.b[0]-n[0]*t,e.b[1]-n[1]*t],[e.a[0]-n[0]*t,e.a[1]-n[1]*t]];
  return`<polygon points="${C.PL(P)}" fill="${col}" fill-opacity="${op}" stroke="${col}" stroke-width="1"/>`}
 if(k==='rooms'&&e.poly)return`<polygon points="${C.PL(e.poly)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="5 3"/>`;
 if(k==='open'){const L=lageOf(k,e,src);if(!L)return'';const w=src.get(e.wall).e,Lw=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1,u=[(w.b[0]-w.a[0])/Lw,(w.b[1]-w.a[1])/Lw],c=[w.a[0]+u[0]*e.t,w.a[1]+u[1]*e.t],h=(e.w||1)/2;
  const A=C.W2S([c[0]-u[0]*h,c[1]-u[1]*h]),B=C.W2S([c[0]+u[0]*h,c[1]+u[1]*h]);return`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#6b7480" stroke-width="3"/>`}
 const L=lageOf(k,e,src);if(!L)return'';const A=C.W2S([L[1][0],L[1][3]]),B=C.W2S([L[1][2],L[1][1]]);
 return`<rect x="${A[0].toFixed(1)}" y="${A[1].toFixed(1)}" width="${(B[0]-A[0]).toFixed(1)}" height="${(B[1]-A[1]).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="4 3"/>`}
// Overlay: ganzer alter Stand grau unter dem neuen (nur am Bildschirm)
H.planUnder.push(lv=>{if(!OVL||INVP||C.viewMode!=='plan')return'';const F=last();if(!F)return'';const old=oldMap(F);let o='';
 for(const [,x] of old){if(x.k!=='walls'&&x.k!=='rooms'&&x.k!=='open'&&x.k!=='stairs')continue;const lvx=x.k==='open'?(old.get(x.e.wall)||{e:{}}).e.lv:x.e.lv;if(lvx!==lv)continue;o+=altSvg(x.k,x.e,old,'#8c96a3',.45)}
 return`<g data-freeze-alt="${esc(F.i)}" pointer-events="none">${o}</g>`});
H.planDraw.push(lv=>{const F=last();if(!F)return'';const it=diff();if(!it.length)return'';const idx=idxNeu(),old=oldMap(F);let o='';
 for(const q of it){if(!q.b||(q.lv&&q.lv!==lv))continue;if(q.art==='weg'&&!INVP){const x=old.get(q.id);if(x)o+=`<g pointer-events="none" opacity=".7">${altSvg(x.k,x.e,old,'#9aa3ad',.25)}</g>`}o+=wolke(q,idx)}
 return o});
// mod:pruef7 Wolke um die ganze Änderung (Christian 21.12.2026 «es zeigt vieles nicht in der Wolke an»: geänderter Text lag ausserhalb).
// Nach dem Zeichnen (auch auf dem Blatt) wird gemessen, was zum Bauteil gezeichnet ist: alle Elemente mit seiner data-id und seine
// Beschriftungen (data-tx «k:id:…», beim Raumstempel der ganze Stempel). Ragt etwas aus der Wolke, wird sie darum herum neu gezogen.
function umfang(sv,id,I,st){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=el=>{if(!el||el.closest('[data-freeze-wolke],.hint'))return;let b,m;try{b=el.getBBox();m=el.getScreenCTM()}catch(e){return}if(!b||!m||(!b.width&&!b.height))return;const T=I.multiply(m);
  for(const [x,y] of [[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]]){const X=T.a*x+T.c*y+T.e,Y=T.b*x+T.d*y+T.f;x0=Math.min(x0,X);y0=Math.min(y0,Y);x1=Math.max(x1,X);y1=Math.max(y1,Y)}};
 const q=CSS.escape(id);if(!st)sv.querySelectorAll(`[data-id="${q}"]`).forEach(add);
 sv.querySelectorAll(`[data-tx*=":${q}:"]`).forEach(el=>{if(el.dataset.tx.split(':')[1]!==id)return;const g=el.parentNode;add(g&&g!==sv&&g.tagName==='g'&&!g.dataset.id&&!g.querySelector('[data-id]')&&g.querySelectorAll('[data-tx]').length<=12?g:el)});
 return x1>x0?[x0,y0,x1,y1]:null}
H.planPost=H.planPost||[];H.start.push(()=>H.planPost.push(()=>{const sv=C.svg,gs=sv&&sv.querySelectorAll('[data-freeze-wolke]');if(!gs||!gs.length)return;let M0=null;try{M0=sv.getScreenCTM()}catch(e){}if(!M0)return;const I=M0.inverse(),pad=Math.max(4,1.6*C.ppmm());
 for(const g of gs){const id=g.dataset.freezeWolke,r=(g.dataset.frzR||'').split(',').map(Number);if(!id||r.length!==4)continue;const st=g.dataset.frzSt==='1',u=umfang(sv,id,I,st);if(!u)continue;
  const n=[Math.min(r[0],u[0]-pad),Math.min(r[1],u[1]-pad),Math.max(r[2],u[2]+pad),Math.max(r[3],u[3]+pad)];if(n.every((v,i)=>Math.abs(v-r[i])<.5))continue;
  g.outerHTML=wolkeR(id,g.dataset.frzArt,g.dataset.frzIdx||idxNeu(),n[0],n[1],n[2],n[3],st)}}));// nach den Raumstempeln (mod/ug6.js), die Wolke liegt um ihre endgültige Lage
// Blätter: Wolken kommen über planDraw mit; Overlay und Bildschirm-Hinweise nicht
{const VX=C.VX,i0=VX.vpIn,o0=VX.vpOut;VX.vpIn=vp=>{INVP=true;if(i0)i0(vp)};VX.vpOut=()=>{if(o0)o0();INVP=false}}
H.paper.push((S,exp,W)=>{if(exp||!S.frz)return'';const b=betroffen().includes(S);if(!b)return'';const n=diff().length;
 return`<g data-frz-hinweis="${esc(S.id)}" pointer-events="none"><rect x="24" y="13" width="${Math.min(W-60,120)}" height="9" rx="1.5" fill="#fff0f8" stroke="${FC}" stroke-width=".35"/><text x="27" y="19.2" font-size="3.6" font-family="${C.FONT}" fill="${FC}" font-weight="700">Seit Freeze ${esc(S.frz)} geändert: ${n} Änderung${n===1?'':'en'} (nur Bildschirm)</text></g>`});

/* ---------------------------------------------------------------- Freeze anlegen */
function freeze(anlass){const M=C.M,i=idxNeu(),d=heute(),k=kuerzel(),prev=last();anlass=String(anlass||'').trim()||'Plan-Freeze';
 const it=prev?diff():[];M.aend=M.aend||[];const shB=betroffen().map(S=>S.id);const sh=shB.length?shB:undefined;
 if(prev){const G=new Map();for(const q of it){const g=String(q.g||'').trim();if(!g)continue;if(!G.has(g))G.set(g,[]);G.get(g).push(q)}
  for(const [g,L] of G)M.aend.push({i,d,k,t:g+': '+[...new Set(L.map(q=>q.was.replace(/ \(mit .*\)$/,'')))].join('; '),sh,frz:i});
  const ohne=it.filter(q=>!String(q.g||'').trim()).length;
  if(!G.size)M.aend.push({i,d,k,t:anlass+(it.length?' ('+it.length+' Änderung'+(it.length===1?'':'en')+')':''),sh,frz:i});
  else if(ohne)M.aend.push({i,d,k,t:'weitere Anpassungen ('+ohne+')',sh,frz:i})}
 else M.aend.push({i,d,k,t:anlass,frz:i});
 FZ().push({i,d,k,anlass,ts:Date.now(),n:it.length,stand:capture()});
 FZ().slice(0,-3).forEach(F=>{delete F.stand});// Speicher schonen: Modellstand der letzten drei Freezes
 for(const S of C.sheets()){S.frz=i;S.idx=i;S.adat=d;if(S.pk){S.pk.index=true;S.pk.aend=true}}
 try{C.pkGet().index=i}catch(e){}
 C.M.frzMeta={};CACHE={key:'',items:[]};C.commit();if(C.viewMode==='layout')C.renderProps();panel(true);
 return'Freeze '+i+' am '+d+(k?' ('+k+')':'')+': «'+anlass+'». '+(prev?it.length+' Änderung'+(it.length===1?'':'en')+' seit Freeze '+prev.i+' in die Änderungsliste übernommen; ':'')+
  'ab jetzt wird jede Änderung mit einer Wolke «'+nextIdx(i)+'» markiert.'+(C.sheets().length?'':' Noch kein Planblatt: der Freeze gilt fürs Modell.')}

/* ---------------------------------------------------------------- Dialog */
function dlg(){let d=$('#frzDlg');if(!d){d=document.createElement('div');d.id='frzDlg';document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d)return zu();const v=e.target.closest('[data-frzv]');if(v){$('#frzAnlass').value=v.dataset.frzv;$('#frzAnlass').focus();return}
   const b=e.target.closest('[data-frzd]');if(!b)return;if(b.dataset.frzd==='ok'){const a=$('#frzAnlass').value;zu();C.say(freeze(a))}else zu()});
  d.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();const a=$('#frzAnlass').value;zu();C.say(freeze(a))}if(e.key==='Escape')zu()})}
 const i=idxNeu(),p=last(),n=p?diff().length:0,mitG=p?diff().filter(q=>q.g).length:0;
 d.innerHTML=`<div class="frzbox"><b style="font-size:15px">Plan-Freeze ${esc(i)}</b><p class="sub">Friert den ganzen Projektstand ein (alle Blätter). Danach markiert BAUZENTRO jede Änderung selbst mit einer Wolke und dem Index «${esc(nextIdx(i))}».`+
  (p?` Seit Freeze ${esc(p.i)}: ${n} Änderung${n===1?'':'en'}${n?`, ${mitG} mit Grund – sie kommen in die Änderungsliste des Plankopfs`:''}.`:'')+`</p>`+
  `<label class="sub">Anlass</label><input id="frzAnlass" placeholder="z. B. Baugesuch eingereicht" autocomplete="off"><div class="frzv">${ANLASS.map(a=>`<button class="ib" data-frzv="${esc(a)}">${esc(a)}</button>`).join('')}</div>`+
  `<p class="sub">Index <b>${esc(i)}</b> · ${esc(heute())} · Kürzel <b>${esc(kuerzel()||'–')}</b></p><div class="btns"><button class="ib pri" data-frzd="ok">Einfrieren</button><button class="ib" data-frzd="x">Abbrechen</button></div></div>`;
 d.style.display='flex';$('#frzAnlass').focus()}
function zu(){const d=$('#frzDlg');if(d)d.style.display='none'}

/* ---------------------------------------------------------------- Liste im Seitenrand */
let PKEY='',OFFEN=true;const CHK=new Set();
function panel(force){const pb=$('#pb');if(!pb)return;let bx=$('#frzBox');const F=last();
 if(!F){if(bx)bx.remove();PKEY='';return}
 const tree=$('#pbtree');if(!bx){bx=document.createElement('div');bx.id='frzBox';wire(bx)}if(bx.parentNode!==pb||bx.nextSibling!==tree)pb.insertBefore(bx,tree);
 const it=diff(),bt=betroffen(),nx=idxNeu();
 const html=`<div class="frzhd" data-frz="auf"><span>${OFFEN?'▾':'▸'}</span> Änderungen seit Freeze ${esc(F.i)} <b data-frzn="${it.length}">${it.length}</b></div>`+(OFFEN?
  `<div class="frzin"><p class="sub">Freeze ${esc(F.i)} · ${esc(F.d)} · ${esc(F.k||'–')} · ${esc(F.anlass)}</p>`+
  (bt.length?`<p class="frzwarn" data-frz-betr="${bt.length}">⚠ ${bt.map(S=>esc(shName(S))+' betroffen').join('<br>⚠ ')}</p>`:'')+
  `<div class="btns"><button class="ib${OVL?' on':''}" data-frz="ovl" title="Stand von Freeze ${esc(F.i)} grau unter den aktuellen Grundriss legen">Alter Stand grau</button><button class="ib" data-frz="neu" title="Nächsten Freeze anlegen">Freeze ${esc(nx)} …</button></div>`+
  (it.length?`<div class="frzg"><input id="frzGrund" placeholder="Grund für ${CHK.size?'gewählte':'alle ohne Grund'} …" title="Grund eintippen und «Setzen»: gilt für die angekreuzten Änderungen, sonst für alle ohne Grund"><button class="ib" data-frz="mic" title="Grund diktieren">🎤</button><button class="ib" data-frz="grund">Grund setzen</button></div>`+
   `<div class="frzl">${it.map(q=>`<div class="frzit" data-frzid="${esc(q.id)}"><input type="checkbox" data-frzc="${esc(q.id)}" ${CHK.has(q.id)?'checked':''} title="für «Grund setzen» wählen"><div><a data-frzgo="${esc(q.id)}" title="hinzoomen">${esc(q.was)}</a><small>${esc(q.wer||'–')} · ${esc(q.wann||'')}</small><input data-frzg="${esc(q.id)}" value="${esc(q.g||'')}" placeholder="Grund …"></div></div>`).join('')}</div>`
   :'<p class="sub">Keine Änderung seit dem Freeze. Ändern, was nötig ist: jede Änderung wird hier und im Plan mit einer Wolke vermerkt.</p>')+'</div>':'');
 if(!force&&html===PKEY)return;if(!force&&bx.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'){setTimeout(()=>panel(),400);return}
 PKEY=html;bx.innerHTML=html}
function setGrund(ids,g){const Mt=meta();let n=0;for(const id of ids)if(Mt[id]){Mt[id].g=g;n++}CACHE.key='';C.commit();panel(true);return n}
function grundCmd(g){const it=diff();const ids=CHK.size?[...CHK].filter(id=>it.some(q=>q.id===id)):it.filter(q=>!q.g).map(q=>q.id);if(!ids.length)return'Keine Änderung ohne Grund.';
 const n=setGrund(ids,g);CHK.clear();panel(true);return'Grund «'+g+'» bei '+n+' Änderung'+(n===1?'':'en')+' eingetragen.'}
function zoom(id){const q=diff().find(x=>x.id===id);if(!q)return;if(C.viewMode!=='plan')C.setView('plan');if(q.lv&&q.lv!==C.M.cur)C.setLevel(q.lv);
 if(q.b){const pv=C.pv,R=C.svg.getBoundingClientRect(),w=q.b[2]-q.b[0],h=q.b[3]-q.b[1];pv.cx=(q.b[0]+q.b[2])/2;pv.cy=(q.b[1]+q.b[3])/2;
  const s=Math.min(R.width/(w*3),R.height/(h*3));if(isFinite(s))pv.s=Math.max(25,Math.min(220,s))}
 if(C.findAny(id)&&q.art!=='weg')C.select(id);else C.renderPlan();C.say(q.was+' · '+(q.wer||'–')+' · '+(q.wann||''))}
function mic(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R){C.say('Diktieren geht in diesem Browser nicht – Grund bitte tippen.');return}
 try{const r=new R();r.lang='de-CH';r.interimResults=false;r.onresult=e=>{const t=e.results[0][0].transcript;const inp=$('#frzGrund');if(inp)inp.value=t;C.say(grundCmd(t))};r.onerror=()=>C.say('Diktieren abgebrochen – Grund bitte tippen.');r.start();C.say('Sprich den Grund …')}catch(e){C.say('Diktieren nicht möglich – Grund bitte tippen.')}}
function wire(bx){
 bx.addEventListener('click',e=>{const go=e.target.closest('[data-frzgo]');if(go){zoom(go.dataset.frzgo);return}
  const b=e.target.closest('[data-frz]');if(!b)return;const a=b.dataset.frz;
  if(a==='auf'){OFFEN=!OFFEN;panel(true)}else if(a==='ovl')toggleOvl();else if(a==='neu')dlg();else if(a==='mic')mic();
  else if(a==='grund'){const g=$('#frzGrund').value.trim();if(!g){C.say('Grund eintippen (oder 🎤 diktieren), dann «Setzen».');return}C.say(grundCmd(g))}});
 bx.addEventListener('change',e=>{const t=e.target;if(t.dataset.frzc){t.checked?CHK.add(t.dataset.frzc):CHK.delete(t.dataset.frzc);const g=$('#frzGrund');if(g)g.placeholder='Grund für '+(CHK.size?'gewählte':'alle ohne Grund')+' …';return}
  if(t.dataset.frzg!==undefined&&t.dataset.frzg){setGrund([t.dataset.frzg],t.value.trim())}});
 bx.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.id==='frzGrund'){e.preventDefault();const g=e.target.value.trim();if(g)C.say(grundCmd(g))}if(e.key==='Enter'&&e.target.dataset.frzg){e.target.blur()}})}
function toggleOvl(on){OVL=on==null?!OVL:!!on;if(OVL&&C.viewMode!=='plan')C.setView('plan');C.renderPlan();panel(true);C.RB&&C.RB.render&&C.RB.render();
 const F=last();return OVL?'Stand von Freeze '+F.i+' liegt grau unter dem aktuellen Grundriss.':'Alter Stand ausgeblendet.'}

/* ---------------------------------------------------------------- Planliste markieren, Rechtsklick */
function markPB(){const bt=new Set(betroffen().map(S=>S.id));
 for(const S of C.sheets()){const li=document.querySelector(`#pbtree [data-pb="p:${CSS.escape(S.id)}"]`);if(!li)continue;const on=bt.has(S.id);li.classList.toggle('frzbetr',on);
  let m=li.querySelector('.frzmk');if(on&&!m){m=document.createElement('span');m.className='frzmk';m.textContent=' ⚠';li.appendChild(m)}else if(!on&&m)m.remove();
  if(on)li.title=shName(S)+' betroffen: seit Freeze '+S.frz+' geändert';else if(S.frz&&!/Freeze/.test(li.title))li.title+=' · Freeze '+S.frz}}
new MutationObserver(()=>{try{markPB()}catch(e){}}).observe($('#pbtree'),{childList:true});
$('#pbtree').addEventListener('contextmenu',e=>{const it=e.target.closest('[data-pb]');if(!it||!/^p:/.test(it.dataset.pb))return;
 setTimeout(()=>{const m=$('#rbctx');if(!m||!m.classList.contains('on')||m.querySelector('[data-frzctx]'))return;m.insertAdjacentHTML('beforeend',`<hr><button data-frzctx="1">Freeze ${esc(idxNeu())} …</button>`)},0)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#rbctx [data-frzctx]');if(!b)return;e.stopPropagation();$('#rbctx').classList.remove('on');dlg()},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#props [data-frz="neu"]');if(b)dlg()});

/* ---------------------------------------------------------------- Haken */
H.sheetProps.push(S=>{const F=last(),b=F&&betroffen().includes(S);
 return`<div class="frz-sp" style="margin-top:12px;border-top:1px solid #ddd;padding-top:8px"><p class="sub"><b>Plan-Freeze</b> · ${S.frz?'eingefroren mit Freeze <b>'+esc(S.frz)+'</b>'+(F?' ('+esc(F.d)+', '+esc(F.anlass)+')':''):'noch nicht eingefroren'}</p>`+
  (b?`<p class="sub" style="color:${FC}" data-frz-spbetr="1">⚠ Betroffen: ${diff().length} Änderung(en) seit Freeze ${esc(S.frz)}, im Plan mit Wolke «${esc(idxNeu())}» markiert.</p>`:'')+
  `<div class="btns"><button class="ib" data-frz="neu">Freeze ${esc(idxNeu())} …</button></div></div>`});
H.refresh.push(()=>{try{panel()}catch(e){console.warn(e)}try{markPB()}catch(e){}});
H.start.push(()=>{CACHE={key:'',items:[]};OLD={ts:null,map:null};panel(true)});
H.checks.push(()=>{const F=last();if(!F)return[];const n=diff().length;return n?[['i','Seit Freeze '+F.i+': '+n+' Änderung'+(n===1?'':'en')+' (Wolke «'+idxNeu()+'»)'+(betroffen().length?', betroffen: '+betroffen().map(S=>'Plan '+S.nr).join(', '):''),null]]:[]});
H.commands.push((s,orig)=>{let m=s.match(/^(?:plan[- ]?)?freeze(?:\s+(.+))?$/);
 if(m){if(m[1]){const a=orig.trim().replace(/^(?:plan[- ]?)?freeze\s+/i,'');return freeze(a)}dlg();return'Plan-Freeze '+idxNeu()+': Anlass wählen oder eintippen, dann «Einfrieren».'}
 if(/^(?:zeig(?:e)?\s+)?änderungen seit (?:dem )?freeze(?:\s+\w+)?$|^alter stand$/.test(s)){if(!last())return'Noch kein Freeze: zuerst «freeze».';OFFEN=true;return toggleOvl(true)+' Liste links: «Änderungen seit Freeze».'}
 if(/^alter stand aus$/.test(s)){if(!last())return'Noch kein Freeze.';return toggleOvl(false)}
 m=orig.trim().match(/^grund\s+(.+)$/i);if(m&&last())return grundCmd(m[1].trim())});
const IC='<path d="M12 2v20M3 7l18 10M21 7L3 17"/><path d="M9 3.5l3 2 3-2M9 20.5l3-2 3 2"/>';
C.RB&&C.RB.extra.push(()=>[{tab:'Ausgabe',group:'Pläne',icon:IC,label:'Freeze',title:'Plan-Freeze: Projektstand mit Index einfrieren, danach jede Änderung mit Wolke markieren',run:dlg},
 ...(last()?[{tab:'Ausgabe',group:'Pläne',icon:'<rect x="3" y="5" width="12" height="10" fill="#bbb" stroke="none"/><rect x="9" y="9" width="12" height="10"/>',label:'Alter Stand',title:'Änderungen seit Freeze: alten Stand grau unterlegen',run:()=>C.say(toggleOvl()),on:()=>OVL}]:[])]);
document.head.insertAdjacentHTML('beforeend',`<style>
#frzDlg{position:fixed;inset:0;background:rgba(20,30,40,.35);display:none;align-items:center;justify-content:center;z-index:2200}
#frzDlg .frzbox{background:#fff;border-radius:12px;padding:16px 18px;width:min(440px,94vw);box-shadow:0 12px 36px rgba(0,0,0,.25);font-size:13px}
#frzDlg input{width:100%;box-sizing:border-box;padding:6px 8px;margin:4px 0 6px;font-size:14px}.frzv{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}.frzv .ib{font-size:11.5px}
#frzBox{margin:0 0 8px;border:1px solid #f0c4dc;border-radius:8px;background:#fff8fc;padding:6px 7px;font-size:12px}#frzBox .frzhd{font-weight:600;cursor:pointer;color:${FC};user-select:none}
#frzBox .frzhd b{display:inline-block;min-width:16px;padding:0 4px;border-radius:8px;background:${FC};color:#fff;text-align:center;font-size:11px}
#frzBox .frzwarn{color:${FC};margin:4px 0;font-size:11.5px;line-height:1.35}#frzBox .btns{flex-wrap:wrap}#frzBox .ib.on{background:#fde6f2;border-color:${FC};color:${FC}}
#frzBox .frzg{display:flex;flex-wrap:wrap;gap:3px;margin:6px 0 4px}#frzBox .frzg input{flex:1 1 100%;min-width:0;box-sizing:border-box}#frzBox .frzg .ib{flex:1}
#frzBox .frzit{display:flex;gap:5px;align-items:flex-start;padding:4px 0;border-bottom:1px solid #eee}#frzBox .frzit>input{width:auto;flex:none;margin-top:2px}
#frzBox .frzit>div{flex:1;min-width:0}#frzBox .frzit a{cursor:pointer;color:#123;display:block;line-height:1.3}#frzBox .frzit a:hover{color:${FC};text-decoration:underline}
#frzBox .frzit small{display:block;color:#778;font-size:10.5px}#frzBox .frzit input[data-frzg]{width:100%;box-sizing:border-box;font-size:11.5px;padding:2px 4px;margin-top:2px}
#pbtree li.frzbetr:not(.on){color:${FC}}#pbtree .frzmk{color:${FC};font-weight:700}
</style>`);
C.freeze={freeze,diff,betroffen,nextIdx,toggleOvl,dlg,grund:grundCmd,get OVL(){return OVL},get last(){return last()},get ms(){return CACHE.ms}};
