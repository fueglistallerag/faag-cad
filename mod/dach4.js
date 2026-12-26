// mod:dach4 – Dach bearbeitbar (Christian 20.12.2026): «Das Flachdach kann einfach normal an der Wand nachfolgen»,
// «ich will überall einen Dachvorsprung von 60 cm».
// 1. Dachumriss aus dem echten Umriss des obersten Geschosses (Aussenkante der Aussenwände, auch schräg) statt aus dem
//    achsparallelen Rechteck. Flachdach: eigener Körper über dem Umriss. Steildächer (Kern, mod/treppedach.js, mod/dach3d.js):
//    deren Dachflächen werden am Umriss mit Vorsprung abgeschnitten (am schrägen Grundriss steht nichts mehr vor).
// 2. Vorsprung für alle Kanten (R.vor) und je Kante (R.vk: [{m,u,v}] = Mitte/Richtung der Wandkante, Vorsprung in m).
//    Standard Flachdach: bündig an der Aussenwand (Vorsprung 0). Bestehende Dächer werden beim Laden umgewandelt (R.d4).
// 3. Im Grundriss (Dach gewählt): Griffe an Kanten und Ecken (ziehen, Fang 5 cm / bündig / gleich wie andere Kanten),
//    Vorsprung je Kante als Zahl an der Kante (antippen und eintippen), Rechtsklick an der Kante. Optionen in der
//    Kontextleiste links (mod/kuerzel.js über HOOKS.toolOpt): Dachform, Neigung, Vorsprung alle/Traufe/Ortgang/je Kante, Dachtyp.
const C=window.CAD,H=C.HOOKS,STX=C.STX;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const esc=s=>C.esc(String(s==null?'':s)),f2=v=>(Math.round(v*100)/100).toFixed(2);
const R=()=>C.M&&C.M.roof;
const topLv=()=>C.M.levels[C.M.levels.length-1];
const steep=r=>r&&(r.typ==='sattel'||r.typ==='walm'||r.typ==='pult');
const isAW=w=>C.WT[w.type]&&(C.WT[w.type].layers.some(l=>l[0]==='daemm')||/^AW/.test(w.type));
const area=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};

/* ================= Umriss: Aussenkante der Wände ================= */
// Achsen der Aussenwände als geschlossener Zug (Endpunkte gefangen), sonst null
function axisLoop(ws){const tol=.06,nodes=[],key=p=>{let i=nodes.findIndex(n=>len(sub(n,p))<tol);if(i<0){nodes.push([...p]);i=nodes.length-1}return i};
 const E=ws.filter(w=>len(sub(w.b,w.a))>.05).map(w=>({w,i:key(w.a),j:key(w.b)})).filter(e=>e.i!==e.j);if(E.length<3)return null;
 const deg=new Map();for(const e of E){deg.set(e.i,(deg.get(e.i)||0)+1);deg.set(e.j,(deg.get(e.j)||0)+1)}
 // Stummel (Grad 1) wiederholt weg, dann muss jeder Knoten Grad 2 haben
 let L=E.slice(),ch=true;while(ch){ch=false;const d=new Map();for(const e of L){d.set(e.i,(d.get(e.i)||0)+1);d.set(e.j,(d.get(e.j)||0)+1)}const n=L.length;L=L.filter(e=>d.get(e.i)>1&&d.get(e.j)>1);if(L.length!==n)ch=true}
 if(L.length<3)return null;const d2=new Map();for(const e of L){d2.set(e.i,(d2.get(e.i)||0)+1);d2.set(e.j,(d2.get(e.j)||0)+1)}if([...d2.values()].some(v=>v!==2))return null;
 const out=[],used=new Set();let cur=L[0].i,start=cur;
 for(let k=0;k<L.length;k++){const e=L.find(x=>!used.has(x)&&(x.i===cur||x.j===cur));if(!e)return null;used.add(e);out.push({p:nodes[cur],w:e.w});cur=e.i===cur?e.j:e.i}
 if(cur!==start||used.size!==L.length)return null;return out}
// Aussenkante je Wand: grösster Abstand der Wandstücke von der Achse in Richtung n
function outerOff(w,a,n){let m=-1e9;try{C.wallPieces(w,(i,p)=>p.forEach(q=>{m=Math.max(m,dot(sub(q,a),n))}))}catch(e){}if(m<-1e8){const T=C.WT[w.type].layers.reduce((s,l)=>s+l[1],0);m=T/2}return m}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(P.length<3)return P;const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const p of P){while(lo.length>=2&&c(lo[lo.length-2],lo[lo.length-1],p)<=1e-12)lo.pop();lo.push(p)}for(const p of P.slice().reverse()){while(up.length>=2&&c(up[up.length-2],up[up.length-1],p)<=1e-12)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
// Kanten des Umrisses: {a,b,u,n} (Gegenuhrzeigersinn, n nach aussen), Ecken = Schnitt benachbarter Kanten
function baseEdges(lvId){const M=C.M,all=M.walls.filter(w=>w.lv===lvId);if(!all.length)return null;let ws=all.filter(isAW);if(ws.length<3)ws=all;
 const lp=axisLoop(ws);let lines=[];
 if(lp){let P=lp;if(area(P.map(x=>x.p))<0){const r=P.slice().reverse();// Richtung umkehren: Kante k gehört nun zur Wand des Vorgängers
   P=r.map((x,k)=>({p:x.p,w:r[(k+1)%r.length].w}))}
  for(let k=0;k<P.length;k++){const a=P[k].p,b=P[(k+1)%P.length].p,u=nrm(sub(b,a)),n=[u[1],-u[0]],o=outerOff(P[k].w,a,n);lines.push({p:add(a,mul(n,o)),u,n,ids:[P[k].w.id]})}}
 else{// kein sauberer Zug: konvexe Hülle der Wandstücke
  const pts=[];for(const w of all)try{C.wallPieces(w,(i,p)=>p.forEach(q=>pts.push([q[0],q[1]])))}catch(e){}const Hh=hull(pts);if(Hh.length<3)return null;
  for(let k=0;k<Hh.length;k++){const a=Hh[k],b=Hh[(k+1)%Hh.length];if(len(sub(b,a))<.01)continue;const u=nrm(sub(b,a));lines.push({p:a,u,n:[u[1],-u[0]],ids:[]})}}
 // kollineare Nachbarn zusammenfassen (gleiche Richtung, gleiche Flucht)
 const mg=[];for(const l of lines){const q=mg[mg.length-1];if(q&&Math.abs(cr(q.u,l.u))<1e-4&&dot(q.u,l.u)>0&&Math.abs(dot(sub(l.p,q.p),q.n))<.004){q.ids.push(...l.ids);continue}mg.push({...l,ids:[...l.ids]})}
 if(mg.length>1){const f=mg[0],l=mg[mg.length-1];if(Math.abs(cr(f.u,l.u))<1e-4&&dot(f.u,l.u)>0&&/* nur gleich gerichtet; rechtwinklig zählte wegen Vorzeichen mit (911 Attika: Dach nur Dreieck, Christian 24.12.2026) */Math.abs(dot(sub(f.p,l.p),l.n))<.004){f.ids.push(...l.ids);mg.pop()}}
 if(mg.length<3)return null;const ed=offsetPoly(mg,()=>0);if(!ed)return null;return ed}
// Linien um d(i) nach aussen versetzen, Ecken schneiden; Rückgabe Kanten {a,b,u,n,i}
function offsetPoly(lines,d){const L=lines.map((l,i)=>({p:add(l.p,mul(l.n,d(i))),u:l.u,n:l.n})),N=L.length,V=[];
 for(let i=0;i<N;i++){const A=L[(i-1+N)%N],B=L[i],den=cr(A.u,B.u);if(Math.abs(den)<1e-9){V.push(add(B.p,mul(B.n,0)));continue}const t=cr(sub(B.p,A.p),B.u)/den;V.push(add(A.p,mul(A.u,t)))}
 const out=[];for(let i=0;i<N;i++){const a=V[i],b=V[(i+1)%N];out.push({a,b,u:L[i].u,n:L[i].n,i,ids:lines[i].ids,p:L[i].p})}return out}

/* ================= Vorsprung je Kante ================= */
const vorAll=r=>r.vor===undefined?(r.typ==='flach'?0:.5):+r.vor;
function vkFind(r,e){const m=mul(add(e.a,e.b),.5),L=len(sub(e.b,e.a));let best=-1,bd=1e9;(r.vk||[]).forEach((k,j)=>{if(!k||!k.m||!k.u)return;if(dot(k.u,e.u)<.995)return;const dd=Math.abs(dot(sub(k.m,e.a),e.n)),t=dot(sub(k.m,e.a),e.u);if(dd>.3||t<-.3||t>L+.3)return;const s=dd+Math.abs(t-L/2)*.01;if(s<bd){bd=s;best=j}});return best}
function vorOf(r,e){const j=vkFind(r,e);return j>=0?+r.vk[j].v:vorAll(r)}
function setEdge(r,e,v){v=Math.max(-1,Math.min(5,Math.round(v*1000)/1000));r.vk=(r.vk||[]).filter(Boolean);const j=vkFind(r,e);
 if(Math.abs(v-vorAll(r))<1e-4){if(j>=0)r.vk.splice(j,1);return}const m=mul(add(e.a,e.b),.5);if(j>=0)Object.assign(r.vk[j],{m,u:[...e.u],v});else r.vk.push({m,u:[...e.u],v});r.vorEig=1}
function setAll(r,v){r.vor=Math.max(0,Math.min(5,Math.round(v*1000)/1000));r.vk=[];r.vorEig=1}
// Traufe = Kante parallel zum First (Steildach), Ortgang = quer dazu
function kantenArt(g,e){if(!g||!(g.a>0))return '';if(g.eavI)return g.eavI.includes(e.i)?'Traufe':'Ortgang';/* frei */if(g.typ==='walm')return 'Traufe';const sdir=g.X!==false?[1,0]:[0,1];return Math.abs(dot(e.u,sdir))>.7?'Traufe':'Ortgang'}
const richt=n=>{const a=Math.atan2(n[1],n[0])*180/Math.PI;return a>=-45&&a<45?'Ost':a>=45&&a<135?'Nord':a>=-135&&a<-45?'Süd':'West'};

/* ================= konvexe Zerlegung und Schneiden ================= */
function inTri(p,a,b,c){const d1=cr(sub(b,a),sub(p,a)),d2=cr(sub(c,b),sub(p,b)),d3=cr(sub(a,c),sub(p,c));return d1>-1e-12&&d2>-1e-12&&d3>-1e-12}
function triang(P){P=P.slice();if(area(P)<0)P.reverse();const T=[];let g=0;while(P.length>3&&g++<500){let done=false;for(let i=0;i<P.length;i++){const a=P[(i-1+P.length)%P.length],b=P[i],c=P[(i+1)%P.length];if(cr(sub(b,a),sub(c,b))<=1e-12)continue;if(P.some(q=>len(sub(q,a))>1e-9&&len(sub(q,b))>1e-9&&len(sub(q,c))>1e-9&&inTri(q,a,b,c)))continue;T.push([a,b,c]);P.splice(i,1);done=true;break}if(!done)break}if(P.length>=3)T.push(P);return T}
const convex=P=>{const n=P.length;for(let i=0;i<n;i++)if(cr(sub(P[(i+1)%n],P[i]),sub(P[(i+2)%n],P[(i+1)%n]))<-1e-9)return false;return true};
function convexParts(P){if(area(P)<0)P=P.slice().reverse();if(convex(P))return[P];let parts=triang(P);let merged=true;
 const same=(p,q)=>len(sub(p,q))<1e-9;
 while(merged){merged=false;for(let i=0;i<parts.length&&!merged;i++)for(let j=i+1;j<parts.length&&!merged;j++){const A=parts[i],B=parts[j];
  for(let a=0;a<A.length&&!merged;a++){const a0=A[a],a1=A[(a+1)%A.length];for(let b=0;b<B.length;b++){const b0=B[b],b1=B[(b+1)%B.length];if(!(same(a0,b1)&&same(a1,b0)))continue;
   const Uu=A.slice(a+1).concat(A.slice(0,a+1));const BB=B.slice(b+1).concat(B.slice(0,b+1));// B ab b1(=a0) … b0(=a1)
   const Q=Uu.concat(BB.slice(1,BB.length-1));if(convex(Q)){parts.splice(j,1);parts[i]=Q;merged=true}break}}}}
 return parts}
// Sutherland-Hodgman: Polygon an konvexem Polygon K (Gegenuhrzeigersinn) abschneiden
function clipConvex(P,K){let out=P;for(let i=0;i<K.length&&out.length;i++){const a=K[i],b=K[(i+1)%K.length],f=q=>cr(sub(b,a),sub(q,a)),inp=out;out=[];
  for(let k=0;k<inp.length;k++){const A=inp[k],B=inp[(k+1)%inp.length],fa=f(A),fb=f(B);if(fa>=-1e-12)out.push(A);if((fa>=-1e-12)!==(fb>=-1e-12)){const t=fa/(fa-fb);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}}
 return out.filter((p,i,a)=>len(sub(p,a[(i+1)%a.length]))>1e-7)}
const asQuads=P=>{if(P.length<=4)return[P.length===3?[P[0],P[1],P[2],P[2]]:P];const out=[];for(let i=1;i<P.length-1;i+=2)out.push([P[0],P[i],P[i+1],P[Math.min(i+2,P.length-1)]]);return out};
function plane3(bot){const D=[];for(const p of bot)if(!D.some(q=>len(sub(q,p))<1e-7))D.push(p);if(D.length<3)return null;
 for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++)for(let k=j+1;k<D.length;k++){const a=D[i],b=D[j],c=D[k],det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(det)<1e-9)continue;
  const Bx=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/det,By=((c[2]-a[2])*(b[0]-a[0])-(b[2]-a[2])*(c[0]-a[0]))/det;return(x,y)=>a[2]+Bx*(x-a[0])+By*(y-a[1])}return null}

/* ================= Dachgeometrie ================= */
let CACHE={k:null,g:null},INNER=false;
function sigOf(r,top){const M=C.M,ws=M.walls.filter(w=>w.lv===top.id).map(w=>[w.a,w.b,w.type,w.bg||0]),ty=[...new Set(ws.map(w=>w[2]))].map(t=>C.WT[t]&&C.WT[t].layers);
 return JSON.stringify([r,C.flachdach&&r&&r.typ==='flach'?[C.flachdach.platten().map(p=>p.P),(t=>t&&t.ly)(C.flachdach.typ())]:0/* mod:flachdach */,M.levels.map(l=>[l.id,l.z,l.h,l.db||0]),ws,ty,M.walls.length])}
// Daten umwandeln (alte Dächer): Flachdach ohne eigenen Vorsprung bündig, Wechsel Flach/Steil setzt den Standard
function umwandeln(r){if(!r)return;if(!r.d4){r.d4=1;if(r.typ==='flach'&&!r.vorEig)r.vor=0;r.t4=r.typ;return}
 if(r.t4!==r.typ){if(!r.vorEig){if(r.typ==='flach')r.vor=0;else if(r.t4==='flach'&&!(+r.vor))r.vor=.5}r.t4=r.typ}}
function geo(orig){const r=R();if(!r||r.typ==='kein'||!C.M.levels.length)return orig?orig():undefined;umwandeln(r);const top=topLv();
 const k=sigOf(r,top);if(CACHE.k===k)return CACHE.g;let g;try{g=build(r,top,orig)}catch(e){console.warn('dach4',e);g=undefined}
 if(g===undefined)g=orig?orig():undefined;CACHE={k,g};return g}
function build(r,top,orig){const base=baseEdges(top.id);if(!base)return undefined;
 const V=base.map(e=>vorOf(r,e)),roofE=offsetPoly(base.map(e=>({p:e.p,u:e.u,n:e.n,ids:e.ids})),i=>V[i]),P=roofE.map(e=>e.a),Bp=base.map(e=>e.a);
 if(Math.abs(area(P))<.05)return undefined;
 const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),bb=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 const parts=convexParts(P),extra={poly:P,base:Bp,edges:base,roofEdges:roofE,vors:V,d4:1};
 if(r.typ==='flach'){const FA=C.FA,sTop=top.z+top.h-FA,zE=sTop+(+r.knie||0),d=+r.dicke||.41,z1=zE+d,solids=[];
  const bv=C.flachdach&&C.flachdach.randVon(r)?C.flachdach.brettV(r,base,V):V.map(()=>0),redges=offsetPoly(base,i=>bv[i]),Rp=redges.map(e=>e.a);/* mod:flachdach Randlinie: Aussenseite des Konstruktionsbretts, beim Vordach vor der Fassade */
  const K=C.flachdach&&C.flachdach.randVon(r)?C.flachdach.koerper(r,{zE,z1,base,roofE,V,bv,versetzt:d=>offsetPoly(base,i=>d+bv[i])}):null;// mod:flachdach Dachrand und Vordach
  if(K)solids.push(...K.solids);
  const EW=K&&C.dachw?C.dachw.gefaelle(r,{zE,z1,edges:redges}):null;/* mod:dachwasser Gefälle in der Dämmung */
  const zD=bv.some(v=>v>0)?zE+.01:zE;/* unter der Dämmung vor der Fassade liegt die Vordachplatte */
  for(const Q0 of K?convexParts(Rp):parts)for(const Q of EW?C.dachw.teile(Q0,EW):[Q0])for(const q of asQuads(Q)){const bot=q.map(p=>[p[0],p[1],zD]);solids.push({mat:'daemm',dach:1,ns:1,flach4:1,bot,top:bot.map(p=>[p[0],p[1],EW?EW.zS(p):z1])})}
  let aw=.36;const Aw=C.M.walls.filter(w=>w.lv===top.id&&isAW(w));if(Aw.length)aw=Math.max(...Aw.map(w=>(C.infC.get(w.id)||C.info(w)).T));
  const e=C.extents(top.id)||bb;
  return Object.assign({typ:'flach',zE,zF:z1,zTop:z1,solids,e,X:true,s0:bb[0],s1:bb[2],ce0:bb[1],ce1:bb[3],cm:(bb[1]+bb[3])/2,a:0,aw,dv:d,zAt:()=>z1,under:()=>zE},K?{rand:1,redges,rbase:Rp,brettV:bv,zR:K.zR,innen:K.innen,platten:K.platten,zTop:K.zR,...(EW?{entw:EW}:{})}:{},extra)}
 // mod:dach4 Steildach am schrägen oder unregelmässigen Grundriss (Christian 22.12.2026, Bild 911: Dach zerfiel in Dreiecke):
 // eigene Dachflächen statt des achsparallelen Kerndachs. Jede Traufkante ist eine Ebene mit der Dachneigung, das Dach ist überall
 // die tiefste Ebene (bei Traufen, die nicht parallel sind, steigt der First). Geschlossen, folgt den Wänden.
 if(steep(r)&&!roofE.every(e=>Math.abs(e.u[0])<1e-6||Math.abs(e.u[1])<1e-6)){const f=frei(r,top,base,roofE,P,bb);if(f)return Object.assign(f,extra,{d4f:1})}
 // Steildach: Grundform mit grösstem Vorsprung rechnen lassen, dann am Umriss abschneiden
 const vmax=Math.max(0,...V),v0=r.vor;let g;r.vor=vmax;try{g=orig?orig():undefined;if(g===undefined){INNER=true;try{g=C.roofGeo()}finally{INNER=false}}}finally{r.vor=v0}
 if(!g||!g.solids)return g;const ol=[],solids=[];let cutAny=false;const isRect=P.length===4&&roofE.every(e=>Math.abs(e.u[0])<1e-6||Math.abs(e.u[1])<1e-6);
 for(const S of g.solids){if(!(S.dach||S.lay)){if(S.rinne&&!isRect)continue;solids.push(S);continue}
  const Q2=S.bot.map(p=>[p[0],p[1]]),qa=Math.abs(area(Q2));if(qa<1e-6){solids.push(S);continue}
  let Qc=area(Q2)<0?Q2.slice().reverse():Q2;const pcs=[];for(const K of parts){const c=clipConvex(Qc,K);if(c.length>=3&&Math.abs(area(c))>1e-6)pcs.push(c)}
  const tot=pcs.reduce((s,c)=>s+Math.abs(area(c)),0);if(pcs.length===1&&Math.abs(tot-qa)<1e-5){solids.push(S);if(S.dach&&!S.lay&&S.ns)ol.push(S);continue}
  if(!pcs.length){cutAny=true;continue}const zf=plane3(S.bot);if(!zf){solids.push(S);continue}const dz=S.top[0][2]-S.bot[0][2];cutAny=true;
  for(const c of pcs){for(const q of asQuads(c)){const bot=q.map(p=>[p[0],p[1],zf(p[0],p[1])]);solids.push({...S,ns:1,bot,top:bot.map(p=>[p[0],p[1],p[2]+dz])})}
   if(S.dach&&!S.lay){const P3=c.map(p=>[p[0],p[1],zf(p[0],p[1])]);ol.push({ring:P3,dz})}}}
 const out=Object.assign({},g,extra,{solids});if(cutAny){out.d4ol=ol.filter(o=>o.ring);out.outl=[]}return out}
{const orig=STX.roof;STX.roof=()=>INNER?(orig?orig():undefined):geo(orig)}

/* ================= Steildach frei (schräger/unregelmässiger Grundriss) ================= */
const DEG=Math.PI/180;
function clipF(P,f){const out=[];for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],fa=f(A),fb=f(B);if(fa>=-1e-9)out.push(A);if((fa>=-1e-9)!==(fb>=-1e-9)){const t=fa/(fa-fb);out.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}
 return out.filter((p,i,a)=>len(sub(p,a[(i+1)%a.length]))>1e-7)}
// Traufkanten: Walm alle; Sattel die Kanten etwa parallel zur längsten Kante (First quer: «first» = y); Pult die längste davon auf einer Seite
function traufen(r,base){const L=base.map(e=>len(sub(e.b,e.a)));let i0=0;L.forEach((l,i)=>{if(l>L[i0]+1e-9)i0=i});let u0=base[i0].u;if(r.first==='y')u0=[-u0[1],u0[0]];
 if(r.typ==='walm')return base.map((e,i)=>i);const c=base.map((e,i)=>i).filter(i=>L[i]>.3&&Math.abs(dot(base[i].u,u0))>Math.cos(35*DEG));if(!c.length)return[i0];
 if(r.typ==='pult'){const q=[-u0[1],u0[0]],want=r.hoch===-1?1:-1;let c2=c.filter(i=>Math.sign(dot(base[i].n,q))===want);if(!c2.length)c2=c;return[c2.reduce((b,i)=>L[i]>L[b]?i:b,c2[0])]}
 return c}
function frei(r,top,base,roofE,P,bb){const M=C.M,FA=C.FA,WT=C.WT,d=+r.dicke||.41,SH=.16;let ins=.17,aw=.36;
 const Aw=M.walls.filter(w=>w.lv===top.id&&WT[w.type]&&WT[w.type].layers.some(l=>l[0]==='daemm'));const Ts=Aw.map(w=>(C.infC.get(w.id)||C.info(w)).T);if(Ts.length)aw=Math.max(...Ts);
 if(Aw.length){const ly=WT[Aw[0].type].layers,ci=ly.findIndex(l=>l[0]==='mauer'||l[0]==='beton');ins=ly.slice(ci+1).reduce((s,l)=>s+l[1],0)}
 const a=Math.max(5,Math.min(60,+r.neig||35))*DEG,tg=Math.tan(a),dv=d/Math.cos(a),sTop=top.z+top.h-FA,zE=sTop+SH-tg*ins+(+r.knie||0),zb=top.z+top.h;
 const warn=[];if(r.dg)warn.push('Dachgeschoss unter dem Dach: am schrägen Grundriss noch nicht, das Dach sitzt auf dem obersten Geschoss.');
 if((r.gb||[]).length)warn.push('Gauben: am schrägen Grundriss noch nicht dargestellt.');
 let Pc=area(P)<0?P.slice().reverse():P.slice();
 if(!convex(Pc)){const n={sattel:'Satteldach',walm:'Walmdach',pult:'Pultdach'}[r.typ];
  return{fail:1,typ:r.typ,warn:[`${n} auf diesem Grundriss (schräg und mit einspringender Ecke) nicht möglich. Vorschlag: Flachdach, oder Grundriss in rechteckige Teile mit je eigenem Dach teilen.`],solids:[],e:C.extents(top.id)||bb,X:true,s0:bb[0],s1:bb[2],ce0:bb[1],ce1:bb[3],cm:(bb[1]+bb[3])/2,a,tg,dv,aw,zE,zF:zE,zTop:zE,sTop,ins,zAt:()=>zE,under:()=>zE}}
 const eav=traufen(r,base),pl=eav.map(i=>{const e=base[i];return{i,A:zE+tg*dot(e.a,e.n),Bx:-tg*e.n[0],By:-tg*e.n[1]}}),zP=(k,q)=>k.A+k.Bx*q[0]+k.By*q[1];
 const zU=q=>Math.min(...pl.map(k=>zP(k,q)));
 // Dachflächen: Bereich, in dem die Ebene die tiefste ist
 const faces=[];for(const k of pl){let R0=Pc;for(const j of pl){if(j===k)continue;R0=clipF(R0,q=>zP(j,q)-zP(k,q));if(R0.length<3)break}if(R0.length>=3&&Math.abs(area(R0))>1e-4)faces.push({k,ring:R0})}
 if(!faces.length)return null;const solids=[],ol=[];let zF=-1e9;
 for(const {k,ring} of faces){let bot2=ring.slice();if(area(bot2)>0)bot2.reverse();const P3=bot2.map(q=>[q[0],q[1],zP(k,q)]);ol.push({ring:P3,dz:dv});for(const q of P3)zF=Math.max(zF,q[2]+dv);
  for(const q of asQuads(bot2)){const bot=q.map(p=>[p[0],p[1],zP(k,p)]);solids.push({mat:'daemm',dach:1,ns:1,bot,top:bot.map(p=>[p[0],p[1],p[2]+dv])});
   let off=0;for(const [m,t] of C.RAUF||[]){const tt=t||Math.max(.08,d-.17),o1=off+tt/Math.cos(a);solids.push({mat:m,lay:1,bot:bot.map(p=>[p[0],p[1],p[2]+off]),top:bot.map(p=>[p[0],p[1],p[2]+o1])});off=o1}}}
 // Wand über der obersten Decke bis unter das Dach (Kniestock, Giebel), je Fassade an den Knicken der Dachunterseite geteilt
 for(const e of base){const ab=sub(e.b,e.a),ts=[0,1];for(let x=0;x<pl.length;x++)for(let y=x+1;y<pl.length;y++){const f0=zP(pl[x],e.a)-zP(pl[y],e.a),f1=zP(pl[x],e.b)-zP(pl[y],e.b);if((f0>0)!==(f1>0)&&Math.abs(f0-f1)>1e-9){const t=f0/(f0-f1);if(t>1e-4&&t<1-1e-4)ts.push(t)}}
  ts.sort((p,q)=>p-q);const inn=mul(e.n,-aw);
  for(let s=0;s<ts.length-1;s++){if(ts[s+1]-ts[s]<1e-4)continue;const o0=add(e.a,mul(ab,ts[s])),o1=add(e.a,mul(ab,ts[s+1])),q=[o0,o1,add(o1,inn),add(o0,inn)],bot=q.map(p=>[p[0],p[1],zb]),tp=q.map(p=>[p[0],p[1],Math.max(zb+.005,zU(p))]);
   if(tp.every((p,j)=>p[2]-bot[j][2]<.006))continue;solids.push({mat:'mauer',giebel:1,kn:1,bot,top:tp})}}
 // Dachrinne an den Traufen (Fallrohre setzt mod/huelle)
 for(const k of pl){const e=roofE[k.i];if(!e||len(sub(e.b,e.a))<.2)continue;const z=zP(k,mul(add(e.a,e.b),.5))+dv*.4-.12,o=mul(e.n,.16),q=[e.a,e.b,add(e.b,o),add(e.a,o)].map(p=>[p[0],p[1],z]);solids.push({mat:'frame',rinne:1,bot:q,top:q.map(p=>[p[0],p[1],p[2]+.12])})}
 // First- und Gratlinien für den Grundriss: Kanten, die zwei Dachflächen teilen
 const ridge=[];for(const {k,ring} of faces)for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];if(len(sub(q,p))<.02)continue;
  if(pl.some(j=>j!==k&&Math.abs(zP(j,p)-zP(k,p))<1e-6&&Math.abs(zP(j,q)-zP(k,q))<1e-6)&&!ridge.some(s=>(len(sub(s[0],q))<1e-6&&len(sub(s[1],p))<1e-6)||(len(sub(s[0],p))<1e-6&&len(sub(s[1],q))<1e-6)))ridge.push([p,q,zP(k,p),zP(k,q)])}
 const under=(x,y)=>zU([x,y]);
 return{typ:r.typ,sTop,ins,zE,zF,zTop:zF,solids,e:C.extents(top.id)||bb,X:true,s0:bb[0],s1:bb[2],ce0:bb[1],ce1:bb[3],cm:(bb[1]+bb[3])/2,a,tg,dv,aw,ph:r.hoch===-1?-1:1,
  zAt:(x,y)=>under(x,y)+dv,under,d4ol:ol,outl:[],ridge,eavI:eav,warn}}

// Schnitt/Fassade: Umrisslinie der Dachkörper (Stücke ohne Fugen)
H.elevPost.push(D=>{const g=D.RG;if(!g||!g.d4)return;const E=D.E,U=p=>(p[0]-E.O[0])*E.u[0]+(p[1]-E.O[1])*E.u[1],Dp=p=>(p[0]-E.O[0])*E.v[0]+(p[1]-E.O[1])*E.v[1];
 if(g.typ==='flach'){if(g.rand)return;/* mod:flachdach zeichnet Rand und Vordach selbst */const ds=g.poly.map(Dp),us=g.poly.map(U);if(E.cut&&(Math.max(...ds)<=0||Math.min(...ds)<0))return;const u0=Math.min(...us),u1=Math.max(...us);
  D.items.push({t:'p',d:Math.min(...ds)-.0105,pts:[[u0,g.zE],[u1,g.zE],[u1,g.zF],[u0,g.zF]],u0,u1,fill:'none',dach:1});return}
 for(const o of g.d4ol||[]){const ds=o.ring.map(Dp);if(E.cut&&(Math.max(...ds)<=0||Math.min(...ds)<0))continue;
  for(const dz of [0,o.dz]){const pts=o.ring.map(p=>[U(p),p[2]+dz]),us=pts.map(p=>p[0]);if(Math.abs(C.polyArea(pts))<1e-3)continue;D.items.push({t:'p',d:Math.min(...ds)-.0105,pts,u0:Math.min(...us),u1:Math.max(...us),fill:'none',dach:1})}}});

/* ================= Grundriss: Griffe, Vorsprung an der Kante ================= */
const oben=lv=>lv===topLv().id||lv==='~DA'/* mod:dachaufsicht */,onTop=()=>C.viewMode==='plan'&&oben(C.M.cur);
const active=()=>C.sel==='DACH'&&onTop()&&R()&&R().typ!=='kein'&&C.tool==='sel';
let DRAG=null;
// nicht gewählt: schmales Band knapp ausserhalb der Dachkante wählt das Dach (bündiges Flachdach liegt auf der Wandkante)
H.planDraw.push(lv=>{if(active()||C.viewMode!=='plan'||C.tool!=='sel'||!C.M.levels.length||!oben(lv))return'';const g=C.roofGeo();if(!g||!g.d4)return'';const off=4/(C.pv&&C.pv.s||50),f1=v=>v.toFixed(1);
 return g.roofEdges.map(e=>{if(len(sub(e.b,e.a))<.05)return'';const a=C.W2S(add(e.a,mul(e.n,off))),b=C.W2S(add(e.b,mul(e.n,off)));return `<line data-id="DACH" class="d4hit" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="transparent" stroke-width="6"/>`}).join('')});
H.planDraw.push(lv=>{if(!active()||!oben(lv))return'';const g=C.roofGeo();if(!g||!g.d4)return'';const r=R(),T=C.T,S=p=>C.W2S(p),f1=v=>v.toFixed(1);let o='<g class="d4">';
 const E=g.roofEdges,N=E.length,gs=7,fs=Math.max(10,T(2));
 for(let i=0;i<N;i++){const e=E[i],a=S(e.a),b=S(e.b);if(len(sub(e.b,e.a))<.02)continue;o+=`<line data-id="DACH" data-d4e="${i}" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="transparent" stroke-width="12" style="cursor:move"/>`}
 for(let i=0;i<N;i++){const e=E[i],B=g.edges[i];if(len(sub(e.b,e.a))<.02)continue;const m=mul(add(e.a,e.b),.5),c=S(m),eig=vkFind(r,B)>=0,
   lp=S(add(m,mul(e.n,.0))),dn=nrm(sub(S(add(m,e.n)),c)),q=[lp[0]+dn[0]*(fs*1.4),lp[1]+dn[1]*(fs*1.4)],t=f2(g.vors[i]),w=fs*.62*t.length+8;
  o+=`<rect data-id="DACH" data-d4e="${i}" x="${f1(c[0]-gs/2)}" y="${f1(c[1]-gs/2)}" width="${gs}" height="${gs}" fill="#fff" stroke="#0a84ff" stroke-width="1.5" style="cursor:move"/>`;
  o+=`<g data-id="DACH" data-d4v="${i}" style="cursor:text"><rect x="${f1(q[0]-w/2)}" y="${f1(q[1]-fs*.7)}" width="${f1(w)}" height="${f1(fs*1.4)}" rx="3" fill="#fff" stroke="${eig?'#0a84ff':'#9db7d6'}" stroke-width="1"/><text x="${f1(q[0])}" y="${f1(q[1]+fs*.35)}" text-anchor="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="#0a2540">${t}</text></g>`}
 for(let i=0;i<N;i++){const c=S(E[i].a);o+=`<circle data-id="DACH" data-d4c="${i}" cx="${f1(c[0])}" cy="${f1(c[1])}" r="4.5" fill="#0a84ff" stroke="#fff" stroke-width="1.5" style="cursor:move"/>`}
 return o+'</g>'});
// Fang beim Ziehen: 5 cm, bündig (0), gleich wie eine andere Kante
function fang(v,i,g,e){const px=8/(C.pv&&C.pv.s||50);if(e&&e.altKey)return Math.round(v*100)/100;if(Math.abs(v)<px)return 0;for(const [j,w] of g.vors.entries())if(j!==i&&Math.abs(v-w)<px*.6)return w;return Math.round(v*20)/20}
H.down.unshift((e,p)=>{if(e.button!==0||!active())return false;const t=e.target&&e.target.closest&&e.target.closest('[data-d4e],[data-d4c],[data-d4v]');if(!t)return false;
 const g=C.roofGeo();if(!g||!g.d4)return false;e.preventDefault();e.stopPropagation();
 if(t.dataset.d4v!=null){edit(+t.dataset.d4v,t);return true}
 const r=R();DRAG={e:t.dataset.d4e!=null?+t.dataset.d4e:null,c:t.dataset.d4c!=null?+t.dataset.d4c:null,p0:p,snap:JSON.stringify({vor:r.vor,vk:r.vk||[],vorEig:r.vorEig}),moved:false,g,el:t};return true});
H.move.unshift((e,p)=>{if(!DRAG)return false;const r=R(),g=DRAG.g;if(!DRAG.moved&&len(sub(p,DRAG.p0))*(C.pv.s||50)<4)return true;DRAG.moved=true;
 const set=i=>{const B=g.edges[i];setEdge(r,B,fang(dot(sub(p,B.p),B.n),i,g,e))};
 if(DRAG.e!=null)set(DRAG.e);else{const N=g.edges.length;set(DRAG.c);set((DRAG.c-1+N)%N)}
 C.renderPlan();return true});
H.up.unshift((e,p)=>{if(!DRAG)return false;const d=DRAG;DRAG=null;if(!d.moved){if(d.e!=null){const lab=C.svg.querySelector(`[data-d4v="${d.e}"]`);if(lab)edit(d.e,lab)}return true}
 const r=R(),g=C.roofGeo();C.commit();if(g&&g.d4){const i=d.e!=null?d.e:d.c;C.say(`Dachvorsprung Kante ${i+1}: ${f2(g.vors[i])} m${d.c!=null?', Kante '+(((d.c-1+g.edges.length)%g.edges.length)+1)+': '+f2(g.vors[(d.c-1+g.edges.length)%g.edges.length])+' m':''}. Ctrl+Z holt zurück.`)}return true});
// Zahl eintippen: «60» = 60 cm, «0.60» = 0.60 m, «60cm», «0.6 m»
function zahl(s){s=String(s||'').trim().toLowerCase().replace(',','.');const m=s.match(/^([+-]?\d*(?:\.\d+)?)\s*(cm|m)?$/);if(!m||m[1]===''||m[1]==='-'||m[1]==='+')return null;const v=parseFloat(m[1]);if(!isFinite(v))return null;
 if(m[2]==='cm')return v/100;if(m[2]==='m')return v;return /\./.test(m[1])?v:v/100}
let EDIT=null;
function edit(i,anchor){const g=C.roofGeo();if(!g||!g.d4||!g.edges[i])return;endEdit(false);const b=anchor.getBoundingClientRect(),inp=document.createElement('input');inp.id='d4in';inp.value=f2(g.vors[i]);
 Object.assign(inp.style,{position:'fixed',left:(b.left+b.width/2-40)+'px',top:(b.top+b.height/2-12)+'px',width:'80px',zIndex:1600,font:'600 12px system-ui,sans-serif',border:'2px solid #0a84ff',borderRadius:'6px',padding:'2px 4px',textAlign:'center'});
 inp.title='Vorsprung dieser Kante: 60 = 60 cm, 0.60 = 0.60 m · Enter';document.body.appendChild(inp);EDIT={i,inp};setTimeout(()=>{inp.focus();inp.select()},0);
 inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter'){ev.preventDefault();endEdit(true)}if(ev.key==='Escape'){ev.preventDefault();endEdit(false)}});
 inp.addEventListener('blur',()=>endEdit(true));C.say('Vorsprung Kante '+(i+1)+' eintippen (60 = 60 cm), Enter.')}
function endEdit(ok){if(!EDIT)return;const {i,inp}=EDIT;EDIT=null;const v=zahl(inp.value);inp.remove();if(!ok)return;if(v==null){C.say('Zahl nicht erkannt – z. B. 60 oder 0.60.');return}kante(i,v)}
function kante(i,v){const g=C.roofGeo();if(!g||!g.d4||!g.edges[i])return;setEdge(R(),g.edges[i],v);C.commit();C.say(`Dachvorsprung Kante ${i+1} (${richt(g.edges[i].n)}): ${f2(v)} m.`)}
function alle(v){setAll(R(),v);C.commit();C.say(`Dachvorsprung ${f2(v)} m an allen Kanten.`)}
function artSet(art,v){const g=C.roofGeo();if(!g||!g.d4)return;const r=R();let n=0;g.edges.forEach(e=>{if(kantenArt(g,e)===art){setEdge(r,e,v);n++}});C.commit();C.say(`${art}: Vorsprung ${f2(v)} m (${n} Kante${n===1?'':'n'}).`)}
// nächste Kante zu einem Punkt (Rechtsklick)
function naechste(p){const g=C.roofGeo();if(!g||!g.d4)return -1;let bi=-1,bd=1e9;g.roofEdges.forEach((e,i)=>{const v=sub(e.b,e.a),L2=dot(v,v)||1,t=Math.max(0,Math.min(1,dot(sub(p,e.a),v)/L2)),d=len(sub(p,add(e.a,mul(v,t))));if(d<bd){bd=d;bi=i}});return bi}
H.ctx=H.ctx||[];H.ctx.push((el,id,p)=>{if(id!=='DACH'||!R()||R().typ==='kein')return[];const g=C.roofGeo();if(!g||!g.d4)return[];const out=[];
 const i=p&&C.viewMode==='plan'?naechste(p):-1;
 const ask=async(titel,wert,f)=>{const s=C.frage?await C.frage({titel,text:'60 = 60 cm, 0.60 = 0.60 m',wert,ok:'Übernehmen'}):null;if(s==null)return;const v=zahl(s);if(v==null){C.say('Zahl nicht erkannt.');return}f(v)};
 if(i>=0)out.push({t:`Vorsprung Kante ${i+1} (${richt(g.edges[i].n)}) …`,f:()=>ask(`Dachvorsprung Kante ${i+1}`,f2(g.vors[i]),v=>kante(i,v))},{t:`Kante ${i+1} bündig an der Wand`,f:()=>kante(i,0)});
 out.push({t:'Vorsprung alle Kanten …',f:()=>ask('Dachvorsprung alle Kanten',f2(vorAll(R())),alle)});return out});


// Grundriss: First- und Gratlinien des freien Steildachs, Hinweis, wenn die Dachform hier nicht geht
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||!C.M.levels.length||lv!==topLv().id)return'';const g=C.roofGeo();if(!g||!g.d4f)return'';const T=C.T,lw=C.lw,da=`${T(4)} ${T(1)} ${T(.6)} ${T(1)}`,S=p=>C.W2S(p);let o='';
 for(const [p,q] of g.ridge||[]){const a=S(p),b=S(q);o+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#333" stroke-width="${lw(.18)}" stroke-dasharray="${da}" pointer-events="none" data-d4first="1"/>`}
 let hi=null;for(const s of g.ridge||[])for(const [p,z] of [[s[0],s[2]],[s[1],s[3]]])if(!hi||z>hi.z)hi={p,z};
 if(hi){const a=S(hi.p);o+=`<text x="${a[0]+T(1.5)}" y="${a[1]-T(1)}" font-size="${T(2)}" font-family="${C.FONT}" fill="#333" pointer-events="none">First +${C.fm(hi.z+g.dv)}</text>`}
 if(g.warn&&g.warn.length&&g.poly){const c=S(C.labelPt?C.labelPt(g.poly):g.poly[0]);o+=`<text x="${c[0]}" y="${c[1]-T(6)}" text-anchor="middle" font-size="${T(2)}" font-family="${C.FONT}" fill="#c00" pointer-events="none" data-d4warn="1">${esc(g.warn[0])}</text>`}
 return o});
let WSIG='';H.refresh.push(()=>{const r=R();if(!r||!steep(r)||!C.M.levels.length)return;const g=C.roofGeo(),w=g&&g.warn&&g.warn.length?g.warn.join(' '):'';if(w&&w!==WSIG)C.say(w);WSIG=w});
/* ================= Optionen: Kontextleiste links ================= */
{const st=document.createElement('style');st.textContent='#topt .d4f{display:grid;grid-template-columns:1fr 1fr;gap:4px}#topt .d4f .tpl{margin:0}#topt .d4r{display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px}#topt .d4r span{flex:1;min-width:0}#topt .d4r small{color:#6b7280;margin-left:5px}#topt .d4r input{width:52px}#topt .d4r.eig input{border-color:#0a84ff;font-weight:600}';document.head.appendChild(st)}
const FORMS=[['flach','Flach'],['pult','Pult'],['sattel','Sattel'],['walm','Walm']];
const cmv=v=>String(Math.round(v*100));
function optHtml(){const r=R();if(!r)return'';const g=C.roofGeo(),st=steep(r);let h=`<h4>Dachform</h4><div class="d4f">`+FORMS.map(([k,n])=>`<button class="tpl ${r.typ===k?'on':''}" data-d4f="${k}">${n}</button>`).join('')+`<button class="tpl ${r.typ==='kein'?'on':''}" data-d4f="kein">kein Dach</button></div>`;
 if(r.typ==='kein')return h;
 if(g&&g.warn&&g.warn.length)h+=g.warn.map(w=>`<p class="sub" style="color:#c00" data-d4warn="1">${esc(w)}</p>`).join('')+(g.fail?`<button class="tpl" data-d4f="flach">Flachdach übernehmen</button>`:'');
 h+=`<div class="kzrow">${st?`<label>Neigung <input data-d4i="neig" value="${esc(String(+r.neig||35))}"> °</label>`:''}<label>Vorsprung alle Kanten <input data-d4i="vor" value="${cmv(vorAll(r))}"> cm</label></div>`;
 if(g&&g.d4){if(st&&r.typ!=='walm'){const v=art=>{const vs=g.edges.map((e,i)=>kantenArt(g,e)===art?g.vors[i]:null).filter(x=>x!=null);return vs.length&&vs.every(x=>Math.abs(x-vs[0])<1e-4)?cmv(vs[0]):''};
   h+=`<div class="kzrow"><label>Traufe <input data-d4i="tr" value="${v('Traufe')}"> cm</label><label>Ortgang <input data-d4i="og" value="${v('Ortgang')}"> cm</label></div>`}
  h+=`<h4>Vorsprung je Kante</h4><div class="d4k">`+g.edges.map((e,i)=>{const eig=vkFind(r,e)>=0,art=kantenArt(g,e);return `<div class="d4r${eig?' eig':''}" data-d4row="${i}"><span>${i+1} · ${richt(e.n)}${art?' · '+art:''}<small>${f2(len(sub(e.b,e.a)))} m</small></span><input data-d4k="${i}" value="${cmv(g.vors[i])}"> cm</div>`}).join('')+`</div>`}
 if(C.typen&&C.typen.all){const gr=r.typ==='flach'?['flach']:['steil'],ds=Object.values(C.typen.all()).filter(d=>d.cat==='dach'&&gr.includes(d.gr));
  h+=`<h4>Dachaufbau</h4><select data-d4t="1" style="width:100%"><option value="">– Stärke von Hand (${Math.round((+r.dicke||.41)*100)} cm) –</option>${ds.map(d=>`<option value="${esc(d.k)}" ${d.k===r.dt?'selected':''}>${esc(d.kurz+' – '+d.name)}</option>`).join('')}</select>`}
 return h+`<p class="sub kzsub">Im Plan: Kante oder Ecke ziehen, Zahl an der Kante antippen und eintippen, Rechtsklick an der Kante. Flachdach ohne Vorsprung = bündig an der Aussenwand.</p>`}
H.toolOpt.push(t=>t==='sel'&&C.sel==='DACH'&&C.viewMode==='plan'&&R()?optHtml():'');
let OSIG=null;
H.refresh.push(()=>{if(EDIT&&!active())endEdit(false);const s=C.sel==='DACH'&&C.viewMode==='plan'&&C.tool==='sel'?JSON.stringify(R())+'|'+C.M.cur:null;
 if(s!==OSIG){const was=OSIG;OSIG=s;const f=document.activeElement;if(f&&f.closest&&f.closest('#topt')&&s&&was)return;if(s||was)C.toolOpt()}});
function form(k){const r=R();if(k==='kein'){r.typ='kein';C.commit();C.say('Kein Dach.');return}if(C.dach3d&&C.dach3d.form){C.dach3d.form(k)}else{r.typ=k;C.commit()}C.select('DACH')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#topt [data-d4f]');if(!b)return;e.stopPropagation();form(b.dataset.d4f)},true);// Erfassen: der Kern baut #topt beim Klick neu
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.closest||!t.closest('#topt'))return;const r=R();if(!r)return;
 if(t.dataset.d4t){r.dt=t.value||undefined;if(C.typen&&C.typen.sync)C.typen.sync();C.commit();return}
 if(t.dataset.d4i==='neig'){const v=parseFloat(String(t.value).replace(',','.'));if(!(v>=5&&v<=60)){C.say('Neigung 5°–60°.');C.toolOpt();return}if(C.dach3d)C.dach3d.apply('neig',v);else{r.neig=v;C.commit()}return}
 const key=t.dataset.d4i||(t.dataset.d4k!=null?'k':null);if(!key)return;if(t.value.trim()===''&&key==='k'){const g=C.roofGeo();if(g&&g.d4)setEdge(r,g.edges[+t.dataset.d4k],vorAll(r));C.commit();return}
 const v=zahl(t.value);if(v==null){C.say('Zahl nicht erkannt – z. B. 60 oder 0.60.');C.toolOpt();return}
 if(key==='vor')alle(v);else if(key==='tr')artSet('Traufe',v);else if(key==='og')artSet('Ortgang',v);else if(key==='k')kante(+t.dataset.d4k,v)});
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t&&t.closest&&t.closest('#topt')&&(t.dataset.d4i||t.dataset.d4k!=null)){e.preventDefault();e.stopPropagation();t.blur()}},true);

// Befehl «vorsprung 60» gilt für alle Kanten (eigene Kantenwerte weg); «vorsprung kante 2 80»
H.commands.unshift(s=>{const r=R();if(!r||r.typ==='kein')return null;let m;
 if((m=s.match(/^(?:dach)?(?:vordach|vorsprung)\s+kante\s+(\d+)\s+(.+)$/))){const g=C.roofGeo(),i=+m[1]-1,v=zahl(m[2]);if(!g||!g.d4||!g.edges[i]||v==null)return 'Kante oder Zahl nicht erkannt.';kante(i,v);return `Dachvorsprung Kante ${i+1}: ${f2(v)} m.`}
 if((m=s.match(/^(?:dach)?(?:vordach|vorsprung)\s+(\d+(?:[.,]\d+)?\s*(?:cm|m)?)$/))){const v=zahl(m[1]);if(v==null)return null;alle(v);return `Dachvorsprung ${f2(v)} m an allen Kanten.`}
 return null});

C.dach4={baseEdges,geo:()=>C.roofGeo(),setEdge:(i,v)=>kante(i,v),alle,artSet,zahl,convexParts,asQuads};
