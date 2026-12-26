// mod:winkel – Winkel vermassen (Christian 22.12.2026: «Den Winkel kann ich nicht messen oder vermassen»).
// Kein neues Werkzeug: im Werkzeug «Vermassen» nacheinander zwei Linien anklicken (Wandkante/-achse, Parzellengrenze, Nachbargrenze,
// Strassenrand, Baulinie, Hilfs-/Referenzlinie):
//  · schräg  → Winkelmass: Bogen mit Gradzahl («20.0°») in dem Sektor, wo die Maus steht; Klick oder Enter setzt es.
//  · parallel (< 0.5°) → Abstandsmass (Kettenmass rechtwinklig zwischen den Linien).
//  · Punkt gefangen (Ecke, Fenster, Mitte) → Punkt-zu-Punkt-Mass wie bisher; eine Wand allein → ganze Wand wie bisher.
// Winkelmasse sind Elemente (C.M.angs, Id MW…): gespeichert, Rückgängig, Entf, Shift-Auswahl, Bogen ziehen (Radius/Sektor).
// Assoziativ: Bezüge (Wand-Id + Kante/Achse, Parzellenkante …) werden bei jedem Speichern neu gelesen; fehlt ein Bezug, bleibt
// das Mass an der letzten Lage (el.L).
// Messen: zwei Punkte auf zwei Linien (nicht nur Wände) zeigen den Winkel.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,PAR=Math.sin(0.5*DEG);
// Bis TOL (Grad) neben 90° oder 180° gilt ein Winkel als genau: das ist Rechengenauigkeit. Alles andere ist schief und wird angeschrieben, nie als
// «90.0°», sondern mit zwei Stellen (Christian 26.12.2026: «Wenn 90 Grad keine Anzeichnung, alles andere wird vermasst»). Dieselbe Grenze: C.winkelTol.
const TOL=.005,zahl=v=>{const t=v.toFixed(1),r=+t;if((r===90||r===180||r===0)&&Math.abs(v-r)>TOL){const z=v.toFixed(2);return +z===r?(r+Math.sign(v-r)*.01).toFixed(2):z}return t};C.winkelTol=TOL;
const fg=v=>zahl(v)+'°';
const f1=v=>(+v).toFixed(1);

/* ---------- Daten ---------- */
C.KINDS.push('angs');C.XK.push({k:'angs',pre:'MW',name:'Winkelmasse'});
H.start.push(()=>{const M=C.M;if(M.store&&!M.store.angs)M.store.angs=[];if(!M.angs)M.angs=M.store?M.store.angs:[]});
const angs=()=>C.M.angs||[];

/* ---------- Linien, die man anklicken kann ---------- */
const G=()=>C.GEL&&C.GEL.G?C.GEL.G():null;
function grundLv(){const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);return(L.find(l=>Math.abs(l.z)<0.01)||L.find(l=>l.z+l.h>0.05)||L[0]||{}).id}
const RK=r=>r.k+':'+[r.id,r.i,r.j,r.f,r.sd].filter(x=>x!==undefined).join(':');
function linien(lv){const L=[],M=C.M;try{C.joints()}catch(_){}
 for(const w of M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w);if(!I)continue;const E=C.J&&C.J.get(w.id),n=I.ly.length;
  let f0,f1;if(E&&E[0]&&E[0].lay&&E[1]&&E[1].lay){f0=[C.pt(I,E[0].lay[0][0],I.d[0]),C.pt(I,E[1].lay[0][0],I.d[0])];f1=[C.pt(I,E[0].lay[n-1][1],I.d[n]),C.pt(I,E[1].lay[n-1][1],I.d[n])]}
  else{f0=[C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0])];f1=[C.pt(I,0,I.d[n]),C.pt(I,I.L,I.d[n])]}
  L.push({a:f0[0],b:f0[1],ref:{k:'w',id:w.id,f:0},name:'Wandkante'},{a:f1[0],b:f1[1],ref:{k:'w',id:w.id,f:1},name:'Wandkante'},{a:w.a,b:w.b,ref:{k:'w',id:w.id,f:'a'},name:'Wandachse',ax:1})}
 const g=G();
 if(g&&g.o&&lv===grundLv()){const P=g.parz||[];if(P.length>2)for(let i=0;i<P.length;i++)L.push({a:P[i],b:P[(i+1)%P.length],ref:{k:'p',i},name:'Parzellengrenze'});
  (g.nb||[]).forEach((nb,j)=>{const Q=nb.poly||[];if(Q.length>2)for(let i=0;i<Q.length;i++)L.push({a:Q[i],b:Q[(i+1)%Q.length],ref:{k:'nb',j,i},name:'Nachbargrenze'})});
  (g.strL||[]).forEach((s,j)=>{const Q=s.p||[],h=(s.b||4)/2;for(let i=0;i+1<Q.length;i++){const u=nrm(sub(Q[i+1],Q[i])),n=[-u[1],u[0]];for(const sd of [1,-1])L.push({a:add(Q[i],mul(n,h*sd)),b:add(Q[i+1],mul(n,h*sd)),ref:{k:'s',j,i,sd},name:'Strassenrand'})}})}
 for(const b of M.baul||[]){const Q=b.p||[];for(let i=0;i+1<Q.length;i++)L.push({a:Q[i],b:Q[i+1],ref:{k:'b',id:b.id,i},name:b.n||'Baulinie'})}
 for(const h of M.hlines||[])if(h.lv===lv)L.push({a:h.a,b:h.b,ref:{k:'h',id:h.id},name:'Hilfslinie',inf:true});
 for(const x of M.refl||[])if(x.a&&x.b&&(!x.lv||x.lv===lv))L.push({a:x.a,b:x.b,ref:{k:'r',id:x.id},name:'Referenzlinie',inf:true});
 for(const [i,k] of ((C.messen&&C.messen.rohre())||{kanten:[]}).kanten.entries())L.push({a:k[0],b:k[1],ref:{k:'ro',i},name:'Rohrkante'});// mod:messen Rohre der Kanalisation, nur für Abstände
 for(const l of L)l.key=RK(l.ref);
 return L.filter(l=>dist(l.a,l.b)>1e-4)}
function foot(p,l){const d=sub(l.b,l.a),dd=dot(d,d)||1e-12;let t=dot(sub(p,l.a),d)/dd;if(!l.inf)t=Math.max(0,Math.min(1,t));return{q:add(l.a,mul(d,t)),t}}
// Linie unter der Maus (Bildschirm-Toleranz 8 px); Wandkanten vor Achsen
function pick(p,ohne,lv){const tol=8/C.pv.s;let best=null;
 for(const l of linien(lv||C.M.cur)){if(l.key===ohne)continue;const f=foot(p,l),d=dist(f.q,p)+(l.ax?tol*.35:0);if(d<tol&&(!best||d<best.d))best={l,q:f.q,d}}
 return best}
// Punktfang (Ecke, Öffnung, Mitte) hat Vorrang vor der Linie – nur der Fusspunkt auf der Linie selbst zählt als «Linie»
function istPunkt(p,l){let sn=null;try{sn=C.snapPoint(p,{faces:true})}catch(_){}if(!sn||sn.kind!=='pt')return false;
 const f=foot(p,l),tol=10/C.pv.s;if(dist(sn.p,f.q)>2e-3)return true;return dist(sn.p,l.a)<tol||dist(sn.p,l.b)<tol}
function lineOf(ref,lv){const k=RK(ref);return linien(lv).find(l=>l.key===k)||null}

/* ---------- Geometrie ---------- */
function xInf(a1,u1,a2,u2){const den=cr(u1,u2);if(Math.abs(den)<1e-9)return null;const t=cr(sub(a2,a1),u2)/den;return add(a1,mul(u1,t))}
// Sektor aus Mauspunkt: schiefwinklige Koordinaten v = α·u1 + β·u2
function sektor(L1,L2,m){const u1=nrm(sub(L1[1],L1[0])),u2=nrm(sub(L2[1],L2[0])),X=xInf(L1[0],u1,L2[0],u2);if(!X)return null;const v=sub(m,X),den=cr(u1,u2);
 const al=cr(v,u2)/den,be=cr(u1,v)/den;return{X,s:[al<0?-1:1,be<0?-1:1],rad:Math.max(len(v),.05)}}
function geo(L1,L2,s,rad){const u1=nrm(sub(L1[1],L1[0])),u2=nrm(sub(L2[1],L2[0])),X=xInf(L1[0],u1,L2[0],u2);if(!X)return null;
 const d1=mul(u1,s[0]),d2=mul(u2,s[1]);const t1=Math.atan2(d1[1],d1[0]);let dt=Math.atan2(d2[1],d2[0])-t1;while(dt>Math.PI)dt-=2*Math.PI;while(dt<-Math.PI)dt+=2*Math.PI;
 return{X,d1,d2,t1,dt,rad,wert:Math.abs(dt)/DEG}}
function lagen(el,lv){const out=[];for(let i=0;i<2;i++){const l=lineOf(el.r[i],lv||el.lv);out.push(l?{L:[l.a,l.b],inf:!!l.inf,ok:true}:{L:el.L[i],inf:false,ok:false})}return out}
function wertOf(el){const P=lagen(el);const g=geo(P[0].L,P[1].L,el.s,el.rad);return g?g.wert:null}

/* ---------- Darstellung (wie die Kettenmasse: Stift .13, Hilfslinien .1, Schrift 2.2 mm) ---------- */
function angSvg(g,P,c,id,live){const W=C.W2S,lw=C.lw,T=C.T,pm=C.pm,fs=Math.max(7,T(2.2));
 const pxR=g.rad*C.pv.s,n=Math.max(8,Math.min(72,Math.ceil(Math.abs(g.dt)*pxR/4)));const pts=[];
 for(let i=0;i<=n;i++){const t=g.t1+g.dt*i/n;pts.push(W(add(g.X,[Math.cos(t)*g.rad,Math.sin(t)*g.rad])))}
 const PS=pts.map(q=>f1(q[0])+','+f1(q[1])).join(' ');
 let o=`<polyline points="${PS}" fill="none" stroke="${c}" stroke-width="${lw(.13)}"/>`;
 // Hilfslinien, wo die Linie den Bogen nicht erreicht
 [g.d1,g.d2].forEach((d,i)=>{const E=add(g.X,mul(d,g.rad));const L=P[i].L;if(P[i].inf)return;const u=nrm(sub(L[1],L[0])),tE=dot(sub(E,L[0]),u),Lg=dist(L[0],L[1]);
  if(tE>=-1e-3&&tE<=Lg+1e-3)return;const Q=tE<0?L[0]:L[1],v=nrm(sub(E,Q));if(dist(E,Q)<pm(1.5))return;
  const a=W(add(Q,mul(v,pm(1.5)))),b=W(add(E,mul(v,pm(1.2))));o+=`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${lw(.1)}"/>`});
 // Endstriche schräg wie bei den Massen
 const tk=Math.max(2.5,T(1)*.9);[[pts[0],pts[1],g.d1],[pts[n],pts[n-1],g.d2]].forEach(([e,nb,d])=>{const tg=nrm(sub(nb,e)),rs=nrm(sub(W(add(g.X,mul(d,g.rad*1.01+1e-3))),e)),v=nrm(add(tg,rs));
  o+=`<line x1="${f1(e[0]-v[0]*tk)}" y1="${f1(e[1]-v[1]*tk)}" x2="${f1(e[0]+v[0]*tk)}" y2="${f1(e[1]+v[1]*tk)}" stroke="${c}" stroke-width="${lw(.25)}"/>`});
 // Gradzahl ausserhalb des Bogens, tangential, lesbar
 const tm=g.t1+g.dt*(g.f||.5)/* mod:innenmass: Zahl weicht dem Bogen entlang aus */,M0=W(add(g.X,[Math.cos(tm)*g.rad,Math.sin(tm)*g.rad])),Xs=W(g.X),out=nrm(sub(M0,Xs));let an=Math.atan2(out[0],-out[1])*180/Math.PI;if(an>90)an-=180;if(an<=-90)an+=180;
 const tp=add(M0,mul(out,fs*.95));const txt=fg(g.wert);
 o+=`<text data-winkeltxt="1" transform="translate(${f1(tp[0])},${f1(tp[1])}) rotate(${f1(an)})" text-anchor="middle" dominant-baseline="middle" font-size="${f1(fs)}" font-family="${C.FONT}" fill="${c}" stroke="#fff" stroke-width="${f1(Math.max(1.5,fs*.25))}" stroke-linejoin="round" paint-order="stroke">${txt}</text>`;
 if(id&&!live)o+=`<polyline points="${PS}" fill="none" stroke="transparent" stroke-width="12" style="cursor:move"/>`;
 return o}
function elSvg(el){const P=lagen(el);const g=geo(P[0].L,P[1].L,el.s,el.rad);if(!g)return'';
 const isS=C.sel===el.id||(C.hl&&C.hl.has&&C.hl.has(el.id));return `<g data-id="${el.id}" data-winkel="${zahl(g.wert)}">${angSvg(g,P,isS?'#0a84ff':C.massF(),el.id)}</g>`}

/* ---------- Werkzeug Mass: zwei Linien ---------- */
let AW=null;// {l1, p1, wall, l2?, m}
const ORANGE='#e8590c';
function hlLine(l,col){const A=C.W2S(l.a),B=C.W2S(l.b);return `<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${col}" stroke-width="4" opacity=".55" stroke-linecap="round"/>`}
function hintSetzen(){const h=document.getElementById('hint');if(!h||!AW)return;
 const t=AW.l2?'Winkel: Maus in den gewünschten Sektor führen, klicken oder Enter = setzen · Esc bricht ab':AW.wall?'Klick = ganze Wand vermassen · zweite Linie anklicken = Winkel (parallel: Abstand) · Esc bricht ab':(AW.l1.name+' gewählt · zweite Linie anklicken = Winkel (parallel: Abstand) · anderswo klicken = Punkt-Mass · Esc bricht ab');
 if(h.textContent!==t){h.textContent=t;h.style.opacity=1}}
function previewSvg(){if(!AW||C.tool!=='mass'||C.viewMode!=='plan')return'';let o='<g class="hint" pointer-events="none" data-winkelvorschau="1">';
 o+=hlLine(AW.l1,ORANGE);
 if(AW.l2){o+=hlLine(AW.l2,ORANGE);const S=sektor([AW.l1.a,AW.l1.b],[AW.l2.a,AW.l2.b],AW.m||AW.p1);if(S){const g=geo([AW.l1.a,AW.l1.b],[AW.l2.a,AW.l2.b],S.s,S.rad);if(g)o+=`<g data-winkellive="${(Math.round(g.wert*10)/10).toFixed(1)}">`+angSvg(g,[{L:[AW.l1.a,AW.l1.b],inf:AW.l1.inf},{L:[AW.l2.a,AW.l2.b],inf:AW.l2.inf}],ORANGE,null,true)+'</g>'}}
 else if(AW.m){const h=pick(AW.m,AW.l1.key);if(h&&!istPunkt(AW.m,h.l)){const par=Math.abs(cr(nrm(sub(AW.l1.b,AW.l1.a)),nrm(sub(h.l.b,h.l.a))))<=PAR;o+=hlLine(h.l,par?'#1a7f37':'#7c3aed');
   const c=C.W2S(h.q);const t=par?'parallel: Abstand':'Winkel';o+=`<rect x="${f1(c[0]+14)}" y="${f1(c[1]-34)}" width="${t.length*6.6+14}" height="19" rx="9" fill="${par?'#1a7f37':'#7c3aed'}" opacity=".92"/><text x="${f1(c[0]+21)}" y="${f1(c[1]-20.5)}" font-size="11.5" font-weight="600" fill="#fff" font-family="${C.FONT}">${t}</text>`}}
 return o+'</g>'}
function setzen(m){if(!AW||!AW.l2)return;const L1=[AW.l1.a,AW.l1.b],L2=[AW.l2.a,AW.l2.b],S=sektor(L1,L2,m||AW.m||AW.p1);if(!S){AW=null;return}
 const el={id:C.nid('MW'),lv:C.M.cur,r:[AW.l1.ref,AW.l2.ref],s:S.s,rad:+S.rad.toFixed(4),L:[L1.map(q=>q.slice()),L2.map(q=>q.slice())]};
 const g=geo(L1,L2,S.s,S.rad);if(!C.M.angs)C.M.angs=[];C.M.angs.push(el);AW=null;C.drawPts=[];C.preview=null;C.dimPlace=null;C.commit();C.hint();
 C.say('Winkelmass '+fg(g?g.wert:0)+' gesetzt ('+lname(el.r[0])+' / '+lname(el.r[1])+'). Läuft mit, wenn die Linien sich ändern.')}
function abstand(l1,h,m){const f=foot(h.q,{...l1,inf:true}).q,d=dist(f,h.q);const nd={id:C.nid('D'),lv:C.M.cur,pts:[f,h.q.slice()],dir:nrm(sub(h.q,f)),base:h.q.slice()};
 C.M.dims.push(nd);(H.dimSet||[]).forEach(fn=>fn(nd));AW=null;C.dimPlace=null;C.drawPts=[];C.preview=null;C.commit();C.hint();C.say('Parallele Linien: Abstand '+C.fm(d)+' m vermasst.')}
const NAME={w:'Wand',p:'Parzellengrenze',nb:'Nachbargrenze',s:'Strassenrand',b:'Baulinie',h:'Hilfslinie',r:'Referenzlinie'};
function lname(r){return r.k==='w'?'Wand '+r.id+(r.f==='a'?' Achse':' Kante'):NAME[r.k]||'Linie'}
const imPlan=()=>C.viewMode==='plan'&&C.tool==='mass'&&C.mmode==='mass';
H.down.unshift((e,p)=>{if(!imPlan()||e.button!==0)return false;
 if(AW&&AW.l2){setzen(p);return true}
 if(!AW){if(C.dimPlace||C.drawPts.length)return false;const h=pick(p);if(!h||istPunkt(p,h.l))return false;
  AW={l1:h.l,p1:h.q,m:p,wall:h.l.ref.k==='w'};
  if(AW.wall)return false;// Kern: ganze Wand (Vorschau); zweite Linie macht daraus Winkel/Abstand
  C.drawPts=[];C.renderPlan();hintSetzen();return true}
 const h=pick(p,AW.l1.key);
 if(h&&!istPunkt(p,h.l)){const u1=nrm(sub(AW.l1.b,AW.l1.a)),u2=nrm(sub(h.l.b,h.l.a));
  if(Math.abs(cr(u1,u2))>PAR&&AW.l1.ref.k!=='ro'&&h.l.ref.k!=='ro'){AW.l2=h.l;AW.m=p;C.dimPlace=null;C.drawPts=[];C.preview=null;C.renderPlan();hintSetzen();return true}
  if(Math.abs(cr(u1,u2))<=PAR&&Math.abs(cr(u1,sub(h.q,AW.l1.a)))>.005){abstand(AW.l1,h,p);return true}}
 const w=AW.wall,p1=AW.p1;AW=null;if(w)return false;// Kern setzt die ganze Wand bzw. macht mit Punkten weiter
 C.drawPts=[p1];return false});
H.move.unshift((e,p)=>{if(!AW||!imPlan())return false;AW.m=p;if(AW.l2){C.cursor=p;C.renderPlan();return true}return false});
H.keys.unshift((e,k)=>{if(!AW||C.tool!=='mass')return false;
 if(k==='escape'){const w=AW.wall&&!AW.l2;AW=null;if(w)return false;C.drawPts=[];C.renderPlan();C.hint();return true}
 if(k==='enter'&&AW.l2){e.preventDefault();setzen(AW.m);return true}return false});

/* ---------- Auswahl: Bogen ziehen (Radius und Sektor) ---------- */
let DRAG=null;
H.down.unshift((e,p)=>{if(C.tool!=='sel'||C.viewMode!=='plan'||e.button!==0||e.shiftKey)return false;const id=C.hitId(e);if(!id||!id.startsWith('MW'))return false;
 const el=angs().find(x=>x.id===id);if(!el)return false;if(C.hl&&C.hl.size>1&&C.hl.has(id))return false;C.select(id);DRAG={el,s0:el.s.slice(),r0:el.rad,moved:false,p0:p};return true});
H.move.push((e,p)=>{if(!DRAG)return false;if(!(e.buttons&1)){DRAG=null;return false}if(!DRAG.moved&&dist(p,DRAG.p0)*C.pv.s<3)return true;DRAG.moved=true;
 const P=lagen(DRAG.el),S=sektor(P[0].L,P[1].L,p);if(S){DRAG.el.s=S.s;DRAG.el.rad=+S.rad.toFixed(4)}C.renderPlan();return true});
H.up.push(e=>{if(!DRAG)return false;const d=DRAG;DRAG=null;if(d.moved){C.commit();return true}return false});

/* ---------- Mitlaufen: Lage bei jedem Speichern aus den Bezügen ---------- */
H.vorCommit=H.vorCommit||[];
H.vorCommit.push(()=>{for(const el of angs()){if(!el.r||!el.L)continue;for(let i=0;i<2;i++){const l=lineOf(el.r[i],el.lv);if(l){const n=[l.a.slice(),l.b.slice()];if(JSON.stringify(n)!==JSON.stringify(el.L[i]))el.L[i]=n}}}});

/* ---------- Zeichnen (Grundriss, Planblatt, PDF) ---------- */
H.planDraw.push(lv=>{let o='';
 if(AW&&AW.wall&&!AW.l2&&!C.dimPlace&&!C.drawPts.length)AW=null;
 if(AW&&C.tool!=='mass')AW=null;
 const L=angs().filter(a=>a.lv===lv);if(L.length){const gD=C.VX&&C.VX.gx?C.VX.gx('dims',null):null;if(!(gD&&gD.hide))for(const el of L)o+=elSvg(el)}
 if(lv===C.M.cur&&!C.inVP)hintSetzen();
 return o});
(H.planOben=H.planOben||[]).push(previewSvg);// mod:messen über der Zeichnung
H.boxIds.push((In,lv,out)=>{for(const el of angs()){if(el.lv!==lv||out.includes(el.id))continue;const P=lagen(el),g=geo(P[0].L,P[1].L,el.s,el.rad);if(!g)continue;
 const tm=g.t1+g.dt/2;if(In(add(g.X,[Math.cos(tm)*g.rad,Math.sin(tm)*g.rad])))out.push(el.id)}});
H.props.push((el,id)=>{if(!el||!id||!String(id).startsWith('MW'))return;const P=lagen(el),w=wertOf(el),fehlt=P.filter(x=>!x.ok).length;
 return `<p class="ttl">Winkelmass ${w==null?'–':fg(w)}</p><p class="sub">${C.esc(lname(el.r[0]))} / ${C.esc(lname(el.r[1]))}. Läuft mit, wenn sich die Linien ändern.${fehlt?' <b>'+fehlt+' Bezug fehlt – bleibt an der letzten Lage.</b>':''} Bogen ziehen = anderer Sektor/Radius. Entf löscht.</p>`});

/* ---------- Messen: zwei Punkte auf zwei Linien → Winkel ---------- */
H.down.push((e,p)=>{if(C.tool!=='messen'||C.viewMode!=='plan'||e.button!==0)return false;const B=C.bedienung2;const MS0=B&&B.MS,live=MS0&&!MS0.fix;if(!live)return false;
 setTimeout(()=>{const MS=B&&B.MS;if(!MS||!MS.fix)return;const a=pick(MS.a),b=pick(MS.b,a&&a.l.key);if(!a||!b)return;if(a.l.ref.k==='w'&&b.l.ref.k==='w')return;// Wände: mod/eingabe.js
  const u1=nrm(sub(a.l.b,a.l.a)),u2=nrm(sub(b.l.b,b.l.a));if(Math.abs(cr(u1,u2))<=PAR){C.say('Die beiden Linien sind parallel, Abstand '+C.fm(Math.abs(cr(u1,sub(b.q,a.l.a))))+' m.');return}
  const w=Math.acos(Math.min(1,Math.abs(dot(u1,u2))))/DEG;C.say('Winkel '+a.l.name+' / '+b.l.name+': '+fg(w)+' / '+fg(180-w)+'. Bleibendes Winkelmass: Werkzeug «Vermassen», zwei Linien anklicken.')},0);
 return false});

/* ---------- Tooltip ---------- */
if(C.RB&&C.RB.ttl){C.RB.ttl['t:mass']='Vermassen (bleibt im Plan): Punkte anklicken = Kette · Wand anklicken = ganze Wand · zwei schräge Linien anklicken = Winkelmass';C.RB.ttl['t:messen']='Messen: zwei Punkte = Länge · zwei schräge Linien = Winkel (nur Anzeige)'}

C.winkel={linien,pick,lineOf,geo,sektor,wertOf,lagen,angSvg/* mod:innenmass */,zahl,get AW(){return AW},get DRAG(){return DRAG}};
