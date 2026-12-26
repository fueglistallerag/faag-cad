// mod:waendezu – Wände sind immer geschlossen (Christian 19.12.2026: «Die Wände müssen immer geschlossen sein»).
// Baut auf joints()/wallPieces() im Kern auf (Haken jointsNach, wzPiece) und ersetzt die Enden, die der Kern nicht sauber löst:
//  · Ecke bei jedem Winkel (15°…165°), auch wenn die Achsen nicht genau aufeinandertreffen (Fang-Toleranz)
//  · Schichten nach Regel: aussen liegende Schichten (Dämmung) laufen auf Gehrung um die Ecke, der Kern der stärkeren Wand
//    läuft durch, die andere Wand endet an ihm, innen liegende Schichten wieder auf Gehrung
//  · T-Stoss auch knapp daneben/leicht hinein: anstossende Wand endet an der Wandfläche, ihr Kern geht durch die Dämmung
//    bis an den Kern der durchlaufenden Wand (Aussparung in deren Dämmung)
//  · mehrere Wände an einem Punkt: zwei in einer Flucht laufen durch, die übrigen stossen an; sonst bilden die zwei
//    geradesten eine Ecke und die übrigen stossen an deren Fläche (mit Knick)
//  · 1:100: Umriss nur aussen, keine Linien zwischen zwei Wandflächen
//  · zwei flächig aneinanderliegende Wände mit doppelter Dämmung: zusammenlegen bzw. Eintrag in der Prüfung
const C=window.CAD;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const H=C.HOOKS;
const TOL=0.06;     // Fang-Toleranz: Wandende bis 6 cm neben der anderen Wand gilt als angeschlossen
const PAR=0.03;     // |sin| darunter gilt als parallel (wie im Kern)
const MAXX=6;       // weiter als 6 m über das Wandende hinaus wird nicht verlängert (fast parallele Wände)
let STAT={n:0,L:0,T:0,Y:0,K:0};

/* ---------- Geometrie ---------- */
const lineOf=(I,j)=>({q:add(I.a,mul(I.n,I.d[j])),v:I.u});
function xLine(l1,l2){const den=cr(l1.v,l2.v);if(Math.abs(den)<1e-9)return null;const t=cr(sub(l2.q,l1.q),l2.v)/den;return add(l1.q,mul(l1.v,t))}
// s (entlang der Wand) der Schichtgrenze mit Abstand d, geschnitten mit Linie Ln
function sOn(I,d,Ln){const A=add(I.a,mul(I.n,d)),den=cr(I.u,Ln.v);if(Math.abs(den)<1e-9)return null;return cr(sub(Ln.q,A),Ln.v)/den}
const coreT=I=>I.ly[I.core][1];
// Vorrang: dickerer Kern, dann dickere Wand, dann mit Dämmung, sonst die früher gezeichnete
function stronger(x,y){const a=[coreT(x.I),x.I.T,x.I.ly.some(l=>l[0]==='daemm')?1:0],b=[coreT(y.I),y.I.T,y.I.ly.some(l=>l[0]==='daemm')?1:0];
 for(let k=0;k<3;k++){if(a[k]>b[k]+1e-6)return true;if(a[k]<b[k]-1e-6)return false}return x.wi<y.wi}
// Schichtgrenzen von aussen (so = Seite der Aussenfläche, +1 = +n) nach innen
function zones(I,so){const n=I.ly.length,c=I.core;
 return so>0?{out:0,co:c,ci:c+1,inn:n,zo:i=>i<c,zi:i=>i>c}:{out:n,co:c+1,ci:c,inn:0,zo:i=>i>c,zi:i=>i<c}}

/* ---------- Enden setzen ---------- */
function layFor(X,fn){const I=X.I,pe=X.pe,out=[];
 for(let i=0;i<I.ly.length;i++){const Ln=fn(i);if(!Ln)return null;const a=sOn(I,I.d[i],Ln),b=sOn(I,I.d[i+1],Ln);
  if(a===null||b===null||!isFinite(a)||!isFinite(b)||Math.abs(a-pe)>MAXX||Math.abs(b-pe)>MAXX)return null;out.push([a,b])}
 // Schicht darf nicht über das andere Ende hinaus zurückweichen
 const far=X.e?0:X.I.L;if(out.some(([a,b])=>X.e?(a<far-1e-6||b<far-1e-6):(a>far+1e-6||b>far+1e-6)))return null;
 return out}
let BUTT=null;
function put(X,lay,kind){const E=C.J.get(X.w.id)[X.e];E.lay=lay;E.kind=kind;E.stroke='all';E.zu=1;delete E.sp;delete E.butt}
function cont(X){put(X,X.I.ly.map(()=>[X.pe,X.pe]),'cont')}

/* ---------- Ecke (zwei Wände) ---------- */
// A läuft durch (Kern), B stösst an. Liefert Eckpunkte innen/aussen für weitere Wände am selben Punkt.
function joinL(A,B,dry){const IA=A.I,IB=B.I;
 const zA=zones(IA,dot(B.ib,IA.n)>0?-1:1),zB=zones(IB,dot(A.ib,IB.n)>0?-1:1);
 const p1=xLine(lineOf(IA,zA.out),lineOf(IB,zB.out)),p2=xLine(lineOf(IA,zA.co),lineOf(IB,zB.co)),
  p3=xLine(lineOf(IA,zA.ci),lineOf(IB,zB.ci)),p4=xLine(lineOf(IA,zA.inn),lineOf(IB,zB.inn));
 if(!p1||!p2||!p3||!p4)return null;
 const Mo=len(sub(p1,p2))>1e-7?{q:p1,v:nrm(sub(p2,p1))}:null,Mi=len(sub(p3,p4))>1e-7?{q:p3,v:nrm(sub(p4,p3))}:null;
 const cB=lineOf(IB,zB.co),cA=lineOf(IA,zA.ci);
 const la=layFor(A,i=>zA.zo(i)?(Mo||cB):zA.zi(i)?(Mi||cB):cB),lb=layFor(B,i=>zB.zo(i)?(Mo||cA):zB.zi(i)?(Mi||cA):cA);
 if(!la||!lb)return null;
 // Christian 25.12.2026: Dämmung an der Ecke stumpf statt auf Gehrung, Schraffur läuft durch die Ecke (kein weisser Zwickel)
 {const one=(I,z)=>{const k=[];for(let i=0;i<I.ly.length;i++)if(z.zo(i))k.push(i);return k.length===1&&I.ly[k[0]][0]==='daemm'?k[0]:-1};
  const iA=one(IA,zA),iB=one(IB,zB);
  if(iA>=0&&iB>=0){const own=A.wi<=B.wi,[X,iX,lX,Y,iY,lY,zX,zY]=own?[A,iA,la,B,iB,lb,zA,zB]:[B,iB,lb,A,iA,la,zB,zA];
   const Lo=lineOf(Y.I,zY.out),Lc=lineOf(X.I,zX.co);
   const x0=sOn(X.I,X.I.d[iX],Lo),x1=sOn(X.I,X.I.d[iX+1],Lo),y0=sOn(Y.I,Y.I.d[iY],Lc),y1=sOn(Y.I,Y.I.d[iY+1],Lc);
   if(!dry&&[x0,x1,y0,y1].every(v=>v!==null&&isFinite(v))){BUTT=[[X,iX,[x0,x1]],[Y,iY,[y0,y1]]]}}}
 if(!dry){put(A,la,'zuL');put(B,lb,'zuL');/* nur fürs Schraffieren: Gehrung bleibt Geometrie (Masse, Flächen) */for(const [Z,iz,sv] of BUTT||[])C.J.get(Z.w.id)[Z.e].butt={i:iz,s:sv};BUTT=null}
 return{aussen:p1,innen:p4,zA,zB}}

/* ---------- T-Stoss ---------- */
// B stösst an die durchlaufende Wand O (ganze Wand oder ein Paar in einer Flucht: hosts)
function nearLines(B,O){const IO=O.I,side=dot(B.ib,IO.n)>0?1:-1,nl=IO.ly.length,face=side>0?0:nl,cn=side>0?IO.core:IO.core+1;return{Lf:lineOf(IO,face),Lc:lineOf(IO,cn),pen:face!==cn}}
const offB=(B,L)=>dot(sub(L.q,B.P),B.ib);// Lage einer Linie entlang B (grösser = weiter im Körper von B)
function joinT(B,O,hosts){const IB=B.I;let {Lf,Lc,pen}=nearLines(B,O);if(B.w.vw)pen=false;// mod:vorwandstd Vorwand stösst stumpf an die Wandfläche, nie durch eine innere Schicht hindurch (Christian 26.12.2026: «Ecke nicht schön und sauber»)
 if(hosts&&hosts.length>1){// Paar in einer Flucht: äusserste Fläche gilt, Kern nur hindurch, wenn beide Hälften gleich aufgebaut sind
  const N=hosts.map(h=>nearLines(B,h));const f=N.reduce((a,b)=>offB(B,b.Lf)>offB(B,a.Lf)?b:a);Lf=f.Lf;
  pen=N.every(x=>x.pen&&Math.abs(offB(B,x.Lf)-offB(B,N[0].Lf))<.002&&Math.abs(offB(B,x.Lc)-offB(B,N[0].Lc))<.002);Lc=N[0].Lc;
  // verschieden dicke Hälften: jede Schicht stösst an die Hälfte, auf deren Seite sie liegt (sonst Spalt in der Ecke)
  if(!pen){const am=i=>{const m=(IB.d[i]+IB.d[i+1])/2,k=N.filter((x,j)=>m*dot(IB.n,hosts[j].ib)>.01);return(k.length===1?k[0]:f).Lf};const lay=layFor(B,am);if(lay){put(B,lay,'zuT');return true}}}
 let lay=layFor(B,i=>pen&&i===IB.core?Lc:Lf);if(!lay){lay=layFor(B,()=>Lf);if(!lay)return false;put(B,lay,'zuT');return true}
 put(B,lay,'zuT');
 if(pen)for(const h of hosts||[O])cutHost(h,B);
 return true}
// Aussparung in den Schichten der durchlaufenden Wand zwischen Fläche und Kern, wo der Kern von B hindurchgeht
function cutHost(O,B){if(B.w.vw)return;const IO=O.I,IB=B.I,side=dot(B.ib,IO.n)>0?1:-1,nl=IO.ly.length,b1=lineOf(IB,IB.core),b2=lineOf(IB,IB.core+1);
 const ks=[];if(side>0)for(let k=0;k<IO.core;k++)ks.push(k);else for(let k=IO.core+1;k<nl;k++)ks.push(k);
 const EO=C.J.get(O.w.id);
 for(const k of ks){const s1=sOn(IO,IO.d[k],b1),s2=sOn(IO,IO.d[k],b2),t1=sOn(IO,IO.d[k+1],b1),t2=sOn(IO,IO.d[k+1],b2);
  if([s1,s2,t1,t2].some(v=>v===null||!isFinite(v)))continue;
  const lo=s1<s2?[s1,t1]:[s2,t2],hi=s1<s2?[s2,t2]:[s1,t1];(EO.xl=EO.xl||[]).push({i:k,lo,hi,o:B.w.id});EO.zx=true}}

/* ---------- Anstoss an eine Ecke (Fläche mit Knick) ---------- */
// F: Knickpunkt X und zwei Strahlen (Richtung weg vom Knick)
function joinPoly(B,X,F){const IB=B.I,nb=IB.ly.length,S=[],side=[];
 const Ls=F.map(r=>({q:X,v:r}));
 for(let j=0;j<=nb;j++){let best=null,bk=-1;
  for(let k=0;k<2;k++){const s=sOn(IB,IB.d[j],Ls[k]);if(s===null||!isFinite(s))continue;const P=C.pt(IB,s,IB.d[j]);const ok=dot(sub(P,X),F[k])>=-1e-6;
   if(!ok)continue;if(best===null||(B.e?s<best:s>best)){best=s;bk=k}}
  if(best===null){// keiner trifft den Strahl: Knickpunkt selbst
   best=dot(sub(X,IB.a),IB.u);bk=-1}
  if(Math.abs(best-B.pe)>MAXX)return false;S.push(best);side.push(bk)}
 const lay=[];for(let i=0;i<nb;i++)lay.push([S[i],S[i+1]]);put(B,lay,'zuY');
 const dX=dot(sub(X,IB.a),IB.n),sX=dot(sub(X,IB.a),IB.u),E=C.J.get(B.w.id);
 for(let i=0;i<nb;i++)if(side[i]!==side[i+1]&&dX<IB.d[i]-1e-6&&dX>IB.d[i+1]+1e-6){const Ee=E[B.e];(Ee.sp=Ee.sp||{})[i]={dv:dX,sX};E.zx=true}
 return true}

/* ---------- nach joints(): Knoten finden und lösen ---------- */
// joints() läuft oft (jedes Neuzeichnen mehrmals): Ergebnis merken, solange sich Wände und Wandtypen nicht ändern
let CACHE={key:null,ops:null};
function keyOf(M,inf){let k='';for(const w of M.walls){const I=inf.get(w.id);k+=w.id+':'+w.lv+':'+w.a[0]+','+w.a[1]+','+w.b[0]+','+w.b[1]+':'+(w.bg||'')+':'+(I?I.ly.map(l=>l[0]+l[1]).join('/'):'')+';'}return k}
function fix(){const M=C.M,J=C.J,inf=C.infC;if(!M||!M.walls)return;
 const key=keyOf(M,inf);
 if(key===CACHE.key){for(const [id,o] of CACHE.ops){const E=J.get(id);if(!E)continue;for(const e of [0,1])if(o.e[e])Object.assign(E[e],o.e[e]);
   if(o.xl){E.xl=o.xl;E.zx=true}if(o.sp)E.zx=true;if(o.drop&&E.x){E.x=E.x.filter(x=>!o.drop.includes(x.o));if(!E.x.length)delete E.x}}return}
 DROP=new Map();fix0();
 const ops=new Map();for(const w of M.walls){const E=J.get(w.id);if(!E)continue;const o={e:[null,null]};let any=false;
  for(const e of [0,1])if(E[e].zu){o.e[e]=E[e].sp?{lay:E[e].lay,kind:E[e].kind,stroke:E[e].stroke,zu:1,sp:E[e].sp}:{lay:E[e].lay,kind:E[e].kind,stroke:E[e].stroke,zu:1};if(E[e].butt)o.e[e].butt=E[e].butt;any=true;if(E[e].sp)o.sp=true}
  if(E.xl){o.xl=E.xl;any=true}if(DROP.has(w.id)){o.drop=DROP.get(w.id);any=true}if(any)ops.set(w.id,o)}
 CACHE={key,ops}}
let DROP=new Map();
function fix0(){const M=C.M,J=C.J,inf=C.infC;STAT={n:0,L:0,T:0,Y:0,K:0};
 const byLv={};M.walls.forEach((w,wi)=>{const I=inf.get(w.id);if(I&&I.L>=0.05)(byLv[w.lv]=byLv[w.lv]||[]).push({w,wi,I})});
 for(const ws of Object.values(byLv)){
  const ends=[];for(const x of ws)for(const e of [0,1])ends.push({...x,e,P:e?x.I.b:x.I.a,ib:e?mul(x.I.u,-1):x.I.u,pe:e?x.I.L:0});
  const par=ends.map((_,i)=>i),fd=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},un=(a,b)=>{par[fd(a)]=fd(b)};
  const skip=new Set();
  for(let x=0;x<ends.length;x++){const X=ends[x];for(let y=x+1;y<ends.length;y++){const Y=ends[y];if(X.w===Y.w)continue;
   const den=cr(X.I.u,Y.I.u);
   if(Math.abs(den)<PAR){if(len(sub(X.P,Y.P))<0.03)un(x,y);continue}
   if(X.w.bg&&X.w.bg===Y.w.bg&&len(sub(X.P,Y.P))<0.03){skip.add(x);skip.add(y);continue}// Bogenwand: Kern löst das
   if(Math.abs(cr(Y.I.u,sub(X.P,Y.I.a)))<=Y.I.T/2+TOL&&Math.abs(cr(X.I.u,sub(Y.P,X.I.a)))<=X.I.T/2+TOL){
    // Achsschnitt muss bei beiden Enden liegen (nicht mitten in einer der Wände)
    const Q=xLine({q:X.I.a,v:X.I.u},{q:Y.I.a,v:Y.I.u});if(!Q)continue;
    const tx=dot(sub(Q,X.P),X.ib),ty=dot(sub(Q,Y.P),Y.ib),sn=Math.abs(den);
    if(tx>(Y.I.T/2+TOL)/sn+1e-6||ty>(X.I.T/2+TOL)/sn+1e-6)continue;
    un(x,y)}}}
  const G=new Map();ends.forEach((X,i)=>{if(skip.has(i))return;const r=fd(i);if(!G.has(r))G.set(r,[]);G.get(r).push(X)});
  for(const g of G.values()){
   // Bogenwand-Stück an einem gemeinsamen Punkt: nichts tun
   if(g.length===1){const B=g[0],O=hostOf(B,ws,false);if(O){if(joinT(B,O)){dropX(B,O);STAT.T++}}continue}
   // läuft eine Wand mitten durch den Punkt? dann stossen alle an
   const O=hostOf(g[0],ws,true);if(O&&g.every(X=>X.w!==O.w)){for(const B of g)if(joinT(B,O)){dropX(B,O);STAT.T++}continue}
   if(g.length===2){const [X,Y]=g;if(Math.abs(cr(X.I.u,Y.I.u))<PAR)continue;// in einer Flucht: Kern (Mauerabsatz)
    const [A,B]=stronger(X,Y)?[X,Y]:[Y,X];if(joinL(A,B))STAT.L++;continue}
   // drei und mehr Wände an einem Punkt
   let pair=null;
   for(let i=0;i<g.length;i++)for(let k=i+1;k<g.length;k++){const X=g[i],Y=g[k];if(X.w===Y.w)continue;
    if(Math.abs(cr(X.I.u,Y.I.u))<PAR&&dot(X.ib,Y.ib)<0&&inFlucht(X,Y)){
     const sc=coreT(X.I)+coreT(Y.I)+X.I.T+Y.I.T;if(!pair||sc>pair.sc+1e-6)pair={X,Y,sc}}}
   if(pair){cont(pair.X);cont(pair.Y);const O=stronger(pair.X,pair.Y)?pair.X:pair.Y;STAT.K++;
    for(const B of g)if(B!==pair.X&&B!==pair.Y){const Ox=hostHalf(B,pair)||O;joinT(B,Ox,[pair.X,pair.Y])}continue}
   // keine Flucht: die zwei stärksten Wände (bei gleichen die geradesten) bilden die Ecke, die übrigen stossen an deren Fläche
   let best=null;for(let i=0;i<g.length;i++)for(let k=i+1;k<g.length;k++){const X=g[i],Y=g[k];if(X.w===Y.w||Math.abs(cr(X.I.u,Y.I.u))<PAR)continue;const d=dot(X.ib,Y.ib),sc=Math.round((X.I.T+Y.I.T+coreT(X.I)+coreT(Y.I))*1000);if(!best||sc>best.sc||(sc===best.sc&&d<best.d))best={X,Y,d,sc}}
   if(!best)continue;const [A,B]=stronger(best.X,best.Y)?[best.X,best.Y]:[best.Y,best.X];const R=joinL(A,B);if(!R)continue;STAT.Y++;
   const ca=cr(A.ib,B.ib);
   for(const S of g){if(S===A||S===B)continue;const inner=Math.sign(cr(A.ib,S.ib))===Math.sign(ca)&&Math.sign(cr(S.ib,B.ib))===Math.sign(ca);
    joinPoly(S,inner?R.innen:R.aussen,[A.ib,B.ib])}
  }}
 STAT.n=STAT.L+STAT.T+STAT.Y+STAT.K}
// durchlaufende Wand am Ende X (interior=true: der Punkt muss klar innerhalb der Wandlänge liegen)
function hostOf(X,ws,interior){let best=null;
 for(const O of ws){if(O.w===X.w)continue;const IO=O.I,sn=Math.abs(cr(X.I.u,IO.u));if(sn<0.2)continue;
  const rel=sub(X.P,IO.a),side=dot(X.ib,IO.n)>0?1:-1,v=dot(rel,IO.n)*side;
  if(v>IO.T/2+TOL||v<-IO.T/2-0.005)continue;
  const Q=xLine({q:X.I.a,v:X.I.u},{q:IO.a,v:IO.u});if(!Q)continue;const al=dot(sub(Q,IO.a),IO.u),m=interior?0.05:-0.01;
  if(al<m||al>IO.L-m)continue;
  // Ende darf nicht schon tief in der Wand liegen (dann ist es ein Kreuz)
  const d=Math.abs(v-IO.T/2);if(!best||d<best.d)best={O,d}}
 return best?best.O:null}
function hostHalf(B,pair){let best=null;for(const X of [pair.X,pair.Y]){const Q=xLine({q:B.I.a,v:B.I.u},{q:X.I.a,v:X.I.u});if(!Q)continue;const t=dot(sub(Q,X.P),X.ib);const k=kernSeite(B,X);if(!best||t>best.t+.03||(Math.abs(t-best.t)<=.03&&k>best.k))best={X,t,k}}return best&&best.X}
// verschieden dicke Wände in einer Flucht: der Kern von B stösst an die Hälfte, auf deren Seite er liegt (sonst Spalt in der Ecke)
function kernSeite(B,X){const m=(B.I.d[B.I.core]+B.I.d[B.I.core+1])/2;return m*dot(B.I.n,X.ib)}
// in einer Flucht: gleiche Achse oder verschieden dicke Wände mit einer gemeinsamen Kante (aussen, Kern oder innen bündig)
function inFlucht(X,Y){const o=cr(X.I.u,sub(Y.P,X.I.a));if(Math.abs(o)<.03)return true;const s=dot(X.I.n,Y.I.n)>0?1:-1,q=dot(sub(Y.P,X.I.a),X.I.n),k=I=>[I.d[0],I.d[I.ly.length],I.d[I.core],I.d[I.core+1]];
 return k(X.I).some(a=>k(Y.I).some(b=>Math.abs(q+s*b-a)<.002))&&Math.abs(o)<(X.I.T+Y.I.T)/4}
// Kreuz-Stoss des Kerns für dieses Paar entfernen (der T-Stoss gilt)
function dropX(B,O){for(const [a,b] of [[B,O],[O,B]]){const E=C.J.get(a.w.id);if(!DROP.has(a.w.id))DROP.set(a.w.id,[]);DROP.get(a.w.id).push(b.w.id);if(E&&E.x){E.x=E.x.filter(x=>x.o!==b.w.id);if(!E.x.length)delete E.x}}}

// Dämmung läuft in die Wand derselben Flucht weiter: dort kein Querstrich (Christian 26.12.2026: «Dass nachher die Isolation durchläuft»)
C.daemmWeiter=(w,I,i,e)=>{const P=e?I.b:I.a,u=e?I.u:mul(I.u,-1),lo=Math.min(I.d[i],I.d[i+1]),hi=Math.max(I.d[i],I.d[i+1]);
 for(const o of C.M.walls){if(o===w||o.lv!==w.lv)continue;const J=C.infC.get(o.id);if(!J||Math.abs(cr(J.u,u))>PAR)continue;const Q=len(sub(J.a,P))<len(sub(J.b,P))?J.a:J.b,r=sub(Q,P);if(Math.abs(dot(r,u))>.05)continue;const R=Q===J.a?J.b:J.a;if(dot(sub(R,P),u)<.05)continue;
  const q=dot(r,I.n),s=dot(I.n,J.n)>0?1:-1;for(let k=0;k<J.ly.length;k++){if(J.ly[k][0]!=='daemm')continue;const a=q+s*J.d[k],b=q+s*J.d[k+1];if(Math.min(a,b)<=lo+.002&&Math.max(a,b)>=hi-.002)return true}}
 return false};
H.jointsNach=H.jointsNach||[];H.jointsNach.push(()=>{try{fix()}catch(e){console.warn('waendezu',e)}});

/* ---------- Schicht teilen (aus wallPieces) ---------- */
H.wzPiece=function(cb,i,I,E,A,B,l,s0L,s1L,s1R,s0R){
 let Q=[{dl:I.d[i],dr:I.d[i+1],s0l:s0L,s0r:s0R,s1l:s1L,s1r:s1R,A,B}];
 const split=(q,end,sp)=>{if(!(sp.dv<q.dl-1e-6&&sp.dv>q.dr+1e-6))return[q];const f=(q.dl-sp.dv)/(q.dl-q.dr);
  if(end===0){const m=q.s1l+(q.s1r-q.s1l)*f;return[{...q,dr:sp.dv,s0r:sp.sX,s1r:m},{...q,dl:sp.dv,s0l:sp.sX,s1l:m}]}
  const m=q.s0l+(q.s0r-q.s0l)*f;return[{...q,dr:sp.dv,s1r:sp.sX,s0r:m},{...q,dl:sp.dv,s1l:sp.sX,s0l:m}]};
 for(const e of [0,1]){const sp=E[e].sp&&E[e].sp[i];if(!sp||(e===0?A.s!==null:B.s!==null))continue;Q=Q.flatMap(q=>split(q,e,sp))}
 const xl=(E.xl||[]).filter(c=>c.i===i);
 for(const c of xl){const at=(v,d)=>v[0]+(v[1]-v[0])*(I.d[i]-d)/((I.d[i]-I.d[i+1])||1);
  Q=Q.flatMap(q=>{const lol=at(c.lo,q.dl),lor=at(c.lo,q.dr),hil=at(c.hi,q.dl),hir=at(c.hi,q.dr);
   if(Math.max(hil,hir)<=Math.min(q.s0l,q.s0r)+1e-6||Math.min(lol,lor)>=Math.max(q.s1l,q.s1r)-1e-6)return[q];
   const out=[];if(lol>q.s0l+1e-6||lor>q.s0r+1e-6)out.push({...q,s1l:Math.min(q.s1l,lol),s1r:Math.min(q.s1r,lor),B:{s:lol,xl:c}});
   if(hil<q.s1l-1e-6||hir<q.s1r-1e-6)out.push({...q,s0l:Math.max(q.s0l,hil),s0r:Math.max(q.s0r,hir),A:{s:hil,xl:c}});return out})}
 for(const q of Q)cb(i,[C.pt(I,q.s0l,q.dl),C.pt(I,q.s1l,q.dl),C.pt(I,q.s1r,q.dr),C.pt(I,q.s0r,q.dr)],{A:q.A,B:q.B,I,E,l,s:[q.s0l,q.s1l,q.s1r,q.s0r]});
 return true};

/* ---------- Umrisslinien: 1:100 nur aussen, Ecken sauber geschlossen ---------- */
// ersetzt die 1:100-Bereinigung von mod/waende2 (ws100): Linienstücke mit Wand auf beiden Seiten fallen weg; danach werden
// alle Linien stumpf beendet und an gemeinsamen Endpunkten mit einem Gehrungskeil geschlossen (kein Überstand bei schrägen
// Ecken, keine Kerbe), freie Enden laufen eckig aus wie bisher.
function inPoly(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function screenPolys(lv){const ps=[];for(const w of C.M.walls){if(w.lv!==lv)continue;const br=!!(C.wandhoehe&&C.wandhoehe.inAnsicht(w));/* mod:wandhoehe */try{C.wallPieces(w,(i,p)=>{const q=p.map(C.W2S);const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);ps.push({q,br,bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})},{lap:true})}catch(_){}}return ps}
const RX=/<line x1="([-\d.e]+)" y1="([-\d.e]+)" x2="([-\d.e]+)" y2="([-\d.e]+)" stroke-width="([\d.]+)"([^>]*)\/>/g;
const f2=v=>(+v).toFixed(2);
function zuLinien(ws,lv){if(C.viewMode!=='plan'&&C.viewMode!=='layout')return ws;
 const Ls=[];let rest0=ws.replace(RX,(m,x1,y1,x2,y2,sw,rest)=>{if(rest.includes('var(--sel)')||rest.includes('dasharray'))return m;
  const a=[+x1,+y1],b=[+x2,+y2];if(len(sub(b,a))<1e-6)return '';Ls.push({a,b,sw:+sw,rest:rest.replace(/ stroke-linecap="[^"]*"/,'')});return ''});
 if(!Ls.length)return ws;
 let L=Ls;
 if(C.scale>=100){// Linien zwischen zwei Wandflächen weg
  const ps=screenPolys(lv);
  const inW=(p,br)=>ps.some(P=>P.br===br&&p[0]>=P.bb[0]-.01&&p[0]<=P.bb[2]+.01&&p[1]>=P.bb[1]-.01&&p[1]<=P.bb[3]+.01&&inPoly(p,P.q));
  L=[];for(const l of Ls){const {a,b}=l,v=sub(b,a),Ln=len(v),nv=[-v[1]/Ln,v[0]/Ln],off=Math.max(l.sw*.5,.5)+.6,ts=[0,1];
   for(const P of ps){if(Math.max(a[0],b[0])<P.bb[0]-1||Math.min(a[0],b[0])>P.bb[2]+1||Math.max(a[1],b[1])<P.bb[1]-1||Math.min(a[1],b[1])>P.bb[3]+1)continue;
    for(let i=0,j=P.q.length-1;i<P.q.length;j=i++){const c=P.q[j],e=sub(P.q[i],c),den=cr(v,e);if(Math.abs(den)<1e-9)continue;const t=cr(sub(c,a),e)/den,s=cr(sub(c,a),v)/den;if(t>1e-6&&t<1-1e-6&&s>=-1e-6&&s<=1+1e-6)ts.push(t)}}
   ts.sort((x,y)=>x-y);const keep=[];
   for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if((t1-t0)*Ln<.05)continue;const mid=add(a,mul(v,(t0+t1)/2));
    if([false,true].some(br=>inW(add(mid,mul(nv,off)),br)&&inW(add(mid,mul(nv,-off)),br)))continue;
    const k=keep[keep.length-1];if(k&&Math.abs(k[1]-t0)<1e-6)k[1]=t1;else keep.push([t0,t1])}
   for(const [t0,t1] of keep)L.push({...l,a:add(a,mul(v,t0)),b:add(a,mul(v,t1))})}}
 // Endpunkte zusammenführen
 const G=new Map(),key=(x,y)=>Math.round(x*2)+','+Math.round(y*2);// Raster 0.5 px
 const E=[];L.forEach((l,i)=>{for(const k of [0,1]){const p=k?l.b:l.a;E.push({i,k,p});}});
 E.forEach((e,j)=>{const gx=Math.round(e.p[0]*2),gy=Math.round(e.p[1]*2);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const g=G.get((gx+dx)+','+(gy+dy));if(g)for(const o of g)if(len(sub(E[o].p,e.p))<.6){(e.nb=e.nb||[]).push(o);(E[o].nb=E[o].nb||[]).push(j)}}
  const kk=gx+','+gy;if(!G.has(kk))G.set(kk,[]);G.get(kk).push(j)});
 // Segment-Raster für T-Punkte (Ende liegt auf einer anderen Linie)
 const S=new Map(),C8=12;L.forEach((l,i)=>{const x0=Math.floor(Math.min(l.a[0],l.b[0])/C8),x1=Math.floor(Math.max(l.a[0],l.b[0])/C8),y0=Math.floor(Math.min(l.a[1],l.b[1])/C8),y1=Math.floor(Math.max(l.a[1],l.b[1])/C8);
  if((x1-x0+1)*(y1-y0+1)>4000)return;for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=x+','+y;if(!S.has(k))S.set(k,[]);S.get(k).push(i)}});
 const onLine=(p,self)=>{const g=S.get(Math.floor(p[0]/C8)+','+Math.floor(p[1]/C8))||[];for(const i of g){if(i===self)continue;const l=L[i],v=sub(l.b,l.a),l2=dot(v,v),t=dot(sub(p,l.a),v)/l2;if(t<=0.001||t>=0.999)continue;
  if(Math.abs(cr(v,sub(p,l.a)))/Math.sqrt(l2)<=Math.max(.6,l.sw*.5))return true}return false};
 const ext=L.map(()=>[0,0]);let wed='';const colOf=r=>{const m=r.match(/ stroke="([^"]+)"/);return m?m[1]:'#111'};
 E.forEach((e,j)=>{const l=L[e.i],h=l.sw/2,dir=nrm(e.k?sub(l.b,l.a):sub(l.a,l.b));// dir zeigt zum Endpunkt hin
  const nb=(e.nb||[]).filter(o=>E[o].i!==e.i);
  if(!nb.length){if(!onLine(e.p,e.i))ext[e.i][e.k]=h;return}
  for(const o of nb){if(o<j)continue;const eo=E[o],lo=L[eo.i],ho=lo.sw/2,d2=nrm(eo.k?sub(lo.a,lo.b):sub(lo.b,lo.a));// d2 zeigt vom Punkt weg
   const sn=cr(dir,d2);if(Math.abs(sn)<0.02)continue;// in einer Flucht
   if(Math.max(h,ho)>1.3*Math.min(h,ho)){// dicke an dünner Linie: dicke bis an die Aussenkante der dünnen verlängern
    if(h>ho)ext[e.i][e.k]=Math.max(ext[e.i][e.k],ho);else ext[eo.i][eo.k]=Math.max(ext[eo.i][eo.k],h);continue}
   const sg=sn>0?-1:1,o1=mul([-dir[1],dir[0]],sg),o2=mul([-d2[1],d2[0]],sg),P=e.p,A1=add(P,mul(o1,h)),A2=add(P,mul(o2,ho));
   const Mp=xLine({q:A1,v:dir},{q:A2,v:d2});let pts;
   // mod:spitz Gehrungskeil höchstens √2 × halbe Strichbreite über den Eckpunkt hinaus (90° bleibt scharf, spitze Ecken ohne Zacke)
   const hm=Math.max(h,ho),D=Math.SQRT2*hm;
   if(Mp&&len(sub(Mp,P))<=D+1e-9)pts=[P,A1,Mp,A2];
   else if(Mp){const bm=nrm(sub(Mp,P)),c1=dot(dir,bm),c2=dot(d2,bm);
    if(c1>.02&&c2<-.02){const X1=add(A1,mul(dir,(D-dot(sub(A1,P),bm))/c1)),X2=add(A2,mul(d2,(D-dot(sub(A2,P),bm))/c2));pts=[P,A1,X1,X2,A2]}else pts=[P,A1,A2]}
   else pts=[P,A1,A2];
   if(Mp){const bm=nrm(sub(Mp,P));pts[0]=sub(P,mul(bm,.5*Math.min(h,ho)))}// mod:spitz Keil greift in die Striche hinein: keine helle Fuge an der Spitze
   wed+=`<polygon data-zk="1" points="${pts.map(q=>f2(q[0])+','+f2(q[1])).join(' ')}" fill="${colOf(l.rest)}" stroke="none"/>`}});// mod:wandbau2 data-zk: Keil (in Haarlinien ausgeblendet)
 const out=L.map((l,i)=>{const v=nrm(sub(l.b,l.a)),a=sub(l.a,mul(v,ext[i][0])),b=add(l.b,mul(v,ext[i][1]));
  return `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke-width="${l.sw}" stroke-linecap="butt"${ext[i][0]||ext[i][1]?` data-zx="${f2(ext[i][0])},${f2(ext[i][1])}"`:''}${l.rest}/>`}).join('');// mod:wandbau2 data-zx: Verlängerung um die halbe Strichbreite (Haarlinien nehmen sie zurück)
 return rest0+out+wed}
H.ws100=H.ws100||[];
{const w2=C.waende2&&C.waende2.ws100,i=w2?H.ws100.indexOf(w2):-1;if(i>=0)H.ws100.splice(i,1)}// 1:100-Bereinigung hier (siehe oben)
H.ws100.push(zuLinien);

/* ---------- doppelte Dämmung bei flächig anliegenden Wänden ---------- */
// Zwei parallele Wände (z.B. Garage am Hauptbau) mit Dämmung auf der Berührseite: liegen die Dämmungen genau übereinander
// (gleich dick), wird die Dämmung der Wand zum Unbeheizten weggelassen (Annahme: Garage, Keller, Abstellraum; sonst die
// kürzere Wand = Anbau). Kern bleibt, wo er ist. Sonst (nebeneinander, verschieden dick, teilweise) ein Eintrag in der Prüfung.
const KALT=/garage|keller|abstell|technik|unbeheiz|carport|schopf|velo|lager|estrich/i;
const daemmIv=I=>I.ly.map((l,k)=>l[0]==='daemm'?{k,lo:I.d[k+1],hi:I.d[k],t:l[1]}:null).filter(Boolean);
function doppelt(lv){const M=C.M,out=[];C.joints();const inf=C.infC;
 const ws=M.walls.filter(w=>(!lv||w.lv===lv)&&C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm'));
 for(let x=0;x<ws.length;x++)for(let y=x+1;y<ws.length;y++){const w=ws[x],o=ws[y];if(w.lv!==o.lv)continue;const I=inf.get(w.id),O=inf.get(o.id);if(!I||!O)continue;
  if(Math.abs(cr(I.u,O.u))>0.01)continue;const c=dot(sub(O.a,I.a),I.n);if(Math.abs(c)>(I.T+O.T)/2+0.02)continue;
  const sa=dot(sub(O.a,I.a),I.u),sb=dot(sub(O.b,I.a),I.u),s0=Math.max(0,Math.min(sa,sb)),s1=Math.min(I.L,Math.max(sa,sb));if(s1-s0<0.3)continue;
  const sg=dot(O.n,I.n)>0?1:-1;
  for(const a of daemmIv(I))for(const b0 of daemmIv(O)){const b={...b0,lo:Math.min(c+sg*b0.lo,c+sg*b0.hi),hi:Math.max(c+sg*b0.lo,c+sg*b0.hi)};
   const ov=Math.min(a.hi,b.hi)-Math.max(a.lo,b.lo),gap=Math.max(a.lo,b.lo)-Math.min(a.hi,b.hi);let art=null;
   if(ov>0.01&&Math.abs(a.t-b.t)<0.005&&ov>0.9*a.t)art='gleich';else if(ov>0.01)art='teil';else if(gap<=0.012)art=Math.abs(a.t-b.t)<0.005?'neben':'dick';
   if(!art)continue;
   // Raum auf der Kernseite (weg von der Dämmung): kalt (Garage …)? true/false, ohne Raum null
   const kalt=(W,J,k)=>{const m0=add(I.a,mul(I.u,(s0+s1)/2)),mid=add(J.a,mul(J.u,dot(sub(m0,J.a),J.u))),side=(J.d[k]+J.d[k+1])>0?-1:1,q=add(mid,mul(J.n,side*(J.T/2+.4)));
    const r=M.rooms.find(r=>r.lv===W.lv&&C.inPoly(q,r.poly));return r?(C.masse2?C.masse2.roomKalt(r)/* gleiche Regel wie die Prüfung (Reduit im Wohngeschoss warm) */:KALT.test((r.name||'')+' '+(r.nutz||''))):null};
   const kw=kalt(w,I,a.k),ko=kalt(o,O,b0.k);let los;
   if(kw===true&&ko!==true)los='w';else if(ko===true&&kw!==true)los='o';else los=I.L<O.L-1e-6?'w':'o';
   const [keep,lose,LI,lk]=los==='w'?[o,w,I,a.k]:[w,o,O,b0.k];
   const t0=los==='w'?s0:Math.min(dot(sub(add(I.a,mul(I.u,s0)),O.a),O.u),dot(sub(add(I.a,mul(I.u,s1)),O.a),O.u)),
    t1=los==='w'?s1:Math.max(dot(sub(add(I.a,mul(I.u,s0)),O.a),O.u),dot(sub(add(I.a,mul(I.u,s1)),O.a),O.u));
   out.push({art,keep,lose,k:lk,s0:t0,s1:t1,ta:a.t,tb:b0.t,key:[w.id,o.id].sort().join('|')})}}
 return out}
// Wand ohne Dämmung (Kern bleibt an seinem Platz): eigener Typ, im Modell gespeichert
function typOhne(type,k){const T=C.WT[type],key=type+'~oD'+k;if(!C.WT[key]){const d={name:T.name+' ohne Dämmung (an Nachbarwand)',kurz:T.kurz+' o.D.',layers:T.layers.filter((_,i)=>i!==k).map(l=>[...l]),putz:T.putz?[...T.putz]:undefined,gr:T.gr||'aussen'};
  C.WT[key]=d;const M=C.M;M.wtzu=M.wtzu||{};M.wtzu[key]=d}return key}
H.start.push(()=>{const W=C.M&&C.M.wtzu;if(W)for(const [k,d] of Object.entries(W))C.WT[k]=JSON.parse(JSON.stringify(d))});
function ohneDaemm(D,anruecken){const M=C.M;let w=D.lose;const I0=C.infC.get(w.id)||C.info(w);
 // nur das anliegende Stück
 if(D.s1<I0.L-0.05){C.splitWallAt(w,D.s1)}if(D.s0>0.05){const w2=C.splitWallAt(w,D.s0);if(w2)w=w2}
 const I=C.info(w),n=I.ly.length,k=D.k;if(k!==0&&k!==n-1)return null;
 const t=I.ly[k][1],sh=k===0?-t/2:t/2,mv=mul(I.n,sh+(anruecken?(k===0?t:-t):0));
 const oldA=[...w.a],oldB=[...w.b];w.type=typOhne(w.type,k);w.a=add(w.a,mv);w.b=add(w.b,mv);
 // Wände, die an den alten Enden anschlossen, mitführen (auf die neue Achse)
 for(const y of M.walls){if(y===w||y.lv!==w.lv)continue;const Y=C.info(y);if(Math.abs(cr(Y.u,I.u))<0.2)continue;
  for(const e of ['a','b'])for(const P of [oldA,oldB])if(len(sub(y[e],P))<0.03){const Q=xLine({q:y.a,v:Y.u},{q:w.a,v:I.u});if(Q)y[e]=Q}}
 return w}
let SIG=null,MERGED=new Set(),LASTV=-1;
const sigOf=w=>w.a.join(',')+'|'+w.b.join(',')+'|'+w.type+'|'+w.lv;
function nachAenderung(){const M=C.M;if(!M||!M.walls)return;if(C.VER===LASTV)return;LASTV=C.VER;
 const now=new Map(M.walls.map(w=>[w.id,sigOf(w)]));if(!SIG){SIG=now;return}
 const neu=new Set([...now].filter(([id,s])=>SIG.get(id)!==s).map(([id])=>id));SIG=now;if(!neu.size)return;
 if(neu.size>6&&neu.size>M.walls.length*.5)return;// ganzes Modell neu (Laden, Projektwechsel): nichts von selbst ändern
 const D=doppelt(null).filter(d=>d.art==='gleich'&&(neu.has(d.keep.id)||neu.has(d.lose.id))&&!MERGED.has(d.key));if(!D.length)return;
 setTimeout(()=>{let n=0;const seen=new Set();for(const d of D){if(seen.has(d.lose.id))continue;seen.add(d.lose.id);MERGED.add(d.key);if(ohneDaemm(d))n++}
  if(!n)return;C.commit();SIG=new Map(C.M.walls.map(w=>[w.id,sigOf(w)]));LASTV=C.VER;
  C.say((n===1?'2 Dämmungen zusammengelegt':n+'× doppelte Dämmung zusammengelegt')+' – Dämmung bleibt auf der Seite zum Unbeheizten.');
  const a=document.querySelector('#ans');if(a){const b=document.createElement('button');b.className='wzundo';b.textContent='rückgängig?';b.style.cssText='margin-left:8px;font:inherit;padding:1px 8px;border:1px solid #0a84ff;border-radius:6px;background:#fff;color:#0a84ff;cursor:pointer';
   b.onclick=()=>{C.undo();SIG=new Map(C.M.walls.map(w=>[w.id,sigOf(w)]));LASTV=C.VER;C.say('Wieder zwei Dämmungen – steht in der Prüfung.')};a.appendChild(b)}},0)}
H.refresh.push(()=>{try{nachAenderung()}catch(e){console.warn('waendezu',e)}});
H.start.push(()=>{SIG=null;LASTV=-1});
// Prüfung: was nicht von selbst ging
const nm=w=>w.nr||w.id;
H.checks.push(()=>{const out=[];try{for(const d of doppelt(C.M.cur)){const a=nm(d.keep),b=nm(d.lose);
  if(d.art==='gleich')out.push(['w',`Zwei Dämmungen übereinander (${a} und ${b}): eine genügt.`,d.lose.id,'Wandanschluss']);
  else if(d.art==='neben')out.push(['w',`Zwei Dämmungen nebeneinander (je ${Math.round(d.ta*100)} cm) zwischen ${a} und ${b}: eine genügt.`,d.lose.id,'Wandanschluss']);
  else if(d.art==='dick')out.push(['w',`Zwei Dämmungen nebeneinander (${Math.round(d.ta*100)} und ${Math.round(d.tb*100)} cm) zwischen ${a} und ${b}: bitte eine Wand ohne Dämmung wählen.`,d.lose.id,'Wandanschluss']);
  else out.push(['w',`Dämmungen von ${a} und ${b} überlappen sich: Wände liegen ineinander.`,d.lose.id,'Wandanschluss'])}}catch(e){}return out});
if(C.hgFix){C.hgFix.push([/Zwei Dämmungen übereinander/,'Zusammenlegen',c=>{const d=doppelt(null).find(d=>d.lose.id===c[2]&&d.art==='gleich');if(!d)return null;return ohneDaemm(d)?'Dämmungen zusammengelegt.':null}]);
 C.hgFix.push([/Zwei Dämmungen nebeneinander \(je/,'Eine weglassen',c=>{const d=doppelt(null).find(d=>d.lose.id===c[2]&&d.art==='neben');if(!d)return null;return ohneDaemm(d,true)?`Dämmung von ${nm(d.lose)} weggelassen, Wand um ${Math.round(d.tb*100)} cm angerückt.`:null}])}

/* ---------- Prüfgeometrie (für Tests und Prüfung) ---------- */
// alle Schichtflächen eines Geschosses in Metern
function flaechen(lv){C.joints();const out=[];for(const w of C.M.walls){if(w.lv!==lv)continue;C.wallPieces(w,(i,p,m)=>out.push({w:w.id,i,mat:m.l[0],p:p.map(q=>[q[0],q[1]])}))}return out}

C.waendezu={fix,flaechen,doppelt,ohneDaemm,get stat(){return STAT},TOL};
