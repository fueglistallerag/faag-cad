// mod:innenmass – Innenvermassung (Christian 22.12.2026: «Vermassung im Innenbereich … noch nicht optimal oder gar nicht vorhanden»,
// «Oder du setzt ein Mass, wenn es nicht 90 Grad ist»). Vorbild: Werkpläne des Büros 802, 597, 617.
//  · Automatisch, bei jedem Zeichnen aus dem Modell gerechnet (nichts wird gespeichert, darum immer aktuell):
//    je Wand    eine Masslinie parallel zur Wand auf die Eckpunkte beider Wandseiten, durchlaufend über mehrere Räume (Christian 24.12.2026)
//    bis 1:50   dazu die Türen (Breite oben, Höhe unten), Dicken der Querwände, am Ende die Fassade · 1:100 nur die Längen · kleiner: keine
//    Winkel     jeder ausser 90°, je Ecke zweier Wände einmal
//  · Kein Mass doppelt: was schon eine gesetzte Kette (M.dims) oder ein Winkelmass (M.angs) zeigt, fällt weg.
//  · Anpassen: Masslinie anklicken (blau), ziehen = wird zu einer bleibenden Kette am neuen Ort, Entf = bleibt weg (M.innenAus).
//  · Gesetzte Ketten laufen mit: jeder Masspunkt merkt sich seine Öffnung/Wandflucht (d._r) und wird beim Speichern neu gelesen.
import {system,Loeser} from './bestimmt.js';
const C=window.CAD,H=C.HOOKS,NS='http://www.w3.org/2000/svg';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,SENK=.002,WINKEL=.005*DEG,WANDMAX=.65;// SENK: Toleranz parallel (0.1°), WINKEL: bis 0.005° neben 90° ist genau rechtwinklig (C.winkelTol), alles andere wird angeschrieben, WANDMAX: dickste Wand zwischen zwei Räumen einer Kette
const mod=(a,m)=>((a%m)+m)%m;
const infOf=w=>C.infC.get(w.id)||C.info(w);

/* ---------- Räume: Kanten mit ihrer Wand ---------- */
// Wandflucht zu einer Raumkante: parallel, Kante liegt an der Wand
function wandAn(a,b,W){const u=nrm(sub(b,a)),m=mul(add(a,b),.5);let best=null;
 for(const w of W){const I=infOf(w);if(Math.abs(cr(I.u,u))>.004)continue;const v=sub(m,I.a),s=dot(v,I.u),d=dot(v,I.n),L=dist(a,b)/2;
  if(s+L<.02||s-L>I.L-.02||Math.abs(d)>I.T/2+.03)continue;const g=I.T/2-Math.abs(d);if(!best||g<best.g)best={w,g,f:d>0?0:1}}
 return best}
function saeubern(P){let Q=P.filter((p,i)=>dist(p,P[(i+1)%P.length])>.004);
 for(let ch=true;ch&&Q.length>3;){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i-1+Q.length)%Q.length],b=Q[i],c=Q[(i+1)%Q.length];
  if(Math.abs(cr(nrm(sub(b,a)),nrm(sub(c,b))))<.001&&dot(sub(b,a),sub(c,b))>0){Q.splice(i,1);ch=true;break}}}
 let A=0;for(let i=0;i<Q.length;i++)A+=cr(Q[i],Q[(i+1)%Q.length]);return A<0?Q.reverse():Q}
// Raumumriss, der über die Wand in den Nachbarraum reicht (Loggia nach dem Verschieben): für die Masse gilt die Wandflucht dazwischen, sonst endet ein Mass mitten im Zimmer
function anWand(P,r,W){const N=C.M.rooms.filter(x=>x!==r&&x.lv===r.lv&&x.poly&&x.poly.length>2);if(!N.length)return P;let Q=null;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=dist(a,b);if(l<.05)continue;const u=mul(sub(b,a),1/l),n=[-u[1],u[0]],m=mul(add(a,b),.5);let d=0;
  if(!N.some(x=>[.2,.5,.8].some(k=>{const q=add(add(a,mul(u,l*k)),mul(n,.03));return C.inPoly(q,x.poly)&&C.inPoly(add(q,mul(n,-.06)),x.poly)})))continue;
  for(const w of W){if(w.bg)continue;const I=infOf(w);if(Math.abs(cr(I.u,u))>SENK)continue;const t=[dot(sub(I.a,a),u),dot(sub(C.pt(I,I.L,0),a),u)];if(Math.max(...t)<l*.2||Math.min(...t)>l*.8)continue;const v=dot(sub(I.a,m),n)+I.T/2;if(v>.03&&v<1.5&&(!d||v<d))d=v}
  if(!d)continue;if(!Q)Q=P.map(q=>q.slice());for(const j of [i,(i+1)%P.length])Q[j]=add(Q[j],mul(n,d))}
 return Q||P}
function raeume(lv){const W=C.M.walls.filter(w=>w.lv===lv&&!w.ab),out=[];
 for(const r of C.M.rooms){if(r.lv!==lv||!r.poly||r.poly.length<3)continue;const P=anWand(saeubern(r.poly),r,W);if(P.length<3)continue;
  const E=P.map((a,i)=>{const b=P[(i+1)%P.length],u=nrm(sub(b,a)),h=wandAn(a,b,W);return{i,a,b,u,n:[-u[1],u[0]],L:dist(a,b),w:h&&h.w,f:h?h.f:0}});
  // Bogenstücke sind keine Wandkanten zum Vermassen
  for(const e of E)e.bg=!!(e.w&&e.w.bg);
  out.push({r,P,E,A:Math.abs(C.polyArea(r.poly))})}
 return out}
const kw=e=>e.w?e.w.id:'e'+e.i;
// Wandfluchten: Wände auf derselben Linie (Stoss oder Querwand dazwischen) mit den anliegenden Raumkanten.
// s = Seite (+1: Raum liegt in Richtung n), v = Lage der Kante quer zur Flucht, va/vb = Länge der rechtwinkligen Querwand an der Ecke, tief = Raumtiefe vor der Wand
function fluchten(W,RR){const FL=[],von=new Map();FL.von=von;const G=W.filter(w=>!w.bg).map(w=>({w,I:infOf(w)})).sort((a,b)=>b.I.L-a.I.L);
 for(const x of G){const {I}=x;let f=null;for(let ch=FL,i=0;i<ch.length&&!f;i++){const F=ch[i];if(Math.abs(cr(F.u,I.u))>SENK)continue;const t=[dot(I.a,F.u),dot(add(I.a,mul(I.u,I.L)),F.u)],lo=Math.min(...t),hi=Math.max(...t);if(Math.abs(dot(I.a,F.n)-F.v)<Math.min(I.T,F.T)*.5&&lo<F.hi+WANDMAX&&hi>F.lo-WANDMAX)f=F}
  if(f){f.W.push(x.w);const t=[dot(I.a,f.u),dot(add(I.a,mul(I.u,I.L)),f.u)];f.lo=Math.min(f.lo,...t);f.hi=Math.max(f.hi,...t)}
  else{let u=I.u;if(u[0]<-1e-6||Math.abs(u[0])<=1e-6&&u[1]<0)u=mul(u,-1);const n=[-u[1],u[0]],t=[dot(I.a,u),dot(add(I.a,mul(I.u,I.L)),u)];f={u,n,v:dot(I.a,n),T:I.T,lo:Math.min(...t),hi:Math.max(...t),W:[x.w],E:[]};FL.push(f)}
  von.set(x.w,f)}
 for(const R of RR)for(const e of R.E){if(!e.w||e.bg||e.L<.02||!von.has(e.w))continue;const F=von.get(e.w),N=R.E.length,s=dot(e.n,F.n)>0?1:-1,a=dot(e.a,F.u),b=dot(e.b,F.u),q=(x,r)=>Math.abs(dot(x.u,e.u))<.01&&dot(x.u,e.n)*r>0?x.L:0;
  const m=mul(add(e.a,e.b),.5);let tief=9;for(const x of R.E){if(x===e)continue;const d=cr(e.n,x.u);if(Math.abs(d)<1e-6)continue;const w=sub(x.a,m),k=cr(w,x.u)/d,j=cr(w,e.n)/d;if(k>.05&&j>=0&&j<=x.L)tief=Math.min(tief,k)}
  F.E.push({e,R,s,v:dot(e.a,F.n),t0:Math.min(a,b),t1:Math.max(a,b),va:q(R.E[(e.i+N-1)%N],-1),vb:q(R.E[(e.i+1)%N],1),tief})}
 // Fassade: nur auf einer Seite Räume
 for(const F of FL)F.aussen=F.E.length>0&&new Set(F.E.map(x=>x.s)).size===1&&F.W.some(istAussen);
 return FL}

/* ---------- Schrift und Hindernisse (in Metern) ---------- */
const FS=()=>C.pm(2.2),breite=t=>String(t).replace(/<[^>]*>/g,'').length*FS()*.56;
// Rechteck in Richtung u: Mitte c, halbe Länge a, halbe Höhe b
const box=(c,u,a,b)=>({c,u,a,b});
// Schräg stehende Treppen und Möbel: nicht der Kasten zählt, sondern der Umriss (nur für die Gradzahl)
function umriss(h,b){if(h.U===undefined){const o=C.svg.getBoundingClientRect(),U=h.e.isConnected?C.masszahl.huelle(h.e,[o.left,o.top]):null;h.U=U&&U.map(q=>C.S2W(q[0],q[1]))}if(!h.U)return true;
 const v=[-b.u[1],b.u[0]],K=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>add(b.c,add(mul(b.u,i*b.a),mul(v,j*b.b)))),X=[b.u,v];h.U.forEach((q,i)=>{const d=sub(h.U[(i+1)%h.U.length],q);X.push([-d[1],d[0]])});
 return X.every(x=>{const A=K.map(q=>dot(q,x)),B=h.U.map(q=>dot(q,x));return Math.max(...A)>Math.min(...B)&&Math.min(...A)<Math.max(...B)})}
const LUFT=()=>FS()*.18;// Abstand zwischen zwei Beschriftungen
function treffen(A,B){for(const ax of [A.u,[-A.u[1],A.u[0]],B.u,[-B.u[1],B.u[0]]]){const r=o=>Math.abs(dot(o.u,ax))*o.a+Math.abs(cr(o.u,ax))*o.b;if(Math.abs(dot(sub(B.c,A.c),ax))>=r(A)+r(B)-1e-4)return false}return true}
const linie=(p,q)=>box(mul(add(p,q),.5),nrm(sub(q,p)),dist(p,q)/2,.001);
// Fläche, die eine Tür beim Öffnen braucht, und die Seite, auf die sie aufgeht (Vorzeichen auf I.n)
function schwenk(o,I){const n=I.ly.length,g=o.swing==='out'?-1:1,f=g>0?I.d[0]:I.d[n];return{g,b:box(C.pt(I,o.t,f+g*o.w/2),I.u,o.w/2,o.w/2)}}
// Türgrösse am Türblatt (Breite über Höhe): je nach Massstab und Zargenart aus Kern oder Modul, immer mit data-tx="o:<id>:w"
// mod:leibung am Türblatt steht der Durchgang, in der Kette das Rohmass: beides bleibt
const eigen=id=>{const o=C.M.open.find(o=>o.id===id);return!!(o&&C.tuerZu&&C.tuerZu(o).w)};
const brueche=svg=>[...svg.querySelectorAll('[data-tx^="o:"][data-tx$=":w"]')].filter(t=>!t.closest('[data-innen]')).map(t=>({t,g:t.closest('g'),id:t.getAttribute('data-tx').split(':')[1]}));
const HIND=new Set(['symb','ebk','bib','stair','stuetzen','forms','kamin','moebel']);
// am Bildschirm gezeichnete Apparate, Treppen und Raumstempel als Rechtecke in Metern
function hindernisse(lv){const out=[],svg=C.svg;for(const q of C.M.secs||[])if(q.a&&q.b)out.push({...linie(q.a,q.b),art:'schnitt'});
 // First läuft als Strichpunktlinie durch den obersten Grundriss: keine Zahlenreihe darauf
 {const RG=lv===C.M.levels[C.M.levels.length-1].id&&C.roofGeo?C.roofGeo():null;if(RG&&RG.typ==='sattel'&&!RG.d4f&&isFinite(RG.cm)){const W=(s,c)=>RG.X?[s,c]:[c,s];out.push({...linie(W(RG.s0,RG.cm),W(RG.s1,RG.cm)),art:'schnitt'})}}
 if(!svg||lv!==C.M.cur)return out;const sr=svg.getBoundingClientRect(),VR=C.VROT||0;
 const nimm=(el,art,p=0)=>{const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return;const a=C.S2W(r.left-sr.left-p,r.top-sr.top-p),b=C.S2W(r.right-sr.left+p,r.bottom-sr.top+p);if(VR)return;
  out.push({...box(mul(add(a,b),.5),[1,0],Math.abs(b[0]-a[0])/2,Math.abs(b[1]-a[1])/2),art})};
 for(const e of svg.querySelectorAll('[data-id]')){const id=e.getAttribute('data-id'),k=C.kindOf(id);if(!HIND.has(k))continue;const el=C.findAny(id);if(el&&el.lv&&el.lv!==lv)continue;const n=out.length;nimm(e,'ding');if(out.length>n&&C.masszahl)out[n].e=e}
 for(const r of C.M.rooms){if(r.lv!==lv)continue;const nm=svg.querySelector(`[data-tx="r:${r.id}:name"]`);if(!nm)continue;let g=nm.closest('g[pointer-events="none"]');if(!g||!g.contains(nm)||g.querySelector('[data-id]'))g=nm;nimm(g,'stempel',2*C.ruhelage.k())}
 for(const e of svg.querySelectorAll('[data-bdf]'))nimm(e,'ding');
 for(const e of svg.querySelectorAll('text'))if(/[A-Za-z]{2}/.test(e.textContent)&&!e.closest('[data-id],[data-tx],[data-autodim],[data-innen],.hint,.sheet,defs')&&!(e.parentNode.querySelector&&e.parentNode!==svg&&e.parentNode.querySelector('[data-tx^="r:"]')))nimm(e,'text',C.ruhelage.k());
 for(const {t,g,id} of brueche(svg)){const n=out.length;nimm(g&&g.contains(t)&&!g.getAttribute('data-id')?g:t,'bruch',C.ruhelage.k());if(out.length>n&&!eigen(id))/* mod:leibung steht auch neben der Kette */out[n].oid=id}
 return out}

/* ---------- Anordnen ---------- */
const HCACHE=new Map();
function sig(lv,HI){const M=C.M,L=x=>x.lv===lv;return JSON.stringify([C.scale,C.massAbst().wand,lv,M.pv,M.av,M.walls.filter(L).map(w=>[w.id,w.type,w.a,w.b,w.ab,w.bg]),M.rooms.filter(L).map(r=>[r.id,r.poly,r.name,r.lp]),
 M.open.map(o=>[o.id,o.wall,o.t,o.w,o.h,o.swing,o.hinge,o.kind]),M.dims.filter(L).map(d=>[d.pts,d.dir,d.base,d.ia]),(M.angs||[]).filter(L).map(a=>[a.r,a.L,a.s]),M.innenAus,HI.map(h=>[Math.round(h.c[0]*10),Math.round(h.c[1]*10),Math.round(h.a*10),Math.round(h.b*10),h.oid])])}
function layout(lv,ohneCache){/* mod:ruhelage beim Zoomen die gleichen Ketten, solange Wände, Räume und Öffnungen stimmen */const RL=C.ruhelage,s0=lv===C.M.cur&&!ohneCache?sig(lv,[]):null,m=s0&&RL.lesen('innen');if(m&&m.s===s0)return m.L;const fertig=L=>{if(s0)RL.merken('innen',{s:s0,L});return L};
 const HI=hindernisse(lv),s=sig(lv,HI),z=HCACHE.get(lv+'|'+C.scale);if(z&&z.s===s&&z.M===C.M&&!ohneCache)return fertig(z.L);C.joints();let L=[];try{L=rechnen(lv,HI)}catch(e){console.warn('innenmass',e)}
 HCACHE.set(lv+'|'+C.scale,{s,L,M:C.M});return fertig(L)}
/* ---------- Reicht die Vermassung? (mod/bestimmt.js) ---------- */
const gleichungen=lv=>system(C.M.walls.filter(w=>w.lv===lv&&!w.ab),{inf:infOf,ops:w=>C.opsOf(w).filter(o=>!o.ab),pt:C.pt,winkel:WINKEL});
// Aussenketten: Fusspunkte auf den wirklichen Punkt der Fassade legen (Ecke oder Leibung an derselben Stelle der Kette)
function aussenKetten(lv){const alt=C.autoDims.L;C.autoDims(lv);const L=C.autoDims.L;C.autoDims.L=alt;const N=[];
 for(const w of C.M.walls){if(w.lv!==lv||w.ab||w.bg||!istAussen(w))continue;const I=infOf(w),E=C.J.get(w.id),n=I.ly.length;if(!E||!E[0]||!E[1])continue;for(const e of [0,1])N.push(C.pt(I,E[e].lay[n-1][1],I.d[n]),C.pt(I,E[e].lay[0][0],I.d[0]));
  for(const o of C.opsOf(w))for(const q of [-1,1])N.push(C.pt(I,o.t+q*o.w/2,I.d[I.core+1]))}
 return L.filter(k=>k.fuss).map(k=>{const u=nrm(sub(k.B,k.A));return{key:k.key,u,pts:k.fuss.map(f=>{let b=null;for(const q of N){if(Math.abs(dot(sub(q,f),u))>.003)continue;const d=dist(q,f);if(!b||d<b.d)b={d,q}}return b?b.q:f})}})}
function pruefung(lv){C.joints();const S=gleichungen(lv),X=new Loeser();S.fest.forEach(r=>X.dazu(r));
 for(const K of aussenKetten(lv))S.kette(K.pts,K.u).forEach(r=>X.dazu(r));
 for(const d of C.M.dims)if(d.lv===lv){const G=C.chainGeo(d);S.kette(G.ts.map(t=>G.src(t)),G.u).forEach(r=>X.dazu(r))}
 for(const a of C.M.angs||[])if(a.lv===lv){const P=C.winkel.lagen(a);S.winkelMass(nrm(sub(P[0].L[1],P[0].L[0])),nrm(sub(P[1].L[1],P[1].L[0]))).forEach(r=>X.dazu(r))}
 for(const K of layout(lv))(K.art==='winkel'?S.winkelMass(nrm(sub(K.L[0][1],K.L[0][0])),nrm(sub(K.L[1][1],K.L[1][0]))):S.kette(K.pts,K.u)).forEach(r=>X.dazu(r));
 return[...S.soll].filter(j=>!X.kennt(j)).map(j=>S.V[j])}
const weg=()=>{const s=new Set(C.M.innenAus||[]);for(const d of C.M.dims)for(const k of d.ia||[])s.add(k);for(const a of C.M.angs||[])for(const k of a.ia||[])s.add(k);return s};

// endet die Wand rechtwinklig an der Fassade, läuft die Kette bis zu deren Aussenseite (wie im Werkplan)
function rand({F:{u}},p,d){const f=[...p.quer].find(x=>x&&x.aussen);if(!f||Math.abs(dot(f.u,u))>.01)return null;const w=f.W.find(w=>{const I=infOf(w),s=dot(sub(p.p,I.a),I.u);return s>-.6&&s<I.L+.6});if(!w)return null;
 const I=infOf(w),m=dot(I.a,u),t=m+d*I.T/2+dot(I.u,u)*dot(sub(p.p,I.a),I.u);return(t-p.t)*d>.02&&(t-p.t)*d<WANDMAX+.1?{t,p:add(p.p,mul(u,t-p.t)),rand:1}:null}
/* Was der Baumeister aus den Massen nicht bestimmen kann, kommt dazu, mit möglichst wenig Zahlen (Christian 24.12.2026). Zuerst ein weiterer Punkt in einer
   bestehenden Kette, dann eine weggelassene Kette, zuletzt ein eigenes kurzes Mass quer oder längs zur Wand. */
function ergaenzen(lv,W,gilt,RES,manuell,aus,RR){const S=gleichungen(lv),X=new Loeser(),neu=R=>R.forEach(r=>X.dazu(r));neu(S.fest);
 const punkte=K=>{const P=K.P.map(p=>p.p);if(!K.frei&&P.length){const a=rand(K,K.P[0],-1),b=rand(K,K.P[K.P.length-1],1);if(a)P.unshift(a.p);if(b)P.push(b.p)}return P};
 for(const K of aussenKetten(lv))neu(S.kette(K.pts,K.u));for(const {G} of manuell)neu(S.kette(G.ts.map(t=>G.src(t)),G.u));
 for(const a of C.M.angs||[])if(a.lv===lv){const P=C.winkel.lagen(a);neu(S.winkelMass(nrm(sub(P[0].L[1],P[0].L[0])),nrm(sub(P[1].L[1],P[1].L[0]))))}
 for(const R of RR)R.E.forEach((e,i)=>{const v=R.E[(i+R.E.length-1)%R.E.length];if(e.w&&v.w&&!e.bg&&!v.bg&&e.L>=.3&&v.L>=.3)neu(S.winkelMass(e.u,v.u))});
 for(const K of gilt)neu(S.kette(punkte(K),K.F.u));
 const offen=x=>[...S.soll].filter(j=>!x.kennt(j));let miss=offen(X);
 for(let runde=0;miss.length&&runde<25;runde++){const KAND=[];gilt.forEach((K,i)=>{if(K.voll&&!K.weg)KAND.push({K:K.voll(),i,p:0,z:K.P.length})});
  RES.forEach((K,i)=>{for(const k of K.voll?[K,K.voll()]:[K])if(k.P.length>1)KAND.push({K:k,p:.5,z:1})});
  for(const j of miss){const v=S.V[j],w=W.find(w=>w.id===v.w);if(w&&v.art==='seite')gilt.forEach((K,i)=>{const Z=K.weg?null:mitSeite(K,w);if(Z)KAND.push({K:Z,i,p:.1,z:K.P.length})});
   if(w&&!aus.has('q:'+w.id))(v.art==='seite'?querMass(w,W):laengsMass(w,W)).forEach(K=>KAND.push({K,p:.8,z:1}))}
  let best=null;for(const c of KAND){const x=new Loeser(X);let n=0;for(const r of S.kette(punkte(c.K),c.K.F.u))if(x.dazu(r))n++;if(!n)continue;const o=offen(x),g=miss.length-o.length;if(!g)continue;const wert=g/(c.K.P.length-c.z+c.p);if(!best||wert>best.wert+1e-9)best={...c,wert,x,o}}
  if(!best)break;if(best.i!==undefined)gilt[best.i]=best.K;else gilt.push(best.K);X.R=best.x.R;miss=best.o}}
// dieselbe Kette mit den beiden Seiten der Wand w, wo diese an ihr ansteht (z. B. Vorwand und Wand einzeln statt zusammen)
function mitSeite(K,w){const {F}=K,I=infOf(w),D=cr(I.u,F.u);if(K.frei||F.W.includes(w)||Math.abs(D)<.05)return null;const N=[];
 for(const [s,v] of new Map(F.E.map(x=>[x.s,x.v])))for(const d of [I.d[0],I.d[I.d.length-1]]){const q=C.pt(I,0,d),k=dot(I.u,F.n);if(Math.abs(k)<.05)continue;const a=(v-dot(q,F.n))/k;if(a<-.03||a>I.L+.03)continue;const p=add(q,mul(I.u,a));N.push({t:dot(p,F.u),p,s:new Set([s]),quer:new Set([w])})}
 const A=K.P.slice();for(const z of N)if(z.t>A[0].t&&z.t<A[A.length-1].t&&!A.some(q=>Math.abs(q.t-z.t)<.004))A.push(z);if(A.length===K.P.length)return null;A.sort((a,b)=>a.t-b.t);return{...K,P:A}}
// kurzes Mass quer zur Wand: Dicke, dazu der Abstand zur nächsten gleichlaufenden Wand
function querMass(w,W){const I=infOf(w),n=I.n,out=[],lage=q=>dot(q,n),f0=lage(C.pt(I,0,I.d[0])),f1=lage(C.pt(I,0,I.d[I.d.length-1])),[lo,hi]=[Math.min(f0,f1),Math.max(f0,f1)],mk=(T,F)=>{T=[...T].sort((a,b)=>a-b);const u=n,m=[-n[1],n[0]],P=T.map(t=>({t,p:add(mul(u,t),mul(m,F[0])),s:new Set([1]),quer:new Set()}));out.push({F:{u,n:m,T:0,E:[],W:[w]},P,O:[],l:T[T.length-1]-T[0],frei:F,key:'q:'})};
 const m=[-n[1],n[0]],ST=[.5,.3,.7,.15,.85].map(k=>C.pt(I,I.L*k,0)),alle=ST.map(q=>dot(q,m));mk([lo,hi],alle);
 for(const d of [-1,1]){const N=new Map();for(const q of ST){let b=null;for(const y of W){if(y===w||y.bg)continue;const J=infOf(y);if(Math.abs(cr(J.u,I.u))>SENK)continue;const s=dot(sub(q,J.a),J.u);if(s<0||s>J.L)continue;for(const k of [J.d[0],J.d[J.d.length-1]]){const t=lage(C.pt(J,s,k)),a=d>0?t-hi:lo-t;if(a>.02&&a<15&&(!b||a<b.a))b={a,t}}}if(b){const k=b.t.toFixed(3);if(!N.has(k))N.set(k,{t:b.t,F:[]});N.get(k).F.push(dot(q,m))}}
  for(const {t,F} of N.values()){mk([t,d>0?hi:lo],F);mk([t,lo,hi],F)}}
 return out}
// Masslinie einer Wand ohne Raum daneben: Enden und Öffnungen
function laengsMass(w,W){const I=infOf(w),E=C.J.get(w.id),u=I.u,n=I.n,P=[],nl=I.ly.length,p=(q,o)=>{const t=dot(q,u);if(!P.some(x=>Math.abs(x.t-t)<.004))P.push({t,p:q,s:new Set([1,-1]),quer:new Set(),o})};
 for(const e of [0,1]){if(E&&E[e]){p(C.pt(I,E[e].lay[0][0],I.d[0]));p(C.pt(I,E[e].lay[nl-1][1],I.d[nl]))}else p(C.pt(I,e?I.L:0,0))}
 const O=C.opsOf(w).filter(o=>!o.ab).map(o=>{const h=[o.t-o.w/2,o.t+o.w/2];h.forEach(s=>p(C.pt(I,s,0),{o}));const t=h.map(s=>dot(C.pt(I,s,0),u));return{o,w,t0:Math.min(...t),t1:Math.max(...t),fl:0}});P.sort((a,b)=>a.t-b.t);if(P.length<2)return[];
 // dazu wahlweise der Abstand vom Wandende zur nächsten Wand in dieser Richtung
 const mk=P=>{const A=P[0],B=P[P.length-1];return{F:{u,n,T:I.T,W:[w],E:[1,-1].map(s=>({s,v:dot(I.a,n)+s*I.T/2,t0:A.t,t1:B.t,tief:3,va:9,vb:9,e:{a:A.p,b:B.p}}))},P,O,l:B.t-A.t,key:'q:'}},out=[mk(P)];
 for(const d of [-1,1]){const q=C.pt(I,d>0?I.L:0,0),v=mul(u,d);let b=null;for(const y of W){if(y===w||y.bg)continue;const J=infOf(y),k=cr(v,J.u);if(Math.abs(k)<.3)continue;for(const f of [J.d[0],J.d[J.d.length-1]]){const z=sub(C.pt(J,0,f),q),a=cr(z,J.u)/k,s=cr(z,v)/k;if(a>.02&&a<15&&s>-.02&&s<J.L+.02&&(!b||a<b))b=a}}
  if(b){const x=add(q,mul(v,b)),z={t:dot(x,u),p:x,s:new Set([1,-1]),quer:new Set()};out.push(mk(d<0?[z,...P]:[...P,z]))}}
 return out}

function rechnen(lv,HI){const mst=C.scale;if(mst>100)return[];const gross=mst<=50,RR=raeume(lv),pm=C.pm,fs=FS(),out=[],aus=weg();
 const W=C.M.walls.filter(w=>w.lv===lv&&!w.ab),texte=[],linien=[];
 const tueren=[];for(const w of W){const I=infOf(w);for(const o of C.opsOf(w))if(o.kind==='tuer'&&!o.ab)tueren.push({o,w,I,...schwenk(o,I)})}
 const inKette=new Set();
 const kostenText=(b0,genau)=>{const b=box(b0.c,b0.u,b0.a+LUFT(),b0.b+LUFT());let k=0;for(const t of texte)if(treffen(t,b))k+=6;for(const l of linien)if(treffen(l,b))k+=1.2;for(const h of HI)if(treffen(h,b)&&(!genau||!h.e||umriss(h,b)))k+=h.oid&&inKette.has(h.oid)?0:{stempel:8,bruch:6,schnitt:4,text:5}[h.art]||2.5;for(const t of tueren)if(treffen(t.b,b))k+=1.2;return k};
 const eng=pm(5.5);// zwei gleichlaufende Masslinien nie dicht aufeinander
 const kostenLinie=l=>{let k=0;for(const m of linien)if(Math.abs(cr(m.u,l.u))<SENK&&Math.abs(cr(l.u,sub(m.c,l.c)))<eng&&Math.abs(dot(l.u,sub(m.c,l.c)))<m.a+l.a-.05)k+=6;for(const t of texte)if(treffen(t,l))k+=1.2;for(const h of HI)if(treffen(h,l))k+=h.oid&&inKette.has(h.oid)?0:{stempel:7,bruch:4,schnitt:0,text:1.5}[h.art]??.8;return k};
 const manuell=C.M.dims.filter(d=>d.lv===lv).map(d=>({d,G:C.chainGeo(d)}));

 /* 1. Je Wand eine Masslinie, parallel zur Wand (Christian 24.12.2026: «ich muss pro Wand eine Masslinie haben und diese soll die Eckpunkte
       vermassen»). Eine Wandflucht = alle Wände auf derselben Linie, auch über einen Stoss hinweg. Masspunkte: die Raumecken beider Wandseiten
       (so stehen auch die Dicken der anstossenden Wände in der Kette) und bis 1:50 die Öffnungen der Innenwände. */
 const FAM=[];const fam=u=>{const a=mod(Math.atan2(u[1],u[0]),Math.PI/2);let f=FAM.find(x=>{const d=Math.abs(x.a-a);return Math.min(d,Math.PI/2-d)<.0018});if(!f){f={a,L:0};FAM.push(f)}return f};
 for(const R of RR)for(const e of R.E)if(!e.bg)fam(e.u).L+=e.L;
 const vorwand=F=>!!F&&F.W.every(istVorwand);// Vorwand oder Installationsstummel: vermasst nur, was sonst unbestimmt bliebe (RES)
 const FL=fluchten(W,RR),KK=[],RES=[];
 for(const F of FL){const vor=vorwand(F);if(vor&&!gross)continue;const VW=[],weg=F.W.some(w=>aus.has('m:'+w.id));const {u,n}=F,P=[];
  const punkt=(p,x)=>{const t=dot(p,u),z=P.find(q=>Math.abs(q.t-t)<.004);if(z){if(x.o)z.o=x.o;else{z.quer.add(x.quer);z.s.add(x.s)}return}P.push({t,p,s:new Set([x.s]),quer:new Set(x.quer!==undefined?[x.quer]:[]),o:x.o})};
  for(const {e,R,s} of F.E){const N=R.E.length,v=R.E[(e.i+N-1)%N],x=R.E[(e.i+1)%N];const ecke=(p,y)=>{const f=y.w?FL.von.get(y.w):null;if(!vorwand(f))punkt(p,{s,quer:f});else if(gross)VW.push([p,{s,quer:f}])};ecke(e.a,v);ecke(e.b,x)}
  if(P.length+VW.length<2)continue;
  const O=[],gerade=Math.min(Math.abs(u[0]),Math.abs(u[1]))<.001;if(gross)for(const w of F.W){if(gerade&&istAussen(w))continue;// gedämmte Wand an der Loggia: ihre Öffnungen stehen schon in der Aussenkette
   const I=infOf(w);for(const o of C.opsOf(w)){if(o.ab||aus.has('o:'+o.id))continue;const m=dot(C.pt(I,o.t,0),u);
    if(![1,-1].every(s=>F.E.some(x=>x.s===s&&x.t0<m&&x.t1>m)))continue;// Öffnung in der Fassade: steht in der Aussenkette
    const h=[o.t-o.w/2,o.t+o.w/2].map(s=>C.pt(I,s,0));O.push({o,w,t0:Math.min(...h.map(q=>dot(q,u))),t1:Math.max(...h.map(q=>dot(q,u))),fl:o.kind==='tuer'?(o.swing==='out'?-1:1)*Math.sign(dot(I.n,n)):0});h.forEach(q=>punkt(q,{o}))}}
  P.sort((a,b)=>a.t-b.t);const l=P.length?P[P.length-1].t-P[0].t:0,K={F,P,O,l,weg};
  if(VW.length)K.voll=()=>{const A=P.map(p=>({...p,s:new Set(p.s),quer:new Set(p.quer)}));for(const [p,x] of VW){const t=dot(p,u),z=A.find(q=>Math.abs(q.t-t)<.004);if(z){z.s.add(x.s);z.quer.add(x.quer)}else A.push({t,p,s:new Set([x.s]),quer:new Set([x.quer])})}
   A.sort((a,b)=>a.t-b.t);return{...K,P:A,l:A[A.length-1].t-A[0].t,voll:null}};
  if(vor||P.length<2||l<.6&&!O.length){if(gross&&!weg)RES.push(K);continue}if(!gross&&l<1)continue;KK.push(K)}
 // schiefe Querwand: ihre Ecken auf beiden Wandseiten sind um den Verschnitt versetzt (3 cm). Es zählt nur die Ecke auf der Seite der Masslinie.
 const seite=(K,s)=>K.P.filter(p=>p.o||p.s.has(s)||!K.P.some(q=>q!==p&&!q.o&&q.s.has(s)&&[...p.quer].some(x=>x&&q.quer.has(x)&&Math.abs(q.t-p.t)<K.F.T*Math.abs(dot(x.u,K.F.u)/(cr(x.u,K.F.u)||1))+.01)));
 // Kein Mass doppelt: Stehen alle Ecken einer Wand schon in einer parallelen Kette, von denselben Querwänden, braucht sie keine eigene.
 KK.sort((a,b)=>b.O.length*2+b.P.length-a.O.length*2-a.P.length||b.l-a.l);
 const gilt=[];for(const K of KK){const {u,n}=K.F;
  if(gross&&!K.O.length&&gilt.some(G=>Math.abs(cr(G.F.u,u))<SENK&&K.P.every(p=>G.P.some(q=>Math.abs(q.t-p.t)<.006&&[...p.quer].some(x=>q.quer.has(x)))))){if(!K.weg)RES.push(K);continue}
  if(K.weg){gilt.push(K);continue}// gelöscht oder von Hand gesetzt: springt nicht auf die Wand gegenüber
  const v=dot(K.F.E[0].e.a,n);if(manuell.some(({G})=>{if(Math.abs(cr(G.u,u))>SENK||Math.abs(dot(G.on(0),n)-v)>1.2)return false;const s=dot(G.u,u)>0?1:-1;return K.P.every(p=>G.ts.some(t=>Math.abs(t*s-p.t)<.004))}))continue;
  gilt.push(K)}
 if(gross&&RR.length)ergaenzen(lv,W,gilt,RES,manuell,aus,RR);
 for(const {G} of manuell){if(G.ts.length<2)continue;linien.push(linie(G.on(G.ts[0]),G.on(G.ts[G.ts.length-1])));for(let i=1;i<G.ts.length;i++)texte.push(box(add(mul(add(G.on(G.ts[i-1]),G.on(G.ts[i])),.5),mul(oben(G.u),fs*.7)),G.u,breite(C.fmD(G.ts[i]-G.ts[i-1]))/2,fs/2))}
 // Lage: 6 bis 24 mm neben der Wand auf der Seite, wo Linie und Zahlen am wenigsten verdecken; gern auf einer Linie mit der Kette im Nachbarraum
 const fertigK=[],schon=[];if(!gross)for(const K of gilt)if(K.weg)for(let i=1;i<K.P.length;i++)schon.push({u:K.F.u,a:K.P[i-1].t,b:K.P[i].t});
 for(const K of gilt){if(K.weg)continue;const {F,O}=K,{u,n}=F;let best=null;
  for(const s of K.frei?[1]:[1,-1]){const P=K.frei?K.P:seite(K,s),A=P[0],B=P[P.length-1];const S=K.frei?[{s:1,v:0,t0:A.t,t1:B.t,tief:9}]:F.E.filter(x=>x.s===s);if(!S.length)continue;const fehlt=Math.max(0,K.l-S.reduce((a,x)=>a+x.t1-x.t0,0)-.7);
   const v0=s*Math.max(...S.map(x=>s*x.v)),tief=Math.min(...S.map(x=>x.tief));const VV=K.frei||[6,8,10,13,16,20,24,28,33].map(mm=>v0+s*Math.min(pm(mm*C.massAbst().wand/15),tief*(gross?.8:.55)));
   if(!K.frei)for(const z of fertigK)if(Math.abs(cr(z.u,u))<SENK&&(z.v-v0)*s>pm(5)&&(z.v-v0)*s<Math.min(pm(30),tief*.9)&&(Math.abs(z.t1-A.t)<WANDMAX||Math.abs(z.t0-B.t)<WANDMAX))VV.push(z.v);
   for(const v of new Set(VV)){const Q=t=>add(mul(u,t),mul(n,v));let k=(K.frei?0:Math.abs(v-v0)/pm(1)*.1)+fehlt*3+kostenLinie(linie(Q(A.t),Q(B.t)));
    if(fertigK.some(z=>z.v===v&&Math.abs(cr(z.u,u))<SENK))k-=2;
    if(!K.frei)for(const z of fertigK)if(Math.abs(cr(z.u,u))<SENK&&z.t0<B.t-.1&&z.t1>A.t+.1&&((z.v-v0)*(z.v-v)<0||(v-z.v0)*(v-z.v)<0))k+=8;// jede Masslinie näher bei ihrer Wand als die der Wand gegenüber
    for(const o of O){if(o.fl===s)k+=1.2;if(o.o.h)k+=kostenText(box(add(Q((o.t0+o.t1)/2),mul(oben(u),-fs*.7)),u,breite(C.fmD(o.o.h))/2,fs/2))}
    for(let i=1;i<P.length;i++){const l=P[i].t-P[i-1].t,b=breite(C.fmD(l));if(gross||b<l)k+=kostenText(box(add(Q((P[i].t+P[i-1].t)/2),mul(oben(u),fs*.7)),u,Math.min(b,Math.max(l,fs))/2,fs/2))}
    if(!best||k<best.k)best={k,v,s,Q,v0:K.frei?v:v0,P}}}
  if(!best)continue;const {Q,v,s,v0,P}=best,A=P[0],B=P[P.length-1];for(const o of O)inKette.add(o.o.id);
  const T=P.map(p=>({t:p.t,p:K.frei?Q(p.t):p.p})),seg=[];
  if(gross&&!K.frei)for(const [p,d] of [[A,-1],[B,1]]){const z=rand(K,p,d);if(z)d<0?T.unshift(z):T.push(z)}
  const raum=(a,b)=>F.E.some(x=>x.t0<(a+b)/2&&x.t1>(a+b)/2&&x.s===s);
  for(let i=1;i<T.length;i++){const a=T[i-1],b=T[i],l=b.t-a.t,o=O.find(o=>Math.abs(o.t0-a.t)<.004&&Math.abs(o.t1-b.t)<.004),z={a:Q(a.t),b:Q(b.t),o:o&&o.o,art:o?'oeff':raum(a.t,b.t)&&!a.rand&&!b.rand?'raum':'dicke'};if(!gross&&(breite(C.fmD(l))>l||schon.some(x=>Math.abs(cr(x.u,u))<SENK&&Math.abs(x.a-a.t)<.03&&Math.abs(x.b-b.t)<.03)))continue;seg.push(z)}
  if(!seg.length)continue;if(!gross)for(const z of seg)schon.push({u,a:dot(z.a,u),b:dot(z.b,u)});// 1:100: ein Raummass nur einmal, auch wenn zwei Wände es begrenzen
  // Hilfslinie von der Wand zur Masslinie, wo dort keine Querwand steht
  const hilfs=P.filter(p=>!K.frei&&!p.o&&seg.some(z=>[z.a,z.b].some(q=>Math.abs(dot(q,u)-p.t)<.001))).map(p=>[p,!F.E.some(x=>x.s===s&&[[x.e.a,x.va],[x.e.b,x.vb]].some(([q,y])=>Math.abs(dot(q,u)-p.t)<.004&&y>=Math.abs(v-v0)-.01))]).filter(x=>x[1]).map(([p])=>[add(mul(u,p.t),mul(n,Math.abs(v-v0)>pm(9)?v-s*pm(6):v0)),Q(p.t)]);// weit weg nur kurz, sonst läuft sie durch Stempel und Möbel
  fertigK.push({u,v,v0,t0:T[0].t,t1:T[T.length-1].t});
  setzen({art:'kette',keys:F.W.map(w=>(K.key||'m:')+w.id),u,seg,tuer:O.length>0,pts:T.map(q=>q.p),hilfs})}

 /* 2. Jeder Winkel, der nicht 90° ist: ohne Angabe gilt rechtwinklig (Christian 26.12.2026). Je Paar zweier Wände einmal, am T-Stoss ergibt sich
       der zweite Winkel aus dem ersten. */
 const PA=new Map(),hand=new Set((C.M.angs||[]).filter(a=>a.lv===lv&&a.r).map(a=>a.r.map(x=>x&&x.id).sort().join(':')));
 for(const R of RR)R.E.forEach((e,i)=>{const v=R.E[(i+R.E.length-1)%R.E.length];if(e.bg||v.bg||!e.w||!v.w||e.w===v.w||e.L<.3||v.L<.3)return;if(Math.abs(dot(e.u,v.u))<=WINKEL||Math.abs(cr(e.u,v.u))<=WINKEL)return;
  const inn=Math.PI-Math.atan2(cr(v.u,e.u),dot(v.u,e.u)),key='w:'+[v.w.id,e.w.id].sort().join(':');if(aus.has(key)||hand.has(key.slice(2)))return;
  if(!PA.has(key))PA.set(key,[]);PA.get(key).push({v,e,key,inn:inn/DEG,X:e.a})});
 // bester Bogen für eine Ecke; über 180° (einspringende Ecke) der gleich grosse Gegenwinkel im Raum
 const bogen=k=>{let best=null;const um=k.inn>180?-1:1,d1=mul(k.v.u,-um),d2=mul(k.e.u,um),a1=Math.atan2(d1[1],d1[0]);let da=Math.atan2(d2[1],d2[0])-a1;da=mod(da+Math.PI,2*Math.PI)-Math.PI;
  for(const mm of [9,12,14,16,18,20,22,24,26,28,30,32,34,36,40]){const r=pm(mm);if(r>Math.min(k.v.L,k.e.L)*.9)continue;
   for(const f of [.5,.35,.65,.22,.78]){const m=[Math.cos(a1+da*f),Math.sin(a1+da*f)],tp=add(k.X,mul(m,r+fs)),q=[-m[1],m[0]],b=box(tp,q,breite('00.00°')/2,fs/2),t=kostenText(b,true),c=t+mm*.06+Math.abs(f-.5)*2+(k.inn<30?1:0);if(!best||c<best.c)best={c,t,k,r,b,um,f}}}return best};
 const winkel=({k,r,b,um,f})=>{texte.push(b);out.push({art:'winkel',keys:[k.key],r:[{k:'w',id:k.v.w.id,f:k.v.f},{k:'w',id:k.e.w.id,f:k.e.f}],L:[[k.v.a,k.v.b],[k.e.a,k.e.b]],s:[-um,um],rad:r,f})};
 // Aussenwände zuerst, dann die Innenwände, jeweils an der freiesten Seite
 const aw=K=>K.some(k=>istAussen(k.v.w)&&istAussen(k.e.w));
 // Vorwand und Wand dahinter (oder zwei Vorwände an derselben Wand) treffen dieselbe Wand im gleichen Winkel: eine Angabe reicht
 const vw=w=>/^VW/.test(w.type),da=[],GL=[...PA.values()].sort((a,b)=>aw(b)-aw(a)||K_vw(a)-K_vw(b));function K_vw(K){return vw(K[0].v.w)||vw(K[0].e.w)}
 const wie=(K,G)=>K.some(k=>G.some(g=>dist(k.X,g.X)<1&&[[k.v,k.e],[k.e,k.v]].some(([a,b])=>vw(a.w)&&[[g.v,g.e],[g.e,g.v]].some(([c,d])=>b.w===d.w&&Math.abs(cr(a.u,c.u))<=WINKEL))));
 for(const K of GL){if(K_vw(K)&&da.some(G=>wie(K,G)))continue;da.push(K);let best=null;for(const k of K){const x=bogen(k);if(x&&(!best||x.c<best.c))best=x}if(best)winkel(best)}
 return out;

 // Texte festlegen: passt die Zahl nicht in ihr Feld, steht sie unter der Linie (wie im Büroplan)
 function setzen(K){let tief=false;for(const s of K.seg){const l=dist(s.a,s.b);s.t=C.fmD(l);const eng=breite(s.t)>l*1.02&&!s.o;s.unten=eng&&!tief;tief=s.unten;
   if(s.o)s.h=C.fmD(s.o.h);const m=mul(add(s.a,s.b),.5),ob=oben(K.u);texte.push(box(add(m,mul(ob,s.unten?-fs*.7:fs*.7)),K.u,breite(s.t)/2,fs/2));if(s.h)texte.push(box(add(m,mul(ob,-fs*.7)),K.u,breite(s.h)/2,fs/2))}
  const A=K.seg[0].a,B=K.seg[K.seg.length-1].b;linien.push(linie(A,B));K.a=A;K.b=B;out.push(K)}}
// Richtung «über der Linie», so wie dimSeg die Zahl dreht (senkrechte Zahl steht rechts der Linie)
function oben(u){const a=mod(Math.atan2(u[1],u[0])/DEG+90+1e-6,180)-90-1e-6;return[-Math.sin(a*DEG),Math.cos(a*DEG)]}
const istVorwand=w=>/^VW/.test(w.type);
function istAussen(w){const T=C.WT[w.type];return !!T&&(T.aw||T.layers.some(l=>l[0]==='daemm'))}

/* ---------- Zeichnen: nach dem Kern in den Plan gelegt, vor den gesetzten Ketten ---------- */
let WAHL=null;// gewähltes automatisches Mass: {lv, keys}
const gewaehlt=(K,lv)=>!!(WAHL&&WAHL.lv===lv&&K.keys.join()===WAHL.keys.join());
function kSvg(K,i,on){const c=on?'#0a84ff':C.massF();let o='';
 if(K.art==='winkel'){const g=C.winkel.geo(K.L[0],K.L[1],K.s,K.rad);if(!g)return'';g.f=K.f;const pt=[];for(let j=0;j<=16;j++){const t=g.t1+g.dt*j/16;pt.push(C.W2S(add(g.X,[Math.cos(t)*g.rad,Math.sin(t)*g.rad])).map(v=>v.toFixed(1)).join(','))}
  return `<g data-iawinkel="${C.winkel.zahl(g.wert)}">${C.winkel.angSvg(g,K.L.map(L=>({L})),c,null,true)}<polyline data-iahit="${i}" class="grip" points="${pt.join(' ')}" fill="none" stroke="transparent" stroke-width="12" style="cursor:move"/></g>`}
 for(const s of K.seg){let z=C.dimSeg(s.a,s.b,null,null,c,s.t,s.h||'');
  if(s.unten)z=z.replace(/(<text [^>]*?) y="[-\d.]+"/,(m,a)=>`${a} y="${(Math.max(7,C.T(2.2))*1.05).toFixed(1)}"`);
  z=z.replace(/<line /g,'<line pointer-events="none" ');// Klick geht auf die breite Trefferlinie darunter
  if(s.art==='dicke')z=z.replace('<text ',`<text stroke="#fff" stroke-width="${(Math.max(7,C.T(2.2))*.3).toFixed(1)}" stroke-linejoin="round" paint-order="stroke" `);// Wandstärke lesbar auf der Schraffur
  if(s.o){let k=0;const r=eigen(s.o.id)?'r':'';z=z.replace(/<text /g,()=>`<text data-tx="o:${s.o.id}:${r}${k++?'h':'w'}" `)}
  o+=z}
 for(const [p,q] of K.hilfs||[]){const v=nrm(sub(q,p)),a=C.W2S(add(p,mul(v,C.pm(1.5)))),b=C.W2S(add(q,mul(v,C.pm(1.2))));o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${C.lw(.1)}"/>`}
 const A=C.W2S(K.a),B=C.W2S(K.b);
 return `<g data-iakette="${K.tuer?'tuer':'raum'}" data-iakey="${K.keys[0]}"><line data-iahit="${i}" class="grip" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="transparent" stroke-width="10" style="cursor:move"/>${o}</g>`}
// Lage im Bild: gleich nach den Aussenmassen, alles Bedienbare (Schnitt, Marken, Hilfsmasse, Griffe) bleibt darüber
const OBEN='[data-ed="ol"],[data-ed="or"],[data-ed="ow"],[data-b2ed],[data-m2ed],[data-amed],[data-k3ang]';
function einreihen(g,au){const L=[...C.svg.children];au.after(g);
 let nach=g;for(const e of L)if((e.matches(OBEN)||e.querySelector(OBEN))&&(e.compareDocumentPosition(g)&Node.DOCUMENT_POSITION_FOLLOWING)){nach.after(e);nach=e}}
// Wem gilt der Klick? Zahl unter der breiten Trefferlinie des Schnitts: der Zahl. Masslinie über einer Marke oder einem Griff: der Marke. Rechtsklick auf eine Masslinie: dem Bauteil darunter.
const MARKE='[data-ka],[data-detref],[data-grip],[data-ed],[data-door],[data-zg],'+OBEN;
// Dachkante gleich neben einer Aussenkette: der Klick gilt dem Dach, ausser er trifft die Masslinie genau (2 px)
function genau(e,l){const m=l.getScreenCTM(),P=k=>new DOMPoint(+l.getAttribute('x'+k),+l.getAttribute('y'+k)).matrixTransform(m),a=P(1),b=P(2),dx=b.x-a.x,dy=b.y-a.y;return Math.abs(dx*(e.clientY-a.y)-dy*(e.clientX-a.x))/(Math.hypot(dx,dy)||1)<=2}
// Möbel/Küche unter einem Innenmass gehen vor (die Masslinie läuft durch den ganzen Raum und lässt sich daneben anfassen); die Zahl selbst bleibt anklickbar
function symVor(x,e,t){const s=t.closest('[data-iahit]')&&x.closest('[data-sym]'),d=s&&x.closest('[data-id]');return !!d&&(d.dataset.id===C.sel||t.tagName==='line')}
// kurzes Mass quer über eine Wand: der Klick auf die Wand meint die Wand, die Zahl das Mass
function wandVor(x,t){const g=t.tagName==='line'&&t.closest('[data-iakey^="q:"]'),d=g&&x.closest('[data-id]');return !!d&&C.kindOf(d.dataset.id)==='wall'}
// genau auf der Schnittlinie (2 px) gilt der Klick dem Schnitt, auch wenn weit weg eine Zahl daneben bis an die Linie reicht
function aufSchnitt(e,t){const l=t.closest('[data-sec]').querySelector('polyline');if(!l)return false;const m=l.getScreenCTM(),P=[...l.points].map(q=>new DOMPoint(q.x,q.y).matrixTransform(m));
 return P.some((b,i)=>{if(!i)return false;const a=P[i-1],dx=b.x-a.x,dy=b.y-a.y,k=Math.max(0,Math.min(1,((e.clientX-a.x)*dx+(e.clientY-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(e.clientX-a.x-dx*k,e.clientY-a.y-dy*k)<=2})}
H.start.push(()=>H.down.unshift(e=>{const t=e.target;if(C.tool!=='sel'||!imPlan()||!t||!t.closest)return false;const inn=!!t.closest('[data-innen],[data-akhit]'),da=()=>document.elementsFromPoint(e.clientX,e.clientY),ziel=x=>{if(x)Object.defineProperty(e,'target',{value:x,configurable:true})};
 if(e.button===2&&inn)ziel(da().find(x=>!x.closest('[data-innen],[data-akhit]')));
 else if(e.button===0&&inn&&t.closest('[data-iahit],[data-akhit]'))ziel(da().find(x=>!x.closest('[data-innen],[data-akhit]')&&(x.closest(MARKE)||x.closest('[data-id="DACH"]')&&t.closest('[data-akhit]')&&!genau(e,t)||symVor(x,e,t)||wandVor(x,t))));
 else if(e.button===0&&t.closest('[data-sec]')&&t.tagName!=='text'&&!aufSchnitt(e,t))ziel(da().find(x=>x.tagName==='text'&&x.closest('[data-innen]')));
 return false}));
// Rechtsklick und Darüberfahren meinen das Bauteil unter dem Mass
(H.hitPick=H.hitPick||[]).unshift(e=>{if(!e||e.clientX==null||!imPlan())return undefined;if(e.button===0&&/down$/.test(e.type||'')){const t=e.target;if(!t||!t.closest)return undefined;if(t.closest('.d4hit'))return'DACH';const s=Object.hasOwn(e,'target')&&t.closest('[data-id]');return s&&(t.closest('[data-sym]')||C.kindOf(s.dataset.id)==='wall')?s.dataset.id:undefined}const L=document.elementsFromPoint(e.clientX,e.clientY);if(!L[0]||!L[0].closest('[data-innen],[data-akhit]'))return undefined;
 const x=L.find(y=>!y.closest('[data-innen],[data-akhit]')),g=x&&x.closest('[data-id]');return g?g.dataset.id:null});
let VOR=null;// Ketten mit übernommenen Massen beim letzten Zeichnen (gelöscht → bleiben weg)
function merken(){const m=new Map();for(const x of [...C.M.dims,...(C.M.angs||[])])if(x.ia)m.set(x.id,x.ia);VOR={M:C.M,m}}
H.planPost.push(lv=>{try{lv=lv||C.M.cur;if(C.M.dims.some(d=>d.auto))C.M.dims=C.M.dims.filter(d=>!d.auto);// frühere feste Innenmasse: ersetzt durch die laufenden
 if(!C.inVP)merken();
 const au=C.svg.querySelector('[data-autodim]');if(!au||!C.chains)return;
 const L=layout(lv);if(!L.length)return;const g=document.createElementNS(NS,'g');g.setAttribute('data-innen','1');g.innerHTML=L.map((K,i)=>kSvg(K,i,gewaehlt(K,lv))).join('');einreihen(g,au);// über der breiten Trefferlinie des Schnitts, sonst ist die Zahl nicht anklickbar
 // Türen in einer Kette tragen Breite und Höhe dort: nicht nochmals am Türblatt
 const drin=new Set(L.filter(K=>K.tuer).flatMap(K=>K.seg.filter(s=>s.o).map(s=>s.o.id)));
 for(const {t,g,id} of brueche(C.svg)){if(!drin.has(id)||!g)continue;if(eigen(id)){const r=g.querySelector('[data-dg]');if(r)r.remove();if(!/^LD /.test(t.textContent))t.insertBefore(document.createTextNode('LD '),t.firstChild);continue}const h=g.querySelector(`[data-tx="o:${id}:h"]`);if(g.contains(t))for(const x of [...g.children])if(x.tagName==='line')x.remove();t.remove();if(h)h.remove()}
}catch(e){console.warn('innenmass',e)}});

/* ---------- Bedienen: anklicken, ziehen, löschen ---------- */
let ZUG=null;
const imPlan=()=>C.viewMode==='plan'&&!C.inVP;
H.down.unshift(e=>{if(WAHL&&e.button===0&&!(e.target&&e.target.closest&&e.target.closest('[data-iahit]')))WAHL=null;return false});
// zuhinterst: was gerade gesetzt oder gezogen wird (Möbel, Symbol, Detail …), geht dem Mass vor
H.down.push((e,p)=>{const h=e.target&&e.target.closest&&e.target.closest('[data-iahit]');if(!h||e.button!==0||C.tool!=='sel'||!imPlan())return false;
 const K=layout(C.M.cur)[+h.dataset.iahit];if(!K)return false;WAHL={lv:C.M.cur,keys:K.keys};ZUG={K,p0:p,el:null};C.select(null);
 C.say(K.art==='winkel'?'Winkel gewählt: ziehen = anderer Ort, Entf = weg.':'Innenmass gewählt: ziehen = anderer Ort, Entf = weg. Zahl anklicken = Mass ändern.');return true});
function fest(K,lv){// automatisches Mass → bleibendes Element am gleichen Ort
 if(K.art==='winkel'){const el={id:C.nid('MW'),lv,r:K.r,s:K.s.slice(),rad:+K.rad.toFixed(4),L:K.L.map(l=>l.map(q=>q.slice())),ia:K.keys.slice()};if(!C.M.angs)C.M.angs=[];C.M.angs.push(el);return el}
 const el={id:C.nid('D'),lv,pts:K.pts.map(q=>q.slice()),dir:K.u.slice(),base:K.a.slice(),ia:K.keys.slice()};C.M.dims.push(el);return el}
H.move.unshift((e,p)=>{if(!ZUG)return false;if(!(e.buttons&1)){ZUG=null;return false}if(!ZUG.el){if(dist(p,ZUG.p0)*C.pv.s<4)return true;ZUG.el=fest(ZUG.K,C.M.cur);ZUG.b0=ZUG.el.base;WAHL=null;C.sel=ZUG.el.id}
 const el=ZUG.el;if(ZUG.K.art==='winkel'){const S=C.winkel.sektor(el.L[0],el.L[1],p);if(S){el.s=S.s;el.rad=+S.rad.toFixed(4)}}
 else{const n=[-el.dir[1],el.dir[0]],o=Math.round((dot(ZUG.b0,n)+dot(sub(p,ZUG.p0),n))/C.gs())*C.gs();el.base=add(mul(el.dir,dot(ZUG.b0,el.dir)),mul(n,o));H.dimPos.forEach(f=>f(el,el,p))}
 C.renderPlan();return true});
H.up.unshift(()=>{if(!ZUG)return false;const z=ZUG;ZUG=null;if(z.el){if(z.K.art!=='winkel')H.dimSet.forEach(f=>f(z.el));C.commit();C.say('Mass verschoben und festgehalten. Es läuft mit der Wand mit. Ctrl+Z holt zurück.')}return true});
const ausblenden=keys=>{C.M.innenAus=[...new Set([...(C.M.innenAus||[]),...keys])]};
H.keys.unshift((e,k)=>{if(!WAHL||!imPlan())return false;if(k==='escape'){WAHL=null;C.renderPlan();return true}
 if(k==='delete'||k==='backspace'){const n=WAHL.keys;WAHL=null;ausblenden(n);C.commit();C.say('Innenmass gelöscht, es kommt nicht wieder. Ctrl+Z holt zurück.');return true}return false});
// Zurückholen (Befehl «innenmasse», Rechtsklick im Plan)
const lvKeys=lv=>{const R=new Set(C.M.rooms.filter(r=>r.lv===lv).map(r=>r.id)),W=new Set(C.M.walls.filter(w=>w.lv===lv).map(w=>w.id)),O=new Set(C.M.open.filter(o=>W.has(o.wall)).map(o=>o.id));
 return k=>{const [a,x]=k.split(':');return a==='o'?O.has(x):a==='w'||a==='m'||a==='q'?W.has(x):R.has(x)}};
function zurueck(lv){const f=lvKeys(lv),v=(C.M.innenAus||[]).length;C.M.innenAus=(C.M.innenAus||[]).filter(k=>!f(k));if(!C.M.innenAus.length)delete C.M.innenAus;return v-(C.M.innenAus||[]).length}
function alleWeg(lv){const L=layout(lv);ausblenden(L.flatMap(K=>K.keys));return L.length}
H.ctxLeer=H.ctxLeer||[];H.ctxLeer.push(()=>{if(!imPlan())return[];const f=lvKeys(C.M.cur),n=(C.M.innenAus||[]).filter(f).length;return n?[{t:'Gelöschte Innenmasse zurückholen',f:()=>{zurueck(C.M.cur);C.commit();C.say('Innenmasse wieder da.')}}]:[]});

/* ---------- Gesetzte Ketten laufen mit ---------- */
// Linien einer Wand: Schichtgrenzen k = 0…n, Achse 'a'
const off=(I,k)=>k==='a'?0:I.d[k];
function bezug(p,W,O){for(const o of O){const w=W.get(o.wall);if(!w)continue;const I=infOf(w),v=sub(p,I.a),s=dot(v,I.u),d=dot(v,I.n);if(Math.abs(d)>I.T/2+.003)continue;for(const q of [-1,1])if(Math.abs(s-o.t-q*o.w/2)<.003)return{o:o.id,q,d:+d.toFixed(5)}}
 const T=[];for(const w of W.values()){if(w.bg)continue;const I=infOf(w),v=sub(p,I.a),s=dot(v,I.u),d=dot(v,I.n);if(s<-I.T-.6||s>I.L+I.T+.6)continue;for(const k of [...I.d.keys(),'a'])if(Math.abs(d-off(I,k))<.002){T.push({w,I,k});break}}
 for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)if(Math.abs(cr(T[i].I.u,T[j].I.u))>.05)return{x:[[T[i].w.id,T[i].k],[T[j].w.id,T[j].k]]};
 return T.length?{l:[T[0].w.id,T[0].k]}:null}
function lage(r,q,W,O){if(!r)return null;if(r.o){const o=O.find(x=>x.id===r.o),w=o&&W.get(o.wall);return w?C.pt(infOf(w),o.t+r.q*o.w/2,r.d):null}
 const L=(r.x||[r.l]).map(([id,k])=>{const w=W.get(id);if(!w)return null;const I=infOf(w);if(off(I,k)===undefined)return null;return{p:add(I.a,mul(I.n,off(I,k))),u:I.u,n:I.n}});if(L.some(l=>!l))return null;
 if(L.length===1)return add(q,mul(L[0].n,dot(sub(L[0].p,q),L[0].n)));const den=cr(L[0].u,L[1].u);if(Math.abs(den)<.02)return null;return add(L[0].p,mul(L[0].u,cr(sub(L[1].p,L[0].p),L[1].u)/den))}
const gleich=(A,B)=>!!A&&!!B&&A.length===B.length&&A.every((p,i)=>dist(p,B[i])<1e-6);
// Übernommenes Mass mit losem Ende (der Raum, an dem es hing, ist weg oder hat jetzt einen anderen Umriss): der Punkt, an dem nichts mehr steht, fällt weg.
// Nur bei Massen, die das CAD gesetzt hat; was selbst gesetzt ist, bleibt.
function loseEnden(){const M=C.M;if(!M||!M.dims||!M.dims.some(d=>d.ia))return 0;C.joints();let n=0;
 M.dims=M.dims.filter(d=>{if(!d.ia||!d.pts)return true;const T=.02,W=M.walls.filter(w=>w.lv===d.lv),R=M.rooms.filter(r=>r.lv===d.lv&&r.poly&&r.poly.length>2);
  const an=p=>W.some(w=>{const I=infOf(w),v=sub(p,I.a),s=dot(v,I.u);return Math.abs(dot(v,I.n))<I.T/2+T&&s>-I.T&&s<I.L+I.T})||R.some(r=>r.poly.some((a,i)=>{const b=r.poly[(i+1)%r.poly.length],v=sub(b,a),l=len(v);if(l<1e-6)return false;const u=mul(v,1/l),x=sub(p,a),s=dot(x,u);return s>-T&&s<l+T&&Math.abs(cr(u,x))<T}));
  const P=d.pts.filter(an);if(P.length===d.pts.length)return true;n++;if(P.length<2)return false;d.pts=P;delete d._r;delete d._rp;return true});return n}
H.vorCommit=H.vorCommit||[];
(H.modelSet=H.modelSet||[]).push(()=>{try{if(loseEnden())VOR=null}catch(e){console.warn('innenmass lose Enden',e)}});
H.vorCommit.push(()=>{const M=C.M;loseEnden();
 // übernommenes Mass gelöscht → das automatische kommt nicht wieder
 if(VOR&&VOR.M===M){const da=new Set([...M.dims,...(M.angs||[])].flatMap(x=>x.ia||[])),n=[];for(const k of [...VOR.m.values()].flat())if(!da.has(k))n.push(k);if(n.length)ausblenden(n)}
 if(!M.dims.length)return;C.joints();
 for(const d of M.dims){C.chainNorm(d);const W=new Map(M.walls.filter(w=>w.lv===d.lv).map(w=>[w.id,w])),O=M.open.filter(o=>W.has(o.wall));
  if(!d._r||!gleich(d._rp,d.pts)){d._r=d.pts.map(p=>bezug(p,W,O));const w=[...W.values()].find(w=>{const u=infOf(w).u;return Math.abs(cr(u,d.dir))<.001||Math.abs(dot(u,d.dir))<.001});if(w){const I=infOf(w);d._rd=[w.id,+Math.round(Math.atan2(cr(I.u,d.dir),dot(I.u,d.dir))/(Math.PI/2))]}else delete d._rd}
  else{const P=d.pts.map((q,i)=>lage(d._r[i],q,W,O)||q);
   if(!gleich(P,d.pts)){const m=mul(P.reduce((s,q,i)=>add(s,sub(q,d.pts[i])),[0,0]),1/P.length);
    const w=d._rd&&W.get(d._rd[0]);if(w){const a=Math.atan2(infOf(w).u[1],infOf(w).u[0])+d._rd[1]*Math.PI/2,u=[Math.cos(a),Math.sin(a)];if(Math.abs(cr(u,d.dir))>1e-6){// Wand gedreht: Kette dreht mit, Abstand zum Schwerpunkt bleibt
      const z=mul(d.pts.reduce(add,[0,0]),1/d.pts.length),n0=[-d.dir[1],d.dir[0]],ab=dot(sub(d.base,z),n0);d.base=add(add(z,m),mul([-u[1],u[0]],ab));d.dir=u;d.pts=P;d._rp=P.map(q=>q.slice());continue}}
    const n=[-d.dir[1],d.dir[0]];d.base=add(d.base,mul(n,dot(m,n)));d.pts=P}}
  d._rp=d.pts.map(q=>q.slice())}});

/* ---------- Werkzeug Vermassen: Kette folgt der schrägen Wand ---------- */
H.dimPos.unshift((D,self,p)=>{if(self||D!==C.dimPlace||D.fixed||!p||D.pts.length<2)return;const W=C.M.walls.filter(w=>w.lv===C.M.cur&&!w.bg),q=D.pts,v=sub(q[q.length-1],q[0]),l=len(v);if(l<.01)return;let u=null;
 const nah=w=>{const I=infOf(w);return q.some(x=>{const r=sub(x,I.a),s=dot(r,I.u);return Math.abs(dot(r,I.n))<I.T/2+.01&&s>-I.T&&s<I.L+I.T})};
 const S=W.filter(w=>{const x=infOf(w).u;return Math.min(Math.abs(x[0]),Math.abs(x[1]))>SENK&&nah(w)});
 for(const w of S){const x=infOf(w).u,n=[-x[1],x[0]];// alle Punkte an dieser Flucht oder Strecke rechtwinklig dazu
  if(Math.abs(cr(x,v))/l<.004||Math.abs(dot(x,v))/l<.004){u=Math.abs(cr(x,v))/l<.004?x:n;break}}
 if(!u&&S.length&&W.filter(nah).every(w=>S.includes(w))){const x=infOf(S[0]).u,n=[-x[1],x[0]],e=a=>{const t=q.map(z=>dot(z,a)),m=dot(p,a);return Math.max(Math.min(...t)-m,m-Math.max(...t),0)};u=e(n)>=e(x)?x:n}
 // zwei Punkte schräg zueinander, Maus dazwischen: direkte Länge
 if(!u&&q.length===2&&Math.abs(v[0])>.05&&Math.abs(v[1])>.05){const in_=i=>p[i]>Math.min(q[0][i],q[1][i])&&p[i]<Math.max(q[0][i],q[1][i]);if(in_(0)&&in_(1))u=nrm(v)}
 if(!u)return;D.dir=u.slice();const n=[-u[1],u[0]];D.base=mul(n,dot(p,n))});

/* ---------- DXF: Innenketten und Winkel ---------- */
H.dxf=H.dxf||[];H.dxf.push((lv,{LN,TX,O,pre})=>{const l=pre+'MASS',tk=(q,u)=>{const v=mul(nrm(add(u,[-u[1],u[0]])),.08);LN(l,O(add(q,v)),O(sub(q,v)))};
 const winkel=(L,s,rad,f=.5)=>{const g=C.winkel.geo(L[0],L[1],s,rad);if(!g)return;const N=Math.max(6,Math.ceil(Math.abs(g.dt)/DEG/6)),P=t=>add(g.X,[Math.cos(t)*rad,Math.sin(t)*rad]);for(let i=0;i<N;i++)LN(l,O(P(g.t1+g.dt*i/N)),O(P(g.t1+g.dt*(i+1)/N)));
  const m=g.t1+g.dt*f;TX(l,O(add(g.X,mul([Math.cos(m),Math.sin(m)],rad+.12))),.12,C.winkel.zahl(g.wert)+'%%d')};
 for(const a of C.M.angs||[])if(a.lv===lv.id)winkel(C.winkel.lagen(a).map(x=>x.L),a.s,a.rad);
 if(!C.chains)return;for(const K of layout(lv.id)){if(K.art==='winkel'){winkel(K.L,K.s,K.rad,K.f);continue}LN(l,O(K.a),O(K.b));tk(K.seg[0].a,K.u);
  for(const s of K.seg){tk(s.b,K.u);const m=mul(add(s.a,s.b),.5),ob=oben(K.u);TX(l,O(add(m,mul(ob,s.unten?-.18:.06))),.12,s.t);if(s.h)TX(l,O(add(m,mul(ob,-.18))),.12,s.h)}}});

H.innenmasse=lv=>{zurueck(lv);HCACHE.clear();return layout(lv).filter(K=>K.art==='kette').length};H.innenWeg=alleWeg;
C.innenmass={layout,pruefung,hind:hindernisse,zurueck,alleWeg,oben,get wahl(){return WAHL}};
