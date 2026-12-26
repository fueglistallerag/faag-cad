// mod:frostterrain Frostriegel und Sockel-XPS ab dem echten Terrain (Christian 26.12.2026: «Wenn die Isolation ins Erdreich kommt,
// 60cm über Erdreich XPS. 80cm Frostriegel ist von Terrain gemessen und nicht von EG Kote.»)
// Terrain = Geländemodell (mod:gelaende, fertiges Terrain), sonst Terrain aussen aus Grundlagen (eben).
// Annahme Frostriegel: Unterkante je Wand durchgehend auf dem tiefsten Terrainpunkt entlang ihrer Aussenseite − Frosttiefe
// (nicht abgetreppt: eine Schalungshöhe je Wand, überall mindestens 80 cm Überdeckung). Nie höher als UK Bodenplatte.
// Annahme Sockel: XPS bis 60 cm über dem Terrain direkt an der Wand (im Schnitt: höherer Wert der beiden Seiten 30 cm neben der Dämmung).
const C=window.CAD;
const SOCKEL=.6,DAUS=.3;
const fr=()=>{const s=C.M.s50;return s&&s.fr!=null?+s.fr:.8};
const flat=()=>C.buerotypen&&C.buerotypen.terrainZ?C.buerotypen.terrainZ():0;
// Aussenseite einer Wand: Seite mit der Dämmung (Schichten nach dem Kern, sonst vor dem Kern)
function aussen(w){const I=(C.infC&&C.infC.get(w.id))||(C.info&&C.info(w));if(!I||!I.ly)return null;const n=I.ly.length,k=I.ly.findIndex(l=>l[0]==='daemm');if(k<0)return null;
 const hin=k>I.core,d=hin?I.d[n]:I.d[0],sg=Math.sign(hin?I.d[n]-I.d[0]:I.d[0]-I.d[n])||1;return{I,d,sg,k}}
// Terrain entlang der Aussenseite: [[s, z, länge]] in Modellhöhe, null ohne Geländemodell
function profil(w){const A=aussen(w);if(!A||!C.terrZ)return null;const {I}=A,N=Math.max(2,Math.ceil(I.L/.5)),out=[];
 for(let i=0;i<=N;i++){const s=I.L*i/N,z=C.terrZ(C.pt(I,s,A.d+A.sg*DAUS));if(z==null||!isFinite(z))return null;out.push([s,z,I.L/N*(i===0||i===N?.5:1)])}return out}
// Unterkante Frostriegel einer Wand (Modellhöhe)
function uk(w){const P=profil(w);return(P?Math.min(...P.map(p=>p[1])):flat())-fr()}
// Terrain im Schnitt: u → z (Geländemodell), sonst null
function schnitt(X){const D={E:X.E,items:X.items||[],cuts:X.cuts||[]};for(const f of(C.HOOKS.elevTer||[])){try{const t=f(D);if(t)return t}catch(e){}}return null}
// Unterkante Frostriegel für einen Riegel im Schnitt [u0,u1]: Wand des Geschosses, deren Kern dort geschnitten ist
function ukSchnitt(lvId,r,X){const ivCut=X.ivCut,pt=C.pt;if(ivCut)for(const w of C.M.walls.filter(w=>w.lv===lvId)){const A=aussen(w);if(!A)continue;const I=A.I;
  const ci=ivCut([pt(I,0,I.d[I.core]),pt(I,I.L,I.d[I.core]),pt(I,I.L,I.d[I.core+1]),pt(I,0,I.d[I.core+1])]);if(ci&&ci[0]<r[1]-.02&&ci[1]>r[0]+.02)return uk(w)}
 const T=schnitt(X);if(T){let m=Infinity;for(let u=r[0]-.5;u<=r[1]+.5;u+=.1){const z=T(u);if(z!=null&&isFinite(z))m=Math.min(m,z)}if(isFinite(m))return m-fr()}
 return flat()-fr()}
// Oberkante Sockel-XPS an einer stehenden Dämmschicht im Schnitt
function sockelZ(c,X){const T=X&&X.E&&X.E.cut?schnitt(X):null;if(T){const a=T(c.u0-DAUS),b=T(c.u1+DAUS),v=[a,b].filter(z=>z!=null&&isFinite(z));if(v.length)return Math.max(...v)+SOCKEL}return flat()+SOCKEL}
// Mengen: Fläche der Wanddämmung unter Terrain + 60 cm zwischen z0 und z1 (Achslänge, dem Terrain entlang)
function sockelA(w,z0,z1){const P=profil(w);if(!P){const zs=Math.min(z1,flat()+SOCKEL);const A=aussen(w);return A&&zs>z0?A.I.L*(zs-z0):0}
 let s=0;for(const [,z,l] of P){const zs=Math.min(z1,z+SOCKEL);if(zs>z0)s+=l*(zs-z0)}return s}
C.frostT={SOCKEL,fr,aussen,profil,uk,schnitt,ukSchnitt,sockelZ,sockelA};
// Zuletzt im Schnitt: Dämmung, die erst Frostriegel/Teil ohne Keller ins Erdreich verlängert haben, wird bis Terrain + 60 cm XPS
setTimeout(()=>C.HOOKS.elevPost.push(D=>{if(!D||!D.E||!D.E.cut||!D.cuts)return;const X={E:D.E,items:D.items,cuts:D.cuts},neu=[];
 for(const c of D.cuts){if(c.mat==='daemm'&&c.lb&&c.poly&&c.poly.length===4&&c.art!=='d_xps'&&!c.thin){/* Dämmung unter der Fensterbank (mod:leibung) */const zs=sockelZ(c,X);
   if(c.z0<zs-1e-4&&Math.min(c.poly[2][1],c.poly[3][1])>zs+.02){neu.push({u0:c.u0,u1:c.u1,z0:c.z0,z1:zs,mat:'daemm',art:'d_xps',sockel:1,us:c.us});c.poly[0][1]=c.poly[1][1]=zs;c.z0=zs}continue}
  if(c.mat!=='daemm'||c.poly||c.thin||c.z1-c.z0<.3||c.art==='d_xps'||c.u1-c.u0>.6||c.grund)continue;const zs=sockelZ(c,X);
  if(c.z0>=zs-1e-4)continue;if(c.z1<=zs+1e-4){c.art='d_xps';c.sockel=1;continue}neu.push(Object.assign({},c,{z1:zs,art:'d_xps',sockel:1}));c.z0=zs}
 D.cuts.push(...neu)}),30);
// Mengen: Wände mit Frostriegel [{w, lv, L, b, t, uk, zT}] (b = Riegelbreite, t = Dämmstärke aussen, zT = UK Bodenplatte)
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segD=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
function riegel(){const M=C.M,out=[];if(!M||!M.levels.length||!(fr()>0))return out;const bpd=(M.bp&&+M.bp.d)||.25,faOf=l=>C.faOf?C.faOf(l):(+C.FA||.12);
 const add=(w,lv,zT)=>{const A=aussen(w);if(!A)return;const I=A.I,u=Math.min(zT,uk(w));if(u>zT-.05)return;const core=I.ly[I.core];const t=I.ly.filter(l=>l[0]==='daemm').reduce((s,l)=>s+(+l[1]||0),0);
  out.push({w,lv:lv.id,L:I.L,b:Math.max(core?+core[1]||0:0,.25),t,uk:u,zT})};
 M.levels.forEach((lv,li)=>{const zT=lv.z-faOf(lv)-bpd;
  if(li===0){for(const w of M.walls)if(w.lv===lv.id&&!w.ab)add(w,lv,zT);return}
  const G=C.unterbau&&C.unterbau.grund?C.unterbau.grund(li):[];if(!G.length)return;const lo=M.levels[li-1];
  for(const w of M.walls){if(w.lv!==lv.id||w.ab)continue;const A=aussen(w);if(!A)continue;const I=A.I,dk=Math.abs(I.d[I.ly.length]-I.d[0]),m=C.pt(I,I.L/2,A.d-A.sg*(dk+.4)),ax=C.pt(I,I.L/2,(I.d[I.core]+I.d[I.core+1])/2);
   if(!G.some(P=>inPoly(m,P[0])))continue;// innen liegt der Teil ohne Keller
   if(M.walls.some(v=>v.lv===lo.id&&segD(ax,v.a,v.b)<.3))continue;// steht auf einer Kellerwand
   add(w,lv,zT)}});return out}
C.frostT.riegel=riegel;
