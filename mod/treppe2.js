// mod:treppe2 – Treppe nachträglich ändern, Treppenloch automatisch, Unterzug von Auflager zu Auflager (Christian 19.12.2026)
// 1. Gewählte Treppe: Griff «Drehen» (ziehen = 90°-Schritte, Shift = 15°, Klick = 90°), Rechtsklick: Drehen, Spiegeln,
//    Treppe umdrehen (alle Formen), Form wechseln, Podest ↔ gewendelt, Auge rund/eckig, Wandabstand.
//    Ziehen: Fang an der Wandoberfläche mit Fuge (Standard 2 cm); das Mass «2 cm» antippen und eintippen ändert die Fuge.
// 2. L-/U-Treppe: Griff am Podest verschiebt die Aufteilung der Läufe, Stufenzahl je Lauf antippen und eintippen.
// 3. Viertel-/halbgewendelt: Innenecke/Treppenauge eckig (mod/treppedach.js, fx.rund = Rundung auf Wunsch).
// 4. Treppenloch: entsteht aus der Treppe (so kurz wie möglich, Kopfhöhe 2.10 m überall), wächst mit. Nur wenn von Hand
//    verkleinert: Meldung in Alltagssprache, Markierung im Plan, «Treppenloch anpassen».
// 5. Unterzug (Werkzeug Bauteil › Unterzug): Wand anklicken, Gegenwand/Stütze anklicken → Unterzug dazwischen,
//    rechtwinklig zur Startwand (Shift: frei, rastet an den Winkeln anderer Wände). Enden binden ein (halbe Wandstärke,
//    rechts übersteuerbar). Freies Ende: Prüfmeldung mit Markierung und «Bis zum Auflager verlängern».
const C=window.CAD,H=C.HOOKS,STX=C.STX;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],
 rotv=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)];
const DEG=Math.PI/180,BLUE='#0a84ff',ORANGE='#e8590c',RED='#d0021b',FUGE=.02;
const esc=s=>C.esc(String(s)),f1=v=>(Math.round(v*1000)/10).toString();
const fxOf=st=>st.fx&&st.fx.form?st.fx:{form:'gerade'};
const FORMS=[['gerade','Gerade'],['L','L-Treppe mit Podest'],['U','U-Treppe mit Podest'],['v4','Viertelgewendelt'],['v2','Halbgewendelt'],['wendel','Wendeltreppe']];
const TURN=f=>f==='L'||f==='U'||f==='v4'||f==='v2';
const shape=st=>STX.shape(st);
const SP=p=>C.W2S(p).map(v=>+v.toFixed(1));
const busy=()=>(C.kontext&&(C.kontext.MODE||C.kontext.MENU))||(C.fang&&C.fang.FX)||(C.bearbeiten&&C.bearbeiten.DRAG);
const SKIP='[data-grip],[data-ed],[data-tx],[data-sec],[data-zg],[data-door],[data-kxbg],[data-hgm]';
const winfo=w=>C.infC.get(w.id)||C.info(w);
const bboxC=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]};
// Mitte des Rechtecks um die Treppe in ihrer eigenen Richtung: bleibt beim Drehen und Spiegeln am Ort, auch wenn die Treppe schräg im Plan liegt
const center=st=>{const u=nrm(st.dir),v=[-u[1],u[0]],O=shape(st).outline,m=bboxC(O.map(q=>[dot(q,u),dot(q,v)]));return add(mul(u,m[0]),mul(v,m[1]))};
// Treppe des Geschosses darunter: im Geschoss, in dem sie ankommt, ebenso wählbar (Christian 26.12.2026)
const vonUnten=st=>{const L=C.M.levels,i=L.findIndex(l=>l.id===C.M.cur);return i>0&&L[i-1].id===st.lv};
const hier=st=>!!st&&(st.lv===C.M.cur||vonUnten(st));
// Wände, an denen die Treppe beim Schieben rastet: die im Plan sichtbaren
const wandLv=st=>C.viewMode==='plan'&&!C.blatt&&vonUnten(st)?C.M.cur:st.lv;
const tolPx=px=>Math.max(.04,px/C.pv.s);

/* ================= 1. Treppe: drehen, spiegeln, umdrehen, Form ================= */
function rotate(st,deg,c){c=c||center(st);const a=deg*DEG;st.a=add(c,rotv(sub(st.a,c),a));st.dir=nrm(rotv(st.dir,a))}
const swapHl=st=>{if(st.hl)[st.hl.l,st.hl.r]=[st.hl.r,st.hl.l];if(C.gelSeiten)C.gelSeiten(st)};
// Spiegeln: axDeg = Achse durch die Mitte (0 = waagrecht, 90 = senkrecht); ohne Achse: links/rechts (am ersten Lauf).
// Die Achse liegt längs oder quer zur Treppe (die nähere): die Treppe bleibt parallel zu ihren Wänden auf der gleichen Fläche
// (Christian 26.12.2026: «soll an der gleichen Stelle sein, nicht springen»)
function achse(st,deg){const a=Math.atan2(st.dir[1],st.dir[0])/DEG;return a+Math.round((deg-a)/90)*90}
// Was beim Spiegeln ausser der Lage wechselt: Drehsinn und Handlaufseite (auch für mod/fang.js und mod/kontext.js)
function gespiegelt(st){const f=fxOf(st).form,t=TURN(f)||f==='wendel';if(t)st.fx.dr=st.fx.dr==='r'?'l':'r';swapHl(st);return t}
function mirror(st,axDeg){
 if(axDeg!=null){axDeg=achse(st,axDeg);const c=center(st),k=[Math.cos(axDeg*DEG),Math.sin(axDeg*DEG)],rp=p=>{const r=sub(p,c);return add(c,sub(mul(k,2*dot(r,k)),r))},rv=v=>sub(mul(k,2*dot(v,k)),v);
  st.a=rp(st.a);st.dir=nrm(rv(st.dir))}
 return gespiegelt(st)}
// Laufrichtung umkehren: Antritt kommt ans andere Ende, Grundfläche bleibt
function reverse(st){const f=fxOf(st).form;
 if(f==='gerade'){if(C.trTurn)C.trTurn(st);else{const G=shape(st),E=G.at(G.tot);st.a=[...E.c];st.dir=mul(E.d,-1);swapHl(st)}return}
 const G=shape(st),E=G.at(G.tot),fx=st.fx;let n1=null;
 if(f==='L'||f==='U')n1=G.n-G.n1;let l1=null;if(f==='v4'||f==='v2'){l1=G.P[2]?G.P[2].len:0;n1=Math.round(l1/G.g)}
 st.a=[...E.c];st.dir=nrm(mul(E.d,-1));fx.dr=fx.dr==='r'?'l':'r';if(n1!=null)fx.n1=n1;if(l1!=null)fx.l1=+l1.toFixed(5);else delete fx.l1;swapHl(st)}
function setForm(st,f){if(f==='gerade'){delete st.fx;return}const neu=!st.fx||!st.fx.dr,o=st.fx||{};st.fx={...o,form:f,dr:o.dr||'l'};delete st.fx.n1;delete st.fx.l1;if(neu)freieSeite(st)}
const FN=Object.fromEntries(FORMS);
// Steht die Treppe in einer Wand? Punkte der Stufen, 3 cm nach innen gerückt: w = in irgendeiner Wand, a = in einer Aussenwand
function inWaenden(st){const L=C.M.walls.filter(w=>w.lv===st.lv&&!w.arc&&!w.bg).map(w=>({I:winfo(w),a:!!(C.WT[w.type]&&(C.WT[w.type].aw||C.WT[w.type].layers.some(l=>l[0]==='daemm')))})).filter(x=>x.I&&x.I.L>.05),r={w:0,a:0};
 for(const T of shape(st).treads){const c=bboxC(T.poly),P=[c];for(const q of T.poly){const l=len(sub(c,q));P.push(l>.03?lerp(q,c,.03/l):c)}
  for(const p of P)for(const {I,a} of L){const v=sub(p,I.a),t=dot(v,I.u),d=dot(v,I.n);if(t>0&&t<I.L&&d>Math.min(...I.d)&&d<Math.max(...I.d)){r.w++;if(a)r.a++}}}
 return r}
// Christian 26.12.2026: Ein Lauf geht nie durch eine Wand, wenn die andere Seite frei ist
const besser=(neu,alt)=>alt.w>0&&neu.w===0||alt.a>0&&neu.a===0;
function freieSeite(st){if(!TURN(fxOf(st).form))return false;const o=st.fx.dr,alt=inWaenden(st);if(!alt.w)return false;st.fx.dr=o==='r'?'l':'r';if(besser(inWaenden(st),alt))return true;st.fx.dr=o;return false}

/* ---------- Fang an der Wandoberfläche ---------- */
// nahe Wandflächen: je Wand die Seite der Treppe, kleinster Abstand der Treppenkante zur Fläche
function wallGaps(st){const O=shape(st).outline,pts=[],c=bboxC(O),out=[],lw=wandLv(st);
 for(let i=0;i<O.length;i++){const a=O[i],b=O[(i+1)%O.length];for(const t of [0,.2,.4,.6,.8])pts.push(lerp(a,b,t))}
 for(const w of C.M.walls){if(w.lv!==lw||w.arc)continue;const I=winfo(w);if(!I||I.L<.05)continue;const sg=dot(sub(c,I.a),I.n)>=0?1:-1;let best=null;
  for(const p of pts){const r=sub(p,I.a),t=dot(r,I.u);if(t<-.005||t>I.L+.005)continue;const g=dot(r,I.n)*sg-I.T/2;if(g<-I.T)continue;if(!best||g<best.g)best={g,p}}
  if(best)out.push({w,I,sg,nn:mul(I.n,sg),gap:best.g,p:best.p})}
 return out}
// Treppe an die nächsten Wandflächen legen (höchstens zwei Richtungen), Abstand = Fuge
function snapWalls(st,tol){const F=st.fuge??FUGE,L=wallGaps(st).filter(x=>Math.abs(x.gap-F)<tol).sort((x,y)=>Math.abs(x.gap-F)-Math.abs(y.gap-F)),pick=[];
 for(const x of L){if(pick.some(q=>Math.abs(cr(q.nn,x.nn))<.25))continue;pick.push(x);if(pick.length>=2)break}
 let d=[0,0];if(pick.length===1)d=mul(pick[0].nn,F-pick[0].gap);
 else if(pick.length===2){const [A,B]=pick,ra=F-A.gap,rb=F-B.gap,det=cr(A.nn,B.nn);d=[(ra*B.nn[1]-rb*A.nn[1])/det,(A.nn[0]*rb-B.nn[0]*ra)/det]}
 st.a=add(st.a,d);return pick}

/* ---------- Fang an der Treppe ---------- */
// Christian 26.12.2026: «Die Treppe hat aber keinen Fangpunkt. Die Wand davor konnte ich nur ungefähr setzen.»
// Kanten der Treppen im Geschoss lv und der sichtbaren Teile der Treppen von unten: Wangen, Antritt, Austritt, Podest, Treppenloch.
// n zeigt zur Treppe hin, F = Fuge zur Wand. Eine Treppe, die gerade verschoben wird, fängt sich nicht selbst.
const drin=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function kanten(lv){const L=C.M.levels,i=L.findIndex(l=>l.id===lv),bl=i>0?L[i-1].id:null,MO=C.kontext&&C.kontext.MODE,out=[];
 for(const st of C.M.stairs){const unten=bl!=null&&st.lv===bl;if(st.lv!==lv&&!unten||DR&&DR.id===st.id||MO&&MO.ids&&MO.ids.includes(st.id))continue;
  let G;try{G=shape(st)}catch(_){continue}const F=st.fuge??FUGE,s0=unten?Math.min(G.sCut,G.tot):0;
  const zu=(a,b,art,P)=>{const l=len(sub(b,a));if(l<.005)return;const u=mul(sub(b,a),1/l),m=lerp(a,b,.5);let n=[-u[1],u[0]];if(!drin(add(m,mul(n,.01)),P))n=mul(n,-1);out.push({a,b,art,n,F,id:st.id})};
  if(!unten){const A=G.at(0);zu(A.l,A.r,'Antritt',G.outline)}
  {const A=G.at(G.tot);zu(A.l,A.r,'Austritt',G.outline)}
  for(const t of G.treads)if(t.podest&&t.s1>s0+1e-6)for(const s of [t.s0,t.s1]){const A=G.at(s);zu(A.l,A.r,'Podest',t.poly)}
  for(const [E,k] of [[G.edgeL,'l'],[G.edgeR,'r']]){const pts=[G.at(s0)[k],...E.filter(q=>q[0]>s0+1e-6&&q[0]<G.tot-1e-6).map(q=>q[1]),G.at(G.tot)[k]];
   // gerade Stücke zusammenfassen
   const Q=[pts[0]];for(let j=1;j<pts.length;j++){const p=pts[j],a=Q[Q.length-1];if(len(sub(p,a))<1e-4)continue;const b=Q[Q.length-2];if(b&&Math.abs(cr(nrm(sub(a,b)),nrm(sub(p,a))))<1e-4&&dot(sub(a,b),sub(p,a))>0)Q[Q.length-1]=p;else Q.push(p)}
   for(let j=1;j<Q.length;j++)zu(Q[j-1],Q[j],'Wange',G.outline)}
  if(unten)for(const b of STX.holes(st)){const P=b.poly||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];P.forEach((a,j)=>zu(a,P[(j+1)%P.length],'Treppenloch',P))}}
 return out}
// Fanglinien für alle Werkzeuge (mod/fang.js): Ecken und Mitten als Punkte; Wendeltreppe: keine Ecke auf der Rundung
(H.fangLines=H.fangLines||[]).push((lv,L)=>{const K=kanten(lv);
 for(const k of K){const kurz=len(sub(k.b,k.a))<.15,nm=k.art==='Treppenloch'?k.art:k.art+' Treppe',pts=[];
  for(const q of [k.a,k.b])if(!kurz||K.some(o=>o!==k&&o.id===k.id&&(len(sub(o.a,q))<1e-3||len(sub(o.b,q))<1e-3)&&Math.abs(cr(nrm(sub(o.b,o.a)),nrm(sub(k.b,k.a))))>.35))pts.push([q,'ecke',k.art==='Treppenloch'?1.5:1,'Ecke '+nm]);/* das Loch liegt nur die Fuge neben der Treppe: diese geht vor */
  if(!kurz)pts.push([lerp(k.a,k.b,.5),'mid',1.25,'Mitte '+nm]);
  L.push({a:k.a,b:k.b,k:'hilfs',lab:nm,tr:k.id,pts})}});

/* ---------- 2. Läufe aufteilen (L/U, gewendelt) ---------- */
function runInfo(st){const G=shape(st),f=G.f;if(!TURN(f))return null;const n=G.n,g=G.g;
 if(f==='L'||f==='U')return{G,f,a:G.n1,b:n-G.n1,min:2,max:n-2,set:(k,v)=>{st.fx.n1=Math.max(2,Math.min(n-2,k==='a'?v:n-v))}};
 const fx=st.fx,ri=f==='v4'?Math.max(.05,fx.au??.12):Math.max(.02,fx.au??.20)/2,A=(f==='v4'?Math.PI/2:Math.PI)*(ri+G.h),mx=Math.max(0,Math.floor(((n-1)*g-A)/g+1e-6));
 const a=Math.round(G.P[0].len/g),b=Math.round((G.P[2]?G.P[2].len:0)/g);
 return{G,f,a,b,min:0,max:mx,set:(k,v)=>{delete st.fx.l1;st.fx.n1=Math.max(0,Math.min(mx,k==='a'?v:mx-v))}}}
function podPt(st){const R=runInfo(st);if(!R)return null;const G=R.G;
 if(R.f==='L'||R.f==='U'){const T=G.treads[G.n1-1];return T?bboxC(T.poly):null}
 const o=G.P[0].len;return G.at(o+G.P[1].len/2).c}
function podFromPoint(st,p){const R=runInfo(st);if(!R)return false;const G=R.G,s=dot(sub(p,st.a),st.dir);let k;
 if(R.f==='L'||R.f==='U')k=Math.round((s-G.h)/G.g)+1;else k=Math.round((s-G.h)/G.g);
 k=Math.max(R.min,Math.min(R.max,k));if(k===(R.f==='L'||R.f==='U'?G.n1:R.a)&&st.fx.l1==null)return false;delete st.fx.l1;st.fx.n1=k;return true}

/* ================= 4. Treppenloch automatisch ================= */
const H0=STX.holes,CAND=new Map(),LOCH=new Map();
function effLoch(st){if(st.lochHand||st.lochAlt)return Math.max(1,Math.round(+st.loch||1));if(!STX.info)return 1;
 const M=C.M,R=M.roof||{},key=JSON.stringify([st.a,st.dir,st.w,st.g,st.fx||0,M.levels.map(l=>[l.id,l.z,l.h,l.db]),st.schr,st.fuge,(M.decken||[]).length?M.decken:0,[R.typ,R.neig,R.dg,R.knie,R.vor,R.dicke,R.first,R.hoch]]),hit=LOCH.get(st.id);
 if(hit&&hit.key===key){st.loch=hit.k;setA(st,hit.a);return hit.k}
 const n=C.stairCalc(st).n;let k=1,a=0;
 const gut=(c,x)=>{CAND.set(st.id,[c,x]);return STX.info(st).dh>=2.1-1e-3};
 // mod:treppebau auf 1 cm genau: das Loch beginnt, wo 2.10 m erreicht sind, nicht erst an der nächsten Stufe
 try{for(let c=n-1;c>=1;c--)if(gut(c,0)){k=c;if(c<n-1){let lo=0,hi=Math.round(C.stairCalc(st).g*100);while(hi-lo>1){const m=(lo+hi)>>1;if(gut(c+1,m/100))hi=m;else lo=m}if(hi<Math.round(C.stairCalc(st).g*100)){k=c+1;a=hi/100}}break}}finally{CAND.delete(st.id)}
 LOCH.set(st.id,{key,k,a});st.loch=k;setA(st,a);st.lochV=2;return k}
const setA=(st,a)=>{if(a)st.lochA=a;else delete st.lochA};
// Loch um lochA vor die Stufe verlängern; Belag dicker als die Fuge: Loch am Austritt entsprechend weiter
const H1=st=>{const R=H0(st),a=+st.lochA||0,B=STX.bau?STX.bau(st):null,f=Math.max(.005,st.fuge??FUGE),e=B?Math.max(0,B.t-f):0;if(!R.length||a<1e-6&&e<1e-6)return R;const G=shape(st);
 const zieh=(b,s,d,x)=>{if(!b.poly)return b;const q=G.at(s),n=[-q.d[1],q.d[0]],v=[q.d[0]*d*x,q.d[1]*d*x],mx=Math.max(...b.poly.map(p=>dot(sub(p,q.c),q.d)*d)),P=b.poly.map(p=>dot(sub(p,q.c),q.d)*d>mx-1e-6?add(p,v):p);const o=[Math.min(...P.map(p=>p[0])),Math.min(...P.map(p=>p[1])),Math.max(...P.map(p=>p[0])),Math.max(...P.map(p=>p[1]))];o.poly=P;return o};
 if(a>1e-6)R[0]=zieh(R[0],G.treads[Math.max(0,Math.min(G.treads.length-1,(+st.loch||1)-1))].s0,-1,a);if(e>1e-6)R[R.length-1]=zieh(R[R.length-1],G.tot,1,e);return R};
// Gespeicherte Zeichnungen: Loch bleibt, wie es war (Meldung mit «Beheben»), nie still grösser oder kleiner
H.modelSet.push(M=>{for(const st of(M.store&&M.store.stairs||[]).concat(M.stairs||[]))if(!st.lochV&&!st.lochHand&&+st.loch>0)st.lochAlt=1});
STX.holes=st=>{if(CAND.has(st.id)){const [loch,lochA]=CAND.get(st.id);return H1({...st,loch,lochA})}if(CAND.size)return H1(st.lochHand||st.lochAlt?st:{...st,loch:1,lochA:0});effLoch(st);return H1(st)};
const lochZuKurz=st=>{if(!st.lochHand&&!st.lochAlt||!STX.info)return null;const I=STX.info(st);return I.dh<2.1-1e-3&&!I.dach?I:null};
function lochAuto(st){delete st.lochHand;delete st.lochAlt;LOCH.delete(st.id);effLoch(st)}
// «Deckenloch ab Stufe» rechts von Hand geändert → von Hand (vor mod/treppedach.js, das danach speichert)
document.getElementById('props').addEventListener('change',e=>{const k=e.target.dataset.tx,el=C.sel&&C.findAny(C.sel);if(!el||C.kindOf(C.sel)!=='stair')return;if(k==='stloch'){el.lochHand=true;delete el.lochAlt}if((k==='stn1'||k==='stf')&&el.fx)delete el.fx.l1},true);
if(C.hgFix)C.hgFix.push([/^Treppe \S+: Über Stufe \d+ stösst man den Kopf an der Decke an/,'Treppenloch anpassen',c=>{const st=C.M.stairs.find(s=>s.id===c[2]);if(!st)return null;lochAuto(st);return 'Treppenloch passt sich wieder der Treppe an: ab Stufe '+st.loch+', Kopfhöhe 2.10 m überall.'}]);
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag;C.pruefInfo.vorschlag=c=>/Treppenloch zu kurz/.test(c[1])?'Rechtsklick auf die Treppe › «Treppenloch anpassen»: das Loch in der Decke darüber wird so lang, dass man überall 2.10 m Kopfhöhe hat.':/^Unterzug \S+: .*liegt frei/.test(c[1])?'Unterzug bis zur nächsten Wand oder Stütze verlängern (Beheben) oder dort eine Stütze setzen.':v0(c)}

/* ================= Eingabe am Mass (wie die temporären Masse des Kerns) ================= */
function openEdit(g,val,apply){const r=document.getElementById('plan').getBoundingClientRect(),b=g.getBoundingClientRect(),inp=document.getElementById('txtin');if(!inp)return;
 Object.assign(inp.style,{left:(b.left-r.left-4)+'px',top:(b.top-r.top-4)+'px',width:'80px',display:'block'});inp.value=val;inp.select();inp.focus();
 inp.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter'){const v=C.numv(inp.value);inp.style.display='none';if(!isNaN(v))apply(v)}if(ev.key==='Escape')inp.style.display='none'};inp.onblur=()=>{inp.style.display='none'}}
const lab=(c,txt,key,title,col=BLUE)=>{const wd=txt.length*7+12;return `<g data-tr2ed="${key}" style="cursor:text"><title>${esc(title)}</title><rect x="${(c[0]-wd/2).toFixed(1)}" y="${(c[1]-9).toFixed(1)}" width="${wd}" height="18" rx="5" fill="#fff" stroke="${col}" stroke-width="1.4"/><text x="${c[0].toFixed(1)}" y="${(c[1]+4.3).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="600" font-family="Arial,sans-serif" fill="${col}" pointer-events="none">${esc(txt)}</text></g>`};

/* ================= Zeiger ================= */
let DR=null,PU=null,CUR=null;
const selSt=()=>{const st=C.sel&&C.M.stairs.find(s=>s.id===C.sel);return hier(st)?st:null};
H.down.unshift((e,p)=>{
 if(e.button!==0||C.viewMode!=='plan'||C.blatt)return false;
 if(C.tool==='bauteil'&&uzOn())return uzDown(e,p);
 const g=e.target.closest&&e.target.closest('[data-tr2]');
 if(g){const st=selSt();if(!st)return false;e.preventDefault();try{C.svg.setPointerCapture(e.pointerId)}catch(_){}const k=g.dataset.tr2;
  if(k==='rot'){const c=center(st);DR={k,st,c,a0:[...st.a],d0:[...st.dir],x0:e.clientX,y0:e.clientY,moved:false,q:0};return true}
  if(k==='mir'){mirror(st,C.schirm.winkel(90));C.commit();C.say('Treppe gespiegelt.');return true}
  if(k==='seite'){mirror(st,null);C.commit();C.say(TURN(fxOf(st).form)?'Zweiter Lauf geht jetzt auf die andere Seite, der erste Lauf bleibt am Ort.':'Treppe dreht jetzt andersherum, der Antritt bleibt am Ort.');return true}
  if(k==='um'){reverse(st);C.commit();C.say('Antritt und Austritt getauscht, die Treppe bleibt am Ort.');return true}
  if(k==='pod'){DR={k,st,o:JSON.stringify(st.fx),x0:e.clientX,y0:e.clientY,moved:false};return true}
  return false}
 const ed=e.target.closest&&e.target.closest('[data-tr2ed]');
 if(ed){e.preventDefault();edClick(ed);return true}
 if(C.tool!=='sel'||e.shiftKey||busy())return false;
 if(e.target.closest&&e.target.closest(SKIP))return false;
 const id=C.hitId(e);if(!id||C.kindOf(id)!=='stair'||(C.hl.size>1&&C.hl.has(id)))return false;
 const st=C.M.stairs.find(s=>s.id===id);if(!hier(st))return false;
 if(C.sel!==id)C.select(id);try{C.svg.setPointerCapture(e.pointerId)}catch(_){}
 DR={k:'mv',st,a0:[...st.a],p0:p,x0:e.clientX,y0:e.clientY,moved:false,snap:[]};return true});
H.move.unshift((e,p)=>{CUR=p;
 if(PU){PU.shift=e.shiftKey;C.renderPlan();return false}
 if(!DR)return false;if(!DR.moved&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<4)return true;DR.moved=true;const st=DR.st;
 if(DR.k==='mv'){let d=sub(p,DR.p0);const g=C.gs();d=[Math.round(d[0]/g)*g,Math.round(d[1]/g)*g];st.a=add(DR.a0,d);DR.snap=snapWalls(st,tolPx(14));C.renderPlan();return true}
 if(DR.k==='rot'){const an=C.SYMB.drehZug(DR,DR.c,p);if(an==null)return true;const step=e.shiftKey?15:90,q=Math.round(an/step)*step;st.a=[...DR.a0];st.dir=[...DR.d0];if(q)rotate(st,q,DR.c);DR.q=q;C.renderPlan();return true}
 if(DR.k==='pod'){podFromPoint(st,p);C.renderPlan();return true}
 return true});
H.up.unshift(()=>{if(!DR)return false;const d=DR;DR=null;const st=d.st;
 if(d.k==='mv'){if(d.moved&&len(sub(st.a,d.a0))>1e-6){C.commit();C.say('Treppe verschoben'+(d.snap&&d.snap.length?' – an der Wand, Fuge '+f1(st.fuge??FUGE)+' cm (Mass antippen zum Ändern).':'.'))}else{st.a=[...d.a0];C.refresh()}return true}
 if(d.k==='rot'){if(!d.moved){rotate(st,90,d.c);d.q=90}const q=((d.q%360)+360)%360;if(!q){C.refresh();return true}snapWalls(st,.05);C.commit();C.say('Treppe um '+q+'° gedreht. Griff ziehen (Shift: 15°-Schritte) oder Rechtsklick › Spiegeln, Treppe umdrehen, Form.');return true}
 if(d.k==='pod'){if(JSON.stringify(st.fx)!==d.o){C.commit();const R=runInfo(st);C.say(R?`Läufe: ${R.a} und ${R.b} ${R.f==='L'||R.f==='U'?'Stufen':'gerade Stufen'}.`:'Läufe geändert.')}else C.refresh();return true}
 return true});
H.keys.unshift((e,k)=>{if(k!=='escape')return false;
 if(DR){const st=DR.st;if(DR.k==='mv')st.a=[...DR.a0];if(DR.k==='rot'){st.a=[...DR.a0];st.dir=[...DR.d0]}if(DR.k==='pod')st.fx=JSON.parse(DR.o);DR=null;C.refresh();return true}
 if(PU){PU=null;C.renderPlan();return true}return false});

// Antippen eines Masses/einer Stufenzahl
function edClick(g){const key=g.dataset.tr2ed,st=selSt();
 if(key.startsWith('fg:')&&st){const x=wallGaps(st).find(q=>q.w.id===key.slice(3));if(!x)return;
  openEdit(g,f1(x.gap),v=>{const m=v/100;if(m<0||m>1)return C.say('Wandabstand in cm, z.B. 2.');st.fuge=m;st.a=add(st.a,mul(x.nn,m-x.gap));C.commit();C.say('Wandabstand '+f1(m)+' cm.')});return}
 if((key==='ra'||key==='rb')&&st){const R=runInfo(st);if(!R)return;openEdit(g,String(key==='ra'?R.a:R.b),v=>{v=Math.round(v);R.set(key==='ra'?'a':'b',v);C.commit();const Q=runInfo(st);C.say(`Läufe: ${Q.a} und ${Q.b}${v!==(key==='ra'?Q.a:Q.b)?' (mehr geht nicht)':''}.`)});return}
}

/* ================= Grundriss: Griffe, Masse, Markierungen ================= */
// Schnellgriffe (Christian 26.12.2026): am Podest «andere Seite» (erster Lauf bleibt), vor dem Antritt «Antritt/Austritt tauschen».
// Das Zeichen dreht mit der Treppe: x = Laufrichtung, y = Seite, auf die der zweite Lauf wechselt
function wendeGriffe(st,G){const f=fxOf(st).form,A=SP(st.a),x=nrm(sub(C.W2S(add(st.a,st.dir)),C.W2S(st.a))),t=fxOf(st).dr==='r'?-1:1,s=mul([-st.dir[1],st.dir[0]],-t),y=nrm(sub(C.W2S(add(st.a,s)),C.W2S(st.a)));
 const g=(k,c,ti,d)=>`<g class="grip" data-tr2="${k}" style="cursor:pointer"><title>${ti}</title><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="11" fill="#fff" stroke="${BLUE}" stroke-width="2"/><path d="${d}" transform="matrix(${[...x,...y,...c].map(v=>v.toFixed(3)).join(' ')})" fill="none" stroke="${BLUE}" stroke-width="1.7" stroke-linejoin="round" pointer-events="none"/></g>`;
 const vor=add(A,mul(x,-22));let o=g('um',vor,'Antritt und Austritt tauschen (Klick), Treppe bleibt am Ort','M-6 -3H6M3 -6L6 -3L3 0M6 3H-6M-3 0L-6 3L-3 6');
 if(f==='gerade')return o;// Griff in der Verlängerung des ersten Laufs hinter der Podestmitte: beim Wechsel bleibt er am Ort, mehrmals klicken geht
 const c=TURN(f)?add(SP(add(st.a,mul(st.dir,G.P[0].len+st.w/2))),mul(x,26)):add(vor,mul(x,-26));
 return o+g('seite',c,TURN(f)?'Zweiter Lauf auf die andere Seite (Klick), erster Lauf bleibt':'Andersherum drehen (Klick), Antritt bleibt',f==='U'||f==='v2'?'M-5 -5H1Q5 -5 5 -1Q5 3 1 3H-5M-2 0L-5 3L-2 6':'M-6 -4H0Q3 -4 3 -1V6M0 3L3 6L6 3')}
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||C.blatt)return'';let o='';
 // Treppenloch zu kurz (von Hand): Stufe rot, nötiges Loch gestrichelt
 for(const st of C.M.stairs){let I=null;try{I=lochZuKurz(st)}catch(_){}if(!I)continue;const li=C.M.levels.findIndex(l=>l.id===st.lv),up=C.M.levels[li+1];
  if(st.lv===lv){const T=I.G.treads[I.at-1];if(T){o+=`<polygon points="${T.poly.map(SP).join(' ')}" fill="${RED}" fill-opacity=".18" stroke="${RED}" stroke-width="1.6" pointer-events="none"/>`;const c=SP(bboxC(T.poly));o+=`<text x="${c[0]}" y="${c[1]-12}" text-anchor="middle" font-size="11" font-family="Arial,sans-serif" fill="${RED}" pointer-events="none">Kopf stösst an</text>`}}
  if(up&&up.id===lv){const hs=H1(autoK(st));for(const b of hs){const q=(b.poly||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]).map(SP).join(' ');/* mod:treppe3 */o+=`<polygon points="${q}" fill="none" stroke="${RED}" stroke-width="1.2" stroke-dasharray="6 3" pointer-events="none"/>`}}}
 // Unterzug: freie Enden
 for(const u of C.M.unterzuege||[]){if(u.lv!==lv)continue;for(const e of freeEnds(u)){const c=SP(e.p);o+=`<g pointer-events="none"><circle cx="${c[0]}" cy="${c[1]}" r="7" fill="none" stroke="${RED}" stroke-width="1.8"/><path d="M${c[0]-4} ${c[1]-4}l8 8M${c[0]+4} ${c[1]-4}l-8 8" stroke="${RED}" stroke-width="1.6"/><text x="${c[0]+10}" y="${c[1]-8}" font-size="11" font-family="Arial,sans-serif" fill="${RED}">liegt frei</text></g>`}}
 if(PU&&lv===C.M.cur)o+=uzPreview();
 const st=selSt();if(!st||lv!==C.M.cur||C.tool!=='sel'||C.treppenloch&&C.treppenloch.an())return o;// mod:treppenloch Griffe der Treppe nicht am Loch
 let G;try{G=shape(st)}catch(_){return o}
 if(st.lv!==lv)o+=`<polygon data-tr2unten="${st.id}" points="${G.outline.map(q=>SP(q).join(' ')).join(' ')}" fill="${BLUE}" fill-opacity=".10" stroke="${BLUE}" stroke-width="1.6" stroke-dasharray="6 4" pointer-events="none"/>`;
 // Wandabstand (Fuge) zu nahen Wänden
 for(const x of wallGaps(st)){if(x.gap<-.005||x.gap>.30)continue;const f=sub(x.p,mul(x.nn,x.gap)),a=SP(x.p),b=SP(f);
  const su=nrm(sub(SP(add(x.p,x.I.u)),a)),cs=SP(center(st)),sg=dot(sub(cs,a),su)>=0?1:-1,m=[(a[0]+b[0])/2+su[0]*sg*30,(a[1]+b[1])/2+su[1]*sg*30];
  o+=`<g pointer-events="none"><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${BLUE}" stroke-width="2"/><line x1="${(a[0]+b[0])/2}" y1="${(a[1]+b[1])/2}" x2="${m[0].toFixed(1)}" y2="${m[1].toFixed(1)}" stroke="${BLUE}" stroke-width=".8"/></g>`;
  o+=lab(m,f1(Math.max(0,x.gap))+' cm','fg:'+x.w.id,'Wandabstand (Fuge) antippen und eintippen')}
 if(DR&&DR.k==='mv')return o;
 // Drehen und Spiegeln in der Mitte, bleiben beim Drehen am gleichen Ort (Christian 26.12.2026)
 {const b=G.outline,q=[0,1].map(i=>Math.max(...b.map(p=>p[i]))-Math.min(...b.map(p=>p[i])));
  o+=C.SYMB.mittenGriffe(SP(center(st)),Math.hypot(...q)/2*C.pv.s,'data-tr2="rot"','data-tr2="mir"','Drehen: ziehen (90°-Schritte, Shift 15°) · Klick = 90°')}
 o+=wendeGriffe(st,G);
 // Podest-Griff und Stufenzahl je Lauf
 const R=runInfo(st);if(R){const pp=podPt(st);if(pp){const c=SP(pp);o+=`<rect data-tr2="pod" x="${c[0]-7}" y="${c[1]-7}" width="14" height="14" rx="2" fill="#fff" stroke="${BLUE}" stroke-width="2.2" style="cursor:move"><title>${R.f==='L'||R.f==='U'?'Podest':'Wendelung'} verschieben – Stufen springen um</title></rect>`}
  const P0=G.P[0].len,o2=P0+G.P[1].len,txt=v=>R.f==='L'||R.f==='U'?v+' Stufen':v+' gerade';
  const out=s=>{const q=G.at(s),d=nrm(sub(q.r,q.c)),pa=add(q.r,mul(d,.32));return SP(supported(lv,pa)||supported(lv,add(q.r,mul(d,.12)))?lerp(q.c,q.l,.5):pa)};// aussen, sonst (Wand) im Lauf
  if(P0>.05)o+=lab(out(P0/2),txt(R.a),'ra','Stufen im 1. Lauf antippen und eintippen');
  if(G.P[2]&&G.P[2].len>.05)o+=lab(out(o2+G.P[2].len/2),txt(R.b),'rb','Stufen im 2. Lauf antippen und eintippen')}
 return o});

/* ================= Rechtsklick ================= */
H.ctx.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='stair')return[];const st=el,f=fxOf(st).form,L=[],done=t=>{C.commit();C.say(t)};
 L.push({t:'Drehen 90°',f:()=>{rotate(st,90);snapWalls(st,.05);done('Treppe um 90° gedreht.')}});
 L.push({t:'Spiegeln ↔',f:()=>{mirror(st,C.schirm.winkel(90));done('Treppe gespiegelt.')}},{t:'Spiegeln ↕',f:()=>{mirror(st,C.schirm.winkel(0));done('Treppe gespiegelt.')}});
 L.push({t:'Spiegeln links/rechts',f:()=>{const t=mirror(st,null);done(t?'Treppe gespiegelt: dreht jetzt nach '+(st.fx.dr==='r'?'rechts':'links')+', Antritt bleibt.':'Gerade Treppe: Handlauf auf die andere Seite.')}});
 if(f!=='gerade')L.push({t:'Treppe umdrehen',f:()=>{reverse(st);done('Treppe umgedreht: Antritt jetzt am anderen Ende, Laufrichtung umgekehrt.')}});
 L.push({t:'Form ('+FN[f]+')',key:'›',sub:()=>FORMS.map(([k,n])=>({t:n+(k===f?' ✓':''),f:()=>{setForm(st,k);done('Treppe: '+n+'. Zum Ausprobieren – Ctrl+Z holt die vorige Form zurück.')}}))});
 if(f==='L'||f==='U')L.push({t:'Gewendelte Ecke statt Podest',f:()=>{setForm(st,f==='L'?'v4':'v2');done('Ecke gewendelt statt Podest.')}});
 if(f==='v4'||f==='v2'){L.push({t:'Podest statt gewendelt',f:()=>{setForm(st,f==='v4'?'L':'U');done('Podest statt gewendelter Ecke.')}});
  L.push({t:st.fx.rund?'Auge eckig':'Auge rund',f:()=>{if(st.fx.rund)delete st.fx.rund;else st.fx.rund=true;done(st.fx.rund?'Innenecke gerundet.':'Innenecke eckig.')}})}
 L.push({t:'Wandabstand … ('+f1(st.fuge??FUGE)+' cm)',f:async()=>{const v=await C.frage({titel:'Wandabstand der Treppe',text:'Fuge zwischen Treppe und Wand in cm',wert:f1(st.fuge??FUGE),ok:'Übernehmen'});if(v==null)return;const m=C.numv(v)/100;if(!(m>=0&&m<=1))return C.say('Wandabstand in cm, z.B. 2.');
  const old=st.fuge??FUGE;st.fuge=m;const near=wallGaps(st).filter(x=>Math.abs(x.gap-old)<.06);snapWalls(st,.08+Math.abs(m-old));done('Wandabstand '+f1(m)+' cm'+(near.length?'':' (gilt beim nächsten Verschieben an eine Wand)')+'.')}});
 if(st.lochHand||st.lochAlt)L.push({t:'Treppenloch anpassen',f:()=>{lochAuto(st);done('Treppenloch passt sich wieder der Treppe an (ab Stufe '+st.loch+', Kopfhöhe 2.10 m).')}});
 return L});

/* ================= Eigenschaften ================= */
H.propsAdd.push((el,id)=>{if(!el||!id)return'';
 if(C.kindOf(id)==='stair'){const k=effLoch(el),bad=lochZuKurz(el),von=C.viewMode==='plan'&&vonUnten(el)?`<p class="sub" data-tr2von>Kommt aus dem ${esc((C.lvOf(el.lv)||{}).name||el.lv)}. Änderungen gelten in beiden Geschossen.</p>`:'';
  if(C.treppenloch&&C.treppenloch.an())return von;
  return von+`<p class="sub" data-tr2loch>${el.lochHand||el.lochAlt?`Treppenloch ${el.lochHand?'von Hand':'wie gespeichert'} ab Stufe ${k}${bad?' – <b style="color:#b42318">zu kurz</b>':''} <button class="ib" data-tr2a="loch">automatisch</button>`:`Treppenloch automatisch ab Stufe ${k}${el.lochA?', '+Math.round(el.lochA*100)+' cm länger':''} (Kopfhöhe 2.10 m)`}. Treppe ziehen: rastet an der Wand mit ${f1(el.fuge??FUGE)} cm Fuge. Rechtsklick: Drehen, Spiegeln, Umdrehen, Form.</p>`}
 if(/^BU\d/.test(id)){const u=el,fe=freeEnds(u),A=supOf(u,'a'),B=supOf(u,'b'),nm=s=>s?(s.k==='w'?'Wand '+s.id:'Stütze '+s.id):'<b style="color:#b42318">frei</b>';
  return C.row('Auflager',`<output>${nm(A)} · ${nm(B)}</output>`)+C.row('Spannweite',`<output>${C.fm(spanOf(u))} m</output>`)+C.row('Einbindung cm',`<input type="number" data-tr2p="ein" value="${u.ein!=null?Math.round(u.ein*100):''}" placeholder="½ Wand" step="1">`)+
   (fe.length?`<div class="btns"><button class="ib" data-tr2a="uzfix">Bis zum Auflager verlängern</button></div>`:'')+`<p class="sub">Ein Unterzug liegt von Auflager zu Auflager (Wand oder Stütze). Einbindung leer = halbe Wandstärke.</p>`}});
document.getElementById('props').addEventListener('click',e=>{const b=e.target.closest('[data-tr2a]');if(!b)return;const el=C.sel&&C.findAny(C.sel);if(!el)return;
 if(b.dataset.tr2a==='loch'){lochAuto(el);C.commit();C.say('Treppenloch automatisch: ab Stufe '+el.loch+'.')}
 if(b.dataset.tr2a==='uzfix'){C.say(uzFix(el));C.commit()}});
document.getElementById('props').addEventListener('change',e=>{if(e.target.dataset.tr2p!=='ein')return;const u=C.sel&&C.findAny(C.sel);if(!u)return;const v=e.target.value.trim();
 if(v==='')delete u.ein;else{const m=C.numv(v)/100;if(!(m>=0&&m<2))return C.say('Einbindung in cm.');u.ein=m}uzResnap(u);C.commit();C.say('Einbindung '+(u.ein!=null?Math.round(u.ein*100)+' cm':'halbe Wandstärke')+'.')});

/* ================= 5. Unterzug ================= */
const uzOn=()=>!!document.querySelector('[data-bm="unterzug"].on');
const UZ=()=>(C.btLAST&&C.btLAST.BU)||{a:.25,b:.4};
// Linie o + s·v durch das Rechteck der Wand: [s0,s1] oder null
function wallSpan(w,o,v){const I=winfo(w);if(!I)return null;const r=sub(o,I.a),ot=dot(r,I.u),on=dot(r,I.n),vt=dot(v,I.u),vn=dot(v,I.n);let s0=-1e9,s1=1e9;
 for(const [p,q,lo,hi] of [[ot,vt,-.001,I.L+.001],[on,vn,-I.T/2,I.T/2]]){if(Math.abs(q)<1e-9){if(p<lo||p>hi)return null;continue}let a=(lo-p)/q,b=(hi-p)/q;if(a>b)[a,b]=[b,a];s0=Math.max(s0,a);s1=Math.min(s1,b)}
 return s1>s0+1e-6?[s0,s1]:null}
const colR=s=>s.form==='rund'?(+s.b||.3)/2:Math.min(+s.b||.25,+s.t||+s.b||.25)/2;
function inWall(w,p,tol=.01){if(C.wandTief(w))return false;/* mod:wandhoehe Brüstung trägt keinen Unterzug */const I=winfo(w);if(!I)return false;const r=sub(p,I.a),t=dot(r,I.u),d=Math.abs(dot(r,I.n));return t>-tol&&t<I.L+tol&&d<=I.T/2+tol}
// Auflager an einem Punkt (Klick auf/nahe Wand oder Stütze)
function supAt(lv,p,tol){for(const s of C.M.stuetzen||[]){if(s.lv===lv&&len(sub(p,s.p))<=colR(s)+tol)return{k:'s',id:s.id,el:s}}
 let best=null;for(const w of C.M.walls){if(w.lv!==lv||w.arc||C.wandTief(w))continue;const I=winfo(w),r=sub(p,I.a),t=dot(r,I.u),d=Math.abs(dot(r,I.n))-I.T/2;if(t<-.02||t>I.L+.02||d>tol)continue;if(!best||d<best.d)best={k:'w',id:w.id,el:w,d}}return best}
// erstes Auflager auf dem Strahl o + s·v (s > smin), ohne «skip»
function rayHit(lv,o,v,skip,smin=.02){let best=null;
 for(const w of C.M.walls){if(w.lv!==lv||w.arc||w.id===skip||C.wandTief(w))continue;const sp=wallSpan(w,o,v);if(!sp||sp[1]<=smin||sp[0]<smin-1e-6)continue;if(!best||sp[0]<best.s)best={k:'w',id:w.id,el:w,s:sp[0],s1:sp[1]}}
 for(const c of C.M.stuetzen||[]){if(c.lv!==lv||c.id===skip)continue;const sc=dot(sub(c.p,o),v),dd=Math.abs(cr(v,sub(c.p,o)));if(sc<=smin||dd>colR(c))continue;const s=sc-Math.sqrt(Math.max(0,colR(c)**2-dd*dd));if(!best||s<best.s)best={k:'s',id:c.id,el:c,s,sc}}
 return best}
const supEl=s=>s&&(s.k==='w'?C.M.walls.find(w=>w.id===s.id):(C.M.stuetzen||[]).find(c=>c.id===s.id));
function supOf(u,end){const s=u['auf'+end.toUpperCase()];return s&&supEl(s)?s:null}
const spanOf=u=>{const v=nrm(sub(u.b,u.a)),o=u.a;let s0=0,s1=len(sub(u.b,u.a));for(const [end,sg] of [['a',1],['b',-1]]){const s=supOf(u,end),el=supEl(s);if(!el)continue;
  if(s.k==='s'){const sc=dot(sub(el.p,o),v);if(sg>0)s0=Math.max(s0,sc+colR(el));else s1=Math.min(s1,sc-colR(el))}else{const sp=wallSpan(el,o,v);if(!sp)continue;if(sg>0)s0=Math.max(s0,sp[1]);else s1=Math.min(s1,sp[0])}}return Math.max(0,s1-s0)};
// Enden aus den Auflagern neu berechnen (Einbindung u.ein oder halbe Wandstärke, Stütze: bis Mitte)
function uzResnap(u){const v=nrm(sub(u.b,u.a)),o=mul(add(u.a,u.b),.5);
 for(const [end,sg] of [['a',-1],['b',1]]){const s=supOf(u,end),el=supEl(s);if(!el)continue;let sEnd=null;
  if(s.k==='s')sEnd=dot(sub(el.p,o),v);
  else{const sp=wallSpan(el,o,v);if(!sp)continue;const th=sp[1]-sp[0],e=u.ein!=null?Math.min(th,u.ein):th/2;sEnd=sg>0?sp[0]+e:sp[1]-e}
  u[end]=add(o,mul(v,sEnd)).map(x=>+x.toFixed(4))}}
function supported(lv,p){return(C.M.stuetzen||[]).some(s=>s.lv===lv&&len(sub(p,s.p))<=colR(s)+.01)||C.M.walls.some(w=>w.lv===lv&&!w.arc&&inWall(w,p))}
function freeEnds(u){if(!u.a||!u.b||len(sub(u.b,u.a))<.05)return[];return[['a',u.a],['b',u.b]].filter(([,p])=>!supported(u.lv,p)).map(([end,p])=>({end,p}))}
function uzFix(u){const v=nrm(sub(u.b,u.a)),out=[];for(const e of freeEnds(u)){const dv=e.end==='b'?v:mul(v,-1),h=rayHit(u.lv,e.p,dv,null,0);
  if(h&&h.s<8){u['auf'+e.end.toUpperCase()]={k:h.k,id:h.id};u[e.end]=add(e.p,mul(dv,h.k==='s'?h.sc:h.s+.01));out.push(h)}}
 uzResnap(u);const rest=freeEnds(u).length;
 return out.length?`Unterzug bis ${out.map(h=>(h.k==='w'?'Wand ':'Stütze ')+h.id).join(' und ')} verlängert${rest?' – ein Ende liegt noch frei: dort eine Stütze setzen':''}.`:'Kein Auflager in der Verlängerung – Stütze setzen oder Unterzug verschieben.'}
H.checks.push(()=>{const out=[];for(const u of C.M.unterzuege||[]){const fe=freeEnds(u);if(fe.length)out.push(['w',`Unterzug ${u.id}: ${fe.length>1?'Beide Enden liegen':'Ein Ende liegt'} frei – ein Unterzug braucht an beiden Enden ein Auflager (Wand oder Stütze).`,u.id,'Tragwerk: Auflager an beiden Enden (SIA 260/262); Einbindung halbe Wandstärke = Bürostandard (Annahme)'])}return out});
if(C.hgFix)C.hgFix.push([/^Unterzug \S+: .*liegt frei|^Unterzug \S+: .*liegen frei/,'Bis zum Auflager verlängern',c=>{const u=(C.M.unterzuege||[]).find(x=>x.id===c[2]);return u?uzFix(u):null}]);

// Werkzeug: Klick 1 = Startauflager (oder freier Punkt), Klick 2 = Gegenwand/Stütze (oder frei)
function uzDir(PUo,q,shift){const o=PUo.o;let v=nrm(sub(q,o));if(len(sub(q,o))<1e-6)v=[1,0];
 if(PUo.s&&PUo.s.k==='w'&&!shift){const I=winfo(PUo.s.el);const sg=dot(sub(q,o),I.n)>=0?1:-1;return mul(I.n,sg)}
 let an=Math.atan2(v[1],v[0]);
 if(shift){// frei, rastet an den Winkeln anderer Wände (±3°)
  let best=null;for(const w of C.M.walls){if(w.lv!==C.M.cur)continue;const I=winfo(w);for(const d of [I.u,I.n,mul(I.u,-1),mul(I.n,-1)]){const b=Math.atan2(d[1],d[0]);let df=Math.abs(((an-b+3*Math.PI)%(2*Math.PI))-Math.PI);if(df<3*DEG&&(!best||df<best.df))best={df,b}}}
  if(best)an=best.b}else an=Math.round(an/(Math.PI/2))*(Math.PI/2);
 return[Math.cos(an),Math.sin(an)]}
// Lage des Unterzugs für den Cursor q: {a,b,aufA,aufB}
function uzLayout(q,shift){const lv=C.M.cur,P=PU;let v=uzDir(P,q,shift);const tg=supAt(lv,q,tolPx(6));
 // Ziel-Stütze: direkt darauf zielen
 if(tg&&tg.k==='s'&&(!P.s||tg.id!==P.s.id)){const dd=Math.abs(cr(v,sub(tg.el.p,P.o)));if(dd>colR(tg.el))v=nrm(sub(tg.el.p,P.o))}
 // Start: Wandfläche auf der Seite des Unterzugs
 let a=P.o,aufA=null,o=P.o;
 if(P.s&&P.s.k==='w'){const sp=wallSpan(P.s.el,P.o,v);if(sp){o=add(P.o,mul(v,sp[1]));aufA={k:'w',id:P.s.id}}}
 else if(P.s&&P.s.k==='s'){a=[...P.s.el.p];o=a;aufA={k:'s',id:P.s.id}}
 const h=rayHit(lv,o,v,P.s?P.s.id:null),sq=dot(sub(q,o),v);let b,aufB=null;
 // Start auf Wand/Stütze: immer bis zum ersten Auflager auf dem Strahl (Cursor gibt nur Seite/Richtung); freier Start: Cursor auf/bei einem Auflager
 const tgHit=tg&&(!P.s||tg.id!==P.s.id)&&(tg.k==='s'?dot(sub(tg.el.p,o),v)>0&&Math.abs(cr(v,sub(tg.el.p,o)))<=colR(tg.el)+1e-6:(sp=>!!sp&&sp[1]>0)(wallSpan(tg.el,o,v)));
 if(h&&(P.s||tgHit||sq>=h.s-tolPx(10)&&sq<=h.s+(h.k==='w'?h.s1-h.s:2*colR(h.el))+tolPx(10))){b=add(o,mul(v,h.k==='s'?h.sc:h.s+.01));aufB={k:h.k,id:h.id}}
 if(!b)b=add(o,mul(v,Math.max(.1,sq)));
 const u={lv,a:P.s&&P.s.k==='w'?add(o,mul(v,-.01)):a,b,aufA,aufB,bw:UZ().a,h:UZ().b||.4};uzResnap(u);return u}
function uzDown(e,p){if(C.viewMode!=='plan')return false;e.preventDefault();
 const lv=C.M.cur,shift=e.shiftKey;
 if(!PU){const s=supAt(lv,p,tolPx(6));let o=p;if(s&&s.k==='w'){const I=winfo(s.el),t=Math.max(0,Math.min(I.L,dot(sub(p,I.a),I.u)));o=add(I.a,mul(I.u,t))}else if(s&&s.k==='s')o=[...s.el.p];else{try{o=C.snapPoint(p,{faces:true}).p}catch(_){}}
  PU={o,s,shift};C.renderPlan();C.say(s?(s.k==='w'?'Startwand '+s.id+': jetzt Gegenwand oder Stütze anklicken (rechtwinklig; Shift = freier Winkel).':'Stütze '+s.id+': jetzt Wand oder Stütze anklicken.'):'Freier Anfang: zweiten Punkt anklicken. Besser: auf eine Wand oder Stütze klicken.');return true}
 const q=p;if(len(sub(q,PU.o))<.1){return true}
 const L=uzLayout(q,shift);PU=null;
 const u={id:C.nid('BU'),lv,a:L.a,b:L.b,bw:L.bw,h:L.h,mat:'beton'};if(L.aufA)u.aufA=L.aufA;if(L.aufB)u.aufB=L.aufB;
 (C.M.unterzuege=C.M.unterzuege||[]).push(u);C.commitSel(u.id);
 const fe=freeEnds(u).length,sz=C.btSize?C.btSize(u):Math.round(u.bw*100)+'/'+Math.round(u.h*100);
 C.say(`Unterzug ${sz} gesetzt, Spannweite ${C.fm(spanOf(u))} m`+(fe?` – ${fe>1?'beide Enden liegen':'ein Ende liegt'} frei (Prüfung).`:', beidseitig eingebunden.')+' Grösse eintippen (z.B. 25/40).');
 requestAnimationFrame(()=>{try{C.inlineEdit&&C.inlineEdit('bt:'+u.id+':size')}catch(_){}});return true}
function uzPreview(){if(!PU||!CUR)return'';let L;try{L=uzLayout(CUR,PU.shift)}catch(_){return''}const v=nrm(sub(L.b,L.a)),n=[-v[1],v[0]],h=L.bw/2;
 const q=[add(L.a,mul(n,h)),add(L.b,mul(n,h)),add(L.b,mul(n,-h)),add(L.a,mul(n,-h))].map(SP).join(' ');let o=`<polygon points="${q}" fill="rgba(10,132,255,.10)" stroke="${BLUE}" stroke-width="1.5" stroke-dasharray="6 3" pointer-events="none"/>`;
 for(const [p,s] of [[L.a,L.aufA],[L.b,L.aufB]]){const c=SP(p);o+=s?`<rect x="${c[0]-6}" y="${c[1]-6}" width="12" height="12" fill="none" stroke="${ORANGE}" stroke-width="2" pointer-events="none"/>`:`<circle cx="${c[0]}" cy="${c[1]}" r="6" fill="none" stroke="${RED}" stroke-width="1.8" pointer-events="none"/>`}
 const m=SP(mul(add(L.a,L.b),.5)),u={...L},sp=spanOf(u);o+=`<text x="${m[0]}" y="${m[1]-12}" text-anchor="middle" font-size="12" font-family="Arial,sans-serif" fill="${L.aufA&&L.aufB?BLUE:RED}" pointer-events="none">${L.aufA&&L.aufB?'Spannweite '+C.fm(sp)+' m':'Ende frei – auf Wand oder Stütze klicken'}</text>`;return o}
H.refresh.push(()=>{for(const st of C.M.stairs||[])effLoch(st)});// mod:tempo Loch gleich nachführen (früher nebenbei beim 3D-Aufbau): sonst sieht es die Befehlszeile erst mitten im nächsten Befehl als Änderung an der Treppe
H.refresh.push(()=>{if(PU&&!(C.tool==='bauteil'&&uzOn()))PU=null});
function autoK(st){const q={...st};delete q.lochHand;delete q.lochAlt;LOCH.delete(st.id);effLoch(q);LOCH.delete(st.id);return q}

/* ================= Befehle ================= */
H.commands.push(s=>{const st=C.M.stairs.find(x=>x.id===C.sel);
 if(/^treppe\w* (drehen|90)$/.test(s)){if(!st)return'Zuerst eine Treppe wählen.';rotate(st,90);C.commit();return'Treppe um 90° gedreht.'}
 if(/^treppe\w* spiegeln$/.test(s)){if(!st)return'Zuerst eine Treppe wählen.';mirror(st,null);C.commit();return'Treppe gespiegelt.'}
 if(/^treppenloch (anpassen|automatisch)$/.test(s)){if(!st)return'Zuerst eine Treppe wählen.';lochAuto(st);C.commit();return'Treppenloch automatisch ab Stufe '+st.loch+'.'}
 if(/^unterz\w* verlänger\w*$/.test(s)){const u=(C.M.unterzuege||[]).find(x=>x.id===C.sel);if(!u)return'Zuerst einen Unterzug wählen.';const r=uzFix(u);C.commit();return r}});
C.treppe2={kanten,vonUnten,hier,mitte:center,achse,gespiegelt,inWaenden,besser,freieSeite,rotate,mirror,reverse,setForm,snapWalls,wallGaps,runInfo,effLoch,lochAuto,uzResnap,freeEnds,uzFix,spanOf};
