// mod:dachwasser – Gefälle, Rinne, Dachablauf und Notüberlauf auf dem Flachdach (Christian 26.12.2026: «Abschluss Abdichtung auf Dach,
// Wasserführende Schicht, Dachablauf, Notüberlauf fehlt alles»). Gilt für jedes Flachdach mit Dachtyp und Dachrand, ohne etwas zu wählen.
// – Gefälle in der Dämmung (SIA 271: mind. 1.5 %, auch begrünt). Der höchste Punkt bleibt auf OK Dachaufbau des Dachtyps, die Dämmung nimmt
//   zum Ablauf hin ab. Eine Seite, solange beim Ablauf 12 cm Dämmung bleiben (Bürodetail 11: 120–220), sonst zwei Seiten mit First (617 WG3 013).
// – Am tiefen Rand eine Rinne (30 cm breit, 3 cm tiefer; SIA 271: Ablauf mind. 2 cm abgesenkt), darin der Ablauf, seitlich durch den Dachrand
//   ins Fallrohr vor der Fassade. Der Ablauf folgt dem Fallrohr: Fallrohr im Grundriss verschieben, der Ablauf geht mit.
// – Notüberlauf 2 cm über der Abdichtung am anderen Ende der Rinne: Druckhöhe höchstens 9.5 cm (SIA 271), 10 cm vor der Fassade.
// – Von Hand am gewählten Dach: M.roof.entw = {g: Gefälle, art: 1|2, d: [x,y] Richtung zum tiefen Rand}. Grösse der Abläufe rechnet das CAD nicht.
import './flachdach.js';
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const G0=.015,RINNE={b:.30,t:.03},DMIN=.12,NUE={b:.30,h:.06,ue:.02,vor:.10},FRA=.10,R=()=>C.M&&C.M.roof;
const cm=v=>String(Math.round(v*1000)/10),pz=g=>String(Math.round(g*1000)/10);

/* ================= Schichten: was dem Gefälle folgt ================= */
// oben → unten; ia Abdichtung (führt das Wasser), id Dämmung darunter (im Gefälle)
function schichten(d){if(!d)return null;const ob=C.typen.parts(d).oben.filter(l=>+l[1]>0),ia=ob.findIndex(l=>l[0]==='abd'||/abdicht/i.test(l[2]||''));if(ia<0)return null;
 const id=ob.findIndex((l,i)=>i>ia&&l[0]==='daemm');if(id<0)return null;const s=(a,b)=>ob.slice(a,b).reduce((q,l)=>q+ +l[1],0);return{ob,ia,id,ueb:s(0,ia),dD:+ob[id][1],unter:s(id+1,ob.length)}}

/* ================= Gefälle (ruft mod/dach4.js beim Dachkörper) ================= */
function gefaelle(r,{zE,z1,edges}){const S=schichten(C.flachdach.typ());if(!S)return null;const c=r.entw||{},g=c.g??G0;if(!(g>0))return null;const P=edges.map(e=>e.a);
 const T=d=>{const t=P.map(p=>dot(p,d));return[Math.min(...t),Math.max(...t)]};
 // Richtung zum tiefen Rand: kürzester Weg; bei gleichem Weg nach Norden
 const K=edges.filter(e=>len(sub(e.b,e.a))>.6);if(!K.length)return null;let e0;
 if(c.d)e0=K.reduce((b,e)=>dot(e.n,c.d)>dot(b.n,c.d)+1e-6?e:b);else{const w=K.map(e=>{const[a,b]=T(e.n);return{e,w:b-a}}),m=Math.min(...w.map(x=>x.w));e0=w.filter(x=>x.w<m*1.05).reduce((b,x)=>x.e.n[1]>b.e.n[1]+.01?x:b).e}
 const d=e0.n,[t0,t1]=T(d),bei=a=>S.dD-g*(a===2?(t1-t0)/2:t1-t0)-RINNE.t,art=c.art===1||c.art===2?c.art:bei(1)<DMIN-1e-6?2:1,tm=art===2?(t0+t1)/2:t0,mind=bei(art);
 const zS=p=>z1-g*Math.abs(dot(p,d)-tm),seite=p=>art===2&&dot(p,d)<tm?-1:1;
 // tiefe Ränder: zusammenhängende Kanten, gegen die das Wasser läuft
 const tief=edges.map(e=>{const q=dot(e.n,d),s=seite(mul(add(e.a,e.b),.5));return q*s>.3?s:0}),N=edges.length,ketten=[];
 for(let i=0;i<N;i++){if(!tief[i]||(tief[(i-1+N)%N]===tief[i]&&tief.some(x=>x!==tief[i])))continue;const k={s:tief[i],K:[i]};for(let j=1;j<N&&tief[(i+j)%N]===tief[i];j++)k.K.push((i+j)%N);ketten.push(k)}
 return{g,art,d,tm,mind,dMax:S.dD,S,zE,z1,zS,seite,ketten,zAb:p=>zS(p)-S.ueb}}
// Halbebene: Teil von P mit s·(p·d − tm) ≥ 0
function halb(P,d,tm,s){const f=p=>s*(dot(p,d)-tm),o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],fa=f(a),fb=f(b);if(fa>=-1e-9)o.push(a);if((fa>1e-9&&fb<-1e-9)||(fa<-1e-9&&fb>1e-9))o.push(add(a,mul(sub(b,a),fa/(fa-fb))))}return o}
const teile=(P,E)=>!E||E.art!==2?[P]:[1,-1].map(s=>halb(P,E.d,E.tm,s)).filter(Q=>Q.length>2&&Math.abs(C.polyArea(Q))>1e-4);

/* ================= Rinne, Abläufe, Notüberlauf ================= */
const innenAb=(RG,i)=>RG.vors[i]>.02?C.flachdach.RAND.b:C.flachdach.aussenD(RG.edges[i]);
// Rinne je tiefer Kante: Viereck innen am Dachrand
function rinnen(RG){const E=RG&&RG.entw;if(!E)return[];return RG._rin||(RG._rin=E.ketten.flatMap(k=>k.K.map(i=>{const e=RG.redges[i],a=innenAb(RG,i),q=(p,t)=>add(p,mul(e.n,-t));return{i,e,k,P:[q(e.a,a),q(e.b,a),q(e.b,a+RINNE.b),q(e.a,a+RINNE.b)]}})))}
const inRinne=(RG,p)=>rinnen(RG).some(r=>C.inPoly(p,r.P));
function vorOeffnung(p){for(const o of C.M.open||[]){const w=C.M.walls.find(x=>x.id===o.wall),I=w&&C.infC.get(w.id);if(!I)continue;const r=sub(p,I.a);if(Math.abs(dot(r,I.n))<I.T/2+.35&&Math.abs(dot(r,I.u)-o.t)<(+o.w||.9)/2+.25)return true}return false}
// Soll-Lage der Fallrohre: je tiefem Rand eines am tiefsten Punkt, sonst in der Gebäudeecke, nie vor einer Öffnung; ab 15 m Rand mehrere
function soll(RG){const E=RG&&RG.entw;if(!E)return[];const o=[];E.ketten.forEach((k,ci)=>{const S=[];for(const i of k.K){const e=RG.edges[i],L=len(sub(e.b,e.a));if(L<.8)continue;for(let s=.35;s<=L-.35+1e-9;s+=.05)S.push({i,e,L,s,q:add(e.a,mul(e.u,s))})}if(!S.length)return;
  const tief=q=>k.s*dot(q,E.d),mx=Math.max(...S.map(x=>tief(x.q))),sum=k.K.reduce((a,i)=>a+len(sub(RG.edges[i].b,RG.edges[i].a)),0),n=Math.max(1,Math.ceil(sum/15)),ziel=n>1?Array.from({length:n},(_,j)=>S[Math.round(j*(S.length-1)/(n-1))].q):[null];
  ziel.forEach((z,j)=>{let b=null,bc=1e9;for(const x of S){const p=add(x.q,mul(x.e.n,FRA)),c=(z?len(sub(z,x.q)):(mx-tief(x.q))*20+Math.min(x.s,x.L-x.s))+(vorOeffnung(p)?1000:0)+((RG.platten||[]).some(q=>q.i===x.i&&x.s>q.s0-.2&&x.s<q.s1+.2)?500:0)/* nicht durch die Kragplatte */;if(c<bc-1e-9){bc=c;b={p,x}}}o.push({key:'D'+ci+(j?'.'+j:''),p:b.p,n:b.x.e.n,ci})})});return o}
// Umriss des obersten Geschosses geschlossen (es gibt einen Raum): vorher keine Fallrohre, sonst springen sie bei jeder Wand mit, die man zeichnet (Test 153)
const zu=()=>{const M=C.M,t=M.levels[M.levels.length-1];return!!t&&M.rooms.some(r=>r.lv===t.id)};
// Stelle am tiefen Rand zu einem Punkt vor der Fassade
function stelle(RG,p,mx=.6){let b=null;const E=RG.entw;E.ketten.forEach((k,ci)=>{for(const i of k.K){const e=RG.edges[i],L=len(sub(e.b,e.a)),s=dot(sub(p,e.a),e.u),d=Math.abs(dot(sub(p,e.a),e.n));if(s<-.1||s>L+.1||d>mx||(b&&d>=b.d))continue;
  const a=innenAb(RG,i),q=add(e.a,mul(e.u,Math.max(.2,Math.min(L-.2,s)))),w=dot(sub(p,e.a),e.n),B=RG.brettV[i],// Brett vor der Fassade: der Ablauf sitzt senkrecht über dem Fallrohr, solange er in der Rinne Platz hat
   D=add(q,mul(e.n,B?Math.max(B-a-RINNE.b+.1,Math.min(B-a-.1,w)):-a-RINNE.b/2));b={d,i,ci,e,q,D}}});return b}
const zAblauf=(E,D)=>E.zAb(D)-RINNE.t;
// Leitung: unter der Abdichtung; bei einem Vordach ganz in der Vordachplatte (liegt auf der Decke), sonst schaut sie oben heraus
const zLeitung=(E,D,vor)=>{const z=Math.max(E.zE+.055,zAblauf(E,D)-.08);return vor>.02?Math.min(z,E.zE+.055):z};
const lot=(D,p)=>len(sub(D,p))<.02;// Fallrohr senkrecht unter dem Ablauf, keine Leitung
const zRohr=(E,D,p,vor)=>lot(D,p)?zAblauf(E,D)-.05:zLeitung(E,D,vor);
// Fallrohr am Flachdach: Ablauf, Leitung und Höhe (mod/huelle.js); null, wenn es nicht am tiefen Rand steht
function rohr(e,RG=C.roofGeo()){if(!RG||!RG.entw||!e||/^T\|/.test(e.key||''))return null;const top=C.M.levels[C.M.levels.length-1];if(e.lv&&e.lv!==top.id)return null;const s=stelle(RG,e.p);if(!s)return null;return{da:s.D,zTop:zRohr(RG.entw,s.D,e.p,RG.vors[s.i]),ohneKasten:RG.vors[s.i]>.02,ci:s.ci,i:s.i,n:s.e.n}}
// Abläufe (id = Fallrohr, null = noch keines) und Notüberläufe
function abl(RG=C.roofGeo()){const E=RG&&RG.entw;if(!E)return{D:[],N:[]};const D=[],N=[];for(const e of C.M.fallrohr||[]){const x=rohr(e,RG);if(x)D.push({id:e.id,p:e.p,D:x.da,ci:x.ci,i:x.i,n:x.n,z:zAblauf(E,x.da),zL:x.zTop})}
 const SO=soll(RG);E.ketten.forEach((k,ci)=>{if(!D.some(x=>x.ci===ci))for(const s of SO.filter(s=>s.ci===ci)){const x=stelle(RG,s.p);if(x)D.push({id:null,p:s.p,D:x.D,ci,i:x.i,n:x.e.n,z:zAblauf(E,x.D),zL:zRohr(E,x.D,s.p,RG.vors[x.i])})}
  // Notüberlauf: möglichst weit vom Ablauf, 50 cm von der Ecke
  const A=D.filter(x=>x.ci===ci);let b=null;for(const i of k.K){const e=RG.redges[i],L=len(sub(e.b,e.a));if(L<.8)continue;for(const s of L>1.2?[.5,L/2,L-.5]:[L/2]){const q=add(e.a,mul(e.u,s)),w=Math.min(9,...A.map(a=>len(sub(a.D,q))));if(!b||w>b.w+1e-6)b={w,p:q,e,i}}}
  if(b){const z0=E.zAb(add(b.p,mul(b.e.n,-innenAb(RG,b.i)-RINNE.b)))+NUE.ue;N.push({p:b.p,u:b.e.u,n:b.e.n,i:b.i,ci,z0,z1:z0+NUE.h,in:innenAb(RG,b.i)})}});return{D,N}}
// Ablauf, zu dem eine Stelle der Dachfläche entwässert (Index in L = Fallrohre am Dach)
function zuRohr(RG,q,L){const E=RG.entw,s=E.seite(q);let b=null,bd=1e9;for(const x of L){const r=rohr(x.e,RG);if(!r)continue;const d=len(sub(r.da,q))+(E.ketten[r.ci].s===s?0:1e4);if(d<bd){bd=d;b=x}}return b}

/* ================= Schnitt: Schichten im Gefälle ================= */
const UD=E=>[q=>dot(sub(q,E.O),E.u),q=>dot(sub(q,E.O),E.v)];
function quer(P,E){const [U,D]=UD(E),u=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=D(a),db=D(b);if((da<=0&&db>0)||(da>0&&db<=0))u.push(U(add(a,mul(sub(b,a),da/(da-db)))))}u.sort((a,b)=>a-b);const o=[];for(let i=0;i+1<u.length;i+=2)if(u[i+1]-u[i]>1e-3)o.push([u[i],u[i+1]]);return o}
// Schnittflächen der Schichten zwischen u0 und u1; null ohne Gefälle
function schnitt(RG,E,u0,u1){const W=RG.entw;if(!W)return null;const P=u=>add(E.O,mul(E.u,u)),S=W.S,k=dot(E.u,W.d),T=u=>dot(P(u),W.d),RI=rinnen(RG).flatMap(r=>quer(r.P,E)),br=[u0,u1,...RI.flat()];if(W.art===2&&Math.abs(k)>1e-6)br.push(u0+(W.tm-T(u0))/k);
 const B=[...new Set(br.filter(u=>u>=u0-1e-9&&u<=u1+1e-9).map(u=>Math.max(u0,Math.min(u1,u))))].sort((a,b)=>a-b).filter((u,i,a)=>!i||u-a[i-1]>1e-4),linie=(tief,ab)=>{const o=[];for(let i=0;i+1<B.length;i++){const m=(B[i]+B[i+1])/2,r=ab&&RI.some(v=>m>v[0]&&m<v[1])?RINNE.t:0;for(const u of [B[i],B[i+1]]){const q=[u,W.zS(P(u))-tief-r],l=o[o.length-1];if(!l||Math.abs(l[0]-q[0])>1e-6||Math.abs(l[1]-q[1])>1e-6)o.push(q)}}return o};
 // vor der Fassade liegt die Dämmung auf der Vordachplatte, über einer Loggia auf der Kragplatte
 const IN=quer(RG.base,E),KP=(RG.platten||[]).flatMap(p=>quer(p.P,E)),F=C.flachdach.VD.uk+C.flachdach.plD(R()),unten=z=>{const X=[...new Set([u0,...IN.flat(),...KP.flat(),u1].filter(u=>u>=u0&&u<=u1))].sort((a,b)=>a-b),o=[];for(let i=0;i+1<X.length;i++){const m=(X[i]+X[i+1])/2,h=(L=>L.some(v=>m>v[0]&&m<v[1])),q=h(IN)?z:h(KP)?RG.zE+.01:RG.zE+F;o.push([X[i],q],[X[i+1],q])}return o};
 let t=0,z=RG.zE+S.unter;const out=[];S.ob.forEach((l,j)=>{const d=+l[1];let o,u;if(j<S.id){o=linie(t,j>=S.ia);t+=d;u=linie(t,j+1>=S.ia)}else if(j===S.id){o=linie(t,1);u=[[u0,z],[u1,z]]}else{o=[[u0,z],[u1,z]];z-=d;u=[[u0,z],[u1,z]]}
  if(j>S.id){for(const [a,b] of IN)if(Math.min(u1,b)-Math.max(u0,a)>.01)out.push({u0:Math.max(u0,a),u1:Math.min(u1,b),z0:u[0][1],z1:o[0][1],mat:l[0],ty:'dach',...(l[5]?{art:l[5]}:{})});return}// Dampfsperre nur auf der Decke
  if(j===S.id)u=unten(z);
  const poly=[...o,...u.slice().reverse()],zz=poly.map(p=>p[1]);out.push({poly,u0,u1,z0:Math.min(...zz),z1:Math.max(...zz),mat:l[0],ty:'dach',gef:1,...(l[5]?{art:l[5]}:{})})});return out}
// Mitte einer Schicht an der Stelle u
function mitteZ(c,u){if(!c.poly)return(c.z0+c.z1)/2;const Z=[];for(let i=0;i<c.poly.length;i++){const a=c.poly[i],b=c.poly[(i+1)%c.poly.length];if((a[0]<=u)!==(b[0]<=u))Z.push(a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]))}return Z.length?(Math.min(...Z)+Math.max(...Z))/2:(c.z0+c.z1)/2}
const poly=(D,pts,mat,x)=>{const u=pts.map(p=>p[0]),z=pts.map(p=>p[1]);D.cuts.push({poly:pts,mat,u0:Math.min(...u),u1:Math.max(...u),z0:Math.min(...z),z1:Math.max(...z),...x})};
H.elevPost.push(D=>{const E=D.E,RG=D.RG;if(!E||!RG||!RG.entw)return;const [U,Dp]=UD(E),A=abl(RG);D.dachw=[];
 if(E.cut){for(const a of A.D){const d=Dp(a.D),nu=dot(a.n,E.u);if(Math.abs(d)<.1){// Schnitt durch den Ablauf: Topf, Leitung zum Fallrohr
    const u=U(a.D),zb=a.zL-.05;poly(D,[[u-.09,a.z],[u+.09,a.z],[u+.06,a.z-.035],[u+.06,zb],[u-.06,zb],[u-.06,a.z-.035]],'frame',{ty:'dwa'});D.dachw.push({k:'abl',lot:lot(a.D,a.p),u,z:a.z,zo:RG.entw.zS(a.D)});
    if(!lot(a.D,a.p)&&Math.abs(nu)>.95&&Math.abs(Dp(a.p))<.1){const v=U(a.p),s=Math.sign(v-u);poly(D,[[u+s*.06,a.zL-.05],[v+s*.05,a.zL-.05],[v+s*.05,a.zL+.05],[u+s*.06,a.zL+.05]],'frame',{ty:'dwa'})}}
   if(a.id&&Math.abs(Dp(a.p))<=.06&&Math.abs(nu)>.2){const g=(C.huelle.pipes().find(x=>x.e.id===a.id)||{}).g;if(g&&!g.weg&&g.zTop-g.zBot>.1){const v=U(a.p);poly(D,[[v-.05,g.zBot],[v+.05,g.zBot],[v+.05,a.zL-.05],[v-.05,a.zL-.05]],'frame',{ty:'dwa'})}}}
  for(const n of A.N){const d=Dp(n.p),nu=dot(n.n,E.u);if(Math.abs(nu)<.7||Math.abs(d)>NUE.b/2)continue;const v=U(n.p),s=Math.sign(nu),a=v-s*(n.in+.01),b=v+s*NUE.vor;// Durchlass 5° nach aussen
   poly(D,[[a,n.z0+.012],[b,n.z0],[b,n.z1-.012],[a,n.z1]],'luft',{ty:'nue'});D.dachw.push({k:'nue',u:v+s*NUE.vor*.6,z:n.z0+.02,s})}}
 // Kreuz «Holz geschnitten» nur am Konstruktionsbrett, nicht an den Platten und nicht über Leitung und Durchlass
 for(const c of D.cuts)if(c.rg&&c.mat==='holz'&&(c.u1-c.u0>.15||D.cuts.some(w=>(w.ty==='dwa'||w.ty==='nue')&&w.u1>c.u0&&w.u0<c.u1&&w.z1>c.z0&&w.z0<c.z1)))c.nox=1;
 // Ansicht: Öffnung des Notüberlaufs im Dachrand
 for(const n of A.N){if(dot(n.n,E.v)>-.3||(E.cut&&Dp(n.p)<=.02))continue;const q=[-1,1].map(s=>U(add(n.p,mul(n.u,s*NUE.b/2)))),u0=Math.min(...q),u1=Math.max(...q);D.items.push({t:'p',d:Dp(n.p)-.2,pts:[[u0,n.z0],[u1,n.z0],[u1,n.z1],[u0,n.z1]],u0,u1,fill:'#555',nue:1})}});
H.elevDraw.push(D=>{if(!D||!D.E||!D.RG||!D.RG.entw||!(D.dachw&&D.dachw.length))return'';const T=C.T,f=v=>v.toFixed(1),fs=Math.max(8,T(1.8));let o='<g data-dachw="1" pointer-events="none">';
 for(const x of D.dachw){if(x.k==='abl'){const a=C.W2S([x.u-.1,x.zo+.03]),b=C.W2S([x.u+.1,x.z]);let l='';for(let i=0;i<=5;i++){const v=a[0]+(b[0]-a[0])*i/5;l+=`M${f(v)} ${f(a[1])}V${f(b[1])}`}o+=`<path data-kieskorb="1" d="M${f(a[0])} ${f(b[1])}V${f(a[1])}H${f(b[0])}V${f(b[1])}${l}" fill="#fff" stroke="#111" stroke-width="${C.lw(.18)}"/>`}
  if(C.M.aufLab===false||(C.scale||50)>50)continue;const Z=x.k==='abl'?[x.lot?'Dachablauf mit Kieskorb, Fallrohr senkrecht darunter':'Dachablauf mit Kieskorb, Leitung gedämmt','Dimension nach SN 592 000']:['Notüberlauf, 2 cm über Abdichtung','Grösse nach Berechnung (SIA 271)'],p=C.W2S([x.u,x.k==='abl'?x.zo:x.z]);
  o+=`<g data-aufort="${C.esc(JSON.stringify({id:'dw'+x.k,n:1,A:[[[+x.u.toFixed(3),+(x.k==='abl'?x.zo:x.z).toFixed(3)]]]}))}" font-family="${C.FONT}" font-size="${f(fs)}" fill="#111">${Z.map((t,i)=>`<text x="${f(p[0]+T(4))}" y="${f(p[1]-T(8)+i*fs*1.25)}">${t}</text>`).join('')}</g>`}return o+'</g>'});

/* ================= Dachaufsicht ================= */
const li=(P,w,x='')=>`<polyline points="${P.map(p=>C.W2S(p).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#111" stroke-width="${C.lw(w)}"${x}/>`;
const tx=(p,t,mm=1.8,x='')=>{const q=C.W2S(p),fs=C.T(mm);return`<text x="${q[0].toFixed(1)}" y="${(q[1]+fs*.35).toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="#111" stroke="#fff" stroke-width="${(fs*.22).toFixed(1)}" paint-order="stroke" text-anchor="middle"${x}>${t}</text>`};
const pm=v=>v*(C.scale||50)/1000;
function plan(RG){const E=RG.entw;if(!E)return'';const A=abl(RG);let o='<g data-dachgef="1" pointer-events="none">';for(const r of rinnen(RG))o+=li([r.P[3],r.P[2]],.13,' data-dachrinne="1"');
 // Gefällepfeile je Seite, First bei zwei Seiten
 const P=RG.innen,D=E.d,Q=[-D[1],D[0]];if(E.art===2){const I=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],fa=dot(a,D)-E.tm,fb=dot(b,D)-E.tm;if((fa<=0)!==(fb<=0))I.push(add(a,mul(sub(b,a),fa/(fa-fb))))}I.sort((a,b)=>dot(a,Q)-dot(b,Q));for(let i=0;i+1<I.length;i+=2)o+=li([I[i],I[i+1]],.13,` stroke-dasharray="${C.T(4)} ${C.T(1)} ${C.T(.6)} ${C.T(1)}" data-dachfirst="1"`)}
 for(const k of E.ketten){const i=k.K.reduce((b,i)=>len(sub(RG.edges[i].b,RG.edges[i].a))>len(sub(RG.edges[b].b,RG.edges[b].a))?i:b),e=RG.redges[i],m=add(add(e.a,mul(sub(e.b,e.a),.36)),mul(e.n,-innenAb(RG,i)-RINNE.b-.15)),s=mul(D,-k.s);let l=0;while(l<2.2&&C.inPoly(add(m,mul(s,l+.3)),P)&&E.seite(add(m,mul(s,l+.3)))===k.s)l+=.1;if(l<.5)continue;
  const a=add(m,mul(s,l)),u=mul(s,-1),h=pm(2.2),n=[-u[1],u[0]];o+=li([a,m],.18)+li([add(add(m,mul(u,-h)),mul(n,h*.35)),m,add(add(m,mul(u,-h)),mul(n,-h*.35))],.18)+tx(add(add(m,mul(s,l/2)),mul(n,pm(4.5))),pz(E.g)+' %',1.8,' data-dachgefp="1"')}
 for(const a of A.D){const r=.1,K=Array.from({length:25},(_,i)=>add(a.D,[Math.cos(i*Math.PI/12)*r,Math.sin(i*Math.PI/12)*r]));o+=`<g data-dachabl="${a.id||'offen'}">`+li([[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(q=>add(a.D,mul(q,.14))),.18)+li(K,.25)+(a.id&&!lot(a.D,a.p)?li([a.D,a.p],.18,` stroke-dasharray="${C.T(1.6)} ${C.T(.7)}"`):'')+tx(add(a.D,mul(a.n,-.14-pm(4))),a.id?'Ablauf':'Ablauf, DW fehlt',1.8,a.id?'':' style="fill:#c00"')+'</g>'}
 for(const n of A.N){const q=(s,t)=>add(add(n.p,mul(n.u,s)),mul(n.n,t)),b=NUE.b/2;o+='<g data-dachnue="1">'+li([q(-b,-n.in),q(-b,NUE.vor),q(b,NUE.vor),q(b,-n.in)],.25)+tx(q(0,-n.in-RINNE.b-pm(2)),'Notüberlauf',1.8)+'</g>'}return o+'</g>'}

/* ================= 3D: Einlauf und Speier ================= */
const koerper3=RG=>{const o=[],A=abl(RG),Z=(p,z)=>[p[0],p[1],z];for(const a of A.D){const z=RG.entw.zS(a.D),q=[[-1,1],[1,1],[1,-1],[-1,-1]].map(k=>add(a.D,mul(k,.1)));o.push({mat:'frame',rohr:1,bot:q.map(p=>Z(p,z-.01)),top:q.map(p=>Z(p,z+.04))})}
 // Fassadendämmung bis unter die Vordachplatte, sonst dunkler Schlitz über der Wand
 RG.edges.forEach((e,i)=>{if(!(RG.vors[i]>.02))return;const I=p=>add(p,mul(e.n,-.12)),q=[e.a,e.b,I(e.b),I(e.a)];o.push({mat:'daemm',giebel:1,bot:q.map(p=>Z(p,RG.zE-.005)),top:q.map(p=>Z(p,RG.zE+C.flachdach.VD.uk))})});
 for(const n of A.N){const q=[[-1,RG.vors[n.i]>.02?.012:.03],[1,RG.vors[n.i]>.02?.012:.03],[1,NUE.vor],[-1,NUE.vor]].map(k=>add(add(n.p,mul(n.u,k[0]*NUE.b/2)),mul(n.n,k[1])));o.push({mat:'frame',blech:1,bot:q.map(p=>Z(p,n.z0)),top:q.map(p=>Z(p,n.z1))})}return o};

/* ================= Eingaben am Dach, Prüfung ================= */
const RI=n=>{const a=Math.atan2(n[1],n[0])*180/Math.PI;return a>=-45&&a<45?'Ost':a>=45&&a<135?'Nord':a>=-135&&a<-45?'Süd':'West'};
H.toolOpt.push(t=>{const r=R();if(t!=='sel'||C.sel!=='DACH'||!r||r.typ!=='flach')return'';const RG=C.roofGeo(),c=r.entw||{};if(!RG||!RG.rand||!schichten(C.flachdach.typ()))return'';const E=RG.entw,s=new Map();for(const e of RG.edges)if(len(sub(e.b,e.a))>.6&&!s.has(RI(e.n)))s.set(RI(e.n),e.n);const akt=c.d?RI(c.d):'';
 return`<h4>Entwässerung Flachdach</h4><div class="kzrow"><label>Gefälle <input data-dwe="g" value="${pz(c.g??G0)}"> %</label></div><div class="kzrow"><label>Tiefer Rand <select data-dwe="d"><option value="">automatisch${E&&!c.d?' ('+RI(E.d)+')':''}</option>${[...s.keys()].map(k=>`<option value="${k}"${akt===k?' selected':''}>${k}</option>`).join('')}</select></label></div><div class="kzrow"><label>Gefälle nach <select data-dwe="art"><option value="">automatisch${E&&!c.art?E.art===2?' (zwei Seiten)':' (eine Seite)':''}</option><option value="1"${c.art===1?' selected':''}>einer Seite</option><option value="2"${c.art===2?' selected':''}>zwei Seiten</option></select></label></div>`+
  (E?`<p class="sub kzsub">Dämmung ${cm(E.mind)} cm beim Ablauf bis ${cm(E.dMax)} cm. Der Ablauf folgt dem Fallrohr (DW) im Grundriss.</p>`:'<p class="sub kzsub">Ohne Gefälle: kein Ablauf gezeichnet.</p>')});
document.addEventListener('change',ev=>{const t=ev.target,k=t&&t.dataset&&t.dataset.dwe;if(!k)return;const r=R();if(!r)return;const c={...(r.entw||{})};
 if(k==='g'){const v=parseFloat(String(t.value).replace(',','.'));if(!(v>=0&&v<=5)){C.say('Gefälle 0 bis 5 %.');C.toolOpt();return}if(v===1.5)delete c.g;else c.g=Math.round(v*10)/1000;if(v>0&&v<1.5)C.say('Unter 1.5 % (SIA 271).')}
 if(k==='d'){const RG=C.roofGeo(),e=t.value&&RG.edges.filter(e=>RI(e.n)===t.value).sort((a,b)=>len(sub(b.b,b.a))-len(sub(a.b,a.a)))[0];if(e)c.d=e.n.map(v=>Math.round(v*1e5)/1e5);else delete c.d}
 if(k==='art'){if(t.value)c.art=+t.value;else delete c.art}if(Object.keys(c).length)r.entw=c;else delete r.entw;C.commit();C.toolOpt&&C.toolOpt()});
function rohrSetzen(){const h=C.M.huelle=C.M.huelle||{done:[]};h.done=(h.done||[]).filter(k=>!/^D\d/.test(k));C.huelle.frSync();C.commit();return'Fallrohr am Dachablauf gesetzt. Im Grundriss verschieben, der Ablauf geht mit.'}
H.checks.push(()=>{const o=[],RG=C.roofGeo(),E=RG&&RG.entw,r=R();if(!RG||RG.typ!=='flach'||!RG.rand)return o;if(!E){if(r&&r.entw&&r.entw.g===0)o.push(['w','Flachdach ohne Gefälle: SIA 271 verlangt mindestens 1.5 %. Dach anwählen, Gefälle eintippen.','DACH','Dachwasser']);return o}
 if(E.g<G0-1e-9)o.push(['w',`Flachdach: Gefälle ${pz(E.g)} %, SIA 271 verlangt mindestens 1.5 %.`,'DACH','Dachwasser']);
 if(E.mind<DMIN-1e-6)o.push(['w',`Flachdach: beim Ablauf bleiben ${cm(Math.max(0,E.mind))} cm Dämmung (mindestens 12 cm). Dickere Dämmung oder Gefälle nach zwei Seiten.`,'DACH','Dachwasser']);
 if(zu()&&abl(RG).D.some(a=>!a.id))o.push(['w','Dachablauf ohne Fallrohr: «Beheben» setzt es wieder.','DACH','Dachwasser']);
 o.push(['i',`Flachdach nach Bürostandard entwässert: Gefälle ${pz(E.g)} % nach ${E.ketten.length>1&&E.art===2?'zwei Seiten':RI(E.d)}, Dämmung ${cm(E.mind)} bis ${cm(E.dMax)} cm. Ablauf und Notüberlauf bemisst der Sanitärplaner, U-Wert mit mittlerer Dämmstärke rechnen.`,'DACH','Dachwasser']);return o});
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Fallrohr am Dachablauf'))C.hgFix.push([/^Dachablauf ohne Fallrohr/,'Fallrohr am Dachablauf',()=>rohrSetzen()])});
// Mengen für die Materiallisten: Schichten innerhalb des Dachrands (Dämmung mit mittlerer Stärke), Vordach, Kragplatte, Rand, Abläufe
const schwer=P=>{let a=0,x=0,y=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length],k=p[0]*q[1]-q[0]*p[1];a+=k;x+=(p[0]+q[0])*k;y+=(p[1]+q[1])*k});return[x/(3*a),y/(3*a)]};
function mengen(){const RG=C.roofGeo&&C.roofGeo(),E=RG&&RG.entw,t=C.flachdach.typ();if(!RG||RG.typ!=='flach'||!t||!RG.rand)return null;
 const P=RG.rbase,A=Math.abs(C.polyArea(P)),ob=C.typen.parts(t).oben.filter(l=>+l[1]>0),V=E?teile(P,E).reduce((s,Q)=>s+Math.abs(C.polyArea(Q))*E.zS(schwer(Q)),0)/A:0;
 const lagen=ob.map((l,i)=>({n:(l[2]||C.MATNAME[l[0]]||l[0])+(E&&i===E.S.id?' im Gefälle, Mittel':''),t:E&&i===E.S.id?E.S.dD-(E.z1-V):+l[1],A}));
 const PL=RG.platten||[],kr=PL.reduce((s,p)=>s+Math.abs(C.polyArea(p.P)),0),kv=PL.reduce((s,p)=>s+(p.s1-p.s0)*Math.min(p.t,RG.vors[p.i]||0),0),a=abl(RG);
 // Dreischichtplatte in einem Stück: Vordach und Auflage auf der Decke (Fassadendämmung + 60 cm)
 const auf=RG.edges.reduce((s,e,i)=>s+(RG.vors[i]>.02?Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])*(C.flachdach.aussenD(e)+C.flachdach.VD.anker):0),0);
 return{lagen,auf,vd:Math.max(0,Math.abs(C.polyArea(RG.poly))-Math.abs(C.polyArea(RG.base))-kv),kr,rand:RG.redges.reduce((s,e)=>s+Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),0),abl:a?a.D.length:0,nue:a?a.N.length:0}}
C.dachw={mengen,gefaelle,teile,rinnen,zu,soll,rohr,abl,zuRohr,schnitt,mitteZ,plan,koerper3,schichten,RINNE,NUE,halb};
