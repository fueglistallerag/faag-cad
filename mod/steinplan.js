// mod:steinplan – Einteilungsplan für Einsteinmauerwerk 1:50 (Christian 25.12.2026, Vorlage Büro «Aussenwand»: Schichten 2 cm Anlegemörtel,
// n × 25 cm, Ausgleich 22 und 11.5 cm, 2 cm oben; dazu die Rohmasse der Öffnungen). Je Geschoss ein Blatt mit Übersicht und Ansicht je Wand von
// aussen, dazu der Aufbauschnitt 1:20 über die ganze Höhe. Nur, wenn eine Wand mit Einsteinmauerwerk (Porotherm) gezeichnet ist. Steinlängen stehen nicht im Modell: keine Stossfugen.
const C=window.CAD,Z=C.z20,PA=C.planart,{box,kz,cm}=PA,{li,po,re,da,tx,m,rot,zt}=Z,kette=C.detailplan.kette,FA=C.FA,BLAU='#1b2fd0',BRAUN='#a8622a';
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],esc=s=>C.esc(String(s??''));
const winfo=w=>C.infC.get(w.id)||C.info(w),EIN=/^m_(t7|s8)$/,kern=w=>{const t=C.WT[w.type];return t?t.layers.findIndex(l=>EIN.test(l[5]||'')):-1};
const waende=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.ab&&w.ph!=='b'&&!w.arc&&kern(w)>=0),geschosse=()=>C.M.levels.filter(l=>waende(l.id).length);
const buch=i=>i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(39+i);

/* ================= 1. Schichten ================= */
// Vorgaben aus der Bürovorlage, in der Tabelle des Blatts änderbar
const VOR={mu:'2',sh:'25',ag:'22 / 11.5',mo:'2'},zahlen=s=>String(s).split(/[\/;+]/).map(q=>parseFloat(q.replace(',','.'))/100).filter(v=>v>=0);
function vorgabe(E){const t=(E&&E.txt)||{},z=(k,min,max)=>{const v=zahlen(t[k]||VOR[k])[0];return v>=min&&v<=max?v:zahlen(VOR[k])[0]};return{mu:z('mu',0,.05),sh:z('sh',.1,.5),mo:z('mo',0,.05),ag:zahlen(t.ag||VOR.ag).filter(v=>v>.04&&v<.5)}}
// Höhe H roh → Fugen ab Rohdecke: ganze Steine, dann die Ausgleichssteine mit dem kleinsten Rest (jeder höchstens einmal)
function schichten(H,V){const R=H-V.mu-V.mo;if(R<V.sh)return null;let b=null;for(let k=0;k<1<<V.ag.length;k++){const A=V.ag.filter((_,i)=>k>>i&1),s=A.reduce((x,y)=>x+y,0),n=Math.floor((R-s+1e-6)/V.sh);if(n<0||s>R)continue;const r=R-s-n*V.sh;if(!b||r<b.r-.0005||r<b.r+.0005&&A.length<b.A.length)b={n,A,r}}
 if(!b)return null;const F=[0,V.mu];for(let i=1;i<=b.n;i++)F.push(V.mu+i*V.sh);for(const a of b.A)F.push(F[F.length-1]+a);return{...b,F,H,r:b.r<.0005?0:b.r}}

/* ================= 2. Lage einer Wand ================= */
let SP={k:'',m:new Map()};
// Rohhöhe der Wand aus dem Schnitt quer durch die Wand [unten, oben] ab ±0.00, an einer Stelle ohne Öffnung
function hoehe(w,I,k,sg,s,dach){const key=C.VER;if(SP.k!==key)SP={k:key,m:new Map()};const id=w.id+'|'+s.toFixed(2)+(dach?'d':'');if(SP.m.has(id))return SP.m.get(id);const a=mul(I.n,sg),d0=(I.d[k]+I.d[k+1])/2,P=t=>add(C.pt(I,s,d0),mul(a,t)),D=Z.schnittdaten(P(-1),P(1)),z=C.lvOf(w.lv).z+.35;let r=null;
 // unter dem Dach zählt das oberste Mauerstück, auch über einer Öffnung
 const nimm=(a,b)=>{if(!r||b>r[1])r=[a,b]};
 for(const c of D.cuts){const p=c.poly||c.pts;if(p){if(c.mat!=='mauer')continue;const u=[];for(let i=0;i<p.length;i++){const A=p[i],B=p[(i+1)%p.length];if((A[0]-1)*(B[0]-1)<0)u.push(A[1]+(1-A[0])/(B[0]-A[0])*(B[1]-A[1]))}if(u.length>1&&(dach||Math.min(...u)<z)&&Math.max(...u)>z)nimm(Math.min(...u),Math.max(...u))}
  else if(c.mat==='mauer'&&c.u0<1&&c.u1>1&&(dach||c.z0<z)&&c.z1>z)nimm(c.z0,c.z1)}
 // Eine Decke, die über die Wand hinausgeht, trennt das Mauerwerk: die Einteilung geht bis an ihre Unterkante, was darüber steht (Giebel, Kniestock) ist ein eigenes Stück
 const dk=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&!c.pts&&c.u0<1&&c.u1>1&&c.u1-c.u0>I.T+.15&&c.z0>z+1).sort((a,b)=>a.z0-b.z0)[0];if(r&&dk&&r[1]>dk.z0-.001)r=[Math.min(r[0],C.lvOf(w.lv).z-FA),dk.z0,r[1]>dk.z1+.02];
 SP.m.set(id,r);return r}
// Oberkante aus den Stellen: gerade Stücke zusammenfassen, Knicke (First) dort, wo sich die Geraden schneiden, bis an die Wandenden verlängert
function knicke(P,B){if(P.length<3)return P;const st=(a,b)=>(b[1]-a[1])/(b[0]-a[0]),gl=(a,b)=>Math.abs(a-b)<.004,G=[];for(let i=0;i<P.length-1;i++){const k=st(P[i],P[i+1]),g=G[G.length-1];if(g&&gl(g.k,k))g.n++;else G.push({p:P[i],k,n:1})}
 // ein einzelnes Stück zwischen zwei Geraden liegt über dem Knick
 const L=G.filter((g,i)=>g.n>1||i===0||i===G.length-1),z=(g,x)=>g.p[1]+g.k*(x-g.p[0]),o=[[0,z(L[0],0)]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i];if(gl(a.k,b.k)){o.push([b.p[0],z(a,b.p[0])],[b.p[0],b.p[1]]);continue}const x=(b.p[1]-b.k*b.p[0]-a.p[1]+a.k*a.p[0])/(a.k-b.k);if(x>0&&x<B)o.push([x,z(a,x)])}o.push([B,z(L[L.length-1],B)]);return o}
// x von links nach rechts beim Blick von aussen, 0 = linkes Ende des Mauerwerks; z ab OK Rohdecke
function lageW(w,E){const I=winfo(w),k=kern(w),sg=PA.aussen(w),aus=mul(I.n,sg),r=[-aus[1],aus[0]],us=dot(r,I.u)>0?1:-1,lv=C.lvOf(w.lv),K=[];C.wallPieces(w,(i,p)=>{if(i===k)K.push(...p)},{ganz:1});
 // Aussenkante des Mauerwerks, dort wird angelegt
 const dA=[I.d[k],I.d[k+1]].reduce((a,b)=>b*sg>a*sg?b:a),T=K.filter(p=>Math.abs(dot(sub(p,I.a),I.n)-dA)<.02).map(p=>dot(sub(p,I.a),I.u));if(!T.length)return null;const s0=Math.min(...T),s1=Math.max(...T),B=s1-s0,x=s=>us>0?s-s0:s1-s,S=v=>us>0?v+s0:s1-v;
 const O=C.opsOf(w).filter(o=>!o.ab&&o.ph!=='b').map(o=>{const a=x(o.t-o.w/2),b=x(o.t+o.w/2);return{o,a:Math.min(a,b),b:Math.max(a,b),z0:(+o.sill||0)+(o.kind==='tuer'&&!(o.sill>0)?0:FA),z1:(+o.sill||0)+o.h+FA}}).sort((p,q)=>p.a-q.a);
 const letzt=C.M.levels[C.M.levels.length-1].id===lv.id&&C.M.roof&&C.M.roof.typ!=='flach',frei=v=>!O.some(o=>v>o.a-.06&&v<o.b+.06),st=letzt?Array.from({length:17},(_,i)=>.03+(B-.06)*i/16):[B/2],H=[];let ueber=0;
 for(const v of st){let q=v;if(!letzt)for(let i=0;i<20&&!frei(q);i++)q=B*(.05+.9*i/19);if(!letzt&&!frei(q))continue;const h=hoehe(w,I,k,sg,S(q),letzt);if(h){H.push([q,h[0]-lv.z+FA,h[1]-lv.z+FA]);if(h[2])ueber=1}}
 const voll=lv.h-(+lv.db||.28),oben=H.length?knicke(H.map(h=>[h[0],h[2]]),B):[[B/2,C.wandHm(w,voll)]],hm=Math.min(...oben.map(q=>q[1])),hM=Math.max(...oben.map(q=>q[1])),schr=hM-hm>.02;
 // Querwände: Lage hinter der Ansicht
 const Q=C.M.walls.filter(v=>v!==w&&v.lv===w.lv&&!v.ab&&!v.arc).flatMap(v=>{const J=winfo(v);if(Math.abs(dot(J.u,I.u))>.5)return[];const e=[v.a,v.b].find(p=>{const s=dot(sub(p,I.a),I.u),d=dot(sub(p,I.a),I.n);return s>s0-.05&&s<s1+.05&&Math.abs(d)<I.T/2+.3});if(!e)return[];const c=Math.abs(dot(J.n,I.u)),X=[Math.min(...J.d),Math.max(...J.d)].map(d=>x(dot(sub(add(e,mul(J.n,d)),I.a),I.u)));return c<.3?[]:[[Math.min(...X),Math.max(...X)]]}).filter(q=>q[1]>.02&&q[0]<B-.02);
 return{w,I,k,aus,lv,B,O,oben,ueber,schr,hm,hM,Q,sch:schichten(hm,vorgabe(E)),mat:C.MATNAME[C.WT[w.type].layers[k][5]]||'Einsteinmauerwerk',d:C.WT[w.type].layers[k][1]}}
function lage(E){const lv=C.M.levels.find(l=>l.id===E.el);if(!lv)return null;C.joints();const W=waende(lv.id);return W.length?{E,lv,W}:null}
const himmel=a=>{const g=C.GEL&&C.GEL.G?+C.GEL.G().rot||0:0,d=rot(a,g*Math.PI/180),w=(Math.atan2(d[0],d[1])*180/Math.PI+360)%360;return['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'][Math.round(w/45)%8]};

/* ================= 3. Zeichnungen ================= */
function zUebersicht(X,greif){let q='';const P=[];for(const w of C.M.walls)if(w.lv===X.lv.id&&!w.ab){const k=kern(w);C.wallPieces(w,(i,p,mt)=>{if(k>=0?i===k:/^(mauer|beton)/.test(mt.l[0])){q+=po(p,k>=0?'#f4c9c4':'#fff',k>=0?.35:.18);P.push(...p)}})}
 const mi=[0,1].map(i=>(Math.min(...P.map(p=>p[i]))+Math.max(...P.map(p=>p[i])))/2);
 X.W.forEach((w,i)=>{const I=winfo(w),sg=PA.aussen(w),a=mul(I.n,sg),dA=I.d.reduce((p,d)=>d*sg>p*sg?d:p),c=add(C.pt(I,I.L/2,dA),mul(a,m(7)));q+=PA.zeiger(c,mul(a,-1),buch(i))+greif(w.id,[[0,I.d[0]],[I.L,I.d[0]],[I.L,I.d[I.d.length-1]],[0,I.d[I.d.length-1]]].map(([s,d])=>C.pt(I,s,d)))});
 return`<g transform="translate(${-(C.W2S(mi)[0]-C.W2S([0,0])[0])} ${-(C.W2S(mi)[1]-C.W2S([0,0])[1])})">${q}</g>`}
function zWand(X,i,greif){const w=X.W[i],Q=w&&lageW(w,X.E);if(!Q)return'';const {B,O,hm,hM,sch:S,lv}=Q,DK=+lv.db||.28,z0=lv.z-FA;let q='';
 const ob=Q.schr?Q.oben:[[0,hm],[B,hm]];q+=po([[0,0],[B,0],...ob.slice().reverse()],'#fff',.35);
 // Decken und Querwände dahinter gestrichelt
 const EB=!Q.schr&&C.einst.band(w.w||w);q+=li([[0,-DK],[B,-DK]],.18,da())+(Q.schr?'':EB?`<g data-stvor="1">${po(re(0,B,hm,hm+DK),'#fff',.25)}${tx([m(2),hm+DK/2],'Deckenvormauerstein '+cm(EB.t.st)+' cm, h = '+cm(DK),zt(),'',0,zt()*.35)}</g>`:li([[0,hm+DK],[B,hm+DK]],.18,da()));for(const [a,b] of Q.Q)for(const v of [a,b])if(v>.01&&v<B-.01)q+=li([[v,0],[v,hm]],.18,da()).replace(/#111/g,BRAUN);
 // Lagerfugen, an den Öffnungen unterbrochen; unter einer Schräge laufen die ganzen Schichten weiter
 const V=vorgabe(X.E),F=S?S.F.slice(1):[];if(S&&Q.schr){F.length=0;for(let z=V.mu;z<hM-.02;z+=V.sh)F.push(z)}
 const grenze=z=>{if(!Q.schr||z<=hm)return[[0,B]];const o=[];for(let j=0;j<ob.length-1;j++){const [a,za]=ob[j],[b,zb]=ob[j+1];if(za<z&&zb<z)continue;const s=Math.abs(zb-za)<1e-9?a:a+(z-za)/(zb-za)*(b-a);o.push(za>=z&&zb>=z?[a,b]:za>=z?[a,s]:[s,b])}return o};
 let fu='';for(const z of F)for(let [a,b] of grenze(z)){for(const o of O)if(o.z0<z-1e-4&&o.z1>z+1e-4&&o.b>a&&o.a<b){if(o.a>a+.001)fu+=li([[a,z],[o.a,z]],.13);a=o.b}if(b>a+.001)fu+=li([[a,z],[b,z]],.13)}q+=`<g data-stfuge="${F.length}">${fu.replace(/#111/g,BLAU)}</g>`;
 for(const o of O){const r=re(o.a,o.b,Math.max(0,o.z0),o.z1),b=(o.b-o.a)/m(1),mm=Math.min(zt(),b/8.5),c=(o.a+o.b)/2,h=(o.z1-Math.max(0,o.z0))/m(1);const an=(L=>L&&L.as?L.b:0)(C.leibO(o.o)||C.ansF(o.o));q+=po(r,'#fff',.35)+(an?`<g data-stans="${esc(o.o.id)}">${li([[o.a+an,Math.max(0,o.z0)],[o.a+an,o.z1]],.18)+li([[o.b-an,Math.max(0,o.z0)],[o.b-an,o.z1]],.18)}</g>`:'')+greif(o.o.id,r);
  if(h>mm*4.6){const t=(z,s,dy)=>tx([c,z],s,mm,' text-anchor="middle"',0,dy);q+=t(o.z1,'UK '+kz(z0+o.z1),mm*1.3)+t((Math.max(0,o.z0)+o.z1)/2,esc(o.o.nr||'')+' '+cm(o.b-o.a)+'/'+cm(o.z1-o.z0),mm*.35)+t(Math.max(0,o.z0),'OK '+kz(z0+Math.max(0,o.z0)),-mm*.6)}}
 q+=greif(w.id,re(0,B,-.02,.12));
 // Masse: Öffnungen und Länge unten, Schichten rechts, Rohhöhe links
 const y=-DK-m(6);q+=kette([0,y],[1,0],[0,...O.flatMap(o=>[o.a,o.b]),B])+(O.length?kette([0,y-m(zt()+5)],[1,0],[0,B]):'');
 if(S&&!Q.schr){const f=S.F,g=f[1+S.n],T=[0,f[1],g,...f.slice(2+S.n),hm],xr=B+m(8);q+=kette([xr,0],[0,1],T,(...a)=>undefined);q+=`<text data-ststapel="1" transform="translate(${C.W2S([B+m(8+zt()+4.5),(f[1]+g)/2]).map(v=>v.toFixed(1)).join(',')}) rotate(-90)" text-anchor="middle" font-size="${C.T(zt()).toFixed(1)}" font-family="${C.FONT}" fill="${C.massF()}">${S.n} × ${cm(V.sh)}</text>`+kette([B+m(8+2*zt()+8),0],[0,1],EB?[0,hm,hm+DK]:[0,hm]);
  if(S.r)q+=tx([B+m(3),hm],'Rest '+cm(S.r)+' cm',zt(),' fill="#d00000"',0,-1.6)}
 else q+=kette([B+m(8),0],[0,1],[0,Q.oben[Q.oben.length-1][1]]);
 if(Q.schr)q+=kette([-m(26),0],[0,1],[0,Q.oben[0][1]]);
 return q+Z.kote(-m(9),0,{voll:1,unter:1,t:kz(z0)})+(Q.schr?'':Z.kote(-m(9),hm,{voll:1,t:kz(z0+hm)}))}

/* ================= 3b. Aufbauschnitt 1:20 ================= */
// Christian 26.12.2026: zur Einteilung «ein Detail 1:20 mit dem genauen Aufbauschnitt über die ganze Höhe»: einmal durch die volle Wand, einmal durch ein
// Fenster. Geschnitten wird das Modell, die Lagerfugen kommen aus der Einteilung. Wand: gerade Oberkante zuerst, mit Fenster zuerst
function schnittWand(X){const L=X.W.map(w=>({w,Q:lageW(w,X.E)})).filter(q=>q.Q&&q.Q.sch),F=q=>q.Q.O.find(o=>o.o.kind==='fenster'),g=L.filter(q=>!q.Q.schr),b=g.find(F)||g[0]||L[0];if(!b)return null;const {Q}=b,fr=v=>!Q.O.some(o=>v>o.a-.25&&v<o.b+.25)&&!Q.Q.some(([a,c])=>v>a-.3&&v<c+.3);
 let voll=null;for(let i=0;i<40&&voll==null;i++){const v=Q.B/2+(i%2?1:-1)*Math.ceil(i/2)*Q.B/42;if(v>.3&&v<Q.B-.3&&fr(v))voll=v}const f=F(b);return{...b,voll,f,fx:f?(f.a+f.b)/2:null}}
// Deckenrand angeschrieben (Christian 26.12.2026: «Detail Einsteinmauerwerk Deckenanschluss»), dazu Verputz innen und aussen
function deckenrand(EB,{TT,hm,DK,o,z,w,HB}){const {st,wd,au}=EB.t,pz=C.d20.putz(w),T=TT,zM=hm+DK,L=[[T-st/2,'Deckenvormauerstein '+cm(st)],[au+wd/2,'Deckenstirndämmung '+cm(wd)],[au/2,'Auflager Betondecke '+cm(au)]];let q='<g data-stdecke="1">';
 const fahne=(p,zt_,t)=>li([p,[p[0]+.02,zt_],[T+.07,zt_]],.13)+po(Array.from({length:10},(_,i)=>[p[0]+.006*Math.cos(i*Math.PI/5),p[1]+.006*Math.sin(i*Math.PI/5)]),'#111',0)+tx([T+.08,zt_],esc(t),zt(),'',0,zt()*.35);
 L.forEach(([x,t],i)=>q+=fahne([x,hm+DK*(.78-.28*i)],zM+.24-i*.1,t));// über der Decke, ein Vordach darunter läuft nicht durch die Schrift
 const oo=o&&o.o,A=oo&&(C.leibO(oo)||C.ansF(oo));if(A&&A.as){const u=(+oo.sill||0)+oo.h+FA-(oo.kind==='tuer'?C.tuerO(oo).l:C.lapU(oo))+A.p;q+=fahne([T-st/2,u+C.einst.STURZ/2],u-.1,'Stahltonsturz '+cm(st)+' × '+cm(C.einst.STURZ))+tx([T+.08,u-.2],'nach Angabe Bauingenieur',zt(),'',0,zt()*.35)}
 // Verputz: aussen durchgehend, an der Öffnung bis an den Rahmen; innen bis unter die Decke
 const zo=HB[2].c,zu=-HB[3].c,x=T+pz[1],s0=o?o.z0:null;if(pz[1]>0){if(o){q+=li([[x,Math.max(zu,-.05)],[x,s0-.02]],.13);if(A&&A.as){const u=(+oo.sill||0)+oo.h+FA-C.lapU(oo);q+=li([[Math.abs(A.d0-A.I.d[0]),u],[x,u],[x,zo]],.13)}else q+=li([[x,o.z1],[x,zo]],.13)}else q+=li([[x,Math.max(zu,-.05)],[x,zo]],.13)}
 if(pz[0]>0){const y=-pz[0];for(const [a,b] of o?[[FA,s0-.02],[o.z1,hm]]:[[FA,hm]])if(b-a>.02)q+=li([[y,a],[y,b]],.13)}
 return q+'</g>'+kette([0,zo+m(6)],[1,0],[0,au,au+wd,T])}
function zAufbau(X,art,greif){const G=schnittWand(X);if(!G)return'';const {w,Q}=G,xs=art==='1'?G.voll:G.fx;if(xs==null)return'';const {I,k,aus,lv,B,O,sch:S}=Q,us=dot([-aus[1],aus[0]],I.u)>0?1:-1,TT=Math.abs(I.d[I.d.length-1]-I.d[0]),dI=I.d.reduce((a,b)=>dot(mul(I.n,b),aus)<dot(mul(I.n,a),aus)?b:a),li_=.6,EB=C.einst.band(w),re_=EB?1.15:.35;
 // s-Nullpunkt wie in lageW: linkes Ende des Mauerwerks
 const K=[];C.wallPieces(w,(i,p)=>{if(i===k)K.push(...p)},{ganz:1});const dA=[I.d[k],I.d[k+1]].reduce((a,b)=>dot(mul(I.n,b),aus)>dot(mul(I.n,a),aus)?b:a),T=K.filter(p=>Math.abs(dot(sub(p,I.a),I.n)-dA)<.02).map(p=>dot(sub(p,I.a),I.u)),sP=us>0?xs+Math.min(...T):Math.max(...T)-xs;
 const P=y=>add(C.pt(I,sP,dI),mul(aus,y)),z0=lv.z-FA,DK=+lv.db||.28,zo=lv.h+.55+FA,HB=box(-li_,TT+re_,-DK-.3,Math.max(zo,Q.hM+DK+.5)),D=Z.schnittdaten(P(-li_),P(TT+re_)),v=c=>c.poly?{...c,poly:c.poly.map(q=>[q[0]-li_,q[1]])}:c.pts?{...c,pts:c.pts.map(q=>[q[0]-li_,q[1]])}:{...c,u0:c.u0-li_,u1:c.u1-li_};
 let q=C.detailplan.schnitt({cuts:D.cuts.map(v),items:[]},z0,HB,0);
 // Lagerfugen über die Steinbreite, an der Öffnung unterbrochen; unten und oben das Mörtelbett
 const kd=[I.d[k],I.d[k+1]].map(d=>Math.abs(d-dI)),a=Math.min(...kd),b=Math.max(...kd),o=art==='2'&&G.f,hier=O.find(p=>xs>p.a&&xs<p.b),frei=z=>!hier||z<hier.z0-1e-4||z>hier.z1+1e-4,hz=(()=>{const u=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&!c.pts&&hier&&Math.abs(c.z0-z0-hier.z1)<.02&&c.u0-li_<b-.02&&c.u1-li_>a+.02);return u.length?Math.max(...u.map(c=>c.z1-z0)):0})(),V=vorgabe(X.E);
 let fu='';for(const z of S.F.slice(1))if(frei(z)&&!(hz&&z>hier.z1&&z<hz+.001))fu+=li([[a,z],[b,z]],.18);q+=`<g data-stfuge20="${S.F.length-1}">${fu.replace(/#111/g,BLAU)}</g>`;
 if(EB)q+=deckenrand(EB,{TT,hm:Q.hm,DK,o,z:frei,w,HB});
 // Reste, die der Sturz oder die Brüstung nicht trifft: roher Rand neben der Fuge
 const y=TT+re_+m(7);q+=kette([y,0],[0,1],[...new Set([0,...S.F,Q.schr?S.F[S.F.length-1]:Q.hm].map(z=>+z.toFixed(4)))].sort((p,q)=>p-q))+kette([y+m(zt()+5),0],[0,1],[0,Q.schr?S.F[S.F.length-1]:Q.hm,...(Q.schr?[]:[Q.hm+DK])]);
 if(o)q+=kette([-li_-m(16),0],[0,1],[0,...[o.z0,o.z1].filter(z=>z>.01),Q.schr?S.F[S.F.length-1]:Q.hm]);
 q+=kette([0,-DK-.3-m(6)],[1,0],[0,...I.d.map(d=>Math.abs(d-dI)).filter(d=>d>.004&&d<TT-.004).sort((p,q)=>p-q),TT]);
 q+=Z.kote(-li_-m(5),0,{voll:1,unter:1,t:kz(z0)})+Z.kote(-li_-m(5),FA,{t:kz(lv.z)})+(Q.schr?'':Z.kote(-li_-m(5),Q.hm,{voll:1,t:kz(z0+Q.hm)}));
 return q+greif(w.id,re(a,b,.02,Math.min(1,Q.hm)))+(o?greif(o.o.id,re(a,b,o.z0,o.z1)):'')}

/* ================= 4. Angaben ================= */
function angaben(E,z,blk){const X=lage(E);if(!X)return['!Kein Einsteinmauerwerk mehr in diesem Geschoss.'];const L=X.W.map(w=>lageW(w,E)),ok=L.filter(Boolean),A=blk('Mauerwerk'),N=[],V=vorgabe(E);
 z(A,'st','Stein, Wandstärke',[...new Set(ok.map(q=>q.mat+', '+cm(q.d)+' cm'))].join(' / '));z(A,'mu','Anlegemörtel unten cm',VOR.mu);z(A,'sh','Schichthöhe cm',VOR.sh);z(A,'ag','Ausgleichssteine cm',VOR.ag);z(A,'mo','Mörtel oben cm',VOR.mo);z(A,'sl','Steinlänge, Verband','');{const B=ok.map(q=>C.einst.band(q.w)).find(Boolean),as=ok.some(q=>q.O.some(o=>(C.leibO(o.o)||C.ansF(o.o)||{}).as));z(A,'ls','Sturz aussen',B&&as?'Stahltonsturz '+cm(B.t.st)+' × '+cm(C.einst.STURZ)+' cm bis an den Rahmen, nach Angabe Bauingenieur':'');z(A,'ds','Deckenstirn',B?'Auflager '+cm(B.t.au)+', Dämmung '+cm(B.t.wd)+', Deckenvormauerstein '+cm(B.t.st)+' cm':'')}
 const H=new Map();ok.forEach(q=>{if(q.schr||!q.sch)return;const t='Rohhöhe '+C.fm(q.hm)+' m: '+[cm(V.mu),q.sch.n+' × '+cm(V.sh),...q.sch.A.map(cm),cm(V.mo)].join(' + ')+' cm'+(q.sch.r?', Rest '+cm(q.sch.r)+' cm offen':'');(H.get(t)||H.set(t,[]).get(t)).push(buch(X.W.indexOf(q.w)))});
 for(const [t,B] of H)N.push((/offen/.test(t)?'!':'')+'Ansicht '+B.join(', ')+': '+t+'.');
 // Öffnungen, deren Brüstung oder Sturz nicht auf einer Lagerfuge liegt
 const neb=[];ok.forEach(q=>{if(!q.sch)return;const F=q.schr?Array.from({length:40},(_,i)=>V.mu+i*V.sh):q.sch.F;for(const o of q.O)for(const [n,v] of [['Brüstung',o.z0],['Sturz',o.z1]]){if(v<.03||v>q.hm-.03)continue;/* bis an die Decke: kein Stein darüber, keine Fuge zu treffen */const f=F.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);if(Math.abs(f-v)>.006)neb.push((o.o.nr||'Öffnung '+cm(o.b-o.a))+' '+n+' '+cm(Math.abs(v-f))+' cm '+(v>f?'über':'unter')+' der Fuge')}});
 if(neb.length)N.push('!Nicht auf einer Lagerfuge: '+[...new Set(neb)].join('; ')+'.');if(ok.some(q=>q.ueber))N.push('!Mauerwerk über der Decke (Giebel, Kniestock): Ansicht '+ok.filter(q=>q.ueber).map(q=>buch(X.W.indexOf(q.w))).join(', ')+', Einteilung offen.');if(ok.some(q=>q.schr))N.push('!Unter dem Schrägdach: obere Schichten nach Dachneigung schneiden, Ausgleich offen.');
 {const A=ok.flatMap(q=>q.O).filter(o=>(L=>L&&L.as)(C.leibO(o.o)||C.ansF(o.o)));if(A.length)N.push('Anschlagsteine beidseitig: '+A.map(o=>(o.o.nr||'Tür')+' '+cm((C.leibO(o.o)||C.ansF(o.o)).b)+' cm').join(', ')+'.')}
 N.push('Ansichten von aussen, Rohmasse. Höhen im Bild ab ±0.00.','!Steinhöhen und Ausgleich mit dem Lieferanten prüfen.');return N}

C.planart({t:'e',k:'ep',sc:'1:50',lage,name:E=>'Einteilung Mauerwerk '+(C.lvOf(E.el)||{name:''}).name,bauteil:X=>({id:X.W[0].id,lv:X.lv.id}),
 ansichten:X=>[['G','Übersicht',100],...X.W.map((w,i)=>{return[w.id,'Ansicht '+buch(i)+' '+himmel(mul(winfo(w).n,PA.aussen(w))),50]}),...(G=>G?[...(G.voll!=null?[['S1','Aufbauschnitt Wand '+buch(X.W.indexOf(G.w)),20]]:[]),...(G.f?[['S2','Aufbauschnitt Fenster '+esc(G.f.o.nr||'')+' (Ansicht '+buch(X.W.indexOf(G.w))+')',20]]:[])]:[])(schnittWand(X))],
 zeichne:(X,v,greif)=>/^S[12]$/.test(v)?zAufbau(X,v[1],greif):v==='G'?zUebersicht(X,greif):zWand(X,X.W.findIndex(w=>w.id===v),greif),
 L:()=>geschosse().map(l=>['e',l.id]),n:['Einteilungsplan','Einteilungspläne'],leer:'Kein Einsteinmauerwerk im Modell: Aussenwand mit Porotherm wählen.',angaben,
 link:['ei','+ Einteilung Einsteinmauerwerk 1:50','Einteilungsplan Einsteinmauerwerk 1:50: je Geschoss jede Aussenwand mit Steinschichten, Ausgleich, Rohmassen der Öffnungen und Koten. Nochmals klicken führt ihn nach.',()=>geschosse().length>0]});
C.steinplan={schnittWand,schichten,vorgabe,lageW,geschosse};
