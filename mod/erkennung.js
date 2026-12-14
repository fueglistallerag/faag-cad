// Erkennung von Grundrissen aus Bildern (Scan, Foto, gerenderte PDF-Seite) – reine Rechnung, ohne Oberfläche.
// Christian 14.12.2026: «Pläne einlesen. Wände, Türen, Fenster etc. erkennen und zeichnen, vermassen und dann allenfalls
// noch durch uns korrigieren.» Der erste Versuch (mod/unterlage.js, fromImg) suchte nur schwarz gefüllte Wände und
// setzte den Massstab fix auf 1:100 – alte Pläne zeichnen Wände aber als zwei Linien mit Schraffur dazwischen.
//
// Ablauf: Graubild → Papierton ausgleichen → schräg gescannt? geraderücken → lange Linien (waagrecht/senkrecht) →
// Linienpaare im Abstand einer Wandstärke, dazwischen dunkler als daneben (Schraffur, Grau, Farbe) = Wand →
// Stücke in einer Flucht vereinen → Lücken prüfen: Türbogen = Tür (mit Anschlag), Glaslinien = Fenster, sonst Durchgang →
// Treppen (regelmässige Stufenlinien) → jedes Ergebnis mit Sicherheit 0…1 (unter 0.6 = «bitte prüfen»).
// Massstab unbekannt: zuerst in Bildpunkten rechnen, aus Türbreiten (lichte Breite ≈ 0.85 m) schätzen und – wenn die
// Auflösung des Scans bekannt ist – auf einen Normmassstab (1:20 … 1:500, auch verkleinerte Kopien) einrasten.
// Läuft im Browser und in Node (Tests): keine import/export, Ergebnis an globalThis.BZERK.
(function(){
'use strict';
const TMIN=.06,TMAX=.62;           // Wandstärke in m
const DOOR=.85;                     // typische lichte Türbreite in m (Massstab schätzen)
const MSST=[20,25,50,100,200,500],KOPIE=[1,.7071,.5,1.4142];

/* ---------- Bild vorbereiten ---------- */
// auf Arbeitsauflösung verkleinern: dunkelster Punkt je Block, damit feine Linien (Türbögen, Glas) nicht verblassen
function shrink(g,w,h,f){if(f<=1)return{g,w,h};const W=Math.floor(w/f),H=Math.floor(h/f),o=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=255,s=0;for(let j=0;j<f;j++){const r=(y*f+j)*w+x*f;for(let i=0;i<f;i++){const v=g[r+i];s+=v;if(v<m)m=v}}o[y*W+x]=(m*3+s/(f*f))/4}return{g:o,w:W,h:H}}
// Verkleinern um einen beliebigen Faktor k ≥ 1 (gleiche Mischung wie shrink)
function resample(g,w,h,k){if(k<=1.02)return{g,w,h};if(Math.abs(k-Math.round(k))<.04)return shrink(g,w,h,Math.round(k));const W=Math.floor(w/k),H=Math.floor(h/k),o=new Uint8Array(W*H);
 for(let y=0;y<H;y++){const y0=Math.round(y*k),y1=Math.min(h,Math.max(y0+1,Math.round((y+1)*k)));for(let x=0;x<W;x++){const x0=Math.round(x*k),x1=Math.min(w,Math.max(x0+1,Math.round((x+1)*k)));let m=255,s=0;
  for(let j=y0;j<y1;j++){const r=j*w;for(let i=x0;i<x1;i++){const v=g[r+i];s+=v;if(v<m)m=v}}o[y*W+x]=(m*3+s/((y1-y0)*(x1-x0)))/4}}return{g:o,w:W,h:H}}
// Papierton ausgleichen: Hintergrund = hellster Wert je Block (90. Perzentil), weich verteilt
function normalize(g,w,h){const B=48,bw=Math.ceil(w/B),bh=Math.ceil(h/B),bg=new Float32Array(bw*bh),hist=new Uint32Array(256);
 for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){hist.fill(0);let n=0;for(let y=by*B;y<Math.min(h,by*B+B);y++)for(let x=bx*B;x<Math.min(w,bx*B+B);x++){hist[g[y*w+x]]++;n++}
  let c=0,v=255;for(let i=255;i>=0;i--){c+=hist[i];if(c>=n*.1){v=i;break}}bg[by*bw+bx]=Math.max(v,90)}
 // Blöcke mit viel Zeichnung (dunkler Hintergrund) durch Nachbarn ersetzen: Maximum 3×3
 const bm=new Float32Array(bw*bh);for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){let m=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<bw&&Y<bh)m=Math.max(m,bg[Y*bw+X])}bm[y*bw+x]=m}
 const o=new Uint8Array(w*h);
 for(let y=0;y<h;y++){const fy=Math.min(bh-1.001,Math.max(0,y/B-.5)),y0=Math.floor(fy),ty=fy-y0;
  for(let x=0;x<w;x++){const fx=Math.min(bw-1.001,Math.max(0,x/B-.5)),x0=Math.floor(fx),tx=fx-x0;
   const b=(bm[y0*bw+x0]*(1-tx)+bm[y0*bw+x0+1]*tx)*(1-ty)+(bm[(y0+1)*bw+x0]*(1-tx)+bm[(y0+1)*bw+x0+1]*tx)*ty;
   o[y*w+x]=Math.min(255,Math.round(g[y*w+x]*255/b))}}
 return o}
// Schräglage (±4°) aus der Schärfe der Zeilenprojektion dunkler Punkte
function skew(g,w,h){const s=Math.max(1,Math.round(Math.max(w,h)/1200)),pts=[];
 for(let y=0;y<h;y+=s)for(let x=0;x<w;x+=s)if(g[y*w+x]<110)pts.push(x,y);
 if(pts.length<200)return 0;const D=Math.ceil(Math.hypot(w,h)/s)+4,hist=new Float64Array(D*2);
 const score=a=>{hist.fill(0);const c=Math.cos(a),sn=Math.sin(a);for(let i=0;i<pts.length;i+=2){const v=((pts[i+1]*c-pts[i]*sn)/s+D)|0;hist[v]++}let q=0;for(let i=0;i<hist.length;i++)q+=hist[i]*hist[i];return q};
 let best=0,bs=-1;for(let a=-4;a<=4.001;a+=.25){const q=score(a*Math.PI/180);if(q>bs){bs=q;best=a}}
 for(let a=best-.25;a<=best+.25;a+=.05){const q=score(a*Math.PI/180);if(q>bs){bs=q;best=a}}
 return Math.abs(best)<.04?0:best*Math.PI/180}
function rotate(g,w,h,a){if(!a)return g;const o=new Uint8Array(w*h).fill(255),c=Math.cos(a),s=Math.sin(a),cx=w/2,cy=h/2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x-cx,dy=y-cy,sx=c*dx-s*dy+cx,sy=s*dx+c*dy+cy;const x0=Math.floor(sx),y0=Math.floor(sy);if(x0<0||y0<0||x0>=w-1||y0>=h-1)continue;
  const tx=sx-x0,ty=sy-y0,i=y0*w+x0;o[y*w+x]=(g[i]*(1-tx)+g[i+1]*tx)*(1-ty)+(g[i+w]*(1-tx)+g[i+w+1]*tx)*ty}return o}
function transpose(a,w,h){const o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)o[x*h+y]=a[y*w+x];return o}

/* ---------- Linien und gefüllte Balken (waagrecht; senkrecht = transponiert) ---------- */
// liefert Linien {x0,x1,y,th} (dünn) und Balken {x0,x1,y0,y1} (dick, z.B. schwarz gefüllte Wand)
function bars(ink,w,h,P){const minL=P.minL,gap=P.gap,act=[],lines=[],solid=[];
 const close=b=>{const th=b.y1-b.y0;if(th<=P.lineMax)lines.push({x0:b.x0,x1:b.x1,y:(b.y0+b.y1-1)/2,th});else if(th>=P.tmin&&th<=P.tmax&&b.x1-b.x0>=Math.max(minL,th*1.5))solid.push({x0:b.x0,x1:b.x1,y0:b.y0,y1:b.y1})};
 let cur=[];
 for(let y=0;y<=h;y++){const rs=[];if(y<h){let x=0;const r=y*w;while(x<w){if(ink[r+x]){const x0=x;let e=x;while(x<w&&(ink[r+x]||(x-e<=gap&&x<w))){if(ink[r+x])e=x;x++}if(e+1-x0>=minL)rs.push([x0,e+1]);x=e+1}else x++}}
  const nx=[];
  for(const q of rs){let hit=-1;for(let i=0;i<cur.length;i++){const b=cur[i];if(b.used)continue;const ov=Math.min(b.x1,q[1])-Math.max(b.x0,q[0]);if(ov>=.8*Math.min(b.x1-b.x0,q[1]-q[0])&&Math.abs((b.x1-b.x0)-(q[1]-q[0]))<=Math.max(3,.15*(q[1]-q[0]))){hit=i;break}}
   if(hit>=0){const b=cur[hit];b.used=true;b.x0=Math.max(b.x0,q[0]);b.x1=Math.min(b.x1,q[1]);b.y1=y+1;nx.push(b)}else nx.push({x0:q[0],x1:q[1],y0:y,y1:y+1})}
  for(const b of cur)if(!b.used)close(b);
  for(const b of nx)b.used=false;cur=nx}
 // schräg gezeichnete Stücke (Treppchen) und unterbrochene Linien derselben Flucht vereinen
 lines.sort((a,b)=>a.y-b.y||a.x0-b.x0);const out=[];
 for(const l of lines){let m=null;for(let i=out.length-1;i>=0&&l.y-out[i].y<=1.6;i--){const o=out[i];if(Math.abs(o.y-l.y)<=1.6&&l.x0<=o.x1+gap+1&&l.x1>=o.x0-gap-1){m=o;break}}
  if(m){const L0=m.x1-m.x0,L1=l.x1-l.x0;m.y=(m.y*L0+l.y*L1)/(L0+L1);m.x0=Math.min(m.x0,l.x0);m.x1=Math.max(m.x1,l.x1);m.th=Math.max(m.th,l.th)}else out.push({...l})}
 return{lines:out.filter(l=>l.x1-l.x0>=minL),solid}}

/* ---------- Wandpaare ---------- */
// mittlere Helligkeit eines Streifens (y von ya bis yb, x von x0 bis x1), Ränder der Linien ausgelassen
function meanStrip(g,w,h,x0,x1,ya,yb){let s=0,n=0;x0=Math.max(0,Math.round(x0));x1=Math.min(w,Math.round(x1));const Y0=Math.max(0,Math.round(ya)),Y1=Math.min(h,Math.round(yb));
 for(let y=Y0;y<Y1;y++){const r=y*w;for(let x=x0;x<x1;x+=1){s+=g[r+x];n++}}return n?s/n:255}
function inkStrip(ink,w,h,x0,x1,ya,yb){let s=0,n=0;x0=Math.max(0,Math.round(x0));x1=Math.min(w,Math.round(x1));const Y0=Math.max(0,Math.round(ya)),Y1=Math.min(h,Math.round(yb));
 for(let y=Y0;y<Y1;y++){const r=y*w;for(let x=x0;x<x1;x++){s+=ink[r+x];n++}}return n?s/n:0}
// Schraffur: schräge Linien quer durch den ganzen Streifen (45°, beide Richtungen) – Text hat das kaum
function hatch(ink,w,h,x0,x1,ya,yb){const Y0=Math.max(0,Math.ceil(ya)),Y1=Math.min(h-1,Math.floor(yb)),n=Y1-Y0+1;if(n<3)return 0;x0=Math.round(x0);x1=Math.round(x1);let hit=0,tot=0;
 for(const dir of [1,-1])for(let xs=x0;xs<x1;xs++){let c=0;for(let k=0;k<n;k++){const x=xs+dir*k,y=Y0+k;if(x<0||x>=w)continue;let v=ink[y*w+x];if(!v&&x+1<w)v=ink[y*w+x+1];c+=v}tot++;if(c>=.75*n)hit++}
 return tot?hit/tot*2:0}
// Streifen zwischen zwei Linien (ya, yb = Linienmitten, m = halbe Linienbreite) beurteilen: Wand oder nicht
function judge(g,ink,w,h,x0,x1,ya,yb,m,side,P){
 const inn=meanStrip(g,w,h,x0,x1,ya+m,yb-m+1),up=meanStrip(g,w,h,x0,x1,ya-m-side,ya-m+1),dn=meanStrip(g,w,h,x0,x1,yb+m,yb+m+side);
 const ki=inkStrip(ink,w,h,x0,x1,ya+m,yb-m+1),ko=Math.min(inkStrip(ink,w,h,x0,x1,ya-m-side,ya-m+1),inkStrip(ink,w,h,x0,x1,yb+m,yb+m+side));
 const dk=Math.max(up,dn)-inn;let v=0,art='';const hz=ki>=.08?hatch(ink,w,h,x0,x1,ya+m,yb-m):0;
 if(ki>=.85&&dk>=P.dark){v=.9;art='voll'}
 else if(hz>=.12&&ki-ko>=.04){v=Math.min(1,.6+hz);art='schraffur'}
 else if(ki<=.05&&dk>=P.dark){v=Math.min(1,.55+dk/80);art='fuellung'}
 return{v,art,inn,out:Math.max(up,dn)}}
// Linien je Flucht paaren: zu jeder Linie die nächste darüberliegende, die sich überlappt
function pairs(lines,solid,g,ink,w,h,P){const L=lines.slice().sort((a,b)=>a.y-b.y),res=[];
 for(let i=0;i<L.length;i++){const A=L[i];let free=[[A.x0,A.x1]];
  for(let j=i+1;j<L.length&&free.length;j++){const B=L[j],d=B.y-A.y;if(d<P.tmin)continue;if(d>P.tmax)break;
   const nf=[];for(const [f0,f1] of free){const o0=Math.max(f0,B.x0),o1=Math.min(f1,B.x1);if(o1-o0<1){nf.push([f0,f1]);continue}
    if(o0>f0)nf.push([f0,o0]);if(o1<f1)nf.push([o1,f1]);
    if(o1-o0<Math.max(P.minPair,d*.8))continue;
    const m=Math.max(1,Math.ceil(Math.max(A.th,B.th)/2)+1),side=Math.max(2,Math.min(d,P.side));
    // Stück für Stück prüfen (je ~5 cm): nur wo es durchgehend wie eine Wand aussieht – Text, Masszahlen und
    // Türlücken fallen so heraus, die Lücken werden später als Öffnung geprüft
    if(d-2*m<1.5){res.push({x0:o0,x1:o1,y0:A.y,y1:B.y,conf:.5,art:'schmal',inn:0,out:255});continue}
    const ch=Math.max(3,P.chunk),n=Math.max(1,Math.round((o1-o0)/ch)),cl=(o1-o0)/n,ok=[];
    for(let k=0;k<n;k++){const x0=o0+k*cl,x1=x0+cl;const r=judge(g,ink,w,h,x0,x1,A.y,B.y,m,side,P);
     ok.push(r)}
    // zusammenhängende Läufe gleicher Art; einzelne Aussetzer (1 Stück) überbrücken
    for(let k=1;k<n-1;k++)if(!ok[k].v&&ok[k-1].v>=.5&&ok[k+1].v>=.5)ok[k]={...ok[k-1],v:ok[k-1].v*.9};
    let k=0;while(k<n){if(!ok[k].v){k++;continue}const strong=ok[k].v>=.5;let e=k,sv=0,si=0,so=0;const arts={};
     while(e<n&&ok[e].v&&(ok[e].v>=.5)===strong){sv+=ok[e].v;si+=ok[e].inn;so+=ok[e].out;arts[ok[e].art]=(arts[ok[e].art]||0)+1;e++}
     const x0=o0+k*cl,x1=o0+e*cl;if(x1-x0>=Math.max(P.minPair,d*.8)){const art=Object.keys(arts).sort((a,b)=>arts[b]-arts[a])[0];res.push({x0,x1,y0:A.y,y1:B.y,conf:sv/(e-k),art,inn:si/(e-k),out:so/(e-k)})}
     k=e}}
   free=nf}}
 for(const s of solid)if(meanStrip(g,w,h,s.x0,s.x1,s.y0,s.y1)<P.solidDark)res.push({x0:s.x0,x1:s.x1,y0:s.y0-.5,y1:s.y1-.5,conf:.85,art:'voll',inn:0,out:255});
 return res}

/* ---------- Wände in Bildpunkten: {a:[x,y],b:[x,y],t,conf,o:'h'|'v'} ---------- */
function toWalls(ph,pv){const W=[];
 for(const p of ph)W.push({o:'h',c:(p.y0+p.y1)/2,s0:p.x0,s1:p.x1,t:p.y1-p.y0,conf:p.conf,art:p.art,inn:p.inn,out:p.out});
 for(const p of pv)W.push({o:'v',c:(p.y0+p.y1)/2,s0:p.x0,s1:p.x1,t:p.y1-p.y0,conf:p.conf,art:p.art,inn:p.inn,out:p.out});
 return W}
// gestapelte Schichten (Beton + Dämmung, je ein Paar) und doppelt gefundene Stücke vereinen
function stackWalls(W,P){let ch=true;
 while(ch){ch=false;
  for(let i=0;i<W.length&&!ch;i++)for(let j=i+1;j<W.length;j++){const A=W[i],B=W[j];if(A.o!==B.o)continue;
   const a0=A.c-A.t/2,a1=A.c+A.t/2,b0=B.c-B.t/2,b1=B.c+B.t/2,gap=Math.max(b0-a1,a0-b1);if(gap>P.stackGap)continue;
   const ov=Math.min(A.s1,B.s1)-Math.max(A.s0,B.s0),mn=Math.min(A.s1-A.s0,B.s1-B.s0);if(ov<.6*mn)continue;
   if(Math.max(a1,b1)-Math.min(a0,b0)>P.tmax)continue;
   const lo=Math.min(a0,b0),hi=Math.max(a1,b1),LA=A.s1-A.s0,LB=B.s1-B.s0;
   // das längere Stück bestimmt die Länge, das kürzere darf nur innerhalb liegen (Schicht nur teilweise)
   const N={o:A.o,c:(lo+hi)/2,t:hi-lo,s0:LA>=LB?A.s0:B.s0,s1:LA>=LB?A.s1:B.s1,conf:Math.max(A.conf,B.conf),art:A.conf>=B.conf?A.art:B.art,lay:(A.lay||1)+(B.lay||1),inn:Math.min(A.inn,B.inn),out:Math.max(A.out,B.out)};
   if(ov>=.9*Math.max(LA,LB)){N.s0=Math.min(A.s0,B.s0);N.s1=Math.max(A.s1,B.s1)}
   W[i]=N;W.splice(j,1);ch=true;break}}
 return W}

/* ---------- Öffnungen prüfen ---------- */
const at=(ink,w,h,x,y,r)=>{x=Math.round(x);y=Math.round(y);for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const X=x+i,Y=y+j;if(X>=0&&Y>=0&&X<w&&Y<h&&ink[Y*w+X])return 1}return 0};
// Punkt in Bildkoordinaten einer Wand (s entlang, q quer)
const WP=(W,s,q)=>W.o==='h'?[s,W.c+q]:[W.c+q,s];
// Türbogen: Drehpunkt an einem Lückenende auf einer Wandfläche, Radius ≈ Lückenbreite
function doorArc(W,g0,g1,ink,w,h){const L=g1-g0,r0=Math.max(1,Math.round(L/50));let best=null;
 // Radius = Türblatt, oft etwas kürzer als die Lücke (Zarge, Anschlag): mehrere Radien prüfen
 for(const dbl of [false,true])for(const kr of [1,.92,.85,.78]){const R=(dbl?L/2:L)*kr;if(R<4)continue;
  for(const hs of dbl?[0]:[0,1])for(const sd of [-1,1]){
   const ends=dbl?[[g0,1],[g1,-1]]:[[hs?g1:g0,hs?-1:1]];let tot=0,hit=0,leaf=0;
   for(const [hx,dir] of ends){const q0=sd*W.t/2;
    for(let k=2;k<=18;k++){const a=k/19*Math.PI/2;if(R*Math.sin(a)<r0+3)continue;const P=WP(W,hx+dir*R*Math.cos(a),q0+sd*R*Math.sin(a));tot++;hit+=at(ink,w,h,P[0],P[1],r0+1)}
    // Türblatt: Linie vom Drehpunkt senkrecht zur Wand (offen gezeichnet) – zählt als Zusatz
    let lh=0;for(let k=2;k<=10;k++){const P=WP(W,hx+dir*Math.max(1,r0),q0+sd*R*k/10);lh+=at(ink,w,h,P[0],P[1],r0+1)}leaf+=lh/9}
   const f=tot?hit/tot:0,sc=f+leaf/ends.length*.25;if(!best||sc>best.sc)best={f,sc,leaf:leaf/ends.length,dbl,hs,sd,R}}}
 return best}
// Fenster: Linien quer durch die Lücke, parallel zur Wand, innerhalb der Wandstärke (Glas, Rahmen, Bank)
function glass(W,g0,g1,ink,w,h){const L=g1-g0;if(L<3)return 0;const T=Math.max(2,W.t),n=Math.max(3,Math.round(T));let lines=0,prev=false;
 for(let k=0;k<=n;k++){const q=-T/2-1+k*(T+2)/n;let c=0,m=0;for(let s=g0+L*.1;s<=g1-L*.1;s+=Math.max(1,L/40)){const P=WP(W,s,q);c+=at(ink,w,h,P[0],P[1],0);m++}
  const on=m&&c/m>=.7;if(on&&!prev)lines++;prev=on}
 return lines}
// Lücke zwischen zwei Stücken: dunkel gefüllt wie eine Wand (Anschluss einer Querwand)?
function gapFilled(W,g0,g1,g,ink,w,h,P){const r=judge(g,ink,w,h,g0+1,g1-1,W.c-W.t/2,W.c+W.t/2,1,Math.max(2,Math.min(W.t,P.side)),P);return r.v>=.5}

/* ---------- Wände in einer Flucht vereinen, Öffnungen ---------- */
function merge(W,g,ink,w,h,P){const open=[],rej=new Set();let ch=true;
 const key=x=>x.o;
 while(ch){ch=false;
  W.sort((a,b)=>a.o<b.o?-1:a.o>b.o?1:a.c-b.c||a.s0-b.s0);
  for(let i=0;i<W.length&&!ch;i++)for(let j=i+1;j<W.length;j++){const A=W[i],B=W[j];if(key(A)!==key(B))break;if(B.c-A.c>Math.max(2,.3*Math.max(A.t,B.t)))break;
   if(Math.abs(A.t-B.t)>Math.max(2,.35*Math.max(A.t,B.t)))continue;
   const [F,S]=A.s0<=B.s0?[A,B]:[B,A],gap=S.s0-F.s1;if(gap>P.maxGap)continue;const rk=[F.c,F.s1,S.s0].map(Math.round).join();if(rej.has(rk))continue;
   const N={o:A.o,c:(A.c*(A.s1-A.s0)+B.c*(B.s1-B.s0))/((A.s1-A.s0)+(B.s1-B.s0)),t:Math.max(A.t,B.t),s0:F.s0,s1:Math.max(F.s1,S.s1),conf:Math.min(1,Math.max(A.conf,B.conf)),art:A.art,lay:Math.max(A.lay||1,B.lay||1),inn:Math.min(A.inn,B.inn),out:Math.max(A.out,B.out)};
   if(gap>P.minGap){const T={...N};if(P.dbg&&gapFilled(T,F.s1,S.s0,g,ink,w,h,P))P.dbg.push({c:T.c,g0:F.s1,g1:S.s0,fill:1});
    if(gapFilled(T,F.s1,S.s0,g,ink,w,h,P)){/* Querwand – einfach durchziehen */}
    else{const d=doorArc(T,F.s1,S.s0,ink,w,h),gl=glass(T,F.s1,S.s0,ink,w,h),wd=gap;if(P.dbg)P.dbg.push({c:T.c,g0:F.s1,g1:S.s0,t:T.t,d:d&&+d.f.toFixed(2),leaf:d&&+d.leaf.toFixed(2),gl});
     let o=null;
     const isDoor=d&&d.f>=.6&&wd>=P.doorMin&&wd<=P.doorMax*(d.dbl?2:1)&&(gl<2||d.f>=.85&&d.leaf>=.6);
     if(isDoor)o={kind:'tuer',wd,conf:Math.min(1,.45+d.f*.5+d.leaf*.1),hinge:d.dbl?'2':d.hs?'b':'a',side:d.sd,dbl:d.dbl};
     else if(gl>=1&&wd>=P.winMin&&wd<=P.winMax)o={kind:'fenster',wd,conf:gl>=2?.85:.6,lines:gl};
     else if(wd<=P.passMax&&wd>=P.doorMin*.7)o={kind:'tuer',art:'durchbruch',wd,conf:.4};
     if(!o){rej.add(rk);continue}o.s=(F.s1+S.s0)/2;o.w=N;open.push(o)}}
   W[i]=N;W.splice(j,1);for(const o of open)if(o.w===A||o.w===B)o.w=N;ch=true;break}}
 return{W,open}}
// Enden an Querwände führen (bis Wandachse), damit Ecken und T-Stösse sauber schliessen
function joinEnds(W,P){for(const A of W)for(const k of ['s0','s1']){const e=A[k];let best=null;
  for(const B of W){if(B===A||B.o===A.o)continue;
   // B quer: B.c ist die Lage auf A's Längsachse, A.c muss innerhalb B's Länge liegen
   if(A.c<B.s0-B.t/2-P.joinTol||A.c>B.s1+B.t/2+P.joinTol)continue;const d=B.c-e,face=Math.abs(d)-B.t/2;
   if(face>P.joinTol)continue;if(k==='s0'&&d>A.t&&B.c>A.s1)continue;if(k==='s1'&&d<-A.t&&B.c<A.s0)continue;
   if(!best||Math.abs(d)<Math.abs(best.d))best={d,B}}
  if(best){const nv=best.B.c;if(k==='s0'&&nv<A.s1-1)A.s0=nv;if(k==='s1'&&nv>A.s0+1)A.s1=nv}}
 return W}

/* ---------- Treppen: mindestens 5 gleich lange, regelmässig versetzte Stufenlinien ---------- */
function stairs(lines,o,P){const out=[],L=lines.filter(l=>{const n=l.x1-l.x0;return n>=P.stepMin&&n<=P.stepMax}).sort((a,b)=>a.y-b.y);const used=new Set();
 for(let i=0;i<L.length;i++){if(used.has(i))continue;const A=L[i],grp=[i];let last=A,sp=null;
  for(let j=i+1;j<L.length;j++){const B=L[j];if(used.has(j))continue;if(Math.abs(B.x0-A.x0)>P.stepTol||Math.abs(B.x1-A.x1)>P.stepTol)continue;const d=B.y-last.y;if(d<P.riseMin)continue;if(d>P.riseMax*1.15)break;
   if(sp===null||Math.abs(d-sp)<=Math.max(2,sp*.18)){sp=sp===null?d:(sp*(grp.length-1)+d)/grp.length;grp.push(j);last=B}}
  if(grp.length>=5&&sp>=P.riseMin&&sp<=P.riseMax){grp.forEach(k=>used.add(k));const ys=grp.map(k=>L[k].y);out.push({o,x0:A.x0,x1:A.x1,y0:ys[0],y1:ys[ys.length-1],n:grp.length,g:sp,conf:grp.length>=8?.7:.55})}}
 return out}

/* ---------- Gesamtablauf in Bildpunkten ---------- */
function params(mpp){const px=m=>m/mpp;
 return{minL:Math.max(6,px(.25)),gap:Math.max(1,Math.round(px(.012))),lineMax:Math.max(2,Math.round(px(.035))),tmin:Math.max(2.5,px(TMIN)),tmax:px(TMAX),tweak:px(.45),
  minPair:Math.max(4,px(.1)),inkT:205,chunk:px(.05),dark:12,solidDark:95,side:Math.max(3,px(.06)),stackGap:Math.max(1.5,px(.025)),maxGap:px(6),minGap:Math.max(2,px(.25)),fillDark:12,
  doorMin:px(.55),doorMax:px(1.35),winMin:px(.35),winMax:px(5.5),passMax:px(1.6),joinTol:Math.max(2,px(.18)),minKeep:px(.3),
  stepMin:px(.6),stepMax:px(1.8),stepTol:Math.max(2,px(.06)),riseMin:px(.19),riseMax:px(.34)}}
// Pixel-Massstab unbekannt: Parameter in Bildpunkten, breit
function paramsPx(w,h){const P=params(1);const D=Math.max(w,h);Object.assign(P,{chunk:Math.max(3,D/600),minKeep:D/150,minL:Math.max(8,D/200),gap:1,lineMax:3,tmin:3,tmax:D/45,tweak:D/80,minPair:Math.max(8,D/250),side:6,stackGap:2,maxGap:D/10,minGap:4,
 doorMin:D/250,doorMax:D/12,winMin:D/300,winMax:D/8,passMax:D/14,joinTol:6,stepMin:D/200,stepMax:D/20,stepTol:4,riseMin:3,riseMax:D/60});return P}

function analyse(g,w,h,P){
 const ink=new Uint8Array(w*h);for(let i=0;i<w*h;i++)ink[i]=g[i]<P.inkT?1:0;
 const H=bars(ink,w,h,P);const gt=transpose(g,w,h),it=transpose(ink,w,h);const V=bars(it,h,w,P);
 const ph=pairs(H.lines,H.solid,g,ink,w,h,P),pv=pairs(V.lines,V.solid,gt,it,h,w,P);
 let W=toWalls(ph,pv);W=stackWalls(W,P);
 // Bildpunkt-Zugriff für senkrechte Wände über die transponierten Bilder
 const view=o=>o==='h'?{g,ink,w,h}:{g:gt,ink:it,w:h,h:w};
 // merge braucht die Wand in «eigener» Lage: senkrechte Wände rechnen im transponierten Bild als waagrechte
 const out={W:[],open:[]};
 for(const o of ['h','v']){const v=view(o);const ws=W.filter(x=>x.o===o).map(x=>({...x,o:'h'}));const r=merge(ws,v.g,v.ink,v.w,v.h,P);
  r.W.forEach(x=>{x.o=o});out.W.push(...r.W);out.open.push(...r.open.map(q=>({...q,o})))}
 const keep=out.W.filter(x=>x.s1-x.s0>=Math.max(P.minKeep,x.t*1.2));
 joinEnds(keep,P);
 const st=[...stairs(H.lines,'h',P),...stairs(V.lines,'v',P)];
 return{W:keep,open:out.open.filter(q=>keep.includes(q.w)),stairs:st,lines:{h:H.lines.length,v:V.lines.length}}}

// schwache («leer») Wände nur behalten, wenn sie an eine sichere Wand anschliessen
function prune(R,P){const strong=R.W.filter(x=>x.conf>=.5),tol=P.joinTol*1.5;
 const touches=(A,B)=>{if(A.o===B.o){return Math.abs(A.c-B.c)<tol&&Math.min(A.s1,B.s1)-Math.max(A.s0,B.s0)>-tol}
  return A.c>=B.s0-tol&&A.c<=B.s1+tol&&B.c>=A.s0-tol&&B.c<=A.s1+tol};
 R.W=R.W.filter(x=>x.conf>=.5||strong.filter(s=>touches(x,s)).length>=2);R.open=R.open.filter(o=>R.W.includes(o.w));return R}
// zusammenhängende Gruppen (mehrere Pläne auf einem Blatt, Details am Rand)
function clusters(W,P){const n=W.length,par=W.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i])),tol=P.joinTol*3;
 const box=x=>x.o==='h'?[x.s0,x.c-x.t/2,x.s1,x.c+x.t/2]:[x.c-x.t/2,x.s0,x.c+x.t/2,x.s1];const B=W.map(box);
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=B[i],b=B[j];if(a[0]-tol<=b[2]&&b[0]-tol<=a[2]&&a[1]-tol<=b[3]&&b[1]-tol<=a[3])par[f(j)]=f(i)}
 const G={};W.forEach((x,i)=>{const k=f(i);(G[k]=G[k]||{ws:[],len:0,bb:[1e9,1e9,-1e9,-1e9]});const g=G[k];g.ws.push(x);g.len+=x.s1-x.s0;const b=B[i];g.bb=[Math.min(g.bb[0],b[0]),Math.min(g.bb[1],b[1]),Math.max(g.bb[2],b[2]),Math.max(g.bb[3],b[3])]});
 return Object.values(G).sort((a,b)=>b.len-a.len)}

// Massstab suchen: mehrere Annahmen durchrechnen (gröber, schnell), die mit den meisten sicheren Wänden und Türen gewinnt;
// danach aus den Türbreiten verfeinern und – bei bekannter Scanauflösung – auf den Normmassstab einrasten
function scaleSearch(g,w,h,dpi){
 // Wandstärken in Bildpunkten sind vom Massstab unabhängig. Für jeden möglichen Massstab wird geprüft, wie viele der sicher
 // erkannten (schraffierten/gefüllten) Wände eine übliche Stärke hätten (9–45 cm) und wie viele unmöglich dünn oder dick
 // wären. Mit bekannter Scanauflösung nur Normmassstäbe (verkleinerte Kopien leicht benachteiligt), sonst stufenlos.
 const P=paramsPx(w,h);P.tmin=4;const R=analyse(g,w,h,P);const H=new Float64Array(200);let tot=0;
 for(const x of R.W)if(x.conf>=.85&&/schraffur|voll|fuellung/.test(x.art)){const b=Math.round(x.t);if(b<200){const v=(x.s1-x.s0)*(x.art==='voll'?.5:1);H[b]+=v;tot+=v}}
 if(tot<P.minKeep*4)return null;
 // übliche Rohbau-Stärken im Wohnbau: Innenwand 10–15 cm (häufigst), tragend 18–25 cm, Aussenwand 30–40 cm
 const pk=[[.12,.03,1],[.18,.03,.45],[.25,.035,.35],[.34,.045,.7]],dens=t=>t<.07||t>.9?-1:Math.max(.03,...pk.map(([m,sg,a])=>a*Math.exp(-(((t-m)/sg)**2)/2)));
 const score=mpp=>{let s=0;for(let i=1;i<200;i++)if(H[i])s+=H[i]*dens(i*mpp);return s/tot};
 const src='aus den Wandstärken';
 if(dpi){const paper=.0254/dpi;let best=null;for(const m of MSST)for(const q of KOPIE){const c=paper*m/q,sc=score(c)-(q===1?0:.2);if(!best||sc>best.sc)best={sc,mpp:c,msst:m,kopie:q}}
  if(best.sc<.08)return null;return{mpp:best.mpp,msst:best.msst,kopie:best.kopie,src,conf:Math.min(.9,.4+best.sc)}}
 let best=null;for(let e=Math.log(.0015);e<=Math.log(.06);e+=.02){const c=Math.exp(e),sc=score(c);if(!best||sc>best.sc+1e-9)best={sc,mpp:c}}
 // flaches Optimum: Mitte des Bereichs mit fast gleicher Wertung
 const lo=[],ok=c=>score(c)>=best.sc-.02;for(let e=Math.log(.0015);e<=Math.log(.06);e+=.02)if(ok(Math.exp(e)))lo.push(e);
 const mid=Math.exp((lo[0]+lo[lo.length-1])/2);if(best.sc<.08)return null;return{mpp:ok(mid)?mid:best.mpp,src,conf:.3}}
// Massstab aus Türbreiten (+ Normmassstab, wenn die Papierauflösung bekannt ist)
function scaleGuess(R,dpi,m0){const d=R.open.filter(o=>o.kind==='tuer'&&!o.art&&o.conf>=.85&&!o.dbl&&(!m0||o.wd*m0>=.6&&o.wd*m0<=1.15)).map(o=>o.dbl?o.wd/2:o.wd).sort((a,b)=>a-b);
 const ws=R.W.filter(x=>x.conf>=.6).map(x=>x.t).sort((a,b)=>a-b);
 let mpp=null,src='';
 if(d.length>=2&&!(m0&&dpi)){mpp=DOOR/d[d.length>>1];src='aus '+d.length+' Türbreiten'}
 else if(m0){mpp=m0;src=d.length?'aus '+d.length+' Türen und dem Wandbild':'aus dem Wandbild'}
 else if(ws.length>=4){mpp=.15/ws[ws.length>>2];src='aus Wandstärken'}
 if(!mpp)return null;let snap=null;
 if(dpi){const paper=.0254/dpi;let bd=1e9;for(const m of MSST)for(const k of KOPIE){const c=paper*m/k,e=Math.abs(Math.log(c/mpp));if(e<bd){bd=e;snap={m,k,mpp:c,err:e}}}
  if(snap.err>Math.log(1.18))snap=null}
 return snap?{mpp:snap.mpp,msst:snap.m,kopie:snap.k,src,conf:d.length>=3?.85:.7}:{mpp,src,conf:d.length>=3?.55:.35}}

/* ---------- Ergebnis in Bild-Koordinaten zurückdrehen ---------- */
function toImage(R,f,ang,w,h){const c=Math.cos(-ang),s=Math.sin(-ang),cx=w/2,cy=h/2;
 // Arbeitsbild (gedreht, verkleinert) -> Originalbild: zuerst Drehung rückgängig (um Arbeitsbild-Mitte), dann ×f
 const T=p=>{const dx=p[0]-cx,dy=p[1]-cy;return[(c*dx+s*dy+cx)*f,(-s*dx+c*dy+cy)*f]};
 // rotate() las Quelle bei (c·dx − s·dy, s·dx + c·dy) mit c=cos(a); die Umkehrung ist T oben (Winkel −a)
 const walls=R.W.map(x=>{const a=WP(x,x.s0,0),b=WP(x,x.s1,0);return{a:T(a),b:T(b),t:x.t*f,conf:+x.conf.toFixed(2),art:x.art,lay:x.lay||1,_w:x}});
 const open=R.open.map(o=>{const wi=walls.findIndex(q=>q._w===o.w);if(wi<0)return null;const W=walls[wi],L=Math.hypot(W.b[0]-W.a[0],W.b[1]-W.a[1]);
  const t=(o.s-o.w.s0)*f;const r={wi,t,wd:o.wd*f,kind:o.kind,conf:+o.conf.toFixed(2)};if(o.art)r.art=o.art;if(o.kind==='tuer'&&!o.art){r.hinge=o.hinge;r.side=o.side;r.dbl=!!o.dbl;
   // Drehpunkt und ein Punkt auf der Aufschlagseite im Originalbild (für die Übernahme ins Modell)
   r.hp=T(WP(o.w,o.hinge==='b'?o.s+o.wd/2:o.s-o.wd/2,0));r.sp=T(WP(o.w,o.s,o.side*(o.w.t/2+o.wd/2)))}if(o.lines)r.lines=o.lines;return t>0&&t<L?r:null}).filter(Boolean);
 const stairs=R.stairs.map(q=>{const P=(s,y)=>T(q.o==='h'?[s,y]:[y,s]);return{p:[P(q.x0,q.y0),P(q.x1,q.y0),P(q.x1,q.y1),P(q.x0,q.y1)],n:q.n,g:q.g*f,conf:q.conf}});
 walls.forEach(x=>delete x._w);return{walls,open,stairs}}

// Farbige Vektor-PDF (Revit, Archicad): Wände sind oft flächig grau/farbig gefüllt ohne Schraffur. Farben suchen, deren
// Flächen wie Wände aussehen (schmal und lang), diese schwarz machen; dunkle Linien (Bögen, Glas, Text) bleiben, helle
// Flächen (Räume, Terrain, Möbel) werden weiss. Liefert null, wenn keine solche Farbe da ist (Scan → normal weiter).
function farbVorbereiten(px,w,h,opt={}){const ch=opt.ch||4,N=w*h,mpp=opt.mpp||null,D=Math.max(w,h);
 const key=new Uint16Array(N),lum=new Uint8Array(N),H=new Map();let n=0;
 for(let i=0;i<N;i++){const r=px[i*ch],g=px[i*ch+1],b=px[i*ch+2],l=(r*299+g*587+b*114)/1000;lum[i]=l;const k=((r>>3)<<10)|((g>>3)<<5)|(b>>3);key[i]=k;
  if(l>=105&&l<=246){H.set(k,(H.get(k)||0)+1);n++}}
 const smin=mpp?Math.max(3,.06/mpp):3,smax=mpp?.62/mpp:D/45,lmin=mpp?.5/mpp:D/150,need=mpp?4*.1/(mpp*mpp):D*D/4000;
 // Papierfarbe = häufigste Farbe überhaupt (weiss, bei Scans oft getönt); Farben nahe daran sind keine Wandfüllung
 const A=new Map();for(let i=0;i<N;i+=7)A.set(key[i],(A.get(key[i])||0)+1);let bg=0,bv=-1;for(const [k,v] of A)if(v>bv){bv=v;bg=k}
 const rgb=k=>[(k>>10)<<3,((k>>5)&31)<<3,(k&31)<<3],B=rgb(bg),near=k=>{const c=rgb(k);return Math.hypot(c[0]-B[0],c[1]-B[1],c[2]-B[2])<48};
 const top=[...H.entries()].sort((a,b)=>b[1]-a[1]).slice(0,14);
 // Scan/Foto: Töne verrauscht über viele Farben verteilt – dann keine Farbflächen suchen (Vektor-PDF: wenige flache Farben)
 if(top.reduce((a,e)=>a+e[1],0)<.5*n)return null;
 const cand=top.filter(e=>e[1]>=N*.001&&!near(e[0]));
 const out=new Uint8Array(N).fill(255);for(let i=0;i<N;i++)if(lum[i]<150)out[i]=lum[i];
 const hr=new Uint16Array(N),vr=new Uint16Array(N),farben=[];
 for(const [k,cnt] of cand){
  for(let y=0;y<h;y++){let x=0;while(x<w){if(key[y*w+x]!==k){x++;continue}const x0=x;while(x<w&&key[y*w+x]===k)x++;const L=Math.min(65535,x-x0);for(let j=x0;j<x;j++)hr[y*w+j]=L}}
  for(let x=0;x<w;x++){let y=0;while(y<h){if(key[y*w+x]!==k){y++;continue}const y0=y;while(y<h&&key[y*w+x]===k)y++;const L=Math.min(65535,y-y0);for(let j=y0;j<y;j++)vr[j*w+x]=L}}
  // Wandpunkt: schmal in einer Richtung, lang in der anderen, und die Breite bleibt entlang der Wand gleich
  // (schräge Flächenränder, Terrain, Schriftreste ergeben treppige Streifen mit wechselnder Breite)
  const d=Math.max(2,Math.round(lmin/3)),same=(a,b)=>Math.abs(a-b)<=Math.max(1,a*.12);
  let wal=0;const ok=i=>{const a=hr[i],b=vr[i],s=Math.min(a,b),l=Math.max(a,b);if(!(s>=smin&&s<=smax&&l>=Math.max(lmin,3*s)))return false;
   const x=i%w,y=(i-x)/w;if(b<=a){if(x<d||x>=w-d)return false;const p=i-d,q=i+d;return key[p]===k&&key[q]===k&&same(b,vr[p])&&same(b,vr[q])}
   if(y<d||y>=h-d)return false;const p=i-d*w,q=i+d*w;return key[p]===k&&key[q]===k&&same(a,hr[p])&&same(a,hr[q])};
  for(let i=0;i<N;i++)if(key[i]===k&&ok(i))wal++;
  if(opt.dbg)opt.dbg.push([(k>>10)<<3,((k>>5)&31)<<3,(k&31)<<3,cnt,wal,Math.round(need)]);
  // Wandfarben sind dunkler als Raumflächen (Räume meist sehr hell); dieselbe Farbe kann auch Terrain sein – darum nur
  // die wandartigen Punkte übernehmen und einen kleinen Anteil genügen lassen
  const L=(((k>>10)<<3)*299+(((k>>5)&31)<<3)*587+((k&31)<<3)*114)/1000;
  if(wal>=need&&L<=218&&wal>=.08*cnt){for(let i=0;i<N;i++)if(key[i]===k&&ok(i))out[i]=0;farben.push([(k>>10)<<3,((k>>5)&31)<<3,(k&31)<<3])}}
 if(!farben.length)return null;
 // Kantenpunkte (Kantenglättung) zwischen Wand und Weiss/Linie: an schwarze Nachbarn anschliessen
 const o2=out.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(out[i]===0||lum[i]>246||lum[i]<105)continue;
  if((out[i-1]===0&&out[i+1]===0)||(out[i-w]===0&&out[i+w]===0))o2[i]=0}
 return{g:o2,farben}}

// Hauptfunktion. gray: Uint8Array (0 = schwarz), w,h; opt.mpp = Meter je Bildpunkt (falls bekannt), opt.dpi = Scanauflösung
function ausBild(gray,w,h,opt={}){
 const t0=Date.now(),msg=[];let mpp=opt.mpp||null,scale=null;
 if(opt.rgba){const F=farbVorbereiten(opt.rgba,w,h,{mpp,ch:opt.ch||4});if(F){gray=F.g;msg.push('Wände nach Füllfarbe erkannt ('+F.farben.length+' Farbe'+(F.farben.length>1?'n':'')+').')}
  else if(!gray){gray=new Uint8Array(w*h);const p=opt.rgba,c=opt.ch||4;for(let i=0;i<w*h;i++)gray[i]=(p[i*c]*299+p[i*c+1]*587+p[i*c+2]*114)/1000}}
 // Arbeitsauflösung: höchstens 3600 Punkte, bei bekanntem Massstab nicht feiner als 7 mm
 let f=Math.max(1,Math.ceil(Math.max(w,h)/3600));if(mpp)f=Math.max(f,Math.floor(.007/mpp)||1);
 let S=shrink(gray,w,h,f);let g=normalize(S.g,S.w,S.h);
 const ang=opt.gerade===false?0:skew(g,S.w,S.h);if(ang){g=rotate(g,S.w,S.h,ang);msg.push(`Scan um ${(ang*180/Math.PI).toFixed(2)}° gerade gerückt.`)}
 if(!mpp){// Massstabsuche immer bei ~100 dpi Papier: feiner zerfallen schraffierte Wände in Teilstreifen
  const k=opt.dpi&&opt.dpi/f>115?opt.dpi/f/100:1,Q=k>1?resample(g,S.w,S.h,k):{g,w:S.w,h:S.h};
  const sg0=scaleSearch(Q.g,Q.w,Q.h,opt.dpi?opt.dpi/f/k:null),sg=sg0&&{...sg0,mpp:sg0.mpp/k};
  if(!sg)return{walls:[],open:[],stairs:[],mpp:null,groups:[],msg:['Massstab nicht erkennbar – bitte zwei Punkte mit bekannter Länge angeben.'],ms:Date.now()-t0};
  scale={...sg,mpp:sg.mpp/f};mpp=scale.mpp;
  msg.push(sg.msst?`Massstab 1:${sg.msst}${sg.kopie!==1?' (verkleinerte Kopie '+Math.round(sg.kopie*100)+' %)':''} erkannt (${sg.src}).`:`Massstab geschätzt (${sg.src}) – bitte mit einem bekannten Mass prüfen.`)}
 const mw=mpp*f,P=params(mw);let R=analyse(g,S.w,S.h,P);R=prune(R,P);
 const C=clusters(R.W,P);let groups=C.filter(c=>c.len>=.3*(C[0]?C[0].len:0)&&c.ws.length>=4);
 const res=toImage(R,f,ang,S.w,S.h);
 // Meterangaben ergänzen
 for(const x of res.walls){x.tm=+(x.t*mpp).toFixed(3)}for(const o of res.open){o.wdm=+(o.wd*mpp).toFixed(2)}
 const grp=groups.map(c=>({bb:(()=>{const q=toImage({W:c.ws,open:[],stairs:[]},f,ang,S.w,S.h).walls;let b=[1e9,1e9,-1e9,-1e9];for(const x of q)for(const p of [x.a,x.b]){b=[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])]}return b})(),n:c.ws.length}));
 return{...res,mpp,scale,angle:ang,groups:grp,msg,ms:Date.now()-t0,work:{f,w:S.w,h:S.h}}}

// Massstab aus Texten einer Vektor-PDF: «1:100», «M 1:50», «Mst. 1 : 20»
function massstabAusText(txt){const m=String(txt).replace(/\s+/g,' ').match(/(?:^|[^\d.,])1\s?:\s?(20|25|50|100|200|250|500|1000)(?![\d.,])/);return m?+m[1]:null}
// Masszahlen («4.50», «2.71», «36») gegen gemessene Linienlängen prüfen: liefert Faktor Meter/Einheit oder null
function massstabAusMassen(items){// items: [{wert(m), laenge(Einheiten)}]
 const r=items.filter(i=>i.wert>.2&&i.laenge>0).map(i=>i.wert/i.laenge).sort((a,b)=>a-b);if(r.length<3)return null;
 // grösste Gruppe innerhalb ±1.5 %
 let best=null;for(let i=0;i<r.length;i++){let j=i;while(j+1<r.length&&r[j+1]<=r[i]*1.03)j++;const n=j-i+1;if(!best||n>best.n)best={n,v:r[(i+j)>>1]}}
 return best&&best.n>=3&&best.n>=r.length*.3?{f:best.v,n:best.n,von:r.length}:null}

const API={ausBild,farbVorbereiten,massstabAusText,massstabAusMassen,_:{shrink,normalize,skew,rotate,bars,pairs,analyse,params,paramsPx,scaleGuess,doorArc,glass}};
if(typeof globalThis!=='undefined')globalThis.BZERK=API;
if(typeof module!=='undefined'&&module.exports)module.exports=API;
})();
