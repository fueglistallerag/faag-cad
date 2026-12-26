import {pcLaden as pcHolen} from './pcladen.js';
// Gelände und Situation (mod:gelaende)
// Terrain gewachsen (heute), ursprünglich gewachsen (Geometer) und neu als Höhenpunkte -> TIN, Höhenlinien, Terrainlinie in Schnitt/Fassade, Geländefläche im 3D.
// Bezug ±0.00 = OK FB EG in m ü. M. Höhenkoten im Grundriss, Schnitt, Fassade. Fassaden- und Gesamthöhe nach IVHB (BauV AG) gegen das massgebende Terrain.
// Situation 1:500 als eigene Ansicht: Parzelle, Nachbarn, Strasse, Zufahrt, Gebäude aus dem Modell, Grenzabstände mit Prüfung gegen BNO-Werte, Nordpfeil, Koten.
const C=window.CAD;
// BNO-Regeltabellen (aus «BNO-Regeltabellen (Remetschwil, Berikon, Widen, Rudolfstetten).json», Stand 13.12.2026; Werte im Original prüfen)
const BNO={"4039_remetschwil_alt":{"g":"Remetschwil","s":"BNO 2002","z":{"DS":{"n":"Dorfzone Sennhof","vg":2,"gbh":6.5,"fih":11.0,"gak":4,"gag":8}}},"4039_remetschwil_neu":{"g":"Remetschwil","s":"Revidierte BNO, öffentliche Auflage 18.02.–20.03.2026","z":{"D":{"n":"Dorfzone","vg":2,"gh":14.0,"gak":4},"L":{"n":"Wohnzone locker","vg":2,"gh":10.5,"gak":4,"gag":8},"W2":{"n":"Wohnzone 2","vg":2,"gh":10.5,"gak":4,"gag":8},"W3":{"n":"Wohnzone 3","vg":3,"gh":14.0,"gak":4,"gag":10},"WA3":{"n":"Wohn- und Arbeitszone 3","vg":3,"gh":14.0,"gak":4,"gag":10},"A":{"n":"Arbeitszone","vg":3,"gh":14.0,"gak":4},"OeBA":{"n":"Zone für öffentliche Bauten und Anlagen","vg":3,"gh":14.0,"gak":4}}},"4062_berikon":{"g":"Berikon","s":"BNO, Gemeindeversammlung 07.05.2015, genehmigt 04.11.2015","z":{"D":{"n":"Dorfzone","vg":2,"gh":14.7,"gak":5,"gag":5},"L":{"n":"Wohnzone locker","vg":2,"gh":10.0,"gak":4,"gag":8},"W2":{"n":"Wohnzone 2","vg":2,"gh":10.0,"gak":4,"gag":8},"W3":{"n":"Wohnzone 3","vg":3,"gh":14.0,"ghf":12.0,"gak":5,"gag":10},"WG":{"n":"Wohn- und Gewerbezone","vg":3,"gh":14.0,"gak":5,"gag":10},"K":{"n":"Kernzone","vg":4,"gh":17.0,"gak":4},"OeBA":{"n":"Zone für öffentliche Bauten und Anlagen"}}},"4081_widen":{"g":"Widen","s":"BNO beschlossen GV 27.09.2012, genehmigt RR 26.02.2014; Teiländerung § 8 beschlo","z":{"D":{"n":"Dorfkernzone","vg":2,"gak":5},"Z":{"n":"Zentrumszone","vg":3,"gak":5},"W1":{"n":"Wohnzone 1","vg":1,"gak":5},"W2":{"n":"Wohnzone 2","vg":2,"gak":5},"W3":{"n":"Wohnzone 3","vg":3,"gak":7},"WS":{"n":"Wohnzone Schachenfeld"},"WG2":{"n":"Wohn- und Gewerbezone 2","vg":2,"gak":5},"G":{"n":"Gewerbezone","gak":5},"OeB":{"n":"Zone für öffentliche Bauten"},"SZ":{"n":"Sportanlage Schachenfeld"},"SPE":{"n":"Spezialzone Erlenmatt"},"GR":{"n":"Grünzone"}}},"4075_rudolfstetten_friedlisberg":{"g":"Rudolfstetten-Friedlisberg","s":"Neue BNO, vom Regierungsrat genehmigt am 21.10.2026","z":{"Z":{"n":"Zentrumszone","vg":4,"gh":17.5,"ghf":16.5,"fh":14.0,"gak":5},"E2":{"n":"Einfamilienhauszone 2","vg":2,"gh":12.0,"ghf":10.5,"fh":8.0,"gak":5},"M3":{"n":"Mehrfamilienhauszone 3","vg":3,"gh":16.0,"ghf":14.5,"fh":11.0,"gak":6},"M5":{"n":"Mehrfamilienhauszone 5","vg":5,"gh":19.2,"gak":8},"KF":{"n":"Kernzone Friedlisberg","vg":2,"gh":12.8,"fh":7.4,"gak":5},"ZM":{"n":"Zentrum Mutschellen","vg":8,"gh":27.0},"GA":{"n":"Gewerbe/Arbeit","gh":18.0,"gak":5}}}};
const $=s=>document.querySelector(s);
const setView=v=>(C.setView||window.__cad.setView)(v);// setView steht (noch) nur in window.__cad
const TN={gew:'gewachsen (heute)',urs:'ursprünglich gewachsen',neu:'neu'};
const TNE={gew:'gewachsenes Terrain (heute)',urs:'ursprünglich gewachsenes Terrain',neu:'neues Terrain'};// mod:dtm statt «gewachsen (heute)es Terrain»
const G0=()=>({ref:452.30,mass:'gew',tp:{gew:[],urs:[],neu:[]},parz:[],edges:[],nr:'',nb:[],str:[],geb:[],zuf:[],sk:[],koten:[],o:null,rot:0,bno:{gem:'',zone:'',gak:4,gag:8,str:4,gh:'',fh:''}});
function G(){const M=C.M;if(!M.gel)M.gel=G0();const g=M.gel,d=G0();for(const k in d)if(g[k]===undefined)g[k]=d[k];for(const k in d.tp)if(!g.tp[k])g.tp[k]=[];for(const k in d.bno)if(g.bno[k]===undefined)g.bno[k]=d.bno[k];return g}
const f2=v=>(+v).toFixed(2);
const Z0=()=>C.kz0?C.kz0():0;/* mod:grundlagen ±0.00 = OK FB EG */
const rel=z=>{z-=Z0();return Math.abs(z)<0.005?'±0.00':(z>0?'+':'−')+Math.abs(z).toFixed(2)};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,s)=>[a[0]*s,a[1]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const inPoly=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const segFoot=(p,a,b)=>{const v=sub(b,a),L2=dot(v,v)||1e-9,t=Math.max(0,Math.min(1,dot(sub(p,a),v)/L2));return add(a,mul(v,t))};
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};

/* ---------- Geländemodell: TIN (Delaunay) und Interpolation ---------- */
const TINC=new Map();
// mod:tempo gleiches Ergebnis wie bisher (gleiche Reihenfolge, gleiche Dreiecke), aber je Punkt werden nur die Dreiecke geprüft, deren
// Umkreis in seiner Rasterzelle liegt. Vorher alle Dreiecke je Punkt: bei 8000 Höhenpunkten Sekunden. Raster in Stufen (fein bis eine
// Zelle): jeder Umkreis kommt in die feinste Stufe, in der er höchstens 9 Zellen berührt. Dreieck t: Ecken A[t] B[t] D[t], Umkreis X Y R[t].
function delaunay(P){const n=P.length;if(n<3)return[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
 const d=Math.max(x1-x0,y1-y0)*20+10,mx=(x0+x1)/2,my=(y0+y1)/2,VX=new Float64Array(n+3),VY=new Float64Array(n+3);for(let i=0;i<n;i++){VX[i]=P[i][0];VY[i]=P[i][1]}
 VX[n]=mx-d;VY[n]=my-d;VX[n+1]=mx+d;VY[n+1]=my-d;VX[n+2]=mx;VY[n+2]=my+d;
 const A=[],B=[],D=[],X=[],Y=[],R=[],tot=[],ST=[];
 for(let N=Math.max(1,Math.ceil(Math.sqrt(n/2)));;N=Math.ceil(N/3)){ST.push({N,sx:N/(x1-x0||N),sy:N/(y1-y0||N),Z:Array.from({length:N*N},()=>[])});if(N===1)break}
 const neu=(i,j,k)=>{const ax=VX[i],ay=VY[i],bx=VX[j],by=VY[j],cx=VX[k],cy=VY[k],Q=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));let ux=0,uy=0,r2=Infinity;
  if(Math.abs(Q)>=1e-12){const a2=ax*ax+ay*ay,b2=bx*bx+by*by,c2=cx*cx+cy*cy;ux=(a2*(by-cy)+b2*(cy-ay)+c2*(ay-by))/Q;uy=(a2*(cx-bx)+b2*(ax-cx)+c2*(bx-ax))/Q;r2=(ax-ux)**2+(ay-uy)**2}
  const t=A.length;A.push(i);B.push(j);D.push(k);X.push(ux);Y.push(uy);R.push(r2);tot.push(false);const r=Math.sqrt(r2)*(1+1e-9)+1e-6;
  for(const S of ST){const N=S.N,m=N-1;if(N===1){S.Z[0].push(t);return}if(r2===Infinity||r*S.sx>N)continue;
   const i0=Math.max(0,Math.min(m,Math.floor((ux-r-x0)*S.sx))),i1=Math.max(0,Math.min(m,Math.floor((ux+r-x0)*S.sx))),j0=Math.max(0,Math.min(m,Math.floor((uy-r-y0)*S.sy))),j1=Math.max(0,Math.min(m,Math.floor((uy+r-y0)*S.sy)));
   if((i1-i0+1)*(j1-j0+1)>9)continue;for(let y=j0;y<=j1;y++)for(let x=i0;x<=i1;x++)S.Z[y*N+x].push(t);return}};
 neu(n,n+1,n+2);const W=n+3,E=new Map(),bad=[],kante=(a,b)=>{const k=a<b?a*W+b:b*W+a;if(!E.delete(k))E.set(k,a*W+b)};
 for(let i=0;i<n;i++){const px=VX[i],py=VY[i];bad.length=0;
  for(const S of ST){const m=S.N-1,L=S.Z[Math.max(0,Math.min(m,Math.floor((py-y0)*S.sy)))*S.N+Math.max(0,Math.min(m,Math.floor((px-x0)*S.sx)))];let q=0;
   for(let z=0;z<L.length;z++){const t=L[z];if(tot[t])continue;if((px-X[t])**2+(py-Y[t])**2<R[t]-1e-9){tot[t]=true;bad.push(t)}else L[q++]=t}L.length=q}
  bad.sort((a,b)=>a-b);E.clear();for(const t of bad){kante(A[t],B[t]);kante(B[t],D[t]);kante(D[t],A[t])}
  for(const v of E.values()){const b=v%W;neu((v-b)/W,b,i)}}
 const T=[];for(let t=0;t<A.length;t++)if(!tot[t]&&A[t]<n&&B[t]<n&&D[t]<n)T.push([A[t],B[t],D[t]]);return T}
// mod:dtm Schlüssel ohne JSON (bei Tausenden DTM-Punkten zu langsam) und Raster der Dreiecke für schnelles hAt
function tinKey(P){let h=P.length|0;for(const q of P)for(let i=0;i<3;i++)h=(Math.imul(h,31)+Math.round((q[i]||0)*1000))|0;return P.length+':'+h}
function tinGrid(c){const P=c.P,T=c.T;if(T.length<64)return;let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
 const n=Math.ceil(Math.sqrt(T.length/2)),sx=(x1-x0)/n||1,sy=(y1-y0)/n||1,cells=Array.from({length:n*n},()=>[]),ci=(v,a,s)=>Math.max(0,Math.min(n-1,Math.floor((v-a)/s)));
 T.forEach((t,k)=>{const xs=t.map(i=>P[i][0]),ys=t.map(i=>P[i][1]);for(let j=ci(Math.min(...ys),y0,sy);j<=ci(Math.max(...ys),y0,sy);j++)for(let i=ci(Math.min(...xs),x0,sx);i<=ci(Math.max(...xs),x0,sx);i++)cells[j*n+i].push(k)});
 c.B={x0,y0,x1,y1,sx,sy,n,cells,ci}}
// mod:tempo gleiche Punkte (Rückgängig) oder alle um dasselbe Mass verschoben (Situation schieben): die Dreiecke bleiben dieselben
function nurVerschoben(A,B){const n=A.length;if(n!==B.length||!n)return false;const dx=B[0][0]-A[0][0],dy=B[0][1]-A[0][1];for(let i=0;i<n;i++){const a=A[i],b=B[i];if(!(Math.abs(b[0]-a[0]-dx)<1e-7&&Math.abs(b[1]-a[1]-dy)<1e-7))return false}return true}
function tinOf(kind){const P0=G().tp[kind]||[],P=C.terrPts?C.terrPts(kind,P0):P0;/* mod:zoomhoehe ohne Punkte in Gebäuden */let c=TINC.get(kind);const ver=C.VER;if(c&&c.P===P&&c.ver===ver&&ver!=null)return c;/* Christian 22.12.2026 «CAD hängt»: der Schlüssel über alle Punkte lief bei jedem hAt (tausende Mal je Bild); jetzt einmal je Änderung */const key=tinKey(P);if(c&&c.key===key&&c.P===P){c.ver=ver;return c}const tr=G().tri,xml=tr&&tr.kind===kind&&tr.key===key&&tr.T.length;c={key,P,xml,T:xml?tr.T:c&&!c.xml&&nurVerschoben(c.P,P)?c.T:delaunay(P)};/* mod:import2 Dreiecke aus LandXML übernehmen */tinGrid(c);c.ver=ver;TINC.set(kind,c);return c}
function hAt(kind,p){const t=tinOf(kind),P=t.P;if(!P.length)return null;if(P.length===1)return P[0][2];
 const B=t.B,TT=B?(p[0]<B.x0||p[0]>B.x1||p[1]<B.y0||p[1]>B.y1?[]:B.cells[B.ci(p[1],B.y0,B.sy)*B.n+B.ci(p[0],B.x0,B.sx)].map(k=>t.T[k])):t.T;// mod:dtm
 for(const [i,j,k] of TT){const a=P[i],b=P[j],c=P[k],D=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(D)<1e-12)continue;
  const l1=((b[1]-c[1])*(p[0]-c[0])+(c[0]-b[0])*(p[1]-c[1]))/D,l2=((c[1]-a[1])*(p[0]-c[0])+(a[0]-c[0])*(p[1]-c[1]))/D,l3=1-l1-l2;
  if(l1>=-1e-9&&l2>=-1e-9&&l3>=-1e-9)return l1*a[2]+l2*b[2]+l3*c[2]}
 // ausserhalb der Punkte: inverse Distanz
 let sw=0,sh=0;for(const q of P){const d2=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d2<1e-8)return q[2];const w=1/d2;sw+=w;sh+=w*q[2]}return sh/sw}
const has=k=>(G().tp[k]||[]).length>0;
const massKind=()=>{const g=G();return g.mass==='urs'&&has('urs')?'urs':has('gew')?'gew':has('urs')?'urs':null};
const showKind=()=>has('neu')?'neu':has('gew')?'gew':has('urs')?'urs':null;
// massgebendes Terrain relativ zu ±0.00 (ohne Terrain: Annahme −0.22 wie die Grundlinie im Schnitt)
function tMass(p){const k=massKind();return k?hAt(k,p)-G().ref:-0.22}
function tShow(p){const k=showKind();return k?hAt(k,p)-G().ref:null}
C.terrZ=p=>{try{return tShow(p)}catch(e){return null}};/* Terrain an der Stelle relativ zu ±0.00 (mod:huelle Fallrohr bis an den Boden) */

/* ---------- Gebäude aus dem Modell ---------- */
function footPieces(){const out=[],M=C.M;C.joints();for(const lv of M.levels){if(lv.z+lv.h<0.05)continue;M.walls.filter(w=>w.lv===lv.id).forEach(w=>C.wallPieces(w,(i,p)=>out.push(p.map(q=>[q[0],q[1]]))));M.rooms.filter(r=>r.lv===lv.id).forEach(r=>out.push(r.poly.map(q=>[q[0],q[1]])))}return out}
// mod:tempo Umriss nur neu, wenn sich Wände, Räume oder Geschosse ändern (wurde je Klick mehrfach aus allen Wandstücken gerechnet)
let FH={k:null,H:[]};
function footHull(){const k=C.tempo.geoKey();if(k!==FH.k){const pts=footPieces().flat();FH={k,H:pts.length>2?C.hull2(pts):[]}}return FH.H.map(q=>q.slice())}
/* Hausumriss exakt aus den Wandkanten (Christian 22.12.2026: «immer wieder die Zacken … einfach gerade Linien»): Vereinigung aller
   Wand- und Raumflächen der Geschosse über Terrain mit polygon-clipping, kein Raster. Ergebnis MultiPolygon [[aussen, loch…], …]
   in lokalen Metern, gerade Strecken ohne Zwischenpunkte. Ohne polygon-clipping (noch nicht geladen): null. */
let PCL=null;const PCU=new URL('./polygon-clipping.min.js',import.meta.url).href;
const pcLaden=(async()=>{try{const m={exports:await pcHolen()};PCL=m.exports&&m.exports.union?m.exports:null}catch(e){PCL=null}if(PCL)try{C.renderPlan();C.refresh&&C.refresh(true)}catch(e){}return PCL})();
let UMC=null;
/* Wand ganz (je Schicht von Ende zu Ende, Öffnungen schneiden den Umriss nicht), Bogenwände über wallPieces */
const AUSSENR=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
function footWhole(nur,ohneAussen){const out=[],M=C.M;C.joints();for(const lv of M.levels){if(lv.z+lv.h<0.05)continue;if(nur&&lv.id!==nur)continue;
 for(const w of M.walls.filter(w=>w.lv===lv.id)){const I=C.infC&&C.infC.get(w.id),E=C.J&&C.J.get(w.id);let ok=false;
  if(!w.arc&&I&&E&&E[0]&&E[1]&&C.pt)try{for(let i=0;i<I.ly.length;i++)out.push([C.pt(I,E[0].lay[i][0],I.d[i]),C.pt(I,E[1].lay[i][0],I.d[i]),C.pt(I,E[1].lay[i][1],I.d[i+1]),C.pt(I,E[0].lay[i][1],I.d[i+1])].map(q=>[q[0],q[1]]));ok=true}catch(e){ok=false}
  if(!ok)C.wallPieces(w,(i,p)=>out.push(p.map(q=>[q[0],q[1]])))}
 M.rooms.filter(r=>r.lv===lv.id&&!(ohneAussen&&(ohneAussen!=='hoch'||lv.z>.5)&&AUSSENR.test(r.name||''))).forEach(r=>out.push(r.poly.map(q=>[q[0],q[1]])))}return out}
function umriss(nur,ohneAussen){if(!PCL)return null;const pcs=footWhole(nur,ohneAussen);if(!pcs.length)return[];const key=(nur||'*')+(ohneAussen?'h'+ohneAussen:'')+JSON.stringify(pcs.map(p=>p.map(q=>[+q[0].toFixed(4),+q[1].toFixed(4)])));UMC=UMC||{};const ck=(nur||'*')+(ohneAussen?'h'+ohneAussen:'');if(UMC[ck]&&UMC[ck].k===key)return UMC[ck].U;
 const ring=P=>{const Q=P.map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]);if(Q.length&&(Q[0][0]!==Q[Q.length-1][0]||Q[0][1]!==Q[Q.length-1][1]))Q.push(Q[0]);return Q};
 const geo=pcs.filter(p=>p.length>2&&Math.abs(polyArea(p))>1e-6).map(p=>[ring(p)]);let U=[];
 try{U=geo.length?PCL.union(...geo):[]}catch(e){U=[]}
 /* Zwischenpunkte auf geraden Strecken und Splitter < 1 mm weg */
 const gerade=R=>{let P=R.slice(0,-1);let ch=true;while(ch&&P.length>3){ch=false;for(let i=0;i<P.length;i++){const a=P[(i+P.length-1)%P.length],b=P[i],c=P[(i+1)%P.length],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);const x=((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));if(l1<1e-3||l2<1e-3||Math.abs(x)<1e-4*Math.max(l1,l2)){P.splice(i,1);ch=true;break}}}return P};
 U=U.map(pg=>pg.map(gerade).filter((R,i)=>R.length>2&&Math.abs(polyArea(R))>(i?0.05:0.01))).filter(pg=>pg.length&&Math.abs(polyArea(pg[0]))>0.01);UMC[ck]={k:key,U};return U}
/* Attika/Dachgeschoss: oberstes Geschoss über Terrain, wenn es kleiner ist als der Gesamtumriss (Situation: gestrichelt) */
/* Vorstehende Balkone/Loggien (Situation eigene, hellere Fläche, Christian 24.12.2026): Gesamtumriss minus Volumen ohne Aussenräume, Splitter < 0.3 m² weg */
function balkonUmriss(){const A=umriss(),Hv=umriss(null,true);if(!A||!Hv||!A.length||!PCL)return[];let D=[];try{D=PCL.difference(A,Hv)}catch(e){return[]}return D.filter(pg=>pg.length&&Math.abs(polyArea(pg[0]))>0.3)}
function attikaUmriss(){const M=C.M,L=M.levels.filter(l=>l.z+l.h>=0.05&&M.walls.some(w=>w.lv===l.id)).sort((a,b)=>a.z-b.z);if(L.length<2)return null;const top=L[L.length-1],A=umriss(),T=umriss(top.id);if(!A||!T||!T.length)return null;const fl=U=>U.reduce((s,pg)=>s+Math.abs(polyArea(pg[0])),0);return fl(T)<0.95*fl(A)?T:null}
const polyArea=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
/* Punkt im exakten Umriss (gerade-ungerade über alle Ringe) */
/* Punkt im Haus: innerhalb eines Aussenrings (Löcher wie eine Garage ohne Raum zählen zum Haus); ohne Umriss die Hülle */
function imHaus(q){const U=umriss();if(U&&U.length)return U.some(pg=>inPoly(q,pg[0]));const H=footHull();return H.length>2&&inPoly(q,H)}
function inUmriss(q,U){let c=false;for(const pg of U)for(const R of pg)if(inPoly(q,R))c=!c;return c}
/* Grenzabstand ab der projizierten Fassadenlinie (IVHB 7.1), Bezug fertige Fassade (Aussenkante Wand inkl. Dämmung/Putz).
   Vorspringende Gebäudeteile (Balkon, Erker, Laube) bis 1.50 m über die Fassadenflucht und höchstens 1/3 des Fassadenabschnitts
   zählen nicht (BauV AG § 21 Abs. 1 und 2); grössere zählen mit und werden gemeldet. Ebenerdige Sitzplätze/Vorplätze sind keine Gebäudeteile. */
const VORSPR=/balkon|loggia|erker|laube|veranda/i,EBEN=/sitzplatz|vorplatz/i;
function gaHull(){const M=C.M,P=[],V=[];C.joints();
 for(const lv of M.levels){if(lv.z+lv.h<0.05)continue;M.walls.filter(w=>w.lv===lv.id).forEach(w=>C.wallPieces(w,(i,p)=>P.push(p.map(q=>[q[0],q[1]]))));
  M.rooms.filter(r=>r.lv===lv.id).forEach(r=>{const n=r.name||'';if(EBEN.test(n)&&lv.z<0.05)return;(VORSPR.test(n)?V:P).push({n,poly:r.poly.map(q=>[q[0],q[1]])})})}
 const pts=P.flatMap(x=>x.poly||x);let H=pts.length>2?C.hull2(pts):[];const H0=H.filter((v,i)=>{const a=H[(i+H.length-1)%H.length],b=H[(i+1)%H.length],u=sub(v,a),w=sub(b,v);return Math.abs(u[0]*w[1]-u[1]*w[0])>0.035*len(u)*len(w)}),vs=[];
 for(const q of V){if(H0.length<3){H=C.hull2([...H,...q.poly]);continue}
  const aus=q.poly.filter(v=>!inPoly(v,H0)&&polyDist(v,H0)>0.005);if(!aus.length)continue;
  const tief=Math.max(...aus.map(v=>polyDist(v,H0)));let ki=0,kd=Infinity;const c=cen(aus);
  for(let i=0;i<H0.length;i++){const A=H0[i],B=H0[(i+1)%H0.length];if(len(sub(B,A))<2&&H0.length>3)continue;/* kurze Kanten = Eckabschrägungen, keine Fassadenabschnitte */const d=len(sub(c,segFoot(c,A,B)));if(d<kd){kd=d;ki=i}}
  const a=H0[ki],b=H0[(ki+1)%H0.length],u=mul(sub(b,a),1/(len(sub(b,a))||1)),nv=[-u[1],u[0]],t=q.poly.map(v=>dot(sub(v,a),u)),br=Math.max(...t)-Math.min(...t);
  /* Fassadenabschnitt: alle Ecken auf dieser Flucht (± 30 cm, Eckabschrägungen der Schichten eingeschlossen) */const fl=H0.filter(v=>Math.abs(dot(sub(v,a),nv))<0.3).map(v=>dot(sub(v,a),u)),L=Math.max(...fl)-Math.min(...fl);
  vs.push({n:q.n,tief,br,L,ok:tief<=1.5+0.005&&br<=L/3+0.005,poly:q.poly,fk:ki,von:Math.min(...t),bis:Math.max(...t)})}
 /* Regel je Gemeinde (mod/bnoregeln.js, C.bnor.vorsprung): alle Vorsprünge einer Fassade zusammen gegen das Drittel; ohne Modul wie bisher je Teil */
 if(vs.length&&C.bnor&&C.bnor.vorsprung)try{const R=C.bnor.vorsprung(vs.map(v=>({n:v.n,tief:v.tief,von:v.von,bis:v.bis,L:v.L,fk:'f'+v.fk})));R.forEach((r,i)=>{if(!r)return;vs[i].ok=!!r.ok;vs[i].grund=r.grund;vs[i].quelle=r.quelle})}catch(e){}
 /* Strassenabstand: das Vorrecht gilt nur für Grenz- und Waldabstand (§ 21 Abs. 3), dort zählen alle Vorsprünge */
 let Hs=H;for(const v of vs){if(!v.ok)H=C.hull2([...H,...v.poly]);Hs=C.hull2([...Hs,...v.poly])}
 return{H,Hs,vs}}
const cen=P=>{let x=0,y=0;P.forEach(p=>{x+=p[0];y+=p[1]});return P.length?[x/P.length,y/P.length]:[0,0]};

/* ---------- Lage LV95 <-> Modell ---------- */
// LV95 = o + R(rot) * lokal ; lokal in Metern wie das Modell (y nach Norden des Modells)
const RT=(p,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const toLV=p=>{const g=G();return g.o?add(g.o,RT(p,g.rot||0)):null};
const toLoc=E=>{const g=G();return RT(sub(E,g.o),-(g.rot||0))};
function setOrigin(lvPts){const g=G();if(g.o)return;const b=footHull(),c=b.length?cen(b):[0,0],m=cen(lvPts);g.o=sub(m,RT(c,g.rot||0))}
// alle Lagedaten verschieben/drehen (das Gebäude bleibt im Modell, die Umgebung wandert)
function siteMap(fn){const g=G(),P=a=>a.map(q=>{const r=fn([q[0],q[1]]);return q.length>2?[r[0],r[1],...q.slice(2)]:r});
 g.parz=P(g.parz);g.zuf=P(g.zuf);['nb','str','geb'].forEach(k=>g[k].forEach(o=>o.poly=P(o.poly)));(g.strL||[]).forEach(o=>o.p=P(o.p));(g.gebT||[]).forEach(o=>o.p=P(o.p));/* AV Gebäudeteile */(g.avTxt||[]).forEach(o=>o.p=fn(o.p));if(g.grpt)g.grpt=P(g.grpt);g.nb.forEach(o=>{if(o.lp)o.lp=fn(o.lp)});if(g.nrP)g.nrP=fn(g.nrP);/* mod:umgebung Strassenachsen */for(const k in g.tp)g.tp[k]=P(g.tp[k]);g.sk.forEach(o=>o.p=fn(o.p))}
/* «Lage drehen» absolut (Christian 21.12.2026: Gradzahl eintippen, dann fein rauf/runter): Wert = −g.rot, -180…180 */
function lageW(){let w=-(G().rot||0)%360;if(w>180)w-=360;if(w<=-180)w+=360;return Math.abs(w)<1e-9?0:w}
function lageSetzen(v,fokus){const n=parseFloat(String(v).replace(',','.'));if(!isFinite(n))return;const d=n-lageW();if(Math.abs(d)>1e-9){siteRot(d);C.commit()}
 if(fokus)setTimeout(()=>{const f=document.querySelector('#props [data-gk="rot"]');if(f){f.value=lageW().toFixed(2);f.focus();f.select()}},0)}
/* Gebäude genau setzen (Christian 21.12.2026 «genau schieben … auf einen Punkt … mit den Pfeilen der Tastatur»):
   gebSchieben(m) verschiebt das Gebäude gegenüber Parzelle/Gelände um m (Modellkoordinaten), LV95 der Parzelle bleibt;
   gaSetzen(gi,soll) rückt es rechtwinklig zur Grenze, bis der Grenzabstand stimmt (Panel «Grenzabstände» oder Doppelklick aufs Mass im Plan). */
function gebSchieben(m){if(!len(m))return;siteMove(mul(m,-1))}
// Punkt liegt auf einer Linie des Katasters (eigene/fremde Parzellengrenze, Nachbargebäude, AV-Objekte): Bezug für Masse Haus–Grenze
function aufGrenze(p,tol=0.03){const g=G(),onR=(R,zu)=>{for(let i=0;i<R.length-(zu?0:1);i++){const a=R[i],b=R[(i+1)%R.length];if(len(sub(p,segFoot(p,a,b)))<tol)return true}return false};
 if(g.parz&&g.parz.length>2&&onR(g.parz,true))return 'parz';for(const n of g.nb||[])if(n.poly&&onR(n.poly,true))return 'nb';for(const b of g.geb||[])if(b.poly&&onR(b.poly,true))return 'geb';
 for(const t of g.gebT||[])if(t.p&&onR(t.p,false))return 'av';return null}
function gaSetzen(gi,soll){const w=parseFloat(String(soll).replace(',','.'));if(!isFinite(w)||w<0)return 'Abstand in m eintippen, z.B. 4.50';
 let r=grenz().find(x=>x.gi===gi);if(!r)return 'Grenze nicht gefunden.';const r0=r.d;
 for(let k=0;k<4&&r&&Math.abs(r.d-w)>0.0005;k++){const v=sub(r.f,r.v),l=len(v);if(l<1e-9)break;gebSchieben(mul(v,(r.d-w)/l));r=grenz().find(x=>x.gi===gi)}
 C.commit();const all=grenz(),bad=all.filter(x=>!x.ok);
 return`Grenze ${gi+1}: ${C.fm(r0)} → ${C.fm(r?r.d:w)} m. `+(bad.length?`Zu knapp: ${bad.map(x=>'Grenze '+(x.gi+1)+' '+C.fm(x.d)+' m (min '+C.fm(x.req)+')').join(', ')}.`:'Alle Grenzabstände eingehalten.')}
C.TXX=C.TXX||{};C.TXX.ga={get:(id)=>{const r=grenz().find(x=>x.gi===+id);return r?C.fm(r.d):null},set:(id,f,t)=>C.say(gaSetzen(+id,t))};
/* Pfeiltasten in der Situation: Gebäude 1 cm je Druck, Shift 10 cm, in Bildschirmrichtung */
document.addEventListener('keydown',e=>{if(C.viewMode!=='sit'||C.tool!=='sel'||e.ctrlKey||e.metaKey||e.altKey)return;if(!/^Arrow(Up|Down|Left|Right)$/.test(e.key))return;
 const a=document.activeElement;if(a&&a!==document.body&&(a.matches('input,textarea,select,[contenteditable]')||a.closest('#props')))return;const g=G();if(!g.parz.length&&!g.nb.length)return;
 e.preventDefault();e.stopPropagation();const st=e.shiftKey?0.10:0.01,dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0,dy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
 const o=C.S2W(0,0),q=C.S2W(dx*10,dy*10),v=sub(q,o),l=len(v);if(l<1e-12)return;gebSchieben(mul(v,st/l));C.commit();
 C.say('Gebäude '+(st*100).toFixed(0)+' cm verschoben. Grenzabstände: '+grenz().map(r=>'G'+(r.gi+1)+' '+C.fm(r.d)+(r.ok?'':' (min '+C.fm(r.req)+')')).join(' · '))},true);
/* Grundstücksfläche, ein Wert für Situation, AZ und Prüfung: Grundbuchfläche der amtlichen Vermessung (RESF «Flaeche»), sonst aus der Grenze gerechnet */
function parzFl(){const g=G();const gb=(g.parzAV&&+g.parzAV.fl)||(g.parzQ&&g.parzQ.nr===g.nr&&+g.parzQ.fl)||0;if(gb>0)return{A:gb,q:'Grundbuch, amtliche Vermessung',calc:g.parz.length>2?Math.abs(area(g.parz)):null};return g.parz.length>2?{A:Math.abs(area(g.parz)),q:'aus der Grenze gerechnet'}:null}
/* AV-Beschriftung (Katasterplan): Ori = Winkel in Grad gegen Osten (LV95), am Bildschirm gedreht, immer lesbar */
function avBeschr(g){let o='';const scr=(p,ori)=>{const a=ori*Math.PI/180,q=add(p,RT([Math.cos(a),Math.sin(a)],-(g.rot||0))),A=W(p),B=W(q);let w=Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI;if(w>90)w-=180;if(w<-90)w+=180;return{A,w}};
 for(const t of g.avTxt||[]){const {A,w}=scr(t.p,t.o),mm=t.k==='str'?2.6:t.k==='hnr'?1.8:1.6,st=t.k==='hnr'?'':' font-style="italic"';
  o+=`<text data-avtxt="${t.k}" transform="translate(${A[0].toFixed(1)} ${A[1].toFixed(1)}) rotate(${w.toFixed(1)})" text-anchor="middle" dominant-baseline="central" font-size="${Fs(mm).toFixed(1)}" font-family="${C.FONT}"${st} fill="#111">${C.esc(t.t)}</text>`}
 const r=Math.max(1.2,Tm(.35));for(const p of g.grpt||[]){const q=W(p);o+=`<circle data-grpt="1" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="#111" stroke-width="${LW(.13)}"/>`}
 return o}
function siteMove(d){const g=G();siteMap(p=>add(p,d));if(g.o)g.o=add(g.o,RT(mul(d,-1),g.rot||0))}
function siteRot(deg){const g=G(),c=cen(footHull());const o0=g.o?toLV(c):null;siteMap(p=>add(c,RT(sub(p,c),deg)));g.rot=((g.rot||0)-deg)%360;if(o0)g.o=sub(o0,RT(c,g.rot))}

/* ---------- Grenzabstände ---------- */
function gaReq(i){const g=G(),e=g.edges[i]||{},b=g.bno;return e.t==='s'?+b.str||0:e.gross&&+b.gag?+b.gag:+b.gak||0}
// mod:umgebung – je Grenze nur das massgebende (kürzeste) Mass: Parzellenkanten in fast gleicher Richtung (amtliche Parzellen
// haben viele kurze Stücke, Christian 20.12.2026 «die 1000 Vermassungen») bilden eine Grenze. Messart je Grenze in g.gaOpt[key]:
// m 'kurz' (Vorgabe) | 'ecke' (Gebäudeecke → Grenze) | 'fass' (Grenzpunkt → Fassade), aus = ausgeblendet (geprüft wird immer).
function gaGroups(P){const n=P.length,g=G(),dir=i=>{const a=P[i],b=P[(i+1)%n];return Math.atan2(b[1]-a[1],b[0]-a[0])},L=i=>len(sub(P[(i+1)%n],P[i])),dA=(a,b)=>{let d=Math.abs(a-b)%(2*Math.PI);return d>Math.PI?2*Math.PI-d:d},ty=i=>((g.edges[i]||{}).t||'n')+((g.edges[i]||{}).gross?'g':'');
 if(n<3)return[];const brk=i=>{const j=(i+n-1)%n;return ty(i)!==ty(j)||(L(i)>=1.5&&L(j)>=1.5&&dA(dir(i),dir(j))>25*Math.PI/180)};
 let s0=0;for(let i=0;i<n;i++)if(brk(i)){s0=i;break}
 const out=[];let cur=null,ref=null;for(let k=0;k<n;k++){const i=(s0+k)%n,long=L(i)>=1.5;
  if(!cur||(ty(i)!==ty(cur[cur.length-1]))||(long&&ref!=null&&dA(dir(i),ref)>45*Math.PI/180)){cur=[i];out.push(cur);ref=long?dir(i):null}else{cur.push(i);if(ref==null&&long)ref=dir(i)}}
 // letzte Gruppe hängt am Anfang, wenn ohne Knick
 if(out.length>1){const a=out[out.length-1],b=out[0];if(!brk(b[0])){out.pop();out[0]=a.concat(b)}}
 return out}
/* AV-Einzelobjekte und Bodenbedeckung wie im Plan für das Grundbuch (Geoportal AG) */
function avTeil(t,PS,LW,Tm){const d=(a,b)=>` stroke-dasharray="${Tm(a).toFixed(1)} ${Tm(b).toFixed(1)}"`,S={
 teil:['none','#111',.13,d(1,.6)],u:['rgba(0,0,0,.06)','#111',.13,d(1,.6)],s:['none','#111',.13,d(1,.6)],
 bb:['none','#555',.09,''],wb:['#d7ecf8','#333',.13,''],m:['#6b6b6b','#333',.09,''],ml:['none','#333',.25,''],tr:['none','#333',.13,''],
 hs:['none','#555',.13,` stroke-dasharray="${Tm(3).toFixed(1)} ${Tm(.8).toFixed(1)} ${Tm(.3).toFixed(1)} ${Tm(.8).toFixed(1)}"`]}[t.art]||['none','#111',.13,''];
 return`<polyline data-gebt="${t.art}" points="${PS(t.p)}" fill="${S[0]}" stroke="${S[1]}" stroke-width="${LW(S[2])}"${S[3]}/>`}
function grenz(){const g=G(),GH=gaHull(),H0=GH.H,VS=GH.vs,P=g.parz,out=[];if(P.length<3||!H0.length)return out;const O=g.gaOpt||{};
 gaGroups(P).forEach((ed,gi)=>{let ek=null,fa=null;const H=(g.edges[ed[0]]||{}).t==='s'&&GH.Hs?GH.Hs:H0;// ek: Gebäudeecke → Grenze, fa: Grenzpunkt → Fassade; Strasse: Hülle mit allen Vorsprüngen (§ 21 Abs. 3)
  for(const i of ed){const a=P[i],b=P[(i+1)%P.length];for(const v of H){const f=segFoot(v,a,b),d=len(sub(v,f));if(!ek||d<ek.d)ek={v,f,d,i}}
   for(const q of [a,b])for(let j=0;j<H.length;j++){const f=segFoot(q,H[j],H[(j+1)%H.length]),d=len(sub(q,f));if(!fa||d<fa.d)fa={v:f,f:q,d,i}}}
  const best=fa&&fa.d<ek.d?fa:ek,key='g'+ed[0],o=O[key]||{},m=o.m==='ecke'?ek:o.m==='fass'?fa||ek:best;
  const req=gaReq(best.i),e=g.edges[best.i]||{};const vor=VS.find(x=>(!x.ok||e.t==='s')&&x.poly&&(inPoly(m.v,x.poly)||polyDist(m.v,x.poly)<0.03));out.push({i:best.i,gi,key,ed,v:best.v,f:best.f,d:best.d,req,t:e.t||'n',gross:!!e.gross,ok:best.d>=req-0.005,show:m,m:o.m||'kurz',aus:!!o.aus,vor:vor?{n:/loggia/i.test(vor.n||'')?'Balkon':(vor.n||'Vorbau'),tief:vor.tief,grund:e.t==='s'&&vor.ok?'zählt beim Strassenabstand mit (§ 21 Abs. 3 BauV)':vor.grund||''}:null})});
 // gleiche Gebäudeecke, fast gleiche Richtung, gleicher Mindestabstand (Bogen an der Grenze): nur das kürzere zeichnen
 for(const r of out)for(const q of out){if(q===r||q.req!==r.req||len(sub(q.v,r.v))>0.05)continue;const a=sub(r.f,r.v),b=sub(q.f,q.v),c=(a[0]*b[0]+a[1]*b[1])/((len(a)*len(b))||1);if(c>Math.cos(25*Math.PI/180)&&(q.d<r.d-1e-6||(Math.abs(q.d-r.d)<1e-6&&q.gi<r.gi)))r.dup=true}
 return out}
const inside=()=>{const g=G(),H=footHull();return g.parz.length>2&&H.every(v=>inPoly(v,g.parz)||g.parz.some((a,i)=>len(sub(v,segFoot(v,a,g.parz[(i+1)%g.parz.length])))<0.01))};

/* ---------- Höhen nach IVHB (BauV AG) ---------- */
/* Flachdach mit Attika: Fassadenhöhe je Fassadenpunkt bis OK des obersten Geschosses, dessen Fassade dort weniger als um seine Höhe
   zurückversetzt ist (IVHB 5.2; BauV AG § 25 Abs. 1bis; BVURA.19.138: nur Attikafassaden, die um ihre Höhe zurückversetzt sind,
   haben keine Fassadenhöhe einzuhalten; bündig oder weniger zurück → zählt). Geneigte Dächer wie bisher über die Dachfläche. */
function lvHulls(){const M=C.M,out=[];C.joints();for(const lv of M.levels){if(lv.z+lv.h<0.05)continue;const P=[];M.walls.filter(w=>w.lv===lv.id).forEach(w=>C.wallPieces(w,(i,q)=>q.forEach(x=>P.push([x[0],x[1]]))));M.rooms.filter(r=>r.lv===lv.id).forEach(r=>r.poly.forEach(x=>P.push([x[0],x[1]])));if(P.length>2)out.push({lv,H:C.hull2(P)})}return out}
function polyDist(p,P){if(inPoly(p,P))return 0;let d=1e9;for(let i=0;i<P.length;i++){const f=segFoot(p,P[i],P[(i+1)%P.length]);d=Math.min(d,len(sub(p,f)))}return d}
function fhZ(){const M=C.M,RG=C.roofGeo(),top=M.levels[M.levels.length-1],zR0=p=>RG?RG.zAt(p[0],p[1]):top.z+top.h;
 const flach=!RG||RG.typ==='flach',LH=flach?lvHulls().sort((a,b)=>(b.lv.z+b.lv.h)-(a.lv.z+a.lv.h)):[];
 const Hf=footHull(),cc=cen(Hf);
 /* Flachdach mit Terrasse: bis OK Brüstung bzw. Geländer (BNR-Erläuterungen AG Rz 208 zu IVHB 5.2: auch durchbrochene Abschlüsse
    wie Geländer zählen, ausser um ein von der Gemeinde festgelegtes Mass zurückversetzt). Nur was gezeichnet ist, nichts erfunden. */
 let AN;const TE=new Map(),ana=()=>AN===undefined?AN=C.huelle&&C.huelle.ana()||null:AN,terr=id=>{if(!TE.has(id))TE.set(id,C.huelle.terr(id)||[]);return TE.get(id)};/* mod:tempo je Rechnung einmal statt je Punkt */
 const brTop=(p,lv)=>{let z=-1e9;const li=M.levels.findIndex(l=>l.id===lv.id),hi=M.levels[li+1];if(!hi)return z;const v=sub(cc,p),l=len(v),q=l>1e-6?add(p,mul(v,Math.min(.4,l)/l)):p;
  try{const A=ana();if(A){const k=A.at(q);for(const t of terr(hi.id))if(t.lo&&t.lo.id===lv.id&&k>=0&&(t.set[k]||(t.par&&t.par[k])))z=Math.max(z,t.zp)}}catch(e){}
  for(const el of M.gelaender||[]){if(el.lv!==hi.id||!el.a||!el.b)continue;if(len(sub(p,segFoot(p,el.a,el.b)))>0.6)continue;try{const g=C.gelGeo&&C.gelGeo(el);if(g&&isFinite(g.top))z=Math.max(z,g.top)}catch(e){}}
  return z};
 const isAt=LH.length>1&&/attika/i.test((LH[0].lv.id||'')+' '+(LH[0].lv.name||''));
 const f=p=>{f.at=false;if(!flach||LH.length<2)return zR0(p);for(let k=0;k<LH.length;k++){const {lv,H:Hl}=LH[k];if(polyDist(p,Hl)<lv.h-0.005){if(k===0){f.at=isAt;return zR0(p)}return Math.max(lv.z+lv.h,brTop(p,lv))}}return zR0(p)};return f}
function hoehen(){const M=C.M,H=footHull();if(H.length<3)return null;const RG=C.roofGeo(),top=M.levels[M.levels.length-1],zR0=p=>RG?RG.zAt(p[0],p[1]):top.z+top.h,zF=fhZ();
 let fh=null;const fhE=[];for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],u=sub(b,a),L=len(u);if(L<0.05)continue;
  if(RG&&RG.typ==='sattel'){const par=RG.X?Math.abs(u[0])/L>0.9:Math.abs(u[1])/L>0.9;if(!par)continue}
  let e=null;for(let s=0;s<=L+1e-6;s+=Math.max(.25,L/40)){const p=add(a,mul(u,s/L)),z=zF(p),at=zF.at,t=tMass(p);if(!e||z-t>e.h)e={h:z-t,p,z,t,at};if(!fh||z-t>fh.h)fh={h:z-t,p,z,t,at}}if(e)fhE.push({...e,a,b})}
 let gh=null;const xs=H.map(q=>q[0]),ys=H.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),st=Math.max(.25,Math.max(x1-x0,y1-y0)/60),zTop=RG?RG.zF:top.z+top.h;
 const pts=[];if(RG&&RG.typ==='sattel'){const sa=RG.X?x0:y0,sb=RG.X?x1:y1;for(let t=sa;t<=sb+1e-6;t+=Math.max(.1,(sb-sa)/80))pts.push(RG.X?[t,RG.cm]:[RG.cm,t])}else{for(let x=x0;x<=x1+1e-6;x+=st)for(let y=y0;y<=y1+1e-6;y+=st)if(inPoly([x,y],H))pts.push([x,y]);/* auch die Fassadenlinie: sonst kann die Fassadenhöhe grösser werden als die Gesamthöhe */for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],u=sub(b,a),L=len(u);for(let s=0;s<=L+1e-6;s+=Math.max(.25,L/40)){const q=add(a,mul(u,s/L));q.rand=1;pts.push(q)}}}
 for(const p of pts){const z=RG&&RG.typ==='sattel'?zTop:p.rand?zF(p):zR0(p),t=tMass(p);if(!gh||z-t>gh.h)gh={h:z-t,p,z,t}}
 return{fh,gh,fhE,src:massKind()}}
function bnoMax0(){const b=G().bno,z=(BNO[b.gem]||{}).z,Z=z&&z[b.zone]||{};return{ghTxt:(b.gh===''||b.gh==null)&&Z.gh!=null&&C.bnor?C.bnor.gh(Z.gh,Z.ghf).txt:'',gh:b.gh!==''&&b.gh!=null?+b.gh:Z.gh!=null&&C.bnor?C.bnor.gh(Z.gh,Z.ghf).v/* mod:bnoregeln Flachdach, Hangabzug */:Z.gh??Z.fih??null,fh:b.fh!==''&&b.fh!=null?+b.fh:Z.fh??Z.gbh??null,ghN:Z.gh!=null||b.gh!==''?'Gesamthöhe':'Firsthöhe',fhN:Z.fh!=null||b.fh!==''?'Fassadenhöhe':'Gebäudehöhe'}}
/* BNO Villmergen § 7 Fussnote *: «Für Flachdächer mit an der Fassadenlinie hochgezogenem Attikageschoss erhöht sich die Fassadenhöhe um 3 m,
   wenn massgebendes Terrain flacher als 10% und wenn das oberste Geschoss als Attika ausgebildet ist.» */
function bnoMax(h){const m=bnoMax0(),Z=((BNO[G().bno.gem]||{}).z||{})[G().bno.zone]||{};if(m.fh==null||!Z.fhAt)return m;const hh=h===undefined?null:h;const fh=hh&&hh.fh;if(!fh||!fh.at)return m;
 let steil=null;try{const r=C.NW&&C.NW.hangCalc&&C.NW.hangCalc();if(r&&r.mittel!=null)steil=r.mittel>=10}catch(e){}if(steil)return m;return{...m,fh:m.fh+Z.fhAt,fhAt:Z.fhAt,fhAtQ:Z.fhAtQ,fhAtOffen:steil==null}}

/* ---------- Zeichnen: Situation ---------- */
let SC=500,INVP=false,MODE='sel',DR=[],HOV=null,SSEL=null,DRAG=null,PAN=null,SAVED=null;
const k1=()=>C.pv.s*SC/1000,Tm=mm=>mm*k1(),LW=mm=>Math.max(.5,mm*Math.min(k1(),3*SC)).toFixed(2),Fs=mm=>Math.max(9,Tm(mm));
const W=p=>C.W2S(p),PS=ps=>ps.map(p=>W(p).map(v=>v.toFixed(1)).join(',')).join(' ');
const tx=(p,s,mm,o='')=>{const q=W(p);return`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${Fs(mm).toFixed(1)}" font-family="${C.FONT}" ${o}>${C.esc(String(s))}</text>`};
function sitBox(){const g=G(),P=[...g.parz,...footHull(),...g.zuf,...g.str.flatMap(o=>o.poly).slice(0,400)];if(!P.length)return C.extents(C.M.levels[0].id)||[0,0,10,8];
 const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]}
function fitSit(){const e=sitBox(),svg=C.svg,Wd=svg.clientWidth||600,Hd=svg.clientHeight||400;C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2;const m=G().parz.length?14:40;C.pv.s=Math.min(Wd/(e[2]-e[0]+m),Hd/(e[3]-e[1]+m))}
/* Höhenlinien (Christian 22.12.2026: «feiner und geschmeidiger, wie im Geoportal Aargau»): Schnittstücke je Höhe zu Linien verketten
   und mit Chaikin zweimal runden. Die Rundung weicht höchstens um einen Viertel der Rasterweite (swissALTI3D 2 m) von der linearen
   Interpolation ab, also innerhalb der Genauigkeit des Modells; die Höhe der Linie bleibt die echte. */
const HLK=new Map();
function hlKetten(t,L){const k=t.key+'|'+L;let c=HLK.get(k);if(c&&c.t===t)return c.l;const P=t.P,S=[];
 for(const [i,j,kk] of t.T){const q=[P[i],P[j],P[kk]],cut=[];for(const [a,b] of [[0,1],[1,2],[2,0]]){const A=q[a],B=q[b];if((A[2]<L)!==(B[2]<L)){const lo=A[2]<B[2]?A:B,hi=lo===A?B:A,s=(L-lo[2])/(hi[2]-lo[2]);cut.push([lo[0]+(hi[0]-lo[0])*s,lo[1]+(hi[1]-lo[1])*s])}}if(cut.length===2)S.push(cut)}
 const K=p=>Math.round(p[0]*1000)+','+Math.round(p[1]*1000),ad=new Map();S.forEach((sg,i)=>sg.forEach((p,e)=>{const kk=K(p);let a=ad.get(kk);if(!a)ad.set(kk,a=[]);a.push([i,e])}));
 const used=new Uint8Array(S.length),out=[];
 for(let i=0;i<S.length;i++){if(used[i])continue;used[i]=1;const l=[S[i][0],S[i][1]];
  for(const tail of [true,false])for(;;){const end=tail?l[l.length-1]:l[0],nx=(ad.get(K(end))||[]).find(([j])=>!used[j]);if(!nx)break;used[nx[0]]=1;const p=S[nx[0]][1-nx[1]];if(tail)l.push(p);else l.unshift(p)}
  out.push(aufHoehe(glatt(l),t,L,l))}
 if(HLK.size>400)HLK.clear();HLK.set(k,{t,l:out});return out}
/* gerundete Linie zurück auf die echte Höhe: jeden Punkt längs des Gefälles verschieben, bis das Gelände dort genau L hat
   (Christian 22.12.2026: genau auf 0.1 m; die Rundung darf die Höhe nicht verschieben). Wo das nicht gelingt (Kante, Rand), bleibt der lineare Schnitt. */
function aufHoehe(l,t,L,roh){let kind=null;for(const [k,v] of TINC)if(v===t)kind=k;if(!kind)return l;const e=0.05;
 /* gelingt es nicht: nächster Punkt auf dem linearen Schnitt (der liegt exakt auf L) */const zurueck=q=>{if(!roh||roh.length<2)return q;let b=null,bd=1e9;for(let i=0;i<roh.length-1;i++){const f=segFoot(q,roh[i],roh[i+1]),d=len(sub(q,f));if(d<bd){bd=d;b=f}}return b||q};
 return l.map(q0=>{const q=q0;let p=q;const ok=(()=>{for(let it=0;it<4;it++){const h=hAt(kind,p);if(h==null)return null;const d=h-L;if(Math.abs(d)<0.05)return p;/* 5 cm Spielraum: die Linie bleibt rund und weicht höchstens 5 cm von der Höhe ab */const hx=hAt(kind,[p[0]+e,p[1]]),hy=hAt(kind,[p[0],p[1]+e]);if(hx==null||hy==null)return null;
  const gx=(hx-h)/e,gy=(hy-h)/e,g2=gx*gx+gy*gy;if(g2<1e-6)return null;const np=[p[0]-d*gx/g2,p[1]-d*gy/g2];if(Math.hypot(np[0]-q[0],np[1]-q[1])>1.5)return null;p=np}const h=hAt(kind,p);return h!=null&&Math.abs(h-L)<0.06?p:null})();return ok||zurueck(q)})}
/* Quelle der Höhen (Christian 22.12.2026: genau auf 0.1 m; Coordinator: Quelle anzeigen, Geometer hat Vorrang) */
function hQuelle(g){const d=g.dtm;if(!g.tp.gew.length&&!g.tp.urs.length)return'';
 const t=d&&d.auto?'swissALTI3D von swisstopo, Raster 2 m, Werte auf 0.1 m gerundet; Genauigkeit laut swisstopo ±0.3 m (LiDAR) bis ±0.5 m (1σ). Für 0.1 m echte Genauigkeit: Höhenpunkte vom Geometer laden (Register Gelände › Geometer-Daten), sie haben dann Vorrang.'
  :d?('eigene Daten: '+d.name+(d.am?' ('+d.am+')':'')+'. Sie haben Vorrang, swissALTI3D wird nicht geladen.'):'eingegebene Höhenpunkte (Geometer oder von Hand). Sie haben Vorrang, swissALTI3D wird nicht geladen.';
 return`<p class="sub" data-hquelle="1" style="font-size:11px;color:#667">Quelle der Höhen: ${C.esc(t)}</p>`}
function glatt(l){if(l.length<3)return l;const zu=Math.abs(l[0][0]-l[l.length-1][0])<1e-3&&Math.abs(l[0][1]-l[l.length-1][1])<1e-3;let p=zu?l.slice(0,-1):l;
 /* zuerst gleitendes Mittel über 5 Punkte: nimmt die Treppen aus der 10-cm-Rundung der Höhenwerte (Verschiebung < 0.5 m) */
 for(let it=0;it<2;it++){const n=p.length,q=p.map((v,i)=>{if(!zu&&(i<2||i>n-3))return v;let x=0,y=0;for(let k=-2;k<=2;k++){const w=p[(i+k+n)%n];x+=w[0];y+=w[1]}return[x/5,y/5]});p=q}
 for(let it=0;it<3;it++){const q=[];const n=p.length;if(!zu)q.push(p[0]);for(let i=0;i<(zu?n:n-1);i++){const a=p[i],b=p[(i+1)%n];q.push([.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]],[.25*a[0]+.75*b[0],.25*a[1]+.75*b[1]])}if(!zu)q.push(p[n-1]);p=q}
 /* dichte Punkte ausdünnen (unter 30 cm), Zeichnen bleibt schnell */const r=[p[0]];for(let i=1;i<p.length-1;i++){const a=r[r.length-1];if(Math.hypot(p[i][0]-a[0],p[i][1]-a[1])>=0.3)r.push(p[i])}r.push(p[p.length-1]);p=r;
 return zu?p.concat([p[0]]):p}
function contours(kind,step,col,dash){const t=tinOf(kind),P=t.P;if(t.T.length<1)return'';let d='',lab='';
 let hmin=1e9,hmax=-1e9;P.forEach(p=>{hmin=Math.min(hmin,p[2]);hmax=Math.max(hmax,p[2])});
 const f=q=>q[0].toFixed(1)+' '+q[1].toFixed(1);
 for(let L=Math.ceil(hmin/step)*step;L<=hmax;L+=step){let first=null;L=+L.toFixed(3);
  for(const l of hlKetten(t,L)){let lg=0;
   if(C.zhClip){for(let i=0;i<l.length-1;i++)for(const [c0,c1] of C.zhClip(l[i],l[i+1]))d+='M'+f(W(c0))+'L'+f(W(c1))}/* mod:zoomhoehe an Fassaden abschneiden */
   else d+='M'+l.map(q=>f(W(q))).join('L');
   for(let i=0;i<l.length-1;i++)lg+=len(sub(l[i+1],l[i]));if(!first||lg>first.l)first={l:lg,p:l[Math.floor(l.length/2)]}}
  if(first){const q=W(first.p);lab+=`<text x="${q[0].toFixed(1)}" y="${(q[1]-2).toFixed(1)}" font-size="${Fs(1.6).toFixed(1)}" font-family="${C.FONT}" fill="${col}" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="2">${L.toFixed(step<1?1:0)}</text>`}}
 return`<path d="${d}" fill="none" stroke="${col}" stroke-width="${LW(.13)}" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}/>`+lab}
function dimLine(a,b,txt,col,gi){const A=W(a),B=W(b),dx=B[0]-A[0],dy=B[1]-A[1],L=Math.hypot(dx,dy);if(L<4)return'';const ux=dx/L,uy=dy/L,t=Tm(1.2);
 let ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;const m=[(A[0]+B[0])/2,(A[1]+B[1])/2];let nx=-uy,ny=ux;
 const tk=[-uy,ux],tick=P=>`<line x1="${(P[0]-(ux+tk[0])*t*.7).toFixed(1)}" y1="${(P[1]-(uy+tk[1])*t*.7).toFixed(1)}" x2="${(P[0]+(ux+tk[0])*t*.7).toFixed(1)}" y2="${(P[1]+(uy+tk[1])*t*.7).toFixed(1)}" stroke="${col}" stroke-width="${LW(.35)}"/>`;
 const fs=Fs(2),ar=ang*Math.PI/180,up=[Math.sin(ar),-Math.cos(ar)],off=fs*.35;nx=up[0];ny=up[1];{const tw=fs*.52*txt.length;if(tw>L-2*t){m[0]=A[0]-ux*(tw/2+fs*.5);m[1]=A[1]-uy*(tw/2+fs*.5)}}return`<g data-gadim="1"${gi!=null?` data-gaix="${gi}" style="cursor:pointer"`:''}>${gi!=null?`<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="transparent" stroke-width="10"/>`:''}<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${col}" stroke-width="${LW(.18)}"/>${tick(A)}${tick(B)}<text${gi!=null?` data-tx="ga:${gi}:d"`:''} transform="translate(${(m[0]+nx*off).toFixed(1)} ${(m[1]+ny*off).toFixed(1)}) rotate(${ang.toFixed(1)})" text-anchor="middle" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="3">${C.esc(txt)}</text></g>`}
function koteSit(p,txt,sel,id){const q=W(p),r=Math.max(4,Tm(1.2));return`<g${id?` data-sk="${id}"`:''}><circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="${sel?'#0a84ff':'#111'}" stroke-width="${LW(.25)}"/><path d="M${q[0]} ${q[1]-r}A${r} ${r} 0 0 1 ${q[0]+r} ${q[1]}L${q[0]} ${q[1]}Z M${q[0]} ${q[1]+r}A${r} ${r} 0 0 1 ${q[0]-r} ${q[1]}L${q[0]} ${q[1]}Z" fill="${sel?'#0a84ff':'#111'}"/><text x="${(q[0]+r*1.5).toFixed(1)}" y="${(q[1]-r*.4).toFixed(1)}" font-size="${Fs(2).toFixed(1)}" font-family="${C.FONT}" paint-order="stroke" stroke="#fff" stroke-width="3">${C.esc(txt)}</text></g>`}
function nordpfeil(at,px){const g=G(),q=px||W(at),r=px?13:Math.max(12,Tm(6)),a=(g.rot||0)-(C.viewMode==='sit'?(C.SROT||0):0);/* Nord lokal = R(-rot)·(0,1): am Bildschirm um +rot im Uhrzeigersinn */return`<g transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) rotate(${a})" data-nord="1"><circle r="${r}" fill="#fff" stroke="#111" stroke-width="${LW(.25)}"/><path d="M0 ${-r-r*.25}L${r*.32} ${r*.45}L0 ${r*.15}L${-r*.32} ${r*.45}Z" fill="#111"/><text y="${-r-r*.45}" text-anchor="middle" font-size="${(r*.55).toFixed(1)}" font-weight="700" font-family="${C.FONT}">N</text></g>`}
// freie Stelle in der Parzelle für die Nummer (nicht unter dem Gebäude)
function freePt(P,H){const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),sd=(p,Q)=>{let d=1e9;for(let i=0;i<Q.length;i++)d=Math.min(d,len(sub(p,segFoot(p,Q[i],Q[(i+1)%Q.length]))));return d};let best=C.labelPt(P),bd=-1;
 for(let i=1;i<20;i++)for(let j=1;j<20;j++){const p=[Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*i/20,Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*j/20];if(!inPoly(p,P)||(H.length>2&&inPoly(p,H)))continue;const d=Math.min(sd(p,P),H.length>2?sd(p,H):1e9);if(d>bd){bd=d;best=p}}return best}
function drawSit(){const g=G(),svg=C.svg,Wd=svg.clientWidth,Hd=svg.clientHeight,vp=INVP;INVP=false;const sc0=SC;if(vp)SC=C.scale;try{
 let o=`<rect width="${Wd}" height="${Hd}" fill="#fff"/>`;
 // Strassen
 for(const s of g.str)o+=`<polygon points="${PS(s.poly)}" fill="#fff" stroke="#111" stroke-width="${LW(.18)}"/>`+(s.name?tx(cen(s.poly),s.name,2.2,'text-anchor="middle" font-style="italic" fill="#444"'):'');
 for(const f of C.HOOKS.sitUnter||[])o+=f({W,PS,LW,Tm,Fs,vp})||'';
 if(!vp&&!C.PRINTING&&g.parz.length>2)o+=`<polygon data-parzgruen="1" points="${PS(g.parz)}" fill="#8fd18f" fill-opacity=".18" stroke="none" pointer-events="none"/>`;// Christian 22.12.2026: Parzelle am Bildschirm leicht grün, nicht im Druck// mod:umgebung Strassen (Achsen mit Breite) unter den Parzellen
 // Nachbarparzellen und Nachbargebäude
 g.nb.forEach((n,i)=>{const on=SSEL&&SSEL.k==='nb'&&SSEL.i===i;o+=`<polygon data-snb="${i}" points="${PS(n.poly)}" fill="${on?'#e8f1fd':'none'}" stroke="${on?'#0a84ff':'#111'}" stroke-width="${LW(.25)}" pointer-events="${vp?'none':'all'}"/>`+(n.nr?tx(n.lp||C.labelPt(n.poly),n.nr,2.6,'text-anchor="middle" font-weight="700" fill="#111" data-pnr="1"'):'')});
 for(const t of g.gebT||[])if(t.art==='bb'||t.art==='wb')o+=avTeil(t,PS,LW,Tm);for(const b of g.geb)o+=`<polygon points="${PS(b.poly)}" fill="#aaa" stroke="#111" stroke-width="${LW(.18)}"/>`;o+=avBeschr(g);/* AV: übrige Gebäudeteile (Vordach, Pergola), Unterstand, unterirdisch: gestrichelt wie im Katasterplan; Mauern, Treppen, Leitungen */for(const t of g.gebT||[])if(t.art!=='bb'&&t.art!=='wb')o+=avTeil(t,PS,LW,Tm);
 // Höhenlinien: gewachsen gestrichelt, ursprünglich strichpunktiert, neu voll
 const st=g.cstep||1;if(!vp&&!C.PRINTING){/* Höhenlinien nur am Bildschirm, im Druck wie Büropläne ohne (22.12.2026) */if(has('urs'))o+=contours('urs',st,'#9a7a4a',`${Tm(1.6)} ${Tm(.6)} ${Tm(.3)} ${Tm(.6)}`);if(has('gew'))o+=contours('gew',st,'#7a6a55',`${Tm(1.2)} ${Tm(.8)}`);if(has('neu'))o+=contours('neu',st,'#3d7a3d','');}
 // Zufahrt
 if(g.zuf.length>1){const w=(g.zufB||3)*C.pv.s;o+=`<polyline points="${PS(g.zuf)}" fill="none" stroke="#d9d4c7" stroke-width="${w.toFixed(1)}" stroke-linejoin="round" stroke-linecap="butt"/><polyline points="${PS(g.zuf)}" fill="none" stroke="#111" stroke-width="${LW(.18)}" stroke-dasharray="${Tm(1.5)} ${Tm(1)}"/>`;
  const a=g.zuf[g.zuf.length-2],b=g.zuf[g.zuf.length-1],u=sub(b,a),L=len(u)||1,A=W(b),U=[u[0]/L,-u[1]/L],h=Tm(3);o+=`<path d="M${A[0]} ${A[1]}l${(-U[0]*h+U[1]*h*.4).toFixed(1)} ${(-U[1]*h-U[0]*h*.4).toFixed(1)}M${A[0]} ${A[1]}l${(-U[0]*h-U[1]*h*.4).toFixed(1)} ${(-U[1]*h+U[0]*h*.4).toFixed(1)}" stroke="#111" stroke-width="${LW(.25)}" fill="none"/>`+tx(g.zuf[0],'Zufahrt',2.2,'fill="#333"')}
 // Bauparzelle
 if(g.parz.length>2){o+=`<polygon data-bauparz="1" points="${PS(g.parz)}" fill="none" stroke="#111" stroke-width="${LW(.25)}"/>`;
  if(!vp)g.parz.forEach((a,i)=>{const b=g.parz[(i+1)%g.parz.length],e=g.edges[i]||{},on=SSEL&&SSEL.k==='e'&&SSEL.i===i;o+=`<line class="grip" data-se="${i}" x1="${W(a)[0]}" y1="${W(a)[1]}" x2="${W(b)[0]}" y2="${W(b)[1]}" stroke="${on?'#0a84ff':e.t==='s'?'#8a8a8a':'transparent'}" stroke-opacity="${on?1:.35}" stroke-width="${on?4:10}" style="cursor:pointer"/>`});
  if(g.nr){const Hh=footHull(),fr=q=>{const dx=0.0026*SC*String(g.nr).length*.32+0.3,dy=0.0026*SC*.45+0.3;return![[-dx,-dy],[dx,-dy],[dx,dy],[-dx,dy],[0,0],[-dx,0],[dx,0]].some(d=>inPoly([q[0]+d[0],q[1]+d[1]],Hh))};/* Nummer nie unter dem Haus (Christian 22.12.2026: «514» halb verdeckt) */
  o+=tx(g.nrP&&fr(g.nrP)?g.nrP:freePt(g.parz,Hh),g.nr,2.6,'text-anchor="middle" font-weight="700" fill="#111" data-pnr="1"')}}
 // Gebäude aus dem Modell (Neubau rot), Umriss über alle Geschosse
 const UM=umriss();if(UM&&UM.length){const dP=U=>U.map(pg=>'M'+pg[0].map(q=>{const w=W(q);return w[0].toFixed(2)+' '+w[1].toFixed(2)}).join('L')+'Z').join('');
  /* Christian 24.12.2026 (Vorbild Gesuch Rudolfstetten): Neubau rot, leicht transparent, kräftige rote Linie; vorstehende Balkone heller mit eigener Linie; Attika dunkler und gestrichelt */
  const BK=balkonUmriss(),HV=BK.length?umriss(null,true):UM;
  o+=`<path d="${dP(UM)}" fill="#e10600" fill-opacity="0" stroke="none" data-sgeb="1" data-umriss="1" style="cursor:move"/>`;
  o+=`<path data-neubau="1" d="${dP(HV)}" fill="#e10600" fill-opacity=".38" stroke="#e10600" stroke-width="${LW(.5)}" stroke-linejoin="miter" pointer-events="none"/>`;
  if(BK.length)o+=`<path data-balkon="1" d="${dP(BK)}" fill="#e10600" fill-opacity=".16" stroke="#e10600" stroke-width="${LW(.25)}" stroke-linejoin="miter" pointer-events="none"/>`;
  const AT=attikaUmriss();if(AT)o+=`<path data-attika="1" d="${dP(AT)}" fill="#e10600" fill-opacity=".22" stroke="#e10600" stroke-width="${LW(.25)}" stroke-dasharray="${Tm(1.5)} ${Tm(.8)}" pointer-events="none"/>`}
 else{const pcs=footPieces();if(pcs.length){o+=`<g stroke="#e10600" stroke-width="${LW(.35)}" stroke-linejoin="miter" fill="none">${pcs.map(p=>`<polygon points="${PS(p)}"/>`).join('')}</g><g fill="#bdbdbd" data-sgeb="1" style="cursor:move">${pcs.map(p=>`<polygon points="${PS(p)}"/>`).join('')}</g>`}}
 for(const f of C.HOOKS.sitUeber||[])o+=f({W,PS,LW,Tm,Fs,vp})||'';// mod:autos Autos im Freien über Terrain und Zufahrt
 // Grenzabstände
 if(g.parz.length>2)for(const r of grenz()){const on=SSEL&&SSEL.k==='ga'&&SSEL.gi===r.gi;if(r.show.d>40&&!on)continue;if((r.aus||(r.dup&&r.m==='kurz'))&&!on)continue;if(r.aus&&vp)continue;const col=on?'#0a84ff':r.ok?'#111':'#d00';o+=dimLine(r.show.f,r.show.v,C.fm(r.show.d)+(r.req?` (min ${C.fm(r.req)}${r.t==='s'?' Str.':r.gross?' gr.':''})`:'')+(r.vor?` · ${r.vor.n} ${C.fm(r.vor.tief)} vor`+(/Strassenabstand/.test(r.vor.grund||'')?', zählt an der Strasse (§ 21 Abs. 3)':/zusammen/.test(r.vor.grund||'')?', Vorsprünge zusammen > 1/3, zählt (§ 21)':/keine Regel/.test(r.vor.grund||'')?', keine Regel erfasst, zählt':', zählt (§ 21 BauV)'):''),col,vp?null:r.gi)}// mod:umgebung je Grenze ein Mass, anwählbar
 // Höhenpunkte
 for(const k of ['urs','gew','neu'])(g.tp[k]||[]).forEach((p,i)=>{if(g.dtm&&g.dtm.kind===k&&g.dtm.n===g.tp[k].length||g.geoImp&&g.geoImp[k]&&g.geoImp[k].n===g.tp[k].length)return;if(k!=='neu'&&C.zhIn&&C.zhIn(p))return;// mod:zoomhoehe keine Höhenpunkte in Gebäuden
// mod:dtm DTM-Raster nur als Höhenlinien; mod:geometer beide importierten Terrains
 const q=W(p),on=SSEL&&SSEL.k==='tp'&&SSEL.t===k&&SSEL.i===i,c=on?'#0a84ff':k==='neu'?'#2d6a2d':k==='urs'?'#9a7a4a':'#555',r=Math.max(3,Tm(.8));
  o+=`<g data-stp="${k}:${i}"><path d="M${q[0]-r} ${q[1]}h${2*r}M${q[0]} ${q[1]-r}v${2*r}" stroke="${c}" stroke-width="${LW(.25)}"/>${vp?'':`<circle cx="${q[0]}" cy="${q[1]}" r="${r+3}" fill="transparent" class="grip"/>`}<text x="${k==='neu'?q[0]-r-1:q[0]+r+1}" y="${q[1]+(k==='urs'?Fs(1.6)+1:-2)}" text-anchor="${k==='neu'?'end':'start'}" font-size="${Fs(1.6).toFixed(1)}" font-family="${C.FONT}" fill="${c}" paint-order="stroke" stroke="#fff" stroke-width="2.5">${(k==='neu'?'n ':k==='urs'?'u ':'')+f2(p[2])}</text></g>`});
 // Koten: OK FB EG am Gebäude automatisch, eigene Koten aus dem Terrain
 const H=footHull();if(H.length){const c=cen(H);o+=koteSit(c,'OK FB EG ±0.00 = '+f2(g.ref+Z0())+(g.refProv?' provisorisch':''),false,null)}
 g.sk.forEach((s,i)=>{const t=tShow(s.p);o+=koteSit(s.p,t==null?'kein Terrain':f2(t+g.ref)+' m ü. M.',SSEL&&SSEL.k==='sk'&&SSEL.i===i,String(i))});
 // Nordpfeil und Titel
 /* Christian 24.12.2026: Nordpfeil zum Plankopf (Blatt: dort schon), am Bildschirm klein in fester Ecke statt über dem Plan */if(!vp&&!C.PRINTING)o+=nordpfeil(null,[Wd-34,58]);
 if(!vp&&!g.parz.length)o+=`<text class="hint" x="${Wd/2}" y="40" text-anchor="middle" font-family="${C.FONT}" font-size="14" fill="#555">Rechts «Parzelle zeichnen» wählen oder LV95-Koordinaten einfügen.</text>`;
 // Entwurf beim Zeichnen
 if(DR.length&&!vp){const pts=HOV?DR.concat([HOV]):DR;o+=`<polyline class="grip" points="${PS(pts)}" fill="none" stroke="#0a84ff" stroke-width="2" stroke-dasharray="6 4"/>`+DR.map(p=>{const q=W(p);return`<circle class="grip" cx="${q[0]}" cy="${q[1]}" r="4" fill="#fff" stroke="#0a84ff" stroke-width="2"/>`}).join('')}
 if(!vp&&g.parz.length&&SSEL&&SSEL.k==='e')g.parz.forEach((p,i)=>{const q=W(p);o+=`<circle class="grip" data-sv="${i}" cx="${q[0]}" cy="${q[1]}" r="6" fill="#fff" stroke="#0a84ff" stroke-width="2.5" style="cursor:move"/>`});
 svg.innerHTML=o;$('#plbl').textContent='Situation · 1:'+SC+(g.o?' · LV95':'')}finally{SC=sc0}}

/* ---------- Schnitt und Fassade: Terrainlinien, Höhen nach IVHB, Koten ---------- */
const evKey=()=>C.viewMode==='schnitt'?'s':'a:'+(C.M.ans||'sued');
function evGeo(D){const E=D.E,U=q=>dot(sub(q,E.O),E.u);let d0=0;if(!E.cut){const ds=D.items.filter(i=>i.t==='f').map(i=>i.d);d0=ds.length?Math.min(...ds):60}
 let u0=1e9,u1=-1e9,b0=1e9,b1=-1e9;D.items.concat(D.cuts).forEach(i=>{if(i.u0===undefined)return;u0=Math.min(u0,i.u0);u1=Math.max(u1,i.u1);if(!i.fz/* mod:autos: Auto ist kein Gebäude */&&i.z0!==undefined&&i.z0<0.3&&i.z1>-0.6){b0=Math.min(b0,i.u0);b1=Math.max(b1,i.u1)}});
 if(b0>b1){b0=u0;b1=u1}const P=u=>add(add(E.O,mul(E.u,u)),mul(E.v,d0));return{E,U,P,u0,u1,b0,b1}}
function prof(kind,Q,a,b){const st=Math.max(.1,(b-a)/240),out=[];for(let u=a;u<=b+1e-6;u+=st)out.push([u,hAt(kind,Q.P(u))-G().ref]);return out}
const PZ=ps=>ps.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
const erdF=()=>C.scale<=50&&C.viewMode==='schnitt'&&C.HATCH.erd?C.fillOf('erd'):'#eef1e8';// mod:werk50 Erdreich im Werkplan braun schraffiert
function earth(pr){if(pr.length<2)return'';return`<polygon points="${PZ([...pr,...pr.slice().reverse().map(q=>[q[0],q[1]-0.5])])}" fill="${erdF()}" stroke="none"/>`}
// vor dem Gebäude (nur Schnitt): Erdreich und neues Terrain ausserhalb des Gebäudes
function elevGround(D){const k=showKind();if(!k)return'';if(!D.E.cut)return'<g data-terr="spaeter"/>';const Q=evGeo(D),a=Q.u0-4,b=Q.u1+4,pr=prof(k,Q,a,b),zb=Math.min(...pr.map(q=>q[1]))-0.8;
 const L=pr.filter(q=>q[0]<=Q.b0+1e-6),R=pr.filter(q=>q[0]>=Q.b1-1e-6);if(L.length)L.push([Q.b0,hAt(k,Q.P(Q.b0))-G().ref]);if(R.length)R.unshift([Q.b1,hAt(k,Q.P(Q.b1))-G().ref]);
 return[L,R].map(s=>earth(s,zb)+(s.length>1?`<polyline points="${PZ(s)}" fill="none" stroke="#111" stroke-width="${C.lw(.5)}"/>`:'')).join('')}
function vDim(u,z0,z1,txt,col,side){const A=C.W2S([u,z0]),B=C.W2S([u,z1]),t=C.T(1.2),fs=Math.max(10,C.T(2.2));
 // Text nicht über den Geschosskoten (±0.00, +2.80 …): von der Mitte aus die nächste freie Stelle an der Masslinie
 const m=(A[1]+B[1])/2,hb=txt.length*fs*.29+2,K=C.M.levels.map(l=>C.W2S([u,l.z])[1]),frei=y=>y-hb>B[1]&&y+hb<A[1]&&K.every(k=>y+hb<k-fs*2||y-hb>k+3);let y=m;for(let d=0;d<Math.abs(A[1]-B[1])/2;d+=2){if(frei(m-d)){y=m-d;break}if(frei(m+d)){y=m+d;break}}
 return`<g data-ivhb="1"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${col}" stroke-width="${C.lw(.18)}"/>`+[A,B].map(P=>`<line x1="${P[0]-t}" y1="${P[1]+t}" x2="${P[0]+t}" y2="${P[1]-t}" stroke="${col}" stroke-width="${C.lw(.35)}"/><line x1="${P[0]-2*t}" y1="${P[1]}" x2="${P[0]+2*t}" y2="${P[1]}" stroke="${col}" stroke-width="${C.lw(.13)}"/>`).join('')+
 `<text transform="translate(${A[0]+side*fs*.9} ${y}) rotate(-90)" text-anchor="middle" font-size="${fs}" font-family="${C.FONT}" fill="${col}">${C.esc(txt)}</text></g>`}
function koteElev(u,z,txt,sel,id){const c=C.W2S([u,z]),s=Math.max(5,C.T(1.4)),fs=Math.max(10,C.T(2.2));return`<g data-ek="${id}" style="cursor:pointer"><path d="M${c[0]-s} ${c[1]-s*1.5}h${2*s}l${-s} ${s*1.5}z" fill="${sel?'#0a84ff':'#111'}"/><line x1="${c[0]-s*1.5}" y1="${c[1]}" x2="${c[0]+s*6}" y2="${c[1]}" stroke="${sel?'#0a84ff':'#111'}" stroke-width="${C.lw(.18)}"/><text x="${c[0]+s*1.4}" y="${c[1]-s*.5}" font-size="${fs}" font-family="${C.FONT}" fill="${sel?'#0a84ff':'#111'}">${C.esc(txt)}</text></g>`}
function ekZ(k,Q){if(k.src==='t'){const s=showKind();if(s)return hAt(s,Q.P(k.u))-G().ref}if(k.src==='lv'){const l=C.lvOf(k.lv);if(l)return l.z}return k.z}
function elevErd(D){const k=showKind();if(!k||D.E.cut)return'';const Q=evGeo(D),pr=prof(k,Q,Q.u0-4,Q.u1+4);return earth(pr)+`<polyline points="${PZ(pr)}" fill="none" stroke="#111" stroke-width="${C.lw(.5)}"/>`}
// Umriss des Terrains zum Anwählen (mod:bearbeiten): Oberkante und 50 cm Erdreich darunter, im Schnitt nur ausserhalb des Gebäudes
C.gelBand=D=>{const Q=evGeo(D),k=showKind(),a=Q.u0-4,b=Q.u1+4,z=-.22,pr=k?prof(k,Q,a,b):[[a,z],[b,z]],T=D.E.cut?(k?[pr.filter(q=>q[0]<=Q.b0),pr.filter(q=>q[0]>=Q.b1)]:[[[a,z],[Q.b0,z]],[[Q.b1,z],[b,z]]]):[pr];
 return T.filter(L=>L.length>1).map(L=>[...L,...L.slice().reverse().map(q=>[q[0],q[1]-.5])])};
function elevTer(D){const k=showKind();if(!k)return null;const Q=evGeo(D),r=G().ref;return u=>hAt(k,Q.P(u))-r}
function elevDraw(D){const g=G(),Q=evGeo(D),k=showKind(),a=Q.u0-4,b=Q.u1+4;let o='';const fs=Math.max(9,C.T(1.8)),lu=Q.u0-2.6;let nl=0;
 const lab=(kind,t,col,dn)=>{const z=hAt(kind,Q.P(lu))-g.ref,p=C.W2S([lu,z]);nl++;return`<text x="${p[0]}" y="${p[1]+fs*1.15*nl}" font-size="${fs}" font-family="${C.FONT}" fill="${col}" paint-order="stroke" stroke="#fff" stroke-width="2.5">${t}</text>`};
 if(k){o+=lab(k,k==='neu'?'neues Terrain':TNE[k],'#111')}
 if(has('gew')&&k!=='gew'){const pr=prof('gew',Q,a,b);o+=`<polyline points="${PZ(pr)}" fill="none" stroke="#444" stroke-width="${C.lw(.25)}" stroke-dasharray="${C.T(2)} ${C.T(1)}"/>`+lab('gew','gewachsenes Terrain','#444',1)}
 if(has('urs')){const pr=prof('urs',Q,a,b);o+=`<polyline points="${PZ(pr)}" fill="none" stroke="#7a5a2a" stroke-width="${C.lw(.25)}" stroke-dasharray="${C.T(3)} ${C.T(.8)} ${C.T(.4)} ${C.T(.8)}"/>`+lab('urs','urspr. gewachsenes Terrain','#7a5a2a',1)}
 // Fassaden- und Gesamthöhe nach IVHB gegen das massgebende Terrain (links neben den Koten, Hilfslinien zum Messort)
 const RG=C.roofGeo(),M=C.M,top=M.levels[M.levels.length-1],zR=p=>RG?RG.zAt(p[0],p[1]):top.z+top.h,mx=bnoMax(hoehen()),src=massKind();
 if(Q.b1>Q.b0){const sat=RG&&RG.typ==='sattel',across=sat&&Math.abs(dot(Q.E.u,RG.X?[0,1]:[1,0]))>0.7,uF=Q.u0-1.95,uG=Q.u0-2.45,hl=(u0,u1,z)=>{const A=C.W2S([u0,z]),B=C.W2S([u1,z]);return`<line data-ivhl="1" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#0a5a8a" stroke-width="${C.lw(.13)}" stroke-dasharray="${C.T(.8)} ${C.T(.8)}"/>`};
  const HH=hoehen();let tf=null;if(!D.E.cut||!sat||across){/* eine Rechnung (hoehen): Schnitt = Fassadenhöhe des Gebäudes, Fassade = höchste Stelle dieser Fassade */let e=HH&&HH.fh;if(HH&&!D.E.cut&&HH.fhE.length){const ar=HH.fhE.reduce((s,x)=>s+x.a[0]*x.b[1]-x.b[0]*x.a[1],0),sg=ar>0?1:-1,f=HH.fhE.filter(x=>{const u=sub(x.b,x.a),L=len(u),n=[sg*u[1]/L,-sg*u[0]/L];return dot(n,D.E.v)<-0.7});if(f.length)e=f.reduce((m,x)=>x.h>m.h?x:m)}
  const ub=e?Math.min(Q.b1,Math.max(Q.b0,Q.U(e.p))):Q.b0,fh=e?e.z:fhZ()(Q.P(Q.b0+0.05));tf=e?e.t:tMass(Q.P(Q.b0));const vf=fh-tf;o+=hl(uF,ub,tf)+hl(uF,ub,fh)+vDim(uF,tf,fh,'FH '+C.fm(vf)+(mx.fh!=null?' (max '+C.fm(mx.fh)+')':''),mx.fh!=null&&vf>mx.fh+0.005?'#d00':'#0a5a8a',-1)}
  let ur=Q.b0,zt=RG?RG.zF:top.z+top.h;if(across){const rp=RG.X?[(RG.s0+RG.s1)/2,RG.cm]:[RG.cm,(RG.s0+RG.s1)/2];ur=Q.U(rp)}
  if(HH&&HH.gh&&!sat){zt=HH.gh.z;ur=Math.min(Q.b1,Math.max(Q.b0,Q.U(HH.gh.p)))}const tg=HH&&HH.gh?HH.gh.z-HH.gh.h:tMass(Q.P(ur)),vg=zt-tg;o+=hl(uG,ur,tg)+hl(uG,ur,zt)+vDim(uG,tg,zt,'GH '+C.fm(vg)+(mx.gh!=null?' (max '+C.fm(mx.gh)+')':''),mx.gh!=null&&vg>mx.gh+0.005?'#d00':'#0a5a8a',-1);
  const t=C.W2S([uG,zt+0.35]);o+=`<text x="${t[0]}" y="${t[1]}" font-size="${Math.max(9,C.T(1.6))}" font-family="${C.FONT}" fill="#0a5a8a">IVHB gegen ${src?TNE[src]:'Annahme Terrain −0.22'}</text>`}
 // Höhenkoten
 const vk=evKey();for(const kk of g.koten.filter(x=>x.v===vk)){const z=ekZ(kk,Q);o+=koteElev(kk.u,z,rel(z)+' / '+f2(z+g.ref),KSEL===kk.id,kk.id)}
 if(EKMODE)o+=`<text class="hint" x="${C.svg.clientWidth/2}" y="60" text-anchor="middle" font-size="14" fill="#0a84ff" font-family="${C.FONT}">Kote setzen: auf die Höhe klicken (rastet auf Geschoss, Traufe, First, Terrain) · Esc beendet</text>`;
 return o}

/* ---------- Grundriss: Höhenkoten ---------- */
let KSEL=null,EKMODE=false;
(C.HOOKS.toolAnsicht=C.HOOKS.toolAnsicht||[]).push(t=>{EKMODE=t==='kote';if(!EKMODE)return null;setTimeout(()=>C.say('Kote setzen: auf die Höhe klicken. Esc beendet.'));return'sel'});// mod:messen Werkzeug «Kote» bleibt in Schnitt und Fassade
function kVal(k){const lv=C.lvOf(k.lv)||C.M.levels[0];{const kb=C.koteBelag&&C.koteBelag(k.lv,k.p);if(kb)return kb}/* mod:beschr7 auf Terrasse/Loggia: OK Belag an dieser Stelle */if(C.M.rooms.some(r=>r.lv===k.lv&&inPoly(k.p,r.poly)))return{z:lv.z,t:'OK FB'};const t=tShow(k.p);if(t!=null)return{z:t,t:'Terrain'};return{z:lv.z,t:'OK FB'}}
function planDraw(lv){const g=G();let o='';for(const k of g.koten.filter(x=>x.lv===lv&&x.p)){const v=kVal(k),q=C.W2S(k.p),r=Math.max(5,C.T(1.3)),on=KSEL===k.id,col=on?'#0a84ff':'#111',fs=Math.max(10,C.T(2.2));
  o+=`<g data-hk="${k.id}" style="cursor:pointer"><circle cx="${q[0]}" cy="${q[1]}" r="${r}" fill="#fff" stroke="${col}" stroke-width="${C.lw(.25)}"/><path d="M${q[0]} ${q[1]-r}A${r} ${r} 0 0 1 ${q[0]+r} ${q[1]}L${q[0]} ${q[1]}Z M${q[0]} ${q[1]+r}A${r} ${r} 0 0 1 ${q[0]-r} ${q[1]}L${q[0]} ${q[1]}Z" fill="${col}"/><text x="${q[0]+r*1.5}" y="${q[1]-r*.3}" font-size="${fs}" font-family="${C.FONT}" fill="${col}">${rel(v.z)}</text><text x="${q[0]+r*1.5}" y="${q[1]+fs*.9}" font-size="${fs*.8}" font-family="${C.FONT}" fill="#555">${v.t} ${f2(v.z+g.ref)}</text></g>`}
 return o}

/* ---------- 3D: Geländefläche statt flacher Bodenscheibe ---------- */
let TG=null;
let ZC=null;
function build3(){const T=C.THREE,sc=C.scene;if(TG){sc.remove(TG);TG.traverse(o=>{if(o.geometry)o.geometry.dispose()});TG=null}const k=showKind();C.ground.visible=!k;if(!k)return;
 const g=G(),P=[...g.parz,...g.tp[k].map(p=>[p[0],p[1]]),...footHull()];const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs)-4,x1=Math.max(...xs)+4,y0=Math.min(...ys)-4,y1=Math.max(...ys)+4;
 const st=Math.max(.5,Math.max(x1-x0,y1-y0)/60),nx=Math.ceil((x1-x0)/st),ny=Math.ceil((y1-y0)/st),H=footHull(),Z=[];
 /* Höhenraster zwischenspeichern: ändert sich nur mit dem Gelände, nicht beim Zeichnen (Christian 22.12.2026: «dauert recht lange») */
 const zk=tinOf(k).key+'|'+k+'|'+[x0,y0,st,nx,ny,g.ref].map(v=>(+v).toFixed(3)).join(',');
 if(ZC&&ZC.k===zk){for(let j=0;j<=ny;j++)Z[j]=ZC.Z[j]}else{for(let j=0;j<=ny;j++){Z[j]=[];for(let i=0;i<=nx;i++)Z[j][i]=hAt(k,[x0+i*st,y0+j*st])-g.ref}ZC={k:zk,Z}}
 const pos=[],uv=[],v=(i,j)=>{const x=x0+i*st,y=y0+j*st,q=C.T3(x,y,Z[j][i]);pos.push(q.x,q.y,q.z);uv.push(x/4,y/4)};
 // mod:huelle Gebäude genau aussparen (auch Innenecken), Randzellen fein unterteilt
 const UM=umriss(null,'hoch')/* Loggia/Balkon nicht aussparen: ein auskragender Balkon steht nicht im Terrain (Christian 25.12.2026, Loch unter dem Balkon 911) */,vz=(x,y,z)=>{const q=C.T3(x,y,z);pos.push(q.x,q.y,q.z);uv.push(x/4,y/4)};
 /* exakt: Aussparung = Hausumriss aus den Wandkanten (Christian 22.12.2026: Zacken, Loch im Terrain); Randzellen = Zelle minus Umriss, trianguliert */
 const IN=UM?q=>UM.length>0&&inUmriss(q,UM):C.huelleIn?q=>C.huelleIn(q):q=>H.length&&inPoly(q,H);
 let UB=null;if(UM&&UM.length){const a=UM.flat(2);UB=[Math.min(...a.map(q=>q[0])),Math.min(...a.map(q=>q[1])),Math.max(...a.map(q=>q[0])),Math.max(...a.map(q=>q[1]))]}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const c=[[x0+i*st,y0+j*st],[x0+(i+1)*st,y0+j*st],[x0+(i+1)*st,y0+(j+1)*st],[x0+i*st,y0+(j+1)*st]];
  if(UB&&PCL){if(c[2][0]<UB[0]||c[0][0]>UB[2]||c[2][1]<UB[1]||c[0][1]>UB[3]){v(i,j);v(i+1,j);v(i+1,j+1);v(i,j);v(i+1,j+1);v(i,j+1);continue}
   let rest;try{rest=PCL.difference([[[...c,c[0]]]],UM.map(pg=>pg.map(R=>[...R,R[0]])))}catch(e){rest=null}
   if(rest){const zb=(x,y)=>{const a=(x-c[0][0])/st,b=(y-c[0][1])/st;return Z[j][i]*(1-a)*(1-b)+Z[j][i+1]*a*(1-b)+Z[j+1][i+1]*a*b+Z[j+1][i]*(1-a)*b};
    for(const pg of rest){const ring=R=>R.slice(0,-1).map(q=>new T.Vector2(q[0],q[1])),O=ring(pg[0]),Hs=pg.slice(1).map(ring),all=[...O,...Hs.flat()];let F=[];try{F=T.ShapeUtils.triangulateShape(O,Hs)}catch(e){F=[]}
     for(const f of F)for(const k of f){const q=all[k];vz(q.x,q.y,zb(q.x,q.y))}}continue}}
  const ins=c.map(IN);if(ins.every(Boolean))continue;
  const mid=IN([x0+(i+.5)*st,y0+(j+.5)*st]);if(!C.huelleIn||(!ins.some(Boolean)&&!mid)){v(i,j);v(i+1,j);v(i+1,j+1);v(i,j);v(i+1,j+1);v(i,j+1);continue}
  const n=6,zb=(a,b)=>Z[j][i]*(1-a)*(1-b)+Z[j][i+1]*a*(1-b)+Z[j+1][i+1]*a*b+Z[j+1][i]*(1-a)*b;
  for(let b=0;b<n;b++)for(let a=0;a<n;a++){const A0=a/n,A1=(a+1)/n,B0=b/n,B1=(b+1)/n,X=t=>x0+(i+t)*st,Y=t=>y0+(j+t)*st;if(IN([X((A0+A1)/2),Y((B0+B1)/2)]))continue;
   vz(X(A0),Y(B0),zb(A0,B0));vz(X(A1),Y(B0),zb(A1,B0));vz(X(A1),Y(B1),zb(A1,B1));vz(X(A0),Y(B0),zb(A0,B0));vz(X(A1),Y(B1),zb(A1,B1));vz(X(A0),Y(B1),zb(A0,B1))}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 let m;if(C.viz){try{m=new T.MeshStandardMaterial({map:C.vizTex().gras,roughness:1,side:T.DoubleSide})}catch(e){}}if(!m)m=new T.MeshLambertMaterial({color:0xc9d8ad,side:T.DoubleSide});/* kräftiger: Gelände in der Übersicht lesbar */
 TG=new T.Group();TG.name='gelaende';const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;TG.add(mesh);
 // Parzellengrenze als Linie auf dem Terrain
 if(g.parz.length>2){const lp=[];g.parz.concat([g.parz[0]]).forEach((p,i,a)=>{if(!i)return;const q0=a[i-1],L=len(sub(p,q0)),n=Math.max(1,Math.ceil(L/1));for(let s=0;s<n;s++){const A=add(q0,mul(sub(p,q0),s/n)),B=add(q0,mul(sub(p,q0),(s+1)/n));for(const Q of [A,B]){const q=C.T3(Q[0],Q[1],hAt(k,Q)-g.ref+0.03);lp.push(q.x,q.y,q.z)}}});
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));TG.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0xb03020})))}
 sc.add(TG)}

/* ---------- Eingaben: Höhe am Ort eintippen ---------- */
function askH(px,py,val,cb){let b=$('#gelin');if(!b){b=document.createElement('div');b.id='gelin';b.style.cssText='position:absolute;z-index:20;background:#fff;border:1px solid #0a84ff;border-radius:8px;padding:4px 6px;box-shadow:0 4px 14px #0002;font-size:12px';$('#view').appendChild(b)}
 const r=C.svg.getBoundingClientRect(),v=$('#view').getBoundingClientRect();b.style.left=(r.left-v.left+px+10)+'px';b.style.top=(r.top-v.top+py-10)+'px';b.style.display='block';
 b.innerHTML=`Höhe m ü. M. <input id="gelinp" type="text" value="${val}" style="width:80px;border:1px solid #ccc;border-radius:5px;padding:2px 4px">`;const i=$('#gelinp');i.focus();i.select();
 const done=ok=>{b.style.display='none';if(ok){const h=parseFloat(String(i.value).replace(',','.').replace(/[’']/g,''));if(isFinite(h))cb(h);else C.say('Keine gültige Höhe.')}};
 i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')done(true);if(e.key==='Escape')done(false)};i.onblur=()=>{if(b.style.display!=='none')done(true)}}

/* ---------- Situation: Bedienung ---------- */
const SM={sel:'Wählen',parz:'Parzelle zeichnen',nb:'Nachbarparzelle',str:'Strasse',zuf:'Zufahrt',gew:'Höhenpunkt gewachsen',urs:'Höhenpunkt ursprünglich',neu:'Höhenpunkt neu',sk:'Kote'};
const SMH={sel:'Grenze anklicken = Typ und Abstand · Punkt ziehen · Gebäude ziehen = Lage auf der Parzelle · leere Fläche ziehen = verschieben',parz:'Ecken der Parzelle anklicken · Enter oder Doppelklick schliesst · Esc bricht ab',nb:'Ecken der Nachbarparzelle anklicken · Enter schliesst',str:'Umriss der Strasse anklicken · Enter schliesst',zuf:'Achse der Zufahrt anklicken (von der Strasse zum Haus) · Enter beendet',gew:'Punkt anklicken, Höhe eintippen, Enter',urs:'Punkt anklicken, Höhe eintippen (Geometer, ursprünglich), Enter',neu:'Punkt anklicken, Höhe des neuen Terrains eintippen, Enter',sk:'Punkt anklicken: Kote aus dem Terrain'};
function setMode(m){MODE=m;DR=[];HOV=null;C.say(SM[m]+': '+SMH[m]);C.renderProps();C.renderPlan()}
function snapS(p){const g=G(),tol=8/C.pv.s;let best=null,bd=tol;const cand=[...g.parz,...g.nb.flatMap(n=>n.poly),...g.str.flatMap(n=>n.poly),...footHull(),...DR];for(const q of cand){const d=len(sub(q,p));if(d<bd){bd=d;best=q}}if(best)return[best[0],best[1]];const s=C.gs();return[Math.round(p[0]/s)*s,Math.round(p[1]/s)*s]}
function finishDR(){const g=G();if(MODE==='zuf'){if(DR.length<2)return C.say('Mindestens zwei Punkte.');g.zuf=DR.slice();DR=[];C.commit();C.say('Zufahrt gezeichnet.');return}
 if(DR.length<3)return C.say('Mindestens drei Ecken.');const P=area(DR)<0?DR.slice().reverse():DR.slice();
 if(MODE==='parz'){g.parz=P;g.edges=P.map(()=>({t:'n'}));DR=[];C.commit();C.say('Parzelle gezeichnet ('+C.fm(Math.abs(area(P)))+' m²). Grenze anklicken: Nachbar oder Strasse, grosser Abstand. Die Grenzabstände prüft das Programm laufend.');setMode('sel')}
 else if(MODE==='nb'){g.nb.push({poly:P,nr:''});DR=[];C.commit();C.say('Nachbarparzelle erfasst. Nummer rechts eintragen.');SSEL={k:'nb',i:g.nb.length-1};C.renderProps()}
 else if(MODE==='str'){g.str.push({poly:P,name:'Strasse'});DR=[];C.commit();C.say('Strasse erfasst.')}}
function hitS(e){const t=document.elementFromPoint(e.clientX,e.clientY);if(!t||!t.closest)return null;const q=s=>t.closest('['+s+']');
 let x;if((x=q('data-sv')))return{k:'v',i:+x.dataset.sv};if((x=q('data-stp'))){const [k,i]=x.dataset.stp.split(':');return{k:'tp',t:k,i:+i}}if((x=q('data-sk'))&&x.dataset.sk!=='')return{k:'sk',i:+x.dataset.sk};if((x=q('data-gaix')))return{k:'ga',gi:+x.dataset.gaix};/* mod:umgebung */if((x=q('data-se')))return{k:'e',i:+x.dataset.se};if((x=q('data-sgeb')))return{k:'geb'};if((x=q('data-snb')))return{k:'nb',i:+x.dataset.snb};return null}
let GADBL=null;
function sitDown(e,p){const g=G();const ae=document.activeElement;if(ae&&ae!==document.body&&ae.id!=='gelinp')ae.blur();C.svg.setPointerCapture(e.pointerId);if(e.button===2&&e.target.closest&&e.target.closest('[data-gaix]'))return true;{const gx=e.button===0&&e.target.closest&&e.target.closest('[data-gaix]');/* Doppelklick aufs Grenzabstandsmass: Abstand eintippen (der erste Klick zeichnet neu, darum eigene Erkennung) */
 if(gx){const now=Date.now(),k=gx.dataset.gaix;if(GADBL&&GADBL.k===k&&now-GADBL.t<450){GADBL=null;setTimeout(()=>C.inlineEdit&&C.inlineEdit('ga:'+k+':d'),30);return true}GADBL={k,t:now}}}/* mod:umgebung Rechtsklick auf Grenzabstand = Menü */if(e.button===1||e.button===2){PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy};return true}
 if(['parz','nb','str','zuf'].includes(MODE)){const s=snapS(p);if(DR.length>2&&MODE!=='zuf'&&len(sub(s,DR[0]))<1e-6){finishDR();return true}DR.push(s);C.renderPlan();return true}
 if(['gew','urs','neu'].includes(MODE)){const s=snapS(p),r=C.svg.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,pre=hAt(MODE,s)??hAt(showKind()||'gew',s);const m=MODE;ASK=()=>askH(x,y,pre!=null?f2(pre):f2(g.ref-0.2),h=>{g.tp[m].push([s[0],s[1],h]);C.commit();C.say('Höhenpunkt '+TN[m]+' '+f2(h)+' m ü. M. gesetzt.')});return true}
 if(MODE==='sk'){g.sk.push({p:snapS(p)});C.commit();return true}
 const h=hitS(e);
 if(h&&h.k==='v'){DRAG={k:'v',i:h.i};return true}
 if(h&&h.k==='tp'){SSEL=h;DRAG={k:'tp',t:h.t,i:h.i};C.renderProps();C.renderPlan();return true}
 if(h&&h.k==='sk'){SSEL=h;DRAG={k:'sk',i:h.i};C.renderProps();C.renderPlan();return true}
 if(h&&h.k==='e'){SSEL=h;C.renderProps();C.renderPlan();return true}
 if(h&&h.k==='ga'){SSEL=h;C.renderProps();C.renderPlan();const r=grenz().find(x=>x.gi===h.gi);if(r)C.say(gaText(r)+' Rechtsklick: an Fassade oder Ecke messen, ausblenden.');return true}// mod:umgebung
 if(h&&h.k==='nb'){SSEL=h;C.renderProps();C.renderPlan();return true}
 if(h&&h.k==='geb'&&(g.parz.length||g.nb.length)){DRAG={k:'geb',p0:p,last:[0,0],H0:footHull().map(q=>q.slice()),P0:g.parz.map(q=>q.slice()),ga:+((g.bno||{}).gak)||0};return true}
 const had=SSEL;SSEL=null;PAN={x:e.clientX,y:e.clientY,cx:C.pv.cx,cy:C.pv.cy,click:true};C.renderProps();if(had)C.renderPlan();/* mod:umgebung Auswahl weg auch im Plan */return true}
// mod:projektnord Projekt einsetzen (Christian 21.12.2026): Gebäude ziehen fängt mit einer Ecke an Grenzpunkt, Grenzlinie oder
// Grenzabstandslinie (kleiner Grenzabstand der Zone, nach innen); Shift = ohne Fang. Grenzabstände werden dabei laufend gemessen.
function fangGeb(d,D,e){D.fang=null;if(e&&e.shiftKey)return d;const P=D.P0,Hh=D.H0;if(!P||P.length<3||!Hh||!Hh.length)return d;const tol=10/C.pv.s;
 let best=null;const nimm=(k,v,t)=>{const l=len(v);if(l<tol&&(!best||l<best.l-1e-9||(Math.abs(l-best.l)<1e-9&&k<best.k)))best={k,l,v,t}};
 for(const h of Hh){const q=add(h,d);for(const pp of P)nimm(0,sub(pp,q),'Grenzpunkt')}
 if(!best){const ccw=(()=>{let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}return A>0})();
  for(const h of Hh){const q=add(h,d);for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],v=sub(b,a),L=len(v);if(L<.5)continue;const u=[v[0]/L,v[1]/L],n=ccw?[-u[1],u[0]]:[u[1],-u[0]];
   for(const [off,t] of [[0,'Grenzlinie'],...(D.ga>0?[[D.ga,'Grenzabstand '+D.ga.toFixed(2)+' m']]:[])]){const a2=add(a,mul(n,off)),w=sub(q,a2),s0=w[0]*u[0]+w[1]*u[1];if(s0<-tol||s0>L+tol)continue;const dn=w[0]*n[0]+w[1]*n[1];nimm(off?2:1,mul(n,-dn),t)}}}}
 if(!best)return d;D.fang=best.t;return add(d,best.v)}
function sitMove(e,p){const g=G();if(PAN){const dx=-(e.clientX-PAN.x)/C.pv.s,dy=(e.clientY-PAN.y)/C.pv.s,q=C.SROT?RT([dx,dy],-C.SROT):[dx,dy];/* mod:projektnord Situation nach Norden gedreht */C.pv.cx=PAN.cx+q[0];C.pv.cy=PAN.cy+q[1];C.sichtNeu();return true}
 if(DRAG){const s=C.gs(),sn=q=>[Math.round(q[0]/s)*s,Math.round(q[1]/s)*s];if(DRAG.k==='v')g.parz[DRAG.i]=snapS(p);if(DRAG.k==='tp'){const q=g.tp[DRAG.t][DRAG.i],r=sn(p);q[0]=r[0];q[1]=r[1]}if(DRAG.k==='sk')g.sk[DRAG.i].p=sn(p);
  if(DRAG.k==='geb'){const d=fangGeb(sn(sub(p,DRAG.p0)),DRAG,e),dd=sub(d,DRAG.last);if(len(dd)>0){siteMove(mul(dd,-1));DRAG.last=d;C.say('Grenzabstände: '+grenz().map(r=>'G'+(r.gi+1)+' '+C.fm(r.d)+(r.ok?'':' (min '+C.fm(r.req)+')')).join(' · '))}}DRAG.moved=true;C.renderPlan();return true}
 if(DR.length){HOV=snapS(p);C.renderPlan()}return true}
let ASK=null;
function sitUp(){if(ASK){const f=ASK;ASK=null;setTimeout(f,0)}if(DRAG&&DRAG.moved){C.commit();if(DRAG.k==='geb'){const r=grenz(),bad=r.filter(x=>!x.ok);C.say((DRAG.fang?'Gebäude an '+DRAG.fang+' gefangen. ':'')+(r.length?(bad.length?`Grenzabstand zu knapp: ${bad.length} von ${r.length} Grenzen (rot).`:`Alle Grenzabstände eingehalten (${r.length} Grenzen).`):''))}}DRAG=null;PAN=null;return true}
function sitKey(e,k){if(k==='enter'&&DR.length){finishDR();return true}if(k==='escape'){if(DR.length){DR=[];HOV=null;C.renderPlan()}else if(MODE!=='sel')setMode('sel');else{SSEL=null;C.renderProps();C.renderPlan()}return true}
 if((k==='delete'||k==='backspace')&&SSEL&&SSEL.k==='ga'){gaSet(SSEL.gi,{aus:true});return true}// mod:umgebung
 if((k==='delete'||k==='backspace')&&SSEL){const g=G();if(SSEL.k==='tp')g.tp[SSEL.t].splice(SSEL.i,1);else if(SSEL.k==='sk')g.sk.splice(SSEL.i,1);else if(SSEL.k==='nb')g.nb.splice(SSEL.i,1);else return true;SSEL=null;C.commit();return true}
 return false}

/* ---------- Tabellen, LV95, DXF, swissALTI3D ---------- */
function nums(t){return String(t).split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{const v=l.replace(/[’']/g,'').replace(/(\d),(\d{1,3})(?!\d)/g,(m,a,b)=>l.includes('\t')||l.includes(';')||/\s/.test(l)?a+'.'+b:m).split(/[\s;\t,]+/).map(Number).filter(x=>isFinite(x));return v}).filter(v=>v.length>=2)}
// Spalten: [Nr] E N [H]  (LV95 ab 2'000'000 / 1'000'000) oder x y [h] lokal
function rowsToPts(rows){const out=[];let lv=false;for(let v of rows){if(v.length>=4||(v.length===3&&v[0]<1e5&&v[1]>1e6))v=v.slice(v.length===3?1:1);const [a,b,h]=v;if(a>1e6&&b>1e6){lv=true;out.push({E:[a,b],h})}else out.push({L:[a,b],h})}return{out,lv}}
function pasteParz(txt){const {out,lv}=rowsToPts(nums(txt));if(out.length<3)return'Mindestens drei Punkte (je Zeile E N, z. B. 2668164.30 1251134.35).';const g=G();
 if(lv){setOrigin(out.map(q=>q.E));g.parz=out.map(q=>toLoc(q.E))}else g.parz=out.map(q=>q.L);if(area(g.parz)<0)g.parz.reverse();g.edges=g.parz.map(()=>({t:'n'}));C.commit();fitSit();C.renderPlan();return'Parzelle mit '+g.parz.length+' Ecken eingefügt ('+C.fm(Math.abs(area(g.parz)))+' m²)'+(lv?', Lage LV95.':'.')}
function pasteH(txt,kind){const {out}=rowsToPts(nums(txt));const g=G();const pts=out.filter(q=>q.h!=null&&isFinite(q.h));if(!pts.length)return'Keine Höhen gefunden (je Zeile E N H oder x y h).';
 if(pts.some(q=>q.E)){if(!g.o)setOrigin(pts.filter(q=>q.E).map(q=>q.E))}pts.forEach(q=>{const L=q.E?toLoc(q.E):q.L;g.tp[kind].push([L[0],L[1],q.h])});C.commit();return pts.length+' Höhenpunkte '+TN[kind]+' eingefügt.'}
function dxfParse(t){const L=t.split(/\r?\n/),pr=[];for(let i=0;i+1<L.length;i+=2)pr.push([L[i].trim(),L[i+1].replace(/\s+$/,'')]);const ents=[];let cur=null,inE=false,poly=null;
 for(const [c,v] of pr){if(c==='2'&&v==='ENTITIES')inE=true;if(!inE)continue;if(c==='0'){if(cur&&cur.t!=='VERTEX')ents.push(cur);if(v==='VERTEX'&&poly){cur={t:'VERTEX'};poly.pts.push(cur);continue}if(v==='SEQEND'){poly=null;cur=null;continue}if(v==='ENDSEC'){cur=null;break}cur={t:v,pts:[],layer:'',closed:false,txt:''};if(v==='POLYLINE')poly=cur;continue}
  if(!cur)continue;if(c==='8'&&cur.t!=='VERTEX')cur.layer=v;if(c==='70'&&cur.t!=='VERTEX')cur.closed=(+v&1)===1;if(c==='1')cur.txt=v;
  if(c==='10'){if(cur.t==='VERTEX'){cur.x=+v}else cur.pts.push([+v,0])}if(c==='20'){if(cur.t==='VERTEX')cur.y=+v;else if(cur.pts.length)cur.pts[cur.pts.length-1][1]=+v}}
 if(cur&&cur.t!=='VERTEX')ents.push(cur);ents.forEach(e=>{if(e.t==='POLYLINE')e.pts=e.pts.map(q=>[q.x,q.y])});return ents}
function importDXF(t){const ents=dxfParse(t),g=G();const pl=ents.filter(e=>(e.t==='LWPOLYLINE'||e.t==='POLYLINE')&&e.pts.length>=3);if(!pl.length)return'Keine geschlossenen Polylinien in der DXF gefunden.';
 const lvc=pl.some(e=>e.pts[0][0]>1e6);const all=pl.flatMap(e=>e.pts);const isG=e=>/GEB|BB_?GEB|HAUS|BUILD|BOFLAECHE_GEB/.test(e.layer.toUpperCase()),isS=e=>/STR|WEG|BAHN/.test(e.layer.toUpperCase());
 // Lage: das Gebäude des Modells kommt in die Mitte der Parzelle, die in der Mitte der DXF liegt (danach im Plan ziehen)
 if(lvc&&!g.o){const xs=all.map(q=>q[0]),ys=all.map(q=>q[1]),m=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2],ps=pl.filter(e=>!isG(e)&&!isS(e));let best=ps.find(e=>inPoly(m,e.pts));if(!best&&ps.length)best=ps.slice().sort((a,b)=>len(sub(cen(a.pts),m))-len(sub(cen(b.pts),m)))[0];setOrigin([best?C.labelPt(best.pts):m])}
 const tr=q=>lvc?toLoc(q):q;let np=0,ng=0,ns=0;const parz=[];
 for(const e of pl){const P=e.pts.map(tr);if(area(P)<0)P.reverse();if(isG(e)){g.geb.push({poly:P});ng++}else if(isS(e)){g.str.push({poly:P,name:''});ns++}else{const o={poly:P,nr:''};g.nb.push(o);parz.push(o);np++}}
 ents.filter(e=>(e.t==='TEXT'||e.t==='MTEXT')&&e.pts.length&&e.txt).forEach(e=>{const p=tr(e.pts[0]),o=parz.find(o=>inPoly(p,o.poly));if(o&&!o.nr)o.nr=e.txt.replace(/\\P/g,' ').replace(/\{|\}/g,'').trim()});
 // Bauparzelle: die Parzelle unter dem Gebäude
 const c=cen(footHull());const own=parz.find(o=>inPoly(c,o.poly));if(own&&!g.parz.length){g.parz=own.poly;g.nr=own.nr;g.edges=own.poly.map(()=>({t:'n'}));g.nb.splice(g.nb.indexOf(own),1)}
 C.commit();fitSit();C.renderPlan();return`AV-DXF eingelesen: ${np} Parzellen, ${ng} Gebäude, ${ns} Strassen${lvc?' (LV95)':''}.`+(g.parz.length?'':' Bauparzelle anklicken und «Als Bauparzelle» wählen.')}
async function alti(){const g=G();if(!g.o||g.parz.length<3)return C.say('swissALTI3D braucht die Lage in LV95: zuerst Parzelle mit LV95-Koordinaten einfügen oder AV-DXF einlesen.');
 const P=g.parz,xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),pts=[...P];for(let i=1;i<4;i++)for(let j=1;j<4;j++){const q=[Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*i/4,Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*j/4];if(inPoly(q,P))pts.push(q)}
 C.say('swissALTI3D: frage '+pts.length+' Höhen bei geo.admin.ch ab …');const got=[];
 try{for(const q of pts){const E=toLV(q),ac=new AbortController(),tm=setTimeout(()=>ac.abort(),5000);const r=await fetch(`https://api3.geo.admin.ch/rest/services/height?easting=${E[0].toFixed(2)}&northing=${E[1].toFixed(2)}&sr=2056`,{signal:ac.signal});clearTimeout(tm);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();const h=parseFloat(j.height);if(!isFinite(h))throw new Error('keine Höhe');got.push([q[0],q[1],h])}}
 catch(e){C.say('swissALTI3D ist von hier aus nicht erreichbar ('+(e.name==='AbortError'?'Zeitüberschreitung':e.message||'gesperrt')+'). Höhen bitte im Situationsplan anklicken oder als Tabelle (E N H) einfügen.');return}
 g.tp.gew=got;{const zs=got.map(q=>q[2]);g.dtm={name:'swissALTI3D (geo.admin.ch)',fmt:'Punkte',kind:'gew',n0:got.length,n:got.length,zr:[Math.min(...zs),Math.max(...zs)],sys:'LV95',am:new Date().toISOString().slice(0,10),auto:true}}C.commit();C.say(got.length+' Höhen aus swissALTI3D als gewachsenes Terrain (heute) übernommen. Das ursprünglich gewachsene Terrain (Geometer) bitte separat einfügen.')}

/* ---------- mod:umgebung Grenzabstand: Messart, ausblenden, Rechtsklick ---------- */
const GAM={kurz:'kürzestes Mass',fass:'an der Fassade gemessen',ecke:'an der Gebäudeecke gemessen'};
function gaText(r){return`Grenze ${r.gi+1}: ${C.fm(r.d)} m, nötig ${C.fm(r.req)} m${r.ok?'':' – zu nah!'}`+(r.m!=='kurz'?` (angezeigt ${GAM[r.m]}: ${C.fm(r.show.d)} m)`:'')+(r.aus?' · ausgeblendet':'')}
function gaSet(gi,o){const r=grenz().find(x=>x.gi===gi);if(!r)return;const g=G();g.gaOpt=g.gaOpt||{};const c=g.gaOpt[r.key]=Object.assign({},g.gaOpt[r.key]);
 if(o.m)c.m=o.m==='kurz'?undefined:o.m;if(o.aus!==undefined)c.aus=o.aus==='tog'?!c.aus:o.aus;if(!c.m&&!c.aus)delete g.gaOpt[r.key];if(o.alle){for(const k in g.gaOpt)delete g.gaOpt[k].aus}
 C.commit();const r2=grenz().find(x=>x.gi===gi);C.say(r2?gaText(r2):'');C.renderProps()}
let GAMENU=null;
function gaMenuZu(){if(GAMENU){GAMENU.remove();GAMENU=null}}
function gaMenu(gi,x,y){gaMenuZu();const r=grenz().find(q=>q.gi===gi);if(!r)return;SSEL={k:'ga',gi};C.renderProps();C.renderPlan();const g=G(),nAus=Object.values(g.gaOpt||{}).filter(o=>o.aus).length;
 const it=[['kurz','Kürzestes Mass (massgebend)'],['fass','An Fassade messen'],['ecke','An Ecke messen']].map(([k,t])=>`<div class="it" data-gam="${k}"><span>${t}</span>${r.m===k?'<kbd>✓</kbd>':''}</div>`).join('');
 const d=document.createElement('div');d.id='gaMenu';d.innerHTML=`<div class="hd">Grenzabstand Grenze ${r.gi+1} · ${C.fm(r.d)} m</div>${it}<div class="sep"></div><div class="it" data-gam="aus"><span>${r.aus?'Einblenden':'Ausblenden'}</span><kbd>Entf</kbd></div>${nAus?`<div class="it" data-gam="alle"><span>Alle ausgeblendeten zeigen (${nAus})</span></div>`:''}`;
 document.body.appendChild(d);GAMENU=d;const W=window.innerWidth,Hh=window.innerHeight,b=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(x,W-b.width-6))+'px';d.style.top=Math.max(4,Math.min(y,Hh-b.height-6))+'px';
 d.onpointerdown=e=>e.stopPropagation();d.oncontextmenu=e=>e.preventDefault();
 d.onclick=e=>{const t=e.target.closest('[data-gam]');if(!t)return;const a=t.dataset.gam;gaMenuZu();if(a==='aus')gaSet(gi,{aus:'tog'});else if(a==='alle')gaSet(gi,{alle:true});else gaSet(gi,{m:a})}}
{const st=document.createElement('style');st.textContent=`#gaMenu{position:fixed;z-index:80;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 8px 24px #0002;padding:4px;font-size:13px;min-width:210px}
#gaMenu .hd{padding:4px 10px 6px;color:#6b7280;font-size:11.5px;border-bottom:1px solid #eef0f3;margin-bottom:3px;white-space:nowrap}#gaMenu .it{display:flex;justify-content:space-between;gap:18px;padding:6px 10px;border-radius:6px;cursor:pointer;white-space:nowrap}
#gaMenu .it:hover{background:#eaf2ff}#gaMenu kbd{font:11px/1 inherit;color:#8a93a0;background:none;border:0}#gaMenu .sep{height:1px;background:#eef0f3;margin:4px 2px}`;document.head.appendChild(st)}
C.svg.addEventListener('contextmenu',e=>{if(C.viewMode!=='sit')return;const h=document.elementFromPoint(e.clientX,e.clientY),t=h&&h.closest&&h.closest('[data-gaix]');/* Zeiger ist eingefangen: Ziel unter der Maus */if(!t)return;e.preventDefault();gaMenu(+t.dataset.gaix,e.clientX+2,e.clientY+2)});
document.addEventListener('pointerdown',e=>{if(GAMENU&&!GAMENU.contains(e.target))gaMenuZu()},true);

/* ---------- Eigenschaften rechts ---------- */
const row=(l,h)=>`<div class="row"><label>${l}</label>${h}</div>`;
const inp=(k,v,ph='')=>`<input data-gk="${k}" value="${C.esc(v==null?'':String(v))}" placeholder="${ph}">`;
const sel=(k,v,arr)=>`<select data-gk="${k}">${arr.map(([a,b])=>`<option value="${C.esc(a)}" ${String(a)===String(v)?'selected':''}>${C.esc(b)}</option>`).join('')}</select>`;
const btn=(a,t,on)=>`<button class="ib${on?' on':''}" data-ga="${a}">${t}</button>`;
function hoehenHtml(){const h=hoehen(),mx=bnoMax(h);if(!h)return'<p class="sub">Noch kein Gebäude.</p>';const c=(v,m)=>m!=null&&v>m+0.005?'style="color:#d00;font-weight:700"':'';
 return`<div class="layers"><div><span>Fassadenhöhe (traufseitig)</span><b ${c(h.fh&&h.fh.h,mx.fh)}>${h.fh?C.fm(h.fh.h):'–'}${mx.fh!=null?' / max '+C.fm(mx.fh):''}</b></div><div><span>Gesamthöhe</span><b ${c(h.gh&&h.gh.h,mx.gh)}>${h.gh?C.fm(h.gh.h):'–'}${mx.gh!=null?' / max '+C.fm(mx.gh):''}</b></div></div><p class="sub">IVHB / BauV AG, gemessen gegen ${h.src?'das '+TN[h.src]+'e Terrain':'die Annahme Terrain −0.22 (noch keine Höhenpunkte)'}.</p>`}
function sitProps(){const g=G(),b=g.bno,gm=BNO[b.gem],zs=gm?Object.entries(gm.z):[];let h=`<p class="ttl">Situation 1:500</p><p class="sub">Parzelle, Nachbarn, Strasse und Gelände. Das Gebäude kommt aus dem Modell.</p>`;
 /* Lage des Hauses zuoberst (Christian 22.12.2026: «Wo steht … Lage drehen? Hab das nicht gesehen») */
 h+=`<div data-lagebox="1" style="border:1px solid var(--akz2,#dbe6f5);border-radius:8px;padding:6px 8px;margin:6px 0 8px;background:#f7faff"><p class="sub" style="margin:0 0 4px"><b>Lage des Hauses</b></p>`+row('Lage drehen °',`<input data-gk="rot" type="number" step="0.1" value="${lageW().toFixed(2)}" title="Zahl eintippen (auch 12.35) + Enter. Pfeil hoch/runter 0.1°, mit Shift 1°, mit Alt 0.01°">`)+`<p class="sub" style="margin:4px 0 0">Drehung des Gebäudes gegenüber der Parzelle, absolut. Eintippen + Enter, dann mit den Pfeiltasten fein weiter (0.1°, Shift 1°, Alt 0.01°). Nordpfeil dreht mit. Gebäude im Plan ziehen oder Pfeiltasten (1 cm, Shift 10 cm) = verschieben. Rechtsklick auf eine Hausseite › «An Linie ausrichten» legt sie genau auf Grenzabstand oder Grenze. ${g.o?'Ursprung LV95 '+g.o.map(v=>v.toFixed(2)).join(' / '):''}</p>`+`</div>`;
 /* schlank (Christian 21.12.2026: «Parzelle zeichne ich nicht selbst … Höhenpunkte kommen aus dem Geometerplan … Koordinaten brauche ich nicht»):
    sichtbar nur Wählen, Terrain neu, Kote; Zeichnen von Hand eingeklappt, falls Vermessung fehlt */
 const VIS=['sel','neu','sk'],HAND=Object.keys(SM).filter(k=>!VIS.includes(k)),handOffen=HAND.includes(MODE);
 h+=`<div class="btns">${VIS.map(k=>btn('m:'+k,k==='neu'?'Terrain neu (Höhenpunkt)':SM[k],MODE===k)).join('')}</div><p class="sub">${SMH[MODE]} · Pfeiltasten: Gebäude 1 cm (Shift 10 cm) · Grenzabstand rechts eintippen</p>`;
 if(SSEL&&SSEL.k==='e'){const e=g.edges[SSEL.i]||(g.edges[SSEL.i]={t:'n'}),r=grenz().find(x=>x.i===SSEL.i);h+=`<p class="sub" style="margin-top:8px"><b>Grenze ${SSEL.i+1}</b>${r?' · Abstand '+C.fm(r.d)+' m, nötig '+C.fm(r.req)+' m':''}</p>`+row('Grenze zu',sel('et',e.t||'n',[['n','Nachbar'],['s','Strasse']]))+(e.t!=='s'?`<label style="display:flex;gap:6px;font-size:12px;align-items:center"><input type="checkbox" style="width:auto" data-gk="eg" ${e.gross?'checked':''}> grosser Grenzabstand (Hauptwohnseite)</label>`:'')}
 if(SSEL&&SSEL.k==='ga'){const r=grenz().find(x=>x.gi===SSEL.gi);if(r)h+=`<p class="sub" style="margin-top:8px"><b>Grenzabstand Grenze ${r.gi+1}</b> · ${r.t==='s'?'Strasse':r.gross?'Nachbar, gross':'Nachbar'}</p><p class="sub">${C.esc(gaText(r))}</p><div class="btns" data-gamode="1">${btn('gam:kurz','kürzestes',r.m==='kurz')}${btn('gam:fass','an Fassade',r.m==='fass')}${btn('gam:ecke','an Ecke',r.m==='ecke')}${btn('gaaus',r.aus?'einblenden':'ausblenden',r.aus)}</div><p class="sub">Geprüft wird immer das kürzeste Mass. Rechtsklick auf das Mass: dasselbe als Menü.</p>`}// mod:umgebung
 if(SSEL&&SSEL.k==='nb'){const n=g.nb[SSEL.i];if(n)h+=`<p class="sub" style="margin-top:8px"><b>Nachbarparzelle</b> ${C.fm(Math.abs(area(n.poly)))} m²</p>`+row('Parzellen-Nr.',inp('nbnr',n.nr))+`<div class="btns">${btn('nbown','Als Bauparzelle')}${btn('nbdel','Löschen')}</div>`}
 if(SSEL&&SSEL.k==='tp'){const p=g.tp[SSEL.t][SSEL.i];if(p)h+=`<p class="sub" style="margin-top:8px"><b>Höhenpunkt ${TN[SSEL.t]}</b></p>`+row('Höhe m ü. M.',inp('tph',f2(p[2])))+`<div class="btns">${btn('tpdel','Löschen')}</div>`}
 {const F=parzFl(),pk=C.pkGet?C.pkGet():{},ausBZ=pk.quelle==='BAUZENTRO'&&pk.parzelle&&String(pk.parzelle)===String(g.nr),u=g.umg||{};
  h+=`<p class="sub" style="margin-top:10px"><b>Parzelle ${C.esc(g.nr||'')}</b> ${F?C.fm(F.A)+' m²':'noch keine'}</p>`+(ausBZ?`<p class="sub" data-quelle="nr">Nummer aus BAUZENTRO</p>`:row('Parzellen-Nr.',inp('nr',g.nr,'z. B. 1234')))+
  `<p class="sub" data-quelle="av">Quelle: ${u.av?'amtliche Vermessung (geodienste.ch'+(u.av.q?', Qualität '+C.esc(u.av.q):'')+'), Stand '+C.esc(u.av.am):u.gsrc?C.esc(u.gsrc)+', Stand '+C.esc(u.am||''):'noch nicht geladen'}${F?' · Fläche '+C.esc(F.q):''}${g.parzAV&&g.parzAV.dev?' · Grenze auf die Vermessung gesetzt (vorher bis '+C.fm(g.parzAV.dev)+' m daneben)':''}</p>`+
  `<div class="btns"><button class="ib" data-gelact="geom">Geometerplan laden (Höhen, DXF/DWG/LandXML)</button></div>`+
  `<details style="margin-top:6px"${handOffen?' open':''}><summary class="sub" style="cursor:pointer">Von Hand ergänzen (nur wenn die Vermessung fehlt)</summary>`+
  `<div class="btns">${HAND.map(k=>btn('m:'+k,SM[k],MODE===k)).join('')}</div>`+
  `<textarea data-gk="lvtxt" rows="3" style="width:100%;font-size:12px" placeholder="LV95-Koordinaten oder Tabelle einfügen&#10;2668164.30 1251134.35 [Höhe]"></textarea><div class="btns">${btn('lvparz','Als Parzelle')}${btn('lvh:gew','Als Höhen gewachsen')}${btn('lvh:urs','Als Höhen ursprünglich')}${btn('lvh:neu','Als Höhen neu')}${g.parz.length?'':btn('rect','Parzelle um Gebäude')}</div>`+
  `<div class="btns"><label class="ib" style="cursor:pointer">AV-DXF einlesen<input id="geldxf" type="file" accept=".dxf" style="display:none"></label>${btn('alti','Höhen aus swissALTI3D')}</div></details>`}
 h+=`<p class="sub" style="margin-top:10px"><b>Gelände</b> ${['gew','urs','neu'].map(k=>g.tp[k].length+' '+(k==='gew'?'gewachsen':k==='urs'?'ursprünglich':'neu')).join(' · ')}</p>`+hQuelle(g)+
  row('±0.00 = OK FB EG',`<input data-gk="ref" type="number" step="0.01" value="${f2(g.ref+Z0())}">`)+row('Massgebend',sel('mass',g.mass,[['gew','gewachsen (heute)'],['urs','ursprünglich (Geometer)']]))+row('Höhenlinien alle',sel('cstep',g.cstep||1,[[.5,'0.50 m'],[1,'1.00 m'],[2,'2.00 m'],[5,'5.00 m']]))+row('Zufahrt Breite',`<input data-gk="zufB" type="number" step="0.1" value="${g.zufB||3}">`);
 h+=`<p class="sub" style="margin-top:10px"><b>Bau- und Nutzungsordnung</b></p>`+row('Gemeinde',sel('gem',b.gem,[['','– eigene Werte –'],...Object.entries(BNO).map(([k,v])=>[k,v.g+' · '+v.s.slice(0,28)])]))+(gm?row('Zone',sel('zone',b.zone,[['','– wählen –'],...zs.map(([k,v])=>[k,k+' '+v.n])])):'')+
  row('Grenzabst. klein',`<input data-gk="gak" type="number" step="0.5" value="${b.gak}">`)+row('Grenzabst. gross',`<input data-gk="gag" type="number" step="0.5" value="${b.gag}">`)+row('Strassenabstand',`<input data-gk="str" type="number" step="0.5" value="${b.str}">`)+
  row('Gesamthöhe max',`<input data-gk="gh" type="number" step="0.1" value="${b.gh}" placeholder="${bnoMax().gh??'–'}">`)+row('Fassadenhöhe max',`<input data-gk="fh" type="number" step="0.1" value="${b.fh}" placeholder="${bnoMax().fh??'–'}">`)+
  `<p class="sub">Werte aus den BNO-Regeltabellen, im Original prüfen. Strassenabstand Gemeindestrasse 4 m (BauG AG § 111), Kantonsstrasse 6 m.</p>`;
 const gr=grenz();if(gr.length)h+=`<p class="sub" style="margin-top:10px"><b>Grenzabstände</b></p><div class="layers">${gr.map(r=>`<div><span>Grenze ${r.i+1} ${r.t==='s'?'Strasse':r.gross?'Nachbar gross':'Nachbar'}</span><b style="color:${r.ok?'inherit':'#d00'};white-space:nowrap"><input data-gk="gaw:${r.gi}" type="number" step="0.01" value="${C.fm(r.d)}" title="Abstand eintippen + Enter: Gebäude rückt rechtwinklig zur Grenze" style="width:64px;text-align:right;font:inherit;color:inherit;border:1px solid #ddd;border-radius:3px;padding:0 3px"> / ${C.fm(r.req)}</b></div>`).join('')}</div>`;
 h+=`<p class="sub" style="margin-top:10px"><b>Höhen</b></p>`+hoehenHtml()+'';
 return h}
function kProps(k){const g=G();if(k.p){const v=kVal(k);return`<p class="ttl">Höhenkote</p><p class="sub">${v.t}, automatisch aus ${v.t==='Terrain'?'dem Geländemodell':v.t==='OK Belag'?'der Terrasse (Belag mit Gefälle)'/* mod:beschr7 */:'dem Geschoss'}</p>`+row('relativ',`<output>${rel(v.z)}</output>`)+row('m ü. M.',`<output>${f2(v.z+g.ref)}</output>`)+`<div class="btns">${btn('kdel','Kote löschen')}</div>`}
 return`<p class="ttl">Höhenkote</p>`+row('Höhe',`<output>${rel(k.z||0)}</output>`)+`<div class="btns">${btn('kdel','Kote löschen')}</div>`}
(C.HOOKS.auswahlWeg=C.HOOKS.auswahlWeg||[]).push(()=>{const w=!!KSEL;KSEL=null;return w});
C.HOOKS.props.push((el)=>{if(C.viewMode==='sit')return sitProps();if(KSEL){const k=G().koten.find(x=>x.id===KSEL);if(k&&!C.sel)return kProps(k)}});
function elevPanel(){if(!['schnitt','ansicht'].includes(C.viewMode)||C.sel&&C.sel!=='TERR:'||KSEL)return;const p=$('#props');if(!p||p.querySelector('[data-gel]'))return;const d=document.createElement('div');d.dataset.gel='1';
 d.innerHTML=`<p class="sub" style="margin-top:12px"><b>Gelände und Höhen</b></p>`+hoehenHtml()+`<div class="btns">${btn('ek','Höhenkote setzen (H)',EKMODE)}${btn('gsit','Situation / Gelände')}</div>`;p.appendChild(d)}
$('#props').addEventListener('keydown',e=>{const t=e.target;if(!t.dataset||t.dataset.gk!=='rot')return;
 if(e.key==='Enter'){e.preventDefault();e.stopPropagation();lageSetzen(t.value,true);return}
 if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();e.stopPropagation();
 const st=e.shiftKey?1:e.altKey?0.01:0.1,cur=parseFloat(String(t.value).replace(',','.'));
 lageSetzen(Math.round(((isFinite(cur)?cur:lageW())+(e.key==='ArrowUp'?st:-st))*100)/100,true)},true);
$('#props').addEventListener('change',e=>{const k=e.target.dataset.gk;if(!k)return;const g=G(),v=e.target.value,b=g.bno;
 if(k==='lvtxt')return;
 if(k==='et'){g.edges[SSEL.i].t=v}else if(k==='eg'){g.edges[SSEL.i].gross=e.target.checked}else if(k==='nbnr'){g.nb[SSEL.i].nr=v}else if(k==='tph'){const h=parseFloat(v.replace(',','.'));if(isFinite(h))g.tp[SSEL.t][SSEL.i][2]=h}
 else if(k==='nr')g.nr=v;else if(k==='ref'){const h=parseFloat(v);if(isFinite(h)){g.ref=Math.round((h-Z0())*1e4)/1e4;g.refHand=true;g.refProv=false}}else if(k==='mass')g.mass=v;else if(k==='cstep')g.cstep=+v;else if(k==='zufB')g.zufB=+v||3;
 else if(k==='gem'){b.gem=v;b.zone=''}else if(k==='zone'){b.zone=v;const Z=(BNO[b.gem]||{}).z[v]||{};if(Z.gak!=null)b.gak=Z.gak;b.gag=Z.gag!=null?Z.gag:b.gak;b.gh='';b.fh=''}
 else if(['gak','gag','str','gh','fh'].includes(k))b[k]=v===''?'':+v;else if(k==='rot'){lageSetzen(v);return}else if(k.startsWith('gaw:')){C.say(gaSetzen(+k.slice(4),v));return}
 C.commit()});
$('#props').addEventListener('click',e=>{const t=e.target.closest('[data-ga]');if(!t)return;const a=t.dataset.ga,g=G();
 if(a.startsWith('m:'))return setMode(a.slice(2));
 if(a==='lvparz'){const tx=$('[data-gk="lvtxt"]');return C.say(pasteParz(tx?tx.value:''))}
 if(a.startsWith('lvh:')){const tx=$('[data-gk="lvtxt"]');return C.say(pasteH(tx?tx.value:'',a.slice(4)))}
 if(a==='rect'){const H=footHull();if(!H.length)return C.say('Noch kein Gebäude.');const xs=H.map(q=>q[0]),ys=H.map(q=>q[1]),m=6;g.parz=[[Math.min(...xs)-m,Math.min(...ys)-m],[Math.max(...xs)+m,Math.min(...ys)-m],[Math.max(...xs)+m,Math.max(...ys)+m],[Math.min(...xs)-m,Math.max(...ys)+m]];g.edges=g.parz.map(()=>({t:'n'}));C.commit();fitSit();C.renderPlan();return C.say('Parzelle 6 m um das Gebäude angelegt. Ecken ziehen oder Koordinaten einfügen.')}
 if(a==='alti')return alti();
 if(a==='nbown'){const n=g.nb[SSEL.i];if(g.parz.length>2)g.nb.push({poly:g.parz,nr:g.nr});g.parz=n.poly;g.nr=n.nr;g.edges=n.poly.map(()=>({t:'n'}));g.nb.splice(g.nb.indexOf(n),1);SSEL=null;C.commit();return C.say('Bauparzelle gesetzt.')}
 if(a.startsWith('gam:')||a==='gaaus'){gaSet(SSEL&&SSEL.gi,a==='gaaus'?{aus:'tog'}:{m:a.slice(4)});return}// mod:umgebung
 if(a==='nbdel'){g.nb.splice(SSEL.i,1);SSEL=null;return C.commit()}
 if(a==='tpdel'){g.tp[SSEL.t].splice(SSEL.i,1);SSEL=null;return C.commit()}
 if(a==='kdel'){g.koten=g.koten.filter(x=>x.id!==KSEL);KSEL=null;return C.commit()}
 if(a==='ek'){EKMODE=!EKMODE;C.renderPlan();C.say(EKMODE?'Auf die gewünschte Höhe klicken.':'Kote setzen beendet.');return}
 if(a==='gsit')return openSit()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-gelact="geom"]');if(!t)return;if(C.geometer&&C.geometer.start)C.geometer.start();else C.say('Geometer-Import fehlt.')});
document.addEventListener('change',e=>{if(e.target.id!=='geldxf')return;const f=e.target.files[0];if(!f)return;f.text().then(t=>C.say(importDXF(t)))});

/* ---------- Ansicht «Situation» ---------- */
function openSit(){KSEL=null;setView('sit');requestAnimationFrame(()=>{fitSit();C.renderPlan();C.renderProps()});C.say('Situation 1:500: Parzelle, Nachbarn, Strasse, Gelände. Rechts die Werkzeuge, Grenzabstände werden laufend geprüft.')}
C.HOOKS.view=C.HOOKS.view||[];C.HOOKS.view.push(vm=>{if(vm!=='sit')return false;drawSit();return true});
C.HOOKS.elevGround=C.HOOKS.elevGround||[];C.HOOKS.elevGround.push(elevGround);
C.HOOKS.vpx=C.HOOKS.vpx||[];C.HOOKS.vpx.push({k:'sit',sc:500,list:()=>[['sit:A','Situation']],title:()=>'Situation',setup:()=>{C.viewMode='sit';const e=sitBox();C.pv.cx=(e[0]+e[2])/2;C.pv.cy=(e[1]+e[3])/2;INVP=true}});
C.HOOKS.pb.push(({li,g,vm})=>g('sit','Situation',li('sit:A','Situation 1:500',vm==='sit')));
C.HOOKS.pbClick.push((k)=>{if(k!=='sit')return false;openSit();return true});
/* Christian 22.12.2026: «in der Situation kann ich nichts zeichnen … Dann müsste ich aber im Grundriss die gleichen Angaben haben,
   Parzelle, Grenzabstände etc.» – im Grundriss des Erdgeschosses dezent: Parzelle mit Nummer, Nachbarparzellen, bestehende Gebäude,
   Strassen. Gleiche Quelle und Lage wie die Situation, nur am Bildschirm (Planblätter zeichnen ihre eigene Darstellung). */
function grundLv(){const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return(L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]||{}).id}
/* Christian 22.12.2026: «im Grundriss zumindest im EG … die Parzellengrenze …, da wir dies auch dort vermassen müssen»: auf dem
   Planblatt (Ansichtsfenster) zeigt das EG nur die Parzellengrenze mit Nummer, am Bildschirm zusätzlich Nachbarn, Gebäude, Strassen */
C.HOOKS.start.push(()=>{const VX=C.VX;if(VX&&!VX.__gelVP){VX.__gelVP=1;const i0=VX.vpIn,o0=VX.vpOut;VX.vpIn=vp=>{C.inVP=true;C.vpArt=String(vp&&vp.v||'');if(i0)i0(vp)};VX.vpOut=()=>{if(o0)o0();C.inVP=false;C.vpArt=''}}});// erst nach allen Erweiterungen (ansichten.js setzt vpIn neu)
function sitImPlan(lv){if(C.viewMode!=='plan'&&C.viewMode!=='beide')return'';if(lv!==grundLv())return'';const g=G();if(!g.o||(g.parz||[]).length<3)return'';
 const vp=!!C.inVP;if(vp&&C.vpArt&&!/^l:/.test(C.vpArt))return'';// Nachweisblätter (AZ, Kubisch …) ohne Kataster
 const W=C.W2S,pp=R=>R.map(q=>{const s=W(q);return s[0].toFixed(1)+','+s[1].toFixed(1)}).join(' '),lw=C.lw,fs=Math.max(8,C.T(2));let o='';
 if(!vp){for(const s of g.strL||[])if(s.p&&s.p.length>1)o+=`<polyline points="${pp(s.p)}" fill="none" stroke="#e4e4e4" stroke-width="${Math.max(1,C.T((s.b||4)*10)).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
 for(const n of g.nb||[])if(n.poly&&n.poly.length>2){o+=`<polygon data-plnb="1" points="${pp(n.poly)}" fill="none" stroke="#9a9a9a" stroke-width="${lw(.13)}"/>`;if(n.nr){const q=W(n.lp||C.labelPt(n.poly));o+=`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${(fs*.9).toFixed(1)}" font-family="${C.FONT}" fill="#9a9a9a" text-anchor="middle">${C.esc(String(n.nr))}</text>`}}
 for(const t of g.gebT||[])if(t.p&&(t.art==='bb'||t.art==='wb'))o+=`<polyline data-plgebt="${t.art}" points="${pp(t.p)}" fill="${t.art==='wb'?'#e3f1fa':'none'}" stroke="#b5b5b5" stroke-width="${lw(.1)}"/>`;
 for(const b of g.geb||[])if(b.poly&&b.poly.length>2)o+=`<polygon data-plgeb="1" points="${pp(b.poly)}" fill="#e2e2e2" fill-opacity=".8" stroke="#a5a5a5" stroke-width="${lw(.13)}"/>`;
 for(const t of g.gebT||[])if(t.p&&t.p.length>1&&t.art!=='bb'&&t.art!=='wb'){const st=t.art==='m'?'fill="#bdbdbd" stroke="#a5a5a5"':t.art==='tr'||t.art==='ml'?'fill="none" stroke="#a5a5a5"':`fill="none" stroke="#a5a5a5" stroke-dasharray="4 3"`;o+=`<polyline data-plgebt="${t.art}" points="${pp(t.p)}" ${st} stroke-width="${lw(.13)}"/>`}}
 o+=`<polygon data-plparz="1" points="${pp(g.parz)}" fill="none" stroke="#333" stroke-width="${lw(.35)}" stroke-dasharray="12 3 2 3"/>`;
 if(g.nr){const q=W(g.nrP&&!inPoly(g.nrP,footHull())?g.nrP:freePt(g.parz,footHull()));o+=`<text data-plparznr="1" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${(fs*1.3).toFixed(1)}" font-family="${C.FONT}" font-weight="700" fill="#555" text-anchor="middle">${C.esc(String(g.nr))}</text>`}
 return`<g data-sitplan="1" pointer-events="none" opacity=".9">${o}</g>`}
C.HOOKS.planUnder.push(sitImPlan);// unter den Bauteilen
/* Fang auf Parzellengrenze und Grenzpunkte im Grundriss EG (zum Vermassen der Grenzabstände) */
C.HOOKS.snapPts.push((p,tol)=>{if(C.viewMode!=='plan'||!C.M||C.M.cur!==grundLv())return[];const g=G(),P=g.parz||[];if(!g.o||P.length<3)return[];const out=[];
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if(Math.hypot(a[0]-p[0],a[1]-p[1])<tol*3)out.push(a.slice());const v=[b[0]-a[0],b[1]-a[1]],L2=v[0]*v[0]+v[1]*v[1];if(L2<1e-9)continue;
  const t=((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2;if(t<=0||t>=1)continue;const f=[a[0]+v[0]*t,a[1]+v[1]*t];if(Math.hypot(f[0]-p[0],f[1]-p[1])<tol)out.push(f)}
 return out});
C.HOOKS.planDraw.push(planDraw);C.HOOKS.elevDraw.push(elevDraw);(C.HOOKS.elevErd=C.HOOKS.elevErd||[]).push(elevErd);(C.HOOKS.elevTer=C.HOOKS.elevTer||[]).push(elevTer);C.HOOKS.build3.push(build3);C.HOOKS.refresh.push(elevPanel);
C.HOOKS.toolOpt.push(t=>{if(C.viewMode==='sit'&&t!=='sel'&&t!=='kote'&&t!=='messen')setTimeout(()=>setView('plan'));if(t==='kote')return'<h4>Höhenkote</h4><p style="font-size:12px;margin:0">Klick setzt eine Kote. Im Raum: OK fertiger Boden. Ausserhalb: Terrain aus dem Geländemodell. Die Zahl rechnet sich selbst nach.</p>'});
C.TOOLS.push(['kote','Kote','K','<circle cx="12" cy="12" r="7"/><path d="M12 5a7 7 0 0 1 7 7h-7zM12 19a7 7 0 0 1-7-7h7z" fill="currentColor"/>']);C.toolsUI();
const nidK=()=>{let n=1;const ids=new Set(G().koten.map(k=>k.id));while(ids.has('HK'+n))n++;return'HK'+n};
C.HOOKS.down.push((e,p)=>{const vm=C.viewMode;if(vm==='sit')return sitDown(e,p);
 if(vm==='plan'){const t=e.target.closest&&e.target.closest('[data-hk]');if(e.button===0&&C.tool==='kote'){if(t){KSEL=t.dataset.hk;C.sel=null;C.refresh(false);return true}const s=C.snapPoint(p,{faces:true}).p;const k={id:nidK(),lv:C.M.cur,p:s};G().koten.push(k);KSEL=k.id;C.commit();const v=kVal(k);C.say('Kote '+rel(v.z)+' ('+v.t+', '+f2(v.z+G().ref)+' m ü. M.)');return true}
  if(t&&e.button===0&&C.tool==='sel'){KSEL=t.dataset.hk;C.sel=null;C.hl.clear();C.refresh(false);C.svg.setPointerCapture(e.pointerId);KDRAG={id:KSEL,moved:false};return true}if(KSEL&&e.button===0){KSEL=null}return false}
 if(vm==='schnitt'||vm==='ansicht'){const t=e.target.closest&&e.target.closest('[data-ek]');if(t&&e.button===0){KSEL=t.dataset.ek;C.sel=null;C.refresh(false);return true}
  if(EKMODE&&e.button===0){const D=C.elevData(),Q=evGeo(D),g=G();let u=p[0],z=p[1];const RG=C.roofGeo(),cand=[];C.M.levels.forEach(l=>cand.push([l.z,'lv',l.id]));if(RG){cand.push([RG.zE,'m']);cand.push([RG.zF,'m'])}const sk=showKind();if(sk)cand.push([hAt(sk,Q.P(u))-g.ref,'t']);
   let best=null,bd=12/C.pv.s;for(const c of cand){const d=Math.abs(c[0]-z);if(d<bd){bd=d;best=c}}const k={id:nidK(),v:evKey(),u,z:best?best[0]:Math.round(z*100)/100,src:best?best[1]:'m',lv:best&&best[2]};g.koten.push(k);KSEL=k.id;C.commit();return true}
  if(KSEL&&e.button===0){KSEL=null;C.refresh(false)}}
 return false});
let KDRAG=null;
C.HOOKS.move.push((e,p)=>{if(C.viewMode==='sit')return sitMove(e,p);if(KDRAG&&C.viewMode==='plan'){const k=G().koten.find(x=>x.id===KDRAG.id);if(k){k.p=C.snapPoint(p,{faces:true}).p;KDRAG.moved=true;C.renderPlan()}return true}return false});
C.HOOKS.up.push((e,p)=>{if(C.viewMode==='sit')return sitUp(e,p);if(KDRAG){const m=KDRAG.moved;KDRAG=null;if(m)C.commit();else C.refresh(false);return true}return false});
C.HOOKS.dbl.push((e,p)=>{if(C.viewMode==='sit'){if(DR.length){if(DR.length>1&&len(sub(DR[DR.length-1],DR[DR.length-2]))<1e-6)DR.pop();finishDR()}return true}return false});
C.HOOKS.keys.push((e,k)=>{if(C.viewMode==='sit')return sitKey(e,k);
 if((C.viewMode==='schnitt'||C.viewMode==='ansicht')&&k==='k'){EKMODE=!EKMODE;C.renderPlan();C.renderProps();C.say(EKMODE?'Kote setzen: auf die Höhe klicken.':'Kote setzen beendet.');return true}
 if(k==='escape'&&EKMODE){EKMODE=false;C.renderPlan();return true}
 if((k==='delete'||k==='backspace')&&KSEL&&!C.sel){const g=G();g.koten=g.koten.filter(x=>x.id!==KSEL);KSEL=null;C.commit();return true}return false});
C.HOOKS.checks.push(()=>{const out=[],g=G();if(g.parz.length>2&&footHull().length){if(!inside())out.push(['f','Gebäude ragt über die Parzellengrenze.',null]);
  for(const v of gaHull().vs)if(v.grund)out.push([v.ok?'i':'w',`${v.n||'Vorspringender Teil'}: ${v.grund}${v.quelle?' ('+v.quelle+')':''}.`,null]);else out.push(v.ok?['i',`${v.n||'Vorspringender Teil'}: ${C.fm(v.tief)} m tief, ${C.fm(v.br)} m breit (max. ${C.fm(v.L/3)} m): zählt nach BauV § 21 nicht zum Grenzabstand.`,null]:['w',`${v.n||'Vorspringender Teil'}: ${C.fm(v.tief)} m tief, ${C.fm(v.br)} m breit: mehr als 1.50 m bzw. 1/3 des Fassadenabschnitts (${C.fm(v.L/3)} m), zählt darum zum Grenzabstand (BauV § 21).`,null]);
  for(const r of grenz())if(!r.ok)out.push(['f',`Grenzabstand Grenze ${r.i+1}: ${C.fm(r.d)} m statt ${C.fm(r.req)} m (${r.t==='s'?'Strassenabstand':r.gross?'grosser GA':'kleiner GA'}).`,null])}
 const h=hoehen(),mx=bnoMax(h);if(h){if(h.fh&&mx.fh!=null&&h.fh.h>mx.fh+0.005)out.push(['f',`${mx.fhN} ${C.fm(h.fh.h)} m > ${C.fm(mx.fh)} m (BNO).`,null]);if(h.gh&&mx.gh!=null&&h.gh.h>mx.gh+0.005)out.push(['f',`${mx.ghN} ${C.fm(h.gh.h)} m > ${C.fm(mx.gh)} m (BNO${mx.ghTxt?', '+mx.ghTxt:''}).`,null])}
 if(g.mass==='urs'&&!has('urs')&&(has('gew')))out.push(['w','Massgebend ist das ursprünglich gewachsene Terrain, es fehlen aber Höhenpunkte dazu. Gemessen wird gegen das gewachsene.',null]);return out});
C.HOOKS.commands.push((s)=>{if(/^(situation|lageplan|situationsplan)$/.test(s)){openSit();return 'Situation 1:500 geöffnet.'}
 let m=s.match(/^(?:bezug|±0\.00|nullpunkt|höhe ok fb eg)\s*=?\s*([0-9]+(?:[.,][0-9]+)?)/);if(m){G().ref=parseFloat(m[1].replace(',','.'));C.commit();return '±0.00 = OK FB EG = '+f2(G().ref)+' m ü. M.'}
 if(/^(höhen|fassadenhöhe|gesamthöhe|höhe prüfen)$/.test(s)){const h=hoehen();return h?`Fassadenhöhe ${h.fh?C.fm(h.fh.h):'–'} m, Gesamthöhe ${h.gh?C.fm(h.gh.h):'–'} m (IVHB, gegen ${h.src?TN[h.src]+'es Terrain':'Annahme −0.22'}).`:'Noch kein Gebäude.'}
 if(/^(swissalti|swissalti3d|höhen holen)$/.test(s)){alti();return 'Frage swissALTI3D ab …'}});
C.HOOKS.start.push(()=>{G()});
// Zugriff für Tests und andere Erweiterungen
(C.HOOKS.vpNote=C.HOOKS.vpNote||[]).push((vp,x,y,t)=>{if(!/^sit:/.test(vp.v||''))return'';const g=G();if(g.parz.length<3||!footHull().length)return'';
 return t(x,y,'Grenzabstände rechtwinklig ab Fassadenlinie (fertige Fassade, IVHB 7.1).',2.4,'data-gabezug="1"')+t(x,y+3.6,'Vorspringende Gebäudeteile bis 1.50 m nach BauV § 21 nicht angerechnet.',2.4,'data-gabezug="1"')});
C.GEL={lageW,lageSetzen,umriss,inUmriss,imHaus,pcLaden,gaHull,hlKetten,aufGrenze,gebSchieben,parzFl,bnoMax,siteMove,siteRot,gaGroups,gaSet,get SSEL(){return SSEL}/* mod:umgebung */,G,hAt,tinOf,tinKey/* mod:import2 */,/* mod:dtm */tMass,tShow,hoehen,grenz,footHull,openSit,fitSit,setMode,pasteParz,pasteH,importDXF,BNO,get MODE(){return MODE},get DR(){return DR}};
