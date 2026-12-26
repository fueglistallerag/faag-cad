// Schnitt 1:50 wie die Werkpläne des Büros – mod:schnitt50
// Nachbearbeitung des Schnitts (Haken elevPost, nach allen anderen Erweiterungen):
//  · Decke und Beton über der Wand ohne Trennlinie, Wand steht auf der Decke (Auflager)
//  · Randdämmstreifen in der Ebene des Bodenaufbaus, nicht im Beton
//  · Betontreppe läuft bis auf die Rohdecke, Bodenaufbau endet an der Treppe
//  · Frostriegel rundum (Vorgabe 80 cm unter Terrain), Perimeterdämmung, Terrain aussen = Boden innen (wählbar)
//  · Giebelwand: Mauerwerk steht auf der Decke, Dämmung läuft aussen durch
//  · Fenster: Blendrahmen mit Anschlag, Flügel nach innen versetzt, Fensterbrett innen und Fensterbank aussen stossen am Rahmen an
//  · Holzdach: Sparren (Abstand ca. 75 cm) geschnitten mit Kreuz bzw. in Ansicht, Fusspfette mit Kreuz (SIA 400) und Keil,
//    Traufe mit Stirnbrett, Untersicht, Hängerinne; Ort mit Ortbrett
//  · Dachrinne – Rinnenstutzen – Bogen – Fallrohr mit Rohrschellen bis Terrain
const C=window.CAD;
const MATR=['andere','daemm','holz','luft','ziegel'];
const cfg=()=>Object.assign({fr:.8,ter:'fb'},C.M.s50||{});
const KT=z=>Math.abs(z)<5e-4?'±0.00':C.kote(z);
const terRel=()=>{const t=cfg().ter;return t==='fb'?0:t==='ann'?-.22:(isFinite(+t)?+t:0)};// Terrain aussen relativ zu ±0.00 (frei wählbar, Christian 13.12.2026)
const terZ=()=>{const L=C.M.levels,l0=L.find(l=>l.z>-.5)||L[0];/* Terrain gilt ab ±0.00 (EG), nicht ab dem UG: sonst bekam ein UG einen Frostriegel (Christian 25.12.2026) */return(l0?l0.z:0)+terRel()};
C.s50ter={get:terRel,set:v=>{const M=C.M;M.s50=Object.assign(cfg(),M.s50||{});M.s50.ter=Math.abs(v)<1e-4?'fb':Math.round(v*1000)/1000;C.commit();C.say('Terrain aussen '+KT(terRel())+'. Das Gebäude steht darunter im Boden.')}};
const DK=lv=>(lv&&+lv.db)||.28,BPD=()=>(C.M.bp&&+C.M.bp.d)||.25;
const bb=c=>{if(c.poly){const us=c.poly.map(p=>p[0]),zs=c.poly.map(p=>p[1]);c.u0=Math.min(...us);c.u1=Math.max(...us);c.z0=Math.min(...zs);c.z1=Math.max(...zs)}return c};
const P=(poly,mat,x)=>bb(Object.assign({poly,mat},x||{}));
// Polygon auf den Streifen a ≤ u ≤ b zuschneiden (Sutherland–Hodgman)
function clipU(poly,a,b){if(a>b)[a,b]=[b,a];const half=(pts,f)=>{const o=[];for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],fp=f(p),fq=f(q);if(fp>=0)o.push(p);if((fp>=0)!==(fq>=0)){const t=fp/(fp-fq);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o};
 let r=half(poly,p=>p[0]-a);if(r.length)r=half(r,p=>b-p[0]);return r.length>=3?r:null}
// Breite Linie (Rohr) als Polygon um eine Mittellinie
function band(pts,r){const L=[],R=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  let nx=-dz,nz=dx,k=1;if(i>0&&i<pts.length-1){const p=pts[i-1],q=pts[i];let ex=q[0]-p[0],ez=q[1]-p[1];const le=Math.hypot(ex,ez)||1;const cs=(-ez/le)*nx+(ex/le)*nz;k=1/Math.max(.5,cs)}
  L.push([pts[i][0]+nx*r*k,pts[i][1]+nz*r*k]);R.push([pts[i][0]-nx*r*k,pts[i][1]-nz*r*k])}return L.concat(R.reverse())}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
function ivCutF(Dp,U){return p=>{const us=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null}}
// Rechtecke gleicher Art und Höhe mit kleiner Fuge (Putzzone) zusammenfassen
function merge(cuts,pred,gap=.026){const g=new Map();for(const c of cuts){if(c.poly||c.thin||!pred(c))continue;const k=c.mat+'|'+c.z0.toFixed(3)+'|'+c.z1.toFixed(3);if(!g.has(k))g.set(k,[]);g.get(k).push(c)}
 const weg=new Set();for(const arr of g.values()){arr.sort((a,b)=>a.u0-b.u0);let cur=null;for(const c of arr){if(cur&&c.u0<=cur.u1+gap){cur.u1=Math.max(cur.u1,c.u1);weg.add(c)}else cur=c}}
 for(let i=cuts.length-1;i>=0;i--)if(weg.has(cuts[i]))cuts.splice(i,1)}
const isWallMat=m=>m==='mauer'||m==='beton'||m==='andere'||m==='install';

function post(D){const E=D.E,M=C.M;if(!M||!M.levels.length)return;
 const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1],ivCut=ivCutF(Dp,U);
 const X={E,U,Dp,ivCut,M,FA:C.FA};
 if(E.cut){fenster(D,X);const zP=M.levels[0].z-(C.faOf?C.faOf(M.levels[0]):C.FA);merge(D.cuts,c=>c.mat==='beton'&&Math.abs(c.z1-zP)<1e-4&&Math.abs(c.z0-zP+BPD())<1e-4,1e3);merge(D.cuts,c=>c.mat==='daemm'&&Math.abs(c.z1-zP+BPD())<1e-4,1e3);/* Bodenplatte auch unter der Treppe durchgehend */merge(D.cuts,c=>c.mat==='beton');auflager(D,X);merge(D.cuts,c=>c.mat==='beton');frost(D,X);boden(D,X);treppe(D,X);giebel(D,X);dach(D,X)}
 rohre(D,X)}

/* ---------- Fenster ---------- */
function fenster(D,{E,U,Dp,ivCut,M}){const cuts=D.cuts,pt=C.pt;
 for(const w of M.walls){const I=C.infC.get(w.id),lv=C.lvOf(w.lv);if(!I||!lv)continue;const n=I.ly.length,Q=(a,b,dA,dB)=>[pt(I,a,dA),pt(I,b,dA),pt(I,b,dB),pt(I,a,dB)];
  for(const o of C.opsOf(w)){if(o.kind!=='fenster')continue;const lo=o.t-o.w/2,hi=o.t+o.w/2;let f0;
   if(o.lage==='innen')f0=I.d[I.core]-.07;else if(o.lage==='daemm'){const kk=I.ly[n-1][0]==='putz'?n-1:n;f0=I.d[kk]}else f0=C.kF(o,I);
   const ds=Q(lo,hi,f0,f0+.07).map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0))continue;
   const full=ivCut(Q(lo,hi,I.d[0]+.06,I.d[n]-.08));if(!full)continue;const FE=C.fenL(o),zu=lv.z+(o.sill||0),zo=zu+o.h,rv=C.rvO(o),zt=zo-rv/* mod:rahmenverb OK Fenster ohne Verbreiterung */,zb=lv.z+(+FE.sill||0),a=f0;
   // Lage einer Tiefe d auf der Schnittlinie
   const ud=d=>{const f=s=>Dp(pt(I,s,d)),f0_=f(0),f1=f(1);if(Math.abs(f1-f0_)<1e-9)return null;const s=-f0_/(f1-f0_);return U(pt(I,s,d))};if(ud(a)===null)continue;
   const inR=c=>!c.poly&&c.u0>=full[0]-1e-3&&c.u1<=full[1]+1e-3;
   for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(!inR(c))continue;
    if(['frame','glas','holz'].includes(c.mat)&&c.z0>=zu-.06&&c.z1<=zo+1e-4)cuts.splice(i,1)}
   const add=(pts,mat,x)=>{const q=pts.map(([d,z])=>[ud(d),z]);cuts.push(P(q,mat,Object.assign({s50:'fen'},x||{})))};
   if(FE!==o){const dF=[FE.t-FE.w/2,FE.t+FE.w/2].map(s=>Dp(pt(I,s,f0+.035)));if(!(Math.min(...dF)<0&&Math.max(...dF)>0)){add([[a,zu],[a+.07,zu],[a+.07,zo],[a,zo]],'frame',{rvs:1});continue}}// Schnitt durch die seitliche Verbreiterung
   const mir=pts=>pts.map(([d,z])=>[d,zb+zt-z]);
   const BR=[[a,zb],[a+.07,zb],[a+.07,zb+.045],[a+.03,zb+.045],[a+.03,zb+.07],[a,zb+.07]];// Blendrahmen mit Anschlag
   const FL=[[a+.032,zb+.047],[a+.07,zb+.047],[a+.07,zb+.02],[a+.092,zb+.02],[a+.092,zb+.125],[a+.032,zb+.125]];// Flügel, nach innen versetzt (Überschlag)
   add(BR,'frame');add(mir(BR),'frame');add(FL,'frame');add(mir(FL),'frame');
   if(zt-zb>.3)add([[a+.047,zb+.125],[a+.077,zb+.125],[a+.077,zt-.125],[a+.047,zt-.125]],'glas');
   if(rv>.002)add([[a,zt],[a+.07,zt],[a+.07,zo],[a,zo]],'frame',{rvo:1});if(zb-zu>.002)add([[a,zu],[a+.07,zu],[a+.07,zb],[a,zb]],'frame',{rvu:1});
   // Die Überdämmung des Blendrahmens (2 cm bleiben sichtbar, C.lapU) kommt mit der Dämmung darüber in einem Stück aus dem Kern
   if((+FE.sill||0)>.05){const zF=zb,zK=C.lapU(o)>0&&o.lage!=='daemm'&&!C.ansF(o)?zb:zu;{const zb=zK;// Fensterbank aussen: stösst am Rahmen an, 4 cm vor die Fassade, Tropfkante
    const e=I.d[n]-.04;add([[a,zb],[e,zb-.02],[e,zb-.055],[e+.008,zb-.055],[e+.008,zb-.032],[a,zb-.014]],'frame',{bank:1})}
    {const zb=zu;
    if((o.sill||0)>.3){// Fensterbrett innen: vom Rahmen bis 2 cm vor die Wand, Brüstung 2.5 cm tiefer, Montagefuge unter dem Rahmen
     for(const c of cuts)if(inR(c)&&isWallMat(c.mat)&&Math.abs(c.z1-zb)<1e-4&&c.z0<zb-.1)c.z1=zb-.025;
     add([[a+.07,zb-.025],[I.d[0]+.02,zb-.025],[I.d[0]+.02,zb],[a+.07,zb]],'holz',{nox:1});
     add([[a,zb-.025],[a+.07,zb-.025],[a+.07,zb],[a,zb]],'daemm')}}}}}}

/* ---------- Wand steht auf der Decke ---------- */
function auflager(D,{M,FA}){const cuts=D.cuts;
 M.levels.forEach((lv,li)=>{if(!li)return;const zS=lv.z-FA,dk=DK(M.levels[li-1]);
  const slabs=cuts.filter(c=>!c.poly&&c.mat==='beton'&&Math.abs(c.z1-zS)<.005);
  for(const w of cuts.slice()){if(w.poly||w.thin||!(w.mat==='mauer'||w.mat==='beton')||Math.abs(w.z0-zS)>.005||w.z1-w.z0<.5)continue;
   let parts=[[w.u0,w.u1]];for(const s of slabs){const nx=[];for(const [p,q] of parts){if(s.u1<=p||s.u0>=q){nx.push([p,q]);continue}if(s.u0>p)nx.push([p,s.u0]);if(s.u1<q)nx.push([s.u1,q])}parts=nx}
   for(const [p,q] of parts){if(q-p<.005)continue;const nb={u0:p,u1:q,z0:zS-dk,z1:zS,mat:'beton',s50:'aufl'};cuts.push(nb);slabs.push(nb);
    for(const c of cuts)if(!c.poly&&c.mat==='daemm'&&c.u0>=p-1e-3&&c.u1<=q+1e-3&&c.z1>zS-dk&&c.z0<zS-dk)c.z1=zS-dk}}})}

/* ---------- Frostriegel, Perimeterdämmung ---------- */
function frost(D,{M,FA,ivCut}){const k=cfg();if(!(k.fr>0))return;const l0=M.levels[0],cuts=D.cuts,pt=C.pt,zP0=l0.z-(C.faOf?C.faOf(l0):FA)-BPD(),zR0=terZ()-k.fr;
 const rg=[];
 for(const w of M.walls.filter(w=>w.lv===l0.id)){const I=C.infC.get(w.id);if(!I||!I.ly.some(l=>l[0]==='daemm'))continue;const n=I.ly.length,Q=(dA,dB)=>[pt(I,0,dA),pt(I,I.L,dA),pt(I,I.L,dB),pt(I,0,dB)];
  const ci=ivCut(Q(I.d[I.core],I.d[I.core+1])),ii=ivCut(Q(I.d[I.core+1],I.d[n]));if(!ci||!ii)continue;const out=(ii[0]+ii[1])/2>(ci[0]+ci[1])/2?1:-1,wr=Math.max(ci[1]-ci[0],.25);
  const zR=C.frostT?C.frostT.uk(w):zR0;/* mod:frostterrain UK ab dem tiefsten Terrain entlang der Wand (Christian 26.12.2026) */if(zR>zP0-.05)continue;
  const r=out>0?[ci[1]-wr,ci[1]]:[ci[0],ci[0]+wr];r.z=zR;rg.push(r);
  for(const c of cuts)if(!c.poly&&c.mat==='daemm'&&c.u0>=ii[0]-1e-3&&c.u1<=ii[1]+1e-3&&c.z0<zP0+.2&&c.z0>zR)c.z0=zR;// Perimeterdämmung bis UK Frostriegel
  // XPS unter der Platte nur innerhalb des Riegels
  for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly||c.mat!=='daemm'||Math.abs(c.z1-zP0)>1e-4)continue;const lim=out>0?r[0]:r[1];
   if(out>0){if(c.u0>=lim-1e-4)cuts.splice(i,1);else c.u1=Math.min(c.u1,lim)}else{if(c.u1<=lim+1e-4)cuts.splice(i,1);else c.u0=Math.max(c.u0,lim)}}}
 if(!rg.length)return;
 // Platte und Riegel als ein Betonkörper (ohne Trennlinie)
 for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly||c.mat!=='beton'||Math.abs(c.z0-zP0)>1e-4)continue;const mine=rg.filter(r=>r[1]>c.u0-.01&&r[0]<c.u1+.01).sort((a,b)=>b[0]-a[0]);if(!mine.length)continue;
  const pts=[[c.u0,c.z1],[c.u1,c.z1],[Math.max(c.u1,mine[0][1]),c.z0]];for(const r of mine){pts.push([r[1],c.z0],[r[1],r.z],[r[0],r.z],[r[0],c.z0])}pts.push([Math.min(c.u0,mine[mine.length-1][0]),c.z0]);
  const q=pts.filter((p,j)=>j===0||Math.hypot(p[0]-pts[j-1][0],p[1]-pts[j-1][1])>1e-6);cuts.splice(i,1,P(q,'beton',{s50:'frost'}))}}

/* ---------- Bodenaufbau: Randdämmstreifen ---------- */
function boden(D,{M,FA}){const cuts=D.cuts;
 for(const lv of M.levels){const zF=lv.z,th=cuts.filter(c=>c.thin&&!c.poly&&c.z1<=zF+1e-4&&c.z0>=zF-FA-1e-4);const g=new Map();
  for(const c of th){const k=c.u0.toFixed(3)+'|'+c.u1.toFixed(3);if(!g.has(k))g.set(k,[]);g.get(k).push(c)}
  const walls=cuts.filter(w=>!w.poly&&!w.thin&&isWallMat(w.mat)&&w.z0<=zF-FA+.01&&w.z1>=zF-.01&&w.z1-w.z0>.3);
  for(const arr of g.values()){const a=arr[0].u0,b=arr[0].u1;let na=a,nb=b;
   const wr=walls.filter(w=>w.u0>=b-.002&&w.u0<=b+.03).sort((p,q)=>p.u0-q.u0)[0],wl=walls.filter(w=>w.u1<=a+.002&&w.u1>=a-.03).sort((p,q)=>q.u1-p.u1)[0];
   if(wr){nb=wr.u0-.01;cuts.push({u0:nb,u1:wr.u0,z0:zF-FA,z1:zF,mat:'daemm',thin:1,rds:1})}
   if(wl){na=wl.u1+.01;cuts.push({u0:wl.u1,u1:na,z0:zF-FA,z1:zF,mat:'daemm',thin:1,rds:1})}
   for(const c of arr){c.u0=na;c.u1=nb}}}}

/* ---------- Treppe auf die Rohdecke ---------- */
function treppe(D,{M,FA}){const cuts=D.cuts;
 const low=(pts)=>{const zmin=Math.min(...pts.map(p=>p[1])),lv=M.levels.find(l=>Math.abs(l.z-zmin)<1e-4);if(!lv)return null;const us=[];for(const p of pts)if(Math.abs(p[1]-zmin)<1e-4){p[1]=lv.z-(C.faOf?C.faOf(lv):FA);us.push(p[0])}return{lv,a:Math.min(...us),b:Math.max(...us)}};
 const rs=[];/* mod:treppebau Fuss steht auf der Rohdecke, Fuge aus den Angaben */const fuss=c=>{if(!c.fz)return;const lv=M.levels.find(l=>Math.abs(l.z-FA-c.fz.zR)<1e-4);if(lv)rs.push({lv,a:c.fz.a,b:c.fz.b,fu:c.fu});else{const o=M.levels.find(l=>c.fz.zR<l.z-FA&&c.fz.zR>l.z-1);if(o)rs.push({lv:o,a:c.fz.a,b:c.fz.b,fu:c.fu})}};
 for(const i of D.items)if(i.t==='s'&&i.cut){if(i.tb){fuss(i);continue}const r=low(i.pts);if(r)rs.push(r)}
 for(const c of cuts)if(c.tbB)fuss(c);
 for(const c of cuts)if(c.poly&&c.mat==='beton'&&!c.s50){const r=low(c.poly);if(r){bb(c);rs.push(r)}}
 for(const {lv,a,b,fu=.01} of rs){const zF=lv.z;
  for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(!c.thin||c.poly||c.z0<zF-FA-1e-4||c.z1>zF+1e-4||c.u1<=a||c.u0>=b)continue;const L=[c.u0,a-fu],R=[b+fu,c.u1];cuts.splice(i,1);
   if(c.rds)continue;if(L[1]-L[0]>.002)cuts.push({...c,u0:L[0],u1:L[1]});if(R[1]-R[0]>.002)cuts.push({...c,u0:R[0],u1:R[1]})}
  if(fu>0)for(const [p,q] of [[a-fu,a],[b,b+fu]])if(cuts.some(c=>c.thin&&!c.rds&&Math.abs(c.z1-zF)<1e-4&&(Math.abs(c.u1-p)<1e-4||Math.abs(c.u0-q)<1e-4)))cuts.push({u0:p,u1:q,z0:zF-FA,z1:zF,mat:'daemm',thin:1,rds:1})}}

/* ---------- Giebelwand ---------- */
function giebel(D,{M}){const RG=D.RG;if(!RG||RG.typ!=='sattel'||RG.mine)return;const cuts=D.cuts,top=M.levels[M.levels.length-1],sTop=RG.sTop??(top.z+top.h-C.FA);
 for(let i=cuts.length-1;i>=0;i--){const g=cuts[i];if(!g.poly||g.mat!=='mauer'||Math.abs(g.z0-RG.zE)>.02)continue;
  const core=cuts.find(c=>!c.poly&&(c.mat==='mauer'||c.mat==='beton')&&c.u1>g.u0+.01&&c.u0<g.u1-.01&&c.z1<=sTop+1e-3&&c.z1>sTop-.5&&c.z1-c.z0<.5&&c.u1-c.u0<.6&&c.u1-c.u0<g.u1-g.u0-.02)
   ||cuts.find(c=>!c.poly&&(c.mat==='mauer'||c.mat==='beton')&&c.u1>g.u0+.01&&c.u0<g.u1-.01&&c.z1<=sTop-.1&&c.z1>top.z-.1);
  const ins=cuts.filter(c=>!c.poly&&c.mat==='daemm'&&c.u1>g.u0+.01&&c.u0<g.u1-.01&&c.z1>=sTop-.01&&c.z1<sTop+.5);
  if(!core||!ins.length)continue;const cu0=Math.max(g.u0,core.u0),cu1=Math.min(g.u1,core.u1),out=[];
  // Rechteck vom Auflager bis unter das Dach (Oberkante aus dem Giebel)
  const piece=(u0,u1,zb,mat)=>{const pc=clipU(g.poly,u0,u1);if(!pc)return;const zt=u=>Math.max(...pc.filter(p=>Math.abs(p[0]-u)<1e-3).map(p=>p[1]));const a=Math.min(...pc.map(p=>p[0])),b=Math.max(...pc.map(p=>p[0]));out.push(P([[a,zb],[b,zb],[b,zt(b)],[a,zt(a)]],mat,{s50:'giebel'}))};
  piece(cu0,cu1,sTop,'mauer');for(const s of ins)piece(Math.max(g.u0,s.u0),Math.min(g.u1,s.u1),s.z1,'daemm');
  if(out.length)cuts.splice(i,1,...out)}}

/* ---------- Holzdach: Traufe, Ort, Sparren, Pfette ---------- */
const SB=.14,SH=.16,SP=.12;
function roofK(D){const RG=D.RG,R=C.M.roof;if(!RG||RG.typ!=='sattel'||RG.mine||!R||!(RG.tg>0))return null;
 const e=RG.e,X=RG.X,c0=X?e[1]:e[0],c1=X?e[3]:e[2],sa=X?e[0]:e[1],sb=X?e[2]:e[3],hw=(c1-c0)/2,a=RG.a,d=+R.dicke||.41;
 const off=[0];for(const [m,t] of C.RAUF){const tt=t||Math.max(.08,d-.17);off.push(off[off.length-1]+tt/Math.cos(a))}
 const zU=c=>RG.zE+RG.tg*(hw-Math.abs(c-RG.cm)),ci=X?1:0,si=X?0:1;
 const N=Math.max(1,Math.round((sb-sa-SP)/.75)),ep=(sb-sa-SP)/N,raf=[];for(let k=0;k<=N;k++)raf.push(sa+SP/2+k*ep);
 const W=(s,c)=>X?[s,c]:[c,s];
 // Rinne: Rand 3 cm unter dem Ziegelende, Mitte 8.5 cm vor der Stirn
 const rin=sd=>{const ce=sd<0?RG.ce0:RG.ce1,cx=ce+sd*.07,zR=zU(cx)+off[4]-.03;return{ce,cg:ce+sd*.085,zR,zB:zR-.075}};
 return{RG,R,X,c0,c1,sa,sb,s0:RG.s0,s1:RG.s1,hw,off,zU,ci,si,raf,W,rin,knie:+R.knie||0,ins:RG.ins,sTop:RG.sTop}}
function dach(D,X){const K=roofK(D);if(!K)return;const {E}=X,cuts=D.cuts;
 const quer=Math.abs(E.u[K.ci])>.95,laengs=Math.abs(E.u[K.si])>.95;if(!quer&&!laengs)return;
 const lay=cuts.filter(c=>c.poly&&MATR.includes(c.mat)&&!c.s50&&c.z0>K.RG.zE-.8&&Math.max(c.u1-c.u0,c.z1-c.z0)>.8);
 const repl=(c,parts)=>{const i=cuts.indexOf(c);if(i>=0)cuts.splice(i,1,...parts.filter(Boolean))};
 if(quer){const uc=c=>(c-E.O[K.ci])/E.u[K.ci],cOf=u=>E.O[K.ci]+u*E.u[K.ci],sCut=E.O[K.si],hit=K.raf.some(s=>Math.abs(s-sCut)<SP/2);
  for(const sd of [-1,1]){const cf=sd<0?K.c0:K.c1,ce=sd<0?K.RG.ce0:K.RG.ce1,uF=uc(cf),uE=uc(ce),uEi=uc(ce-sd*.027),uR=uc(K.RG.cm),FAR=1e4*Math.sign(uE-uR)||1e4;
   const mine=lay.filter(c=>{const m=cOf((c.u0+c.u1)/2);return sd<0?m<K.RG.cm:m>K.RG.cm});if(!mine.length)continue;
   const pin=K.knie?null:(sd<0?[K.c0+K.ins,K.c0+K.ins+SB]:[K.c1-K.ins-SB,K.c1-K.ins]),uPo=pin&&uc(sd<0?pin[0]:pin[1]),uPi=pin&&uc(sd<0?pin[1]:pin[0]);
   const zs=c=>K.zU(c)+K.off[1];
   for(const c of mine){const ov=clipU(c.poly,uF,uEi),ovFull=clipU(c.poly,uF,uE+FAR);
    if(c.mat==='andere'){// Lattung/Gips: innen bis zur Pfette, aussen Untersicht (Holz)
     const inn=pin?clipU(c.poly,uPi,uR):clipU(c.poly,uF,uR);repl(c,[inn&&P(inn,'andere',{s50:'d'}),ov&&P(ov,'holz',{s50:'d',nox:1})])}
    else if(c.mat==='daemm'){const inn=clipU(c.poly,uF,uR);repl(c,hit?[P(clipU(c.poly,uEi,uR)||c.poly,'holz',{s50:'d',nox:1,nm:'Sparren'})]:[inn&&P(inn,'daemm',{s50:'d'}),ov&&P(ov,'luft',{s50:'sparren'})])}
    else if(c.mat==='holz'||c.mat==='luft'){const p=clipU(c.poly,uEi,uR);if(c.mat==='holz'&&p)repl(c,[P(clipU(c.poly,uE,uR)||p,c.mat,{s50:'d',nox:1})]);else if(p)repl(c,[P(clipU(c.poly,uEi,uR),c.mat,{s50:'d'})])}
    else if(c.mat==='ziegel'){c.s50='d';const zb=K.zU(ce)+K.off[4],zt=K.zU(ce)+K.off[5],cx=ce+sd*.07,dz=K.zU(ce)-K.zU(cx);cuts.push(P([[uE,zb],[uE,zt],[uc(cx),zt-dz],[uc(cx),zb-dz]],'ziegel',{s50:'d'}))}}
   // Stirnbrett am Sparrenende
   cuts.push(P([[uEi,K.zU(ce)],[uE,K.zU(ce)],[uE,K.zU(ce)+K.off[3]],[uEi,K.zU(ce-sd*.027)+K.off[3]]],'holz',{s50:'stirn',nox:1}));
   if(pin){const zP=K.sTop+SH;// Keil zwischen Pfette und Sparren, Dämmung bis unter den Sparren
    cuts.push(P([[uPo,zP],[uPi,zP],[uPi,zs(sd<0?pin[1]:pin[0])],[uPo,zs(sd<0?pin[0]:pin[1])]],'holz',{s50:'keil',nox:1}));
    cuts.push(P([[uF,zP],[uPo,zP],[uPo,zs(sd<0?pin[0]:pin[1])],[uF,zs(cf)]],'daemm',{s50:'d'}))}
   // Hängerinne halbrund statt Kasten
   const r=K.rin(sd),uG=uc(r.cg);for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly&&c.mat==='frame'&&!c.s50&&!c.sym/* Vordach unter der Traufe */&&Math.abs((c.u0+c.u1)/2-uc(ce+sd*.08))<.05&&c.z1-c.z0<.15)cuts.splice(i,1)}
   const arc=[];for(let k=0;k<=16;k++){const t=Math.PI*k/16;arc.push([uG+.075*Math.cos(t),r.zR-.075*Math.sin(t)])}const inn=[];for(let k=16;k>=0;k--){const t=Math.PI*k/16;inn.push([uG+.068*Math.cos(t),r.zR-.068*Math.sin(t)])}
   cuts.push(P(arc.concat(inn),'frame',{s50:'rinne'}));const ub=uG+Math.sign(uG-uE)*.075;cuts.push(P(Array.from({length:10},(_,k)=>[ub+.009*Math.cos(k/10*2*Math.PI),r.zR+.009*Math.sin(k/10*2*Math.PI)]),'frame',{s50:'wulst'}))}}
 if(laengs){const us=s=>(s-E.O[K.si])/E.u[K.si],cCut=E.O[K.ci],zb=K.zU(cCut);if(cCut<K.RG.ce0||cCut>K.RG.ce1)return;
  const zS0=zb+K.off[1],zS1=zb+K.off[2];
  const fa=[us(K.sa),us(K.sb)].sort((a,b)=>a-b),fe=[us(K.s0),us(K.s1)].sort((a,b)=>a-b),ei=[fe[0]+.027,fe[1]-.027];
  for(const c of lay){const inn=clipU(c.poly,fa[0],fa[1]),ov=[clipU(c.poly,ei[0],fa[0]),clipU(c.poly,fa[1],ei[1])];
   if(c.mat==='andere')repl(c,[inn&&P(inn,'andere',{s50:'d'}),...ov.map(q=>q&&P(q,'holz',{s50:'d',nox:1}))]);
   else if(c.mat==='daemm')repl(c,[inn&&P(inn,'daemm',{s50:'d'}),...ov.map(q=>q&&P(q,'luft',{s50:'sparren'}))]);
   else if(c.mat==='luft'){const p=clipU(c.poly,ei[0],ei[1]);if(p)repl(c,[P(p,'luft',{s50:'d'})])}
   else c.s50='d'}
  // Ortbrett und Flugsparren
  for(const [uE,uEi] of [[fe[0],ei[0]],[fe[1],ei[1]]]){const sg=Math.sign(uEi-uE);
   cuts.push(P([[Math.min(uE,uEi),zb],[Math.max(uE,uEi),zb],[Math.max(uE,uEi),zb+K.off[3]],[Math.min(uE,uEi),zb+K.off[3]]],'holz',{s50:'ort',nox:1}));
   const fs=uEi+sg*SP;cuts.push(P([[Math.min(uEi,fs),zS0],[Math.max(uEi,fs),zS0],[Math.max(uEi,fs),zS1],[Math.min(uEi,fs),zS1]],'holz',{s50:'sparren',nm:'Sparren'}))}
  // Sparren geschnitten, Abstand ca. 75 cm
  for(const s of K.raf){const u=us(s);cuts.push(P([[u-SP/2,zS0],[u+SP/2,zS0],[u+SP/2,zS1],[u-SP/2,zS1]],'holz',{s50:'sparren',nm:'Sparren'}))}}}

/* ---------- Dachrinne – Bogen – Fallrohr ---------- */
function rohre(D,{E,U,Dp,M}){const RG=D.RG;if(!RG||!RG.solids)return;if(C.huelle)return;// Fallrohre zeichnet mod/huelle.js (Lage, Bogen, Schellen)
 const K=roofK(D),zT=terZ(),l0=M.levels[0];
 const rs=RG.solids.filter(s=>s.rohr);if(!rs.length)return;
 if(K)for(const sd of [-1,1]){// Rinne in Ansicht auf die neue Höhe (beide Seiten gleich hoch)
  const ce=sd<0?RG.ce0:RG.ce1,zr=K.zU(ce)+RG.dv*.4,dz=K.rin(sd).zR-zr;
  for(const i of D.items)if(i.t==='p'&&i.fill==='#f2f2f2'&&i.pts&&!i.s50r){const zs=i.pts.map(p=>p[1]);if(Math.abs(Math.min(...zs)-(zr-.12))<.005&&Math.abs(Math.max(...zs)-zr)<.005){for(const p of i.pts)p[1]+=dz;i.s50r=1}}}
 for(const S of rs){const xs=S.bot.map(p=>p[0]),ys=S.bot.map(p=>p[1]),c=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2],d=Dp(c);
  if(E.cut&&d<=0)continue;const uP=U(c),zTop=Math.max(...S.top.map(p=>p[2]));
  // Rohrflächen des Kerns ersetzen
  for(let i=D.items.length-1;i>=0;i--){const it=D.items[i];if(it.t==='p'&&it.fill==='#f2f2f2'&&!it.s50r&&it.u0>=uP-.08&&it.u1<=uP+.08&&Math.abs(Math.min(...it.pts.map(p=>p[1]))-(l0.z-.15))<.01)D.items.splice(i,1)}
  let pts,dI=d;const cP=c[K?K.ci:0];
  if(K){const sd=cP<RG.cm?-1:1,r=K.rin(sd),sP=c[K.si],g=K.W(sP,r.cg),uG=U(g),zB=r.zB,du=Math.abs(uG-uP);dI=Math.min(d,Dp(g));
   pts=[[uG,zB+.01],[uG,zB-.06]];if(du>.02)pts.push([uP,zB-.06-Math.max(.12,du*1.1)]);pts.push([uP,zT])}
  else pts=[[uP,zTop],[uP,zT]];
  const poly=band(pts,.05),uu=poly.map(p=>p[0]);D.items.push({t:'p',d:dI-.05,pts:poly,u0:Math.min(...uu),u1:Math.max(...uu),fill:'#f2f2f2',s50:'rohr',uP});
  // Rohrschellen alle ca. 2 m, Putzstück unten
  const zk=pts[pts.length-2][1];for(let z=zT+.6;z<zk-.2;z+=2){D.items.push({t:'p',d:d-.051,pts:[[uP-.065,z-.02],[uP+.065,z-.02],[uP+.065,z+.02],[uP-.065,z+.02]],u0:uP-.065,u1:uP+.065,fill:'#fff',s50:'schelle'})}
  D.items.push({t:'p',d:d-.051,pts:[[uP-.06,zT],[uP+.06,zT],[uP+.06,zT+.3],[uP-.06,zT+.3]],u0:uP-.06,u1:uP+.06,fill:'#f2f2f2',s50:'putzst'})}}

C.HOOKS.elevPost.push(post);

/* ---------- Zeichnen: Holz geschnitten mit Kreuz (SIA 400), Fallrohr unter Terrain ---------- */
C.HOOKS.elevDraw.push(D=>{if(C.scale>100)return'';let o='';const L=(a,b)=>{const p=C.W2S(a),q=C.W2S(b);return`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`};let d='';
 for(const c of D.cuts){if(c.mat!=='holz'||c.nox||c.thin||c.u1-c.u0<.06||c.z1-c.z0<.06)continue;
  if(c.poly&&c.poly.length===4)d+=L(c.poly[0],c.poly[2])+L(c.poly[1],c.poly[3]);else d+=L([c.u0,c.z0],[c.u1,c.z1])+L([c.u0,c.z1],[c.u1,c.z0])}
 if(d)o+=`<path data-s50="kreuz" d="${d}" fill="none" stroke="#111" stroke-width="${C.lw(.13)}" pointer-events="none"/>`;
 // Fallrohr: Anschluss an die Kanalisation gestrichelt unter Terrain
 const zT=terZ();for(const i of D.items)if(i.s50==='rohr'){const u=i.uP,a=C.W2S([u,zT]),b=C.W2S([u,zT-.5]);o+=`<line data-s50="rohr" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#333" stroke-width="${C.lw(.18)}" stroke-dasharray="${C.T(1.2)} ${C.T(.8)}" pointer-events="none"/>`}
 return o});

/* ---------- Terrain aussen gleich Boden innen ---------- */
function ground(D){const others=(C.HOOKS.elevGround||[]).filter(f=>f!==ground).map(f=>f(D)||'').join('');if(others)return'';
 if(!D.E.cut)return'<g data-s50="terrain-oben"/>';// Fassade: Erdreich wird nach dem Gebäude gezeichnet (Haus steht im Boden)
 let u0=1e9,u1=-1e9;D.items.concat(D.cuts).forEach(i=>{if(i.u0!==undefined){u0=Math.min(u0,i.u0);u1=Math.max(u1,i.u1)}});if(u0>u1)return'';const z=terZ(),g0=C.W2S([u0-3,z]),g1=C.W2S([u1+3,z]);
 // mod:unterbau Erdreich bis unter die tiefste Aushubsohle, Räume unter Terrain bleiben weiss (Keller, Christian 25.12.2026)
 let zMin=z-1.2;for(const c of D.cuts){const zz=c.poly?Math.min(...c.poly.map(q=>q[1])):c.z0;if(isFinite(zz))zMin=Math.min(zMin,zz-.4)}
 const E=D.E,U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1],iv=ivCutF(Dp,U);let weiss='';
 for(const lv of C.M.levels){if(lv.z>=z-.05)continue;const zO=Math.min(z,lv.z+lv.h-C.FA-DK(lv)),zU=lv.z-(C.faOf?C.faOf(lv):C.FA);if(zO<=zU)continue;
  for(const r of C.M.rooms.filter(r=>r.lv===lv.id)){const q=iv(r.poly);if(!q)continue;const a=C.W2S([q[0],zO]),b=C.W2S([q[1],zU]);weiss+=`<rect data-s50="keller" x="${Math.min(a[0],b[0])}" y="${Math.min(a[1],b[1])}" width="${Math.abs(b[0]-a[0])}" height="${Math.abs(b[1]-a[1])}" fill="#fff"/>`}}
 return`<rect data-s50="terrain" x="${g0[0]}" y="${g0[1]}" width="${g1[0]-g0[0]}" height="${(z-zMin)*C.pv.s}" fill="${C.scale<=50&&C.HATCH.erd?C.fillOf('erd'):'#eef1e8'/* mod:werk50 */}"/>${weiss}<line x1="${g0[0]}" y1="${g0[1]}" x2="${g1[0]}" y2="${g1[1]}" stroke="#333" stroke-width="${C.lw(.5)}"/>`}
C.HOOKS.elevGround=C.HOOKS.elevGround||[];C.HOOKS.elevGround.push(ground);
// Fassade: Erdreich deckt alles unter dem Terrain ab, Terrainlinie mit Kote zum Anklicken (Christian 13.12.2026: «Haus geht nicht in den Boden. Terrainlinie muss definiert werden»)
C.svg.addEventListener('pointerdown',e=>{const g=e.button===0&&e.target.closest&&e.target.closest('[data-ed="ter"]');if(!g)return;e.preventDefault();e.stopImmediatePropagation();
 const open=()=>{const h=C.svg.querySelector('[data-ed="ter"]');if(h)C.openEd('ter',h)};window.addEventListener('pointerup',()=>setTimeout(open,30),{once:true})},{capture:true});// Terrainkote anklicken (vor allen anderen Klick-Haken)
const flach=D=>!D.E.cut&&!(C.HOOKS.elevGround||[]).filter(f=>f!==ground).map(f=>f(D)||'').join('');
const flachUV=D=>{let u0=1e9,u1=-1e9;D.items.concat(D.cuts).forEach(i=>{if(i.u0!==undefined){u0=Math.min(u0,i.u0);u1=Math.max(u1,i.u1)}});return u0>u1?null:[C.W2S([u0-3,terZ()]),C.W2S([u1+3,terZ()])]};
(C.HOOKS.elevTer=C.HOOKS.elevTer||[]).push(D=>{if(!flach(D))return null;const z=terZ();return()=>z});
(C.HOOKS.elevErd=C.HOOKS.elevErd||[]).push(D=>{const G=flach(D)&&flachUV(D);if(!G)return'';const [g0,g1]=G;
 return`<rect data-s50="terrain" x="${g0[0]}" y="${g0[1]}" width="${g1[0]-g0[0]}" height="${1.5*C.pv.s}" fill="#eef1e8" pointer-events="none"/><line x1="${g0[0]}" y1="${g0[1]}" x2="${g1[0]}" y2="${g1[1]}" stroke="#111" stroke-width="${C.lw(.5)}" pointer-events="none"/>`});
C.HOOKS.elevDraw.push(D=>{const G=flach(D)&&flachUV(D);if(!G)return'';const [g0,g1]=G,fs=Math.max(10,C.T(2.2)),s=Math.max(5,C.T(1.4)),kx=g1[0]-C.T(18);
 return`<g data-ed="ter" style="cursor:pointer"><path d="M${kx-s} ${g0[1]-s*1.5}h${2*s}l${-s} ${s*1.5}z" fill="#111"/><text x="${kx+s*1.4}" y="${g0[1]-s*.4}" font-size="${fs}" font-family="${C.FONT}" fill="#111">Terrain ${KT(terRel())}</text></g>`});

/* ---------- Eigenschaften: Fundation ---------- */
C.HOOKS.propsAdd.push((el,id)=>{if(el||id!=='SDK:BP')return'';/* nur bei angewählter Bodenplatte *//* mod:grundlagen nichts gewählt → Register Grundlagen */const M=C.M;if(M.levels[0]&&M.cur!==M.levels[0].id)return'';const k=cfg(),o=(key,v,arr)=>`<select data-s50="${key}">${arr.map(([a,b])=>`<option value="${a}" ${String(a)===String(v)?'selected':''}>${b}</option>`).join('')}</select>`;
 return`<h4 class="bt-h">Fundation (Schnitt)</h4>`+C.row('Frostriegel',o('fr',k.fr,[[0,'keiner'],[.8,'80 cm unter Terrain'],[1,'100 cm unter Terrain'],[1.2,'120 cm unter Terrain']]))+C.row('Terrain aussen',o('ter',k.ter,[['fb','= Boden innen ±0.00'],[-.1,'−0.10'],['ann','−0.22'],[-.3,'−0.30'],[-.5,'−0.50']].concat(['fb','ann',-.1,-.3,-.5].some(x=>String(x)===String(k.ter))?[]:[[k.ter,KT(+k.ter)]])))+'<p class="sub">Frostriegel rundum unter den Aussenwänden, mit Perimeterdämmung.</p>'});
document.querySelector('#props').addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.s50;if(!k)return;const M=C.M;M.s50=Object.assign(cfg(),M.s50||{});M.s50[k]=k==='fr'||(k==='ter'&&isFinite(+t.value))?+t.value:t.value;C.commit();
 C.say(k==='fr'?(+t.value?'Frostriegel '+Math.round(+t.value*100)+' cm unter Terrain.':'Ohne Frostriegel.'):'Terrain aussen '+(t.value==='fb'?'gleich Boden innen.':KT(terRel())+'.'))});

/* ---------- Befehl ---------- */
C.HOOKS.commands.push(s=>{let m=s.match(/^terrain(?: aussen)?\s*([-−+]?\d+(?:[.,]\d+)?)\s*(cm|m)?$/);if(m){let v=+m[1].replace('−','-').replace(',','.');if(m[2]==='cm'||Math.abs(v)>=5)v/=100;C.s50ter.set(v);return'Terrain aussen '+KT(terRel())+'.'}
 m=s.match(/^frostriegel\s*(\d+)?\s*(cm)?$/);if(m){const M=C.M;M.s50=Object.assign(cfg(),M.s50||{});M.s50.fr=m[1]?(+m[1])/100:.8;C.commit();return M.s50.fr?'Frostriegel '+Math.round(M.s50.fr*100)+' cm unter Terrain.':'Ohne Frostriegel.'}
 if(/^(ohne frostriegel|kein frostriegel)$/.test(s)){const M=C.M;M.s50=Object.assign(cfg(),M.s50||{});M.s50.fr=0;C.commit();return'Ohne Frostriegel.'}});
