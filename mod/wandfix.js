// mod:wandfix – Was an einer Wand steht, bleibt beim Breiter-/Tieferwerden dort und wächst in den Raum (Christian 22.12.2026:
// «Ich habe die Treppe verbreitert … hat die Treppe einfach in die Wand geschoben … Die Treppe ist fix an dieser Wand, schiebt es in den Raum hinein»).
// · Gilt für Treppen (Breite), Apparate/Möbel (Symbole) und Bibliotheksteile – egal, wo das Mass eingetippt wurde.
// · Der Abstand zur Wand (Treppe: Wandfuge, Vorgabe 2 cm) bleibt genau gleich. Stösst die andere Seite dabei an eine Wand, rückt das
//   Element, soweit Platz ist. Reicht der Platz nicht, bleibt das alte Mass und eine Meldung nennt das grösste mögliche.
// · Merkt sich je Element Umriss und Mass nach jedem Zeichnen; verglichen wird vor dem Speichern (vorCommit).
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const FUGE=.02,EPS=1e-4;
H.vorCommit=H.vorCommit||[];
/* ---------- Arten: Lage, Masse, Umriss ---------- */
// Treppe mit Ecke: Der zweite Lauf darf durch eine Wandöffnung oder am Wandende vorbei. l1 = erster Lauf allein, gilt für Wände, die der ganze
// Umriss kreuzt (Christian 26.12.2026: 116 cm sprang auf 120 zurück, weil der Austritt als «kein Platz» galt)
function umTr(s){const G=C.STX.shape(s),O=G.outline,L=G.P&&G.P.length>1?G.P[0].len:0;if(L>.05){const a=G.at(1e-4),b=G.at(L-1e-4);O.l1=[a.l,a.r,b.r,b.l].map(q=>[...q])}return O}
const ART={
 stair:{pos:'a',m:['w'],ri:s=>JSON.stringify([s.dir,s.fx||0,s.g||0]),um:umTr,fu:s=>s.fuge??FUGE,n:'Treppe'},
 symb:{pos:'p',m:['w','d'],ri:s=>JSON.stringify([s.s,s.rot||0,!!s.mir]),um:s=>Z.geoS(s).box,fu:()=>0,n:'Element'},
 bib:{pos:'p',m:['w','d'],ri:s=>JSON.stringify([s.rot||0]),um:s=>{if(!(+s.w>0&&+s.d>0)||!s.p)return null;const a=(s.rot||0)*Math.PI/180,u=[Math.cos(a),Math.sin(a)],n=[-u[1],u[0]];
  return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>add(s.p,add(mul(u,x*s.w/2),mul(n,y*s.d/2))))},fu:()=>0,n:'Element'}};
const alle=()=>{const M=C.M;return[...(M.stairs||[]).map(e=>['stair',e]),...(M.symb||[]).filter(e=>e&&e.p&&!e.ut&&!e.sch/* mod:liftschacht hat eigene Wände */&&Z.SYM[e.s]&&!Z.SYM[e.s].el).map(e=>['symb',e]),...(M.bib||[]).filter(e=>e&&e.p).map(e=>['bib',e])]};
const masse=(A,e)=>A.m.map(k=>e[k]??null);
let ALT=new Map();
function merken(){const N=new Map();try{for(const [k,e] of alle()){const A=ART[k],O=A.um(e);if(O&&O.length)N.set(e.id,{m:masse(A,e),pos:[...e[A.pos]],ri:A.ri(e),lv:e.lv,O:Object.assign(O.map(q=>[...q]),{l1:O.l1})})}}catch(x){console.warn('wandfix',x)}ALT=N}
H.start.push(merken);H.refresh.push(merken);

/* ---------- Abstand eines Umrisses zu den Wandflächen ---------- */
const mitte=O=>{const xs=O.map(q=>q[0]),ys=O.map(q=>q[1]);return[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]};
// c: Mitte des alten Umrisses – die Seite der Wand, auf der das Element steht, wechselt beim Wachsen nicht
function abst(O,lv,c){const pts=[],out=[];for(let i=0;i<O.length;i++){const a=O[i],b=O[(i+1)%O.length];for(let k=0;k<10;k++)pts.push(add(a,mul(sub(b,a),k/10)))}
 for(const w of C.M.walls){if(w.lv!==lv||w.arc)continue;const I=C.infC.get(w.id)||C.info(w);if(!I||I.L<.05)continue;
  const d1=Math.max(...I.d),d0=Math.min(...I.d),h=dot(sub(c,I.a),I.n),sg=h>=(d0+d1)/2?1:-1,f=sg>0?d1:-d0;let g=null;
  for(const p of pts){const r=sub(p,I.a),t=dot(r,I.u);if(t<-.005||t>I.L+.005)continue;const x=dot(r,I.n)*sg-f;if(g===null||x<g)g=x}
  if(g!==null&&g<-.1&&O.l1){const q=abst1(O.l1,w,I,d0,d1);if(q)out.push(q);continue}
  if(g!==null)out.push({w,n:mul(I.n,sg),g})}
 return out}
function abst1(O,w,I,d0,d1){const h=dot(sub(mitte(O),I.a),I.n),sg=h>=(d0+d1)/2?1:-1,f=sg>0?d1:-d0;let g=null;
 for(let i=0;i<4;i++)for(let k=0;k<10;k++){const r=sub(add(O[i],mul(sub(O[(i+1)%4],O[i]),k/10)),I.a),t=dot(r,I.u);if(t<-.005||t>I.L+.005)continue;const x=dot(r,I.n)*sg-f;if(g===null||x<g)g=x}
 return g===null?null:{w,n:mul(I.n,sg),g}}
const schieb=(L)=>{if(!L.length)return[0,0];if(L.length===1)return mul(L[0].n,L[0].r);const [A,B]=L,det=cr(A.n,B.n);return[(A.r*B.n[1]-B.r*A.n[1])/det,(A.n[0]*B.r-B.n[0]*A.r)/det]};
// Lage zu neuen Massen: {pos} oder {wand:[..]} (kein Platz)
function setze(A,e,alt){const c=mitte(alt.O),fu=A.fu(e),G0=new Map(abst(alt.O,e.lv,c).map(x=>[x.w.id,x])),soll=new Map();
 // Kontakt vorher: Abstand halten. Stand das Element schon in der Wand (Treppe), auf die Fuge herausholen.
 for(const [id,x] of G0)if(x.g<fu+.04&&x.g>-.4)soll.set(id,{n:x.n,z:A===ART.stair&&x.g<-.005?fu:x.g});
 const p0=[...e[A.pos]];
 for(let k=0;k<6;k++){e[A.pos]=[...p0];const G=abst(A.um(e),e.lv,c);
  // je Richtung die Wand, die am meisten verlangt; genau gehalten wird nur, was vorher anstand
  const L=[];for(const x of G){const s=soll.get(x.w.id);if(!s)continue;L.push({n:x.n,r:s.z-x.g,w:x.w,neu:s.neu})}
  L.sort((a,b)=>(a.neu?1:0)-(b.neu?1:0)||Math.abs(b.r)-Math.abs(a.r));const pick=[];for(const x of L){if(pick.length<2&&!pick.some(q=>Math.abs(cr(q.n,x.n))<.05))pick.push(x)}
  e[A.pos]=add(p0,schieb(pick)).map(v=>Math.round(v*1e9)/1e9);
  const V=abst(A.um(e),e.lv,c).filter(x=>{const o=G0.get(x.w.id),z=soll.has(x.w.id)?soll.get(x.w.id).z:Math.min(fu,o?o.g:fu);return x.g<z-.001});
  if(!V.length)return{ok:1};
  const neu=V.filter(x=>!soll.has(x.w.id));if(!neu.length)return{wand:[...new Set([...pick.map(q=>q.w),...V.map(q=>q.w)])]};
  for(const x of neu)soll.set(x.w.id,{n:x.n,z:Math.min(fu,(G0.get(x.w.id)||{g:fu}).g),neu:1})}
 return{wand:[]}}
const nr=w=>w.nr||w.id,cm=v=>String(Math.floor(v*1000+1e-6)/10).replace('.',',');
function pruefen(){let msg='';C.joints();
 for(const [k,e] of alle()){const A=ART[k],alt=ALT.get(e.id);if(!alt||alt.lv!==e.lv||alt.ri!==A.ri(e))continue;const m=masse(A,e);
  const i=m.findIndex((v,j)=>v!==alt.m[j]);if(i<0)continue;
  if(k==='stair'&&Math.hypot(...sub(e.a,alt.pos))>EPS)continue;// Breite kam mit einer neuen Lage (zwischen zwei Wände gesetzt)
  if(!abst(alt.O,e.lv,mitte(alt.O)).length)continue;
  // Lage und Mass kamen zusammen (am Ende gezogen, neu platziert) und nichts steckt neu in einer Wand: so lassen
  if(Math.hypot(...sub(e[A.pos],alt.pos))>EPS){const V=new Map(abst(alt.O,e.lv,mitte(alt.O)).map(x=>[x.w.id,x.g])),O=A.um(e);if(!abst(O,e.lv,mitte(O)).some(x=>x.g<Math.min(0,V.get(x.w.id)??0)-.001))continue}
  const p0=[...e[A.pos]],r=setze(A,e,alt);if(r.ok)continue;
  // kein Platz: grösstes Mass suchen, altes Mass behalten
  const key=A.m[i],v1=e[key],v0=alt.m[i];let lo=v0,hi=v1;
  if(m.every((v,j)=>typeof v==='number'&&typeof alt.m[j]==='number'&&v<=alt.m[j]+1e-9)){e[A.pos]=[...p0];continue}// schmaler geht immer: Eingetipptes gilt
  if(typeof v0==='number'&&v1>v0){for(let q=0;q<14;q++){const x=(lo+hi)/2;e[key]=x;e[A.pos]=[...p0];if(setze(A,e,alt).ok)lo=x;else hi=x}}
  A.m.forEach((q,j)=>{if(alt.m[j]===null)delete e[q];else e[q]=alt.m[j]});e[A.pos]=[...alt.pos];
  msg=`Kein Platz für ${cm(v1)} cm`+(r.wand.length?` zwischen ${r.wand.slice(0,2).map(w=>'Wand '+nr(w)).join(' und ')}`:'')+(typeof lo==='number'?`: höchstens ${cm(lo)} cm.`:'.')+` ${A.n} bleibt wie vorher.`}
 if(msg)setTimeout(()=>C.say(msg),0);return msg}
H.vorCommit.unshift(()=>{try{pruefen()}catch(x){console.warn('wandfix',x)}});
C.wandfix={merken,abst,pruefen,get ALT(){return ALT}};
