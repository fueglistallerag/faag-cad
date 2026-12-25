// mod:gelplan – Geländerplan: Detailplan für Staketen- und Glasgeländer aus dem Modell (Christian 25.12.2026: «brauche ich auch noch einen
// Detailplan, wieder 1:20 … je nachdem, wie lang das Geländer ist, den Grundriss 1:50 … sicher das Detail vom Geländer, wie es montiert ist …
// 1:20 oder sogar 1:5»). Aufbau wie die Büropläne 462 (Geländer Attika: Grundriss, Ansichten, Details), 597-D07/D26 und 713-033.
// Ein Blatt je Geländerzug (Geländer, die an den Ecken zusammenhängen). Gezeichnet wird nur, was im Modell steht: die Teile kommen aus
// gelbau.js teile(g), Boden und Brüstung aus dem Schnitt. Was dort nicht steht (Dübel, Dichtung, Glastyp …), steht rot als «offen».
// Ansichten: G Grundriss, A Ansichten aller Stücke, S Schnitt 1:20, D1 Befestigung, D2 Handlauf, D3 Ecke, D4 Pfosten/Feld, D5 Wandanschluss 1:5.
import {spec,teile,sortiert,svgTeil,segPoly,hlMass,HL,FARBE,ART,PLATTE,pruefen,platteAn,halterTief} from './gelbau.js';
import {MONT} from './gelaender.js';
const C=window.CAD,H=C.HOOKS,Z=C.z20,DP=C.detailplan;
const {li,po,re,da,tx,HOF,m,kette,strecke,schneid,rot,pf,zt}=Z;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const f1=v=>(+v).toFixed(1),mm=v=>String(Math.round(v*10000)/10),cm=v=>String(Math.round(v*1000)/10),esc=s=>C.esc(String(s??'')),mn=Math.min,mx=Math.max;
const kz=v=>C.kote(v).replace(/^\+0\.00$/,'±0.00'),ROT=' fill="#d00000"';

/* ================= 1. Geländerzug ================= */
const alle=()=>(C.M.gelaender||[]).filter(e=>!e.ab&&C.lvOf(e.lv)&&(!e.st||C.gelStuecke(e).length));
const nah=(p,q)=>len(sub(p,q))<.06;
// Stücke, die an den Enden zusammenhängen, der Reihe nach
function zuege(){const o=[],T=alle().filter(e=>e.st),R=alle().filter(e=>!e.st),frei=new Set(R);for(const s of R){if(!frei.has(s))continue;frei.delete(s);const L=[s];for(let ch=true;ch;){ch=false;for(const e of frei)if(e.lv===s.lv){
  const an=q=>[q.a,q.b].some(p=>nah(p,e.a)||nah(p,e.b));if(an(L[L.length-1]))L.push(e);else if(an(L[0]))L.unshift(e);else if(L.some(an))L.push(e);else continue;frei.delete(e);ch=true;break}}o.push(L)}return o.concat(T.map(e=>[e]))/* Treppe: ein Blatt je Geländer */}
const zugVon=E=>zuege().find(L=>L.some(e=>e.id===E.el));
let XV=null,XM=null;const XC=new Map();
function lage(E){if(XV!==C.VER||XM!==C.M){XC.clear();XV=C.VER;XM=C.M}if(XC.has(E.id))return XC.get(E.id);C.joints();
 const G=(zugVon(E)||[]).flatMap(e=>e.st?C.gelStuecke(e):[C.gelGeo(e)]).filter(g=>g&&g.kind!=='keins').map(g=>({g,T:g.T||teile(g),el:g.el}));let X=null;
 if(G.length){const h=G.reduce((a,b)=>b.g.L>a.g.L+1e-6?b:a);let w=Math.atan2(h.g.u[1],h.g.u[0]);w-=Math.round(w/(Math.PI/2))*Math.PI/2;X={E,G,h,a:-w,lv:C.lvOf(h.el.lv),t:h.g.t,r:{lv:h.el.lv}};X.L=p=>rot(p,X.a);X.st=h.g.treppe?h.g.st:null;
  G.forEach((x,i)=>x.k=String.fromCharCode(65+i));
  if(X.st){X.ecke=X.wand=null;XC.set(E.id,X);return X}
  X.ecke=G.flatMap(x=>[x.g.e0&&{x,s:0},x.g.e1&&{x,s:x.g.L}].filter(Boolean)).sort((a,b)=>b.x.g.L-a.x.g.L)[0]||null;
  X.wand=G.flatMap(x=>[x.g.e0?null:{x,s:0,d:mul(x.g.u,-1)},x.g.e1?null:{x,s:x.g.L,d:x.g.u}].filter(Boolean)).map(q=>({...q,p:add(x0(q.x.g),mul(q.x.g.u,q.s))})).map(q=>{for(let t=0;t<.3;t+=.005){const S=Z.stapel(X.lv.id,add(q.p,mul(q.d,t)),q.d);if(S.length&&S[0][0]<.006)return{...q,frei:t+S[0][0]}}return null}).filter(Boolean)[0]||null}
 XC.set(E.id,X);return X}
const x0=g=>g.a,P=(g,s,d=0)=>add(add(g.a,mul(g.u,s)),mul(g.n,d));
// Stelle für den Schnitt: Pfosten bzw. Stab am nächsten bei der Mitte
const naechst=(L,s)=>L.length?L.reduce((a,b)=>Math.abs(b-s)<Math.abs(a-s)?b:a):s;
function stellen(x){const {g,T}=x,p=naechst(T.posten.filter(s=>s>.06&&s<g.L-.06).length?T.posten.filter(s=>s>.06&&s<g.L-.06):T.posten,g.L/2),st=T.o.filter(t=>t.k==='strich').flatMap(t=>t.seg).filter(q=>Math.abs(q[0]-q[2])<1e-6).map(q=>q[0]),f=T.felder.reduce((a,b)=>Math.abs((b[0]+b[1])/2-p-.3)<Math.abs((a[0]+a[1])/2-p-.3)?b:a,T.felder[0]||[0,g.L]);
 const fm=(f[0]+f[1])/2;return{p,f:st.length?naechst(st,fm):fm+.013,feld:f}}

/* ================= 2. Hilfen ================= */
const box=(a,b,c,d)=>[{n:[1,0],c:b},{n:[-1,0],c:-a},{n:[0,1],c:d},{n:[0,-1],c:-c}];
const linie=(a,b,w,HB,x='')=>{const s=strecke(a,b,HB);return s?li(s,w,x):''};
// Zeigertexte: Spalte bei x, Zeilen von oben nach unten ohne Überlappung; r = rot (offen)
function zeiger(L,x,re_=1){const h=m(zt()*1.45),Q=L.filter(Boolean).slice().sort((a,b)=>b[0][1]-a[0][1]),y=Q.map(q=>q[0][1]);for(let k=0;k<60;k++){let ok=true;for(let i=1;i<y.length;i++)if(y[i-1]-y[i]<h-1e-6){const d=(h-y[i-1]+y[i])/2;y[i-1]+=d;y[i]-=d;ok=false}if(ok)break}
 return Q.map((q,i)=>{const a=C.W2S(q[0]);return li([q[0],[x-re_*m(4),y[i]],[x-re_*m(1),y[i]]],.13)+`<circle cx="${f1(a[0])}" cy="${f1(a[1])}" r="${f1(C.T(.45))}" fill="#111"/>`+tx([x,y[i]],esc(q[1]),zt(),(re_>0?'':' text-anchor="end"')+(q[2]?ROT:''),0,zt()*.35)}).join('')}
const titelU=(x,y,t)=>tx([x,y],esc(t),zt(),' font-weight="700"');
// Grundriss-Teile eines Stücks auf der Höhe z (oder von oben: z=null) als Flächen in Weltkoordinaten
function waagrecht(x,z){const {g,T}=x,o=[];for(const t of T.o){
  if(t.k==='strich'){for(const q of t.seg){if(Math.abs(q[0]-q[2])>1e-6){if(z!=null&&Math.abs(q[1]-z)<t.w/2)o.push({r:t.r,m:t.m,p:re(q[0],q[2],t.d0,t.d1)});continue}if(z==null||mn(q[1],q[3])<=z&&mx(q[1],q[3])>=z)o.push({r:t.r,m:t.m,p:re(q[0]-t.w/2,q[0]+t.w/2,t.d0,t.d1)})}continue}
  const zs=t.p.map(q=>q[1]),z0=mn(...zs),z1=mx(...zs),ss=t.p.map(q=>q[0]),da=z==null||z>=z0&&z<=z1,unter=z!=null&&z1<z,s0=mn(...ss),s1=mx(...ss);
  const e=t.ge?[t.ge[0],t.ge[1]]:[0,0],k=d=>[t.ge&&g.e0?d*e[0]:s0,t.ge&&g.e1?g.L+d*e[1]:s1],A=k(t.d0),B=k(t.d1);o.push({r:t.r,m:t.m,p:[[A[0],t.d0],[A[1],t.d0],[B[1],t.d1],[B[0],t.d1]],unter,ueber:z!=null&&!da&&!unter})}
 return o.map(q=>({...q,p:q.p.map(v=>P(g,v[0],v[1]))}))}
// Rand der Platte, Brüstung und Belag von oben, im Rahmen
function randLinien(X,L,HB,voll){const t=X.t;let o='';if(!t)return o;const Q=C.gelP(t),B=t.s.rand==='bruestung'&&C.tuer5&&C.tuer5.bruGeo&&C.tuer5.bruGeo(t),par=B&&B.outline&&B.outline.length?B.outline.flat():Q.par||[];
 for(const [R,w] of [[Q.set||[],.35],[par,.35]])for(const r of R)r.forEach((a,i)=>{const b=r[(i+1)%r.length];if(len(sub(a,b))>1e-6)o+=linie(L(a),L(b),voll?w:.25,HB)});return o}

/* ================= 3. Grundriss ================= */
const kasten=Q=>[mn(...Q.map(p=>p[0])),mn(...Q.map(p=>p[1])),mx(...Q.map(p=>p[0])),mx(...Q.map(p=>p[1]))];
const ausdehnung=X=>kasten(X.G.flatMap(({g})=>[g.a,g.b].map(X.L)));
const scG=X=>{const b=ausdehnung(X);return mx(b[2]-b[0],b[3]-b[1])>5.2?50:20};
const scA=X=>(X.st?X.G.reduce((a,q)=>a+q.g.L,0):X.h.g.L)>11?50:20;
function zGrund(X){const b=ausdehnung(X),L=X.L,e=scG(X)===50?.9:.5,HB=box(b[0]-e,b[2]+e,b[1]-e,b[3]+e);let o=randLinien(X,L,HB,1)+(X.st?stufenPlan(X.st,L,HB):'')+DP.grund({r:X.r,L},HB);
 for(const x of X.G){const {g,T,el}=x,n=rot(g.n,X.a),u=rot(g.u,X.a),Q=waagrecht(x,null),c=L(P(g,0));
  for(const r of ['platte','profil','glas','fuellung','pfosten','handlauf'])for(const q of Q)if(q.r===r)o+=po(q.p.map(L),r==='handlauf'?'none':r==='glas'?'#dcebf5':r==='pfosten'?'#111':'#fff',r==='fuellung'?.09:.18);
  o+=greif(el.id,re(-.02,g.L+.02,-.07,.07).map(q=>L(P(g,q[0],q[1]))));
  // Masse aussen: Pfostenteilung (Achsen), Gesamtlänge
  const ax=achsen(x),k0=g.mont==='seit'?g.wP+.06:.05,O=k=>add(c,mul(n,k0+m(k)));if(ax.length>2)o+=kette(O(8.5),u,ax);if(g.L>m(9))o+=kette(O(ax.length>2?13.5+zt():8.5),u,[0,g.L]);
  // Ansichtszeiger: Spitze zum Geländer
  if(X.G.length>1||1){const kl=g.L<.6?-1:1,q=add(add(c,mul(u,g.L/2)),mul(n,kl*(kl<0?m(9)+(g.off<0?0:g.wP):k0+m((ax.length>2?13.5+zt():8.5)+zt()+5.5)))),w=C.W2S(q),r=C.T(2.6),d=[-n[0]*kl,n[1]*kl],v=[-d[1],d[0]],T3=(a,k)=>f1(w[0]+d[0]*a+v[0]*k)+' '+f1(w[1]+d[1]*a+v[1]*k);
   o+=`<path d="M${T3(r*1.7,0)}L${T3(0,r)}L${T3(0,-r)}Z" fill="#111"/><circle cx="${f1(w[0])}" cy="${f1(w[1])}" r="${f1(r)}" fill="#fff" stroke="#111" stroke-width="${C.lw(.25)}"/>`+tx(q,x.k,3,' text-anchor="middle" font-weight="700"',0,1.05)}}
 // Schnittlinie und Detailkreise
 const {g}=X.h,S=stellen(X.h),kr=(p,nr,dn)=>{const q=C.W2S(p),r=C.T(4),t=C.W2S(add(p,mul(dn,m(8))));return`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r)}" fill="none" stroke="#111" stroke-width="${C.lw(.25)}" stroke-dasharray="${f1(C.T(1.5))} ${f1(C.T(.8))}"/><text x="${f1(t[0])}" y="${f1(t[1]+C.T(1))}" text-anchor="middle" font-size="${f1(C.T(3))}" font-weight="700" font-family="${C.FONT}"${HOF()}>D${nr}</text>`};
 const ein=rot(g.n,X.a).map(v=>-v),sL=sg=>L(P(g,S.f,sg)),i1=-(m(14)+(g.mont==='seit'?0:g.wP)),a1=(g.mont==='seit'?g.wP:0)+m(4);
 o+=li([sL(i1),sL(i1+m(4))],.5)+li([sL(a1-m(3.8)),sL(a1-m(2.2))],.5)+tx(sL(i1-m(2.2)),'S',3,' text-anchor="middle" font-weight="700"',0,1.05);
 if(X.ecke){const c=X.ecke,y=rot(c.x.g.n,X.a).map(v=>-v),uu=rot(c.x.g.u,X.a).map(v=>v*(c.s?-1:1));o+=kr(L(P(c.x.g,c.s)),3,mul(add(y,uu),.8))}
 if(!X.st)o+=kr(L(P(g,S.p)),4,add(mul(ein,.75),mul(rot(g.u,X.a),-.75)));if(X.wand)o+=kr(L(X.wand.p),5,rot(X.wand.x.g.n,X.a).map(v=>-v));return o}
function achsen(x){const {g,T}=x,s=T.stiel?[...T.posten]:T.s.art==='glas'?scheiben(T).flat():[];if(!T.stiel&&s.length){const S=scheiben(T);return[0,...S.slice(1).map((q,i)=>(S[i][1]+q[0])/2),g.L]}if(!T.stiel)return[0,g.L];if(g.e0)s.push(0);else s.push(0);s.push(g.L);return s.sort((a,b)=>a-b).filter((v,i,A)=>!i||v-A[i-1]>.03||v===g.L&&0)}
const scheiben=T=>T.o.filter(t=>t.r==='glas').map(t=>[mn(...t.p.map(q=>q[0])),mx(...t.p.map(q=>q[0]))]).sort((a,b)=>a[0]-b[0]);

/* ================= 4. Ansichten ================= */
// Stufenkanten im Grundriss
function stufenPlan(st,L,HB){const G=C.STX.shape(st);let o='';for(const t of G.treads){const q=G.at(mn(G.tot-1e-6,t.s0+1e-6));o+=linie(L(q.l),L(q.r),.18,HB)}const e=G.at(G.tot-1e-6);o+=linie(L(e.l),L(e.r),.18,HB);for(const R of [G.edgeL,G.edgeR])for(let i=1;i<R.length;i++)o+=linie(L(R[i-1][1]),L(R[i][1]),.25,HB);return o}
// Treppe: Abwicklung von aussen, Stück um Stück; Stufen und Laufplatte dahinter, Rohr des Handlaufs darüber
function zAbwicklung(X){let o='',x=m(17);const st=X.st,F=C.STX.shape(st),B=C.STX.bau(st),lz=X.lv.z,el=X.h.el,hd=st.hl&&st.hl[el.seite]?B.hd:0,cosA=1/Math.hypot(1,F.r/F.g),zO=mx(...X.G.map(q=>q.g.top+mx(0,q.T.dz(q.g.L)))),y0=-m(19)-(zO-lz),x1=x;const alt=X.G.map(q=>q.g.s0);
 const rs=X.G.map(q=>{const r={q,x};x+=q.g.L;return r}),S=(r,s)=>r.x+(s-r.q.g.s0)/((r.q.g.s1-r.q.g.s0)||1)*r.q.g.L,am=s=>{const r=rs.find(r=>s<=r.q.g.s1+1e-6)||rs[rs.length-1];return S(r,s)},Y=z=>y0+z-lz;
 // sichtbare Seite der Treppe: Stufen oben, Untersicht unten
 {const top=[],T=F.treads,uk=C.STX.ukS(st);for(const t of T){top.push([am(t.s0),y0+(t.z-F.r)],[am(t.s0),y0+t.z],[am(t.s1),y0+t.z])}top.push([am(F.tot),y0+F.n*F.r]);const un=[];for(let i=0;i<=40;i++){const s=F.tot*i/40;un.push([am(s),y0+mx(0,uk(s))])}
  o+=po(top.concat(un.reverse()),'#f4f4f4',.25)}
 for(const r of rs){const {g,T}=r.q,K=q=>pf([r.x+q[0],Y(q[1])]);for(const t of sortiert(T))if(t.r!=='halter')o+=svgTeil(t,K,C.pv.s,C.scale,C.lw);
  o+=greif(el.id,[[r.x,Y(g.zPost)],[r.x+g.L,Y(g.zPost+T.dz(g.L))],[r.x+g.L,Y(g.top+T.dz(g.L))],[r.x,Y(g.top)]]);
  // Höhe lotrecht ab Vorderkante
  const s=stellen(r.q).f,ze=g.base+T.dz(s);if(r.q===X.h)o+=kette([r.x+s,Y(ze)],[0,1],[0,g.top-g.base]);
  const ax=achsen(r.q),yt=Y(zO);if(ax.length>2)o+=kette([r.x,yt+m(5)],[1,0],ax);o+=kette([r.x,yt+m(ax.length>2?7+zt()*1.9:5)],[1,0],[0,g.L]);
  o+=linie([r.x,Y(g.base)],[r.x+g.L,Y(g.base+T.dz(g.L))],.13,box(-1e3,1e3,-1e3,1e3),da(3,1.2))}
 o+=Z.kote(x1-m(9),Y(lz),{t:kz(lz)})+Z.kote(x+m(14),Y(lz+F.n*F.r),{t:kz(lz+F.n*F.r)});
 return o+titelU(x1,y0-m(7),'Abwicklung von aussen'+(hd?', Handlauf dahinter':'')+', gestrichelt: Linie der Stufenvorderkanten')}
function zAnsicht(X){if(X.st)return zAbwicklung(X);let o='';const l=m(17),r=m(13),ob=m(19),un=m(9),W=X.h.g.L+l+r+.001;let x=0,y=0,hz=0;
 // lange Stücke zuerst, kurze füllen die Zeilen; in der Zeile nach Buchstaben
 const ZL=[];for(const q of X.G.slice().sort((a,b)=>b.g.L-a.g.L)){const w=q.g.L+l+r,z=ZL.find(z=>z.w+w<=W);if(z){z.q.push(q);z.w+=w}else ZL.push({q:[q],w})}for(const z of ZL)z.q.sort((a,b)=>a.k<b.k?-1:1);
 for(const [zi,zl] of ZL.entries())for(const [qi,q] of zl.q.entries()){const {g,T,el}=q,innen=g.mont==='seit',zU=innen?-.12:mn(g.zPost,g.zu)-g.base-.06,h=g.top-g.base-zU+ob+un,w=g.L+l+r;if(zi&&!qi){x=0;y-=hz+m(4);hz=0}hz=mx(hz,h);
  const ox=x+l,oy=y-ob-(g.top-g.base),re_=[-g.u[1]*0+g.n[1]*-1,g.n[0]]/* rechts beim Blick gegen −n */,fl=dot(re_,g.u)*(innen?-1:1)<0,S=s=>ox+(fl?g.L-s:s),K=(s,z)=>[S(s),oy+z-g.base],Xp=v=>pf(K(v[0],v[1]));
  // Bauteil dahinter bzw. darunter
  if(g.E){const e=g.E.e,s0=dot(sub(e.a,g.a),g.u),s1=dot(sub(e.b,g.a),g.u),a=mn(s0,s1),b=mx(s0,s1),t=g.t;
   if(innen){if(g.hP>0)o+=po([K(a,g.base),K(b,g.base),K(b,g.zP),K(a,g.zP)],'#f4f4f4',.18)}else{o+=po([K(a,g.zu),K(b,g.zu),K(b,t.zd),K(a,t.zd)],'#f4f4f4',.18);o+=po([K(a,t.zd),K(b,t.zd),K(b,g.zP),K(a,g.zP)],'#fafafa',.18)}}
  else o+=po([K(0,g.zu),K(g.L,g.zu),K(g.L,g.base),K(0,g.base)],'#f4f4f4',.18);
  for(const t of sortiert(T))o+=svgTeil(t,Xp,C.pv.s,C.scale,C.lw);
  o+=li([[ox-m(3),oy],[ox+g.L+m(3),oy]],.25,innen||g.hP<.01?'':da(3,1.2));
  o+=greif(el.id,[K(0,g.zPost),K(g.L,g.zPost),K(g.L,g.top),K(0,g.top)]);
  if(ED&&C.sel===el.id){const m0=(g.base+g.top)/2;o+=griff(el.id+':a',K(0,m0))+griff(el.id+':b',K(g.L,m0))+griff(el.id+':h',K(g.L/2,g.top));RI=fl?-1:1}
  const ax=achsen(q),yt=oy+g.top-g.base;if(ax.length>2)o+=kette([S(0),yt+m(5)],[fl?-1:1,0],ax);o+=kette([S(0),yt+m(ax.length>2?7+zt()*1.9:5)],[fl?-1:1,0],[0,g.L]);
  o+=kette([ox+g.L+m(7),oy],[0,1],[...new Set([0,g.hP>.02&&g.kind==='aufsatz'?g.hP:0,g.top-g.base])]);
  o+=Z.kote(ox-m(9),oy,{t:kz(g.base)})+Z.kote(ox-m(9),oy+g.top-g.base,{t:kz(g.top)});
  o+=titelU(ox,oy+zU-m(5),`Ansicht ${q.k}${innen?' von innen':' von aussen'}`);x+=w}return o}

/* ================= 5. Schnitt 1:20 und Details 1:5 ================= */
// Schnittdaten quer durch das Stück bei s; u=0 auf der Geländerachse, nach aussen positiv
function quer(x,s,ti,ta){const {g,el,T}=x,hp=T.s.pb/2,amPf=T.stiel&&T.posten.some(p=>Math.abs(p-s)<.002),D=Z.schnittdaten(P(g,s,-ti),P(g,s,ta)),k=c=>c.poly?{...c,poly:c.poly.map(q=>[q[0]-ti,q[1]])}:c.pts?{...c,pts:c.pts.map(q=>[q[0]-ti,q[1]]),u0:c.u0-ti,u1:c.u1-ti}:{...c,u0:c.u0-ti,u1:c.u1-ti};
 return{cuts:D.cuts.map(k).filter(c=>!(amPf&&c.thin&&!c.poly&&c.mat==='frame'&&c.u0>-hp+.001&&c.u1<hp-.001&&c.z0>g.zPost&&c.z1<=T.zT+.001)/* im Pfosten steckt keine Füllung */),items:D.items.filter(i=>i.gl===el.id&&i.pts).map(k)}}
const RL={platten:'Zementplatten'};
function schichten(g){const t=g.t;if(!t)return[];const L=C.huelle.schichten(t).map(l=>({n:l.n||C.MATNAME[l.mat]||l.mat,d:l.z1-l.z0,z:(l.z0+l.z1)/2,gef:/Gef/.test(l.n||'')}));L.push({n:'Stahlbetondecke',d:t.zd-t.zu,z:(t.zd+t.zu)/2});return L}
function zSchnitt(X){if(X.st)return zQuerT(X,'S');const x=X.h,{g}=x,s=stellen(x).f,ti=1.05+(g.off<0?0:g.wP),ta=(g.off<0?-g.off:0)+.22,z0=g.zu-.22,HB=box(-ti,ta,z0-g.base,g.top-g.base+.06);let o=DP.schnitt(quer(x,s,ti,ta),g.base,HB,1.5);
 o+=greif(x.el.id,re(-.06,.06,g.zPost-g.base,g.top-g.base));
 const S=schichten(g),xl=-ti-m(3),yy=S.map(l=>l.z-g.base),h=m(zt()*1.4);if(S.length){const mi=(yy[0]+yy[yy.length-1])/2,y0=mi+h*(S.length-1)/2;S.forEach((l,i)=>{const y=y0-i*h;o+=li([[-ti+.06+i*.012,yy[i]],[-ti,yy[i]],[xl-m(2),y],[xl-m(3),y]],.13)+tx([xl-m(4),y],esc(l.n+(l.gef?' im Gefälle':/\d mm$/.test(l.n)?'':' '+cm(l.d)+' cm')),zt(),' text-anchor="end"',0,zt()*.35)})}
 const xr=ta+m(5),H0=g.top-g.base;o+=kette([xr,0],[0,1],[0,...(g.kind==='aufsatz'?[g.hP]:[]),H0]);if(g.t)o+=kette([xr,0],[0,1],[g.zu-g.base,g.t.zd-g.base,0]);
 o+=Z.kote(-ti+m(8),H0,{t:kz(g.top)})+Z.kote(-ti+m(8),0,{t:kz(g.base)});if(g.t)o+=Z.kote(xr+m(9),g.t.zd-g.base,{voll:1,t:kz(g.t.zd)});
 return o+linie([-ti+m(3),H0],[0,H0],.13,HB,da(1.5,1))}
const dist=g=>g.mont==='seit'&&g.ueb>.002?', Distanz '+mm(g.ueb)+' mm':'';
const hinter=(x,s,D)=>{const pl=platteAn(x.g,x.T.s),z=pl?(pl[0]+pl[1])/2:x.g.zPost+.05,r=x.g.mont==='seit'?1:-1,u=r*(Math.abs(pl?mx(Math.abs(pl[2]),Math.abs(pl[3])):.03)+.02),c=D.cuts.find(c=>!c.poly&&c.mat!=='frame'&&c.u0<u&&c.u1>u&&c.z0<z&&c.z1>z);if(!c)return null;let t=0;if(!/beton|mauer|ziegel/.test(c.mat)){const k=D.cuts.find(q=>!q.poly&&/beton|mauer/.test(q.mat)&&q.z0<z&&q.z1>z&&(r>0?q.u0>=c.u0:q.u1<=c.u1));t=k?(r>0?k.u0-c.u0:c.u1-k.u1):c.u1-c.u0}return{mat:c.mat,t}};
const profil=T=>T.s.trag!=='pf'&&T.s.art==='glas'&&!T.stiel;
// Treppe: Schnitt quer zum Lauf durch einen Pfosten. u nach aussen, 0 auf der Pfostenachse; Höhen ab Linie der Stufenvorderkanten
function zQuerT(X,v){const x=X.h,{g,T}=x,sp=T.s,p=stellen(x).p,st=X.st,B=C.STX.bau(st),hd=st.hl&&st.hl[g.el.seite]?B.hd:0,ze=g.base+T.dz(p),r=sp.pb/2,hT=T.stiel?r:.03,F=C.STX.shape(st),s=g.s0+(g.s1-g.s0)*p/g.L,t=F.treads.find(t=>s<=t.s1+1e-6)||F.treads[F.treads.length-1],zT0=X.lv.z+t.z-ze,uk=X.lv.z+C.STX.ukS(st)(s)-ze,rohr=-(g.off+.05+hd/2),ti=v==='S'?.75:v==='D1'?.24:.2,b=z=>z-g.base,tf=T.o.find(t=>t.r==='pfosten'&&t.p.some(q=>Math.abs(q[0]-p)<=r+1e-6)),zP=tf?tf.fuss-ze:b(g.zPost),HB=v==='S'?box(-ti,.2,uk-.12,b(g.top)+.05):v==='D1'?box(-ti,.09,mn(uk,zP)-.03,mx(zT0,zP+.2)+.08):box(-ti,.09,b(g.top)-.24,b(g.top)+.02);let o='';
 const Pz=(q,f,w)=>{const c=schneid(q,HB);if(c.length<3)return'';let k=po(c,f,0);c.forEach((a,i)=>{const d=c[(i+1)%c.length];if(!Z.amRand(a,d,HB))k+=li([a,d],w)});return k},bt=C.fillOf('beton');
 // Laufplatte und Tritt an dieser Stelle; Belag total über dem Beton
 o+=Pz(re(-ti-.1,-g.off,uk,zT0-B.t),bt,.35);if(B.t>1e-3)o+=Pz(re(-ti-.1,-g.off,zT0-B.t,zT0),'#e8e8e8',.25);
 const tp=T.o.filter(t=>t.r==='platte').find(t=>mn(...t.p.map(q=>q[0]))<=p+1e-6&&mx(...t.p.map(q=>q[0]))>=p-1e-6),pl=tp?[mn(...tp.p.map(q=>q[1]))-ze,mx(...tp.p.map(q=>q[1]))-ze,tp.d0,tp.d1]:null,c=(a,b_,z0,z1,f='#fff',w=.25)=>Pz(re(a,b_,z0,z1),f,w);
 if(pl)o+=c(pl[2],pl[3],pl[0],pl[1],VOLL,.35);if(T.stiel)o+=c(-r,r,zP,b(g.top)-hlMass(sp)[1],ROHR,.35);else if(profil(T))o+=c(-.03,.03,zP,zP+.12)+c(-sp.gd/2,sp.gd/2,zP+.02,b(g.top)-hlMass(sp)[1],'#cfe3f1');
 o+=c(-hlMass(sp)[0]/2,hlMass(sp)[0]/2,b(g.top)-hlMass(sp)[1],b(g.top));
 if(hd){if(T.stiel)o+=c(rohr,-r,.9-hd-.012,.9-hd);if(v!=='D1'){const K=Array.from({length:32},(_,i)=>[rohr+hd/2*Math.cos(i*Math.PI/16),.9-hd/2+hd/2*Math.sin(i*Math.PI/16)]);o+=Pz(K,'#fff',.25)}}
 const Q=[],xz=.09+m(5);
 if(v==='S'){o+=greif(g.el.id,re(-hT,hT,zP,b(g.top)));o+=kette([.2+m(5),0],[0,1],[zP,0,b(g.top)]);o+=linie([-g.off-.3,0],[.2,0],.13,HB,da(3,1.2));return o+tx([-ti,m(1.2)],'Stufenvorderkante',zt(),'',0,0)}
 if(v==='D1'){if(T.stiel)Q.push([[0,HB[2].c-.03],`Pfosten ${mm(sp.pb)}/${mm(sp.pb)} mm`]);if(pl){Q.push([[(pl[2]+pl[3])/2,pl[1]-.015],`Montageplatte ${mm(sp.mb)}/${mm(sp.mh)}/${mm(PLATTE)} mm`]);for(const f of LOCH){const z=pl[0]+(pl[1]-pl[0])*f;o+=linie([r+.02,z],[-r-PLATTE-.07,z],.18,HB,da(3,.8))}Q.push([[-r-PLATTE-.05,pl[0]+(pl[1]-pl[0])*.2],'Dübel: offen (Metallbauer)',!E1(X,'due')])}else Q.push([[-.03,zP+.03],'Befestigung: offen (Metallbauer)',!E1(X,'due')]);
  Q.push([[-g.off-.06,uk+.04],'Laufplatte Beton, Rand frei halten']);o+=kette([-ti-m(6),0],[0,1],[uk,...(pl?[pl[0],pl[1]]:[zP]),zT0].filter((q,i,A)=>!i||q-A[i-1]>.004));o+=kette([0,HB[3].c*-1-m(6)],[1,0],[-g.off,-hT,hT].filter((q,i,A)=>!i||q-A[i-1]>.002));return o+zeiger(Q,xz)}
 Q.push([[hlMass(sp)[0]*.3,b(g.top)-hlMass(sp)[1]/2],sp.hl==='ohne'?'Abschluss 20/10 mm':'Handlauf '+HL[sp.hl]]);if(T.stiel)Q.push([[0,b(g.top)-.12],`Pfosten ${mm(sp.pb)}/${mm(sp.pb)} mm`]);
 if(hd){Q.push([[rohr+hd*.2,.9-hd*.7],`Handlauf rund Ø ${mm(hd)} mm`]);Q.push([[-r-.02,.9-hd-.006],T.stiel?'Halter: Form offen (Metallbauer)':'Halter am Glas: offen (Metallbauer)',1]);o+=kette([0,b(g.top)+m(6)],[1,0],[rohr-hd/2,rohr+hd/2,-hT])}
 return o+zeiger(Q,xz)}
function zFuss(X){if(X.st)return zQuerT(X,'D1');const x=X.h,{g,T}=x,s=stellen(x).p,sp=T.s,pl=platteAn(g,sp),innen=g.mont==='seit',ti=innen?.2:mn(.3,g.wP+.2),ta=innen?mn(.45,g.wP+.12):.09,zl=mn(pl?pl[0]:9e9,g.zPost,innen?g.base-.04:9e9)-.07,zh=mx(g.zP,g.base,g.zPost+.12)+.14,HB=box(-ti,ta,zl-g.base,zh-g.base),D=quer(x,s,ti+.1,ta+.1);
 let o=DP.schnitt(D,g.base,HB,.0);const b=z=>z-g.base,hi=hinter(x,s,D),Q=[],r=innen?1:-1,voll=(a,c,z0,z1,f)=>{const q=schneid(re(a,c,b(z0),b(z1)),HB);return q.length<3?'':po(q,f,.35)};
 // Pfosten (Rohr) hell, Montageplatte voll geschnitten: vor Beton und Dämmung gut zu sehen
 if(T.stiel)o+=voll(-sp.pb/2,sp.pb/2,g.zPost,zh+.1,ROHR);if(pl)o+=voll(mn(pl[2],pl[3]),mx(pl[2],pl[3]),pl[0],pl[1],VOLL);
 if(profil(T))Q.push([[-.02,b(g.zPost+.05)],`Glashalterung ${mm(.03+halterTief(g))}/${mm(.12)} mm`]);
 else if(T.stiel)Q.push([[0,b(zh-.05)],`Pfosten ${mm(sp.pb)}/${mm(sp.pb)} mm`]);
 if(pl){Q.push([[(pl[2]+pl[3])/2,b(pl[1]-.015)],`Montageplatte ${mm(sp.mb)}/${mm(sp.mh)}/${mm(PLATTE)} mm${dist(g)}`]);
  // Dübelachsen: Lage nach der Platte, Art und Länge gibt der Metallbauer an
  for(const f of LOCH){const z=b(pl[0]+(pl[1]-pl[0])*f);o+=linie([-r*(sp.pb/2+.02),z],[r*(sp.pb/2+PLATTE+(innen?g.ueb:0)+.07),z],.18,HB,da(3,.8))}Q.push([[r*(sp.pb/2+PLATTE+(innen?g.ueb:0)+.05),b(pl[0]+(pl[1]-pl[0])*.2)],'Dübel: offen (Metallbauer)',!E1(X,'due')])}
 else Q.push([[r*.03,b(g.zPost+.03)],'Befestigung: offen (Metallbauer)',!E1(X,'due')]);
 if(hi&&!/beton|mauer|ziegel/.test(hi.mat))Q.push([[r*(sp.pb/2+PLATTE+.02),b(pl?pl[1]-.05:g.zPost+.08)],`durch Dämmung ${cm(hi.t)} cm: offen`,1]);
 if(g.t&&g.hP<.01&&!innen)Q.push([[-sp.pb/2-PLATTE-.012,b(g.base)-.02],'Randabschluss Belag: '+(E1(X,'rab')||'offen'),!E1(X,'rab')]);
 if(g.hP>.02)Q.push([[innen?mn(ta,g.wP)*.6:-sp.pb/2-.06,b(g.zP)+.012],'Abdeckung Brüstung, nicht durchbohren']);
 if(sp.art==='glas')Q.push([[0,b(zh-.02)],`Glas VSG ${mm(sp.gd)} mm`]);
 o+=zeiger(Q,innen?-ti-m(5):ta+m(5),innen?-1:1);
 // Masse: Platte, Abstand zum Bauteil, Füllung über Belag bzw. Abdeckung
 const xk=innen?ta+m(6):-ti-m(6);o+=kette([xk,0],[0,1],[b(g.zPost),...(pl?[b(pl[0]),b(pl[1])]:[]),0,...(g.hP>.02?[b(g.zP)]:[]),...(T.felder.length&&!profil(T)&&T.zF<zh?[b(T.gurt?T.zF-.03:T.zF)]:[])]);
 o+=kette([0,b(zl)-m(6)],[1,0],innen?(profil(T)?[-.03,halterTief(g)]:[-sp.pb/2,sp.pb/2,-g.off-g.wP]):[...(pl?[-sp.pb/2-PLATTE]:[-g.off]),-sp.pb/2,sp.pb/2]);
 return o+Z.kote(innen?-ti+m(6):-ti+m(8),0,{t:kz(g.base)})}
// Montageplatte von vorn 1:5. Das Lochbild gibt der Metallbauer an: die Kreuze zeigen nur, dass gebohrt wird, ohne Mass
const VOLL='#4b5157',ROHR='#e3e7ea',LOCH=[.18,.82];
function zPlatte(X){const x=X.h,{g,T}=x,sp=T.s,pl=!X.st&&T.stiel&&platteAn(g,sp);if(!pl)return null;const innen=g.mont==='seit',b=z=>z-g.base,B=sp.mb/2,p=sp.pb/2,zl=mn(pl[0],g.zPost)-.06,zh=pl[1]+.1,HB=box(-.15,.15,b(zl),b(zh)),R=(a,c,z0,z1,f,w)=>{const q=schneid(re(a,c,b(z0),b(z1)),HB);if(q.length<3)return'';let k=po(q,f,0);q.forEach((v,i)=>{const d=q[(i+1)%q.length];if(!Z.amRand(v,d,HB))k+=li([v,d],w)});return k};let o='';
 if(innen)o+=R(-1,1,g.base,g.zP,'#f1f1f1',.18);else{const zd=g.t?g.t.zd:g.base;o+=R(-1,1,g.zu,zd,'#f1f1f1',.25)+(zd<g.zP-.002?R(-1,1,zd,g.zP,'#fafafa',.18):'')}
 o+=R(-B,B,pl[0],pl[1],'#b9c0c6',.35)+R(-p,p,g.zPost,g.top,ROHR,.35);const K=[];
 for(const sx of [-1,1])for(const f of LOCH){const c=[sx*(B+p)/2,b(pl[0]+(pl[1]-pl[0])*f)],e=.012;K.push(c);o+=li([[c[0]-e,c[1]],[c[0]+e,c[1]]],.25)+li([[c[0],c[1]-e],[c[0],c[1]+e]],.25)}
 const zd=g.t?g.t.zd:g.base;
 return o+kette([0,b(zl)-m(6)],[1,0],[-B,-p,p,B])+kette([-.15-m(6),0],[0,1],[...(!innen&&g.zu>zl?[b(g.zu)]:[]),b(pl[0]),b(pl[1]),...(zd>pl[1]+.004&&zd<zh?[b(zd)]:[])])+
  zeiger([[[p*.4,b(zh-.03)],`Pfosten ${mm(sp.pb)}/${mm(sp.pb)} mm`],[[B-.004,b((pl[0]+pl[1])/2)],`Montageplatte ${mm(sp.mb)}/${mm(sp.mh)}/${mm(PLATTE)} mm`],[K[2],'Lochbild: '+(E1(X,'loch')||'offen (Metallbauer)'),!E1(X,'loch')]],.15+m(5))}
const E1=(X,k)=>(X.E.txt||{})[k];
function zHand(X){if(X.st)return zQuerT(X,'D2');const x=X.h,{g,T}=x,s=stellen(x).p,sp=T.s,[hb,hh]=hlMass(sp),ti=.12,ta=.12,b=z=>z-g.top,HB=box(-ti,ta,-.2,.02);let o=DP.schnitt(quer(x,s,ti,ta),g.top,HB,0);const Q=[[[hb*.3,-hh/2],sp.hl==='ohne'?'Abschluss 20/10 mm':'Handlauf '+HL[sp.hl]]];if(T.stiel)Q.push([[0,-hh-.06],`Pfosten ${mm(sp.pb)}/${mm(sp.pb)} mm`],[[sp.pb/2-.003,-hh-.001],'Schweissnaht: '+(E1(X,'naht')||'offen'),!E1(X,'naht')]);
 else if(sp.art==='glas')Q.push([[0,-hh-.06],`Glas VSG ${mm(sp.gd)} mm`],[[sp.gd/2,-hh-.002],'Einlage Glas/Profil: '+(E1(X,'dicht')||'offen'),!E1(X,'dicht')]);
 return o+zeiger(Q,ta+m(4))+kette([-hb/2,m(6)],[1,0],[0,hb])+kette([-ti-m(1),0],[0,1],[-hh,0])+Z.kote(-ti-m(15),0,{t:kz(g.top)})}
// waagrechter Schnitt um den Punkt p (Welt), Blick von oben; Rahmen h halbe Breite
function zWaag(X,x,p,HF,masse){const z=x.T.zF+(x.T.zT-x.T.zF)*.5,a=-Math.atan2(x.g.u[1],x.g.u[0]),L=q=>rot(sub(q,p),a),HB=box(...HF);let o=randLinien(X,L,HB)+DP.grund({r:X.r,L},HB);
 for(const y of X.G)for(const lage of [0,1,2])for(const q of waagrecht(y,z)){const st=q.unter?0:q.ueber?2:1;if(st!==lage)continue;const v=schneid(q.p.map(L),HB);if(v.length<3)continue;
  if(st===2){if(q.r!=='handlauf')continue;v.forEach((c,i)=>{const d=v[(i+1)%v.length];if(!Z.amRand(c,d,HB))o+=li([c,d],.13,da(2,1))})}
  else o+=po(v,st?q.m==='glas'?'#cfe3f1':q.m==='holz'?C.fillOf('holz'):'#555':'#fff',st?.35:.13)}
 return o+masse(L,HB)}
function zEcke(X){const c=X.ecke;if(!c)return null;const {x,s}=c,{g,T}=x,k=s?-1:1,HF=[s?-.42:-.13,s?.13:.42,-.3,.3];
 return zWaag(X,x,P(g,s),HF,L=>{const n=L(add(P(g,s),g.n))[1],pb=(s?g.e1:g.e0).pb||0,st=stab(T,s,.4).map(v=>v-s),Q=[],yk=n*m(8)+n*.06;let o='';const w=k*(s?-1:1);
  const A=[...(pb?[-pb/2,pb/2]:[0]),...st].sort((a,b)=>a-b);if(A.length>1)o+=kette([0,yk],[1,0],A);Q.push([[0,0],pb?`Eckpfosten ${mm(pb)}/${mm(pb)} mm, einer für beide`:'Glas/Füllung, Stoss auf Gehrung: '+(E1(X,'eck')||'offen'),!pb&&!E1(X,'eck')]);if(T.s.art==='glas')Q.push([[k*.2,0],`Glas VSG ${mm(T.s.gd)} mm`]);else if(st.length)Q.push([[st[k>0?0:st.length-2]+T.s.sb/2,0],`Stab ${mm(T.s.sb||T.s.ed)} mm`]);
  Q.push([[k*.3,n*hlMass(T.s)[0]/2],(T.s.hl==='ohne'?'Abschluss':'Handlauf')+' darüber, Gehrung']);return o+zeiger(Q,HF[1]+m(5))})}
// Kanten der Stäbe nahe bei s
const stab=(T,s,e)=>T.o.filter(t=>t.k==='strich').flatMap(t=>t.seg.filter(q=>Math.abs(q[0]-q[2])<1e-6&&Math.abs(q[0]-s)<e).flatMap(q=>[q[0]-t.w/2,q[0]+t.w/2]));
function zPfosten(X){const x=X.h,{g,T}=x,s=stellen(x).p,HF=[-.2,.3,-.22,.16].map((v,i)=>v);if(rot(g.n,-Math.atan2(g.u[1],g.u[0]))[1]<0)[HF[2],HF[3]]=[-.16,.22];
 return zWaag(X,x,P(g,s),HF,L=>{const n=L(add(P(g,s),g.n))[1],sp=T.s,st=stab(T,s,.29).map(v=>v-s).filter(v=>v>HF[0]&&v<HF[1]),Q=[];let o='';const G=scheiben(T).flat().map(v=>v-s).filter(v=>Math.abs(v)<.15),A=[...(T.stiel?[-sp.pb/2,sp.pb/2]:[]),...st,...G].sort((a,b)=>a-b);if(A.length>1)o+=kette([0,n*(.08+m(6))],[1,0],A);
  if(T.stiel)Q.push([[0,0],`Pfosten ${mm(sp.pb)}/${mm(sp.pb)} mm`]);const pl=platteAn(g,sp);if(pl)Q.push([[sp.mb*.4,n*(pl[2]+pl[3])/2],`Montageplatte ${mm(sp.mb)}/${mm(sp.mh)}/${mm(PLATTE)} mm${dist(g)} darunter`]);
  if(sp.art==='glas'){Q.push([[.22,0],`Glas VSG ${mm(sp.gd)} mm`]);const kl=T.o.some(t=>t.r==='klemme');if(kl)Q.push([[sp.pb/2+.03,n*(sp.gd/2+.004)],'Glasklemme 45/45 mm: '+(E1(X,'klem')||'Typ offen'),!E1(X,'klem')])}else if(st.length)Q.push([[mx(...st)-sp.sb/2||0,0],`${ART[sp.art]} ${mm(sp.sb||sp.ed)} mm`]);
  if(profil(T))Q.push([[.25,-n*.027],'Glashalterung darunter']);Q.push([[.27,-n*hlMass(sp)[0]/2],sp.hl==='ohne'?'Abschluss darüber':'Handlauf darüber']);return o+zeiger(Q,HF[1]+m(5))})}
function zWand(X){const w=X.wand;if(!w)return null;const {x,s}=w,{g,T}=x,k=s?1:-1,HF=[k>0?-.32:-.22,k>0?.22:.32,-.25,.2];
 return zWaag(X,x,P(g,s),HF,L=>{const n=L(add(P(g,s),g.n))[1],pb=T.stiel?T.s.pb:0,st=stab(T,s,.31).map(v=>v-s).filter(v=>v>HF[0]&&v<HF[1]),A=[...(w.frei>.002?[k*w.frei]:[]),0,...(pb?[-k*pb]:[]),...st].sort((a,b)=>a-b),Q=[[[k*(w.frei+.002),0],w.frei<.004?'stösst an die Wand, Anschluss: '+(E1(X,'wan')||'offen'):`${cm(w.frei)} cm frei zur Wand, Anschluss: `+(E1(X,'wan')||'offen'),!E1(X,'wan')]];let o=A.length>1?kette([0,n*(.07+m(6))],[1,0],A):'';if(pb)Q.push([[-k*pb/2,0],`Endpfosten ${mm(pb)}/${mm(pb)} mm`]);return o+zeiger(Q,HF[1]+m(5))})}

/* ================= 6. Ansichten anmelden ================= */
const TIT={G:'Grundriss',A:'Ansichten',S:'Schnitt S',D1:'Detail 1 Befestigung',D2:'Detail 2 Handlauf',D3:'Detail 3 Ecke, waagrecht',D4:'Detail 4 Feld, waagrecht',D5:'Detail 5 Wandanschluss, waagrecht',D6:'Detail 6 Montageplatte, Ansicht'},ZF={G:zGrund,A:zAnsicht,S:zSchnitt,D1:zFuss,D2:zHand,D3:zEcke,D4:zPfosten,D5:zWand,D6:zPlatte};
const ansichten=X=>X.st?['G','A','S','D1','D2']:['G','A','S','D1','D2',...(X.ecke?['D3']:[]),'D4',...(X.wand?['D5']:[]),...(X.h.T.stiel&&platteAn(X.h.g,X.h.T.s)?['D6']:[])];
const spalt=k=>{const i=String(k||'').lastIndexOf('.');return[k.slice(0,i),k.slice(i+1)]},eintraege=()=>(C.M.dp||[]).filter(E=>E.t==='g');
const sc=(X,v)=>v==='G'?scG(X):v==='A'?scA(X):v==='S'?20:5;
let ED=null;const UM={};
const greif=(id,Q)=>{if(!ED)return'';(UM[ED][id]=UM[ED][id]||[]).push(Q);return C.blattEdit.flaeche(id,Q)};
// Masse und Text auf allen Zeichnungen des Blatts gleich gross, auch im Grundriss 1:50
const gr=f=>{const g=Z.gross;Z.gross=1;try{return f()}finally{Z.gross=g}};
function zeichne(a,offen){const Wd=C.svg.clientWidth,Hd=C.svg.clientHeight,k0=offen?'':`<rect width="${Wd}" height="${Hd}" fill="#fff"/><defs>${C.patDefs()}</defs>`,[id,v]=spalt(a),E=DP.eintrag(id),X=E&&lage(E),o=gr(()=>X&&ZF[v]&&ZF[v](X));
 return k0+(o||`<text x="${Wd/2}" y="${Hd/2}" text-anchor="middle" font-size="${f1(C.T(3.5))}" font-family="${C.FONT}" fill="#c00">Geländer nicht mehr im Modell</text>`)}
let RK=null;H.view.push(vm=>{if(vm!=='gp')return false;C.svg.innerHTML=RK?zeichne(RK)+C.blattEdit.erg('gp',RK):'';return true});
const name=E=>{const X=lage(E);if(!X)return'Geländer';if(X.st)return`Geländer Treppe ${X.st.id} ${X.lv.name} ${X.h.el.seite==='l'?'links':'rechts'}, ${ART[X.h.T.s.art]}`;const r=C.M.rooms.find(q=>q.lv===X.lv.id&&q.poly&&C.inPoly(P(X.h.g,X.h.g.L/2,-.7-X.h.g.wP),q.poly)),A=[...new Set(X.G.map(x=>ART[x.T.s.art]))];return'Geländer '+(r&&r.name?r.name+' ':'')+X.lv.name+(zuege().filter(L=>L[0].lv===X.lv.id).length>1&&!r?' ('+X.h.el.id+')':'')+', '+A.join(' / ')};
H.vpx.push({k:'gp',sc:20,list:()=>eintraege().flatMap(E=>{const X=lage(E);return X?ansichten(X).map(v=>['gp:'+E.id+'.'+v,name(E)+': '+TIT[v]]):[]}),title:a=>TIT[spalt(a)[1]],setup(a){RK=a;C.viewMode='gp';C.pv.cx=0;C.pv.cy=0}});
{const VX=C.VX,o0=VX.vpOut;VX.vpOut=()=>{RK=null;if(o0)o0()}}
H.views.gp={sc:20,title:a=>TIT[spalt(a)[1]],hdr:()=>'Geländerplan',open:a=>oeffne(a),prep(){},render(){}};
function oeffne(a){const E=DP.eintrag(spalt(a)[0]),X=E&&lage(E);if(!X)return;C.M.cur=X.lv.id;(C.setView||window.__cad.setView)('plan');C.select(X.h.el.id);C.renderPlan()}

/* ================= 6b. Bearbeiten auf dem Blatt (mod/blattedit.js) ================= */
// Klick wählt das Geländer, rechts stehen dieselben Felder wie im Grundriss. In den Ansichten: Griffe an den Enden (Länge) und oben (Höhe).
let DR=null,RI=1;
const r4=v=>Math.round(v*1e4)/1e4,griff=(id,p)=>{const q=C.W2S(p);return`<rect data-gpg="${id}" x="${f1(q[0]-5)}" y="${f1(q[1]-5)}" width="10" height="10" rx="2" fill="#0a84ff" stroke="#fff" stroke-width="1.5" style="cursor:move"/>`};
C.blattEdit.an('gp',{sc:20,mitte:()=>[0,0],titel:a=>{const E=DP.eintrag(spalt(a)[0]);return(E?name(E):'Geländer')+' · '+TIT[spalt(a)[1]]},blatt:a=>DP.blattVon(spalt(a)[0]),
 box(a){const X=lage(DP.eintrag(spalt(a)[0])||{}),k=X?sc(X,spalt(a)[1]):20,r=C.renderVP({id:'_gpb'+a,v:'gp:'+a,sc:k}),f=1000/k;return[r.x0/f,-(r.y0+r.h)/f,(r.x0+r.w)/f,-r.y0/f]},
 zeichne(a){ED=a;UM[a]={};try{return zeichne(a,true)}finally{ED=null}},
 akt(a){const [id,v]=spalt(a),E=DP.eintrag(id),X=E&&lage(E);return{E,v,X:X?{pts:Object.values(UM[a]||{}).flat(2),S:[],lv:X.lv.id,r:{lv:X.lv.id,poly:[[0,0]]}}:null}},
 ankPkt:()=>null,kote:a=>/\.(A|S)$/.test(a),ansichten(a){const E=DP.eintrag(spalt(a)[0]),X=E&&lage(E);return X?ansichten(X).map(v=>[E.id+'.'+v,TIT[v]]):[]},ort:()=>null,umriss:(a,id)=>UM[a]&&UM[a][id],
 sig(S,f){const g=Z.sig(S)===S.dps;f();if(g)S.dps=Z.sig(S)},los(){DR=null},
 runter(e,p){for(const t of document.elementsFromPoint(e.clientX,e.clientY)){const h=t.closest&&t.closest('#beakt [data-gpg]');if(!h)continue;const i=h.dataset.gpg.lastIndexOf(':'),el=C.findAny(h.dataset.gpg.slice(0,i));if(!el)return false;DR={k:h.dataset.gpg.slice(i+1),el,g:C.gelGeo(el),p,h};return true}return false},
 bewegt(e,p){if(!DR)return false;const v=DR.k==='h'?p[1]-DR.p[1]:p[0]-DR.p[0],d=e.altKey?r4(v):Math.round(v*200)/200,s=C.pv.s,g=DR.g;DR.d=d;DR.h.setAttribute('transform',DR.k==='h'?`translate(0 ${f1(-d*s)})`:`translate(${f1(d*s)} 0)`);
  C.say(DR.k==='h'?'Höhe '+C.fm(g.top-g.base+d)+' m':'Länge '+C.fm(g.L+d*RI*(DR.k==='b'?1:-1))+' m');return true},
 hoch(){if(!DR)return false;const {k,el,d,g}=DR;DR=null;if(!d){C.blattEdit.neu();return true}if(k==='h')el.h=r4(mx(.1,g.top-g.base+d));else{const q=add(el[k],mul(g.u,d*RI)),o=k==='a'?el.b:el.a;if(len(sub(q,o))<.2){C.blattEdit.neu();return true}el[k]=q.map(v=>Math.round(v*1e5)/1e5)}
  C.commit();C.say('Geländer geändert, auch in Grundriss, Schnitt und 3D.');C.blattEdit.neu();return true}});

/* ================= 7. Angaben und Stückliste ================= */
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Geländer nicht mehr im Modell.'];const {g,T}=X.h,s=T.s,A=blk('Geländer'),N=[],lw=x=>x.g.L*Math.hypot(1,x.T.m||0)/* Länge in der Steigung */,B=X.st&&C.STX.bau(X.st),hd=X.st&&X.st.hl&&X.st.hl[g.el.seite]?B.hd:0,mehr=f=>[...new Set(X.G.map(f))].join(' / ');
 z(A,'fue','Füllung',mehr(x=>{const s=x.T.s;return ART[s.art]+(s.art==='glas'?' VSG '+mm(s.gd)+' mm':s.art==='stak'?' '+mm(s.sb)+'/'+mm(s.sb)+' mm, licht max. '+cm(mx(0,...X.G.map(y=>y.T.licht||0)))+' cm':'')}));
 z(A,'tra','Tragwerk',mehr(x=>x.T.stiel?`Pfosten ${mm(x.T.s.pb)}/${mm(x.T.s.pb)} mm, Abstand max. ${C.fm(x.T.s.pa)} m`:'ohne Pfosten, unten eingespannt'));z(A,'han','Handlauf',hd?`rund Ø ${mm(hd)} mm, OK 90 cm, 5 cm frei zum Lauf`:mehr(x=>HL[x.T.s.hl]));
 z(A,'hoe',X.st?'Höhe ab Stufenvorderkante':'Höhe ab OK Belag',mehr(x=>C.fm(x.g.top-x.g.base)+' m'));z(A,'mon','Montage',X.st?'seitlich an der Laufplatte':mehr(x=>MONT[x.g.mont]||x.g.mont));const pl=platteAn(X.st?g.flach:g,s);if(T.stiel)z(A,'pla','Montageplatte',pl?`${mm(s.mb)}/${mm(s.mh)}/${mm(PLATTE)} mm${dist(g)}`:'');
 const F=blk('Ausführung');z(F,'mat','Material','');z(F,'ofl','Oberfläche, Farbe',mehr(x=>FARBE[x.T.s.fa][0]));if(s.art==='glas'){z(F,'gla','Glastyp, Kanten','');if(profil(T)||!T.stiel)z(F,'dicht','Einlage Glas/Profil','')}
 if(T.o.some(t=>t.r==='klemme'))z(F,'klem','Glasklemmen','');z(F,'due','Dübel, Anker','');if(!X.st&&T.stiel&&platteAn(g,s))z(F,'loch','Lochbild Montageplatte','');if(T.stiel)z(F,'naht','Schweissnähte','');if(hd)z(F,'hal','Halter Handlauf','');if(X.ecke&&!(X.ecke.s?X.ecke.x.g.e1:X.ecke.x.g.e0).pb)z(F,'eck','Eckstoss','');if(X.wand)z(F,'wan','Anschluss an die Wand','');if(g.t&&g.hP<.01)z(F,'rab','Randabschluss Belag','');z(F,'sta','Statik','nach Angabe Ingenieur, 0.8 kN/m (SIA 261)');
 const S=blk('Stückliste'),sum=f=>X.G.reduce((a,x)=>a+f(x),0),teil=(x,r)=>x.T.o.filter(t=>t.r===r),m2=v=>C.fm(v)+' m';z(S,'s1',s.hl==='ohne'?'Abschlussprofil':'Handlauf',m2(sum(lw))+', '+X.G.length+(X.G.length>1?' Stücke':' Stück'));
 {const n=new Map();for(const x of X.G)for(const c of x.T.posten){const f=x.g.treppe&&x.T.o.find(t=>t.r==='pfosten'&&t.p.some(q=>Math.abs(q[0]-c)<=x.T.s.pb/2+1e-6)),h=cm(x.T.zT+(f?x.T.dz(c)-f.fuss:-x.g.zPost));n.set(h,(n.get(h)||0)+1)}if(n.size)z(S,'s2','Pfosten',n.size>2?sum(x=>x.T.posten.length)+' Stück, '+cm(mn(...[...n.keys()].map(Number))/100)+' bis '+cm(mx(...[...n.keys()].map(Number))/100)+' cm':[...n].map(([h,k])=>k+' × '+h+' cm').join(', '))}
 {const n=sum(x=>teil(x,'platte').length);if(n)z(S,'s3','Montageplatten',n+' Stück')}{const n=sum(x=>x.T.s.art==='stak'?x.T.o.filter(t=>t.k==='strich').reduce((a,t)=>a+t.seg.length,0):0);if(n)z(S,'s4','Staketen',n+' × '+cm(T.zT-T.zF)+' cm')}
 {const n=new Map();for(const x of X.G)for(const t of teil(x,'glas')){const a=t.p.map(q=>q[0]),b=t.p.map(q=>q[1]),k=cm(mx(...a)-mn(...a))+'/'+cm(mx(...b)-mn(...b)-Math.abs((x.T.m||0)*(mx(...a)-mn(...a))))+(Math.abs(x.T.m||0)>.01?' schräg '+cm(Math.abs(x.T.m))+' %':'');n.set(k,(n.get(k)||0)+1)}if(n.size)z(S,'s5','Gläser cm',[...n].map(([k,c])=>c+' × '+k).join(', '))}
 {const v=sum(x=>teil(x,'profil').length?lw(x):0);if(v)z(S,'s6','Glashalterung',m2(v))}{const v=sum(x=>teil(x,'gurt').length?x.T.felder.reduce((a,f)=>a+(f[1]-f[0])*Math.hypot(1,x.T.m||0),0):0);if(v)z(S,'s7','Untergurt',m2(v))}
 N.push('!Muss vor Ort gemessen werden.');const R=X.st?X.G.flatMap(x=>pruefen(x.g.flach).o.filter(q=>!/^hoehe/.test(q.a)).map(q=>q.t)):X.G.flatMap(x=>pruefen(x.g).o.map(q=>q.t));if(X.st){const d=C.gelDreieck(X.h.el);if(d>.1205)R.push(`Öffnung ${cm(d)} cm zwischen Tritt und Untergurt, höchstens 12 cm (SIA 358)`)}for(const x of X.st?[]:X.G)if(x.g.soll>x.g.need+.0005)R.push(`Ansicht ${x.k}: Der Rand davor ist begehbar, nötig ${C.fm(x.g.soll)} m ab Belag (SIA 358 Ziffer 3 12)`);{const S=new Set(X.G.map(x=>x.el.id));for(const c of C.CHK||[])if(S.has(c[2])&&/: (Lücke|Spalt) /.test(c[1])&&!R.some(t=>c[1].includes(t)))R.push(c[1].replace(/\.$/,''))}if(R.length)for(const t of [...new Set(R)])N.push('!'+t+'.');else N.push('SIA 358 und BFU-Fachdokumentation 2.003 eingehalten (Höhe, Öffnungen, Beklettern).');
 {const L=X.G.filter(x=>{if(!x.g.E)return false;const st=stellen(x).p,h=hinter(x,st,quer(x,st,.9,.7));return h&&!/beton|mauer|ziegel/.test(h.mat)});if(L.length)N.push('!Ansicht '+L.map(x=>x.k).join(', ')+': Befestigung liegt vor der Dämmung, thermisch getrennte Konsole festlegen.')}
 return N}
// Aufteilung: Grundriss oben links, die übrigen Zeichnungen und die Tabelle dicht gepackt, das 3D füllt den grössten freien Platz.
// Mehrere feste Reihenfolgen werden probiert (kein Zufall: gleiches Modell, gleiches Blatt), das kleinste Format mit einem 3D ab 20 cm gewinnt.
function teilen(E,V,b3,th){const G=7,TW=176;let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,T={k:'T',w:TW,h:th},rest=[...V.slice(1),T],O=[rest,...[o=>o.w*o.h,o=>o.h,o=>o.w].map(f=>rest.slice().sort((a,b)=>f(b)-f(a)))];
 while(O.length<260){const L=O[O.length%4].slice();for(let i=L.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[L[i],L[j]]=[L[j],L[i]]}O.push(L)}
 for(const min of b3.fest?[0]:[200,150])for(const f of ['A2','A1','A0']){const [Wb,Hb]=C.shDim({fmt:f}),X0=26,Y0=13,XR=Wb-14,YU=Hb-26,PK=[Wb-200,Hb-86];let best=null;
  const innen=o=>o.x>=X0-.01&&o.y>=Y0-.01&&o.x+o.w<=XR+.01&&o.y+o.h<=YU+.01&&(o.x+o.w<=PK[0]||o.y+o.h<=PK[1]),frei=(o,A)=>innen(o)&&!A.some(r=>r!==o&&o.x<r.x+r.w+G&&r.x<o.x+o.w+G&&o.y<r.y+r.h+G&&r.y<o.y+o.h+G);
  for(const L of O){for(const art of [0,1]){const A=[];let ok=true;for(const v of [V[0],...L,...(b3.fest?[b3]:[])]){let b=null;for(const x of [X0,...A.map(o=>o.x+o.w+G)])for(const y of [Y0,...A.map(o=>o.y+o.h+G)]){const o={...v,x,y},w=art?x+v.w+y*.01:y+v.h+x*.01;if((!b||w<b.w)&&frei(o,A))b={o,w}}if(!b){ok=false;break}A.push(b.o)}
   if(!ok)continue;if(b3.fest)return{A,f};const q={...b3,x:undefined};A.push(q);Z.b3Gross(E,A,f,b3.k);if(q.x===undefined)continue;if(q.w>=min&&(!best||q.w>best.w))best={w:q.w,A}}if(best&&best.w>=400)break}
  if(best){const A=best.A,q=A[A.length-1],R=A.slice(0,-1);for(const [dx,dy] of [[1,0],[0,1]]){let s=0;while(s<200&&frei({...q,x:q.x+dx*(s+2),y:q.y+dy*(s+2)},R))s+=2;q.x+=dx*s/2;q.y+=dy*s/2}return{A,f}}}
 return null}
DP.EX.g={titel:name,gross:1,teilen,planart:'Detailplan',n:['Geländerplan','Geländerpläne'],sc:'1:20 / 1:5',leer:'Noch kein Geländer gezeichnet: Zeichnen › Bauteile › Geländer.',b3:'gp',L:()=>zuege().filter(L=>L.some(e=>{if(e.st)return true;const g=C.gelGeo(e);return g&&g.kind!=='keins'})).map(L=>{const da=eintraege().find(E=>L.some(e=>e.id===E.el));return['g',da?da.el:L[0].id]}),
 vp:E=>{const X=lage(E);return X?ansichten(X).map(v=>['gp:'+E.id+'.'+v,sc(X,v)]):[]},angaben};
DP.LINKS.push(['ge','g','+ Geländer 1:20 / 1:5','Geländerpläne: je Geländer ein Blatt mit Grundriss, Ansichten, Schnitt, Details 1:5 der Befestigung, Stückliste und Prüfung SIA 358. Nochmals klicken führt sie nach.']);

/* ================= 8. 3D-Ausschnitt ================= */
// ganzer Zug: ein Ausschnitt schnitte Handlauf und Glas mitten durch
C.blatt3d.an('gp',{ort(id){const E=DP.eintrag(id),X=E&&lage(E);if(!X)return null;const Q=X.G.flatMap(({g})=>[g.a,g.b].flatMap(p=>[p,add(p,mul(g.n,Math.abs(g.off)+g.wP+.25)),add(p,mul(g.n,X.st?-X.st.w-.1:-.25))])).map(X.L),b=kasten(Q),e=.1,z=X.G.map(x=>x.g);
 const T3=new Set(X.G.flatMap(x=>[x.el.id,x.g.t&&x.g.t.s&&x.g.t.s.id,X.st&&X.st.id]));
 return{lv:X.lv.id,r:null,poly:re(b[0]-e,b[2]+e,b[1]-e,b[3]+e).map(p=>rot(p,-X.a)),z0:mn(...z.map(g=>g.zu))-(X.st?.05:.3),z1:mx(...z.map(g=>g.top+(g.T?mx(0,g.T.dz(g.L)):0)))+.15,flaechen:[],boden:false,mit:id=>T3.has(id),ohne:id=>!T3.has(id)/* nur Geländer, Terrasse bzw. Treppe: Fallrohre und Möbel würden am Rand abgeschnitten */}},
 oeffnen:id=>oeffne(id+'.G'),list:()=>eintraege().filter(lage).map(E=>[E.id,name(E)])});
C.gelPlan2={zuege,lage};
