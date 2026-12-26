// mod:praezis – Präzises Zeichnen (Christian 12.2026: Lüftungsschacht in die Ecke zweier Mauern setzen – man sieht nicht,
// ob er exakt anliegt; danach eine Wand rund um den Schacht ziehen).
//  1. Haarlinien (Taste I, Ansicht › Darstellung, Befehl «haarlinien»): alle Strichstärken am Bildschirm 0.5 px,
//     Schraffuren blasser. Druck/PDF bleiben normal (Export nimmt nur den Inhalt des Plans, nicht die Bildschirm-Klasse).
//  2. Fang: Ecken, Kantenmitten und Kanten von Dachaufbau/Kamin, Stützen, Freiformen/Schächten und freistehenden
//     Einbauteilen für alle Werkzeuge. Umgekehrt rasten diese Elemente beim Setzen und Ziehen an Wandkanten
//     (Rohbau- und Fertigkante, Schichtgrenzen) und in Wandecken ein, mit Fangsymbol.
//  3. Rechtsklick auf Schacht/Kamin/Freiform › «Ummauern …»: Wandtyp und Seiten wählen (offene Seiten vorgewählt),
//     Wände aussen bündig, Ecken verbunden. Befehl «ummauern» für das gewählte Element.
//  4. Dachfenster im Plan (Dachaufsicht) und in der Fassade ziehen: Fang 5 cm, Zahl tippen = genau, Ctrl+Z.
//  5. Beschriftungen von Dachaufbau, Stützen, Freiformen überlagern sich nicht: die spätere wird versetzt,
//     weit weg mit Hinweislinie.
const C=window.CAD;const H=C.HOOKS;
H.planPost=H.planPost||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */,fm=v=>C.fm(v),esc=s=>C.esc(String(s??''));
const ORANGE='#e8590c';

/* ================= 1. Haarlinien ================= */
let HAAR=false;
try{HAAR=localStorage.getItem('bzcad-haar')==='1'}catch(_){}
{const st=document.createElement('style');st.textContent=
 `#svg.pzHaar *:not(text):not(.hint):not(.hint *){stroke-width:.5px!important}`+
 `#svg.pzHaar pattern *{opacity:.4}#svg.pzHaar [fill^="url("]{fill-opacity:.55}`+
 `#pzDlg{position:fixed;z-index:2100;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.18);padding:12px 14px;font-size:13px;min-width:260px}`+
 `#pzDlg h4{margin:0 0 8px;font-size:14px}#pzDlg label{display:flex;align-items:center;gap:6px;margin:3px 0}#pzDlg select{width:100%;margin:2px 0 8px}`+
 `#pzDlg .sub{color:#6b7280;font-size:11.5px;margin:6px 0}#pzDlg .btns{display:flex;gap:6px;justify-content:flex-end;margin-top:10px}`+
 `#pzDlg button{border:1px solid #d5dbe2;background:#fff;border-radius:6px;padding:5px 12px;cursor:pointer}#pzDlg button.pri{background:#0a84ff;color:#fff;border-color:#0a84ff}`;
 document.head.appendChild(st)}
function haarApply(){const s=C.svg;if(s)s.classList.toggle('pzHaar',HAAR&&C.viewMode!=='layout')}
function haar(on){HAAR=on===undefined?!HAAR:!!on;try{localStorage.setItem('bzcad-haar',HAAR?'1':'0')}catch(_){}haarApply();C.renderPlan();
 const m=HAAR?'Haarlinien an: alle Linien dünn, Schraffuren blass – so sieht man, ob etwas exakt anliegt. Druck und PDF bleiben normal. Taste I schaltet zurück.':'Haarlinien aus: normale Strichstärken.';C.say(m);return m}
H.refresh.push(haarApply);
H.planPost.push(haarApply);
H.keys.push((e,k)=>{if(k!=='i'||e.ctrlKey||e.metaKey||e.altKey)return false;const t=e.target;if(t&&t.matches&&t.matches('input,select,textarea,[contenteditable]'))return false;
 if(C.viewMode==='d3')return false;haar();return true});
if(C.RB&&C.RB.extra)C.RB.extra.push(()=>({tab:'Ansicht',group:'Darstellung',icon:'<path d="M3 6h18M3 12h18M3 18h18" stroke-width=".7"/>',label:'Haarlinien',title:'Alle Linien dünn zum genauen Prüfen (Taste I). Druck bleibt normal.',run(){haar()},on:()=>HAAR}));

/* ================= Umrisse der Elemente ================= */
const LV=()=>C.M.levels,li=id=>LV().findIndex(l=>l.id===id);
function inLevel(f,lv){if(!f.lv1)return f.lv===lv;const a=li(f.lv),b=li(f.lv1),k=li(lv);return k>=Math.min(a,b)&&k<=Math.max(a,b)}
const rotRect=(p,b,t,rot)=>{const a=(+rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),hb=b/2,ht=t/2;return[[-hb,-ht],[hb,-ht],[hb,ht],[-hb,ht]].map(q=>[p[0]+q[0]*c-q[1]*s,p[1]+q[0]*s+q[1]*c])};
const bboxP=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
const boxRing=B=>[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]];
function circ(c,r,n=24){const P=[];for(let i=0;i<n;i++){const a=i/n*2*Math.PI;P.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)])}return P}
// Art eines Elements, falls es zu den präzise gesetzten gehört
function kindP(id){if(!id||typeof id!=='string')return null;if(/^K\d+$/.test(id))return'K';if(/^BS\d+$/.test(id))return'BS';if(/^FF\d+$/.test(id))return'FF';if(/^EB\d+$/.test(id))return'EB';return null}
const NAME={K:'Dachaufbau',BS:'Stütze',FF:'Freiform',EB:'Briefkasten'};
function nameOf(el,k){if(k==='K')return C.daN?C.daN(el):'Kamin';if(k==='FF')return el.name||'Freiform';return NAME[k]}
// ring: Umriss; snap: Umriss für das Einrasten (rund → umschreibendes Quadrat); round: Kreis
function geo(el,k){
 if(k==='K'){const r=C.kRect?C.kRect(el):boxRing([el.x-el.b/2,el.y-el.t/2,el.x+el.b/2,el.y+el.t/2]);return{ring:r,snap:r}}
 if(k==='BS'){if(el.form==='rund'){const r=el.b/2;return{ring:circ(el.p,r),snap:boxRing([el.p[0]-r,el.p[1]-r,el.p[0]+r,el.p[1]+r]),round:{c:el.p,r}}}
  const r=rotRect(el.p,el.b,el.t||el.b,el.rot);return{ring:r,snap:r}}
 if(k==='EB'){const r=rotRect(el.p,el.w||.4,el.d||.3,el.rot);return{ring:r,snap:r}}
 if(k==='FF'){if(!el.poly||el.poly.length<3)return null;let P=el.poly.slice();if(C.polyArea&&C.polyArea(P)<0)P.reverse();
  if(el.form==='rund'){const B=bboxP(P);return{ring:P,snap:boxRing(B),round:{c:[(B[0]+B[2])/2,(B[1]+B[3])/2],r:(B[2]-B[0])/2}}}return{ring:P,snap:P}}
 return null}
function items(lv){const M=C.M,out=[];if(!M)return out;
 for(const K of M.kamine||[])out.push({id:K.id,k:'K',el:K});
 for(const s of M.stuetzen||[])if(s.lv===lv)out.push({id:s.id,k:'BS',el:s});
 for(const f of M.forms||[])if(f.poly&&f.poly.length>2&&inLevel(f,lv))out.push({id:f.id,k:'FF',el:f});
 for(const e of M.ebk||[])if(e.lv===lv&&e.p)out.push({id:e.id,k:'EB',el:e});
 return out.map(x=>({...x,g:geo(x.el,x.k)})).filter(x=>x.g)}

/* ================= Wandkanten ================= */
// alle Schichtgrenzen jeder Wand als Linie, an den Ecken gestutzt; lab: Rohbaukante / Fertigkante / Schichtgrenze
function wallLines(lv){const L=[];for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w),E=C.J&&C.J.get(w.id),n=I.ly.length;
 for(let i=0;i<=n;i++){let s0=0,s1=I.L;
  if(E&&E[0]&&E[0].lay&&E[1]&&E[1].lay){const g=(e)=>i<n?e.lay[i][0]:e.lay[n-1][1];s0=g(E[0]);s1=g(E[1])}
  const rb=i===I.core||i===I.core+1,lab=rb?'Rohbaukante':(i===0||i===n)?'Fertigkante':'Schichtgrenze';
  L.push({a:C.pt(I,s0,I.d[i]),b:C.pt(I,s1,I.d[i]),lab,w,face:i===0||i===n,side:i===0?1:i===n?-1:0})}}
 return L}
// Einrasten: Verschiebung c, damit eine Kante bündig an einer Wandlinie liegt (und eine zweite, quer dazu: Ecke)
function fit(ring,lines,tol){const E=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(dist(a,b)>1e-3)E.push([a,b])}
 const one=(shift,need)=>{let best=null;for(const [a0,b0] of E){const a=add(a0,shift),b=add(b0,shift),u=nrm(sub(b,a));
   for(const l of lines){const lu=nrm(sub(l.b,l.a)),Ll=dist(l.a,l.b);if(Ll<1e-3||Math.abs(cr(u,lu))>.02)continue;if(need&&Math.abs(cr(lu,need))<.5)continue;
    const ln=[-lu[1],lu[0]],dd=dot(sub(a,l.a),ln);if(Math.abs(dd)>=tol)continue;
    const t1=dot(sub(a,l.a),lu),t2=dot(sub(b,l.a),lu),ov=Math.min(Math.max(t1,t2),Ll)-Math.max(Math.min(t1,t2),0);if(ov<-tol)continue;
    let c;if(need){const k=dot(need,ln);if(Math.abs(k)<.3)continue;const s=-dd/k;if(Math.abs(s)>tol*1.5)continue;c=mul(need,s)}else c=mul(ln,-dd);
    const sc=len(c);if(!best||sc<best.sc-1e-9)best={c,sc,l,lu,mid:mul(add(a,b),.5)}}}
  return best};
 const h1=one([0,0],null);if(!h1)return null;
 const h2=one(h1.c,h1.lu);const c=h2?add(h1.c,h2.c):h1.c;
 let p,fk,lab;
 if(h2){const d1=sub(h1.l.b,h1.l.a),d2=sub(h2.l.b,h2.l.a),den=cr(d1,d2);p=Math.abs(den)>1e-9?add(h1.l.a,mul(d1,cr(sub(h2.l.a,h1.l.a),d2)/den)):add(h1.mid,c);fk='ecke';lab='Ecke · '+(h1.l.lab===h2.l.lab?h1.l.lab:h1.l.lab+' / '+h2.l.lab)}
 else{const m=add(h1.mid,c),lu=h1.lu;p=add(h1.l.a,mul(lu,dot(sub(m,h1.l.a),lu)));fk='kante';lab=h1.l.lab}
 return{c,two:!!h2,lu:h1.lu,info:{p,kind:null,fang:true,fk,lab}}}

/* ================= 2a. Fangpunkte der Elemente für alle Werkzeuge ================= */
let INSNAP=0;
function nearMine(p,tol,skip){let best=null;const lv=C.M.cur;
 for(const x of items(lv)){if(x.id===skip)continue;const g=x.g,B=bboxP(g.ring);if(p[0]<B[0]-tol||p[0]>B[2]+tol||p[1]<B[1]-tol||p[1]>B[3]+tol)continue;const nm=nameOf(x.el,x.k);
  const pts=[];if(g.round){const {c,r}=g.round;pts.push([c,'mid','Mitte '+nm],[[c[0]+r,c[1]],'ecke','Rand '+nm],[[c[0]-r,c[1]],'ecke','Rand '+nm],[[c[0],c[1]+r],'ecke','Rand '+nm],[[c[0],c[1]-r],'ecke','Rand '+nm])}
  else{const R=g.ring;for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length];pts.push([a,'ecke','Ecke '+nm],[mul(add(a,b),.5),'mid','Kantenmitte '+nm])}}
  for(const [q,fk,lab] of pts){const d=dist(q,p);if(d<tol&&(!best||d<best.d))best={d,p:[...q],fk,lab,pt:1}}
  if(best&&best.pt)continue;
  // Kante (Lotfusspunkt)
  const R=g.round?null:g.ring;if(R)for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],u=sub(b,a),L2=dot(u,u)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),u)/L2)),q=add(a,mul(u,t)),d=dist(q,p);
   if(d<tol*.8&&(!best||d<best.d-1e-9))best={d:d+tol*.2,p:q,fk:'kante',lab:'Kante '+nm}}
  if(g.round){const {c,r}=g.round,v=sub(p,c),d=Math.abs(len(v)-r);if(d<tol*.8&&(!best||d+tol*.2<best.d)){best={d:d+tol*.2,p:add(c,mul(nrm(v),r)),fk:'kante',lab:'Rand '+nm}}}}
 return best}
H.snap.unshift((p,opts)=>{if(INSNAP||!C.M||C.viewMode!=='plan'||!opts||!(opts.ends||opts.faces)||opts._nf)return null;
 const tol=10/C.pv.s,m=nearMine(p,tol,DR&&DR.id);if(!m)return null;
 let r=null;INSNAP=1;try{r=C.snapPoint(p,opts)}finally{INSNAP=0}
 if(r&&r.kind==='pt'&&dist(r.p,p)<=m.d+1e-9)return r;
 if(m.fk==='kante'&&r&&r.kind==='pt'&&dist(r.p,p)<tol)return r;
 return{p:m.p,kind:'pt',fang:true,fk:m.fk,lab:m.lab}});

/* ================= 2b. Elemente ziehen mit Einrasten an Wandkanten ================= */
let DR=null;
const SKIP='[data-grip],[data-ed],[data-tx],[data-bdf],[data-sec],[data-zg],[data-door],[data-kxbg],[data-pzdf]';
function moveEl(x,o,d){if(x.k==='K'){x.el.x=r4(o.x+d[0]);x.el.y=r4(o.y+d[1])}else if(x.k==='FF')x.el.poly=o.poly.map(q=>[r4(q[0]+d[0]),r4(q[1]+d[1])]);else x.el.p=[r4(o.p[0]+d[0]),r4(o.p[1]+d[1])]}
// Verschiebung d (roh) → eingerastet oder auf Raster
function snapMove(x,o,d,tolPx){const g0=geo(o,x.k);if(!g0)return{d};const tol=(tolPx||10)/C.pv.s,gs=C.gs();
 const f=fit(g0.snap.map(q=>add(q,d)),wallLines(C.M.cur),tol);
 if(!f){return{d:[Math.round(d[0]/gs)*gs,Math.round(d[1]/gs)*gs],f:null}}
 let D=add(d,f.c);if(!f.two){const t=dot(D,f.lu);D=add(D,mul(f.lu,Math.round(t/gs)*gs-t))}
 return{d:D,f}}
let LASTDOWN={t:0,tool:null};
H.down.unshift((e)=>{if(C.viewMode==='plan'&&e.button===0)LASTDOWN={t:Date.now(),tool:C.tool};return false});
// Ziehen: gleich nach mod/freiform (Klick auf die Bezeichnung ohne Bewegung = Bezeichnung ändern), vor dem allgemeinen Ziehen
const dragDown=(e,p)=>{
 if(C.viewMode!=='plan'||C.tool!=='sel'||e.button!==0||e.shiftKey)return false;
 if((C.kontext&&(C.kontext.MODE||C.kontext.MENU))||(C.fang&&C.fang.FX)||(C.bearbeiten&&C.bearbeiten.DRAG))return false;// anderer Ablauf läuft (Kopieren, Drehen …)
 if(e.target.closest&&e.target.closest(SKIP))return false;
 const id=C.hitId(e),k=kindP(id);if(!k)return false;if(C.hl.size>1&&C.hl.has(id))return false;
 const el=C.findAny(id);if(!el)return false;
 if(C.sel!==id)C.select(id);
 DR={id,x:{id,k,el},o:JSON.parse(JSON.stringify(el)),p0:p,x0:e.clientX,y0:e.clientY,moved:false};
 try{C.svg.setPointerCapture(e.pointerId)}catch(_){}
 return true};
{const i=H.down.findIndex(f=>String(f).includes('data-ffn'));H.down.splice(i>=0?i+1:1,0,dragDown)}
H.move.unshift((e,p)=>{if(!DR)return false;if(!DR.moved&&Math.hypot(e.clientX-DR.x0,e.clientY-DR.y0)<4)return true;
 DR.moved=true;const r=snapMove(DR.x,DR.o,sub(p,DR.p0));moveEl(DR.x,DR.o,r.d);DR.d=r.d;C.snapInfo=r.f?r.f.info:null;C.renderPlan();return true});
H.up.unshift(()=>{if(!DR)return false;const d=DR;DR=null;C.snapInfo=null;
 if(d.moved&&d.d&&len(d.d)>1e-6){C.commit();const nm=nameOf(d.x.el,d.x.k);C.say(nm+' verschoben ('+fm(d.d[0])+' / '+fm(d.d[1])+' m)'+(d.lab?'':'')+'. Ctrl+Z holt zurück.')}
 else{if(d.moved)moveEl(d.x,d.o,[0,0]);C.refresh();return false}return true});
H.keys.unshift((e,k)=>{if(k==='escape'&&DR){moveEl(DR.x,DR.o,[0,0]);DR=null;C.snapInfo=null;C.refresh();return true}return false});
// Beim Setzen: neues Element rastet an der nächsten Wandkante ein (gleicher Rückgängig-Schritt)
let KNOWN=null,KLV=null,BUSY=false;
H.refresh.push(()=>{if(BUSY||!C.M)return;const lv=C.M.cur,all=items(lv),ids=new Set(all.map(x=>x.id));
 const prev=KLV===lv?KNOWN:null;KNOWN=ids;KLV=lv;if(!prev)return;const nw=all.filter(x=>!prev.has(x.id));
 if(nw.length!==1||all.length!==prev.size+1||Date.now()-LASTDOWN.t>2500||!LASTDOWN.tool||LASTDOWN.tool==='sel'||C.viewMode!=='plan')return;
 const x=nw[0],o=JSON.parse(JSON.stringify(x.el)),r=snapMove(x,o,[0,0],14);if(!r.f||len(r.d)<1e-6)return;
 moveEl(x,o,r.d);BUSY=true;try{C.commit();if(C.undoS&&C.undoS.length)C.undoS.pop()}finally{BUSY=false}
 C.say(nameOf(x.el,x.k)+' an der '+r.f.info.lab+' eingerastet.')});

/* ================= 3. Ummauern ================= */
const WTN=k=>(C.WT[k]&&C.WT[k].name)||k;
function defType(){const W=C.WT;if(W.IW15)return'IW15';const k=Object.keys(W).find(k=>/backstein\s*12/i.test(WTN(k)));return k||Object.keys(W)[0]}
const twOf=t=>C.WT[t].layers.reduce((s,l)=>s+l[1],0);
const DIRN=n=>{const a=Math.atan2(n[1],n[0])*180/Math.PI;return a>45&&a<=135?'Nord':a>-45&&a<=45?'Ost':a>-135&&a<=-45?'Süd':'West'};
function sidesOf(x){const R=x.g.snap,lines=wallLines(C.M.cur).filter(l=>l.face),out=[];
 for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],L=dist(a,b);if(L<1e-3)continue;const u=nrm(sub(b,a)),n=[u[1],-u[0]];
  let cov=0;for(const l of lines){const lu=nrm(sub(l.b,l.a));if(Math.abs(cr(u,lu))>.02)continue;const ln=[-lu[1],lu[0]];if(Math.abs(dot(sub(a,l.a),ln))>.02)continue;
   // die Wand liegt aussen (auf der Seite von n)
   const I=C.infC.get(l.w.id)||C.info(l.w),mid=mul(add(l.a,l.b),.5),toAx=sub(add(I.a,mul(I.u,dot(sub(mid,I.a),I.u))),mid);if(dot(toAx,n)<=0)continue;
   const Ll=dist(l.a,l.b),t1=dot(sub(a,l.a),lu),t2=dot(sub(b,l.a),lu);cov+=Math.max(0,Math.min(Math.max(t1,t2),Ll)-Math.max(Math.min(t1,t2),0))}
  out.push({i,a,b,u,n,L,open:cov<L*.5,dir:DIRN(n)})}
 return out}
function ummauern(id,type,pick){const k=kindP(id),el=C.findAny(id);if(!k||!el)return 'Zuerst einen Schacht, Kamin oder eine Freiform wählen.';
 const x={id,k,el,g:geo(el,k)};if(!x.g)return 'Kein Umriss.';type=type&&C.WT[type]?type:defType();
 const S=sidesOf(x),sel=pick?S.filter(s=>pick.includes(s.i)):S.filter(s=>s.open);if(!sel.length)return 'Alle Seiten liegen schon an einer Wand.';
 const T=twOf(type),h=T/2,on=new Set(sel.map(s=>s.i)),N=S.length,lv=C.M.cur;
 const off=s=>({a:add(s.a,mul(s.n,h)),b:add(s.b,mul(s.n,h))});
 const X=(l1,l2)=>{const d1=sub(l1.b,l1.a),d2=sub(l2.b,l2.a),den=cr(d1,d2);if(Math.abs(den)<1e-9)return null;return add(l1.a,mul(d1,cr(sub(l2.a,l1.a),d2)/den))};
 const made=[];
 for(const s of sel){const pos=S.indexOf(s),pv=S[(pos-1+N)%N],nx=S[(pos+1)%N],L=off(s);let A=L.a,B=L.b;
  if(on.has(pv.i)&&pv!==s){const q=X(off(pv),L);if(q)A=q}
  if(on.has(nx.i)&&nx!==s){const q=X(L,off(nx));if(q)B=q}
  const w=C.addWall(lv,[r4(A[0]),r4(A[1])],[r4(B[0]),r4(B[1])],type);if(w)made.push(w)}
 if(!made.length)return 'Keine Wand gesetzt.';
 C.commit();C.select(null);
 const nm=nameOf(el,k),sd=sel.map(s=>s.dir).join(', ');
 return made.length+(made.length===1?' Wand ':' Wände ')+WTN(type)+' um '+nm+' gesetzt (Seiten '+sd+'), aussen bündig, Ecken verbunden'+((k==='K'||el.lv1)&&LV().length>1?' – nur im '+C.lvOf(lv).name:'')+'. Ctrl+Z holt zurück.'}
function closeDlg(){const d=document.getElementById('pzDlg');if(d)d.remove()}
function openDlg(id,pos){closeDlg();const k=kindP(id),el=C.findAny(id);if(!k||!el)return;const x={id,k,el,g:geo(el,k)};const S=sidesOf(x),dt=defType();
 const d=document.createElement('div');d.id='pzDlg';
 d.innerHTML=`<h4>Ummauern – ${esc(nameOf(el,k))}</h4><div>Wandtyp</div><select id="pzType">${Object.keys(C.WT).filter(t=>t!=='VF').map(t=>`<option value="${t}" ${t===dt?'selected':''}>${esc(WTN(t))}</option>`).join('')}</select>`+
  `<div>Seiten</div>${S.map(s=>`<label><input type="checkbox" data-pzs="${s.i}" ${s.open?'checked':''}> ${s.dir} · ${fm(s.L)} m${s.open?'':' <span class="sub">(liegt an Wand)</span>'}</label>`).join('')}`+
  `<p class="sub">Offene Seiten sind vorgewählt. Die Wände kommen aussen bündig an den Umriss, die Ecken werden verbunden.</p><div class="btns"><button id="pzNo">Abbrechen</button><button class="pri" id="pzGo">Ummauern</button></div>`;
 document.body.appendChild(d);const r=d.getBoundingClientRect();const X=Math.min((pos&&pos[0])||innerWidth/2-130,innerWidth-r.width-10),Y=Math.min((pos&&pos[1])||innerHeight/3,innerHeight-r.height-10);d.style.left=Math.max(10,X)+'px';d.style.top=Math.max(10,Y)+'px';
 d.querySelector('#pzNo').onclick=closeDlg;
 d.querySelector('#pzGo').onclick=()=>{const pick=[...d.querySelectorAll('[data-pzs]')].filter(c=>c.checked).map(c=>+c.dataset.pzs),t=d.querySelector('#pzType').value;closeDlg();C.say(pick.length?ummauern(id,t,pick):'Keine Seite gewählt.')}}
let LASTCTX=null;document.addEventListener('contextmenu',e=>{LASTCTX=[e.clientX,e.clientY]},true);
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{const k=kindP(id);if(!k||k==='EB'||!el)return[];return[{t:'Ummauern …',f:()=>openDlg(id,LASTCTX&&[LASTCTX[0]+10,LASTCTX[1]])}]});
H.keys.unshift((e,k)=>{if(k==='escape'&&document.getElementById('pzDlg')){closeDlg();return true}return false});

/* ================= 4. Dachfenster ziehen ================= */
let DF=null,ELE=null,DFTIP=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function dfInfo(f,RG){const ce=(f.side||-1)<0?RG.ce0:RG.ce1,L=Math.abs(ce-RG.cm);return{ce,L,dG:(RG.s1-RG.s0)*(f.s??.5),dT:(1-(f.c??.5))*L/Math.cos(RG.a)}}
function dfSet(f,RG,dG,dT){const {L}=dfInfo(f,RG);const r9=v=>Math.round(v*1e9)/1e9;f.s=r9(clamp(dG/(RG.s1-RG.s0),0,1));f.c=r9(clamp(1-dT*Math.cos(RG.a)/L,.1,1))}
const r05=v=>Math.round(v*20)/20;
function dfStart(e,p,i,mode){const RG=C.roofGeo&&C.roofGeo(),f=RG&&(C.M.roof.df||[])[i];if(!f||RG.typ!=='sattel')return false;const I=dfInfo(f,RG);
 DF={i,mode,p0:p,x0:e.clientX,y0:e.clientY,o:{s:f.s,c:f.c},dG0:I.dG,dT0:I.dT,moved:false,buf:'',ax:null};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
// Mausweg → Änderung ab Giebel (dS) und ab Traufe (dTr)
function dfDelta(p){const RG=C.roofGeo(),f=C.M.roof.df[DF.i],{ce}=dfInfo(f,RG),sA=RG.X?[1,0]:[0,1],cA=RG.X?[0,1]:[1,0],sg=Math.sign(ce-RG.cm)||1,d=sub(p,DF.p0);
 if(DF.mode==='plan'){const dS=dot(d,sA),dC=dot(d,cA);return{dS,dTr:-dC*sg/Math.cos(RG.a)}}
 const E=ELE||{u:[1,0]},dp=mul(E.u,d[0]);if(Math.abs(dot(E.u,sA))>.7)return{dS:dot(dp,sA),dTr:d[1]/Math.sin(RG.a)};return{dS:0,dTr:-dot(dp,cA)*sg/Math.cos(RG.a)}}
function dfApply(dS,dTr,exact){const RG=C.roofGeo(),f=C.M.roof.df[DF.i];if(!exact){dS=r05(dS);dTr=r05(dTr)}const g=DF.dG0+dS,t=DF.dT0+dTr;/* Fang 5 cm: Verschiebung in 5-cm-Schritten */dfSet(f,RG,g,t);const I=dfInfo(f,RG);DFTIP={i:DF.i,txt:'ab Giebel '+I.dG.toFixed(2)+' · ab Traufe '+I.dT.toFixed(2)+' m'+(DF.buf?' · Verschiebung '+DF.buf+' m · Enter':' · Zahl tippen = genau')}}
function dfEnd(cancel){const d=DF;DF=null;DFTIP=null;const f=C.M.roof.df[d.i];
 if(cancel||!d.moved){if(d.moved){f.s=d.o.s;f.c=d.o.c}C.refresh();if(cancel)C.say('Abgebrochen.');return}
 const RG=C.roofGeo(),I=dfInfo(f,RG);C.commitSel('DACH');selDF(d.i);C.say('Dachfenster '+(d.i+1)+': ab Giebel '+I.dG.toFixed(2)+' m, ab Traufe '+I.dT.toFixed(2)+' m. Ctrl+Z holt zurück.')}
// Dachfenster im Eigenschaftenfeld markieren (mod/bauteile.js führt die Auswahl)
function selDF(i){const b=document.querySelector(`#props [data-bdfi="${i}"]`);if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
H.down.unshift((e,p)=>{if(e.button!==0||C.tool!=='sel')return false;
 if(C.viewMode==='plan'){const t=e.target.closest&&e.target.closest('[data-bdf]');if(t&&!e.shiftKey)dfStart(e,p,+t.dataset.bdf,'plan');return false}// mod/bauteile wählt
 if(C.viewMode==='ansicht'){const t=e.target.closest&&e.target.closest('[data-pzdf]');if(!t)return false;const i=+t.dataset.pzdf;if(C.sel!=='DACH')C.select('DACH');selDF(i);dfStart(e,p,i,'elev');return true}
 return false});
H.move.unshift((e,p)=>{if(!DF)return false;if(!DF.moved&&Math.hypot(e.clientX-DF.x0,e.clientY-DF.y0)<4)return true;DF.moved=true;const r=dfDelta(p);DF.last=r;
 DF.ax=Math.abs(r.dS)>=Math.abs(r.dTr)?'s':'t';if(DF.buf)return true;dfApply(r.dS,r.dTr);C.renderPlan();return true});
H.up.unshift(()=>{if(!DF)return false;if(DF.buf){typedDF();return true}dfEnd(false);return true});
function typedDF(){const v=parseFloat(DF.buf.replace(',','.'));if(isNaN(v)){dfEnd(false);return}const r=DF.last||{dS:1,dTr:0},ax=DF.ax||'s';
 const dS=ax==='s'?Math.sign(r.dS||1)*v:0,dTr=ax==='t'?Math.sign(r.dTr||1)*v:0;DF.moved=true;dfApply(dS,dTr,true);dfEnd(false)}
window.addEventListener('keydown',e=>{if(!DF)return;const k=e.key;
 if(/^[0-9.,]$/.test(k)||(k==='-'&&!DF.buf)){DF.buf+=k;dfApply(0,0);C.renderPlan();e.preventDefault();e.stopPropagation();return}
 if(k==='Backspace'){DF.buf=DF.buf.slice(0,-1);e.preventDefault();e.stopPropagation();return}
 if(k==='Enter'){e.preventDefault();e.stopPropagation();if(DF.buf)typedDF();return}
 if(k==='Escape'){e.preventDefault();e.stopPropagation();dfEnd(true)}},true);
// Tipp beim Ziehen im Plan
H.planDraw.push(()=>{if(!DFTIP||!DF||DF.mode!=='plan')return'';const RG=C.roofGeo(),f=C.M.roof.df[DFTIP.i];if(!RG||!f)return'';const sm=RG.s0+(RG.s1-RG.s0)*(f.s??.5),ce=dfInfo(f,RG).ce,cc=RG.cm+(ce-RG.cm)*(f.c??.5),q=C.W2S(RG.X?[sm,cc]:[cc,sm]);return tipSvg(q,DFTIP.txt)});
function tipSvg(q,t){const w=t.length*6.3+10;return `<g class="hint" pointer-events="none"><rect x="${q[0]+14}" y="${q[1]-30}" width="${w}" height="17" rx="4" fill="#16181d" opacity=".85"/><text x="${q[0]+19}" y="${q[1]-18}" font-size="11" fill="#fff" font-family="${C.FONT}">${esc(t)}</text></g>`}
// Fassade: Dachfenster anklickbar (sichtbare Dachseite)
H.elevDraw.push(D=>{if(C.viewMode!=='ansicht'||!D||!D.E||D.E.cut||!D.RG||!D.RG.solids)return'';const E=D.E;ELE=E;const U=q=>dot(sub(q,E.O),E.u);let o='',i=-1;
 for(const S of D.RG.solids){if(!S.dfen||S.gaube)continue;i++;const q=S.top;if(!q||q.length<4)continue;
  const a=q[0],b=q[1],c=q[3],v1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[v1[1]*v2[2]-v1[2]*v2[1],v1[2]*v2[0]-v1[0]*v2[2],v1[0]*v2[1]-v1[1]*v2[0]];if(n[2]<0)n=n.map(v=>-v);
  if(n[0]*E.v[0]+n[1]*E.v[1]>=0)continue;
  const P=q.map(r=>C.W2S([U(r),r[2]]).map(v=>v.toFixed(1)).join(',')).join(' '),on=C.sel==='DACH'&&DF&&DF.i===i;
  o+=`<polygon class="pzdf" data-pzdf="${i}" points="${P}" fill="${on?'rgba(10,132,255,.25)':'rgba(0,0,0,0)'}" stroke="${on?'#0a84ff':'none'}" stroke-width="1.5" pointer-events="all" style="cursor:move"/>`;
  if(DF&&DF.i===i&&DFTIP){const m=C.W2S([U(q[2]),q[2][2]]);o+=tipSvg(m,DFTIP.txt)}}
 return o});

/* ================= 5. Beschriftungen ohne Überlagerung ================= */
const ov=(a,b,m=1)=>a.x0<b.x1-m&&a.x1>b.x0+m&&a.y0<b.y1-m&&a.y1>b.y0+m;
function declutter(){const svg=C.svg;if(!svg||C.viewMode!=='plan'||!C.M)return;const its=items(C.M.cur);if(!its.length)return;
 const sr=svg.getBoundingClientRect();if(!sr.width)return;const RL=C.ruhelage,K1=RL.k(),near=Math.max(30*K1,C.pv.s*.6),alt=RL.lesen('entflechten'),neu=new Map(),nr=new Map();// mod:ruhelage gleiche Lage bei jedem Zoom
 const ob=its.map(x=>{const B=bboxP(x.g.ring.map(C.W2S));return{x0:B[0]-near,y0:B[1]-near,x1:B[2]+near,y1:B[3]+near}});
 const T=[...svg.querySelectorAll('text')].filter(t=>!t.closest('.hint,defs,clipPath,pattern,mask')&&t.textContent.trim()&&!(t.parentNode!==svg&&t.parentNode.querySelector('[data-tx^="r:"]')));// Raumstempel rückt als Ganzes (mod/ug6.js stempelFrei)
 const bx=[];for(const t of T){const r=t.getBoundingClientRect();if(!r.width||!r.height)continue;const b={t,x0:r.left-sr.left,y0:r.top-sr.top,x1:r.right-sr.left,y1:r.bottom-sr.top};
  const c=[(b.x0+b.x1)/2,(b.y0+b.y1)/2];b.mv=ob.some(o=>c[0]>o.x0&&c[0]<o.x1&&c[1]>o.y0&&c[1]<o.y1);bx.push(b)}
 const placed=bx.filter(b=>!b.mv),wd=C.lw?C.lw(.13):.6;let n=0;
 // Umrisse der Elemente sind ebenfalls Hindernisse (ausser dem, in dem die Beschriftung schon steht)
 const obj=its.map(x=>{const B=bboxP(x.g.ring.map(C.W2S));return{x0:B[0]-2,y0:B[1]-2,x1:B[2]+2,y1:B[3]+2}});
 // Text und Stelle im Modell (auf 1 dm), von mehreren gleichen der nächste
 const schl=b=>{if(b.key)return b.key;const t=b.t.closest('[data-id]'),k=(t?t.getAttribute('data-id'):'')+'|'+b.t.textContent,i=nr.get(k)||0;nr.set(k,i+1);return b.key=k+'|'+i};
 for(const b of bx){if(!b.mv)continue;schl(b);const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2,hin=obj.filter(o=>!(cx>o.x0&&cx<o.x1&&cy>o.y0&&cy<o.y1)),hit=c=>placed.some(q=>ov(c,q))||hin.some(o=>ov(c,o,0));
  if(alt?!alt.has(schl(b)):!hit(b)){placed.push(b);continue}
  const h=b.y1-b.y0+2*K1,w=b.x1-b.x0;let best=null;const key=schl(b);
  if(alt){const e=alt.get(key);if(e){const dx=e[0]*C.pv.s,dy=e[1]*C.pv.s;best={c:{x0:b.x0+dx,y0:b.y0+dy,x1:b.x1+dx,y1:b.y1+dy},dx,dy}}}else
  for(let k=1;k<=8&&!best;k++)for(const [dx,dy] of [[0,k*h],[0,-k*h],[k*w*.6,0],[-k*w*.6,0],[k*w*.5,k*h],[-k*w*.5,k*h],[k*w*.5,-k*h],[-k*w*.5,-k*h]]){
   const c={x0:b.x0+dx,y0:b.y0+dy,x1:b.x1+dx,y1:b.y1+dy};if(!hit(c)){best={c,dx,dy};break}}
  if(!best){placed.push(b);continue}
  neu.set(key,[best.dx/C.pv.s,best.dy/C.pv.s]);
  const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('transform',`translate(${best.dx.toFixed(1)},${best.dy.toFixed(1)})`);g.setAttribute('data-pzlab','1');
  b.t.parentNode.insertBefore(g,b.t);g.appendChild(b.t);n++;
  if(Math.hypot(best.dx,best.dy)>h*1.4){const c=best.c,o0=[(b.x0+b.x1)/2,(b.y0+b.y1)/2],P=[clamp(o0[0],c.x0,c.x1),best.dy>0?c.y0:best.dy<0?c.y1:(c.y0+c.y1)/2];if(best.dy===0)P[0]=best.dx>0?c.x0:c.x1;
   const ln=document.createElementNS('http://www.w3.org/2000/svg','line');const A=[clamp(P[0],b.x0,b.x1),best.dy>0?b.y1:best.dy<0?b.y0:(b.y0+b.y1)/2];if(best.dy===0)A[0]=best.dx>0?b.x1:b.x0;
   for(const [k,v] of [['x1',A[0]],['y1',A[1]],['x2',P[0]],['y2',P[1]],['stroke','#555'],['stroke-width',wd],['pointer-events','none'],['data-pzlead','1']])ln.setAttribute(k,typeof v==='number'?v.toFixed(1):v);
   g.parentNode.insertBefore(ln,g)}
  placed.push(best.c)}
 if(!alt)RL.merken('entflechten',neu);
 return n}
H.planPost.push(()=>{try{declutter()}catch(e){console.warn(e)}});

/* ================= Befehle ================= */
H.commands.push((s)=>{s=s.trim();
 let m=s.match(/^haarlinien?(?:\s+(an|ein|aus))?$/);if(m)return haar(m[1]?m[1]!=='aus':undefined);
 m=s.match(/^ummauer\w*(?:\s+(.+))?$/);if(m){const id=C.sel;if(!kindP(id))return 'Zuerst einen Schacht, Kamin oder eine Freiform wählen, dann «ummauern».';
  let t=null;if(m[1]){const q=m[1].trim();t=Object.keys(C.WT).find(k=>k.toLowerCase()===q||WTN(k).toLowerCase().includes(q))||null}return ummauern(id,t)}
 return null});

C.praezis={get DR(){return DR},get DF(){return DF},fit,wallLines,items,sidesOf,ummauern,haar,get HAAR(){return HAAR},declutter,snapMove};
