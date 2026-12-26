import {pcLaden} from './pcladen.js';
// Gebäudehülle: Terrasse / Flachdach über vorspringenden Geschossen, Fallrohre an der Fassade (Bauteile),
// Bodenplatte und Decken unter dem ganzen Umriss (kein Rasen im Haus), Dachuntersicht und Stirnbrett in 3D.
// Daten: C.M.terrasse (GT…, je Geschoss mit Terrasse: Belag, Rand, Aufbau) und C.M.fallrohr (GR…, Lage an der Fassade).
// Für andere Module: C.huelle.ana() (Umriss je Geschoss, Terrassen), C.huelle.pipes() (Fallrohre mit z-Bereich und Rinnenstutzen),
// C.huelleIn([x,y]) (Punkt im Gebäude auf Terrain), C.huelle.terr(lvId) (Terrassen eines Geschosses mit Koten).
const C=window.CAD,THREE=C.THREE,STX=C.STX;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const $=s=>document.querySelector(s),esc=s=>C.esc(s),fm=x=>C.fm(x);
C.KINDS.push('terrasse','fallrohr');
C.XK.push({k:'terrasse',pre:'GT',name:'Terrasse'},{k:'fallrohr',pre:'GR',name:'Fallrohr'});
C.HOOKS.start.push(()=>{const M=C.M;for(const k of ['terrasse','fallrohr']){if(M.store)M.store[k]=M.store[k]||[];M[k]=M[k]||[]}if(!M.huelle)M.huelle={done:[]}});

/* ---------- Umriss je Geschoss: Zellraster aus allen Ecken, Füllung von aussen ---------- */
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */;
const TD={belag:'platten',rand:'dachrand',/* mod:gelaender nie automatisch ein Geländer (Christian 20.12.2026) */auf:.30,abs:.03,tief:1,gef:1.5};
const BELAG={platten:'Platten auf Stelzlager (begehbar)',kies:'Kies (nicht begehbar)',gruen:'extensiv begrünt'};
/* Brüstung: tragende Schicht Beton als Vorgabe (Christian 25.12.2026: «meistens als Beton … Backstein … zu wenig stabil»), wahlweise wie die Wand darunter.
   Grundriss (tuer5), Schnitt und Fassade nehmen alle diese eine Funktion: immer dasselbe Material (Christian: «1:1 immer genau das gleiche»). */
const TRAG=/^(mauer|ziegel|bk|backstein|ks|kalksand|porenbeton|install)/;C.bruMat=(t,m,kern)=>t&&t.s&&t.s.bruM==='wand'?m:(kern||TRAG.test(m||'')?'beton':m);
const RAND={dachrand:'Dachrand (Blende)',gelaender:'Dachrand + Geländer',bruestung:'Brüstung massiv'/* mod:gelaender Geländer = eigene Bauteile (mod/gelaender.js) */};
const AUSSENR=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
function parts(id){const out=[],M=C.M;
 for(const w of M.walls.filter(w=>w.lv===id&&!w.ab/* Abbruch zählt nicht zum neuen Gebäude (mod:bestand7) */)){const I=C.infC.get(w.id);if(!I)continue;const ex=C.WT[w.type].layers.some(l=>l[0]==='daemm')?2:3;
  C.wallPieces(w,(k,p)=>out.push({p:p.map(q=>[q[0],q[1]]),t:ex,w}),{ganz:true})}// mod:tempo Öffnungen zählen zur Wand: eine neue Tür ändert den Umriss nicht
 /* Aussenräume (Loggia, Balkon, Terrasse … als Raum angeschrieben) füllen den Umriss nicht: sie werden Terrasse mit Aufbau, Gefälle und Entwässerung (Christian 22.12.2026: «die Loggia habe ich sogar angeschrieben, aber es passiert nichts mit der Bodenfläche») */
 for(const r of M.rooms.filter(r=>r.lv===id&&!AUSSENR.test(r.name||'')))out.push({p:r.poly,t:1});
 for(const r of (C.zkExt?C.zkExt(id):[]))out.push({p:[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]],t:1,ex:1});// mod:zargeklick Terrasse gezogen
 out.forEach(o=>o.b=C.bbox(o.p));return out}
function axis(vals){const a=[...new Set(vals.map(r4))].sort((x,y)=>x-y),u=[];for(const v of a)if(!u.length||v-u[u.length-1]>.003)u.push(v);
 if(!u.length)return u;const o=[u[0]-.3];for(let i=0;i<u.length;i++){if(i){const g=u[i]-u[i-1],n=Math.ceil(g/.1-1e-9);for(let k=1;k<n;k++)o.push(u[i-1]+g*k/n)}o.push(u[i])}o.push(u[u.length-1]+.3);return o}
const lo_=(a,v)=>{let l=0,h=a.length;while(l<h){const m=(l+h)>>1;if(a[m]<v)l=m+1;else h=m}return l};
// mod:tempo wie lo_, aber mit Tabelle je Zentimeter statt Halbierungssuche (wird je Umriss hunderttausende Mal gefragt)
function suche(a){const n=a.length,x0=a[0],st=.01,m=Math.max(1,Math.ceil((a[n-1]-x0)/st)+1),B=new Int32Array(m);for(let b=0,i=0;b<m;b++){const v=x0+(b-1)*st;while(i<n&&a[i]<v)i++;B[b]=i}
 return v=>{let b=Math.floor((v-x0)/st);if(!(b>=0))return 0;if(b>=m)b=m-1;let i=B[b];while(i<n&&a[i]<v)i++;return i}}
const RANK=[0,1,3,2];// 0 leer, 1 Raum, 3 Innenwand, 2 Aussenwand
let CACHE={sig:null,A:null};
function sig(){const M=C.M;let s=M.walls.length+'|'+M.rooms.length+'|'+/* mod:tempo ohne Öffnungen, siehe parts() */M.levels.map(l=>l.id+l.z+'/'+l.h+'/'+(l.db||'')).join(',')+'|'+M.stairs.length;let h=0;
 /* nicht linear: eine Summe der Koordinaten bleibt beim Drehen um die Mitte gleich, dann blieb die Aussparung im Gelände am alten, ungedrehten Umriss stehen (Christian 22.12.2026, Loch im Terrain vor dem Haus) */
 const hz=(x,y)=>{const u=Math.round(x*1000),v=Math.round(y*1000);h=(h*31+u*7+v*13+((u*v)%9973))%1e9};
 for(const w of M.walls){hz(w.a[0],w.a[1]);hz(w.b[0],w.b[1]);h=(h+w.type.length+w.lv.length*7+(w.ab?11:0))%1e9}for(const r of M.rooms){for(const q of r.poly)hz(q[0],q[1]);if(AUSSENR.test(r.name||''))h=(h+17)%1e9}
 for(const st of M.stairs)h+=st.a[0]+st.a[1]*2+(st.dir[0]||0)*3+(st.w||1)*5+(st.fx?JSON.stringify(st.fx).length:0)+(+st.loch||0);
 return s+'|'+h.toFixed(4)+'|'+JSON.stringify(M.terrasse||[]).length+JSON.stringify((M.terrasse||[]).map(t=>[t.lv,t.belag,t.rand,t.auf,t.abs,t.tief,t.ext,t.hp,t.nutz,t.holzB,t.holzF]))}/* mod:zargeklick ext */
function ana(){const sg=sig();if(CACHE.sig===sg&&CACHE.A)return CACHE.A;C.joints();const M=C.M;
 const P=M.levels.map(l=>parts(l.id)),all=P.flat();if(!all.length){CACHE={sig:sg,A:null};return null}
 // Loggia/Balkon zählt nicht zum Umriss, ihre Kanten gehören aber ins Raster: sonst endet die Terrasse eines Balkons an der Fassade
 // nur Loggien, die auf dem Geschoss darunter stehen (eine ganz auskragende Loggia ohne Geschoss darunter prüft mod/ug6 selbst)
 const bb=P0=>{const xs0=P0.map(q=>q[0]),ys0=P0.map(q=>q[1]);return[Math.min(...xs0),Math.min(...ys0),Math.max(...xs0),Math.max(...ys0)]};
 const LGP=M.rooms.filter(r=>{if(!AUSSENR.test(r.name||'')||!r.poly||r.poly.length<3)return false;const li=M.levels.findIndex(l=>l.id===r.lv);if(li<1)return false;const b=bb(r.poly);
  return P[li-1].some(o=>{const c=bb(o.p);return Math.min(b[2],c[2])-Math.max(b[0],c[0])>.05&&Math.min(b[3],c[3])-Math.max(b[1],c[1])>.05})}).flatMap(r=>r.poly);
 const xs=axis(all.flatMap(o=>o.p.map(q=>q[0])).concat(LGP.map(q=>q[0]))),ys=axis(all.flatMap(o=>o.p.map(q=>q[1])).concat(LGP.map(q=>q[1]))),nx=xs.length-1,ny=ys.length-1,N=nx*ny;
 const cx=i=>(xs[i]+xs[i+1])/2,cy=j=>(ys[j]+ys[j+1])/2,K=(i,j)=>j*nx+i;
 const T=[],IN=[];
 for(const ps of P){const t=new Uint8Array(N);
  for(const o of ps){const [x0,y0,x1,y1]=o.b;const i0=Math.max(0,lo_(xs,x0)-1),i1=Math.min(nx-1,lo_(xs,x1)),j0=Math.max(0,lo_(ys,y0)-1),j1=Math.min(ny-1,lo_(ys,y1));
   // mod:tempo je Zeile die Schnittpunkte der Kanten statt je Zelle C.inPoly (gleiche Regel: innen = ungerade Zahl Kanten rechts davon)
   const Q=o.p,rk=RANK[o.t],X=[];for(let j=j0;j<=j1;j++){const y=cy(j);if(y<y0||y>y1)continue;X.length=0;for(let a=0,b=Q.length-1;a<Q.length;b=a++){const p=Q[a],q=Q[b];if((p[1]>y)!==(q[1]>y))X.push((q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])}if(!X.length)continue;
    const xm=Math.max(...X);for(let i=i0;i<=i1;i++){const x=cx(i);if(x<x0||x>x1)continue;if(x>=xm)break;const k=K(i,j);if(RANK[t[k]]>=rk)continue;let c=false;for(let s=0;s<X.length;s++)if(x<X[s])c=!c;if(c)t[k]=o.t}}}
  // von aussen füllen: alles, was nicht erreicht wird, liegt im Umriss
  const out=new Uint8Array(N),st=[];for(let i=0;i<nx;i++)for(const j of [0,ny-1])if(!t[K(i,j)]){out[K(i,j)]=1;st.push(K(i,j))}for(let j=0;j<ny;j++)for(const i of [0,nx-1])if(!t[K(i,j)]&&!out[K(i,j)]){out[K(i,j)]=1;st.push(K(i,j))}
  // Loggia: eine über sie gezogene Terrassenfläche (Geschoss darüber) schliesst sie nicht zum Innenraum, Boden und Brüstung bleiben
  // (Christian 26.12.2026, 911: «Loggia ist auch komplett rausgefallen … Die Brüstung hört einfach auf»)
  {const lv=M.levels[T.length].id;if(ps.some(o=>o.ex))for(const r of M.rooms){if(r.lv!==lv||!AUSSENR.test(r.name||'')||!r.poly||r.poly.length<3)continue;const b=bb(r.poly);
   for(let j=0;j<ny;j++){const y=cy(j);if(y<b[1]||y>b[3])continue;for(let i=0;i<nx;i++){const x=cx(i),k=K(i,j);if(x<b[0]||x>b[2]||t[k]>1||out[k]||!C.inPoly([x,y],r.poly))continue;t[k]=0;out[k]=1;st.push(k)}}}}
  {const geh=q=>{if(!out[q]&&!t[q]){out[q]=1;st.push(q)}};while(st.length){const k=st.pop(),i=k%nx;if(i+1<nx)geh(k+1);if(i>0)geh(k-1);if(k+nx<N)geh(k+nx);if(k>=nx)geh(k-nx)}}
  const inn=new Uint8Array(N);for(let k=0;k<N;k++)inn[k]=out[k]?0:1;T.push(t);IN.push(inn)}
 const sx=suche(xs),sy=suche(ys),at2=(x,y)=>{const i=sx(x)-1,j=sy(y)-1;return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i};
 const A={xs,ys,nx,ny,N,cx,cy,K,T,IN,P,terr:[],at:p=>at2(p[0],p[1]),area:k=>(xs[k%nx+1]-xs[k%nx])*(ys[((k/nx)|0)+1]-ys[(k/nx)|0])};
 // Terrassen: Zellen im Geschoss darunter, nicht im Geschoss darüber
 // Loggia (Raum «Loggia» usw.): ihr Boden ist Terrasse des Geschosses darunter, über ihr liegt aber die Decke wie über dem Geschoss
 // (Christian 23.12.2026: «über der Loggia hat es keine Brüstung, Boden ist aber hinausgezogen») → für die Terrasse darüber zählt sie zum Umriss
 const LOG=M.levels.map((l,li)=>{const g=new Uint8Array(N);let any=0;for(const r of M.rooms){if(r.lv!==l.id||!AUSSENR.test(r.name||'')||!r.poly||r.poly.length<3)continue;
   const xs0=r.poly.map(q=>q[0]),ys0=r.poly.map(q=>q[1]),bx0=Math.min(...xs0),bx1=Math.max(...xs0),by0=Math.min(...ys0),by1=Math.max(...ys0);
   for(let k=0;k<N;k++){const x=cx(k%nx),y=cy((k/nx)|0);if(x<bx0||x>bx1||y<by0||y>by1||IN[li][k])continue;if(C.inPoly([x,y],r.poly)){g[k]=1;any=1}}}return any?g:null});A.LOG=LOG;
 for(let li=0;li<M.levels.length-1;li++){const lo=M.levels[li],hi=M.levels[li+1];if(hi.z<.3)continue;const a=LOG[li]||LOG[li+1]?IN[li].map((v,k)=>v||(LOG[li]&&LOG[li][k]&&(li===0||IN[li-1][k]))||(LOG[li+1]&&LOG[li+1][k])):IN[li]/* Balkonteil einer Loggia (vor der Fassade darunter) hat kein Dach: das Geschoss darüber reicht nur über den gedeckten Teil (Christian 24.12.2026) *//* Loggia, die über die Fassade hinaus geschoben ist (Balkon): ihr Boden ist Terrasse, auch wo unten kein Geschoss ist */,b=IN[li+1],tt=new Uint8Array(N);let any=0;for(let k=0;k<N;k++)if(a[k]&&!b[k]){tt[k]=1;any=1}if(!any)continue;
  {// mod:gelaender schmale Streifen zwischen Fassade darüber und Aussenkante (Wand steht auf der Wand) sind keine Terrasse
   const D4=[[1,0],[-1,0],[0,1],[0,-1]],dist=(x,y,dx,dy,r0,arr,want)=>{for(let r=.01;r<=r0;r+=.02){const k=at2(x+dx*r,y+dy*r);const v=k<0?0:arr[k];if(!!v===want)return r}return 9};
   // mod:tempo Vorauswahl: Weg bis zur Aussenkante in die eine und bis zur Fassade in die andere Richtung, je Zeile/Spalte einmal abgelaufen
   const eng=new Uint8Array(N),lauf=(n,m,ix,ko)=>{for(let q=0;q<m;q++){let u=ko[0],v=-1e9;const A1=new Float64Array(n),B1=new Float64Array(n);for(let i=0;i<n;i++){const k=ix(i,q);if(!a[k])u=ko[i+1];if(b[k])v=ko[i+1];A1[i]=ko[i]-u;B1[i]=ko[i]-v}
     u=ko[n];v=1e9;for(let i=n-1;i>=0;i--){const k=ix(i,q);if(!a[k])u=ko[i];if(b[k])v=ko[i];const w=ko[i+1]-ko[i];if(A1[i]+w+v-ko[i+1]<.36||u-ko[i+1]+w+B1[i]<.36)eng[k]=1}}};
   lauf(nx,ny,(i,q)=>q*nx+i,xs);lauf(ny,nx,(i,q)=>i*nx+q,ys);
   const kill=[];for(let k=0;k<N;k++){if(!tt[k]||!eng[k])continue;const x=cx(k%nx),y=cy((k/nx)|0);for(const [dx,dy] of D4){const da=dist(x,y,dx,dy,.3,a,false);if(da>.32)continue;if(da+dist(x,y,-dx,-dy,.3,b,true)<=.32){kill.push(k);break}}}for(const k of kill)tt[k]=0}
  const seen=new Uint8Array(N);let ci=0;
  for(let k0=0;k0<N;k0++){if(!tt[k0]||seen[k0])continue;const cells=[],st=[k0];seen[k0]=1;while(st.length){const k=st.pop();cells.push(k);const i=k%nx,j=(k/nx)|0;for(const [p,q] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){if(p<0||q<0||p>=nx||q>=ny)continue;const kk=K(p,q);if(tt[kk]&&!seen[kk]){seen[kk]=1;st.push(kk)}}}
   let ar=0,bx=[1e9,1e9,-1e9,-1e9];for(const k of cells){ar+=A.area(k);const i=k%nx,j=(k/nx)|0;bx=[Math.min(bx[0],xs[i]),Math.min(bx[1],ys[j]),Math.max(bx[2],xs[i+1]),Math.max(bx[3],ys[j+1])]}
   if(ar<1||Math.min(bx[2]-bx[0],bx[3]-bx[1])<.5)continue;
   const set=new Uint8Array(N);cells.forEach(k=>set[k]=1);const tl=T[li];
   // Dachrand = Aussenwand-Zellen, die vom äusseren Rand her zusammenhängen (eine Aussenwand mitten in der Terrasse liegt unter der Decke)
   const deck=new Uint8Array(N),par=new Uint8Array(N),inL=IN[li],st2=[];let ad=0;
   const outAt=(x,y)=>{const k=at2(x,y);return k<0||!inL[k]},D8=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
   const upAt=(x,y)=>{const k=at2(x,y);return k>=0&&!!IN[li+1][k]};// mod:gelaender Dachrand nie entlang der Fassade darüber (Wand steht auf der Kante)
   // mod:terrasse3 Brüstung = Wandband am Aussenrand: je Achsrichtung nach aussen durch Wand ins Freie, nach innen nach höchstens Wanddicke auf die Fläche.
   // Diagonalen zählen nicht mehr (sonst hörte die Brüstung 40 cm vor der Fassade darüber auf), Wandstummel unter der Terrasse sind kein «Nocken» mehr.
   const D4=[[1,0],[-1,0],[0,1],[0,-1]],wallAt=(x,y)=>{const k=at2(x,y);return k>=0&&tl[k]>=2};
   const goOut=(x,y,dx,dy)=>{for(let r=.02;r<=.6;r+=.02){const p=x+dx*r,q=y+dy*r;if(outAt(p,q))return r;if(!wallAt(p,q))return 9}return 9},goIn=(x,y,dx,dy)=>{for(let r=.02;r<=.8;r+=.02){const p=x+dx*r,q=y+dy*r;if(outAt(p,q)||!wallAt(p,q))return r}return 9};
   for(const k of cells){if(tl[k]!==2)continue;const x=cx(k%nx),y=cy((k/nx)|0);
    const band=(p,q,dx,dy)=>{if(!wallAt(p,q))return 9;const ro=goOut(p,q,dx,dy);return ro>.6?9:ro+goIn(p,q,-dx,-dy)};
    if(D4.some(([dx,dy])=>{const ro=goOut(x,y,dx,dy);if(ro>.6)return false;let bd=band(x,y,dx,dy);for(const s of [.3,.6,-.3,-.6])bd=Math.min(bd,band(x-dy*s,y+dx*s,dx,dy));if(bd>.8||ro>bd+.03)return false;
     for(let r=.05;r<=.55;r+=.05)if(upAt(x-dx*r,y-dy*r))return false;return true}))par[k]=1}
   for(const k of cells)if(!par[k]){deck[k]=1;ad+=A.area(k)}
   if(ad<.8)continue;
   A.terr.push(mkTerr(A,{lo,hi,li,ci:ci++,cells,set,deck,par,area:ad,bx}))}}
 // äusserer Umriss je Geschoss (für Fallrohre an der Fassade)
 A.edges=M.levels.map((l,li)=>bnd(A,k=>IN[li][k]));
 CACHE={sig:sg,A};return A}
// Rechtecke aus Zellen (Zeile für Zeile, dann nach oben verlängern)
function rects(A,f){const {nx,ny,xs,ys,K}=A,used=new Uint8Array(A.N),o=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=K(i,j);if(!f(k)||used[k])continue;let i1=i;while(i1+1<nx&&f(K(i1+1,j))&&!used[K(i1+1,j)])i1++;let j1=j;
  for(;;){if(j1+1>=ny)break;let ok=true;for(let a=i;a<=i1;a++){const q=K(a,j1+1);if(!f(q)||used[q]){ok=false;break}}if(!ok)break;j1++}
  for(let b=j;b<=j1;b++)for(let a=i;a<=i1;a++)used[K(a,b)]=1;o.push([xs[i],ys[j],xs[i1+1],ys[j1+1]])}return o}
// Randlinien einer Zellmenge: [a,b,n] mit Normale nach aussen
function bnd(A,f){const {nx,ny,xs,ys,K}=A,H=new Map(),V=new Map(),put=(m,key,s0,s1,n)=>{if(!m.has(key))m.set(key,[]);m.get(key).push([s0,s1,n])};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=K(i,j);if(!f(k))continue;const g=(a,b)=>a>=0&&b>=0&&a<nx&&b<ny&&f(K(a,b));
  if(!g(i,j-1))put(H,ys[j]+'|-1',xs[i],xs[i+1],[0,-1]);if(!g(i,j+1))put(H,ys[j+1]+'|1',xs[i],xs[i+1],[0,1]);if(!g(i-1,j))put(V,xs[i]+'|-1',ys[j],ys[j+1],[-1,0]);if(!g(i+1,j))put(V,xs[i+1]+'|1',ys[j],ys[j+1],[1,0])}
 const o=[];for(const [m,hz] of [[H,1],[V,0]])for(const [key,l] of m){const c=+key.split('|')[0],seg=[];l.sort((a,b)=>a[0]-b[0]);let cur=null;
  for(const s of l){if(cur&&s[0]<=cur[1]+1e-6)cur[1]=Math.max(cur[1],s[1]);else{if(cur)seg.push(cur);cur=[s[0],s[1],s[2]]}}if(cur)seg.push(cur);
  for(const s of seg)o.push({a:hz?[s[0],c]:[c,s[0]],b:hz?[s[1],c]:[c,s[1]],n:s[2]})}
 return o}
const TS=lvId=>Object.assign({},TD,(C.M.terrasse||[]).find(e=>e.lv===lvId)||{});
function mkTerr(A,t){const s=TS(t.hi.id),zOG=t.hi.z;let ok,zd;
 // tief 2 = Attika eben (Christian 24.12.2026, Bürostandard): Boden eben hinaus, UK Decke überall gleich, Decke innen um die Differenz der Aufbauten dicker (lo.db), unter der Terrasse s.dkT
 const dk=s.tief===2&&+s.dkT>0?+s.dkT:(+t.lo.db||.28);if(s.tief){ok=zOG-(+s.abs||0);zd=ok-(+s.auf||.3)}else{zd=zOG-C.FA;ok=zd+(+s.auf||.3)}
 const zp=ok+(s.hp!=null&&isFinite(+s.hp)?+s.hp:s.rand==='bruestung'?1:.15)/* mod:handauto Höhe von Hand */;Object.assign(t,{s,ok,zd,zu:zd-dk,zp,zg:ok+1,zOG});
 t.deckR=rects(A,k=>t.deck[k]);t.parR=rects(A,k=>t.par[k]);t.outer=bnd(A,k=>t.set[k]).filter(e=>{const m=mul(add(e.a,e.b),.5),q=A.at(add(m,mul(e.n,.02)));return q<0||!A.IN[t.li][q]});
 t.deckB=bnd(A,k=>t.deck[k]);
 // Dachwasserablauf: Deckzelle am weitesten weg vom oberen Geschoss, 35 cm von den Rändern
 let hc=[0,0],hn=0;for(let k=0;k<A.N;k++)if(A.IN[t.li+1][k]){hc=add(hc,[A.cx(k%A.nx),A.cy((k/A.nx)|0)]);hn++}hc=hn?mul(hc,1/hn):[(t.bx[0]+t.bx[2])/2,(t.bx[1]+t.bx[3])/2];
 let far=null,fd=-1,dc=[0,0],dn=0;for(const k of t.cells){if(!t.deck[k])continue;const p=[A.cx(k%A.nx),A.cy((k/A.nx)|0)];dc=add(dc,p);dn++;const d=len(sub(p,hc));if(d>fd){fd=d;far=p}}dc=mul(dc,1/dn);
 let da=far;for(const m of [.35,.25,.15]){const q=[far[0]+Math.sign(dc[0]-far[0])*m,far[1]+Math.sign(dc[1]-far[1])*m],k=A.at(q);if(k>=0&&t.deck[k]){da=q;break}}t.da=da;
 // Fallrohr dazu: nächster Aussenrand, 8 cm vor der Fassade; Notüberlauf 0.8 m daneben
 let best=null,bd=1e9;for(const e of t.outer){const u=sub(e.b,e.a),L=len(u);if(L<.3)continue;const v=mul(u,1/L),s=Math.max(.25,Math.min(L-.25,dot(sub(da,e.a),v))),q=add(e.a,mul(v,s)),d=len(sub(q,da));if(d<bd){bd=d;best={e,v,s,L,q}}}
 if(best){t.rw=add(best.q,mul(best.e.n,.08));const s2=best.s+(best.s+.8<=best.L-.2?.8:-.8);t.nue={p:add(best.e.a,mul(best.v,Math.max(.2,Math.min(best.L-.2,s2)))),n:best.e.n,v:best.v}}
 return t}
function terrOf(lvId){const A=ana();return A?A.terr.filter(t=>t.hi.id===lvId):[]}

/* ---------- Dach: Fallrohre des Kerns weg, Rinnen merken ---------- */
{const orig=STX.roof;STX.roof=()=>{let g=orig?orig():undefined;if(g===undefined)g=C.roofGeo();// STX.inR ist hier gesetzt: Kern rechnet sein Satteldach
 if(g&&g.solids)g=Object.assign({},g,{solids:g.solids.filter(s=>!s.rohr)});return g}}
function gutters(RG){if(!RG)return[];const o=[];for(const s of RG.solids||[]){if(!s.rinne)continue;const q=s.bot,l01=len(sub(q[1],q[0])),l12=len(sub(q[2],q[1]));
 const [a,b]=l01>=l12?[mul(add(q[0],q[3]),.5),mul(add(q[1],q[2]),.5)]:[mul(add(q[0],q[1]),.5),mul(add(q[3],q[2]),.5)];o.push({a:[a[0],a[1]],b:[b[0],b[1]],z:q[0][2],w:Math.min(l01,l12)})}return o}

/* ---------- Fallrohre: Soll-Lage aus Rinnen und Terrassen, Bauteile in C.M.fallrohr ---------- */
const FRA=.10;/* Fallrohr Ø 10 cm, 5 cm vor der fertigen Fassade (Christian 25.12.2026, Ausdruck 1:50: «+5») */
function facadeNear(A,p,maxD=1e9,lvIdx){let best=null,bd=maxD;A.edges.forEach((es,li)=>{if(lvIdx!=null&&li!==lvIdx)return;for(const e of es){const u=sub(e.b,e.a),L=len(u);if(L<1e-6)continue;const v=mul(u,1/L),s=Math.max(0,Math.min(L,dot(sub(p,e.a),v))),q=add(e.a,mul(v,s)),d=len(sub(p,q));if(d<bd){bd=d;best={q,n:e.n,li,d,e}}}});return best}
function ideal(){const A=ana(),M=C.M;if(!A)return[];const RG=C.roofGeo(),out=[],top=M.levels.length-1;
 const gs=gutters(RG);
 if(RG&&gs.length){const ar=Math.abs((RG.s1-RG.s0)*(RG.ce1-RG.ce0))||50;
  gs.forEach((g,gi)=>{const u=sub(g.b,g.a),L=len(u),v=mul(u,1/L),mid=mul(add(g.a,g.b),.5);
   // Fassade unter der Rinne (oberstes Geschoss)
   const f=facadeNear(A,mid,3,top);if(!f)return;const off=add(f.q,mul(f.n,FRA)),proj=s=>add(off,mul(v,s-dot(sub(mid,g.a),v)));
   // Gebäudelänge entlang der Rinne
   const es=A.edges[top].filter(e=>Math.abs(dot(e.n,f.n)-1)<1e-6&&Math.abs(dot(sub(e.a,f.q),f.n))<.02);let t0=1e9,t1=-1e9;for(const e of es)for(const q of [e.a,e.b]){const t=dot(sub(q,g.a),v);t0=Math.min(t0,t);t1=Math.max(t1,t)}
   if(t0>t1){t0=0;t1=L}const n=Math.max(1,Math.ceil(ar/gs.length/80),Math.ceil((t1-t0)/15)),pos=[];
   if(n===1){const c=[t0+.3,t1-.3].map(s=>({s,p:proj(s)}));const land=c.map(x=>pipeEnd(A,x.p,99).terr?1:0);pos.push(land[0]<=land[1]?c[0]:c[1])}
   else for(let k=0;k<n;k++){const s=t0+.3+(t1-t0-.6)*k/(n-1);pos.push({s,p:proj(s)})}
   pos.forEach((x,k)=>out.push({key:'R'+gi+'.'+k,p:x.p,n:f.n,lv:M.levels[top].id}))})}
 else if(RG&&RG.entw&&C.dachw){if(C.dachw.zu())for(const x of C.dachw.soll(RG))out.push({key:x.key,p:x.p,n:x.n,lv:M.levels[top].id})}/* mod:dachwasser am Ablauf, sobald der Umriss geschlossen ist */
 else if(RG&&RG.typ==='flach'){const e=RG.e;[[e[0],e[1],[-1,0]],[e[2],e[3],[1,0]]].forEach((c,k)=>{const f=facadeNear(A,[c[0],c[1]],2,top);if(f)out.push({key:'F'+k,p:add(add(f.q,mul(f.n,.08)),mul([f.n[1],-f.n[0]],k?.3:-.3)),n:f.n,lv:M.levels[top].id})})}
 // Christian 25.12.2026: je Ablauf (auch verschobene und zusätzliche) ein Fallrohr, aussen an der Fassade (Vorgabe) oder innen; Leitung vom Einlauf dorthin, geht beim Verschieben mit
 for(const t of A.terr){const F=C.gef6&&C.gef6.felder?C.gef6.felder(t):[];if(!F.length){if(t.rw)out.push({key:'T|'+t.lo.id+'|'+t.ci,p:t.rw,lv:t.lo.id});continue}
  for(const f of F){const key='T|'+t.lo.id+'|'+t.ci+(f.i?'|'+f.i:''),D=[r4(f.D[0]),r4(f.D[1])];
   if(C.gef6.frArt&&C.gef6.frArt(t,f.i)==='innen')out.push({key,p:D,lv:t.lo.id,innen:1,da:D});else{const q=rwAt(t,f.D);if(q)out.push({key,p:q,lv:t.lo.id,da:D})}}}
 // doppelte (Ecken) weg
 const o2=[];for(const x of out)if(x.innen||!o2.some(y=>!y.innen&&len(sub(x.p,y.p))<.6))o2.push(x);return o2}
// Fallrohr nie vor einem Fenster oder einer Tür (Christian 25.12.2026, Grundriss OG: «DW vor Fenster?»): Öffnungen aller Geschosse unter der Terrasse
function vorOeff(p,zT){for(const o of C.M.open||[]){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)continue;const lv=C.lvOf(w.lv);if(!lv||lv.z>zT-.3)continue;const I=C.infC.get(w.id);if(!I)continue;
  const r=sub(p,I.a),dn=Math.abs(dot(r,I.n)),s=dot(r,I.u),hw=(+o.w||.9)/2;if(dn<I.T/2+.35&&s>o.t-hw-.25&&s<o.t+hw+.25)return o}return null}/* 25 cm neben der Öffnung: Leibung, Fensterbank, Storenführung */
// Fallrohr zum Ablauf D: Aussenrand der Terrasse, 5 cm vor der Fassade; nicht vor Öffnungen, lieber in der Gebäudeecke (Büroplan 597: «DW» in der Ecke)
function rwAt(t,D){let best=null,bc=1e9,alt=null,ad=1e9;for(const e of t.outer){const u=sub(e.b,e.a),L=len(u);if(L<.6)continue;/* keine kurzen Absätze im Umriss, sonst stand das Fallrohr in der Brüstung (Christian 25.12.2026) */const v=mul(u,1/L);
  {const s=Math.max(.25,Math.min(L-.25,dot(sub(D,e.a),v))),q=add(e.a,mul(v,s)),d=len(sub(q,D));if(d<ad){ad=d;alt=add(q,mul(e.n,FRA))}}
  const N=Math.max(2,Math.ceil((L-.3)/.05)),S0=[Math.max(.15,Math.min(L-.15,dot(sub(D,e.a),v)))/* genau beim Ablauf */];for(let k=0;k<=N;k++)S0.push(.15+(L-.3)*k/N);for(const s of S0){const q=add(e.a,mul(v,s)),p=add(q,mul(e.n,FRA));if(vorOeff(p,t.ok))continue;const ecke=s<.31||s>L-.31,c=len(sub(q,D))+(ecke?0:1.5)/* Ecke bis 1.5 m weiter weg vorziehen (Büroplan 911: DW in der Gebäudeecke), sonst kurze Leitung */;if(c<bc){bc=c;best=p}}}
 return best||alt}
// unteres Ende: auf einer Terrasse oder am Boden
function pipeEnd(A,p,zTop){for(const t of A.terr.slice().sort((a,b)=>b.ok-a.ok)){if(t.ok>=zTop-.3)continue;const k=A.at(p);if(k>=0&&t.set[k])return{z:t.ok,terr:t}/* mod:gelaender auch über dem Dachrand: Fallrohr endet auf der Terrasse */}const zt=C.terrZ?C.terrZ(p):null/* Christian 25.12.2026 22:42: Fallleitung immer bis an den Boden (Terrain an dieser Stelle) */;return{z:zt!=null&&isFinite(zt)?zt:(C.M.levels.find(l=>Math.abs(l.z)<.05)||{z:0}).z-.22,terr:null}}
let SYNC=false;
function frSync(){if(SYNC)return false;SYNC=true;try{const M=C.M;if(!M.store||!M.store.fallrohr)return false;if(!M.huelle)M.huelle={done:[]};const A=ana();let ch=false;
 // Terrassen-Bauteile (Einstellungen) je Geschoss
 const need=new Set((A?A.terr:[]).map(t=>t.hi.id));
 // Bürostandard Attika (Christian 24.12.2026 «sonst ist es nachher übernommen»): entsteht eine neue Terrasse auf dem obersten Geschoss über Räumen, gleich «Attika eben».
 // Nur in Zeichnungen, die diese Regel schon kennen (M.huelle.attV): eine ältere Zeichnung ändert sich beim Öffnen nicht still, dort bleibt der Hinweis mit «Beheben».
 const kennt=!!M.huelle.attV;if(!kennt){M.huelle.attV=1}const neu=[];
 for(const id of need)if(!M.store.terrasse.some(e=>e.lv===id)){const e={id:C.nid('GT'),lv:id,...TD};M.store.terrasse.push(e);if(kennt)neu.push(e);ch=true}
 for(const e of neu){const t=A.terr.find(t=>t.hi.id===e.lv);if(t&&attikaFall(A,t)){SYNC=false;try{attika(e,2,true)}finally{SYNC=true}}}
 for(const e of M.store.terrasse.slice())if(!need.has(e.lv)&&!e.fix){M.store.terrasse.splice(M.store.terrasse.indexOf(e),1);ch=true}
 const want=ideal(),done=new Set(M.huelle.done||[]);
 for(const w of want){const e=M.store.fallrohr.find(x=>x.key===w.key);if(e){if(e.auto&&len(sub(e.p,w.p))>.005){e.p=[r4(w.p[0]),r4(w.p[1])];ch=true}if(e.auto&&(!!e.innen!==!!w.innen||JSON.stringify(e.da||null)!==JSON.stringify(w.da||null))){if(w.innen)e.innen=1;else delete e.innen;if(w.da)e.da=w.da;else delete e.da;ch=true}continue}
  if(done.has(w.key)&&!w.innen)continue;if(M.store.fallrohr.some(x=>!x.auto&&len(sub(x.p,w.p))<1))continue;
  M.store.fallrohr.push({id:C.nid('GR'),key:w.key,lv:w.lv,p:[r4(w.p[0]),r4(w.p[1])],auto:1,mat:'Titanzink',...(w.innen?{innen:1}:{}),...(w.da?{da:w.da}:{})});done.add(w.key);ch=true}
 for(const e of M.store.fallrohr.slice())if(e.auto&&!want.some(w=>w.key===e.key)){M.store.fallrohr.splice(M.store.fallrohr.indexOf(e),1);ch=true}
 M.huelle.done=[...done];if(ch){C.syncView();/* noch nicht übernommene Bauteile nicht verlieren (Test 194) */C.buildView();C.lastSnap=C.snap();C.save()}return ch}finally{SYNC=false}}
// Nie frei hängend (Christian 25.12.2026 22:42: «Entweder einen Pfosten oder an die Fassade nach hinten»): steht das Rohr in einem Geschoss nicht vor einer Fassade
// (Loggia/Balkon kragt aus), läuft es unter der Platte zum Pfosten (e.weg 'pfosten', Vorgabe wenn einer da ist) oder an die Fassade dahinter ('fassade'), nicht vor eine Öffnung.
// Ein Pfosten wird nie dazugezeichnet. Rückgabe null (steht an der Fassade), {p2,zK,art,pf} oder {frei:1} (nichts in der Nähe → Meldung).
function weg(A,e,p,zTop,zBot){const M=C.M;let li0=-1;
 for(let li=M.levels.length-1;li>=0;li--){const L=M.levels[li];if(L.z>=zTop-.3||L.z+L.h<=zBot+.3||L.z+L.h<=.05/* UG: unter Terrain steht das Rohr am Sockel */)continue;if(!facadeNear(A,p,.35,li)){li0=li;break}}
 if(li0<0)return null;const L=M.levels[li0],zK=L.z+L.h-(C.FA||.12)-(+L.db||.28)-.12;
 let pf=null,pd=1.5;for(const s of M.stuetzen||[]){if(s.lv!==L.id||!s.p)continue;const d=len(sub(s.p,p));if(d<pd){pd=d;pf=s}}
 let best=null,bc=6;for(const ed of A.edges[li0]||[]){const u=sub(ed.b,ed.a),Le=len(u);if(Le<.3)continue;const v=mul(u,1/Le),N=Math.max(2,Math.ceil((Le-.3)/.05)),S=[Math.max(.15,Math.min(Le-.15,dot(sub(p,ed.a),v)))];for(let k=0;k<=N;k++)S.push(.15+(Le-.3)*k/N);
  for(const s0 of S){const q=add(add(ed.a,mul(v,s0)),mul(ed.n,FRA)),c=len(sub(q,p));if(c>=bc||vorOeff(q,zK))continue;bc=c;best=q}}
 const art=e.weg==='fassade'||!pf?'fassade':'pfosten';
 if(art==='pfosten'){const r=(pf.form==='rund'?(+pf.b||.3)/2:Math.max(+pf.b||.3,+pf.h||+pf.b||.3)/2)+FRA*.6,d=nrm(sub(p,pf.p));return{p2:add(pf.p,mul(len(d)?d:[1,0],r)),zK,art,pf:pf.id,li:li0,fas:!!best}}
 return best?{p2:best,zK,art,pf:pf?pf.id:null,li:li0,fas:true}:{frei:1,li:li0,pf:pf?pf.id:null}}
// Lage und Höhen eines Fallrohrs (für Plan, Schnitt, 3D)
function pipeGeo(e){const A=ana();if(!A)return null;const M=C.M,RG=C.roofGeo(),p=e.p;let zTop=null,o=null,via='';
 if(e.innen){const t=A.terr.find(t=>{const k=A.at(p);return k>=0&&t.deck[k]});if(t){const zt=t.zd,end=pipeEnd(A,p,zt-.3);return{p,zTop:zt,zBot:end.z,o:null,via:'innen',terr:end.terr,n:null,wall:null,da:e.da||null,innen:1}}}
 const DWR=C.dachw&&C.dachw.rohr(e,RG);if(DWR){zTop=DWR.zTop;via='flachdach'}/* mod:dachwasser */
 for(const g of gutters(RG)){const u=sub(g.b,g.a),L=len(u),v=mul(u,1/L),s=dot(sub(p,g.a),v);if(s<-.2||s>L+.2)continue;const q=add(g.a,mul(v,Math.max(0,Math.min(L,s)))),d=len(sub(q,p));if(d<1.6&&(zTop==null||g.z>zTop)){zTop=g.z;o=q;via='rinne'}}
 if(zTop==null)for(const t of A.terr){const f=t.outer.some(ed=>{const u=sub(ed.b,ed.a),L=len(u),v=mul(u,1/L),s=dot(sub(p,ed.a),v);return s>-.1&&s<L+.1&&Math.abs(dot(sub(p,ed.a),ed.n))<.3});if(f&&(zTop==null||t.ok>zTop)){zTop=e.da?leitZ(t,e.da):t.ok+.05;via='terrasse'}}
 if(zTop==null&&RG&&RG.typ==='flach'){zTop=RG.zTop-.1;via='flachdach'}
 if(zTop==null){const f=facadeNear(A,p,.5);const l=f?M.levels[f.li]:M.levels[M.levels.length-1];zTop=l.z+l.h-.1;via='frei'}
 let end=pipeEnd(A,p,zTop);const f=facadeNear(A,p,.6),w=end.terr?null:weg(A,e,p,zTop,end.z);let n2=null;if(w&&w.p2){end=pipeEnd(A,w.p2,w.zK);const f2=facadeNear(A,w.p2,.6,w.li);n2=f2?f2.n:null}
 return{p,zTop,zBot:end.z,o,via,terr:end.terr,n:f?f.n:null,wall:f?f.q:null,da:DWR?DWR.da:via==='terrasse'&&e.da?e.da:null,...(DWR&&DWR.ohneKasten?{ohneK:1}:{}),weg:w&&w.p2?{...w,n:n2||(f?f.n:null)}:null,frei:!!(w&&w.frei)}}
// Höhe der Leitung vom Einlauf zum Fallrohr: unter der Abdichtung beim Ablauf (Ablaufkörper mit seitlichem Abgang), durch die Brüstung in den Wasserfangkasten (Christian 25.12.2026 «kein DW-Anschluss»)
function leitZ(t,D){let za=t.ok;try{if(C.gef6&&C.gef6.zAb)za=C.gef6.zAb(t,D)}catch(_){}return Math.max(t.zd+.05,za-.1)}
// Abläufe ohne Fallrohr in der Nähe (gleiche Regel wie die Prüfung)
function ohneFr(t){const F=C.gef6&&C.gef6.felder?C.gef6.felder(t):[],DS=F.length?F.map(f=>f.D):t.rw?[t.rw]:[];return DS.filter(D=>!(C.M.fallrohr||[]).some(e=>len(sub(e.p,D))<3||(e.da&&len(sub(e.da,D))<.05)))}
// gelöschte Fallrohre einer Terrasse wieder automatisch setzen (Beheben und Klick auf «DW fehlt»)
function frSetzen(el){const A=ana();if(!el||!A)return false;const pre=A.terr.filter(t=>t.hi.id===el.lv).map(t=>'T|'+t.lo.id+'|'+t.ci);C.M.huelle=C.M.huelle||{done:[]};C.M.huelle.done=(C.M.huelle.done||[]).filter(k=>!pre.some(x=>k===x||k.startsWith(x+'|')));frSync();C.commit();return true}
function pipes(){const L=(C.M.fallrohr||[]).map(e=>({e,g:pipeGeo(e)})).filter(x=>x.g);try{flaechen(L)}catch(_){}return L}
// Entwässerte Fläche je Fallrohr in m² (g.flaeche, für den Kanalisationsplan): Terrasse aus den Gefällsfeldern (jede Stelle zum Ablauf, zu dem
// sie fällt; g.flaecheArt 'gefaelle'), ohne Felder die Terrassenfläche geteilt durch ihre Fallrohre ('geteilt'); Dach: jede Stelle der
// Dachfläche (Grundriss mit Vorsprung) zum nächsten Dach-Fallrohr ('naechstes'). Raster 10 cm.
function flaechen(L){const A=ana();if(!A)return;const key=sig()+JSON.stringify(C.M.fallrohr||[])+JSON.stringify(C.M.terrasse||[])+JSON.stringify(C.M.roof||{});if(FL.k===key){for(const x of L){const v=FL.m.get(x.e.id);if(v){x.g.flaeche=v[0];x.g.flaecheArt=v[1]}}return}/* einmal je Modellstand */const S=.1,raster=(rings,f)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const R of rings)for(const q of R){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
  for(let x=x0+S/2;x<x1;x+=S)for(let y=y0+S/2;y<y1;y+=S){const q=[x,y];let n=0;for(const R of rings)if(C.inPoly(q,R))n++;if(n%2)f(q)}};
 for(const t of A.terr){const my=L.filter(x=>x.g.via==='terrasse'||x.g.via==='innen').filter(x=>{const F=C.gef6&&C.gef6.felder?C.gef6.felder(t):[];return x.g.da?F.some(f=>len(sub(f.D,x.g.da))<.05):x.g.via==='terrasse'&&t.outer.some(ed=>{const u=sub(ed.b,ed.a),Lg=len(u),v=mul(u,1/Lg),s2=dot(sub(x.e.p,ed.a),v);return s2>-.1&&s2<Lg+.1&&Math.abs(dot(sub(x.e.p,ed.a),ed.n))<.3})});
  if(!my.length)continue;const ex=terrEx(t);const rings=ex&&ex.deck&&ex.deck.length?ex.deck:null;if(!rings)continue;const F=C.gef6&&C.gef6.felder?C.gef6.felder(t):[];
  const mitDa=my.filter(x=>x.g.da),ohne=my.filter(x=>!x.g.da);let tot=0;const proF=new Map();
  raster(rings,q=>{tot+=S*S;if(F.length){const i=C.gef6.feld(t,q,F),f=F.find(f=>f.i===i);if(f){const k=mitDa.find(x=>len(sub(f.D,x.g.da))<.05);if(k)proF.set(k,(proF.get(k)||0)+S*S)}}});
  for(const x of mitDa){x.g.flaeche=Math.round((proF.get(x)||0)*100)/100;x.g.flaecheArt='gefaelle'}
  if(ohne.length){const rest=Math.max(0,tot-mitDa.reduce((s2,x)=>s2+(x.g.flaeche||0),0));for(const x of ohne){x.g.flaeche=Math.round(rest/ohne.length*100)/100;x.g.flaecheArt='geteilt'}}}
 const RG=C.roofGeo(),dach=L.filter(x=>x.g.via==='rinne'||x.g.via==='flachdach');if(RG&&RG.poly&&dach.length){const m=new Map();
  if(RG.entw&&dach.some(x=>x.g.da)){/* mod:dachwasser Gefälle: Dachfläche bis zum Dachrand, das Vordach tropft aussen ab */raster([RG.innen],q=>{const b=C.dachw.zuRohr(RG,q,dach.filter(x=>x.g.da));m.set(b,(m.get(b)||0)+S*S)})}
  else raster([RG.poly],q=>{let b=null,bd=1e9;for(const x of dach){const d=len(sub(x.g.o||x.e.p,q));if(d<bd){bd=d;b=x}}m.set(b,(m.get(b)||0)+S*S)});
  for(const x of dach){x.g.flaeche=Math.round((m.get(x)||0)*100)/100;x.g.flaecheArt=RG.entw&&x.g.da?'gefaelle':'naechstes'}}
 FL.k=key;FL.m=new Map(L.filter(x=>x.g.flaeche!=null).map(x=>[x.e.id,[x.g.flaeche,x.g.flaecheArt]]))}
const FL={k:null,m:null};

/* ---------- Grundriss ---------- */
const W2S=p=>C.W2S(p),PS=ps=>ps.map(q=>W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
function rectPts(r){return[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]}
function segPath(es){return es.map(e=>{const a=W2S(e.a),b=W2S(e.b);return`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}).join('')}
function txt(p,s,mm,extra=''){const q=W2S(p),fs=Math.max(7,C.T(mm));return`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" ${extra} pointer-events="none">${s}</text>`}
function arrow(a,b,col){const A=W2S(a),B=W2S(b),u=nrm(sub(B,A)),h=Math.max(5,C.T(2)),n=[-u[1],u[0]];
 return`<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}" stroke="${col}" stroke-width="${C.lw(.18)}" fill="none"/><path d="M${B[0].toFixed(1)} ${B[1].toFixed(1)}l${(-u[0]*h+n[0]*h*.35).toFixed(1)} ${(-u[1]*h+n[1]*h*.35).toFixed(1)}l${(-n[0]*h*.7).toFixed(1)} ${(-n[1]*h*.7).toFixed(1)}z" fill="${col}"/>`}
function daSym(p,col){const r=.15,q=W2S(p),R=r*C.pv.s,c=.08*C.pv.s;return`<rect x="${(q[0]-R).toFixed(1)}" y="${(q[1]-R).toFixed(1)}" width="${(2*R).toFixed(1)}" height="${(2*R).toFixed(1)}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${c.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${C.lw(.18)}"/><path d="M${q[0]-c*.7} ${q[1]-c*.7}L${q[0]+c*.7} ${q[1]+c*.7}M${q[0]+c*.7} ${q[1]-c*.7}L${q[0]-c*.7} ${q[1]+c*.7}" stroke="${col}" stroke-width="${C.lw(.13)}"/>`}
function terrPlan(lv){let o='';const A=ana();if(!A)return'';
 for(const t of A.terr.filter(t=>t.hi.id===lv)){const el=(C.M.terrasse||[]).find(e=>e.lv===lv),id=el?el.id:'',isS=C.sel===id||C.hl.has(id),col=isS&&C.selTeil!=='bru'?'#0a84ff':'#111',colB=isS&&C.selTeil==='bru'?'#0a84ff':'#111'/* Brüstung für sich angewählt (Christian 25.12.2026) */,cid=`hucl_${lv}_${t.ci}`;
  if(!('nue0' in t))t.nue0=t.nue;t.nue=(C.zkNue&&C.zkNue(t))||t.nue0;// mod:zargeklick Notüberlauf verschoben
  const bx=t.bx,GP=C.gelP?C.gelP(t):null,DQ=GP&&GP.deck.length?GP.deck:t.deckR.map(rectPts);/* mod:gelaender genaue Ränder, schräge Kanten ohne Abtreppung */o+=`<defs><clipPath id="${cid}"><path clip-rule="evenodd" d="${DQ.map(q=>'M'+PS(q).replace(/ /g,'L')+'Z').join('')}"/></clipPath></defs>`;
  o+=`<g clip-path="url(#${cid})" pointer-events="none"><rect x="-1e5" y="-1e5" width="2e5" height="2e5" fill="${t.s.belag==='gruen'?'#eef5e6':t.s.belag==='kies'?'#f4f2ec':'#f7f7f5'}"/>`;
  if(t.s.belag==='platten'&&t.s.nutz==='holz'){/* mod:rinne Holzrost: Bretter (Breite + Fuge) längs der längeren Seite */const st=Math.max(.05,(+t.s.holzB||.14)+(+t.s.holzF||.008)),qx=bx[2]-bx[0]>=bx[3]-bx[1];let d='';if(qx)for(let y=Math.ceil(bx[1]/st)*st;y<bx[3];y+=st){const a=W2S([bx[0],y]),b=W2S([bx[2],y]);d+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}else for(let x=Math.ceil(bx[0]/st)*st;x<bx[2];x+=st){const a=W2S([x,bx[1]]),b=W2S([x,bx[3]]);d+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}o+=`<path data-platten="1" d="${d}" stroke="#a08a6a" stroke-width="${C.lw(.1)}" fill="none"/>`}
  else if(t.s.belag==='platten'){let d='';for(let x=Math.ceil(bx[0]/.5)*.5;x<bx[2];x+=.5){const a=W2S([x,bx[1]]),b=W2S([x,bx[3]]);d+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}for(let y=Math.ceil(bx[1]/.5)*.5;y<bx[3];y+=.5){const a=W2S([bx[0],y]),b=W2S([bx[2],y]);d+=`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`}o+=`<path data-platten="1" d="${d}" stroke="#9a9a9a" stroke-width="${C.lw(.1)}" fill="none"/>`}
  else{const step=t.s.belag==='kies'?.25:.4;let d='';const r=Math.max(.6,C.T(.25));for(let x=bx[0]+step/2;x<bx[2];x+=step)for(let y=bx[1]+step/2;y<bx[3];y+=step){const q=W2S([x+((Math.round(y/step)%2)?step/2:0),y]);d+=`M${(q[0]-r).toFixed(1)} ${q[1].toFixed(1)}h${(2*r).toFixed(1)}`}o+=`<path d="${d}" stroke="${t.s.belag==='gruen'?'#5d8a3c':'#888'}" stroke-width="${(r*1.4).toFixed(1)}" stroke-linecap="round"/>`}
  o+='</g>';
  // Trefferfläche
  o+=`<g data-id="${id}" data-terr="${lv}"><path d="${DQ.map(q=>'M'+PS(q).replace(/ /g,'L')+'Z').join('')}" fill-rule="evenodd" fill="${isS&&C.selTeil!=='bru'?'#0a84ff14':'transparent'}"/></g>`;
  // Brüstung / Dachrand: Ansicht (unter der Schnitthöhe)
  const t5b=C.tuer5&&C.tuer5.bruPlan?C.tuer5.bruPlan(t,colB,id):null;/* mod:tuer5 Brüstung genau aus den Aussenwänden, geschlossen, mit Aufbau */if(t5b)o+='<g pointer-events="none">'+t5b;else o+=`<g pointer-events="none">${GP&&GP.par.length?`<path d="${GP.par.map(r=>'M'+PS(r).replace(/ /g,'L')+'Z').join('')}" fill="#fff" fill-rule="evenodd" data-terrpar="${lv}" stroke="${col}" stroke-width="${C.lw(t.s.rand==='bruestung'?.35:.25)}"/>`/* mod:tempo Ring mit Loch: sonst deckt eine rundum laufende Terrasse die Attika zu */+'<path d="':t.parR.map(r=>`<polygon points="${PS(rectPts(r))}" fill="#fff"/>`).join('')+'<path d="'+segPath(bnd(ana(),k=>t.par[k]))}" stroke="${col}" stroke-width="${C.lw(t.s.rand==='bruestung'?.35:.25)}" fill="none"/>`;
  if(false){// mod:gelaender Geländer zeichnet mod/gelaender.js (eines je Kante)
   let d='';for(const r of t.parR){const w=r[2]-r[0],h=r[3]-r[1];if(Math.max(w,h)<.4)continue;const a=w>=h?[r[0],(r[1]+r[3])/2]:[(r[0]+r[2])/2,r[1]],b=w>=h?[r[2],(r[1]+r[3])/2]:[(r[0]+r[2])/2,r[3]];const A2=W2S(a),B2=W2S(b);d+=`M${A2[0].toFixed(1)} ${A2[1].toFixed(1)}L${B2[0].toFixed(1)} ${B2[1].toFixed(1)}`}
   o+=`<path d="${d}" stroke="${col}" stroke-width="${C.lw(.25)}" stroke-dasharray="${C.T(3).toFixed(1)} ${C.T(1).toFixed(1)}" fill="none"/>`}
  o+='</g>';
  // Ablauf, Gefälle, Notüberlauf
  if(C.t3)o+=C.t3.plan(t,A,col,id);else{// mod:terrasse3 Ablauf/Speier/NÜ und Gefällepfeil zeichnet mod/terrasse3.js (Griffe, Art umschaltbar)
  o+=`<g pointer-events="none">${daSym(t.da,col)}${txt(add(t.da,[.22,-.06]),'DA',1.8,`fill="${col}"`)}`;
  {const far=t.cells.filter(k=>t.deck[k]).map(k=>[A.cx(k%A.nx),A.cy((k/A.nx)|0)]);const w=bx[2]-bx[0],h=bx[3]-bx[1],dir=w>=h?[Math.sign((bx[0]+bx[2])/2-t.da[0])||1,0]:[0,Math.sign((bx[1]+bx[3])/2-t.da[1])||1];
   let L=Math.min(3,.6*Math.max(w,h));while(L>.6){const q=add(t.da,mul(dir,L)),k=A.at(q);if(k>=0&&t.deck[k])break;L-=.2}
   if(L>.6&&far.length){const st=add(t.da,mul(dir,L)),en=add(t.da,mul(dir,.3));o+=arrow(st,en,col);const m=mul(add(st,en),.5),nn=[-dir[1],dir[0]];o+=txt(add(m,mul(nn,.12)),`${fm(+t.s.gef||1.5).replace(/0$/,'')} %`,1.8,`fill="${col}" text-anchor="middle"`)}
   t.arrowLine=L>.6?[add(t.da,mul(dir,L)),t.da]:null}
  if(t.nue){const a=t.nue.p,v=t.nue.v,n=t.nue.n,q=[add(add(a,mul(v,-.06)),mul(n,-.35)),add(add(a,mul(v,.06)),mul(n,-.35)),add(add(a,mul(v,.06)),mul(n,.18)),add(add(a,mul(v,-.06)),mul(n,.18))];o+=`<polygon points="${PS(q)}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.18)}"/>`+arrow(add(a,mul(n,-.2)),add(a,mul(n,.3)),col)+txt(add(add(a,mul(n,.42)),mul(v,-.05)),'NÜ',2.2,`fill="${col}"`)}
  o+='</g>';
  }
  // Beschriftung: Name, Fläche, Kote
  {let big=t.deckR[0];for(const r of t.deckR)if((r[2]-r[0])*(r[3]-r[1])>(big[2]-big[0])*(big[3]-big[1]))big=r;let c=[(big[0]+big[2])/2,(big[1]+big[3])/2];
   if(t.arrowLine){const [a,b]=t.arrowLine,u=sub(b,a),L=len(u),v=mul(u,1/L),s=Math.max(0,Math.min(L,dot(sub(c,a),v))),q=add(a,mul(v,s));if(len(sub(c,q))<.9){const n=[-v[1],v[0]],sg=dot(sub(c,q),n)>=0?1:-1,c2=add(q,mul(n,sg*1.0));c=[Math.max(big[0]+.6,Math.min(big[2]-.6,c2[0])),Math.max(big[1]+.4,Math.min(big[3]-.4,c2[1]))]}}
   /* als Raum angeschrieben (Loggia …): der Raumstempel nennt sie, kein zweiter Stempel darüber */
   t.lblC=c;// mod:zargeklick (Stempel ggf. unten verschoben)
   if(C.M.rooms.some(r=>r.lv===lv&&AUSSENR.test(r.name||'')&&r.poly&&r.poly.length>2&&(()=>{const k=A.at(C.centroid?C.centroid(r.poly):r.poly[0]);return k>=0&&!!t.set[k]})()));else{
   const nm=esc((C.zkName&&C.zkName(t))||(t.s.belag==='platten'?'Terrasse':t.s.belag==='kies'?'Flachdach Kies':'Flachdach begrünt'))/* mod:zargeklick Name eintippbar, Loggia/Balkon */,fs=C.T(3.2),f2=C.T(2.2);
   // mod:masse3 Stempel weicht den Massketten aus; reicht der Platz nicht, ohne die Zeile Belag/Rand
   const zB=String((BELAG[t.s.belag]||'')+' · '+(RAND[t.s.rand]||'')).length*Math.max(6,f2*.85)*.26,zF=26*Math.max(7,f2)*.26,zN=nm.length*Math.max(8,fs)*.3,zH=(Math.max(8,fs)+Math.max(7,f2)*1.6)/2;let kurz=false;
   if(C.masse3&&C.masse3.frei){let q=C.masse3.frei(lv,t,c,Math.max(zN,zB,zF),zH+Math.max(6,f2)*.7,1);if(!q){q=C.masse3.frei(lv,t,c,Math.max(zN,zF),zH);kurz=!!q}if(q)c=q}
   t.lblC=c;const q=W2S(c);// mod:zargeklick
   o+=`<g pointer-events="none" font-family="${C.FONT}" fill="${col}" text-anchor="middle"><text x="${q[0].toFixed(1)}" y="${(q[1]-f2*.3).toFixed(1)}" font-size="${Math.max(8,fs).toFixed(1)}" font-weight="700" data-tx="tn:${id}:${t.ci}">${nm}</text><text x="${q[0].toFixed(1)}" y="${(q[1]+f2*1.2).toFixed(1)}" font-size="${Math.max(7,f2).toFixed(1)}">BF ${fm(t.area)} m²  ·  OK ${C.kote(C.okBelag?C.okBelag(t,c):t.ok)/* mod:beschr7 OK Belag an der Stelle des Stempels (mit Gefälle) */}</text>${kurz?'':`<text x="${q[0].toFixed(1)}" y="${(q[1]+f2*2.5).toFixed(1)}" font-size="${Math.max(6,f2*.85).toFixed(1)}" fill="#555">${esc(BELAG[t.s.belag]||'')} · ${esc(RAND[t.s.rand]||'')}</text>`}</g>`}}}
 return o}
function pipePlan(lv){const L=C.lvOf(lv);if(!L)return'';let o='';
 for(const {e,g} of pipes()){if((g.zTop<L.z+.05&&!(g.da&&g.zTop>L.z-.5))||g.zBot>L.z+L.h-.05)continue;/* Terrassen-Fallrohr auch im Geschoss der Terrasse (Einlauf, Leitung) */const isS=C.sel===e.id||C.hl.has(e.id),col=isS?'#0a84ff':'#111',W0=g.weg,unten=W0&&L.z+1<W0.zK/* Schnitthöhe unter dem Verzug: Rohr am Pfosten/an der Fassade */,q=W2S(unten?W0.p2:g.p),r=Math.max(1.5,.05*C.pv.s),n=(unten&&W0.n)||g.n||[0,-1];
  if(W0&&W0.zK>L.z-.05&&W0.zK<L.z+L.h+.05){const a=W2S(g.p),b=W2S(W0.p2);o+=`<path data-rwweg="${W0.art}" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="${col}" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(1.2).toFixed(1)} ${C.T(.8).toFixed(1)}" pointer-events="none"/>`}
  const tp=add(unten?W0.p2:g.p,mul(n,.2)),tq=W2S(tp),anc=Math.abs(n[0])>.5?(n[0]>0?'start':'end'):'middle';
  o+=`<g data-id="${e.id}" data-rw="1" style="cursor:move"><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(r+6).toFixed(1)}" fill="${isS?'#0a84ff22':'transparent'}"/><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/>`;
  if(g.o&&L.id===(C.M.levels.find(l=>g.zTop>=l.z&&g.zTop<=l.z+l.h+1.5)||{}).id){const a=W2S(g.o);o+=`<path d="M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${a[0].toFixed(1)} ${a[1].toFixed(1)}" stroke="${col}" stroke-width="${C.lw(.13)}" stroke-dasharray="${C.T(1.2).toFixed(1)} ${C.T(.8).toFixed(1)}"/>`}
  if(g.da&&!g.innen&&Math.abs(g.zTop-L.z)<.5){/* Leitung Einlauf → Fallrohr (durch Brüstung/Dachrand) */const a=W2S(g.da);o+=`<path data-rwl="1" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="${col}" stroke-width="${C.lw(.25)}" stroke-dasharray="${C.T(2).toFixed(1)} ${C.T(.8).toFixed(1)}" pointer-events="none"/>`}
  o+=`<text x="${tq[0].toFixed(1)}" y="${(tq[1]+C.T(.8)).toFixed(1)}" font-size="${Math.max(7,C.T(1.8)).toFixed(1)}" font-family="${C.FONT}" fill="${col}" text-anchor="${anc}" pointer-events="none">${g.innen?'DW innen':'DW'}</text></g>`}
 return o}
function fehltPlan(lv){if(C.PRINTING||C.blatt||C.THUMBING)return'';const A=ana();if(!A)return'';let o='';
 for(const t of A.terr){if(t.hi.id!==lv)continue;const el=(C.M.terrasse||[]).find(e=>e.lv===lv);if(!el)continue;
  for(const D of ohneFr(t)){const q=rwAt(t,D);if(!q)continue;const a=W2S(D),b=W2S(q),r=Math.max(4,.06*C.pv.s),d=`${C.T(1.6).toFixed(1)} ${C.T(.9).toFixed(1)}`,n=nrm(sub(q,D)),tp=W2S(add(q,mul(n,.25))),anc=Math.abs(n[0])>.5?(n[0]>0?'start':'end'):'middle';
   o+=`<g data-dwfehlt="${esc(el.id)}" style="cursor:pointer"><title>Ablauf ohne Fallrohr – klicken: Fallrohr aussen an der Fassade setzen (Rechtsklick auf den Ablauf › Fallrohr innen)</title><path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="#d70015" stroke-width="${C.lw(.25)}" stroke-dasharray="${d}" fill="none"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="#d70015" stroke-width="${C.lw(.25)}" stroke-dasharray="${d}"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="${(r+8).toFixed(1)}" fill="transparent"/><text x="${tp[0].toFixed(1)}" y="${(tp[1]+C.T(.8)).toFixed(1)}" font-size="${Math.max(8,C.T(2)).toFixed(1)}" font-family="${C.FONT}" font-weight="700" fill="#d70015" text-anchor="${anc}">DW fehlt</text></g>`}}
 return o}
C.HOOKS.planDraw.push(lv=>terrPlan(lv)+pipePlan(lv)+fehltPlan(lv));
C.HOOKS.down.unshift((e,p)=>{if(C.viewMode!=='plan'||e.button!==0)return false;const g=e.target&&e.target.closest&&e.target.closest('[data-dwfehlt]');if(!g)return false;
 const el=(C.M.terrasse||[]).find(x=>x.id===g.getAttribute('data-dwfehlt'));if(frSetzen(el)&&C.say)C.say('Fallrohr gesetzt, Leitung vom Einlauf durch die Brüstung.');return true});

/* ---------- 3D: Terrasse, Brüstung, Geländer, Fallrohre, Lücken in Decken/Bodenplatte, Dachflächen ---------- */
const MATS=new Map();
function m3(k){const v=C.viz,key=k+(v?'v':'');if(MATS.has(key))return MATS.get(key);const S=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o));let m;
 if(v&&['slab','putz','frame','tile','holz'].includes(k))return C.vizMat(k);
 const t=v?C.vizTex():null;
 m=k==='slab'?S({color:0xe9e6e1}):k==='putz'?S({color:0xf6f3ee}):k==='frame'?S({color:0x3b4048,roughness:.45,metalness:.3}):k==='tile'?S({color:0xd9d9d5}):k==='holz'?S({color:0xd9b98a}):
  k==='kies'?S(t?{map:t.kies}:{color:0xcfc8bb}):k==='gruen'?S(t?{map:t.gras,color:0xc8d8b0}:{color:0x9cb87a}):k==='zink'?S({color:v?0x8d9399:0x6f767d,roughness:.4,metalness:.55}):
  k==='stirn'?S({color:0xf4f1ea,roughness:.6}):k==='unter'?S(t?{map:t.holz,color:0xf2ece2,roughness:.7}:{color:0xe9dcc4}):k==='blech'?S({color:0x5d6369,roughness:.4,metalness:.5}):S({color:0xdddddd});
 MATS.set(key,m);return m}
function addMesh(model3,pick,arr,ids,k,name,mm){if(!arr.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();C.boxUV(g);
 const m=mm||m3(k),o=new THREE.Mesh(g,m);o.userData.std=m;try{o.userData.cap=C.capMat(m,'hu_'+k)}catch(_){}o.castShadow=true;o.receiveShadow=true;o.userData.ids=ids;o.name='huelle_'+name;model3.add(o);pick.push(o);return o}
// Zylinder zwischen zwei Punkten (x,y,z)
function cyl(arr,ids,id,a,b,r,seg=12){const V=(p)=>C.T3(p[0],p[1],p[2]),A=V(a),B=V(b),ax=new THREE.Vector3().subVectors(B,A);if(ax.length()<1e-4)return;const d=ax.clone().normalize();
 const t=Math.abs(d.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0),u=new THREE.Vector3().crossVectors(d,t).normalize(),w=new THREE.Vector3().crossVectors(d,u).normalize();
 const ring=c=>{const o=[];for(let i=0;i<seg;i++){const f=i/seg*Math.PI*2;o.push(c.clone().addScaledVector(u,Math.cos(f)*r).addScaledVector(w,Math.sin(f)*r))}return o},ra=ring(A),rb=ring(B);
 const tri=(p,q,s)=>{arr.push(p.x,p.y,p.z,q.x,q.y,q.z,s.x,s.y,s.z);ids.push(id)};
 for(let i=0;i<seg;i++){const j=(i+1)%seg;tri(ra[i],ra[j],rb[j]);tri(ra[i],rb[j],rb[i]);tri(A,ra[j],ra[i]);tri(B,rb[i],rb[j])}}
const box=(arr,ids,id,r,z0,z1)=>C.prism(arr,ids,id,rectPts(r),z0,z1);
// polygon-clipping (lokal, wie mod/raum5.js): genaue Flächen statt Zellraster für Bodenplatte und Decken
let PC=null;(async()=>{try{const m={exports:await pcLaden()};PC=m.exports&&m.exports.union?m.exports:null;if(PC&&C.M){const A=C.huelle&&C.huelle.ana();if(A)for(const t of A.terr){delete t._gp;delete t._ex}if(C.viewMode==='d3'){if(C.buildView)C.buildView()}else if(A&&A.terr.length&&C.renderPlan)C.renderPlan()}/* mod:tempo vor dem Laden gerechnete Ränder verwerfen */}catch(e){PC=null}})();
let RN=0;// Raster der Eingabe (1/m), 0 = ungerundet
const ringOf=P=>{const q=RN?P.map(p=>[Math.round(p[0]*RN)/RN,Math.round(p[1]*RN)/RN]):P.map(p=>[p[0],p[1]]);return[q.concat([q[0]])]};
// mod:tempo polygon-clipping bricht an gedrehten Häusern an fast deckungsgleichen Kanten ab («Unable to complete output ring»). Dann dieselbe Rechnung auf 0.001 … 0.1 mm gerundet, statt auf das gezackte Zellraster zurückzufallen.
function robust(fn){let err;for(const r of [0,1e6,1e5,1e4]){RN=r;try{const v=fn();RN=0;return v}catch(e){err=e}}RN=0;throw err}
// Ringe (aussen im Gegenuhrzeigersinn, Löcher im Uhrzeigersinn) zu Flächen [aussen, löcher…]
function mitLoch(Rs){const o=Rs.filter(R=>C.polyArea(R)>0).map(R=>[R]);for(const h of Rs){if(C.polyArea(h)>=0)continue;let b=null,ba=1e18;for(const P of o){const a=C.polyArea(P[0]);if(a<ba&&a>-C.polyArea(h)&&h.some(q=>C.inPoly(q,P[0]))){b=P;ba=a}}if(b)b.push(h)}return o}
// Umriss des Geschosses (Wände, Räume; Innenhöfe gefüllt) minus Wände; Decke zusätzlich minus Terrassen und Treppenlöcher. [[aussen, löcher…], …]
function exakt(A,i,H){if(!PC)return null;try{return robust(()=>{const ps=A.P[i].filter(o=>o.p&&o.p.length>=3&&Math.abs(C.polyArea(o.p))>1e-6);if(!ps.length)return null;
  const all=PC.union(...ps.map(o=>[ringOf(o.p)])),outl=all.map(P=>[P[0]]),wl=ps.filter(o=>o.t>=2);let bp=outl;/* Bodenplatte unter dem ganzen Umriss, auch unter den Wänden: sonst fehlt sie in Tür- und Toröffnungen (911: Rasen unter dem Garagentor, Christian 25.12.2026) */const bpW=wl.length?PC.difference(outl,...wl.map(o=>[ringOf(o.p)])):outl;
  const cut=[];for(const x of A.terr.filter(x=>x.li===i)){const GP=C.gelP?C.gelP(x):null;const qs=GP&&GP.deck&&GP.deck.length?GP.deck.concat(GP.par||[]):x.deckR.concat(x.parR).map(rectPts);for(const q of qs)if(q.length>=3&&Math.abs(C.polyArea(q))>1e-6)cut.push([ringOf(q)])}
  for(const r of H)if(r&&r.length===4&&typeof r[0]==='number')cut.push([ringOf(rectPts(r))]);
  if(C.einst)for(const B of C.einst.baender(C.M.levels[i].id))cut.push([ringOf(B.pst)],[ringOf(B.pwd)],...B.eck.map(e=>[ringOf(e[1])]));// mod:einstein Decke endet am Auflager
  const dk=cut.length?PC.difference(bpW,...cut):bpW;
  const cl=mp=>mp.map(P=>P.map(R=>R.slice(0,-1))).filter(P=>P[0].length>=3&&Math.abs(C.polyArea(P[0]))>1e-4);return{bp:cl(bp),dk:cl(dk)}})}catch(e){console.warn('huelle exakt',e);return null}}
// Prisma mit Löchern: P = [aussen, löcher…]
function prismH(arr,ids,id,P,z0,z1){const T3=C.T3,tri=(a,b,c)=>{arr.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);ids.push(id)};
 const O=P[0].slice();if(C.polyArea(O)<0)O.reverse();const Hs=P.slice(1).map(h=>{const q=h.slice();if(C.polyArea(q)>0)q.reverse();return q});
 const V=[O].concat(Hs).flat(),idx=THREE.ShapeUtils.triangulateShape(O.map(p=>new THREE.Vector2(p[0],p[1])),Hs.map(h=>h.map(p=>new THREE.Vector2(p[0],p[1])))),top=V.map(p=>T3(p[0],p[1],z1)),bot=V.map(p=>T3(p[0],p[1],z0));
 for(const [a,b,c] of idx){tri(top[a],top[b],top[c]);tri(bot[a],bot[c],bot[b])}
 let off=0;for(const R of [O].concat(Hs)){const n=R.length;for(let k=0;k<n;k++){const a=off+k,c=off+(k+1)%n;tri(bot[a],bot[c],top[c]);tri(bot[a],top[c],top[a])}off+=n}}
function holesFor(lvId){const M=C.M,o=[];for(const st of M.stairs.filter(s=>s.lv===lvId)){try{o.push(...(STX.holes?STX.holes(st):[C.bbox(C.stairGeo(st).poly)]))}catch(_){}}
 for(const f of C.HOOKS.holes)if(f!==myHoles)o.push(...(f(lvId)||[]));return o}
// mod:gelplan Notüberlauf führt durch den Dachrand. Wo der Rand für Balkon und Geländer weggefallen ist, läuft das Wasser über die Kante: kein Speier
const randWeg=C.randWeg=(t,p)=>{const G=C.gelP?C.gelP(t):null;if(!G||!G.par)return false;const d=(a,b)=>{const v=sub(b,a),l=v[0]*v[0]+v[1]*v[1]||1,k=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/l));return Math.hypot(p[0]-a[0]-v[0]*k,p[1]-a[1]-v[1]*k)};return!G.par.some(R=>R.some((a,i)=>d(a,R[(i+1)%R.length])<.25))};
function build3(model3,{pick,li}){const A=ana(),M=C.M;if(!A)return;const cutTop=C.cutTop,inH=(p,H)=>H.some(r=>p[0]>r[0]&&p[0]<r[2]&&p[1]>r[1]&&p[1]<r[3]);
 const B={};const b=k=>B[k]=B[k]||{a:[],ids:[]};
 // Lücken: Bodenplatte und Decken auch dort, wo kein Raum gezeichnet ist (sonst sieht man Rasen im Haus)
 M.levels.forEach((lv,i)=>{if(cutTop&&i>li)return;const inn=A.IN[i],t=A.T[i],terr=new Uint8Array(A.N);A.terr.filter(x=>x.li===i).forEach(x=>x.cells.forEach(k=>terr[k]=1));
  const H=holesFor(lv.id).concat(STX.keile?STX.keile(lv.id):[])/* mod:schraeg schräge Deckenstirn, auch am Loch */,cell=k=>inn[k]&&!t[k]&&!terr[k]&&!inH([A.cx(k%A.nx),A.cy((k/A.nx)|0)],H),R=rects(A,cell);
  {const ex=exakt(A,i,H);if(ex){// mod:huelle genau (Christian 22.12.2026: «jede Linie exakt … nicht abgezackt»): Bodenplatte und Decke als echte Flächen
   if(i===0){const bb=b('slab');ex.bp.forEach(P=>prismH(bb.a,bb.ids,'',P,lv.z-.22,lv.z))}else if(C.unterbau){const bb=b('slab'),fa=C.faOf?C.faOf(lv):C.FA,d=(M.bp&&+M.bp.d)||.25;for(const P of C.unterbau.grund(i))prismH(bb.a,bb.ids,'',P,lv.z-fa-d,lv.z-fa)/* mod:unterbau Bodenplatte im Teil ohne Keller */}
   if(!(cutTop&&i>=li)){const dk=+lv.db||.28,top=i===M.levels.length-1,bb=b('slab');ex.dk.forEach(P=>prismH(bb.a,bb.ids,'',P,lv.z+lv.h-dk-.02,lv.z+lv.h+(top?.08:0)))}return}}
  if(i===0){const R0=rects(A,k=>inn[k]),bb=b('slab');R0.forEach(r=>box(bb.a,bb.ids,'',r,lv.z-.22,lv.z))}
  if(!(cutTop&&i>=li)){const dk=+lv.db||.28,top=i===M.levels.length-1,bb=b(top?'slab':'slab');R.forEach(r=>box(bb.a,bb.ids,'',r,lv.z+lv.h-dk-.02,lv.z+lv.h+(top?.08:0)))}});
 // Terrassen
 for(const t of A.terr){if(cutTop&&t.li>=li)continue;const el=(M.terrasse||[]).find(e=>e.lv===t.hi.id),id=el?el.id:'',isS=C.sel===id;
  if(!('nue0' in t))t.nue0=t.nue;t.nue=(C.zkNue&&C.zkNue(t))||t.nue0;// mod:zargeklick
  const sb=b(isS?'sel':'slab'),tb=b(isS?'sel':t.s.belag==='platten'?'tile':t.s.belag),pb=b(isS?'sel':'putz'),fb=b('blech'),gb=b('frame');
  const GP=C.gelP?C.gelP(t):null;/* mod:gelaender genaue Ränder */
  if(GP&&GP.deck.length){const pr=(b,P,z0,z1)=>P.length>1?prismH(b.a,b.ids,id,P,z0,z1):C.prism(b.a,b.ids,id,P[0],z0,z1);/* mod:tempo Löcher (Attika mitten in der Terrasse) bleiben offen */for(const P of mitLoch(GP.deck)){if(C.gef6&&C.gef6.deck3(t,P[0],sb,tb,id,P,prismH))continue;/* mod:gefaelle6 */pr(sb,P,t.zu,t.ok-.04);pr(tb,P,t.ok-.04,t.ok)}for(const P of mitLoch(GP.par))pr(pb,P,Math.min(t.zu,t.zOG-.02),t.zp);/* Brüstung bis UK Platte: sonst hängt die Platte zurückversetzt darunter (Christian 25.12.2026, 911) */for(const P of mitLoch(GP.parX))pr(fb,P,t.zp,t.zp+KRONE.hO+KRONE.bl)/* Abdeckblech mit Holzauflager, Detail 26 */}else{
  for(const r of t.deckR){if(C.gef6&&C.gef6.deck3(t,rectPts(r),sb,tb,id))continue;/* mod:gefaelle6 */box(sb.a,sb.ids,id,r,t.zu,t.ok-.04);box(tb.a,tb.ids,id,r,t.ok-.04,t.ok)}
  for(const r of t.parR){box(pb.a,pb.ids,id,r,Math.min(t.zu,t.zOG-.02),t.zp);box(fb.a,fb.ids,id,[r[0]-.02,r[1]-.02,r[2]+.02,r[3]+.02],t.zp,t.zp+.025)}}
  if(false)for(const r of t.parR){/* mod:gelaender */const w=r[2]-r[0],h=r[3]-r[1];if(Math.max(w,h)<.4)continue;const X=w>=h,a=X?[r[0]+.05,(r[1]+r[3])/2]:[(r[0]+r[2])/2,r[1]+.05],e=X?[r[2]-.05,(r[1]+r[3])/2]:[(r[0]+r[2])/2,r[3]-.05],L=len(sub(e,a)),n=Math.max(1,Math.ceil(L/1.4));
   for(let k=0;k<=n;k++){const q=add(a,mul(sub(e,a),k/n));box(gb.a,gb.ids,id,[q[0]-.02,q[1]-.02,q[0]+.02,q[1]+.02],t.zp+.025,t.zg)}
   const R2=X?[a[0],a[1]-.025,e[0],a[1]+.025]:[a[0]-.025,a[1],a[0]+.025,e[1]];box(gb.a,gb.ids,id,R2,t.zg-.04,t.zg);box(gb.a,gb.ids,id,X?[a[0],a[1]-.008,e[0],a[1]+.008]:[a[0]-.008,a[1],a[0]+.008,e[1]],t.zp+.12,t.zp+.14)}
  // Ablauf und Notüberlauf
  {const d=t.da,zd=C.gef6?C.gef6.z(t,d):t.ok;/* mod:gefaelle6 Ablauf auf der Oberfläche */box(fb.a,fb.ids,id,[d[0]-.12,d[1]-.12,d[0]+.12,d[1]+.12],zd,zd+.008)}
  if(t.nue&&!randWeg(t,t.nue.p)){const a=t.nue.p,v=t.nue.v,n=t.nue.n,q=[add(add(a,mul(v,-.06)),mul(n,-.02)),add(add(a,mul(v,.06)),mul(n,-.02)),add(add(a,mul(v,.06)),mul(n,.15)),add(add(a,mul(v,-.06)),mul(n,.15))]/* nur der Speier aussen, innen lag sonst ein loses Stück auf dem Belag (Christian 24.12.2026) */;C.prism(fb.a,fb.ids,id,q,t.ok+.04,t.ok+.1)}}
 // Fallrohre
 for(const {e,g} of pipes()){const isS=C.sel===e.id||C.hl.has(e.id),zb=b(isS?'sel':'zink'),W0=g.weg;let p=g.p,zb0=g.zBot;
  if(W0){/* Verzug unter der Platte an den Pfosten/die Fassade, dort weiter bis an den Boden */const zk=W0.zK;cyl(zb.a,zb.ids,e.id,[p[0],p[1],zk-.02],[p[0],p[1],(g.o?g.zTop-.3:g.da&&!g.innen?g.zTop-.2:g.zTop)],.05);cyl(zb.a,zb.ids,e.id,[p[0],p[1],zk],[W0.p2[0],W0.p2[1],zk-.08],.05);p=W0.p2;
   const zt2=zk-.06,sr=b(isS?'sel':'blech');cyl(zb.a,zb.ids,e.id,[p[0],p[1],zb0+1],[p[0],p[1],zt2],.05);const n=W0.n||g.n||[0,-1];for(let z=zb0+1.4;z<zt2-.2;z+=2){cyl(zb.a,zb.ids,e.id,[p[0],p[1],z],[p[0],p[1],z+.035],.06);if(W0.art==='fassade')cyl(zb.a,zb.ids,e.id,[p[0]-n[0]*.05,p[1]-n[1]*.05,z+.017],[p[0]-n[0]*.1,p[1]-n[1]*.1,z+.017],.008,6)}
   cyl(sr.a,sr.ids,e.id,[p[0],p[1],zb0],[p[0],p[1],zb0+1],.056);box(sr.a,sr.ids,e.id,[p[0]-.17,p[1]-.17,p[0]+.17,p[1]+.17],zb0-.02,zb0+.03);
   if(g.da&&!g.innen){cyl(zb.a,zb.ids,e.id,[g.da[0],g.da[1],g.zTop],[g.p[0],g.p[1],g.zTop],.05);box(zb.a,zb.ids,e.id,[g.p[0]-.11,g.p[1]-.11,g.p[0]+.11,g.p[1]+.11],g.zTop-.2,g.zTop+.1)}continue}
  const kes=g.da&&!g.innen&&!g.ohneK,zt=g.o?g.zTop-.3:kes?g.zTop-.2:g.zTop;if(g.ohneK)cyl(zb.a,zb.ids,e.id,[g.da[0],g.da[1],g.zTop],[p[0],p[1],g.zTop],.05);
  if(kes){/* Leitung vom Einlauf durch die Brüstung in den Wasserfangkasten */cyl(zb.a,zb.ids,e.id,[g.da[0],g.da[1],g.zTop],[p[0],p[1],g.zTop],.05);box(zb.a,zb.ids,e.id,[p[0]-.11,p[1]-.11,p[0]+.11,p[1]+.11],g.zTop-.2,g.zTop+.1)}
  if(zt-zb0<.1)continue;cyl(zb.a,zb.ids,e.id,[p[0],p[1],zb0+(g.terr?.12:0)],[p[0],p[1],zt],.05);
  if(g.o){cyl(zb.a,zb.ids,e.id,[p[0],p[1],zt],[g.o[0],g.o[1],g.zTop-.08],.05);cyl(zb.a,zb.ids,e.id,[g.o[0],g.o[1],g.zTop-.1],[g.o[0],g.o[1],g.zTop+.02],.055)}
  // Rohrschellen alle 2 m, mit Stift zur Wand
  const n=g.n||[0,-1];for(let z=zb0+.6;z<zt-.2;z+=Math.min(2,(zt-zb0-.6)/Math.max(1,Math.ceil((zt-zb0-.6)/2)))){cyl(zb.a,zb.ids,e.id,[p[0],p[1],z],[p[0],p[1],z+.035],.06);cyl(zb.a,zb.ids,e.id,[p[0]-n[0]*.05,p[1]-n[1]*.05,z+.017],[p[0]-n[0]*.1,p[1]-n[1]*.1,z+.017],.008,6)}
  if(g.terr){// Speierbogen auf die Terrasse
   cyl(zb.a,zb.ids,e.id,[p[0],p[1],zb0+.12],[p[0]-n[0]*-.15,p[1]-n[1]*-.15,zb0+.04],.05)}
  else{// Standrohr (Guss, 1 m) und Einlaufschacht
   const sr=b(isS?'sel':'blech');cyl(sr.a,sr.ids,e.id,[p[0],p[1],zb0],[p[0],p[1],zb0+1],.056);box(sr.a,sr.ids,e.id,[p[0]-.17,p[1]-.17,p[0]+.17,p[1]+.17],zb0-.02,zb0+.03)}}
 for(const [k,x] of Object.entries(B))addMesh(model3,pick,x.a,x.ids,k==='sel'?'sel':k,k,k==='sel'?(C.viz?C.vizMat('sel'):new THREE.MeshStandardMaterial({color:0x7fb6ff})):null);
 roofFaces(model3,pick)}
// Dach: Ziegel nur oben, Stirnbrett an Ort/Traufe, Untersicht Holzschalung
function roofFaces(model3,pick){const R=C.M.roof;if(!R||R.typ==='kein'||C.sel==='DACH')return;
 for(const o of model3.children.slice()){if(!o.isMesh||!o.userData.ids||o.userData.ids[0]!=='DACH'||o.name)continue;const m=o.material;
  const isDach=C.viz?m===C.vizMat('dach'):(m.color&&m.color.getHex()===0xb8674c);if(!isDach)continue;
  const p=o.geometry.attributes.position.array,G={top:{a:[],ids:[]},edge:{a:[],ids:[]},under:{a:[],ids:[]}};
  // je Körper (12 Dreiecke) die Normale nach aussen richten – die Reihenfolge der Ecken sagt nichts über oben/unten
  const box=p.length%108===0?108:9;
  for(let c=0;c<p.length;c+=box){let mx=0,my=0,mz=0;for(let k=c;k<c+box;k+=3){mx+=p[k];my+=p[k+1];mz+=p[k+2]}const nv=box/3;mx/=nv;my/=nv;mz/=nv;
   for(let i=c;i<c+box;i+=9){const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    const tx=(p[i]+p[i+3]+p[i+6])/3-mx,ty=(p[i+1]+p[i+4]+p[i+7])/3-my,tz=(p[i+2]+p[i+5]+p[i+8])/3-mz,fl=box>9&&nx*tx+ny*ty+nz*tz<0;if(fl)ny=-ny;
    const g=ny>.25?G.top:ny<-.25?G.under:G.edge,ord=fl?[0,2,1]:[0,1,2];for(const v of ord)for(let k=0;k<3;k++)g.a.push(p[i+v*3+k]);g.ids.push('DACH')}}
  model3.remove(o);o.geometry.dispose();const pi=pick.indexOf(o);if(pi>=0)pick.splice(pi,1);
  const flach=R.typ==='flach';
  const top=addMesh(model3,pick,G.top.a,G.top.ids,flach?'kies':'dach','dach_oben',flach?m3('kies'):m);
  addMesh(model3,pick,G.edge.a,G.edge.ids,'stirn','dach_stirn',m3(flach?'blech':'stirn'));addMesh(model3,pick,G.under.a,G.under.ids,'unter','dach_unter',m3('unter'))}}
C.HOOKS.build3.push(build3);
// Aussendämmung einer Wand endet an der UK Decke, wo die Decke darüber nach aussen weiterläuft (Balkon, Terrasse über dem Rand):
// sonst lief sie im Schnitt durch Decke, Dämmung und Belag der Terrasse hinauf (Christian 25.12.2026, Bild Loggia 911)
C.deckAussen=(w,p)=>{const A=ana();if(!A||!A.terr.length||!p||p.length<3)return null;const a=w.a,b=w.b;if(!a||!b)return null;
 const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/L,(b[0]-a[0])/L],c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]);
 const sg=Math.sign((c[0]-a[0])*n[0]+(c[1]-a[1])*n[1])||1,q=[c[0]+n[0]*sg*.35,c[1]+n[1]*sg*.35],k1=A.at(c),k2=A.at(q);if(k1<0||k2<0)return null;
 for(const t of A.terr)if(t.lo&&t.lo.id===w.lv&&t.set&&t.deck&&t.set[k1]&&t.deck[k2]&&isFinite(t.zu))return t.zu;return null};
// normale Decke unter der Terrasse aussparen (die Terrassendecke liegt tiefer)
function myHoles(lvId){const A=ana();if(!A)return[];const o=[];for(const t of A.terr)if(t.lo.id===lvId)o.push(...t.deckR);return o}
C.HOOKS.holes.push(myHoles);
// Punkt im Gebäude auf Terrain (für mod/gelaende.js)
C.huelleIn=q=>{const A=ana();if(!A)return false;const k=A.at(q);if(k<0)return false;return C.M.levels.some((l,i)=>l.z<.5&&l.z+l.h>-.05&&A.IN[i][k])};

/* ---------- Schnitt und Fassade ---------- */
const AUF={platten:[['ub',.04,'Zementplatten 40 mm'],['luft',.03,'Stelzlager / Splitt'],['andere',.01,'Abdichtung 2-lagig'],['daemm',0,'Gefällsdämmung PUR']],
 kies:[['luft',.06,'Kies 16/32'],['andere',.01,'Schutzvlies, Abdichtung'],['daemm',0,'Gefällsdämmung PUR']],
 gruen:[['ub',.08,'Substrat extensiv'],['luft',.02,'Drainageschicht'],['andere',.01,'Abdichtung wurzelfest'],['daemm',0,'Gefällsdämmung PUR']]};
// mod:rinne Holzrost statt Platten (gleich hoch, Christian 25.12.2026: «bei Holzboden könnten wir die 5 % erreichen»)
const AUF_HOLZ=[['holz',.04,'Holzrost auf Lattung 40 mm'],['luft',.03,'Stelzlager'],['andere',.01,'Abdichtung 2-lagig'],['daemm',0,'Gefällsdämmung PUR']];
function layersOf(t){const L=t.s.belag==='platten'&&t.s.nutz==='holz'?AUF_HOLZ:AUF[t.s.belag]||AUF.platten,fix=L.reduce((s,l)=>s+l[1],0),rest=Math.max(.06,(t.ok-t.zd)-fix);let z=t.ok;return L.map(([m,d,n])=>{const th=d||rest,o={mat:m,z1:z,z0:z-th,n};z-=th;return o})}
function bandP(pts,r){const L=[],R=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  let nx=-dz,nz=dx,k=1;if(i>0&&i<pts.length-1){const p=pts[i-1],q=pts[i];let ex=q[0]-p[0],ez=q[1]-p[1];const le=Math.hypot(ex,ez)||1;const cs=(-ez/le)*nx+(ex/le)*nz;k=1/Math.max(.35,cs)}
  L.push([pts[i][0]+nx*r*k,pts[i][1]+nz*r*k]);R.push([pts[i][0]-nx*r*k,pts[i][1]-nz*r*k])}return L.concat(R.reverse())}
// Schnittlinie durch eine Fläche [aussen, löcher…]: geschnittene Abschnitte entlang u
function ivMit(P,U,Dp){const us=[];for(const R of P)for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],da=Dp(a),db=Dp(b);if((da<=0)!==(db<=0))us.push(U(add(a,mul(sub(b,a),da/(da-db)))))}
 us.sort((a,b)=>a-b);const o=[];for(let i=0;i+1<us.length;i+=2)if(us[i+1]-us[i]>1e-4)o.push([us[i],us[i+1]]);return o}
// Terrasse in Schnitt und Fassade aus den echten Flächen statt aus Zellen (Christian 22.12.2026: «jede Linie exakt … nie gezackt»; am schrägen Haus stand sonst je Zelle ein kurzer Strich im Terrassenrand)
// Schnittflächen im Bereich u v, Höhe zLo…zHi wegnehmen (Dämmung und Putz bleiben): links, rechts, darunter und darüber bleiben stehen
function klemmen(cuts,v,zLo,zHi,HUE){for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.thin||HUE.test(c.mat||'')||c.u1<=v[0]+1e-4||c.u0>=v[1]-1e-4||c.z1<=zLo+1e-4||c.z0>=zHi-1e-4)continue;
  const R=[];if(c.u0<v[0]-1e-4)R.push(Object.assign({},c,{u1:v[0]}));if(c.u1>v[1]+1e-4)R.push(Object.assign({},c,{u0:v[1]}));const m0=Math.max(c.u0,v[0]),m1=Math.min(c.u1,v[1]);
  if(c.z0<zLo-1e-4)R.push(Object.assign({},c,{u0:m0,u1:m1,z1:zLo}));if(c.z1>zHi+1e-4)R.push(Object.assign({},c,{u0:m0,u1:m1,z0:zHi}));cuts.splice(i,1,...R)}}
// Trennung der auskragenden Decke (Christian 25.12.2026: «auskragende Betondecke, unten dran eine Wand mit Isolation und oben dran Isolation,
// muss dort eine Trennung haben mit einem Kragplattenanschluss … zweite Option … Isolation unterhalb von der Betondecke … je nach Statik»).
// Wo eine gedämmte Wand zwischen warm und kalt unter der Decke einer Terrasse, Loggia oder eines Balkons durchläuft und die Decke auf beiden
// Seiten weitergeht: trenn 'kpa' (Vorgabe) = gedämmte Fuge in der Flucht der Wanddämmung, 'unten' = Beton durch, Dämmung trennD unter der Decke
// auf der kalten Seite über trennB, 'keine' = Beton durch (Prüfung meldet die Wärmebrücke). Felder wie mod:flachdach (M.roof.trenn …).
const TRENN={kpa:'Kragplattenanschluss',unten:'Dämmung unter der Decke',keine:'keine (Wärmebrücke)'};
// Wand des Geschosses darunter endet unter der Terrassendecke (abgesenkte Decke tiefer als die übrigen): sonst ragt das Mauerwerk als
// Rechteck in die Decke (911 Schnitt B, Garagenwand unter der Loggia, Christian 25.12.2026: «Das kleine Rechteck ist falsch … Die Decke läuft durch»)
function wandUnterDecke(t,v,cuts){for(const c of cuts){if(c.thin||c.poly||c.u0==null||c.kpa||c.mat==='beton'&&c.z0>=t.zu-.005)continue;if(c.u1<=v[0]+.001||c.u0>=v[1]-.001)continue;if(c.z0<t.zu-.005&&c.z1>t.zu+.005&&c.z1<=t.zd+.01)c.z1=t.zu}}
// Deckenversatz: abgesenkte Terrassendecke neben der Decke innen, die sich kaum überlappen (911 Schnitt B: 7 cm) und keine Wand darunter
// → Betonbalken unter der oberen Decke am Absatz (Christian 25.12.2026 im Ausdruck eingezeichnet), Grösse und Bewehrung nach Angabe Bauingenieur.
const UZB=.25;
// Überlappung der beiden Decken (Christian 26.12.2026: «Überlappung … vermassen und verschiebbar machen. Würde mal als Standard 40cm nehmen»):
// je Terrasse von Hand (M.terrasse[].ueb), sonst Bürovorgabe des Projekts (M.deckUeb, neue Projekte 40 cm), ältere Zeichnungen ohne Wert 25 cm
const UEB_STD=.4;
function uebOf(t){const e=(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);if(e&&+e.ueb>0)return +e.ueb;return +C.M.deckUeb>0?+C.M.deckUeb:UZB}
function uebSet(lvId,v){const M=C.M;if(!M.terrasse)M.terrasse=[];let e=M.terrasse.find(e=>e.lv===lvId);if(!e){e={lv:lvId};M.terrasse.push(e)}
 if(v==null)delete e.ueb;else e.ueb=Math.max(.1,Math.min(2,Math.round(v*200)/200));C.commit()}
const uebApi={uebOf:lvId=>{const A=ana();const t=A&&A.terr.find(t=>t.hi.id===lvId);return t?uebOf(t):(+C.M.deckUeb>0?+C.M.deckUeb:UZB)},uebSet,UEB_STD};
function unterzugVersatz(t,v,cuts){for(const [j,sg] of [[v[0],-1],[v[1],1]]){const c=cuts.find(c=>!c.thin&&!c.poly&&c.mat==='beton'&&c.u0!=null&&c.z1-c.z0<.8&&(sg<0?Math.abs(c.u1-j)<.012:Math.abs(c.u0-j)<.012)&&c.z0>t.zu+.05&&c.z0<t.zd);if(!c)continue;
  const ov=Math.min(t.zd,c.z1)-Math.max(t.zu,c.z0);if(ov>=.2)continue;const ue=uebOf(t),a=sg<0?j-ue:j,b=sg<0?j:j+ue;
  if(cuts.some(w=>!w.thin&&!w.poly&&w.u0!=null&&w!==c&&w.z1>=t.zu-.02&&w.z0<t.zu-.5&&w.u1>a-.05&&w.u0<b+.05))continue;// Wand darunter trägt
  if(cuts.some(w=>w.uzV&&Math.abs(w.u0-a)<.01))continue;cuts.push({u0:a,u1:b,z0:t.zu,z1:c.z0,mat:'beton',uzV:1,uzLv:t.hi.id,us:c.us,kpaL:{u:b-.05,z:t.zu,art:'uz'}})}}
// erst wenn alle Decken im Schnitt stehen (andere Module teilen die Decke innen erst danach): als letzter Haken
setTimeout(()=>C.HOOKS.elevPost&&C.HOOKS.elevPost.push(D=>{const E=D&&D.E;if(!E||!E.cut)return;const A=ana();if(!A)return;
 for(const t of A.terr){const iv=D.cuts.filter(c=>!c.thin&&!c.poly&&c.mat==='beton'&&c.u0!=null&&!c.uzV&&Math.abs(c.z0-t.zu)<1e-4&&Math.abs(c.z1-t.zd)<1e-4).map(c=>[c.u0,c.u1]).sort((a,b)=>a[0]-b[0]);
  const mg=[];for(const v of iv){const l=mg[mg.length-1];if(l&&v[0]<=l[1]+.002)l[1]=Math.max(l[1],v[1]);else mg.push([...v])}for(const v of mg)unterzugVersatz(t,v,D.cuts)}}),0);
function kpaBaender(t,ivCut,U,Dp){const o=[];if(!C.masse2||!C.masse2.seite)return o;
 for(const w of C.M.walls){if(w.lv!==t.lo.id||!((C.WT[w.type]||{}).layers||[]).some(l=>l[0]==='daemm'))continue;const S=C.masse2.seite(w);if(!S||S.A.k===S.B.k)continue;const I=C.infC.get(w.id);if(!I)continue;
  C.wallPieces(w,(i,p,m)=>{if(m.l[0]!=='daemm'||m.tr)return;const iv=ivCut(p);if(iv&&iv[1]-iv[0]>.01){
   // kalte Seite im Schnitt: Punkt 30 cm hinter dem Band, welche Seite der Wand ist das?
   o.push({a:iv[0],b:iv[1],w,I,S})}},{ganz:true})}
 return o}
function deckeTrennen(t,v,KP,cuts,E){const tr=t.s.trenn||'kpa';const B=KP.filter(k=>k.a>v[0]+.05&&k.b<v[1]-.05);if(!B.length)return false;
 const zu=t.zu,zd=t.zd;let u=v[0];const L=E._kpa||(E._kpa=[]);
 if(tr==='kpa'){for(const k of B.sort((x,y)=>x.a-y.a)){if(k.a>u)cuts.push({u0:u,u1:k.a,z0:zu,z1:zd,mat:'beton'});cuts.push({u0:k.a,u1:k.b,z0:zu,z1:zd,mat:'daemm',kpa:1,kpaL:{u:(k.a+k.b)/2,z:zu,art:'kpa'}});L.push({u:(k.a+k.b)/2,z:zu,art:'kpa'});u=k.b}
  if(u<v[1])cuts.push({u0:u,u1:v[1],z0:zu,z1:zd,mat:'beton'});return true}
 cuts.push({u0:v[0],u1:v[1],z0:zu,z1:zd,mat:'beton'});
 if(tr==='unten'){const d=+t.s.trennD||.1,bb=+t.s.trennB||1;for(const k of B){
   // kalte Seite: in welcher Richtung (u) liegt der kalte Raum der Wand?
   const wk=k.S.A.k==='k'?1:-1,pr=uu=>{const q=[E.O[0]+E.u[0]*uu,E.O[1]+E.u[1]*uu];return Math.sign((q[0]-k.I.a[0])*k.I.n[0]+(q[1]-k.I.a[1])*k.I.n[1])};
   let dir=pr(k.b+.3)===wk?1:pr(k.a-.3)===wk?-1:0;if(!dir)dir=1;
   const u0=dir>0?k.a:Math.max(v[0],k.b-bb),u1=dir>0?Math.min(v[1],k.a+bb):k.b;cuts.push({u0,u1,z0:zu-d,z1:zu,mat:'daemm',kpaU:1,kpaL:{u:(u0+u1)/2,z:zu-d,art:'unten',d}});L.push({u:(u0+u1)/2,z:zu-d,art:'unten',d})}}
 else{L.push({u:(B[0].a+B[0].b)/2,z:zu,art:'keine'});cuts[cuts.length-1].kpaL={u:(B[0].a+B[0].b)/2,z:zu,art:'keine'}}
 return true}
// Überlappung am Deckenversatz vermasst, Masszahl anklicken = eintippen (Christian 26.12.2026)
C.HOOKS.elevDraw&&C.HOOKS.elevDraw.push(D=>{const E=D&&D.E;if(!E||!E.cut||!D.cuts)return'';let o='';const seen=new Set(),fs=Math.max(9,C.T(2.2)),mf=C.massF?C.massF():'#0a7d2c';
 const G=[];for(const c of D.cuts.filter(c=>c.uzV&&c.uzLv).sort((x,y)=>x.u0-y.u0)){const l=G.find(g=>g.uzLv===c.uzLv&&Math.abs(g.u1-c.u0)<.005);if(l){l.u1=c.u1;l.z0=Math.min(l.z0,c.z0)}else G.push({uzLv:c.uzLv,u0:c.u0,u1:c.u1,z0:c.z0})}
 for(const c of G){const k=c.uzLv+Math.round(c.u0*100);if(seen.has(k))continue;seen.add(k);const z=c.z0-.05,a=C.W2S([c.u0,z]),b=C.W2S([c.u1,z]),h=C.T(1.2);
  const tk=q=>`<line x1="${(q[0]-h).toFixed(1)}" y1="${(q[1]+h).toFixed(1)}" x2="${(q[0]+h).toFixed(1)}" y2="${(q[1]-h).toFixed(1)}" stroke="${mf}" stroke-width="${C.lw(.35)}"/>`;
  const m=[(a[0]+b[0])/2,a[1]+fs*1.15]/* Zahl unter der Masslinie: darüber liegt die Decke */,t=Math.round((c.u1-c.u0)*100);
  o+=`<g data-ueb="${c.uzLv}"><line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${mf}" stroke-width="${C.lw(.18)}"/>${tk(a)}${tk(b)}`
   +`<g data-ed="dueb:${c.uzLv}" style="cursor:text"><rect x="${(m[0]-fs*1.1).toFixed(1)}" y="${(m[1]-fs).toFixed(1)}" width="${(fs*2.2).toFixed(1)}" height="${(fs*1.25).toFixed(1)}" fill="#fff" stroke="#0a84ff" stroke-width="1" rx="2"/><text x="${m[0].toFixed(1)}" y="${(m[1]-fs*.12).toFixed(1)}" text-anchor="middle" font-size="${fs.toFixed(1)}" fill="#0a84ff" font-family="${C.FONT||'sans-serif'}">${t}</text></g></g>`}
 return o});
(C.HOOKS.edK=C.HOOKS.edK||{}).dueb={get:k=>C.huelle.uebOf(k.slice(5)),set:(k,v)=>{if(v>=5)v/=100;/* «55» = 55 cm */uebSet(k.slice(5),v);C.say&&C.say(`Überlappung der Decken ${Math.round(v*100)} cm.`)}};
// Hinweis für ältere Zeichnungen ohne Bürovorgabe: nichts still ändern, «Beheben» übernimmt 40 cm
C.HOOKS.checks.push(()=>{const M=C.M;if(!M||+M.deckUeb>0)return[];const A=ana();if(!A)return[];
 const tief=A.terr.some(t=>t.zd!=null&&t.hi&&t.zd<t.hi.z-(C.faOf?C.faOf(t.hi):C.FA)-.05);if(!tief)return[];
 return[['h',`Überlappung am Deckenversatz ${Math.round(UZB*100)} cm (alte Vorgabe), Bürovorgabe ist ${Math.round(UEB_STD*100)} cm.`,null,'Grundlagen']]});
C.HOOKS.start.push(()=>{(C.hgFix=C.hgFix||[]).push([/^Überlappung am Deckenversatz .* Bürovorgabe ist/,'Überlappung 40 cm',()=>{C.M.deckUeb=UEB_STD;C.commit();return'Überlappung am Deckenversatz 40 cm übernommen.'}])});
C.HOOKS.elevDraw&&C.HOOKS.elevDraw.push(D=>{const E=D&&D.E;if(!E)return'';/* Anschriften an den Schnittflächen: die werden zwischen den Aufrufen wiederverwendet, E nicht */const KL=(E._kpa||[]).concat((D.cuts||[]).filter(c=>c.kpaL).map(c=>c.kpaL));if(!KL.length)return'';let o='<g pointer-events="none" data-kpa="1">';const fs=C.T(1.8),seen=new Set();
 for(const x of KL){const k=x.art+Math.round(x.u*10);if(seen.has(k))continue;seen.add(k);const a=C.W2S([x.u,x.z]),b=C.W2S([x.u+.35,x.z-.45]);
  const t=x.art==='uz'?'Betonbalken am Deckenversatz, nach Angabe Bauingenieur':x.art==='kpa'?'Kragplattenanschluss nach Angabe Bauingenieur':x.art==='unten'?`Dämmung unter Decke ${Math.round(x.d*100)} cm, Statik nach Angabe Bauingenieur`:'Decke ohne Trennung: Wärmebrücke';
  o+=`<g data-aufort="${C.esc(JSON.stringify({id:'kpa'+t,n:1,f:x.art==='keine'?'#c00':'#111',A:[[[+x.u.toFixed(3),+x.z.toFixed(3)]]]}))}"><line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${x.art==='keine'?'#c00':'#111'}" stroke-width="${C.lw(.13)}"/><text x="${(b[0]+2).toFixed(1)}" y="${(b[1]+fs*.35).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="${x.art==='keine'?'#c00':'#111'}" paint-order="stroke" stroke="#fff" stroke-width="3">${t}</text></g>`}
 return o+'</g>'});
// Brüstungskrone nach Bürodetail 26 (597): Holzauflager mit Gefälle 5 % zur Terrasse, Abdeckblech 5 cm vor beiden Seiten mit Tropfkante,
// Abdichtung innen hochgezogen bis 12 cm über Belag (SIA 271) mit Sockelschutzblech und Bitumenkeil. 1:50 und gröber nur der Umriss
// (Christian 25.12.2026: «dieses Detail könnte man auch noch genauer zeichnen»).
const KRONE={ue:.05,tr:.04,hO:.045,gef:.05,bl:.003,auf:.12};
function kroneZ(t,W){const hO=KRONE.hO,hI=Math.max(.02,hO-KRONE.gef*W);return{hO,hI}}
function krone(t,v,dv,cuts){const a=v[0],b=v[1],W=b-a;if(W<.03)return;
 let inL=dv.some(d=>Math.abs(d[1]-a)<.06),inR=dv.some(d=>Math.abs(d[0]-b)<.06);
 if(!inL&&!inR){const dl=Math.min(1e9,...dv.map(d=>Math.abs(d[1]-a))),dr=Math.min(1e9,...dv.map(d=>Math.abs(d[0]-b)));inL=dl<=dr}else if(inL&&inR)inL=true;
 const ui=inL?a:b,uo=inL?b:a,sin=inL?-1:1/* von der Wand zur Terrasse */,{hO,hI}=kroneZ(t,W),zp=t.zp;
 const zt=u=>zp+hI+(hO-hI)*Math.abs(u-ui)/W,xi=ui+sin*KRONE.ue,xo=uo-sin*KRONE.ue,fein=(C.scale||50)<=20;
 if(!fein){const d=.012,P=[[ui,zp],[uo,zp],[uo,Math.max(zp,zt(uo)-KRONE.tr)],[xo,Math.max(zp,zt(xo)-KRONE.tr)],[xo,zt(xo)+d],[xi,zt(xi)+d],[xi,Math.max(zp,zt(xi)-KRONE.tr)],[ui,Math.max(zp,zt(ui)-KRONE.tr)]];
  cuts.push({poly:P,mat:'frame',lw:.18,u0:Math.min(xi,xo),u1:Math.max(xi,xo),z0:zp,z1:zp+hO+d,krone:1});return}
 cuts.push({poly:[[a,zp],[b,zp],[b,zt(b)],[a,zt(a)]],mat:'holz',lw:.13,u0:a,u1:b,z0:zp,z1:zp+hO,krone:'holz'});
 const r=KRONE.bl/2,L=[[xo,zt(xo)-KRONE.tr],[xo,zt(xo)+r],[xi,zt(xi)+r],[xi,zt(xi)-KRONE.tr]];
 cuts.push({poly:bandP(L,r),mat:'stahl',lw:.1,u0:Math.min(xi,xo),u1:Math.max(xi,xo),z0:zp,z1:zp+hO+.01,krone:'blech'});
 const A=layersOf(t).find(l=>l.mat==='andere');if(!A)return;const zA=A.z1,zh=t.ok+KRONE.auf;
 if(zp>zA){const z1=Math.min(zh,zp),f=ui+sin*.006;cuts.push({u0:Math.min(ui,f),u1:Math.max(ui,f),z0:A.z0,z1,mat:'stahl',krone:'abd'});
  cuts.push({poly:[[ui+sin*.006,zA],[ui+sin*.05,zA],[ui+sin*.006,zA+.044]],mat:'andere',lw:.1,u0:Math.min(ui,ui+sin*.05),u1:Math.max(ui,ui+sin*.05),z0:zA,z1:zA+.044,krone:'keil'});
  if(z1>t.ok+.02){const x=ui+sin*.014;cuts.push({poly:bandP([[x,t.ok+.008],[x,z1+.01],[ui,z1+.02]],.0008),mat:'stahl',lw:.06,u0:Math.min(ui,x),u1:Math.max(ui,x),z0:t.ok,z1:z1+.02,krone:'sockel'})}}}
C.krone={KRONE,kroneZ};
function elevGenau(t,GP,{E,items,cuts,U,Dp,ivCut}){const z0=t.zOG-C.FA,par=mitLoch(GP.par),bl=mitLoch(GP.parX);
 if(E.cut){const KP=kpaBaender(t,ivCut,U,Dp);for(const P of mitLoch(GP.deck))for(const v of ivMit(P,U,Dp)){if(!deckeTrennen(t,v,KP,cuts,E)) cuts.push({u0:v[0],u1:v[1],z0:t.zu,z1:t.zd,mat:'beton'});wandUnterDecke(t,v,cuts);if(C.gef6&&C.gef6.schnitt(t,v,layersOf(t),{E,cuts}))continue;for(const l of layersOf(t))cuts.push({u0:v[0],u1:v[1],z0:l.z0,z1:l.z1,mat:l.mat,thin:1})}
  const pv=par.flatMap(P=>ivMit(P,U,Dp));
  // Brüstung je Schicht der Wand darunter, auf Gehrung wie die Wand selbst
  if(pv.length){const W=[];for(const w of C.M.walls)if(w.lv===t.lo.id&&C.infC.get(w.id)){const I=C.infC.get(w.id);C.wallPieces(w,(i,p,m)=>{const iv=ivCut(p);if(iv)W.push([iv,m.l[0],i===I.core])},{ganz:true})}
   // Abgesenkte Terrasse: die Decke läuft auf ihrer Höhe über die Wand bis zur Aussenseite der tragenden Schicht, die Brüstung steht darauf
   // (Christian 24.12.2026: «auf der gleichen Ebene rauslaufen … und nicht bei der Wand versetzt nach oben»). Wand darunter endet unter der Decke.
   const tief=t.zd<z0-.01,zb=tief?t.zd:z0,HUE=/daemm|xps|eps|pir|putz|luft|sw\b/;
   if(tief)for(const v of pv)klemmen(cuts,v,t.zu,z0+.001,HUE);
   for(const v of pv){let n=0;for(const [iv,mat,kern] of W){const a=Math.max(v[0],iv[0]),b=Math.min(v[1],iv[1]);if(b-a>1e-4){if(tief&&!HUE.test(mat))cuts.push({u0:a,u1:b,z0:t.zu,z1:t.zd,mat:'beton'});cuts.push({u0:a,u1:b,z0:zb,z1:t.zp,mat:C.bruMat(t,mat,kern)});n++}}if(!n){if(tief)cuts.push({u0:v[0],u1:v[1],z0:t.zu,z1:t.zd,mat:'beton'});cuts.push({u0:v[0],u1:v[1],z0:zb,z1:t.zp,mat:'beton'})}}}
  {const dv=mitLoch(GP.deck).flatMap(P=>ivMit(P,U,Dp));for(const v of pv)krone(t,v,dv,cuts);
   // Abdichtung für 1:50 als gestrichelte Linie über der Dämmung, an Brüstung (12 cm) und Wand (15 cm) hochgezogen (Christian 25.12.2026, Ausdruck 1:50)
   const A=layersOf(t).find(l=>l.mat==='andere');if(A){(E._abd=E._abd||[]);for(const v of dv){if(v[1]-v[0]<.1)continue;const zAt=u=>{const q=add(E.O,mul(E.u,u));let z=A.z1;try{if(C.gef6&&C.gef6.zAb&&C.gef6.felder(t).length)z=C.gef6.zAb(t,q)}catch(_){}return Math.min(z,t.ok-.005)};
    const hoch=u=>pv.some(w=>Math.abs(w[0]-u)<.06||Math.abs(w[1]-u)<.06)?KRONE.auf:.15,o=(C.scale||50)*.0008/* 0.8 mm vor der Wand, sonst liegt sie auf deren Linie */,a0=v[0]+o,a1=v[1]-o,N=Math.max(2,Math.ceil((a1-a0)/.25)),P=[[a0,t.ok+hoch(v[0])]];
    for(let k=0;k<=N;k++){const u=a0+(a1-a0)*k/N;P.push([u,zAt(u)])}P.push([a1,t.ok+hoch(v[1])]);E._abd.push(P)}}}}
 // Ansicht: jede ganze Kante, deren Aussenseite zum Betrachter schaut (im Schnitt nur hinter der Schnittebene)
 const kanten=(Ps,f)=>{for(const P of Ps)for(const R of P)for(let i=0;i<R.length;i++){let a=R[i],b=R[(i+1)%R.length],da=Dp(a),db=Dp(b);const u=sub(b,a);if(dot([u[1],-u[0]],E.v)>=-1e-6*len(u))continue;
  if(E.cut){if(da<=0&&db<=0)continue;const m=add(a,mul(u,da/((da-db)||1)));if(da<0){a=m;da=0}else if(db<0){b=m;db=0}}
  const ua=U(a),ub=U(b),u0=Math.min(ua,ub),u1=Math.max(ua,ub);if(u1-u0>=.005)f(u0,u1,Math.min(da,db),a,b)}};
 kanten(par,(u0,u1,d)=>items.push({t:'f',d:d-.001,u0,u1,z0,z1:t.zp}));
 // Deckenstirn unter der Brüstung, wo unten kein Geschoss ist (Balkon, Decke über der Loggia): sichtbar von aussen
 {const A=ana();if(A){const aus=q=>{const k=A.at(q);return k<0||!A.IN[t.li][k]};
  kanten(par,(u0,u1,d,a,b)=>{const m=mul(add(a,b),.5),u=sub(b,a),L=len(u)||1,n=[u[1]/L,-u[0]/L];if(aus(add(m,mul(n,.05)))&&aus(add(m,mul(n,-.05)))&&t.zu<z0-.01){items.push({t:'f',d:d-.0015,u0,u1,z0:t.zu,z1:z0});items.push({t:'p',d:d-.002,pts:[[u0,z0],[u1,z0]],u0,u1,offen:1,fill:'none',lw:.18})/* Balkonplatte als eigene Kante sichtbar (Plankontrolle 911 A8) */}})}}
 kanten(bl,(u0,u1,d)=>items.push({t:'p',d:d-.004,pts:[[u0,t.zp],[u1,t.zp],[u1,t.zp+KRONE.hO+KRONE.bl],[u0,t.zp+KRONE.hO+KRONE.bl]],u0,u1,fill:'#fff'}))/* Abdeckblech von aussen: Stirn bis OK Blech */}
function elevData({E,items,cuts,U,Dp,ivCut}){const A=ana();if(!A)return;const M=C.M;
 const merge=ivs=>{ivs.sort((a,b)=>a[0]-b[0]);const o=[];for(const v of ivs){const l=o[o.length-1];if(l&&v[0]<=l[1]+.002)l[1]=Math.max(l[1],v[1]);else o.push([...v])}return o};
 const crosses=q=>{const ds=q.map(Dp);return Math.min(...ds)<0&&Math.max(...ds)>0};
 for(const t of A.terr){const vor=new Set([...items,...cuts]);elevTerr(t);/* mod:bearbeiten in Fassade und Schnitt anwählbar: Terrasse, Brüstung für sich */const bid=((M.terrasse||[]).find(e=>e.lv===t.hi.id)||{}).id;if(!bid)continue;
  for(const i of items)if(!vor.has(i)){i.bid=bid;if((i.pts?Math.max(...i.pts.map(q=>q[1])):i.z1)>t.zp-.002)i.teil='bru'}
  for(const c of cuts)if(!vor.has(c)&&!c.wid&&c.z0>t.zu-.001){c.bid=bid;if(c.z1>t.zp-.002)c.teil='bru'}}
 function elevTerr(t){const GP=C.gelP?C.gelP(t):null;if(GP&&GP.deck.length){elevGenau(t,GP,{E,items,cuts,U,Dp,ivCut});return}
  const dq=t.deckR.map(rectPts),pq=t.parR.map(rectPts);
  if(E.cut){const dv=merge(dq.filter(crosses).map(ivCut).filter(Boolean));
   for(const v of dv){cuts.push({u0:v[0],u1:v[1],z0:t.zu,z1:t.zd,mat:'beton'});wandUnterDecke(t,v,cuts);if(C.gef6&&C.gef6.schnitt(t,v,layersOf(t),{E,cuts}))continue;/* mod:gefaelle6 Oberfläche im Gefälle */for(const l of layersOf(t))cuts.push({u0:v[0],u1:v[1],z0:l.z0,z1:l.z1,mat:l.mat,thin:1})}
   for(const q of pq.filter(crosses)){const v=ivCut(q);if(!v)continue;
    // Brüstung je Schicht der Wand darunter
    const c=mul(add(q[0],q[2]),.5),w=M.walls.find(w=>{if(w.lv!==t.lo.id)return false;const I=C.infC.get(w.id);if(!I)return false;const s=dot(sub(c,I.a),I.u),d=dot(sub(c,I.a),I.n);return s>-I.T&&s<I.L+I.T&&d<=I.d[0]+.01&&d>=I.d[I.ly.length]-.01});
    if(w){const I=C.infC.get(w.id),ss=q.map(p=>dot(sub(p,I.a),I.u)),s0=Math.min(...ss),s1=Math.max(...ss);I.ly.forEach((l,k)=>{const iv=ivCut([C.pt(I,s0,I.d[k]),C.pt(I,s1,I.d[k]),C.pt(I,s1,I.d[k+1]),C.pt(I,s0,I.d[k+1])]);if(iv&&iv[1]-iv[0]>1e-4)cuts.push({u0:iv[0],u1:iv[1],z0:t.zOG-C.FA,z1:t.zp,mat:C.bruMat(t,l[0],k===I.core)})})}
    else cuts.push({u0:v[0],u1:v[1],z0:t.zOG-C.FA,z1:t.zp,mat:'beton'});
    cuts.push({u0:v[0]-.02,u1:v[1]+.02,z0:t.zp,z1:t.zp+.025,mat:'frame'});
    if(false){/* mod:gelaender */const m=(v[0]+v[1])/2;cuts.push({u0:m-.02,u1:m+.02,z0:t.zg-.04,z1:t.zg,mat:'frame'})}}}
  // Ansicht: Brüstung, Geländer (nur was hinter der Schnittebene liegt)
  for(const q of pq){const ds=q.map(Dp);if(E.cut&&Math.min(...ds)<=0)continue;const us=q.map(U),u0=Math.min(...us),u1=Math.max(...us);if(u1-u0<.03)continue;const d=Math.min(...ds);
   items.push({t:'f',d:d-.001,u0,u1,z0:t.zOG-C.FA,z1:t.zp});items.push({t:'p',d:d-.004,pts:[[u0-.02,t.zp],[u1+.02,t.zp],[u1+.02,t.zp+.025],[u0-.02,t.zp+.025]],u0,u1,fill:'#fff'});
   if(false){/* mod:gelaender */const n=Math.max(1,Math.ceil((u1-u0)/1.4));items.push({t:'p',d:d-.01,pts:[[u0,t.zg-.04],[u1,t.zg-.04],[u1,t.zg],[u0,t.zg]],u0,u1,fill:'#fff'});items.push({t:'p',d:d-.01,pts:[[u0,t.zp+.12],[u1,t.zp+.12],[u1,t.zp+.14],[u0,t.zp+.14]],u0,u1,fill:'#fff'});
    for(let k=0;k<=n;k++){const u=u0+.03+(u1-u0-.06)*k/n;items.push({t:'p',d:d-.011,pts:[[u-.02,t.zp+.025],[u+.02,t.zp+.025],[u+.02,t.zg-.04],[u-.02,t.zg-.04]],u0:u-.02,u1:u+.02,fill:'#fff'})}}}}
 // Fallrohre in der Ansicht
 for(const {e:{id:bid},g} of pipes()){const kes=g.da&&!g.innen;if(kes&&E.cut){const da=Dp(g.da),dp=Dp(g.p);if((da<0)!==(dp<0)){/* Schnitt durch die Leitung: Rohr geschnitten */const k=da/((da-dp)||1),uc=U(add(g.da,mul(sub(g.p,g.da),k)));cuts.push({u0:uc-.05,u1:uc+.05,z0:g.zTop-.05,z1:g.zTop+.05,mat:'frame',bid})}}
  const d=Dp(g.p);if(E.cut&&d<=.06)continue;const u=U(g.p),zt=g.o?g.zTop-.3:kes&&!g.ohneK?g.zTop-.2:g.zTop,z0=g.zBot+(g.terr?.12:0),P=(a,b,c,e,t)=>({t:'p',d:d-.06,pts:[[a,c],[b,c],[b,e],[a,e]],u0:a,u1:b,fill:'#f2f2f2',s50:t,bid});
  if(zt-z0<.1)continue;
  if(g.weg){/* Verzug unter der Platte zum Pfosten/an die Fassade (Christian 25.12.2026 22:42) */const W0=g.weg,d2=Dp(W0.p2),dd=Math.min(d,d2);if(E.cut&&Math.max(d,d2)<=.06)continue;const u2=U(W0.p2),zk=W0.zK,P2=(a,b,c,e,t)=>({t:'p',d:dd-.06,pts:[[a,c],[b,c],[b,e],[a,e]],u0:a,u1:b,fill:'#f2f2f2',s50:t});
   const poly=bandP([[u2,g.zBot],[u2,zk-.06],[u,zk],[u,zt]],.05),uu=poly.map(q=>q[0]);items.push({t:'p',d:dd-.06,pts:poly,u0:Math.min(...uu),u1:Math.max(...uu),fill:'#f2f2f2',s50:'rohr',uP:u2});
   if(kes&&!g.ohneK)items.push(P(u-.11,u+.11,g.zTop-.2,g.zTop+.1,'kessel'));for(let z=g.zBot+1.4;z<zk-.3;z+=2)items.push(P2(u2-.065,u2+.065,z,z+.035,'schelle'));items.push(P2(u2-.056,u2+.056,g.zBot,g.zBot+1));continue}
  // Rohr als ein Band mit gleichem Durchmesser, auch im schrägen Etagenbogen (Christian 13.12.2026: «Leitung hat immer den gleichen Durchmesser auch in der Schräge»)
  const line=[[u,z0],[u,zt]];let uo=null,zo=null;if(g.o){uo=U(g.o);zo=g.zTop-.08;line.push([uo,zo])}
  const poly=bandP(line,.05),uu=poly.map(q=>q[0]);items.push({t:'p',d:d-.06,pts:poly,u0:Math.min(...uu),u1:Math.max(...uu),fill:'#f2f2f2',s50:'rohr',uP:u,bid});
  if(g.o)items.push(P(uo-.055,uo+.055,zo,g.zTop+.02));
  if(kes&&!g.ohneK)items.push(P(u-.11,u+.11,g.zTop-.2,g.zTop+.1,'kessel'));/* Wasserfangkasten, darin endet die Leitung aus der Brüstung */
  const st=Math.min(2,(zt-g.zBot-.6)/Math.max(1,Math.ceil((zt-g.zBot-.6)/2)));for(let z=g.zBot+.6;z<zt-.2;z+=st)items.push(P(u-.065,u+.065,z,z+.035,'schelle'));
  if(!g.terr)items.push(P(u-.056,u+.056,g.zBot,g.zBot+1))}}
C.HOOKS.elevData.push(elevData);
// 1:50: Abdichtung nur als gestrichelte Linie – auch bei Terrassen/Loggien ohne genaue Kurve (Oberkante der Schicht) und am Wandanschluss
// (Aufbordung, mod/dach3d): dort war es ein kurzer dicker Strich auf dem Belag (Christian 25.12.2026, Ausdruck 1:50, 911 Loggia).
const obenKante=P=>{let i0=0,i1=0;P.forEach((q,i)=>{if(q[0]<P[i0][0])i0=i;if(q[0]>P[i1][0])i1=i});const ch=(a,b)=>{const o=[];for(let i=a;;i=(i+1)%P.length){o.push(P[i]);if(i===b)break}return o},A=ch(i0,i1),B=ch(i1,i0).reverse(),m=c=>c.reduce((t,q)=>t+q[1],0)/c.length;return m(A)>=m(B)?A:B};
// Linie je Schnittfläche am Objekt (abdL), nicht an E: Schnittflächen werden zwischen den Aufrufen wiederverwendet
C.HOOKS.elevPost&&C.HOOKS.elevPost.push(D=>{const E=D&&D.E;if(!E||!E.cut||(C.scale||50)<=20)return;
 for(const c of D.cuts){if(c.abdL)continue;if(c.mat==='andere'&&c.thin){c.abdL=c.poly?obenKante(c.poly):[[c.u0,c.z1],[c.u1,c.z1]];c.art='luft';/* ohne Rand: Polygon mit Strich 0, Rechteck flach (us=1 hiesse «gemeinsamer Umriss» in mod/schnitt2) */if(c.poly){c.lw=1e-4;c.us=0}else{c.us=1;c.z1=c.z0}}
  else if(c.blech===1&&c.mat==='stahl'&&c.thin&&!c.poly&&c.z1-c.z0>.05){/* etwas weg von der Wand, sonst liegt der Strich auf der Wandkante */const wl=D.cuts.some(k=>k!==c&&!k.thin&&k.u1!=null&&Math.abs(k.u1-c.u0)<.012&&k.z1>c.z0&&k.z0<c.z1),m=wl?c.u1+.008:c.u0-.008;c.abdL=[[m,c.z0],[m,c.z1]];c.mat='luft';c.us=1;c.u0=c.u1=m}
  else if(c.blech===1&&c.mat==='frame'&&c.thin&&!c.poly){/* Kappleiste: bei 1:50 nicht (kurzer dicker Strich) */c.abdL=[];c.us=1;c.u1=c.u0;c.mat='luft'}}});
C.HOOKS.elevDraw.push(D=>{const E=D&&D.E;if(!E||!E.cut||(C.scale||50)<=20)return'';/* 1:20: Abdichtung als Schicht */
 const L=(E._abd||[]).slice(),hat=L.map(P=>[Math.min(...P.map(q=>q[0])),Math.max(...P.map(q=>q[0]))]);
 for(const c of D.cuts){const P=c.abdL;if(!P||P.length<2)continue;const u0=Math.min(...P.map(q=>q[0])),u1=Math.max(...P.map(q=>q[0]));if(P[0][0]!==P[1][0]&&hat.some(h=>u0>=h[0]-.02&&u1<=h[1]+.02))continue;L.push(P)}
 if(!L.length)return'';
 return '<g pointer-events="none" data-abd="1">'+L.map(P=>`<polyline points="${P.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="${C.lw(.35)}" stroke-dasharray="${C.T(1.6).toFixed(1)} ${C.T(.8).toFixed(1)}"/>`).join('')+'</g>'});
const okOrt=(t,E)=>Math.max(...t.deckR.flatMap(rectPts).map(q=>dot(sub(q,E.O),E.u)))+.25;
C.okTerrassen=D=>{const A=ana();return A&&D&&D.E?A.terr.map(t=>[okOrt(t,D.E),t.ok]):[]};// Stellen der Koten «OK Terrasse» in der Ansicht (mod:werk50 weicht aus)
C.HOOKS.elevDraw.push(D=>{const A=ana();if(!A||!D||!D.E)return'';let o='';const E=D.E,U=q=>dot(sub(q,E.O),E.u),Dp=q=>dot(sub(q,E.O),E.v);
 for(const t of A.terr){const pts=t.deckR.flatMap(rectPts);if(E.cut&&!pts.some(q=>Dp(q)>0))continue;const u=okOrt(t,E),c=C.W2S([u,t.ok]),k=C.T(1);
  o+=`<g pointer-events="none"><path d="M${(c[0]-k*1.2).toFixed(1)} ${(c[1]-k*1.8).toFixed(1)}h${(k*2.4).toFixed(1)}l${(-k*1.2).toFixed(1)} ${(k*1.8).toFixed(1)}z" fill="#fff" stroke="#111" stroke-width="${C.lw(.18)}"/>${C.koteStrich(c)}<text x="${(c[0]+k*2).toFixed(1)}" y="${(c[1]-k*.6).toFixed(1)}" font-size="${Math.max(8,C.T(2)).toFixed(1)}" font-family="${C.FONT}">OK ${t.s.belag==='platten'?'Terrasse':'Flachdach'} ${C.kote(t.ok)}</text></g>`}
 return o});

/* ---------- Eigenschaften ---------- */
const sel=(k,v,arr)=>`<select data-hu="${k}">${arr.map(([a,b])=>`<option value="${a}" ${a==v?'selected':''}>${esc(b)}</option>`).join('')}</select>`;
const inp=(k,v,st)=>`<input type="number" data-hu="${k}" value="${v}" step="${st}">`;
C.HOOKS.props.push((el,id)=>{if(!el||!id)return;
 if(id.startsWith('GT')){const t=terrOf(el.lv),s=TS(el.lv),ar=t.reduce((a,x)=>a+x.area,0),x=t[0];
  if(C.selTeil==='bru'&&s.rand==='bruestung'&&x){const hp=s.hp!=null&&isFinite(+s.hp)?+s.hp:1;
   return`<p class="ttl">Brüstung über ${esc(x.lo.name)}</p><p class="sub">OK Brüstung ${C.kote(x.ok+hp)} · ${Math.round(hp*100)} cm über OK Terrasse. Aufbau wie die Wand darunter, tragend ${s.bruM==='wand'?'wie die Wand':'Beton'}.</p>`+
    C.row('Höhe m',`<input type="number" data-hu="hp" value="${hp}" step=".01">`)+C.row('Art',sel('bruM',s.bruM==='wand'?'wand':'beton',[['beton','Brüstung Beton (Vorgabe)'],['wand','Brüstung wie Wand darunter'],['stak','Staketengeländer'],['glas','Glasgeländer']]))+
    C.row('Grundriss',sel('bruAns',s.bruAns==='schnitt'?'schnitt':'aufsicht',[['aufsicht','Aufsicht (Oberkante, Aufbau gestrichelt)'],['schnitt','geschnitten wie eine Wand']]))+
    `<div class="btns"><button class="ib" data-hua="terr">Terrasse anwählen</button></div>`}
  return`<p class="ttl">${s.belag==='platten'?'Terrasse':'Flachdach'} über ${esc((x&&x.lo.name)||'')}</p><p class="sub">Entsteht von selbst, wo ein Geschoss über das darüberliegende hinausragt. ${t.length} Fläche(n), BF ${fm(ar)} m²${x?` · OK ${C.kote(x.ok)} · UK Decke ${C.kote(x.zu)}`:''}</p>`+
   C.row('Belag',sel('belag',s.belag,Object.entries(BELAG)))+(s.belag==='platten'?C.row('Nutzschicht',sel('nutz',s.nutz==='holz'?'holz':'platten',[['platten','Zementplatten 40 mm'],['holz','Holzrost']]))+(s.nutz==='holz'?C.row('Brettbreite mm',`<input type="number" data-hu="holzB" value="${Math.round((+s.holzB||.14)*1000)}" step="5">`)+C.row('Fugenbreite mm',`<input type="number" data-hu="holzF" value="${Math.round((+s.holzF||.008)*1000)}" step="1">`)+(C.rinne?`<p class="sub" data-hu-fuge="1">${esc(C.rinne.fugeText(s))}</p>`:''):''):'')+C.row('Rand',sel('rand',s.rand,Object.entries(RAND)))+(s.rand==='bruestung'?C.row('Brüstung',sel('bruM',s.bruM==='wand'?'wand':'beton',[['beton','Beton (Vorgabe)'],['wand','wie Wand darunter']])):'')+C.row('Aufbau m',inp('auf',s.auf,.01))+C.row('Absatz zur Wohnung m',inp('abs',s.abs,.01))+C.row('Gefälle %',inp('gef',s.gef,.5))+C.row('Gefälle in',sel('gefIn',s.gefIn==='beton'?'beton':'daemm',[['daemm','Dämmung (Gefällsdämmung)'],['beton','Beton (Dämmung gleich dick)']]))+C.row('Mindestdämmung beim Ablauf m',`<input data-hu="dmin" type="number" step="0.01" min="0" placeholder="offen" value="${s.dmin!=null&&s.dmin!==''?s.dmin:''}">`)+C.row('Trennung Decke',sel('trenn',s.trenn||'kpa',Object.entries(TRENN)))+((s.trenn||'kpa')==='unten'?C.row('Dämmung unten cm',`<input type="number" data-hu="trennD" value="${Math.round((+s.trennD||.1)*100)}" step="1">`)+C.row('Tiefe m',inp('trennB',+s.trennB||1,.1)):'')+
   C.row('Decke',sel('tief',String(s.tief===2?2:s.tief?1:0),[['2','Attika eben (Decke innen dicker)'],['1','abgesenkt (schwellenlos)'],['0','durchgehend']]))+(s.tief===2&&x?`<p class="sub">Decke innen ${Math.round((+x.lo.db||.28)*100)} cm, unter der Terrasse ${Math.round((x.zd-x.zu)*100)} cm, UK überall ${C.kote(x.zu)}. Boden eben auf die Terrasse.</p>`:'')+
   (x?`<p class="sub">Aufbau von oben: ${layersOf(x).map(l=>x.s.gefIn==='beton'&&/Gefäll/.test(l.n)?`Dämmung PUR ${x.s.dmin!=null&&x.s.dmin!==''?Math.round(x.s.dmin*1000)+' mm':'(Stärke offen)'}, Beton im Gefälle`:`${esc(l.n)} ${Math.round((l.z1-l.z0)*1000)} mm`).join(', ')}, Stahlbetondecke ${Math.round((x.zd-x.zu)*1000)} mm. ${s.rand==='dachrand'?'':'Absturzsicherung 1.00 m (SIA 358). '}Dachwasserablauf (DA) mit Notüberlauf (NÜ) nach SIA 271, Fallrohr aussen.</p>`:'')}
 if(id.startsWith('GR')){const g=pipeGeo(el);if(!g)return;
  return`<p class="ttl">Fallrohr Dachwasser Ø 100 (DW)</p><p class="sub">${g.via==='rinne'?'Oben an die Rinne angeschlossen (Rinnenstutzen, Etagenbogen).':g.via==='terrasse'?'Oben vom Dachwasserablauf der Terrasse (Speier durch den Dachrand).':'Oben frei – an eine Rinne oder Terrasse schieben.'} Unten ${g.terr?'auf die Terrasse (Speierbogen)':'bis an den Boden, Standrohr 1.00 m und Einlauf in die Kanalisation'}. Länge ${fm(g.zTop-g.zBot)} m, Rohrschellen alle 2 m. In der Fassade oder im Grundriss ziehen = an der Fassade verschieben.</p>`+
   (g.weg||g.frei?`<p class="sub">${g.frei?'Hängt frei: kein Pfosten und keine Fassade in der Nähe.':g.weg.art==='pfosten'?'Unter der Platte zum Pfosten, dort bis an den Boden.':'Unter der Platte nach hinten an die Fassade, dort bis an den Boden.'}</p>`+(g.weg&&g.weg.pf&&g.weg.fas?C.row('Unten',sel('weg',g.weg.art,[['pfosten','am Pfosten'],['fassade','an die Fassade']])):''):'')+
   C.row('Material',sel('mat',el.mat||'Titanzink',[['Titanzink','Titanzink'],['Kupfer','Kupfer'],['Chromstahl','Chromstahl'],['PE','PE (innenliegend)']]))+
   `<div class="btns">${el.auto?'':'<button class="ib" data-hua="auto">Lage automatisch</button>'}<button class="ib rot" data-hua="del">Löschen</button></div>`}});
$('#props').addEventListener('change',e=>{const k=e.target.dataset.hu;if(!k)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;let v=e.target.value;
 if(k==='hp'){v=+v;if(!isFinite(v))return;v=Math.max(.05,Math.min(2.5,v))}
 // Brüstung jederzeit gegen ein Geländer tauschen (Christian 25.12.2026: «statt Beton gleich Staketen … muss ich ja das können wieder ändern»)
 if(k==='bruM'&&(v==='stak'||v==='glas')){if(!C.ug6||!C.ug6.terrSichern)return;el.rand=TD.rand;el.fix=1;C.commit();const r=C.ug6.terrSichern(el.lv,v);C.commit();C.selTeil=null;if(r&&r.sel)C.select(r.sel);C.say((r&&r.msg?r.msg:'Geländer gesetzt.')+' Zurück zur Brüstung: Geländer anklicken, Rechtsklick «Statt Geländer: Brüstung».');return}
 if(k==='holzB'||k==='holzF'){v=+v;if(!isFinite(v)||v<=0)return;v=v/1000;v=k==='holzB'?Math.max(.03,Math.min(.4,v)):Math.max(.001,Math.min(.05,v))}/* mod:rinne mm */
 if(k==='trennD'){v=+v;if(!isFinite(v))return;v=Math.max(.02,Math.min(.4,v>2?v/100:v))}if(k==='trennB'){v=+v;if(!isFinite(v))return;v=Math.max(.2,Math.min(5,v))}
 if(k==='dmin'){if(v===''||!isFinite(+v))delete el.dmin;else el.dmin=Math.max(0,Math.min(.5,+v));el.fix=1;C.commit();return}/* Bauphysik, leer = offen */if(['auf','abs','gef'].includes(k)){v=+v;if(!isFinite(v))return;if(k==='auf')v=Math.max(.12,Math.min(.8,v));if(k==='abs')v=Math.max(0,Math.min(.3,v))}if(k==='tief'){v=+v;if(attika(el,v))return}el[k]=v;el.fix=1;C.commit()});
$('#props').addEventListener('click',e=>{const b=e.target.closest('[data-hua]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;
 if(b.dataset.hua==='terr'){C.selTeil=null;C.select(el.id);return}
 if(b.dataset.hua==='auto'){el.auto=1;C.commit();frSync()&&C.refresh()}if(b.dataset.hua==='del'){C.del(el.id);C.sel=null;C.commit()}});

/* ---------- Fallrohr ziehen: bleibt an der Fassade ---------- */
let DRAG=null;
C.HOOKS.down.push((e,p)=>{if(C.tool!=='sel'||e.button!==0||C.viewMode!=='plan')return false;const id=C.hitId(e);if(!id||!id.startsWith('GR'))return false;const el=C.findAny(id);if(!el)return false;
 C.select(id);DRAG={el,p0:[...el.p],moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
C.HOOKS.move.push((e,p)=>{if(!DRAG)return false;if(rohrZu(DRAG.el,p,true))DRAG.moved=true;return true});
C.HOOKS.up.push((e,p)=>{if(!DRAG)return false;const d=DRAG;DRAG=null;if(d.moved){C.commit();C.say('Fallrohr verschoben – bleibt an der Fassade, Fang an der Gebäudeecke.')}return true});

/* ---------- Befehle, Prüfung, Abgleich ---------- */
C.HOOKS.commands.push((s)=>{if(/^(terrasse|terrassen)$/.test(s))/* «Flachdach» setzt das Dach (index.html), nicht die Terrassen-Liste */{const A=ana();const t=A?A.terr:[];return t.length?t.map(x=>`${x.hi.name}: ${BELAG[x.s.belag]}, BF ${fm(x.area)} m², OK ${C.kote(x.ok)}`).join(' · '):'Keine Terrasse: kein Geschoss ragt über das darüberliegende hinaus.'}
 if(/^fallrohre?( neu)?$/.test(s)){if(/neu/.test(s)){C.M.huelle={done:[]};C.M.store.fallrohr.splice(0);C.buildView();frSync();C.commit()}const n=(C.M.fallrohr||[]).length;return n+' Fallrohr(e) an der Fassade (RW Ø 100).'}});
C.HOOKS.checks.push(()=>{const A=ana(),o=[];if(!A)return o;for(const t of A.terr){const el=(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);
  if(false&&t.s.rand==='dachrand'&&t.s.belag==='platten')o.push(['f',/* mod:gelaender Prüfung mit Absturzhöhe in mod/gelaender.js */`${t.hi.name}: Terrasse ohne Absturzsicherung – Brüstung oder Geländer 1.00 m (SIA 358).`,el&&el.id]);
  if(t.s.trenn==='keine')o.push(['w',`${t.hi.name}: Decke unter ${AUSSENR.test(t.nm||'')?'dem Aussenraum':'der Terrasse'} ohne Trennung zur gedämmten Wand darunter: Wärmebrücke. Kragplattenanschluss oder Dämmung unter der Decke wählen (nach Angabe Bauingenieur).`,el&&el.id]);
  // Terrasse/Balkon höher als der fertige Boden innen daneben (Christian 25.12.2026: «Meldung, wenn wir über dem Boden sind vom Innenraum»)
  if(t.s.belag==='platten'&&t.ok>t.zOG+.002)o.push(['w',`${t.hi.name}: ${AUSSENR.test(t.nm||'')?'Aussenraum':'Terrasse'} OK ${C.kote(t.ok)} liegt ${Math.round((t.ok-t.zOG)*100)} cm über dem Boden innen (${C.kote(t.zOG)}). Absatz zur Wohnung oder Decke darunter anpassen.`,el&&el.id]);
  // Aufbordung am Rand (SIA 271, Bürodetail 26): Abdichtung mind. 12 cm über dem Belag hochziehen, sonst überlaufsicher ausbilden
  {const GP=C.gelP?C.gelP(t):null,h=t.zp-t.ok;if(GP&&GP.par&&GP.par.length&&h<KRONE.auf-.001)o.push(['w',`${t.hi.name}: Rand nur ${Math.round(h*100)} cm über dem Belag. Abdichtung mind. 12 cm hochziehen (SIA 271) oder Rand überlaufsicher ausbilden.`,el&&el.id])}
  {const F=C.gef6&&C.gef6.felder?C.gef6.felder(t):[],DS=F.length?F.map(f=>f.D):t.rw?[t.rw]:[];for(const D of DS)if(!(C.M.fallrohr||[]).some(e=>len(sub(e.p,D))<3||(e.da&&len(sub(e.da,D))<.05)))o.push(['w',`${t.hi.name}: Ablauf ohne Fallrohr in der Nähe (Rechtsklick auf den Ablauf › Fallrohr aussen/innen).`,el&&el.id])}}
 for(const {e,g} of pipes())if(g.via==='frei')o.push(['w','Fallrohr ohne Anschluss oben (keine Rinne / Terrasse in der Nähe).',e.id]);return o});
// Attika eben ein- und ausschalten: Attika (und alles darüber) um Δ höher, Decke über dem Geschoss darunter um Δ dicker, so bleiben UK Decke und lichte Höhe darunter.
// Δ = Decke unter der Terrasse + Terrassenaufbau + Absatz − Bodenaufbau innen − Decke innen (aus den gewählten Aufbauten, kein fester Wert). Rückgängig mit Ctrl+Z.
function attika(el,v,auto){const M=C.M,hi=M.levels.find(l=>l.id===el.lv),li=M.levels.indexOf(hi),lo=M.levels[li-1];if(!hi||!lo)return false;const s=TS(el.lv),was=s.tief===2;
 if(v===2&&!was){const dkT=+lo.db||.28,d=Math.round((dkT+(+s.auf||.3)+(+s.abs||0)-C.FA-dkT)*1e3)/1e3;
  el.tief=2;el.dkT=dkT;el.attD=d;el.fix=1;lo.db=Math.round((dkT+d)*1e3)/1e3;for(let j=li;j<M.levels.length;j++)M.levels[j].z=Math.round((M.levels[j].z+d)*1e4)/1e4;lo.h=Math.round((lo.h+d)*1e4)/1e4;
  if(!auto)C.commit();C.say(`${auto?'Bürostandard Attika: ':''}${hi.name}: Boden eben auf die Terrasse. Decke über ${lo.name} innen ${Math.round(lo.db*100)} cm, unter der Terrasse ${Math.round(dkT*100)} cm, UK gleich hoch; ${hi.name} und darüber ${Math.round(d*100)} cm höher. Ctrl+Z holt zurück.`);return true}
 if(v!==2&&was){const d=+el.attD||0;el.tief=v;el.fix=1;if(d){lo.db=Math.round(((+el.dkT)||(lo.db-d))*1e3)/1e3;for(let j=li;j<M.levels.length;j++)M.levels[j].z=Math.round((M.levels[j].z-d)*1e4)/1e4;lo.h=Math.round((lo.h-d)*1e4)/1e4}delete el.dkT;delete el.attD;
  C.commit();C.say(`${hi.name}: Decke wieder gleich dick${d?`, ${hi.name} ${Math.round(d*100)} cm tiefer`:''}. Ctrl+Z holt zurück.`);return true}
 return false}
// Bürostandard Attika (Christian 24.12.2026): oberstes Geschoss mit Terrasse über Räumen → Hinweis mit «Beheben» statt still die Höhen zu ändern
function attikaFall(A,t){const M=C.M,top=M.levels[M.levels.length-1];if(t.hi!==top||t.s.belag!=='platten')return false;
 /* Attika = oberstes Geschoss ab dem 2. OG unter einem Flachdach (nicht die Terrasse auf der Garage beim Einfamilienhaus) */if(M.levels.indexOf(top)<2||(M.roof&&M.roof.typ&&M.roof.typ!=='flach'))return false;
 return M.rooms.some(r=>r.lv===t.lo.id&&!/loggia|balkon|terrasse/i.test(r.name||'')&&r.poly&&r.poly.some(q=>{const k=A.at(q);return k>=0&&t.deck[k]}))}
C.HOOKS.checks.push(()=>{const A=ana(),o=[];if(!A)return o;const M=C.M;for(const t of A.terr){if(t.s.tief===2||!attikaFall(A,t))continue;const el=(M.terrasse||[]).find(e=>e.lv===t.hi.id);if(!el)continue;
  o.push(['i',`${t.hi.name}: Bürostandard Attika – Decke innen dicker, Boden eben auf die Terrasse, UK Decke gleich hoch («Beheben»).`,el.id])}return o});
// C.hgFix entsteht erst in mod/hintergrund.js (später geladen): darum beim Start anmelden (Fund Nasszellen-Thread 24.12.2026)
C.HOOKS.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Attika eben einrichten'))C.hgFix.push([/Bürostandard Attika/,'Attika eben einrichten',c=>{const el=(C.M.terrasse||[]).find(e=>e.id===c[2]);if(!el)return null;return attika(el,2)?'Attika eben eingerichtet.':null}])});
C.HOOKS.refresh.unshift(()=>{if(frSync())C.refresh()});// vor dem Verlauf (mod/team.js): Terrasse/Fallrohre gehören zum selben Schritt
C.HOOKS.start.push(()=>{setTimeout(()=>{if(frSync())C.refresh()},0)});
// Beheben «Ablauf ohne Fallrohr»: gelöschte Fallrohre dieser Terrasse wieder automatisch setzen (je Ablauf aussen an der Fassade bzw. innen)
C.HOOKS.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Fallrohr setzen'))C.hgFix.push([/Ablauf ohne Fallrohr/,'Fallrohr setzen',c=>{const el=(C.M.terrasse||[]).find(e=>e.id===c[2]);if(!frSetzen(el))return null;return'Fallrohr je Ablauf gesetzt, Leitung vom Einlauf.'}])});
// Terrasse genau (Christian 22.12.2026 «nicht abgezackt»): Fläche = Umriss unten − Umriss oben; Belag = Fläche − Wände unten, Brüstung = Fläche ∩ Wände unten.
// Nur die Teile, die Zellen dieser Terrasse enthalten. Rückgabe Ringe ohne Schlusspunkt (aussen im Gegenuhrzeigersinn, Löcher im Uhrzeigersinn), null ohne polygon-clipping.
// Spitzen ohne Fläche (hin und zurück auf derselben Linie) und doppelte Punkte weg: sie zeichneten einen Zacken in die Loggiakante (911, 24.12.2026)
function ohneSpitze(R){let Q=R.slice(),ch=true;while(ch&&Q.length>3){ch=false;for(let i=0;i<Q.length;i++){const a=Q[(i+Q.length-1)%Q.length],b=Q[i],c=Q[(i+1)%Q.length],u=sub(b,a),v=sub(c,b),lu=len(u),lv=len(v);
  if(lu<1e-4||lv<1e-4||Math.abs(u[0]*v[1]-u[1]*v[0])<1e-6*lu*lv&&dot(u,v)<0){Q.splice(i,1);ch=true;break}}}return Q}
function terrEx(t){const A=ana();if(!PC||!A)return null;if(t._ex!==undefined)return t._ex;
  // mod:tempo nur Aussenwände am Rand sind Brüstung (gleiche Regel wie im Zellraster t.par); Innenwände des Geschosses darunter liegen unter dem Belag
  const amRand=p=>{const b=C.bbox(p);let n=0,m=0;for(const k of t.cells){const x=A.cx(k%A.nx),y=A.cy((k/A.nx)|0);if(x<b[0]||x>b[2]||y<b[1]||y>b[3]||!C.inPoly([x,y],p))continue;n++;if(t.par[k])m++}return m>0&&m>=n*.5};
  try{return t._ex=robust(()=>{const pl=li=>{const ps=A.P[li].filter(o=>o.p&&o.p.length>=3&&Math.abs(C.polyArea(o.p))>1e-6);if(!ps.length)return null;const lg=li===t.li&&A.LOG&&(A.LOG[li]||A.LOG[li+1])?C.M.rooms.filter(r=>(r.lv===C.M.levels[li].id&&A.LOG[li]||C.M.levels[li+1]&&r.lv===C.M.levels[li+1].id&&A.LOG[li+1])&&AUSSENR.test(r.name||'')&&r.poly&&r.poly.length>2).map(r=>r.lv===C.M.levels[li].id&&li>0?{r,lo:true}:{r}).flatMap(o=>{const R=[ringOf(o.r.poly)];if(!o.lo)return[R];
        /* Loggia im Geschoss li: Decke darüber nur über dem gedeckten Teil, nicht über dem Balkon vor der Fassade darunter (Christian 24.12.2026) */
        const pu=A.P[li-1].filter(q=>q.p&&q.p.length>=3&&Math.abs(C.polyArea(q.p))>1e-6).map(q=>[ringOf(q.p)]);if(!pu.length)return[];return PC.intersection(R,PC.union(...pu).map(P=>[P[0]])/* nur Aussenring: Fugen zwischen Wänden und Räumen darunter sind keine Lücke */).map(P=>[P[0]])}):[];/* Loggia: Decke darüber (wie A.LOG) */const lgw=new Set();
      if(lg.length&&A.LOG[li]){const lvId=C.M.levels[li].id,lr=C.M.rooms.filter(r=>r.lv===lvId&&AUSSENR.test(r.name||'')&&r.poly&&r.poly.length>2);for(const w of C.M.walls){if(w.lv!==lvId||w.ab)continue;const I=C.infC.get(w.id);if(!I)continue;
        /* Wände um die Loggia tragen die Decke darüber: kein Terrassenrand */
        const nah=m=>{const x=(m[0]-I.a[0])*I.u[0]+(m[1]-I.a[1])*I.u[1],y=(m[0]-I.a[0])*I.n[0]+(m[1]-I.a[1])*I.n[1];return x>-.05&&x<I.L+.05&&Math.abs(y)<I.T/2+.06};
        if(lr.some(r=>r.poly.some((q,i)=>{const b=r.poly[(i+1)%r.poly.length];for(let k=0;k<=4;k++)if(nah([q[0]+(b[0]-q[0])*k/4,q[1]+(b[1]-q[1])*k/4]))return true;return false})))lgw.add(w.id)}}
      return{out:PC.union(...ps.map(o=>[ringOf(o.p)]),...lg).map(P=>[P[0]]),wl:li===t.li?ps.filter(o=>o.t===2&&!(o.w&&lgw.has(o.w.id))&&amRand(o.p)).map(o=>[ringOf(o.p)]):[],aw:ps.filter(o=>o.t===2).map(o=>[ringOf(o.p)])}};
  const L=pl(t.li),U=pl(t.li+1);if(!L||!U)return null;let set=PC.difference(L.out,U.out);
  // Mauerkrone zwischen der Fassade darüber und der Aussenkante (bis 32 cm, gleiche Regel wie im Zellraster) ist keine Terrasse, auch wenn sie an
  // einer hängt: Stück zwischen den zwei gleichlaufenden Kanten weg, sonst läuft ein Dachrand der Fassade entlang (Test 132)
  const kan=mp=>mp.flatMap(P=>P.flatMap(R=>R.slice(0,-1).map((a,i)=>{const b=R[i+1],l=len(sub(b,a));return{a,b,l,u:mul(sub(b,a),1/(l||1))}}))).filter(e=>e.l>.05),UK=kan(U.out),kr=[];
  for(const e of kan(L.out))for(const f of UK){if(dot(e.u,f.u)<.998)continue;const n=[-f.u[1],f.u[0]],h=q=>dot(sub(q,f.a),n),x=q=>dot(sub(q,f.a),f.u),xa=x(e.a),xb=x(e.b),lo=Math.max(0,xa),hi=Math.min(f.l,xb);if(hi-lo<.05)continue;
   const hy=v=>h(e.a)+(h(e.b)-h(e.a))*(v-xa)/(xb-xa),p=(v,y)=>add(add(f.a,mul(f.u,v)),mul(n,y)),y0=hy(lo),y1=hy(hi);if(Math.min(Math.abs(y0),Math.abs(y1))<1e-4||y0*y1<0||Math.max(Math.abs(y0),Math.abs(y1))>.32)continue;kr.push([ringOf([p(lo,0),p(hi,0),p(hi,y1),p(lo,y0)])])}
  if(kr.length&&set.length)set=PC.difference(set,...kr);
  const cc=t.cells.map(k=>[A.cx(k%A.nx),A.cy((k/A.nx)|0)]),inR=(q,R)=>C.inPoly(q,R.slice(0,-1));set=set.filter(P=>cc.some(q=>inR(q,P[0])&&!P.slice(1).some(h=>inR(q,h))));if(!set.length)return null;
  const W=L.wl.length?PC.union(...L.wl):[],roh=W.length?PC.difference(set,W):set,par=W.length?PC.intersection(set,W):[];
  // Stücke, die nur aus Aussenwand bestehen (schmaler Keil vor der Fassade darüber), sind Mauerkrone und keine Terrassenfläche
  const flP=P=>P.reduce((s,R,i)=>s+(i?-1:1)*Math.abs(C.polyArea(R.slice(0,-1))),0),nurWand=P=>L.aw.length>0&&PC.difference([P],...L.aw).reduce((s,Q)=>s+flP(Q),0)<.01;
  const deck=roh.filter(P=>{if(!nurWand(P))return true;par.push(P);return false});
  // Brüstung über der offenen Seite einer Loggia (dort steht unten keine Wand): Fassade, Schnitt und 3D nehmen dieselbe Brüstung wie der
  // Grundriss (mod/tuer5 bruGeo), damit alle Ansichten dasselbe zeigen (Christian 23.12.2026)
  let deckE=deck,parE=par;if(t.s&&t.s.rand==='bruestung'&&A.LOG&&(A.LOG[t.li]||A.LOG[t.li+1])&&C.tuer5&&C.tuer5.bruGeo){const g=C.tuer5.bruGeo(t);if(g&&g.koerper&&g.koerper.length){
   const O=g.koerper;if(O.reduce((s2,P)=>s2+flP(P),0)>.02){parE=O;deckE=PC.difference(set,O)}}}
  // Balkon mit Geländer statt Brüstung: der alte Rand in der Fassadenflucht fällt auch hier weg, der Boden läuft bis ans Haus durch
  else if(t.s&&par.length&&A.LOG&&A.LOG[t.li+1]&&C.tuer5&&C.tuer5.bruGeo){const g=C.tuer5.bruGeo(t);if(g&&g.raus&&g.raus.length){parE=PC.difference(par,...g.raus);deckE=parE.length?PC.difference(set,parE):set}}/* ganze Brüstung, auch seitlich ausserhalb des Belags (Balkon) */
  const cl=(mp,sp)=>mp.flatMap(P=>P.map((R,i)=>{const q=sp?ohneSpitze(R.slice(0,-1)):R.slice(0,-1);return(C.polyArea(q)>0)===(i===0)?q:q.reverse()})).filter(R=>R.length>=3&&Math.abs(C.polyArea(R))>.05);/* mod:tempo auch die Löcher */return{set:cl(set),deck:cl(deckE,1),par:cl(parE),up:cl(U.out)}})}catch(e){console.warn('huelle terrEx',e);return t._ex=null}}
// Decke über einem Raum: bei einer Loggia nur über dem gedeckten Teil, d. h. über dem Umriss des Geschosses darunter; der Balkon vor der
// Fassade hat kein Dach (Christian 24.12.2026: «hat es … den Boden vom Attika-Geschoss rausgezogen»). Für Schnitt, 3D und Deckenfelder.
function gedeckt(r){const M=C.M;if(!r||!r.poly||r.poly.length<3||!AUSSENR.test(r.name||''))return r&&r.poly?[r.poly]:[];const li=M.levels.findIndex(l=>l.id===r.lv);if(li<=0||!PC)return[r.poly];
 const A=ana();if(!A||!A.P[li-1])return[r.poly];try{return robust(()=>{const pu=A.P[li-1].filter(q=>q.p&&q.p.length>=3&&Math.abs(C.polyArea(q.p))>1e-6).map(q=>[ringOf(q.p)]);if(!pu.length)return[];
  return PC.intersection([ringOf(r.poly)],PC.union(...pu).map(P=>[P[0]])).map(P=>P[0].slice(0,-1)).filter(R=>R.length>=3&&Math.abs(C.polyArea(R))>.01)})}catch(e){return[r.poly]}}
// Meldung (Christian 25.12.2026 22:00: «MDG … melden, dass DW vor Fenster ist»): jedes Fallrohr, auch das automatische und die Lage nach dem Verzug; Beheben = in die nächste Gebäudeecke
C.HOOKS.checks.push(()=>{const o=[];try{const A=ana();if(!A||!C.M.store||!C.M.store.fallrohr)return o;for(const e of C.M.store.fallrohr){if(e.innen)continue;const t=A.terr.find(t=>e.key&&e.key.startsWith('T|'+t.lo.id+'|'+t.ci));const zT=t?t.ok:99,g=pipeGeo(e),x=vorOeff(e.p,zT)||(g&&g.weg?vorOeff(g.weg.p2,g.weg.zK):null);
  if(x)o.push(['w',`Fallrohr (DW) steht vor ${x.kind==='fenster'?'einem Fenster':'einer Tür'} (${x.id}) – in die Gebäudeecke oder neben die Öffnung stellen.`,e.id,'Dachwasser']);
  if(g&&g.frei)o.push(['w',`Fallrohr (DW) hängt frei unter der auskragenden Platte – kein Pfosten und keine Fassade in der Nähe. Pfosten setzen oder Fallrohr an die Fassade schieben.`,e.id,'Dachwasser'])}}catch(err){console.warn('fallrohr vor',err)}return o});
// Fallrohr an einen Punkt im Grundriss setzen (auch für mod/bearbeiten: Ziehen in der Fassade): an die nächste Fassade, 5 cm davor; Fang an der Gebäudeecke (30 cm), nicht vor eine Öffnung.
// vorschau: nur zeichnen (kein Verlauf). Rückgabe [x,y] oder null.
function rohrLage(A,p,zT){const f=facadeNear(A,p,1.5);if(!f)return null;const ed=f.e,u=sub(ed.b,ed.a),L=len(u);if(L<1e-6)return null;const v=mul(u,1/L);let s0=dot(sub(f.q,ed.a),v);
 if(s0<.3)s0=Math.min(.15,L/2);else if(s0>L-.3)s0=Math.max(L-.15,L/2);/* Fang an der Ecke */let q=add(add(ed.a,mul(v,s0)),mul(f.n,FRA));
 if(vorOeff(q,zT)){let b=null,bd=1e9;for(let s=.15;s<=L-.15+1e-9;s+=.05){const c=add(add(ed.a,mul(v,s)),mul(f.n,FRA));if(vorOeff(c,zT))continue;const d=Math.abs(s-s0);if(d<bd){bd=d;b=c}}if(b)q=b}
 return[r4(q[0]),r4(q[1])]}
function zTOf(A,e){const t=A.terr.find(t=>e.key&&e.key.startsWith('T|'+t.lo.id+'|'+t.ci));return t?t.ok:99}
function rohrZu(el,p,vorschau){if(typeof el==='string')el=C.findAny(el);const A=ana();if(!el||!A||!p)return null;const q=rohrLage(A,p,zTOf(A,el));if(!q)return null;el.p=q;el.auto=0;
 if(vorschau){C.renderPlan();return q}C.commit();return q}
function inEcke(el){const A=ana();if(!el||!A)return null;const f=facadeNear(A,el.p,1);if(!f)return null;const ed=f.e,u=sub(ed.b,ed.a),L=len(u),v=mul(u,1/L),zT=zTOf(A,el),s=dot(sub(f.q,ed.a),v);
 const cand=[s<L/2?.15:L-.15,s<L/2?L-.15:.15].map(t=>add(add(ed.a,mul(v,t)),mul(f.n,FRA))).filter(q=>!vorOeff(q,zT));if(!cand.length)return null;el.p=[r4(cand[0][0]),r4(cand[0][1])];el.auto=0;return el.p}
C.HOOKS.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='In die Gebäudeecke'))C.hgFix.push([/Fallrohr \(DW\) steht vor/,'In die Gebäudeecke',c=>{const el=C.findAny(c[2]);if(!inEcke(el))return null;C.commit();return'Fallrohr in die Gebäudeecke gestellt.'}])});
C.huelle={...uebApi,prismH,schichten:layersOf/* mod:gelplan */,gedeckt,terrLoch:myHoles/* mod:detailplan Terrassen sind im Deckenplan kein Loch */,mitLoch,attika,deckIv:(t,U,Dp)=>{const g=C.gelP?C.gelP(t):null;return(g&&g.deck.length?mitLoch(g.deck):t.deckR.map(r=>[rectPts(r)])).flatMap(P=>ivMit(P,U,Dp))},terrEx,minus:(P,Hs)=>{try{return robust(()=>PC.difference([ringOf(P)],...Hs.map(h=>[ringOf(h)]))).map(F=>F.map(R=>R.slice(0,-1)))}catch(e){return[[P]]}}/* mod:tempo Fläche minus Löcher */,slabEx:li=>{const A=ana();return A?exakt(A,li,holesFor(C.M.levels[li].id)):null},ana,pipes,pipeGeo,terr:terrOf,sync:frSync,gutters,rohrZu};

// Brüstung für sich anwählen (Christian 25.12.2026: «wenn ich auf die Brüstung selber klicken will, dann passiert nichts … Klick in die Fläche wählt die Brüstung an»):
// Klick auf die Brüstung → Terrasse mit Teil «bru» (Höhe, Material, Darstellung), Klick in die Fläche → nur die Terrasse.
C.selTeil=null;
document.addEventListener('pointerdown',e=>{if(e.button!==0||!C.svg||!C.svg.contains(e.target))return;const nt=e.target.closest&&e.target.closest('[data-terrbru]')?'bru':null;if(nt!==C.selTeil){C.selTeil=nt;setTimeout(()=>{if(C.sel&&/^GT/.test(C.sel))C.refresh()},0)}},true);
