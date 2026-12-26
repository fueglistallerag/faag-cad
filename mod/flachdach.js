// mod:flachdach – ein Flachdach für 3D, Ansicht, Schnitt, Dachaufsicht und Höhen (Christian 25.12.2026: «In der Ansicht wie im 3D habe ich
// einen Dachvorsprung, im Schnitt … fehlt der ganze komplette Dachaufbau»).
// – Der Schnitt zeigt denselben Dachkörper wie Ansicht und 3D, über den ganzen Umriss mit Vorsprung. Mit Dachtyp (M.roof.dt) in Schichten,
//   ohne Dachtyp als Block mit rotem Hinweis «Dachaufbau offen».
// – Dachrand und Vordach nach Bürodetail 11 und 27 (597): M.roof.rand = {h: Dachrand über OK Dachaufbau}. Der Dachaufbau endet an der Fassade,
//   der Vorsprung ist eine dünne Platte auf der Decke, 60 cm auf der Decke verankert. Statik nach Angabe Bauingenieur.
// – Ohne Dachtyp Hinweis «Bürostandard Flachdach» mit «Beheben»; bestehende Zeichnungen ändern sich nie still.
import './typen.js';import {pcLaden} from './pcladen.js';
const C=window.CAD,H=C.HOOKS;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let PC=null;pcLaden().then(x=>{PC=x}).catch(()=>{});
const TYP='DAK',R=()=>C.M&&C.M.roof,typ=()=>{const r=R(),d=r&&r.dt&&C.typen&&C.typen.get(r.dt);return d&&d.gr==='flach'?d:null};
// Masse aus Detail 11/27: Platte UK 3 cm über OK Decke, aussen 7 cm, an der Fassade 11 cm stark; Dachrand 6 cm breit, 4 cm über OK Begrünung
// Christian 26.12.2026 16:26: «keine Unterkonstruktion, 6 cm dicke Dreischichtplatte direkt auf die Betonplatte … an einem Stück bis nach Aussen».
// uk = Dampfsperre zwischen Beton und Platte, keil = Gefällskeil unter der Abdichtung (aussen 0)
const VD={uk:.005,pl:.06,keil:.04,anker:.60,tropf:.05},RAND={h:.04,b:.06},BRETT={v:.31,vorn:.12};
// Detail 05: Blech 5 % nach innen, 3 cm vor der Fassade, 5 cm Tropfkante, 3 cm über die Dämmung nach innen; Dämmung bis 1 cm unter das Blech
const B05={gef:.05,vor:.03,tropf:.05,inn:.03,t:.006,ueb:.02};
// Stärke ausserhalb des Tragwerks (Dämmung und Putz) der Wand im obersten Geschoss an der Kante e; Vorgabe 24 cm
function aussenD(e){const top=C.M.levels[C.M.levels.length-1];if(!top||!C.wallPieces)return .24;let best=null;
 for(const w of C.M.walls){if(w.lv!==top.id||w.ab||w.arc)continue;const I=C.infC&&C.infC.get(w.id);if(!I||Math.abs(I.u[0]*e.n[0]+I.u[1]*e.n[1])>.1)continue;
  let cmx=-1e9,smx=-1e9,hit=false;C.wallPieces(w,(k,p,m)=>{for(const q of p){const s=(q[0]-e.a[0])*e.n[0]+(q[1]-e.a[1])*e.n[1],t=(q[0]-e.a[0])*e.u[0]+(q[1]-e.a[1])*e.u[1];
   if(Math.abs(s)<.03&&t>-.1&&t<Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])+.1)hit=true;smx=Math.max(smx,s);if(k===m.I.core)cmx=Math.max(cmx,s)}});
  if(hit&&cmx>-1e8&&Math.abs(smx)<.03){const d=-cmx;if(d>.05&&d<.5&&(!best||d>best))best=d}}
 return best||.24}
// Dachrand: von Hand (M.roof.rand), sonst Bürostandard, sobald ein Dachtyp gewählt ist (Christian 26.12.2026: «hier der Dachrand. Ist einfach fertig»).
// Vorher zeigte ein Dach mit Typ, aber ohne rand weder Rand noch Vordach und meldete nichts. rand:0 = ausdrücklich ohne.
const randVon=r=>!r||r.rand===0?null:r.rand||(typ()?{h:RAND.h}:null);
// Vordach: Platte pl (r.vdd), darauf Keil im Gefälle nach aussen, Abdichtung und Blech; aus/inn = ganze Stärke aussen und an der Fassade, über 60 cm Auskragung flacher (3 %)
const plD=r=>Math.max(.03,Math.min(.2,+r.vdd||VD.pl)),vordachD=(r,V)=>{const pl=plD(r),aus=pl+2*B05.t;return{pl,aus,inn:aus+Math.min(V,.6)*VD.keil/.6+Math.max(0,V-.6)*.03}};
// Konstruktionsbrett vor die Fassade gerückt, damit das Fallrohr ohne Versatz vom Ablauf hinunterläuft (Christian 26.12.2026 16:27): Aussenseite des Bretts vor der Fassade.
// Vorgabe 31 cm = Fallrohr 10 cm vor der Fassade (Mitte) + halbe Rinne 15 + Brett 6; r.brett von Hand. Vorne bleiben mind. 12 cm Vordach, sonst steht das Brett an der Fassade.
const brettD=r=>Math.max(0,Math.min(1.5,r&&r.brett!==undefined?+r.brett:BRETT.v)),brettV=(r,base,V)=>{const w=brettD(r),b=V.map(v=>v>.02&&v>=w+BRETT.vorn-1e-6?w:0),N=b.length,pr=(i,j)=>Math.abs(base[i].u[0]*base[j].u[1]-base[i].u[1]*base[j].u[0])<1e-6;
 for(let k=0;k<N;k++)for(let i=0;i<N;i++){const j=(i+1)%N;if(b[i]!==b[j]&&pr(i,j))b[i]=b[j]=0}return b};// in einer Flucht kein Sprung
// Kragplatte über einer Loggia im obersten Geschoss: Annahme 20 cm (r.krag), OK 1.5 % nach aussen
const KR={d:.20,gef:.015,abd:.01},kragD=r=>Math.max(.12,Math.min(.4,+(r||{}).krag||KR.d));
const ohneIv=(a,M)=>M.reduce((L,m)=>L.flatMap(v=>m[1]<=v[0]||m[0]>=v[1]?[v]:[[v[0],m[0]],[m[1],v[1]]].filter(q=>q[1]-q[0]>.005)),[a]);
// Teile der Decke über Loggia/Balkon ausserhalb der gedämmten Hülle: {P Umriss, i/e Fassadenkante, s0,s1 Bereich an der Kante, t Tiefe, aussen Kanten mit Normale}
const AUSS=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;let PK={k:null,v:[]};
function platten(base){const M=C.M,top=M.levels[M.levels.length-1];if(!top||!C.huelle||!C.huelle.gedeckt)return[];const L=M.rooms.filter(r=>r.lv===top.id&&AUSS.test(r.name||'')&&r.poly&&r.poly.length>2);if(!L.length)return[];
 if(!base){base=C.dach4.baseEdges(top.id);if(!base)return[]}const lo=M.levels[M.levels.length-2],k=JSON.stringify([!!PC,L.map(r=>[r.poly,r.name]),base.map(e=>e.a),M.walls.filter(w=>lo&&w.lv===lo.id).map(w=>[w.a,w.b,w.type])]);if(PK.k===k)return PK.v;const B=base.map(e=>e.a),o=[];
 const ab=(e,q)=>(q[0]-e.a[0])*e.n[0]+(q[1]-e.a[1])*e.n[1],lg=(e,q)=>(q[0]-e.a[0])*e.u[0]+(q[1]-e.a[1])*e.u[1];
 for(const r of L)for(const G of C.huelle.gedeckt(r))for(const F of C.huelle.minus(G,[B])){let P=F[0].map(q=>[...q]);if(P.length<3||Math.abs(C.polyArea(P))<.15)continue;if(C.polyArea(P)<0)P.reverse();
  // Fassadenkante, an der die Platte hängt; Raumkante liegt oft einige cm davor
  let bi=-1,bw=.3;base.forEach((e,i)=>{const T=P.filter(q=>Math.abs(ab(e,q))<.25).map(q=>lg(e,q));if(T.length<2)return;const w=Math.min(Math.max(...T),Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]))-Math.max(0,Math.min(...T));if(w>bw){bw=w;bi=i}});if(bi<0)continue;const e=base[bi];
  P=P.map(q=>{const d=ab(e,q);return Math.abs(d)<.25?[q[0]-e.n[0]*d,q[1]-e.n[1]*d]:q});const S=P.filter(q=>Math.abs(ab(e,q))<.01).map(q=>lg(e,q)),t=Math.max(...P.map(q=>ab(e,q)));if(t<.3)continue;
  const aussen=[];P.forEach((a,j)=>{const b=P[(j+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.02)return;const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];if(C.inPoly([m[0]+n[0]*.03,m[1]+n[1]*.03],B)||base.some(x=>Math.abs(ab(x,m))<.01&&lg(x,m)>0&&lg(x,m)<Math.hypot(x.b[0]-x.a[0],x.b[1]-x.a[1])))return;aussen.push([a,b,n])});
  o.push({id:r.id,P,i:bi,e,s0:Math.min(...S),s1:Math.max(...S),t,aussen})}
 PK={k,v:o};return o}
// Decke des obersten Geschosses ohne diese Teile (index.html, Schnitt und 3D): die zeichnet koerper() dünner
function ohneKrag(r,parts){if(!AUSS.test(r.name||''))return parts;const M=C.M,top=M.levels[M.levels.length-1],d=R();if(!top||r.lv!==top.id||!d||d.typ!=='flach'||!randVon(d))return parts;const L=platten();if(!L.some(p=>p.id===r.id))return parts;const B=C.dach4.baseEdges(top.id).map(e=>e.a);
 const zu=[];for(const P of parts)try{zu.push(...PC.intersection([[...P,P[0]]],[[...B,B[0]]]).map(g=>g[0].slice(0,-1)))}catch(e){return[]}return zu}
const r3=v=>Math.round(v*1000)/1000,cm=v=>String(Math.round(v*1000)/10).replace('.',',');

/* ================= Körper (mod/dach4.js ruft das für das Flachdach mit Dachrand) ================= */
// base/roofE: Kanten an der Fassade und am Vorsprung mit gleicher Nummer; versetzt(d): Fassadenlinie um d nach aussen
function koerper(r,{zE,z1,base,roofE,V,versetzt,bv=V.map(()=>0)}){const o=[],rd=randVon(r),inn=versetzt(-RAND.b),zR=z1+(rd.h??RAND.h),Z=(p,z)=>[p[0],p[1],z],PL=platten(base),t=B05.t;
 const lp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],auss=versetzt(2*t),aussI=versetzt(t),kap=versetzt(-RAND.b-2*t),RL=versetzt(0);
 // Stelle f der Fassadenkante i auf eine Randlinie übertragen (an den Ecken bis zur Ecke der Randlinie)
 const auf=(A,e,f)=>{if(f<1e-6)return A.a;if(f>1-1e-6)return A.b;const p=lp(e.a,e.b,f),d=(p[0]-A.a[0])*A.u[0]+(p[1]-A.a[1])*A.u[1];return[A.a[0]+A.u[0]*d,A.a[1]+A.u[1]*d]};
 const st=(mat,q,zu,zo,x)=>o.push({mat,...x,bot:q.map((p,j)=>Z(p,zu[j])),top:q.map((p,j)=>Z(p,zo[j]))}),z4=(a,b=a)=>[a,a,b,b];
 base.forEach((e,i)=>{
  if(V[i]>.02&&roofE[i]){// Detail 11/27: Dreischichtplatte in einem Stück, Gefällskeil, Abdichtung, Blech mit Tropfkante
   const L=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])||1,B=bv[i],W=V[i],{pl,aus,inn:di}=vordachD(r,W-B),zu=zE+VD.uk,
    frei=ohneIv([0,1],PL.filter(p=>p.i===i&&p.t>=W-.05).map(p=>[p.s0/L,p.s1/L]));// unter der Kragplatte aus Beton braucht es keine zweite Platte
   const Pk=(f,d)=>{if(B&&d===B)return auf(RL[i],e,f);const a=lp(e.a,e.b,f),b=f<1e-6?roofE[i].a:f>1-1e-6?roofE[i].b:[a[0]+e.n[0]*W,a[1]+e.n[1]*W];return lp(a,b,d/W)};
   for(const [f0,f1] of frei){const q=(d0,d1)=>[Pk(f0,d0),Pk(f1,d0),Pk(f1,d1),Pk(f0,d1)],zo=d=>zu+di-(di-aus)*(d-B)/(W-B),w1=W-.012;
    st('holz',q(0,w1),z4(zu),z4(zu+pl),{vd:1});
    st('holz',q(B,w1),z4(zu+pl),[B,B,w1,w1].map(d=>Math.max(zu+pl,zo(d)-2*t)),{vd:1});
    st('abd',q(B,w1),[B,B,w1,w1].map(d=>zo(d)-2*t),[B,B,w1,w1].map(d=>zo(d)-t),{vd:1});
    st('frame',q(B,W),[B,B,W,W].map(d=>zo(d)-t),[B,B,W,W].map(zo),{vd:1,blech:1});
    st('frame',q(W-t,W),z4(zu-VD.tropf),z4(zo(W)-t),{vd:1,blech:1})}
   if(inn&&inn[i]&&auss&&kap){const A=auss[i],I=aussI[i],K=kap[i],zk=zR-B05.gef*(RAND.b+4*t);
    // Konstruktionsbrett auf der Platte, Abdichtung und Blech darüber gezogen
    for(const [f0,f1,b] of [...frei.map(f=>[...f,1]),...ohneIv([0,1],frei).map(f=>[...f,0])])st('holz',[auf(RL[i],e,f0),auf(RL[i],e,f1),auf(inn[i],e,f1),auf(inn[i],e,f0)],z4(zE+(b?VD.uk+pl:0)),z4(zR-t,zk-t),{rand:1});
    for(const [f0,f1,b] of [...frei.map(f=>[...f,1]),...ohneIv([0,1],frei).map(f=>[...f,0])]){const zv=b?zu+di:zE+KR.abd;st('frame',[auf(I,e,f0),auf(I,e,f1),auf(A,e,f1),auf(A,e,f0)],z4(zv),z4(zR-t),{rand:1,blech:1})}
    st('frame',[A.a,A.b,K.b,K.a],z4(zR-t,zk-t),z4(zR,zk),{rand:1,blech:1});
    st('frame',[inn[i].a,inn[i].b,K.b,K.a],z4(zk-.03),z4(zk-t),{rand:1,blech:1})}}
  if(inn&&inn[i]&&!(V[i]>.02)){// umstellen: Dachvorsprung der Kante eintippen (0 = Detail 05, mit Vorsprung = Detail 11/27)
// gerader Dachrand nach Bürodetail 05 (597): Fassadendämmung hochgezogen bis unter die Abdeckung, Blech 5 % nach innen,
   // Tropfkante 3 cm vor der Fassade, 5 cm hinunter (Christian 25.12.2026 16:59: «wenn es ein gerader Dachrand ist, dann braucht es das andere Detail»)
   const dT=aussenD(e),n=e.n,ra=RL[i].a,rb=RL[i].b,F=(p,d)=>[p[0]+n[0]*d,p[1]+n[1]*d],zA=zR+B05.ueb,zI=zA-B05.gef*(dT+B05.vor+B05.inn);
   const q=[ra,rb,F(rb,-dT),F(ra,-dT)];o.push({mat:'daemm',rand:1,d05:1,bot:q.map(p=>Z(p,zE)),top:q.map((p,j)=>Z(p,j<2?zA-B05.t:zI-B05.t+B05.gef*B05.inn))});
   const c=[F(ra,B05.vor),F(rb,B05.vor),F(rb,-dT-B05.inn),F(ra,-dT-B05.inn)];o.push({mat:'frame',rand:1,d05:1,blech:1,bot:c.map((p,j)=>Z(p,(j<2?zA:zI)-B05.t)),top:c.map((p,j)=>Z(p,j<2?zA:zI))});
   const t=[F(ra,B05.vor),F(rb,B05.vor),F(rb,B05.vor-B05.t),F(ra,B05.vor-B05.t)];o.push({mat:'frame',rand:1,d05:1,blech:1,bot:t.map(p=>Z(p,zA-B05.tropf)),top:t.map(p=>Z(p,zA))})} });
 // Decke über der Loggia im obersten Geschoss: Kragplatte statt der ganzen Deckenstärke, OK im Gefälle nach aussen
 for(const p of PL){const zo=q=>zE-KR.gef*Math.max(0,(q[0]-p.e.a[0])*p.e.n[0]+(q[1]-p.e.a[1])*p.e.n[1]),zu=zE-kragD(r);
  for(const Q of C.dach4.convexParts(p.P))for(const q of C.dach4.asQuads(Q)){o.push({mat:'beton',vd:1,krag:1,bot:q.map(v=>Z(v,zu)),top:q.map(v=>Z(v,zo(v)))});o.push({mat:'abd',vd:1,krag:1,bot:q.map(v=>Z(v,zo(v))),top:q.map(v=>Z(v,zo(v)+KR.abd))})}
  for(const [a,b,n] of p.aussen){const f=(v,k)=>[v[0]+n[0]*k,v[1]+n[1]*k];o.push({mat:'frame',vd:1,krag:1,blech:1,bot:[a,b,f(b,t),f(a,t)].map(v=>Z(v,zo(v)-.05)),top:[a,b,f(b,t),f(a,t)].map(v=>Z(v,zo(v)+KR.abd+t))})}}
 return{solids:o,zR,innen:inn?inn.map(e=>e.a):base.map(e=>e.a),platten:PL}}

/* ================= Schnitt ================= */
const UD=E=>[q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1]];
// Schnittlinie durch einen Umriss: alle Stücke, auch bei einspringenden Ecken
function stuecke(P,E){const [U,D]=UD(E),u=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=D(a),db=D(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);u.push(U([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))}}
 u.sort((a,b)=>a-b);const o=[];for(let i=0;i+1<u.length;i+=2)if(u[i+1]-u[i]>1e-3)o.push([u[i],u[i+1]]);return o}
H.elevPost.push(D=>{const E=D.E,g=D.RG,r=R();if(!E||!E.cut||!g||g.typ!=='flach'||!g.poly||!r)return;
 const rand=!!g.rand,iv=stuecke(rand?g.rbase:g.poly,E);if(!iv.length)return;const d=typ(),ob=d?C.typen.parts(d).oben:null,top=C.M.levels[C.M.levels.length-1],zT=top.z+top.h;
 // Wände des obersten Geschosses enden an der Unterkante des Dachaufbaus: darüber geht die Dachdämmung durch
 for(const c of D.cuts){if(c.poly||c.mat==='andere'||!(c.z0<g.zE-.3&&c.z1>g.zE+.005&&c.z1<=zT+.02))continue;if(iv.some(v=>c.u0>=v[0]-.03&&c.u1<=v[1]+.03))c.z1=g.zE}
 // gerader Rand nach Detail 05: Dachaufbau endet an der hochgezogenen Fassadendämmung statt am 6-cm-Brett
 const kr=[];if(rand){const [U,Dp]=UD(E);g.redges.forEach((e,i)=>{if(g.vors[i]>.02)return;const da=Dp(e.a),db=Dp(e.b);if(!((da<=0&&db>0)||(da>0&&db<=0)))return;const t=da/(da-db);
  const nS=e.n[0]*E.u[0]+e.n[1]*E.u[1],nu=Math.abs(nS);if(nu<.2)return;kr.push([U([e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t]),aussenD(g.edges[i])/nu,Math.sign(nS)])})}
 D.d05=kr.map(k=>({u:k[0],d:k[1],s:k[2]}));
 const rb=u=>{const k=kr.find(x=>Math.abs(x[0]-u)<.02);return k?k[1]:RAND.b};
 for(const [a,b] of iv){const u0=rand?a+rb(a):a,u1=rand?b-rb(b):b;if(u1-u0<.05)continue;
  const gef=ob&&C.dachw&&C.dachw.schnitt(g,E,u0,u1);if(gef){D.cuts.push(...gef);continue}
  if(!ob){D.cuts.push({u0,u1,z0:g.zE,z1:g.zF,mat:'daemm',ty:'dach',offen:1});continue}
  let z=g.zF;ob.forEach((l,j)=>{const z0=j===ob.length-1?g.zE:z-l[1];D.cuts.push({u0,u1,z0,z1:z,mat:l[0],ty:'dach',...(l[5]?{art:l[5]}:{})});z=z0})}
 if(rand){// Vordachplatte läuft unter der Dämmung bis auf die Decke (Detail 11/27: 60 cm ab Fassade innen)
  const [U,Dp]=UD(E);g.edges.forEach((e,i)=>{if(!(g.vors[i]>.02))return;const da=Dp(e.a),db=Dp(e.b);if(!((da<=0&&db>0)||(da>0&&db<=0)))return;const t=da/(da-db),u=U([e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t]),nu=e.n[0]*E.u[0]+e.n[1]*E.u[1];if(Math.abs(nu)<.2)return;
   const w=u-nu/Math.abs(nu)*(VD.anker+(+g.aw||.36)-.18)/Math.abs(nu);const s=Math.sign(nu),sL=(U([e.a[0],e.a[1]]),((x=>(x[0]-e.a[0])*e.u[0]+(x[1]-e.a[1])*e.u[1])([e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t]))),dT=aussenD(e)/Math.abs(nu),re=(a,b,z0,z1,mat,x)=>D.cuts.push({u0:Math.min(a,b),u1:Math.max(a,b),z0,z1,mat,ty:'dach',vdp:1,...x});
   if((g.platten||[]).some(p=>p.i===i&&p.t>=g.vors[i]-.05&&sL>p.s0&&sL<p.s1)){// Kragplatte: gedämmte Fuge in der Flucht der Fassadendämmung
    const kd=kragD(r);for(const c of D.cuts)if(!c.poly&&c.mat!=='beton'&&c.z1>g.zE-kd+.005&&c.z0<g.zE-kd&&c.ty!=='dach'&&Math.min(c.u1,Math.max(u,u-s*dT))-Math.max(c.u0,Math.min(u,u-s*dT))>.005)c.z1=g.zE-kd;
    re(u,u-s*dT,g.zE-kd,g.zE,'daemm',{ty:'krag',kpa:1,kpaL:{u:u-s*dT/2,z:g.zE-kd,art:'kpa'}});return}
   // Fassadendämmung bis unter die Platte; Dreischichtplatte in einem Stück ab der Decke (60 cm) bis vorne: der Teil ausserhalb wird verlängert, keine Fuge an der Fassade
   const zu=g.zE+VD.uk,zo=zu+plD(r),k=D.cuts.findIndex(c=>c.rg&&c.mat==='holz'&&c.poly&&c.poly.every(q=>q[1]>zu-.002&&q[1]<zo+.002)&&c.poly.some(q=>Math.abs(q[0]-u)<.01));
   re(u,u-s*dT,g.zE,zu,'daemm');let v=u;if(k>=0){const c=D.cuts.splice(k,1)[0];v=s>0?Math.max(...c.poly.map(q=>q[0])):Math.min(...c.poly.map(q=>q[0]))}
   re(v,w,zu,zo,'holz',{nox:1,dsp:1})})}});
// Beschriftung: Schichten von oben nach unten, ohne Dachtyp rot «offen»
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut||C.M.aufLab===false||!D.RG||D.RG.typ!=='flach')return'';const mz=C.dachw?C.dachw.mitteZ:c=>(c.z0+c.z1)/2,EW=D.RG.entw,L=D.cuts.filter(c=>c.ty==='dach'&&!c.vdp&&c.mat!=='holz');if(!L.length)return'';
 const br=Math.max(...L.map(c=>c.u1-c.u0)),b0=L.find(c=>c.u1-c.u0>br-1e-6),S=L.filter(c=>Math.abs(c.u0-b0.u0)<1e-6).sort((a,b)=>mz(b,b0.u0+.01)-mz(a,b0.u0+.01)),d=typ(),T=C.T||(v=>v*(C.pv.s/ (1000/(C.scale||50)))),fs=T(1.8),lh=fs*1.25,f=v=>v.toFixed(1),u=b0.u0+(b0.u1-b0.u0)*.62;
 const rand=D.RG.rand,mm=v=>Math.round(v*1000),ob=d?C.typen.parts(d).oben:[],Z=d?['Dach '+d.kurz+':',...ob.map((l,i)=>(l[2]||C.MATNAME[l[0]])+(EW&&i===EW.S.id?` im Gefälle ${String(Math.round(EW.g*1000)/10)} %, ${mm(EW.mind+C.dachw.RINNE.t)}–`:' ')+mm(l[1])),(C.typen.parts(d).trag[2]||'Stahlbeton')+' '+mm(C.typen.parts(d).trag[1])]:[`Dachaufbau ${cm(D.RG.zF-D.RG.zE)} cm: offen, kein Dachtyp gewählt`];
 const w=C.W2S([u,D.RG.zF]),y0=w[1]-T(4)-(Z.length-1)*lh,x=w[0]+T(6);
 // mögliche Stellen über die ganze Breite, Platz und Hinweislinie: mod/aufort
 const A=[.62,.5,.4,.3,.2,.12,.7,.8,.88].map(q=>b0.u0+(b0.u1-b0.u0)*q).filter(u=>!d||D.cuts.some(c=>c.mat==='beton'&&c.u0<u&&c.u1>u&&c.z0<D.RG.zE-.05&&c.z1>D.RG.zE-.05)).map(u=>S.map(c=>[u,+mz(c,u).toFixed(3)]).concat(d?[[u,+(D.RG.zE-(+C.typen.parts(d).trag[1])/2).toFixed(3)]]:[]));if(!A.length)A.push(S.map(c=>[u,mz(c,u)]));
 let o=`<g data-flachd="1" pointer-events="none" font-family="${C.FONT}" font-size="${f(fs)}"><g data-aufort="${esc(JSON.stringify({id:'Dach',A,f:d?'#111':'#c00'}))}" font-size="${f(fs)}"${C.PRINTING?'':' pointer-events="visiblePainted" style="cursor:move"'}>`;
 Z.forEach((t,i)=>{o+=`<text x="${f(x)}" y="${f(y0+i*lh)}"${d&&!i?' font-weight="700"':''} fill="${d?'#111':'#c00'}" stroke="#fff" stroke-width="${f(fs*.25)}" paint-order="stroke">${esc(t)}</text>`});o+='</g>';
 if(rand&&D.RG.vors.some(v=>v>.02)){const q=D.cuts.find(c=>c.rg&&c.mat==='holz'&&c.u1-c.u0>.15&&c.z1<D.RG.zE+.4);if(q){const li=q.u0<b0.u0+.1,p=C.W2S([li?q.u0:q.u1,q.z1]);o+=`<text x="${f(p[0]+(li?-1:1)*T(1.5))}" y="${f(p[1]-T(2))}" text-anchor="${li?'end':'start'}" fill="#111" stroke="#fff" stroke-width="${f(fs*.25)}" paint-order="stroke">Vordach, Befestigung nach Angabe Bauingenieur</text>`}}
 return o+'</g>'});

// Detail 11/27 im Schnitt: Abdichtung am Konstruktionsbrett bis unter das Blech hochgezogen, Bitumenkeil in der Ecke
H.elevDraw.push(D=>{const g=D&&D.RG;if(!D||!D.E||!D.E.cut||!g||!g.entw)return'';const E=D.E,[U,Dp]=UD(E),W=g.entw,T=C.T,f=v=>v.toFixed(1),fs=Math.max(8,T(1.8));let o='<g data-d11="1" pointer-events="none">',n=0;
 g.redges.forEach((e,i)=>{if(!(g.vors[i]>.02))return;const da=Dp(e.a),db=Dp(e.b);if(!((da<=0&&db>0)||(da>0&&db<=0)))return;const t=da/(da-db),p=[e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t],nu=e.n[0]*E.u[0]+e.n[1]*E.u[1];if(Math.abs(nu)<.2)return;
  const s=Math.sign(nu),b=RAND.b/Math.abs(nu),ui=U(p)-s*b,q=[p[0]-e.n[0]*(RAND.b+.02),p[1]-e.n[1]*(RAND.b+.02)],rin=W.ketten.some(k=>k.K.includes(i))?C.dachw.RINNE.t:0,zA=W.zAb(q)-rin,zI=g.zR-B05.gef*RAND.b-.012,P=L=>L.map(v=>C.W2S(v).map(f).join(',')).join(' ');
  o+=`<polyline points="${P([[ui-s*.004,zA],[ui-s*.004,zI]])}" fill="none" stroke="#111" stroke-width="${f(Math.max(1.2,T(.25)))}"/><polygon points="${P([[ui,zA],[ui-s*.05,zA],[ui,zA+.05]])}" fill="#333"/>`;n++;
  if(C.M.aufLab!==false&&(C.scale||50)<=20){const c=C.W2S([U(p),g.zR]),an=s>0?'start':'end',Z=[['Dachrand auskragend (Detail 11/27)','Blech über Konstruktionsbrett, 5 % nach innen',`Dreischichtplatte ${Math.round(plD(R())*1000)}, in einem Stück auf der Betondecke`]],A=[+(U(p)-s*b/2).toFixed(3),+(g.zR-.03).toFixed(3)];
   o+=`<g data-aufort="${C.esc(JSON.stringify({id:'dachrand11',n:1,A:[[A]]}))}" font-family="${C.FONT}" font-size="${f(fs)}" fill="#111">${Z[0].map((x,j)=>`<text x="${f(c[0]+s*T(6))}" y="${f(c[1]-T(6)+j*fs*1.25)}" text-anchor="${an}">${x}</text>`).join('')}</g>`}});
 // Lagen der Dreischichtplatte
 if((C.scale||50)<=20)for(const c of D.cuts)if(c.dsp)for(const k of [1/3,2/3]){const z=c.z0+(c.z1-c.z0)*k;/* nicht durch Ablauf und Leitung */let I=[[c.u0,c.u1]];for(const w of D.cuts)if((w.ty==='dwa'||w.ty==='nue')&&w.z0<z&&w.z1>z)I=I.flatMap(([a,b])=>[[a,Math.min(b,w.u0)],[Math.max(a,w.u1),b]].filter(q=>q[1]-q[0]>.001));for(const [ua,ub] of I)o+=`<polyline points="${[[ua,z],[ub,z]].map(v=>C.W2S(v).map(f).join(',')).join(' ')}" stroke="#111" stroke-width="${C.lw(.1)}" fill="none"/>`}
 return n?o+'</g>':''});

// Detail 05 im Schnitt: Abdichtung innen an der Dämmung hochgezogen bis unter das Blech, Bitumenkeil in der Ecke, Beschriftung
H.elevDraw.push(D=>{if(!D||!D.E||!D.E.cut||!D.RG||!D.RG.rand||!(D.d05&&D.d05.length))return'';const g=D.RG,d=typ(),ob=d?C.typen.parts(d).oben:[],T=C.T||(v=>v*(C.pv.s/(1000/(C.scale||50)))),f=v=>v.toFixed(1);
 let zA=g.zF-.05;{let z=g.zF;if(g.entw)zA=null;else for(const l of ob){if(/abdicht/i.test(l[2]||'')||l[0]==='abd'){zA=z;break}z-=l[1]}}
 const zR=g.zR+B05.ueb,fs=Math.max(8,T(1.8));let o='<g data-d05="1" pointer-events="none">';
 const EE=D.E,zG=u=>{const p=[EE.O[0]+EE.u[0]*u,EE.O[1]+EE.u[1]*u];return g.entw.zAb(p)-(C.dachw.rinnen(g).some(r=>C.inPoly(p,r.P))?C.dachw.RINNE.t:0)};
 for(const k of D.d05){const ui=k.u-k.s*k.d;if(g.entw)zA=zG(ui-k.s*.02);const zI=zR-B05.gef*(k.d+B05.vor)-.01,P=[[ui-k.s*.004,zA],[ui-k.s*.004,zI]].map(q=>C.W2S(q));
  o+=`<polyline points="${P.map(q=>f(q[0])+','+f(q[1])).join(' ')}" fill="none" stroke="#111" stroke-width="${f(Math.max(1.2,T(.25)))}"/>`;
  const K=[[ui,zA],[ui-k.s*.05,zA],[ui,zA+.05]].map(q=>C.W2S(q));o+=`<polygon points="${K.map(q=>f(q[0])+','+f(q[1])).join(' ')}" fill="#333" stroke="none"/>`;
  if(C.M.aufLab!==false&&(C.scale||50)<=50){const p=C.W2S([k.u+k.s*B05.vor,zR]),an=k.s>0?'start':'end',x=f(p[0]+k.s*T(2));/* Platz und Hinweislinie: mod/aufort */
   o+=`<g data-aufort="${C.esc(JSON.stringify({id:'dachrand',n:1,A:[[[+(k.u+k.s*B05.vor*.6).toFixed(3),+(zR-.01).toFixed(3)]]]}))}" font-family="${C.FONT}" font-size="${f(fs)}" fill="#111"><text x="${x}" y="${f(p[1]-T(2.5)-fs*1.25)}" text-anchor="${an}">Dachrand gerade (Detail 05)</text><text x="${x}" y="${f(p[1]-T(2.5))}" text-anchor="${an}">Abdeckung 5 % nach innen</text></g>`}}
 return o+'</g>'});

/* ================= Bürostandard: Hinweis mit «Beheben», Eingaben am Dach ================= */
function standard(){const r=R();if(!r||r.typ!=='flach')return null;const a=C.roofGeo(),z0=a?a.zF:0;if(!typ())r.dt=TYP;if(!randVon(r)||!r.rand)r.rand={h:RAND.h};C.typen.sync();C.commit();const b=C.roofGeo(),dz=b?Math.round((b.zF-z0)*1000)/10:0;
 return `Dach: ${C.typen.get(r.dt).name}, Dachrand und Vordach nach Bürodetail 11/27. OK Dachaufbau ${dz>0?'+':''}${String(dz).replace('.',',')} cm. Ctrl+Z holt zurück.`}
H.checks.push(()=>{const o=[],r=R();if(!r||r.typ!=='flach'||!C.M.levels.length||!C.M.walls.length)return o;const g=C.roofGeo();if(!g||!g.poly)return o;
 if(!typ())o.push(['w',`Dach: kein Dachtyp gewählt, der Aufbau von ${cm(+r.dicke||.41)} cm ist offen. Bürostandard Flachdach mit Dachrand übernehmen («Beheben»).`,'DACH']);
 const v=Math.max(0,...g.vors);if(v>.02)o.push(['i',`Dachvorsprung ${C.fm(v)} m: ${randVon(r)?'Vordachplatte und Befestigung':'im Modell trägt ihn nichts, Tragkonstruktion'} nach Angabe Bauingenieur.`,'DACH']);
 for(const p of g.platten||[])o.push(['i',`Decke über der Loggia ragt ${C.fm(p.t)} m aus: Kragplatte ${cm(kragD(r))} cm mit Kragplattenanschluss (Annahme), nach Angabe Bauingenieur.`,'DACH']);return o});
H.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Bürostandard Flachdach'))C.hgFix.push([/Bürostandard Flachdach/,'Bürostandard Flachdach',()=>standard()])});
const html=()=>{const r=R();if(!r||r.typ!=='flach')return'';return `<h4>Dachrand</h4>`+(randVon(r)?`<div class="kzrow"><label>Dachrand über OK Dachaufbau <input data-fdr="h" value="${cm(randVon(r).h??RAND.h)}"> cm</label></div><div class="kzrow"><label>Vordach, Dreischichtplatte <input data-fdr="vdd" value="${cm(plD(r))}"> cm</label></div><div class="kzrow"><label>Konstruktionsbrett vor der Fassade <input data-fdr="brett" value="${cm(brettD(r))}"> cm</label></div>${platten().length?`<div class="kzrow"><label>Decke über Loggia (Kragplatte) <input data-fdr="krag" value="${cm(kragD(r))}"> cm</label></div>`:''}<p class="sub kzsub">Vordach ohne Dämmung nach Bürodetail 11/27, gerader Rand nach Detail 05 (Vorsprung 0). Statik nach Angabe Bauingenieur.</p>`:`<button class="tpl" data-fdstd="1">Dachrand und Vordach nach Bürodetail</button>`)};
H.toolOpt.push(t=>t==='sel'&&C.sel==='DACH'&&C.viewMode==='plan'?html():'');
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fdstd]');if(!b)return;e.stopPropagation();const t=standard();if(t)C.say(t);C.toolOpt()},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.fdr)return;const v=parseFloat(String(t.value).replace(',','.')),k=t.dataset.fdr;
 if(k!=='h'){const [a,b]=k==='vdd'?[3,20]:k==='brett'?[0,150]:[12,40];if(!(v>=a&&v<=b)){C.say(`${a} bis ${b} cm.`);C.toolOpt();return}R()[k]=r3(v/100);C.commit();return}
 if(!(v>=0&&v<=150)){C.say('Dachrand 0 bis 150 cm.');C.toolOpt();return}R().rand={...(R().rand||{}),h:r3(v/100)};C.commit()});

C.flachdach={koerper,standard,typ,randVon,platten,ohneKrag,kragD,vordachD,plD,brettV,brettD,BRETT,RAND,VD,B05,aussenD};
