import {pcLaden} from './pcladen.js';
// mod:tuer5 – Türaufschlag und Attikabrüstung (Christian 21.12.2026)
// A «Türe habe ich keine Griff gesehen und der eine Bogen geht bis zur Wand, dort müssten 5cm Luft noch sein …
//   der Türflügel gezeichnet ist immer noch 90° offen und läuft in die Wand»
//   1. Schlägt das Türblatt an eine Wand (auch schräg), geht die Tür nur so weit auf, dass Blatt und Bogen 5 cm vor der
//      Wandfläche aufhören (lim5). Gilt für den Griff (mod/kontext3.js), «Winkel übernehmen» und die Darstellung.
//   2. Türblatt und Bogen haben immer denselben Winkel, egal welches Modul die Tür zeichnet (Kern, detail50, Typen,
//      Zarge 1:20): die Darstellung wird bei 90° gezeichnet, dann werden Blatt (Fläche/Linie) gedreht und Bogen verkürzt.
//   3. Griff am Blattende: gross, blau, oben auf (mod/kontext3.js zeichnet ihn, hier nur nach oben geholt).
// B Attikabrüstung der Loggia: siehe Teil B unten.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const DEG=Math.PI/180,LUFT=.05;
const isDreh=o=>!!o&&o.kind==='tuer'&&!o.art&&o.ea!=='garage'&&o.oa!=='s'&&!/schiebe|HS/i.test(o.tpl||'');

/* ---------------- Geometrie ---------------- */
function geo(o){const w=C.M.walls.find(x=>x.id===o.wall);if(!w)return null;const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,tb=C.tuerB?C.tuerB(o):0/* mod:leibung */,lo=o.t-o.w/2+tb,hi=o.t+o.w/2-tb,sg=o.swing==='out'?-1:1,face=sg>0?I.d[0]:I.d[n];
 const hs=o.hinge==='r'?hi:lo,os=o.hinge==='r'?lo:hi;return{w,I,h0:C.pt(I,hs,face),o0:C.pt(I,os,face),cd:mul(I.u,os>hs?1:-1),ld:mul(I.n,sg),R:o.w-2*tb}}
const dirA=(G,a)=>add(mul(G.cd,Math.cos(a*DEG)),mul(G.ld,Math.sin(a*DEG)));
function dPS(p,a,b){const v=sub(b,a),l2=dot(v,v);let t=l2?dot(sub(p,a),v)/l2:0;t=Math.max(0,Math.min(1,t));return len(sub(p,add(a,mul(v,t))))}
function dSS(a,b,c,d){const d1=cr(sub(b,a),sub(c,a)),d2=cr(sub(b,a),sub(d,a)),d3=cr(sub(d,c),sub(a,c)),d4=cr(sub(d,c),sub(b,c));
 if(((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0)))return 0;return Math.min(dPS(a,c,d),dPS(b,c,d),dPS(c,a,b),dPS(d,a,b))}
// Wandflächen (wie mod/masse2 faceSeg, mit den Eckanschlüssen)
function faces(x){const I=C.infC.get(x.id)||C.info(x),n=I.ly.length,E=C.J&&C.J.get(x.id),out=[];
 for(const side of [1,-1]){const li=side>0?0:n-1,sd=side>0?0:1,d=side>0?I.d[0]:I.d[n];let s0=0,s1=I.L;
  if(E&&E[0]&&E[0].lay&&E[1]&&E[1].lay&&E[0].lay[li]&&E[1].lay[li]){s0=E[0].lay[li][sd];s1=E[1].lay[li][sd]}out.push([C.pt(I,s0,d),C.pt(I,s1,d)])}
 // Stirnseiten freier Wandenden
 out.push([C.pt(I,0,I.d[0]),C.pt(I,0,I.d[n])],[C.pt(I,I.L,I.d[0]),C.pt(I,I.L,I.d[n])]);return out}
// Strecke auf die Halbebene vor der Tür (≥ 1 cm vor der Wandfläche) beschneiden
function clip(A,B,h0,ld){const e=.01,pa=dot(sub(A,h0),ld)-e,pb=dot(sub(B,h0),ld)-e;if(pa<0&&pb<0)return null;if(pa>=0&&pb>=0)return[A,B];
 const t=pa/(pa-pb),M=add(A,mul(sub(B,A),t));return pa>=0?[A,M]:[M,B]}
let CACHE=new Map(),SIGS=new Map(),tick=false;
function lvSig(lv){if(SIGS.has(lv))return SIGS.get(lv);let s='';for(const w of C.M.walls)if(w.lv===lv)s+=w.id+(w.ab?'x':'')+w.type+w.a[0].toFixed(4)+','+w.a[1].toFixed(4)+','+w.b[0].toFixed(4)+','+w.b[1].toFixed(4)+';';
 SIGS.set(lv,s);if(!tick){tick=true;queueMicrotask(()=>{SIGS.clear();tick=false})}return s}
// Grösster Öffnungswinkel, bei dem Blatt und Bogen LUFT (5 cm) vor jeder Wandfläche bleiben
function lim5(o,hinge,swing){const oo=hinge||swing?Object.assign({},o,hinge?{hinge}:{},swing?{swing}:{}):o;const G=geo(oo);if(!G)return 90;
 const key=[o.id,o.wall,o.t,o.w,oo.hinge,oo.swing,lvSig(G.w.lv)].join('|');if(CACHE.has(key))return CACHE.get(key);
 const F=[];for(const x of C.M.walls){if(x===G.w||x.lv!==G.w.lv||x.ab)continue;
  const I=C.infC.get(x.id)||C.info(x);if(dPS(G.h0,I.a,I.b)>G.R+I.T+.2)continue;
  for(const [A,B] of faces(x)){const s=clip(A,B,G.h0,G.ld);if(s&&dSS(G.h0,add(G.h0,mul(G.ld,G.R)),s[0],s[1])<2*G.R)F.push(s)}}
 const blatt=a=>[G.h0,add(G.h0,mul(dirA(G,a),G.R))];
 let L=90;for(const [A,B] of F){const d=a=>{const b=blatt(a);return dSS(b[0],b[1],A,B)};if(d(10)<LUFT)continue;// Wand neben der Öffnung: hält die Tür nicht auf
  let a0=10,a1=null;for(let a=11;a<=Math.min(90,L);a++){if(d(a)<LUFT){a1=a;break}a0=a}if(a1==null)continue;
  for(let k=0;k<14;k++){const m=(a0+a1)/2;if(d(m)<LUFT)a1=m;else a0=m}L=Math.min(L,a0)}
 L=L>=90?90:Math.floor(L*10)/10;if(CACHE.size>400)CACHE.clear();CACHE.set(key,L);return L}
function effAng(o){const K=C.kontext3,DG=K&&K.DG;if(DG&&DG.o===o)return DG.a;const L=lim5(o);return Math.min(L,o.ang>0?o.ang:90)}

/* ---------------- Darstellung: Blatt drehen, Bogen verkürzen ---------------- */
let BUSY=false;
const NUM=/-?\d*\.?\d+(?:e-?\d+)?/gi;
function ptsOf(e){const t=e.tagName.toLowerCase(),g=k=>+e.getAttribute(k)||0;
 if(t==='line')return[[g('x1'),g('y1')],[g('x2'),g('y2')]];
 if(t==='polygon'||t==='polyline'){const v=(e.getAttribute('points')||'').match(NUM)||[],P=[];for(let i=0;i+1<v.length;i+=2)P.push([+v[i],+v[i+1]]);return P}
 if(t==='rect'){const x=g('x'),y=g('y'),w=g('width'),h=g('height');return[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
 if(t==='circle'||t==='ellipse')return[[g('cx'),g('cy')]];
 if(t==='path'){const d=e.getAttribute('d')||'';if(/[aAhHvVcCsSqQtT]|[a-z]/.test(d.replace(/[eE]/g,'')))return null;const v=d.match(NUM)||[],P=[];for(let i=0;i+1<v.length;i+=2)P.push([+v[i],+v[i+1]]);return P}
 return null}
const ARC=/^\s*M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*A\s*(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+([01])[\s,]*([01])[\s,]*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*$/;
function patch(s,o,a){const G=geo(o);if(!G)return s;const NS='http://www.w3.org/2000/svg';
 const doc=new DOMParser().parseFromString(`<svg xmlns="${NS}">${s}</svg>`,'image/svg+xml');const root=doc.documentElement;if(root.querySelector('parsererror'))return s;
 const sc=C.pv.s,H0=C.W2S(G.h0),P90=C.W2S(add(G.h0,mul(G.ld,G.R))),Pa=C.W2S(add(G.h0,mul(dirA(G,a),G.R))),Rpx=G.R*sc;
 const L=nrm(sub(P90,H0)),th=(Math.atan2(Pa[1]-H0[1],Pa[0]-H0[0])-Math.atan2(P90[1]-H0[1],P90[0]-H0[0]))/DEG;
 const rot=p=>{const r=th*DEG,v=sub(p,H0);return[H0[0]+v[0]*Math.cos(r)-v[1]*Math.sin(r),H0[1]+v[0]*Math.sin(r)+v[1]*Math.cos(r)]};
 const f=v=>(+v).toFixed(2);let nB=0,nA=0;
 // mod:ug6 Drehpunkt = Mittelpunkt des Bogens (Christian 21.12.2026 «Tür 80/2.00: Blatt senkrecht am Anschlag, Bogen beginnt woanders,
 // schräge Linie Blatt→Bogen»): Türtypen mit Zarge (Fenster/Türtypen FT_…, 1:50 detail50) zeichnen das Blatt an der Zarge und den Bogen
 // mit der lichten Breite – Bogen und Blatt drehen um diesen Punkt, nicht um die Rohbaukante.
 let PIV=H0;const rotP=(p,c)=>{const r=th*DEG,v=sub(p,c);return[c[0]+v[0]*Math.cos(r)-v[1]*Math.sin(r),c[1]+v[0]*Math.sin(r)+v[1]*Math.cos(r)]};
 const ctr=(A,B,r)=>{const m=mul(add(A,B),.5),h=len(sub(B,A))/2,u=nrm(sub(B,A)),n=[-u[1],u[0]],d=Math.sqrt(Math.max(0,r*r-h*h));const c1=add(m,mul(n,d)),c2=sub(m,mul(n,d));return len(sub(c1,H0))<=len(sub(c2,H0))?c1:c2};
 const ELS=[...root.querySelectorAll('line,polygon,polyline,rect,circle,ellipse,path')];
 for(const e of ELS){if(e.closest('text'))continue;const d=e.getAttribute('d');const m=e.tagName==='path'&&d&&d.match(ARC);if(!m)continue;
  // Bogen: das Ende beim offenen Blatt (90°) wandert auf den Winkel a, um den Mittelpunkt des Bogens
  const A=[+m[1],+m[2]],B=[+m[8],+m[9]],r=+m[3];if(r<Rpx*.6||r>Rpx*1.08+2)continue;const c=ctr(A,B,r);if(len(sub(c,H0))>Math.max(3,Rpx*.2))continue;
  const tol=Math.max(1.5,r*.08),P90c=add(c,mul(L,r));
  if(len(sub(A,P90c))<tol){const q=rotP(A,c);e.setAttribute('d',`M${f(q[0])} ${f(q[1])}A${m[3]} ${m[4]} ${m[5]} 0 ${m[7]} ${m[8]} ${m[9]}`);nA++;if(PIV===H0)PIV=c}
  else if(len(sub(B,P90c))<tol){const q=rotP(B,c);e.setAttribute('d',`M${m[1]} ${m[2]}A${m[3]} ${m[4]} ${m[5]} 0 ${m[7]} ${f(q[0])} ${f(q[1])}`);nA++;if(PIV===H0)PIV=c}}
 for(const e of ELS){if(e.closest('text'))continue;
  const d=e.getAttribute('d');if(e.tagName==='path'&&d&&d.match(ARC))continue;
  if(e.hasAttribute('transform')||e.hasAttribute('data-id'))continue;
  const P=ptsOf(e);if(!P||!P.length)continue;
  const pr=P.map(p=>dot(sub(p,H0),L)),rd=P.map(p=>len(sub(p,H0)));
  // Blatt (Linie/Fläche, auch Griff): ganz vor der Wandfläche, reicht weit hinaus, nicht weiter als der Radius
  if(Math.min(...pr)>=-.03*sc&&Math.max(...pr)>=.4*Rpx&&Math.max(...rd)<=Rpx*1.08+2){e.setAttribute('transform',`rotate(${f(th)} ${f(PIV[0])} ${f(PIV[1])})`);e.setAttribute('data-t5blatt','');nB++}}
 const ser=new XMLSerializer();let out='';for(const c of [...root.childNodes])out+=ser.serializeToString(c);
 out=out.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g,'');
 // Kennung wie früher mod/masse2 (data-m2door), Winkel für Tests
 const mk=`<g data-m2door="${a}" data-t5ang="${a}" data-t5n="${nB},${nA}" pointer-events="none"></g>`;
 return out+mk}
function hook(x,w,isS){if(BUSY||!isDreh(x))return null;if(C.kontext3&&C.kontext3.blockOn&&C.kontext3.blockOn(x,w))return null;
 const a=effAng(x);if(!(a<89.95))return null;BUSY=true;let s;try{s=C.openSym(x,w,isS)}finally{BUSY=false}if(!s)return null;
 try{return patch(s,x,a)}catch(e){console.warn(e);return s}}
H.start.push(()=>{const L=H.openSym;const i=L.indexOf(hook);if(i>0)L.splice(i,1);if(L[0]!==hook)L.unshift(hook);
 // Anschlag mit 5 cm Luft: Griff/Eintippen/Winkel übernehmen (mod/kontext3 fragt C.masse2.doorLimit) und doorLim
 const m2=C.masse2;if(m2&&!m2.t5){m2.t5={doorLimit:m2.doorLimit,doorLim:m2.doorLim};m2.doorLimit=(o,h,s)=>lim5(o,h,s);m2.doorLim=o=>isDreh(o)?effAng(o):90}});

/* ---------------- Griff nach oben holen ---------------- */
H.refresh.push(()=>{const g=document.querySelectorAll('#svg [data-k3ang], #svg [data-k3angt]');for(const e of g)if(e.parentNode)e.parentNode.appendChild(e)});



/* ================= B Attikabrüstung geschlossen, mit Aufbau =================
 Christian 21.12.2026 «Attikabrüstung offen»: oben schräg ohne Anschluss, unten Lücke, Nocken, nur dünne Linie.
 Die Brüstung ist die Aussenwand des Geschosses darunter, soweit sie nicht unter dem Geschoss darüber liegt:
 Schichten der Aussenwände (genau, mit Eckanschlüssen, ohne Fensterlücken) minus Grundriss des Geschosses darüber.
 So schliesst sie immer an die Fassade an, ist rundum geschlossen und hat keine Zacke. Kern = Ortbeton (grün Kreuz),
 Dämmung farbig, Blechabdeckung beidseitig 2 cm. Fehlt polygon-clipping (offline), bleibt die bisherige Darstellung. */
let PC=null;(async()=>{try{const m={exports:await pcLaden()};
 PC=m.exports&&m.exports.difference?m.exports:null;if(PC&&C.M&&C.viewMode==='plan')C.renderPlan()}catch(e){PC=null}})();
const BLECH=.02;
function layerPolys(w){const I=C.infC.get(w.id)||C.info(w),E=C.J&&C.J.get(w.id),n=I.ly.length,out=[];
 for(let i=0;i<n;i++){let a0=0,a1=0,b0=I.L,b1=I.L;if(E&&E[0]&&E[0].lay&&E[1]&&E[1].lay&&E[0].lay[i]&&E[1].lay[i]){a0=E[0].lay[i][0];a1=E[0].lay[i][1];b0=E[1].lay[i][0];b1=E[1].lay[i][1]}
  out.push({i,m:I.ly[i][0],d0:I.d[i],d1:I.d[i+1],a0,a1,b0,b1,p:[C.pt(I,a0,I.d[i]),C.pt(I,b0,I.d[i]),C.pt(I,b1,I.d[i+1]),C.pt(I,a1,I.d[i+1])]})}
 return{I,L:out}}
const ring=P=>{const r=P.map(q=>[q[0],q[1]]);r.push([P[0][0],P[0][1]]);return r};
const isAWall=w=>{const T=C.WT[w.type]||{};return /^AW/.test(w.type||'')||!!T.aw||(T.layers||[]).some(l=>l[0]==='daemm')};
function pArea(R){let a=0;for(let i=0;i<R.length-1;i++)a+=R[i][0]*R[i+1][1]-R[i+1][0]*R[i][1];return a/2}
// Spitzen/Kerben aus Rundung weg (Dreieck < 0.2 cm²), Ring bleibt geschlossen
function clean(R){let P=R.slice(0,-1),ch=true;while(ch&&P.length>3){ch=false;for(let i=0;i<P.length;i++){const a=P[(i-1+P.length)%P.length],b=P[i],c=P[(i+1)%P.length];
 if(Math.abs(cr(sub(b,a),sub(c,a)))<4e-5&&(len(sub(b,a))<.06||len(sub(c,b))<.06||dot(sub(b,a),sub(c,b))>0)){P.splice(i,1);ch=true;break}
 // Schlitze (Rand läuft hinein und auf derselben Linie zurück): zeigten sich als Strich «wie ein Verputzstab» mitten in der Brüstung (Christian 25.12.2026)
 const u=sub(b,a),v=sub(c,b),lu=len(u),lv=len(v);if(lv<.004&&P.length>3){P.splice((i+1)%P.length,1);ch=true;break}
 if(lu>1e-9&&lv>1e-9&&dot(u,v)/(lu*lv)<-.995){P.splice(i,1);ch=true;break}}}P.push(P[0]);return P}
// kleine Versätze an Ecken (Wände darunter 1–2 cm verschieden dick): Rand der kürzeren Seite bis zur Flucht der anderen verlängern
// (Christian 25.12.2026: «ein paar unschöne Abschlüsse und Ecken», Ecke unten rechts schliesst nicht sauber)
function jogs(R){let P=R.slice(0,-1);const par=(u,v)=>{const l=len(u)*len(v);return l>1e-12&&Math.abs(cr(u,v))/l<.02&&dot(u,v)>0};
 const isx=(a,b,c,d)=>{const r=sub(b,a),q=sub(d,c),den=cr(r,q);if(Math.abs(den)<1e-12)return null;const t=cr(sub(c,a),q)/den;return add(a,mul(r,t))};
 for(let pass=0;pass<2;pass++){let ch=true;while(ch&&P.length>4){ch=false;const n=P.length;
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n],e=P[(i+3)%n],ab=sub(b,a),cd=sub(d,c);
   if(len(sub(c,b))<.03&&len(cd)<.3&&len(ab)>len(cd)&&par(ab,cd)&&!par(ab,sub(e,d))&&Math.abs(cr(ab,sub(e,d)))>1e-9){const X=isx(a,b,d,e);
    if(X&&len(sub(X,d))<.35){const k=[i,(i+1)%n,(i+2)%n].sort((x,y)=>y-x);for(const j of k)P.splice(j,1);P.splice(Math.min(i,P.length),0,X);ch=true;break}}}}
  P.reverse()}P.push(P[0]);return P}
function pPer(R){let s=0;for(let i=0;i<R.length-1;i++)s+=Math.hypot(R[i+1][0]-R[i][0],R[i+1][1]-R[i][1]);return s}
// Grundriss des Geschosses darüber (Wände ohne Öffnungslücken + Räume), nur Aussenringe
/* polygon-clipping scheitert bei schrägen Wänden an fast kollinearen Kanten («Unable to complete output ring», Christian 22.12.2026:
   «Brüstung führt immer noch nicht zu der Aussenwand»): dann mit auf 0.1 mm bzw. 1 mm gerundeten Punkten wiederholen */
const rnd=(G,e)=>JSON.parse(JSON.stringify(G),(k,v)=>typeof v==='number'?Math.round(v/e)*e:v);
const rob=op=>(...G)=>{try{return PC[op](...G)}catch(e){for(const q of [1e-4,1e-3]){try{return PC[op](...G.map(g=>rnd(g,q)))}catch(_){}}throw e}};
const RB={union:rob('union'),difference:rob('difference'),intersection:rob('intersection')};
const AUSSENR=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
function footprint(lvId){const G=[];for(const w of C.M.walls){if(w.lv!==lvId||w.ab||w.arc)continue;for(const x of layerPolys(w).L)if(Math.abs(pArea(ring(x.p)))>1e-7)G.push([ring(x.p)])}
 for(const r of C.M.rooms)if(r.lv===lvId&&r.poly&&r.poly.length>=3&&!AUSSENR.test(r.name||''))G.push([ring(r.poly)]);/* Loggia ist kein Geschoss darüber */if(!G.length)return[];
 const U=RB.union(...G);return U.map(P=>[P[0]])}
function dRing(q,R){if(C.inPoly(q,R.slice(0,-1)))return 0;let d=1e9;for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1],ab=sub(b,a),l2=dot(ab,ab)||1,k=Math.max(0,Math.min(1,dot(sub(q,a),ab)/l2));d=Math.min(d,Math.hypot(...sub(q,add(a,mul(ab,k)))))}return d}
function bruGeo(t){if(t._t5bru!==undefined)return t._t5bru;if(!PC)return null;let res=null;
 try{const A=C.huelle&&C.huelle.ana(),U=footprint(t.hi.id),bx=t.bx,inB=q=>q[0]>bx[0]-.8&&q[0]<bx[2]+.8&&q[1]>bx[1]-.8&&q[1]<bx[3]+.8;const pieces=[];
  for(const w of C.M.walls){if(w.lv!==t.lo.id||w.ab||w.arc||!isAWall(w))continue;const {I,L}=layerPolys(w);if(!L.length)continue;
   if(!inB(I.a)&&!inB(I.b)&&!inB(mul(add(I.a,I.b),.5)))continue;
   // nur Aussenwände am Rand des Geschosses (eine Seite im Freien); Wandstummel unter der Terrasse sind keine Brüstung
   if(A){let out=0,nn=0;for(const f of [.15,.3,.5,.7,.85])for(const sd of [1,-1]){const q=C.pt(I,I.L*f,sd*(I.T/2+.06)),k=A.at(q);nn++;if(k<0||!(A.IN[t.li][k]||(A.LOG&&A.LOG[t.li]&&A.LOG[t.li][k])))out++}/* Loggia zählt als innen (Decke darüber) */if(!out)continue}
   const n=L.length,core=I.core,mine=[];
   const cut=(P,lim)=>{if(Math.abs(pArea(ring(P)))<1e-7)return[];let G=[[ring(P)]];if(lim){const R=[C.pt(I,lim[0],-5),C.pt(I,lim[1],-5),C.pt(I,lim[1],5),C.pt(I,lim[0],5)];G=RB.intersection(G,[ring(R)])}
    const D=U.length?RB.difference(G,...U):G,o=[];for(const Q of D){const R=Q[0],ar=Math.abs(pArea(R));if(ar<2e-4||2*ar/pPer(R)<.012)continue;/* Splitter längs der Fassade */if(!R.some(inB))continue;o.push(Q)}return o};
   L.forEach((x,k)=>{for(const Q of cut(x.p))mine.push({m:C.bruMat?C.bruMat(t,x.m,k===core):(k===core||x.m==='mauer'||x.m==='install'?'beton':x.m),P:Q})});
   if(!mine.length)continue;pieces.push(...mine);
   // Blechabdeckung: 2 cm über beide Flächen hinaus (Gehrung verlängert); wo das Geschoss darüber die Wand abschneidet, endet sie dort
   const sOf=q=>dot(sub(q,I.a),I.u);let s0=1e9,s1=-1e9,f0=1e9,f1=-1e9;for(const x of mine)for(const q of x.P[0]){const v=sOf(q);s0=Math.min(s0,v);s1=Math.max(s1,v)}
   for(const x of L)for(const q of x.p){const v=sOf(q);f0=Math.min(f0,v);f1=Math.max(f1,v)}
   const lim=[s0>f0+.01?s0:-1e3,s1<f1-.01?s1:1e3];
   const bl=(x,dS,dd,sA,sB)=>{const k=(dd-x.d0)/((x.d1-x.d0)||1),sa=x.a0+(x.a1-x.a0)*k,sb=x.b0+(x.b1-x.b0)*k;for(const Q of cut([C.pt(I,sA,dS),C.pt(I,sB,dS),C.pt(I,sb,dd),C.pt(I,sa,dd)],lim))pieces.push({m:'blech',P:Q})};
   bl(L[0],L[0].d0,L[0].d0+BLECH,L[0].a0,L[0].b0);bl(L[n-1],L[n-1].d1,L[n-1].d1-BLECH,L[n-1].a1,L[n-1].b1)}
  // offene Seite einer Loggia darunter: dort steht keine Wand im Geschoss darunter → Brüstung als Fortsetzung der Fassadenwand in
  // derselben Flucht und mit ihren Schichten, bis an die Wände rechts und links (Christian 23.12.2026: «über der Loggia hat es keine Brüstung»)
  // Loggia/Balkon (Christian 23.12.2026: «die Brüstung kann schon nach aussen geschoben werden, dann wird es irgendwann zu einem Balkon …
  // seitlich muss der Anschluss auch zu sein»): je Raumkante die Stücke ohne Wand im Geschoss des Raums
  //  – Raum im Geschoss darunter (Decke über der Loggia): Fortsetzung der Fassadenwand in ihrer Flucht und mit ihren Schichten, sonst Beton 20 cm
  //  – Raum in diesem Geschoss, über die Fassade hinaus geschoben: dort Beton 20 cm am Rand, vorne und seitlich, geschlossen an die Wände;
  //    die alte Brüstung in der Fassadenflucht fällt weg, der Boden läuft durch
  let RAUS=[],DECK=[];
  if(A&&A.LOG&&(A.LOG[t.li]||A.LOG[t.li+1])){const near=(q,w)=>{const J=C.infC.get(w.id);if(!J)return 9;const al=Math.max(0,Math.min(J.L,dot(sub(q,J.a),J.u)));return Math.hypot(...sub(q,C.pt(J,al,0)))-J.T/2};
   const unten=q=>{const k=A.at(q);return k>=0&&!!A.IN[t.li][k]},DB=.2,raus=RAUS;
   const streifen=(a,u,nI,s0,s1)=>{const Q=[add(a,mul(u,s0)),add(a,mul(u,s1)),add(add(a,mul(u,s1)),mul(nI,DB)),add(add(a,mul(u,s0)),mul(nI,DB))];const D=U.length?RB.difference([[ring(Q)]],...U):[[ring(Q)]];
    for(const G of D)if(Math.abs(pArea(G[0]))>=2e-4)pieces.push({m:'beton',P:G,_rand:1})};
   for(const r of C.M.rooms){const eig=r.lv===t.hi.id;if(!(r.lv===t.lo.id&&A.LOG[t.li]||eig&&A.LOG[t.li+1])||!AUSSENR.test(r.name||'')||!r.poly||r.poly.length<3)continue;let P=r.poly;
    // Decke über der Loggia: nur der gedeckte Teil über dem Geschoss darunter; der Balkon davor hat kein Dach (Attika-Brüstung blieb sonst am Balkonrand)
    if(!eig){const lo2=(C.M.levels[t.li-1]||{}).id,Hf=lo2?footprint(lo2):[];if(Hf.length){try{const X=RB.intersection([ring(P)],...Hf.map(h=>[h[0]]));let best=null,ba=0;for(const Q of X){const ar=Math.abs(pArea(Q[0]));if(ar>ba){ba=ar;best=Q[0]}}
     if(best&&ba>.5)P=best.slice(0,-1)}catch(e){}}}
    const cn=P.reduce((s2,q)=>add(s2,mul(q,1/P.length)),[0,0]);
    let vor=false;
    for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L0=Math.hypot(...sub(b,a));if(L0<.1)continue;const u=[(b[0]-a[0])/L0,(b[1]-a[1])/L0];let nI=[-u[1],u[0]];if(dot(sub(cn,a),nI)<0)nI=mul(nI,-1);
     // freie Stücke der Kante (keine Wand im Geschoss des Raums); beim eigenen Raum nur, wo unten kein Geschoss ist
     const N=Math.max(2,Math.ceil(L0/.05)),fr=[];for(let k=0;k<N;k++){const q=add(a,mul(u,(k+.5)*L0/N));let f=!C.M.walls.some(w=>w.lv===r.lv&&!w.ab&&near(q,w)<.05);if(f&&eig)f=!unten(add(q,mul(nI,.12)));fr.push(f)}
     const iv=[];for(let k=0;k<N;k++)if(fr[k]){const s0=k*L0/N;if(iv.length&&Math.abs(iv[iv.length-1][1]-s0)<1e-9)iv[iv.length-1][1]=(k+1)*L0/N;else iv.push([s0,(k+1)*L0/N])}
     for(let [s0,s1] of iv){if(s1-s0<.08)continue;
      if(eig){vor=true;if(s0>.01)s0=Math.max(0,s0-.04);if(s1<L0-.01)s1=Math.min(L0,s1+.04)}/* an der Fassade 4 cm übergreifen: keine Fuge zur Wand darunter */
      const m=add(a,mul(u,(s0+s1)/2));let J=null,Jw=null,bd=1e9;
      for(const lv of (eig?[r.lv]:[t.lo.id,(C.M.levels[t.li-1]||{}).id]).filter(Boolean)){for(const w of C.M.walls){if(w.lv!==lv||w.ab||w.arc||!isAWall(w))continue;const I=C.infC.get(w.id);if(!I||Math.abs(dot(I.u,u))<.999)continue;const dd=Math.abs(dot(sub(m,I.a),I.n));if(dd<I.T/2+.3&&dd<bd){bd=dd;J=I;Jw=w}}if(J)break}
      if(!J){streifen(a,u,nI,s0-(s0<.01?.04:.02),s1+(s1>L0-.01?.04:.02));continue}/* an Ecken 4 cm übergreifen: geschlossen an die Wand daneben */
      const pa=add(a,mul(u,s0)),pb=add(a,mul(u,s1));let t0=Math.min(dot(sub(pa,J.a),J.u),dot(sub(pb,J.a),J.u)),t1=Math.max(dot(sub(pa,J.a),J.u),dot(sub(pb,J.a),J.u));
      // bis an die Wände an den Enden (deren äusserste Schicht)
      if(!eig)for(const w of C.M.walls){if(w.lv!==t.lo.id||w.ab||w===Jw)continue;const K=C.infC.get(w.id);if(!K||Math.abs(dot(K.u,J.u))>.1)continue;const lp=layerPolys(w).L;if(!lp.length)continue;
       const pr=lp.flatMap(x=>x.p.map(q=>dot(sub(q,J.a),J.u)));const mn=Math.min(...pr),mx=Math.max(...pr);if(Math.abs(mn-t0)<.6||Math.abs(mx-t0)<.6)t0=Math.min(t0,mn);if(Math.abs(mx-t1)<.6||Math.abs(mn-t1)<.6)t1=Math.max(t1,mx)}
      // Wandstück in derselben Flucht (kurze Wand neben der offenen Seite): genau bis an sein Ende, keine Fuge (Christian 26.12.2026 «Die Brüstung hört einfach auf»)
      if(!eig)for(const w of C.M.walls){if(w.lv!==t.lo.id||w.ab||w.arc||!isAWall(w))continue;const K=C.infC.get(w.id);if(!K||Math.abs(dot(K.u,J.u))<.999||Math.abs(dot(sub(K.a,J.a),J.n))>.05)continue;
       for(const q of [K.a,C.pt(K,K.L,0)]){const v=dot(sub(q,J.a),J.u);if(Math.abs(v-t0)<.3)t0=v;if(Math.abs(v-t1)<.3)t1=v}}
      // Balkon (eig): bis an das Ende der Wand in derselben Flucht, gerade und mit allen Schichten (911, Christian 25.12.2026 «Brüstung wieder
      // nicht gut»: Rest der Hausecke darunter stand mit Gehrung schräg vor, daneben ein schmaler Streifen)
      if(eig){const lp=layerPolys(Jw).L;if(lp.length){const pr=lp.flatMap(x=>x.p.map(q=>dot(sub(q,J.a),J.u)));const mn=Math.min(...pr),mx=Math.max(...pr);
       if(t0>mx-.01&&t0-mx<.5)t0=mx;if(t1<mn+.01&&mn-t1<.5)t1=mn}
       const d0=Math.min(...J.d),d1=Math.max(...J.d);DECK.push([ring([C.pt(J,t0,d0),C.pt(J,t1,d0),C.pt(J,t1,d1),C.pt(J,t0,d1)])])}
      if(!eig){const n=J.d.length-1,z=Math.sign(J.d[0]-J.d[n])||1;for(const [x,y] of [[J.d[0],J.d[0]+z*Math.abs(BLECH)],[J.d[n],J.d[n]-z*Math.abs(BLECH)]]){const Q=[C.pt(J,t0,x),C.pt(J,t1,x),C.pt(J,t1,y),C.pt(J,t0,y)];/* Blechabdeckung wie auf der Wand daneben */
       for(const G of (U.length?RB.difference([[ring(Q)]],...U):[[ring(Q)]]))if(Math.abs(pArea(G[0]))>=2e-4)pieces.push({m:'blech',P:G})}}
      const ly=J.ly||(C.WT[Jw.type]||{}).layers||[];for(let k=0;k<ly.length;k++){const d0=J.d[k],d1=J.d[k+1];if(!(Math.abs(d1-d0)>1e-4))continue;
       const Q=[C.pt(J,t0,d0),C.pt(J,t1,d0),C.pt(J,t1,d1),C.pt(J,t0,d1)];const D=U.length?RB.difference([[ring(Q)]],...U):[[ring(Q)]];
       for(const G of D){if(Math.abs(pArea(G[0]))<2e-4)continue;pieces.push({m:C.bruMat?C.bruMat(t,ly[k][0],k===J.core):ly[k][0]/* gleiches Material wie im Schnitt (huelle C.bruMat) */,P:G,_rand:eig?1:0})}}}}
    if(vor)raus.push([ring(P)])}
   // über die Fassade geschobene Loggia: in ihrer Fläche steht keine Brüstung mehr (ausser dem neuen Rand)
   // Reste der Wände darunter, die im neuen Balkonrand liegen (Hausecke mit Gehrung): weg, der Rand deckt sie
   if(DECK.length)for(let i=pieces.length-1;i>=0;i--){const x=pieces[i];if(x._rand||x.m==='blech')continue;const D=RB.difference([x.P],...DECK);pieces.splice(i,1,...D.filter(G=>{const R=ring(G[0]),ar=Math.abs(pArea(R));return ar>=2e-4&&2*ar/pPer(R)>=.012}).map(G=>({m:x.m,P:G})))}
   if(raus.length){for(let i=pieces.length-1;i>=0;i--){const x=pieces[i];if(x._rand)continue;
     // Blechabdeckung der Wand darunter, die am Balkon endet: liegt sonst als loses Stück quer an der Ecke (911, Christian 24.12.2026)
     if(x.m==='blech'&&x.P[0].some(q=>raus.some(R=>dRing(q,R[0])<.4))){pieces.splice(i,1);continue}
     const D=RB.difference([x.P],...raus);pieces.splice(i,1,...D.filter(G=>{const R=ring(G[0]),ar=Math.abs(pArea(R));return ar>=2e-4&&(x.m==='blech'||2*ar/pPer(R)>=.012)/* Splitter längs der Wand */}).map(G=>({m:x.m,P:G})))}}}
  if(pieces.length){const um=Q=>Q.length?RB.union(...Q.map(x=>x.P)).map(P=>P.filter((R,i)=>!i||Math.abs(pArea(R))>1e-3).map(clean).map(jogs)):[],O=um(pieces);
   res={pieces,outline:O,raus:RAUS,koerper:um(pieces.filter(x=>x.m!=='blech'))/* ohne den Überstand der Blechabdeckung: Schnitt, Fassade und 3D legen das Blech selbst darüber */,U}}}catch(e){console.warn('tuer5 Brüstung',e);res=null}
 t._t5bru=res;return res}
const PSs=R=>R.map(q=>C.W2S(q).map(v=>v.toFixed(1)).join(',')).join(' ');
// Darstellung im Grundriss (Christian 25.12.2026): Vorgabe Aufsicht – Oberkante als Ansichtslinie, Aufbau darunter gestrichelt; umstellbar auf «geschnitten wie eine Wand».
// Anklickbar (data-id der Terrasse, data-terrbru): wählt die Brüstung für sich an (mod/huelle C.selTeil).
function bruPlan(t,col,id){if(!t||!t.s||t.s.rand!=='bruestung')return null;const g=bruGeo(t);if(!g)return null;const isS=col!=='#111',auf=t.s.bruAns!=='schnitt';
 const Dp=P=>P.map(R=>'M'+PSs(R.slice(0,-1)).replace(/ /g,'L')+'Z').join('');
 let o=`<g data-t5bru="1"${id?` data-id="${id}" data-terrbru="1"`:''} pointer-events="${id?'visiblePainted':'none'}">`;
 if(auf){for(const P of g.outline)o+=`<path d="${Dp(P)}" fill="#fff" fill-rule="evenodd" stroke="none"/>`;
  const dash=`${C.T(1.2).toFixed(1)} ${C.T(.8).toFixed(1)}`;
  // je Material zusammengefasst: an den Ecken keine Kreuze aus den Gehrungsfugen der einzelnen Wände
  if(!g._auf){const by={};for(const x of g.pieces)if(x.m!=='blech'&&!/putz/.test(x.m))(by[x.m]=by[x.m]||[]).push(x.P);g._auf=[];
   // die grösste Fläche (tragend) nicht: ihre Grenzen zeichnen die Nachbarn, sonst liegen zwei Strichlinien versetzt übereinander und wirken durchgezogen
   const sA=P=>Math.abs(P.reduce((a,R,i)=>a+(i?-1:1)*Math.abs(pArea(R)),0)),ms=Object.keys(by).map(m=>[m,by[m].reduce((a,P)=>a+sA(P),0)]).sort((x,y)=>y[1]-x[1]);
   for(const [m] of ms.slice(1)){let U=by[m];if(PC&&U.length>1){try{U=RB.union(...U)}catch(_){}}g._auf.push(...U)}}
  for(const P of g._auf)o+=`<path d="${Dp(P)}" fill="none" stroke="${col}" stroke-width="${C.lw(.1)}" stroke-dasharray="${dash}" stroke-opacity=".7"/>`;
  for(const P of g.outline)o+=`<path d="${Dp(P)}" fill="none" stroke="${col}" stroke-width="${C.lw(.25)}" stroke-linejoin="miter" data-t5bru="umriss"/>`;
  return o+'</g>'}
 for(const x of g.pieces){const f=x.m==='blech'?'#fff':C.fillOf(x.m),d=x.P.map(R=>'M'+PSs(R.slice(0,-1)).replace(/ /g,'L')+'Z').join('');
  o+=`<path d="${d}" fill="${f}" fill-rule="evenodd" stroke="${x.m==='blech'?col:'none'}" stroke-width="${C.lw(.13)}"/>`}
 // Schichtgrenzen dünn, Umriss kräftig (geschnitten wie eine Wand)
 for(const x of g.pieces)if(x.m!=='blech'){const d=x.P.map(R=>'M'+PSs(R.slice(0,-1)).replace(/ /g,'L')+'Z').join('');o+=`<path d="${d}" fill="none" stroke="${isS?col:'#111'}" stroke-width="${C.lw(.1)}" stroke-opacity=".6"/>`}
 for(const P of g.outline){const d=P.map(R=>'M'+PSs(R.slice(0,-1)).replace(/ /g,'L')+'Z').join('');o+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="${C.lw(.35)}" stroke-linejoin="miter" data-t5bru="umriss"/>`}
 return o+'</g>'}

C.tuer5={get busy(){return BUSY},isDreh,lim5,effAng,geo,patch,bruGeo,bruPlan,get PC(){return PC}};
