// mod:waende2 – Wand verschieben ohne Nebenwirkung, Öffnungen bleiben in der Wand, 1:100 ohne überstehende Linien
// Kern: wallDragStart/wallDragMove (Öffnungen anderer Wände bleiben, Wandende gleitet entlang der Anschlusswand, Alt = alles mitziehen),
// Haken openFit (Vorlage/Breite) und ws100 (Umrisslinien im 1:100).
const C=window.CAD;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const cmS=v=>String(Math.round(v*100));
const MIN_LEIB=0.10;// Innenwand-Anschluss: mind. 10 cm neben der Fenster-/Türleibung
const wallOf=o=>C.M.walls.find(x=>x.id===o.wall);
const oName=o=>{if(o.tpl==='HS300')return 'Hebeschiebefenster';try{return C.on(o)}catch(_){return o.kind==='fenster'?'Fenster':'Tür'}};

/* ---------- Öffnung bleibt in der Wand ---------- */
// Grenzen links/rechts: Wandende (Stoss), Nachbaröffnungen (+10 cm), anstossende Wände
function bounds(o){const w=wallOf(o);if(!w)return null;C.joints();const [c0,c1]=C.clear(w);let L=c0,R=c1;
 for(const q of C.opsOf(w)){if(q===o)continue;if(q.t<o.t)L=Math.max(L,q.t+q.w/2+0.1);else R=Math.min(R,q.t-q.w/2-0.1)}
 const D=C.oDist(o);if(D){L=Math.max(L,D.left);R=Math.min(R,D.right)}
 // auch Wände, die an den Enden anstossen (Ecke/T): Öffnung beginnt erst nach deren Fläche (wie die Prüfung «Wand stösst in»)
 const I=C.infC.get(w.id);for(const x of C.M.walls){if(x===w||x.lv!==w.lv)continue;const X=C.infC.get(x.id);if(!X||Math.abs(cr(I.u,X.u))<0.5)continue;
  for(const P of [x.a,x.b]){const rel=sub(P,I.a);if(Math.abs(cr(I.u,rel))>I.T/2+0.02)continue;const al=dot(rel,I.u);if(al<-0.02||al>I.L+0.02)continue;
   if(al<=o.t)L=Math.max(L,al+X.T/2);else R=Math.min(R,al-X.T/2)}}
 return{w,c0,c1,L,R}}
function fitIn(o,quiet){const B=bounds(o);if(!B)return null;let {L,R}=B,msg=null;
 if(R-L<0.3){L=B.c0;R=B.c1}// zwischen Nachbarn kein Platz: wenigstens innerhalb der Wand
 const old=o.w;if(o.w>R-L+1e-6){o.w=Math.max(0.3,Math.floor((R-L)*100+1e-6)/100);msg=`${oName(o)}: auf ${cmS(o.w)} cm begrenzt (gewünscht ${cmS(old)} cm) – mehr Platz hat die Wand hier nicht.`}
 const t0=o.t;o.t=Math.max(L+o.w/2,Math.min(R-o.w/2,o.t));if(!msg&&Math.abs(o.t-t0)>0.005)msg=`${oName(o)}: in die Wand hineingeschoben (ragte über das Wandende hinaus).`;
 if(msg&&!quiet)setTimeout(()=>C.say(msg),0);return msg}
C.HOOKS.openFit=C.HOOKS.openFit||[];C.HOOKS.openFit.push(o=>fitIn(o));
const outside=o=>{const w=wallOf(o);if(!w)return false;const [c0,c1]=C.clear(w);return o.t-o.w/2<c0-0.005||o.t+o.w/2>c1+0.005};
// beim Laden: kaputte Öffnungen korrigieren
C.HOOKS.start.push(()=>{try{C.joints();let n=0;for(const o of C.M.open){if(outside(o)&&fitIn(o,true))n++}
 if(n)setTimeout(()=>C.say(n+(n===1?' Öffnung ragte':' Öffnungen ragten')+' über das Wandende hinaus und wurde'+(n===1?'':'n')+' in die Wand gesetzt.'),300)}catch(_){}});

/* ---------- Innenwand-Anschluss neben Fenster/Tür ---------- */
// Für jede Wand, die stumpf an eine andere stösst: Abstand ihrer Flächen zur nächsten Leibung in der anderen Wand
function nearOps(w){C.joints();const I=C.infC.get(w.id);if(!I)return[];const out=[];
 for(const k of ['a','b']){const P=w[k];
  for(const x of C.M.walls){if(x===w||x.lv!==w.lv)continue;const X=C.infC.get(x.id);if(!X)continue;const s=Math.abs(cr(I.u,X.u));if(s<0.3)continue;
   const rel=sub(P,X.a),al=dot(rel,X.u);if(Math.abs(cr(X.u,rel))>X.T/2+0.02||al<0.02||al>X.L-0.02)continue;
   const hw=I.T/2/s,w0=al-hw,w1=al+hw;
   for(const o of C.opsOf(x)){const lo=o.t-o.w/2,hi=o.t+o.w/2,gap=Math.max(lo-w1,w0-hi);if(gap<MIN_LEIB-0.001)out.push({w,x,o,gap})}}}
 return out}
const nearTxt=r=>r.gap<-0.001?`Wand trifft ${oName(r.o)} – bitte verschieben.`:`Wand nur ${cmS(Math.max(0,r.gap))} cm neben der Leibung von ${oName(r.o)} (mind. ${cmS(MIN_LEIB)} cm, sonst kein Anschlag und kein Putzabschluss).`;
C.HOOKS.checks.push(()=>{const out=[];C.joints();
 // «Wand stösst in …» und «ragt über …» prüft der Kern schon; hier nur der knappe Abstand zur Leibung
 for(const w of C.M.walls){if(w.lv!==C.M.cur)continue;for(const r of nearOps(w))if(r.gap>=-0.001)out.push(['w','Anschluss '+(w.nr||w.id)+': '+nearTxt(r),w.id])}
 return out});
// nach dem Verschieben einer Wand sofort warnen
C.HOOKS.up.push(()=>{const d=C.drag;if(d&&d.wall&&d.moved){const w=d.wall;setTimeout(()=>setTimeout(()=>{const r=nearOps(w);if(r.length)C.say('Achtung: '+r.map(nearTxt).join(' '))},0),0)}/* nach «Räume aus den Wänden erkannt», sonst geht die Warnung unter */return false});

/* ---------- 1:100: Umrisslinien ohne Überstand ---------- */
// Linien, die in einer anderen Wandfläche liegen, fallen weg; Enden laufen nur dort eckig aus, wo daneben keine Wand liegt (Aussenecke)
function inPoly(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function dSeg(p,a,b){const v=sub(b,a),l2=dot(v,v)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),v)/l2));return len(sub(p,add(a,mul(v,t))))}
const deep=(p,P,eps)=>{if(!inPoly(p,P))return false;for(let i=0,j=P.length-1;i<P.length;j=i++)if(dSeg(p,P[j],P[i])<eps)return false;return true};
function polysOf(lv){const ps=[];for(const w of C.M.walls){if(w.lv!==lv)continue;try{const RD=w.bg&&C.waende?C.waende.rund(w):null;C.wallPieces(w,(i,p)=>{const q=(RD?RD.poly(p):p).map(C.W2S);const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);ps.push({q,bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})},{lap:true})}catch(_){}}return ps}
function ws100(ws,lv){if(C.scale<100||C.viewMode!=='plan'&&C.viewMode!=='layout')return ws;
 const ps=polysOf(lv),EPS=0.35;const hits=(p,eps)=>ps.some(P=>p[0]>P.bb[0]-1&&p[0]<P.bb[2]+1&&p[1]>P.bb[1]-1&&p[1]<P.bb[3]+1&&deep(p,P.q,eps));
 return ws.replace(/<line x1="([-\d.e]+)" y1="([-\d.e]+)" x2="([-\d.e]+)" y2="([-\d.e]+)" stroke-width="([\d.]+)"([^>]*)\/>/g,(m,x1,y1,x2,y2,sw,rest)=>{
  if(rest.includes('var(--sel)'))return m;const a=[+x1,+y1],b=[+x2,+y2],v=sub(b,a),L=len(v);if(L<1e-6)return m;const u=mul(v,1/L),hw=+sw/2;
  // Schnittpunkte mit allen Wandflächen → Teilstücke, die nicht in einer Fläche liegen
  const ts=[0,1];for(const P of ps){if(Math.max(a[0],b[0])<P.bb[0]-1||Math.min(a[0],b[0])>P.bb[2]+1||Math.max(a[1],b[1])<P.bb[1]-1||Math.min(a[1],b[1])>P.bb[3]+1)continue;
   for(let i=0,j=P.q.length-1;i<P.q.length;j=i++){const c=P.q[j],e=sub(P.q[i],c),den=cr(v,e);if(Math.abs(den)<1e-9)continue;const t=cr(sub(c,a),e)/den,s=cr(sub(c,a),v)/den;if(t>1e-6&&t<1-1e-6&&s>=-1e-6&&s<=1+1e-6)ts.push(t)}}
  ts.sort((x,y)=>x-y);const keep=[];for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if((t1-t0)*L<0.05)continue;const mid=add(a,mul(v,(t0+t1)/2));if(hits(mid,EPS))continue;const l=keep[keep.length-1];if(l&&Math.abs(l[1]-t0)<1e-6)l[1]=t1;else keep.push([t0,t1])}
  return keep.map(([t0,t1])=>{let p=add(a,mul(v,t0)),q=add(a,mul(v,t1));const tp=Math.max(hw*.6,.6);
   if(rest.includes('linecap'));else if(!hits(add(p,mul(u,-tp)),.2))p=add(p,mul(u,-hw));if(rest.includes('linecap'));else if(!hits(add(q,mul(u,tp)),.2))q=add(q,mul(u,hw));
   return `<line x1="${p[0].toFixed(2)}" y1="${p[1].toFixed(2)}" x2="${q[0].toFixed(2)}" y2="${q[1].toFixed(2)}" stroke-width="${sw}"${rest.includes('linecap')?'':' stroke-linecap="butt"'}${rest}/>`}).join('')})}
C.HOOKS.ws100=C.HOOKS.ws100||[];C.HOOKS.ws100.push(ws100);
/* 1:50 und feiner: gleiche Schicht an Ecken/Stössen durchlaufend (Christian 13.12.2026: «dort sollte es keine Querlinie haben,
   wo die gleiche Backsteinwand abtrennt, sondern das sollte eine Wand durchlaufend sein»). Ein Linienstück fällt weg, wenn
   auf beiden Seiten dasselbe Material liegt (Schichtflächen aller Wände des Geschosses). */
function layersOf(lv){const ps=[];for(const w of C.M.walls){if(w.lv!==lv)continue;try{const RD=w.bg&&C.waende?C.waende.rund(w):null;C.wallPieces(w,(i,p,m)=>{const q=(RD?RD.poly(p):p).map(C.W2S);const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);ps.push({q,mat:C.wandhoehe&&C.wandhoehe.inAnsicht(w)?'bruestung':m&&m.l?m.l[0]:null,/* mod:wandhoehe */bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})},{lap:true})}catch(_){}}return ps}
function ws50(ws,lv){if(C.scale>=100||C.viewMode!=='plan'&&C.viewMode!=='layout')return ws;
 const ps=layersOf(lv);if(ps.length<2)return ws;
 const matAt=p=>{for(const P of ps)if(p[0]>P.bb[0]-.5&&p[0]<P.bb[2]+.5&&p[1]>P.bb[1]-.5&&p[1]<P.bb[3]+.5&&deep(p,P.q,.05))return P.mat||'?';return null};
 return ws.replace(/<line x1="([-\d.e]+)" y1="([-\d.e]+)" x2="([-\d.e]+)" y2="([-\d.e]+)" stroke-width="([\d.]+)"([^>]*)\/>/g,(m,x1,y1,x2,y2,sw,rest)=>{
  if(rest.includes('var(--sel)')||rest.includes('dasharray'))return m;const a=[+x1,+y1],b=[+x2,+y2],v=sub(b,a),L=len(v);if(L<1e-6)return m;
  const u=mul(v,1/L),nv=[-u[1],u[0]],off=Math.max(+sw,1)*.5+1.2;
  const ts=[0,1];for(const P of ps){if(Math.max(a[0],b[0])<P.bb[0]-1||Math.min(a[0],b[0])>P.bb[2]+1||Math.max(a[1],b[1])<P.bb[1]-1||Math.min(a[1],b[1])>P.bb[3]+1)continue;
   for(let i=0,j=P.q.length-1;i<P.q.length;j=i++){const c=P.q[j],e=sub(P.q[i],c),den=cr(v,e);if(Math.abs(den)<1e-9)continue;const t=cr(sub(c,a),e)/den,s2=cr(sub(c,a),v)/den;if(t>1e-6&&t<1-1e-6&&s2>=-1e-6&&s2<=1+1e-6)ts.push(t)}}
  ts.sort((x,y)=>x-y);let cut=false;const keep=[];
  for(let i=0;i<ts.length-1;i++){const t0=ts[i],t1=ts[i+1];if((t1-t0)*L<.01)continue;const mid=add(a,mul(v,(t0+t1)/2));
   const m1=matAt(add(mid,mul(nv,off))),m2=matAt(add(mid,mul(nv,-off)));
   if(m1&&m2&&m1===m2&&m1!=='?'){cut=true;continue}
   {const n1=matAt(add(mid,mul(nv,.25))),n2=matAt(add(mid,mul(nv,-.25)));if(n1&&n2&&n1===n2&&n1!=='?'){cut=true;continue}}// mod:spitz dünne Schicht auf Gehrung (spitze Ecke): knapp neben der Linie prüfen
   const l=keep[keep.length-1];if(l&&Math.abs(l[1]-t0)<1e-6)l[1]=t1;else keep.push([t0,t1])}
  if(!cut)return m;
  return keep.map(([t0,t1])=>{const p=add(a,mul(v,t0)),q=add(a,mul(v,t1));return `<line x1="${p[0].toFixed(2)}" y1="${p[1].toFixed(2)}" x2="${q[0].toFixed(2)}" y2="${q[1].toFixed(2)}" stroke-width="${sw}"${rest}/>`}).join('')})}
C.HOOKS.ws100.push(ws50);

/* ---------- Hilfe in der Befehlszeile ---------- */
C.HOOKS.commands.push(s=>{if(/^(wand verschieben|hilfe wand verschieben)$/.test(s))return 'Wand anklicken und quer ziehen: angeschlossene Wände werden länger oder kürzer, Fenster in anderen Wänden bleiben. An einer Ecke gleitet die Wand der anderen entlang. **Alt** beim Anfassen = alles mitziehen (auch Ecken und Fenster).'});

C.waende2={fitIn,nearOps,ws100,ws50};
