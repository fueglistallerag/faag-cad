// mod:formen3 – Badapparate und Möbel im 3D als echte Formen (Christian 25.12.2026: «möblieren … ein bisschen moderner … als dass die
// Holzstühle und Holztisch, Holzbeine», WC und Waschtisch «nicht auch wie viereckige Klötze»).
//  · Eine Tabelle FORM: Symbol → f(N,w,d,e). N baut Netze in lokalen Koordinaten (x nach rechts, y von der Wand weg, z ab OK fertig Boden).
//    Das Netz wird je Grösse einmal gerechnet und danach nur noch gestellt und gedreht (Tempo).
//  · Bad: Lage, Höhen und Ausstattung kommen aus mod/nassaus.js (C.ausst.mass, teile, wand), dieselben Zahlen wie in den Wandansichten.
//    Was dort nicht steht (Armatur, Unterbau, Betätigungsplatte …), erscheint auch im 3D nicht.
//  · Aussenmasse und Grundriss bleiben gleich. S.b3 bzw. AU[..].ko bleiben für die Wandansichten bestehen, im 3D gilt FORM.
//  · Farbe: e.mfa={P:…,B:…} (P Platte/Front, B Bezug), Rechtsklick auf das Möbel oder rechts in den Eigenschaften.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB,THREE=C.THREE,SYM=Z.SYM,AU=C.aussen.AU,PI=Math.PI,mn=Math.min,mx=Math.max;
H.ctx=H.ctx||[];H.propsAdd=H.propsAdd||[];

/* ================= Material: [Farbe, Rauheit, Metall, Deckkraft] ================= */
const PLATTE={eiche:['Eiche hell',0xcfb48e,.6],nuss:['Nussbaum',0x76543d,.55],schwarz:['Schwarz matt',0x2d2e30,.6],weiss:['Weiss matt',0xf0efeb,.6],stein:['Stein hell',0xcdc8bf,.45],graphit:['Stein dunkel',0x55585b,.45]};
const BEZUG={grau:['Grau',0x9a9c9b,.95],beige:['Beige',0xcfc4b3,.95],anthrazit:['Anthrazit',0x4a4d50,.95],salbei:['Salbeigrün',0x8b9a86,.95],blau:['Rauchblau',0x5f7385,.95],rost:['Rostrot',0xa65f43,.95],weiss:['Weiss',0xeeece6,.95]};
const FEST={metall:[0x27292b,.5,.25],chrom:[0xc6cbd0,.25,.45],keramik:[0xfbfbfa,.18],matt:[0xf2f1ed,.6],fuge:[0x6d6b67,.9],spiegel:[0xc3d3da,.08,.35],glas:[0xcfe3ea,.08,0,.28],wand:[0xfafafa,.6],lein:[0xf3f0ea,.95],schirm:[0x17181a,.35],taste:[0xdfe1e2,.3]};
const stoff=k=>{const [a,b]=k.split(':');return b?(a==='P'?PLATTE:BEZUG)[b].slice(1):FEST[a]};
const MAT=new Map();
function mat(k){let m=MAT.get(k);if(!m){const [c,r,me=0,o]=stoff(k);m=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:me,side:THREE.DoubleSide,...(o?{transparent:true,opacity:o,depthWrite:false}:{})});MAT.set(k,m)}return m}

/* ================= Netze ================= */
const vs=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],kz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],ei=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const lin=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// Umrisse in der Ebene [x,y]
const rechteck=(x0,y0,x1,y1,r=0,n=3)=>{r=mn(r,(x1-x0)/2,(y1-y0)/2);if(r<1e-5)return[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];const o=[];for(const [cx,cy,a] of [[x1-r,y0+r,-90],[x1-r,y1-r,0],[x0+r,y1-r,90],[x0+r,y0+r,180]])for(let i=0;i<=n;i++){const t=(a+90*i/n)*PI/180;o.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}return o};
const kreis=(x,y,r,n=20,ry=r)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*PI/n),y+ry*Math.sin(i*2*PI/n)]);
// D-Form: hinten gerade, vorne halbe Ellipse (Tiefe ry); b halbe Breite
const dform=(cx,y0,y1,b,ry,n=16)=>{const yk=mx(y0+.006,y1-ry),o=[[cx-b,y0],[cx-b,y0+.004]];for(let i=0;i<=n;i++){const t=PI-PI*i/n;o.push([cx+b*Math.cos(t),yk+(y1-yk)*Math.sin(t)])}o.push([cx+b,y0+.004],[cx+b,y0]);return o.reverse()};
// sg = −1, solange mit() spiegelt: dann drehen die Dreiecke um, damit die Vorderseite aussen bleibt (die Umgebungsverdeckung zeichnet nur Vorderseiten)
function netz(){const by=new Map();let T=p=>p,sg=1;const B=k=>by.get(k)||by.set(k,{p:[],n:[]}).get(k);
 const tri=(k,a,b,c,na,nb,nc)=>{const q=B(k);if(!na)na=nb=nc=ei(kz(vs(b,a),vs(c,a)));if(sg<0)[b,c,na,nb,nc]=[c,b,...[na,nc,nb].map(n=>n.map(v=>-v))];q.p.push(...a,...b,...c);q.n.push(...na,...nb,...nc)};
 // Gitter R[i][j]; zu = Ring geschlossen; Normalen weich, nach Fläche gewichtet; n0/n1 = Normale der Deckel (weiche Kante)
 function gitter(k,R,zu,n0,n1){R=R.map(r=>r.map(T));const I=R.length,J=R[0].length,S=R.map(r=>r.map(()=>[0,0,0])),F=[];
  for(let i=0;i<I-1;i++)for(let j=0;j<(zu?J:J-1);j++){const q=(j+1)%J,V=[[i,j],[i,q],[i+1,q],[i+1,j]];for(const D of [[0,1,2],[0,2,3]]){const U=D.map(x=>V[x]),[a,b,c]=U.map(([x,y])=>R[x][y]),m=kz(vs(b,a),vs(c,a));if(Math.hypot(...m)<1e-12)continue;for(const [x,y] of U)for(let h=0;h<3;h++)S[x][y][h]+=m[h];F.push(U)}}
  if(n0)S[0].forEach(s=>n0.forEach((v,h)=>s[h]+=v));if(n1)S[I-1].forEach(s=>n1.forEach((v,h)=>s[h]+=v));
  for(const U of F)tri(k,...U.map(([x,y])=>R[x][y]),...U.map(([x,y])=>ei(S[x][y])))}
 // ebene Fläche aus Umriss und Löchern auf Höhe z (auf = Blick von oben)
 function flaeche(k,P,z,auf,L=[]){const V=a=>a.map(p=>new THREE.Vector2(p[0],p[1])),A=[P,...L].flat(),t=THREE.ShapeUtils.triangulateShape(V(P),L.map(V));for(const f of t){let [a,b,c]=f.map(i=>A[i]);const s=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if((s>0)!==!!auf)[b,c]=[c,b];tri(k,...[a,b,c].map(p=>T([p[0],p[1],z])))}}
 const ring=(P,z)=>P.map(p=>[p[0],p[1],z]);
 // Körper aus Umrissen übereinander: S=[[Umriss,z],…] von unten nach oben
 function stapel(k,S,{oben=1,unten=1,innen=0}={}){gitter(k,S.map(([P,z])=>ring(innen?P.slice().reverse():P,z)),1);if(unten)flaeche(k,S[0][0],S[0][1],0);if(oben)flaeche(k,S[S.length-1][0],S[S.length-1][1],1)}
 // Quader mit gerundeten Kanten r, Ecken im Grundriss e; n Stufen der Rundung
 function kissen(k,x0,y0,z0,x1,y1,z1,r=.01,e=r,n=2){r=mn(r,(z1-z0)/2,(x1-x0)/2.01,(y1-y0)/2.01);const S=[],U=q=>rechteck(x0+q,y0+q,x1-q,y1-q,mx(.0008,e-q),3);for(let i=0;i<=n;i++){const t=PI/2*i/n;S.push([U(r*(1-Math.sin(t))),z0+r*(1-Math.cos(t))])}for(let i=n;i>=0;i--){const t=PI/2*i/n;S.push([U(r*(1-Math.sin(t))),z1-r*(1-Math.cos(t))])}
  if(r<.012)return stapel(k,S);const f=(x1-x0)*(y1-y0)*.02;gitter(k,S.map(([P,z])=>ring(P,z)),1,dreh(-f),dreh(f));flaeche(k,S[0][0],z0,0);flaeche(k,S[S.length-1][0],z1,1)}
 const dreh=v=>{const a=T([0,0,0]);return vs(T([0,0,.01]),a).map(q=>q*100*v*sg)};
 const quader=(k,x0,y0,z0,x1,y1,z1)=>{for(const [P,n] of [[[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]],[[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]],[[[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]]],[[[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]]],[[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]],[[[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]]]]){const Q=P.map(T);tri(k,Q[0],Q[1],Q[2]);tri(k,Q[0],Q[2],Q[3])}};
 // Rohr entlang der Punkte P (Radius r oder [r0,r1]), Querschnitt rund (n) oder Rechteck [b,h]
 function rohr(k,P,r,n=8){const N=P.length,ra=i=>Array.isArray(r)?r[0]+(r[1]-r[0])*i/(N-1):r;let u=null;const R=P.map((p,i)=>{const t=ei(vs(P[mn(N-1,i+1)],P[mx(0,i-1)]));let a=u||(Math.abs(t[2])>.9?[1,0,0]:[0,0,1]);const g=a[0]*t[0]+a[1]*t[1]+a[2]*t[2];a=ei(a.map((v,h)=>v-g*t[h]));u=a;const b=kz(t,a);return Array.from({length:n},(_,j)=>{const w=j*2*PI/n,c=Math.cos(w)*ra(i),s=Math.sin(w)*ra(i);return p.map((v,h)=>v+a[h]*c+b[h]*s)})});
  gitter(k,R,1);for(const [Q,m] of [[R[0].slice().reverse(),P[0]],[R[N-1],P[N-1]]])for(let j=0;j<n;j++)tri(k,T(m),T(Q[j]),T(Q[(j+1)%n]))}
 // Flachstab von a nach b: Breite bx (quer in x bzw. y), Stärke by
 function stab(k,a,b,bx,by){const D=[[-1,-1],[1,-1],[1,1],[-1,1]],R=[a,b].map(p=>D.map(([i,j])=>[p[0]+i*bx/2,p[1]+j*by/2,p[2]]));for(let j=0;j<4;j++){const q=(j+1)%4,V=[R[0][j],R[0][q],R[1][q],R[1][j]].map(T);tri(k,V[0],V[1],V[2]);tri(k,V[0],V[2],V[3])}for(const Q of [R[0].slice().reverse(),R[1]]){const V=Q.map(T);tri(k,V[0],V[1],V[2]);tri(k,V[0],V[2],V[3])}}
 const scheibe=(k,x,y,z0,z1,r,n=20)=>stapel(k,[[kreis(x,y,r,n),z0],[kreis(x,y,r,n),z1]]);
 const mit=(f,g)=>{const a=T,s=sg;T=p=>a(f(p));const o=T([.3,.3,.3]),[u,v,w]=[[.31,.3,.3],[.3,.31,.3],[.3,.3,.31]].map(q=>vs(T(q),o)),n=kz(u,v);sg=n[0]*w[0]+n[1]*w[1]+n[2]*w[2]<0?-1:1;try{g()}finally{T=a;sg=s}};
 return{by,tri,gitter,flaeche,stapel,kissen,quader,rohr,stab,scheibe,mit,ring}}

/* ================= Bad ================= */
const bez=(a,b,c,d,t)=>{const s=1-t;return[0,1].map(j=>s*s*s*a[j]+3*s*s*t*b[j]+3*s*t*t*c[j]+t*t*t*d[j])};
// WC: Umrisse wie in der Wandansicht (Breite von vorn, Tiefe von der Seite), Sitz und Deckel geschlossen
function wc(N,w,d,e){const c=w/2,o=C.ausst.mass(e).ok,WC=C.wcForm,u=o-WC.h,W=C.ausst.wand(e),sk=e.s==='wcsk',b=sk?.18:d>=.62?mn(.15,d-.47):0,y0=W&&!sk?mn(b,W.y):b,bw=mn(.37,w-.04)/2,L=d-b,n=9,S=[];
 for(let i=n;i>=0;i--){const t=i/n,x=bez(...WC.vorn.map(([q,z])=>[bw*q,o-z]),t),y=bez(...WC.seite.map(([q,z])=>[b+L*q,o-z]),t);S.push([dform(c,y0,y[0],x[0],mn((y[0]-y0)*.62,.05+x[0]*1.1)),x[1]])}
 N.stapel('keramik',S);const sitz=(z0,z1,q)=>{const D=(i,z)=>[dform(c,b+L*.16+i,d-q-i,bw-q-i,mn(.24,L*.48)-i),z],r=.006;N.stapel('keramik',[D(r,z0),D(0,z0+r),D(0,z1-r),D(r*.4,z1-r*.3),D(r*1.6,z1)])};
 sitz(o+.002,o+.024,.002);sitz(o+.028,o+.05,0);N.kissen('keramik',c-bw*.72,b+.004,o,c+bw*.72,b+L*.16+.01,o+.048,.008);
 if(sk){N.stapel('keramik',[[rechteck(c-bw*.5,b,c+bw*.5,b+L*.62,.06),0],[rechteck(c-bw*.5,b,c+bw*.5,b+L*.62,.06),u+.02]]);N.kissen('keramik',c-.2,.002,o,c+.2,b,o+.42,.012,.03);N.mit(p=>[p[0],b+p[2],o+.39+p[1]],()=>N.scheibe('taste',c,0,0,.004,.02))}
 else if(b>.01&&!C.vorwandstd.vorwandVon(e))N.quader('wand',0,0,0,w,b,1.12)}// noch keine Vorwand gezeichnet: Verkleidung des Spülkastens wie im Grundriss
// Waschtisch: Platte mit eingelassenem Becken, Lage und Grösse der Becken wie im Grundriss
function waschtisch(N,w,d,e){const M=C.ausst.mass(e),z1=M.ok,z0=z1-M.h,n=e.s==='lavabo2'?2:1,bw=w/n,A=i=>rechteck(i,i,w-i,d-i,.015),r=.005,LO=[];
 N.stapel('keramik',[[A(r),z0],[A(0),z0+r],[A(0),z1-r],[A(r*.3),z1-r*.3],[A(r),z1]],{oben:0});
 for(let i=0;i<n;i++){const cx=bw*(i+.5),m=mn(.06,bw*.11),y0=mn(.11,d*.25),y1=d-mn(.045,d*.1),bb=bw-2*m,k=mn(.08,bb*.22,(y1-y0)*.4),t=M.h-.018,U=q=>rechteck(bw*i+m+q,y0+q,bw*i+m+bb-q,y1-q,mx(.02,k-q*.5),5);
  LO.push(U(0));N.stapel('keramik',[[U(t*.55),z1-t],[U(t*.28),z1-t*.86],[U(t*.12),z1-t*.5],[U(.004),z1-.006],[U(0),z1]],{oben:0,unten:0,innen:1});N.flaeche('keramik',U(t*.55),z1-t,1);N.scheibe('chrom',cx,y0+(y1-y0)*.58,z1-t,z1-t+.004,.024)}
 N.flaeche('keramik',A(r),z1,1,LO);
 if(e.s==='lavabom'&&!(e.ausst||[]).some(t=>t.k==='unter'))unterbau(N,.02,w-.02,d-.025,.4,z0)}
function unterbau(N,a,b,d,z,o){const m=(z+o)/2,s=.02,q=b-a>=.9?[[a,(a+b)/2-.002],[(a+b)/2+.002,b]]:[[a,b]];N.quader('fuge',a+.004,0,z+.004,b-.004,d-s,o);N.quader('matt',a,0,z,a+.016,d-s,o);N.quader('matt',b-.016,0,z,b,d-s,o);N.quader('matt',a,0,z,b,d-s,z+.016);for(const [x,y] of q){N.kissen('matt',x,d-s,z,y,d,m-.01,.002);N.kissen('matt',x,d-s,m+.01,y,d,o-.004,.002)}}
function spiegelschrank(N,a,b,y,d,z,o){const w=b-a,n=w<.5?1:w<=1.35?2:3;N.quader('matt',a,y,z,b,y+d-.018,o);N.quader('matt',a,y+d-.018,o-.04,b,y+d,o);for(let i=0;i<n;i++)N.quader('spiegel',a+w*i/n+(i?.0015:0),y+d-.016,z,a+w*(i+1)/n-(i<n-1?.0015:0),y+d,o-.042)}
// Halter: zwei Wandscheiben, Bügel und Stange; X: lokale Lage an der Wand
function stange(N,t){const h=t.w/2,z=t.z+t.h/2,y=t.d-.01,r=t.hk?.005:t.h/2,a=t.r*PI/180,c=Math.cos(a),s=Math.sin(a);N.mit(p=>[t.x+p[0]*c-p[1]*s,t.y+p[0]*s+p[1]*c,p[2]],()=>{if(t.hk){N.quader('chrom',-h,0,t.z,h,.008,t.z+t.h);N.rohr('chrom',[[0,.006,z],[0,t.d-.006,z]],r,10);N.rohr('chrom',[[0,t.d-.006,z],[0,t.d,z]],.009,14);return}for(const x of [-h+.03,h-.03]){N.rohr('chrom',[[x,0,z],[x,.012,z]],.025,14);N.rohr('chrom',[[x,.01,z],[x,y,z]],.007)}N.rohr('chrom',[[-h,y,z],[h,y,z]],r,10)})}
const kurve=(a,b,c,d,n=8)=>Array.from({length:n+1},(_,i)=>{const t=i/n,s=1-t;return a.map((v,j)=>s*s*s*v+3*s*s*t*b[j]+3*s*t*t*c[j]+t*t*t*d[j])});
function thermostat(N,c,y,z,w){N.rohr('chrom',[[c-w/2,y,z],[c+w/2,y,z]],.02,12);for(const s of [-1,1]){N.rohr('chrom',[[c+s*w*.5,y,z],[c+s*(w*.5-.032),y,z]],.0225,12);N.rohr('chrom',[[c+s*w*.26,y-.06,z],[c+s*w*.26,y-.045,z]],.034,16);N.rohr('chrom',[[c+s*w*.26,y-.05,z],[c+s*w*.26,y,z]],.014)}}
function ausstattung(N,w,d,e){if(!e.ausst)return;const W=C.ausst.wand(e),y=W?W.y:0,a=C.ausst.art(e);
 for(const t of C.ausst.teile(e)){const P=pr(e,t.k);if(P)continue;if(t.k==='hand'||t.k==='stange'){stange(N,t);continue}
  if(t.r!=null){const q=t.r*PI/180,c=Math.cos(q),s=Math.sin(q);N.mit(p=>[t.x+p[0]*c-p[1]*s,t.y+p[0]*s+p[1]*c,p[2]],()=>teil(N,{...t,x:-w/2},w,e,a,0));continue}/* an einer anderen Wand */
  teil(N,t,w,e,a,y)}}
function teil(N,t,w,e,a,y){
  const c=w/2+t.x,x0=c-t.w/2,x1=c+t.w/2,z=t.z,o=z+t.h;
  if(t.k==='druck'){N.mit(p=>[p[0],y+p[2],z+p[1]],()=>{N.kissen('taste',x0,0,0,x1,t.h,t.d*.75,.003,.006);N.scheibe('taste',c,t.h/2,t.d*.75,t.d,mn(t.w,t.h)*.31,28)})}
  else if(t.k==='papier'){N.quader('chrom',c-.02,y,o-.03,c+.02,y+t.d*.4,o);N.gitter('chrom',[[x0,y+t.d*.4,o],[x0,y+t.d*.75,o-.01],[x0,y+t.d,z]].map(p=>[p,[x1,p[1],p[2]]]));N.rohr('chrom',[[x0,y+t.d*.4,z+.012],[x1,y+t.d*.4,z+.012]],.005);N.rohr('chrom',[[x0+.004,y+t.d*.4,z+.012],[x0+.004,y+t.d*.4,o]],.004)}
  else if(t.k==='buerste'){const m=z+t.h*.62,cy=y+t.d*.57,r=mn(t.w/2-.005,t.d*.43),K=q=>kreis(c,cy,q,20);N.quader('chrom',c-.02,y,z+.03,c+.02,y+.015,m-.03);N.quader('chrom',c-.008,y+.01,m-.06,c+.008,cy,m-.045);N.stapel('keramik',[[K(r-.004),z],[K(r),z+.004],[K(r),m-.004],[K(r-.004),m]]);N.rohr('chrom',[[c,cy,m],[c,cy,o-.02]],.006,10);N.scheibe('chrom',c,cy,o-.02,o,.013,16)}
  else if(t.k==='unter')unterbau(N,x0,x1,t.d,z,o);
  else if(t.k==='spiegel')spiegelschrank(N,x0,x1,y-(C.nische?C.nische.ein(e,t):0),t.d,z,o);
  else if(a==='lv'){const n=e.s==='lavabo2'?2:1,h=t.h;for(let i=0;i<n;i++){const x=w*(i+.5)/n+t.x;N.rohr('chrom',[[x,.055,z],[x,.055,z+h*.8]],.019,16);N.rohr('chrom',[[x,.055,z+h*.82],[x,.055,z+h]],.019,16);N.rohr('chrom',[[x,.055,z+h*.5],[x,t.d-.035,z+h*.42],[x,t.d-.012,z+h*.38],[x,t.d-.01,z+h*.24]],.0105,10);N.stab('chrom',[x,.09,z+h*.86],[x,.105,z+h*.92],.012,.07)}}
  else if(a==='wa'){thermostat(N,c,y+.06,z,t.w);N.rohr('chrom',[[c,y+.06,z],[c,y+t.d-.03,z-.02],[c,y+t.d-.01,z-.03],[c,y+t.d-.01,z-.055]],.013,10)}
  else{const k=o-.05,hb=z+(k-z)*.62,m=y+.06,ya=y+t.d-.12,xs=c+.035;thermostat(N,c,m,z,t.w);N.rohr('chrom',[[c,m,z],[c,m,k-.01],[c,m+.012,k+.016],[c,m+.04,k+.026],[c,ya-.02,k+.026],[c,ya,k+.02],[c,ya,k]],.0115,10);N.scheibe('chrom',c,ya,k-.014,k,.12,32);N.rohr('chrom',[[c,y,k-.1],[c,m,k-.1]],.01);
   N.rohr('chrom',[[c,m,hb-.05],[c,m,hb]],.02,12);N.rohr('chrom',[[c,m,hb-.02],[xs,m+.012,hb-.02]],.01);N.rohr('chrom',[[xs,m+.01,hb-.03],[xs,m+.045,hb+.08],[xs,m+.09,hb+.14]],[.01,.013],10);N.rohr('chrom',[[xs,m+.085,hb+.155],[xs,m+.105,hb+.135]],.052,20);
   N.rohr('chrom',[[c,m,z-.02],[c,m,z-.2],...kurve([c,m,z-.22],[c,m,z-.42],[c+.21,m+.02,z-.42],[c+.21,m+.02,z-.24]),...kurve([c+.21,m+.02,z-.24],[c+.2,m,z+.12],[xs,m+.005,z+.3],[xs,m+.01,hb-.03]).slice(1)],.007,6)}}
const pr=(e,k)=>{const S=C.sanitas,R={arm:/^(showerpipe|armatur)$/,spiegel:/^spiegel$/,unter:/^moebel$/}[k];if(!S||!R)return null;for(const i of e.app||[]){const P=S.prod(i);if(P&&P.cad&&R.test(P.typ))return P}return null};
// Rinne: Lage aus C.ausst.rinne (mod/nassaus.js): {v,x0,x1,y0,y1}, null = Duschtasse ohne Rinne
const rinne=(e,w,d)=>C.ausst.rinne?C.ausst.rinne(e,w,d):{v:'wand',x0:.08,x1:mx(.28,w-.08),y0:.03,y1:.085};
function dusche(N,w,d,e){const R=rinne(e,w,d);N.quader('keramik',0,0,0,w,d,.018);if(!e.ein)N.quader('glas',w-.01,0,.018,w,d,2);if(!R)return;const {x0,x1,y0,y1}=R,q=x1-x0<y1-y0,m=(x0+x1)/2,n=(y0+y1)/2;N.quader('chrom',x0,y0,.018,x1,y1,.023);
 if(R.v==='punkt')N.kissen('fuge',x0+.012,y0+.012,.02,x1-.012,y1-.012,.0245,.001);else if(q)N.quader('fuge',m-.0025,y0+.02,.023,m+.0025,y1-.02,.0245);else N.quader('fuge',x0+.02,n-.0025,.023,x1-.02,n+.0025,.0245)}
function wanne(N,w,d){const h=.58,A=i=>rechteck(i,i,w-i,d-i,.02),r=.008,m=mn(.05,d*.07),hh=d-2*m,ra=mn(.07,hh*.25),rb=mn(hh*.45,.3);
 const U=(q,l)=>{const o=[],x0=m+q,x1=w-m-q-l,y0=m+q,y1=d-m-q,a=mx(.03,ra-q*.4),b=mx(.05,mn(rb,(y1-y0)*.45));for(const [cx,cy,R,g] of [[x1-b,y0+b,b,-90],[x1-b,y1-b,b,0],[x0+a,y1-a,a,90],[x0+a,y0+a,a,180]])for(let i=0;i<=7;i++){const t=(g+90*i/7)*PI/180;o.push([cx+R*Math.cos(t),cy+R*Math.sin(t)])}return o};
 N.stapel('keramik',[[A(0),0],[A(0),h-r],[A(r*.3),h-r*.3],[A(r),h]],{oben:0});N.flaeche('keramik',A(r),h,1,[U(0,0)]);
 N.stapel('keramik',[[U(.1,.2),h-.41],[U(.07,.15),h-.395],[U(.045,.09),h-.33],[U(.02,.03),h-.12],[U(.004,0),h-.01],[U(0,0),h]],{oben:0,unten:0,innen:1});N.flaeche('keramik',U(.1,.2),h-.41,1);N.scheibe('chrom',m+mx(.13,mn(.13,w*.08)),d/2,h-.41,h-.415,.028)}
function trog(N,w,d){const A=i=>rechteck(i,i,w-i,d-i,.03),z=.9,r=.008,U=q=>rechteck(.04+q,.09+q,w-.04-q,d-.04-q,mx(.03,.07-q*.4),5);N.stapel('keramik',[[A(.04),.55],[A(.01),.6],[A(0),.72],[A(0),z-r],[A(r),z]],{oben:0});N.flaeche('keramik',A(r),z,1,[U(0)]);N.stapel('keramik',[[U(.06),z-.28],[U(.03),z-.26],[U(.005),z-.02],[U(0),z]],{oben:0,unten:0,innen:1});N.flaeche('keramik',U(.06),z-.28,1);N.scheibe('chrom',w/2,d/2,z-.28,z-.276,.03)}

/* ================= Möbel ================= */
// Schalenstuhl: Sitz und Rücken aus einer gebogenen Schale mit Bezug, vier schlanke Beine. Rücken bei y=0, Aussenmass w × d
function schale(N,k,w,d,zs,top,st=.026){const K=[[d-.012,zs-.03],[d-.03,zs-.004],[d-.09,zs+.006],[d*.55,zs-.006],[d*.34,zs-.01],[d*.2,zs+.02],[d*.125,zs+.09],[d*.09,zs+.18],[d*.06,zs+.28],[.03,top-.03],[.02,top]],P=[];
 for(let i=0;i<K.length-1;i++){const a=K[mx(0,i-1)],b=K[i],c=K[i+1],e=K[mn(K.length-1,i+2)],n=i===0||i>=K.length-2?2:2;for(let j=0;j<n;j++){const t=j/n;P.push([0,1].map(h=>.5*(2*b[h]+(c[h]-a[h])*t+(2*a[h]-5*b[h]+4*c[h]-e[h])*t*t+(3*b[h]-a[h]-3*c[h]+e[h])*t*t*t)))}}P.push(K[K.length-1]);
 const I=P.length-1,J=10,V=[],R=[];for(let i=0;i<=I;i++){const a=P[mx(0,i-1)],b=P[mn(I,i+1)],t=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...t),n=[t[1]/l,-t[0]/l],s=i/I,end=mn(1,s/.16,(1-s)/.2),hw=w/2*(.7+.3*Math.sqrt(1-(1-end)**2)),heb=.012+.055*Math.exp(-(((s-.55)/.2)**2))+.03*mx(0,s-.6);V.push([]);R.push([]);
  for(let j=0;j<=J;j++){const u=-1+2*j/J,q=heb*Math.abs(u)**2.6,x=w/2+u*(hw-.35*q),y=P[i][0]+n[0]*q,z=P[i][1]+n[1]*q,dk=st*(1-.55*Math.abs(u)**4);V[i].push([x,y,z]);R[i].push([x,y-n[0]*dk,z-n[1]*dk])}}
 const rand=[...Array(J+1).keys()].map(j=>[0,j]).concat([...Array(I).keys()].map(i=>[i+1,J]),[...Array(J).keys()].map(j=>[I,J-1-j]),[...Array(I-1).keys()].map(i=>[I-1-i,0]));
 N.gitter(k,V.map(r=>r.slice().reverse()));N.gitter(k,R);N.gitter(k,[rand.map(([i,j])=>V[i][j]),rand.map(([i,j])=>R[i][j])],1)}
function stuhl(N,w,d){const zs=.455;schale(N,'B',w,d,zs,.82);const f=.026,xi=w*.24,y0=d*.3,y1=d*.72;N.quader('metall',w/2-xi,y0-.012,zs-.05,w/2+xi,y0+.012,zs-.035);N.quader('metall',w/2-xi,y1-.012,zs-.045,w/2+xi,y1+.012,zs-.03);
 for(const s of [-1,1]){N.rohr('metall',[[w/2+s*xi,y1,zs-.03],[w/2+s*(w/2-f),d-f,.003]],[.011,.008]);N.rohr('metall',[[w/2+s*xi,y0,zs-.035],[w/2+s*(w/2-f),f,.003]],[.011,.008])}}
// Tisch: dünne Platte, zwei Rahmen aus Flachstahl, nach unten leicht ausgestellt
function tisch(N,x0,y0,x1,y1,z){const i=mn(.22,(x1-x0)*.15),a=.05,b=mn(.2,(y1-y0)*.22);N.kissen('P',x0,y0,z-.024,x1,y1,z,.005,.012);for(const x of [x0+i,x1-i]){N.quader('metall',x-.03,y0+b-.01,z-.04,x+.03,y1-b+.01,z-.024);N.stab('metall',[x,y0+a,0],[x,y0+b,z-.03],.06,.018);N.stab('metall',[x,y1-a,0],[x,y1-b,z-.03],.06,.018)}N.quader('metall',x0+i,(y0+y1)/2-.03,z-.04,x1-i,(y0+y1)/2+.03,z-.024)}
const essen=n=>(N,w,d)=>{const cw=.42,cd=.4,sp=w/n;for(let i=0;i<n;i++){const x=sp*i+(sp-cw)/2;N.mit(p=>[p[0]+x,p[1],p[2]],()=>stuhl(N,cw,cd));N.mit(p=>[p[0]+x,d-p[1],p[2]],()=>stuhl(N,cw,cd))}tisch(N,0,cd+.02,w,d-cd-.02,.76)};
function rundtisch(N,w){const r=w/2,K=q=>kreis(r,r,q,40);N.stapel('P',[[K(r-.012),.736],[K(r-.002),.744],[K(r),.754],[K(r-.004),.76]]);N.stapel('metall',[[kreis(r,r,mn(.3,w*.27),32),0],[kreis(r,r,mn(.3,w*.27),32),.008],[kreis(r,r,.045,32),.014],[kreis(r,r,.035,32),.03],[kreis(r,r,.035,32),.7],[kreis(r,r,mn(.2,w*.2),32),.728],[kreis(r,r,mn(.2,w*.2),32),.736]])}
// Sofa: Sitztiefe und Armlehnen wie im Grundriss (0.20), Polster einzeln, schmale Metallkufen
const fuesse=(N,x0,y0,x1,y1,h)=>{for(const x of [x0,x1])N.quader('metall',x-.012,y0,0,x+.012,y1,.012),N.quader('metall',x-.012,y0,0,x+.012,y0+.03,h),N.quader('metall',x-.012,y1-.03,0,x+.012,y1,h)};
function polster(N,x0,x1,n,y0,y1){for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;N.kissen('B',a+.003,y0,.27,b-.003,y1-.005,.44,.035,.04,3)}}
function ruecken(N,x0,x1,n,y){for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;N.mit(p=>[p[0],y+p[1]-(p[2]-.44)*.16,p[2]],()=>N.kissen('B',a+.008,.06,.44,b-.008,.2,.8,.05,.05,3))}}
const sofa=n=>(N,w,d)=>{fuesse(N,.12,.1,w-.12,d-.1,.13);N.kissen('B',.02,.02,.13,w-.02,d-.02,.28,.02,.03);N.kissen('B',0,0,.13,w,.17,.68,.035,.04,3);for(const x of [0,w-.2])N.kissen('B',x,.05,.13,x+.2,d,.56,.035,.04,3);polster(N,.2,w-.2,n,.16,d);ruecken(N,.2,w-.2,n,.12)};
function ecksofa(N,w,d){const t=.9,b=.2;fuesse(N,.12,.1,w-t,t-.1,.13);N.quader('metall',w-t+.1,d-.1,0,w-.1,d-.076,.13);N.quader('metall',w-.1,.1,0,w-.076,d-.1,.13);
 N.kissen('B',.02,.02,.13,w-.02,t-.02,.28,.02,.03);N.kissen('B',w-t+.005,t-.05,.13,w-.02,d-.01,.28,.02,.03);N.kissen('B',0,0,.13,w,.17,.68,.035,.04,3);N.kissen('B',w-.17,.1,.13,w,d,.68,.035,.04,3);N.kissen('B',0,.05,.13,b,t,.56,.035,.04,3);
 polster(N,b,w-t,mx(1,Math.round((w-t-b)/.85)),.16,t);N.kissen('B',w-t+.003,.16,.27,w-.165,d-.005,.44,.035,.04,3);ruecken(N,b,w-.2,mx(2,Math.round((w-.4)/.8)),.12);
 N.mit(p=>[w-.12-p[1]+(p[2]-.44)*.16,p[0],p[2]],()=>{const n=mx(1,Math.round((d-.5)/.8));for(let i=0;i<n;i++)N.kissen('B',.36+(d-.5)*i/n+.008,.06,.44,.36+(d-.5)*(i+1)/n-.008,.2,.8,.05,.05,3)})}
function sessel(N,w,d){fuesse(N,.12,.1,w-.12,d-.1,.14);N.kissen('B',.02,.02,.14,w-.02,d-.02,.28,.02,.04);N.kissen('B',0,0,.14,w,.18,.76,.045,.07,3);for(const x of [0,w-.16])N.kissen('B',x,.08,.14,x+.16,d,.56,.045,.06,3);N.kissen('B',.163,.16,.27,w-.163,d-.005,.44,.04,.05,3)}
const tischl=(N,w,d,z)=>{N.kissen('P',0,0,z-.02,w,d,z,.004,.012);const i=.03;for(const x of [i,w-i-.02]){N.quader('metall',x,i,0,x+.02,i+.02,z-.02);N.quader('metall',x,d-i-.02,0,x+.02,d-i,z-.02);N.quader('metall',x,i,z-.04,x+.02,d-i,z-.02);N.quader('metall',x,i,0,x+.02,d-i,.015)}for(const y of [i,d-i-.02])N.quader('metall',i,y,z-.04,w-i,y+.02,z-.02)};
// Korpusmöbel ohne Griffe: Fronten mit Schattenfuge
function korpus(N,x0,y0,z0,x1,y1,z1,sp,ze){N.quader('P',x0,y0,z0,x1,y1-.022,z1-.02);N.quader('fuge',x0+.006,y1-.024,z0+.006,x1-.006,y1-.018,z1-.02);N.kissen('P',x0,y0,z1-.02,x1,y1,z1,.002);const h=z1-.026-z0;for(let i=0;i<sp;i++)for(let j=0;j<ze;j++)N.kissen('P',x0+(x1-x0)*i/sp+.0015,y1-.018,z0+h*j/ze+(j?.004:0),x0+(x1-x0)*(i+1)/sp-.0015,y1,z0+h*(j+1)/ze-(j<ze-1?.004:0),.0015)}
function sideboard(N,w,d){korpus(N,0,0,.16,w,d,.8,mx(2,Math.round(w/.6)),1);fuesse(N,.12,.05,w-.12,d-.06,.16)}
function tvm(N,w,d){const tw=mn(1.4,w*.75);N.quader('metall',.05,.03,0,w-.05,d-.06,.08);korpus(N,0,0,.08,w,d,.5,mx(2,Math.round(w/.6)),1);N.kissen('schirm',(w-tw)/2,.06,.56,(w+tw)/2,.1,1.36,.006,.004);N.quader('metall',w/2-.03,.07,.5,w/2+.03,.09,.58);N.kissen('metall',w/2-.16,.03,.5,w/2+.16,.22,.508,.003)}
function nachttisch(N,w,d){fuesse(N,.05,.04,w-.05,d-.05,.14);korpus(N,0,0,.14,w,d,.5,1,2)}
function schreibtisch(N,w,d){tisch(N,0,0,w,d,.74);const c=w/2;N.kissen('metall',c-.11,.08,.74,c+.11,.24,.748,.003);N.quader('metall',c-.02,.11,.745,c+.02,.125,.95);N.kissen('schirm',c-.3,.13,.87,c+.3,.155,1.22,.005,.004);N.kissen('matt',c-.22,d-.26,.74,c+.22,d-.13,.752,.004)}
function buerostuhl(N,w,d){const c=w/2,m=d/2;for(let i=0;i<5;i++){const a=PI/2+i*2*PI/5,x=c+Math.cos(a)*.27,y=m+Math.sin(a)*.27;N.rohr('metall',[[c,m,.12],[x,y,.065]],[.022,.014]);N.rohr('metall',[[x-.018,y,.027],[x+.018,y,.027]],.027,12);N.rohr('metall',[[x,y,.03],[x,y,.075]],.007)}N.rohr('metall',[[c,m,.08],[c,m,.42]],.024,12);N.kissen('metall',c-.1,m-.09,.41,c+.1,m+.09,.435,.006);N.mit(p=>[p[0]+w*.08,p[1]+d*.06,p[2]],()=>schale(N,'B',w*.84,d*.86,.485,.98,.04))}
// Bett: gepolstertes Kopfteil und Rahmen im Aussenmass, Matratze, Duvet zurückgeschlagen, Kissen wie im Grundriss
function bett(N,w,d){for(const x of [.12,w-.18])for(const y of [.15,d-.21])N.quader('metall',x,y,0,x+.06,y+.06,.1);N.kissen('B',0,0,.1,w,.06,.98,.022,.02,3);N.kissen('B',0,.04,.1,w,d,.33,.022,.03,3);N.kissen('lein',.03,.065,.3,w-.03,d-.03,.5,.04,.05,3);N.kissen('matt',.012,.62,.36,w-.012,d-.012,.565,.045,.06,3);N.kissen('lein',.01,.5,.43,w-.01,.66,.585,.05,.05,3);
 for(const [a,b] of w<1.2?[[.1,w-.1]]:[[.08,w/2-.04],[w/2+.04,w-.08]])N.mit(p=>[p[0],p[1],p[2]+mx(0,.39-p[1])*.28],()=>N.kissen('lein',a,.07,.5,b,.42,.61,.05,.07,3))}
function schrank(N,w,d){const n=mx(1,Math.round(w/.6));N.quader('metall',.01,0,0,w-.01,d-.05,.06);korpus(N,0,0,.06,w,d,2.2,n,1)}

/* ================= Tabelle: v = Vorgabe Platte/Bezug ================= */
const FORM={
 tisch4:{f:essen(2),v:{P:'stein',B:'grau'}},tisch6:{f:essen(3),v:{P:'stein',B:'grau'}},tisch_e:{f:(N,w,d)=>tisch(N,0,0,w,d,.76),v:{P:'stein'}},tisch_r:{f:rundtisch,v:{P:'stein'}},stuhl:{f:stuhl,v:{B:'grau'}},
 sofa:{f:sofa(3),v:{B:'beige'}},sofa2:{f:sofa(2),v:{B:'beige'}},ecksofa:{f:ecksofa,v:{B:'beige'}},sessel:{f:sessel,v:{B:'salbei'}},couchtisch:{f:(N,w,d)=>tischl(N,w,d,.42),v:{P:'stein'}},
 nachttisch:{f:nachttisch,v:{P:'weiss'}},sideboard:{f:sideboard,v:{P:'weiss'}},tvm:{f:tvm,v:{P:'weiss'}},schreibtisch:{f:schreibtisch,v:{P:'weiss'}},buerostuhl:{f:buerostuhl,v:{B:'anthrazit'}},schrank:{f:schrank,v:{P:'weiss'}},
 bett90:{f:bett,v:{B:'beige'}},bett160:{f:bett,v:{B:'beige'}},bett180:{f:bett,v:{B:'beige'}},
 trog:{f:trog},
 spiegelschrank:{f:(N,w,d,e)=>spiegelschrank(N,0,w,0,d,1.2,1.2+hv(e)),h:1},handtuchhalter:{f:(N,w,d)=>stange(N,{x:w/2,y:0,r:0,w,z:1,h:.02,d})},duschtrennwand:{f:(N,w,d,e)=>{N.quader('glas',0,0,.01,w,d,hv(e));N.quader('chrom',0,-.01,0,.02,d+.01,hv(e))},h:1}};
const hv=e=>+e.h||AU[e.s].h[0];
const BADF={wc,lv:waschtisch,du:dusche,wa:wanne};
const bad=e=>{if(!C.ausst||/^urinal/.test(e.s||''))return null;if(/^ap_/.test(e.s)){const P=C.sanitas&&C.sanitas.prod(e.ap||e.s.slice(3));if(!P||P.cad)return null}return BADF[C.ausst.art(e)]||null};
const hat=e=>!!(e&&(FORM[e.s]||bad(e)));

/* ================= 3D ================= */
const LAGER=new Map();
function form(e){const F=FORM[e.s],[w,d]=Z.symSize(e),b=F?null:bad(e);let k=[e.s,w,d].join('|');if(F&&F.h)k+='|'+hv(e);
 if(b){const W=C.ausst.wand(e);k+='|'+JSON.stringify([C.ausst.mass(e),W&&W.y,C.ausst.art(e)==='du'&&[rinne(e,w,d),!!e.ein],!!C.vorwandstd.vorwandVon(e),e.ausst&&C.ausst.teile(e),e.app,(t=>t&&t.ein&&C.nische?C.nische.ein(e,t):0)((e.ausst||[]).find(t=>t.k==='spiegel'))])}
 let q=LAGER.get(k);if(!q){const N=netz();if(F)F.f(N,w,d,e);else{b(N,w,d,e);ausstattung(N,w,d,e)}q=N.by;if(LAGER.size>300)LAGER.clear();LAGER.set(k,q)}return q}
const farbe=(e,s)=>{const F=FORM[e.s],v=F&&F.v&&F.v[s],g=e.mfa&&e.mfa[s];return g&&(s==='P'?PLATTE:BEZUG)[g]?g:v};
H.build3.push((model3,{li,pick})=>{const M=C.M,by=new Map(),L=new Map(M.levels.map((l,i)=>[l.id,i]));
 for(const e of M.symb||[]){if(!e.p||!hat(e))continue;const i=L.get(e.lv);if(i==null||C.cutTop&&i>li)continue;const X=Z.symXf(e),o=X([0,0]),x=X([1,0]),y=X([0,1]),ax=[x[0]-o[0],x[1]-o[1]],ay=[y[0]-o[0],y[1]-o[1]],um=ax[0]*ay[1]-ax[1]*ay[0]<0,z=M.levels[i].z,O=um?[0,6,3]:[0,3,6];// T3: x, z, −y
  for(const [s,{p,n}] of form(e)){const k=s==='P'||s==='B'?s+':'+farbe(e,s):s,b=by.get(k)||by.set(k,{a:[],n:[],ids:[]}).get(k);
   for(let t=0;t<p.length;t+=9){for(const j of O){const q=t+j;b.a.push(o[0]+p[q]*ax[0]+p[q+1]*ay[0],z+p[q+2],-(o[1]+p[q]*ax[1]+p[q+1]*ay[1]));b.n.push(n[q]*ax[0]+n[q+1]*ay[0],n[q+2],-(n[q]*ax[1]+n[q+1]*ay[1]))}b.ids.push(e.id)}}}
 for(const [k,b] of by){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.a,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));const m=mat(k),o=new THREE.Mesh(g,m);o.userData.std=m;o.userData.cap=C.capMat(m,'fo'+k);o.castShadow=k!=='glas';o.receiveShadow=true;o.userData.ids=b.ids;o.userData.sym2d=1;o.name='form:'+k;model3.add(o);pick.push(o)}});

/* ================= Farbe wählen ================= */
const TIT={P:e=>/^(tisch|couch|schreib)/.test(e.s)?'Tischplatte':'Front',B:e=>/^tisch/.test(e.s)?'Stühle':'Bezug'};
const wahl=s=>s==='P'?PLATTE:BEZUG;
function setze(E,s,k){let n=0;for(const e of E){const F=FORM[e.s];if(!F||!F.v||!F.v[s])continue;const a={...(e.mfa||{})};if(k===F.v[s])delete a[s];else a[s]=k;if(Object.keys(a).length)e.mfa=a;else delete e.mfa;n++}if(n){C.commit();C.renderProps()}return n}
const slots=e=>{const F=e&&FORM[e.s];return F&&F.v?Object.keys(F.v):[]};
H.ctx.push((el,id)=>{if(!/^ZS/.test(String(id||el&&el.id||'')))return[];return slots(el).map(s=>({t:TIT[s](el)+': '+wahl(s)[farbe(el,s)][0],key:'›',sub:()=>Object.entries(wahl(s)).map(([k,v])=>({t:v[0]+(farbe(el,s)===k?' ✓':''),f:()=>{setze([el],s,k);C.say(TIT[s](el)+': '+v[0]+'. Sichtbar im 3D.')}}))}))});
H.propsAdd.push((el,id)=>{if(!/^ZS/.test(String(id||''))||!slots(el).length)return'';const hex=c=>'#'+c.toString(16).padStart(6,'0');
 return'<div class="fo3" data-fo3="box">'+slots(el).map(s=>`<p class="sub" style="margin:8px 0 3px"><b>${TIT[s](el)}</b> (3D): ${wahl(s)[farbe(el,s)][0]}</p><div class="fo3r">${Object.entries(wahl(s)).map(([k,v])=>`<button data-fo3="${s}:${k}" class="${farbe(el,s)===k?'on':''}" title="${v[0]}" aria-label="${v[0]}" style="background:${hex(v[1])}"></button>`).join('')}</div>`).join('')+`<button class="ib" data-fo3="alle" style="margin-top:8px" title="Diese Farben auf alle Möbel der gleichen Art übertragen">Für alle ${/^tisch|^stuhl/.test(el.s)?'Tische und Stühle':/sofa|sessel/.test(el.s)?'Sofas und Sessel':/^bett/.test(el.s)?'Betten':'gleichen Möbel'}</button></div>`});
const ART=s=>/^(tisch|stuhl)/.test(s)?'t':/sofa|sessel/.test(s)?'s':/^bett/.test(s)?'b':s;
document.getElementById('props').addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('button[data-fo3]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!el||!slots(el).length)return;
 if(b.dataset.fo3==='alle'){const S=new Map((C.M.store&&C.M.store.symb||C.M.symb).concat(C.M.symb).map(e=>[e.id,e])),E=[...S.values()].filter(e=>ART(e.s)===ART(el.s));const f=slots(el).map(s=>[s,farbe(el,s)]);for(const e of E)for(const [s,k] of f)if(slots(e).includes(s)){const a={...(e.mfa||{})};if(k===FORM[e.s].v[s])delete a[s];else a[s]=k;if(Object.keys(a).length)e.mfa=a;else delete e.mfa}C.commit();C.renderProps();C.say(E.length+' Möbel haben jetzt diese Farben.');return}
 const [s,k]=b.dataset.fo3.split(':');setze([el],s,k)});
document.head.insertAdjacentHTML('beforeend','<style>.fo3r{display:flex;flex-wrap:wrap;gap:6px}.fo3r button{width:26px;height:26px;border-radius:50%;border:1px solid #b9c1ca;padding:0;cursor:pointer}.fo3r button.on{outline:2px solid var(--akzent,#0a84ff);outline-offset:2px}</style>');
C.formen3={hat,form,FORM,PLATTE,BEZUG,farbe,setze};
