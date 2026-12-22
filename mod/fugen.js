// mod:fugen – Fugenplan Unterlagsboden je Geschoss, automatisch aus dem Modell (Christian 19.12.2026: «Fugenplan für die
// Fugen im Unterlagsboden und Aussparungen für Dusche oder Badwanne … automatisch erstellen»).
// Standard (Christian 19.12.2026 «meistens Anhydrit»): Anhydrit mit Bodenheizung. Schräge Wände: Fugen rechtwinklig zur längsten Raumkante, keine Zwickel.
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
function S(){const M=C.M;if(!M.fugen)M.fugen={};const o=M.fugen;if(o.ub!=='z')o.ub='a';/* Standard Anhydrit (Christian 19.12.2026: «meistens Anhydrit») */if(o.bh===undefined)o.bh=true;for(const k of ['nobh','ohne','rooms','wt'])if(!o[k]||typeof o[k]!=='object')o[k]={};return o}
const bhOf=r=>{const s=S();return!!s.bh&&!s.nobh[r.id]};
const limOf=r=>GR[S().ub][bhOf(r)?1:0];
// Räume ohne schwimmenden UB: Belag Beton/Hartbeton/roh, oder Garage/Keller/Technik ohne Belag, Aussenräume
const OHNE_N=/garage|einstell|keller|technik|heizung|tankraum|schutzraum|estrich|balkon|terrasse|loggia|sitzplatz/i,OHNE_B=/beton|hartbeton|roh|ohne/i;
function hatUB(r){const s=S().ohne[r.id];if(s===true)return false;if(s===false)return true;if(r.fb&&OHNE_B.test(r.fb))return false;if(!r.fb&&OHNE_N.test(r.name||''))return false;return true}

/* ---------- Geometrie je Raum (lokale Achsen = längste Raumkante) ---------- */
function frame(P){let best=0,ang=0;for(let i=0;i<P.length;i++){const e=sub(P[(i+1)%P.length],P[i]),l=len(e);if(l>best+1e-6){best=l;ang=Math.atan2(e[1],e[0])}}
 const q=Math.PI/2;ang=((ang%q)+q)%q;if(ang>Math.PI/4)ang-=q;if(Math.abs(ang)<1e-4)ang=0;const c=Math.cos(ang),s=Math.sin(ang),o=[0,0];
 return{ang,toL:p=>{const d=sub(p,o);return[d[0]*c+d[1]*s,-d[0]*s+d[1]*c]},toW:p=>[o[0]+p[0]*c-p[1]*s,o[1]+p[0]*s+p[1]*c]}}
// Aussparungen: Sanitärsymbole (Katalog und Apparate ap_*) Dusche bodeneben, Badewanne, Duschwanne.
// Wanne auf Wannenträger (S().wt[id]): UB läuft durch (dl), keine Aussparung.
function ausspOf(lv){const out=[],Z=C.SYMB,SY=Z&&Z.SYM;if(!SY)return out;const wt=S().wt;
 for(const s of C.M.symb||[]){if(s.lv!==lv||s.ab||s.ph==='ab')continue;const d=SY[s.s];if(!d)continue;const n=String(d.n||s.s);let art=null;
  if(/wanne/i.test(n))art=/dusch/i.test(n)?'duschwanne':'wanne';else if(/dusch/i.test(n))art='dusche';if(!art)continue;
  let b=null;try{b=Z.geoS(s).box}catch(e){}if(!b||b.length<3)continue;out.push({id:s.id,art,box:b,c:b.reduce((a,q)=>add(a,mul(q,1/b.length)),[0,0]),dl:art!=='dusche'&&!!wt[s.id]})}return out}
const AUSN={dusche:['Aussparung','Dusche bodeneben','Gefälle nach Rinne'],wanne:['Aussparung','Badewanne','Wannenträger'],duschwanne:['Aussparung','Duschwanne','Wannenträger']};
// Stützen, Kamine, Schächte und Freiformen im Raum: Aussparung im UB, nur Randstreifen ringsum
function colPoly(s){if(s.form==='rund'){const r=s.b/2,P=[];for(let i=0;i<20;i++){const a=i/20*2*Math.PI;P.push([s.p[0]+r*Math.cos(a),s.p[1]+r*Math.sin(a)])}return P}
 const a=(+s.rot||0)*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),hb=s.b/2,ht=(s.t||s.b)/2;return[[-hb,-ht],[hb,-ht],[hb,ht],[-hb,ht]].map(q=>[s.p[0]+q[0]*c-q[1]*sn,s.p[1]+q[0]*sn+q[1]*c])}
function lochOf(lv){const out=[],L=C.M.levels,k=L.findIndex(l=>l.id===lv),gone=x=>x.ab||x.ph==='ab';
 for(const s of C.M.stuetzen||[])if(s.lv===lv&&s.p&&s.b&&!gone(s))out.push({id:s.id,art:'Stütze',poly:colPoly(s)});
 for(const K of C.M.kamine||[])if(!gone(K)&&K.b)out.push({id:K.id,art:'Kamin',poly:[[K.x-K.b/2,K.y-K.t/2],[K.x+K.b/2,K.y-K.t/2],[K.x+K.b/2,K.y+K.t/2],[K.x-K.b/2,K.y+K.t/2]]});
 for(const f of C.M.forms||[]){if(!f.art||!f.poly||f.poly.length<3||gone(f))continue;const a=L.findIndex(l=>l.id===f.lv),b=f.lv1?L.findIndex(l=>l.id===f.lv1):a;if(a<0||k<Math.min(a,b)||k>Math.max(a,b))continue;out.push({id:f.id,art:f.name||(f.art==='schacht'?'Schacht':'Freiform'),poly:f.poly})}
 return out.map(o=>{const P=area(o.poly)<0?o.poly.slice().reverse():o.poly;return{...o,poly:P,c:cen(P)}})}
function cen(P){let a=0,x=0,y=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],c=p[0]*q[1]-q[0]*p[1];a+=c;x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c}
 if(Math.abs(a)<1e-9){const n=P.length||1;return[P.reduce((s,q)=>s+q[0],0)/n,P.reduce((s,q)=>s+q[1],0)/n]}return[x/(3*a),y/(3*a)]}
function uniq(vs){vs=vs.filter(v=>isFinite(v)).sort((a,b)=>a-b);const o=[];for(const v of vs)if(!o.length||v-o[o.length-1]>EPS)o.push(v);return o}
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
// Vieleck (auch konkav) auf ein Rechteck zuschneiden (Sutherland-Hodgman)
function clipR(P,r){let out=P;for(const [k,s,v] of [[0,1,r[0]],[0,-1,r[2]],[1,1,r[1]],[1,-1,r[3]]]){const I=out;out=[];if(I.length<3)return[];
  for(let i=0;i<I.length;i++){const a=I[i],b=I[(i+1)%I.length],ia=(a[k]-v)*s>=-1e-9,ib=(b[k]-v)*s>=-1e-9;if(ia)out.push(a);if(ia!==ib){const t=(v-a[k])/(b[k]-a[k]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}}
 return out.filter((q,i)=>{const p=out[(i+out.length-1)%out.length];return Math.abs(q[0]-p[0])>1e-7||Math.abs(q[1]-p[1])>1e-7})}
// Abschnitte einer Strecke a–b innerhalb des Vielecks P (Parameter 0…1)
function segIv(a,b,P){const d=sub(b,a),ts=[0,1];for(let i=0;i<P.length;i++){const p=P[i],e=sub(P[(i+1)%P.length],p),den=cross(d,e);if(Math.abs(den)<1e-12)continue;const w=sub(p,a),t=cross(w,e)/den,u=cross(w,d)/den;if(u>=-1e-9&&u<=1+1e-9&&t>0&&t<1)ts.push(t)}
 ts.sort((x,y)=>x-y);const o=[];for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if(t1-t0<1e-9)continue;if(!C.inPoly(add(a,mul(d,(t0+t1)/2)),P))continue;if(o.length&&Math.abs(o[o.length-1][1]-t0)<1e-9)o[o.length-1][1]=t1;else o.push([t0,t1])}return o}
// Linie x=v (a='x') bzw. y=v im Raum L ohne Aussparungen: Abschnitte entlang der anderen Achse
function lineIv(a,v,L,ax){const b=bbox(L),o0=(a==='x'?b[1]:b[0])-1,o1=(a==='x'?b[3]:b[2])+1,A=a==='x'?[v,o0]:[o0,v],B=a==='x'?[v,o1]:[o1,v];
 let iv=segIv(A,B,L).map(([t0,t1])=>[o0+(o1-o0)*t0,o0+(o1-o0)*t1]);
 for(const q of ax){const [c0,c1,d0,d1]=a==='x'?[q.lb[0],q.lb[2],q.lb[1],q.lb[3]]:[q.lb[1],q.lb[3],q.lb[0],q.lb[2]];if(v<=c0+1e-6||v>=c1-1e-6)continue;
  iv=iv.flatMap(([s,e])=>{const o=[];if(d0>s)o.push([s,Math.min(e,d0)]);if(d1<e)o.push([Math.max(s,d1),e]);return o.filter(x=>x[1]-x[0]>1e-6)})}
 return iv}
// Kennzahlen eines Felds aus seinen Teilflächen: Hülle, Breite, spitze Winkel (ohne Raumecken)
function hull(pts){const p=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const q of p){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=1e-9)lo.pop();lo.push(q)}for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=1e-9)up.pop();up.push(q)}
 lo.pop();up.pop();return lo.concat(up)}
function fMet(polys,A,L){const pts=polys.flat(),bb=bbox(pts),w=bb[2]-bb[0],h=bb[3]-bb[1],Hh=hull(pts),hA=Math.abs(area(Hh));let minW=Math.min(w,h),minAng=180;
 for(let i=0;i<Hh.length;i++){const a=Hh[i],b=Hh[(i+1)%Hh.length],e=sub(b,a),l=len(e);if(l<1e-6)continue;let mx=0;for(const q of Hh)mx=Math.max(mx,Math.abs(cross(e,sub(q,a)))/l);minW=Math.min(minW,mx);
  const p=Hh[(i+Hh.length-1)%Hh.length];if(L.some(v=>Math.abs(v[0]-a[0])<.02&&Math.abs(v[1]-a[1])<.02))continue;const u=sub(p,a),c=dot(u,e)/((len(u)||1)*l);minAng=Math.min(minAng,Math.acos(Math.max(-1,Math.min(1,c)))*180/Math.PI)}
 return{A,bb,w,h,rect:Math.abs(A-w*h)<.01,konvex:hA-A<=Math.max(.02,.005*A),minW,minAng}}
// Raster aus allen Koordinaten: Zellen innen (im Raum, nicht in einer Aussparung); bei schrägen Wänden Zelle auf den Raum zugeschnitten
function grid(L,ax,xs0,ys0,sl){const xs=uniq(L.map(q=>q[0]).concat(ax.flatMap(a=>[a.lb[0],a.lb[2]]),xs0||[])),ys=uniq(L.map(q=>q[1]).concat(ax.flatMap(a=>[a.lb[1],a.lb[3]]),ys0||[]));
 const nx=xs.length-1,ny=ys.length-1,IN=[],CP=[];for(let i=0;i<nx;i++){IN.push([]);CP.push([]);for(let j=0;j<ny;j++){const r=[xs[i],ys[j],xs[i+1],ys[j+1]],c=[(r[0]+r[2])/2,(r[1]+r[3])/2];
  const inAx=ax.some(a=>c[0]>a.lb[0]&&c[0]<a.lb[2]&&c[1]>a.lb[1]&&c[1]<a.lb[3]);let P=null;
  if(!inAx){if(sl){const q=clipR(L,r);if(q.length>2&&Math.abs(area(q))>2e-4)P=q}else if(C.inPoly(c,L))P=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]}
  IN[i].push(!!P);CP[i].push(P)}}
 return{xs,ys,nx,ny,IN,CP,sl}}
// Feld so oft teilen (gleich gross), bis Fläche, Seite und Seitenverhältnis stimmen; Streifen unter 0.60 m ohne Seitenverhältnis
function divide(w,h,g){if(!g)return[1,1];let best=null;for(let n=1;n<=30;n++)for(let m=1;m<=30;m++){const a=w/n,b=h/m,mx=Math.max(a,b),mn=Math.min(a,b);
  if(mx>g.L+1e-6||a*b>g.A+1e-6||(mn>=.6&&mx/mn>g.R+1e-6))continue;const sc=n*m*1000+Math.abs(mx/mn-1);if(!best||sc<best[2])best=[n,m,sc]}return best?[best[0],best[1]]:[1,1]}
// Zerlegung in Rechtecke aus Rasterzellen: 'area' grösstmögliche zuerst, 'x'/'y' zuerst in dieser Richtung so weit wie möglich
function decomp(G,md){const U=G.IN.map(c=>c.map(()=>false)),rects=[],free=(i,j)=>G.IN[i][j]&&!U[i][j];
 for(let guard=0;guard<400;guard++){let best=null;
  if(md==='area'){for(let i0=0;i0<G.nx;i0++)for(let j0=0;j0<G.ny;j0++){if(!free(i0,j0))continue;let jMax=G.ny-1;
    for(let i1=i0;i1<G.nx;i1++){if(!free(i1,j0))break;let j1=j0;while(j1+1<=jMax&&free(i1,j1+1))j1++;jMax=Math.min(jMax,j1);
     const A=(G.xs[i1+1]-G.xs[i0])*(G.ys[jMax+1]-G.ys[j0]);if(!best||A>best.A+1e-9)best={A,i0,i1,j0,j1:jMax}}}}
  else{let s=null;for(let j=0;j<G.ny&&!s;j++)for(let i=0;i<G.nx&&!s;i++)if(free(i,j))s=[i,j];if(!s)break;let [i0,j0]=s,i1=i0,j1=j0;
   const colOk=(i,a,b)=>{for(let j=a;j<=b;j++)if(!free(i,j))return false;return true},rowOk=(j,a,b)=>{for(let i=a;i<=b;i++)if(!free(i,j))return false;return true};
   if(md==='x'){while(i1+1<G.nx&&free(i1+1,j0))i1++;while(j1+1<G.ny&&rowOk(j1+1,i0,i1))j1++}else{while(j1+1<G.ny&&free(i0,j1+1))j1++;while(i1+1<G.nx&&colOk(i1+1,j0,j1))i1++}
   best={i0,i1,j0,j1}}
  if(!best)break;for(let i=best.i0;i<=best.i1;i++)for(let j=best.j0;j<=best.j1;j++)U[i][j]=true;rects.push([G.xs[best.i0],G.ys[best.j0],G.xs[best.i1+1],G.ys[best.j1+1],best])}
 return rects}
// Strafpunkte eines Felds (0 = in Ordnung)
function penOf(m,g){let p=0;if(g){const mx=Math.max(m.w,m.h),mn=Math.min(m.w,m.h);p+=Math.max(0,m.A-g.A-.005)*4+Math.max(0,mx-g.L-.005)*8+(mn>=.6?Math.max(0,mx/mn-g.R-.005)*8:0)}
 if(m.minW<.495)p+=4+(.5-m.minW)*20;if(m.minAng<44.5)p+=2+(45-m.minAng)/5;if(!m.konvex)p+=5;return p}
function evalDiv(L,X,Y,g){let pen=0;for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++){const P=clipR(L,[X[i],Y[j],X[i+1],Y[j+1]]),A=Math.abs(area(P));if(A<1e-3)continue;pen+=penOf(fMet([P],A,L),g)}return pen}
// Rechteck mit schrägem Rand teilen: möglichst wenige Felder, Fugen verschieben, bis Grenzen und Zwickelregel stimmen
function splitRect(L,r,g){const [x0,y0,x1,y1]=r,w=x1-x0,h=y1-y0,cand=[];
 if(!g)cand.push([1,1]);else for(let n=1;n<=14;n++)for(let m=1;m<=14;m++){const a=w/n,b=h/m;if(Math.max(a,b)>g.L+1e-6||a*b>g.A*1.6)continue;cand.push([n,m,n*m+Math.abs(Math.max(a,b)/Math.min(a,b)-1)*.01])}
 cand.sort((p,q)=>p[2]-q[2]);if(!cand.length)cand.push(divide(w,h,g));let best=null;
 for(const [n,m] of cand.slice(0,10)){const X=[...Array(n+1)].map((_,i)=>x0+w*i/n),Y=[...Array(m+1)].map((_,j)=>y0+h*j/m);let pen=evalDiv(L,X,Y,g);
  if(pen>1e-9){const D=[.05,-.05,.1,-.1,.2,-.2,.3,-.3,.45,-.45,.6,-.6];
   for(let pass=0;pass<3&&pen>1e-9;pass++){let imp=false;for(const ar of [X,Y])for(let k=1;k<ar.length-1;k++){const v0=ar[k];let bv=v0;
     for(const d of D){const v=Math.round((v0+d)/.05)*.05;if(v<ar[k-1]+.3||v>ar[k+1]-.3)continue;ar[k]=v;const p=evalDiv(L,X,Y,g);if(p<pen-1e-9){pen=p;bv=v}}ar[k]=bv;if(bv!==v0)imp=true}if(!imp)break}}
  if(!best||pen<best.pen-1e-9)best={X:X.slice(),Y:Y.slice(),pen};if(pen<1e-9)break}
 const F=[];for(let i=0;i<best.X.length-1;i++)for(let j=0;j<best.Y.length-1;j++)F.push([best.X[i],best.Y[j],best.X[i+1],best.Y[j+1]]);return F}
// Fugen = Grenzen zwischen Feldrechtecken
function cutsOf(F){const r3=v=>Math.round(v*1000)/1000,xs=uniq(F.flatMap(r=>[r[0],r[2]])),ys=uniq(F.flatMap(r=>[r[1],r[3]])),own=(i,j)=>{const c=[(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2];return F.findIndex(r=>c[0]>r[0]&&c[0]<r[2]&&c[1]>r[1]&&c[1]<r[3])};
 const O=[];for(let i=0;i<xs.length-1;i++){O.push([]);for(let j=0;j<ys.length-1;j++)O[i].push(own(i,j))}const cuts=[];
 for(let k=1;k<xs.length-1;k++){let s=null;for(let j=0;j<ys.length-1;j++){const a=O[k-1][j],b=O[k][j],on=a>=0&&b>=0&&a!==b;if(on&&!s)s={a:'x',c:r3(xs[k]),s0:r3(ys[j]),s1:r3(ys[j+1])};else if(on)s.s1=r3(ys[j+1]);else if(s){cuts.push(s);s=null}}if(s)cuts.push(s)}
 for(let k=1;k<ys.length-1;k++){let s=null;for(let i=0;i<xs.length-1;i++){const a=O[i][k-1],b=O[i][k],on=a>=0&&b>=0&&a!==b;if(on&&!s)s={a:'y',c:r3(ys[k]),s0:r3(xs[i]),s1:r3(xs[i+1])};else if(on)s.s1=r3(xs[i+1]);else if(s){cuts.push(s);s=null}}if(s)cuts.push(s)}
 return cuts}
// schräge Räume: Fugen auf den Raum zuschneiden
function clipCuts(cuts,L,ax){const r3=v=>Math.round(v*1000)/1000,o=[];for(const c of cuts)for(const [p,q] of lineIv(c.a,c.c,L,ax)){const s0=Math.max(p,c.s0),s1=Math.min(q,c.s1);if(s1-s0>.05)o.push({a:c.a,c:c.c,s0:r3(s0),s1:r3(s1)})}return o}
// Automatisch: Raum an einspringenden Ecken in grösstmögliche Rechtecke zerlegen, dann jedes Rechteck nach den Grenzen teilen.
// Drei Zerlegungen (grösste Rechtecke, Fugen quer / längs durch die Ecken), die mit den kompaktesten gültigen Feldern gewinnt.
function autoCuts(L,ax,g,sl){const G=grid(L,ax,null,null,sl);
 let best=null;for(const md of ['area','x','y']){const F=[];
  for(const r of decomp(G,md)){const b=r[4];let full=true;for(let i=b.i0;i<=b.i1&&full;i++)for(let j=b.j0;j<=b.j1;j++){const P=G.CP[i][j];if(!P||Math.abs(Math.abs(area(P))-(G.xs[i+1]-G.xs[i])*(G.ys[j+1]-G.ys[j]))>1e-4){full=false;break}}
   if(full||!sl){const w=r[2]-r[0],h=r[3]-r[1],[n,m]=divide(w,h,g);for(let i=0;i<n;i++)for(let j=0;j<m;j++)F.push([r[0]+w*i/n,r[1]+h*j/m,r[0]+w*(i+1)/n,r[1]+h*(j+1)/m])}else F.push(...splitRect(L,r.slice(0,4),g))}
  const cuts=sl?clipCuts(cutsOf(F),L,ax):cutsOf(F),FF=fieldsOf(L,ax,cuts,sl);let sc=0;
  for(const f of FF.F){const b=probs(f,g,sl).length;sc+=b*1000+10+(f.w*f.h)/Math.max(f.A,.01)+Math.max(f.w,f.h)/Math.max(Math.min(f.w,f.h),.1)*.5}
  if(!best||sc<best.sc-1e-6)best={sc,cuts}}
 return best.cuts}
// Felder aus Raum, Aussparungen und Fugen (Zellen verbinden, wo keine Fuge dazwischen liegt)
function fieldsOf(L,ax,cuts,sl){const G=grid(L,ax,cuts.flatMap(c=>c.a==='x'?[c.c]:[c.s0,c.s1]),cuts.flatMap(c=>c.a==='y'?[c.c]:[c.s0,c.s1]),sl),{xs,ys,nx,ny,IN,CP}=G;
 const blk=(a,v,s0,s1)=>cuts.some(c=>c.a===a&&Math.abs(c.c-v)<EPS&&c.s0<=s0+EPS&&c.s1>=s1-EPS);
 const touch=(a,b)=>!sl||segIv(a,b,L).reduce((s,t)=>s+(t[1]-t[0]),0)*len(sub(b,a))>.01;
 const P=[],id=(i,j)=>i*ny+j,fd=x=>{while(P[x]!==x)x=P[x]=P[P[x]];return x},un=(a,b)=>{a=fd(a);b=fd(b);if(a!==b)P[a]=b};
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)P[id(i,j)]=id(i,j);
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!IN[i][j])continue;
  if(i+1<nx&&IN[i+1][j]&&!blk('x',xs[i+1],ys[j],ys[j+1])&&touch([xs[i+1],ys[j]],[xs[i+1],ys[j+1]]))un(id(i,j),id(i+1,j));
  if(j+1<ny&&IN[i][j+1]&&!blk('y',ys[j+1],xs[i],xs[i+1])&&touch([xs[i],ys[j+1]],[xs[i+1],ys[j+1]]))un(id(i,j),id(i,j+1))}
 const M=new Map();for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!IN[i][j])continue;const r=fd(id(i,j));if(!M.has(r))M.set(r,[]);M.get(r).push([i,j])}
 const F=[...M.values()].map(cells=>{const polys=cells.map(([i,j])=>CP[i][j]);let A=0,cx=0,cy=0,big=null,bA=-1;
  for(const Q of polys){const a=Math.abs(area(Q)),c=cen(Q);A+=a;cx+=c[0]*a;cy+=c[1]*a;if(a>bA){bA=a;big=c}}
  const m=fMet(polys,A,L),c0=A>0?[cx/A,cy/A]:big,inF=polys.some(Q=>C.inPoly(c0,Q));return{cells,polys,...m,lab:inF?c0:big}});
 F.sort((a,b)=>(b.bb[3]-a.bb[3])||(a.bb[0]-b.bb[0]));return{G,F,cellOf:(i,j)=>F.findIndex(f=>f.cells.some(c=>c[0]===i&&c[1]===j))}}
// Grenzen prüfen: Liste kurzer Texte je Verstoss (schräge Räume zusätzlich: Zwickel)
function probs(f,g,sl){const o=[];if(sl?!f.konvex:!f.rect)o.push(sl?'einspringende Ecke ohne Fuge':'nicht rechteckig (einspringende Ecke)');
 if(sl){if(f.minW<.495)o.push('Zwickel: '+f2(f.minW)+' m breit (min. 0.50 m)');if(f.minAng<44.5)o.push('spitzer Zwickel '+Math.round(f.minAng)+'° (min. 45°)')}
 if(!g)return o;const mx=Math.max(f.w,f.h),mn=Math.min(f.w,f.h);
 if(f.A>g.A+.005)o.push(f1(f.A)+' m² > '+g.A+' m²');if(mx>g.L+.005)o.push('Seite '+f2(mx)+' m > '+g.L+' m');if(mn>=.6&&mx/mn>g.R+.005)o.push('Seitenverhältnis 1:'+(mx/mn).toFixed(2)+' > 1:'+g.R);return o}
const CACHE=new Map();
// mod:pruef7 Feldflächen genau (Christian 21.12.2026 «Zickzack … die Fehler sind ein Witz»): polygon-clipping wie mod/raum5.js.
// Jedes Feld = eine Fläche (Zellen vereinigt und mit dem Raum geschnitten), nie Treppchen. Ist der Raum selbst noch ein
// Zellraster-Umriss (alte Räume, Zickzack an schrägen Wänden), gilt für den Unterlagsboden die genaue Fläche zwischen den Wänden.
let PC=null;const PCU=new URL('./polygon-clipping.min.js',import.meta.url).href/* lokal (claude.ai-Fenster lädt keine fremden Adressen) */;
const pcLaden=(async()=>{try{const t=await (await fetch(PCU)).text();const m={exports:{}};new Function('module','exports',t)(m,m.exports);PC=m.exports&&m.exports.union?m.exports:null}catch(e){PC=null}
 CACHE.clear();EXC.clear();if(PC&&C.viewMode==='fu'){try{C.renderPlan();C.renderProps()}catch(e){}}return PC})();
const ring=P=>{const Q=P.map(q=>[Math.round(q[0]*1e6)/1e6,Math.round(q[1]*1e6)/1e6]);return Q.concat([Q[0]])};
const mpA=mp=>{let t=0;for(const pg of mp){t+=Math.abs(area(pg[0].slice(0,-1)));for(const h of pg.slice(1))t-=Math.abs(area(h.slice(0,-1)))}return t};
const EXC=new Map();
function exactPoly(r){if(!PC||!C.raum5||!C.raum5.felder)return r.poly;let fx=null;try{fx=C.raum5.felder(r.lv)}catch(e){}if(!fx||fx.err||!fx.F||!fx.F.length)return r.poly;
 const k=r.lv+'|'+JSON.stringify(r.poly);if(EXC.has(k)&&EXC.get(k).fx===fx){const e=EXC.get(k);return e.p||r.poly}
 let out=r.poly;try{const P=area(r.poly)<0?r.poly.slice().reverse():r.poly,g=[[ring(P)]],A0=Math.abs(area(P)),b=bbox(P);let best=null,bA=0;
  for(const f of fx.F){if(f.bb[0]>b[2]||f.bb[2]<b[0]||f.bb[1]>b[3]||f.bb[3]<b[1])continue;const a=mpA(PC.intersection(g,f.geo));if(a>bA){bA=a;best=f}}
  // gleiche Fläche (≥ 80 % gegenseitig), aber anderer Umriss: die genaue Fläche zwischen den Wänden
  if(best&&bA>=.8*A0&&bA>=.8*best.A&&(A0+best.A-2*bA)>.01)out=best.poly}catch(e){out=r.poly}
 if(EXC.size>200)EXC.clear();EXC.set(k,{fx,p:out===r.poly?null:out});return out}
// Feld als eine Fläche in Weltkoordinaten: [[aussen, löcher…], …] (MultiPolygon), null ohne polygon-clipping
function fieldGeo(f,W,Pw){if(!PC)return null;try{let g=PC.union(...f.polys.map(Q=>[ring(Q.map(W))]));g=PC.intersection(g,[[ring(Pw)]]);return g.length?g:null}catch(e){return null}}
function roomPlan(r,A,HL){const P=area(r.poly)<0?r.poly.slice().reverse():r.poly,F=frame(P),L=P.map(F.toL).map(q=>q.map(v=>Math.round(v*1000)/1000)),g=limOf(r);
 const rect=L.every((q,i)=>{const n=L[(i+1)%L.length];return Math.abs(n[0]-q[0])<.005||Math.abs(n[1]-q[1])<.005}),sl=!rect,box=bbox(L);
 const snap=lb=>{lb=[Math.max(lb[0],box[0]),Math.max(lb[1],box[1]),Math.min(lb[2],box[2]),Math.min(lb[3],box[3])];
  // an die Wand gerückt (bis 15 cm): Aussparung bis an die Wand, sonst entsteht ein schmaler Streifen
  if(lb[0]-box[0]<.15)lb[0]=box[0];if(lb[1]-box[1]<.15)lb[1]=box[1];if(box[2]-lb[2]<.15)lb[2]=box[2];if(box[3]-lb[3]<.15)lb[3]=box[3];return lb};
 const holes=(HL||[]).map(h=>{const lp=h.poly.map(F.toL),lb=bbox(lp);return{...h,lp,lb,big:Math.max(lb[2]-lb[0],lb[3]-lb[1])>1.2}});
 const ax=A.filter(a=>!a.dl).map(a=>({...a,lb:snap(bbox(a.box.map(F.toL)))})).concat(holes.filter(h=>h.big).map(h=>({id:h.id,art:'loch',lb:snap(h.lb.slice())}))).filter(a=>a.lb[2]-a.lb[0]>.1&&a.lb[3]-a.lb[1]>.1);
 const wt=A.filter(a=>a.dl);
 const sig=JSON.stringify([L.map(q=>q.map(v=>Math.round(v*100))),ax.map(a=>a.lb.map(v=>Math.round(v*100)))]),ov=S().rooms[r.id],man=!!(ov&&ov.sig===sig&&Array.isArray(ov.cuts));
 const key=r.id+'|'+sig+'|'+JSON.stringify(g)+'|'+(man?JSON.stringify(ov.cuts):'')+'|'+JSON.stringify(holes.map(h=>[h.id,h.lb.map(v=>Math.round(v*100))]))+'|'+wt.map(a=>a.id);
 if(CACHE.has(key))return{...CACHE.get(key),r};
 const cuts=man?ov.cuts.map(c=>({...c})):autoCuts(L,ax,g,sl),FF=fieldsOf(L,ax,cuts,sl);
 // kleine Stützen/Kamine: Fläche vom Feld abziehen, Teilung bleibt
 for(const h of holes){if(h.big)continue;const c=F.toL(h.c),f=FF.F.find(f=>f.polys.some(Q=>C.inPoly(c,Q)));if(f)f.A=Math.max(0,f.A-Math.abs(area(h.lp)))}
 FF.F.forEach(f=>f.bad=probs(f,g,sl));
 FF.F.forEach(f=>{f.geo=fieldGeo(f,F.toW,P)});// mod:pruef7 Feld = eine genaue Fläche
 const out={F,L,rect,sl,ax,cuts,FF,g,sig,man,holes,wt};if(CACHE.size>300)CACHE.clear();CACHE.set(key,out);return{...out,r}}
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
// mod:pruef7 Meldungen je Raum zusammengefasst, in Alltagssprache: was ist das Problem, was tun
function ursachen(f,g){const o=[],mx=Math.max(f.w,f.h),mn=Math.min(f.w,f.h);
 if(f.bad.some(b=>/einspringende Ecke|nicht rechteckig/.test(b)))o.push('Ecke ohne Fuge (bei einer einspringenden Ecke braucht es eine Fuge)');
 if(f.bad.some(b=>/^Zwickel/.test(b)))o.push('schmale Spitze unter 50 cm');
 if(f.bad.some(b=>/spitzer Zwickel/.test(b)))o.push('Ecke spitzer als 45°');
 if(g&&f.A>g.A+.005)o.push('Feld grösser als '+g.A+' m²');if(g&&mx>g.L+.005)o.push('Feldseite länger als '+g.L+' m');if(g&&mn>=.6&&mx/mn>g.R+.005)o.push('Feld zu lang und schmal (mehr als 1:'+g.R+')');
 return o}
function roomWarn(lv,R){const l=C.M.levels.find(q=>q.id===lv),out=[];
 for(const x of R){if(x.ohne)continue;const fs=x.FF.F.filter(f=>f.bad.length),zz=!!x.r._r;if(!fs.length&&!zz)continue;const U=[];for(const f of fs)for(const u of ursachen(f,x.g))if(!U.includes(u))U.push(u);
  const n=fs.length,nr=fs.map(f=>'F'+f.nr).join(', '),rn=x.r.name||'Raum';
  // Raum noch als Treppchen-Umriss (altes Zellraster): Fugenplan rechnet mit der Fläche zwischen den Wänden, «Beheben» passt den Raum an
  const t='Fugenplan '+(l?l.name:lv)+', '+rn+': '+(zz?'Raumfläche folgt nicht genau den Wänden (Treppchen) – der Fugenplan rechnet mit der Fläche zwischen den Wänden. ':'')+
   (n?(n===1?'Feld '+nr+' reisst':n+' Felder ('+nr+') reissen')+' leicht – '+(U.join(', ')||'Feldform')+'. ':'')+
   (zz?'«Beheben» passt den Raum an die Wände an.':x.man?'«Beheben» teilt den Raum wieder automatisch ein.':'Fuge im Fugenplan ziehen oder mit Rechtsklick eine Fuge hinzufügen.');
  out.push({x,fs,t,man:x.man,zz})}
 return out}
function levelPlan(lv){if(!C.infC.size)C.joints();const A=ausspOf(lv),HL=lochOf(lv),rooms=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2&&!r.ab&&r.ph!=='ab');
 const R=rooms.map(r=>{const p=hatUB(r)?exactPoly(r):r.poly;return p===r.poly?r:{...r,poly:p,_r:r}}/* mod:pruef7 */).map(r=>hatUB(r)?roomPlan(r,A.filter(a=>C.inPoly(a.c,r.poly)),HL.filter(h=>C.inPoly(h.c,r.poly))):{r,ohne:true});
 R.sort((a,b)=>{const ca=bbox(a.r.poly),cb=bbox(b.r.poly);return(cb[3]-ca[3])||(ca[0]-cb[0])});
 let n=0;R.forEach(x=>{if(!x.ohne)x.FF.F.forEach(f=>f.nr=++n)});const D=doorJ(lv,R),off=.02;
 const rand=R.filter(x=>!x.ohne).flatMap(x=>randOf(x,D,off)),jamb=D.flatMap(d=>{const t=d.op.t,h=d.op.w/2-off,n2=d.I.d.length-1;return[[C.pt(d.I,t-h,d.I.d[0]),C.pt(d.I,t-h,d.I.d[n2])],[C.pt(d.I,t+h,d.I.d[0]),C.pt(d.I,t+h,d.I.d[n2])]]});
 const cutL=R.filter(x=>!x.ohne).reduce((s,x)=>s+x.cuts.reduce((a,c)=>a+Math.abs(c.s1-c.s0),0),0),doorL=D.reduce((s,d)=>s+d.L,0);
 const axL=R.filter(x=>!x.ohne).reduce((s,x)=>s+x.ax.reduce((a,q)=>a+(q.art==='loch'?0:2*((q.lb[2]-q.lb[0])+(q.lb[3]-q.lb[1]))),0),0);
 // Stützen, Kamine, Schächte: Randstreifen ringsum (aussen, nur soweit im Raum)
 const loch=R.filter(x=>!x.ohne).flatMap(x=>x.holes.flatMap(h=>{const Q=offPoly(h.poly,-off),o=[];for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];for(const [t0,t1] of segIv(a,b,x.r.poly))o.push([add(a,mul(sub(b,a),t0)),add(a,mul(sub(b,a),t1)),h.id])}return o}));
 const randL=rand.reduce((s,q)=>s+len(sub(q[1],q[0])),0)+jamb.reduce((s,q)=>s+len(sub(q[1],q[0])),0)+axL+loch.reduce((s,q)=>s+len(sub(q[1],q[0])),0);
 const warn=[];R.forEach(x=>{if(x.ohne)return;x.FF.F.forEach(f=>{if(f.bad.length)warn.push({x,f,t:'Feld '+f.nr+' ('+(x.r.name||'Raum')+'): '+f.bad.join(', ')})})});
 const rw=roomWarn(lv,R);// mod:pruef7 eine Meldung je Raum
 return{lv,R,D,rand,jamb,loch,fugL:cutL+doorL,randL,warn,rw,nF:n,nA:R.reduce((s,x)=>s+(x.ax?x.ax.filter(a=>a.art!=='loch').length:0),0),nL:R.reduce((s,x)=>s+(x.holes?x.holes.length:0),0),nW:R.reduce((s,x)=>s+(x.wt?x.wt.length:0),0)}}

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
  for(const f of x.FF.F){const bad=f.bad.length>0;if(f.geo){/* mod:pruef7 eine genaue Fläche je Feld */const d=f.geo.map(pg=>pg.map(R=>'M'+R.slice(0,-1).map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z').join('')).join('');o+=`<path d="${d}" fill-rule="evenodd" fill="${bad?'#ffd9d9':'#fbf3df'}" fill-opacity="${bad?.85:.55}" stroke="none" pointer-events="none" data-fufl="${f.nr}"${bad?' data-fubad="'+f.nr+'"':''}/>`;continue}for(const Q of f.polys)o+=`<polygon points="${PLs(Q.map(W))}" fill="${bad?'#ffd9d9':'#fbf3df'}" fill-opacity="${bad?.85:.55}" stroke="none" pointer-events="none"${bad?' data-fubad="'+f.nr+'"':''}/>`}
  for(const a of x.ax){if(a.art==='loch')continue;const R4=[[a.lb[0],a.lb[1]],[a.lb[2],a.lb[1]],[a.lb[2],a.lb[3]],[a.lb[0],a.lb[3]]].map(W);
   o+=`<polygon points="${PLs(R4)}" fill="#fff" stroke="none" pointer-events="none"/><polygon points="${PLs(R4)}" fill="url(#${hid})" stroke="#111" stroke-width="${C.lw(.35)}" pointer-events="none" data-fuauss="${a.art}"/>`;
   const ro=[[a.lb[0]-.02,a.lb[1]-.02],[a.lb[2]+.02,a.lb[1]-.02],[a.lb[2]+.02,a.lb[3]+.02],[a.lb[0]-.02,a.lb[3]+.02]].map(W);o+=`<polygon points="${PLs(ro)}" fill="none" stroke="${BLUE}" stroke-width="${sw}" pointer-events="none"/>`;
   // Beschriftung nur, soweit sie in die Aussparung passt (auf dem Blatt 1:50 immer ganz; am Bildschirm je nach Zoom kürzer)
   const c=C.W2S(W([(a.lb[0]+a.lb[2])/2,(a.lb[1]+a.lb[3])/2])),h=fs(1.4),bw=(a.lb[2]-a.lb[0])*ppm(),bh=(a.lb[3]-a.lb[1])*ppm(),T0=AUSN[a.art],fit=t=>t.length*.56*h<=bw*1.05;
   const T=T0.every(fit)&&bh>=h*3.6?T0:fit(T0[0])&&bh>=h*1.3?[T0[0]]:[];T.forEach((t,k)=>{o+=txt([c[0],c[1]+(k-(T.length-1)/2)*h*1.15+h*.35],t,1.4,`text-anchor="middle"${k<2?' font-weight="700"':''} pointer-events="none" data-fuausst="1" ${HALO}`)})}
  // Stützen, Kamine, Schächte: ausgespart, nur Randstreifen (keine Schraffur)
  for(const h of x.holes)o+=`<polygon points="${PLs(h.poly)}" fill="#fff" stroke="#111" stroke-width="${C.lw(.25)}" pointer-events="none" data-fuloch="${h.id}"/>`;
  // Wanne auf Wannenträger: UB läuft durch
  for(const a of x.wt){const b=bbox(a.box.map(x.F.toL)),R4=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(W);
   o+=`<polygon points="${PLs(R4)}" fill="none" stroke="#111" stroke-width="${C.lw(.25)}" stroke-dasharray="${Math.max(3,C.T(1.5)).toFixed(1)} ${Math.max(2,C.T(.8)).toFixed(1)}" pointer-events="none" data-fuwt="${a.id}"/>`;
   const c=C.W2S(W([(b[0]+b[2])/2,(b[1]+b[3])/2])),h=fs(1.4),bw=(b[2]-b[0])*ppm(),T0=['Wanne auf Wannenträger,','UB durchlaufend'],fit=t=>t.length*.56*h<=bw*1.05,T=T0.every(fit)?T0:[T0[0]+' '+T0[1]];
   T.forEach((t,k)=>{o+=txt([c[0],c[1]+(k-(T.length-1)/2)*h*1.15+h*.35],t,1.4,`text-anchor="middle" fill="#333" pointer-events="none" data-fuwtt="1" ${HALO}`)})}
  x.cuts.forEach((c,i)=>{const a=W(c.a==='x'?[c.c,c.s0]:[c.s0,c.c]),b=W(c.a==='x'?[c.c,c.s1]:[c.s1,c.c]);
   o+=ln(a,b,FS+' data-fucutv="1"')+ln(a,b,`stroke="transparent" stroke-width="12" data-fucut="${x.r.id}:${i}" style="cursor:${c.a==='x'?'ew-resize':'ns-resize'}"`)});
  for(const f of x.FF.F){const q=C.W2S(W(f.lab)),bad=f.bad.length>0,h=fs(1.7),wpx=f.w*ppm(),hpx=f.h*ppm(),t1='F'+f.nr+' '+f1(f.A)+' m²',fit=t=>t.length*.56*h<=wpx*.95;
   const lines=fit(t1)?[t1]:fit(f1(f.A)+' m²')&&hpx>h*2.6?['F'+f.nr,f1(f.A)+' m²']:['F'+f.nr],st=`text-anchor="middle" fill="${bad?RED:'#111'}" font-weight="${bad?700:400}" pointer-events="none" ${HALO}`;
   lines.forEach((t,k)=>{o+=txt([q[0],q[1]-fs(2.6)+k*h*1.15],t,1.7,st+(k?'':` data-fufeld="${f.nr}"`))});
   if(bad)o+=txt([q[0],q[1]-fs(.6)+(lines.length-1)*h*1.15],f.bad[0],1.6,`text-anchor="middle" fill="${RED}" pointer-events="none" ${HALO}`)}}
 for(const s of P.rand)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none" data-furand="1"`);
 for(const s of P.jamb)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none"`);
 for(const s of P.loch)o+=ln(s[0],s[1],`stroke="${BLUE}" stroke-width="${sw}" pointer-events="none" data-furandloch="${s[2]}"`);
 for(const d of P.D)o+=ln(d.a,d.b,FS+` data-fudoor="${d.op.id}"`);
 o+=legend(P,e,FUR&&FUR.vp);return`<g data-fu="${lv}">${o}</g>`}
function legend(P,e,vp){const s=S(),g=GR[s.ub][s.bh?1:0],FS=fugSt(),sw=C.lw(.18);
 // Bildschirm: fest unten rechts (u = 3.9 px je Papier-mm); auf dem Planblatt im Massstab der Ansicht unter dem Grundriss rechts
 const rows=[['f','Bewegungsfuge, ganze UB-Stärke ('+f1(P.fugL)+' m)'],['r','Randdämmstreifen min. 8 mm ('+f1(P.randL)+' m)'],['a','Aussparung im UB, ringsum Randstreifen']].concat(P.nL?[['l','Stütze, Schacht, Kamin: ringsum Randstreifen']]:[],P.nW?[['w','Wanne auf Wannenträger, UB durchlaufend']]:[],[['n','Feld-Nr. und Feldgrösse']]);
 const W=90,rh=4.4,pad=2.5,H=8+rh*(rows.length+2.6),u=vp?C.T(1):3.9,B=C.W2S([e[2],e[1]]),x0=vp?B[0]-W*u:C.svg.clientWidth-W*u-14,y0=vp?B[1]+12*u:C.svg.clientHeight-H*u-62;
 const M=v=>(v*u).toFixed(1),X=mm=>(x0+mm*u).toFixed(1),Y=mm=>(y0+mm*u).toFixed(1),T=(x,y,t,h,o='')=>`<text x="${X(x)}" y="${Y(y)}" font-size="${M(h)}" font-family="${C.FONT}" ${o}>${esc(t)}</text>`;
 let o=`<g data-fulegende="1" pointer-events="none"><rect x="${X(0)}" y="${Y(0)}" width="${M(W)}" height="${M(H)}" fill="#fff" stroke="#111" stroke-width="${vp?C.lw(.25):1}"/>`+T(pad,5.5,'Fugenplan Unterlagsboden',2.8,'font-weight="700"');
 rows.forEach(([k,t],i)=>{const y=7.5+rh*(i+1),xe=pad+12;
  if(k==='f')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" ${FS}/>`;
  if(k==='r')o+=`<line x1="${X(pad)}" y1="${Y(y-1)}" x2="${X(xe)}" y2="${Y(y-1)}" stroke="${BLUE}" stroke-width="${vp?sw:1}"/>`;
  if(k==='a')o+=`<rect x="${X(pad)}" y="${Y(y-3)}" width="${M(12)}" height="${M(3.2)}" fill="url(#fuHatch)" stroke="#111" stroke-width="${vp?C.lw(.35):1}"/>`;
  if(k==='n')o+=T(pad+6,y-.3,'F3 12.4 m²',1.9,'text-anchor="middle"');
  if(k==='l')o+=`<rect x="${X(pad+4)}" y="${Y(y-3.2)}" width="${M(3.6)}" height="${M(3.6)}" fill="#fff" stroke="#111" stroke-width="${vp?C.lw(.25):1}"/><rect x="${X(pad+3.5)}" y="${Y(y-3.7)}" width="${M(4.6)}" height="${M(4.6)}" fill="none" stroke="${BLUE}" stroke-width="${vp?sw:1}"/>`;
  if(k==='w')o+=`<rect x="${X(pad)}" y="${Y(y-3)}" width="${M(12)}" height="${M(3.2)}" fill="none" stroke="#111" stroke-dasharray="${M(1.5)} ${M(.8)}" stroke-width="${vp?C.lw(.25):1}"/>`;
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
// schräge Wände: Fugenenden an der Wand folgen der Wand, Enden an einer anderen Fuge (T) bleiben
function refit(x,cuts,i){const c=cuts[i],m=(c.s0+c.s1)/2,iv=lineIv(c.a,c.c,x.L,x.ax);if(!iv.length)return;let I=iv.find(q=>m>=q[0]-EPS&&m<=q[1]+EPS)||iv.reduce((b,q)=>Math.abs((q[0]+q[1])/2-m)<Math.abs((b[0]+b[1])/2-m)?q:b);
 const T=e=>cuts.some((d,k)=>k!==i&&d.a!==c.a&&Math.abs(d.c-e)<EPS&&d.s0-EPS<=c.c&&d.s1+EPS>=c.c&&e>I[0]+EPS&&e<I[1]-EPS);if(!T(c.s0))c.s0=I[0];if(!T(c.s1))c.s1=I[1]}
function moveCut(cuts,i,v,x){const c=cuts[i],old=c.c;cuts.forEach((d,k)=>{if(k===i||d.a===c.a)return;if(d.c<c.s0-EPS||d.c>c.s1+EPS)return;if(Math.abs(d.s0-old)<EPS)d.s0=v;else if(Math.abs(d.s1-old)<EPS)d.s1=v;if(d.s0>d.s1){const t=d.s0;d.s0=d.s1;d.s1=t}});c.c=v;if(x&&x.sl)refit(x,cuts,i)}
H.down.unshift((e,p)=>{if(C.viewMode!=='fu')return false;closeMenu();
 const t=e.target.closest&&e.target.closest('[data-fucut]');if(e.button===2){RC={x:e.clientX,y:e.clientY,p,cut:t?t.dataset.fucut:null};return true}
 if(e.button===0&&t){const [rid,i]=t.dataset.fucut.split(':'),x=planFor(CUR).R.find(q=>q.r.id===rid);if(!x)return true;DR={x,i:+i,cuts:x.cuts.map(c=>({...c})),moved:false,x0:e.clientX,y0:e.clientY};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.unshift((e,p)=>{if(C.viewMode!=='fu')return false;
 if(DR){if(!DR.moved&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<3)return true;const x=DR.x,c=DR.cuts[DR.i],q=x.F.toL(p),box=bbox(x.L);let v=Math.round((c.a==='x'?q[0]:q[1])/.05)*.05;
  const lo=(c.a==='x'?box[0]:box[1])+.2,hi=(c.a==='x'?box[2]:box[3])-.2;v=Math.max(lo,Math.min(hi,v));if(Math.abs(v-c.c)<1e-6)return true;moveCut(DR.cuts,DR.i,v,x);DR.moved=true;setOv(x,DR.cuts);C.renderPlan();
  C.say('Fuge '+f2(v-(c.a==='x'?box[0]:box[1]))+' m ab Raumkante · '+f2((c.a==='x'?box[2]:box[3])-v)+' m bis zur Gegenseite');return true}
 if(PAN){C.pv.cx=PAN.cx-(e.clientX-PAN.x)/C.pv.s;C.pv.cy=PAN.cy+(e.clientY-PAN.y)/C.pv.s;C.renderPlan();return true}return false});
H.up.unshift((e,p)=>{if(C.viewMode!=='fu')return false;
 if(e.button===2&&RC){const r=RC;RC=null;if(Math.hypot(e.clientX-r.x,e.clientY-r.y)<6)openMenu(r,e.clientX,e.clientY);return true}
 if(DR){const d=DR;DR=null;if(d.moved){setOv(d.x,d.cuts);C.commit();C.say('Fuge verschoben – bleibt so, solange der Raum gleich bleibt. Ctrl+Z holt zurück.')}return true}
 if(PAN){PAN=null;return true}return false});
// Fuge hinzufügen: durch das Feld unter dem Mauszeiger, von Feldrand zu Feldrand
function addCut(x,p,a){const q=x.F.toL(p),v=Math.round((a==='x'?q[0]:q[1])/.05)*.05,at=a==='x'?q[1]:q[0];
 if(!C.inPoly(q,x.L))return C.say('Hier ist kein Feld.');if(x.ax.some(z=>q[0]>z.lb[0]&&q[0]<z.lb[2]&&q[1]>z.lb[1]&&q[1]<z.lb[3]))return C.say('Hier ist kein Feld (Aussparung).');
 const I=lineIv(a,v,x.L,x.ax).find(r=>at>=r[0]-EPS&&at<=r[1]+EPS);if(!I)return C.say('Fuge hier nicht möglich.');let [s0,s1]=I;
 for(const d of x.cuts){if(d.a===a){if(Math.abs(d.c-v)<EPS&&d.s0<at+EPS&&d.s1>at-EPS)return C.say('Hier liegt schon eine Fuge.');continue}if(d.s0-EPS>v||d.s1+EPS<v)continue;if(d.c<at&&d.c>s0)s0=d.c;if(d.c>at&&d.c<s1)s1=d.c}
 if(s1-s0<.1)return C.say('Fuge hier nicht möglich.');const cuts=x.cuts.map(c=>({...c}));cuts.push({a,c:v,s0,s1});setOv(x,cuts);C.commit();C.say('Fuge hinzugefügt. Ziehen verschiebt sie.')}
function openMenu(r,cx,cy){const P=planFor(CUR),x=roomAt(P,r.p),s=S(),it=[];
 const wa=ausspOf(CUR).find(a=>a.art!=='dusche'&&C.inPoly(r.p,a.box));
 if(wa)it.push({t:wa.dl?'Wanne: Aussparung im UB':'UB unter Wanne durchlaufend (Wannenträger)',f:()=>{if(wa.dl)delete s.wt[wa.id];else s.wt[wa.id]=true;C.commit();C.say(wa.dl?'Wanne: Aussparung im Unterlagsboden.':'Wanne auf Wannenträger – Unterlagsboden läuft durch.')}});
 if(r.cut){const [rid,i]=r.cut.split(':'),xr=P.R.find(q=>q.r.id===rid);if(xr)it.push({t:'Fuge löschen',f:()=>{const c=xr.cuts.filter((_,k)=>k!==+i);setOv(xr,c);C.commit();C.say('Fuge gelöscht. Ctrl+Z holt zurück.')}})}
 if(x&&!x.ohne)it.push({t:'Fuge hinzufügen ↕',f:()=>addCut(x,r.p,'x')},{t:'Fuge hinzufügen ↔',f:()=>addCut(x,r.p,'y')});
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
  row('Felder',String(P.nF))+row('Bewegungsfugen',f1(P.fugL)+' m')+row('Randdämmstreifen',f1(P.randL)+' m')+row('Aussparungen',String(P.nA))+(P.nL?row('Stützen, Schächte, Kamine',String(P.nL)):'')+(P.nW?row('Wannen auf Wannenträger',String(P.nW)):'')+`</table>`+
  (P.rw.length?`<p class="sub" style="color:${RED};margin-top:8px"><b>Zu prüfen</b></p>`+P.rw.map(w=>`<p class="sub" style="color:${RED}" data-furw="${esc(w.x.r.id)}">${esc(w.t.replace(/^Fugenplan [^,]*, /,''))}</p>`).join('')+`<div class="btns"><button class="ib go" data-fua="auto">Beheben (neu einteilen)</button></div>`:`<p class="sub" style="color:#1d7a2c;margin-top:8px">Alle Felder innerhalb der Grenzen (SIA 251).</p>`)+
  `<p class="sub" style="margin-top:8px">Fuge ziehen verschiebt sie. Rechtsklick: Fuge löschen/hinzufügen, Wanne Aussparung/durchlaufend, Unterlagsboden, Bodenheizung, Raum ohne Bodenheizung.</p></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-fua]');if(!b||C.viewMode!=='fu')return;if(b.dataset.fua==='auto'){const P=planFor(CUR);if(P.rw.some(w=>w.zz)&&C.raum5)C.raum5.anpassen(CUR);P.rw.forEach(w=>delete S().rooms[w.x.r.id]);/* mod:pruef7 */C.commit();C.renderProps();C.say('Betroffene Räume automatisch neu eingeteilt.')}});
// mod:pruef7 Fugenplan-Meldungen nur, solange der Fugenplan offen ist (Christian 21.12.2026: «Dutzende Warnungen … bringen gar nichts»), eine je Raum
const FUQ='SIA 251:2008 Schwimmende Estriche (Fugenplan)';
H.checks.push(()=>{const out=[];try{if(!C.M.fugen)return out;for(const l of C.M.levels){const P=levelPlan(l.id);for(const w of P.rw)out.push(['w',w.t,w.x.r.id,FUQ,l.id])}}catch(e){}return out});
// gezeigt wird erst beim Zusammenstellen der Liste: nur der offene Fugenplan (die Prüfung im Hintergrund kann vor dem Umschalten gerechnet haben)
(H.chkFilter=H.chkFilter||[]).push(L=>L.filter(c=>c[3]!==FUQ||((C.viewMode==='fu'||(FUR&&!FUR.vp))&&c[4]===CUR)));// FUR: während der Fugenplan zeichnet, steht viewMode kurz auf 'plan'
// Prüfliste neu rechnen, wenn der Fugenplan auf- oder zugeht (die Prüfung im Hintergrund rechnet sonst nur bei Modelländerungen)
{let VM0=null;const vmCheck=()=>{if(FUR)return;const k=C.viewMode==='fu'?'fu:'+CUR:'';if(k===VM0)return;VM0=k;if(k)S();setTimeout(()=>{try{C.checks();for(const f of H.chkDone||[])f()}catch(e){}},0)};
 H.refresh.push(vmCheck);H.planPost.push(vmCheck);H.pb.push(()=>{setTimeout(vmCheck,0);return''})}// Ansicht wechseln ruft kein refresh, aber immer pbUI
// «Beheben»: Raum wieder automatisch einteilen (Prüfliste und Marke)
if(C.hgFix)C.hgFix.push([/^Fugenplan .*«Beheben» passt den Raum an die Wände an/,'Raum an die Wände anpassen',c=>{const r=C.M.rooms.find(q=>q.id===c[2]);if(!r||!C.raum5)return null;const s=C.raum5.anpassen(r.lv);if(!s)return null;delete S().rooms[r.id];return'Raumfläche an die Wände angepasst ('+(r.name||'Raum')+').'}],[/^Fugenplan .*«Beheben» teilt den Raum/,'Raum neu einteilen',c=>{if(!c[2])return null;delete S().rooms[c[2]];const r=C.M.rooms.find(q=>q.id===c[2]);return'Fugenplan: '+((r&&r.name)||'Raum')+' wieder automatisch eingeteilt.'}]);
H.mengenRows=H.mengenRows||[];
H.mengenRows.push(put=>{for(const l of C.M.levels){const P=levelPlan(l.id);if(!P.nF)continue;put('281.0','Unterlagsboden: Bewegungsfugen (Laufmeter)',l.name+' · Fugenplan',Math.round(P.fugL*10)/10,'m',[],l.id);put('281.0','Unterlagsboden: Randdämmstreifen min. 8 mm (Laufmeter)',l.name+' · Fugenplan',Math.round(P.randL*10)/10,'m',[],l.id)}});
C.FU={levelPlan,openFU,S,GR,autoCuts,divide,testRoom:r=>roomPlan(r,[],[]),get cur(){return CUR}};
