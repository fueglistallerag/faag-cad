// mod:masse3 – Automatische Vermassung aussen (Christian 20.12.2026):
//  1. Schräge Fassade: parallele Massketten entlang der schrägen Wand (Öffnungen, Wandenden, Gesamt), Wände auf derselben
//     Flucht bilden eine Kette. Fehlt danach rechtwinklig eine Gesamtkette über das ganze Gebäude (x oder y), kommt sie dazu –
//     auf der Seite, an der die äussersten Punkte liegen.
//  2. Terrasse, Balkon, Vordach (Dachvorsprung), Geländer vor der Fassade: alle Ketten liegen ausserhalb des äussersten
//     Elements, nie darüber oder dazwischen (Haken dimOff im Kern, autoDims).
//  3. Regeln des Bestands bleiben: keine Doppelketten (gleiche Masse nur einmal), rechtwinklig zur Fassade, Rohmass
//     (Öffnungen an der Tragschicht, Wandenden an der Aussenkante wie im Kern).
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const r3=v=>Math.round(v*1000)/1000;
const uniq=a=>[...new Set(a.map(r3))].sort((x,y)=>x-y);
const aussen=w=>{const T=C.WT[w.type];return T&&!w.bg&&(T.aw||T.layers.some(l=>l[0]==='daemm'))};

/* ================= Elemente vor der Fassade ================= */
// Linienzüge (geschlossen oder offen) aller Elemente, die vor der Fassade liegen können
let OC={k:null,v:null};
function obstacles(lv){const M=C.M;
 const key=lv+'|'+C.scale+'|'+M.walls.length+'|'+JSON.stringify(M.terrasse||[]).length+'|'+(M.gelaender||[]).length+'|'+JSON.stringify(M.roof||{})+'|'+(C.huelle&&C.huelle.ana?(C.huelle.ana()||{}).terr?.length:0)+'|'+C.undoS.length;
 if(OC.k===key)return OC.v;const P=[];
 try{if(C.huelle&&C.huelle.terr)for(const t of C.huelle.terr(lv)){const g=C.gelP?C.gelP(t):null;
   if(g&&g.set&&g.set.length)for(const L of g.set)P.push({p:L,z:1});else if(t.bx){const b=t.bx;P.push({p:[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],z:1})}}}catch(e){}
 for(const g of (M.gelaender||[]))if(g.lv===lv&&g.a&&g.b)P.push({p:[g.a,g.b],z:0});
 try{const top=M.levels[M.levels.length-1];if(top&&top.id===lv){const RG=C.roofGeo();if(RG&&RG.s0!=null){const X=RG.X,W=(s,c)=>X?[s,c]:[c,s];
   P.push({p:[W(RG.s0,RG.ce0),W(RG.s1,RG.ce0),W(RG.s1,RG.ce1),W(RG.s0,RG.ce1)],z:1,dach:1})}}}catch(e){}
 OC={k:key,v:P};return P}
// wie weit ragen Linienzüge (in Richtung n) über base hinaus, nur im Streifen lo..hi entlang u
function protrude(P,u,n,lo,hi,base){let m=-1e9;
 const take=q=>{const v=dot(q,n)-base;if(v>m)m=v};
 for(const o of P){const L=o.p,k=L.length,cnt=o.z?k:k-1;
  for(let i=0;i<cnt;i++){const a=L[i],b=L[(i+1)%k],ua=dot(a,u),ub=dot(b,u);
   const s0=Math.max(lo,Math.min(ua,ub)),s1=Math.min(hi,Math.max(ua,ub));if(s1<s0-1e-9)continue;
   if(Math.abs(ub-ua)<1e-9){take(a);take(b);continue}
   for(const s of [s0,s1]){const t=(s-ua)/(ub-ua);take(add(a,mul(sub(b,a),t)))}}}
 return m}
const MIN=0.01;// erst ab 1 cm vorstehend
// Haken im Kern: zusätzlicher Abstand der rechtwinkligen Ketten einer Seite (Meter)
H.dimOff=H.dimOff||[];
H.dimOff.push((lv,S,e)=>{const P=obstacles(lv);if(!P.length)return 0;const u=S.ax===0?[1,0]:[0,1];
 const base=S.n[1-S.ax]*S.pos,d=protrude(P,u,S.n,e[S.ax],e[S.ax+2],base);return d>MIN?d:0});

/* ================= Schräge Fassaden ================= */
function wallHits(lv,p,dir,skip){let n=0;for(const w of C.M.walls){if(w.lv!==lv||w.id===skip)continue;const seg=sub(w.b,w.a),den=cr(dir,seg);if(Math.abs(den)<1e-9)continue;
  const t=cr(sub(w.a,p),seg)/den,s=cr(sub(w.a,p),dir)/den;if(t>0.02&&t<60&&s>=-1e-6&&s<=1+1e-6)n++}return n}
// Aussenseite einer Wand: -I.n wie im Kern, ausser dort liegt ein Raum bzw. dahinter noch eine Wand
function outSide(w,I,lv){const m=C.pt(I,I.L/2,0),no=mul(I.n,-1),T=I.T||0.3;
 const rooms=C.M.rooms.filter(r=>r.lv===lv),inR=q=>rooms.some(r=>C.inPoly(q,r.poly));
 const qa=add(m,mul(no,T/2+0.3)),qb=add(m,mul(no,-(T/2+0.3)));
 if(inR(qa)&&!inR(qb))return -1;if(inR(qb)&&!inR(qa))return 1;
 const ha=wallHits(lv,add(m,mul(no,T/2)),no,w.id),hb=wallHits(lv,add(m,mul(no,-T/2)),mul(no,-1),w.id);
 if(ha&&!hb)return -1;return 1}
function slantGroups(lv){const out=new Map();
 for(const w of C.M.walls){if(w.lv!==lv||w.arc||!aussen(w))continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E||!E[0]||!E[1])continue;
  const n0=mul(I.n,-1);if(Math.max(Math.abs(n0[0]),Math.abs(n0[1]))>=0.99)continue;// rechtwinklig: macht der Kern
  const sd=outSide(w,I,lv),n=mul(n0,sd),u=[-n[1],n[0]],nl=I.ly.length;
  let A,B;if(sd>0){const f=I.d[nl];A=C.pt(I,E[0].lay[nl-1][1],f);B=C.pt(I,E[1].lay[nl-1][1],f)}else{const f=I.d[0];A=C.pt(I,E[0].lay[0][0],f);B=C.pt(I,E[1].lay[0][0],f)}
  const c=dot(A,n),ang=Math.round(Math.atan2(n[1],n[0])*180/Math.PI*2)/2,key=ang+'|'+Math.round(c/0.03);
  let G=out.get(key);if(!G){G={n,u,c,ends:[],ops:[],hs:new Map(),walls:[]};out.set(key,G)}G.walls.push(w.id);
  G.ends.push(dot(A,u),dot(B,u));const fm2=I.d[I.core+1];
  for(const o of C.opsOf(w)){const a=dot(C.pt(I,o.t-o.w/2,fm2),u),b=dot(C.pt(I,o.t+o.w/2,fm2),u);G.ops.push(a,b);G.hs.set(Math.round((a+b)*500),o)}}
 return[...out.values()]}
let LAST=null;// für Tests: zuletzt gezeichnete Ketten
function slanted(lv,e){const groups=slantGroups(lv),P=obstacles(lv).filter(o=>!o.dach)/* Dach ist achsparallel: an schrägen Fassaden kein Bezug (Christian 22.12.2026: Ketten weit weg) */,o1=C.pm(14),dd=C.pm(9),pts=[],info=[];let s='';
 for(const G of groups){const ends=uniq(G.ends),lo=ends[0],hi=ends[ends.length-1];if(hi-lo<0.05)continue;
  const pr=protrude(P,G.u,G.n,lo,hi,G.c),ex=pr>MIN?pr:0;
  const Pq=(t,off)=>add(add(mul(G.u,t),mul(G.n,G.c)),mul(G.n,off));
  const LL=C.chains?[[G.ends.concat(G.ops),true]]:[];if(C.chains&&ends.length>2)LL.push([G.ends,false]);LL.push([[lo,hi],false]);
  const seen=new Set();let k=0;const rows=[];
  for(const [ts0,lab] of LL){const ts=uniq(ts0),key=ts.join(',');if(seen.has(key))continue;seen.add(key);const off=o1+ex+dd*k;k++;rows.push({off,ts});
   for(let i=0;i<ts.length-1;i++){if(ts[i+1]-ts[i]<0.004)continue;const A=Pq(ts[i],off),B=Pq(ts[i+1],off),o=lab?G.hs.get(Math.round((ts[i]+ts[i+1])*500)):null;
    s+=C.dimSeg(A,B,Pq(ts[i],0),Pq(ts[i+1],0),'#111',C.fmD(Math.round((ts[i+1]-ts[0])*200)/200-Math.round((ts[i]-ts[0])*200)/200)/* mod:ug6 Summe = Gesamtmass */,o?C.fmD(o.h):'');pts.push(A,B)}}
  info.push({walls:G.walls,n:G.n,ex,rows})}
 return{s,pts,info}}

/* ================= Rechtwinklige Gesamtkette x / y ================= */
const SIDES=[{n:[0,-1],ax:0,k:'s'},{n:[0,1],ax:0,k:'n'},{n:[-1,0],ax:1,k:'w'},{n:[1,0],ax:1,k:'o'}];
// wie der Kern: welche Masse liegen an einer Seite (Wandenden, Öffnungen) → Anzahl Ketten und abgedeckter Bereich
function coreSide(lv,S){const t1=[],t2=[];
 for(const w of C.M.walls){if(w.lv!==lv||!aussen(w))continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;const n=I.ly.length;
  if(dot(mul(I.n,-1),S.n)<0.99)continue;const f=I.d[n],ax=q=>q[S.ax];const A=C.pt(I,E[0].lay[n-1][1],f),B=C.pt(I,E[1].lay[n-1][1],f);t1.push(ax(A),ax(B));t2.push(ax(A),ax(B));
  const fm2=I.d[I.core+1];for(const o of C.opsOf(w))t1.push(ax(C.pt(I,o.t-o.w/2,fm2)),ax(C.pt(I,o.t+o.w/2,fm2)))}
 if(!t2.length)return{k:0,lo:0,hi:0};const u2=uniq(t2),all=[u2[0],u2[u2.length-1]];
 if(!C.chains)return{k:1,lo:all[0],hi:all[1]};const keys=new Set([uniq(t1).join(',')]);if(u2.length>2)keys.add(u2.join(','));keys.add(all.join(','));
 return{k:keys.size,lo:all[0],hi:all[1]}}
// Fassadenpunkte: Enden der Aussenkante jeder Aussenwand (dieselben Punkte, die der Kern und die schrägen Ketten messen)
function facadePts(lv){const q=[];for(const w of C.M.walls){if(w.lv!==lv||w.arc||!aussen(w))continue;const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E||!E[0]||!E[1])continue;
  const nl=I.ly.length,n0=mul(I.n,-1),sd=Math.max(Math.abs(n0[0]),Math.abs(n0[1]))>=0.99?1:outSide(w,I,lv);
  if(sd>0){const f=I.d[nl];q.push(C.pt(I,E[0].lay[nl-1][1],f),C.pt(I,E[1].lay[nl-1][1],f))}else{const f=I.d[0];q.push(C.pt(I,E[0].lay[0][0],f),C.pt(I,E[1].lay[0][0],f))}}
 return q}
// Gesamtkette x/y nur, wenn das Gebäude mindestens eine achsparallele Fassade hat; bei einem ganz gedrehten Haus sagen
// waagrechte/senkrechte Gesamtmasse nichts aus (Christian 22.12.2026: «20.60 / 14.66»)
function achsFassade(lv){return C.M.walls.some(w=>{if(w.lv!==lv||w.arc||!aussen(w))return false;const I=C.infC.get(w.id);return I&&Math.max(Math.abs(I.n[0]),Math.abs(I.n[1]))>=0.99})}
function gesamt(lv,e,SL){let s='';const o1=C.pm(14),dd=C.pm(9),Q=facadePts(lv),done=[];if(!Q.length||!achsFassade(lv))return{s,done};
 const X=[0,1].map(a=>[Math.min(...Q.map(q=>q[a])),Math.max(...Q.map(q=>q[a]))]);
 for(const ax of [0,1]){const sides=SIDES.filter(S=>S.ax===ax),cs=sides.map(S=>coreSide(lv,S)),lo=X[ax][0],hi=X[ax][1];
  if(cs.some(c=>c.k&&c.lo<=lo+0.10&&c.hi>=hi-0.10))continue;// mod:ug6 fast gleiches Gesamtmass schon da (bis 10 cm): kein zweites, widersprüchliches// rechtwinklige Gesamtkette gibt es schon
  // Seite, an der die äussersten Punkte liegen
  let best=null;for(let i=0;i<2;i++){const S=sides[i];
   const posS=S.n[1-ax]>0?(ax===0?e[3]:e[2]):(ax===0?e[1]:e[0]);
   const pick=v=>{let b=null,bd=1e9;for(const p of Q){if(Math.abs(p[ax]-v)>0.003)continue;const d=Math.abs(posS-p[1-ax]);if(d<bd){bd=d;b=p}}return[b,bd]};
   const [pa,da]=pick(lo),[pb,db]=pick(hi);if(!pa||!pb)continue;const sc=da+db+(cs[i].k?0:1);/* lieber dort, wo schon Ketten stehen */if(!best||sc<best.sc)best={S,i,posS,pa,pb,sc}}
  if(!best)continue;const S=best.S,u=ax===0?[1,0]:[0,1],base=S.n[1-ax]*best.posS;
  const pr=protrude(obstacles(lv),u,S.n,lo,hi,base),ex=pr>MIN?pr:0;
  let sl=-1e9;for(const p of SL)if(dot(p,u)>=lo-0.5&&dot(p,u)<=hi+0.5)sl=Math.max(sl,dot(p,S.n)-base);
  const off=Math.max(o1+ex+dd*cs[best.i].k,sl>0?sl+dd:0);
  const Pq=v=>{const q=[0,0];q[ax]=v;q[1-ax]=best.posS;return add(q,mul(S.n,off))};
  s+=C.dimSeg(Pq(lo),Pq(hi),best.pa,best.pb,'#111',C.fmD(hi-lo),'');done.push({ax,side:S.k,off,len:hi-lo})}
 return{s,done}}

H.autoDimsX=H.autoDimsX||[];
H.autoDimsX.push((lv,e)=>{if(!e)return'';const A=slanted(lv,e);let s=A.s;const B=gesamt(lv,e,A.pts);s+=B.s;
 LAST={lv,schraeg:A.info,gesamt:B.done};return s?`<g data-m3="auto" pointer-events="none">${s}</g>`:''});
{const st=document.createElement('style');st.textContent='#svg g[data-m3] text{pointer-events:auto}';document.head.appendChild(st)}

C.masse3={obstacles,protrude,slantGroups,get last(){return LAST}};
