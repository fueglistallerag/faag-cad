// mod:fang2 – Fang an bestehenden Wänden, Treppe zwischen Wänden, Drehen/Spiegeln sofort, Wände verbinden (Christian 21.12.2026)
// 1. Winkelfang an Wänden: beim Wandzeichnen rasten die Richtungen der Wände in der Nähe ein,
//    parallel (∥) und rechtwinklig (⟂), mit gestrichelter Fluchtlinie. Geht vor den festen 15°-Schritten. Alt = frei.
//    Trifft die Richtung eine Wandkante/Spur, endet die Linie genau dort (Schnittpunkt).
// 2. Treppe zwischen zwei Wänden: Richtung der Wand, an der sie liegt; Breite = Lichtmass roh (engste Stelle) − 2 × Fuge.
//    Eigenschaften: wo die Breite gemessen wird. Nicht parallele Wände: Meldung mit Winkel.
// 3. Drehen: Winkel eintippen + Enter oder Knopf «Drehen» dreht sofort um die Mitte; «Drehpunkt …» nur bei Bedarf.
//    Spiegeln: Knopf spiegelt sofort an der Mitte (senkrechte Achse), «↕» waagrecht, «Achse …» zwei Punkte.
//    Danach schliessen gedrehte/gespiegelte Wände wieder an ihre Nachbarn (Ecke/T).
// 4. Verbinden: zwei Wände nacheinander anklicken (oder mit Shift wählen) → «Verbinden» am Element und rechts.
//    Verlängert/stutzt beide bis Ecke/T (wie AutoCAD Abrunden R0), Radius eintippen → Bogenecke. TR/«stutzen» mit zwei
//    gewählten Wänden macht dasselbe.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,ORANGE='#e8590c',BLAU='#0a84ff',FUGE=.02;
const esc=s=>C.esc(String(s)),fm=v=>C.fm(v),r6=v=>Math.round(v*1e9)/1e9/* mod:genau */;
const normA=a=>((a%360)+540)%360-180;
const fmA=d=>{let x=((d%360)+360)%360;x=Math.round(x*10)/10;if(x>=360)x=0;return x+'°'};
const inPlan=()=>C.viewMode==='plan'&&!C.blatt;
const winfo=w=>C.infC.get(w.id)||C.info(w);
function xInf(a,u,b,v){const den=cr(u,v);if(Math.abs(den)<1e-9)return null;const t=cr(sub(b,a),v)/den;return add(a,mul(u,t))}
function segDist(p,a,b){const d=sub(b,a),dd=dot(d,d)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),d)/dd));return dist(p,add(a,mul(d,t)))}

/* ================= 1. Richtungsfang an Wänden ================= */
// Kandidaten: Wände im aktuellen Geschoss in der Nähe von Start oder Cursor (gerade Wände und Bogenstücke ausgenommen)
// Bezugsrichtung einer Wand: steht eine Innenwand selbst nur fast ∥/⟂ (bis 3°) zur Aussenwand, an der sie hängt, gilt die Aussenwand. Sonst
// erbt jede neue Wand den Fehler der alten (Christian 26.12.2026: «öfters mal nicht 90°»).
function bezug(w){const I=winfo(w),A=C.aussenmass,ich={w,u:I.u,r:1};if(!A||!A.isAW)return ich;if(A.isAW(w))return{w,u:I.u,r:2};let b=null;
 for(const o of C.M.walls){if(o===w||o.lv!==w.lv||o.arc||o.bg||!A.isAW(o))continue;const O=winfo(o);if(O.L<.3)continue;
  const nah=['a','b'].some(k=>segDist(w[k],o.a,o.b)<O.T/2+.03||segDist(o[k],w.a,w.b)<I.T/2+.03);if(!nah)continue;
  const s=Math.min(Math.abs(cr(I.u,O.u)),Math.abs(dot(I.u,O.u))),df=Math.asin(Math.min(1,s))/DEG;if(df<=(C.winkelTol||.005))return ich;if(df<=3&&(!b||df<b.df))b={w:o,u:O.u,r:1,df}}
 return b||ich}
let LAST=null;// letzter Richtungsfang (für die Anzeige)
function richtungen(a,q){const lv=C.M.cur,R=Math.max(8,60/C.pv.s),out=[];
 for(const w of C.M.walls){if(w.lv!==lv||w.arc||w.bg)continue;const L=dist(w.a,w.b);if(L<.3)continue;
  const d=Math.min(segDist(a,w.a,w.b),segDist(q,w.a,w.b));if(d>R)continue;const B=bezug(w);out.push({w:B.w,u:B.u,d})}
 for(const f of H.f2Richt||[])f(a,q,out);
 return out}
// a = Startpunkt, s = Fangergebnis am Cursor; liefert Fangergebnis oder null
function richt(a,s,e,raw){if(!C.M||!inPlan()||(e&&e.altKey)||!s||!s.p)return null;const cp=raw||s.p;
 const v=sub(cp,a),L=len(v);if(L<.08)return null;const an=Math.atan2(v[1],v[0])/DEG;
 const Lpx=L*C.pv.s,tol=Math.min(4,Math.max(1.5,Math.atan2(16,Lpx)/DEG));
 let best=null;
 for(const c of richtungen(a,cp)){const b0=Math.atan2(c.u[1],c.u[0])/DEG;
  for(let k=0;k<4;k++){const b=b0+k*90,df=Math.abs(normA(an-b));if(df>tol)continue;const sc=df+c.d*.02+(k%2?.05:0);if(!best||sc<best.sc)best={sc,b,w:c.w,par:k%2===0,df}}}
 if(!best)return null;
 const u=[Math.cos(best.b*DEG),Math.sin(best.b*DEG)];
 let q=null,extra='';
 if(s.fang&&(s.edge||s.track)){const ln=s.edge?s.edge:{a:s.track[0][0],b:s.track[0][1]};const X=xInf(a,u,ln.a,nrm(sub(ln.b,ln.a)));
  if(X&&dot(sub(X,a),u)>0&&dist(X,cp)<14/C.pv.s){q=X;extra=' · '+(s.lab||'Kante')}}
 if(!q){const g=C.gs?C.gs():.01,Ln=Math.round(dot(v,u)/g)*g;q=add(a,mul(u,Ln))}
 q=[r6(q[0]),r6(q[1])];
 const r={p:q,kind:null,fang:true,fk:best.par?'f2par':'f2perp',lab:(best.par?'∥ parallel':'⟂ rechtwinklig')+' zu Wand '+best.w.id+extra/* Christian 22.12.2026: keine Grad zur Waagrechten, der Winkel zur Wand steht am Bogen */,polar:[a,q],f2:{w:best.w,par:best.par,u,a}};
 LAST=r;return r}
// Punktfang (Ecke, Wandende) knapp neben ∥/⟂: eine Wand zwischen a und p stünde bis 3° schief, das ist nie gewollt (Christian 26.12.2026,
// Bad 88.9°: Ecke lag 5 cm neben dem rechten Winkel). Die Richtung gilt vor dem Punkt; die Wand endet auf der Achse der Wand, an der p liegt.
// Bezug sind nur Wände, die a oder p berühren; steht die Linie zu einer davon schon genau, bleibt der Punkt (Aussenwand geht vor). Alt = frei.
const SCHIEF=3,VERSATZ=.15;
function geradeAus(a,s,e,ohne){if(!C.M||!inPlan()||(e&&e.altKey)||!s||!s.p)return null;const p=s.p,v=sub(p,a),L=len(v);if(L<.3)return null;const an=Math.atan2(v[1],v[0])/DEG,tol0=C.winkelTol||.005;
 const ws=C.M.walls.filter(w=>w.lv===C.M.cur&&!w.arc&&!w.bg&&!w.vw&&!(ohne&&ohne.has(w.id))&&dist(w.a,w.b)>.3);let best=null,genau=0;
 for(const x of ws){const I=winfo(x),r=I.T/2+.03;if(Math.min(segDist(a,x.a,x.b),segDist(p,x.a,x.b))>r)continue;const B=bezug(x),w=B.w,b0=Math.atan2(B.u[1],B.u[0])/DEG;
  for(let k=0;k<4;k++){const b=b0+k*90,df=Math.abs(normA(an-b));if(df<=tol0){genau=Math.max(genau,B.r);continue}if(df>SCHIEF||L*Math.sin(df*DEG)>VERSATZ)continue;if(!best||B.r>best.r||B.r===best.r&&df<best.df)best={b,df,w,r:B.r,par:k%2===0}}}
 if(!best||genau>=best.r)return null;/* Aussenwand geht vor Innenwand */const u=[Math.cos(best.b*DEG),Math.sin(best.b*DEG)];let q=null;
 for(const w of ws){const I=winfo(w);if(Math.abs(cr(u,I.u))<.2||segDist(p,w.a,w.b)>.03)continue;const X=xInf(a,u,I.a,I.u);if(X&&dist(X,p)<VERSATZ*2&&(!q||dist(X,p)<dist(q,p)))q=X}
 if(!q)q=add(a,mul(u,dot(v,u)));q=[r6(q[0]),r6(q[1])];
 const r={p:q,kind:null,fang:true,fk:best.par?'f2par':'f2perp',lab:(best.par?'∥ parallel':'⟂ rechtwinklig')+' zu Wand '+best.w.id+' · Alt = genau auf den Punkt',polar:[a,q],f2:{w:best.w,par:best.par,u,a}};
 LAST=r;return r}
// Linie aus a durch das ganze Fenster
function infLine(a,u){const A=C.W2S(a),B=C.W2S(add(a,u)),d=nrm(sub(B,A)),R=(C.svg.clientWidth+C.svg.clientHeight)*2;return[sub(A,mul(d,R)),add(A,mul(d,R))]}
H.planDraw.push(lv=>{const sp=C.snapInfo;if(!sp||!sp.f2||!inPlan()||lv!==C.M.cur)return '';const {w,par,u,a}=sp.f2;
 const [A,B]=infLine(a,u),I=winfo(w),pa=C.W2S(w.a),pb=C.W2S(w.b);
 // Bezugswand hervorheben, Fluchtlinie, Zeichen ∥ / ⟂ an der Wand
 const m=C.W2S(add(I.a,mul(I.u,I.L/2))),q=C.W2S(sp.p);
 let o=`<g class="hint" pointer-events="none" data-f2fang="${par?'par':'perp'}">`+
  `<line x1="${pa[0]}" y1="${pa[1]}" x2="${pb[0]}" y2="${pb[1]}" stroke="${ORANGE}" stroke-width="3" opacity=".35"/>`+
  `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${ORANGE}" stroke-width="1" stroke-dasharray="6 4" opacity=".85"/>`;
 if(!par){// Fluchtlinie bis zur Wand und Winkelzeichen am Fusspunkt
  const F=xInf(a,u,I.a,I.u);if(F){const f=C.W2S(F),du=nrm(sub(C.W2S(add(F,u)),f)),dw=nrm(sub(C.W2S(add(F,I.u)),f)),s=9,sg=dot(sub(q,f),du)>=0?1:-1,d1=mul(du,sg*s),p1=add(f,d1),p2=add(p1,mul(dw,s)),p3=add(f,mul(dw,s));
   o+=`<path d="M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}L${p3[0]} ${p3[1]}" fill="none" stroke="${ORANGE}" stroke-width="1.6"/>`}}
 o+=`<rect x="${m[0]-11}" y="${m[1]-11}" width="22" height="22" rx="4" fill="${ORANGE}"/><text x="${m[0]}" y="${m[1]+5}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" font-family="${C.FONT}">${par?'∥':'⟂'}</text></g>`;
 return o});

/* ================= 2. Treppe zwischen zwei Wänden ================= */
// Flächen wie mod/treppe3 (je Wand zwei Seiten), hier mit Abstand und Überdeckung
function faces(lv){const out=[];for(const w of C.M.walls){if(w.lv!==lv||w.arc||w.bg)continue;const I=winfo(w);if(!I||I.L<.05)continue;const d0=Math.min(...I.d),d1=Math.max(...I.d);
 for(const [d,s] of [[d0,-1],[d1,1]])out.push({w,I,P:add(I.a,mul(I.n,d)),u:I.u,n:mul(I.n,s)})}return out}
const fD=(F,p)=>dot(sub(p,F.P),F.n),fT=(F,p)=>dot(sub(p,F.P),F.u);
// r = {st,k} aus treppe3.layout; outl = Umriss-Funktion; ROTK = Drehung
function trLayout(r,p,outl){try{
 const st=r.st,d=nrm(st.dir);if(r.k==='ecke'&&r.K)return r;
 const O0=outl(st),c0=O0.reduce((s,q)=>add(s,mul(q,1/O0.length)),[0,0]);
 // Wand A: Fläche parallel zur Laufrichtung, nächste zur Treppenmitte
 const FS=faces(st.lv).filter(F=>Math.abs(cr(F.u,d))<Math.sin(6*DEG)&&fD(F,c0)>-.05);
 const inRun=(F,O)=>{const ts=O.map(q=>fT(F,q));return Math.max(...ts)>-.01&&Math.min(...ts)<F.I.L+.01};
 let A=null;for(const F of FS){const dd=fD(F,c0);if(dd>2.2||!inRun(F,O0))continue;if(!A||dd<A.dd)A={F,dd}}
 if(!A)return r;
 // Gegenwand B: Fläche schaut zur Treppe, auf der anderen Seite, ungefähr parallel (bis 6°)
 let B=null;for(const F of FS){if(F.w===A.F.w)continue;if(dot(F.n,A.F.n)>-.99)continue;const dd=fD(F,c0);if(dd<0||dd>2.2||!inRun(F,O0))continue;if(!B||dd<B.dd)B={F,dd}}
 if(!B)return r;
 // Richtung genau nach Wand A, Lauf entlang der Wand (Vorzeichen wie bisher)
 const ua=dot(A.F.u,d)>=0?A.F.u:mul(A.F.u,-1);st.dir=[...ua];
 // Lichtmass an der engsten Stelle über die Lauflänge
 let O=outl(st);const ts=O.map(q=>fT(A.F,q)),t0=Math.min(...ts),t1=Math.max(...ts);let lm=1e9;
 for(let i=0;i<=8;i++){const t=t0+(t1-t0)*i/8,P=add(A.F.P,mul(A.F.u,t)),X=xInf(P,A.F.n,B.F.P,B.F.u);if(X)lm=Math.min(lm,dist(P,X))}
 if(!(lm>.5&&lm<2.4))return r;
 const fu=FUGE,w=Math.floor((lm-2*fu)*1000+1e-6)/1000;
 // Breite der Treppe: Umrissbreite quer zur Laufrichtung soll w sein (Wangen eingeschlossen)
 const qn=A.F.n;const breite=P=>{const v=P.map(q=>dot(q,qn));return Math.max(...v)-Math.min(...v)};
 const b0=breite(O);if(b0>0)st.w=+(st.w*w/b0).toFixed(4);else st.w=w;
 O=outl(st);if(Math.abs(breite(O)-w)>.002)st.w=+(st.w+(w-breite(O))).toFixed(4);
 O=outl(st);
 // an Wand A mit Fuge legen
 const gA=Math.min(...O.map(q=>fD(A.F,q)));st.a=add(st.a,mul(A.F.n,fu-gA));
 const wn=Math.abs(Math.asin(Math.max(-1,Math.min(1,cr(A.F.u,B.F.u)))))/DEG;
 st.bm={lm:+lm.toFixed(4),fuge:fu,wA:A.F.w.id,wB:B.F.w.id,schief:+wn.toFixed(2)};
 r.k='zwischen';r.f2={A:A.F,B:B.F,lm,w,schief:wn};
 }catch(_){}return r}
H.propsAdd.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='stair'||C.treppenloch&&C.treppenloch.an())return'';const b=el.bm;
 if(!b)return `<p class="sub" data-f2breite>Breite = Stufenlänge aussen über die Wangen (Umriss der Treppe). Zwischen zwei Wänden gesetzt: Lichtmass roh − 2 × 2 cm Fuge.</p>`;
 return `<p class="sub" data-f2breite>Breite gemessen: Lichtmass roh zwischen Wand ${esc(b.wA)} und ${esc(b.wB)} (engste Stelle) ${fm(b.lm)} m − 2 × ${Math.round(b.fuge*100)} cm Fuge = ${fm(b.lm-2*b.fuge)} m${Math.abs(el.w-(b.lm-2*b.fuge))>.0015&&(!el.fx||el.fx.form==='gerade'||el.fx.form==='L')?`. Von Hand: ${fm(el.w)} m, zusammen ${Math.round((b.lm-el.w)*1000)/10} cm Luft zu den Wänden`:' = Treppe aussen'}.${b.schief>.05?` <b style="color:#b42318">Die Wände sind nicht parallel (${(Math.round(b.schief*10)/10)}°)</b> – Treppe folgt Wand ${esc(b.wA)}.`:''}</p>`});

/* ================= 3. Drehen / Spiegeln sofort, Wände wieder schliessen ================= */
// Anschlüsse merken: je bewegte Wand und Ende die Nachbarn (Ecke = Endpunkte gleich, T = Ende auf der Achse der anderen)
function anschluesse(ids){const S=new Set(ids),out=[],lv=C.M.cur;C.joints();
 const mov=C.M.walls.filter(w=>S.has(w.id)&&!w.arc&&!w.bg);
 for(const m of mov){const MI=winfo(m);for(const o of C.M.walls){if(S.has(o.id)||o.lv!==m.lv||o.arc||o.bg)continue;const OI=winfo(o);
  for(const k of ['a','b']){
   let L=null;for(const j of ['a','b'])if(dist(m[k],o[j])<.02)L=j;
   if(L){out.push({t:'L',m,k,o,j:L});continue}
   const r=sub(m[k],OI.a),al=dot(r,OI.u),pp=Math.abs(cr(OI.u,r));if(pp<=OI.T/2+MI.T/2+.02&&al>-.02&&al<OI.L+.02&&Math.abs(cr(OI.u,MI.u))>.2)out.push({t:'T',m,k,o})}
  for(const j of ['a','b']){if(out.some(x=>x.o===o&&x.j===j))continue;const r=sub(o[j],MI.a),al=dot(r,MI.u),pp=Math.abs(cr(MI.u,r));
   if(pp<=MI.T/2+OI.T/2+.02&&al>-.02&&al<MI.L+.02&&Math.abs(cr(OI.u,MI.u))>.2)out.push({t:'T2',m,o,j})}}}
 return out}
// Wandende setzen, Öffnungen bleiben an ihrer Stelle
function setEnd(w,k,P){P=[r6(P[0]),r6(P[1])];if(k==='a'){const u=nrm(sub(w.b,w.a)),da=dot(sub(P,w.a),u);C.M.open.forEach(o=>{if(o.wall===w.id)o.t-=da})}w[k]=P;
 // mod/stummel.js darf ein bewusst geschlossenes Ende beim nächsten Speichern nicht wieder kürzen
 if(C.stummel)(C.stummel.zu=C.stummel.zu||new Set()).add(w)}
// Knoten mit mehreren Wänden (drei oder mehr Enden an einem Punkt): nur EIN Paar trifft sich neu, die übrigen bleiben an ihrer Wand.
// Ein Ende, an dem noch andere hängen, darf darum nur länger werden, nie kürzer. Gewählt wird das Paar, das am wenigsten verlängert.
function knoten(L){const kn=[];for(const c of L){const g=kn.find(g=>g.some(x=>(x.m===c.m&&x.k===c.k)||(x.o===c.o&&x.j===c.j)));if(g)g.push(c);else kn.push([c])}
 let n=0;for(const g of kn){const ms=new Set(g.map(c=>c.m)).size,os=new Set(g.map(c=>c.o)).size;let best=null;
  for(const c of g){const MI=C.info(c.m),OI=C.info(c.o),X=xInf(c.m.a,MI.u,c.o.a,OI.u);if(!X||dist(X,c.m[c.k])>4)continue;
   const lang=(w,k)=>dot(sub(X,w[k]),nrm(sub(w[k],w[k==='a'?'b':'a'])));// > 0 = Ende muss länger werden
   const lm=lang(c.m,c.k),lo=lang(c.o,c.j),v=(ms>1?Math.max(0,lm):0)+(os>1?Math.max(0,lo):0);
   if(!best||v<best.v-1e-6||(v<best.v+1e-6&&dist(X,c.m[c.k])<best.d))best={c,X,v,d:dist(X,c.m[c.k]),lm,lo}}
  if(!best)continue;const {c,X,lm,lo}=best;if(ms<2||lm>0)setEnd(c.m,c.k,X);if(os<2||lo>0)setEnd(c.o,c.j,X);n++}
 return n}
function schliessen(list){
 // hängt das Ende zugleich an einer durchlaufenden Wand (T), gilt diese; die anderen Enden bleiben dort, wo sie sind
 const L=list.filter(c=>c.t==='L'&&!list.some(x=>x.t==='T'&&x.m===c.m&&x.k===c.k));let n=knoten(L);
 for(const c of list){if(c.t==='L')continue;const MI=C.info(c.m),OI=C.info(c.o),X=xInf(c.m.a,MI.u,c.o.a,OI.u);if(!X)continue;
  if(c.t==='T'){if(dist(X,c.m[c.k])>4)continue;setEnd(c.m,c.k,X);n++}
  else if(c.t==='T2'){if(dist(X,c.o[c.j])>4)continue;setEnd(c.o,c.j,X);n++}}
 for(const w of C.M.walls){const L=dist(w.a,w.b);C.M.open=C.M.open.filter(o=>o.wall!==w.id||(o.t-o.w/2>-.001&&o.t+o.w/2<L+.001))}
 return n}
function selIds(){const s=C.hl.size?[...C.hl]:C.sel?[C.sel]:[];return s.filter(id=>C.findAny(id)&&id!=='PK'&&id!=='DACH'&&C.kindOf(id)!=='open')}
function mitte(ids){if(ids.length===1&&C.kindOf(ids[0])==='stair'&&C.treppe2)return C.treppe2.mitte(C.findAny(ids[0]));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const P=[];
 for(const id of ids){const e=C.findAny(id),k=C.kindOf(id);if(k==='wall')P.push(e.a,e.b);else if(k==='stair'){try{P.push(...C.STX.shape(e).outline)}catch(_){P.push(e.a)}}else if(e.poly)P.push(...e.poly);else if(e.pts)P.push(...e.pts);else if(e.p)P.push(e.p);else if(e.a)P.push(e.a);if(e.b&&k!=='wall'&&Array.isArray(e.b))P.push(e.b)}
 for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}return x0<=x1?[(x0+x1)/2,(y0+y1)/2]:null}
function dreh(an,c){const ids=selIds();if(!ids.length)return 'Zuerst Bauteile wählen.';if(!an)return 'Winkel 0° – nichts gedreht.';
 const A=anschluesse(ids);c=c||mitte(ids);const r=C.fang.opDreh(an,c);const n=schliessen(A);if(n){C.refitRooms=true;C.commit()}
 return r+(n?' Anschlüsse wieder geschlossen ('+n+').':'')}
function spiegel(axDeg){const ids=selIds();if(!ids.length)return 'Zuerst Bauteile wählen.';const c=mitte(ids),tr=ids.length===1&&C.kindOf(ids[0])==='stair'?C.treppe2.achse(C.findAny(ids[0]),C.schirm.winkel(axDeg))*DEG:null,k=tr!=null?[Math.cos(tr),Math.sin(tr)]/* mod:treppe2 längs oder quer zur Treppe */:C.schirm.zuModell([Math.cos(axDeg*DEG),Math.sin(axDeg*DEG)]);
 const A=anschluesse(ids),copy=!!(document.getElementById('fx_k')||{}).checked;const r=C.fang.opSpiegel(c,add(c,k),copy);const n=copy?0:schliessen(A);if(n){C.refitRooms=true;C.commit()}
 return r.replace(/\.$/,'')+' an der Mitte ('+(axDeg===90?'senkrechte':'waagrechte')+' Achse).'+(n?' Anschlüsse wieder geschlossen ('+n+').':'')}
// Knöpfe im Feld «Bearbeiten» (mod/fang.js) übernehmen: sofort statt Punkt klicken
function fxbarUmbau(){const b=document.getElementById('fxbar');if(!b||b.dataset.f2)return;b.dataset.f2='1';
 const d=b.querySelector('[data-fx="dreh"]');if(d){d.title='Drehen mit der Maus: rastet bei 45°/90° und parallel zu Wänden und Parzelle, Winkel tippen + Enter (Enter im Winkelfeld dreht sofort)';
  const w=b.querySelector('#fx_w');if(w){const row=w.parentElement;row.insertAdjacentHTML('beforeend',`<button class="ib" data-f2fx="drehpkt" title="Drehpunkt im Plan klicken (rastet an Ecken und Wandfluchten)" style="margin:0;flex:none">Drehpunkt …</button>`)}}
 const s=b.querySelector('[data-fx="spiegeln"]');if(s){s.title='Spiegelt sofort an der Mitte (senkrechte Achse)';s.parentElement.insertAdjacentHTML('beforeend',`<button class="ib" data-f2fx="spw" title="an der waagrechten Achse durch die Mitte" style="margin:0;flex:none">↕</button><button class="ib" data-f2fx="spa" title="Achse aus zwei Punkten klicken" style="margin:0;flex:none">Achse …</button>`)}
 const p=b.querySelector('p.sub:last-child');if(p)p.textContent='Drehen/Spiegeln wirken sofort an der Mitte; Wände schliessen danach wieder an. Winkel tippen + Enter dreht. Andere Knöpfe: dann im Plan klicken, Esc bricht ab.'}
H.refresh.push(()=>{fxbarUmbau();verbBox()});
H.start.push(()=>{const P=document.getElementById('props');
 document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-fx="dreh"],[data-fx="spiegeln"],[data-f2fx]');if(!t||!t.closest('#props,#fxbar'))return;/* Minileiste #fxbar liegt ausserhalb von #props */
  if(t.dataset.fx==='dreh'){e.stopImmediatePropagation();e.preventDefault();/* Christian 22.12.2026: Symbol startet freies Drehen mit der Maus (Enter im Winkelfeld dreht wie bisher sofort) */const ids=selIds();if(!ids.length){C.say('Zuerst etwas wählen.');return}C.kontext.startRot(ids,{auto:true});setTimeout(()=>{const a=document.activeElement;if(a&&a.blur&&a.closest&&a.closest('#props,#fxbar'))a.blur()},0);return}
  if(t.dataset.fx==='spiegeln'){e.stopImmediatePropagation();e.preventDefault();C.say(spiegel(90));return}
  const k=t.dataset.f2fx;
  if(k==='drehpkt'){C.fang.fxStart('dreh');DPKT=selIds();C.say('Drehpunkt anklicken – rastet an Ecken und Wandfluchten. Esc bricht ab.');return}
  if(k==='spw'){C.say(spiegel(0));return}
  if(k==='spa'){C.fang.fxStart('spiegeln');return}
  if(k==='verb'){const r=+((document.getElementById('f2rad')||{}).value||0);C.say(verbinden(PAIR,isNaN(r)?0:r/100));return}},true);
 P.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='fx_w'){e.preventDefault();e.stopPropagation();const v=C.numv(e.target.value);if(!isNaN(v))C.say(dreh(v))}
  if(e.target.id==='f2rad'){e.preventDefault();e.stopPropagation();const r=C.numv(e.target.value||'0');C.say(verbinden(PAIR,isNaN(r)?0:r/100))}},true);
});
// Drehpunkt per Klick: nach dem Drehen durch mod/fang.js Anschlüsse schliessen
let DPKT=null,DPA=null;
H.down.unshift((e,p)=>{if(DPKT&&C.fang.FX&&C.fang.FX.op==='dreh'&&e.button===0){DPA=anschluesse(DPKT);DPKT=null;setTimeout(()=>{if(DPA){const n=schliessen(DPA);DPA=null;if(n){C.refitRooms=true;C.commit();C.say('Gedreht. Anschlüsse wieder geschlossen ('+n+').')}}},0)}return false});
H.keys.unshift((e,k)=>{if(k==='escape'){DPKT=null;if(PAIR){PAIR=null;C.renderPlan()}}return false});

/* ================= 4. Zwei Wände verbinden ================= */
let PAIR=null,LSEL=null;
function paarAktuell(){const h=[...C.hl].filter(id=>C.kindOf(id)==='wall');if(h.length===2&&C.hl.size===2)return h;
 if(PAIR&&PAIR.every(id=>C.findAny(id))&&C.sel===PAIR[1])return PAIR;return null}
H.refresh.push(()=>{// zwei Wände kurz nacheinander angeklickt
 const s=C.sel&&C.kindOf(C.sel)==='wall'&&!C.hl.size?C.sel:null,now=Date.now();
 if(s&&LSEL&&LSEL.id!==s&&now-LSEL.t<5000&&C.findAny(LSEL.id))PAIR=[LSEL.id,s];else if(!s||(PAIR&&PAIR[1]!==s))PAIR=null;
 if(s&&(!LSEL||LSEL.id!==s))LSEL={id:s,t:now};if(!s&&!C.hl.size)LSEL=null;
 const h=[...C.hl].filter(id=>C.kindOf(id)==='wall');if(h.length===2&&C.hl.size===2)PAIR=h});
function verbPlan(ids){const [w1,w2]=ids.map(C.findAny);if(!w1||!w2||w1.arc||w2.arc)return null;const I1=C.info(w1),I2=C.info(w2);
 if(Math.abs(cr(I1.u,I2.u))<.02)return{err:'Die Wände sind parallel – nichts zu verbinden.'};
 const X=xInf(w1.a,I1.u,w2.a,I2.u);
 const art=(w,I)=>{const t=dot(sub(X,w.a),I.u),m=Math.max(I.T,.05);if(t>m&&t<I.L-m)return{innen:true,t};return{innen:false,k:dist(X,w.a)<dist(X,w.b)?'a':'b',t}};
 return{w1,w2,I1,I2,X,A1:art(w1,I1),A2:art(w2,I2)}}
function verbinden(ids,rad){ids=ids||paarAktuell();if(!ids||ids.length!==2)return 'Zwei Wände wählen: nacheinander anklicken oder mit Shift.';
 const V=verbPlan(ids);if(!V)return 'Bogenwände lassen sich so nicht verbinden.';if(V.err)return V.err;const {w1,w2,I1,I2,X,A1,A2}=V;
 if(A1.innen&&A2.innen)return 'Die Wände kreuzen sich schon.';
 if(dist(X,w1.a)>60)return 'Der Schnittpunkt liegt zu weit weg.';
 if(rad>0){if(A1.innen||A2.innen)return 'Bogenecke geht nur bei einer Ecke (zwei Wandenden).';
  const r=C.abrunden.runden(w1,null,w2,null,rad);if(!r.err)PAIR=null;return r.err||r.txt}// mod:abrunden (tangential, Dämmung auf der richtigen Seite)
 let n=0;if(!A1.innen){setEnd(w1,A1.k,X);n++}if(!A2.innen){setEnd(w2,A2.k,X);n++}
 for(const w of [w1,w2]){const L=dist(w.a,w.b);C.M.open=C.M.open.filter(o=>o.wall!==w.id||(o.t-o.w/2>-.001&&o.t+o.w/2<L+.001))}
 PAIR=null;C.refitRooms=true;C.commit();return n===2?'Wände zur Ecke verbunden (geschlossen).':'T-Anschluss: Wand bis an die andere geführt (geschlossen).'}
// Knopf am Element (im Plan) und rechts
H.planDraw.push(lv=>{if(!inPlan()||lv!==C.M.cur)return '';const ids=paarAktuell();if(!ids)return '';const V=verbPlan(ids);if(!V||V.err)return '';
 if(V.A1.innen&&V.A2.innen)return '';let P=C.W2S(V.X);const W=C.svg.clientWidth,Hh=C.svg.clientHeight;P=[Math.max(60,Math.min(W-60,P[0]+14)),Math.max(20,Math.min(Hh-30,P[1]-30))];
 const X=C.W2S(V.X);
 return `<g class="hint" data-f2verbx="1" style="cursor:pointer"><circle cx="${X[0]}" cy="${X[1]}" r="5" fill="none" stroke="${BLAU}" stroke-width="1.5" stroke-dasharray="2 2" pointer-events="none"/>`+
  `<rect data-f2verb="1" x="${P[0]}" y="${P[1]}" width="78" height="22" rx="11" fill="${BLAU}"/><text data-f2verb="1" x="${P[0]+39}" y="${P[1]+15}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff" font-family="${C.FONT}">Verbinden</text></g>`});
H.down.unshift((e,p)=>{if(e.button!==0||!e.target||!e.target.closest||!e.target.closest('[data-f2verb]'))return false;C.say(verbinden(paarAktuell(),0));return true});
function verbBox(){const P=document.getElementById('props');if(!P||P.querySelector('#f2verbbox'))return;const ids=paarAktuell();if(!ids)return;
 P.insertAdjacentHTML('afterbegin',`<div id="f2verbbox" style="margin:0 0 8px;padding:8px;border:1px solid #cfe3ff;border-radius:8px;background:#f2f8ff"><p class="ttl" style="font-size:13px;margin:0 0 4px">Wände ${esc(ids[0])} + ${esc(ids[1])}</p><div style="display:flex;gap:6px;align-items:center"><button class="ib" data-f2fx="verb" style="margin:0">Verbinden</button><input id="f2rad" type="number" placeholder="Radius" title="Radius in cm (leer = scharfe Ecke)" style="width:70px;flex:none"><span class="sub" style="margin:0">cm</span></div><p class="sub" style="margin:4px 0 0">Ecke oder T, geschlossen. Radius = Bogenecke.</p></div>`)}
// TR/«stutzen» mit zwei gewählten Wänden = verbinden; Befehl «verbinden [radius]»
H.commands.unshift((s)=>{let m;
 if(/^(stutzen|verlängern|stutzen\/verlängern|tr)$/.test(s)){if(C.abrunden&&C.hl.size===2&&[...C.hl].every(id=>C.kindOf(id)==='wall')){C.abrunden.start('stutzen');return ' '}/* mod:abrunden zwei gewählte Wände: immer zur Ecke, wie Revit */const ids=paarAktuell();if(ids)return verbinden(ids,0);return}
 if((m=s.match(/^(verbinden|abrunden)(?:\s+(?:r\s*)?(\d+(?:[.,]\d+)?)\s*(cm|m)?)?$/))){let r=m[2]?C.numv(m[2]):0;if(m[3]!=='m'&&r)r=r/100;if(m[1]==='abrunden'&&!paarAktuell()){C.abrunden.start('runden',m[2]?r:null);return 'Abrunden: zwei Wände anklicken, Radius '+C.fmMm(C.abrunden.R)+' m.'}return verbinden(null,m[1]==='abrunden'&&!m[2]?C.abrunden.R:r)}});

C.fang2={richt,geradeAus,richtungen,trLayout,dreh,spiegel,verbinden,anschluesse,schliessen,mitte,get PAIR(){return PAIR},get LAST(){return LAST}};
