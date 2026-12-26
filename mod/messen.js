// mod:messen – Messen in Schnitt, Fassade und Situation, ohne die Ansicht zu wechseln
// Christian 26.12.2026: «Wollte im Schnitt etwas messen, wenn ich auf messen gehe, springt es auf den UG Plan.»
//  · Zwei Punkte klicken: Länge, waagrecht, Höhe, Neigung. Nur Anzeige. Zahl tippen = Länge (mod/eingabe.js). Mittlere Maustaste verschiebt.
//  · Fang aus der Geometrie der Ansicht, nicht vom Bildschirm: Ecke, sonst waagrecht/senkrecht zum ersten Punkt bis zur nächsten Kante,
//    sonst Kante. Alt = frei. Was hinter einer Fläche liegt, fängt nicht.
//  · Die Anzeige liegt als eigene Gruppe über der Zeichnung: Beim Bewegen der Maus wird der Schnitt nicht neu gezeichnet.
//  · HOOKS.toolAnsicht (Kern, setTool): Werkzeug in Schnitt/Fassade gewählt. true = bleibt, 'sel' = von einem eigenen Modus übernommen,
//    nichts = nur im Grundriss möglich, der Kern wechselt und sagt es.
const C=window.CAD,H=C.HOOKS,B=C.bedienung2;
const FARBE='#7c3aed',FANG=11;// Bildpunkte
const elev=()=>C.viewMode==='schnitt'||C.viewMode==='ansicht',sit=()=>C.viewMode==='sit';
const an=()=>C.tool==='messen'&&(elev()||sit())&&!C.PRINTING;
const blick=()=>C.viewMode==='schnitt'?'s:'+C.secGet().id:C.viewMode==='ansicht'?'a:'+C.M.ans:C.viewMode;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

(H.toolAnsicht=H.toolAnsicht||[]).push(t=>t==='messen'||null);

/* ---------- Kanten der Ansicht ---------- */
let GEO=null;// {D,K:[{a,b,d}],V:[{d,P}]}
const umriss=i=>i.pts||i.poly||(i.u0!==undefined&&i.z0!==undefined?[[i.u0,i.z0],[i.u1,i.z0],[i.u1,i.z1],[i.u0,i.z1]]:null);
H.elevDraw.push(D=>{if(D&&D.items&&!C.PRINTING)GEO={D};return''});
function kanten(){return sit()?sitKanten():GEO?kantenVon(GEO.D,GEO):{K:[],V:[]}}
const dicke=P=>{let l=0;for(let i=0;i<P.length;i++)l=Math.max(l,dist(P[i],P[(i+1)%P.length]));return Math.abs(C.polyArea(P))/(l||1)};
function kantenVon(D,GEO={D}){if(GEO.K)return GEO;
 const K=GEO.K=[],V=GEO.V=[],ring=(P,d,zu,t)=>{for(let i=0;i<P.length-(zu?0:1);i++){const a=P[i],b=P[(i+1)%P.length];if(isFinite(a[0]+a[1]+b[0]+b[1])&&dist(a,b)>1e-4)K.push({a,b,d,t})}};
 for(const i of GEO.D.items){const P=umriss(i);if(!P||P.length<2)continue;const d=i.d===undefined?0:i.d;ring(P,d,P.length>2);if(P.length>2)V.push({d,P})}
 for(const c of GEO.D.cuts||[]){const P=umriss(c);if(P&&P.length>1){ring(P,-1e5,P.length>2,P.length>2?dicke(P):undefined);if(P.length>2)V.push({d:-1e5,P})}}
 if(C.gelBand)try{for(const P of C.gelBand(GEO.D)){const z=Math.min(...P.map(q=>q[1]));ring(P.filter(q=>q[1]>z+1e-6||P.every(r=>Math.abs(r[1]-z)<1e-6)),-1e5,false)}}catch(e){}
 return GEO}
function sitKanten(){const g=C.M.gel||{},K=[],ring=P=>{if(P)for(let i=0;i<P.length;i++)K.push({a:P[i],b:P[(i+1)%P.length],d:0})};
 ring(g.parz);for(const n of g.nb||[])ring(n.poly);for(const b of g.geb||[])ring(b.poly);
 for(const w of C.M.walls)if(!w.ab){const I=C.infC.get(w.id)||C.info(w),n=I.d.length-1;ring([C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0]),C.pt(I,I.L,I.d[n]),C.pt(I,0,I.d[n])])}
 return{K,V:[]}}
// verdeckt: eine Fläche davor enthält den Punkt (nicht nur am Rand)
function drin(p,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if(nah(p,a,b).d<.004)return false;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const frei=(p,d,V)=>!V.some(v=>v.d<d-.02&&drin(p,v.P));
function nah(p,a,b){const u=[b[0]-a[0],b[1]-a[1]],l=u[0]*u[0]+u[1]*u[1]||1e-12,t=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/l)),q=[a[0]+u[0]*t,a[1]+u[1]*t];return{q,d:dist(p,q)}}
const erste=(L,V)=>{L.sort((x,y)=>x.w-y.w);for(const x of L)if(frei(x.q,x.d,V))return x;return null};
// Schicht, die am Bildschirm dünner als 3 Punkte ist (Folie, Putz): die Kante daneben geht vor, näher heran fängt sie wie jede andere
function fang(p,a,alt){const tol=FANG/C.pv.s,duenn=k=>k.t!==undefined&&k.t*C.pv.s<3?tol*.4:0;if(alt)return{p,k:''};const G=kanten(),N=G.K.map(k=>({k,n:nah(p,k.a,k.b)})).filter(x=>x.n.d<tol);
 const E=[];for(const {k} of N)for(const q of [k.a,k.b]){const w=dist(p,q);if(w<tol)E.push({q,d:k.d,w:w+duenn(k)})}
 const e=erste(E,G.V);if(e)return{p:e.q,k:'ecke'};
 // waagrecht oder senkrecht zum ersten Punkt (am Bildschirm, darum in der gedrehten Situation nicht)
 if(a&&!sit()&&dist(p,a)>tol)for(const i of Math.abs(p[0]-a[0])<Math.abs(p[1]-a[1])?[0,1]:[1,0]){if(Math.abs(p[i]-a[i])>tol*.8)continue;const j=1-i,S=[];
  for(const {k} of N){const s=k.b[i]-k.a[i];if(Math.abs(s)<1e-9)continue;const t=(a[i]-k.a[i])/s;if(t<-1e-9||t>1+1e-9)continue;const q=[];q[i]=a[i];q[j]=k.a[j]+(k.b[j]-k.a[j])*t;const w=dist(p,q);if(w<tol)S.push({q,d:k.d,w:w+duenn(k)})}
  const s=erste(S,G.V);if(s)return{p:s.q,k:'lot'};const q=[];q[i]=a[i];q[j]=Math.round(p[j]*200)/200;return{p:q,k:'achse'}}
 const l=erste(N.map(x=>({q:x.n.q,d:x.k.d,w:x.n.d+duenn(x.k)})),G.V);if(l)return{p:l.q,k:'kante'};
 return{p:p.map(v=>Math.round(v*200)/200),k:''}}

/* ---------- Anzeige ---------- */
H.elevOben=H.elevOben||[];// ()=>SVG über Schnitt/Fassade, nur am Bildschirm (mod:schnittmass Vorschau)
let F=null;
const zahl=v=>(C.fmMm||C.fm)(Math.abs(v)),grad=v=>(C.fmGrad||(x=>x.toFixed(1)+'°'))(v);
function text(a,b){const x=b[0]-a[0],y=b[1]-a[1],L=Math.hypot(x,y);if(sit()||Math.abs(x)<5e-4||Math.abs(y)<5e-4)return zahl(L)+' m';
 return zahl(L)+' m · waagrecht '+zahl(x)+' · Höhe '+zahl(y)+' · '+grad(Math.atan2(Math.abs(y),Math.abs(x))*180/Math.PI)}
// Lage des Schilds (linke obere Ecke): über der Strecke, bei steilen daneben, nie auf den Messpunkten, immer im Bild
function schild(a,b,w){const W=C.svg.clientWidth||1e9,Hh=C.svg.clientHeight||1e9,dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]),steil=dy>dx,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
 return[Math.max(4,Math.min(W-w-4,steil?(dy<90?Math.max(a[0],b[0]):mx)+12:mx-w/2)),Math.max(4,Math.min(Hh-24,steil?my-10:Math.min(a[1],b[1])-28))]}
function bild(){const MS=B.MS;let o='';
 if(MS){const a=C.W2S(MS.a),b=C.W2S(MS.b),n=v=>v.toFixed(1);o+=`<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${FARBE}" stroke-width="1.6" stroke-dasharray="6 3"/>`;
  if(!sit()&&Math.abs(a[0]-b[0])>1&&Math.abs(a[1]-b[1])>1)o+=`<path d="M${n(a[0])} ${n(a[1])}H${n(b[0])}V${n(b[1])}" fill="none" stroke="${FARBE}" stroke-width=".8" stroke-dasharray="2 3" opacity=".7"/>`;
  for(const q of [a,b])o+=`<circle cx="${n(q[0])}" cy="${n(q[1])}" r="3.5" fill="#fff" stroke="${FARBE}" stroke-width="1.6"/>`;
  if(dist(MS.a,MS.b)>.004){const t=text(MS.a,MS.b),w=t.length*6.6+16,[x,y]=schild(a,b,w);
   o+=`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="20" rx="6" fill="${FARBE}"/><text data-messtext="1" x="${n(x+w/2)}" y="${n(y+14)}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff" font-family="${C.FONT}">${C.esc(t)}</text>`}}
 if(!MS||!MS.fix)o+=marke(F);
 return o}
function marke(F){let o='';if(F&&F.k){const q=C.W2S(F.p),r=F.k==='ecke'?5:4;o+=F.k==='ecke'?`<rect x="${q[0]-r}" y="${q[1]-r}" width="${2*r}" height="${2*r}" fill="none" stroke="${FARBE}" stroke-width="1.8"/>`:`<path d="M${q[0]-r} ${q[1]-r}l${2*r} ${2*r}m0 ${-2*r}l${-2*r} ${2*r}" stroke="${FARBE}" stroke-width="1.6"/>`}
 return o}
function zeigen(){let g=C.svg.querySelector(':scope>g[data-messen]');if(B.MS&&B.MS.v&&(B.MS.v!==blick()||!an()))B.MS=null;
 if(!an())F=null;const mehr=C.PRINTING?'':H.elevOben.map(f=>f()||'').join('');
 if(!an()&&!mehr){if(g)g.remove();return}
 const s=(an()?bild():'')+mehr;if(!g){if(!s)return;g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('data-messen','1');g.setAttribute('class','hint');g.setAttribute('pointer-events','none')}
 if(g.__s!==s){g.innerHTML=s;g.__s=s}if(C.svg.lastElementChild!==g)C.svg.appendChild(g)}
function klick(p,alt){const MS=B.MS,live=MS&&MS.v===blick()&&!MS.fix,q=fang(p,live?MS.a:null,alt).p.slice();F=null;
 if(!live){B.MS={a:q,b:q,fix:false,v:blick()}}else{MS.b=q;MS.fix=true;C.say('Gemessen: '+text(MS.a,q)+'. Nur Anzeige, kein Mass gesetzt.')}
 zeigen()}
H.toolOpt.push(t=>{if(t==='messen'&&elev())return'<p class="sub">Hier: zwei Punkte klicken = Länge, waagrecht, Höhe, Neigung. Rastet auf Ecken und Kanten, waagrecht und senkrecht. Alt = frei.</p>'});
H.keys.unshift((e,k)=>{if(!an()||k!=='escape')return false;if(B.MS){B.MS=null;zeigen();return true}C.setTool('sel');return true});
// Zuvorderst: Griffe und Trefferflächen der Bauteile sind beim Messen nur Zeichnung
H.start.push(()=>setTimeout(()=>{
 H.down.unshift((e,p)=>{if(!an()||e.button!==0)return false;e.preventDefault();klick(p,e.altKey);return true});
 H.move.unshift((e,p)=>{if(!an()||C.panSt)return false;C.cursor=p;const MS=B.MS,live=MS&&!MS.fix&&MS.v===blick();F=fang(p,live?MS.a:null,e.altKey);const box=document.getElementById('egIn');if(live&&!(box&&box.style.display==='block'))MS.b=F.p.slice();zeigen();return false});
 H.dbl.unshift(()=>an());
 new MutationObserver(zeigen).observe(C.svg,{childList:true})},0));

/* ---------- Grundriss: Gemessenes und Vorschauen zuoberst ----------
   Christian 26.12.2026, Kanalisation: «Wollte den Durchmesser messen. Mass hinter Rohr.» Was in HOOKS.planOben steht (()=>SVG), liegt über
   allem, was andere Module zeichnen, auch über dem, was sie nach dem Zeichnen anhängen. */
H.planOben=H.planOben||[];let PG=null;
const planAn=()=>C.viewMode==='plan'&&!C.PRINTING&&!C.inVP;
H.planDraw.push(()=>{if(!planAn())return'';const s=H.planOben.map(f=>{try{return f()||''}catch(e){console.warn('messen',e);return''}}).join('');
 if(!PG){PG=document.createElementNS('http://www.w3.org/2000/svg','g');PG.setAttribute('data-oben','1');PG.setAttribute('class','hint');PG.setAttribute('pointer-events','none')}
 if(PG.__s!==s){PG.innerHTML=s;PG.__s=s}
 if(!s&&PG.parentNode)PG.remove();
 if(s&&!PG.parentNode)queueMicrotask(()=>{if(planAn()&&PG.__s&&!PG.parentNode)C.svg.appendChild(PG)});// Bild blieb stehen: planPost läuft dann nicht
 return''});
H.start.push(()=>setTimeout(()=>{(H.planPost=H.planPost||[]).push(()=>{if(planAn()&&PG&&PG.__s)C.svg.appendChild(PG)})},0));

/* ---------- Grundriss: Rohre der Kanalisation fangen (Kanten, Mitte und Rand von Fallstrang und Schacht) ---------- */
const misst=()=>C.tool==='messen'||C.tool==='mass';
function rohre(){if(!misst()||C.PRINTING||!C.kanal||!C.kanal.formen)return null;try{return C.kanal.formen()||null}catch(e){return null}}
(H.fangLines=H.fangLines||[]).push((lv,L)=>{const R=rohre();if(R)for(const [a,b] of R.kanten||[])L.push({a,b,k:'hilfs',lab:'Rohrkante',pts:[[a,'end',1],[b,'end',1]]})});
(H.fangKreise=H.fangKreise||[]).push(()=>((rohre()||{}).kreise||[]).map(k=>({c:k.c,r:k.r,lab:'Rohrrand'})));
// Strecke = Durchmesser: von Rand zu Rand durch die Mitte oder rechtwinklig von Rohrkante zu Rohrkante derselben Leitung
function istDurchmesser(a,b){const R=rohre(),L=dist(a,b);if(!R||L<.02)return false;
 if((R.kreise||[]).some(k=>Math.abs(L-2*k.r)<.002&&Math.abs(dist(a,k.c)-k.r)<.002&&Math.abs(dist(b,k.c)-k.r)<.002))return true;
 const K=(R.kanten||[]).map(([p,q])=>({u:[(q[0]-p[0])/(dist(p,q)||1),(q[1]-p[1])/(dist(p,q)||1)],A:nah(a,p,q).d<.002,B:nah(b,p,q).d<.002})),d=[(b[0]-a[0])/L,(b[1]-a[1])/L];
 for(const x of K)if(x.A&&Math.abs(x.u[0]*d[0]+x.u[1]*d[1])<.01)for(const y of K)if(y!==x&&y.B&&Math.abs(x.u[0]*y.u[1]-x.u[1]*y.u[0])<.005)return true;return false}
C.messen={fang,text,kanten,kantenVon,marke,blick,zeigen,rohre,istDurchmesser,schild};
