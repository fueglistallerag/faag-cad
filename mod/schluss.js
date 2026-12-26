// mod:schluss – Schlusskontrolle vor der Planausgabe (Christian 26.12.2026: «Schlusskontrole finde ich gut»).
// Ein Knopf (links unter «Pläne») prüft die ganze Zeichnung auf einmal und gibt einen kurzen Bericht: je Punkt bestanden, prüfen oder nicht bestanden.
//  · Keine zweite Prüfung: die Live-Prüfung (HOOKS.checks) läuft hier einmal für jedes Geschoss, nicht nur für das offene, und erscheint nach Thema.
//  · Dazu kommt, was beim Zeichnen zu teuer wäre: Wände, die sich überschneiden oder durch eine andere ragen, Wände und Möbel auf der Treppe, doppelte
//    Bauteile, Masse ohne Bauteil, fehlende Masse (mod/bestimmt), Türen und Fenster im gezeichneten Plan gegen die Liste, jedes Planblatt samt Rahmen (mod/blattpass).
//  · Läuft nur auf Knopfdruck und beim Öffnen von «Pläne ausgeben …», in Häppchen. Beim Zeichnen rechnet nichts. Am Modell ändert sie nichts;
//    «Beheben» sind dieselben Schnellkorrekturen wie in der Prüfliste (C.hgFix), Abhaken ebenso (C.symbole3).
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lvN=id=>{const l=C.lvOf(id);return l?l.name:id},cmT=v=>String(Math.round(v*1000)/10).replace('.',',')+' cm',nm=w=>w.nr||w.id;
const da=x=>!!x&&!x.ab&&x.ph!=='ab';

/* ================= Geometrie ================= */
const fl=P=>{let s=0;for(let i=0;i<P.length;i++)s+=cr(P[i],P[(i+1)%P.length]);return s/2};
// Schnitt zweier konvexer Flächen
export function schnitt(P,Q){let R=P;const s=Math.sign(fl(Q))||1;for(let i=0;i<Q.length&&R.length;i++){const a=Q[i],e=sub(Q[(i+1)%Q.length],a),f=q=>s*cr(e,sub(q,a)),N=[];
  for(let j=0;j<R.length;j++){const p=R[j],q=R[(j+1)%R.length],x=f(p),y=f(q);if(x>=0)N.push(p);if(x*y<0){const t=x/(x-y);N.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}R=N}return R}
const gem=(P,Q)=>{const R=schnitt(P,Q);return R.length>2?Math.abs(fl(R)):0};
const segD=(p,a,b)=>{const u=sub(b,a),t=Math.max(0,Math.min(1,dot(sub(p,a),u)/(dot(u,u)||1)));return dist(p,[a[0]+u[0]*t,a[1]+u[1]*t])};
const rand=P=>[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))];
const nah=(a,b)=>a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
// gezeichneter Wandkörper (Schichten mit fertigen Ecken) je Wand
function koerper(){C.joints();const m=new Map();for(const w of C.M.walls){if(!da(w))continue;const L=[];try{C.wallPieces(w,(i,P)=>{if(P.length>2)L.push(P.map(q=>[q[0],q[1]]))})}catch(e){}if(L.length)m.set(w.id,{w,L,A:L.reduce((s,P)=>s+Math.abs(fl(P)),0),r:rand(L.flat())})}return m}
const gemL=(L,K)=>L.reduce((s,P)=>s+K.reduce((t,Q)=>t+gem(P,Q),0),0);
const umriss=s=>{try{const [w,d]=C.SYMB.symSize(s);return[[0,0],[w,0],[w,d],[0,d]].map(C.SYMB.symXf(s))}catch(e){return null}};
const symN=s=>{const S=C.SYMB.SYM[s.s];return S&&S.n?S.n.split(/,| \(/)[0]:'Element'};
// steht auf dem Boden (keine Elektro-, Baustellen-, Wand- und Schattensymbole)
const OBEN=/^(bild|spiegel|spiegelschrank|handtuch|papierhalter|dampfabzug|teppich|tischlampe|vase|sonnenschirm|sonnensegel|markise|lamellendach|person_|bi_|leg_el|fluchtweg|rauchmelder|feuerloescher|loeschposten|handmelder|lift|pergola|carport|velounterstand|baum_|pv$|herd|spuele|hs)/;
const steht=s=>{const S=C.SYMB.SYM[s.s];return !!S&&!S.el&&da(s)&&!!s.p&&!OBEN.test(s.s)};

/* ================= Prüfpunkte: Liste ['f'|'w', Text, Id] ================= */
// Wände überschneiden sich oder liegen doppelt; ein Ende ragt durch eine andere Wand
function waende(K){const X=[],D=[],L=[...K.values()];
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.w.lv!==b.w.lv||!nah(a.r,b.r))continue;const A=gemL(a.L,b.L);if(A<.002)continue;
  if(A>.5*Math.min(a.A,b.A))D.push(['f',`${lvN(a.w.lv)}: Wand ${nm(a.w)} und ${nm(b.w)} liegen aufeinander (doppelt gezeichnet).`,b.w.id]);
  else X.push(['f',`${lvN(a.w.lv)}: Wand ${nm(a.w)} und ${nm(b.w)} überschneiden sich (${A.toFixed(3).replace('.',',')} m²).`,a.w.id])}
 for(const a of L)for(const b of L){if(a===b||a.w.lv!==b.w.lv||a.w.bg||b.w.bg||!nah(a.r,b.r))continue;const I=C.infC.get(a.w.id),J=C.infC.get(b.w.id);if(!I||!J||Math.abs(cr(I.u,J.u))<.2)continue;
  const dl=Math.min(...J.d),dh=Math.max(...J.d),P=a.L.flat().map(q=>({q,d:dot(sub(q,J.a),J.n),t:dot(sub(q,J.a),J.u)}));
  for(const s of [1,-1]){const ueber=q=>s>0?q.d-dh:dl-q.d,U=P.filter(q=>ueber(q)>.005&&q.t>-.1&&q.t<J.L+.1),m=Math.max(0,...U.map(ueber));if(m<.02||m>.6)continue;
   if(Math.max(...P.map(q=>s>0?dl-q.d:q.d-dh))<.3)continue;// geht nicht durch, liegt nur an
   const E=U.filter(q=>ueber(q)>m-.05).map(q=>q.q);if(L.some(c=>c!==a&&c!==b&&c.w.lv===a.w.lv&&c.L.some(Q=>E.some(q=>C.inPoly(q,Q)||Q.some((v,i)=>segD(q,v,Q[(i+1)%Q.length])<.03)))))continue;// endet an der nächsten Wand
   X.push(['f',`${lvN(a.w.lv)}: Wand ${nm(a.w)} ragt ${cmT(m)} durch Wand ${nm(b.w)}.`,a.w.id])}}
 return{X,D}}
function treppen(K){const o=[],M=C.M;for(const st of M.stairs||[]){if(!da(st))continue;const li=M.levels.findIndex(l=>l.id===st.lv),up=M.levels[li+1];let G,HO;try{G=C.STX.shape(st);HO=C.STX.holes(st).map(h=>h.poly||[[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]])}catch(e){continue}
  const T=G.treads.filter(t=>t.poly&&t.poly.length>2),tritte=L=>{const n=T.filter(t=>L.some(P=>gem(P,t.poly)>.004)).map(t=>t.i+1);return n.length?n[0]===n[n.length-1]?'Tritt '+n[0]:`Tritt ${n[0]} bis ${n[n.length-1]}`:''};
  const wo=up?`Treppe ${st.id} (${lvN(st.lv)} – ${up.name})`:`Treppe ${st.id} (${lvN(st.lv)})`,imLoch=L=>HO.reduce((s,Q)=>s+gemL(L,[Q]),0);
  if(up)for(const k of K.values()){if(k.w.lv!==up.id||imLoch(k.L)<.02)continue;const t=tritte(k.L);if(!t)continue;o.push(['f',`${up.name}: Wand ${nm(k.w)} steht im Treppenloch der ${wo}, quer über ${t}.`,k.w.id])}
  // im selben Geschoss endet die Wand unter dem Lauf (mod/treppebau); nur am Antritt bleibt darunter kein Platz
  for(const k of K.values()){if(k.w.lv!==st.lv)continue;const n=T.slice(0,2).filter(t=>gemL(k.L,[t.poly])>.01);if(n.length)o.push(['f',`${lvN(st.lv)}: Wand ${nm(k.w)} steht auf dem Antritt der ${wo}.`,k.w.id])}
  for(const s of M.symb||[]){if(!steht(s)||s.lv!==st.lv&&!(up&&s.lv===up.id))continue;const E=umriss(s);if(!E)continue;
   if(up&&s.lv===up.id){if(imLoch([E])>.02&&tritte([E]))o.push(['f',`${up.name}: ${symN(s)} ${s.id} steht im Treppenloch der ${wo}, über ${tritte([E])}.`,s.id]);continue}
   if(s.ut)continue;// Schrank unter der Treppe: Höhe folgt dem Lauf
   const q=T.filter(t=>gem(E,t.poly)>.004);if(!q.length)continue;const frei=Math.min(...q.map(t=>t.z))-G.r-.25,hoch=/schrank|regal|garderobe|kueche|dusche/.test(s.s)?2.0:.9;
   if(frei<hoch)o.push(['f',`${lvN(st.lv)}: ${symN(s)} ${s.id} steht im Lauf der ${wo} (${tritte([E])}).`,s.id])}}
 return o}
function doppelt(D){const M=C.M,o=[...D];
 {const S=(M.symb||[]).filter(s=>da(s)&&s.p&&C.SYMB.SYM[s.s]).map(s=>({s,E:umriss(s)})).filter(x=>x.E);for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j];if(a.s.lv!==b.s.lv)continue;
   const g=gem(a.E,b.E),k=Math.min(Math.abs(fl(a.E)),Math.abs(fl(b.E)));if(a.s.s===b.s.s){if(g>.95*k&&dist(a.s.p,b.s.p)<.05)o.push(['f',`${lvN(a.s.lv)}: ${symN(a.s)} liegt doppelt (${a.s.id} und ${b.s.id}).`,b.s.id]);
     else if(steht(a.s)&&g>.05*k&&g>.01)o.push(['f',`${lvN(a.s.lv)}: ${symN(a.s)} ${a.s.id} und ${b.s.id} liegen ineinander (${g.toFixed(2).replace('.',',')} m²).`,b.s.id])}}}
 for(const w of M.walls){if(!da(w))continue;const O=C.opsOf(w).filter(x=>da(x)&&x.art!=='nische').sort((a,b)=>a.t-b.t);for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++){const a=O[i],b=O[j],u=Math.min(a.t+a.w/2,b.t+b.w/2)-Math.max(a.t-a.w/2,b.t-b.w/2),v=Math.min((+a.sill||0)+a.h,(+b.sill||0)+b.h)-Math.max(+a.sill||0,+b.sill||0);
   if(u>.005&&v>.005)o.push(['f',`${lvN(w.lv)}: ${C.on(a)} und ${C.on(b)} überdecken sich um ${cmT(u)} in Wand ${nm(w)}.`,b.id])}}
 const gleich=(L,k,t)=>{const S=new Map();for(const x of L||[]){if(!da(x))continue;const q=k(x);if(q==null)continue;if(S.has(q))o.push(['w',`${lvN(x.lv)}: ${t(x)} liegt doppelt.`,x.id]);else S.set(q,x)}},r=v=>JSON.stringify(v,(k,x)=>typeof x==='number'?Math.round(x*200)/200:x);
 gleich(M.stairs,s=>r([s.lv,s.a,s.dir,s.w]),s=>'Treppe '+s.id);gleich(M.dims,d=>r([d.lv,d.pts,d.base]),d=>'Mass '+d.id);gleich(M.stuetzen,s=>r([s.lv,s.p||[s.x,s.y]]),s=>'Stütze '+s.id);
 gleich(M.texts,t=>{const p=t.p||t.a||(t.x!=null?[t.x,t.y]:null);return p?r([t.lv,p,t.t||t.txt||t.s]):null},t=>`Text «${String(t.t||t.txt||t.s||t.id).slice(0,30)}»`);
 for(const l of M.levels){const R=M.rooms.filter(x=>x.lv===l.id&&da(x)&&x.poly);for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(Math.abs(Math.abs(fl(a.poly))-Math.abs(fl(b.poly)))<.05&&dist(C.centroid(a.poly),C.centroid(b.poly))<.05)o.push(['f',`${l.name}: Raum «${b.name}» liegt doppelt auf «${a.name}».`,b.id])}}
 return o}
// Gesetzte Masse: jeder Punkt muss an einer gezeichneten Kante liegen
function massEnden(K){const o=[],M=C.M,S=new Map();
 const kanten=lv=>{if(S.has(lv))return S.get(lv);const L=[],ring=(P,zu=1)=>{for(let i=0;i<P.length-(zu?0:1);i++)L.push([P[i],P[(i+1)%P.length]])};S.set(lv,L);
  for(const k of K.values())if(k.w.lv===lv){k.L.forEach(P=>ring(P));const I=C.infC.get(k.w.id);L.push([I.a,I.b]);const d0=Math.min(...I.d),d1=Math.max(...I.d);for(const x of C.opsOf(k.w))for(const q of [-1,1])L.push([C.pt(I,x.t+q*x.w/2,d0),C.pt(I,x.t+q*x.w/2,d1)])}
  for(const s of M.stairs||[])if(s.lv===lv||M.levels[M.levels.findIndex(l=>l.id===s.lv)+1]?.id===lv)try{const G=C.STX.shape(s);G.treads.forEach(t=>ring(t.poly));C.STX.holes(s).forEach(h=>ring(h.poly||[[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]]))}catch(e){}
  for(const s of M.symb||[])if(s.lv===lv){const E=umriss(s);if(E){ring(E);const m=C.centroid(E);L.push([m,m])}}
  // alle übrigen Bauteile des Geschosses mit Punkten (Räume, Stützen, Unterzüge, Terrassen, Aussparungen, Linien …)
  const ist=q=>Array.isArray(q)&&q.length===2&&q.every(v=>typeof v==='number');
  for(const k of C.KINDS){if(/^(walls|open|dims|stairs|symb|texts)$/.test(k))continue;for(const e of M[k]||[]){if(!e||e.lv!==lv)continue;for(const v of Object.values(e)){if(Array.isArray(v)&&v.length>1&&v.every(ist))ring(v,v.length>2)}
    if(ist(e.a)&&ist(e.b)){const n=(+e.b_||+e.w||0)/2,u=sub(e.b,e.a),l=Math.hypot(...u)||1,x=[-u[1]/l*n,u[0]/l*n];L.push([e.a,e.b]);if(n)for(const s of [1,-1])L.push([[e.a[0]+x[0]*s,e.a[1]+x[1]*s],[e.b[0]+x[0]*s,e.b[1]+x[1]*s]])}
    const p=ist(e.p)?e.p:e.x!=null&&e.y!=null?[e.x,e.y]:null;if(p){const b=(+e.b||+e.d||+e.w||0)/2,t=(+e.t||+e.h||+e.d||2*b)/2;L.push([p,p]);if(b)ring([[p[0]-b,p[1]-t],[p[0]+b,p[1]-t],[p[0]+b,p[1]+t],[p[0]-b,p[1]+t]])}}}
  return L};
 for(const d of M.dims||[]){if(!da(d)||!Array.isArray(d.pts))continue;const L=kanten(d.lv);let n=0,m=0;for(const p of d.pts){let b=1e9;for(const [a,c] of L){const q=segD(p,a,c);if(q<b)b=q;if(b<.005)break}if(b>=.005){n++;m=Math.max(m,b)}}
  if(n)o.push(['f',`${lvN(d.lv)}: Mass ${d.id} endet an keinem Bauteil (${n===1?'ein Punkt':n+' Punkte'}${m<1e8?', '+(m<1?cmT(m):m.toFixed(2)+' m')+' daneben':''}).`,d.id])}
 if(C.schnittmass)for(const {d,n,weg} of C.schnittmass.lose()){const wo=d.v[0]==='s'?'Schnitt '+d.v.slice(2):'Fassade '+({nord:'Nord',ost:'Ost',sued:'Süd',west:'West'}[d.v.slice(2)]||d.v.slice(2));o.push(['f',weg?`${wo}: Mass ${d.id} wird nicht mehr gezeichnet, ${weg==='gedreht'?'die Schnittlinie ist gedreht':'der Schnitt ist gelöscht'}. Neu setzen.`:`${wo}: Mass ${d.id} endet an keinem Bauteil (${n===1?'ein Punkt':n+' Punkte'}).`,d.id])}
 return o}
// Reicht die Vermassung? Freie Wandenden zählen nur, wenn wirklich keine Wand anschliesst
function massFehlt(){const o=[];if(!C.innenmass)return o;const sc=C.scale,cur=C.M.cur;try{C.scale=50;for(const l of C.M.levels){if(!C.M.walls.some(w=>w.lv===l.id))continue;C.M.cur=l.id;let L=[];try{L=C.innenmass.pruefung(l.id)}catch(e){continue}
   const W=new Set();for(const q of L){if(q.art==='winkel')continue;const w=C.M.walls.find(x=>x.id===q.w);if(!w)continue;
    if(q.art==='ende'){const zu=p=>C.M.walls.some(x=>x!==w&&x.lv===w.lv&&da(x)&&segD(p,x.a,x.b)<.35);if(zu(w.a)&&zu(w.b))continue}W.add(w)}
   for(const w of W)o.push(['w',`${l.name}: Lage von Wand ${nm(w)} ist aus den Massen im Plan 1:50 nicht ganz bestimmt.`,w.id])}}finally{C.scale=sc;C.M.cur=cur}return o}
// Türen und Fenster: was im gezeichneten Plan 1:50 steht, gegen die Liste
const zahl=t=>{const s=String(t).replace(/[^\d.,]/g,'').replace(',','.');if(!s)return null;const v=parseFloat(s);return s.includes('.')&&v<10?Math.round(v*1000)/10:v<10?v*100:v};
const gezeichnet=(v,sc)=>new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+C.renderVP({id:'schluss_'+v,v,sc}).inner+'</svg>','text/html');
// Jedes Fenster und jede Tür trägt die Nummer der Liste auch im Grundriss (Christian 26.12.2026: «Fensternummern behalten im Grundriss unbedingt»)
function planGegenListe(lv,zeilen,fen){const o=[],d=gezeichnet('l:'+lv,50),P=new Map();
 d.querySelectorAll('[data-tx^="o:"]').forEach(t=>{const [,id,f]=t.getAttribute('data-tx').split(':');if(!P.has(id))P.set(id,{});P.get(id)[f]=t.textContent.trim()});
 for(const z of zeilen){if(z.lv!==lv)continue;const x=C.M.open.find(q=>q.id===z.id);if(!da(x))continue;const p=P.get(x.id)||{},n=x.kind==='fenster'?'Fenster':'Tür',b=`${lvN(lv)}: ${n} ${z.v.nr||x.id} (${z.v.b}/${z.v.h} cm)`;
  if(z.v.nr){if(x.kind==='fenster')fen.push([z,x,b]);if(p.nr===undefined)o.push(['w',`${b} hat in der Liste eine Nummer, im Plan steht keine.`,x.id]);else{const t=p.nr.split(/\s{2,}/)[0];if(t!==String(z.v.nr))o.push(['f',`${b} heisst im Plan «${t}», in der Liste «${z.v.nr}».`,x.id])}}
  for(const [f,k,t] of [['w','b','breit'],['h','h','hoch']]){if(p[f]===undefined||x.art==='nische')continue;const i=zahl(p[f]),S=[+z.v[k]];try{S.push(C.tuerMass(x,f)*100)}catch(e){}try{S.push(C.tuerLicht(x)*100)}catch(e){}try{const l=x.kind==='tuer'?C.tuerO(x).l:C.lapU(x);if(f==='h'&&l>0)S.push(+z.v.h-l*100)}catch(e){}if(z.v.dg)S.push(...String(z.v.dg).split('/').map(Number));
   if(i!=null&&!S.some(s=>Math.abs(s-i)<1.01))o.push(['f',`${b} ist im Plan ${p[f]} ${t}, in der Liste ${z.v[k]} cm.`,x.id])}}
 return o}
// Fensternummer ausserhalb des Grundrisses: sie muss auch im Fensterplan stehen und in jeder Fassade, die das Fenster von vorne zeigt
function fensterNummern(fen){const o=[];if(!fen.length)return o;
 const lies=v=>{const m=new Map();for(const q of v)gezeichnet(...q).querySelectorAll('[data-fnr]').forEach(t=>m.set(t.getAttribute('data-fnr'),t.textContent.trim()));return m},
  soll=new Set(C.fensterplan.fenster().map(f=>f.o.id)),FP=lies([...new Set(fen.map(q=>q[1]).filter(x=>soll.has(x.id)).map(x=>C.M.walls.find(w=>w.id===x.wall).lv))].map(l=>['fen3:'+l,100])),FA=lies(['nord','ost','sued','west'].map(a=>['a:'+a,50]));
 for(const [z,x,b] of fen){const wo=[];if(soll.has(x.id)&&!/[^–]/.test(FP.get(x.id)||''))wo.push('im Fensterplan');if(FA.has(x.id)&&!FA.get(x.id))wo.push('in der Fassade');
  if(wo.length)o.push(['w',`${b} hat in der Liste eine Nummer, ${wo.join(' und ')} steht keine.`,x.id]);
  for(const [t,n] of [[FA.get(x.id),'in der Fassade'],[x.nr&&FP.get(x.id),'im Fensterplan']])if(t&&/[^–]/.test(t)&&t!==String(z.v.nr))o.push(['f',`${b} heisst ${n} «${t}», in der Liste «${z.v.nr}».`,x.id])}
 return o}
function nummern(zeilen){const o=[],T=new Map(),F=new Map();for(const z of zeilen){const x=C.M.open.find(q=>q.id===z.id);if(!da(x)||!z.v.nr)continue;const n=String(z.v.nr);
  if(x.kind==='tuer'){if(T.has(n))o.push(['f',`Tür-Nr. ${n} ist zweimal vergeben (${lvN(T.get(n).lv)} und ${lvN(z.lv)}).`,x.id]);else T.set(n,z)}
  else{const k=z.v.b+'/'+z.v.h+' cm, Brüstung '+z.v.br;if(F.has(n)&&F.get(n)!==k)o.push(['f',`Fenster-Nr. ${n} steht für zwei Grössen: ${F.get(n)} und ${k}.`,x.id]);else F.set(n,k)}}
 // Fensterplan: jedes Fenster der Liste braucht eine Position
 if(C.fensterplan&&C.sheets().some(S=>(S.ltabs||[]).some(l=>l.l==='fensterpos')))try{const P=C.fensterplan.positionen();for(const z of zeilen){const x=C.M.open.find(q=>q.id===z.id);if(da(x)&&x.kind==='fenster'&&!x.art&&!x.ea&&x.ph!=='b'&&!P.von(x.id))o.push(['f',`${lvN(z.lv)}: Fenster ${z.v.nr||x.id} fehlt im Fensterplan.`,x.id])}}catch(e){}
 return o}
const RAHMEN=/^Plan .* ragt .* über den Rand|^Plan .* läuft in den Plankopf/;
function blatt(S){const f=[],r=[],P=`Plan ${S.nr} ${S.name}`,M=C.M;const inhalt=S.vps.length||S.pliste||(S.ltabs||[]).length;
 if(!inhalt)f.push(['f',`${P}: Blatt ist leer.`,S.id]);
 for(const v of S.vps){const [k,a]=String(v.v).split(':');if(k==='l'&&!M.levels.some(l=>l.id===a)){f.push(['f',`${P}: zeigt ein Geschoss, das es nicht mehr gibt.`,S.id]);continue}
  if(k==='nz'&&!C.nasszelle.eintrag(a.split('.')[0])||k==='dp'&&!C.detailplan.eintrag(a.split('.')[0])){f.push(['f',`${P}: zeigt ein Bauteil oder einen Raum, den es nicht mehr gibt.`,S.id]);continue}
  let q=null;try{q=C.renderVP(v)}catch(e){}if(!q||(q.inner.match(/<(path|line|poly|rect|circle|text|image)/g)||[]).length<3)f.push(['f',`${P}: Ansicht «${C.vpTitle(v)}» ist leer.`,S.id])}
 try{for(const t of C.planausgabe.pruefen(S).f)if(!/Keine Ansicht/.test(t)&&!(!inhalt&&/Massstab/.test(t)))f.push(['f',`${P}: ${t}`,S.id])}catch(e){}
 // Detailpläne teilen sich vor jeder Ausgabe selbst neu auf (mod/blattpass): nur melden, was danach bleibt
 try{const m=C.blattpass.selbst(S)?[]:C.blattpass.mass(S).o;if(m.length)r.push(['w',`${P}: ${m.map(q=>q[1]).join(', ')}`,S.id])}catch(e){}
 return{f,r}}
// Live-Prüfung für alle Geschosse (einige Regeln rechnen nur das offene)
function live(lv){const cur=C.M.cur,o=[];try{C.M.cur=lv;for(const f of H.checks)try{o.push(...(f()||[]))}catch(e){console.warn('schluss',e)}}finally{C.M.cur=cur}return o}
function kern(){const alt=H.checks,chk=C.CHK;let o=[];try{H.checks=[];C.checks();o=C.CHK.slice()}finally{H.checks=alt;C.CHK=chk}return o}

/* ================= Ablauf ================= */
// renderVP zeichnet in dasselbe SVG wie der Plan am Bildschirm: danach steht wieder, was vorher dort war
const ohneSpur=f=>{const k=[...C.svg.childNodes];try{return f()}finally{C.svg.replaceChildren(...k)}};
let R=null,LAUF=null;// R letztes Ergebnis {M,v,zeit,ms,P:[{g,n,L}]}
const alt=()=>!R||R.M!==C.M||R.v!==C.VER;
const pause=()=>new Promise(r=>{let z=0;const f=()=>{if(!z){z=1;r()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,60)});
const S3=()=>C.symbole3||{};
async function kontrolle(){if(LAUF)return LAUF;return LAUF=(async()=>{const M=C.M,v=C.VER,t0=performance.now(),P=[],add=(g,n,L)=>P.push({g,n,L}),schritt=async t=>{FORT=t;zeichnen();await pause();if(C.M!==M||C.VER!==v)throw 0};
 try{await schritt('Wände und Treppen');const K=koerper(),W=waende(K);add('Zeichnung','Wände überschneiden sich nicht',W.X);add('Zeichnung','Treppen sind frei',treppen(K));add('Zeichnung','Nichts liegt doppelt',doppelt(W.D));
  await schritt('Masse');add('Masse','Gesetzte Masse enden an einem Bauteil',massEnden(K));await schritt('Vermassung');add('Masse','Vermassung reicht zum Bauen (1:50)',massFehlt());
  const Z=[...C.listen.LISTS.tuer.rows(),...C.listen.LISTS.fenster.rows()],pl=[],fen=[];for(const l of M.levels){await schritt('Türen und Fenster '+l.name);if(M.walls.some(w=>w.lv===l.id))pl.push(...ohneSpur(()=>planGegenListe(l.id,Z,fen)))}
  if(fen.length){await schritt('Fensternummern');pl.push(...ohneSpur(()=>fensterNummern(fen)))}
  add('Türen und Fenster','Plan und Liste stimmen überein',pl);add('Türen und Fenster','Nummern sind eindeutig',nummern(Z));
  const f=[],r=[];for(const S of C.sheets().slice()){await schritt('Plan '+S.nr);const b=ohneSpur(()=>blatt(S));f.push(...b.f);r.push(...b.r)}
  if(!C.sheets().length)f.push(['w','Noch kein Planblatt angelegt.',null]);add('Pläne','Blätter sind vollständig',f);add('Pläne','Zeichnungen liegen im Blattrahmen',r);
  await schritt('Regeln');let L=kern();const seen=new Set(),LL=[];for(const l of M.levels){await schritt('Regeln '+l.name);L.push(...live(l.id))}
  for(const c of L){if(!c||RAHMEN.test(c[1]))continue;const k=c[0]+'|'+c[1]+'|'+(c[2]||'');if(seen.has(k))continue;seen.add(k);LL.push(c)}
  L=(H.chkFilter||[]).reduce((l,f)=>f(l)||l,LL);const T=new Map([['Baurecht (BNO, BauV)',[]],['Brandschutz',[]],['Treppen',[]],['Belichtung und Raumhöhe',[]],['Pläne und Details',[]],['Bauteile und Geometrie',[]]]);
  for(const c of L){const t=/^Plan-Nr|^Fehlt für die Baueingabe/.test(c[1])?'Pläne und Details':C.pruefInfo.themaOf(c);if(!T.has(t))T.set(t,[]);if(c[0]!=='i')T.get(t).push(c)}for(const [n,l] of T)add('Regeln aus der Prüfung',n,l);
  R={M,v,zeit:new Date(),ms:Math.round(performance.now()-t0),P}}
 catch(e){if(e!==0){console.warn('Schlusskontrolle',e);FEHL=String(e&&e.message||e)}R=null}
 finally{LAUF=null;FORT='';if(C.M===M)C.renderPlan()}
 zeichnen();return R})()}
let FORT='',FEHL='';
const weg=c=>S3().quittiert?S3().quittiert(c):false;
const offen=p=>p.L.filter(c=>!weg(c)),stand=p=>{const L=offen(p);return L.some(c=>c[0]==='f')?'f':L.length?'w':'ok'};
const summe=()=>{const n={ok:0,w:0,f:0};if(R)for(const p of R.P)n[stand(p)]++;return n};
const satz=()=>{const n=summe();return n.f||n.w?[n.f?`${n.f} nicht bestanden`:'',n.w?`${n.w} prüfen`:'',`${n.ok} bestanden`].filter(Boolean).join(', '):`alle ${n.ok} Punkte bestanden`};

/* ================= Bericht rechts im Plan ================= */
{const s=document.createElement('style');s.textContent=`#sk{position:absolute;right:8px;top:8px;bottom:8px;width:370px;max-width:calc(100% - 16px);z-index:40;background:#fff;border:1px solid #c9ced6;border-radius:10px;box-shadow:0 6px 24px #0003;display:flex;flex-direction:column;font-size:12.5px;line-height:1.4;color:#1c2430}
#sk .skh{display:flex;align-items:center;gap:8px;padding:10px 12px 4px}#sk .skh b{font-size:14.5px;flex:1}#sk button{font:inherit;cursor:pointer}#sk .skz{padding:0 12px 8px;border-bottom:1px solid #e3e6ea}#sk .skl{flex:1;overflow:auto;padding:2px 12px 10px}
#sk h4{font-size:12px;color:#555;margin:12px 0 3px}#sk .skp{display:flex;gap:7px;padding:3px 0}#sk .skp i{font-style:normal;font-weight:700;width:14px;text-align:center}#sk .skp span{flex:1}#sk .skp em{font-style:normal;white-space:nowrap}
#sk .ok i,#sk .ok em{color:#0a7d2c}#sk .w>i,#sk .w>em{color:#a66d00}#sk .f>i,#sk .f>em{color:#c0182a}#sk .f>em,#sk .w>em{font-weight:600}
#sk .ske{display:flex;gap:6px;margin:0 0 4px 21px;padding:5px 6px 5px 8px;border-radius:6px;background:#f5f6f8;cursor:pointer}#sk .ske:hover{background:#e9eef6}#sk .ske>div{flex:1}#sk .ske button{border:1px solid #bbb;background:#fff;border-radius:6px;padding:1px 7px;align-self:flex-start}#sk .ske button:hover{border-color:var(--akzent,#0a84ff);color:var(--akzent,#0a84ff)}#sk .ske .skb{display:inline-block;margin:4px 4px 0 0}
#sk .skf{display:flex;gap:6px;padding:8px 12px;border-top:1px solid #e3e6ea}@media print{#sk{display:none!important}}`;document.head.appendChild(s)}
const ART={ok:['✓','bestanden'],w:['!','prüfen'],f:['✕','nicht bestanden']};
const fixe=c=>(C.hgFix||[]).filter(F=>F[0].test(c[1]));
let AUF=false;
function zeichnen(){status();let d=$('#sk');if(!AUF){if(d)d.remove();return}if(!d){d=document.createElement('div');d.id='sk';$('#plan').appendChild(d);for(const e of ['pointerdown','pointerup','pointermove','wheel','dblclick','contextmenu'])d.addEventListener(e,x=>x.stopPropagation());d.addEventListener('click',klick)}
 const roll=d.querySelector('.skl')?.scrollTop||0;let h='',z;
 if(LAUF)z=`Prüft: ${esc(FORT)} …`;else if(!R)z=FEHL?'Abgebrochen: '+esc(FEHL):'Die Zeichnung hat sich während der Kontrolle geändert. Bitte neu prüfen.';
 else{z=`<b>${esc(satz())}</b><br>${alt()?'<span style="color:#a66d00">Seither wurde gezeichnet. Für den neuen Stand neu prüfen.</span>':'Stand '+R.zeit.toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'})+'. Eintrag anklicken zeigt die Stelle, ✓ hakt ihn ab.'}`;
  let g='';R.P.forEach((p,i)=>{if(p.g!==g){g=p.g;h+=`<h4>${esc(g)}</h4>`}const s=stand(p),L=offen(p),n=p.L.length-L.length;h+=`<div class="skp ${s}" data-skp="${i}"><i>${ART[s][0]}</i><span>${esc(p.n)}${n?` <small style="color:#777">(${n} abgehakt)</small>`:''}</span><em>${ART[s][1]}</em></div>`;
   p.L.forEach((c,k)=>{if(weg(c))return;h+=`<div class="ske" data-ske="${i}:${k}"><div>${esc(c[1])}${alt()?'':fixe(c).map((F,m)=>`<br><button class="skb" data-skfix="${m}">Beheben: ${esc(F[1])}</button>`).join('')}</div>${S3().abhaken?'<button data-skok title="Geprüft, so gewollt: abhaken">✓</button>':''}</div>`})})}
 d.innerHTML=`<div class="skh"><b>Schlusskontrolle</b><button class="ib" data-skx title="Schliessen">×</button></div><div class="skz">${z}</div><div class="skl">${h}</div><div class="skf"><button class="ib" data-skneu${LAUF?' disabled':''}>Neu prüfen</button><button class="ib" data-skdr${R&&!LAUF?'':' disabled'}>Bericht drucken</button><button class="ib" data-skpb title="Alle Meldungen der laufenden Prüfung (Baurecht, Brandschutz, SIA) mit Quelle drucken oder als PDF speichern">Prüfbericht drucken</button></div>`;d.querySelector('.skl').scrollTop=roll}
function klick(e){const t=e.target;if(t.closest('[data-skx]')){AUF=false;zeichnen();return}if(t.closest('[data-skneu]')){starten();return}if(t.closest('[data-skdr]')){drucken();return}if(t.closest('[data-skpb]')){C.pruefInfo.bericht();return}/* mod:spalte */
 const q=t.closest('[data-ske]');if(!q||!R)return;const [i,k]=q.dataset.ske.split(':').map(Number),c=R.P[i].L[k];if(!c)return;
 if(t.closest('[data-skok]')){const war=!alt();S3().abhaken([c]);if(war)R.v=C.VER;zeichnen();return}
 const b=t.closest('[data-skfix]');if(b){const F=fixe(c)[+b.dataset.skfix];const r=F?C.beheben(F,c):null;if(r==null){C.say('Nicht automatisch behebbar.');return}C.say(r);starten();return}
 const S=C.sheets().find(s=>s.id===c[2]);if(S){C.M.curSheet=S.id;C.LPV.fit=false;C.LSEL=null;window.__cad.setView('layout');C.renderProps();C.pbUI();C.say(c[1]);return}
 const l=C.M.levels.find(l=>c[1].startsWith(l.name+': '));C.pruefInfo.zeige(l?[c[0],c[1].slice(l.name.length+2),c[2],c[3]]:c)}
function starten(){AUF=true;FEHL='';const p=kontrolle();zeichnen();return p}
function drucken(){const pk=(C.pkGet&&C.pkGet())||{},E=esc;let pb=$('#printbox');if(!pb){pb=document.createElement('div');pb.id='printbox';document.body.appendChild(pb)}let g='';
 pb.innerHTML=`<style>@page{size:A4 portrait;margin:15mm}#printbox .pr{font:10pt Arial,sans-serif;color:#000}#printbox h1{font-size:15pt;margin:0 0 2mm}#printbox h2{font-size:11pt;margin:5mm 0 1mm}#printbox p{margin:0 0 1mm}#printbox .z{display:flex;justify-content:space-between;border-bottom:.2mm solid #999;padding:1mm 0}#printbox li{font-size:9pt;margin:.6mm 0}</style><div class="pr" id="skrep"><h1>Schlusskontrolle ${E([pk.projnr,pk.projekt].filter(Boolean).join(' '))}</h1><p>${E(R.zeit.toLocaleDateString('de-CH'))}, ${E(satz())}${alt()?' (Zeichnung seither geändert)':''}</p>`+
  R.P.map(p=>{const s=stand(p),L=offen(p),k=p.g!==g?`<h2>${E(g=p.g)}</h2>`:'';return k+`<div class="z"><span>${E(p.n)}</span><b>${ART[s][1]}</b></div>${L.length?'<ul>'+L.map(c=>`<li>${E(c[1])}</li>`).join('')+'</ul>':''}`}).join('')+'</div>';
 setTimeout(()=>{try{window.print()}catch(e){C.say('Drucken ist hier gesperrt.')}},50)}

/* ================= Wo sie steht ================= */
// oben rechts in der Leiste, neben «Pläne ausgeben» (Knopf data-pb="sk:auf" in mod/oberflaeche.js)
H.pbClick.push(k=>{if(k!=='sk')return false;starten();return true});
// im Fenster «Pläne ausgeben …»: eine Zeile mit dem Ergebnis, bevor gedruckt wird
function status(){const o=$('#paList');if(!o||o.style.display==='none')return;const b=o.querySelector('[data-plx="pdf"]');let z=o.querySelector('#skz');if(!b){if(z)z.remove();return}
 if(!z){z=document.createElement('p');z.id='skz';z.className='sub';z.style.cssText='margin:10px 0 0';b.parentNode.before(z)}
 const n=summe(),t=LAUF?`Schlusskontrolle läuft: ${esc(FORT)} …`:R&&!alt()?`Schlusskontrolle: <b style="color:${n.f?'#c0182a':n.w?'#a66d00':'#0a7d2c'}">${esc(satz())}</b>${n.f||n.w?' <a href="#" data-skzeig>Bericht ansehen</a>':''}`:'';if(z.innerHTML!==t)z.innerHTML=t}
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('[data-skzeig]'))return;e.preventDefault();e.stopPropagation();$('#paList').style.display='none';AUF=true;zeichnen()},true);
{const da=o=>{status();if(o.style.display!=='none'&&o.querySelector('[data-plx="pdf"]')&&C.sheets().length&&alt()&&!LAUF&&o.dataset.skv!==String(C.VER)){o.dataset.skv=C.VER;kontrolle()}};
 const vor=()=>{const o=$('#paList');if(!o||o.dataset.sk)return;o.dataset.sk=1;new MutationObserver(()=>da(o)).observe(o,{childList:true,attributes:true,attributeFilter:['style']});da(o)};
 new MutationObserver(vor).observe(document.body,{childList:true});vor()}
H.refresh.push(()=>{if(AUF&&!LAUF)zeichnen()});
H.commands.push(s=>{if(!/^(schluss ?kontrolle|pläne (prüfen|kontrollieren))$/.test(s))return;starten();return'Schlusskontrolle läuft, der Bericht steht rechts.'});
C.schluss={kontrolle,starten,schnitt,get R(){return R},get offen(){return R?R.P.flatMap(p=>offen(p).map(c=>[p.n,...c])):[]},stand,summe};
