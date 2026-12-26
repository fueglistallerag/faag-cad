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

(H.toolAnsicht=H.toolAnsicht||[]).push(t=>{if(t==='messen')return true;
 if(t==='mass'){setTimeout(()=>{C.setTool('messen');C.say('Hier wird gemessen: zwei Punkte klicken. Bleibende Masse setzt du im Grundriss.')});return'sel'}
 return null});

/* ---------- Kanten der Ansicht ---------- */
let GEO=null;// {D,K:[{a,b,d}],V:[{d,P}]}
const umriss=i=>i.pts||i.poly||(i.u0!==undefined&&i.z0!==undefined?[[i.u0,i.z0],[i.u1,i.z0],[i.u1,i.z1],[i.u0,i.z1]]:null);
H.elevDraw.push(D=>{if(D&&D.items&&!C.PRINTING)GEO={D};return''});
function kanten(){if(sit())return sitKanten();if(!GEO)return{K:[],V:[]};if(GEO.K)return GEO;
 const K=GEO.K=[],V=GEO.V=[],ring=(P,d,zu)=>{for(let i=0;i<P.length-(zu?0:1);i++){const a=P[i],b=P[(i+1)%P.length];if(isFinite(a[0]+a[1]+b[0]+b[1])&&dist(a,b)>1e-4)K.push({a,b,d})}};
 for(const i of GEO.D.items){const P=umriss(i);if(!P||P.length<2)continue;const d=i.d===undefined?0:i.d;ring(P,d,P.length>2);if(P.length>2)V.push({d,P})}
 for(const c of GEO.D.cuts||[]){const P=umriss(c);if(P&&P.length>1){ring(P,-1e5,P.length>2);if(P.length>2)V.push({d:-1e5,P})}}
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
function fang(p,a,alt){const tol=FANG/C.pv.s;if(alt)return{p,k:''};const G=kanten(),N=G.K.map(k=>({k,n:nah(p,k.a,k.b)})).filter(x=>x.n.d<tol);
 const E=[];for(const {k} of N)for(const q of [k.a,k.b]){const w=dist(p,q);if(w<tol)E.push({q,d:k.d,w})}
 const e=erste(E,G.V);if(e)return{p:e.q,k:'ecke'};
 // waagrecht oder senkrecht zum ersten Punkt (am Bildschirm, darum in der gedrehten Situation nicht)
 if(a&&!sit()&&dist(p,a)>tol)for(const i of Math.abs(p[0]-a[0])<Math.abs(p[1]-a[1])?[0,1]:[1,0]){if(Math.abs(p[i]-a[i])>tol*.8)continue;const j=1-i,S=[];
  for(const {k} of N){const s=k.b[i]-k.a[i];if(Math.abs(s)<1e-9)continue;const t=(a[i]-k.a[i])/s;if(t<-1e-9||t>1+1e-9)continue;const q=[];q[i]=a[i];q[j]=k.a[j]+(k.b[j]-k.a[j])*t;const w=dist(p,q);if(w<tol)S.push({q,d:k.d,w})}
  const s=erste(S,G.V);if(s)return{p:s.q,k:'lot'};const q=[];q[i]=a[i];q[j]=Math.round(p[j]*200)/200;return{p:q,k:'achse'}}
 const l=erste(N.map(x=>({q:x.n.q,d:x.k.d,w:x.n.d})),G.V);if(l)return{p:l.q,k:'kante'};
 return{p:p.map(v=>Math.round(v*200)/200),k:''}}

/* ---------- Anzeige ---------- */
let F=null;
const zahl=v=>(C.fmMm||C.fm)(Math.abs(v)),grad=v=>(C.fmGrad||(x=>x.toFixed(1)+'°'))(v);
function text(a,b){const x=b[0]-a[0],y=b[1]-a[1],L=Math.hypot(x,y);if(sit()||Math.abs(x)<5e-4||Math.abs(y)<5e-4)return zahl(L)+' m';
 return zahl(L)+' m · waagrecht '+zahl(x)+' · Höhe '+zahl(y)+' · '+grad(Math.atan2(Math.abs(y),Math.abs(x))*180/Math.PI)}
function bild(){const MS=B.MS;let o='';
 if(MS){const a=C.W2S(MS.a),b=C.W2S(MS.b),n=v=>v.toFixed(1);o+=`<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${FARBE}" stroke-width="1.6" stroke-dasharray="6 3"/>`;
  if(!sit()&&Math.abs(a[0]-b[0])>1&&Math.abs(a[1]-b[1])>1)o+=`<path d="M${n(a[0])} ${n(a[1])}H${n(b[0])}V${n(b[1])}" fill="none" stroke="${FARBE}" stroke-width=".8" stroke-dasharray="2 3" opacity=".7"/>`;
  for(const q of [a,b])o+=`<circle cx="${n(q[0])}" cy="${n(q[1])}" r="3.5" fill="#fff" stroke="${FARBE}" stroke-width="1.6"/>`;
  if(dist(MS.a,MS.b)>.004){const t=text(MS.a,MS.b),w=t.length*6.6+16,W=C.svg.clientWidth,Hh=C.svg.clientHeight,steil=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
   const x=Math.max(4,Math.min(W-w-4,steil?mx+12:mx-w/2)),y=Math.max(4,Math.min(Hh-24,steil?my-10:Math.min(a[1],b[1])-28));
   o+=`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="20" rx="6" fill="${FARBE}"/><text data-messtext="1" x="${n(x+w/2)}" y="${n(y+14)}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff" font-family="${C.FONT}">${C.esc(t)}</text>`}}
 if(F&&F.k&&(!MS||!MS.fix)){const q=C.W2S(F.p),r=F.k==='ecke'?5:4;o+=F.k==='ecke'?`<rect x="${q[0]-r}" y="${q[1]-r}" width="${2*r}" height="${2*r}" fill="none" stroke="${FARBE}" stroke-width="1.8"/>`:`<path d="M${q[0]-r} ${q[1]-r}l${2*r} ${2*r}m0 ${-2*r}l${-2*r} ${2*r}" stroke="${FARBE}" stroke-width="1.6"/>`}
 return o}
function zeigen(){let g=C.svg.querySelector(':scope>g[data-messen]');if(B.MS&&B.MS.v&&(B.MS.v!==blick()||!an()))B.MS=null;
 if(!an()){if(g)g.remove();F=null;return}
 const s=bild();if(!g){if(!s)return;g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('data-messen','1');g.setAttribute('class','hint');g.setAttribute('pointer-events','none')}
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
C.messen={fang,text,kanten};
