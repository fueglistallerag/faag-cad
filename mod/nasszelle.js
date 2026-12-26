import {pcLaden} from './pcladen.js';
// mod:nasszelle – Nasszellenpläne aus dem Grundriss (Christian 24.12.2026: «Nasszellenpläne sollten von den Grundrissen auch
// gleich selbst gezeichnet werden können … zumindest die Vorlage, die Details müssten dann noch ergänzt werden»).
// Vorbild: Detailpläne Nasszellen des Büros (1:20, A2: Grundriss, Ansicht A–D, Apparateliste, Plattenbeläge).
// 1. Nasszelle = Raum mit WC, Dusche oder Wanne bzw. Nutzung Bad/WC mit Waschtisch. Eintrag in M.nz: {id,r Raum,lv,p Punkt,
//    vs Ansichten [{k:'A',w Winkel}],txt eingetippte Angaben,add Ergänzungen}. Wechselt die Raumnummer, findet der Punkt den Raum wieder.
// 2. Ansichten fürs Blatt (HOOKS.vpx): «nz:<id>.G» = Grundriss gerade gestellt, «nz:<id>.A» … = Blick rechtwinklig auf eine Wand,
//    im Uhrzeigersinn, A oben. Schräge Wände in wahrer Grösse. Geschnittenes kommt aus dem Schnitt des Kerns (C.elevData).
// 3. Gezeichnet wird nur, was im Modell steht. Was fehlt (Plattenformat, Armaturen, Produkte), steht als «offen» in der Tabelle
//    auf dem Blatt; Doppelklick darauf trägt es ein (C.TXX.nz).
// 4. Ergänzungen von Hand (Text, Linie, Rechteck, Mass, Kote) in der geöffneten Ansicht. Sie liegen getrennt vom Modell in M.nz und
//    bleiben beim Nachführen. Wer beim Setzen näher als 60 cm an einem Apparat ist, hängt an ihm und geht mit, wenn er sich verschiebt.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
H.vpx=H.vpx||[];H.view=H.view||[];H.paper=H.paper||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],
 len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},mitte=P=>mul(P.reduce(add,[0,0]),1/P.length);
const DEG=Math.PI/180,FA=C.FA,SC=20,BLAU='#0a84ff',f1=v=>(+v).toFixed(1),r4=v=>Math.round(v*1e4)/1e4;
const esc=s=>C.esc(String(s??'')),rot=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const winfo=w=>C.infC.get(w.id)||C.info(w),lvN=id=>{const l=C.lvOf(id);return l?l.name:id};
let PC=null;H.start.push(()=>{pcLaden().then(x=>{PC=x})});

/* ================= 1. Raum, Wände, Blickrichtungen ================= */
const NASS=['wc','du','wa'];
const istNass=r=>{const k=C.raumname.inhalt(r);return NASS.some(a=>k.has(a))||(r.nutz==='Bad/WC'&&k.size>0)};
const raeume=()=>C.M.levels.flatMap(l=>C.M.rooms.filter(r=>r.lv===l.id&&!r.ab&&istNass(r)));
const eintrag=id=>(C.M.nz||[]).find(e=>e.id===id);
function raumVon(E){const M=C.M,q=M.rooms.find(r=>r.id===E.r&&r.lv===E.lv);if(q&&(C.inPoly(E.p,q.poly)||istNass(q)))return q;return M.rooms.find(r=>r.lv===E.lv&&C.inPoly(E.p,r.poly))||q||null}
// Raumpolygon ohne Kleinststufen, gegen den Uhrzeigersinn
function sauber(P0){let P=P0.slice();if(C.polyArea(P)<0)P.reverse();for(let ch=true;ch&&P.length>3;){ch=false;for(let i=0;i<P.length;i++){const a=P[(i+P.length-1)%P.length],b=P[i],c=P[(i+1)%P.length];
  if(len(sub(b,c))<.006||Math.abs(cr(nrm(sub(b,a)),sub(c,b)))<.002){P.splice(i,1);ch=true;break}}}return P}
function kanten(P){return P.map((a,i)=>{const b=P[(i+1)%P.length],u=nrm(sub(b,a));return{a,b,u,d:[u[1],-u[0]],L:len(sub(b,a))}})}
const wNorm=a=>{a%=360;return a>180?a-360:a<=-180?a+360:a};
const wink=d=>Math.atan2(d[1],d[0])/DEG;
// Drehung, die den Raum gerade stellt (kleinste, höchstens 45°)
function gerade(K){const B=[];for(const k of K){let w=((wink(k.u)%90)+90)%90;if(w>45)w-=90;const b=B.find(x=>Math.abs(x.w-w)<1||Math.abs(Math.abs(x.w-w)-90)<1);if(b)b.L+=k.L;else B.push({w,L:k.L})}
 for(const b of B)if(Math.abs(b.w)<1)b.L*=1.25;/* im Zweifel wie der Grundriss */B.sort((a,b)=>b.L-a.L);return -B[0].w*DEG}
function gruppen(K){const G=[];for(const k of K.slice().sort((a,b)=>b.L-a.L)){const g=G.find(g=>dot(g.d,k.d)>Math.cos(8*DEG));if(g){g.K.push(k);g.L+=k.L}else G.push({d:k.d,K:[k],L:k.L})}return G.filter(g=>g.L>=.35)}
const symb=r=>(C.M.symb||[]).filter(e=>{const S=Z.SYM[e.s];if(!S||e.lv!==r.lv||!e.p||e.ab||S.el)return false;const b=Z.geoS(e).box;return !!b&&(C.inPoly(mitte(b),r.poly)||C.inPoly(add(mul(mitte(b),.5),mul(mitte([b[2],b[3]]),.5)),r.poly))});
const waende=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.ab);
// Wände, durch die man ab p in Richtung d geht: [von,bis,Wand] lückenlos hintereinander
function stapel(lv,p,d){const S=[];for(const w of waende(lv)){const I=winfo(w),n=dot(I.n,d);if(Math.abs(n)<.3)continue;const q=sub(p,I.a),h=dot(q,I.n),ts=[Math.min(...I.d),Math.max(...I.d)].map(x=>(x-h)/n).sort((a,b)=>a-b),tm=(ts[0]+ts[1])/2,s=dot(add(q,mul(d,tm)),I.u);
  if(ts[1]<.004||s<-.25||s>I.L+.25)continue;S.push([ts[0],ts[1],w])}
 S.sort((a,b)=>a[0]-b[0]);const o=[];let t=0;for(const x of S){if(x[0]>t+.03)break;if(x[1]>t){o.push([Math.max(0,x[0]),x[1],x[2]]);t=x[1]}}return o}
const dicke=(lv,p,d)=>{const s=stapel(lv,p,d);return Math.min(.9,s.length?s[s.length-1][1]:.1)};
const UEB=.15;// so weit läuft die Zeichnung über die ganze Wand, Decke und Bodenplatte hinaus (Christian 25.12.2026: 10 bis 20 cm in den nächsten Raum, auch nach oben und unten)

let GC=new Map(),GV=-1,GM=null;
function geo(E){if(GV!==C.VER||GM!==C.M){GC.clear();GV=C.VER;GM=C.M}const c=GC.get(E.id);if(c)return c;C.joints();
 const r=raumVon(E);if(!r){GC.set(E.id,null);return null}
 const P=sauber(r.poly),K=kanten(P),a=gerade(K),G=gruppen(K),lv=C.lvOf(r.lv),S=symb(r);
 // im Uhrzeigersinn ab oben
 for(const g of G){g.w=wink(g.d);const b=wink(rot(g.d,a));g.uz=((90-b)%360+360)%360;if(g.uz>352)g.uz-=360}G.sort((x,y)=>x.uz-y.uz);
 namen(E,G);
 for(const g of G)g.S=S.filter(e=>{const m=Z.symXf(e),dd=nrm(sub(m([0,0]),m([0,1])));return dot(dd,g.d)>.9});
 const Hh=lv.h-FA-(+lv.db||.28),LP=P.map(p=>rot(p,a)),x0=Math.min(...LP.map(p=>p[0])),y0=Math.min(...LP.map(p=>p[1]));
 const X={E,r,P,K,G,S,a,lv,H:Hh,L:p=>{const q=rot(p,a);return[q[0]-x0,q[1]-y0]},bb:[0,0,Math.max(...LP.map(p=>p[0]))-x0,Math.max(...LP.map(p=>p[1]))-y0]};
 GC.set(E.id,X);return X}
// Buchstaben bleiben: gleiche Richtung wie beim letzten Mal; dreht das ganze Haus, drehen sie mit
function namen(E,G){const V=E.vs||[];if(V.length===G.length){let best=null;for(let s=0;s<G.length;s++){const D=G.map((g,i)=>wNorm(g.w-V[(i+s)%V.length].w)),m=D[0];if(D.every(x=>Math.abs(wNorm(x-m))<4)&&(!best||Math.abs(m)<Math.abs(best.m)))best={s,m}}
  if(best){G.forEach((g,i)=>{g.k=V[(i+best.s)%V.length].k});return}}
 const frei=V.slice();for(const g of G){const c=frei.map(v=>[Math.abs(wNorm(v.w-g.w)),v]).sort((a,b)=>a[0]-b[0])[0];if(c&&c[0]<30){g.k=c[1].k;frei.splice(frei.indexOf(c[1]),1)}}
 const used=new Set([...G.map(g=>g.k),...V.map(v=>v.k)].filter(Boolean));for(const g of G)if(!g.k)for(let i=0;i<26;i++){const k=String.fromCharCode(65+i);if(k!=='G'&&!used.has(k)){g.k=k;used.add(k);break}}}
function merken(E){const X=geo(E);if(!X)return;E.r=X.r.id;let c=mitte(X.P);if(!C.inPoly(c,X.r.poly))c=C.centroid(X.r.poly);E.p=c.map(r4);
 const da=new Map((E.vs||[]).map(v=>[v.k,v]));for(const g of X.G)da.set(g.k,{k:g.k,w:Math.round(g.w*100)/100});E.vs=[...da.values()].filter(v=>X.G.some(g=>g.k===v.k)||(E.add||[]).some(a=>a.v===v.k)).sort((a,b)=>a.k<b.k?-1:1);
 E.vs.sort((a,b)=>X.G.findIndex(g=>g.k===a.k)-X.G.findIndex(g=>g.k===b.k));GC.delete(E.id)}

/* ================= 2. Zeichenhilfen (Modell in m → Bild über C.W2S) ================= */
const W=p=>C.W2S(p),pf=p=>{const q=W(p);return f1(q[0])+' '+f1(q[1])};
const li=(P,w,x='')=>`<path d="M${P.map(pf).join('L')}" fill="none" stroke="#111" stroke-width="${C.lw(w)}"${x}/>`;
const po=(P,fi,w,x='')=>`<path d="M${P.map(pf).join('L')}Z" fill="${fi}" stroke="${w?'#111':'none'}"${w?` stroke-width="${C.lw(w)}" stroke-linejoin="round"`:''}${x}/>`;
const re=(a,b,z0,z1)=>[[a,z0],[b,z0],[b,z1],[a,z1]];
const da=(a=1.2,b=.8)=>` stroke-dasharray="${f1(C.T(a))} ${f1(C.T(b))}"`;
const tx=(p,s,mm,x='',dx=0,dy=0)=>{const q=W(p);return`<text x="${f1(q[0]+C.T(dx))}" y="${f1(q[1]+C.T(dy))}" font-size="${f1(C.T(mm))}" font-family="${C.FONT}"${x}>${s}</text>`};
// Platten stehen im Hintergrund: helle Fläche, feine graue Fugen (Christian 25.12.2026: «Platten ein bisschen dezenter»)
const PLF='#f0f0f0',FUG='#bcbcbc',fug=(P,w=.1)=>li(P,w).replace('#111',FUG),rahmen=(a,b,z0,z1,w)=>po(re(a,b,z0,z1),'none',w);
const HOF=()=>` paint-order="stroke" stroke="#fff" stroke-width="${f1(C.T(.7))}"`;
const m=mmP=>mmP*C.scale/1000;// mm auf dem Papier → m
// Masskette: Punkte T auf der Geraden O+t·u, Text auf der Seite n (Einheitsvektoren im Bildsystem x rechts, y oben)
// Schrifthöhe der Masszahlen und Koten in mm: alle Detailpläne 1:20 (Nasszelle, Treppe, Küche, Schränke) gleich, nur hier ändern.
// 3.5 mm wie auf den Büroplänen 597 31Z–33Z und 617 WG3-036/037; Pläne 1:50 und kleiner 2 mm
const SCHRIFT=3.5;const zt=()=>C.scale<=25||C.z20&&C.z20.gross?SCHRIFT:2;
// Masse in der Farbe aller Pläne (index.html massF, Christian 25.12.2026: wieder grün)
const kette=(...a)=>{const F=C.massF(),s=ketteS(...a);return s&&`<g fill="${F}">${s.replace(/#111/g,F)}</g>`};
function ketteS(O,u,T,txt){T=T.slice().sort((a,b)=>a-b).filter((t,i,A)=>!i||t-A[i-1]>.0045);if(T.length<2)return'';const Q=t=>add(O,mul(u,t)),q0=W(Q(T[0])),q1=W(Q(T[T.length-1])),e=C.T(1.5),dx=nrm(sub(q1,q0));let o='',ang=Math.atan2(dx[1],dx[0])/DEG;if(ang>89.5)ang-=180;if(ang<=-90.5)ang+=180;/* senkrechte Masse von unten nach oben lesbar */
 const ln=(a,b,w)=>`<path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}" stroke="#111" stroke-width="${C.lw(w)}"/>`,nn=[Math.sin(ang*DEG),-Math.cos(ang*DEG)];
 o+=ln(sub(q0,mul(dx,e)),add(q1,mul(dx,e)),.13);let eng=0;
 T.forEach((t,i)=>{const q=W(Q(t)),s=mul(nrm(add(dx,nn)),C.T(1));o+=ln(sub(q,mul(nn,C.T(1.6))),add(q,mul(nn,C.T(1.6))),.13)+ln(sub(q,s),add(q,s),.35);if(!i)return;
  const p=W(Q(T[i-1])),mm=len(sub(q,p))/C.T(1),v=C.fmD(t-T[i-1]),br=v.replace(/<[^>]+>/g,'').length*zt()*.575;eng=mm<br?eng+1:0;
  const c=add(mul(add(p,q),.5),mul(nn,C.T(eng?(eng%2?1+1.1*zt():-1-.95*zt()):1)));
  o+=`<text data-nzm="${r4(t-T[i-1])}" transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(ang)})" text-anchor="middle" font-size="${f1(C.T(zt()))}" font-family="${C.FONT}">${v}</text>`+(txt&&txt(i,T)?`<text transform="translate(${f1(c[0]-nn[0]*C.T(1+1.2*zt()))},${f1(c[1]-nn[1]*C.T(1+1.2*zt()))}) rotate(${f1(ang)})" text-anchor="middle" font-size="${f1(C.T(zt()*.9))}" font-family="${C.FONT}">${txt(i,T)}</text>`:'')});
 return o}
const hz=z=>Math.abs(z)<.0005?'0':(z<0?'−':'')+C.fmD(z);
// Höhenkote wie im Büroplan: Dreieck offen = fertig, voll = roh; unter=true: hängt unter der Linie (Decke)
function kote(u,z,o={}){const q=W([u,z]),s=C.T(.75*Math.min(zt(),2.8)),k=o.unter?1:-1,t=C.T(zt());return`<text x="${f1(q[0])}" y="${f1(q[1]+k*(s+C.T(.5))+(k>0?t*.8:0))}" text-anchor="middle" font-size="${f1(t)}" font-family="${C.FONT}"${HOF()} data-nzk="${r4(z)}">${o.t||hz(z)}</text><path d="M${f1(q[0]-C.T(1.5*Math.min(zt(),2.8)))} ${f1(q[1])}H${f1(q[0]+C.T(1.5*Math.min(zt(),2.8)))}" stroke="#111" stroke-width="${C.lw(.13)}"/><path d="M${f1(q[0])} ${f1(q[1])}L${f1(q[0]-s)} ${f1(q[1]+k*s)}H${f1(q[0]+s)}Z" fill="${o.voll?'#111':'#fff'}" stroke="#111" stroke-width="${C.lw(.13)}"/>`}
// Polygon mit konvexem Bereich schneiden (Halbebenen n·p ≤ c)
function schneid(P,HB){for(const h of HB){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],x=dot(a,h.n)-h.c,y=dot(b,h.n)-h.c;if(x<=0)o.push(a);if((x<0&&y>0)||(x>0&&y<0))o.push(add(a,mul(sub(b,a),x/(x-y))))}P=o;if(P.length<3)return[]}return P}
const amRand=(a,b,HB)=>HB.some(h=>Math.abs(dot(a,h.n)-h.c)<.0012&&Math.abs(dot(b,h.n)-h.c)<.0012);
const strecke=(a,b,HB)=>{let t0=0,t1=1;const d=sub(b,a);for(const h of HB){const x=dot(a,h.n)-h.c,k=dot(d,h.n);if(Math.abs(k)<1e-9){if(x>0)return null;continue}const t=-x/k;if(k>0)t1=Math.min(t1,t);else t0=Math.max(t0,t)}return t1-t0>1e-6?[add(a,mul(d,t0)),add(a,mul(d,t1))]:null};

/* ================= 3. Grundriss ================= */
const kern=mt=>/^(mauer|beton|kalk|holz)/.test(mt);
function flaechen(L){// gleiche Schichten verschmelzen: keine Fugen an Ecken und Stössen
 const G=new Map();for(const x of L)(G.get(x.k)||G.set(x.k,[]).get(x.k)).push(x);const o=[];
 for(const g of G.values()){let R=null;if(PC)try{R=PC.union(...g.map(x=>[[...x.p.map(q=>q.map(v=>Math.round(v*5000)/5000))]]))}catch(e){R=null}
  if(R)for(const pg of R)o.push({...g[0],ringe:pg.map(q=>q.slice(0,-1))});else for(const x of g)o.push({...x,ringe:[x.p]})}return o}
// Geschnittenes zeichnen: Beton an Beton (und Dämmung an gleicher Dämmung) ist eine Fläche mit einem Umriss, keine Linie dazwischen
// (Christian 26.12.2026 «keine Linien zwischen Beton und Beton», wie im Schnitt 1:50 mod/schnitt2.js). Mauerwerk bleibt je Stück, dort liegt eine Lagerfuge.
// L = [{q Polygon im Rahmen, mt Material/Schraffur, wd Strich, eins}] in Zeichenreihenfolge; was später kommt, deckt das Frühere
const einsMat=c=>/^(beton|daemm)/.test(c.mat)&&!c.thin&&!c.tb&&!c.lw;
function geschnitten(L,HB){const rand=(r,w)=>r.map((a,i)=>{const b=r[(i+1)%r.length];return amRand(a,b,HB)?'':li([a,b],w,' stroke-linecap="square"')}).join(''),
  rg=p=>[p.map(q=>q.map(v=>Math.round(v*1000)/1000))],G=new Map();let o='';
 if(PC&&L.some(x=>x.eins))try{for(const x of L){const R=rg(x.q);for(const [k,g] of G)if(k!==x.mt||!x.eins)g.v=PC.difference(g.v,[R]);if(x.eins){const g=G.get(x.mt);if(g)g.v=PC.union(g.v,[R]);else G.set(x.mt,{v:PC.union([R]),wd:x.wd})}}}catch(e){G.clear()}
 for(const x of L)if(!(x.eins&&G.has(x.mt)))o+=po(x.q,C.fillOf(x.mt),0)+rand(x.q,x.wd);
 for(const [mt,g] of [...G].sort((a,b)=>a[1].wd-b[1].wd))for(const pg of g.v){const R=pg.map(q=>q.slice(0,-1));o+=`<path data-eins="${mt}" d="${R.map(q=>'M'+q.map(pf).join('L')+'Z').join('')}" fill="${C.fillOf(mt)}" fill-rule="evenodd" stroke="none"/>`+R.map(q=>rand(q,g.wd)).join('')}
 return o}
const huelle=P=>{const x=P.map(p=>p[0]),y=P.map(p=>p[1]);return re(Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y))};
function zGrund(X){const lv=X.r.lv,L=X.L,HB=[];let o='';X.pts=[];
 // Ausschnitt: Raum, die Wände ringsum in ganzer Stärke und UEB darüber hinaus
 for(const g of X.G){const n=rot(g.d,X.a),mx=Math.max(...X.P.map(p=>dot(L(p),n)));let t=0;for(const k of g.K)for(const f of [.1,.5,.9])t=Math.max(t,dot(sub(k.a,X.P[0]),g.d)-Math.max(...X.P.map(p=>dot(sub(p,X.P[0]),g.d)))+dicke(lv,add(k.a,mul(k.u,k.L*f)),g.d));g.n=n;g.aus=mx+t+UEB;HB.push({n,c:mx+t+UEB})}
 for(const n of [[1,0],[-1,0],[0,1],[0,-1]])if(!HB.some(h=>dot(h.n,n)>.94))HB.push({n,c:Math.max(...X.P.map(p=>dot(L(p),n)))+.4});
 // Boden, Wände, Öffnungen
 const T=[];for(const w of waende(lv))C.wallPieces(w,(i,p,mt)=>{const q=schneid(p.map(L),HB);if(q.length>2)T.push({k:mt.l[0]+'|'+(mt.l[5]||'')+'|'+(C.wandTief(w)?w.id:''),mat:mt.l[0],art:mt.l[5],p:q})});
 const F=flaechen(T);const rg=(r,x)=>'M'+r.map(pf).join('L')+'Z';
 for(const f of F)o+=`<path d="${f.ringe.map(rg).join('')}" fill="${C.fillOf(f.art&&C.HATCH[f.art]?f.art:f.mat)}" fill-rule="evenodd" stroke="none"/>`;
 if(!RK){o+=C.blattEdit.greifGrund(lv,L,HB,X.um);for(const e of X.S)X.um[e.id]=[huelle(Z.geoS(e).box.map(L))]}
 const BP=C.auswahl&&C.auswahl.artVon(C.bwd(X.r)[0])==='platten';if(BP)o+=`<path d="${rg(X.P.map(L))}" fill="${PLF}" stroke="none" data-nzbf="1"/>`+(C.tuerBelag?C.tuerBelag.von(X.r).map(t=>`<path d="${rg(t.P.map(L))}" fill="${PLF}" stroke="none" data-nzbt="1"/>`).join(''):'');/* mod:tuerbelag */
 if(H.nzBoden)o+=H.nzBoden(X);// mod:auswahl Einteilung Boden, unter den Apparaten
 for(const e of X.S)o+=apparat(X,e);// vor den Wandlinien, damit sie voll bleiben
 for(const dick of [0,1])for(const f of F)if(kern(f.mat)==!!dick)for(const r of f.ringe)r.forEach((a,i)=>{const b=r[(i+1)%r.length];if(!amRand(a,b,HB))o+=li([a,b],dick?.5:.18,' stroke-linecap="square"')});
 for(const x of C.M.open){const w=C.M.walls.find(q=>q.id===x.wall);if(!w||w.lv!==lv||w.ab||x.ab||x.art==='nische')continue;o+=oeffnung(X,x,w,HB)}
 o+=C.d20.putzGrund(lv,L,HB);
 o+=nischenGrund(X,HB);
 // Vorwand angeschrieben
 for(const w of waende(lv)){if(!w.vw)continue;const I=winfo(w),s=strecke(L(C.pt(I,0,0)),L(C.pt(I,I.L,0)),HB);if(!s||len(sub(s[1],s[0]))<m(16))continue;const fr=C.nische?C.nische.von(w).map(R=>[dot(sub(L(C.pt(I,R.t-R.w/2,0)),s[0]),nrm(sub(s[1],s[0]))),dot(sub(L(C.pt(I,R.t+R.w/2,0)),s[0]),nrm(sub(s[1],s[0])))].sort((a,b)=>a-b)):[],lg=len(sub(s[1],s[0])),fk=[.5,.3,.7,.15,.85].find(f=>!fr.some(([a,b])=>f*lg>a-m(4.5)&&f*lg<b+m(4.5)))||.5,q=add(s[0],mul(sub(s[1],s[0]),fk)),u=nrm(sub(s[1],s[0]));let a=-wink(u);if(a>89.5)a-=180;if(a<=-90.5)a+=180;const c=W(q);
  if(I.T/m(1)>3)o+=`<g transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(a)})"><rect x="${f1(-C.T(3.9))}" y="${f1(-C.T(1.2))}" width="${f1(C.T(7.8))}" height="${f1(C.T(2.4))}" fill="#fff"/><text y="${f1(C.T(.65))}" text-anchor="middle" font-size="${f1(C.T(1.8))}" font-family="${C.FONT}">Vorwand</text></g>`}
 // Massketten ringsum: Ecken, Öffnungen, Apparateachsen; aussen das Raummass roh mit Vorwand
 for(const g of X.G){const n=g.n,u=[n[1],-n[0]],O=k=>mul(n,g.aus+m(k)),tt=p=>dot(L(p),u),A=[],B=[];for(const k of g.K)A.push(tt(k.a),tt(k.b));const lo=Math.min(...A),hi=Math.max(...A),ec=A.slice();
  for(const oo of anKanten(X,g))A.push(tt(oo.p0),tt(oo.p1));
  for(const e of g.S){const b=Z.geoS(e).box.map(tt),a0=Math.min(...b),a1=Math.max(...b),c=(a0+a1)/2,ar=C.raumname.art(e);if(ar==='du'||ar==='wa'){for(const v of [a0,a1])if(v>lo-.01&&v<hi+.01&&!ec.some(q=>Math.abs(q-v)<.012))A.push(v)}
   else{A.push(c);const vs=Math.max(...Z.geoS(e).box.map(p=>dot(L(p),n))),q=t=>add(mul(u,c),mul(n,t)),tief=Math.min(...Z.geoS(e).box.map(p=>dot(L(p),n)));o+=li([q(tief-.06),q(g.aus+m(7.5))],.13,` stroke-dasharray="${f1(C.T(3))} ${f1(C.T(.8))} ${f1(C.T(.5))} ${f1(C.T(.8))}" data-nzachse="${esc(e.id)}"`)}}
  // rohe Aussenkante der Vorwand an den Enden
  B.push(lo,hi);const kA=g.K.reduce((a,b)=>tt(a.a)<tt(b.a)?(Math.min(tt(a.a),tt(a.b))<Math.min(tt(b.a),tt(b.b))?a:b):(Math.min(tt(a.a),tt(a.b))<Math.min(tt(b.a),tt(b.b))?a:b)),kB=g.K.reduce((a,b)=>Math.max(tt(a.a),tt(a.b))>Math.max(tt(b.a),tt(b.b))?a:b),uW=rot(u,-X.a);
  const vwE=[];for(const [k,s] of [[kA,-1],[kB,1]]){const e=(tt(k.a)*s>tt(k.b)*s?k.a:k.b),p=sub(e,mul(k.d,.05)),st=stapel(lv,sub(p,mul(uW,s*.01)),mul(uW,s));if(st.length&&st[0][2].vw){const v=(s<0?lo:hi)+s*(st[0][1]-.01);A.push(v);B.push(v);vwE.push(v)}}
  const a0=Math.min(...B),a1=Math.max(...B),mehr=new Set(A.map(v=>Math.round(v*200))).size>2;
  o+=kette(O(9),u,A,(i,T)=>vwE.some(v=>Math.abs(v-T[i])<.005&&T[i]>hi-.001||Math.abs(v-T[i-1])<.005&&T[i-1]<lo+.001)?'Vorwand':mehr?'':'roh');
  if(mehr)o+=kette(O(19),u,[a0,a1],()=>'roh');
  X.pts.push(...g.K.flatMap(k=>[L(k.a),L(k.b)]))}
 for(const e of X.S)X.pts.push(...Z.geoS(e).box.map(L));
 X.HB=HB;return o+zeiger(X)}
// Nischen und versenkter Spiegelschrank im Grundriss (mod/nische.js): Rücksprung in der Wand
function nischenGrund(X,HB){if(!C.nische)return'';let o='';for(const k of X.K)for(const {R,I,p0,p1} of C.nische.anKante(X.r.lv,k)){const f=C.nische.vorn(I,R.seite),q=C.nische.rein(I,R.seite),a=R.t-R.w/2,b=R.t+R.w/2,Q=(s,d)=>X.L(C.pt(I,s,f+q*d)),P=schneid([Q(a,-.004),Q(b,-.004),Q(b,R.tief),Q(a,R.tief)],HB);if(P.length<3)continue;
  o+=`<g data-nznische="${esc(R.id)}">`+po(P,'#fff',0)+li([Q(a,0),Q(a,R.tief),Q(b,R.tief),Q(b,0)],.25)+li([Q(a,0),Q(b,0)],.13,da());if(R.kast){const t=C.ausst.teile(R.e).find(t=>t.k==='spiegel'),h=t.w/2;o+=po([Q(R.t-h,-.015),Q(R.t+h,-.015),Q(R.t+h,t.d-.015),Q(R.t-h,t.d-.015)],'none',.13,da())}
  else{const u=nrm(sub(X.L(p1),X.L(p0)));let g=-wink(u);if(g>89.5)g-=180;if(g<=-90.5)g+=180;const c=W(Q(R.t,R.tief/2));o+=`<text transform="translate(${f1(c[0])},${f1(c[1])}) rotate(${f1(g)})" text-anchor="middle" dominant-baseline="central" font-size="${f1(C.T(Math.min(2.4,R.w/m(1)/3.4)))}" font-family="${C.FONT}">Nische</text>`}o+='</g>'}return o}
function oeffnung(X,x,w,HB){const I=winfo(w),n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,Q=(s,d)=>X.L(C.pt(I,s,d)),D=[Math.min(...I.d),Math.max(...I.d)];let o='';
 const l=(a,b,wd,q)=>{const s=strecke(a,b,HB);return s?li(s,wd,q):''},f=(P,fi,wd)=>{const q=schneid(P,HB);return q.length>2?po(q,fi,wd):''};
 if(!schneid([Q(lo,D[0]),Q(hi,D[0]),Q(hi,D[1]),Q(lo,D[1])],HB).length)return'';
 if(x.kind==='fenster')return C.d20.fenster(X,x,w,HB);
 o+=l(Q(lo,I.d[0]),Q(lo,I.d[n]),.25)+l(Q(hi,I.d[0]),Q(hi,I.d[n]),.25);
 if(x.art==='durchbruch')return o+l(Q(lo,I.d[0]),Q(hi,I.d[0]),.13,da())+l(Q(lo,I.d[n]),Q(hi,I.d[n]),.13,da());
 if(x.art)return o+f([Q(lo,(D[0]+D[1])/2-.02),Q(hi,(D[0]+D[1])/2-.02),Q(hi,(D[0]+D[1])/2+.02),Q(lo,(D[0]+D[1])/2+.02)],'#fff',.25);
 if(x.kind==='einbau')return o+l(Q(lo,I.d[0]),Q(hi,I.d[0]),.18)+l(Q(lo,I.d[n]),Q(hi,I.d[n]),.18);// mod:planart Briefkasten, Gitter und andere Einbauteile sind keine Tür
 return o+C.d20.tuer(X,x,w,HB,(C.tuer5&&C.tuer5.effAng?C.tuer5.effAng(x):90)*DEG)}
function imWand(X,p){for(const w of waende(X.r.lv)){const I=winfo(w),q=sub(p,I.a),s=dot(q,I.u),h=dot(q,I.n);if(s>-.02&&s<I.L+.02&&h>Math.min(...I.d)-.005&&h<Math.max(...I.d)+.005)return w}return null}
function apparat(X,e){const G=Z.geoS(e),bx=X.r&&X.r.poly&&e.s==='dusche'&&C.auswahl&&C.auswahl.artVon(C.bwd(X.r)[0])==='platten'?Math.abs(C.polyArea(G.box)):0;let o='';/* Dusche bodeneben: Bodenplatten laufen durch */for(const l of G.L){const P=l.pts.map(X.L),c=imWand(X,mitte(l.pts)),wd=l.thin||c?.13:.25;o+=l.zu?po(P,c||bx&&Math.abs(C.polyArea(P))>bx*.4?'none':l.fill?'#111':'#fff',wd,c?da():''):li(P,wd,c||l.thin===2/* verdeckt: Oberschrank, Kante unter dem Überstand */?da():'')}
 for(const t of G.T||[])if(t.s)o+=tx(X.L(t.p),esc(t.s),1.8,' text-anchor="middle" dominant-baseline="middle"');if(C.ausst)for(const l of C.ausst.plan(e))o+=po(l.pts.map(X.L),l.da?'none':'#fff',.13,l.da?da():'');if(e.s==='dusche'&&C.ausst&&!RK){const R=C.ausst.rinne(e);if(R){const q=[[R.x0,R.y0],[R.x1,R.y1]].map(Z.symXf(e)).map(X.L),s=i=>q.map(p=>p[i]).sort((a,b)=>a-b);o+=`<g data-nzaus="${esc(e.id)}:rinne">${griff(e,'rinne',...s(0),...s(1))}</g>`;}}
 if(C.ausst&&!RK)for(const {k,P} of C.ausst.griffe(e))if(k!=='rinne'){const w=AUS&&AUS.id===e.id&&AUS.k===k;o+=`<g data-nzaus="${esc(e.id)}:${k}">`+po(P.map(X.L),w?BLAU:'#fff',0,` fill-opacity="${w?.18:0}" pointer-events="all" style="cursor:move"`)+'</g>'}
 if(e.s==='dusche'&&C.ausst){const R=C.ausst.rinne(e);if(R){const gf=C.ausst.gefaelle(e),[w,d]=Z.symSize(e),B=G.box.map(X.L);if(gf>0)o+=tx(X.L(Z.symXf(e)([w/2,R.v==='punkt'?d*.85:R.y0>d/2?d*.3:d*.7])),'Gefälle '+cmT(gf)+' cm',Math.min(zt()*.8,Math.max(...B.map(p=>p[0]))-Math.min(...B.map(p=>p[0]))>.7?9:2.2),' text-anchor="middle" dominant-baseline="middle" data-nzgef="1"'+HOF())}}
 return`<g data-nzapp="${esc(e.id)}">${bx&&!RK?C.blattEdit.flaeche(e.id,G.box.map(X.L)):''/* Dusche ohne Füllung bleibt überall anklickbar */}${o}</g>`}
// Zeiger A B C D an der freiesten Stelle des Raums
function zeiger(X){const hin=[];for(const e of X.S)hin.push(Z.geoS(e).box.map(X.L));for(const x of C.M.open){const w=C.M.walls.find(q=>q.id===x.wall);if(!w||w.lv!==X.r.lv||x.kind!=='tuer'||x.art)continue;const I=winfo(w),sg=x.swing==='out'?-1:1,f=sg>0?I.d[0]:I.d[I.ly.length],q=(s,d)=>X.L(C.pt(I,s,d));hin.push([q(x.t-x.w/2,f),q(x.t+x.w/2,f),q(x.t+x.w/2,f+sg*x.w),q(x.t-x.w/2,f+sg*x.w)])}
 const P=X.P.map(X.L),ab=(p,Q)=>{let d=1e9;for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],v=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),v)/(dot(v,v)||1)));d=Math.min(d,len(sub(p,add(a,mul(v,t)))))}return d};let best=null;
 for(let x=.1;x<X.bb[2];x+=.05)for(let y=.1;y<X.bb[3];y+=.05){const p=[x,y];if(!C.inPoly(p,P))continue;let d=ab(p,P);for(const h of hin)d=Math.min(d,C.inPoly(p,h)?-ab(p,h):ab(p,h));if(!best||d>best.d+1e-6)best={p,d}}
 if(!best)return'';const R=Math.max(m(6),Math.min(m(12),best.d-.02)),k=R*.27;let o='';
 for(const g of X.G){const n=g.n,u=[n[1],-n[0]],Q=(a,b)=>add(best.p,add(mul(u,a),mul(n,b)));o+=po([Q(-k,R*.28),Q(k,R*.28),Q(k,R*.72),Q(0,R),Q(-k,R*.72)],'#fff',.13);const c=W(Q(0,R*.52));o+=`<text x="${f1(c[0])}" y="${f1(c[1])}" text-anchor="middle" dominant-baseline="central" font-size="${f1(C.T(Math.min(2.4,k/m(1)*1.2)))}" font-family="${C.FONT}">${g.k}</text>`}
 // Bodenplatten ohne Format: nichts erfinden, aber dort anschreiben, wo die Einteilung fehlt
 if(C.auswahl&&C.auswahl.artVon(C.bwd(X.r)[0])==='platten'&&!(X.r.bod&&X.r.bod.b>0)){const w=m(14),h=m(1.6);let q=null;for(let x=w;x<X.bb[2];x+=.05)for(let y=h;y<X.bb[3];y+=.05){const p=[x,y],E=[-1,-.5,0,.5,1].flatMap(i=>[-1,1].map(j=>add(p,[i*w,j*h])));if(E.some(e=>!C.inPoly(e,P)||ab(e,P)<m(1)||len(sub(e,best.p))<R+m(1)||hin.some(k=>C.inPoly(e,k)))||hin.some(k=>k.some(e=>Math.abs(e[0]-p[0])<w&&Math.abs(e[1]-p[1])<h)))continue;const d=len(sub(p,best.p));if(!q||d<q.d-1e-6)q={p,d}}
  if(q)o+=tx(q.p,'Bodenplatten: Format offen',1.8,' text-anchor="middle" dominant-baseline="central" fill="#c00" data-nzbod="1"')}
 return`<g data-nzz="1">${o}</g>`}

// Anschrift der Deckentrennung (mod/huelle.js, mod/deckenband.js) über dem Bild; x0..x1 = Bildbreite, z1 = Oberkante, dz = Bezugshöhe der Schnittdaten
function kpaText(DA,dz,x0,x1,zu,z1){let o='',n=0;for(const c of DA.cuts){const k=c.kpaL;if(!k||k.u<x0||k.u>x1||c.z1-dz<zu||c.z0-dz>z1)continue;const s=k.art==='kpa'?'Kragplattenanschluss nach Angabe Bauingenieur':k.art==='unten'?`Dämmung unter Decke ${cmT(k.d)} cm, Statik nach Angabe Bauingenieur`:k.art==='uz'?'Betonbalken nach Angabe Bauingenieur':'Decke ohne Trennung: Wärmebrücke',re_=k.u>(x0+x1)/2,z=z1+m(2+n++*4),r=k.art==='keine';
  o+=li([[k.u,(Math.max(c.z0,dz+zu)+Math.min(c.z1,dz+z1))/2-dz],[k.u,z]],.13)+tx([k.u,z],s,2.8,` text-anchor="${re_?'end':'start'}"${r?' fill="#c00"':''} data-nzkpa="1"`,re_?-1:1,0)}return o}
// Zeichenhilfen 1:20 auch für Treppen-, Decken- und Küchenplan (mod/detailplan.js)
C.z20={geschnitten,einsMat,kpaText,UEB,zt,teilen:(...a)=>teilen(...a),sauber,kanten,gruppen,rot,wink,stapel,li,po,re,da,tx,HOF,m,kette,kote,hz,schneid,amRand,strecke,kern,flaechen,oeffnung,oeffAnsicht,apparat,schnittdaten,anordnen,b3Gross:(...a)=>b3Gross(...a),sig:S=>sig(S),pf};
/* ================= 4. Ansicht ================= */
// Öffnungen an den Wänden einer Blickrichtung: p0/p1 = Leibungen auf der Wandfläche
function anKanten(X,g){const o=[];for(const x of C.M.open){const w=C.M.walls.find(q=>q.id===x.wall);if(!w||w.lv!==X.r.lv||w.ab||x.ab||x.art==='nische')continue;const I=winfo(w);
  for(const k of g.K){if(Math.abs(cr(I.u,k.u))>.03)continue;const q=sub(C.pt(I,x.t,0),k.a),s=dot(q,k.u),h=dot(q,k.d),h0=h-I.T/2;if(h<0||h0>.04||h0<-I.T||s<.02||s>k.L-.02)continue;
   const a=Math.max(0,s-x.w/2),b=Math.min(k.L,s+x.w/2);o.push({x,w,I,k,p0:add(k.a,mul(k.u,a)),p1:add(k.a,mul(k.u,b)),auf:dot(I.n,k.d)<0?'in':'out'});break}}return o}
function schnittdaten(a,b){const M=C.M;C.secGet();const alt=[C.viewMode,M.secs,M.secA];try{C.viewMode='schnitt';M.secs=[...(M.secs||[]),{id:'_nz',a,b}];M.secA='_nz';return C.elevData()}finally{[C.viewMode,M.secs,M.secA]=alt}}
function blick(X,g){const d=g.d,r=[d[1],-d[0]],hk=g.K.reduce((a,b)=>a.L>b.L?a:b),D=p=>dot(p,d),dm=X.P.map(D),far=D(hk.a),nah=Math.min(...dm);
 let s=far-Math.min((far-nah)*.5,1.2);const iv=[];for(let i=0;i<X.P.length;i++){const a=X.P[i],b=X.P[(i+1)%X.P.length],x=D(a)-s,y=D(b)-s;if((x<=0&&y>0)||(x>0&&y<=0))iv.push(dot(add(a,mul(sub(b,a),x/(x-y))),r))}
 const ua=Math.min(...iv),ub=Math.max(...iv);return{d,r,s,ua,ub,D,u:p=>dot(p,r)-ua,B:ub-ua,far}}
// Strecken einer Raumkante, an denen ein Sockel steht: unterbrochen von Türen und von Platten bis auf den Boden
function sockelFrei(X,k,sh){let F=[[0,k.L]];const weg=(a,b)=>{F=F.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[[p,a],[b,q]].filter(([x,y])=>y-x>.01))};for(const x of anKanten(X,{K:[k]}))if((x.x.sill||0)<sh)weg(dot(sub(x.p0,k.a),k.u)-C.d20.UE,dot(sub(x.p1,k.a),k.u)+C.d20.UE);
  for(const t of platten(X)){if(t.z0>.01||dot(t.d,k.d)<.99||Math.abs(dot(sub(t.a,k.a),k.d))>.02)continue;const p=[t.x0,t.x1].map(v=>dot(sub(add(t.a,mul(t.r,v)),k.a),k.u));weg(Math.min(...p)-.002,Math.max(...p)+.002)}return F}
// dieselben Stücke als Plattenstreifen für den 3D-Ausschnitt
function sockelPlatten(X){const sh=C.d20.sockel(X.r);return sh>0&&PS(X)?X.K.flatMap(k=>sockelFrei(X,k,sh).map(([p,q])=>({a:k.b,r:mul(k.u,-1),d:k.d,x0:k.L-q,x1:k.L-p,z0:0,z1:sh,Z:[],V:[],sok:1}))):[]}
// verputzte Wände im 3D-Ausschnitt weiss statt in der Farbe des Mauerwerks; hinter den Platten, damit der Rest der Wand stimmt
function putzFlaechen(X){if(!/putz|abrieb|gestrichen/i.test(C.bwd(X.r)[1])&&!(X.r.pl&&X.r.pl.length))return[];return X.K.filter(k=>k.L>.02&&!stapel(X.r.lv,sub(mul(add(k.a,k.b),.5),mul(k.d,.01)),k.d).slice(0,1).some(q=>C.wandTief(q[2]))).map(k=>({a:k.b,r:mul(k.u,-1),d:k.d,x0:0,x1:k.L,z0:0,z1:X.H,Z:[],V:[],putz:1}))}
function zAnsicht(X,g){const lv=X.r.lv,z0=X.lv.z,V=blick(X,g),{u,D,B}=V,O=[];let o='';X.pts=[];
 const px=uu=>add(mul(V.r,V.ua+uu),mul(V.d,V.s)),DA=schnittdaten(px(0),px(B));
 // lichte Höhe roh: Unterkante der Decke, die wirklich über dem Raum liegt (dickeres Deckenfeld, tiefere Decke unter der Terrasse)
 const uk=DA.cuts.filter(c=>!c.poly&&c.mat==='beton'&&c.u0<B*.5&&c.u1>B*.5&&c.z0-z0>1.5&&c.z0-z0<X.lv.h+.5).map(c=>c.z0-z0),Hh=X.H=uk.length?Math.min(...uk):X.H;
 const tl=dicke(lv,px(.01),mul(V.r,-1)),tr=dicke(lv,px(B-.01),V.r),U0=-tl-UEB,U1=B+tr+UEB,
  // Decke und Bodenplatte ebenso ganz: Beton in Raummitte, oben und unten UEB darüber hinaus
  st=(z,s)=>{let t=z;for(const c of DA.cuts){if(c.mat!=='beton'||c.u0>B*.5||c.u1<B*.5)continue;let L=[c.z0,c.z1];if(c.poly){L=[];c.poly.forEach((a,i)=>{const b=c.poly[(i+1)%c.poly.length];if((a[0]<=B*.5)!==(b[0]<=B*.5))L.push(a[1]+(b[1]-a[1])*(B*.5-a[0])/(b[0]-a[0]))});if(L.length<2)continue;L.sort((a,b)=>a-b)}
   const [a,b]=s>0?[L[0]-z0,L[1]-z0]:[z0-L[1],z0-L[0]];if(a<=s*z+.03&&b>s*t)t=s*Math.min(b,s*z+.6)}return t},Z1=st(Hh,1)+UEB,Z0=st(-FA,-1)-UEB;
 // unter der Türe läuft der Bodenaufbau durch (die Schnittdaten hören an der Wand auf)
 {const N=DA.cuts.filter(c=>!c.poly),da=(x,y)=>N.some(c=>c.u0<x&&c.u1>x&&c.z0<y&&c.z1>y);for(const c of N)if(c.z1-c.z0<.1&&c.u1-c.u0>.1){const y=(c.z0+c.z1)/2;if(Math.abs(c.u1-B)<.004&&!da(B+tr/2,y))c.u1=B+tr;if(Math.abs(c.u0)<.004&&!da(-tl/2,y))c.u0=-tl}}
 const kl=(a,b)=>[Math.max(0,Math.min(a,b)),Math.min(B,Math.max(a,b))];
 // Wandflächen, von hinten nach vorn
 const flaeche=(a,b,z1,off)=>{const x=D(a)-V.s,y=D(b)-V.s;if(x<=0&&y<=0)return;if(x<0)a=add(a,mul(sub(b,a),x/(x-y)));if(y<0)b=add(b,mul(sub(a,b),y/(y-x)));const [u0,u1]=kl(u(a),u(b));if(u1-u0>.002)O.push({t:(D(a)+D(b))/2+off,s:()=>po(re(u0,u1,0,z1),'#fff',.25)});return[u0,u1]};
 const ecken=[];
 for(const k of X.K){if(dot(k.d,V.d)<.02)continue;const mi=stapel(lv,mul(add(k.a,k.b),.5),k.d),w=mi.length&&mi[0][2],tief=w&&C.wandTief(w)?w.h:0;if(tief)flaeche(k.a,k.b,Hh,mi[0][1]+.001);const q=flaeche(k.a,k.b,tief||Hh,0);if(q)ecken.push(...q)}
 for(const w of waende(lv)){if(!C.wandTief(w))continue;const I=winfo(w),P=[[0,I.d[0]],[I.L,I.d[0]],[I.L,I.d[I.d.length-1]],[0,I.d[I.d.length-1]]].map(q=>C.pt(I,...q));if(!C.inPoly(mitte(P),X.r.poly))continue;const mt=Math.min(...P.map(D));if(mt<V.s-.01)continue;const [a,b]=kl(Math.min(...P.map(u)),Math.max(...P.map(u)));if(b-a>.01)O.push({t:mt,s:()=>po(re(a,b,0,w.h),'#fff',.25)})}
 // Plattenflächen, nur wenn sie im Raum eingetragen sind (Wandabwicklung), mit dem eingetragenen Format
 X.plF=[];for(const t of platten(X)){const sr=dot(t.d,V.d);if(sr<.05||Math.max(D(add(t.a,mul(t.r,t.x0))),D(add(t.a,mul(t.r,t.x1))))<V.s+.01||sr>=.5&&D(t.a)<V.s)continue;const f=x=>u(add(t.a,mul(t.r,x))),[a,b]=kl(f(t.x0),f(t.x1));if(b-a<.01)continue;if(sr>=.5)/* schräge Seitenwand: verkürzt zeichnen, nicht vermassen */X.plF.push({i:t.i,a,b,z0:t.z0,z1:t.z1,f0:f(0),f1:f(1),na:f(t.x1)<f(t.x0)?t.n1:t.n0,nb:f(t.x1)<f(t.x0)?t.n0:t.n1});
  // eigene Platte (Mosaik, Sujet) liegt über der Grundfläche: hinten nach vorn in der Reihenfolge der Liste
  O.push({t:D(add(t.a,mul(t.r,(t.x0+t.x1)/2)))-.0004-t.i*1e-6,s:()=>{const flucht=sr<.7,LW=.1;let q=po(re(a,b,t.z0,t.z1),t.f?'#f8f8f8':flucht?'#f6f6f6':PLF,0)+(t.f?rahmen(a,b,t.z0,t.z1,.18):'');if(!t.f){const um=f(t.x1)<f(t.x0),l=um?t.n1:t.n0,r=um?t.n0:t.n1,z=t.z1<Hh-.01?.18:0;if(z)q+=li([[a,t.z1],[b,t.z1]],z);if(t.z0>.01)q+=li([[a,t.z0],[b,t.z0]],.18);q+=(l||a<.003?'':fug([[a,t.z0],[a,t.z1]]))+(r||b>B-.003?'':fug([[b,t.z0],[b,t.z1]]))}if(t.img)q+=sujet(t.img,a,b,t.z0,t.z1);else{for(const [x,za,zb] of t.V){const v=f(x);if(v>a-1e-6&&v<b+1e-6)q+=fug([[v,za],[v,zb]],LW)}for(const z of t.Z)q+=fug([[a,z],[b,z]],LW)}
   if(t.f&&t.nm)q+=tx([(a+b)/2,t.z1],esc(t.nm),1.8,' text-anchor="middle"'+HOF(),0,2.6);return`<g data-nzpl="${t.i}">${q}</g>`}})}
 // Sockelleiste auf der Wand, unterbrochen von Türen und von Platten bis auf den Boden
 const sh=C.d20.sockel(X.r),frei=k=>sockelFrei(X,k,sh);
 X.sok=[];if(sh>0)for(const k of X.K){if(dot(k.d,V.d)<.02)continue;for(const [p,q] of frei(k)){const A=add(k.a,mul(k.u,p)),E=add(k.a,mul(k.u,q));if(Math.max(D(A),D(E))<V.s)continue;const [a,b]=kl(u(A),u(E));if(b-a<.004)continue;if(dot(k.d,V.d)>.9)X.sok.push([a,b]);O.push({t:(D(A)+D(E))/2-.0003,s:()=>po(re(a,b,0,sh),'#dcdcdc',.18,' data-sockel="a"')})}}
 // Türen und Fenster
 const OE=anKanten(X,g).concat(X.G.filter(q=>q!==g&&dot(q.d,V.d)>.2).flatMap(q=>anKanten(X,q).map(x=>({...x,neben:1}))));
 for(const x of OE){const d0=(D(x.p0)+D(x.p1))/2;if(d0<V.s)continue;const [a,b]=kl(u(x.p0),u(x.p1));O.push({t:d0-.001,s:()=>{if(!RK)X.um[x.x.id]=[re(a,b,x.x.sill||0,(x.x.sill||0)+x.x.h)];return oeffAnsicht(x,a,b)+(RK?'':C.blattEdit.flaeche(x.x.id,re(a,b,x.x.sill||0,(x.x.sill||0)+x.x.h)))}});if(!x.neben)X.pts.push(...re(a,b,x.x.sill||0,(x.x.sill||0)+x.x.h))}
 // Nischen von vorn; an den Seitenwänden verdeckt gestrichelt (mod/nische.js)
 const NI=[];if(C.nische)for(const k of X.K)for(const n of C.nische.anKante(lv,k)){const {R}=n,z0=R.sill,z1=z0+R.h,qu=dot(k.d,V.d),d0=(D(n.p0)+D(n.p1))/2;if(d0<V.s)continue;
  if(qu>.2){const [a,b]=kl(u(n.p0),u(n.p1));if(b-a<.01)continue;if(R.kast)continue;const vorn=g.K.includes(k);NI.push({R,a,b,z0,z1,vorn});O.push({t:d0-.0012,s:()=>{if(!RK)X.um[R.id]=[re(a,b,z0,z1)];const h=zt()*1.15/1000*SC;return`<g data-nznische="${esc(R.id)}">`+po(re(a,b,z0,z1),'#dedede',.25)+li([[a+.008,z0],[a+.008,z1-.008],[b,z1-.008]],.13)+(vorn?tx([(a+b)/2,(z0+z1)/2+h*.15],'Nische',Math.min(zt(),(b-a)/m(1)/3.2),' text-anchor="middle"')+tx([(a+b)/2,(z0+z1)/2-h*1.05],'T '+cmT(R.tief),Math.min(zt()*.85,(b-a)/m(1)/3.2),' text-anchor="middle"'):'')+'</g>'+(RK?'':C.blattEdit.flaeche(R.id,re(a,b,z0,z1)))}});if(vorn)X.pts.push(...re(a,b,z0,z1))}
  else if(Math.abs(qu)<.2){const uw=u(n.p0),s=Math.sign(dot(k.d,V.r));if(uw>.02&&uw<B-.02)continue;/* am Vorsprung im Bild nicht */NI.push({R,seite:1,a:Math.min(uw,uw+s*R.tief),b:Math.max(uw,uw+s*R.tief),z0,z1,P:Math.min(D(n.p0),D(n.p1))<V.s})}}
 // Apparate: an dieser Wand von vorn, sonst seitlich, wenn sie zwischen Schnitt und Wand stehen
 const app=[],NOT=[];for(const e of X.S){const S=Z.SYM[e.s],an=g.S.includes(e),mt=mitte(Z.geoS(e).box);if(!an&&D(mt)<V.s)continue;if(!S.b3)continue;const [w,dd]=Z.symSize(e),XF=Z.symXf(e),FO=C.ausst&&C.ausst.formen(e);let q;try{q=S.b3(w,dd,e)||[]}catch(x){continue}
  // Ausstattung und erkennbare Formen (mod/nassaus.js): von vorn x, von der Seite y als Bildachse
  const T=[],form=F=>{const uv=x=>u(XF(an?[x,(F.y0+F.y1)/2]:[w/2,x])),A=an?[F.x0,F.x1]:[F.y0,F.y1],uu=A.map(uv),a=Math.max(0,Math.min(...uu)),c=Math.min(B,Math.max(...uu));if(c-a<.004)return;
   const ti=Math.min(...[[F.x0,F.y0],[F.x1,F.y0],[F.x1,F.y1],[F.x0,F.y1]].map(q=>D(XF(q))));
   T.push({a,b:c,z0:F.z0,z1:F.z1,t:ti,k:F.k,ko:F.kote||[],ku:F.ku||[],s:()=>`<g${F.k?` data-nzaus="${esc(e.id)}:${F.k}"`:''}>${(an?F.v:F.s).map(l=>{const P=l.P.map(([x,z])=>[Math.max(0,Math.min(B,uv(x))),z]);return l.zu?po(P,'#fff',l.w):li(P,l.w)}).join('')+(F.k?griff(e,F.k,a,c,F.z0,F.z1):'')}</g>`})};
  if(FO&&FO.K){q=[];FO.K.forEach(form)}
  for(const b of q){const E=b[0]==='e',x0=E?b[1]-b[3]:b[1],x1=E?b[1]+b[3]:b[3],y0=E?b[2]-b[4]:b[2],y1=E?b[2]+b[4]:b[4],P=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(XF);if(imWand(X,mitte(P)))continue;if(b[6]-b[5]<.012)continue;/* Duschfläche bodeneben */
    const uu=P.map(u),a=Math.max(0,Math.min(...uu)),c=Math.min(B,Math.max(...uu));if(c-a<.002)continue;T.push({a,b:c,z0:b[5],z1:b[6],t:Math.min(...P.map(D)),glas:S.b3.toString().length&&b[7]===GLAS,wcF:C.raumname.art(e)==='wc'&&b[5]>.2&&b[5]<.4})}
  if(FO)FO.T.forEach(form);if(!T.length)continue;const hoch=T.find(t=>t.k&&t.z1>Hh+.005);if(hoch)NOT.push([(hoch.a+hoch.b)/2,C.ausst.name(e,hoch.k)+' '+hz(r4(hoch.z1))+' höher als die Decke']);const KP=T.some(t=>!t.k)?T.filter(t=>!t.k):T;app.push({e,an,wl:u(XF([w/2,0]))<u(XF([w/2,dd])),T,a:Math.min(...KP.map(t=>t.a)),b:Math.max(...KP.map(t=>t.b)),z1:Math.max(...T.map(t=>t.z1))});
  for(const t of T)O.push({t:an?t.t-.002:Math.max(t.t,V.s),s:()=>`<g data-nzapp="${esc(e.id)}">${t.s?t.s():koerper(t)}</g>`})}
 // Handtuch- und Duschtuchhalter hängen an ihrer eigenen Wand
 if(C.ausst)for(const e of X.S)for(const F of C.ausst.halterFormen(e)){const q=dot(F.n,V.d),an=q<-.8,mt=F.X([0,.02]);if(q>.5||D(mt)<V.s)continue;const uv=x=>u(F.X(an?[x,F.y1]:[0,x])),U=(an?[F.x0,F.x1]:[F.y0,F.y1]).map(uv),a=Math.max(0,Math.min(...U)),b=Math.min(B,Math.max(...U));if(b-a<.004)continue;
  app.push({e,an,ha:1,wl:uv(F.y0)<uv(F.y1),a,b,z1:F.z1,T:[{a,b,z0:F.z0,z1:F.z1,k:F.k,ko:F.kote,ku:[]}]});O.push({t:Math.min(D(F.X([F.x0,F.y1])),D(F.X([F.x1,F.y1]))),s:()=>`<g data-nzaus="${esc(e.id)}:${F.k}">${(an?F.v:F.s).map(l=>(P=>l.zu?po(P,'#fff',l.w):li(P,l.w))(l.P.map(([x,z])=>[uv(x),z]))).join('')+griff(e,F.k,a,b,F.z0,F.z1)}</g>`})}
 if(!RK)for(const a of app)(X.um[a.e.id]=X.um[a.e.id]||[]).push(...a.T.filter(t=>!t.k).map(t=>re(t.a,t.b,t.z0,t.z1)));
 O.sort((a,b)=>b.t-a.t);o+=O.map(x=>x.s()).join('');
 // Geschnittenes
 const cz=[];
 for(const c of DA.cuts){if(c.poly){cz.push({P:c.poly.map(q=>[q[0],q[1]-z0]),c});continue}cz.push({P:re(c.u0,c.u1,c.z0-z0,c.z1-z0),c})}
 const HB=[{n:[1,0],c:U1},{n:[-1,0],c:-U0},{n:[0,1],c:Z1},{n:[0,-1],c:-Z0}];
 const GS=[];for(const {P,c} of cz){const q=schneid(P,HB);if(q.length<3)continue;const br=q.map(z=>z[0]);if(Math.max(...br)-Math.min(...br)<.015&&(Math.min(...br)<U0+.002||Math.max(...br)>U1-.002))continue;/* angeschnittener Rest am Rand */const mt=c.art&&C.HATCH[c.art]?c.art:c.mat,wd=c.thin?.13:kern(c.mat)?.5:.18;GS.push({q,mt,wd,eins:einsMat(c)})}o+=geschnitten(GS,HB);
 {const seite=s=>{const p=px(s?B-.01:.01),k=X.K.find(k=>Math.abs(dot(k.d,mul(V.r,s?1:-1)))>.7&&dot(k.d,mul(V.r,s?1:-1))>0&&Math.abs(dot(sub(p,k.a),k.d))<.05&&dot(sub(p,k.a),k.u)>-.01&&dot(sub(p,k.a),k.u)<k.L+.01);if(!k||!(sh>0))return false;const t=dot(sub(p,k.a),k.u);return frei(k).some(([a,b])=>t>a&&t<b)};seite.h=sh;o+=C.d20.putzSchnitt(DA,lv,z0,px,B,V.r,Hh,HB,seite)}
 // Duschfläche fällt bis zur Rinne: verdeckte Linie unter OK Boden, Rinne mit Kote (mod/nassaus.js gefaelle)
 if(C.ausst)for(const e of X.S){if(e.s!=='dusche')continue;const R=C.ausst.rinne(e),gf=C.ausst.gefaelle(e),bx=Z.geoS(e).box;if(!R||!(gf>0)||D(mitte(bx))<V.s)continue;
  const [w,d]=Z.symSize(e),XF=Z.symXf(e),P=(x,y,h)=>[Math.max(0,Math.min(B,u(XF([x,y])))),h],mx=(R.x0+R.x1)/2,my=(R.y0+R.y1)/2,q=R.x1-R.x0<R.y1-R.y0,L=R.v==='punkt'?[[0,0],[w,0],[w,d],[0,d]].map(p=>[P(...p,0),P(mx,my,-gf)]):q?[0,d].flatMap(y=>[0,w].map(x=>[P(x,y,0),P(mx,y,-gf)])).concat([[P(mx,0,-gf),P(mx,d,-gf)]]):[0,w].flatMap(x=>[0,d].map(y=>[P(x,y,0),P(x,my,-gf)])).concat([[P(0,my,-gf),P(w,my,-gf)]]);
  const da1=new Set();for(const l of L){const k=l.map(p=>p.map(v=>v.toFixed(3)).join()).sort().join('|');if(da1.has(k)||len(sub(l[0],l[1]))<.02)continue;da1.add(k);o+=li(l,.18,da()+' data-nzgef="s"')}
  o+=kote(Math.max(m(5),Math.min(B-m(5),P(mx,my,0)[0])),-gf)}
 for(const q of NI)if(q.seite&&!q.P)o+=po(re(q.a,q.b,q.z0,q.z1),'none',.18,da()+` data-nznis="${esc(q.R.id)}"`);
 if(X.sok.length){const [a,b]=X.sok.reduce((p,q)=>q[1]-q[0]>p[1]-p[0]?q:p);if(b-a>m(10))o+=tx([(a+b)/2,sh],(PS(X)?'Plattensockel ':'Sockel ')+cmT(sh),zt()*.9,' text-anchor="middle" data-sockel="t"'+HOF(),0,-.8)}
 if(!RK){// geschnittene Wände, Decke und Boden zum Anwählen
  const g=(id,P)=>{const q=schneid(P,HB);if(q.length>2){(X.um[id]=X.um[id]||[]).push(q);o+=C.blattEdit.flaeche(id,q)}},li0=C.M.levels.findIndex(l=>l.id===lv);g('SDK:'+lv,re(U0,U1,Hh,Z1));g(li0>0?'SDK:'+C.M.levels[li0-1].id:'SDK:BP',re(U0,U1,Z0,0));
  for(const [p,s] of [[px(.01),-1],[px(B-.01),1]])for(const [a,b,w] of stapel(lv,p,mul(V.r,s)))g(w.id,s<0?re(-b,-a,0,Hh):re(B+a,B+b,0,Hh))}
 o+=li([[0,0],[B,0]],.35)+li([[0,Hh],[B,Hh]],.35)+kpaText(DA,z0,U0,U1,Hh-.05,Z1);
 // Höhen links: roh/fertig; zweite Kette mit den Öffnungen
 const hh=[...new Set(OE.filter(x=>!x.neben).flatMap(x=>[x.x.sill||0,(x.x.sill||0)+x.x.h]).map(r4))].filter(z=>z>.01&&z<Hh-.005),k1=U0-m(7),up=[0,1],k2=hh.length?U0-m(16):k1,kk=(hh.length?k2:k1)-m(11);
 o+=kette([k1,0],up,hh.length?[0,...hh,Hh]:[-FA,0,Hh]);if(hh.length)o+=kette([k2,0],up,[-FA,0,Hh]);
 o+=kote(kk,-FA,{voll:1,unter:1})+kote(kk,0)+kote(kk,Hh,{voll:1});
 // Apparate: Oberkanten als Kote am Apparat, rechts als Kette
 for(const q of X.plF){if(q.z1<Hh-.02)o+=kote(Math.max(m(3.5),Math.min(B-m(3.5),q.b-m(4))),q.z1);if(q.z0>.02)o+=kote(Math.max(m(3.5),Math.min(B-m(3.5),q.b-m(4))),q.z0,{unter:1})}// Höhe der Platten, wenn nicht raumhoch
 const vorn=app.filter(a=>a.an),TT=app.flatMap(a=>a.T),hs=[...new Set(TT.flatMap(t=>t.ko?[...t.ko,...t.ku]:[t.z1]).concat(NI.filter(q=>q.vorn).flatMap(q=>[q.z0,q.z1])).map(r4))].filter(z=>z>.05&&z<Hh-.02);
 for(const q of NI)if(q.vorn){const x=Math.max(m(3.5),Math.min(B-m(3.5),(q.a+q.b)/2));o+=kote(x,q.z1)+kote(x,q.z0,{unter:1})}
 for(const a of app){const da=new Set();for(const t of a.T){if(t.ko){if(!a.an&&t.k)continue;const wc=C.raumname.art(a.e)==='wc',br=t.b-t.a;// neben dem WC, beim Waschtisch und Schrank im linken Viertel, bei Armaturen daneben
   const uk=!a.an&&!t.k?(a.wl?t.b+m(4):t.a-m(4)):wc&&!t.k?(t.a>m(8)&&!a.T.some(q=>q.k==='buerste'&&q.a<t.a)?t.a-m(4):t.b+m(4)):br>m(16)?t.a+m(4.5):t.b+m(4),x=Math.max(m(3.5),Math.min(B-m(3.5),uk));for(const z of t.ko)o+=kote(x,z);for(const z of t.ku)o+=kote(x,z,{unter:1});continue}const k=Math.round(t.z1*100);if(t.z1>.05&&t.z1<Hh-.02&&!da.has(k)){da.add(k);const r=B>m(8)?m(3.5):0;o+=kote(Math.max(r,Math.min(B-r,(t.a+t.b)/2)),t.z1)}}}
 if(hs.length)o+=kette([U1+m(8),0],up,[0,...hs,Hh]);
 for(const [x,t] of NOT)o+=tx([Math.max(m(20),Math.min(B-m(20),x)),Hh-m(4)],esc(t),2,' text-anchor="middle" fill="#d00000" data-nzwarn="1"'+HOF());// passt nicht: sichtbar sagen statt verschieben
 // Breiten unten
 const BR=[0,B,...ecken.filter(v=>v>.003&&v<B-.003)];for(const q of X.plF){if(!q.na)BR.push(q.a);if(!q.nb)BR.push(q.b)}for(const x of OE)if(!x.neben)BR.push(...kl(u(x.p0),u(x.p1)));for(const q of NI)if(q.vorn)BR.push(q.a,q.b);for(const a of vorn){if(a.ha)BR.push(a.a,a.b);else if(C.raumname.art(a.e)==='du'){const U=Z.geoS(a.e).box.map(u);BR.push(...[Math.min(...U),Math.max(...U)].map(v=>v<.012?0:v>B-.012?B:v))}else BR.push(a.a,a.b)}
 // Breite anschreiben, wo das Wort Platz hat (617 WG3-037)
 const name1=(p,q)=>{const g=(a,b)=>Math.abs(a-p)<.006&&Math.abs(b-q)<.006;let n='';for(const a of vorn)if(!a.ha&&g(a.a,a.b))n=({wc:'WC',lv:'Waschtisch',wa:'Badewanne'})[C.raumname.art(a.e)]||'';if(!n&&NI.some(i=>i.vorn&&g(i.a,i.b)))n='Nische';return n&&n.length*zt()*.9*.52<(q-p)/m(1)?n:''};
 const mehr=new Set(BR.map(v=>Math.round(v*200))).size>2;o+=kette([0,Z0-m(7)],[1,0],BR,(i,T)=>mehr?name1(T[i-1],T[i]):'roh');if(mehr)o+=kette([0,Z0-m(17)],[1,0],[0,B],()=>'roh');
 X.pts.push([0,0],[B,0],[0,Hh],[B,Hh],...app.flatMap(a=>re(a.a,a.b,Math.min(...a.T.map(t=>t.z0)),a.z1)));X.app=app;if(!RK)for(const f of H.nzAnsicht||[])o+=f({X,V,Hh,re,po,li,W})||'';return o}
const GLAS=(()=>{try{const b=Z.SYM.dusche.b3(.9,.9);return b[b.length-1][7]}catch(e){return null}})();
function koerper(t){const {a,b,z0,z1}=t;if(t.glas){let o=po(re(a,b,z0,z1),'#d6e8f5',.18,' fill-opacity=".45"');if(b-a>.3)for(const k of [0,1,2]){const x=a+(b-a)*.35+k*.05,z=z0+(z1-z0)*.8;o+=li([[x,z],[x+.12,z+.12]],.13)}return o}
 if(t.wcF&&b-a<.45){const P=[[a,z1],[b,z1],[b,z1-.03]];for(let i=0;i<=6;i++){const w=i/6*Math.PI/2;P.push([b-.07+.07*Math.cos(w),z0+(z1-z0)*.35*(1-Math.sin(w))])}for(let i=0;i<=6;i++){const w=i/6*Math.PI/2;P.push([a+.07-.07*Math.sin(w),z0+(z1-z0)*.35*(1-Math.cos(w))])}P.push([a,z1-.03]);return po(P,'#fff',.25)}
 return po(re(a,b,z0,z1),'#fff',.25)}
function oeffAnsicht(x,a,b){const q=x.x,z0=q.sill||0,z1=z0+q.h;let o=po(re(a,b,z0,z1),'#fff',.35);
 if(q.kind==='fenster'){const F=C.fensterplan&&C.fensterplan.fenster().find(d=>d.o===q||d.o.id===q.id);if(!F||Math.abs(b-a-q.w)>.01)return o;const P=(s,z)=>[b-s,z0+z];// Felder von aussen gesehen, hier von innen: gespiegelt
  for(const f of C.fensterplan.felder(F)){const R=(k,fi)=>po([P(f.a+k,f.z0+k),P(f.b-k,f.z0+k),P(f.b-k,f.z1-k),P(f.a+k,f.z1-k)],fi,.13);if(f.fb)o+=R(0,'#fff');o+=R(f.fb,'#e3eef7');for(const l of f.L)o+=li(l.p.map(p=>P(...p)),.13,l.da?da():'')}return o}
 if(q.art)return o+(q.art==='durchbruch'?'':tx([(a+b)/2,z1-.2],'Schiebetüre',1.8,' text-anchor="middle"'));
 // Bandseite: Türe öffnet zum Raum oder davon weg, Spitze der gestrichelten Linien zur Griffseite
 const p=C.pt(x.I,q.hinge==='r'?q.t+q.w/2:q.t-q.w/2,0),links=len(sub(p,x.p1))<len(sub(p,x.p0)),h=links?a:b,gr=links?b:a;// k.b liegt von innen gesehen links
 o=C.d20.tuerAnsicht(x,a,b);
 return o+li([[h,z0],[gr,(z0+z1)/2],[h,z1]],.13,da()+` data-nzband="${links?'l':'r'}"`)}
// Eingetragene Plattenflächen (mod/mengen.js r.pl, Wandnummern wie die Wandabwicklung)
// Bild auf der Plattenfläche: füllt sie ganz, ohne Verzerrung, Rand weggeschnitten
let SJ=0;function sujet(img,a,b,z0,z1){const p=W([a,z1]),q=W([b,z0]),w=q[0]-p[0],h=q[1]-p[1],k=Math.max(w/img.w,h/img.h),iw=img.w*k,ih=img.h*k,id='nzsj'+(++SJ);return`<clipPath id="${id}"><rect x="${f1(p[0])}" y="${f1(p[1])}" width="${f1(w)}" height="${f1(h)}"/></clipPath><g clip-path="url(#${id})"><image href="${esc(img.u)}" x="${f1(p[0]+(w-iw)/2)}" y="${f1(p[1]+(h-ih)/2)}" width="${f1(iw)}" height="${f1(ih)}" preserveAspectRatio="none"/></g>`+po(re(a,b,z0,z1),'none',.25)}
function platten(X){const r=X.r;if(!r.pl||!r.pl.length)return[];let P=r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,ord=[0];for(let i=n-1;i>0;i--)ord.push(i);const o=[];
 for(const q of r.pl){const i=ord[q.w];if(i===undefined)continue;const A=P[i],Bp=P[(i+1)%n],ri=nrm(sub(A,Bp)),L=len(sub(A,Bp)),x0=Math.max(0,q.x0),x1=Math.min(L,q.x1),z0=Math.max(0,q.z0),z1=q.rh?X.H:Math.min(X.H,q.z1);if(x1-x0<.01||z1-z0<.01)continue;const f=q.f||r.plf?C.plattenForm(r,q):null;
  const J=f&&f.fb>.02&&f.fh>.02?C.plattenFugen({x0,x1,z0,z1},f,q):{Z:[],V:[]};
  o.push({xs:f&&f.sx==='a'&&f.xa!==undefined&&!q.f?f.xa+(q.ox||0):null,B:f?f.fb+(f.fu||0):0,a:Bp,r:ri,d:[-ri[1],ri[0]],x0,x1,z0,z1,...J,i:r.pl.indexOf(q),f:!!q.f,img:q.img,nm:q.f&&C.auswahl?C.auswahl.kurz(q):''})}
 // Teilstücke in einer Flucht mit durchlaufendem Raster: die Stossstelle ist keine Fuge (n0/n1 = kein Rand bei x0/x1), ausser das Raster trifft genau dort eine
 for(const s of o)for(const t of o){if(s===t||s.xs===null||t.xs===null||dot(s.d,t.d)<.999||Math.abs(s.B-t.B)>1e-6)continue;const p=add(s.a,mul(s.r,s.x1)),q=add(t.a,mul(t.r,t.x0));if(len(sub(p,q))>.004)continue;const mo=v=>{const m=((v%s.B)+s.B)%s.B;return Math.min(m,s.B-m)};if(mo(s.x1-s.xs-(t.x0-t.xs))>.003)continue;s.n1=t.n0=1;if(mo(s.x1-s.xs)<.0015)t.V.push([t.x0,t.z0,t.z1])}return o}
// Wand der Ansicht v: gehört die Plattenfläche q dazu; Nummer und Länge der längsten Kante (mod/auswahl.js)
function kantenNr(X,v){const g=X.G.find(q=>q.k===v);if(!g)return[];let P=X.r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length,o=[];for(let j=0;j<n;j++){const i=j?n-j:0,e=sub(P[i],P[(i+1)%n]),L=len(e),u=nrm(e);if(L>.01&&dot([-u[1],u[0]],g.d)>.9)o.push({w:j,L})}return o}
const wandIn=(X,v,q)=>kantenNr(X,v).some(k=>k.w===q.w),wandNr=(X,v)=>kantenNr(X,v).sort((a,b)=>b.L-a.L)[0]||null;
// Wände der Ansicht mit ihrer Lage im Bild: x längs der Wand = (u-f0)/(f1-f0) (Flächen zeichnen, mod/auswahl.js)
function wandLage(X,v){const g=X.G.find(q=>q.k===v);if(!g)return[];const V=blick(X,g);let P=X.r.poly.slice();if(C.polyArea(P)<0)P.reverse();const n=P.length;return kantenNr(X,v).map(({w,L})=>{const i=w?n-w:0,A=P[i],B=P[(i+1)%n],ri=nrm(sub(A,B));return{w,L,f0:V.u(B),f1:V.u(add(B,ri)),t:V.D(B)}}).filter(k=>k.t>=V.s)}

/* ================= 5. Ergänzungen von Hand ================= */
// Bezugspunkt des Apparats in der Ansicht: [u,z,links,rechts]
function ankPkt(X,v,e){const b=Z.geoS(e).box;if(v==='G'){const P=b.map(X.L),c=mitte(P);return[c[0],c[1],Math.min(...P.map(p=>p[0])),Math.max(...P.map(p=>p[0]))]}const g=X.G.find(q=>q.k===v);if(!g||!g.S.includes(e))return null;const V=blick(X,g),U=b.map(V.u);return[(Math.min(...U)+Math.max(...U))/2,0,Math.min(...U),Math.max(...U)]}
// Ausstattung in der offenen Ansicht: Fläche zum Greifen, Auswahl blau (im Planblatt und PDF nichts davon)
let AUS=null;// gewähltes Teil {id,k}, k leer = der Apparat selbst
function griff(e,k,a,b,z0,z1){if(RK)return'';const w=AUS&&AUS.id===e.id&&AUS.k===k,r=6/C.pv.s,x=Math.max(0,r-(b-a)/2),z=Math.max(0,r-(z1-z0)/2);return po(re(a-x,b+x,z0-z,z1+z),w?BLAU:'#fff',0,` fill-opacity="${w?.18:0}" pointer-events="all" style="cursor:move"`)}
const ausTeil=()=>{const e=AUS&&C.findAny(AUS.id);return e?{e,t:(e.ausst||[]).find(t=>t.k===AUS.k)}:null};
function ausZiehen(d,frei){const {e,t}=ausTeil(),{E,v}=akt(),X=geo(E),g=X.G.find(q=>q.k===v);if(!t||!g)return;const V=blick(X,g),r5=x=>frei?r4(x):Math.round(x*200)/200;C.ausst.ziehen(e,t,DR.t0,V.r,d[0],r5(d[1]),r5,X.H)}

/* ================= 6. Ansichten anmelden ================= */
const teile=k=>{const i=String(k||'').lastIndexOf('.');return[k.slice(0,i),k.slice(i+1)]};
const TIT=v=>v==='G'?'Grundriss':'Ansicht '+v;
function zeichne(key){const [id,v]=teile(key),E=eintrag(id),X=E&&geo(E),Wd=C.svg.clientWidth,Hd=C.svg.clientHeight;
 const leer=t=>`<text x="${Wd/2}" y="${Hd/2}" text-anchor="middle" font-size="${f1(C.T(3.5))}" font-family="${C.FONT}" fill="#c00">${t}</text>`;
 if(!X)return leer('Raum nicht mehr im Modell');const g=X.G.find(q=>q.k===v);if(v!=='G'&&!g)return leer('Diese Wand gibt es nicht mehr');X.um={};return v==='G'?zGrund(X):zAnsicht(X,g)}
function box(key){const [id,v]=teile(key),E=eintrag(id),X=E&&geo(E);if(!X)return[0,0,1,1];const g=X.G.find(q=>q.k===v);return v==='G'||!g?X.bb:[0,-FA,blick(X,g).B,X.H]}
let RK=null;
H.view.push(vm=>{if(vm!=='nz')return false;C.svg.innerHTML=RK?`<rect width="${C.svg.clientWidth}" height="${C.svg.clientHeight}" fill="#fff"/><defs>${C.patDefs()}</defs>`+zeichne(RK)+C.blattEdit.erg('nz',RK):'';return true});
const titelLang=k=>{const [id,v]=teile(k),E=eintrag(id),X=E&&geo(E);return(X?X.r.name+' '+lvN(X.r.lv):'Nasszelle')+' · '+TIT(v)+' · 1:'+SC};
H.vpx.push({k:'nz',sc:SC,list:()=>(C.M.nz||[]).flatMap(E=>{const X=geo(E);return X?['G',...X.G.map(g=>g.k)].map(v=>['nz:'+E.id+'.'+v,X.r.name+' '+lvN(X.r.lv)+': '+TIT(v)]):[]}),title:a=>TIT(teile(a)[1]),
 setup(a){RK=a;C.viewMode='nz';const b=box(a);C.pv.cx=(b[0]+b[2])/2;C.pv.cy=(b[1]+b[3])/2;}});
{const VX=C.VX,o0=VX.vpOut;VX.vpOut=()=>{RK=null;if(o0)o0()}}
H.views=H.views||{};H.views.nz={sc:SC,title:a=>TIT(teile(a)[1]),hdr:()=>CUR()?titelLang(CUR()):'Nasszelle',open:a=>oeffnen(a),prep(){},render(){}};
const setView=v=>(C.setView||window.__cad.setView)(v),oeffnen=k=>C.blattEdit.oeffne('nz',k);

/* ================= 7. Bearbeiten auf dem Blatt (mod/blattedit.js) ================= */
C.blatt3d.an('nz',{ort(id){const X=geo(eintrag(id));return X?{lv:X.r.lv,r:X.r,poly:X.P,z0:X.lv.z,z1:X.lv.z+X.H,flaechen:platten(X).concat(sockelPlatten(X),putzFlaechen(X))}:null},oeffnen:id=>oeffnen(id+'.G'),list:()=>(C.M.nz||[]).flatMap(E=>{const X=geo(E);return X?[[E.id,X.r.name+' '+lvN(X.r.lv)]]:[]})});
const CUR=()=>C.blattEdit.cur('nz'),akt=()=>{const [id,v]=teile(CUR()||'.');return{E:eintrag(id),v}};
const blattVon=id=>C.sheets().find(S=>S.nz===id);
let DR=null;// Ausstattung, die gerade gezogen wird
C.blattEdit.an('nz',{sc:SC,box,zeichne,mitte(a){const b=box(a);return[(b[0]+b[2])/2,(b[1]+b[3])/2]},titel:titelLang,blatt:a=>blattVon(teile(a)[0]),
 akt(a){const [id,v]=teile(a),E=eintrag(id);return{E,v,X:E&&geo(E)}},ankPkt,nah:(v,q,c)=>v!=='G'||len(sub(q,c))<1,kote:a=>!a.endsWith('.G'),
 ansichten(a){const [id]=teile(a),X=geo(eintrag(id));return X?['G',...X.G.map(g=>g.k)].map(k=>[id+'.'+k,k==='G'?'Grundriss':k]):[]},
 ort(a){const [id,v]=teile(a),E=eintrag(id),X=E&&geo(E);if(!X)return null;if(v==='G')return{grund:true,pkt:X.L,um:d=>rot(d,X.a),zurueck:d=>rot(d,-X.a)};const g=X.G.find(q=>q.k===v);if(!g)return null;const V=blick(X,g);return{grund:false,pkt:p=>[V.u(p),0],um:d=>[dot(d,V.r),0],zurueck:d=>mul(V.r,d[0])}},
 umriss(a,id){const X=geo(eintrag(teile(a)[0]));return X&&X.um&&X.um[id]},
 wandRicht(a,e){const X=geo(eintrag(teile(a)[0])),g=X&&X.G.find(g=>g.S.includes(e));return g?rot([g.d[1],-g.d[0]],X.a):null},
 sig(S,f){const g=sig(S)===S.nzs;f();if(g)S.nzs=sig(S)},los(){AUS=null;DR=null},gewaehlt:()=>!!AUS,
 runter(e,p,g){const au=g&&g.dataset.nzaus;if(!au||!C.ausst){if(AUS){AUS=null;if(!g)C.blattEdit.neu()}return false}
  const [id,k]=au.split(':'),s=C.findAny(id);if(!s)return false;C.blattEdit.los();AUS={id,k};const T=ausTeil();DR=k==='rinne'?{p,ri:s,q0:s.ri&&{...s.ri}}:T&&T.t?{p,t0:{...T.t},grund:akt().v==='G'}:null;C.blattEdit.neu();return true},
 bewegt(e,p){if(!DR)return false;const d=sub(p,DR.p);if(!DR.bew&&len(d)*C.pv.s<=3)return true;DR.bew=true;if(DR.ri)C.ausst.rinneZiehen(DR.ri,DR.q0,rot(d,-geo(akt().E).a),x=>e.altKey?r4(x):Math.round(x*200)/200);else if(DR.grund){const T=ausTeil();C.ausst.planZiehen(T.e,T.t,DR.t0,rot(d,-geo(akt().E).a),x=>e.altKey?r4(x):Math.round(x*200)/200)}else ausZiehen(d,e.altKey);C.renderPlan();return true},
 hoch(){if(!DR)return false;const b=DR.bew;DR=null;if(b){C.commit();C.blattEdit.neu()}return true},
 taste(e,k,weg){if(!weg||!AUS||!AUS.k)return false;if(e.preventDefault)e.preventDefault();if(AUS.k==='rinne'){C.ausst.rinneSetzen(C.findAny(AUS.id),'v','ohne');AUS=null;C.commit();C.blattEdit.neu();C.say('Duschrinne weggelassen. Ctrl+Z holt sie zurück.');return true}
  const T=ausTeil();if(T&&T.t){T.e.ausst=T.e.ausst.filter(t=>t!==T.t);const n=C.ausst.name(T.e,AUS.k);AUS=null;C.commit();C.blattEdit.neu();C.say(n+' weggelassen. Ctrl+Z holt es zurück.')}return true},
 props(a){const X=geo(eintrag(teile(a)[0]));return(C.sel||AUS?'':C.row('Sockelleiste cm',`<input class="n" data-nzsok="${esc(X.r.id)}" value="${cmT(C.d20.sockel(X.r))}" title="0 = keine. Bürostandard 4 cm; nie dort, wo Platten bis auf den Boden gehen">`))+(C.ausst&&C.ausst.offen(X.r).length?`<div class="btns" style="margin-top:10px"><button class="ib go" data-auerg="${esc(X.r.id)}">Ausstattung ergänzen</button></div><p class="sub">Armaturen, Spiegelschrank, Unterbau, Betätigungsplatte, Papier- und Tuchhalter mit Büromassen für den ganzen Raum.</p>`:'')+(AUS&&C.findAny(AUS.id)?C.ausst.block(C.findAny(AUS.id),AUS.k):'')}});

/* ================= 8. Angaben: Platten und Apparate ================= */
const OFFEN='offen';
const DAZU={wc:[['druck','WC Betätigungsplatte'],['sitz','WC Sitz'],['papier','Papierhalter'],['buerste','WC-Bürste']],lv:[['arm','Armatur Waschtisch'],['unter','Unterbau'],['spiegel','Spiegelschrank'],['hand','Handtuchhalter']],du:[['arm','Duschsystem / Armatur'],['rinne','Duschrinne'],['wand','Duschtrennwand'],['stange','Duschtuchhalter']],wa:[['arm','Armatur Wanne'],['stange','Duschtuchhalter']]};
const cmT=v=>String(Math.round(v*1000)/10);
// Verputzte Wand über Plattenboden: Sockel aus einem Plattenstreifen (Christian 25.12.2026)
const PS=X=>!!C.auswahl&&C.auswahl.artVon(C.bwd(X.r)[0])==='platten';
function angaben(E){const X=geo(E),T=E.txt||{},A=[],PL=[];if(!X)return{A,PL};const z=(L,k,n,auto)=>L.push({k,n,v:T[k]||auto||'',auto:auto||''}),bw=C.bwd(X.r),f=X.r.pl&&X.r.pl.some(q=>!q.f)&&X.r.plf,aw=C.auswahl;
 z(PL,'boden','Boden',bw[0]);z(PL,'bodenf',(a=>a&&a!=='platten'?C.auswahl.ARTN[a]+' Format, Produkt':'Bodenplatten Format, Produkt')(aw&&aw.artVon(bw[0])),aw?aw.text(X.r,'b'):'');z(PL,'wand','Wände',bw[1]);z(PL,'wandf','Wandplatten Format, Produkt',aw&&f&&aw.text(X.r,'w')||(f?cmT(f.fb)+' × '+cmT(f.fh)+' cm':''));z(PL,'wandh','Plattenhöhe',X.r.pl&&X.r.pl.some(q=>!q.f)?(L=>L.length===1&&L[0][0]?'raumhoch':L.map(q=>q[1]+(q[0]?' (raumhoch)':'')).join(' / ')+' m')([...new Map(X.r.pl.filter(q=>!q.f).map(q=>{const z=q.rh?X.H:Math.min(q.z1,X.H);return[C.fm(z),[q.rh||z>=X.H-.005,C.fm(z)]]})).values()]):'');if(aw&&aw.weitere(X.r))z(PL,'wandx','Weitere Wandplatten',aw.weitere(X.r));{const L=X.K.length&&X.G.length?C.d20.sockel(X.r):0,voll=X.r.pl&&X.r.pl.length&&X.K.every(k=>platten(X).some(t=>t.z0<.01&&dot(t.d,k.d)>.99&&Math.abs(dot(sub(t.a,k.a),k.d))<.02));z(PL,'sockel',PS(X)?'Plattensockel':'Sockelleiste',voll?'keine, Platten bis auf den Boden':L?cmT(L)+' cm hoch'+(PS(X)?', wie Bodenplatten':', Material offen'):'keine')}z(PL,'fuge','Fugen',aw?aw.fuge(X.r):'');z(PL,'decke','Decke',bw[2]);
 const nr={};for(const e of X.S){const a=C.raumname.art(e);if(!a||!DAZU[a])continue;const S=Z.SYM[e.s],[w,d]=Z.symSize(e),n=X.S.filter(q=>C.raumname.art(q)===a).length;nr[a]=(nr[a]||0)+1;const s=n>1?' '+nr[a]:'';const pr=/^ap_/.test(e.s)&&C.sanitas?C.sanitas.prod(e.s.slice(3)):null,bei=(e.app||[]).map(i=>C.sanitas&&C.sanitas.prod(i)).filter(Boolean),be=q=>C.sanitas.label(q)+(q.artnr?', '+q.artnr:'');
  z(A,e.id,({wc:'WC',lv:'Waschtisch',du:'Dusche',wa:'Badewanne'})[a]+s+(pr?'':', '+cmT(w)+' × '+cmT(d)+' cm'),pr?be(pr):'');
  const RI=a==='du'&&C.ausst&&e.s==='dusche'?C.ausst.rinne(e):1;for(const [k,t] of DAZU[a]){if(k==='rinne'&&!RI)continue;const q=bei.find(q=>k==='arm'?/armatur|showerpipe/.test(q.typ):k==='spiegel'?q.typ==='spiegel':k==='unter'?q.typ==='moebel':k==='wand'?q.typ==='trennwand':false);const au=C.ausst&&C.ausst.teile(e).find(y=>y.k===k),mt=au&&au.hk?'':au&&(k==='hand'||k==='stange')?', '+cmT(au.w)+' cm breit':au&&k!=='arm'?', '+cmT(au.w)+' × '+cmT(au.h)+(k==='unter'||k==='spiegel'?' × '+cmT(au.d):'')+' cm'+(k==='spiegel'&&au.ein&&C.nische&&C.nische.ein(e,au)?', in Vorwand versenkt':''):k==='rinne'&&RI!==1?(RI.v==='punkt'?', Punktablauf':', '+cmT(r4(Math.max(RI.x1-RI.x0,RI.y1-RI.y0)))+' cm lang'):'';z(A,e.id+'_'+k,(au&&au.hk?C.ausst.name(e,k):t)+s+mt,q?be(q):'');if(k==='spiegel'&&au&&au.ein&&C.nische&&C.nische.ein(e,au)){const K=C.nische.kastR(e,au);z(A,e.id+'_rahmen','Einbaurahmen zu Spiegelschrank'+s+(K?', '+cmT(K.w)+' × '+cmT(K.h)+' × '+cmT(K.tief)+' cm':''),'')}}
  if(C.nische)C.nische.beiApparat(e).forEach((o,i)=>z(A,o.id,'Nische'+s+', '+cmT(o.w)+' × '+cmT(o.h)+' × '+cmT(+o.tief||.15)+' cm',X.r.pl&&X.r.pl.length?'Platten wie Wand':''))}
 return{A,PL}}
C.TXX=C.TXX||{};C.TXX.nz={get:(id,f)=>{const E=eintrag(id);return E?((E.txt||{})[f]||(angaben(E).A.concat(angaben(E).PL).find(q=>q.k===f)||{}).auto||''):null},
 set:(id,f,t)=>{const E=eintrag(id);if(!E)return;const q=angaben(E).A.concat(angaben(E).PL).find(x=>x.k===f);E.txt=E.txt||{};if(!t||t===OFFEN||(q&&t===q.auto))delete E.txt[f];else E.txt[f]=t;C.commit();C.renderPlan()}};
const TB=170,ZH=4.6;
const tabH=E=>{const {A,PL}=angaben(E);return(A.length+PL.length)*ZH+29};
function tabelle(E,x,y){const {A,PL}=angaben(E),X=geo(E);if(!X)return'';const t=(a,b,s,h,q='')=>`<text x="${a}" y="${f1(b)}" font-size="${h}" font-family="${C.FONT}" ${q}>${esc(s)}</text>`;let yy=y+4,o='';
 const blk=(n,L)=>{o+=t(x,yy,n,3.5,'font-weight="700"');yy+=5;for(const q of L){const v=q.v||OFFEN;o+=t(x,yy,q.n,2.8)+t(x+76,yy,v.length>56?v.slice(0,55)+'…':v,2.8,(q.v?'':'fill="#d00000" ')+`data-tx="nz:${E.id}:${q.k}"`);yy+=ZH}yy+=3.5};
 blk('Apparateliste '+X.r.name,A);blk('Beläge',PL);
 o+=t(x,yy,'Höhen ab OK fertig Boden, 0 = '+C.kote(X.lv.z).replace(/^\+0\.00$/,'±0.00')+'. Raummasse roh.',2.8)+t(x,yy+4.6,'Apparate mit den Massen aus dem Grundriss, rot = noch offen.',2.8);return`<g data-nztab="${esc(E.id)}">${o}</g>`}
H.paper.push(S=>{const E=S.nz&&eintrag(S.nz);return E&&S.nzt?tabelle(E,S.nzt[0],S.nzt[1]):''});
H.sheetProps=H.sheetProps||[];H.sheetProps.push(S=>{const E=S.nz&&eintrag(S.nz);if(!E)return'';const {A,PL}=angaben(E),n=A.concat(PL).filter(q=>!q.v).length;
 const X=geo(E);return(X?`${C.ausst&&C.ausst.offen(X.r).length?`<div class="btns" style="margin-top:10px"><button class="ib go" data-auerg="${esc(X.r.id)}">Ausstattung ergänzen</button></div><p class="sub">Armaturen, Spiegelschrank, Unterbau, Betätigungsplatte, Papier- und Tuchhalter mit Büromassen für den ganzen Raum.</p>`:''}`:'')+`<p class="sub" style="margin-top:10px"><b>Nasszelle: Angaben</b>${n?' · '+n+' offen':' · vollständig'}</p>`+A.concat(PL).map(q=>C.row(esc(q.n),`<input data-nzf="${esc(q.k)}" value="${esc(q.v)}" placeholder="offen">`)).join('')});
document.querySelector('#props').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.nzsok,r=k&&C.M.rooms.find(q=>q.id===k);if(!r)return;const v=parseFloat(e.target.value.replace(',','.'));if(!(v>=0&&v<=30)){C.say('Sockelleiste: 0 bis 30 cm.');return}if(Math.abs(v/100-C.d20.SOK)<1e-6)delete r.sok;else r.sok=r4(v/100);C.commit();C.renderPlan()});
document.querySelector('#props').addEventListener('change',e=>{const f=e.target.dataset&&e.target.dataset.nzf,S=f&&C.shCur();if(S&&S.nz)C.TXX.nz.set(S.nz,f,e.target.value.trim())});

/* ================= 9. Blatt ================= */
const FM=['A3','A2','A1','A0'];
// Gemeinsame Aufteilung aller Detailpläne (Christian 26.12.2026: «Layout (bei allen anderen Plänen ebenfalls) blattoptimiert erstellen. Grundriss kann auch
// unter Schnitt und Ansicht stehen, damit nicht so viel weiss auf dem Blatt ist»). Viele feste Reihenfolgen werden dicht gepackt (kein Zufall: gleiches
// Modell, gleiches Blatt), die Tabelle steht am liebsten über dem Plankopf, der Grundriss am liebsten oben links, sonst wo er Platz spart.
const PLATZ=fmt=>{const [Wb,Hb]=C.shDim({fmt});return{Wb,Hb,X0:26,Y0:13,XR:Wb-14,YU:Hb-26,PK:[Wb-200,Hb-86]}},LUFT=7;
const stoss=(a,b,g=LUFT)=>a.x<b.x+b.w+g&&b.x<a.x+a.w+g&&a.y<b.y+b.h+g&&b.y<a.y+a.h+g;
const innen=(o,P)=>o.x>=P.X0-.01&&o.y>=P.Y0-.01&&o.x+o.w<=P.XR+.01&&o.y+o.h<=P.YU+.01&&(o.x+o.w<=P.PK[0]||o.y+o.h<=P.PK[1]);
function reihen(V){let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,O=[V,V.length>1?[...V.slice(1),V[0]]:V,...[o=>o.w*o.h,o=>o.h,o=>o.w].map(f=>V.slice().sort((a,b)=>f(b)-f(a)))],n=V.length<3?5:V.length<8?160:60;
 while(O.length<n){const L=V.slice();for(let i=L.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[L[i],L[j]]=[L[j],L[i]]}O.push(L)}return O}
// Alle dichten Lagen auf einem Format: [Liste, Abzug für unübliche Lage]
function lagen(fmt,V,th){const P=PLATZ(fmt),o=[],da=new Set(),T0={k:'T',x:P.Wb-194,y:P.PK[1]-th-2,w:TB+6,h:th};
 for(const L of reihen(V))for(const art of [0,1])for(const ecke of [1,0]){if(ecke&&!innen(T0,P))continue;const A=ecke?[T0]:[];let ok=true;
  for(const v of ecke?L:[...L,{k:'T',w:TB+6,h:th}]){let b=null;const xs=[P.X0,...A.map(q=>q.x+q.w+LUFT)],ys=[P.Y0,...A.map(q=>q.y+q.h+LUFT)];if(v.k==='T'){xs.push(P.PK[0]-v.w-6);ys.push(P.YU-th)}
   for(const x of xs)for(const y of ys){const q={...v,x,y},w=art?x+v.w+y*.01:y+v.h+x*.01;if((!b||w<b.w)&&innen(q,P)&&!A.some(r=>stoss(q,r)))b={q,w}}if(!b){ok=false;break}A.push(b.q)}
  if(!ok)continue;const id=A.map(q=>q.k+Math.round(q.x)+','+Math.round(q.y)).sort().join();if(da.has(id))continue;da.add(id);
  // Ansichten in der gewohnten Folge: lesen von links nach rechts, von oben nach unten
  const pl=V.map(v=>A.find(q=>q.k===v.k));let ab=ecke?0:14;if(pl[0]&&(pl[0].x>P.X0+1||pl[0].y>P.Y0+1))ab+=8;for(let i=1;i+1<pl.length;i++){const a=pl[i],b=pl[i+1];if(b.y+b.h<a.y||b.x+b.w<a.x&&b.y<a.y+a.h)ab+=4}
  A.sort((a,b)=>(a.k==='T'?-1:V.findIndex(v=>v.k===a.k))-(b.k==='T'?-1:V.findIndex(v=>v.k===b.k)));o.push([A,ab])}
 return o}
// ohne 3D-Ausschnitt: die gewohnteste Lage, bei Gleichstand die kompaktere
function anordnen(E,fmt,V,tH){let b=null;for(const [A,ab] of lagen(fmt,V,tH||tabH(E))){const R=A.filter(o=>o.k!=='T'),p=ab+(Math.max(...R.map(o=>o.x+o.w))+Math.max(...R.map(o=>o.y+o.h)))*.02;if(!b||p<b.p)b={A,p}}return b&&b.A}
const sig=S=>S.vps.map(v=>[v.v,v.sc,v.x,v.y].join()).join('|')+'#'+S.fmt;
// 3D-Ausschnitt (mod/blatt3d.js): kommt einmal von selbst aufs Blatt; vom Blatt genommen bleibt er weg (E.b3)
const b3V=E=>C.blatt3d.neu('nz',E.id),b3Da=(S,E)=>S.vps.find(v=>v.v===b3V(E));
// Das 3D ist für den Kunden: es füllt den grössten freien Teil des Blatts, solange seine Grösse nicht von Hand gewählt ist (E.b3w = zuletzt gesetzte Grösse)
function b3Gross(E,A,fmt,key=b3V(E)){const a=A.find(o=>o.k===key);const {X0,Y0,XR,YU,PK}=PLATZ(fmt),G=LUFT,R=A.filter(o=>o!==a),V=115/150,
 passt=(x,y,w)=>{const h=w*V+15;return x+w<=XR&&y+h<=YU&&(x+w<=PK[0]||y+h<=PK[1])&&!R.some(o=>x<o.x+o.w+G&&o.x<x+w+G&&y<o.y+o.h+G&&o.y<y+h+G)};
 let b=null;for(const x of [X0,...R.map(o=>o.x+o.w+G)])for(const y of [Y0,...R.map(o=>o.y+o.h+G)])for(let w=400;w>150&&(!b||w>b.w);w-=10)if(passt(x,y,w)){b={x,y,w};break}
 if(b)Object.assign(a,b,{h:Math.round(b.w*V)+15});a.b3={w:a.w,h:a.h-15};return a.w}
// Lage mit möglichst grossem 3D auf einem Format. a3: Vorgabe des 3D ({k,w,h,fest}), fest = Grösse von Hand. Liste wie anordnen() oder null
function verteilen(E,fmt,V,a3,tH){const P=PLATZ(fmt);let best=null;for(const [A0,ab] of lagen(fmt,a3.fest?[...V,a3]:V,tH||tabH(E))){let A=A0,w=a3.w;if(!a3.fest){const q={...a3,x:undefined};A=[...A0,q];b3Gross(E,A,fmt,a3.k);if(q.x===undefined)continue;w=q.w}if(!best||w-ab>best.p+1e-6)best={A,p:w-ab,w}}
 if(!best)return null;const A=best.A,q=A.find(o=>o.k===a3.k),R=A.filter(o=>o!==q),frei=(dx,dy)=>{const o={...q,x:q.x+dx,y:q.y+dy};return innen(o,P)&&!R.some(r=>stoss(o,r))};
 for(const [dx,dy] of [[1,0],[0,1]]){let s=0;while(s<200&&frei(dx*(s+2),dy*(s+2)))s+=2;q.x+=dx*s/2;q.y+=dy*s/2}// 3D in der Mitte seines freien Platzes
 return{A,w:best.w,voll:A.reduce((s,o)=>s+o.w*o.h,0)/((P.XR-P.X0)*(P.YU-P.Y0)-186*60)}}
// kleinstes Format, auf dem das 3D 20 cm breit wird. Mit 16 bis 20 cm bleibt es beim kleineren Blatt, wenn das nächste halb leer wäre
function teilen(E,V,b3,tH){let klein=null;for(const f of FM){const r=verteilen(E,f,V,b3,tH);if(!r)continue;if(b3.fest||r.w>=200)return klein&&r.voll<.6?klein:{A:r.A,f};if(!klein)klein={A:r.A,f}}return klein}
// nurLage (mod/blattpass.js): Aufteilung nachführen, ohne ein 3D neu dazuzunehmen
function setzen(S,E,nurLage){const X=geo(E),V=['G',...X.G.map(g=>g.k)].map(k=>{const v='nz:'+E.id+'.'+k,r=C.renderVP({id:'_nz'+E.id+k,v,sc:SC});return{k:v,w:r.w,h:r.h+15}});if(!E.b3&&!nurLage||b3Da(S,E)){const da=b3Da(S,E),[w,h]=C.blatt3d.mass(da&&da.b3&&da.b3.w+'x'+da.b3.h===E.b3w?null:da);V.push({k:b3V(E),w,h:h+15});E.b3=1}const da=b3Da(S,E),b3=V.find(v=>v.k===b3V(E));let A=null,f;
 if(b3){const fest=!!(da&&da.b3&&da.b3.w+'x'+da.b3.h!==E.b3w),R=V.filter(v=>v!==b3);const t=teilen(E,R,{...b3,fest});if(t){A=t.A;f=t.f}if(A&&!fest){const a=A.find(o=>o.k===b3.k);E.b3w=a.w+'x'+(a.h-15)}}
 if(!A)for(f of FM){A=anordnen(E,f,V);if(A)break}
 S.fmt=f;S.hoch=false;if(!A){let x=26;A=[{k:'T',x:C.shDim({fmt:f})[0]-194,y:20}];for(const v of V){A.push({...v,x,y:16});x+=v.w+7}S.nzeng=1}else delete S.nzeng;
 const alt=new Map(S.vps.map(v=>[v.v,v]));S.vps=[];A.forEach((a,i)=>{if(a.k==='T'){S.nzt=[Math.round(a.x),Math.round(a.y)];return}const o=alt.get(a.k);S.vps.push(Object.assign(o||{id:'V'+Date.now().toString(36)+'n'+E.id+i,v:a.k,sc:SC},a.b3?{b3:{...(o&&o.b3||{}),...a.b3}}:{},{x:Math.round(a.x+a.w/2),y:Math.round(a.y+(a.h-15)/2)}))});S.nzs=sig(S)}
function eintragFuer(r){const L=C.M.nz=C.M.nz||[];let E=L.find(e=>{const q=raumVon(e);return q===r});if(!E){let n=1;while(L.some(e=>e.id==='N'+n))n++;E={id:'N'+n,r:r.id,lv:r.lv,p:C.centroid(r.poly).map(r4)};L.push(E)}
 // Bürostandard Platten raumhoch, 30/60 quer, auch auf Blättern von früher (Christian 25.12.2026). E.pls: einmal gesetzt, danach gelöschte Flächen bleiben weg
 if(!E.pls&&C.auswahl&&C.auswahl.artVon(C.bwd(r)[1])==='platten'){if(!(r.pl&&r.pl.length))C.auswahl.standard(r);E.pls=1}
 if(!E.bos&&C.auswahl&&C.auswahl.artVon(C.bwd(r)[0])==='platten'){C.auswahl.bodenStandard(r);E.bos=1}
 merken(E);return E}
function blattFuer(r){if(C.vorwandstd)C.vorwandstd.wcVor(r);if(C.ausst)C.ausst.ergaenzen([r],1);GC.clear();const E=eintragFuer(r),neu=!blattVon(E.id);let S=blattVon(E.id);if(neu){S=C.newSheet('A2');S.nz=E.id;S.name='Nasszelle '+r.name+' '+lvN(r.lv);S.inhalt=S.name;S.planart='Detailplan';S.pk3i=1;Object.assign(S.pk,{unterschr:false,polygon:false,legende:false,aend:true,phasen:false,balken:false,bueroadr:true});setzen(S,E)}
 else if(sig(S)===S.nzs)setzen(S,E);// nichts von Hand verschoben: Format und Lage nachführen
 else{const X=geo(E);for(const g of X.G){const v='nz:'+E.id+'.'+g.k;if(!S.vps.some(q=>q.v===v)){const vp={id:'V'+Date.now().toString(36)+'x'+g.k,v,sc:SC,x:0,y:0},p=C.vpFree(S,C.renderVP(vp));vp.x=Math.round(p[0]);vp.y=Math.round(p[1]);S.vps.push(vp)}}if(!E.b3){const vp={id:'V'+Date.now().toString(36)+'x3',v:b3V(E),sc:SC,x:0,y:0},p=C.vpFree(S,C.renderVP(vp));vp.x=Math.round(p[0]);vp.y=Math.round(p[1]);S.vps.push(vp);E.b3=1}}
 return{S,neu,E}}
function plan(nur){C.joints();const R=nur?[nur]:raeume();if(!R.length)return'Kein Raum mit WC, Dusche oder Badewanne gefunden. Zuerst die Apparate in den Grundriss setzen.';
 const L=R.map(blattFuer),n=L.filter(x=>x.neu).length;C.M.curSheet=L[0].S.id;C.LSEL=null;C.commit();if(C.LPV)C.LPV.fit=false;setView('layout');C.renderProps();C.pbUI&&C.pbUI();
 const of=L.reduce((s,x)=>{const q=angaben(x.E);return s+q.A.concat(q.PL).filter(z=>!z.v).length},0);
 return(n?n+(n===1?' Nasszellenplan':' Nasszellenpläne')+' 1:20 gezeichnet':L.length+(L.length===1?' Nasszellenplan':' Nasszellenpläne')+' nachgeführt, deine Ergänzungen bleiben')+' (Pläne '+L.map(x=>x.S.nr).join(', ')+'). '+(of?of+' Angaben sind noch offen (rot): Doppelklick trägt sie ein. ':'')+'Teile direkt auf dem Blatt anklicken und ziehen, das Modell zieht mit.'}
C.nasszelle={setzen,plan:r=>C.say(plan(r)),raeume,geo,eintrag,angaben,oeffnen,blick,akt,wandIn,wandNr,wandLage,zeichnet:()=>C.blattEdit.zeichnet(),los(){AUS=null;C.blattEdit.los()}};
H.ctx=H.ctx||[];H.ctx.push((el,id)=>el&&id&&C.kindOf(id)==='room'&&C.viewMode==='plan'&&istNass(el)?[{t:'Nasszellenplan 1:20',f:()=>C.say(plan(el))}]:null);
H.commands.unshift(s=>/^(nasszellen?(pl[aä]ne?)?|bad ?pl[aä]ne?)( (erstellen|zeichnen|machen))?$/.test(s)?plan():null);
// Links unter «Pläne» (Christian 24.12.2026: ist ein Plan 1:20, keine Liste); einziger Ort, dazu Rechtsklick auf den Raum
H.pbClick.push(k=>{if(k!=='nz')return false;C.say(plan());return true});
function eintragLinks(){const a=document.querySelector('#pbtree>[data-g="pl"]>ul>[data-pb="p+:"]');if(!a||a.parentNode.querySelector('[data-pb="nz:"]'))return;
 a.insertAdjacentHTML('afterend','<li data-pb="nz:" title="Nasszellenpläne 1:20: je Bad, Dusche und WC ein Blatt mit Grundriss, Wandansichten, Massen und Apparateliste. Nochmals klicken führt sie nach, deine Ergänzungen bleiben.">+ Nasszellen 1:20</li>')}
{const los=()=>{const t=document.getElementById('pbtree');if(!t)return false;new MutationObserver(eintragLinks).observe(t,{childList:true});eintragLinks();return true};if(!los())H.start.push(los)}
