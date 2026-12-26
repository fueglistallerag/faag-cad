// mod:treppe3 – Treppe/Drehen/Vorschau (Christian 20.12.2026)
// 1. Vorschau am Fadenkreuz vor dem ersten Klick (Treppe, Stütze; Fenster/Tür/Symbol/Einbau hatten sie schon): ein Klick setzt,
//    was man sieht. Leertaste/Tab dreht 90° (in der Ecke: nächste Wandrichtung). Fang an der Wandoberfläche mit Fuge 2 cm.
// 2. Raumecke: Treppe rastet mit ihrer Ecke in die Ecke (Fuge 2 cm zu beiden Wänden), auch schiefwinklig, Ausrichtung der Wand.
// 3. «Drehen frei …» wie AutoCAD/Revit für alle Elemente: 1. Drehpunkt (Ecken fangen), 2. Bezugspunkt am Element,
//    3. Ziel (fängt Wandkanten und Wandrichtungen) oder Winkel eintippen. «An Wand ausrichten»: Wand anklicken.
// 4. Treppenloch folgt genau dem Umriss des Laufs (je Lauf ein konvexes Vieleck, gedreht mit der Treppe) plus Wandfuge,
//    ab der Stufe, die die Kopfhöhe 2.10 m verlangt (mod/treppe2.js). Kern: rectCut schneidet Vielecke (STX.polyCut).
const C=window.CAD,H=C.HOOKS,STX=C.STX;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},
 rotv=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)];
const DEG=Math.PI/180,BLUE='#0a84ff',FUGE=.02,esc=s=>C.esc(String(s));
const SP=p=>C.W2S(p).map(v=>+v.toFixed(1));
const inPlan=()=>C.viewMode==='plan'&&!C.blatt;
const px=n=>n/C.pv.s;
const area=P=>{let a=0;for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1]}return a/2};
const bbox=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
const fmA=a=>(Math.round(a*10)/10).toString().replace('.',',')+'°';
const normA=a=>((a+540)%360)-180;

/* ================= Wandflächen ================= */
// je gerade Wand zwei Flächen: Punkt P auf der Fläche, Richtung u, Normale n (weg von der Wand), Ausdehnung t0..t1
function faces(lv){if(!C.infC.size)C.joints();const out=[];
 for(const w of C.M.walls){if(w.lv!==lv||w.arc||w.bg)continue;const I=C.infC.get(w.id)||C.info(w);if(!I||I.L<.05)continue;const d0=Math.min(...I.d),d1=Math.max(...I.d),T=d1-d0;
  for(const [d,s] of [[d0,-1],[d1,1]])out.push({w,I,P:add(I.a,mul(I.n,d)),u:I.u,n:mul(I.n,s),t0:-T-.05,t1:I.L+T+.05})}
 return out}
const fDist=(F,p)=>dot(sub(p,F.P),F.n);
const fT=(F,p)=>dot(sub(p,F.P),F.u);
// Raumecke beim Cursor: zwei nicht parallele Flächen, deren Schnittpunkt nahe liegt und die zum Cursor schauen
function cornerAt(lv,p,tol){const FS=faces(lv).filter(F=>{const d=fDist(F,p),t=fT(F,p);return d>-.03&&d<tol*1.6&&t>F.t0-tol&&t<F.t1+tol});let best=null;
 for(let i=0;i<FS.length;i++)for(let j=i+1;j<FS.length;j++){const A=FS[i],B=FS[j],det=cr(A.u,B.u);if(Math.abs(det)<.2)continue;
  const s=cr(sub(B.P,A.P),B.u)/det,X=add(A.P,mul(A.u,s));const dd=len(sub(X,p));if(dd>tol)continue;
  if(fT(A,X)<A.t0||fT(A,X)>A.t1||fT(B,X)<B.t0||fT(B,X)>B.t1)continue;
  if(dot(sub(p,X),A.n)<-.02||dot(sub(p,X),B.n)<-.02)continue;
  // die Flächen müssen von der Ecke weg in den Raum laufen (nicht nur ihre Verlängerung)
  if(!best||dd<best.dd)best={A,B,X,dd}}
 return best}

/* ================= Treppe: Vorschau und Setzen ================= */
let PV=null,ROTK=0,LASTP=null;
let ANDERS=false;// andere Seite versuchen, siehe layout
const fx0=()=>{const f=STX.fx0?STX.fx0():undefined;return f&&ANDERS?{...f,dr:f.dr==='r'?'l':'r'}:f};
const fugeOf=st=>st&&st.fuge!=null?st.fuge:FUGE;
function mk(a,dir){const st={id:'_t3',lv:C.M.cur,a:[...a],dir:nrm(dir),w:1.0,g:.28};const f=fx0();if(f)st.fx=f;return st}
const outl=st=>{try{return STX.shape(st).outline}catch(_){return C.stairGeo(st).poly}};
const minOn=(O,X,n)=>Math.min(...O.map(q=>dot(sub(q,X),n)));
function inCorner(K,dir){const st=mk([0,0],dir),O=outl(st),F=FUGE,ra=F-minOn(O,K.X,K.A.n),rb=F-minOn(O,K.X,K.B.n),A=K.A.n,B=K.B.n,det=cr(A,B);
 st.a=[(ra*B[1]-rb*A[1])/det,(A[0]*rb-B[0]*ra)/det];return st}
// Abstand des Umrisses zu einer Wandfläche (nur Punkte vor der Wand, innerhalb ihrer Länge)
function gapTo(F,O){let g=null;for(const q of O){const t=fT(F,q);if(t<F.t0||t>F.t1)continue;const d=fDist(F,q);if(d<-.6)continue;if(g===null||d<g)g=d}return g}
// Umriss an die nächsten Wandflächen legen (höchstens zwei Richtungen), Abstand = Fuge
function snapF(st,tol){const O=outl(st),c=bbox(O),cc=[(c[0]+c[2])/2,(c[1]+c[3])/2],L=[];
 for(const F of faces(st.lv)){if(fDist(F,cc)<=0)continue;const g=gapTo(F,O);if(g===null||g>tol||g<-.5)continue;L.push({F,g})}
 L.sort((a,b)=>Math.abs(a.g-FUGE)-Math.abs(b.g-FUGE));const pick=[];for(const x of L){if(pick.some(q=>Math.abs(cr(q.F.n,x.F.n))<.25))continue;pick.push(x);if(pick.length>=2)break}
 let d=[0,0];if(pick.length===1)d=mul(pick[0].F.n,FUGE-pick[0].g);
 else if(pick.length===2){const [A,B]=pick,ra=FUGE-A.g,rb=FUGE-B.g,a=A.F.n,b=B.F.n,det=cr(a,b);d=[(ra*b[1]-rb*a[1])/det,(a[0]*rb-b[0]*ra)/det]}
 st.a=add(st.a,d);return pick}
// Lage der Vorschau für den Cursor p: frei = Mitte am Fadenkreuz; nahe einer Raumecke = Ecke in die Ecke; nahe einer Wand = Fuge
// Geht ein Lauf durch eine Wand und die andere Seite ist frei, hängt die Treppe gleich richtig herum am Fadenkreuz (Christian 26.12.2026)
function layout(p){const r=lage(p),T=C.treppe2;if(!T||!r.st.fx||!['L','U','v4','v2'].includes(r.st.fx.form))return r;const alt=T.inWaenden(r.st);if(!alt.w)return r;
 let q;ANDERS=true;try{q=lage(p)}finally{ANDERS=false}return T.besser(T.inWaenden(q.st),alt)?q:r}
function lage(p){const lv=C.M.cur,tolC=Math.max(.7,px(55));
 const K=cornerAt(lv,p,tolC);
 if(K){const v=nrm(sub(p,K.X)),L=[];for(const d of [K.A.u,mul(K.A.u,-1),K.B.u,mul(K.B.u,-1)])if(!L.some(q=>dot(q,d)>.999))L.push(d);
  // Lauf von der Ecke weg in Richtung Cursor zuerst
  L.sort((a,b)=>dot(b,v)-dot(a,v));
  const dir=L[((ROTK%L.length)+L.length)%L.length];return{st:inCorner(K,dir),k:'ecke',K}}
 // nächste Wand (bis 2.5 m): Ausrichtung übernehmen
 let near=null;for(const F of faces(lv)){const d=fDist(F,p),t=fT(F,p);if(d<-.02||d>2.5||t<F.t0||t>F.t1)continue;if(!near||d<near.d)near={F,d}}
 const base=near?near.F.u:[1,0],dir=rotv(base,ROTK*Math.PI/2);
 const st=mk([0,0],dir),b=bbox(outl(st)),g=C.gs?C.gs():.01;st.a=sub(p,[(b[0]+b[2])/2,(b[1]+b[3])/2]);st.a=[Math.round(st.a[0]/g)*g,Math.round(st.a[1]/g)*g];
 const pick=snapF(st,Math.max(.3,px(25)));
 const r={st,k:pick.length>1?'ecke':pick.length?'wand':'frei'};return C.fang2?C.fang2.trLayout(r,p,outl):r}// mod:fang2 zwischen zwei Wänden: Wandflucht, Breite = Lichtmass − 2 × Fuge
function place(){if(!PV)return null;const s=PV.st,st=C.mkStair(C.M.cur,s.a,add(s.a,s.dir),s.w);st.a=[...s.a].map(v=>+v.toFixed(5));st.dir=[...s.dir];if(s.fx)st.fx={...s.fx};if(s.bm)st.bm={...s.bm};/* mod:fang2 */
 C.M.stairs.push(st);C.drawPts=[];C.commitSel(st.id);const c=C.stairCalc(st);
 C.say(`Treppe ${st.id} gesetzt${PV.k==='zwischen'&&s.bm?' – zwischen zwei Wänden, Breite '+C.fm(st.w)+' m = Lichtmass '+C.fm(s.bm.lm)+' m − 2 × 2 cm':''/* mod:fang2 */}${PV.k==='ecke'?' – in der Ecke, Fuge '+Math.round(FUGE*100)+' cm zu beiden Wänden':PV.k==='wand'?' – an der Wand, Fuge '+Math.round(FUGE*100)+' cm':''}: ${c.n} Steigungen à ${(c.r*100).toFixed(1)} cm. Nächste Treppe: klicken · Leertaste dreht · Esc beendet.`);return st}
const trOn=()=>C.tool==='treppe'&&inPlan()&&!(C.drawPts&&C.drawPts.length);
H.move.unshift((e,p)=>{LASTP=p;
 if(RT||AL){rtMove(e,p);return true}
 if(trOn()){PV=layout(p);C.renderPlan();return true}
 PV=null;if(C.tool==='bauteil'&&inPlan()&&stzMode())C.renderPlan();return false});
H.down.unshift((e,p)=>{
 if(RT||AL)return rtDown(e,p);
 if(!trOn()||e.button!==0)return false;PV=layout(p);place();PV=layout(p);C.renderPlan();return true});
H.keys.unshift((e,k)=>{
 if((RT||AL)&&k==='escape'){rtCancel();return true}
 if(C.tool==='treppe'&&inPlan()&&(k===' '||k==='tab')&&!(e.target&&e.target.matches&&e.target.matches('input,textarea,select'))){e.preventDefault();ROTK=(ROTK+1)%4;if(LASTP)PV=layout(LASTP);C.renderPlan();C.say('Treppe gedreht – Leertaste dreht weiter.');return true}
 return false});
// Werkzeugwechsel: Vorschau weg, Drehung zurück
let LT=null;H.toolOpt.push(t=>{if(t!==LT){LT=t;PV=null;ROTK=0}return t==='treppe'?'<p class="sub" data-t3hint>Die Treppe hängt am Fadenkreuz: klicken setzt sie. Leertaste dreht 90°. In einer Raumecke rastet sie mit der Ecke ein (Fuge 2 cm), an einer Wand mit 2 cm Fuge.</p>':''});

/* ================= Stütze: Vorschau ================= */
const stzMode=()=>{const b=document.querySelector('[data-bm].on');return b&&(b.dataset.bm==='stuetze'||b.dataset.bm==='stuetze_r')?b.dataset.bm:null};
function stzSvg(){const m=stzMode();if(!m||!LASTP)return'';let q=LASTP;try{q=C.snapPoint(LASTP,{faces:true}).p}catch(_){}
 const c=SP(q),s=C.pv.s;if(m==='stuetze_r')return `<circle data-t3pv="stuetze" cx="${c[0]}" cy="${c[1]}" r="${.15*s}" fill="${BLUE}" fill-opacity=".15" stroke="${BLUE}" stroke-width="1.5" pointer-events="none"/>`;
 const h=.125*s;return `<rect data-t3pv="stuetze" x="${c[0]-h}" y="${c[1]-h}" width="${2*h}" height="${2*h}" fill="${BLUE}" fill-opacity=".15" stroke="${BLUE}" stroke-width="1.5" pointer-events="none"/>`}

/* ================= Drehen wie AutoCAD/Revit ================= */
let RT=null,AL=null;
const K=()=>C.kontext;
const isPt=q=>Array.isArray(q)&&q.length===2&&typeof q[0]==='number'&&typeof q[1]==='number';
// Fangpunkte am Element (Ecken)
function elPts(id){const e=C.findAny(id),k=C.kindOf(id);if(!e)return[];
 if(k==='stair')return outl(e);
 if(k==='wall'){const I=C.infC.get(e.id)||C.info(e);if(!I)return[e.a,e.b];const d0=Math.min(...I.d),d1=Math.max(...I.d),o=[];for(const t of [0,I.L])for(const d of [d0,d1])o.push(add(add(I.a,mul(I.u,t)),mul(I.n,d)));return o.concat([e.a,e.b])}
 if(k==='room')return e.poly||[];
 if(/^ZS\d/.test(id)&&C.SYMB){try{const [w,d]=C.SYMB.symSize(e),X=C.SYMB.symXf(e);return[X([0,0]),X([w,0]),X([w,d]),X([0,d])]}catch(_){}}
 const o=[];for(const key of ['p','a','b','c'])if(isPt(e[key]))o.push(e[key]);for(const key of ['poly','pts'])if(Array.isArray(e[key])&&e[key].every(isPt))o.push(...e[key]);return o}
function rtSnap(p,ids,face){const tol=px(12);let best=null,bd=tol;
 for(const id of ids)for(const q of elPts(id)){const d=len(sub(q,p));if(d<bd){bd=d;best={p:[...q],k:'Ecke'}}}
 if(best)return best;
 let s=null;try{s=C.snapPoint(p,{ends:true,faces:true})}catch(_){}if(s&&s.kind==='pt')return{p:s.p,k:'Ecke'};
 if(face){let bf=null;for(const F of faces(C.M.cur)){const d=Math.abs(fDist(F,p)),t=fT(F,p);if(d<tol&&t>F.t0&&t<F.t1&&(!bf||d<bf.d))bf={F,d}}
  if(bf)return{p:sub(p,mul(bf.F.n,fDist(bf.F,p))),k:'Wandkante',F:bf.F}}
 return{p:s?s.p:p,k:''}}
function rtStart(ids,o){if(!K()||!K().snapOf){C.say('Drehen nicht verfügbar.');return}ids=K().expand?K().expand(ids):ids;if(!ids.length){C.say('Nichts zum Drehen gewählt.');return}
 if(C.tool!=='sel')C.setTool('sel');AL=null;RT={ids,S:K().snapOf(ids),A:C.fang2?C.fang2.anschluesse(ids):null,step:1,c:null,r:null,an:0,cur:null};
 // Symbol «Drehen» (Christian 22.12.2026 «ich will das selber drehen können»): Drehpunkt = Mitte, die Auswahl dreht sofort mit der Maus;
 // Klick auf den Drehpunkt setzt ihn neu (Ecken fangen), Klick sonst setzt die Drehung
 if(o&&o.auto){const c=centerOf(ids);if(c){RT.c=c;RT.step=3;RT.auto=1;C.say('Drehen: Maus bewegen – rastet bei 45°/90° und parallel zu Wänden und Parzellengrenze (Alt = frei). Klick setzt, Winkel tippen + Enter. Drehpunkt (oranger Kreis) an eine Ecke ziehen oder anklicken = neu setzen. Esc bricht ab.');C.renderPlan();return}}
 C.say('Drehen: 1. Drehpunkt klicken (Ecken fangen) · 2. Punkt am Element · 3. Ziel, z.B. auf der Wandkante. Oder Winkel tippen + Enter. Esc bricht ab.');C.renderPlan()}
function alStart(ids){if(!K()||!K().snapOf)return;ids=K().expand?K().expand(ids):ids;if(!ids.length)return;if(C.tool!=='sel')C.setTool('sel');RT=null;AL={ids,S:K().snapOf(ids),cur:null};
 C.say('An Wand ausrichten: Wand anklicken – das Bauteil dreht sich parallel dazu. Esc bricht ab.');C.renderPlan()}
function apply(an){const m=RT;K().restore(m.S);m.an=an;if(Math.abs(an)>1e-9){const T=K().rotF(m.c,an);K().xform(m.S,T.fp,T.fv,an,null)}C.joints()}
// Zielrichtung: rastet auf Wandrichtungen (±2°) und 15°-Schritte, wenn nahe (±1.5°)
function snapDir(c,q,free){let a=Math.atan2(q[1]-c[1],q[0]-c[0])/DEG;if(free)return{a,k:''};let best=null;
 for(const F of faces(C.M.cur))for(const d of [F.u,F.n,mul(F.u,-1),mul(F.n,-1)]){const b=Math.atan2(d[1],d[0])/DEG,df=Math.abs(normA(a-b));if(df<2&&(!best||df<best.df))best={df,b,k:'Wandrichtung'}}
 {const S0=C.M.site||C.M.parzelle||{};for(const P of [S0.parz,S0.poly,S0.parzelle&&S0.parzelle.poly,S0.parzelle,S0.grenze,C.M.parzelle&&C.M.parzelle.poly])if(Array.isArray(P)&&P.length>=3&&Array.isArray(P[0])){for(let i=0;i<P.length;i++){const u=sub(P[(i+1)%P.length],P[i]);if(len(u)<.5)continue;for(const d of [u,[-u[1],u[0]],mul(u,-1),[u[1],-u[0]]]){const b=Math.atan2(d[1],d[0])/DEG,df=Math.abs(normA(a-b));if(df<2&&(!best||df<best.df))best={df,b,k:'Parzellengrenze'}}}break}}
 if(best)return{a:best.b,k:best.k};const r4=Math.round(a/45)*45;if(Math.abs(a-r4)<2.5)return{a:r4,k:''};const r=Math.round(a/15)*15;if(Math.abs(a-r)<1.5)return{a:r,k:''};return{a,k:''}}
function rtMove(e,p){if(AL){AL.cur=p;C.renderPlan();return}
 const m=RT;m.cur=p;
 if(m.zug){if(!m.zug.bew&&len(sub(p,m.zug.p))<px(4))return;m.zug.bew=1;m.snap=pktSnap(p,m.ids);m.c=[...m.snap.p];C.renderPlan();return}// Drehpunkt ziehen (Christian 26.12.2026: «bei drehen will ich den Drehpunkt wählen»)
 if(m.step===1&&m.auto){m.snap=pktSnap(p,m.ids);C.renderPlan();return}
 if(m.step===1||m.step===2){m.snap=rtSnap(p,m.ids,false);C.renderPlan();return}
 if(m.step===3&&!m.r){if(len(sub(p,m.c))<px(14)){C.renderPlan();return}m.r=[...p];m.a0r=null}
 if(m.step===3&&m.auto){const a0=Math.atan2(m.r[1]-m.c[1],m.r[0]-m.c[0])/DEG,an=normA(Math.atan2(p[1]-m.c[1],p[0]-m.c[0])/DEG-a0),f=autoSnap(m,an,e&&e.altKey);m.snap={p,k:f.k};apply(f.an);C.renderPlan();return}
 if(m.step===3){const s=rtSnap(p,m.ids.filter(()=>false),true);m.snap=s;const d=snapDir(m.c,s.p,e&&e.altKey);if(d.k)m.snap={...s,k:s.k||d.k};
  const a0=Math.atan2(m.r[1]-m.c[1],m.r[0]-m.c[0])/DEG;apply(normA(d.a-a0));C.renderPlan()}}
function rtDown(e,p){if(e.button===2){rtCancel();return true}if(e.button!==0)return true;
 if(AL){alDone(p);return true}
 const m=RT;
 if(m.step===1&&m.auto){m.c=[...pktSnap(p,m.ids).p];pktDa(m);return true}
 if(m.step===1){m.c=rtSnap(p,m.ids,false).p;m.step=2;C.say('Drehpunkt gesetzt. 2. Punkt am Element klicken (z.B. auf der Kante) – oder Winkel tippen + Enter.');C.renderPlan();return true}
 if(m.step===2){const r=rtSnap(p,m.ids,false).p;if(len(sub(r,m.c))<.02){C.say('Bezugspunkt muss neben dem Drehpunkt liegen.');return true}m.r=r;m.step=3;C.say('3. Ziel klicken – fängt Wandkanten und Wandrichtungen (Alt = frei). Oder Winkel tippen + Enter.');rtMove(e,p);return true}
 if(m.step===3&&m.auto&&len(sub(p,m.c))<px(12)){K().restore(m.S);C.joints();m.an=0;m.r=null;m.zug={p,c:m.c,bew:0};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 if(m.step===3&&!m.r)return true;
 if(m.step===3){rtMove(e,p);rtDone(!!(e.ctrlKey||e.metaKey));return true}
 return true}
// Drehpunkt: Ecken der Auswahl, sonst jeder Fangpunkt (Endpunkt, Mitte, Schnittpunkt, Wandkante), sonst frei
function pktSnap(p,ids){const tol=px(12);let b=null,bd=tol;const c=centerOf(ids);for(const q of [...ids.flatMap(elPts),...(c?[c]:[])]){const d=len(sub(q,p));if(d<bd){bd=d;b={p:[...q],k:q===c?'Mitte':'Ecke'}}}
 if(b)return b;let s=null;try{s=C.snapPoint(p,{ends:true,faces:true})}catch(_){}
 return s&&s.p&&(s.kind==='pt'||s.fang)?{p:[...s.p],k:s.lab||'Ecke'}:{p:[...p],k:''}}
function pktDa(m){m.step=3;m.r=null;m.an=0;m.snap=null;m.zug=null;C.say('Drehpunkt gesetzt. Maus bewegen dreht, Klick setzt, Winkel tippen + Enter. Ctrl beim Klick behält das Original. Esc bricht ab.');C.renderPlan()}
H.up.unshift(()=>{const m=RT;if(!m||!m.zug)return false;const z=m.zug;m.zug=null;if(z.bew){pktDa(m);return true}
 m.step=1;C.say('Neuen Drehpunkt klicken (Ecken, Endpunkte und Schnittpunkte fangen).');C.renderPlan();return true});
// Fang beim Drehen mit der Maus: Vielfache von 45°, und jede Drehung, nach der das Element parallel/rechtwinklig zu einer Wand oder zur Parzellengrenze steht
function autoSnap(m,an,free){if(free)return{an:Math.round(an*10)/10,k:''};if(!m.fang){const set=new Set(m.ids),md=x=>((x%90)+90)%90,own=[...new Set(m.ids.slice(0,8).map(mainDir).filter(v=>v!=null).map(md))],ref=[];
  for(const w of C.M.walls)if(!set.has(w.id)&&w.lv===C.M.cur&&len(sub(w.b,w.a))>.3)ref.push([md(Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])/DEG),'parallel zu Wand']);
  const S0=C.M.site||C.M.parzelle||{};for(const P of [S0.parz,S0.poly,S0.parzelle&&S0.parzelle.poly,S0.parzelle,S0.grenze,C.M.parzelle&&C.M.parzelle.poly])if(Array.isArray(P)&&P.length>=3&&Array.isArray(P[0])){for(let i=0;i<P.length;i++){const u=sub(P[(i+1)%P.length],P[i]);if(len(u)>.5)ref.push([md(Math.atan2(u[1],u[0])/DEG),'parallel zur Parzellengrenze'])}break}
  m.fang=[];for(const o of own)for(const [r,k] of ref)m.fang.push([md(r-o),k])}
 let best=null,bd=2.5;for(let k=-8;k<=8;k++){const v=k*45;if(Math.abs(an-v)<bd){bd=Math.abs(an-v);best=[v,v%90?'45°':'90°']}}
 for(const [f,k] of m.fang)for(let j=-2;j<=2;j++){const v=f+j*90;if(Math.abs(an-v)<bd){bd=Math.abs(an-v);best=[v,k]}}
 return best?{an:Math.round(best[0]*100)/100,k:best[1]}:{an:Math.round(an*2)/2,k:''}}
function rtDone(kopie){const m=RT;RT=null;if(!m)return;
 if(m.an&&(kopie||(document.getElementById('fx_k')||{}).checked)){K().restore(m.S);C.joints();const n=K().cloneIds(m.ids);if(n.length){const T=K().rotF(m.c,m.an);K().xform(K().snapOf(n),T.fp,T.fv,m.an,null);C.refitRooms=true;C.commit();C.sel=n.length===1?n[0]:null;C.hl=new Set(n.length>1?n:[]);C.refresh();C.say('Kopie um '+fmA(m.an)+' gedreht, das Original bleibt.');return}}
 const zu=m.an&&m.A&&C.fang2?C.fang2.schliessen(m.A):0;// gedrehte Wände schliessen wieder an ihre Nachbarn (wie Enter im Winkelfeld, mod/fang2)
 C.refitRooms=true;C.commit();if(m.ids.length===1)C.select(m.ids[0]);else{C.sel=null;C.hl=new Set(m.ids);C.refresh()}
 C.say('Um '+fmA(m.an)+' gedreht.'+(zu?' Anschlüsse wieder geschlossen ('+zu+').':''))}
// Während des Drehens zuvorderst (nach allen Modulen) und ohne die Griffe des Elements: sonst fängt der Griff in der Mitte den Drehpunkt ab
H.start.push(()=>{H.down.unshift((e,p)=>RT||AL?rtDown(e,p):false);H.move.unshift((e,p)=>{if(!RT&&!AL)return false;LASTP=p;rtMove(e,p);return true});
 document.head.insertAdjacentHTML('beforeend','<style>body.t3dreh #svg .grip,body.t3dreh #svg [data-zg],body.t3dreh #svg [data-tr2]{display:none}</style>')});
H.planDraw.push(()=>{document.body.classList.toggle('t3dreh',!!(RT||AL));return''});
function rtCancel(){const m=RT||AL;RT=null;AL=null;if(!m)return;K().restore(m.S);C.joints();C.refresh();C.say('Drehen abgebrochen.')}
// Hauptrichtung eines Elements (Grad)
function mainDir(id){const e=C.findAny(id),k=C.kindOf(id);if(!e)return null;
 if(k==='stair')return Math.atan2(e.dir[1],e.dir[0])/DEG;
 if(k==='wall')return Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0])/DEG;
 if(typeof e.rot==='number'||/^(ZS|BS)/.test(id))return +e.rot||0;
 const P=elPts(id);let best=null;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=len(sub(b,a));if(l>1e-6&&(!best||l>best.l))best={l,a:Math.atan2(b[1]-a[1],b[0]-a[0])/DEG}}return best?best.a:null}
function centerOf(ids){const P=ids.flatMap(elPts);if(!P.length)return null;const b=bbox(P);return[(b[0]+b[2])/2,(b[1]+b[3])/2]}
function alDone(p){const m=AL;let h=null;try{h=C.wallAt(p,Math.max(.15,px(10)))}catch(_){}if(!h||m.ids.includes(h.w.id)){C.say('Bitte eine Wand anklicken.');return}
 const I=C.infC.get(h.w.id)||C.info(h.w),aw=Math.atan2(I.u[1],I.u[0])/DEG,ae=mainDir(m.ids[0]);if(ae==null){AL=null;return}
 let an=normA(aw-ae);an=an-Math.round(an/90)*90;const c=centerOf(m.ids);AL=null;
 if(Math.abs(an)<1e-6){C.say('Steht schon parallel zur Wand.');C.refresh();return}
 const T=K().rotF(c,an);K().xform(m.S,T.fp,T.fv,an,null);C.joints();
 // Treppe: an die Wand rücken, wenn nahe (Fuge)
 for(const id of m.ids)if(C.kindOf(id)==='stair'){try{snapF(C.findAny(id),.3)}catch(_){}}
 C.refitRooms=true;C.commit();if(m.ids.length===1)C.select(m.ids[0]);C.say('An Wand ausgerichtet: um '+fmA(an)+' gedreht.')}
// getippter Winkel
H.commands.unshift((s,q)=>{if(!RT)return null;const t=(q||s).trim().replace(/,/g,'.').replace(/°$/,'');if(!/^-?\d+(\.\d+)?$/.test(t))return null;
 if(!RT.c)RT.c=centerOf(RT.ids)||[0,0];apply(+t);rtDone();return 'Gedreht um '+fmA(+t)+'.'});
// Rechtsklick: «Drehen frei …» ersetzt den allgemeinen Eintrag, dazu «An Wand ausrichten»
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{if(!id||!inPlan()||!K())return[];const k=C.kindOf(id);if(k==='open'||k==='roof'||k==='pk')return[];const ids=()=>K().selIds?K().selIds():[id];
 return[{t:'Drehen frei …',f:()=>rtStart(ids())},{t:k==='sym'||/^ZS/.test(id)?'An gewählte Wand ausrichten …':'An Wand ausrichten',f:()=>alStart(ids())}]});
// Revit-Kürzel RO (mod/plankopf2.js) und andere Aufrufer
if(C.kontext){C.kontext.startRot=(ids,o)=>rtStart(ids,o&&o.auto?o:null)}
H.commands.push(s=>{if(/^(drehen frei|drehen)$/.test(s)){const ids=K()&&K().selIds?K().selIds():[];if(!ids.length)return'Zuerst etwas wählen.';rtStart(ids);return'Drehen: Drehpunkt klicken.'}
 if(/^(an wand ausrichten|ausrichten an wand)$/.test(s)){const ids=K()&&K().selIds?K().selIds():[];if(!ids.length)return'Zuerst etwas wählen.';alStart(ids);return'Wand anklicken.'}return null});

/* ================= Grundriss: Vorschau und Drehen ================= */
const mark=(q,t)=>{const c=SP(q);return `<g pointer-events="none"><circle cx="${c[0]}" cy="${c[1]}" r="6" fill="none" stroke="#e8590c" stroke-width="2"/><path d="M${c[0]-4} ${c[1]}h8M${c[0]} ${c[1]-4}v8" stroke="#e8590c" stroke-width="1.5"/>${t?pill([c[0]+10,c[1]+10],t,'#333'):''}</g>`};
const pill=(c,t,col)=>{const w=t.length*6.6+14;return `<rect x="${c[0]}" y="${c[1]}" width="${w}" height="18" rx="9" fill="${col}" opacity=".88"/><text x="${c[0]+7}" y="${c[1]+12.5}" font-size="11.5" font-weight="600" fill="#fff" font-family="Arial,sans-serif">${esc(t)}</text>`};
const line=(a,b,da,col=BLUE)=>{const p=SP(a),q=SP(b);return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="1.4"${da?' stroke-dasharray="6 4"':''} pointer-events="none"/>`};
H.planDraw.push(lv=>{if(!inPlan()||lv!==C.M.cur)return'';let o='';
 if(trOn()&&PV){let s='';try{s=STX.svg?STX.svg(PV.st,true,false):C.stairSvg(PV.st,true,false)}catch(_){s=''}
  s=s.replace(/ data-id="[^"]*"/g,'');const c=C.stairCalc(PV.st),O=outl(PV.st),b=bbox(O),q=SP([(b[0]+b[2])/2,b[3]]);
  o+=`<g data-t3pv="treppe" opacity=".8" pointer-events="none">${s}</g>`;
  o+=`<g pointer-events="none">${pill([q[0]-60,q[1]-30],`${c.n} × ${(c.r*100).toFixed(1)} cm${PV.k==='ecke'?' · Ecke':PV.k==='wand'?' · an der Wand':PV.k==='zwischen'?' · zwischen Wänden, b '+C.fm(PV.st.w)/* mod:fang2 */:''}`,PV.k==='frei'?'#555':BLUE)}</g>`;
  if(PV.K)o+=mark(PV.K.X,'')}
 if(C.tool==='bauteil')o+=stzSvg();
 if(RT){const m=RT;if(m.snap&&m.step<3)o+=mark(m.snap.p,m.snap.k);
  if(m.c){const c=SP(m.c);o+=`<g pointer-events="none" data-t3rot="${m.step}"><circle cx="${c[0]}" cy="${c[1]}" r="${m.auto?7:5}" fill="${m.auto?'#e8590c':BLUE}" stroke="#fff" stroke-width="1.5"/>${m.auto&&m.step===3&&!m.r&&!m.zug?pill([c[0]+12,c[1]+10],'Drehpunkt, ziehen oder anklicken','#e8590c'):''}</g>`;if(m.zug&&m.snap)o+=mark(m.snap.p,m.snap.k);
   if(m.step===2&&m.cur)o+=line(m.c,m.snap?m.snap.p:m.cur,true);
   if(m.step===3&&m.r&&(m.snap||m.cur)){const rr=len(sub(m.r,m.c)),r1=add(m.c,mul(nrm(sub(m.r,m.c)),rr));o+=line(m.c,r1,true,'#888');const tg=m.snap?m.snap.p:m.cur;
    o+=line(m.c,add(m.c,mul(nrm(sub(tg,m.c)),Math.max(rr,len(sub(tg,m.c))))),false);if(m.snap&&m.snap.k)o+=mark(m.snap.p,m.snap.k);
    const t=SP(tg);o+=`<g pointer-events="none">${pill([t[0]+12,t[1]-28],fmA(m.an),BLUE)}</g>`}}}
 if(AL&&AL.cur){let h=null;try{h=C.wallAt(AL.cur,Math.max(.15,px(10)))}catch(_){}if(h){const I=C.infC.get(h.w.id)||C.info(h.w);o+=line(I.a,add(I.a,mul(I.u,I.L)),false,'#e8590c')}}
 return o});

/* ================= Treppenloch = Umriss des Laufs ================= */
function hull(P){const pts=P.map(q=>[+q[0],+q[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(pts.length<3)return pts;const lo=[],up=[];
 for(const p of pts){while(lo.length>=2&&cr(sub(lo[lo.length-1],lo[lo.length-2]),sub(p,lo[lo.length-2]))<=1e-10)lo.pop();lo.push(p)}
 for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>=2&&cr(sub(up[up.length-1],up[up.length-2]),sub(p,up[up.length-2]))<=1e-10)up.pop();up.push(p)}
 up.pop();lo.pop();return lo.concat(up)}// gegen den Uhrzeigersinn
function grow(P,d){if(d<=0||P.length<3)return P;const n=P.length,L=[];
 for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],u=nrm(sub(b,a)),no=[u[1],-u[0]];L.push({p:add(a,mul(no,d)),u})}
 const out=[];for(let i=0;i<n;i++){const A=L[(i-1+n)%n],B=L[i],det=cr(A.u,B.u);if(Math.abs(det)<1e-9){out.push(B.p);continue}const s=cr(sub(B.p,A.p),B.u)/det;out.push(add(A.p,mul(A.u,s)))}
 return out}
// treppedach: je Teilstück die Stufen-Vielecke → Loch-Box mit .poly (konvex, + Fuge)
STX.holeBox=(ps,st)=>{const P=grow(hull(ps),Math.max(.005,fugeOf(st))),b=bbox(P);b.poly=P;return b};
const inside=(p,P)=>{for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if(cr(sub(b,a),sub(p,a))<-1e-9)return false}return true};
STX.inHole=(b,p)=>b.poly?inside(p,b.poly):p[0]>b[0]-1e-6&&p[0]<b[2]+1e-6&&p[1]>b[1]-1e-6&&p[1]<b[3]+1e-6;
// Kern rectCut: Vieleck q minus konvexes Loch H (gegen den Uhrzeigersinn)
const clip=(P,f)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],fa=f(a),fb=f(b);if(fa>=0)o.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};
STX.polyCut=(q,Hp)=>{if(!q||q.length<3||!Hp||Hp.length<3)return[q];const bq=bbox(q),bh=bbox(Hp);if(bh[0]>=bq[2]||bh[2]<=bq[0]||bh[1]>=bq[3]||bh[3]<=bq[1])return[q];
 const Hc=area(Hp)<0?Hp.slice().reverse():Hp,out=[];let rest=q;const A0=Math.abs(area(q));
 for(let i=0;i<Hc.length&&rest.length>=3;i++){const a=Hc[i],b=Hc[(i+1)%Hc.length],e=sub(b,a),f=p=>-cr(e,sub(p,a)),g=p=>cr(e,sub(p,a));
  const piece=clip(rest,f);if(piece.length>=3&&Math.abs(area(piece))>1e-4)out.push(piece);rest=clip(rest,g)}
 const At=out.reduce((s,p)=>s+Math.abs(area(p)),0);if(Math.abs(At-A0)<1e-4)return[q];return out};
// Umriss der Vereinigung konvexer Vielecke (ohne innere Linien): Kantenstücke, die nicht in einem anderen Vieleck liegen
STX.holeSvg=(R,wd,col)=>{const P=R.map(b=>b.poly||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]).map(p=>area(p)<0?p.slice().reverse():p);let d='';
 const inOther=(q,j)=>P.some((Q,k)=>k!==j&&inside(q,Q));
 P.forEach((Q,j)=>{for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],l=len(sub(b,a));if(l<1e-6)continue;const u=mul(sub(b,a),1/l),no=[u[1],-u[0]],n=Math.max(1,Math.ceil(l/.05));let run=null;
  for(let k=0;k<=n;k++){const t=Math.min(1,k/n),q=add(a,mul(sub(b,a),t)),on=!inOther(add(q,mul(no,.004)),j);if(on&&!run)run=q;if((!on||k===n)&&run){const e=on?q:add(a,mul(sub(b,a),Math.max(0,(k-1)/n)));if(len(sub(e,run))>1e-4){const p1=SP(run),p2=SP(e);d+=`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}`}run=null}}}});
 return d?`<path d="${d}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="square" pointer-events="none" data-t3loch="1"/>`:''};

C.treppe3={layout,place,faces,cornerAt,rtStart,alStart,get RT(){return RT},get AL(){return AL},get PV(){return PV},hull,grow,polyCut:STX.polyCut};
