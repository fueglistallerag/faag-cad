// mod:aussenmass – Masse antippen treibt die Wand (Christian 21.12.2026):
//  1. Masszahlen der automatischen Massketten (Gesamtmass aussen, Teilmasse) mit einfachem Klick antippen und eintippen:
//     die Wand (bzw. die Öffnung) am beweglichen Ende verschiebt sich, angeschlossene Wände wandern mit (Ecken bleiben zu),
//     Öffnungen behalten ihren Abstand zur festen Seite, Räume werden nachgeführt.
//  2. Angewählte Aussenwand: blaues Zusatzmass «aussen» (Rohbau aussen). Im Eingabefeld der Wandlänge wechselt
//     Tab/Leertaste innen ↔ aussen (nie Achse, Christian 26.12.2026); eingetipptes Aussenmass setzt die Wand so, dass aussen genau das Mass entsteht.
//  3. Anzeige mit hochgestelltem halben cm (C.fmPlan, gleiche Zahl wie die Vermassung), Eingabe tolerant (C.lenEin, m/cm nach Büroeinstellung).
//  4. Feste Seite für alle eintippbaren Masse (Wandlänge, Hilfsmasse, Massketten, Raummasse): das Ende näher beim Klick
//     bewegt sich, das andere bleibt fest (Pin-Symbol). Pin antippen oder Taste F wechselt die feste Seite, Vorschau sofort.
//     Klick in die Mitte der Masszahl: oben/rechts bewegt sich (Hilfsmass: das angewählte Bauteil).
const C=window.CAD,H=C.HOOKS;
H.planPost=H.planPost||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */,fm=v=>C.fmPlan?C.fmPlan(v):C.fm(v)/* gleiche Zahl wie die Vermassung */,esc=s=>C.esc(String(s??''));
const BLAU='#0a84ff',NS='http://www.w3.org/2000/svg';
const inPlan=()=>C.viewMode==='plan'&&!C.blattLayout;
const kxMode=()=>!!(C.kontext&&C.kontext.MODE);// Bogen/Verschieben/Drehen von mod:kontext läuft
const info=w=>C.infC.get(w.id)||C.info(w);
const wallsLv=lv=>C.M.walls.filter(w=>w.lv===(lv||C.M.cur));
const isAW=w=>/^AW/.test(w.type||'')||!!(C.WT[w.type]&&(C.WT[w.type].aw||(C.WT[w.type].layers||[]).some(l=>l[0]==='daemm')));
const parse=s=>{if(C.lenEin)return C.lenEin(s);let v=parseFloat(String(s).replace(',','.'));if(isNaN(v))return null;return v>=20?v/100:v};

/* ================= Wandflächen ================= */
// Fläche einer Wand (side +1: Seite I.d[0], -1: Seite I.d[n]) bis zu den Flächen der anstossenden Wände (Rohbau, ohne Putz):
// läuft die anstossende Wand auf diese Seite weiter, endet die Fläche an deren naher Fläche, sonst an der fernen (Aussenecke)
function faceSeg(w,side){const I=info(w),n=I.ly.length,d=side>0?I.d[0]:I.d[n],sg=Math.sign(d)||side;const S=[0,I.L];
 for(const [e,k] of [[0,'a'],[1,'b']]){const at=wallAtEnd(w,k);if(!at)continue;const O=at.O,on=O.ly.length,P=C.pt(I,0,d);
  const den=cr(I.u,O.u);if(Math.abs(den)<1e-6)continue;
  const ss=[O.d[0],O.d[on]].map(od=>{const Q=add(O.a,mul(O.n,od));return cr(sub(Q,P),O.u)/den});
  const offs=[at.o.a,at.o.b].map(q=>dot(sub(q,I.a),I.n)),ext=sg>0?Math.max(...offs)>I.T/2+0.01:Math.min(...offs)<-I.T/2-0.01;
  const inward=e===0?Math.max(...ss):Math.min(...ss),outward=e===0?Math.min(...ss):Math.max(...ss);S[e]=ext?inward:outward}
 return{a:C.pt(I,S[0],d),b:C.pt(I,S[1],d),d,s0:S[0],s1:S[1],L:Math.abs(S[1]-S[0])}}
// Aussenseite einer Wand: +1/-1 oder 0 (unbekannt)
function outSide(w){const I=info(w),R=C.M.rooms.filter(r=>r.lv===w.lv);
 const has=sg=>[.5,.25,.75].some(f=>{const q=C.pt(I,I.L*f,sg*(I.T/2+.25));return R.some(r=>C.inPoly(q,r.poly))});
 const p=has(1),m=has(-1);if(p&&!m)return -1;if(m&&!p)return 1;
 if(isAW(w)){let s=0;I.ly.forEach((l,i)=>{if(l[0]==='daemm')s+=(I.d[i]+I.d[i+1])/2*l[1]});if(s)return Math.sign(s)}
 return 0}
const MODES=['achse','innen','aussen'],MN={achse:'Achse',innen:'innen',aussen:'aussen'};
// Strecke der Wandlänge je Bezug: {a,b} in Weltkoordinaten (a = Seite von w.a)
function wlSeg(w,mode){const I=info(w);if(mode==='achse')return{a:I.a,b:I.b};
 let os=outSide(w);if(!os){const f1=faceSeg(w,1),f2=faceSeg(w,-1);os=f1.L>=f2.L?1:-1}// unbekannt: längere Fläche = aussen
 const f=faceSeg(w,mode==='aussen'?os:-os);return{a:f.a,b:f.b}}
const wlVal=(w,mode)=>{const s=wlSeg(w,mode);return dist(s.a,s.b)};
/* Blaues Wandmass und Eigenschaften: immer die Wandkante, nie die Achse (Christian 26.12.2026: «Wieso wird auf die Achse vermasst? Es soll
   immer die Wandkante sein.»). Sind beide Seiten gleich lang, gibt es nur ein Mass, sonst wechselt Tab innen ↔ aussen. */
const zweiMasse=w=>Math.abs(wlVal(w,'innen')-wlVal(w,'aussen'))>.0005;
// Strecke der inneren Wandkante, auf die Mitte der Wand gelegt (dort wird sie gezeichnet)
function kante(w){const I=info(w),s=wlSeg(w,'innen'),q=p=>C.pt(I,dot(sub(p,I.a),I.u),0);return[q(s.a),q(s.b)]}

/* ================= Wand am Masspunkt ================= */
// Wand, auf deren Fläche/Achse der Punkt q liegt (quer zur Messrichtung u)
function wallAtPt(q,u,lv,skip){let best=null;for(const w of wallsLv(lv)){if(skip&&skip===w)continue;const I=info(w);if(Math.abs(dot(I.u,u))>0.75)continue;const rel=sub(q,I.a),al=dot(rel,I.u),off=dot(rel,I.n);
  if(Math.abs(off)>I.T/2+0.006)continue;const out=al<0?-al:al>I.L?al-I.L:0;if(out>6)continue;const sc=out+Math.abs(off)*.1+(Math.abs(dot(I.u,u))>.2?1:0);if(!best||sc<best.sc)best={w,I,sc}}return best}
// Öffnungskante am Punkt q (Wand parallel zu u, nächste Wand quer zur Messrichtung)
function openAtPt(q,u,lv){let best=null;for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==(lv||C.M.cur))continue;const I=info(w);if(Math.abs(Math.abs(dot(I.u,u))-1)>0.01)continue;
  const tq=dot(sub(q,I.a),I.u),dn=Math.abs(dot(sub(q,I.a),I.n));if(dn>4)continue;
  for(const [e,te] of [['lo',o.t-o.w/2],['hi',o.t+o.w/2]])if(Math.abs(te-tq)<0.003&&(!best||dn<best.dn))best={o,w,I,e,dn}}return best}
// Wand an einem Wandende (Ecke oder T-Stoss), nicht parallel
function wallAtEnd(w,k){const I=info(w),P=w[k];let best=null;for(const o of wallsLv(w.lv)){if(o===w)continue;const O=info(o);if(Math.abs(cr(I.u,O.u))<0.1)continue;
  const rel=sub(P,O.a),al=dot(rel,O.u),off=Math.abs(cr(O.u,rel));if(off>O.T/2+0.02||al<-0.02||al>O.L+0.02)continue;const sc=off;if(!best||sc<best.sc)best={o,O,sc}}return best}
function moveWall(w,off){if(Math.abs(off)<1e-7)return;const dr=C.wallDragStart(w,w.a);C.wallDragMove(dr,off);C.joints()}

/* ================= Eingabe ================= */
// ED: {art:'wl'|'seg', key, mi (bewegliches Ende 0/1), mode, id, A,B (seg), sel, hilfs}
let ED=null;
const feld=v=>C.einheit&&C.einheit()==='cm'?C.lenIn(Math.round(v*200)/200):fm(v);// im Feld dieselbe Zahl wie im Plan
function ends(){if(!ED)return null;if(ED.art==='wl'){const w=C.findAny(ED.id);if(!w)return null;const s=wlSeg(w,ED.mode);return[s.a,s.b]}return[ED.A,ED.B]}
function curVal(){const E=ends();return E?dist(E[0],E[1]):null}
function tag(){let t=document.getElementById('amTag');if(!t){t=document.createElement('div');t.id='amTag';
  t.style.cssText='position:absolute;z-index:6;background:#16181d;color:#fff;opacity:.88;border-radius:9px;padding:2px 8px;font:600 11px/16px '+(C.FONT||'sans-serif')+';pointer-events:none;white-space:nowrap';
  document.getElementById('plan').appendChild(t)}return t}
function tagSet(){const t=tag(),inp=document.getElementById('txtin');if(!ED){t.style.display='none';return}
 const w=ED.art==='wl'&&C.findAny(ED.id),m=w&&zweiMasse(w)?MN[ED.mode]+' · Tab · ':ED.hilfs?'ab Wandkante · ':'';
 t.textContent=m+'Blau bewegt sich · Pin = feste Seite · F wechselt';t.style.left=inp.style.left;const y=parseFloat(inp.style.top),ph=document.getElementById('plan').clientHeight;
 t.style.top=(y+34>ph-70?y-22:y+34)+'px';t.style.display='block'}
function close(){const inp=document.getElementById('txtin');ED=null;if(inp){inp.style.display='none';delete inp.dataset.m2;delete inp.dataset.b2;delete inp.dataset.am;inp.oninput=null;inp.onblur=null}tagSet();try{C.renderPlan()}catch(_){}}
function open(ed,g){const inp=document.getElementById('txtin'),pl=document.getElementById('plan').getBoundingClientRect(),b=g.getBoundingClientRect();
 ED=ed;const cur=curVal();if(cur==null){ED=null;return}
 inp.style.left=(b.left-pl.left-4)+'px';inp.style.top=(b.top-pl.top-4)+'px';inp.style.width='90px';inp.style.display='block';
 inp.value=feld(cur);ED.start=inp.value;inp.dataset.m2='1';inp.dataset.b2='1';inp.dataset.am='1';inp.placeholder='';
 setTimeout(()=>{inp.focus();inp.select()},0);tagSet();
 inp.oninput=()=>C.renderPlan();
 inp.onkeydown=ev=>{ev.stopPropagation();const k=ev.key;
  if(k==='Enter'){ev.preventDefault();const t=inp.value,v=parse(t),E=ED;close();if(!E||t===E.start)return;if(v==null){C.say('Zahl nicht erkannt – z. B. 7.05 oder 705 cm.');return}apply(E,v);return}
  if(k==='Escape'){ev.preventDefault();close();return}
  if(k==='f'||k==='F'){ev.preventDefault();flip();return}
  if(k==='Tab'||k===' '){ev.preventDefault();cycle();return}};
 const mine=ED;inp.onblur=()=>setTimeout(()=>{if(!ED||ED!==mine)return;if(ED.keep){ED.keep=false;inp.focus();return}if(document.activeElement!==inp)close()},150);
 C.renderPlan()}
function flip(){if(!ED)return;ED.mi=1-ED.mi;C.renderPlan();const E=ends();C.say('Feste Seite gewechselt: '+(E?sideName(E[1-ED.mi],E[ED.mi]):'')+' bleibt stehen.')}
function cycle(){if(!ED)return;const inp=document.getElementById('txtin');
 if(ED.art==='wl'){const w=C.findAny(ED.id);if(!w||!zweiMasse(w))return;ED.mode=ED.mode==='innen'?'aussen':'innen';const v=curVal();inp.value=feld(v);ED.start=inp.value;inp.select();tagSet();C.renderPlan();return}}
// Name der Seite eines Punkts relativ zum anderen (Norden/Süden/Osten/Westen)
function sideName(P,Q){const d=sub(P,Q);return Math.abs(d[1])>=Math.abs(d[0])?(d[1]>0?'oben':'unten'):(d[0]>0?'rechts':'links')}
// bewegliches Ende aus dem Klickpunkt: näher beim Klick bewegt sich; Mitte → oben/rechts (oder Vorgabe def)
function pickEnd(A,B,p,def){const u=nrm(sub(B,A)),L=dist(A,B);if(p&&L>1e-6){const t=dot(sub(p,A),u)/L;if(t<0.4)return 0;if(t>0.6)return 1}
 if(def!=null)return def;const d=sub(B,A);return Math.abs(d[1])>=Math.abs(d[0])?(d[1]>0?1:0):(d[0]>0?1:0)}

/* ================= Anwenden ================= */
function apply(E,v){if(!(v>0.02)){C.say('Mass zu klein.');return}
 if(E.art==='wl')return applyWl(E,v);return applySeg(E,v)}
/* Ecke zweier Wände, die nicht rechtwinklig aneinanderstossen (Christian 26.12.2026: «links soll es 10.56 sein und rechts 7.05»):
   Der rechte Winkel bleibt, die schräge Wand passt sich an. Schräg = an keinem ihrer Enden rechtwinklig angeschlossen; sie dreht
   um ihre andere Ecke. Ist die Nachbarwand am anderen Ende rechtwinklig, verschiebt sie sich parallel. */
const recht=(p,q)=>Math.abs(dot(p,q))<0.002;// rund 0.1°
const andere=k=>k==='a'?'b':'a';
const eckeAn=(w,k)=>{const at=wallAtEnd(w,k);if(!at)return null;for(const j of ['a','b'])if(dist(at.o[j],w[k])<0.015)return{...at,j};return null};
function schraeg(w){let n=0;for(const k of ['a','b']){const at=wallAtEnd(w,k);if(!at)continue;n++;if(recht(info(w).u,at.O.u))return false}return n>0}
// Eckpunkt P verschieben: alle Wandenden dort gehen mit; Wände, die mitten an eine drehende Wand stossen, gleiten auf ihrer Linie nach
function eckeNach(lv,...PQ){const W=wallsLv(lv),en=[],T=[];// PQ: [[von,nach], …] gleichzeitig
 for(const w of W)for(const k of ['a','b']){const z=PQ.find(z=>dist(w[k],z[0])<0.015);if(z)en.push([w,k,z[1]])}
 for(const w of new Set(en.map(e=>e[0]))){const I=info(w),a=[...w.a],u=I.u;for(const x of W){if(x===w||en.some(e=>e[0]===x))continue;const X=info(x);if(Math.abs(cr(X.u,u))<0.05)continue;
  for(const k of ['a','b']){const r=sub(x[k],a),al=dot(r,u);if(Math.abs(cr(u,r))<0.012&&al>0.012&&al<I.L-0.012)T.push([x,k,w,X.u])}}}
 const L0=new Map(en.map(([w])=>[w,dist(w.a,w.b)]));for(const [w,k,Q] of en)w[k]=[...Q];
 for(const [w,k] of en)if(k==='a'&&!en.some(e=>e[0]===w&&e[1]==='b'))verschiebeOeff(w,dist(w.a,w.b)-L0.get(w));// Öffnungen behalten den Abstand zum festen Ende
 for(const [x,k,w,u] of T){const v=sub(w.b,w.a),den=cr(u,v);if(Math.abs(den)<1e-9)continue;const s=cr(sub(w.a,x[k]),v)/den;x[k]=add(x[k],mul(u,s));if(k==='a')verschiebeOeff(x,-s)}}
function verschiebeOeff(w,d){if(Math.abs(d)>1e-12)C.M.open.forEach(o=>{if(o.wall===w.id)o.t+=d})}
// Länge der Wand w (Bezug mode) am Ende k auf v bringen; Rückgabe Meldung
function laengeSetzen(w,k,mode,v){C.joints();const at=wallAtEnd(w,k),ecke=eckeAn(w,k),mi=k==='b'?1:0;let msg='freies Wandende verschoben',X=null;const halt=[];
 const merke=q=>{if(q&&q!==w&&q!==X&&isAW(q)&&!halt.some(h=>h.w===q))halt.push({w:q,v:wlVal(q,'aussen')})};
 const drehtMit=q=>{X=q;for(const j of ['a','b']){const e=eckeAn(q,j);if(e)merke(e.o)}};
 if(ecke){const N=ecke.o;if(!recht(info(w).u,ecke.O.u)&&schraeg(N))drehtMit(N);
  else if(recht(info(w).u,ecke.O.u)){const f=eckeAn(N,andere(ecke.j));if(f&&f.o!==w&&!recht(f.O.u,ecke.O.u)&&schraeg(f.o))drehtMit(f.o)}}
 const dreht=X&&ecke&&X===ecke.o;
 for(let it=0;it<30;it++){C.joints();const dd=v-wlVal(w,mode);let rest=Math.abs(dd);
  if(rest>1e-7){const I=info(w),uo=mi?I.u:mul(I.u,-1),st=wallAtEnd(w,k);
   if(dreht)eckeNach(w.lv,[[...w[k]],add(w[k],mul(uo,dd))]);
   else if(ecke&&X){// Nachbarwand parallel verschieben, ihre andere Ecke geht mit (Länge bleibt), die schräge Wand dreht
    const N=ecke.o,m=mul(uo,dd),q=[...N[andere(ecke.j)]];eckeNach(w.lv,[[...w[k]],add(w[k],m)],[q,add(q,m)])}
   else if(st){const P0=[...w[k]];moveWall(st.o,dd*dot(uo,st.O.n));const re=dd-dot(sub(w[k],P0),uo);
    if(Math.abs(re)>1e-7){w[k]=add(w[k],mul(uo,re));if(k==='a')verschiebeOeff(w,re)}}
   else{w[k]=add(w[k],mul(uo,dd));if(k==='a')verschiebeOeff(w,dd)}}
  // die Aussenmasse der Wände an der schrägen Wand bleiben genau
  if(X)for(const h of halt){C.joints();const d2=h.v-wlVal(h.w,'aussen');if(Math.abs(d2)<1e-7)continue;rest=Math.max(rest,Math.abs(d2));
   const j=['a','b'].find(j=>dist(h.w[j],X.a)<0.015||dist(h.w[j],X.b)<0.015);if(!j)continue;const H1=info(h.w),q=[...h.w[j]];eckeNach(w.lv,[q,add(q,mul(H1.u,j==='b'?d2:-d2))])}
  if(rest<1e-7)break}
 C.joints();if(at)msg=X?(dreht?'':'Wand '+at.o.id+' verschoben, ')+'schräge Wand '+X.id+' angepasst, Ecken bleiben geschlossen':'Wand '+at.o.id+' verschoben, Ecken bleiben geschlossen';
 return msg}
/* Eingetippte Masse dieser Sitzung (Wand|Bezug → Wert): eine spätere Eingabe ändert sie nie still (Christian 26.12.2026).
   Lässt sich die Länge der schrägen Wand nur auf Kosten eines solchen Masses ändern, geschieht nichts, und es steht da, warum.
   Sonst (Rechteck: gegenüberliegende Wand ist dasselbe Mass) sagt die Meldung, welches Mass mitgeht. */
const GETIPPT=new Map();
function tippStand(w){return wallsLv(w.lv).filter(x=>x!==w).flatMap(x=>MODES.map(m=>({x,m,key:x.id+'|'+m,v:GETIPPT.get(x.id+'|'+m)}))).filter(t=>t.v!=null&&Math.abs(wlVal(t.x,t.m)-t.v)<1e-4)}
/* Dreht sich eine Aussenwand, drehen die Innenwände mit, die genau parallel oder rechtwinklig zu ihr stehen und mit ihr verbunden sind
   (auch über andere mitdrehende Wände), samt Treppen, Sanitärapparaten und Möbeln in dieser Richtung daneben. Sonst bleiben an der
   schrägen Wand Winkel wie 89.2° stehen (Christian 26.12.2026). Anschlüsse an nicht drehende Wände gleiten auf deren Linie. */
const beruehrt=(x,y)=>{const an=(p,q)=>{const I=info(q);return['a','b'].some(k=>{const r=sub(p[k],q.a),t=dot(r,I.u);return Math.abs(cr(I.u,r))<=I.T/2+.012&&t>-.3&&t<I.L+.3})};return an(x,y)||an(y,x)};
const winkelG=(o,k)=>k==='stair'?Math.atan2(o.dir[1],o.dir[0]):(o.rot||0)*Math.PI/180;
function drehStand(lv){C.joints();const tol=Math.sin(.01*Math.PI/180),W=wallsLv(lv).filter(w=>!w.arc),R=new Map(W.map(w=>[w,info(w)])),z=[];
 const pl=(u,v,m=tol)=>Math.min(Math.abs(cr(u,v)),Math.abs(dot(u,v)))<tol;
 // nur Wände schräg zum übrigen Haus: sonst würde beim Ausrichten einer geraden Wand das halbe Haus drehen
 for(const X of W){if(!isAW(X))continue;const u=R.get(X).u,quer=W.some(w=>w!==X&&isAW(w)&&pl(u,R.get(w).u));if(quer)continue;
  const G=[],off=W.filter(w=>!isAW(w)&&pl(u,R.get(w).u));let neu=[X];while(neu.length){const n=neu.pop();for(const w of off)if(!G.includes(w)&&beruehrt(w,n)){G.push(w);neu.push(w)}}
  const nah=p=>[X,...G].some(w=>{const I=R.get(w),r=sub(p,w.a),t=dot(r,I.u);return Math.abs(cr(I.u,r))<1.2&&t>-.1&&t<I.L+.1}),D=[];
  for(const o of C.M.stairs)if(o.lv===lv&&nah(o.a)&&pl(u,o.dir))D.push({o,k:'stair',p:[...o.a],g:winkelG(o,'stair')});
  for(const o of [...(C.M.symb||[]),...(C.M.bib||[])])if(o.lv===lv&&Array.isArray(o.p)&&typeof o.p[0]==='number'&&nah(o.p)){const g=winkelG(o,'s');if(pl(u,[Math.cos(g),Math.sin(g)],.001))/* Drehung der Symbole ist gerundet gespeichert */D.push({o,k:'s',p:[...o.p],g})}
  if(G.length||D.length)z.push({X,a:[...X.a],b:[...X.b],u:[...u],G:G.map(w=>({w,a:[...w.a],b:[...w.b],t:C.M.open.filter(o=>o.wall===w.id).map(o=>[o,o.t])})),D})}
 // Anschlüsse vorher: Ende der einen Wand auf der Linie einer anderen
 const J=[];for(const w of W)for(const k of ['a','b'])for(const o of W){if(o===w)continue;const O=R.get(o),r=sub(w[k],o.a),t=dot(r,O.u);if(Math.abs(cr(O.u,r))<.012&&t>-.012&&t<O.L+.012&&Math.abs(cr(O.u,R.get(w).u))>.05)J.push({w,k,o})}
 return{z,J}}
function mitdrehen(S){let n=0;for(const {X,a,b,u,G,D} of S.z){const v=nrm(sub(X.b,X.a)),d=Math.atan2(cr(u,v),dot(u,v));if(Math.abs(d)<1e-7||Math.abs(d)>.35)continue;
  // Bezug: das Ende der schrägen Wand, das weniger wandert
  const beiA=dist(a,X.a)<=dist(b,X.b),P=beiA?a:b,Q=beiA?X.a:X.b,c=Math.cos(d),si=Math.sin(d),T=p=>{const r=sub(p,P);return add(Q,[r[0]*c-r[1]*si,r[0]*si+r[1]*c])};
  for(const g of G){g.w.a=T(g.a);g.w.b=T(g.b);for(const [o,t] of g.t)o.t=t;n++}
  for(const e of D){const p=T(e.p);if(e.k==='stair'){e.o.a=p;const r=e.o.dir;e.o.dir=[r[0]*c-r[1]*si,r[0]*si+r[1]*c]}else{e.o.p=p;e.o.rot=(e.o.rot||0)+d*180/Math.PI}}
  const M=new Set(G.map(g=>g.w));
  // Anschlüsse schliessen: das Ende gleitet auf der eigenen Linie bis zur anderen Wand
  for(let i=0;i<2;i++)for(const {w,k,o} of S.J){if(o===w||!(M.has(w)||M.has(o))||(isAW(w)&&!M.has(w)))continue;const uw=nrm(sub(w.b,w.a)),uo=nrm(sub(o.b,o.a)),den=cr(uw,uo);if(Math.abs(den)<.05)continue;
   const s=cr(sub(o.a,w[k]),uo)/den;if(Math.abs(s)<1e-9||Math.abs(s)>.6)continue;w[k]=add(w[k],mul(uw,s));if(k==='a')verschiebeOeff(w,-s)}}
 if(n)C.joints();return n}
function kern(w,k,mode,v,fest){C.joints();const st=fest||tippStand(w),lv=w.lv,war=!!fest||schraeg(w);
 const alt=[wallsLv(lv).map(x=>[x,[...x.a],[...x.b]]),C.M.open.map(o=>[o,o.t]),C.M.rooms.map(r=>[r,JSON.parse(JSON.stringify(r.poly))]),C.M.stairs.map(x=>[x,x.a,x.dir]),[...(C.M.symb||[]),...(C.M.bib||[])].map(x=>[x,x.p,x.rot])];
 const dst=drehStand(lv),msg=laengeSetzen(w,k,mode,v),mit=mitdrehen(dst),fehl=Math.abs(wlVal(w,mode)-v)>1e-4,anders=st.filter(t=>Math.abs(wlVal(t.x,t.m)-t.v)>1e-4);
 if(fehl||(war&&anders.length)){for(const [x,a,b] of alt[0]){x.a=a;x.b=b}for(const [o,t] of alt[1])o.t=t;for(const [r,p] of alt[2])r.poly=p;for(const [x,a,d] of alt[3]){x.a=a;x.dir=d}for(const [x,p,r] of alt[4]){x.p=p;x.rot=r}C.joints();C.renderPlan();
  return{ok:false,grund:fehl?fm(v)+' m geht mit den anschliessenden Wänden nicht auf.':(fest?'':'Die Länge der schrägen Wand folgt aus den anderen Massen. ')+'Mit '+fm(v)+' m würde sich das eingetippte Mass '+anders.map(t=>fm(t.v)).join(' und ')+' ändern. Zuerst dieses anpassen.'}}
 return{ok:true,msg:msg+(mit?', '+mit+' Innenw'+(mit>1?'ände drehen':'and dreht')+' mit':''),anders}}
function setzen(w,k,mode,v){const r=kern(w,k,mode,v);if(!r.ok){const tx='Nicht übernommen: '+r.grund;C.say(tx);if(C.meldung)C.meldung(tx);return null}
 GETIPPT.set(w.id+'|'+mode,v);for(const t of r.anders)GETIPPT.delete(t.key);
 return r.msg+(r.anders.length?'. Damit ändert sich auch das eingetippte Mass '+r.anders.map(t=>fm(t.v)+' → '+fm(wlVal(t.x,t.m))).join(', '):'')}
/* Wandlänge ohne Meldung und ohne commit setzen (KI-Leiste, mod/ki.js): bezug achse|innen|aussen, ende 0|1 = bewegliches Ende (a|b),
   fest = Masse, die genau bleiben müssen [{id,bezug,wert}]. Rückgabe {ok,ist,grund}; bei ok=false ist das Modell unverändert. */
function setzeMass(id,wert,{bezug='aussen',ende=1,fest=[]}={}){const w=C.M.walls.find(x=>x.id===id);if(!w||w.arc)return{ok:false,ist:null,grund:w?'Bogenwand: Mass so nicht möglich.':'Wand '+id+' gibt es nicht.'};
 C.joints();const ist=wlVal(w,bezug);if(!(wert>0.02))return{ok:false,ist,grund:'Mass zu klein.'};
 const F=fest.map(f=>({x:C.M.walls.find(x=>x.id===f.id),m:f.bezug||'aussen',v:f.wert})).filter(f=>f.x&&f.x!==w);
 const r=kern(w,ende?'b':'a',bezug,wert,F);return r.ok?{ok:true,ist:wlVal(w,bezug),grund:''}:{ok:false,ist,grund:r.grund}}
function applyWl(E,v){const w=C.findAny(E.id);if(!w)return;const msg=setzen(w,E.mi?'b':'a',E.mode,v);if(msg==null)return;
 // mod:genau Wandenden nicht runden (Richtung bleibt exakt)
 C.refitRooms=true;C.commit();const I=info(w);
 C.say('Wandlänge '+(zweiMasse(w)?MN[E.mode]+' ':'')+fm(v)+' m: '+msg+'. Fest: '+sideName(E.mi?I.a:I.b,E.mi?I.b:I.a)+'. Ctrl+Z holt zurück.')}
/* Mass einer ganzen Wand in der Masskette (die Kette steht neben dem Haus): Wand parallel dazu, deren Aussen-, Innen- oder
   Achsmass genau dort beginnt und endet. An schrägen Ecken fand die Suche am Masspunkt sonst keine Wand, und es geschah nichts. */
function ganzeWand(A,B,lv){const u=nrm(sub(B,A)),L=dist(A,B);let best=null;C.joints();
 for(const w of wallsLv(lv)){const I=info(w);if(Math.abs(cr(I.u,u))>0.002)continue;for(const mode of ['aussen','innen','achse']){const s=wlSeg(w,mode),pa=dot(sub(s.a,A),u),pb=dot(sub(s.b,A),u);
  if(Math.abs(Math.min(pa,pb))>0.004||Math.abs(Math.max(pa,pb)-L)>0.004)continue;const q=Math.abs(cr(u,sub(s.a,A)));if(!best||q<best.q)best={w,mode,q,vor:pb>pa}}}
 return best}
// Teilmass, das an einer schrägen Ecke endet (z. B. Fenster bis Hausecke): Wand parallel zum Mass, die dort endet
function schraegEnde(P,u,lv){for(const w of wallsLv(lv)){const I=info(w);if(Math.abs(cr(I.u,u))>0.002)continue;for(const mode of ['aussen','innen','achse']){const s=wlSeg(w,mode);
  for(const k of ['a','b'])if(Math.abs(dot(sub(s[k],P),u))<0.004){const e=eckeAn(w,k);if(e&&!recht(I.u,e.O.u))return{w,k,mode}}}}return null}
function applySeg(E,v){const P=E.mi?E.B:E.A,Q=E.mi?E.A:E.B,away=nrm(sub(P,Q)),cur=dist(E.A,E.B),dd=v-cur;if(Math.abs(dd)<1e-5)return;
 const lv=C.M.cur,u=nrm(sub(E.B,E.A));C.joints();
 /* Mass Haus–Grenze (Christian 22.12.2026: «kann zwar ein Mass eingeben, es übernimmt es aber nicht»): die Grenze bleibt immer fest,
    das ganze Haus verschiebt sich längs des Masses (wie der Grenzabstand in der Situation), egal welche Seite der Pin zeigt */
 const site=C.GEL&&C.GEL.aufGrenze;if(site){const gP=site(P),gQ=site(Q),wP=wallAtPt(P,u,lv),wQ=wallAtPt(Q,u,lv);
  if((gP&&!gQ&&wQ)||(gQ&&!gP&&wP)){const Gr=gP&&!gQ?P:Q,Hs=Gr===P?Q:P,dir=nrm(sub(Hs,Gr));C.GEL.gebSchieben(mul(dir,v-cur));C.commit();
   const nm={parz:'Parzellengrenze',nb:'Nachbarparzelle',geb:'Nachbargebäude',av:'Objekt der Vermessung'}[gP&&!gQ?gP:gQ];
   C.say('Mass '+fm(v)+' m: das Haus ist verschoben, die '+nm+' bleibt fest. Ctrl+Z holt zurück.');return}}
 const gw=E.noOpen?null:ganzeWand(E.A,E.B,lv);if(gw)return applyWl({id:gw.w.id,mode:gw.mode,mi:gw.vor?E.mi:1-E.mi},v);
 const op=E.noOpen?null:openAtPt(P,u,lv);
 /* mod:innenmass Mass einer Öffnung (beide Enden dieselbe Tür): die Breite ändert sich, nicht die Lage */
 const oq=op&&openAtPt(Q,u,lv);if(op&&oq&&oq.o===op.o&&oq.e!==op.e){const o=op.o,w0=o.w,nt=o.t+dd/2*dot(away,op.I.u),f=C.fitOpening(op.w,nt,v,o);if(f.err||Math.abs(f.t-nt)>0.001){C.say((f.err||'So viel Platz hat es nicht')+' – '+C.on(o)+' bleibt '+fm(w0)+' m breit.');return}
  o.t=r4(nt);o.w=r4(v);C.commit();C.say(C.on(o)+': Breite '+fm(v)+' m. Ctrl+Z holt zurück.');return}
 if(op){const nt=op.o.t+dd*dot(away,op.I.u),f=C.fitOpening(op.w,nt,op.o.w,op.o);if(f.err||Math.abs(f.t-nt)>0.001){C.say((f.err||'So viel Platz hat es nicht')+' – '+C.on(op.o)+' bleibt.');return}
  op.o.t=r4(f.t);C.commit();C.say('Mass '+fm(v)+' m: '+C.on(op.o)+' verschoben, die andere Seite bleibt fest.');return}
 const se=E.noOpen?null:schraegEnde(P,u,lv);if(se){const msg=setzen(se.w,se.k,se.mode,wlVal(se.w,se.mode)+dd);if(msg==null)return;C.refitRooms=true;C.commit();C.say('Mass '+fm(v)+' m: '+msg+'. Ctrl+Z holt zurück.');return}
 const W=wallAtPt(P,u,lv);if(!W){if((E.key==='rx'||E.key==='ry')&&C.edApply)return C.edApply(E.key,v);/* Raum ohne Wände: wie bisher */C.say('Nicht übernommen: am beweglichen Ende liegt keine Wand und keine Grenze. Mit F die andere Seite bewegen.');if(C.meldung)C.meldung('Mass nicht übernommen: am beweglichen Ende liegt keine Wand.');return}
 moveWall(W.w,dd*dot(away,W.I.n));C.refitRooms=true;C.commit();
 C.say('Mass '+fm(v)+' m: Wand '+W.w.id+' verschoben ('+sideName(P,Q)+'), '+sideName(Q,P)+' bleibt fest. Ctrl+Z holt zurück.')}

/* ================= Masse aus dem Plan lesen ================= */
const S2Wp=(x,y)=>C.S2W(+x,+y);
// Kern-Mass (edDim): Gruppe mit Linien vor dem Label; a/b = Anfang der Hilfslinien
function edSeg(g){const pv=g.previousElementSibling;if(!pv)return null;const ls=pv.querySelectorAll('line');if(ls.length<3)return null;
 return{A:S2Wp(ls[0].getAttribute('x1'),ls[0].getAttribute('y1')),B:S2Wp(ls[1].getAttribute('x1'),ls[1].getAttribute('y1')),line:ls[2]}}
// Hilfsmass mod:masse2
function m2Seg(g){if(!g)return null;const l=g.querySelector('line');if(!l)return null;
 return{A:S2Wp(l.getAttribute('x1'),l.getAttribute('y1')),B:S2Wp(l.getAttribute('x2'),l.getAttribute('y2')),line:l}}
// automatische Masskette: Masszahl → Masslinie
function chainSeg(t){if(!t||t.tagName!=='text'||t.closest('[data-id]')||!C.svg.contains(t))return null;if(!/^\s*\d+[.,]?\d*/.test(t.textContent||''))return null;
 if(parseFloat(t.getAttribute('y')||'-1')>0)return null;// Zahl unter der Linie (Öffnungshöhe)
 const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t.getAttribute('transform')||'');if(!m)return null;const cx=+m[1],cy=+m[2];
 let e=t.previousElementSibling,ln=null;for(let k=0;k<8&&e;k++,e=e.previousElementSibling){if(e.tagName==='line'){const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2');
  if(Math.hypot((x1+x2)/2-cx,(y1+y2)/2-cy)<1.5&&Math.hypot(x2-x1,y2-y1)>8){ln=[x1,y1,x2,y2];break}}}
 if(!ln)return null;return{A:C.S2W(ln[0],ln[1]),B:C.S2W(ln[2],ln[3])}}
const SEGKEYS=['wgp','wgm','rx','ry'];

/* ================= Klicks ================= */
H.down.unshift((e,p)=>{if(e.button!==0||!inPlan()||!e.target||!e.target.closest||(kxMode()&&!ED))return false;const t=e.target;
 // Pin: feste Seite wechseln
 if(t.closest('[data-ampin]')){e.preventDefault();e.stopPropagation();if(ED){ED.keep=true;flip()}return true}
 if(ED&&!t.closest('#txtin'))close();
 // Wandlänge (Kern) und Zusatzmass aussen
 const wl=t.closest('[data-ed="wl"],[data-amed]');
 if(wl&&C.sel&&C.kindOf(C.sel)==='wall'){e.preventDefault();const w=C.findAny(C.sel);const mode=wl.dataset.amed||'innen';const s=wlSeg(w,mode);
  const mi=pickEnd(s.a,s.b,null);setTimeout(()=>open({art:'wl',id:w.id,mode,mi},wl),0);return true}
 // Hilfsmass mod:masse2 (Wand) – Zahl oder Masslinie
 const m2=t.closest('[data-m2ed^="w:"],[data-amhit^="m2:"]');
 if(m2){const grp=m2.closest('[data-m2dim]'),key=grp&&grp.dataset.m2dim;const S=m2Seg(grp);if(S){e.preventDefault();const mi=pickEnd(S.A,S.B,m2.dataset.amhit?p:null,0);
  const lab=grp.querySelector('[data-m2ed]')||m2;setTimeout(()=>open({art:'seg',key,A:S.A,B:S.B,mi,hilfs:true,sel:C.sel,noOpen:true},lab),0);return true}}
 // Kern-Masse: Abstand zur Nachbarwand, Raummasse
 const ce=t.closest(SEGKEYS.map(k=>`[data-ed="${k}"],[data-amhit="ed:${k}"]`).join(','));
 if(ce){const key=ce.dataset.ed||ce.dataset.amhit.slice(3),lab=C.svg.querySelector(`[data-ed="${key}"]`);const S=lab&&edSeg(lab);if(S){e.preventDefault();
  const def=key.startsWith("wg")?0:null;const mi=pickEnd(S.A,S.B,ce.dataset.amhit?p:null,def);setTimeout(()=>open({art:'seg',key,A:S.A,B:S.B,mi,hilfs:key.startsWith('wg'),noOpen:true},lab),0);return true}}
 // automatische Masskette: Masszahl
 const setzt=[C.biblio&&C.biblio.PLACE,C.import2&&C.import2.PLACE,C.sanitas&&C.sanitas.SETZ,C.georef&&C.georef.PICK].some(Boolean);// Objekt setzen oder Punkt abgreifen läuft: Klick auf eine Zahl gehört dorthin
 const busy=setzt||C.tool!=='sel'||kxMode()||C.preview||C.drag||(C.drawPts&&C.drawPts.length);// Zeichnen/Ziehen läuft (z.B. Bogen-Stich): Zahl nicht abfangen
 const tx=!busy&&t.closest('text');if(tx&&!tx.closest('[data-id]')&&!tx.closest('.hint')){const S=chainSeg(tx);if(S&&dist(S.A,S.B)>0.01){e.preventDefault();
  const mi=pickEnd(S.A,S.B,p);setTimeout(()=>open({art:'seg',key:null,A:S.A,B:S.B,mi},tx),0);return true}}
 return false});
// Rechtsklick geht wie bisher durch (mod:masse2 Massmenü)
H.keys.unshift((e,k)=>{if(k==='escape'&&ED){close();return true}return false});

/* ================= Zeichnen ================= */
// Zusatzmass aussen an der angewählten Aussenwand
function aussenDim(){const id=C.sel;if(!id||C.hl.size>1||C.drag||kxMode()||!inPlan()||C.kindOf(id)!=='wall')return'';const w=C.findAny(id);if(!w||!isAW(w))return'';
 const os=outSide(w);if(!os)return'';C.joints();const I=info(w),f=faceSeg(w,os),L=f.L;if(L<0.05)return'';
 const t='aussen '+fm(L),wd=t.length*7+12,w1=fm(wlVal(w,'innen')).length*7.4+12;
 // Abstand so, dass die Zahl nicht auf dem blauen Wandmass (Mitte der Achse) liegt
 const nx=Math.abs(I.n[0]),ny=Math.abs(I.n[1]),kpx=Math.min(nx>0.05?((wd+w1)/2+6)/nx:1e9,ny>0.05?26/ny:1e9),dm=Math.max(0.45,kpx/C.pv.s-Math.abs(f.d));
 const off=mul(I.n,os*dm),A=add(f.a,off),B=add(f.b,off),pa=C.W2S(f.a),pb=C.W2S(f.b),p=C.W2S(A),q=C.W2S(B),c=C.W2S(mul(add(A,B),.5));
 return `<g data-amaussen="${esc(id)}"><g pointer-events="none"><line x1="${pa[0]}" y1="${pa[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${BLAU}" stroke-width=".8"/><line x1="${pb[0]}" y1="${pb[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${BLAU}" stroke-width=".8"/>`+
  `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${BLAU}" stroke-width="1.2" stroke-dasharray="5 3"/><circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${BLAU}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="${BLAU}"/></g>`+
  `<g data-amed="aussen" style="cursor:text"><title>Aussenmass (Rohbau aussen) antippen und eintippen</title><rect x="${c[0]-wd/2}" y="${c[1]-10}" width="${wd}" height="20" rx="5" fill="#fff" stroke="${BLAU}" stroke-width="1.5"/>`+
  `<text x="${c[0]}" y="${c[1]+4.5}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${BLAU}" font-family="${C.FONT}">${esc(t)}</text></g></g>`}
H.planDraw.push(lv=>{if(lv!==C.M.cur)return'';try{return aussenDim()}catch(e){console.warn(e);return''}});
// Wand, die sich mit dem offenen Mass bewegt (gleiche Reihenfolge wie applyWl/applySeg)
function bewegteWand(){const E=ED;if(!E)return null;const lv=C.M.cur,an=(w,k)=>{const e=eckeAn(w,k),t=e||wallAtEnd(w,k);return t?t.o:w};
 if(E.art==='wl'){const w=C.findAny(E.id);return w?an(w,E.mi?'b':'a'):null}
 const [A,B]=ends(),P=E.mi?B:A,u=nrm(sub(B,A));if(C.GEL&&C.GEL.aufGrenze&&(C.GEL.aufGrenze(A)||C.GEL.aufGrenze(B)))return null;if(E.noOpen)return(wallAtPt(P,u,lv)||{}).w||null;
 const g=ganzeWand(A,B,lv);if(g)return an(g.w,(g.vor?E.mi:1-E.mi)?'b':'a');if(openAtPt(P,u,lv))return null;const s=schraegEnde(P,u,lv);if(s)return an(s.w,s.k);return(wallAtPt(P,u,lv)||{}).w||null}
// Pin am festen Ende, Pfeil am beweglichen Ende, Vorschau der neuen Lage
function pinSvg(){const E=ends();if(!E)return'';const mi=ED.mi,P=E[mi],F=E[1-mi],away=nrm(sub(P,F));const inp=document.getElementById('txtin');
 const v=inp&&inp.style.display!=='none'&&inp.value!==ED.start?parse(inp.value):null,cur=dist(E[0],E[1]);const fp=C.W2S(F),pp=C.W2S(P),as=nrm([away[0],-away[1]]);let o='';
 if(v!=null&&v>0.02&&Math.abs(v-cur)>1e-4){const N=add(F,mul(away,v)),np=C.W2S(N),ns=[-as[1],as[0]];
  o+=`<g pointer-events="none" data-amvor="1"><line x1="${pp[0]}" y1="${pp[1]}" x2="${np[0]}" y2="${np[1]}" stroke="${BLAU}" stroke-width="2.2" stroke-dasharray="4 3"/>`+
   `<line x1="${np[0]-ns[0]*14}" y1="${np[1]-ns[1]*14}" x2="${np[0]+ns[0]*14}" y2="${np[1]+ns[1]*14}" stroke="${BLAU}" stroke-width="2.2"/></g>`}
 let bw=null;try{bw=bewegteWand()}catch(_){}if(bw){const I=info(bw),q=[[0,I.d[0]],[I.L,I.d[0]],[I.L,I.d[I.d.length-1]],[0,I.d[I.d.length-1]]].map(([t,d])=>C.W2S(C.pt(I,t,d)).join(','));o+=`<polygon pointer-events="none" data-ambew="${bw.id}" points="${q.join(' ')}" fill="${BLAU}" fill-opacity=".22" stroke="${BLAU}" stroke-width="1.4"/>`}
 // Pfeil am beweglichen Ende
 const ax=pp[0]+as[0]*10,ay=pp[1]+as[1]*10,bx=-as[1],by=as[0];
 o+=`<path pointer-events="none" data-ampfeil="${mi}" d="M${ax+as[0]*9} ${ay+as[1]*9}L${ax+bx*5} ${ay+by*5}L${ax-bx*5} ${ay-by*5}Z" fill="${BLAU}"/>`;
 // Pin (Stecknadel) am festen Ende
 const x=fp[0],y=fp[1];
 o+=`<g data-ampin="${1-mi}" style="cursor:pointer" transform="translate(${x},${y})"><title>Feste Seite – antippen (oder F) wechselt</title>`+
  `<circle r="11" fill="#fff" stroke="${BLAU}" stroke-width="1.8"/><circle cy="-3" r="3.6" fill="${BLAU}"/><path d="M0 0.5V7" stroke="${BLAU}" stroke-width="2" stroke-linecap="round"/></g>`;
 return `<g data-ampins="1">${o}</g>`}
/* Blaue Masszahlen am angewählten Bauteil überdecken sich nie und stehen immer im Bild (Christian 26.12.2026: «aussen 7.05» lag auf 6.74):
   jede Zahl rutscht ihrer Masslinie entlang, bis sie frei ist; reicht das nicht, quer dazu. */
function zahlenFrei(){if(C.tool!=='sel')return;// beim Setzen von Türen und Fenstern nie eine Zahl über die nächste Wand schieben, sie finge den Klick ab (Test 197)
 const G=[...C.svg.querySelectorAll('[data-ed],[data-amed],[data-m2ed],[data-b2ed]')].filter(g=>g.querySelector('rect'));if(!G.length)return;
 const V=C.svg.getBoundingClientRect(),W=V.width,Hh=V.height,fest=[...C.svg.querySelectorAll('[data-m2mode] rect,[data-m2pt]')].map(e=>{const b=e.getBoundingClientRect();return[b.left-V.left,b.top-V.top,b.right-V.left,b.bottom-V.top]});
 const linie=g=>{let L=[];const m=g.closest('[data-m2dim]');if(m)L=[...m.querySelectorAll('line')].slice(0,1);else for(let e=g.previousElementSibling,i=0;e&&i<3&&!L.length;e=e.previousElementSibling,i++)L=e.tagName==='line'?[e]:[...e.querySelectorAll('line')];
  const l=L[L.length-1];return l?[+l.getAttribute('x1'),+l.getAttribute('y1'),+l.getAttribute('x2'),+l.getAttribute('y2')]:null};
 const rang=g=>g.dataset.ed==='wl'?0:g.dataset.amed?1:2,liegt=[...fest];
 for(const g of G.sort((x,y)=>rang(x)-rang(y))){const r=g.querySelector('rect'),x=+r.getAttribute('x'),y=+r.getAttribute('y'),w=+r.getAttribute('width'),h=+r.getAttribute('height'),l=linie(g);
  const pen=(dx,dy)=>{const b=[x+dx-3,y+dy-3,x+dx+w+3,y+dy+h+3];let p=0;for(const q of liegt){const ox=Math.min(b[2],q[2])-Math.max(b[0],q[0]),oy=Math.min(b[3],q[3])-Math.max(b[1],q[1]);if(ox>0&&oy>0)p+=100+ox*oy}
   const aus=Math.max(0,4-b[0])+Math.max(0,4-b[1])+Math.max(0,b[2]-W+4)+Math.max(0,b[3]-Hh+4);return p+(aus?200+aus*20:0)};
  let best=[0,0],bp=pen(0,0);
  if(bp&&l){const dx=l[2]-l[0],dy=l[3]-l[1],L=Math.hypot(dx,dy)||1,u=[dx/L,dy/L],n=[-u[1],u[0]],K=[];
   for(const q of [0,1,-1,2,-2])for(let s=0;s<=Math.max(L*.45,30);s+=12)for(const v of s?[s,-s]:[0])K.push([u[0]*v+n[0]*q*(Math.abs(n[0])*w+Math.abs(n[1])*h+8),u[1]*v+n[1]*q*(Math.abs(n[0])*w+Math.abs(n[1])*h+8)]);
   for(const k of K){const p=pen(...k);if(p<bp-1){bp=p;best=k;if(!p)break}}}
  if(best[0]||best[1])g.setAttribute('transform',`translate(${best[0].toFixed(1)},${best[1].toFixed(1)})`);liegt.push([x+best[0],y+best[1],x+best[0]+w,y+best[1]+h])}}
H.planPost.push(()=>{if(!inPlan()||!C.svg)return;try{
 zahlenFrei();
 // Trefferlinien entlang der Masslinien: Klick nahe einem Ende bewegt dieses Ende
 const hit=(l,key)=>{const h=document.createElementNS(NS,'line');for(const a of ['x1','y1','x2','y2'])h.setAttribute(a,l.getAttribute(a));h.setAttribute('stroke','transparent');h.setAttribute('stroke-width','10');
  h.setAttribute('pointer-events','stroke');h.setAttribute('data-amhit',key);h.style.cursor='text';const t=document.createElementNS(NS,'title');t.textContent='Mass antippen: dieses Ende bewegt sich';h.appendChild(t);return h};
 for(const g of C.svg.querySelectorAll('[data-m2dim^="w:"]')){const l=g.querySelector('line');if(l&&!g.querySelector('[data-amhit]'))g.insertBefore(hit(l,'m2:'+g.dataset.m2dim),g.firstChild.nextSibling)}
 for(const k of SEGKEYS){const lab=C.svg.querySelector(`[data-ed="${k}"]`);const S=lab&&edSeg(lab);if(S&&S.line)lab.parentNode.insertBefore(hit(S.line,'ed:'+k),lab)}
 if(ED){const g=document.createElementNS(NS,'g');g.innerHTML=pinSvg();C.svg.appendChild(g.firstChild||g)}
}catch(e){console.warn(e)}});
// Auswahl gewechselt → Eingabe schliessen
H.refresh.push(()=>{if(ED&&ED.art==='wl'&&C.sel!==ED.id)close();else if(ED&&ED.sel&&C.sel!==ED.sel)close()});

C.aussenmass={kante,zweiMasse,drehStand,mitdrehen,setzeMass,laengeSetzen,eckeNach,eckeAn,recht,isAW,vergessen(){GETIPPT.clear()},get ED(){return ED},apply,faceSeg,outSide,wlSeg,wlVal,wallAtPt,wallAtEnd,pickEnd,flip,close};
