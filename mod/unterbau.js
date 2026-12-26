// mod:unterbau – was unter der Bodenplatte liegt, und Bodenplatte bei Teilunterkellerung.
// Christian 25.12.2026: «Die Isolation unter der Bodenplatte ist gut. Unter der Isolation hat es dann noch eine Kiesschicht von 3 bis 5 cm
// und nachher Magerbeton von 5 cm … die unterste Kante ist nachher auch Aushubsohle.» – «Bei diesem Projekt ein Untergeschoss, das nicht
// über die ganze Fläche geht … dort, wo wir nicht Keller haben, braucht es einen Frostriegel wieder. Und dort muss auch die Isolation
// runterlaufen und … unter der Bodenplatte durchlaufen. Und der Aufbau ist unter der Bodenplatte gleich wie beim restlichen Keller.»
// – Unter jeder Bodenplatte: XPS (Bodenplatte › XPS), Kies (Vorgabe 5 cm, 3–5 cm), Magerbeton 5 cm (gleicher Wert wie Aushub).
//   UK Magerbeton = Aushubsohle, mit Kote im Schnitt.
// – Teil eines Geschosses auf Terrainhöhe ohne Geschoss darunter (EG neben dem Keller): dort Bodenplatte statt Geschossdecke,
//   gleicher Unterbau, Frostriegel am Aussenrand auf 80 cm unter Terrain (Grundlagen › Frostriegel), an der Kellerwand keiner.
//   Dämmung lückenlos: Fassade → aussen am Frostriegel hinunter → unter der Platte durch → an der Kellerwand hinunter.
//   Unter dem Frostriegel selbst keine Dämmung (wie beim EG ohne Keller, mod/schnitt50 frost) – Detail nach Angabe Bauingenieur.
const C=window.CAD,H=C.HOOKS;
const BPD=()=>(C.M.bp&&+C.M.bp.d)||.25;
function par(){const b=C.M.bp||{};let mb=.05;try{const g=C.GEL&&C.GEL.G&&C.GEL.G();if(g&&g.aushub&&g.aushub.mb!=null)mb=+g.aushub.mb}catch(e){}if(b.mb!=null)mb=+b.mb;
 return{xps:b.xps!=null?+b.xps:.12,kies:b.kies!=null?+b.kies:.05,mb}}
C.HATCH.mager=C.HATCH.mager||{g:'#fff',m:'linie',w:45,a:1.2,s:'#777',st:.1};if(C.MATNAME){C.MATNAME.kies=C.MATNAME.kies||'Kies';C.MATNAME.mager='Magerbeton'}
// Geschoss auf Terrain mit Teil ohne Geschoss darunter → Flächen (Polygone mit Löchern)
let GC={k:'',v:null};
// Streifen unter 30 cm Breite sind kein Teil ohne Keller (911, 25.12.2026: Wand darüber wenige cm versetzt, ihre Dämmung liegt ausserhalb
// des Kellers → schmale Bodenplatte mit Kies neben der Kellerwand). Öffnen: Keller um 15 cm wachsen lassen, Rest wieder um 15 cm wachsen
// lassen und auf die echte Differenz beschneiden – grosse Flächen ohne Keller bleiben genau, angehängte Streifen fallen weg.
function ohneStreifen(P,Hs,r){const g=globalThis.polygonClipping,G=g&&(g.union?g:g.default);if(!G||!Hs.length)return r;const d=.15,SH=[[d,0],[-d,0],[0,d],[0,-d],[d,d],[d,-d],[-d,d],[-d,-d]];
 try{const rd=v=>Math.round(v*1000)/1000/* auf mm: polygon-clipping scheitert sonst an fast gleichen Kanten */,cl=R=>{const q=R.map(p=>[rd(p[0]),rd(p[1])]);const a=q[0],b=q[q.length-1];if(a[0]!==b[0]||a[1]!==b[1])q.push(a.slice());return q},tr=(M,dx,dy)=>M.map(F=>F.map(R=>R.map(p=>[rd(p[0]+dx),rd(p[1]+dy)]))),dil=M=>G.union(M,...SH.map(([x,y])=>tr(M,x,y)));
  const A=[[cl(P)]],H=Hs.map(h=>[cl(h)]),base=G.difference(A,...H);if(!base.length)return[];const core=G.difference(A,dil(H));if(!core.length)return[];
  return G.intersection(dil(core),base).map(F=>F.map(R=>R.slice(0,-1)))}catch(e){console.warn("ohneStreifen",e);return r}}
function grund(li){const M=C.M,lv=M.levels[li],lo=M.levels[li-1];if(!lv||!lo||lv.z>.5||lo.z>lv.z-1||!C.huelle||!C.huelle.slabEx)return[];
 const key=C.VER+'|'+li;if(GC.k===key)return GC.v;let v=[];
 try{const a=C.huelle.slabEx(li),b=C.huelle.slabEx(li-1);if(a&&a.bp.length){const Hs=b?b.bp.map(P=>P[0]):[];for(const P of a.bp){const r=Hs.length?C.huelle.minus(P[0],Hs):[[P[0]]];for(const q of ohneStreifen(P[0],Hs,r))if(q[0]&&q[0].length>=3&&Math.abs(C.polyArea(q[0]))>.3)v.push(q)}}}catch(e){v=[]}
 GC={k:key,v};return v}
C.unterbau={par,grund,
 // Schnittintervalle der Fläche ohne Keller im Geschoss li
 grundIv(li,U,Dp,ivCut){const o=[];for(const P of grund(li)){const iv=ivCut(P[0]);if(iv)o.push(iv)}o.sort((a,b)=>a[0]-b[0]);return o}};

H.elevPost=H.elevPost||[];
H.elevPost.push(D=>{const E=D.E,M=C.M;if(!E||!E.cut||!M||!M.levels.length)return;const cuts=D.cuts,p=par();
 const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1];
 const ivCut=P=>{const us=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null};
 const D2={zSohle:[]};D.unterbau=D2;
 // 1. Teil ohne Keller: Geschossdecke weg, Bodenplatte mit Unterbau, Frostriegel
 M.levels.forEach((lv,li)=>{if(!li)return;const ivs=C.unterbau.grundIv(li,U,Dp,ivCut);if(!ivs.length)return;
  const fa=C.faOf?C.faOf(lv):C.FA,zT=lv.z-fa,zB=zT-BPD(),zX=zB-p.xps,zK=zX-p.kies,zM=zK-p.mb,lo=M.levels[li-1],dkLo=(+lo.db)||.28;
  const inn=(c,iv)=>c.u0<iv[1]-1e-3&&c.u1>iv[0]+1e-3;
  // Decke darüber/Auflager im Band der Decke ausschneiden
  for(let i=cuts.length-1;i>=0;i--){const c=cuts[i];if(c.poly||c.thin||c.mat!=='beton'||c.z1>zT+.005||c.z0<zT-dkLo-.03||c.z1<zT-.005)continue;
   let parts=[[c.u0,c.u1]];for(const iv of ivs){const nx=[];for(const [a,b] of parts){if(b<=iv[0]||a>=iv[1]){nx.push([a,b]);continue}if(iv[0]>a)nx.push([a,iv[0]]);if(iv[1]<b)nx.push([iv[1],b])}parts=nx}
   cuts.splice(i,1,...parts.filter(([a,b])=>b-a>.005).map(([a,b])=>Object.assign({},c,{u0:a,u1:b})))}
  // Dämmung der Kellerwand: läuft hinauf bis unter das XPS der Platte, nicht durch den Boden
  for(const c of cuts){if(c.poly||c.mat!=='daemm'||c.z1-c.z0<.5||c.z1<=zX)continue;if(ivs.some(iv=>c.u0<iv[1]+.03&&c.u1>iv[0]-.03)&&c.z0<zX)c.z1=zX}
  const fr=(C.M.s50&&C.M.s50.fr!=null?+C.M.s50.fr:.8),zR0=Math.min(zB,(C.s50ter?C.s50ter.get():0)-fr);
  const ukR=r=>C.frostT?Math.min(zB,C.frostT.ukSchnitt(lv.id,r,{E,items:D.items,cuts,ivCut})):zR0;/* mod:frostterrain UK ab Terrain, nicht ab EG-Kote (Christian 26.12.2026) */
  const kel=u=>cuts.some(c=>!c.poly&&!c.thin&&(c.mat==='beton'||c.mat==='mauer')&&c.z0<zT-dkLo-.3&&c.u0<u+.4&&c.u1>u-.4&&c.z1>zT-dkLo-.1);
  for(const iv of ivs){// Enden: aussen (kein Keller daneben) → Frostriegel unter der Wand
   let a=iv[0],b=iv[1];const rg=[];
   // Kellerseite: Platte läuft bis an die Decke über dem Keller (monolithisch), über die Dämmung der Kellerwand
   const dk=cuts.filter(c=>!c.poly&&!c.thin&&c.mat==='beton'&&Math.abs(c.z1-zT)<.005&&c.z1-c.z0>.15);
   {const l=dk.filter(c=>c.u1<=a+.005&&c.u1>a-.35).sort((x,y)=>y.u1-x.u1)[0];if(l&&kel(a))a=l.u1;const r=dk.filter(c=>c.u0>=b-.005&&c.u0<b+.35).sort((x,y)=>x.u0-y.u0)[0];if(r&&kel(b))b=r.u0}
   for(const [u,sg] of [[a,1],[b,-1]]){if(kel(u))continue;// Wandkern an diesem Ende (Wand des Geschosses, die auf der Platte steht)
    const w=cuts.filter(c=>!c.poly&&!c.thin&&(c.mat==='mauer'||c.mat==='beton')&&Math.abs(c.z0-zT)<.02&&c.z1-c.z0>.5&&(sg>0?c.u0<u+.6&&c.u1>u-.05:c.u1>u-.6&&c.u0<u+.05)).sort((x,y)=>sg>0?x.u0-y.u0:y.u1-x.u1)[0];
    const r=w?[w.u0,w.u1]:sg>0?[u,u+.25]:[u-.25,u];if(r[1]-r[0]<.25){if(sg>0)r[1]=r[0]+.25;else r[0]=r[1]-.25}const ro=sg>0?r[0]:r[1];const zR=ukR(r);r.z=zR;
    rg.push(r);// Perimeterdämmung der Fassade bis UK Frostriegel
    for(const c of cuts)if(!c.poly&&c.mat==='daemm'&&c.z1-c.z0>.3&&(sg>0?c.u1<=r[0]+.02&&c.u0>r[0]-.4:c.u0>=r[1]-.02&&c.u1<r[1]+.4)&&c.z0<lv.z+.6&&c.z0>zR)c.z0=zR;// Putz/Sockel aussen ebenso
    for(const c of cuts)if(!c.poly&&c.mat==='putz'&&c.z1-c.z0>.3&&(sg>0?c.u1<=r[0]-.05&&c.u0>r[0]-.5:c.u0>=r[1]+.05&&c.u1<r[1]+.5)&&c.z0<lv.z+.6&&c.z0>zR)c.z0=Math.max(zR,c.z0);
    if(sg>0)a=ro;else b=ro/* Platte endet an der Aussenseite des Wandkerns, die Dämmung läuft aussen hinunter */}
   // Platte + Riegel als ein Betonkörper
   const pts=[[a,zT],[b,zT]];const R=rg.slice().sort((x,y)=>y[0]-x[0]);const rR=R.find(r=>r[1]>=b-.02),rL=R.find(r=>r[0]<=a+.02);
   if(rR&&rR!==rL)pts.push([b,rR.z],[rR[0],rR.z],[rR[0],zB]);else pts.push([b,zB]);
   if(rL)pts.push([rL[1],zB],[rL[1],rL.z],[a,rL.z]);else pts.push([a,zB]);
   cuts.push({poly:pts,mat:'beton',s50:'frost',grund:1});
   // XPS, Kies, Magerbeton zwischen den Riegeln
   const x0=rL?rL[1]:a,x1=rR&&rR!==rL?rR[0]:b;if(x1-x0>.02){if(p.xps>0)cuts.push({u0:x0,u1:x1,z0:zX,z1:zB,mat:'daemm',art:'d_xps',grund:1});if(p.kies>0)cuts.push({u0:x0,u1:x1,z0:zK,z1:zX,mat:'kies',grund:1});if(p.mb>0)cuts.push({u0:x0,u1:x1,z0:zM,z1:zK,mat:'beton',art:'mager',grund:1})}
   for(const r of rg)if(p.mb>0){const m=mbBreite(cuts,r[0],r[1],r.z);cuts.push({u0:m[0],u1:m[1],z0:r.z-p.mb,z1:r.z,mat:'beton',art:'mager',grund:1})}
   D2.zSohle.push({u0:x0,u1:x1,z:zM,li})}});
 // 2. Unter der Bodenplatte des untersten Geschosses: Kies und Magerbeton unter dem XPS
 {const l0=M.levels[0],zT=l0.z-(C.faOf?C.faOf(l0):C.FA),zB=zT-BPD(),zX=zB-p.xps,zK=zX-p.kies,zM=zK-p.mb;
  const xs=cuts.filter(c=>!c.poly&&!c.grund&&c.mat==='daemm'&&Math.abs(c.z1-zB)<.003&&Math.abs(c.z0-zX)<.003);
  // Ecke geschlossen (Christian 25.12.2026, Ausdruck UG unten rechts): Perimeterdämmung der Kellerwand bis UK XPS, Kies und Magerbeton bis unter sie
  const wd=cuts.filter(c=>!c.poly&&!c.thin&&!c.grund&&c.mat==='daemm'&&c.z1-c.z0>.5&&Math.abs(c.z0-zB)<.02);
  for(const c of xs){if(!c.art)c.art='d_xps';/* unter der Bodenplatte immer XPS (Farblegende: magenta) */let a=c.u0,b=c.u1;for(const w of wd){if(Math.abs(w.u0-c.u1)<.012){w.z0=zX;b=Math.max(b,w.u1)}else if(Math.abs(w.u1-c.u0)<.012){w.z0=zX;a=Math.min(a,w.u0)}}
   if(p.kies>0)cuts.push({u0:a,u1:b,z0:zK,z1:zX,mat:'kies'});if(p.mb>0)cuts.push({u0:a,u1:b,z0:zM,z1:zK,mat:'beton',art:'mager'})}
  if(xs.length)D2.zSohle.push({u0:Math.min(...xs.map(c=>c.u0)),u1:Math.max(...xs.map(c=>c.u1)),z:zM,li:0});
  // Frostriegel des untersten Geschosses: Magerbeton auch darunter
  for(const c of cuts)if(c.poly&&c.s50==='frost'&&!c.grund&&p.mb>0){const zs=c.poly.map(q=>q[1]),zmin=Math.min(...zs);if(zmin<zB-.05){const us=c.poly.filter(q=>Math.abs(q[1]-zmin)<1e-4).map(q=>q[0]);
   for(let i=0;i+1<us.length;i+=2){const a=Math.min(us[i],us[i+1]),b=Math.max(us[i],us[i+1]),m=mbBreite(cuts,a,b,zmin);cuts.push({u0:m[0],u1:m[1],z0:zmin-p.mb,z1:zmin,mat:'beton',art:'mager'})}}}}});


// Magerbeton unter dem Frostriegel so breit wie Beton und Aussendämmung zusammen, beidseitig bündig (Christian 26.12.2026): vorher 5 cm
// Überstand nach innen und aussen, die Perimeterdämmung stand aussen darüber hinaus
function mbBreite(cuts,a,b,z){let l=a,r=b;for(const c of cuts){if(c.poly||c.mat!=='daemm'||c.z1-c.z0<.3||Math.abs(c.z0-z)>.03)continue;
  if(Math.abs(c.u1-a)<.012)l=Math.min(l,c.u0);else if(Math.abs(c.u0-b)<.012)r=Math.max(r,c.u1)}return[l,r]}
