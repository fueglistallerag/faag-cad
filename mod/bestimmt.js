// mod:bestimmt – Reicht die Vermassung? (Christian 24.12.2026: «wie der Baumeister die Wände stellt und auch wir die Pläne zeichnen,
// wenn mit der Vermassung alles gezeichnet werden und gebaut werden kann, dann haben wir genug Vermassung»)
//  Unbekannt sind: Winkel je Richtung (rechte Winkel gelten ohne Angabe), beide Seiten jeder Wand, freie Wandenden, beide Leibungen jeder Öffnung.
//  Jedes Mass im Plan (innen, aussen, von Hand, Winkel) ist eine Gleichung. Was daraus nicht folgt, fehlt dem Baumeister.
//  Nur Lage im Grundriss: Stützen, Treppen und Bogenwände prüft es nicht.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const Q=Math.PI/2,NULL=1e-7;
// W Wände des Geschosses, inf(w) Wandgeometrie, ops(w) Öffnungen, pt(I,t,d) Weltpunkt, winkel = ab dieser Abweichung (rad) gilt eine Richtung als eigene
export function system(W,{inf,ops,pt,winkel}){
 W=W.filter(w=>!w.bg);const V=[],nr=new Map(),neu=(k,x)=>{let i=nr.get(k);if(i===undefined){i=V.length;V.push(x);nr.set(k,i)}return i};
 const L=W.map(w=>({w,I:inf(w)}));let M=[0,0];for(const {I} of L)M=[M[0]+(I.a[0]+I.b[0])/2/L.length,M[1]+(I.a[1]+I.b[1])/2/L.length];
 const FAM=[],famOf=u=>{const a=Math.atan2(u[1],u[0]);let f=FAM.find(f=>{const d=(((a-f.a)%Q)+Q)%Q;return Math.min(d,Q-d)<winkel});if(!f){f={a,i:neu('f'+FAM.length,{art:'winkel',v:0})};FAM.push(f)}return f};
 for(const x of [...L].sort((a,b)=>b.I.L-a.I.L))x.f=famOf(x.I.u);
 // Seiten: Wände in derselben Flucht mit derselben Seite teilen sich eine Unbekannte
 const S=[];const seite=(x,d)=>{const {I}=x,o=[I.a[0]+I.n[0]*d,I.a[1]+I.n[1]*d];let s=S.find(s=>Math.abs(cr(s.u,I.u))<.002&&Math.abs(dot(sub(o,s.o),s.n))<.003&&s.W.some(y=>{const t=[I.a,I.b].map(q=>dot(sub(q,y.I.a),y.I.u));return Math.min(...t)<y.I.L+.66&&Math.max(...t)>-.66}));
  if(s){s.W.push(x);return s}s={u:I.u,n:I.n,o,W:[x],f:x.f,th:Math.atan2(I.u[1],I.u[0])};s.i=neu('s'+S.length,{art:'seite',w:x.w.id,v:dot(sub(o,M),I.n)});S.push(s);return s};
 for(const x of L){const n=x.I.d.length-1;x.s=[seite(x,x.I.d[0]),seite(x,x.I.d[n])]}
 const linie=(x,d)=>{const n=x.I.d.length-1,k=Math.abs(d-x.I.d[0])<Math.abs(d-x.I.d[n])?0:1,s=x.s[k];return{s,v:s.i,k:dot(sub([x.I.a[0]+x.I.n[0]*d,x.I.a[1]+x.I.n[1]*d],s.o),s.n)}};// innere Schichtgrenze: fester Abstand zur Wandseite
 // Lage eines Masspunkts: Leibung, Ecke zweier Wandseiten, freies Wandende oder nur eine Wandseite
 function lies(p,u){let best=null;for(const x of L){const v=sub(p,x.I.a),s=dot(v,x.I.u),d=dot(v,x.I.n);if(Math.abs(d)>x.I.T/2+.004||Math.abs(cr(u,x.I.u))>.1)continue;for(const o of ops(x.w))for(const q of [-1,1])if(Math.abs(s-o.t-q*o.w/2)<.004)return laengs(x,'o:'+o.id+':'+q,{art:'oeffnung',o:o.id,w:x.w.id},s)}
  const T=[];for(const x of L){const {I}=x,v=sub(p,I.a),s=dot(v,I.u),d=dot(v,I.n),ueber=Math.max(-s,s-I.L,0);if(ueber>.7)continue;for(const k of I.d)if(Math.abs(d-k)<.003){T.push({x,l:linie(x,k),ueber,quer:Math.abs(dot(I.u,u))});break}}
  T.sort((a,b)=>(a.ueber>.02)-(b.ueber>.02)||a.ueber-b.ueber);
  for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)if(Math.abs(cr(T[i].x.I.u,T[j].x.I.u))>.05){const c=T[i].ueber+T[j].ueber;if(!best||c<best.c-.01)best={c,a:T[i].l,b:T[j].l}}
  if(best)return{ecke:[best.a,best.b]};
  for(const x of L){const {I}=x,v=sub(p,I.a),s=dot(v,I.u),d=dot(v,I.n);if(Math.abs(d)>I.T/2+.004)continue;for(const e of [0,1])if(Math.abs(s-(e?I.L:0))<.02&&frei(x,e))return laengs(x,'e:'+x.w.id+':'+e,{art:'ende',w:x.w.id},s)}
  const g=T.find(t=>t.quer<.02);return g?{ecke:[g.l]}:null}
 const laengs=(x,k,o,s)=>{const q=[x.I.a[0]+x.I.u[0]*s,x.I.a[1]+x.I.u[1]*s];return{l:linie(x,x.I.d[0]),v:neu(k,{...o,v:dot(sub(q,M),x.I.u)})}};
 const frei=(x,e)=>{const p=pt(x.I,e?x.I.L:0,0);return !L.some(y=>{if(y===x)return false;const v=sub(p,y.I.a),s=dot(v,y.I.u);return Math.abs(dot(v,y.I.n))<y.I.T/2+.03&&s>-.35&&s<y.I.L+.35})};
 const soll=new Set();for(const x of L){soll.add(x.f.i);x.s.forEach(s=>soll.add(s.i));for(const o of ops(x.w))for(const q of [-1,1])soll.add(laengs(x,'o:'+o.id+':'+q,{art:'oeffnung',o:o.id,w:x.w.id},o.t+q*o.w/2).v);for(const e of [0,1])if(frei(x,e))soll.add(laengs(x,'e:'+x.w.id+':'+e,{art:'ende',w:x.w.id},e?x.I.L:0).v)}
 // Ort eines Punkts entlang der Richtung (Winkel th der Masslinie) als Funktion der Unbekannten
 const wo=(P,g,th)=>{const u=[Math.cos(th),Math.sin(th)];if(P.v!==undefined){const a=P.l.s.th+g(P.l.s.f.i),d=g(P.l.v)+P.l.k,s=g(P.v);return s*Math.cos(a-th)+d*dot([-Math.sin(a),Math.cos(a)],u)}
  const G=P.ecke.map(l=>{const a=l.s.th+g(l.s.f.i);return{n:[-Math.sin(a),Math.cos(a)],d:g(l.v)+l.k}});if(G.length===1)return G[0].d*Math.sign(dot(G[0].n,u));
  const D=cr(G[0].n,G[1].n),q=[(G[0].d*G[1].n[1]-G[1].d*G[0].n[1])/D,(G[0].n[0]*G[1].d-G[1].n[0]*G[0].d)/D];return dot(q,u)};
 const vars=P=>P.v!==undefined?[P.v,P.l.v,P.l.s.f.i]:P.ecke.flatMap(l=>[l.v,l.s.f.i]);
 // eine Masskette (Punkte am Bau, Richtung) als Gleichungen
 function kette(pts,u){const f=famOf(u),th=Math.atan2(u[1],u[0]),A=pts.map(p=>lies(p,u)).filter(Boolean),R=[];
  for(let i=1;i<A.length;i++){const a=A[i-1],b=A[i],r=new Map();for(const j of new Set([...vars(a),...vars(b),f.i])){const h=1e-5,w=z=>{const g=k=>V[k].v+(k===j?z:0);return wo(b,g,th+g(f.i))-wo(a,g,th+g(f.i))},d=(w(h)-w(-h))/(2*h);if(Math.abs(d)>NULL)r.set(j,d)}if(r.size)R.push(r)}
  return R}
 const winkelMass=(u1,u2)=>{const a=famOf(u1),b=famOf(u2);return a===b?[]:[new Map([[a.i,1],[b.i,-1]])]};
 // fest gewählt: Richtung 0 und zwei Seiten (Lage auf der Parzelle)
 const g0=L.length?[...L].sort((a,b)=>b.I.L-a.I.L)[0]:null,g1=g0&&L.filter(x=>Math.abs(cr(x.I.u,g0.I.u))>.2).sort((a,b)=>b.I.L-a.I.L)[0];
 const fest=g0?[new Map([[g0.f.i,1]]),new Map([[g0.s[0].i,1]]),...(g1?[new Map([[g1.s[0].i,1]])]:[])]:[];
 return{V,soll,kette,winkelMass,fest,lies,famOf}}
// Gleichungen laufend auflösen (reduzierte Stufenform)
export class Loeser{constructor(z){this.R=z?new Map([...z.R].map(([k,r])=>[k,new Map(r)])):new Map()}
 dazu(r){const v=new Map(r);for(const [j,x] of r){const R=this.R.get(j);if(!R)continue;for(const [k,y] of R){const n=(v.get(k)||0)-x*y;Math.abs(n)<NULL?v.delete(k):v.set(k,n)}}
  let p=-1,m=1e-4;for(const [k,y] of v)if(Math.abs(y)>m){m=Math.abs(y);p=k}if(p<0)return false;const t=v.get(p);for(const k of v.keys())v.set(k,v.get(k)/t);v.set(p,1);
  for(const R of this.R.values()){const x=R.get(p);if(!x)continue;for(const [k,y] of v){const n=(R.get(k)||0)-x*y;Math.abs(n)<NULL?R.delete(k):R.set(k,n)}}
  this.R.set(p,v);return true}
 kennt(j){const r=this.R.get(j);return !!r&&[...r].every(([k,y])=>k===j||Math.abs(y)<1e-4)}}
