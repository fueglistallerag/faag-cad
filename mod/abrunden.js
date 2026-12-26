// mod:abrunden – Stutzen/Verlängern (TR) und Abrunden (AB) als bleibende Werkzeuge (Christian 22.12.2026)
// «Stutzen soll an der gleichen Wand auch mehrfach gehen … 2 Wände anklicken und die runden dann ab.»
// 1. Stutzen/Verlängern TR: Wand anklicken (das angeklickte Stück bleibt), dann beliebig viele Zielwände. Die Wand bleibt gewählt.
//    Sind vorher schon zwei Wände gewählt, verbindet TR sie sofort zur Ecke.
// 2. Abrunden AB: zwei Wände anklicken. Radius 0 = saubere Ecke (Überstand weg, Lücke zu), Radius > 0 = Bogenwand, tangential an
//    beide Wände. Der Klick bestimmt, welches Stück bleibt. Radius einfach tippen (steht am Fadenkreuz), der letzte bleibt gemerkt.
//    Radius = Wandachse. Schon abgerundete Ecke: gleiche zwei Wände nochmals anklicken, der Bogen wird ersetzt.
// 3. Beim Überfahren: Vorschau (rot = fällt weg, blau = kommt dazu). Enter löst die gewählte Wand, das Werkzeug bleibt;
//    Esc ebenso, nochmals Esc verlässt es (wie mod/enteresc.js).
// 4. Wand–Bogen tangential: alle Schichten laufen ohne Querlinie durch (jointsNach).
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r9=v=>Math.round(v*1e9)/1e9,EPS=1e-6,WEIT=60,BLAU='#0a84ff',ROT='#d92d20';
const fM=v=>C.fmMm?C.fmMm(v):C.fm(v),esc=s=>C.esc(String(s));
const inPlan=()=>C.viewMode==='plan'&&!C.blatt;
const mein=()=>C.tool==='stutzen'||C.tool==='runden';

/* ---------- Werkzeuge ---------- */
for(const t of [['stutzen','Stutzen / Verlängern','','<path d="M3 17h11V4"/><path d="M14 17h7" stroke-dasharray="2 2.5"/><path d="M6 14l-3 3 3 3"/>'],
 ['runden','Abrunden','','<path d="M4 20v-7a9 9 0 0 1 9-9h7"/><path d="M4 9V4h5" stroke-dasharray="2 2.5"/>']]){t.tab='Ändern';t.group='Bearbeiten';C.TOOLS.push(t)}
C.toolsUI();
if(C.RB){C.RB.ttl['t:stutzen']='Stutzen / Verlängern: Wand anklicken, dann beliebig viele Zielwände';C.RB.ttl['t:runden']='Abrunden: zwei Wände anklicken. Radius 0 = Ecke, Radius tippen = Bogenwand'}

/* ---------- Radius (gemerkt) ---------- */
const RKEY='bzcad-abrunden-r';
let RAD=0,BUF='';try{const v=parseFloat(localStorage.getItem(RKEY));if(v>=0&&v<1000)RAD=v}catch(_){}
function setRad(v){RAD=v;try{localStorage.setItem(RKEY,String(v))}catch(_){}const i=document.getElementById('abR');if(i&&document.activeElement!==i)i.value=C.lenIn(v)}
const bufVal=()=>{const v=C.lenEin(BUF);return v!=null&&v>=0&&v<1000?v:null};
const rad=()=>{const v=BUF?bufVal():null;return v==null?RAD:v};
function bufOk(){if(!BUF)return true;const v=bufVal();BUF='';if(v==null){C.say('Radius nicht erkannt – z. B. 0.50, 50cm oder 0 für eine Ecke.');return false}setRad(v);return true}

/* ---------- Geometrie ---------- */
function xInf(a,u,b,v){const den=cr(u,v);return Math.abs(den)<1e-9?null:add(a,mul(u,cr(sub(b,a),v)/den))}
const par=(I1,I2)=>Math.abs(cr(I1.u,I2.u))<1e-3;
// Schnitt der Wandachse mit dem Ziel: gerade Wand oder Bogenwand (echter Kreis, nicht das Sehnenstück)
function schnitt(I,z,p){if(!z.bg||!z.arc){const Z=C.info(z);return par(I,Z)?null:xInf(I.a,I.u,Z.a,Z.u)}
 const G=C.waende.arcGeo(z.arc),t=dot(sub(G.Z,I.a),I.u),f=add(I.a,mul(I.u,t)),h=dist(f,G.Z);if(h>G.R)return null;const q=Math.sqrt(G.R*G.R-h*h);
 const K=[add(f,mul(I.u,q)),add(f,mul(I.u,-q))].filter(P=>{const s=G.T(P);return s>-EPS&&s<G.sw+EPS});if(!K.length)return null;
 const b=p||mul(add(I.a,I.b),.5);return K.sort((x,y)=>dist(x,b)-dist(y,b))[0]}
// welches Ende wandert zum Schnittpunkt? bleib = angeklickter Punkt des Stücks, das bleibt (oder null: das kürzere Stück fällt weg)
function endeVon(I,X,bleib){const t=dot(sub(X,I.a),I.u);let k;
 if(t<=EPS)k='a';else if(t>=I.L-EPS)k='b';else if(bleib)k=dot(sub(bleib,I.a),I.u)<t?'b':'a';else k=t<I.L/2?'a':'b';return{k,t}}
const gesperrt=w=>w.pin?'Wand '+w.id+' ist gesperrt (UP entsperrt).':null;
function planStutzen(w,z,bleib,p){if(w===z)return{err:'Das ist die gleiche Wand – eine andere Wand als Ziel anklicken.'};
 if(w.bg)return{err:'Eine Bogenwand lässt sich nicht stutzen – die gerade Wand zuerst anklicken.'};const g=gesperrt(w);if(g)return{err:g};
 const I=C.info(w),X=schnitt(I,z,p);if(!X)return{err:z.bg?'Die Wand trifft den Bogen nicht.':'Die Wände sind parallel – nichts zu stutzen.'};
 const E=endeVon(I,X,bleib),fern=E.k==='a'?w.b:w.a;if(dist(X,w[E.k])>WEIT)return{err:'Der Schnittpunkt liegt zu weit weg.'};
 if(dist(X,fern)<.05)return{err:'Von der Wand bliebe nichts übrig.'};
 return{w,k:E.k,X,gleich:dist(X,w[E.k])<EPS}}
// Bogenwand, die genau diese zwei Wandenden verbindet
function bogenZwischen(w1,w2){const an=(w,P)=>dist(w.a,P)<.005||dist(w.b,P)<.005;
 for(const s of C.M.walls)if(s.bg&&s.arc&&s.lv===w1.lv){const A=s.arc;if((an(w1,A.a)&&an(w2,A.b))||(an(w2,A.a)&&an(w1,A.b)))return s.bg}return null}
function planRunden(w1,p1,w2,p2,R){if(w1===w2)return{err:'Das ist die gleiche Wand – eine zweite Wand anklicken.'};
 if(w1.bg||w2.bg)return{err:'Das ist eine Bogenwand – die beiden geraden Wände anklicken.'};const g=gesperrt(w1)||gesperrt(w2);if(g)return{err:g};
 const I1=C.info(w1),I2=C.info(w2);if(par(I1,I2))return{err:'Die Wände sind parallel – nichts abzurunden.'};
 const X=xInf(I1.a,I1.u,I2.a,I2.u),alt=bogenZwischen(w1,w2),E1=endeVon(I1,X,p1),E2=endeVon(I2,X,p2);
 if(dist(X,w1[E1.k])>WEIT||dist(X,w2[E2.k])>WEIT)return{err:'Der Schnittpunkt liegt zu weit weg.'};
 if(alt&&C.M.open.some(o=>C.M.walls.some(s=>s.bg===alt&&s.id===o.wall)))return{err:'Im Bogen sitzt ein Fenster oder eine Tür – zuerst dort entfernen.'};
 const o1=E1.k==='a'?w1.b:w1.a,o2=E2.k==='a'?w2.b:w2.a,L1=dist(X,o1),L2=dist(X,o2);
 if(L1<.05||L2<.05)return{err:'Von einer Wand bliebe nichts übrig.'};
 const r={X,alt,teile:[{w:w1,k:E1.k,X},{w:w2,k:E2.k,X}],R:0};if(!(R>0))return r;
 const e1=nrm(sub(o1,X)),e2=nrm(sub(o2,X)),th=Math.acos(Math.max(-1,Math.min(1,dot(e1,e2)))),tn=Math.tan(th/2),dd=R/tn,mn=Math.max(I1.T,I2.T)/2,mx=(Math.min(L1,L2)-.05)*tn;
 if(R<mn-EPS)return{err:'Radius '+fM(R)+' m ist zu klein: Er gilt für die Wandachse, bei dieser Wandstärke mindestens '+fM(Math.ceil(mn*1000-1e-6)/1000)+' m (oder 0 für eine Ecke).'};
 if(R>mx)return{err:'Radius '+fM(R)+' m ist zu gross für diese Wände (höchstens '+fM(Math.floor(mx*100)/100)+' m).'};
 const T1=add(X,mul(e1,dd)),T2=add(X,mul(e2,dd));r.R=R;r.teile[0].X=T1;r.teile[1].X=T2;
 // Bogen in Laufrichtung der ersten Wand, damit ihre Schichten (Dämmung aussen) auf derselben Seite weiterlaufen
 const [a,b]=E1.k==='b'?[T1,T2]:[T2,T1],u=nrm(sub(b,a)),n=[-u[1],u[0]],s=R*(1-Math.cos((Math.PI-th)/2));
 r.arc={a:a.map(r9),b:b.map(r9),f:dot(sub(X,a),n)>0?s:-s};return r}

/* ---------- Ausführen ---------- */
// Wandende setzen (Öffnungen bleiben an ihrem Ort); gibt die Zahl der weggefallenen Fenster/Türen zurück
function setEnde(T){const w=T.w,P=T.X.map(r9);if(T.k==='a'){const d=dot(sub(P,w.a),C.info(w).u);for(const o of C.M.open)if(o.wall===w.id)o.t-=d}w[T.k]=P;
 const L=dist(w.a,w.b),n=C.M.open.length;C.M.open=C.M.open.filter(o=>o.wall!==w.id||(o.t-o.w/2>-.001&&o.t+o.w/2<L+.001));return n-C.M.open.length}
// ausdrücklicher Befehl: mod/stummel.js darf das Ende nicht nochmals kürzen
function fertig(){const S=C.stummel;C.refitRooms=true;if(S)S.aus=true;try{C.commit()}finally{if(S)S.aus=false}}
const wegTxt=n=>n?' '+(n===1?'Ein Fenster/eine Tür lag':n+' Fenster/Türen lagen')+' im weggeschnittenen Stück (Ctrl+Z holt zurück).':'';
function runden(w1,p1,w2,p2,R){const V=planRunden(w1,p1,w2,p2,R);if(V.err)return V;
 if(V.alt)C.M.walls=C.M.walls.filter(s=>s.bg!==V.alt);let n=0;for(const T of V.teile)n+=setEnde(T);
 if(V.arc){const keep={};for(const k of ['ph','ab','var','h'])if(w1[k]!==undefined)keep[k]=w1[k];
  C.waende.arcBuild({id:'BG'+Date.now().toString(36)+Math.floor(Math.random()*1e3),...V.arc,fix:[]},w1.lv,w1.type,keep)}
 fertig();return{weg:wegTxt(n),txt:(V.R?'Abgerundet mit Radius '+fM(V.R)+' m (Wandachse).':'Wände zur Ecke verbunden (Radius 0).')+wegTxt(n)}}

/* ---------- Ablauf ---------- */
let Q=null,Z2=null,CUR=null;// Q = gewählte Wand(en) {ids,p}; Z2 = Wand unter dem Fadenkreuz {id,p}
const wand=id=>C.M.walls.find(w=>w.id===id&&w.lv===C.M.cur);
const gewaehlt=()=>Q?Q.ids.map(wand).filter(Boolean):[];
function text(){if(C.tool==='stutzen')return gewaehlt().length?'Zielwand anklicken, beliebig viele nacheinander · Enter = andere Wand · Esc 2× verlässt':'Wand anklicken, die gestutzt oder verlängert wird (das angeklickte Stück bleibt)';
 return gewaehlt().length?'Zweite Wand anklicken · Zahl tippen = Radius':'Erste Wand anklicken (das angeklickte Stück bleibt) · Zahl tippen = Radius, 0 = Ecke'}
function zeig(){const h=document.getElementById('hint');if(h){h.textContent=text();h.style.opacity=1}}
function waehl(ids,p){Q=ids&&ids.length?{ids,p}:null;C.hl=new Set(ids&&ids.length>1?ids:[]);C.sel=ids&&ids.length===1?ids[0]:null;C.refresh();zeig()}
function anfang(){Q=null;Z2=null;BUF='';const ids=(C.hl.size?[...C.hl]:C.sel?[C.sel]:[]).filter(id=>{const w=wand(id);return w&&!w.bg});
 if(C.tool==='stutzen'){if(ids.length)Q={ids,p:null};
  // genau zwei Wände gewählt: direkt zur Ecke verbinden (wie Revit). Geht das nicht (parallel), warten beide wie bisher auf die Zielwand
  if(ids.length===2){const [a,b]=ids.map(wand),r=runden(a,null,b,null,0);if(!r.err){C.say('Wände zur Ecke verbunden.'+r.weg+' Weiter: Wand anklicken, dann Zielwände.');waehl(null);return}C.say(r.err+' '+text()+'.');setTimeout(zeig,0);return}}
 else if(ids.length===2){const [a,b]=ids.map(wand);const r=runden(a,null,b,null,RAD);C.say(r.err||r.txt+' Weiter mit den nächsten zwei Wänden.');waehl(null);return}
 else if(ids.length===1)Q={ids,p:null};
 C.say(text()+(C.tool==='runden'?' · jetzt Radius '+fM(RAD)+' m':'')+'.');setTimeout(zeig,0)}
(H.toolWahl=H.toolWahl||[]).push(t=>(t==='stutzen'||t==='runden')&&(C.hl.size?[...C.hl]:[C.sel]).every(id=>id&&wand(id)));// nehmen die gewählten Wände
function start(op,R){if(R!=null)setRad(R);if(C.viewMode!=='plan')(C.setView||window.__cad.setView)('plan');
 if(C.tool===op)anfang();else C.setTool(op);C.renderPlan();return null}
// Werkzeugwechsel erkennen (Leiste, Kürzel, Enter, Suchfeld gehen alle über setTool → toolOpt), Optionen links
H.toolOpt.push(t=>{if(t!==CUR){CUR=t;if(mein())queueMicrotask(()=>{if(mein()){anfang();C.renderPlan()}});else{Q=null;Z2=null;BUF=''}}
 if(t==='runden')return `<h4>Abrunden</h4><div class="kzrow"><label>Radius <input id="abR" value="${esc(C.lenIn(RAD))}" inputmode="decimal"> ${esc(C.einheit())}</label></div><p class="sub kzsub">0 = saubere Ecke. Der Radius gilt für die Wandachse und bleibt gemerkt. Im Plan einfach die Zahl tippen.</p>`;
 if(t==='stutzen')return '<h4>Stutzen / Verlängern</h4><p class="sub kzsub">Wand anklicken, dann eine oder mehrere Zielwände. Zwei Wände vorher gewählt: direkt zur Ecke. Rot fällt weg, blau kommt dazu.</p>';return ''});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='abR'){BUF=e.target.value;bufOk();e.target.value=C.lenIn(RAD);C.renderPlan()}});
document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='abR'&&(e.key==='Enter'||e.key==='Escape')){e.preventDefault();e.stopPropagation();if(e.key==='Escape')e.target.value=C.lenIn(RAD);e.target.blur()}},true);
function unter(e,p){const id=C.hitId(e);let w=id&&C.kindOf(id)==='wall'?C.findAny(id):null;if(!w&&id&&C.kindOf(id)==='open')w=wand(C.findAny(id).wall);if(!w){const h=C.wallAt(p,.05);w=h&&h.w}return w&&w.lv===C.M.cur?w:null}
function klick(e,p){if(!bufOk())return;const w=unter(e,p),G=gewaehlt();if(!w){C.say('Dort ist keine Wand. '+text()+'.');return}
 if(!G.length){if(w.bg){C.say(C.tool==='runden'?'Das ist eine Bogenwand – die beiden geraden Wände anklicken.':'Eine Bogenwand lässt sich nicht stutzen – sie kann aber Ziel sein.');return}waehl([w.id],p);C.say(text()+'.');return}
 if(C.tool==='runden'){const r=runden(G[0],Q.p,w,p,RAD);if(r.err){C.say(r.err);return}Z2=null;waehl(null);C.say(r.txt+' Weiter mit den nächsten zwei Wänden, Esc verlässt.');return}
 const V=G.map(g=>planStutzen(g,w,Q.p,p)),ok=V.filter(v=>!v.err);if(!ok.length){C.say(V[0].err);return}
 const neu=ok.filter(v=>!v.gleich);if(!neu.length){C.say('Die Wand endet schon dort. Nächste Zielwand anklicken.');return}
 let n=0;for(const v of neu)n+=setEnde(v);Q.p=null;/* ab jetzt fällt das kürzere Stück weg */Z2=null;fertig();waehl(Q.ids,null);
 C.say((neu.length>1?neu.length+' Wände':'Wand')+' bis an die Zielwand geführt.'+wegTxt(n)+' Nächste Zielwand anklicken oder Enter für eine andere Wand.')}
H.start.push(()=>{H.down.unshift((e,p)=>{if(!mein()||!inPlan()||e.button!==0)return false;klick(e,p);C.renderPlan();return true});
 H.move.unshift((e,p)=>{if(!mein()||!inPlan()||C.panSt)return false;C.cursor=p;C.snapInfo=null;C.preview=null;const w=unter(e,p);Z2=w?{id:w.id,p}:null;C.renderPlan();return true})});
const isInput=t=>t&&t.matches&&t.matches('input,select,textarea,[contenteditable="true"]');
window.addEventListener('keydown',e=>{if(!mein()||!inPlan()||e.ctrlKey||e.metaKey||e.altKey||isInput(e.target))return;
 if(document.getElementById('kxDel')||(C.kontext&&(C.kontext.MENU||C.kontext.MODE)))return;const k=e.key;let da=false;
 if(C.tool==='runden'){if(/^[0-9.,]$/.test(k)||(BUF&&/^[mc]$/i.test(k))){BUF+=k.toLowerCase();da=true}else if(k==='Backspace'&&BUF){BUF=BUF.slice(0,-1);da=true}}
 else if(/^[0-9.,]$/.test(k))da=true;
 if(k==='Enter'){da=true;if(BUF){if(bufOk())C.say('Radius '+fM(RAD)+' m. '+text()+'.')}else if(Q){waehl(null);C.say('Wand losgelassen, das Werkzeug bleibt. '+text()+'.')}}
 if(k==='Escape'){da=true;if(BUF)BUF='';else if(Q){waehl(null);C.say('Wand losgelassen, das Werkzeug bleibt. Nochmals Esc verlässt es.')}else{C.setTool('sel');C.say('Werkzeug beendet.')}}
 if(!da)return;e.preventDefault();e.stopImmediatePropagation();C.renderPlan()},true);

/* ---------- Vorschau und Anzeige am Fadenkreuz ---------- */
const lin=(a,b,T,col,op,dash)=>{const A=C.W2S(a),B=C.W2S(b);return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="${col}" stroke-width="${Math.max(3,T*C.pv.s).toFixed(1)}" opacity="${op}"${dash||''}/>`};
function teilVor(T){const I=C.info(T.w),alt=T.w[T.k],s=dot(sub(T.X,I.a),I.u),weg=T.k==='a'?s>0:s<I.L;if(dist(alt,T.X)<EPS)return'';return lin(alt,T.X,I.T,weg?ROT:BLAU,weg?.5:.35,` data-ab="${weg?'weg':'neu'}"`)}
H.planDraw.push(lv=>{if(!mein()||!inPlan()||lv!==C.M.cur)return'';let o='',err=null;const G=gewaehlt(),z=Z2&&wand(Z2.id);
 for(const w of G){const I=C.info(w);o+=lin(w.a,w.b,I.T,BLAU,.18)}
 if(z&&!G.includes(z)){const I=C.info(z);if(!G.length)o+=z.bg?'':lin(z.a,z.b,I.T,BLAU,.18);
  else if(C.tool==='stutzen'){for(const w of G){const V=planStutzen(w,z,Q.p,Z2.p);if(V.err)err=V.err;else o+=teilVor(V)}}
  else{const V=planRunden(G[0],Q.p,z,Z2.p,rad());if(V.err)err=V.err;else{o+=V.teile.map(teilVor).join('');
   if(V.arc){const A=C.waende.arcGeo(V.arc),n=32;let d='';for(let i=0;i<=n;i++)d+=(i?'L':'M')+C.P(A.P(A.sw*i/n));o+=`<path data-ab="bogen" d="${d}" fill="none" stroke="${BLAU}" stroke-width="${(C.info(G[0]).T*C.pv.s).toFixed(1)}" opacity=".45"/>`}}}}
 if(C.cursor){const c=C.W2S(C.cursor),t=C.tool==='runden'?(BUF?'R '+BUF+'▏':'R '+fM(RAD)+' m')+(G.length?' · 2. Wand':' · 1. Wand'):G.length?'Zielwand':'Wand wählen';
  const W=t.length*7+14,x=Math.min(c[0]+16,C.svg.clientWidth-W-4),y=Math.min(c[1]+16,C.svg.clientHeight-46);
  o+=`<rect x="${x}" y="${y}" width="${W}" height="21" rx="5" fill="#16181d"/><text data-ab="tag" x="${x+7}" y="${y+15}" font-size="12.5" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(t)}</text>`;
  if(err){const E=err.length*5.9+14,ex=Math.max(4,Math.min(x,C.svg.clientWidth-E-4));o+=`<rect x="${ex}" y="${y+23}" width="${E}" height="19" rx="5" fill="${ROT}"/><text data-ab="err" x="${ex+7}" y="${y+36}" font-size="11.5" fill="#fff" font-family="${C.FONT}">${esc(err)}</text>`}}
 return `<g class="hint" pointer-events="none" data-abrunden="1">${o}</g>`});

/* ---------- Wand–Bogen tangential: Schichten laufen durch ---------- */
H.jointsNach=H.jointsNach||[];
H.jointsNach.push(()=>{const M=C.M,J=C.J;if(!M||!M.walls)return;const B=M.walls.filter(w=>w.bg&&w.arc);if(!B.length)return;
 for(const s of B)for(const e of [0,1]){const P=e?s.b:s.a;if(dist(P,s.arc.a)>EPS&&dist(P,s.arc.b)>EPS)continue;
  const an=[];for(const w of M.walls)if(w!==s&&w.lv===s.lv&&w.bg!==s.bg)for(const k of [0,1])if(dist(k?w.b:w.a,P)<.003)an.push([w,k]);
  if(an.length!==1||an[0][0].bg)continue;const [w,k]=an[0],W=C.infC.get(w.id),S=C.infC.get(s.id),EW=J.get(w.id),ES=J.get(s.id);if(!W||!S||!EW||!ES)continue;
  const G=C.waende.arcGeo(s.arc);if(Math.abs(dot(nrm(sub(P,G.Z)),W.u))>.002)continue;// nur tangential
  const cut=(I,E,q)=>{const lay=I.ly.map((l,i)=>[0,1].map(j=>{const A=add(I.a,mul(I.n,I.d[i+j]));return cr(sub(P,A),W.n)/cr(I.u,W.n)}));E[q]={kind:'cont',lay,stroke:'none'}};
  cut(W,EW,k);cut(S,ES,e)}});

/* ---------- Befehle ---------- */
C.TOOLS&&C.SF_CMDS&&C.SF_CMDS.push(['Abrunden: Ecke oder Bogenwand (Radius, Fillet)','abrunden'],['Stutzen / Verlängern (Trim)','stutzen']);
C.abrunden={start,runden,planRunden,planStutzen,setRad,get R(){return RAD},get Q(){return Q},get BUF(){return BUF}};
