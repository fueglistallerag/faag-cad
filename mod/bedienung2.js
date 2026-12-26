// mod:bedienung2 – Zeichnen und Bearbeiten wie in Revit/Archicad (Christian 19.12.2026, diktiert):
//  1. Maus: links ziehen auf leerer Fläche = Auswahlfenster (links→rechts: ganz drin, rechts→links: berührt),
//     rechts ziehen = ebenfalls Auswahlfenster, rechts klicken = Kontextmenü; Verschieben nur mit gedrücktem Mausrad
//     oder zwei Fingern (Tablet, mit Zoom).
//  2. Wand zeichnen: Zahl tippen öffnet am Cursor «Länge | Winkel»; Tab wechselt, Winkel relativ zur vorigen Wand
//     (auf der Seite des Cursors), erste Wand ab Osten. Enter setzt die Wand.
//  3. Esc beendet das Werkzeug, danach Enter = letztes Werkzeug wieder.
//  4. Bezugslinie beim Wandzeichnen: Aussenwand = Aussenkante (getippte Länge ist das Aussenmass, wie es die Vermassung zeigt;
//     Christian 26.12.2026: «ich gebe ein 10.56, gezeichnet wird es mit 10.555»), Innenwand = Achse. Leertaste wechselt Achse / links / rechts,
//     Anzeige am Cursor und gestrichelte Bezugslinie.
//  5. Temporäre Hilfsmasse: beim Ansetzen einer Wand an eine Wand der Abstand zu den nächsten Wänden links/rechts;
//     Stütze, Schacht, Kamin, Briefkasten, Unterzug, Aussparung, Treppe, Dachfenster, Bibliotheksobjekt zeigen beim
//     Anwählen und Ziehen die Abstände zu den nächsten Wänden in allen vier Richtungen. Mass anklicken, Wert tippen,
//     Enter: das Element springt an die neue Lage (Wände/Öffnungen/Räume: Masse des Kerns, gleiches Aussehen).
//  6. Werkzeug «Messen» vorne im Register Zeichnen: Punkt zu Punkt mit Fang, nur Anzeige (Länge, Δx/Δy, Winkel).
//  7. Wand verschieben (an der Fläche) und Wandende ziehen: Fang wie beim Zeichnen – Kante, Kern, Schichtgrenze,
//     Achse, Flucht anderer Wände, mit Spurlinie und Abstandsmass.
//  8. Eingetippte Masse sind fix: ändert man danach Breite/Grösse/Länge, wächst das Element zur freien Seite.
const C=window.CAD;const H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */,fm=v=>C.fm(v),esc=s=>C.esc(String(s??''));
const DEG=Math.PI/180,BLAU='#0a84ff',GRUEN='#1a7f37',ORANGE='#e8590c';
const rot=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a)];
const inPlan=()=>C.viewMode==='plan'&&!C.blattLayout;
const fmA=d=>(Math.round(d*10)/10).toFixed(1).replace(/\.0$/,'')+'°';
const isInput=t=>t&&t.matches&&t.matches('input,select,textarea,[contenteditable],[contenteditable] *');

{const st=document.createElement('style');st.textContent=
 '#b2in{position:absolute;z-index:9;display:none;background:#fff;border:1.5px solid '+BLAU+';border-radius:6px;box-shadow:0 4px 14px rgba(10,132,255,.22);padding:4px 6px;font-size:12px;font-family:inherit;color:#0a2540;white-space:nowrap}'+
 '#b2in label{display:inline-flex;align-items:center;gap:3px;margin-right:6px}#b2in input{width:58px;border:1px solid #c9d3de;border-radius:4px;padding:2px 4px;font-size:13px;font-weight:600;color:#0a2540}'+
 '#b2in input:focus{outline:none;border-color:'+BLAU+';background:#eef6ff}#b2in small{color:#6b7280;display:block;margin-top:2px;font-size:10.5px}';
 document.head.appendChild(st)}

/* =============== gemeinsame Geometrie =============== */
function wallsLv(lv){return C.M.walls.filter(w=>w.lv===(lv||C.M.cur))}
// Wandflächen (beide Fertigkanten), an den Ecken gestutzt
function faces(lv,skip){C.joints();const out=[];for(const w of wallsLv(lv)){if(skip&&skip.has(w.id))continue;const I=C.infC.get(w.id)||C.info(w),E=C.J&&C.J.get(w.id),n=I.ly.length;
 for(const [b,li,sd] of [[0,0,0],[n,n-1,1]]){let s0=0,s1=I.L;if(E&&E[0]&&E[0].lay&&E[1]&&E[1].lay){s0=E[0].lay[li][sd];s1=E[1].lay[li][sd]}out.push({a:C.pt(I,s0,I.d[b]),b:C.pt(I,s1,I.d[b]),w})}}
 return out}
// Strahl von p in Richtung d: nächste Wandfläche (Abstand ≥ tmin)
function ray(p,d,tmin,F,max=15){let best=null;for(const f of F){const seg=sub(f.b,f.a),den=cr(d,seg);if(Math.abs(den)<1e-9)continue;const t=cr(sub(f.a,p),seg)/den,u=cr(sub(f.a,p),d)/den;
 if(t>=tmin-1e-6&&t<max&&u>=-1e-6&&u<=1+1e-6&&(!best||t<best.t))best={t,f}}return best}

/* temporäres Mass (gleiches Aussehen wie im Kern: blau, Wert im Kästchen); key = anklickbar */
function tdim(a,b,key,off=0,col=BLAU){const u=nrm(sub(b,a)),n=[-u[1],u[0]],A=add(a,mul(n,off)),B=add(b,mul(n,off)),p=C.W2S(A),q=C.W2S(B),pa=C.W2S(a),pb=C.W2S(b);
 const L=dist(a,b);if(L<0.004)return'';const t=C.fmPlan?C.fmPlan(L):fm(L),/* mod:eingabe mm-genau, 17.22⁵ */c=C.W2S(mul(add(A,B),.5)),wd=t.length*7.4+12,fx=key&&FIXSHOW(key);
 let o=`<g pointer-events="none" class="hint"><line x1="${pa[0]}" y1="${pa[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${col}" stroke-width=".8"/><line x1="${pb[0]}" y1="${pb[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width=".8"/><line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${col}" stroke-width="1.2"/><circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${col}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="${col}"/></g>`;
 o+=key?`<g data-b2ed="${esc(key)}" class="hint" style="cursor:text"><title>Mass anklicken und neuen Wert tippen</title>`:'<g pointer-events="none" class="hint">';
 o+=`<rect x="${c[0]-wd/2}" y="${c[1]-10}" width="${wd}" height="20" rx="5" fill="#fff" stroke="${col}" stroke-width="${fx?2.4:1.5}"/><text x="${c[0]}" y="${c[1]+4.5}" text-anchor="middle" font-size="13" font-weight="600" fill="${col}" font-family="${C.FONT}">${esc(t)}</text>`;
 if(fx)o+=`<g transform="translate(${c[0]+wd/2-2},${c[1]-14})"><rect x="0" y="2" width="9" height="7" rx="1.2" fill="${col}"/><path d="M2 3V1.5a2.5 2.5 0 0 1 5 0V3" fill="none" stroke="${col}" stroke-width="1.3"/></g>`;
 return o+'</g>'}
function pill(c,t,col='#16181d'){const w=t.length*6.3+12;return `<g class="hint" pointer-events="none"><rect x="${c[0]}" y="${c[1]}" width="${w}" height="18" rx="9" fill="${col}" opacity=".88"/><text x="${c[0]+6}" y="${c[1]+12.5}" font-size="11" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(t)}</text></g>`}

/* =============== 1. Maus: Auswahlfenster, Rad = verschieben, Touch =============== */
let BOX=null,PEND=null;// BOX {x0,y0,p0,p1,moved,btn}; PEND: Klick auf Raum, wird beim Ziehen zum Fenster
const nothingHit=e=>{const t=e.target;if(t.closest&&t.closest('[data-ed],[data-door],[data-grip],[data-sec],[data-b2ed],[data-bdf],[data-tx],[data-zg],[data-kxbg],.grip'))return false;return !C.hitId(e)};
function boxStart(e,p,btn){BOX={x0:e.clientX,y0:e.clientY,p0:p,p1:p,moved:false,btn};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}}
function crossIds(a,b){// alles, was das Fenster berührt
 const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);const out=new Set(C.idsInBox(a,b));const lv=C.M.cur;
 const segHit=(p,q)=>{// Liang-Barsky
  let t0=0,t1=1;const dx=q[0]-p[0],dy=q[1]-p[1];for(const [pp,qq] of [[-dx,p[0]-x0],[dx,x1-p[0]],[-dy,p[1]-y0],[dy,y1-p[1]]]){if(Math.abs(pp)<1e-12){if(qq<0)return false}else{const r=qq/pp;if(pp<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}}return true};
 const polyHit=P=>P.some(q=>q[0]>=x0&&q[0]<=x1&&q[1]>=y0&&q[1]<=y1)||C.inPoly([(x0+x1)/2,(y0+y1)/2],P)||P.some((q,i)=>segHit(q,P[(i+1)%P.length]));
 for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w);const P=[C.pt(I,0,I.T/2),C.pt(I,I.L,I.T/2),C.pt(I,I.L,-I.T/2),C.pt(I,0,-I.T/2)];if(polyHit(P))out.add(w.id)}
 for(const r of C.M.rooms)if(r.lv===lv&&polyHit(r.poly))out.add(r.id);
 for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==lv)continue;const I=C.infC.get(w.id)||C.info(w);if(segHit(C.pt(I,o.t-o.w/2,0),C.pt(I,o.t+o.w/2,0)))out.add(o.id)}
 // übrige Arten: Umriss am Bildschirm (Linien, Treppen, Bauteile, Symbole …)
 const s0=C.W2S([x0,y1]),s1=C.W2S([x1,y0]),sr=C.svg.getBoundingClientRect(),R={l:Math.min(s0[0],s1[0])+sr.left,r:Math.max(s0[0],s1[0])+sr.left,t:Math.min(s0[1],s1[1])+sr.top,b:Math.max(s0[1],s1[1])+sr.top};
 for(const g of C.svg.querySelectorAll('[data-id]')){const id=g.dataset.id;if(out.has(id)||id==='PK'||id==='DACH')continue;const k=C.kindOf(id);if(k==='wall'||k==='room'||k==='open')continue;const el=C.findAny(id);if(!el||(el.lv&&el.lv!==lv))continue;
  const rr=g.getBoundingClientRect();if(!rr.width&&!rr.height)continue;if(rr.right>=R.l&&rr.left<=R.r&&rr.bottom>=R.t&&rr.top<=R.b)out.add(id)}
 return [...out]}
function boxEnd(e){const B=BOX;BOX=null;if(!B.moved){C.renderPlan();return false}
 const cross=B.p1&&C.W2S(B.p1)[0]<C.W2S(B.p0)[0];const ids=cross?crossIds(B.p0,B.p1):C.idsInBox(B.p0,B.p1);
 C.hl=new Set(ids);C.sel=null;if(ids.length===1){C.hl=new Set();C.select(ids[0])}else C.refresh();
 C.say(ids.length?ids.length+(ids.length===1?' Element':' Elemente')+' gewählt ('+(cross?'berührt':'ganz im Fenster')+'). Ziehen verschiebt, Entf löscht.':'Nichts im Fenster.');return true}
H.down.push((e,p)=>{
 if(!inPlan())return false;
 if(e.pointerType==='touch'&&TOUCH.size>=2)return true;
 if(e.button===2){// rechts: Kontextmenü beim Loslassen (mod/kontext), Ziehen = Fenster, nie verschieben
  if(C.tool==='sel')boxStart(e,p,2);return true}
 if(e.button!==0||C.tool!=='sel'||e.shiftKey)return false;
 if(!nothingHit(e)){const id=C.hitId(e);if(id&&C.kindOf(id)==='room'&&!e.target.closest('[data-ed],[data-tx]'))PEND={x0:e.clientX,y0:e.clientY,p0:p,id};return false}
 boxStart(e,p,0);return true});
H.move.unshift((e,p)=>{
 if(PEND&&!BOX){if(!(e.buttons&1)){PEND=null;return false}if(Math.hypot(e.clientX-PEND.x0,e.clientY-PEND.y0)>6&&!C.drag){BOX={x0:PEND.x0,y0:PEND.y0,p0:PEND.p0,p1:p,moved:true,btn:0};PEND=null;try{C.svg.setPointerCapture(e.pointerId)}catch(_){}C.renderPlan();return true}return false}
 if(!BOX)return false;
 if(!BOX.moved&&Math.hypot(e.clientX-BOX.x0,e.clientY-BOX.y0)<6)return true;
 BOX.moved=true;BOX.p1=p;C.cursor=p;C.renderPlan();return true});
H.up.push((e)=>{PEND=null;if(!BOX)return false;const btn=BOX.btn;const r=boxEnd(e);
 if(btn===2)return r;// ohne Bewegung hat mod/kontext das Menü schon geöffnet
 if(!r){C.select(null);}return true});
function boxSvg(){if(!BOX||!BOX.moved||!BOX.p1)return'';const a=C.W2S(BOX.p0),b=C.W2S(BOX.p1),cross=b[0]<a[0],x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);
 const col=cross?GRUEN:BLAU;return `<g class="hint" pointer-events="none" data-b2box="${cross?'cross':'win'}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cross?'rgba(26,127,55,.08)':'rgba(10,132,255,.08)'}" stroke="${col}" stroke-width="1.2" ${cross?'stroke-dasharray="6 4"':''}/>`+
  pill([b[0]+10,b[1]+8],cross?'berührt':'ganz drin',col)+'</g>'}
// Touch: zwei Finger = verschieben und zoomen
const TOUCH=new Map();let TP=null;
function tpStart(){const [a,b]=[...TOUCH.values()];TP={m:[(a.x+b.x)/2,(a.y+b.y)/2],d:Math.hypot(a.x-b.x,a.y-b.y)||1,cx:C.pv.cx,cy:C.pv.cy,s:C.pv.s};BOX=null;PEND=null;if(C.drag){C.drag=null;C.preview=null}}
function tpMove(){const [a,b]=[...TOUCH.values()],m=[(a.x+b.x)/2,(a.y+b.y)/2],d=Math.hypot(a.x-b.x,a.y-b.y)||1,r=C.svg.getBoundingClientRect();
 const s=Math.max(4,Math.min(200000,TP.s*d/TP.d));// Punkt unter der ersten Mitte bleibt unter der neuen Mitte
 const W0=[TP.cx+(TP.m[0]-r.left-r.width/2)/TP.s,TP.cy-(TP.m[1]-r.top-r.height/2)/TP.s];
 C.pv.s=s;C.pv.cx=W0[0]-(m[0]-r.left-r.width/2)/s;C.pv.cy=W0[1]+(m[1]-r.top-r.height/2)/s;C.renderPlan()}
function touchInit(){const s=C.svg;if(!s||s.dataset.b2t)return;s.dataset.b2t='1';s.style.touchAction='none';
 s.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;TOUCH.set(e.pointerId,{x:e.clientX,y:e.clientY});if(TOUCH.size===2&&inPlan()){tpStart();C.renderPlan();e.stopImmediatePropagation()}},true);
 s.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||!TOUCH.has(e.pointerId))return;TOUCH.set(e.pointerId,{x:e.clientX,y:e.clientY});if(TOUCH.size>=2&&TP){tpMove();e.stopImmediatePropagation()}},true);
 const end=e=>{if(e.pointerType!=='touch')return;const had=TP;TOUCH.delete(e.pointerId);if(TOUCH.size<2)TP=null;if(had)e.stopImmediatePropagation()};
 s.addEventListener('pointerup',end,true);s.addEventListener('pointercancel',end,true)}

/* =============== 3. Esc beendet, Enter = letztes Werkzeug =============== */
let LASTTOOL=null,TOOLSEEN=null;
const toolName=t=>{const x=C.TOOLS.find(q=>q[0]===t);return x?x[1]:t};
function toolWatch(){const t=C.tool;if(t===TOOLSEEN)return;TOOLSEEN=t;if(t&&t!=='sel')LASTTOOL=t;if(t!=='wall'){inClose();CHAIN=null}if(t!=='messen'){MS=null}}

/* =============== 2./4. Wand: Länge|Winkel tippen, Bezugslinie =============== */
let REF='auto';// 'auto' (Aussenwand: aussen, sonst Achse) | 'links' | 'achse' | 'rechts'
const REFNAME={aussen:'aussen',links:'links bündig',achse:'Achse',rechts:'rechts bündig'};
const istAW=()=>/^AW/.test(C.wtype||'')||!!(C.WT[C.wtype]&&(C.WT[C.wtype].aw||(C.WT[C.wtype].layers||[]).some(l=>l[0]==='daemm')));
// Zug beginnt auf einem Schnittpunkt des Achsrasters: die Rasterachse ist die Wandachse
const aufRaster=()=>{const q=C.drawPts&&C.drawPts[0],X=q&&(C.M.raster||[]).length?(C.M.axes||[]).filter(a=>a.a&&a.b&&Math.abs(cr(nrm(sub(a.b,a.a)),sub(q,a.a)))<.002):[];return X.some(x=>X.some(y=>Math.abs(cr(nrm(sub(x.b,x.a)),nrm(sub(y.b,y.a))))>.1))};
const ref=()=>REF==='auto'?(istAW()&&!aufRaster()?'aussen':'achse'):REF;
const wT=()=>{try{return C.tw({type:C.wtype})}catch(_){return .2}};
// Achse aus Bezugslinie a→b: links bündig = Wand rechts der Linie
function refOff(u){const n=[-u[1],u[0]],T=wT();const r=ref();return r==='links'?mul(n,-T/2):r==='rechts'?mul(n,T/2):[0,0]}
/* Aussenwand auf ihrer Aussenkante zeichnen. Alle Punkte des Zugs sind Hausecken aussen; die Achse liegt T/2 innen, an den Ecken im Schnitt
   der Achsen. So ist jede getippte Länge genau das Aussenmass, auch neben einer schrägen Wand, in jeder Reihenfolge und Richtung. */
const aws=()=>C.M.walls.filter(w=>w.lv===C.M.cur&&!w.arc&&!w.vw&&C.aussenmass&&C.aussenmass.isAW(w));
const winf=w=>C.info(w);
function aussenK(w){const I=winf(w),s=C.aussenmass.outSide(w);const d=s>0?Math.max(...I.d):s<0?Math.min(...I.d):null;return d==null?null:{I,d,a:C.pt(I,0,d),b:C.pt(I,I.L,d)}}
// Hausecke aussen am Wandende w[k]: Schnitt der Aussenkanten zweier Wände, bei einem freien Ende die Kante selbst
function eckeAussen(w,k,W=aws()){const K=aussenK(w);if(!K)return null;for(const o of W){if(o===w)continue;for(const j of ['a','b'])if(dist(o[j],w[k])<.015){const O=aussenK(o);if(!O||Math.abs(cr(O.I.u,K.I.u))<.02)continue;const X=lineX(K.a,K.b,O.a,O.b);if(X)return X}}return K[k]}
// Fang auf ein Wandende (Achse) meint die Hausecke
function aussenPkt(q){if(ref()!=='aussen'||!q||C.snapInfo&&C.snapInfo.bu&&C.snapInfo.p===q)return q;const W=aws();for(const w of W)for(const k of ['a','b'])if(dist(w[k],q)<.015)return eckeAussen(w,k,W)||q;return q}
(H.snapPts=H.snapPts||[]).push(()=>{if(C.tool!=='wall'||!inPlan()||ref()!=='aussen')return[];const W=aws();return W.flatMap(w=>['a','b'].map(k=>eckeAussen(w,k,W)).filter(Boolean))});
// Aussenseite einer neuen Kante a→b: +1 rechts, -1 links. Innen ist, wo die übrigen Aussenwände stehen; die erste Wand allein: rechts aussen
function seite(a,b,ohne){const u=nrm(sub(b,a));let s=0,n=0;for(const w of aws()){if(w===ohne)continue;for(const q of [w.a,w.b]){s+=cr(u,sub(q,a));n++}}s=n?s/n:0;return s<-.25?-1:1}
const aussenAchse=(a,b,s)=>{const u=nrm(sub(b,a)),o=mul([-u[1],u[0]],s*wT()/2);return[add(a,o),add(b,o)]};
// Dämmung auf die Aussenseite: s wie in seite(), Wand notfalls umkehren
function daemmAussen(w,a,b,s){const I=winf(w);let m=0;I.ly.forEach((l,i)=>{if(l[0]==='daemm')m+=(I.d[i]+I.d[i+1])/2*l[1]});if(!m)return;const u=nrm(sub(b,a)),aus=mul([-u[1],u[0]],-s);
 if(dot(mul(I.n,Math.sign(m)),aus)<0){[w.a,w.b]=[w.b,w.a];for(const o of C.M.open)if(o.wall===w.id)o.t=I.L-o.t}}
/* Neue Aussenwand an eine bestehende anhängen (Christian 26.12.2026: «Da habe ich keinen Fallpunkt, wenn ich eine neue Wand aussen dran anhängen …
   ich will jetzt zum Beispiel das bündig Aussenwand haben. Dass nachher die Isolation durchläuft»): an jeder Hausecke und jedem Wandende drei
   angeschriebene Fangpunkte. Läuft die neue Wand in der Flucht der bestehenden weiter, liegt die genannte Kante auf derselben Linie. */
const BLAB={aussen:'aussen bündig',kern:'Kern bündig',innen:'innen bündig'};
function kanten(w){const I=winf(w),s=C.aussenmass.outSide(w);if(!s)return null;const hi=Math.max(...I.d),lo=Math.min(...I.d),k0=I.d[I.core],k1=I.d[I.core+1],o={I,s,aussen:s>0?hi:lo,innen:s>0?lo:hi,kern:s>0?Math.max(k0,k1):Math.min(k0,k1)};if(Math.abs(o.kern-o.aussen)<.002)o.kern=null;return o}
const kLinie=(K,art)=>[C.pt(K.I,0,K[art]),C.pt(K.I,K.I.L,K[art])];
const quer=(w,k,W)=>W.find(o=>o!==w&&['a','b'].some(j=>dist(o[j],w[k])<.015)&&Math.abs(cr(winf(o).u,winf(w).u))>.2);
let BPK={k:'',L:[]};
function buendigPkt(){const W=aws(),key=C.VER+'|'+C.M.cur+'|'+W.map(w=>w.id+w.a+w.b+w.type).join();if(key===BPK.k)return BPK.L;const L=[],neu=x=>{const y=L.find(z=>z.art===x.art&&dist(z.p,x.p)<.002);if(y)y.ws.push(...x.ws.filter(w=>!y.ws.includes(w)));else L.push(x)};
 for(const w of W){const K=kanten(w);if(!K)continue;for(const k of ['a','b']){const o=quer(w,k,W),O=o&&kanten(o);
  for(const art of ['aussen','kern','innen']){if(K[art]==null)continue;const l=kLinie(K,art);if(!O){if(!o)neu({p:C.pt(K.I,k==='a'?0:K.I.L,K[art]),art,ws:[w.id]});continue}
   if(O[art]!=null){const X=lineX(...l,...kLinie(O,art));if(X)neu({p:X,art,ws:[w.id,o.id]})}
   if(art!=='aussen'){const X=lineX(...l,...kLinie(O,'aussen'));if(X)neu({p:X,art,ws:[w.id]})}}}}
 BPK={k:key,L};return L}
const buAn=()=>C.tool==='wall'&&inPlan()&&ref()==='aussen';
(H.wsnap=H.wsnap||[]).unshift((p,e)=>{if(!buAn()||e&&e.altKey||C.drawPts.length)return null;let best=null,bd=12/C.pv.s;for(const x of buendigPkt()){const d=dist(x.p,p);if(d<bd){bd=d;best=x}}return best?{p:[...best.p],kind:'pt',fang:true,fk:'ecke',lab:BLAB[best.art],bu:best}:null});
/* Vorhandener Versatz: läuft eine Aussenwand neben der Flucht der anschliessenden weiter, stellt ein Klick sie aussen bündig. Ein Rücksprung
   kann gewollt sein, darum keine Meldung in der Prüfung, nur Knopf und Rechtsklick bei der gewählten Wand. */
const hasD=w=>winf(w).ly.some(l=>l[0]==='daemm');
function versatz(w){if(!w||!C.aussenmass.isAW(w)||w.arc||w.bg)return null;const K=kanten(w);if(!K)return null;const u=K.I.u;let best=null;
 for(const o of aws()){if(o===w||o.lv!==w.lv)continue;const O=kanten(o);if(!O||hasD(o)!==hasD(w)/* ohne Dämmung in der Flucht: Rücksprung gewollt */||Math.abs(cr(u,O.I.u))>.0002||dot(mul(K.I.n,K.s),mul(O.I.n,O.s))<.9)continue;
  for(const k of ['a','b'])for(const j of ['a','b']){const r=sub(o[j],w[k]),d=k==='a'?mul(u,-1):u;if(Math.abs(dot(r,u))>.6||dot(sub(o[j==='a'?'b':'a'],w[k]),d)<.3)continue;
   const q=dot(sub(C.pt(O.I,0,O.aussen),C.pt(K.I,0,K.aussen)),K.I.n);if(Math.abs(q)<.002||Math.abs(q)>.6)continue;if(!best||Math.abs(q)<Math.abs(best.q))best={o,k,j,q,n:K.I.n}}}
 return best}
function buendigStellen(id){const w=C.findAny(id),V=versatz(w);if(!V)return null;const I=winf(w),u=I.u,m=mul(V.n,V.q),A0=[...w.a],a1=add(w.a,m),lv=w.lv,oeff=(x,d)=>C.M.open.forEach(z=>{if(z.wall===x.id)z.t-=d});
 const W=C.M.walls.filter(x=>x!==w&&x!==V.o&&x.lv===lv&&!x.arc&&!x.bg),H0=quer(V.o,V.j,aws().filter(x=>x!==w)),neu={};
 for(const x of W){const X=winf(x);for(const k of ['a','b']){const r=sub(x[k],A0),al=dot(r,u),pp=Math.abs(cr(u,r));if(pp>I.T/2+.02||al<-.02||al>I.L+.02)continue;
   if(Math.abs(cr(X.u,u))<.1){if(x.vw&&x.vw.h===w.id&&k==='a'){x.a=add(x.a,m);x.b=add(x.b,m)}continue}
   if(x===H0)continue;const s=dot(m,V.n)/dot(X.u,V.n),v=mul(X.u,s);x[k]=add(x[k],v);if(k==='a')oeff(x,s);for(const e of ['a','b'])if(dist(sub(x[k],v),w[e])<.02)neu[e]=[...x[k]]}}
 const na=V.k,fe=na==='a'?'b':'a',P={};P[na]=H0?lineX(H0.a,H0.b,a1,add(a1,u)):null;if(!P[na]){const r=sub(V.o[V.j],a1);P[na]=add(a1,mul(u,dot(r,u)))}
 P[fe]=neu[fe]||null;if(!P[fe]){const z=C.aussenmass.wallAtEnd(w,fe);P[fe]=z&&z.o!==H0?lineX(z.o.a,z.o.b,a1,add(a1,u)):add(w[fe],m)}
 oeff(w,dot(sub(P.a,a1),u));w.a=P.a;w.b=P.b;C.joints();C.refitRooms=true;return`Wand ${w.nr||w.id} steht aussen bündig mit Wand ${V.o.nr||V.o.id} (${C.fmPlan(Math.abs(V.q))} m verschoben).`}
(H.propsAdd=H.propsAdd||[]).push((el,id)=>{if(!el||!id||C.kindOf(id)!=='wall'||!inPlan())return'';const V=versatz(el);return V?`<p class="sub" style="margin-top:8px">Aussen ${C.fmPlan(Math.abs(V.q))} m versetzt zu Wand ${C.esc(V.o.nr||V.o.id)}.</p><div class="btns"><button class="ib" data-bustell="${C.esc(id)}">Aussen bündig stellen</button></div>`:''});
const buStell=id=>{const r=buendigStellen(id);if(r){C.commit();C.say(r+' Ctrl+Z holt zurück.')}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bustell]');if(b)buStell(b.dataset.bustell)});
(H.ctx=H.ctx||[]).push((el,id)=>el&&id&&C.kindOf(id)==='wall'&&versatz(el)?[{t:'Aussen bündig stellen',f:()=>buStell(id)}]:null);
let BU=null;// gewählter Fangpunkt am Anfang des Zugs
// Anschluss in der Flucht: verschobene Aussenlinie a→b, Aussenseite s und Wand, an die angeschlossen wird
function flucht(a,b){if(!BU||C.drawPts.length!==1||dist(a,BU.p)>1e-6||dist(a,b)<1e-6)return null;const u=nrm(sub(b,a));const w=BU.ws.map(id=>C.M.walls.find(x=>x.id===id)).find(x=>x&&Math.abs(cr(winf(x).u,u))<.0175);if(!w)return null;
 const K=kanten(w);if(!K)return null;const n=mul(K.I.n,K.s),s=dot(n,[u[1],-u[0]])>0?1:-1,N=C.info({id:'neu',lv:w.lv,a:[0,0],b:[1,0],type:C.wtype});let m=0;N.ly.forEach((l,i)=>{if(l[0]==='daemm')m+=(N.d[i]+N.d[i+1])/2*l[1]});
 const g=m<0?-1:1,au=Math.max(...N.d.map(d=>d*g)),ke=Math.max(N.d[N.core]*g,N.d[N.core+1]*g),t=BU.art==='innen'?N.T:BU.art==='kern'?au-ke:0,o=mul(n,t);return{a:add(a,o),b:add(b,o),s,w}}
let ERSTE=null;// allein stehende erste Aussenwand {id,a,b,wa,wb}: ihre Aussenseite ist erst mit der zweiten Wand klar
function setzeAussen(a,b){// steht die zweite Wand rechts der ersten, liegt das Haus rechts: die erste wechselt an der gleichen Kante die Seite
 {const e=ERSTE,W=aws(),w=e&&W.length===1&&W[0].id===e.id&&W[0];if(w&&dist(w.a,e.wa)<1e-6&&dist(w.b,e.wb)<1e-6&&cr(nrm(sub(e.b,e.a)),sub(mul(add(a,b),.5),e.a))<-.1){[w.a,w.b]=aussenAchse(e.a,e.b,-1);daemmAussen(w,e.a,e.b,-1)}ERSTE=null}
 // frei begonnen und auf einer Hausecke geendet: die ganze Wand rückt die Millimeter nach, Länge und Winkel bleiben
 {const W=aws(),nah=q=>{for(const o of W)for(const j of ['a','b']){const E=eckeAussen(o,j,W);if(E&&dist(E,q)<=.02)return E}return null};const E=nah(b);if(E&&!nah(a)){a=add(a,sub(E,b));b=[...E]}}
 const FL=flucht(a,b);if(FL){a=FL.a;b=FL.b}
 const W=aws(),solo=!W.length,s=FL?FL.s:seite(a,b),[A,B]=aussenAchse(a,b,s),an=[];
 for(const [P,Q,k] of [[a,A,'a'],[b,B,'b']])for(const o of W)for(const j of ['a','b']){const E=eckeAussen(o,j,W);if(!E||dist(E,P)>.02)continue;
  const frei=!W.some(x=>x!==o&&['a','b'].some(z=>dist(x[z],o[j])<.015)),X=lineX(o.a,o.b,A,B);an.push({k,o,j,frei,X:X&&dist(X,Q)<1.5?X:null});break}
 const w=C.addWall(C.M.cur,A,B,C.wtype);if(!w)return null;
 // Enden genau: Ecke im Schnitt der Achsen, freies getipptes Ende dort, wo es getippt ist
 for(const [k,Q] of [['a',A],['b',B]]){if(k==='a'&&FL){// in der Flucht weiter: Anfang auf der Achse der querenden Wand, ohne sie auf der eigenen Linie am Wandende
   const e=dist(FL.w.a,A)<dist(FL.w.b,A)?'a':'b',o=quer(FL.w,e,W),X=o&&lineX(o.a,o.b,A,B),u=nrm(sub(B,A));w.a=X?[...X]:add(A,mul(u,dot(sub(FL.w[e],A),u)));continue}
  const z=an.filter(x=>x.k===k),f=z.find(x=>x.frei&&x.X)||z.find(x=>x.X);if(f&&f.frei){f.o[f.j]=[...f.X];w[k]=[...f.X]}else if(f)w[k]=[...f.X];/* andere Wandstärke: auf der eigenen Achse bleiben, sonst stünde die Wand schief */else if(z.length)w[k]=dist(z[0].o[z[0].j],Q)<.001?[...z[0].o[z[0].j]]:[...Q];else if(dist(w[k],Q)<.03){// stösst mitten an eine Wand: genau auf deren Achse, sonst blieb ein Spalt von Millimetern (Test 132)
   const T=C.M.walls.filter(x=>x!==w&&x.lv===w.lv&&!x.arc).map(x=>{const I=winf(x),r=sub(Q,x.a),h=dot(r,I.u);return h>-.01&&h<I.L+.01&&Math.abs(cr(I.u,r))<.03?lineX(x.a,x.b,A,B):null}).find(X=>X&&dist(X,Q)<.05);w[k]=T?[...T]:[...Q]}}
 daemmAussen(w,a,b,s);if(solo)ERSTE={id:w.id,a:[...a],b:[...b],wa:[...w.a],wb:[...w.b]};C.joints();return{w,b}}
function axisSeg(a,b){if(dist(a,b)<1e-6)return[a,b];if(ref()==='aussen'){const F=flucht(a,b);return F?aussenAchse(F.a,F.b,F.s):aussenAchse(a,b,seite(a,b))}const o=refOff(nrm(sub(b,a)));return[add(a,o),add(b,o)]}
// Aussenwand gelöscht: die Nachbarn reichen wieder bis zur Hausecke. Sonst endeten sie auf der Achse der gelöschten Wand, ihr Aussenmass
// schrumpfte um die halbe Wandstärke, und die neu gezeichnete Wand begann am falschen Ort
(H.vorWandWeg=H.vorWandWeg||[]).push(w=>{if(!C.aussenmass||w.arc||!C.aussenmass.isAW(w))return;const W=C.M.walls.filter(x=>x.lv===w.lv&&!x.arc&&!x.vw&&C.aussenmass.isAW(x)),Z=[];
 for(const k of ['a','b']){const L=C.M.walls.filter(x=>x!==w&&x.lv===w.lv).flatMap(x=>['a','b'].filter(j=>dist(x[j],w[k])<.015).map(j=>({x,j})));if(L.length!==1||!W.includes(L[0].x))continue;const {x,j}=L[0],E=eckeAussen(x,j,W);if(!E)continue;
  const I=winf(x),P=add(x.a,mul(I.u,dot(sub(E,x.a),I.u)));if(dist(P,x[j])<1)Z.push([x,j,P])}
 for(const [x,j,P] of Z){const d=j==='a'?dot(sub(P,x.a),nrm(sub(x.b,x.a))):0;x[j]=P;if(d)for(const o of C.M.open)if(o.wall===x.id)o.t-=d}});
let CHAIN=null;// {w: letzte Wand dieser Kette}
const lineX=(a1,b1,a2,b2)=>{const d1=sub(b1,a1),d2=sub(b2,a2),den=cr(d1,d2);if(Math.abs(den)<1e-9*len(d1)*len(d2))return null;return add(a1,mul(d1,cr(sub(a2,a1),d2)/den))};
function placeSeg(b){const dp=C.drawPts,a=dp[dp.length-1];if(dist(a,b)<0.05){return null}
 if(ref()==='aussen'){const r=setzeAussen(a,b);if(!r)return null;try{C.splitRoomsByWall(r.w)}catch(_){}CHAIN={w:r.w,start:[...a],end:[...r.b],aus:true};dp.push([...r.b]);C.commit();return r.w}
 let [A,B]=axisSeg(a,b);const pw=CHAIN&&!CHAIN.aus&&CHAIN.w&&C.M.walls.includes(CHAIN.w)?CHAIN.w:null;
 if(pw&&dist(pw.b,CHAIN.end)<1e-6){const X=lineX(pw.a,pw.b,A,B);
  if(X&&dist(X,A)<1.5){pw.b=[X[0],X[1]];/* mod:genau */A=pw.b.slice()}else if(!X&&dist(pw.b,A)<1.5)A=pw.b.slice()}
 /* mod:genau Enden nicht einzeln runden: eingetippter Winkel bleibt exakt */
 const w=C.addWall(C.M.cur,A,B,C.wtype);if(!w)return null;try{C.splitRoomsByWall(w)}catch(_){}
 CHAIN={w,end:w.b.slice()};dp.push(b);C.commit();return w}
// Beginnt eine Innenwand in einer bestehenden Wand (Fang auf der Achse), zählt ihre Länge ab deren Wandkante
// (Christian 26.12.2026: «Es soll immer die Wandkante sein»). Liefert die Strecke vom Startpunkt bis zur Kante.
function abKante(a,dir){if(ref()==='aussen'||C.drawPts.length>1)return 0;const h=hostAt(a);if(!h)return 0;const I=h.I,T=I.T,c=dot(dir,I.n);if(Math.abs(c)<.3||h.al<.012||h.al>I.L-.012)return 0;
 const r=(T/2-dot(sub(a,I.a),I.n)*Math.sign(c))/Math.abs(c);return r>1e-6&&r<1.5?r:0}
// Zug von Innenwänden: das getippte Mass ist die (kürzere) Wandkante, auch ab der zweiten Wand (Christian 26.12.2026).
// plus = Achslänge minus Wandkante; e = so viel wandert die Ecke zur vorigen Wand, damit deren getipptes Mass stehen bleibt;
// k = Abweichung der linken und rechten Kante vom getippten Mass (für die nächste Ecke)
function eckMass(a,dir){const z={plus:abKante(a,dir),e:0,k:[0,0]};if(istAW()||ref()!=='achse'||!CHAIN||CHAIN.aus||!CHAIN.w||!C.M.walls.includes(CHAIN.w)||C.drawPts.length<2||dist(CHAIN.w.b,a)>1e-6)return z;
 const w=CHAIN.w,u=nrm(sub(w.b,w.a)),s=cr(u,dir),c=dot(u,dir);if(Math.abs(s)<.09)return z;const Ta=C.info(w).T,Tb=wT(),q=Math.sign(s),ma=(Tb-Ta*c)/(2*Math.abs(s)),mb=(Ta-Tb*c)/(2*Math.abs(s));
 if(Math.max(Math.abs(ma),Math.abs(mb))>.6)return z;/* sehr spitze Ecke */
 z.plus=Math.abs(mb);z.k=[z.plus-q*mb,z.plus+q*mb];
 if(CHAIN.k&&!hostAt(a,new Set([w.id])))z.e=-Math.min(CHAIN.k[0]-q*ma,CHAIN.k[1]+q*ma);return z}
const vorschau=(a,b,plus)=>({type:'wall',pts:axisSeg(a,b),L:Math.max(0,dist(a,b)-(plus??(dist(a,b)>1e-6?eckMass(a,nrm(sub(b,a))).plus:0)))});
// getippte Wand setzen: Ecke zur vorigen Wand nachstellen, Kantenmass für die nächste Ecke merken
function setzeGetippt(T){const dp=C.drawPts;if(T.z&&Math.abs(T.z.e)>1e-6){CHAIN.w.b=[...T.a];CHAIN.end=[...T.a];dp[dp.length-1]=[...T.a]}
 const w=placeSeg(T.b);if(w&&T.z&&CHAIN&&!CHAIN.aus&&!istAW()&&ref()==='achse')CHAIN.k=T.z.k;return w}
// Ziel aus getippter Länge/Winkel und Cursor
function wallTarget(){const dp=C.drawPts;if(!dp.length)return null;const a=dp[dp.length-1];const sp=CUR_SP||C.cursor||add(a,[1,0]);let dir=nrm(sub(sp,a));if(dist(sp,a)<1e-6)dir=[1,0];
 const Lv=IN&&(C.lenEin?C.lenEin(IN.l.value,{heur:false}):parseNum(IN.l.value)),/* mod:eingabe Einheit, «923cm» */Av=IN&&parseNum(IN.a.value);let rel=null;
 if(Av!=null){if(dp.length>=2){const u=nrm(sub(a,dp[dp.length-2]));const side=Math.sign(cr(u,dir))||1;dir=rot(u,side*Av*DEG);rel=side*Av}else dir=C.schirm.zuModell([Math.cos(Av*DEG),Math.sin(Av*DEG)])}
 return zielMass(a,dir,Lv!=null?Lv:null,sp,rel)}
function zielMass(a,dir,Lv,sp,rel){if(Lv==null){const L=Math.max(0,dot(sub(sp,a),dir));return{a,b:add(a,mul(dir,L)),dir,L,rel}}
 const z=eckMass(a,dir),A=z.e?add(a,mul(nrm(sub(CHAIN.w.b,CHAIN.w.a)),z.e)):a,L=Lv+z.plus;return{a:A,b:add(A,mul(dir,L)),dir,L,rel,z,Lv}}
const parseNum=s=>{s=String(s||'').trim().replace(',','.');if(!s)return null;const v=parseFloat(s);return isNaN(v)?null:v};
let IN=null,CUR_SP=null;
function inEl(){let d=document.getElementById('b2in');if(d)return d;d=document.createElement('div');d.id='b2in';
 d.innerHTML='<label>L <input id="b2L" inputmode="decimal" autocomplete="off"> <span data-egu="1">'+(C.einheit?C.einheit():'m')+'</span></label><label>∠ <input id="b2A" inputmode="decimal" autocomplete="off">°</label><small>Tab wechselt · Enter setzt · Leertaste Bezugslinie</small>';
 (document.getElementById('plan')||document.body).appendChild(d);
 d.addEventListener('keydown',inKey);d.addEventListener('input',()=>{inPreview()});d.addEventListener('pointerdown',e=>e.stopPropagation());return d}
function inOpen(ch){const d=inEl();{const u=d.querySelector('[data-egu]');if(u&&C.einheit)u.textContent=C.einheit()}/* mod:eingabe */const l=d.querySelector('#b2L'),a=d.querySelector('#b2A');IN={d,l,a};l.value=ch||'';a.value='';inPos();d.style.display='block';l.focus();l.setSelectionRange(l.value.length,l.value.length);inPreview()}
function inPos(){if(!IN)return;const dp=C.drawPts,pl=document.getElementById('plan').getBoundingClientRect(),sr=C.svg.getBoundingClientRect();const q=CUR_SP||C.cursor||dp[dp.length-1];if(!q)return;const c=C.W2S(q);
 IN.d.style.left=Math.max(4,Math.min(pl.width-240,c[0]+sr.left-pl.left+22))+'px';IN.d.style.top=Math.max(4,Math.min(pl.height-60,c[1]+sr.top-pl.top+22))+'px'}
function inClose(){if(!IN)return;IN.d.style.display='none';const f=document.activeElement;IN=null;if(f&&f.closest&&f.closest('#b2in'))f.blur()}
function inPreview(){if(!IN||!C.drawPts.length)return;const T=wallTarget();if(!T)return;C.preview=vorschau(T.a,T.b,T.z&&T.z.plus);C.renderPlan()}
function inKey(e){e.stopPropagation();const k=e.key;
 if(k==='Tab'){e.preventDefault();(document.activeElement===IN.l?IN.a:IN.l).focus();const f=document.activeElement;f.select();return}
 if(k===' '){e.preventDefault();refCycle();inPreview();return}
 if(k==='Escape'){e.preventDefault();inClose();C.renderPlan();return}
 if(k==='Enter'){e.preventDefault();const T=wallTarget();inClose();if(!T||T.L<0.05){C.say('Länge fehlt – zuerst eine Zahl tippen.');return}
  const w=setzeGetippt(T);if(w)C.say('Wand '+(C.fmMm||fm)(T.Lv??T.L)+' m'+(T.rel!=null?', '+fmA(Math.abs(T.rel))+' zur vorigen Wand':'')+' gesetzt ('+REFNAME[ref()]+'). Weiter zeichnen oder Esc.');return}}
function refCycle(){const Q=istAW()?['auto','achse','links','rechts']:['achse','links','rechts'],i=Q.indexOf(REF==='auto'&&!istAW()?'achse':REF);REF=Q[(i+1)%Q.length];ERSTE=null;C.say('Bezugslinie: '+REFNAME[ref()]+' (Leertaste wechselt).');C.renderPlan()}
// Tasten vor dem Kern abfangen (der Kern schickt Ziffern sonst in die Befehlszeile)
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(isInput(e.target))return;
 if(!inPlan()&&C.viewMode!=='d3')return;
 if(C.tool==='wall'&&inPlan()){
  if(e.key===' '){e.preventDefault();e.stopImmediatePropagation();const ae=document.activeElement;if(ae&&ae.tagName==='BUTTON')ae.blur();refCycle();if(C.drawPts.length)wallMoveAt(LASTP);return}
  if(C.drawPts.length&&/^[0-9.,]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();inOpen(e.key);return}}
},true);
// Enter ohne Werkzeug: letztes Werkzeug wieder (nach allen anderen Tastenhaken: Löschen-Rückfrage, Menüs …)
H.keys.push((e,k)=>{if(k!=='enter'||C.tool!=='sel'||!LASTTOOL||LASTTOOL==='sel')return false;if(!inPlan()&&C.viewMode!=='d3')return false;
 if(document.getElementById('kxDel')||(C.kontext&&(C.kontext.MENU||C.kontext.MODE)))return false;
 e.preventDefault();const t=LASTTOOL;C.setTool(t);C.say('Werkzeug «'+toolName(t)+'» wieder aufgenommen (Enter). Esc beendet.');return true});
let LASTP=null,LASTE=null;
function wallMoveAt(p){if(!p)return;const sp=aussenPkt(C.wallSnap(p,LASTE||{altKey:false}));CUR_SP=sp;C.cursor=p;C.preview=null;
 if(C.drawPts.length){if(IN){const T=wallTarget();C.preview=vorschau(T.a,T.b,T.z&&T.z.plus)}else C.preview=vorschau(C.drawPts[C.drawPts.length-1],sp)}
 if(IN)inPos();C.renderPlan()}
H.down.push((e,p)=>{if(!inPlan()||C.tool!=='wall'||e.button!==0)return false;
 if(IN){const T=wallTarget();inClose();if(T&&T.L>=0.05){placeSeg(T.b);C.renderPlan();return true}}
 const sp=aussenPkt(C.wallSnap(p,e));if(!C.drawPts.length){BU=C.snapInfo&&C.snapInfo.bu&&dist(C.snapInfo.p,sp)<1e-6?C.snapInfo.bu:null;C.drawPts.push(sp);CHAIN=null;C.hint();C.renderPlan();return true}
 if(dist(sp,C.drawPts[C.drawPts.length-1])<0.05){C.drawPts.push(sp);return true}// Doppelklick: zweiter Klick am selben Ort
 placeSeg(sp);C.hint();C.renderPlan();return true});
H.move.push((e,p)=>{LASTP=p;LASTE=e;if(!inPlan()||C.tool!=='wall'||C.panSt||BOX||C.drag)return false;wallMoveAt(p);return true});
H.dbl.unshift(()=>{if(C.tool==='wall'){CHAIN=null;inClose()}return false});
H.keys.unshift((e,k)=>{if(k==='escape'&&C.tool==='wall'){CHAIN=null;inClose()}return false});
// Anzeige: Bezugslinie gestrichelt, Seite am Cursor, Hilfsmasse zu den Nachbarwänden
// Punkte in der Nähe des Cursors zeigen, angeschrieben, sobald sie am Bildschirm weit genug auseinander liegen
function buDraw(){if(!buAn()||C.drawPts.length)return'';const c=C.cursor;if(!c)return'';const L=buendigPkt().filter(x=>dist(x.p,c)*C.pv.s<90);let o='';const T=[];for(const x of L.sort((p,q)=>dist(p.p,c)-dist(q.p,c))){const q=C.W2S(x.p),on=C.snapInfo&&C.snapInfo.bu===x;
  o+=`<circle cx="${q[0]}" cy="${q[1]}" r="${on?5.5:4}" fill="${on?ORANGE:'#fff'}" stroke="${ORANGE}" stroke-width="1.8" data-bu="${x.art}"/>`;if(on)continue;const t=BLAB[x.art];if(T.t&&T.t.has(t)||on)continue;(T.t=T.t||new Set()).add(t);const w=t.length*5.6+8,b=[q[0]-w-9,q[1]-8,q[0]-9,q[1]+8];if(T.some(z=>b[0]<z[2]&&b[2]>z[0]&&b[1]<z[3]&&b[3]>z[1]))continue;T.push(b);
  o+=`<rect x="${b[0]}" y="${b[1]}" width="${w}" height="16" rx="4" fill="#fff" opacity=".92" stroke="${ORANGE}" stroke-width=".8"/><text x="${b[0]+4}" y="${q[1]+3.8}" font-size="10.5" fill="${ORANGE}" font-weight="600" font-family="${C.FONT}">${t}</text>`}
 return o?`<g class="hint" pointer-events="none">${o}</g>`:''}
function wallDraw(){if(C.tool!=='wall'||!inPlan())return'';const sp=CUR_SP;if(!sp)return'';let o=buDraw();const dp=C.drawPts;
 const T=dp.length?(IN?wallTarget():{a:dp[dp.length-1],b:sp}):null;
 if(T&&dist(T.a,T.b)>0.02){const A=C.W2S(T.a),B=C.W2S(T.b);o+=`<line class="hint" data-b2refline="${ref()}" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${ORANGE}" stroke-width="1.3" stroke-dasharray="7 3 2 3" pointer-events="none"/>`;
  // Winkel zur vorigen Wand
  if(dp.length>=2){const u=nrm(sub(T.a,dp[dp.length-2])),v=nrm(sub(T.b,T.a)),an=Math.atan2(cr(u,v),dot(u,v))/DEG;if(Math.abs(an)>0.05&&Math.abs(Math.abs(an)-180)>0.05){const c=C.W2S(add(T.a,mul(nrm(add(u,v)),0.0001)));
   o+=pill([C.W2S(T.a)[0]+12,C.W2S(T.a)[1]+10],'∠ '+fmA(Math.abs(an))+' zur vorigen Wand','#6b7280')}}}
 const c=C.W2S(sp);o+=pill([c[0]+14,c[1]+34],'Bezug: '+REFNAME[ref()]+' · Leertaste',REF==='auto'||REF==='achse'?'#16181d':ORANGE);
 o+=hostDims(sp,T&&dist(T.a,T.b)>0.05?sub(T.b,T.a):null);
 if(T&&dp.length&&dist(T.a,T.b)>0.05)o+=hostDims(T.a,sub(T.b,T.a),true);
 return o}
// Abstand der neuen Wand zu den nächsten Wänden entlang der Wand, an die sie stösst
function hostAt(p,skip){let best=null,bd=1e9;for(const w of wallsLv()){if(skip&&skip.has(w.id))continue;const I=C.infC.get(w.id)||C.info(w),rel=sub(p,I.a),al=dot(rel,I.u),pp=Math.abs(cr(I.u,rel));if(al>-.02&&al<I.L+.02&&pp<=I.T/2+0.012&&pp<bd){bd=pp;best={w,I,al}}}return best}
function hostGaps(W,s1,s2,skip){const I=C.infC.get(W.id)||C.info(W);let c0=0,c1=I.L;try{const c=C.clear(W);c0=c[0];c1=c[1]}catch(_){}
 let left=c0,right=c1;for(const x of wallsLv()){if(x===W||(skip&&skip.has(x.id)))continue;const X=C.infC.get(x.id)||C.info(x);if(Math.abs(cr(I.u,X.u))<0.5)continue;
  for(const P of [X.a,X.b]){const rel=sub(P,I.a),al=dot(rel,I.u);if(Math.abs(cr(I.u,rel))<=I.T/2+X.T/2+0.02&&al>0&&al<I.L){const e0=al-X.T/2,e1=al+X.T/2;if(e1<=s1+0.001)left=Math.max(left,e1);if(e0>=s2-0.001)right=Math.min(right,e0)}}
  const Xp=lineX(I.a,I.b,X.a,X.b);if(Xp){const al=dot(sub(Xp,I.a),I.u),t=dot(sub(Xp,X.a),X.u);if(al>0&&al<I.L&&t>0.05&&t<X.L-0.05){const e0=al-X.T/2,e1=al+X.T/2;if(e1<=s1+0.001)left=Math.max(left,e1);if(e0>=s2-0.001)right=Math.min(right,e0)}}}
 return{I,left,right}}
function hostDims(p,dHint,start,extra){const skip=new Set(extra||[]);if(CHAIN&&CHAIN.w)skip.add(CHAIN.w.id);const h=hostAt(p,skip);if(!h)return'';const {w:W,I}=h,rel=sub(p,I.a);
 let d=dHint?nrm(dHint):mul(I.n,Math.sign(cr(I.u,rel))||1);if(start===true)d=mul(d,1);if(Math.abs(cr(d,I.u))<0.3)return'';
 const T=wT(),nd=[-d[1],d[0]],o=refOff(d),ax=add(p,o);
 const sA=dot(sub(lineX(add(ax,mul(nd,T/2)),add(add(ax,mul(nd,T/2)),d),I.a,I.b)||ax,I.a),I.u),sB=dot(sub(lineX(add(ax,mul(nd,-T/2)),add(add(ax,mul(nd,-T/2)),d),I.a,I.b)||ax,I.a),I.u);
 const s1=Math.min(sA,sB),s2=Math.max(sA,sB),G=hostGaps(W,s1,s2,skip);
 // auf der Seite der neuen Wand
 const side=dot(d,I.n)*(dHint&&!start?-1:1)>0?0:I.ly.length,f=I.d[side],off=side===0?.3:-.3;let o2='';
 if(s1-G.left>0.004&&s1-G.left<20)o2+=tdim(C.pt(I,G.left,f),C.pt(I,s1,f),null,off);
 if(G.right-s2>0.004&&G.right-s2<20)o2+=tdim(C.pt(I,s2,f),C.pt(I,G.right,f),null,off);
 return o2?`<g data-b2host="1">${o2}</g>`:''}

/* =============== 5. Hilfsmasse für Bauteile (Anwählen, Ziehen) =============== */
let DFI=-1;// gewähltes Dachfenster (mod/bauteile führt es intern)
document.addEventListener('pointerdown',e=>{const t=e.target.closest&&e.target.closest('[data-bdf]');if(t&&e.button===0)DFI=+t.dataset.bdf;const b=e.target.closest&&e.target.closest('[data-bdfi]');if(b)DFI=+b.dataset.bdfi},true);
const BKIND=id=>{if(!id||typeof id!=='string')return null;if(id==='DACH')return DFI>=0&&C.M.roof&&(C.M.roof.df||[])[DFI]?'df':null;
 const k=C.kindOf(id);if(k==='wall'||k==='open'||k==='room'||k==='dim'||k==='text'||k==='pk'||k==='roof')return null;
 if(/^(BS|BU|BA|FF|EB|BB|K\d|S\d)/.test(id))return k;return null};
function dfRect(f,RG){const sd=f.side||-1,ce=sd<0?RG.ce0:RG.ce1,cc=RG.cm+(ce-RG.cm)*(f.c??.5),sm=RG.s0+(RG.s1-RG.s0)*(f.s??.5),hw=(f.w||.78)/2,hl=(f.h||1.18)*Math.cos(RG.a)/2,W=(s,c)=>RG.X?[s,c]:[c,s];
 return[W(sm-hw,cc-hl),W(sm+hw,cc-hl),W(sm+hw,cc+hl),W(sm-hw,cc+hl)]}
function footprint(id){const k=BKIND(id);if(!k)return null;
 if(k==='df'){const RG=C.roofGeo&&C.roofGeo();if(!RG||RG.typ!=='sattel')return null;return dfRect(C.M.roof.df[DFI],RG)}
 const el=C.findAny(id);if(!el)return null;
 if(C.praezis&&C.praezis.items){const x=C.praezis.items(C.M.cur).find(q=>q.id===id);if(x&&x.g)return x.g.round?(()=>{const {c,r}=x.g.round;return[[c[0]-r,c[1]-r],[c[0]+r,c[1]-r],[c[0]+r,c[1]+r],[c[0]-r,c[1]+r]]})():x.g.ring}
 if(/^BU/.test(id)&&el.a&&el.b){const u=nrm(sub(el.b,el.a)),n=[-u[1],u[0]],h=(el.bw||.25)/2;return[add(el.a,mul(n,h)),add(el.b,mul(n,h)),add(el.b,mul(n,-h)),add(el.a,mul(n,-h))]}
 if(Array.isArray(el.poly)&&el.poly.length>2)return el.poly;
 // sonst: gezeichneter Umriss (ohne Texte)
 const sr=C.svg.getBoundingClientRect();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const g of C.svg.querySelectorAll(`[data-id="${CSS.escape(id)}"]`))for(const s of g.querySelectorAll('polygon,rect,path,line,circle,polyline')){if(s.closest('text,.hint'))continue;const r=s.getBoundingClientRect();if(!r.width&&!r.height)continue;x0=Math.min(x0,r.left);x1=Math.max(x1,r.right);y0=Math.min(y0,r.top);y1=Math.max(y1,r.bottom)}
 if(x0>x1)return null;const A=C.S2W(x0-sr.left+1,y1-sr.top-1),B=C.S2W(x1-sr.left-1,y0-sr.top+1);return[[A[0],A[1]],[B[0],A[1]],[B[0],B[1]],[A[0],B[1]]]}
const bb=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
const DIRS={xp:[1,0],xm:[-1,0],yp:[0,1],ym:[0,-1]},OPP={xp:'xm',xm:'xp',yp:'ym',ym:'yp'};
// Abstände eines Umrisses zu den nächsten Wandflächen in den vier Richtungen
function gaps(P){const B=bb(P),c=[(B[0]+B[2])/2,(B[1]+B[3])/2],F=faces(),out={};
 const half={xp:(B[2]-B[0])/2,xm:(B[2]-B[0])/2,yp:(B[3]-B[1])/2,ym:(B[3]-B[1])/2};
 for(const k of Object.keys(DIRS)){const d=DIRS[k];
  // drei Strahlen (Mitte, beide Ränder knapp innen): der kürzeste gilt
  const pr=[-d[1],d[0]],hw=(k[0]==='x'?(B[3]-B[1]):(B[2]-B[0]))/2*0.9;let best=null;
  for(const s of [0,-hw,hw]){const r=ray(add(c,mul(pr,s)),d,half[k]-0.002,F);if(r&&(!best||r.t<best.t))best={...r,s}}
  if(best){const g=best.t-half[k];if(g>0.004)out[k]={g,from:add(add(c,mul(pr,best.s)),mul(d,half[k])),to:add(add(c,mul(pr,best.s)),mul(d,best.t))}}}
 return out}
function moveBy(id,d){if(Math.abs(d[0])<1e-9&&Math.abs(d[1])<1e-9)return;
 if(id==='DACH'){const RG=C.roofGeo(),f=C.M.roof.df[DFI];if(!RG||!f)return;const sA=RG.X?[1,0]:[0,1],cA=RG.X?[0,1]:[1,0],sd=f.side||-1,ce=sd<0?RG.ce0:RG.ce1,L=Math.abs(ce-RG.cm)||1,sg=Math.sign(ce-RG.cm)||1;
  f.s=Math.max(0,Math.min(1,(f.s??.5)+dot(d,sA)/(RG.s1-RG.s0)));f.c=Math.max(.05,Math.min(1,(f.c??.5)+dot(d,cA)*sg/L));return}
 const el=C.findAny(id),k=C.kindOf(id);if(!el)return;const P=q=>[q[0]+d[0],q[1]+d[1]];/* mod:genau nur der Verschiebevektor rastet */
 if(k==='kamin'||(typeof el.x==='number'&&typeof el.y==='number'&&!el.p)){el.x=r4(el.x+d[0]);el.y=r4(el.y+d[1]);return}
 const isPt=v=>Array.isArray(v)&&v.length===2&&typeof v[0]==='number'&&typeof v[1]==='number';
 for(const key of ['p','a','b','c'])if(isPt(el[key]))el[key]=P(el[key]);
 for(const key of ['poly','pts'])if(Array.isArray(el[key])&&el[key].every(isPt))el[key]=el[key].map(P)}
function fixOf(id){if(id==='DACH'){const f=C.M.roof&&C.M.roof.df&&C.M.roof.df[DFI];return f?(f.b2fix||(f.b2fix={})):{}}const el=C.findAny(id);return el?(el.b2fix||(el.b2fix={})):{}}
function fixGet(id){if(id==='DACH'){const f=C.M.roof&&C.M.roof.df&&C.M.roof.df[DFI];return f&&f.b2fix||{}}const el=C.findAny(id);return el&&el.b2fix||{}}
function bauteilDims(){const id=C.sel;if(!id||C.hl.size>1)return'';const P=footprint(id);if(!P)return'';const G=gaps(P),fx=fixGet(id);let o='';
 for(const k of Object.keys(G)){const g=G[k];o+=tdim(g.from,g.to,'b:'+id+':'+k+(DFI>=0&&id==='DACH'?':'+DFI:''),0)}
 return o?`<g data-b2bt="${esc(id)}">${o}</g>`:''}
// Beim Setzen einer Stütze: Abstände am Cursor (nur Anzeige)
function placeDims(){if(C.tool!=='bauteil'||!C.cursor||C.panSt)return'';const b=document.querySelector('#topt [data-bm].on'),m=b&&b.dataset.bm;if(m!=='stuetze'&&m!=='stuetze_r')return'';
 const q=C.snapInfo&&C.snapInfo.p&&dist(C.snapInfo.p,C.cursor)<0.3?C.snapInfo.p:C.cursor,h=m==='stuetze_r'?.15:.125;const G=gaps([[q[0]-h,q[1]-h],[q[0]+h,q[1]-h],[q[0]+h,q[1]+h],[q[0]-h,q[1]+h]]);let o='';
 for(const k of Object.keys(G))o+=tdim(G[k].from,G[k].to,null,0);return o?`<g data-b2place="1">${o}</g>`:''}
// Öffnungen und Wände: fixierte Masse zeigen ein Schloss (Kern zeichnet die Masse, wir nur das Schloss)
let FIXSHOW=()=>false;
FIXSHOW=key=>{const m=/^b:([^:]+):(xp|xm|yp|ym)/.exec(key);if(!m)return false;return !!fixGet(m[1])[m[2]]};
function lockSvg(){const id=C.sel;if(!id||C.kindOf(id)!=='open')return'';const o=C.findAny(id);if(!o||!(o.b2fl||o.b2fr))return'';let s='';
 for(const [k,on] of [['ol',o.b2fl],['or',o.b2fr]]){if(!on)continue;const g=C.svg.querySelector(`[data-ed="${k}"] rect`);if(!g)continue;const r=g.getBoundingClientRect(),sr=C.svg.getBoundingClientRect();const x=r.right-sr.left-2,y=r.top-sr.top-4;
  s+=`<g class="hint" pointer-events="none" data-b2lock="${k}" transform="translate(${x},${y})"><rect x="0" y="2" width="9" height="7" rx="1.2" fill="${BLAU}"/><path d="M2 3V1.5a2.5 2.5 0 0 1 5 0V3" fill="none" stroke="${BLAU}" stroke-width="1.3"/></g>`}
 return s}
// Eingabe am Mass
function edOpen(key,g){const inp=document.getElementById('txtin'),pl=document.getElementById('plan').getBoundingClientRect(),b=g.getBoundingClientRect();
 const m=/^b:([^:]+):(xp|xm|yp|ym)/.exec(key);if(!m)return;const id=m[1],dk=m[2];const P=footprint(id);if(!P)return;const G=gaps(P)[dk];if(!G)return;
 inp.style.left=(b.left-pl.left-4)+'px';inp.style.top=(b.top-pl.top-4)+'px';inp.style.width='90px';inp.style.display='block';inp.value=C.lenIn?C.lenIn(G.g):fm(G.g);inp.dataset.b2='1';/* mod:eingabe */
 setTimeout(()=>{inp.focus();inp.select()},0);
 inp.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter'){ev.preventDefault();let v=C.lenEin?C.lenEin(inp.value):parseNum(inp.value);inp.style.display='none';delete inp.dataset.b2;if(v==null)return;if(!C.lenEin&&v>=20)v/=100;/* mod:eingabe */
   const P2=footprint(id),g2=P2&&gaps(P2)[dk];if(!g2)return;moveBy(id,mul(DIRS[dk],g2.g-v));const fx=fixOf(id);fx[dk]=1;C.commit();bauteilCache(true);
   C.say('Abstand '+fm(v)+' m eingetippt und fixiert (Schloss). Ändert sich die Grösse, bleibt diese Seite stehen.')}
  if(ev.key==='Escape'){inp.style.display='none';delete inp.dataset.b2}};
 inp.onblur=()=>{inp.style.display='none';delete inp.dataset.b2}}
// Rechtsklick geht durch die Hilfsmasse hindurch (Menü des Bauteils darunter)
document.addEventListener('pointerdown',e=>{if(e.button!==2||!C.svg)return;for(const g of C.svg.querySelectorAll('[data-b2ed]'))g.style.pointerEvents='none'},true);
H.down.unshift((e)=>{const g=e.button===0&&e.target.closest&&e.target.closest('[data-b2ed]');if(!g)return false;e.preventDefault();const key=g.dataset.b2ed;setTimeout(()=>edOpen(key,g),0);return true});

/* =============== 8. Eingetippte Masse sind fix =============== */
// Öffnungen: Abstand links/rechts (Kern 'ol'/'or') eingetippt → diese Seite fix; Breite ändern wächst zur freien Seite.
let EDKEY=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest&&e.target.closest('[data-ed]');if(g)EDKEY={key:g.dataset.ed,sel:C.sel}},true);
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target||e.target.id!=='txtin'||e.target.dataset.b2||!EDKEY)return;const {key,sel}=EDKEY;EDKEY=null;
 if(sel!==C.sel)return;const el=C.findAny(sel);if(!el)return;const v=parseNum(e.target.value);if(v==null)return;
 if(key==='ol'||key==='or'){if(key==='ol')el.b2fl=1;else el.b2fr=1;setTimeout(()=>{openCache();C.renderPlan()},0);return}
 if(key==='wl'&&C.kindOf(sel)==='wall'){// Wandlänge: wächst zur freien Seite
  const m=v>=20?v/100:v;const a=ends(el);if(a.a&&!a.b)return;// Kern: Ende B wandert (frei) – passt
  if(a.a&&a.b){setTimeout(()=>C.say('Beide Wandenden sind angeschlossen: Ende B ist gewandert, die angeschlossene Wand mit. Ctrl+Z holt zurück.'),0);return}
  if(!a.a&&a.b){e.preventDefault();e.stopImmediatePropagation();e.target.style.display='none';const I=C.info(el),na=sub(el.b,mul(I.u,m)),da=dot(sub(na,el.a),I.u);el.a=[na[0],na[1]];/* mod:genau Richtung exakt */C.M.open.forEach(o=>{if(o.wall===el.id)o.t=r4(o.t-da)});C.commit();C.say('Wandlänge '+fm(m)+' m: Ende B ist angeschlossen und bleibt, Ende A ist gewandert.')}}
},true);
function ends(w){const r={a:false,b:false};for(const o of wallsLv(w.lv)){if(o===w)continue;const I=C.infC.get(o.id)||C.info(o);for(const k of ['a','b']){const P=w[k];if(C.near(o.a,P,0.02)||C.near(o.b,P,0.02)){r[k]=true;continue}const rel=sub(P,I.a),al=dot(rel,I.u);if(al>-0.02&&al<I.L+0.02&&Math.abs(cr(I.u,rel))<=I.T/2+0.02)r[k]=true}}return r}
let OC=null,BC=null,UNDO0=0,BUSY=false;
function openCache(){const id=C.sel;if(!id||C.kindOf(id)!=='open'){OC=null;return}const o=C.findAny(id);const D=o&&C.oMass(o);if(!D){OC=null;return}OC={id,w:o.w,t:o.t,dl:D.lo-D.left,dr:D.right-D.hi}}
function bauteilCache(force){const id=C.sel;const P=id&&footprint(id);if(!P){BC=null;return}const B=bb(P);BC={id,df:DFI,B,w:B[2]-B[0],h:B[3]-B[1]}}
function mergeCommit(){BUSY=true;try{C.commit();if(C.undoS&&C.undoS.length)C.undoS.pop()}finally{BUSY=false}}
function fixCheck(){if(BUSY||!C.M)return;const grew=C.undoS&&C.undoS.length>UNDO0;UNDO0=C.undoS?C.undoS.length:0;
 // Öffnung
 if(OC&&grew&&C.sel===OC.id){const o=C.findAny(OC.id);if(o&&Math.abs(o.w-OC.w)>0.0005&&(o.b2fl||o.b2fr)){const D=C.oMass(o);if(D){let t=null,msg='';
   if(o.b2fl&&o.b2fr){t=D.left+OC.dl+o.w/2;delete o.b2fr;msg='Beide Abstände waren fixiert: links bleibt '+fm(OC.dl)+' m, rechts ist jetzt frei.'}
   else if(o.b2fl){t=D.left+OC.dl+o.w/2;msg='Abstand links '+fm(OC.dl)+' m ist fixiert – die Öffnung wächst nach rechts.'}
   else{t=D.right-OC.dr-o.w/2;msg='Abstand rechts '+fm(OC.dr)+' m ist fixiert – die Öffnung wächst nach links.'}
   const w=C.M.walls.find(x=>x.id===o.wall),f=C.fitOpening(w,t,o.w,o);if(!f.err&&f.t!==undefined&&Math.abs(f.t-t)<0.002){o.t=r4(t);mergeCommit();C.say(msg)}else C.say('Die fixierte Seite lässt sich nicht halten: '+(f.err||'zu wenig Platz')+'.')}}}
 // Bauteil
 if(BC&&grew&&C.sel===BC.id){const P=footprint(BC.id);if(P){const B=bb(P),w=B[2]-B[0],h=B[3]-B[1],fx=fixGet(BC.id);let d=[0,0],msg=[];
   if(Math.abs(w-BC.w)>0.0005){if(fx.xm&&fx.xp){d[0]=BC.B[0]-B[0];delete fixOf(BC.id).xp;msg.push('beide Seiten waren fixiert: links bleibt, rechts ist jetzt frei')}else if(fx.xm)d[0]=BC.B[0]-B[0];else if(fx.xp)d[0]=BC.B[2]-B[2]}
   if(Math.abs(h-BC.h)>0.0005){if(fx.ym&&fx.yp){d[1]=BC.B[1]-B[1];delete fixOf(BC.id).yp;msg.push('beide Seiten waren fixiert: unten bleibt, oben ist jetzt frei')}else if(fx.ym)d[1]=BC.B[1]-B[1];else if(fx.yp)d[1]=BC.B[3]-B[3]}
   if(len(d)>1e-6){moveBy(BC.id,d);mergeCommit();C.say('Fixierte Abstände bleiben – das Bauteil ist zur freien Seite gewachsen'+(msg.length?' ('+msg.join('; ')+')':'')+'.')}}}
 if(!OC||OC.id!==C.sel||grew)openCache();
 if(!BC||BC.id!==C.sel||grew||BC.df!==DFI)bauteilCache()}

/* =============== 6. Messen =============== */
const tm=['messen','Messen','','<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>'];tm.tab='Zeichnen';tm.group='Messen';C.TOOLS.push(tm);
let MS=null;// {a, b, fix}
function msSnap(p){const s=C.snapPoint(p,{ends:true,faces:true,von:MS&&!MS.fix?MS.a:null});C.snapInfo=s;return s.p}
H.down.unshift((e,p)=>{if(!inPlan()||C.tool!=='messen'||e.button!==0)return false;const q=msSnap(p);
 if(!MS||MS.fix){MS={a:q,b:q,fix:false};C.drawPts=[q]}else{MS.b=q;MS.fix=true;C.snapInfo=null;C.drawPts=[];const d=C.schirm.vonModell(sub(MS.b,MS.a));const F=C.fmMm||fm;/* mod:eingabe */C.say('Gemessen: '+F(len(d))+' m · Δx '+F(Math.abs(d[0]))+' · Δy '+F(Math.abs(d[1]))+' · '+(C.fmGrad||fmA)(((Math.atan2(d[1],d[0])/DEG)+360)%360)+'. Nur Anzeige, kein Mass gesetzt.')}
 C.renderPlan();return true});
H.move.unshift((e,p)=>{if(!inPlan()||C.tool!=='messen'||C.panSt)return false;C.cursor=p;const q=msSnap(p);if(MS&&!MS.fix)MS.b=q;C.preview=null;C.renderPlan();return true});
H.keys.unshift((e,k)=>{if(C.tool==='messen'&&k==='escape'&&MS&&!MS.fix){MS=null;C.drawPts=[];C.renderPlan();return true}return false});
function msDraw(){if(C.tool!=='messen'||!MS||!inPlan())return'';const a=MS.a,b=MS.b,d=C.schirm.vonModell(sub(b,a)),L=len(d);const A=C.W2S(a),B=C.W2S(b);let o=`<g class="hint" pointer-events="none" data-b2mess="${MS.fix?'fix':'live'}">`;
 o+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#7c3aed" stroke-width="1.6" stroke-dasharray="6 3"/>`;
 if(Math.abs(d[0])>0.01&&Math.abs(d[1])>0.01){const K=[B[0],A[1]];o+=`<path d="M${A[0]} ${A[1]}L${K[0]} ${K[1]}L${B[0]} ${B[1]}" fill="none" stroke="#7c3aed" stroke-width=".8" stroke-dasharray="2 3" opacity=".7"/>`}
 for(const q of [A,B])o+=`<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="#fff" stroke="#7c3aed" stroke-width="1.6"/>`;
 if(L>0.004){const F=C.fmMm||fm/* mod:eingabe */,t=(C.messen&&C.messen.istDurchmesser(a,b)?'Ø ':'L ')+F(L)+' m · Δx '+F(Math.abs(d[0]))+' · Δy '+F(Math.abs(d[1]))+' · '+(C.fmGrad||fmA)(((Math.atan2(d[1],d[0])/DEG)+360)%360);const w=t.length*6.6+14,E=C.messen.schild(A,B,w),m=[E[0]+w/2,E[1]+26];
  o+=`<rect x="${m[0]-w/2}" y="${m[1]-26}" width="${w}" height="20" rx="6" fill="#7c3aed"/><text x="${m[0]}" y="${m[1]-12}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(t)}</text>`}
 return o+'</g>'}

/* =============== 7. Fang beim Verschieben einer Wand und am Wandende =============== */
let WSNAP=null;// {line:[a,b], lab}
function wlines(w){const I=C.infC.get(w.id)||C.info(w),n=I.ly.length,out=[];for(let i=0;i<=n;i++){const rb=i===I.core||i===I.core+1;out.push({d:I.d[i],lab:(i===0||i===n)?(rb?'Kante/Kern':'Kante'):rb?'Kern':'Schichtgrenze',kern:rb})}out.push({d:0,lab:'Achse',ax:true});return{I,out}}
function wallMoveSnap(dr,p){const w=dr.wall,I0={a:dr.a0,b:dr.b0,u:dr.u,n:dr.n},raw=dot(sub(p,dr.p0),dr.n),tol=10/C.pv.s;
 const own=wlines(w).out,skip=new Set([w.id,...dr.ends.map(e=>e.o.id)]);let best=null;
 for(const x of wallsLv()){if(skip.has(x.id))continue;const X=C.infC.get(x.id)||C.info(x);if(Math.abs(cr(I0.u,X.u))>0.01)continue;const sg=Math.sign(dot(X.n,I0.n))||1;const base=dot(sub(X.a,I0.a),I0.n);
  for(const L of wlines(x).out){const q=base+L.d*sg;for(const m of own){const off=q-m.d;const dd=Math.abs(off-raw);if(dd<tol&&(!best||dd<best.dd))best={dd,off,x,X,L,m}}}}
 // mod:treppe2 Wand an die Treppe schieben: davor/daneben mit der Fuge der Treppe, unter ihr bündig mit Antritt, Austritt, Podest
 {const D=own.filter(m=>!m.ax).map(m=>m.d),lo=Math.min(...D),hi=Math.max(...D),wl=len(sub(I0.b,I0.a));
  for(const k of C.treppe2.kanten(C.M.cur)){const kd=sub(k.b,k.a),kl=len(kd);if(kl<.15||Math.abs(cr(I0.u,kd))/kl>.01)continue;
   const t=[k.a,k.b].map(q=>dot(sub(q,I0.a),I0.u));if(Math.max(...t)<-.3||Math.min(...t)>wl+.3)continue;
   const q=dot(sub(k.a,I0.a),I0.n),s=dot(k.n,I0.n)>0?1:-1,nm=k.art==='Treppenloch'?k.art:k.art+' Treppe';
   for(const [off,lab,d] of [[q-s*(k.art==='Treppenloch'?0:k.F)-(s>0?hi:lo),nm+(k.art==='Treppenloch'||!k.F?'':' · Fuge '+String(Math.round(k.F*1000)/10)+' cm'),1],...(k.art==='Wange'||k.art==='Treppenloch'?[]:[[q-(s>0?lo:hi),'bündig mit '+nm,1.2]])]){
    const dd=Math.abs(off-raw)*d;if(dd<tol&&(!best||dd<best.dd-1e-9))best={dd,off,tr:{line:[k.a,k.b],lab}}}}}
 if(best&&best.tr){WSNAP=best.tr;return best.off}
 if(best){const lab=best.L.kern&&best.m.kern?'Kern auf Kern bündig':best.L.ax&&best.m.ax?'Achse auf Achse':best.m.ax?'Achse auf '+best.L.lab:best.L.ax?best.m.lab+' auf Achse':(best.m.lab==='Kante'||best.m.lab==='Kante/Kern')&&(best.L.lab==='Kante'||best.L.lab==='Kante/Kern')?'Kante bündig':best.m.lab+' auf '+best.L.lab;
  const X=best.X,sg=Math.sign(dot(X.n,I0.n))||1,la=add(X.a,mul(X.n,best.L.d)),lb=add(X.b,mul(X.n,best.L.d));WSNAP={line:[la,lb],lab:'Flucht · '+lab};return best.off}
 WSNAP=null;return Math.round(raw/.01)*.01}
H.move.unshift((e,p)=>{const d=C.drag;if(!d||!inPlan()||C.panSt)return false;
 if(d.wall&&d.p0&&d.n){C.refitRooms=true;const off=e.altKey?Math.round(dot(sub(p,d.p0),d.n)/.01)*.01:wallMoveSnap(d,p);if(e.altKey)WSNAP=null;C.wallDragMove(d,off);d.moved=Math.abs(off)>0.005;C.joints();C.preview={type:'wmove',drag:d,off};C.renderPlan();return true}
 if(d.grip&&d.gw){C.refitRooms=true;const all=C.M.walls,skip=new Set([d.gw.id,...d.others.map(x=>x[0].id)]);let sp;const dp0=C.drawPts;
  let s=null;try{C.M.walls=all.filter(w=>!skip.has(w.id));C.drawPts=[d.fix];s=C.snapPoint(p,{ends:true,faces:true})}finally{C.M.walls=all;C.drawPts=dp0}
  WSNAP=null;const PT=new Set(['end','ecke','mid','int','perp']);const v0=sub(s.p,d.fix),an=Math.atan2(v0[1],v0[0]);let r=Math.round(an/(Math.PI/4))*(Math.PI/4),u=[Math.cos(r),Math.sin(r)],own=false;
  {const o=sub(d.P0,d.fix),lo=len(o);if(lo>1e-6){const ro=Math.atan2(o[1],o[0]),df=Math.abs(Math.atan2(Math.sin(an-ro),Math.cos(an-ro)));if(df<.14&&df<=Math.abs(Math.atan2(Math.sin(an-r),Math.cos(an-r)))){r=ro;u=[o[0]/lo,o[1]/lo];own=!e.altKey}}}// mod:genau Wandende ziehen hält die eigene Richtung (schräge Wand kippt nicht aufs Raster)
  if(s.kind==='pt'||(s.fang&&PT.has(s.fk))){// Innenwand kippt nicht um 1–3°, weil eine Ecke knapp neben ihrer Flucht liegt (Christian 26.12.2026)
   const g=C.fang2&&!d.gw.vw&&!d.gw.arc&&!(C.aussenmass&&C.aussenmass.isAW(d.gw))?C.fang2.geradeAus(d.fix,s,e,skip):null;if(g){sp=g.p;C.snapInfo=g}else{sp=s.p;C.snapInfo={...s,fang:true,lab:s.lab||'Endpunkt',fk:s.fk||'end'}}}
  else if(s.fang&&(s.edge||s.track)&&!e.altKey&&Math.abs(Math.atan2(Math.sin(an-r),Math.cos(an-r)))<.14){const ln=s.edge?s.edge:{a:s.track[0][0],b:s.track[0][1]};const X=lineX(d.fix,add(d.fix,u),ln.a,ln.b);
   if(X&&dist(X,s.p)<30/C.pv.s){sp=X;C.snapInfo={p:X,kind:null,fang:true,fk:s.fk,lab:(s.lab||'Kante')+' · '+fmA(((r/DEG)+360)%360),polar:[d.fix,X],track:s.track}}else{sp=s.p;C.snapInfo=s}}
  else if(s.fang&&!own){sp=s.p;C.snapInfo=s}
  else{const L=Math.round(len(v0)/.01)*.01;sp=!e.altKey&&Math.abs(Math.atan2(Math.sin(an-r),Math.cos(an-r)))<.14?add(d.fix,mul(u,L)):s.p;C.snapInfo=null}
  /* mod:genau keine Rundung je Endpunkt */d.gw[d.grip]=sp;d.others.forEach(([o,q])=>o[q]=[...sp]);if(d.grip==='a'){const u=nrm(sub(d.gw.b,d.gw.a)),m=sub(sp,d.P0);d.t0.forEach(([o,t])=>o.t=t-dot(m,u))}
  d.moved=true;C.joints();C.preview={type:'wall',pts:d.grip==='a'?[sp,d.fix]:[d.fix,sp],ghost:true};C.renderPlan();return true}
 return false});
H.up.unshift(()=>{if(C.drag&&(C.drag.wall||C.drag.grip)){WSNAP=null;setTimeout(()=>{if(!C.drag)C.snapInfo=null},0)}return false});
function wdragDraw(){const d=C.drag;if(!d||!inPlan())return'';let o='';
 if(d.wall&&d.moved){if(WSNAP){const [a,b]=WSNAP.line,I=C.infC.get(d.wall.id)||C.info(d.wall);const pts=[a,b,d.wall.a,d.wall.b],u=nrm(sub(b,a)),ts=pts.map(q=>dot(sub(q,a),u)),A=C.W2S(add(a,mul(u,Math.min(...ts)-.5))),B=C.W2S(add(a,mul(u,Math.max(...ts)+.5)));
   o+=`<g class="hint" pointer-events="none" data-b2wsnap="1"><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="${ORANGE}" stroke-width="1.3" stroke-dasharray="4 3"/></g>`+pill(add(C.W2S(C.pt(I,I.L/2,0)),[16,18]),WSNAP.lab,ORANGE)}
  // Abstand zu den parallelen Nachbarwänden
  try{const I=C.infC.get(d.wall.id)||C.info(d.wall);for(const g of C.wDist(d.wall)){const a=C.pt(I,g.m,g.sg*I.T/2);o+=tdim(a,add(a,mul(I.n,g.sg*g.gap)),null,0)}}catch(_){}}
 if(d.grip&&d.moved){const si=C.snapInfo;if(si&&si.fang&&si.lab){const c=C.W2S(si.p);o+=pill([c[0]+14,c[1]-28],si.lab,ORANGE)}
  try{const w=d.gw,I=C.info(w);o+=tdim(w.a,w.b,null,-(I.T/2+.35))}catch(_){}
  o+=hostDims(d.gw[d.grip],sub(d.gw[d.grip],d.fix),false,[d.gw.id,...d.others.map(x=>x[0].id)])}
 return o}

/* =============== Zeichnen, Werkzeugoptionen, Start =============== */
H.planDraw.push(lv=>{if(lv!==C.M.cur)return'';toolWatch();let o='';
 try{o+=wallDraw()}catch(e){console.warn(e)}
 try{if(!C.drag||C.drag.km||C.drag.st)o+=bauteilDims()}catch(e){console.warn(e)}
 try{o+=wdragDraw()+placeDims()+boxSvg()}catch(e){console.warn(e)}
 return o});
(H.planOben=H.planOben||[]).push(msDraw);// mod:messen zuoberst, sonst liegt die Zahl hinter den Rohren (Christian 26.12.2026)
H.planPost=H.planPost||[];
H.planPost.push(()=>{try{const s=lockSvg();if(s){const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('data-b2locks','1');g.innerHTML=s;C.svg.appendChild(g)}}catch(_){}});
H.refresh.push(()=>{toolWatch();if(C.sel!=='DACH')DFI=-1;fixCheck()});
H.toolOpt.push(t=>{
 // Wand: Bezugslinie nur am Cursor (Leertaste) – die Optionen links bleiben kurz (verdecken sonst den Plan)
 if(t==='messen')return '<h4>Messen</h4><p class="sub"><b>Zwei Linien anklicken = Winkel.</b> Zwei Punkte anklicken = Länge, Δx/Δy und Richtung. Über einer Wandecke steht der Winkel. Nur Anzeige – ein bleibendes Winkelmass setzt das Werkzeug «Vermassen» daneben (zwei Linien anklicken). Esc beendet.</p>';// mod:winkel
});
H.start.push(()=>{touchInit();
 // Messen vorne im Register Zeichnen (auch bei gespeicherter Leiste)
 try{const L=C.leiste;if(L&&L.cfg&&Array.isArray(L.cfg.o)){const i=L.cfg.o.indexOf('t:messen');if(i!==0){if(i>0)L.cfg.o.splice(i,1);L.cfg.o.unshift('t:messen');L.apply()}/* mod:innenmass Vermassen direkt daneben, auch in gespeicherten Leisten */const j=L.cfg.o.indexOf('t:mass');if(j!==1){if(j>1)L.cfg.o.splice(j,1);L.cfg.o.splice(1,0,'t:mass');L.apply()}}}catch(_){}
 UNDO0=C.undoS?C.undoS.length:0});
H.commands.push(s=>{
 const m=s.match(/^bezug(?:slinie)?\s+(links|achse|mitte|rechts|aussen)/);if(m){REF=m[1]==='mitte'?'achse':m[1]==='aussen'?'auto':m[1];C.toolOpt();return 'Bezugslinie beim Wandzeichnen: '+REFNAME[ref()]+'.'}
 if(/^messen$/.test(s)){C.setTool('messen');return 'Messen: zwei Punkte anklicken.'}
 return null});
C.bedienung2={versatz,buendigStellen,buendigPkt,get REF(){return ref()},set REF(v){REF=v},get BOX(){return BOX},get LASTTOOL(){return LASTTOOL},get MS(){return MS},set MS(v){MS=v},get WSNAP(){return WSNAP},crossIds,gaps,footprint,moveBy,placeSeg,istAW,tippe(L,dir){const a=C.drawPts[C.drawPts.length-1];return a&&L>=.05?setzeGetippt(zielMass(a,nrm(dir),L,a,null)):null},wallTarget,hostGaps};
