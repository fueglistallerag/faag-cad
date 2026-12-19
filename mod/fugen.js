// mod:fugen – Fugenplan Unterlagsboden je Geschoss, automatisch aus dem Modell (Christian 19.12.2026: «Fugenplan für die
// Fugen im Unterlagsboden und Aussparungen für Dusche oder Badwanne … automatisch erstellen»).
// Regeln: SIA 251:2008 Schwimmende Estriche, suissetec 2012, Merkblatt Unternehmer (Büro «4 Admin»/Bodenbelag):
//  Zement-UB mit Bodenheizung Feld ≤ 30 m², Seite ≤ 6 m, 1:1.5; ohne 40 m², 8 m, 1:2. Anhydrit mit Bodenheizung 40 m², 8 m, 1:1.5; ohne frei.
//  Bewegungsfugen in jeder Türöffnung (Wandmitte), an einspringenden Ecken (Verlängerung der Wandkante), zwischen beheizt/unbeheizt
//  (Raumgrenzen), grosse Felder gleichmässig geteilt. Randdämmstreifen an allen Wänden, Aussparungen Dusche bodeneben/Badewanne.
// Ansicht «fu:<Geschoss>» (XV.fu): Grundriss gedimmt, darüber der Fugenplan; aufs Planblatt über «Ansicht platzieren».
// Bedienung im Plan: Fuge ziehen, Rechtsklick (Fuge löschen/hinzufügen, Unterlagsboden, Bodenheizung, automatisch neu einteilen).
// Abweichungen von Hand: C.M.fugen.rooms[raumId]={sig,cuts} – gelten, solange Raum und Aussparungen gleich bleiben.
const C=window.CAD,H=C.HOOKS,XV=H.views;
const esc=s=>C.esc(String(s==null?'':s)),$=s=>document.querySelector(s);
const setView=v=>(C.setView||window.__cad.setView)(v);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const f1=x=>(Math.round(x*10)/10).toFixed(1),f2=x=>(Math.round(x*100)/100).toFixed(2);
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const bbox=P=>{const x=P.map(q=>q[0]),y=P.map(q=>q[1]);return[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]};
const EPS=.025;

/* ---------- Annahmen und Grenzen ---------- */
// Grenzen je Unterlagsboden (z Zement, a Anhydrit) und Bodenheizung (1 ja, 0 nein); null = keine Begrenzung
const GR={z:{1:{A:30,L:6,R:1.5},0:{A:40,L:8,R:2}},a:{1:{A:40,L:8,R:1.5},0:null}};
const UBN={z:'Zement-UB',a:'Anhydrit-UB (Calciumsulfat)'};
function S(){const M=C.M;if(!M.fugen)M.fugen={};const o=M.fugen;if(o.ub!=='a')o.ub='z';if(o.bh===undefined)o.bh=true;for(const k of ['nobh','ohne','rooms'])if(!o[k]||typeof o[k]!=='object')o[k]={};return o}
const bhOf=r=>{const s=S();return!!s.bh&&!s.nobh[r.id]};
const limOf=r=>GR[S().ub][bhOf(r)?1:0];
// Räume ohne schwimmenden UB: Belag Beton/Hartbeton/roh, oder Garage/Keller/Technik ohne Belag, Aussenräume
const OHNE_N=/garage|einstell|keller|technik|heizung|tankraum|schutzraum|estrich|balkon|terrasse|loggia|sitzplatz/i,OHNE_B=/beton|hartbeton|roh|ohne/i;
function hatUB(r){const s=S().ohne[r.id];if(s===true)return false;if(s===false)return true;if(r.fb&&OHNE_B.test(r.fb))return false;if(!r.fb&&OHNE_N.test(r.name||''))return false;return true}

/* ---------- Geometrie je Raum (lokale Achsen = längste Raumkante) ---------- */
function frame(P){let best=0,ang=0;for(let i=0;i<P.length;i++){const e=sub(P[(i+1)%P.length],P[i]),l=len(e);if(l>best+1e-6){best=l;ang=Math.atan2(e[1],e[0])}}
 const q=Math.PI/2;ang=((ang%q)+q)%q;if(ang>Math.PI/4)ang-=q;if(Math.abs(ang)<1e-4)ang=0;const c=Math.cos(ang),s=Math.sin(ang),o=[0,0];
 return{ang,toL:p=>{const d=sub(p,o);return[d[0]*c+d[1]*s,-d[0]*s+d[1]*c]},toW:p=>[o[0]+p[0]*c-p[1]*s,o[1]+p[0]*s+p[1]*c]}}
// Aussparungen: Sanitärsymbole (Katalog und Apparate ap_*) Dusche bodeneben, Badewanne, Duschwanne
function ausspOf(lv){const out=[],Z=C.SYMB,SY=Z&&Z.SYM;if(!SY)return out;
 for(const s of C.M.symb||[]){if(s.lv!==lv||s.ab||s.ph==='ab')continue;const d=SY[s.s];if(!d)continue;const n=String(d.n||s.s);let art=null;
  if(/wanne/i.test(n))art=/dusch/i.test(n)?'duschwanne':'wanne';else if(/dusch/i.test(n))art='dusche';if(!art)continue;
  let b=null;try{b=Z.geoS(s).box}catch(e){}if(!b||b.length<3)continue;out.push({id:s.id,art,box:b,c:b.reduce((a,q)=>add(a,mul(q,1/b.length)),[0,0])})}return out}
const AUSN={dusche:['Aussparung','Dusche bodeneben','Gefälle nach Rinne'],wanne:['Aussparung','Badewanne','Wannenträger'],duschwanne:['Aussparung','Duschwanne','Wannenträger']};
function uniq(vs){vs=vs.filter(v=>isFinite(v)).sort((a,b)=>a-b);const o=[];for(const v of vs)if(!o.length||v-o[o.length-1]>EPS)o.push(v);return o}
// Raster aus allen Koordinaten: Zellen innen (im Raum, nicht in einer Aussparung)
function grid(L,ax,xs0,ys0){const xs=uniq(L.map(q=>q[0]).concat(ax.flatMap(a=>[a.lb[0],a.lb[2]]),xs0||[])),ys=uniq(L.map(q=>q[1]).concat(ax.flatMap(a=>[a.lb[1],a.lb[3]]),ys0||[]));
 const nx=xs.length-1,ny=ys.length-1,IN=[];for(let i=0;i<nx;i++){IN.push([]);for(let j=0;j<ny;j++){const c=[(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2];
  IN[i].push(C.inPoly(c,L)&&!ax.some(a=>c[0]>a.lb[0]&&c[0]<a.lb[2]&&c[1]>a.lb[1]&&c[1]<a.lb[3]))}}
 return{xs,ys,nx,ny,IN}}
// Feld so oft teilen (gleich gross), bis Fläche, Seite und Seitenverhältnis stimmen; Streifen unter 0.60 m ohne Seitenverhältnis
function divide(w,h,g){if(!g)return[1,1];let best=null;for(let n=1;n<=30;n++)for(let m=1;m<=30;m++){const a=w/n,b=h/m,mx=Math.max(a,b),mn=Math.min(a,b);
  if(mx>g.L+1e-6||a*b>g.A+1e-6||(mn>=.6&&mx/mn>g.R+1e-6))continue;const sc=n*m*1000+Math.abs(mx/mn-1);if(!best||sc<best[2])best=[n,m,sc]}return best?[best[0],best[1]]:[1,1]}
// Automatisch: Raum an einspringenden Ecken in grösstmögliche Rechtecke zerlegen, dann jedes Rechteck nach den Grenzen teilen
function autoCuts(L,ax,g){const G=grid(L,ax),U=G.IN.map(c=>c.map(()=>false)),rects=[];
 for(let guard=0;guard<200;guard++){let best=null;
  for(let i0=0;i0<G.nx;i0++)for(let j0=0;j0<G.ny;j0++){if(!G.IN[i0][j0]||U[i0][j0])continue;let jMax=G.ny-1;
   for(let i1=i0;i1<G.nx;i1++){if(!G.IN[i1][j0]||U[i1][j0])break;let j1=j0;while(j1+1<=jMax&&G.IN[i1][j1+1]&&!U[i1][j1+1])j1++;jMax=Math.min(jMax,j1);
    const A=(G.xs[i1+1]-G.xs[i0])*(G.ys[jMax+1]-G.ys[j0]);if(!best||A>best.A+1e-9)best={A,i0,i1,j0,j1:jMax}}}
  if(!best)break;for(let i=best.i0;i<=best.i1;i++)for(let j=best.j0;j<=best.j1;j++)U[i][j]=true;rects.push([G.xs[best.i0],G.ys[best.j0],G.xs[best.i1+1],G.ys[best.j1+1]])}
 const F=[];for(const r of rects){const w=r[2]-r[0],h=r[3]-r[1],[n,m]=divide(w,h,g);for(let i=0;i<n;i++)for(let j=0;j<m;j++)F.push([r[0]+w*i/n,r[1]+h*j/m,r[0]+w*(i+1)/n,r[1]+h*(j+1)/m])}
 const xs=uniq(F.flatMap(r=>[r[0],r[2]])),ys=uniq(F.flatMap(r=>[r[1],r[3]])),own=(i,j)=>{const c=[(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2];return F.findIndex(r=>c[0]>r[0]&&c[0]<r[2]&&c[1]>r[1]&&c[1]<r[3])};
 const O=[];for(let i=0;i<xs.length-1;i++){O.push([]);for(let j=0;j<ys.length-1;j++)O[i].push(own(i,j))}
 const cuts=[],r3=v=>Math.round(v*1000)/1000;
 for(let k=1;k<xs.length-1;k++){let s=null;for(let j=0;j<ys.length-1;j++){const a=O[k-1][j],b=O[k][j],on=a>=0&&b>=0&&a!==b;if(on&&!s)s={a:'x',c:r3(xs[k]),s0:r3(ys[j]),s1:r3(ys[j+1])};else if(on)s.s1=r3(ys[j+1]);else if(s){cuts.push(s);s=null}}if(s)cuts.push(s)}
 for(let k=1;k<ys.length-1;k++){let s=null;for(let i=0;i<xs.length-1;i++){const a=O[i][k-1],b=O[i][k],on=a>=0&&b>=0&&a!==b;if(on&&!s)s={a:'y',c:r3(ys[k]),s0:r3(xs[i]),s1:r3(xs[i+1])};else if(on)s.s1=r3(xs[i+1]);else if(s){cuts.push(s);s=null}}if(s)cuts.push(s)}
 return cuts}
// Felder aus Raum, Aussparungen und Fugen (Zellen verbinden, wo keine Fuge dazwischen liegt)
function fieldsOf(L,ax,cuts){const G=grid(L,ax,cuts.flatMap(c=>c.a==='x'?[c.c]:[c.s0,c.s1]),cuts.flatMap(c=>c.a==='y'?[c.c]:[c.s0,c.s1])),{xs,ys,nx,ny,IN}=G;
 const blk=(a,v,s0,s1)=>cuts.some(c=>c.a===a&&Math.abs(c.c-v)<EPS&&c.s0<=s0+EPS&&c.s1>=s1-EPS);
 const P=[],id=(i,j)=>i*ny+j,fd=x=>{while(P[x]!==x)x=P[x]=P[P[x]];return x},un=(a,b)=>{a=fd(a);b=fd(b);if(a!==b)P[a]=b};
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)P[id(i,j)]=id(i,j);
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!IN[i][j])continue;if(i+1<nx&&IN[i+1][j]&&!blk('x',xs[i+1],ys[j],ys[j+1]))un(id(i,j),id(i+1,j));if(j+1<ny&&IN[i][j+1]&&!blk('y',ys[j+1],xs[i],xs[i+1]))un(id(i,j),id(i,j+1))}
 const M=new Map();for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!IN[i][j])continue;const r=fd(id(i,j));if(!M.has(r))M.set(r,[]);M.get(r).push([i,j])}
 const F=[...M.values()].map(cells=>{let A=0,bb=[1e9,1e9,-1e9,-1e9],big=null,bA=-1;for(const [i,j] of cells){const a=(xs[i+1]-xs[i])*(ys[j+1]-ys[j]);A+=a;bb=[Math.min(bb[0],xs[i]),Math.min(bb[1],ys[j]),Math.max(bb[2],xs[i+1]),Math.max(bb[3],ys[j+1])];if(a>bA){bA=a;big=[i,j]}}
  const w=bb[2]-bb[0],h=bb[3]-bb[1],c0=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2],inF=cells.some(([i,j])=>c0[0]>=xs[i]&&c0[0]<=xs[i+1]&&c0[1]>=ys[j]&&c0[1]<=ys[j+1]);
  return{cells,A,bb,w,h,rect:Math.abs(A-w*h)<.01,lab:inF?c0:[(xs[big[0]]+xs[big[0]+1])/2,(ys[big[1]]+ys[big[1]+1])/2]}});
 F.sort((a,b)=>(b.bb[3]-a.bb[3])||(a.bb[0]-b.bb[0]));return{G,F,cellOf:(i,j)=>F.findIndex(f=>f.cells.some(c=>c[0]===i&&c[1]===j))}}
// Grenzen prüfen: Liste kurzer Texte je Verstoss
function probs(f,g){const o=[];if(!f.rect)o.push('nicht rechteckig (einspringende Ecke)');if(!g)return o;const mx=Math.max(f.w,f.h),mn=Math.min(f.w,f.h);
 if(f.A>g.A+.005)o.push(f1(f.A)+' m² > '+g.A+' m²');if(mx>g.L+.005)o.push('Seite '+f2(mx)+' m > '+g.L+' m');if(mn>=.6&&mx/mn>g.R+.005)o.push('Seitenverhältnis 1:'+(mx/mn).toFixed(2)+' > 1:'+g.R);return o}
const CACHE=new Map();
function roomPlan(r,A){const P=area(r.poly)<0?r.poly.slice().reverse():r.poly,F=frame(P),L=P.map(F.toL).map(q=>q.map(v=>Math.round(v*1000)/1000)),g=limOf(r);
 const rect=L.every((q,i)=>{const n=L[(i+1)%L.length];return Math.abs(n[0]-q[0])<.005||Math.abs(n[1]-q[1])<.005}),box=bbox(L);
 const ax=A.map(a=>{const b=bbox(a.box.map(F.toL)),lb=[Math.max(b[0],box[0]),Math.max(b[1],box[1]),Math.min(b[2],box[2]),Math.min(b[3],box[3])];
  // an die Wand gerückt (bis 15 cm): Aussparung bis an die Wand, sonst entsteht ein schmaler Streifen
  if(lb[0]-box[0]<.15)lb[0]=box[0];if(lb[1]-box[1]<.15)lb[1]=box[1];if(box[2]-lb[2]<.15)lb[2]=box[2];if(box[3]-lb[3]<.15)lb[3]=box[3];return{...a,lb}}).filter(a=>a.lb[2]-a.lb[0]>.1&&a.lb[3]-a.lb[1]>.1);
 const sig=JSON.stringify([L.map(q=>q.map(v=>Math.round(v*100))),ax.map(a=>a.lb.map(v=>Math.round(v*100)))]),ov=S().rooms[r.id],man=!!(ov&&ov.sig===sig&&Array.isArray(ov.cuts));
 const key=r.id+'|'+sig+'|'+JSON.stringify(g)+'|'+(man?JSON.stringify(ov.cuts):'');if(CACHE.has(key))return{...CACHE.get(key),r};
 let cuts=[],FF;if(rect){cuts=man?ov.cuts.map(c=>({...c})):autoCuts(L,ax,g);FF=fieldsOf(L,ax,cuts)}
 else FF={G:null,F:[{cells:null,A:Math.abs(area(L))-ax.reduce((s,a)=>s+(a.lb[2]-a.lb[0])*(a.lb[3]-a.lb[1]),0),bb:box,w:box[2]-box[0],h:box[3]-box[1],rect:true,lab:F.toL(C.centroid?C.centroid(P):P[0])}]};
 FF.F.forEach(f=>f.bad=probs(f,g));
 const out={F,L,rect,ax,cuts,FF,g,sig,man};if(CACHE.size>300)CACHE.clear();CACHE.set(key,out);return{...out,r}}
// Türöffnungen: Fuge in Wandmitte quer durch die Öffnung, Leibungen mit Randstreifen
function doorJ(lv,R){const o=[],ub=R.filter(x=>!x.ohne);for(const op of C.M.open){if(op.ph==='ab'||op.ab)continue;if(!(op.kind==='tuer'||(op.kind!=='fenster'&&(op.sill||0)<.03)))continue;
  const w=C.M.walls.find(x=>x.id===op.wall);if(!w||w.lv!==lv||w.ph==='ab')continue;const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1,d0=I.d[0],dn=I.d[n],mid=(d0+dn)/2,h=op.w/2;
  const side=[C.pt(I,op.t,d0+Math.sign(d0-dn)*.1),C.pt(I,op.t,dn+Math.sign(dn-d0)*.1)];if(!ub.some(x=>side.some(q=>C.inPoly(q,x.r.poly))))continue;
  o.push({op,I,a:C.pt(I,op.t-h,mid),b:C.pt(I,op.t+h,mid),f:[[C.pt(I,op.t-h,d0),C.pt(I,op.t+h,d0)],[C.pt(I,op.t-h,dn),C.pt(I,op.t+h,dn)]],L:op.w})}return o}
// Randstreifen: Raumumriss um off nach innen, an Türöffnungen unterbrochen; Leibungen der Öffnungen
function offPoly(P,off){const n=P.length,o=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],u1=sub(b,a),u2=sub(c,b),l1=len(u1)||1,l2=len(u2)||1,n1=[-u1[1]/l1,u1[0]/l1],n2=[-u2[1]/l2,u2[0]/l2];
  const A=add(a,mul(n1,off)),B=add(b,mul(n2,off)),d1=mul(u1,1/l1),d2=mul(u2,1/l2),den=d1[0]*d2[1]-d1[1]*d2[0];
  if(Math.abs(den)<1e-9){o.push(add(b,mul(n1,off)));continue}const t=((B[0]-A[0])*d2[1]-(B[1]-A[1])*d2[0])/den;o.push(add(A,mul(d1,t)))}return o}
function randOf(x,D,off){const P=area(x.r.poly)<0?x.r.poly.slice().reverse():x.r.poly,Q=offPoly(P,off),segs=[];
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],e=sub(b,a),L=len(e);if(L<1e-6)continue;const u=mul(e,1/L),nn=[-u[1],u[0]],gaps=[];
  for(const d of D)for(const f of d.f){const da=dot(sub(f[0],a),nn),db=dot(sub(f[1],a),nn),uf=sub(f[1],f[0]);if(Math.abs(da)>.08||Math.abs(db)>.08||Math.abs(uf[0]*u[1]-uf[1]*u[0])>.02*len(uf))continue;
   const ta=dot(sub(f[0],a),u),tb=dot(sub(f[1],a),u),g0=Math.min(ta,tb)+off,g1=Math.max(ta,tb)-off;if(g1>0&&g0<L)gaps.push([Math.max(0,g0),Math.min(L,g1)])}
  gaps.sort((p,q)=>p[0]-q[0]);const A2=Q[i],B2=Q[(i+1)%Q.length],e2=sub(B2,A2),L2=len(e2),u2=L2>1e-9?mul(e2,1/L2):u,sh=dot(sub(A2,a),u);let t=0;
  for(const [g0,g1] of gaps){const s0=g0-sh;if(s0>t+.005)segs.push([add(A2,mul(u2,t)),add(A2,mul(u2,Math.min(s0,L2)))]);t=Math.max(t,g1-sh)}if(L2>t+.005)segs.push([add(A2,mul(u2,t)),B2])}
 return segs}

/* ---------- Geschoss ---------- */
function levelPlan(lv){if(!C.infC.size)C.joints();const A=ausspOf(lv),rooms=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2&&!r.ab&&r.ph!=='ab');
 const R=rooms.map(r=>hatUB(r)?roomPlan(r,A.filter(a=>C.inPoly(a.c,r.poly))):{r,ohne:true});
 R.sort((a,b)=>{const ca=bbox(a.r.poly),cb=bbox(b.r.poly);return(cb[3]-ca[3])||(ca[0]-cb[0])});
 let n=0;R.forEach(x=>{if(!x.ohne)x.FF.F.forEach(f=>f.nr=++n)});const D=doorJ(lv,R),off=.02;
 const rand=R.filter(x=>!x.ohne).flatMap(x=>randOf(x,D,off)),jamb=D.flatMap(d=>{const t=d.op.t,h=d.op.w/2-off,n2=d.I.d.length-1;return[[C.pt(d.I,t-h,d.I.d[0]),C.pt(d.I,t-h,d.I.d[n2])],[C.pt(d.I,t+h,d.I.d[0]),C.pt(d.I,t+h,d.I.d[n2])]]});
 const cutL=R.filter(x=>!x.ohne).reduce((s,x)=>s+x.cuts.reduce((a,c)=>a+Math.abs(c.s1-c.s0),0),0),doorL=D.reduce((s,d)=>s+d.L,0);
 const axL=R.filter(x=>!x.ohne).reduce((s,x)=>s+x.ax.reduce((a,q)=>a+2*((q.lb[2]-q.lb[0])+(q.lb[3]-q.lb[1])),0),0);
 const randL=rand.reduce((s,q)=>s+len(sub(q[1],q[0])),0)+jamb.reduce((s,q)=>s+len(sub(q[1],q[0])),0)+axL;
 const warn=[];R.forEach(x=>{if(x.ohne)return;x.FF.F.forEach(f=>{if(f.bad.length)warn.push({x,f,t:'Feld '+f.nr+' ('+(x.r.name||'Raum')+'): '+f.bad.join(', ')})});if(!x.rect)warn.push({x,f:null,info:true,t:(x.r.name||'Raum')+': schräge Wände – Fugen von Hand prüfen'})});
 return{lv,R,D,rand,jamb,fugL:cutL+doorL,randL,warn,nF:n,nA:R.reduce((s,x)=>s+(x.ax?x.ax.length:0),0)}}

/* ---------- Darstellung ---------- */
let FUR=null,CUR=null,VPK=null;
const RED='#d0021b',BLUE='#1f5fbf';
const fs=mm=>Math.max(8,C.T(mm)),ppm=()=>len(sub(C.W2S([1,0]),C.W2S([0,0])));
const PLs=ps=>ps.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
const ln=(a,b,o)=>{const A=C.W2S(a),B=C.W2S(b);return`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" ${o}/>`};
const txt=(p,s,h,o='')=>`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="${fs(h).toFixed(1)}" font-family="${C.FONT}" ${o}>${esc(s)}</text>`;
const HALO='paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"';
function fugSt(){return`stroke="${RED}" stroke-width="${C.lw(.5)}" stroke-dasharray="${Math.max(6,C.T(6)).toFixed(1)} ${Math.max(2,C.T(1)).toFixed(1)} ${Math.max(1,C.T(.4)).toFixed(1)} ${Math.max(2,C.T(1)).toFixed(1)}" fill="none" pointer-events="none"`}
function overlay(lv){const P=levelPlan(lv),e=C.extents(lv)||[0,0,10,8],sw=C.lw(.18),FS=fugSt(),hid='fuHatch';let o='';
 // Grundriss gedimmt
 o+=`<polygon points="${PLs([[e[0]-3,e[1]-3],[e[2]+3,e[1]-3],[e[2]+3,e[3]+3],[e[0]-3,e[3]+3]])}" fill="#fff" fill-opacity=".62" stroke="none" pointer-events="none"/>`;
 o+=`<defs><pattern id="${hid}" patternUnits="userSpaceOnUse" width="${Math.max(4,C.T(1.5)).toFixed(1)}" height="${Math.max(4,C.T(1.5)).toFixed(1)}" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${Math.max(4,C.T(1.5)).toFixed(1)}" stroke="#333" stroke-width="${C.lw(.18)}"/></pattern></defs>`;
 for(const x of P.R){if(x.ohne){o+=`<polygon points="${PLs(x.r.poly)}" fill="#ececec" fill-opacity=".7" stroke="none" pointer-events="none" data-fuohne="${x.r.id}"/>`;const c=bbox(x.r.poly);o+=txt(C.W2S([(c[0]+c[2])/2,(c[1]+c[3])/2]),'ohne Unterlagsboden',1.8,'text-anchor="middle" fill="#666" pointer-events="none" '+HALO);continue}
  const W=q=>x.F.toW(q);
  for(const f of x.FF.F){const bad=f.bad.length>0;if(f.cells){const {xs,ys}=x.FF.G;for(const [i,j] of f.cells)o+=`<polygon points="${PLs([[xs[i],ys[j]],[xs[i+1],ys[j]],[xs[i+1],ys[j+1]],[xs[i],ys[j+1]]].map(W))}" fill="${bad?'#ffd9d9':'#fbf3df'}" fill-opacity="${bad?.85:.55}" stroke="none" pointer-events="none"${bad?' data-fubad="'+f.nr+'"':''}/>`}
   else o+=`<polygon points="${PLs(x.r.poly)}" fill="${bad?'#ffd9d9':'#fbf3df'}" fill-opacity=".55" stroke="none" pointer-events="none"/>`}
  for(const a of x.ax){const R4=[[a.lb[0],a.lb[1]],[a.lb[2],a.lb[1]],[a.lb[2],a.lb[3]],[a.lb[0],a.lb[3]]].map(W);
   o+=`<polygon points="${PLs(R4)}" fill="#fff" stroke="none" pointer-events="none"/><polygon points="${PLs(R4)}" fill="url(#${hid})" stroke="#111" stroke-width="${C.lw(.35)}" pointer-events="none" data-fuauss="${a.art}"/>`;
   const ro=[[a.lb[0]-.02,a.lb[1]-.02],[a.lb[2]+.02,a.lb[1]-.02],[a.lb[2]+.02,a.lb[3]+.02],[a.lb[0]-.02,a.lb[3]+.02]].map(W);o+=`<polygon points="${PLs(ro)}" fill="none" stroke="${BLUE}" stroke-width="${sw}" pointer-events="none"/>`;
   // Beschriftung nur, soweit sie in die Aussparung passt (auf dem Blatt 1:50 immer ganz; am Bildschirm je nach Zoom kürzer)
   const c=C.W2S(W([(a.lb[0]+a.lb[2])/2,(a.lb[1]+a.lb[3])/2])),h=fs(1.4),bw=(a.lb[2]-a.lb[0])*ppm(),bh=(a.lb[3]-a.lb[1])*ppm(),T0=AUSN[a.art],fit=t=>t.length*.56*h<=bw*1.05;
   const T=T0.every(fit)&&bh>=h*3.6?T0:fit(T0[0])&&bh>=h*1.3?[T0[0]]:[];T.forEach((t,k)=>{o+=txt([c[0],c[1]+(k-(T.length-1)/2)*h*1.15+h*.35],t,1.4,`text-anchor="middle"${k<2?' font-weight="700"':''} pointer-events="none" data-fuausst="1" ${HALO}`)})}
  x.cuts.forEach((c,i)=>{const a=W(c.a==='x'?[c.c,c.s0]:[c.s0,c.c]),b=W(c.a==='x'?[c.c,c.s1]:[c.s1,c.c]);
   o+=ln(a,b,FS+' data-fucutv="1"')+ln(a,b,`stroke="transparent" stroke-width="12" data-fucut="${x.r.id}:${i}" style="cursor:${c.a==='x'?'ew-resize':'ns-resize'}"`)});
  for(const f of x.FF.F){const q=C.W2S(W(f.lab)),bad=f.bad.length>0,h=fs(1.7),wpx=f.w*ppm(),hpx=f.h*ppm(),t1='F'+f.nr+' '+f1(f.A)+' m²',fit=t=>t.length*.56*h<=wpx*.95;
   const lines=fit(t1)?[t1]:fit(f1(f.A)+' m²')&&hpx>h*2.6?['F'+f.nr,f1(f.A)+' m²']:['F'+f.nr],st=`text-anchor="middle" fill="${bad?RED:'#111'}" font-weight="${bad?700:400}" pointer-events="none" ${HALO}`;
   lines.forEach((t,k)=>{o+=txt([q[0],q[1]-fs(2.6)+k*h*1.15],t,1.7,st+(k?'':` data-fufeld="${f.nr}"`))});
   if(bad)o+=txt([q[0],q[1]-fs(.6)+(lines.length-1)*h*1.15],f.bad[0],1.6,`text-anchor="middle" fill="${RED}" pointer-events="none" ${HALO}`)}}
 for(const s of P.rand)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none" data-furand="1"`);
 for(const s of P.jamb)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none"`);
 for(const d of P.D)o+=ln(d.a,d.b,FS+` data-fudoor="${d.op.id}"`);
 o+=legend(P,e,FUR&&FUR.vp);return`<g data-fu="${lv}">${o}</g>`}
function legend(P,e,vp){const s=S(),g=GR[s.ub][s.bh?1:0],FS=fugSt(),sw=C.lw(.18);
 // Bildschirm: fest unten rechts (u = 3.9 px je Papier-mm); auf dem Planblatt im Massstab der Ansicht unter dem Grundriss rechts
 const rows=[['f','Bewegungsfuge, ganze UB-Stärke ('+f1(P.fugL)+' m)'],['r','Randdämmstreifen min. 8 mm ('+f1(P.randL)+' m)'],['a','Aussparung im UB, ringsum Randstreifen'],['n','Feld-Nr. und Feldgrösse']];
 const W=90,rh=4.4,pad=2.5,H=8+rh*(rows.length+2.6),u=vp?C.T(1):3.9,B=C.W2S([e[2],e[1]]),x0=vp?B[0]-W*u:C.svg.clientWidth-W*u-14,y0=vp?B[1]+12*u:C.svg.clientHeight-H*u-62;
 const M=v=>(v*u).toFixed(1),X=mm=>(x0+mm*u).toFixed(1),Y=mm=>(y0+mm*u).toFixed(1),T=(x,y,t,h,o='')=>`<text x="${X(x)}" y="${Y(y)}" font-size="${M(h)}" font-family="${C.FONT}" ${o}>${esc(t)}</text>`;
 let o=`<g data-fulegende="1" pointer-events="none"><rect x="${X(0)}" y="${Y(0)}" width="${M(W)}" height="${M(H)}" fill="#fff" stroke="#111" stroke-width="${vp?C.lw(.25):1}"/>`+T(pad,5.5,'Fugenplan Unterlagsboden',2.8,'font-weight="700"');
 rows.forEach(([k,t],i)=>{const y=7.5+rh*(i+1),xe=pad+12;
  if(k==='f')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" ${FS}/>`;
  if(k==='r')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" stroke="${BLUE}" stroke-width="${vp?sw:1}"/>`;
  if(k==='a')o+=`<rect x="${X(pad)}" y="${Y(y-3)}" width="${M(12)}" height="${M(3.2)}" fill="url(#fuHatch)" stroke="#111" stroke-width="${vp?C.lw(.35):1}"/>`;
  if(k==='n')o+=T(pad+6,y-.3,'F3 12.4 m²',1.9,'text-anchor="middle"');
  o+=T(xe+3,y-.3,t,2.2)});
 const y=7.5+rh*(rows.length+1);o+=T(pad,y,'Grundlage SIA 251:2008, '+UBN[s.ub]+' '+(s.bh?'mit':'ohne')+' Bodenheizung',2.2);
 o+=T(pad,y+rh*.95,(g?'Feld max. '+g.A+' m², Seite max. '+g.L+' m, Seitenverhältnis max. 1:'+g.R:'Feldgrösse ohne Begrenzung')+'; Fugen gerade, rechtwinklig',2,'fill="#444"');
 return o+'</g>'}
H.planPost=H.planPost||[];H.planPost.push(()=>{if(!FUR)return;try{C.svg.insertAdjacentHTML('beforeend',overlay(FUR.lv))}catch(err){console.warn('Fugenplan',err)}});

/* ---------- Ansicht «fu:<Geschoss>» ---------- */
const lvs=()=>C.M.levels.slice().sort((a,b)=>a.z-b.z);
const title=a=>{const l=C.M&&C.M.levels.find(q=>q.id===a);return'Fugenplan '+(l?l.name:a)};
function prep(a,inVP){const e=C.extents(a)||[0,0,10,8];C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2;if(!inVP){const Wd=C.svg.clientWidth||800,Hd=C.svg.clientHeight||600,lg=215;C.pv.s=Math.min(Wd/(e[2]-e[0]+3),(Hd-lg)/(e[3]-e[1]+2))*.92;C.pv.cy-=lg/2/C.pv.s}/* Platz für die Legende unten rechts */}
XV.fu={sc:50,title,hdr:()=>title(CUR),
 list:()=>lvs().slice().reverse().map(l=>['fu:'+l.id,'Fugenplan '+l.name]),
 prep:a=>{VPK=a;prep(a,true)},open:a=>openFU(a),
 render(){const a=VPK||CUR||C.M.cur,inVP=!!VPK;VPK=null;const sv=C.svg,cur=C.M.cur,ch=C.chains;FUR={lv:a,vp:inVP};
  try{C.viewMode='plan';C.M.cur=a;C.chains=false;C.renderPlan();sv.querySelectorAll('rect').forEach(r=>{if(+r.getAttribute('width')>=1e4)r.remove()})}
  finally{FUR=null;C.chains=ch;C.viewMode='fu';if(!inVP)C.M.cur=cur}
  if(!inVP){const l=$('#plbl');if(l)l.textContent=title(a)+' · 1:'+C.scale}}};
function openFU(a){CUR=a||C.M.cur;VPK=null;closeMenu();setView('fu');requestAnimationFrame(()=>{prep(CUR,false);C.renderPlan();C.renderProps();C.pbUI&&C.pbUI()})}
H.pb.push(({li,g,vm})=>g('fu','Fugenpläne',lvs().slice().reverse().map(l=>li('fuv:'+l.id,'Fugenplan '+l.name,vm==='fu'&&CUR===l.id)).join('')));
if(C.RB&&C.RB.keep)C.RB.keep.add('fu');
H.pbClick.push((k,v)=>{if(k==='fuv'){openFU(v);return true}return false});
H.commands.push(s=>{const m=/^fugen(plan)?\s*(.*)$/.exec(s);if(!m)return;const q=m[2].trim().toLowerCase(),l=q?C.M.levels.find(x=>x.id.toLowerCase()===q||x.name.toLowerCase().startsWith(q)):C.lvOf(C.M.cur);openFU(l?l.id:C.M.cur);return title(l?l.id:C.M.cur)+' offen. Fuge ziehen verschiebt, Rechtsklick für mehr.'});

/* ---------- Bedienung: Fuge ziehen, Rechtsklick ---------- */
let DR=null,PAN=null,RC=null,MENU=null;
const planFor=lv=>levelPlan(lv);
const roomAt=(P,p)=>P.R.find(x=>C.inPoly(p,x.r.poly));
function setOv(x,cuts){S().rooms[x.r.id]={sig:x.sig,cuts:cuts.map(c=>({a:c.a,c:Math.round(c.c*1000)/1000,s0:Math.round(c.s0*1000)/1000,s1:Math.round(c.s1*1000)/1000}))}}
function moveCut(cuts,i,v){const c=cuts[i],old=c.c;cuts.forEach((d,k)=>{if(k===i||d.a===c.a)return;if(d.c<c.s0-EPS||d.c>c.s1+EPS)return;if(Math.abs(d.s0-old)<EPS)d.s0=v;else if(Math.abs(d.s1-old)<EPS)d.s1=v;if(d.s0>d.s1){const t=d.s0;d.s0=d.s1;d.s1=t}});c.c=v}
H.down.unshift((e,p)=>{if(C.viewMode!=='fu')return false;closeMenu();
 const t=e.target.closest&&e.target.closest('[data-fucut]');if(e.button===2){RC={x:e.clientX,y:e.clientY,p,cut:t?t.dataset.fucut:null};return true}
 if(e.button===0&&t){const [rid,i]=t.dataset.fucut.split(':'),x=planFor(CUR).R.find(q=>q.r.id===rid);if(!x)return true;DR={x,i:+i,cuts:x.cuts.map(c=>({...c})),moved:false,x0:e.clientX,y0:e.clientY};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(C.viewMode!=='fu')return false;
 if(DR){if(!DR.moved&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<3)return true;const x=DR.x,c=DR.cuts[DR.i],q=x.F.toL(p),box=bbox(x.L);let v=Math.round((c.a==='x'?q[0]:q[1])/.05)*.05;
  const lo=(c.a==='x'?box[0]:box[1])+.2,hi=(c.a==='x'?box[2]:box[3])-.2;v=Math.max(lo,Math.min(hi,v));if(Math.abs(v-c.c)<1e-6)return true;moveCut(DR.cuts,DR.i,v);DR.moved=true;setOv(x,DR.cuts);C.renderPlan();
  C.say('Fuge '+f2(v-(c.a==='x'?box[0]:box[1]))+' m ab Raumkante · '+f2((c.a==='x'?box[2]:box[3])-v)+' m bis zur Gegenseite');return true}
 if(PAN){C.pv.cx=PAN.cx-(e.clientX-PAN.x)/C.pv.s;C.pv.cy=PAN.cy+(e.clientY-PAN.y)/C.pv.s;C.renderPlan();return true}return false});
H.up.unshift((e,p)=>{if(C.viewMode!=='fu')return false;
 if(e.button===2&&RC){const r=RC;RC=null;if(Math.hypot(e.clientX-r.x,e.clientY-r.y)<6)openMenu(r,e.clientX,e.clientY);return true}
 if(DR){const d=DR;DR=null;if(d.moved){setOv(d.x,d.cuts);C.commit();C.say('Fuge verschoben – bleibt so, solange der Raum gleich bleibt. Ctrl+Z holt zurück.')}return true}
 if(PAN){PAN=null;return true}return false});
// Fuge hinzufügen: durch das Feld unter dem Mauszeiger, von Feldrand zu Feldrand
function addCut(x,p,a){const q=x.F.toL(p),v=Math.round((a==='x'?q[0]:q[1])/.05)*.05,{G,F,cellOf}=x.FF;if(!G)return;const {xs,ys,nx,ny}=G;
 let ci=-1,cj=-1;for(let i=0;i<nx;i++)if(q[0]>=xs[i]&&q[0]<=xs[i+1])ci=i;for(let j=0;j<ny;j++)if(q[1]>=ys[j]&&q[1]<=ys[j+1])cj=j;if(ci<0||cj<0)return C.say('Hier ist kein Feld.');
 const fi=cellOf(ci,cj);if(fi<0)return C.say('Hier ist kein Feld (Aussparung).');const f=F[fi],iv=[];
 for(const [i,j] of f.cells){if(a==='x'&&v>xs[i]+1e-6&&v<=xs[i+1]+1e-6)iv.push([ys[j],ys[j+1]]);if(a==='y'&&v>ys[j]+1e-6&&v<=ys[j+1]+1e-6)iv.push([xs[i],xs[i+1]])}
 iv.sort((m,n)=>m[0]-n[0]);const at=a==='x'?q[1]:q[0];let s0=null,s1=null;for(const [m0,m1] of iv){if(s1!=null&&m0>s1+EPS){if(at<=s1+EPS)break;s0=null}if(s0==null)s0=m0;s1=Math.max(s1==null?m1:s1,m1)}
 if(s0==null||s1-s0<.1)return C.say('Fuge hier nicht möglich.');const cuts=x.cuts.map(c=>({...c}));cuts.push({a,c:v,s0,s1});setOv(x,cuts);C.commit();C.say('Fuge hinzugefügt. Ziehen verschiebt sie.')}
function openMenu(r,cx,cy){const P=planFor(CUR),x=roomAt(P,r.p),s=S(),it=[];
 if(r.cut){const [rid,i]=r.cut.split(':'),xr=P.R.find(q=>q.r.id===rid);if(xr)it.push({t:'Fuge löschen',f:()=>{const c=xr.cuts.filter((_,k)=>k!==+i);setOv(xr,c);C.commit();C.say('Fuge gelöscht. Ctrl+Z holt zurück.')}})}
 if(x&&!x.ohne&&x.rect)it.push({t:'Fuge hinzufügen ↕',f:()=>addCut(x,r.p,'x')},{t:'Fuge hinzufügen ↔',f:()=>addCut(x,r.p,'y')});
 if(x&&x.man)it.push({t:'Raum automatisch neu einteilen',f:()=>{delete S().rooms[x.r.id];C.commit();C.say((x.r.name||'Raum')+' wieder automatisch eingeteilt.')}});
 if(x&&!x.ohne)it.push({t:s.nobh[x.r.id]?'Hier mit Bodenheizung':'Hier keine Bodenheizung',f:()=>{if(s.nobh[x.r.id])delete s.nobh[x.r.id];else s.nobh[x.r.id]=true;C.commit();C.say((x.r.name||'Raum')+(s.nobh[x.r.id]?' ohne':' mit')+' Bodenheizung.')}});
 if(x)it.push({t:x.ohne?'Hier mit Unterlagsboden':'Hier kein Unterlagsboden',f:()=>{s.ohne[x.r.id]=!!x.ohne?false:true;C.commit()}});
 if(it.length)it.push('-');
 it.push({t:'Unterlagsboden: '+(s.ub==='z'?'Anhydrit (statt Zement)':'Zement (statt Anhydrit)'),f:()=>{s.ub=s.ub==='z'?'a':'z';C.commit();C.say('Unterlagsboden '+UBN[s.ub]+' – Felder neu eingeteilt.')}},
  {t:'Bodenheizung: '+(s.bh?'nein':'ja'),f:()=>{s.bh=!s.bh;C.commit();C.say(s.bh?'Mit Bodenheizung.':'Ohne Bodenheizung.')}},
  {t:'Alles automatisch neu einteilen',f:()=>{P.R.forEach(q=>delete s.rooms[q.r.id]);C.commit();C.say('Fugenplan '+CUR+' automatisch neu eingeteilt.')}});
 showMenu(it,cx,cy,x&&!x.ohne?'Fugenplan · '+(x.r.name||'Raum'):'Fugenplan')}
function showMenu(items,x,y,hd){closeMenu();if(!$('#fuMenuCss')){const st=document.createElement('style');st.id='fuMenuCss';st.textContent='#fuMenu{position:fixed;z-index:9999;background:#fff;border:1px solid #c8ced6;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:4px 0;font:13px system-ui,sans-serif;min-width:240px}#fuMenu .it{padding:6px 14px;cursor:pointer;white-space:nowrap}#fuMenu .it:hover{background:#eef4ff}#fuMenu .sep{height:1px;background:#e3e6ea;margin:4px 0}#fuMenu .hd{padding:4px 14px 6px;color:#667;font-size:11.5px}';document.head.appendChild(st)}
 const d=document.createElement('div');d.id='fuMenu';const acts=[];d.innerHTML=`<div class="hd">${esc(hd)}</div>`+items.map(q=>q==='-'?'<div class="sep"></div>':(acts.push(q),`<div class="it" data-fum="${acts.length-1}">${esc(q.t)}</div>`)).join('');
 d.onpointerdown=e=>e.stopPropagation();d.oncontextmenu=e=>e.preventDefault();d.onclick=e=>{const b=e.target.closest('[data-fum]');if(!b)return;const a=acts[+b.dataset.fum];closeMenu();if(a&&a.f)a.f()};
 document.body.appendChild(d);MENU=d;const r=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(x+2,innerWidth-r.width-6))+'px';d.style.top=Math.max(4,Math.min(y+2,innerHeight-r.height-6))+'px'}
function closeMenu(){if(MENU){MENU.remove();MENU=null}}
document.addEventListener('pointerdown',e=>{if(MENU&&!MENU.contains(e.target))closeMenu()},true);
document.addEventListener('keydown',e=>{if(MENU&&e.key==='Escape')closeMenu()},true);

/* ---------- Rechts: Übersicht, Prüfung, Mengen ---------- */
H.props.push(()=>{if(C.viewMode!=='fu')return;const P=planFor(CUR||C.M.cur),s=S(),g=GR[s.ub][s.bh?1:0],row=(l,v)=>`<tr><td style="color:#667;padding:2px 10px 2px 0">${esc(l)}</td><td>${esc(v)}</td></tr>`;
 return`<div data-fuprops="1"><p class="sub"><b>${esc(title(P.lv))}</b></p><table style="font-size:12px;border-collapse:collapse">`+row('Unterlagsboden',UBN[s.ub])+row('Bodenheizung',s.bh?'ja':'nein')+row('Feld max.',g?g.A+' m² · '+g.L+' m · 1:'+g.R:'ohne Begrenzung')+
  row('Felder',String(P.nF))+row('Bewegungsfugen',f1(P.fugL)+' m')+row('Randdämmstreifen',f1(P.randL)+' m')+row('Aussparungen',String(P.nA))+`</table>`+
  (P.warn.length?`<p class="sub" style="color:${RED};margin-top:8px"><b>Zu prüfen</b></p>`+P.warn.map(w=>`<p class="sub" style="color:${w.info?'#555':RED}">${esc(w.t)}</p>`).join('')+`<div class="btns"><button class="ib go" data-fua="auto">Automatisch neu einteilen</button></div>`:`<p class="sub" style="color:#1d7a2c;margin-top:8px">Alle Felder innerhalb der Grenzen (SIA 251).</p>`)+
  `<p class="sub" style="margin-top:8px">Fuge ziehen verschiebt sie. Rechtsklick: Fuge löschen/hinzufügen, Unterlagsboden, Bodenheizung, Raum ohne Bodenheizung.</p></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fua]');if(!b||C.viewMode!=='fu')return;if(b.dataset.fua==='auto'){const P=planFor(CUR);P.warn.forEach(w=>delete S().rooms[w.x.r.id]);C.commit();C.renderProps();C.say('Betroffene Räume automatisch neu eingeteilt.')}});
H.checks.push(()=>{const out=[];try{if(!C.M.fugen)return out;for(const l of C.M.levels){const P=levelPlan(l.id);for(const w of P.warn)if(!w.info)out.push(['w','Fugenplan '+l.name+': '+w.t+'. Im Fugenplan Rechtsklick › «Raum automatisch neu einteilen».',w.x.r.id])}}catch(e){}return out});
H.mengenRows=H.mengenRows||[];
H.mengenRows.push(put=>{for(const l of C.M.levels){const P=levelPlan(l.id);if(!P.nF)continue;put('281.0','Unterlagsboden: Bewegungsfugen (Laufmeter)',l.name+' · Fugenplan',Math.round(P.fugL*10)/10,'m',[],l.id);put('281.0','Unterlagsboden: Randdämmstreifen min. 8 mm (Laufmeter)',l.name+' · Fugenplan',Math.round(P.randL*10)/10,'m',[],l.id)}});
C.FU={levelPlan,openFU,S,GR,autoCuts,divide,get cur(){return CUR}};
