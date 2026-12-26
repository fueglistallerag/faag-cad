// mod:gelaender – Geländer als eigenes Bauteil, Absturzprüfung SIA 358, Terrassenränder ohne Abtreppung, Sektionaltor, Stütze 3D,
// Kragplatte unter auskragenden Geschossen (Christian 20.12.2026, Bilder gelaender1/2, terrasse-abtreppung, hoermann, 3d-stuetze-gelaender).
// 1. Nie automatisch ein Geländer («nicht BFU-konform … immer weglassen»): Terrassen bekommen den Dachrand (Blende), das alte
//    Auto-Geländer von mod/huelle.js ist weg. Prüfung SIA 358: freie Kante mit Absturzhöhe > 1.00 m ohne Absturzsicherung → Fehler
//    mit Schnellkorrektur «Geländer setzen» (Marke im Plan, Kante rot gestrichelt).
// 2. Werkzeug «Geländer» (Zeichnen › Bauteile): zwei Punkte entlang der Kante klicken (fängt an der freien Terrassenkante),
//    Doppelklick = ganze Kante. Art: Staketen (Öffnungen ≤ 12 cm) oder Glas. Montage stirnseitig / seitlich / auf Konsole – nie
//    durch das Blech des Dachrands. Höhe nach SIA 358: 1.00 m (0.90 m nur für die massive Brüstung ≥ 20 cm selbst); ist eine Brüstung da,
//    wird nur der Rest ergänzt (Aufsatz oder nur Handlauf). Grundriss, Fassade/Schnitt, 3D. Je Kante nur eines.
// 3. Dachrand/Blende nur an freien Kanten (mod/huelle.js: kein Rand entlang der Fassade darüber, endet an der Wand).
// 4. Terrasse: Ränder als genaue Polygone (Wandflächen gefangen) – schräge Kanten ohne Abtreppung, Platten am Rand geschnitten.
// 5. Sektionaltor: Sturzhöhe, Einbautiefe = Torhöhe (RM) + 750 mm, Laufschienen gestrichelt (mod/einbau.js), im 3D unter der Decke,
//    Kollisionsprüfung mit Decke, Unterzug und Leuchten.
// 6./7. Stütze im 3D nur bis Unterkante der Decke/Terrassenplatte darüber; Fallrohr endet auf der Terrasse (auch über dem Dachrand);
//    auskragende Geschosse bekommen unten eine Platte mit Untersicht (vorher schwebte die Wand über nichts).
// Daten: C.M.gelaender (GL…): {id,lv,a,b,art,mont:'stirn'|'seit'|'kons',h?:Schutzhöhe von Hand,sp?,begr?}.
// Tragwerk, Füllung, Handlauf, eigenes Muster und Prüfung: mod/gelbau.js (eine Quelle für Ansicht, Schnitt, 3D, Mengen); Auswahl rechts: mod/geldlg.js.
import {ART,PLATTE,spec,teile,sortiert,svgTeil,segPoly,koerper,lochMat,farbeF,farbeT,hlMass,text as gelText,kopie} from './gelbau.js';
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=a=>Math.hypot(a[0],a[1]);
const cr=(a,b)=>a[0]*b[1]-a[1]*b[0],nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const f2=v=>(Math.round(v*100)/100).toFixed(2),cmv=v=>Math.round(v*100),esc=s=>C.esc(String(s));
const $=s=>document.querySelector(s);
export {ART};
export const MONT={stirn:'stirnseitig (an der Platte)',seit:'seitlich (Innenseite Rand)',kons:'auf Konsole'};
const QS='SIA 358 (Absturzsicherung ab Absturzhöhe 1.00 m, Schutzhöhe 1.00 m, 0.90 m nur für die massive Brüstung ≥ 20 cm selbst; Öffnungen ≤ 12 cm)';

C.KINDS.push('gelaender');C.XK.push({k:'gelaender',pre:'GL',name:'Geländer'});
H.start.push(()=>{const M=C.M;if(M.store)M.store.gelaender=M.store.gelaender||[];M.gelaender=M.gelaender||[];setTimeout(migrate,0)});
const ana=()=>{try{return C.huelle&&C.huelle.ana()}catch(e){return null}};
const terrEl=t=>(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);

/* ================= Terrasse als genaues Polygon ================= */
// Rand einer Zellmenge als geschlossene Linienzüge (Fläche links)
function traceLoops(A,f){const {nx,ny,xs,ys,K}=A,E=new Map(),key=(i,j)=>i+','+j;
 const put=(a,b)=>{const k=key(a[0],a[1]);if(!E.has(k))E.set(k,[]);E.get(k).push(b)},g=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&!!f(K(i,j));
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(!g(i,j))continue;if(!g(i,j-1))put([i,j],[i+1,j]);if(!g(i+1,j))put([i+1,j],[i+1,j+1]);if(!g(i,j+1))put([i+1,j+1],[i,j+1]);if(!g(i-1,j))put([i,j+1],[i,j])}
 const loops=[];
 for(const [k0,lst] of E){while(lst.length){const s=k0.split(',').map(Number);let cur=lst.pop(),dir=[cur[0]-s[0],cur[1]-s[1]];const P=[s];let guard=0;
   while(guard++<200000){const k=key(cur[0],cur[1]);if(k===k0)break;P.push(cur);const cand=E.get(k);if(!cand||!cand.length)break;
    let bi=0,bs=-1;cand.forEach((q,ii)=>{const d=[q[0]-cur[0],q[1]-cur[1]],c=cr(dir,d),dt=dot(dir,d),sc=c>0?2:dt>0?1:0;if(sc>bs){bs=sc;bi=ii}});
    const q=cand.splice(bi,1)[0];dir=[q[0]-cur[0],q[1]-cur[1]];cur=q}
   loops.push(P.map(([i,j])=>[xs[i],ys[j]]))}}
 return loops.map(dropColl).filter(L=>L.length>=3)}
function dropColl(P){const o=[];const n=P.length;for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n];if(len(sub(b,a))<1e-6)continue;if(Math.abs(cr(sub(b,a),sub(c,b)))<1e-9&&dot(sub(b,a),sub(c,b))>0)continue;o.push(b)}return o}
const dSeg=(p,a,b)=>{const u=sub(b,a),L2=dot(u,u);if(L2<1e-12)return len(sub(p,a));const t=Math.max(0,Math.min(1,dot(sub(p,a),u)/L2));return len(sub(p,add(a,mul(u,t))))};
function dp(P,tol){if(P.length<3)return P.slice();const a=P[0],b=P[P.length-1];let im=0,dm=-1;for(let i=1;i<P.length-1;i++){const d=dSeg(P[i],a,b);if(d>dm){dm=d;im=i}}
 if(dm<=tol)return[a,b];const l=dp(P.slice(0,im+1),tol),r=dp(P.slice(im),tol);return l.slice(0,-1).concat(r)}
function dpClosed(P,tol){const n=P.length;if(n<5)return P.slice();let c=[0,0];P.forEach(q=>c=add(c,q));c=mul(c,1/n);
 let i0=0,d0=-1;P.forEach((q,i)=>{const d=len(sub(q,c));if(d>d0){d0=d;i0=i}});const R=P.slice(i0).concat(P.slice(0,i0));let i1=1,d1=-1;R.forEach((q,i)=>{const d=len(sub(q,R[0]));if(d>d1){d1=d;i1=i}});
 const a=dp(R.slice(0,i1+1),tol),b=dp(R.slice(i1).concat([R[0]]),tol);return a.slice(0,-1).concat(b.slice(0,-1))}
// Wandflächen (alle Schichtgrenzen) und Raumränder als Fanglinien
function faceLines(lvIds,oo){const o=[];for(const w of C.M.walls){if(!lvIds.includes(w.lv)||w.arc)continue;const I=C.infC.get(w.id);if(!I||!I.d)continue;for(const d of (oo?[I.d[0],I.d[I.d.length-1]]/* mod:terrasse3 Terrassenfläche nur an Wandoberflächen (endet an der Fassade, nie unter der Dämmung) */:I.d))o.push({p:C.pt(I,0,d),u:I.u})}
 for(const r of C.M.rooms){if(!lvIds.includes(r.lv))continue;const P=r.poly;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=len(sub(b,a));if(L>.2)o.push({p:a,u:mul(sub(b,a),1/L)})}}return o}
function isect(l0,l1){const c=cr(l0.u,l1.u);if(Math.abs(c)<.02)return null;const t=cr(sub(l1.p,l0.p),l1.u)/c;return add(l0.p,mul(l0.u,t))}
function snapLoop(P,lines,okQ){const n=P.length;if(n<3)return P;const Ls=[];
 for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],L=len(sub(b,a)),u=mul(sub(b,a),1/(L||1));let best=null,bd=.3;
  if(L>=.15)for(const c of lines){if(Math.abs(cr(u,c.u))>.07)continue;const da=Math.abs(cr(c.u,sub(a,c.p))),db=Math.abs(cr(c.u,sub(b,c.p)));if(da<.15&&db<.15&&da+db<bd){bd=da+db;best=c}}
  Ls.push(best?{p:best.p,u:dot(best.u,u)<0?mul(best.u,-1):best.u}:{p:a,u})}
 const Q=[];for(let i=0;i<n;i++){const l0=Ls[(i-1+n)%n],l1=Ls[i];let x=isect(l0,l1);if(!x||len(sub(x,P[i]))>.35)x=Math.abs(cr(l0.u,l1.u))<.02?add(l1.p,mul(l1.u,dot(sub(P[i],l1.p),l1.u))):P[i];if(okQ&&!okQ(x)){const y=add(l0.p,mul(l0.u,dot(sub(P[i],l0.p),l0.u))),z=add(l1.p,mul(l1.u,dot(sub(P[i],l1.p),l1.u)));let y2=y;for(let r=0;r<.6&&!okQ(y2);r+=.02)y2=add(y,mul(l0.u,-r));x=okQ(y2)?y2:okQ(z)?z:P[i]}/* mod:terrasse3 keine Spitzen aus der Fläche */Q.push(x)}
 return dropColl(Q.filter((q,i)=>len(sub(q,Q[(i+1)%Q.length]))>.004))}
const area=P=>C.polyArea(P);
function offLoop(P,d){const n=P.length,sg=area(P)>0?1:-1,o=[];for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n],u0=nrm(sub(b,a)),u1=nrm(sub(c,b)),n0=[u0[1]*sg,-u0[0]*sg],n1=[u1[1]*sg,-u1[0]*sg];
  let m=nrm(add(n0,n1));const k=dot(m,n0);o.push(add(b,mul(m,d/Math.max(.3,k))))}return o}
// Polygone, freie Kanten und Absturzhöhen einer Terrasse (am Terrassenobjekt von mod/huelle.js zwischengespeichert)
function tp(t){if(t._gp)return t._gp;const A=ana();if(!A)return{deck:[],par:[],set:[],free:[]};const lines=faceLines([t.lo.id,t.hi.id]);
 const linesO=faceLines([t.lo.id,t.hi.id],1),okS=q=>[[0,0],[.03,0],[-.03,0],[0,.03],[0,-.03]].some(d=>{const k=A.at(add(q,d));return k>=0&&t.set[k]}),sm=(f,ls)=>traceLoops(A,f).map(L=>snapLoop(dpClosed(L,.12),ls||lines,ls?okS:null)).filter(L=>L.length>=3&&Math.abs(area(L))>.01);
 const ex=C.huelle&&C.huelle.terrEx?C.huelle.terrEx(t):null;/* mod:huelle genau, sonst Zellen geglättet */
 const g=ex&&ex.deck.length?{deck:ex.deck,par:ex.par,set:ex.set}:{deck:sm(k=>t.deck[k],linesO)/* mod:terrasse3 */,par:sm(k=>t.par[k]),set:sm(k=>t.set[k])};g.free=freeEdges(A,t,g.set);g.parX=g.par.map(L=>offLoop(L,area(L)<0?-.05:.05))/* Bürodetail 26: Abdeckblech 5 cm vor *//* Blech steht auf beiden Seiten 5 cm vor, auch am Loch */;t._gp=g;return g}
C.gelP=tp;
function terrain(q){try{const g=C.GEL&&C.GEL.G&&C.GEL.G();if(g)for(const k of ['neu','gew','urs'])if(g.tp[k]&&g.tp[k].length){const h=C.GEL.hAt(k,q);if(h!=null&&isFinite(h))return h-g.ref}}catch(e){}
 const v=C.M.pruef&&+C.M.pruef.ter;if(v||v===0&&C.M.pruef.ter!=='')return isFinite(v)?v:0;return 0}
function zBelow(A,t,q){const k=A.at(q);if(k>=0){for(const t2 of A.terr)if(t2!==t&&t2.li<t.li&&t2.set[k])return t2.ok;for(let j=t.li-1;j>=0;j--)if(A.IN[j][k]){const l=C.M.levels[j];return l.z+l.h}}return terrain(q)}
function freeEdges(A,t,loops){const out=[],L0=A.IN[t.li],LO=A.IN[t.li+1],LG=A.LOG&&A.LOG[t.li],gedeckt=k=>!!(LG&&LG[k]&&(t.li===0||A.IN[t.li-1][k]))/* gedeckte Loggia darunter: dort steht das Geschoss darüber auf der Decke, keine Absturzkante */;// LO: steht knapp dahinter schon die Fassade darüber, ist der Streifen kein begehbarer Rand
 for(const P of loops){const n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],L=len(sub(b,a));if(L<.15)continue;const u=mul(sub(b,a),1/L),nO=[u[1],-u[0]];
   const N=Math.max(2,Math.round(L/.1)),fr=[];for(let k=0;k<N;k++){const s=(k+.5)*L/N,q=add(add(a,mul(u,s)),mul(nO,.08)),kk=A.at(q),ki=LO?A.at(add(q,mul(nO,-.23))):-1;fr.push((kk<0||!L0[kk]&&!gedeckt(kk))&&!(ki>=0&&LO[ki]))}
   let s0=-1;for(let k=0;k<=N;k++){if(k<N&&fr[k]){if(s0<0)s0=k;continue}if(s0>=0){const sa=s0*L/N,sb=k*L/N;if(sb-sa>.2){const ea=add(a,mul(u,sa<.11?0:sa)),eb=add(a,mul(u,sb>L-.11?L:sb)),m=mul(add(ea,eb),.5);
       const zb=zBelow(A,t,add(m,mul(nO,.6)));out.push({a:ea,b:eb,u,n:nO,L:len(sub(eb,ea)),hA:t.ok-zb,t})}s0=-1}}}}
 return out}
// Brüstungsbreite an einer Kante: vom Aussenrand nach innen bis zur Terrassenfläche
const inR=(P,q)=>(P||[]).reduce((e,R)=>C.inPoly(q,R)?!e:e,false);
// mod:gelplan zuerst aus den echten Flächen (am schrägen Haus und beim ausgezogenen Balkon kennen die Zellen die Brüstung nicht)
function parW(A,t,e){const P=tp(t).par;if(P&&P.length){let w=0;for(const f of [.25,.5,.75]){const m=add(add(e.a,mul(sub(e.b,e.a),f)),mul(e.n,-.004));let ein=false,d=1e9;for(const R of P)for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],v=sub(b,a),q=cr(e.n,v);if(Math.abs(q)<1e-12)continue;/* Schnitt des Strahls m−n·x mit der Kante */const c=sub(a,m),x=-cr(c,v)/q,y=cr(c,e.n)/q;if(y>=0&&y<1&&x>0){ein=!ein;d=Math.min(d,x)}}if(ein&&d<1)w=Math.max(w,d+.004)}return w}
 let best=0;for(const f of [.25,.5,.75]){const m=add(e.a,mul(sub(e.b,e.a),f));for(let d=.01;d<1;d+=.02){const k=A.at(add(m,mul(e.n,-d)));if(k<0)break;if(t.deck[k]){best=Math.max(best,d);break}if(!t.set[k]&&d>.06)break}}return best}

/* ================= Geländer: Lage und Höhe ================= */
const terrsOf=lv=>{const A=ana();return A?A.terr.filter(t=>t.hi.id===lv):[]};
function edgeOf(el){const u0=sub(el.b,el.a),L=len(u0);if(L<.05)return null;const u=mul(u0,1/L),m=mul(add(el.a,el.b),.5);let best=null;
 for(const t of terrsOf(el.lv))for(const e of tp(t).free){if(Math.abs(cr(u,e.u))>.08)continue;const d=Math.abs(cr(e.u,sub(m,e.a))),s=dot(sub(m,e.a),e.u);if(s<-.3||s>e.L+.3)continue;if(d<.6&&(!best||d<best.d))best={t,e,d}}return best}
// An einer Ecke treffen sich zwei Geländer: Achsen bis zum Schnittpunkt, dort ein gemeinsamer Pfosten (gebaut wird einer, nicht zwei).
// Der Eckpfosten gehört dem Geländer mit Pfosten, bei beiden dem ersten in der Liste.
function geo(el){if(el.st)return null;/* Treppengeländer: mod/geltreppe.js */const g=geo0(el);if(!g||g.kind==='keins')return g;const G=C.M.gelaender||[],ix=G.indexOf(el),mein=spec(el),fern=[];
 for(const [i,p] of [[0,el.a],[1,el.b]])for(const q of G){if(q===el||q.id===el.id||q.st||q.lv!==el.lv||q.ab||q.ph==='b'&&el.ph!=='b')continue;const j=len(sub(q.a,p))<.06?0:len(sub(q.b,p))<.06?1:-1;if(j<0)continue;
  const h=q.st?null:geo0(q);if(!h||h.kind!==g.kind||h.mont!==g.mont||Math.abs(h.top-g.top)>.005||Math.abs(h.zPost-g.zPost)>.2)continue;const w=i?mul(g.u,-1):g.u,v=j?mul(h.u,-1):h.u,co=dot(w,v);if(co<-.966||co>.7)continue;/* fast gerade oder sehr spitz: wie bisher */
  const x=dot(sub(h.a,g.a),[h.u[1],-h.u[0]])/dot(g.u,[h.u[1],-h.u[0]]);if(Math.abs(x-(i?g.L:0))>.6)continue;const m=add(w,v),dein=spec(q),pI=mein.trag==='pf'||g.kind==='handlauf',pD=dein.trag==='pf'||h.kind==='handlauf',iq=G.indexOf(q);
  fern.push([i,x,{k:r4(dot(m,g.u)/dot(m,g.n)),eig:pI!==pD?pI:ix>=0&&ix<iq,pb:pI||pD?(pI&&(!pD||ix>=0&&ix<iq)?mein.pb:dein.pb):0}]);break}
 let s0=0,s1=g.L;for(const [i,x,e] of fern){if(i){s1=x;g.e1=e}else{s0=x;g.e0=e}}if(fern.length&&s1-s0>.1){const a=g.a;g.a=add(a,mul(g.u,s0));g.b=add(a,mul(g.u,s1));g.L=s1-s0}else if(fern.length){delete g.e0;delete g.e1}return g}
function geo0(el){const L=C.lvOf(el.lv);if(!L)return null;const u0=sub(el.b,el.a),Ln=len(u0);if(Ln<.05)return null;const u=mul(u0,1/Ln);const E=edgeOf(el),A=ana();
 let n=E?E.e.n:(el.n||[u[1],-u[0]]),base,zP,zu,hP=0,wP=0,ueb=0,bru=false;
 if(E){const t=E.t;base=t.ok;zP=t.zp;zu=t.zu;wP=A?parW(A,t,E.e):.3;if(wP<.03&&!(t.s.rand==='bruestung'&&inR(tp(t).par,add(mul(add(E.e.a,E.e.b),.5),mul(E.e.n,.05)))))zP=base;/* mod:gelplan kein Aufbau am Rand (Balkonplatte): Geländer ab OK Belag, nicht ab einem Dachrand, den es dort nicht gibt */hP=zP-base;ueb=wP>=.03&&hP>.02?.02:0;/* Blech steht innen 2 cm vor (gp parX) */bru=t.s.rand==='bruestung'&&hP>0}else{base=L.z;zP=base;zu=base-.22}
 n=nrm(n);
 // SIA 358 Ziffer 3 13/3 14: 1.00 m; 0.90 m nur, wenn die feste Brüstung ab 20 cm Dicke selbst so hoch ist. Mit Glas oder Staketen darüber 1.00 m.
 // Ziffer 3 12: liegt die Krone vor dem Geländer, unter 65 cm und tiefer als 12 cm (BFU 2.003, 6.1), zählt die Höhe ab der Krone; bis 12 cm Tiefe
 // braucht es ab dort noch 75 cm. Innen an der Brüstung montiert, liegt die Krone dahinter und zählt nicht.
 const massiv=hP>=.25&&wP>=.2,krone=hP>.02&&hP<.65&&(el.mont||'stirn')!=='seit'?wP>.12?1:wP>.03?.75:0:0,soll=massiv&&hP>=.895?.9:Math.max(1,krone?hP+krone:0),ziffer=soll<1?'3 14':soll>1?'3 12':'3 13';
 const need=+el.h>0?+el.h:Math.min(soll,1)/* höher wegen eines begehbaren Rands: nie still, die Prüfung meldet es mit «Beheben» */,top=base+need,rest=top-zP;
 const kind=massiv&&rest<=.005?'keins':massiv&&rest<=.25?'handlauf':massiv?'aufsatz':'voll';
 // mod:gelplan Pfosten steht um die Montageplatte (10 mm) vor dem Bauteil
 const mont=el.mont||'stirn',sp=spec(el),pf=sp.trag==='pf'||kind==='handlauf',vor=pf?sp.pb/2+PLATTE+(mont==='seit'?ueb:0):mont==='seit'&&ueb?ueb+.01+(sp.art==='glas'?sp.gd:.012)/2/* Füllung läuft 1 cm vor dem Blech durch */:.03,off=!E?0:mont==='seit'?-(wP+vor):mont==='kons'?.11:vor;
 const a=add(el.a,mul(n,off)),b=add(el.b,mul(n,off));
 /* innen an der Brüstung: über der Aufbordung der Abdichtung, mind. 12 cm über dem Belag (Detail 597-D07/D26) */
 const zPost=E&&mont==='seit'&&hP>=.25?Math.max(base+.12,zP-.35):!E||mont==='seit'?base:Math.max(zu+.06,zP-.5);
 const zFill=kind==='voll'?(E&&mont!=='seit'?zP+.04:base+.08):zP+.04;
 return{el,E,t:E&&E.t,a,b,u,n,L:Ln,base,zP,zu,hP,wP,ueb,need,soll,ziffer,top,rest,kind,mont,zPost,zFill,off,art:el.art||'stak',massiv,bru}}
C.gelGeo=geo;
// Freies Ende eines Geländers: Abstand in seiner Richtung bis zum nächsten festen Bauteil (Wand, Brüstung, anderes Geländer). SIA 358 Ziffer 3 22: auch
// zwischen Geländer und angrenzendem Bauteil keine Kugel Ø 12 cm. Weiter weg als 50 cm steht nichts, was dazugehört: dafür gibt es die Meldung der offenen Kante.
C.gelSpalt=(p,d,lv,ohne)=>{let m=.5;const nah=(a,b)=>{const u=sub(b,a),L=dot(u,u);if(L<1e-9)return;const t=Math.max(0,Math.min(1,dot(sub(p,a),u)/L)),q=sub(add(a,mul(u,t)),p),l=len(q);if(l<=.1205){m=0;return}/* irgendwo dicht genug: dort passt die Kugel nicht durch */if(dot(q,d)>.5*l&&l<m)m=l};
 for(const w of C.M.walls){if(w.lv!==lv||w.ab||w.arc||+w.h>0&&+w.h<.75)continue;const I=C.infC.get(w.id);if(!I||!I.d)continue;const s=dot(sub(p,I.a),I.u);if(s<-1.2||s>I.L+1.2||Math.abs(dot(sub(p,I.a),I.n))>1.4)continue;
  /* echte Wandflächen, an der Hausecke bis zur Aussenkante */try{C.wallPieces(w,(k,P)=>{if(C.inPoly(p,P))m=0;P.forEach((q,i)=>nah(q,P[(i+1)%P.length]))})}catch(e){}if(!m)return 0}
 for(const q of C.M.gelaender||[]){if(q.id===ohne||q.lv!==lv||q.ab)continue;for(const g of q.st?C.gelStuecke(q):[geo(q)])if(g&&g.kind!=='keins')nah(g.a,g.b)}
 for(const t of terrsOf(lv))if(t.s.rand==='bruestung'&&t.zp-t.ok>=.75)for(const P of tp(t).par)P.forEach((q,i)=>nah(q,P[(i+1)%P.length]));
 return m>=.5?0:m};
// neues Geländer: an die Kante legen, je Kante nur eines (Überlappendes wird gekürzt bzw. ersetzt)
function place(lv,a,b,opt={}){const M=C.M;const el={id:'',lv,a:[r4(a[0]),r4(a[1])],b:[r4(b[0]),r4(b[1])],art:opt.art||LAST.art,mont:opt.mont||LAST.mont};if(opt.n)el.n=opt.n;const sp=opt.sp||(el.art===LAST.art?LAST.sp:null);if(sp&&Object.keys(sp).length)el.sp=kopie(sp);
 const u=nrm(sub(b,a)),L=len(sub(b,a));
 for(const g of M.gelaender.slice()){if(g.lv!==lv||g.st)continue;const v=nrm(sub(g.b,g.a));if(Math.abs(cr(u,v))>.08)continue;if(Math.abs(cr(u,sub(g.a,a)))>.45)continue;
  const s0=dot(sub(g.a,a),u),s1=dot(sub(g.b,a),u),lo=Math.min(s0,s1),hi=Math.max(s0,s1);if(hi<=.02||lo>=L-.02)continue;
  if(lo>=-.02&&hi<=L+.02){M.gelaender.splice(M.gelaender.indexOf(g),1);continue}
  // teilweise: auf der Seite ausserhalb behalten
  const P=s=>add(a,mul(u,s));if(lo<0&&hi>L){const g2=Object.assign(kopie(g),{id:nidGL(),a:P(L).map(r4),b:P(hi).map(r4)});g.a=P(lo).map(r4);g.b=P(0).map(r4);M.gelaender.push(g2)}
  else if(lo<0){g.a=P(lo).map(r4);g.b=P(0).map(r4)}else{g.a=P(L).map(r4);g.b=P(hi).map(r4)}}
 el.id=nidGL();M.gelaender.push(el);return el}
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */;
C.gelNr=()=>nidGL();C.gelSetzen=place;
function nidGL(){let m=0;for(const arr of [C.M.gelaender||[],(C.M.store&&C.M.store.gelaender)||[]])for(const g of arr){const v=+String(g.id).slice(2);if(v>m)m=v}return 'GL'+(m+1)}
// ungeschützte Abschnitte einer freien Kante
function covered(e,lv){const iv=[];for(const g of C.M.gelaender||[]){if(g.lv!==lv||g.st)continue;const v=nrm(sub(g.b,g.a));if(Math.abs(cr(e.u,v))>.08)continue;const m=mul(add(g.a,g.b),.5);if(Math.abs(cr(e.u,sub(m,e.a)))>.6)continue;
  const s0=dot(sub(g.a,e.a),e.u),s1=dot(sub(g.b,e.a),e.u);iv.push([Math.min(s0,s1),Math.max(s0,s1)])}
 iv.sort((x,y)=>x[0]-y[0]);const gaps=[];let s=0;for(const [a,b] of iv){if(a>s+.05)gaps.push([s,Math.min(a,e.L)]);s=Math.max(s,b)}if(s<e.L-.05)gaps.push([s,e.L]);return gaps.filter(g=>g[1]-g[0]>.25)}
function offen(t){const g=tp(t),s=t.s,o=[];if(t.s.belag!=='platten')return o;
 for(const e of g.free){if(e.hA<=1.0+1e-3)continue;if(s.rand==='bruestung'){const A=ana(),w=A?parW(A,t,e):.3,need=w>=.2?.9:1;if(t.zp-t.ok>=need-.005)continue}
  for(const [a,b] of covered(e,t.hi.id))o.push({e,a:add(e.a,mul(e.u,a)),b:add(e.a,mul(e.u,b)),L:b-a,hA:e.hA})}return o}
function setzen(t,opt){const o=offen(t),done=new Set();let n=0;
 for(const x of o){if(done.has(x.e))continue;done.add(x.e);// je Kante eines: bestehende Stücke derselben Kante ersetzen, Art/Montage übernehmen
  const old=(C.M.gelaender||[]).find(g=>g.lv===t.hi.id&&!g.st&&Math.abs(cr(x.e.u,nrm(sub(g.b,g.a))))<.08&&Math.abs(cr(x.e.u,sub(mul(add(g.a,g.b),.5),x.e.a)))<.6);
  const o2=Object.assign({},opt||{});if(old){o2.art=o2.art||old.art;o2.mont=o2.mont||old.mont;if(o2.art===old.art&&old.sp)o2.sp=old.sp}place(t.hi.id,x.e.a,x.e.b,Object.assign(o2,{n:x.e.n}));n++}return n}

/* ================= Alte Auto-Geländer entfernen (einmal je Modell) ================= */
function migrate(){const M=C.M;if(!M||!M.store||!M.store.terrasse)return;let ch=false;
 for(const e of M.store.terrasse){if(e.rand!=='gelaender'||e.gl)continue;
  if(e.fix){// von Hand gewählt: als Geländer-Bauteile an den freien Kanten übernehmen
   const t=(ana()||{terr:[]}).terr.find(x=>x.hi.id===e.lv);e.gl=1;if(t)setzen(t);ch=true}
  else{e.rand='dachrand';ch=true}}
 if(ch)C.commit()}

/* ================= Grundriss ================= */
const W2S=p=>C.W2S(p),PS=ps=>ps.map(q=>W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
const lnS=(a,b)=>{const A=W2S(a),B=W2S(b);return`M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}`};
function planGl(g){const el=g.el,isS=C.sel===el.id||(C.hl&&C.hl.has(el.id)),col=isS?'#0a84ff':'#111',{a,b,n,u,L}=g;let o='',d='';
 if(g.kind==='keins')o+=`<path d="${lnS(a,b)}" stroke="${col}" stroke-width="${C.lw(.13)}" stroke-dasharray="${C.T(1).toFixed(1)} ${C.T(1).toFixed(1)}" fill="none"/>`;
 else{// Handlauf (2 Linien), Pfosten, dazwischen die Füllung; alles aus denselben Teilen wie Ansicht und 3D
  const T=teile(g),sp=T.s,hw=hlMass(sp)[0]/2,pw=sp.pb/2,Q=(s0,s1,d0,d1)=>PS([[s0,d0],[s1,d0],[s1,d1],[s0,d1]].map(([s,q])=>add(add(a,mul(u,s)),mul(n,q))));
  for(const d1 of [hw,-hw])d+=lnS(add(add(a,mul(u,g.e0?d1*g.e0.k:0)),mul(n,d1)),add(add(b,mul(u,g.e1?d1*g.e1.k:0)),mul(n,d1)));o+=`<path d="${d}" stroke="${col}" stroke-width="${C.lw(.25)}" fill="none"/>`;
  const zS=(T.zF+T.zT)/2;let pp='',ff='';// Schnitt durch die Füllung: ab 1:20 jeder Stab, sonst eine Linie für flächige Füllungen
  if(g.kind!=='handlauf'){if(C.scale<=20)for(const t of T.o){if(t.k==='strich'&&!['streck','geflecht'].includes(sp.art))for(const q of t.seg){if((q[1]-zS)*(q[3]-zS)>0||Math.abs(q[3]-q[1])<1e-6)continue;const f=(zS-q[1])/(q[3]-q[1]),s=q[0]+(q[2]-q[0])*f;ff+=`<polygon points="${Q(s-t.w/2,s+t.w/2,t.d0,t.d1)}"/>`}}
   if(!['stak','seil'].includes(sp.art))for(const [x,y] of T.felder)o+=`<path data-glf="1" d="${lnS(add(a,mul(u,x)),add(a,mul(u,y)))}" stroke="${col}" stroke-width="${C.lw(.13)}" fill="none"/>`}
  for(const c of T.posten)pp+=`<polygon points="${Q(c-pw,c+pw,-Math.max(pw,.02),Math.max(pw,.02))}"/>`;
  o+=`<g fill="${col}">${pp}${ff}</g>`;
  if(g.mont==='kons'&&g.E){const K=T.stiel?T.posten:Array.from({length:Math.max(2,Math.ceil(L/1.3)+1)},(_,k,m=Math.max(1,Math.ceil(L/1.3)))=>L*k/m);let kk='';for(const x of K){const c=add(a,mul(u,x));kk+=lnS(c,add(c,mul(n,-g.off)))}o+=`<path d="${kk}" stroke="${col}" stroke-width="${C.lw(.18)}"/>`}}
 // Beschriftung ab 1:50
 if(C.pv.s>=55){const m=add(mul(add(a,b),.5),mul(n,.28)),q=W2S(m),fs=Math.max(7,C.T(1.8));let ang=Math.atan2(W2S(b)[1]-W2S(a)[1],W2S(b)[0]-W2S(a)[0])*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;
  const t=g.kind==='keins'?'Brüstung genügt (SIA 358)':`Geländer ${gelText(g.el)} ${g.kind==='handlauf'?'Handlauf ':g.kind==='aufsatz'?'Aufsatz ':''}OK ${f2(g.need)}`;
  o+=`<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT}" fill="${col}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${ang.toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)})" pointer-events="none">${esc(t)}</text>`}
 return`<g data-id="${el.id}" data-gl="1"><path d="${lnS(el.a,el.b)}" stroke="transparent" stroke-width="12" fill="none" style="cursor:pointer"/><g pointer-events="none">${o}</g></g>`}
// Hilfslinien der automatischen Masse laufen oft genau auf der Kante des Geländers und fingen den Klick ab
H.hitPick=H.hitPick||[];H.hitPick.push(e=>{if(C.viewMode!=='plan')return;const L=document.elementsFromPoint(e.clientX,e.clientY);if(!L[0]||!L[0].closest('[data-autodim]')||L[0].tagName!=='line')return;const g=L.find(n=>!n.closest('[data-autodim]'));const q=g&&g.closest('[data-gl]');return q?q.dataset.id:undefined});
let PREV=null;// Werkzeug: {a, cur, e}
C.gelPlan=lv=>(C.M.gelaender||[]).filter(e=>e.lv===lv).map(geo).filter(Boolean).map(planGl).join('');// mod:dachaufsicht
H.planDraw.push(lv=>{let o='';
 for(const el of C.M.gelaender||[]){if(el.lv!==lv)continue;const g=geo(el);if(g)o+=planGl(g)}
 // ungeschützte Kanten (Prüfung) rot gestrichelt, nicht im Druck
 if(C.viewMode==='plan'&&!C.blatt){let d='';for(const t of terrsOf(lv))for(const x of offen(t))d+=lnS(add(x.a,mul(x.e.n,.12)),add(x.b,mul(x.e.n,.12)));
  if(d)o+=`<path class="hint" data-glof="1" d="${d}" stroke="#d0021b" stroke-width="2" stroke-dasharray="6 4" fill="none" pointer-events="none"/>`}
 if(C.tool==='gelaender'&&PREV){const {a,cur}=PREV;if(cur){const q=W2S(cur);o+=`<circle class="hint" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="4" fill="none" stroke="#0a84ff" stroke-width="1.5" pointer-events="none"/>`}
  if(a&&cur&&len(sub(cur,a))>.05){const g=geo({id:'_pv',lv,a,b:cur,art:LAST.art,mont:LAST.mont,sp:LAST.sp});if(g)o+=`<g opacity=".7">${planGl(g)}</g>`;o+=`<path class="hint" d="${lnS(a,cur)}" stroke="#0a84ff" stroke-width="1.5" fill="none" pointer-events="none"/>`}
  if(PREV.e){o+=`<path class="hint" d="${lnS(PREV.e.a,PREV.e.b)}" stroke="#0a84ff" stroke-opacity=".35" stroke-width="6" fill="none" pointer-events="none"/>`}}
 return o});

/* ================= Werkzeug ================= */
const LAST=C.gelLast={art:'stak',mont:'stirn',sp:{}};
{const t=['gelaender','Geländer','','<path d="M3 7h18M3 19h18"/><path d="M5 7v12M9 7v12M13 7v12M17 7v12M21 7v12" opacity=".7"/>'];t.tab='Zeichnen';t.group='Bauteile';C.TOOLS.push(t);C.toolsUI()}
function snapE(p){let best=null;for(const t of terrsOf(C.M.cur))for(const e of tp(t).free){const s=Math.max(0,Math.min(e.L,dot(sub(p,e.a),e.u))),q=add(e.a,mul(e.u,s)),d=len(sub(p,q));if(d<.7&&(!best||d<best.d)){
  // Ecken fangen
  const qq=s<.25?e.a:s>e.L-.25?e.b:q;best={d,q:qq,e,t}}}return best}
const inTool=()=>C.tool==='gelaender'&&C.viewMode==='plan';
let LASTDOWN={t:0,p:null};
function ganzeKante(sn){const el=place(C.M.cur,sn.e.a,sn.e.b,{n:sn.e.n});PREV=null;C.select(el.id);C.commit();C.say(`Geländer über die ganze Kante (${f2(sn.e.L)} m).`)}
H.down.push((e,p)=>{if(!inTool()||e.button!==0)return false;const now=performance.now(),dbl=LASTDOWN.p&&now-LASTDOWN.t<450&&len(sub(p,LASTDOWN.p))<8/C.pv.s;LASTDOWN={t:now,p};
 if(dbl){const sn=snapE(p);if(sn){ganzeKante(sn);LASTDOWN={t:0,p:null};return true}}
 const sn=snapE(p),q=sn?sn.q:(C.snapPoint?(C.snapPoint(p,{faces:true})||p):p);const qq=Array.isArray(q)?q:(q&&q.p)||p;
 if(!PREV||!PREV.a){PREV={a:qq,e:sn&&sn.e,cur:qq};C.say('Endpunkt klicken (Doppelklick = ganze Kante, Esc = abbrechen).');C.renderPlan();return true}
 const a=PREV.a;let b=qq;if(PREV.e&&sn&&sn.e===PREV.e){/* auf derselben Kante */}else if(PREV.e){const e2=PREV.e,s=Math.max(0,Math.min(e2.L,dot(sub(b,e2.a),e2.u)));b=add(e2.a,mul(e2.u,s))}
 if(len(sub(b,a))<.1){return true}
 const el=place(C.M.cur,a,b,{n:PREV.e?PREV.e.n:null});PREV=null;C.select(el.id);C.commit();const g=geo(el);C.say(`Geländer ${f2(len(sub(b,a)))} m gesetzt – ${g?hTxt(g):''}`);return true});
H.move.push((e,p)=>{if(!inTool())return false;const sn=snapE(p),q=sn?sn.q:p;PREV=PREV||{};PREV.cur=q;if(!PREV.a)PREV.e=sn&&sn.e;C.renderPlan();return !!(PREV.a)});
H.dbl.push((e,p)=>inTool());
H.keys.push((e,k)=>{if(C.tool==='gelaender'&&e.key==='Escape'&&PREV&&PREV.a){PREV=null;C.renderPlan();return true}return false});
H.toolOpt.push(t=>{if(t!=='gelaender')return'';PREV=null;
 return`<h4>Geländer</h4><p class="sub">Zwei Punkte entlang der Kante klicken – fängt an der freien Terrassenkante. Doppelklick auf eine Kante = ganze Kante. Höhe nach SIA 358 von selbst.</p>`+
  (C.gelUI?C.gelUI.felder(LAST,null):'')});
const hTxt=g=>g.kind==='keins'?'Brüstung genügt, kein Geländer nötig.':g.kind==='handlauf'?`nur Handlauf ${cmv(g.rest)} cm über der Brüstung (Schutzhöhe ${f2(g.need)} m).`:g.kind==='aufsatz'?`Aufsatz ${cmv(g.rest)} cm auf der Brüstung (Schutzhöhe ${f2(g.need)} m).`:`Schutzhöhe ${f2(g.need)} m ab Belag (SIA 358${g.soll>g.need+.0005?`; der Rand davor ist begehbar, nötig ${f2(g.soll)} m`:''}).`;

/* ================= Eigenschaften ================= */
H.props.push((el,id)=>{if(!el||!id||!/^GL\d/.test(id))return'';const g=geo(el);if(!g)return'';const lv=C.lvOf(el.lv);
 return`<p class="ttl">Geländer ${esc(id)}</p><p class="sub">${esc(lv?lv.name:'')} · ${f2(g.L)} m${g.E?` · Absturzhöhe ${f2(g.E.e.hA)} m`:''} · ${esc(hTxt(g))}</p>`+
  (C.gelUI?C.gelUI.felder(el,g):'')+
  C.row('Schutzhöhe cm',`<input type="number" data-glk="h" value="${el.h?cmv(el.h):''}" placeholder="${cmv(g.need)} (SIA 358)" step="5">`)+
  C.row('OK Geländer',`<output>${C.kote(g.top)}</output>`)+
  `<p class="sub">Montage nie durch das Blech des Dachrands. ${g.massiv?'Massive Brüstung '+cmv(g.hP)+' cm: nur der Rest wird ergänzt. ':''}Pfosten, Glas und Befestigung bemisst der Metallbauer (Wohnen 0.8 kN/m, SIA 261).</p>`+
  C.phRow(el)+`<div class="btns"><button class="ib rot" data-act="del">Löschen</button></div>`});
H.propsAdd.push((el,id)=>{if(!el||!id||!id.startsWith('GT'))return'';const t=terrsOf(el.lv)[0];if(!t)return'';const o=offen(t),fr=tp(t).free,hm=Math.max(0,...fr.map(e=>e.hA));
 return`<p class="sub" data-glgt="1"><b>Absturzsicherung:</b> ${fr.length?`freie Kanten ${f2(fr.reduce((s,e)=>s+e.L,0))} m, Absturzhöhe bis ${f2(hm)} m. `:''}${o.length?`<span style="color:#d0021b">${f2(o.reduce((s,x)=>s+x.L,0))} m ohne Geländer (SIA 358).</span>`:'Gesichert oder nicht nötig.'} Geländer werden nie automatisch gesetzt.</p>`+
  (o.length?`<div class="btns"><button class="ib" data-gla="set">Geländer setzen</button></div>`:'')});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;
 if(t.dataset.glk){const el=C.sel&&C.findAny(C.sel);if(!el||!/^GL/.test(el.id))return;const k=t.dataset.glk;if(k==='h'){const v=parseFloat(String(t.value).replace(',','.'));if(isFinite(v)&&v>0)el.h=Math.round((v>5?v/100:v)*100)/100;else delete el.h;C.commit()}return}
 if(t.dataset.hu==='rand'){const el=C.sel&&C.findAny(C.sel);if(!el||!el.id.startsWith('GT'))return;const T=terrsOf(el.lv)[0];
  setTimeout(()=>{if(t.value==='gelaender'){el.gl=1;const n=T?setzen(T):0;C.commit();C.say(n?`Geländer an ${n} Kante(n) gesetzt – je Kante eines.`:'Alle freien Kanten haben schon ein Geländer.')}
   else if(t.value==='dachrand'&&T){const fr=tp(T).free;const M=C.M;const n0=M.gelaender.length;M.gelaender=M.gelaender.filter(g=>!(g.lv===el.lv&&!g.st&&fr.some(e=>Math.abs(cr(e.u,nrm(sub(g.b,g.a))))<.08&&Math.abs(cr(e.u,sub(mul(add(g.a,g.b),.5),e.a)))<.6)));if(M.gelaender.length!==n0){C.commit();C.say('Geländer dieser Terrasse entfernt (Dachrand mit Blende).')}}},0)}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-gla]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;const t=terrsOf(el.lv)[0];if(!t)return;const n=setzen(t);C.commit();C.say(n?`Geländer an ${n} Kante(n) gesetzt (SIA 358).`:'Nichts zu tun.')});

/* ================= Prüfung SIA 358 ================= */
const RX=/Rand ohne Absturzsicherung/;
H.checks.push(()=>{const A=ana(),o=[];if(!A)return o;for(const t of A.terr){const x=offen(t);if(!x.length)continue;const el=terrEl(t),L=x.reduce((s,q)=>s+q.L,0),hA=Math.max(...x.map(q=>q.hA));
  o.push(['f',`${t.hi.name}: Terrasse – Absturzhöhe ${f2(hA)} m, ${f2(L)} m Rand ohne Absturzsicherung (SIA 358: ab 1.00 m Geländer nötig).`,el&&el.id,QS])}
 // Sektionaltor
 for(const o2 of C.M.open)if(o2.ea==='garage'&&(o2.typ||'sek')==='sek')o.push(...torCheck(o2));
 return o});
if(C.hgFix)C.hgFix.push([RX,'Geländer setzen',c=>{const el=C.findAny(c[2]);if(!el)return null;const t=terrsOf(el.lv)[0];if(!t)return null;const n=setzen(t);return n?`Geländer an ${n} Kante(n) gesetzt, Schutzhöhe nach SIA 358.`:null}],
 [RX,'Brüstung massiv',c=>{const el=C.findAny(c[2]);if(!el)return null;el.rand='bruestung';el.fix=1;return 'Massive Brüstung 1.00 m statt Dachrand.'}]);
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag,s0=C.pruefInfo.themaOf;C.pruefInfo.vorschlag=c=>RX.test(c[1])?'Geländer an den rot gestrichelten Kanten setzen (Werkzeug Geländer oder «Geländer setzen») oder eine massive Brüstung.':v0(c);
 if(s0)C.pruefInfo.themaOf=c=>RX.test(c[1])?'Plausibilität und Absturzsicherung':s0(c)}
// Marke der Prüfung (mod/hintergrund.js) an der ersten offenen Kante
H.refresh.push(()=>{const A=ana();if(!A)return;for(const t of A.terr){const el=terrEl(t);if(!el)continue;const x=offen(t);if(x.length){const m=add(mul(add(x[0].a,x[0].b),.5),mul(x[0].e.n,-.9));Object.defineProperty(el,'p',{value:[r4(m[0]),r4(m[1])],enumerable:false,writable:true,configurable:true})}else if('p' in el)delete el.p}});// nicht gespeichert (kein Schritt im Verlauf)
H.commands.push(s=>{if(!/^gel(ä|ae)nder (setzen|terrasse|terrassen|überall)$/.test(s))return;const A=ana();if(!A)return'Keine Terrasse.';let n=0;for(const t of A.terr)n+=setzen(t);if(n)C.commit();return n?`Geländer an ${n} Kante(n) gesetzt (SIA 358).`:'Alle Terrassenkanten mit Absturzhöhe über 1.00 m sind gesichert.'});

/* ================= Fassade / Schnitt ================= */
H.elevData.push(({E,items,cuts,U,Dp,ivCut})=>{
 // Zwei Geländer hintereinander (Terrasse von vorn): die Füllung des hinteren weglassen, sonst entsteht im Bild ein Muster, das es nicht gibt
 const alleG=(C.M.gelaender||[]).flatMap(e=>e.st?(E.cut&&!e.ab?C.gelStuecke(e):[]):[geo(e)]).filter(g=>g&&g.kind!=='keins'),vorn=alleG.filter(g=>!g.treppe).map(g=>{const e=g.el;if(g.kind==='keins')return null;const x=[Dp(g.a),Dp(g.b)],y=[U(g.a),U(g.b)];if(E.cut&&Math.min(...x)<=0)return null;return{id:e.id,d:Math.min(...x),m:(x[0]+x[1])/2,u0:Math.min(...y),u1:Math.max(...y),z0:g.zFill,z1:g.top}}).filter(q=>q&&q.u1-q.u0>.03);
 for(const g of alleG){const el=g.el,{a,b,L,u,n}=g,dz=s=>g.T&&g.T.dz?g.T.dz(s):0;/* Treppe: Teile in der Steigung */
  const da=Dp(a),db=Dp(b);
  const T=g.T||teile(g),nu=dot(n,E.u);
  if(E.cut&&Math.min(da,db)<0&&Math.max(da,db)>0){const s0=da/(da-db)*L,uu=U(add(a,mul(u,s0)));schnittTeile(T,s0,uu,Math.abs(nu)<.2?1:nu,cuts);
   // Pfosten hinter der Schnittebene
   const dv=(db-da)/L,H0=T.posten.filter(c=>(c-s0)*dv>.03).sort((x,y)=>(x-s0)*dv-(y-s0)*dv);if(H0.length){const c=H0[0],x=U(add(a,mul(u,c))),h=T.s.pb/2,k=dz(c);items.push({t:'p',d:Math.abs((c-s0)*dv),pts:[[x-h,g.zPost+k],[x+h,g.zPost+k],[x+h,T.zT+k],[x-h,T.zT+k]],u0:x-h,u1:x+h,fill:'#fff',gl:el.id})}continue}
  if(E.cut&&Math.max(da,db)<=0)continue;const d=Math.min(da,db)-.02,ua=U(a),ub=U(b),u0=Math.min(ua,ub),u1=Math.max(ua,ub);
  if(u1-u0<.03){// genau von der Seite: Pfosten und Handlauf
   const c=(u0+u1)/2,[hb]=hlMass(T.s),R=(x0,x1,z0,z1,dd)=>items.push({t:'p',d:d-dd,pts:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],u0:x0,u1:x1,fill:'#fff',gl:el.id});const h=T.stiel?T.s.pb/2:.01,k0=Math.min(0,dz(L)),k1=Math.max(0,dz(L));R(c-h,c+h,(T.stiel?g.zPost:T.zF)+k0,T.zT+k1,0);R(c-hb/2,c+hb/2,T.zT+k1,g.top+k1,.002);continue}
  // jedes Teil in wahrer Lage und Breite; das Glas bleibt durchsichtig, dahinter liegt, was dahinter ist
  const k=(ub-ua)/L,X=q=>{const w=C.W2S([ua+q[0]*k,q[1]]);return w[0].toFixed(2)+' '+w[1].toFixed(2)};
  const vz=(T.zF+T.zT)/2,V=vorn.filter(q=>q.id!==el.id&&q.m<(da+db)/2-.05&&vz>q.z0&&vz<q.z1),dahinter=s=>{const x=ua+s*k;return V.some(q=>x>q.u0&&x<q.u1)};
  sortiert(T).forEach((t,i)=>{if(V.length&&t.r!=='pfosten'&&t.r!=='handlauf'){if(t.k==='strich'){t={...t,seg:t.seg.filter(q=>!dahinter((q[0]+q[2])/2))};if(!t.seg.length)return}else if(t.m!=='glas'&&t.r!=='gurt'&&t.r!=='rahmen'&&dahinter((Math.min(...t.p.map(q=>q[0]))+Math.max(...t.p.map(q=>q[0])))/2))return}
   const z=t.k==='strich'?[T.zF,T.zT]:[Math.min(...t.p.map(q=>q[1])),Math.max(...t.p.map(q=>q[1]))],s=t.k==='strich'?[0,L]:[Math.min(...t.p.map(q=>q[0])),Math.max(...t.p.map(q=>q[0]))],x0=ua+s[0]*k,x1=ua+s[1]*k;
   items.push({t:'x',d:d-i*1e-5,u0:Math.min(x0,x1),u1:Math.max(x0,x1),z0:z[0],z1:z[1],gl:el.id,svg:()=>svgTeil(t,X,C.pv.s,C.scale,C.lw)})})}});
// Schnitt quer durch das Geländer an der Stelle s: von jedem getroffenen Teil die Höhe
function schnittTeile(T,s,uu,nu,cuts){const put=(d0,d1,z0,z1,m,thin)=>{const x=[uu+d0*nu,uu+d1*nu];if(z1-z0<1e-4)return;cuts.push({u0:Math.min(...x),u1:Math.max(...x),z0,z1,mat:m==='glas'?'glas':m==='holz'?'holz':'frame',thin:1})};
 const iv=p=>{const z=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if((a[0]<=s)!==(b[0]<=s))z.push(a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0]))}return z.sort((x,y)=>x-y)};
 for(const t of T.o){if(t.k==='strich'){if(['streck','geflecht'].includes(T.s.art))continue;for(const q of t.seg){if(Math.min(q[0],q[2])-t.w>s||Math.max(q[0],q[2])+t.w<s)continue;const z=iv(segPoly(q,t.w));if(z.length>1)put(t.d0,t.d1,z[0],z[z.length-1],t.m)}continue}
  const z=[...iv(t.p),...(t.h||[]).flatMap(iv)].sort((x,y)=>x-y);for(let i=0;i+1<z.length;i+=2)put(t.d0,t.d1,z[i],z[i+1],t.m)}
 // Netz: eine Fläche von der Dicke des Drahts
 if(['streck','geflecht'].includes(T.s.art)&&T.felder.some(f=>s>f[0]&&s<f[1])){const w=(T.s.art==='streck'?T.s.ms:T.s.gs)/2,k=T.dz?T.dz(s):0;put(-w,w,T.zF+.02+k,T.zT-.02+k,'fuell')}
 // steht die Schnittebene zwischen zwei Stäben, liegt die Füllung dahinter: als Linie bis zum Handlauf
 else if(['stak','seil'].includes(T.s.art)){const w=(T.s.art==='stak'?T.s.sb:T.s.ed)/2,k=T.dz?T.dz(s):0;if(!T.o.some(t=>t.k==='strich'&&t.seg.some(q=>Math.abs(q[0]-s)<=t.w/2)))put(-w,w,T.zF+k,T.zT+k,'fuell')}}

/* ================= 3D ================= */
let MT=null;const mats=()=>MT||(MT={frame:new C.THREE.MeshStandardMaterial({color:0x3b4048,roughness:.45,metalness:.3}),glas:new C.THREE.MeshStandardMaterial({color:0xa9d3f0,transparent:true,opacity:.35,roughness:.05,metalness:.1}),holz:new C.THREE.MeshStandardMaterial({color:0xb98a55,roughness:.7}),sel:new C.THREE.MeshStandardMaterial({color:0x7fb6ff}),slab:new C.THREE.MeshStandardMaterial({color:0xe9e6e1,roughness:.85}),blech:new C.THREE.MeshStandardMaterial({color:0x8d9399,roughness:.4,metalness:.5})});
const bar=(B,id,a,b,n,d0,d1,z0,z1)=>C.prism(B.a,B.ids,id,[add(a,mul(n,d0)),add(b,mul(n,d0)),add(b,mul(n,d1)),add(a,mul(n,d1))],z0,z1);
function gl3(G,g){const id=g.el.id,isS=C.sel===id||(C.hl&&C.hl.has(id)),F=G(isS?'sel':'frame'),Gl=G(isS?'sel':'glas'),{a,b,u,n,L}=g;if(g.kind==='keins')return;
 const T=g.T||teile(g),sp=T.s,K=(k,hex)=>isS?F:G('f'+hex),Tr=K('t',farbeT(sp)),Fu=K('f',farbeF(sp)),P=s=>add(a,mul(u,s));
 for(const t of T.o){if(t.k==='loch'){LOCH.push({g,t,id,isS,hex:farbeF(sp)});continue}if(t.ge&&(t.ge[0]||t.ge[1])){const B=t.m==='holz'?G(isS?'sel':'holz'):Tr,z=t.p.map(q=>q[1]),Q=(s,d,k)=>add(add(a,mul(u,s+d*k)),mul(n,d));if(T.dz){const f=t.flach.map(q=>q[1]),z0=T.z0+Math.min(...f),z1=T.z0+Math.max(...f),R=[[0,t.d0,t.ge[0]],[L,t.d0,t.ge[1]],[L,t.d1,t.ge[1]],[0,t.d1,t.ge[0]]],V=z=>R.map(([s,d,k])=>[...Q(s,d,k),z+T.dz(s+d*k)]);let lo=V(z0),hi=V(z1);if(C.polyArea(lo)>0){lo.reverse();hi.reverse()}C.solid3(B.a,B.ids,id,lo,hi);continue}C.prism(B.a,B.ids,id,[Q(0,t.d0,t.ge[0]),Q(L,t.d0,t.ge[1]),Q(L,t.d1,t.ge[1]),Q(0,t.d1,t.ge[0])],Math.min(...z),Math.max(...z));continue}koerper(t.m==='glas'?Gl:t.m==='holz'?G(isS?'sel':'holz'):t.m==='fuell'?Fu:Tr,id,g,t)}
 if(g.mont==='kons'&&g.E){const m=Math.max(1,Math.ceil(L/1.3)),Ks=T.stiel?T.posten:Array.from({length:m+1},(_,k)=>Math.min(L-.03,Math.max(.03,L*k/m)));for(const s of Ks)bar(Tr,id,P(s-.03),P(s+.03),n,-g.off,0,g.zPost+.05-(T.stiel?0:.05),g.zPost+.15-(T.stiel?0:.05))}}
let LOCH=[];
const matF=k=>{const M3=mats();if(M3[k])return M3[k];const hex=+k.slice(1);return M3[k]=new C.THREE.MeshStandardMaterial({color:hex,roughness:.45,metalness:.3})};
H.build3.push((model3,{li,pick})=>{const M=C.M,grp={},G=k=>grp[k]=grp[k]||{a:[],ids:[]};LOCH=[];
 for(const el of M.gelaender||[]){const i=M.levels.findIndex(l=>l.id===el.lv);if(C.cutTop&&i>li)continue;if(el.st){if(!el.ab)for(const g of C.gelStuecke(el))gl3(G,g);continue}const g=geo(el);if(g)gl3(G,g)}
 torGeo3(G,li);kragplatten(G,li);
 for(const {g,t,id,isS,hex} of LOCH){// Lochblech: eine Fläche mit Löchern im Bild (Christian: 3D darf nicht stocken)
  const m0=isS?mats().sel:lochMat(hex,t.dm,t.te),[x0,x1,z0,z1]=t.R,V=(s,z)=>C.T3(g.a[0]+g.u[0]*s,g.a[1]+g.u[1]*s,z),q=[V(x0,z0),V(x1,z0),V(x1,z1),V(x0,z1)],ge=new C.THREE.BufferGeometry(),[cx,cz]=[t.te,t.te*Math.sqrt(3)];
  ge.setAttribute('position',new C.THREE.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>[q[i].x,q[i].y,q[i].z]),3));ge.setAttribute('uv',new C.THREE.Float32BufferAttribute([[x0,z0],[x1,z0],[x1,z1],[x0,z0],[x1,z1],[x0,z1]].flatMap(([s,z])=>[s/cx,z/cz]),2));ge.computeVertexNormals();
  const m=new C.THREE.Mesh(ge,m0);m.userData.std=m0;m.userData.ids=[id,id];m.name='gelaender_loch';m.castShadow=m.receiveShadow=true;model3.add(m);pick.push(m)}
 const MC=new Proxy({},{get:(_,k)=>matF(k)});for(const [k,b] of Object.entries(grp)){if(!b.a.length)continue;const geo3=new C.THREE.BufferGeometry();geo3.setAttribute('position',new C.THREE.Float32BufferAttribute(b.a,3));geo3.computeVertexNormals();try{C.boxUV(geo3)}catch(_){}
  const m=new C.THREE.Mesh(geo3,MC[k]);m.userData.std=MC[k];try{m.userData.cap=C.capMat(MC[k],'gl_'+k)}catch(_){}m.castShadow=k!=='glas';m.receiveShadow=true;m.userData.ids=b.ids;m.name='gelaender_'+(/^f\d/.test(k)?'frame':k);model3.add(m);pick.push(m)}});

/* ================= Kragplatte unter auskragenden Geschossen ================= */
// Ein Geschoss, das über das darunterliegende hinausragt, hatte unten keine Platte (Wand schwebte über nichts).
function kragplatten(G,li){const A=ana(),M=C.M;if(!A)return;for(let i=1;i<M.levels.length;i++){if(C.cutTop&&i>li)continue;const lv=M.levels[i],lo=M.levels[i-1];if(Math.abs(lo.z+lo.h-lv.z)>.35)continue;
  const loops=kragLoops(i);
  const dk=+lo.db||.28;for(const L of loops){const B=G(schmal(L)?'daemm':'slab');if(L.loch.length)C.huelle.prismH(B.a,B.ids,'',[L,...L.loch],lv.z-dk-.02,lv.z+.005);else C.prism(B.a,B.ids,'',L,lv.z-dk-.02,lv.z+.005)}}}
// Schmaler Überstand (Wand oben dicker als unten, z. B. Einstein 42.5 über gedämmter UG-Wand 38): keine Kragplatte, sondern Dämmung bis unter die Wand
// (Christian 26.12.2026: «Kein Beton ausserhalb der Isolation»). Breite = Fläche durch halben Umfang
const schmal=L=>{const um=[L,...(L.loch||[])].reduce((s,R)=>s+R.reduce((t,p,i)=>t+len(sub(R[(i+1)%R.length],p)),0),0);return ringA(L)/(um/2)<.25};
function kragLoops(i){const A=ana(),M=C.M;if(!A||i<1)return[];const lv=M.levels[i],lo=M.levels[i-1];if(Math.abs(lo.z+lo.h-lv.z)>.35)return[];
 const HZ=huelleZellen(A,i);// Dämmung/Putz der Wand darüber ist keine Auskragung: die Decke endet an der tragenden Schicht (Christian 24.12.2026, Wärmebrücke)
 const R=traceLoops(A,k=>A.IN[i][k]&&!A.IN[i-1][k]&&!HZ[k]).map(L=>snapLoop(dpClosed(L,.12),faceLines([lv.id,lo.id]))).filter(L=>L.length>=3),o=R.filter(L=>area(L)>.05);
 // Kragt das Geschoss rundum aus (dickere Wand auf dünnerer), ist die Fläche ein Ring: das Loch darin gehört nicht zur Platte, sonst deckt sie Treppenloch und Liftschacht zu
 for(const L of o)L.loch=R.filter(h=>area(h)<-.05&&C.inPoly(h[0],L));return o}
const ringA=L=>Math.abs(area(L))-(L.loch||[]).reduce((s,h)=>s+Math.abs(area(h)),0);
// Zellen unter den Schichten ausserhalb der tragenden Schicht (Dämmung, Putz) der Aussenwände eines Geschosses
let HZC={k:'',v:null};
function huelleZellen(A,i){const lv=C.M.levels[i],key=C.VER+'|'+lv.id+'|'+A.N;if(HZC.k===key)return HZC.v;const z=new Uint8Array(A.N);
 for(const w of C.M.walls){if(w.lv!==lv.id||w.ab)continue;const I=C.infC.get(w.id);if(!I||!(C.WT[w.type]||{layers:[]}).layers.some(l=>l[0]==='daemm'))continue;
  try{C.wallPieces(w,(k,P)=>{if(k<=I.core)return;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
   for(let b=0;b<A.ny;b++){const y=A.cy(b);if(y<y0||y>y1)continue;for(let a=0;a<A.nx;a++){const x=A.cx(a);if(x<x0||x>x1)continue;if(C.inPoly([x,y],P))z[A.K(a,b)]=1}}},{ganz:true})}catch(_){}}
 HZC={k:key,v:z};return z}
C.huelleZellen=huelleZellen;
// Wärmebrücke: die Dämmung der Wand darüber steht über einer Wand ohne Aussendämmung (nichts darunter), die Deckenstirn bleibt ungedämmt
H.checks.push(()=>{const A=ana(),M=C.M,o=[];if(!A)return o;for(let i=1;i<M.levels.length;i++){const lv=M.levels[i],lo=M.levels[i-1];if(Math.abs(lo.z+lo.h-lv.z)>.35)continue;const HZ=huelleZellen(A,i);
  const WZ=new Map();for(const w of M.walls){if(w.lv!==lv.id||w.ab)continue;const I=C.infC.get(w.id);if(!I)continue;let ar=0;
   try{C.wallPieces(w,(k,P)=>{if(k<=I.core)return;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}
    for(let b=0;b<A.ny;b++){const y=A.cy(b);if(y<y0||y>y1)continue;for(let a=0;a<A.nx;a++){const x=A.cx(a);if(x<x0||x>x1)continue;const kk=A.K(a,b);if(HZ[kk]&&!A.IN[i-1][kk]&&C.inPoly([x,y],P))ar+=A.area(kk)}}},{ganz:true})}catch(_){}
   if(ar>.05)WZ.set(w,ar)}
  for(const [w,ar] of WZ){const I=C.infC.get(w.id),Lw=I.L||1;if(ar/Lw<.03)continue;// mindestens 3 cm über die ganze Länge
   const unten=M.walls.filter(x=>x.lv===lo.id&&!x.ab).find(x=>{const J=C.infC.get(x.id);if(!J)return false;const m=mul(add(I.a,I.b),.5),d=Math.abs(dot(sub(m,J.a),J.n)),s=dot(sub(m,J.a),J.u);return d<.6&&s>-.2&&s<J.L+.2});
   const nm=unten?`${unten.id} (${(C.WT[unten.type]||{}).name||unten.type})`:'die Wand darunter';
   o.push(['w',`${lv.name}: Die Dämmung von ${w.id} steht über ${nm}, die keine Aussendämmung hat. Die Betondecke endet bündig mit der tragenden Wand, ihre Stirn bleibt aber ungedämmt: Wärmebrücke. Wand darunter mit Aussendämmung (Wandtyp wechseln) oder die Stirn dämmen.`,w.id,'Bauphysik (SIA 180)'])}}
 return o});
// Schnitt: Kragplatte geschnitten
H.elevData.push(({E,cuts,Dp,ivCut})=>{if(!E.cut)return;const M=C.M;for(let i=1;i<M.levels.length;i++){const lv=M.levels[i],dk=+M.levels[i-1].db||.28;for(const L of kragLoops(i)){const ds=L.map(Dp);if(!(Math.min(...ds)<0&&Math.max(...ds)>0))continue;let iv=[ivCut(L)].filter(Boolean);for(const h of L.loch){const q=ivCut(h);if(q)iv=iv.flatMap(([a,b])=>[[a,Math.min(b,q[0])],[Math.max(a,q[1]),b]].filter(([x,y])=>y>x))}for(const [a,b] of iv)if(b-a>.01)cuts.push(schmal(L)?{u0:a,u1:b,z0:lv.z-(C.faOf?C.faOf(lv):C.FA)-dk,z1:lv.z-(C.faOf?C.faOf(lv):C.FA),mat:'daemm',art:'d_xps',ueb:1}:{u0:a,u1:b,z0:lv.z-dk-.02,z1:lv.z,mat:'beton'})}}});
// Hinweis: auskragend über dem Terrain (Anbau schwebt?)
H.checks.push(()=>{const A=ana(),M=C.M,o=[];if(!A)return o;for(let i=1;i<M.levels.length;i++){const lv=M.levels[i];for(const L of kragLoops(i)){let c=[0,0];L.forEach(q=>c=add(c,q));c=mul(c,1/L.length);const h=lv.z-terrain(c);
  if(h>.6&&!schmal(L))o.push(['i',`${lv.name}: ${f2(ringA(L))} m² kragen aus (nichts darunter, ${f2(h)} m über Terrain) – Kragplatte mit Untersicht. Steht der Bauteil auf dem Terrain, Geschoss oder Höhe prüfen.`,'lv:'+lv.id,'Plausibilität (Büroregel)'])}}return o});
C.gelKrag=()=>{const A=ana(),M=C.M,o=[];if(!A)return o;for(let i=1;i<M.levels.length;i++){let ar=0;for(let k=0;k<A.N;k++)if(A.IN[i][k]&&!A.IN[i-1][k]&&!A.T[i-1][k])ar+=A.area(k);if(ar>.05)o.push({lv:M.levels[i].id,area:ar})}return o};

/* ================= Stütze: nur bis Unterkante Decke / Terrassenplatte ================= */
C.stTop=(s,lv,top)=>{const A=ana();if(!A||!s.p)return top;const k=A.at(s.p);if(k<0)return top;for(const t of A.terr)if(t.lo.id===lv.id&&t.set[k])return Math.min(top,t.zu);return top};

/* ================= Sektionaltor ================= */
// Einbautiefe ET = Richtmass Höhe (RM) + 750 mm (Hörmann, Beschlag N/L), Sturzhöhe = Platz über dem Tor für Welle/Laufschiene.
const torRM=o=>C.tuerMass?C.tuerMass(o,'h'):o.h;// mod:leibung Rastermass = fertige Torhöhe, nicht das Rohmass
export const torET=o=>+o.et>0?+o.et:Math.round((torRM(o)+.75)*1000)/1000;
// Normalbeschlag N 21 cm, Niedrigsturz-Beschlag L 11.5 cm mit Antrieb (Hörmann Garagen-Sectionaltore 85184). Fabrikat offen, darum Annahme
const BH={n:.21,l:.115};
export const torBH=o=>+o.bh>0?+o.bh:o.bes==='l'?BH.l:BH.n;
C.torET=torET;C.torBH=torBH;
function torG(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=C.infC.get(w.id)||C.info(w),L=C.lvOf(w.lv);if(!I||!L)return null;const n=I.ly.length,sgIn=Math.sign(I.d[0]-I.d[n])||1;
 const lo=o.t-o.w/2,hi=o.t+o.w/2,ET=torET(o),dIn=I.d[0];const P=(s,d)=>C.pt(I,s,d);
 const zone=[P(lo-.1,dIn),P(hi+.1,dIn),P(hi+.1,dIn+sgIn*ET),P(lo-.1,dIn+sgIn*ET)];
 const DK=+L.db||.28;let ukd=L.z+L.h-(+C.FA||.12)/* mod:leibung Bodenaufbau darüber, sonst 12 cm zu viel Platz */-DK,tief='';
 // Tiefste Decke über Tor, Führung und offenem Blatt: abgesenkte Decke unter einer Terrasse, dickeres Deckenfeld (Christian 26.12.2026: «Führung in Betondecke geht nicht, Fehlermeldung muss hier kommen»)
 {const A=ana(),fe=(C.M.dfeld||[]).filter(f=>f.lv===L.id&&f.poly&&+f.db>DK);if(A||fe.length)for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){const p=P(lo-.09+(hi-lo+.18)*i/6,dIn+sgIn*(.05+(ET-.05)*j/6)),k=A?A.at(p):-1;if(k>=0)for(const t of A.terr)if(t.lo.id===L.id&&t.set[k]&&t.zu<ukd-.001){ukd=t.zu;tief='abgesenkte Decke'}for(const f of fe)if(C.inPoly(p,f.poly)){const z=L.z+L.h-(+C.FA||.12)-(+f.db);if(z<ukd-.001){ukd=z;tief='dickere Decke'}}}}
 const need=L.z+(+o.sill||0)+torRM(o)+torBH(o);return{w,I,L,lo,hi,ET,dIn,sgIn,P,zone,ukd,tief,need}}
const inPoly=(p,P)=>C.inPoly(p,P);
function polyHit(P,Q){for(const q of Q)if(inPoly(q,P))return true;for(const q of P)if(inPoly(q,Q))return true;
 for(let i=0;i<P.length;i++)for(let j=0;j<Q.length;j++){const a=P[i],b=P[(i+1)%P.length],c=Q[j],d=Q[(j+1)%Q.length],d1=cr(sub(b,a),sub(c,a)),d2=cr(sub(b,a),sub(d,a)),d3=cr(sub(d,c),sub(a,c)),d4=cr(sub(d,c),sub(b,c));if(d1*d2<0&&d3*d4<0)return true}return false}
function torCheck(o){const g=torG(o);if(!g)return[];const out=[],f3=v=>v.toFixed(3).replace(/0$/,''),nm=`Sektionaltor ${f3(o.w)}/${f3(torRM(o))}`;
 const QT='Herstellerangabe Sektionaltor (Hörmann: Sturzhöhe Normalbeschlag 21 cm, Niedrigsturz-Beschlag mit Antrieb 11.5 cm, seitlich 9 cm, Einbautiefe RM + 75 cm; Fabrikat offen)',c1=v=>String(Math.round(v*1000)/10);
 // Platz über dem fertigen Tor: vorhanden, nötig, fehlt. Unter 2.12⁵ fertig zählt zusätzlich, was mit der Mindesthöhe übrig bleibt
 if(g.ukd<g.need-.005){const RM=torRM(o),fr=g.ukd-g.L.z-(+o.sill||0),pl=fr-RM,mi=2.125,zuT=RM<mi-.0005,L_=torBH(o)>BH.l+.001&&!(+o.bh>0),lOk=L_&&fr-Math.max(RM,mi)>=BH.l-.005,dn=Math.max(RM,mi)+BH.l-fr;
  out.push(['f',`${nm}: Decke zu tief${g.tief?' ('+g.tief+')':''} – Torhöhe ${f3(RM)} m + Sturz ${c1(torBH(o))} cm braucht ${f3(g.need-g.L.z)} m, lichte Höhe ${f3(g.ukd-g.L.z)} m. Führung und Welle: vorhanden ${c1(pl)} cm, nötig ${c1(torBH(o))} cm, es fehlen ${c1(torBH(o)-pl)} cm.`+
   (zuT?` Mit 2.12⁵ m fertigem Licht fehlen ${c1(mi+torBH(o)-fr)} cm.`:'')+(lOk?' Ein Niedrigsturz-Beschlag (11.5 cm) hat Platz.':dn>0?` Auch mit Niedrigsturz-Beschlag (11.5 cm) fehlen${zuT?' bei 2.12⁵ m':''} ${c1(dn)} cm. Möglich: Decke über dem Tor anheben oder dünner, Garagenboden tiefer, andere Torart.`:''),o.id,QT])}
 // Wände in der Führung: seitlich 9 cm neben der Öffnung, in der Tiefe das offene Blatt
 for(const v of C.M.walls){if(v===g.w||v.lv!==g.L.id||v.ab||v.ph==='a')continue;const J=C.infC.get(v.id)||C.info(v);if(!J||v.arc)continue;const Q=[C.pt(J,0,J.d[0]),C.pt(J,J.L,J.d[0]),C.pt(J,J.L,J.d[J.d.length-1]),C.pt(J,0,J.d[J.d.length-1])],T=(s0,s1,d0,d1)=>polyHit([[s0,d0],[s1,d0],[s1,d1],[s0,d1]].map(([s,d])=>g.P(s,g.dIn+g.sgIn*d)),Q);
  if(T(g.lo+.02,g.hi-.02,.06,g.ET)){const ds=Q.map(q=>dot(sub(q,g.I.a),g.I.n)*g.sgIn-g.dIn*g.sgIn).filter(d=>d>.02),fr=ds.length?Math.min(...ds):0;if(fr<g.ET-.005)out.push(['f',`${nm}: Wand ${v.id} steht im Weg des offenen Tors – Tiefe vorhanden ${f3(fr)} m, nötig ${f3(g.ET)} m, es fehlen ${c1(g.ET-fr)} cm.`,o.id,QT]);continue}
  for(const [s0,s1,k] of [[g.lo-.09,g.lo,'links'],[g.hi,g.hi+.09,'rechts']])if(T(s0+.005,s1-.005,.02,.6)){const ss=Q.map(q=>dot(sub(q,g.I.a),g.I.u)),fr=k==='links'?g.lo-Math.max(...ss.filter(s=>s<=g.lo+.02),g.lo-.09):Math.min(...ss.filter(s=>s>=g.hi-.02),g.hi+.09)-g.hi;if(fr<.085)out.push(['f',`${nm}: seitlich kein Platz für die Führung, Wand ${v.id} – vorhanden ${c1(Math.max(0,fr))} cm, nötig 9 cm, es fehlen ${c1(.09-Math.max(0,fr))} cm.`,o.id,QT])}}
 for(const u of C.M.unterzuege||[]){if(u.lv!==g.L.id)continue;const d=nrm(sub(u.b,u.a)),n=[-d[1],d[0]],h=(+u.bw||.25)/2,Q=[add(u.a,mul(n,h)),add(u.b,mul(n,h)),add(u.b,mul(n,-h)),add(u.a,mul(n,-h))];
  if(polyHit(g.zone,Q)&&g.ukd-(+u.h||.3)<g.need-.005)out.push(['f',`${nm}: Unterzug ${u.id} kollidiert mit den Laufschienen (UK ${C.kote(g.ukd-(+u.h||.3))}, nötig ${C.kote(g.need)}).`,o.id,'Herstellerangabe Sektionaltor']);}
 for(const s of C.M.symb||[]){if(s.lv!==g.L.id||!s.p||!/lampe|leucht|einbau$|spot/i.test(String(s.s||'')))continue;if(inPoly(s.p,g.zone))out.push(['w',`${nm}: Leuchte im Bereich der Laufschienen (Einbautiefe ${f3(g.ET)} m) – seitlich verschieben.`,o.id,'Herstellerangabe Sektionaltor'])}
 return out}
function torGeo3(G,li){const M=C.M,F=G('blech');for(const o of M.open){if(o.ea!=='garage'||(o.typ||'sek')!=='sek')continue;const g=torG(o);if(!g)continue;const i=M.levels.indexOf(g.L);if(C.cutTop&&i>li)continue;
  const z=Math.min(g.L.z+(+o.sill||0)+o.h+.06,g.ukd-.05)/* nie in der Decke */;for(const s of [g.lo-.05,g.hi+.05]){const a=g.P(s-.025,g.dIn),b=g.P(s+.025,g.dIn),dir=mul(sub(g.P(s,g.dIn+g.sgIn),g.P(s,g.dIn)),1);
   C.prism(F.a,F.ids,o.id,[a,b,add(b,mul(dir,g.ET)),add(a,mul(dir,g.ET))],z,z+.04)}
  // Torwelle über dem Tor
  C.prism(F.a,F.ids,o.id,[g.P(g.lo,g.dIn+g.sgIn*.05),g.P(g.hi,g.dIn+g.sgIn*.05),g.P(g.hi,g.dIn+g.sgIn*.12),g.P(g.lo,g.dIn+g.sgIn*.12)],z+.02,Math.max(z+.021,Math.min(z+.12,g.ukd-.005)))}}
// UK Decke über dem Punkt s entlang der Wand, 1 m hinter dem Tor
const torUk=(o,s)=>{const g=torG(o);if(!g)return null;const p=g.P(s,g.dIn+g.sgIn),A=ana(),k=A?A.at(p):-1;let z=g.L.z+g.L.h-(+C.FA||.12)-(+g.L.db||.28);if(k>=0)for(const t of A.terr)if(t.lo.id===g.L.id&&t.set[k])z=Math.min(z,t.zu);for(const f of C.M.dfeld||[])if(f.lv===g.L.id&&f.poly&&+f.db>0&&C.inPoly(p,f.poly))z=Math.min(z,g.L.z+g.L.h-(+C.FA||.12)-f.db);return z};
C.tor={g:torG,check:torCheck,uk:torUk};
if(C.hgFix)C.hgFix.push([/Niedrigsturz-Beschlag \(11\.5 cm\) hat Platz/,'Niedrigsturz-Beschlag',c=>{const o=C.M.open.find(x=>x.id===c[2]);if(!o)return null;o.bes='l';return'Tor mit Niedrigsturz-Beschlag: Sturzhöhe 11.5 cm mit Antrieb. Fabrikat und Masse mit dem Torbauer bestätigen.'}]);
H.propsAdd.push((el,id)=>{if(!el||el.ea!=='garage'||(el.typ||'sek')!=='sek')return'';const g=torG(el);
 return`<h4 class="bt-h">Sektionaltor</h4>`+C.row('Beschlag',`<select data-torbes><option value="n"${el.bes==='l'?'':' selected'}>normal, Sturz 21 cm</option><option value="l"${el.bes==='l'?' selected':''}>Niedrigsturz, 11.5 cm</option></select>`)+C.row('Sturzhöhe cm',`<input type="number" data-glt2="bh" value="${cmv(torBH(el))}" step="1">`)+C.row('Einbautiefe cm',`<input type="number" data-glt2="et" value="${cmv(torET(el))}" step="1" title="Vorgabe: Torhöhe + 75 cm">`)+
  (g?`<p class="sub">Einbautiefe = Torhöhe (RM) ${cmv(torRM(el))} + 75 cm. Laufschienen im Grundriss gestrichelt. Platz bis UK Decke ${f2(g.ukd-g.L.z)} m, nötig ${f2(g.need-g.L.z)} m.</p>`:'')});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.torbes===undefined)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;if(t.value==='l')el.bes='l';else delete el.bes;delete el.bh;C.commit();C.renderProps()});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.glt2)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;const v=parseFloat(String(t.value).replace(',','.'));const k=t.dataset.glt2;
 if(isFinite(v)&&v>0){const m=v>8?v/100:v;if(k==='et'&&Math.abs(m-(torRM(el)+.75))<.005)delete el.et;else el[k]=Math.round(m*1000)/1000}else delete el[k];C.commit()});

/* ================= Befehl: Hilfe ================= */
H.commands.push(s=>{if(!/^gel(ä|ae)nder (zeichnen|werkzeug)$/.test(s))return;C.setTool('gelaender');return 'Werkzeug Geländer: zwei Punkte entlang der Kante klicken, Doppelklick = ganze Kante.'});
