// mod:badplatz – Platz im Bad (Christian 26.12.2026: «in der Nasszelle sollte sicher noch eine Fehlermeldung kommen, dass es keinen Platz hat»).
// Meldet mit Mass, was fehlt; keine Sperre, am Modell ändert sich nichts. Je Sachverhalt eine Meldung:
//  1. Apparat steht im anderen (z. B. WC in der Dusche).
//  2. Neben dem WC: mindestens 40 cm ab Achse, üblich 45 (Christian 26.12.2026), bis Lavabo, Glaswand, Wand, Waschmaschine; reicht es beidseits nicht, eine Meldung. Neben dem Lavabo: 15 cm bis Glaswand, Badewanne oder Wand
//     (ganz an der Wand = Nische, gilt als gewollt). Büromass: kleinste gebaute Abstände in den Büroplänen 617 (40.5 ab WC-Achse, 16 bis Glas) und 597 (41).
//  3. Davor: 60 cm vor WC, Lavabo, Badewanne und am Einstieg der Dusche (Annahme; 617 hat 65 am Glas vorbei), 60 cm hinter der Tür.
// Nicht hier: Tür schlägt an einen Apparat (mod/aufschlag.js), Apparat in der Wand (mod/raumeinheit.js, wandmoebel.js), Rollstuhl-Flächen nach SIA 500
// (mod/rollstuhl.js) – meldet jene Prüfung die Fläche vor demselben Apparat schon, schweigt diese.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
export const MASS={wc:.40,wcUeblich:.45,lv:.15,vor:.60};
const T=.005,sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const Q1='Büromass (kleinste Abstände in 597 und 617)',QW='Büromass: üblich 45 cm, mindestens 40 cm ab Achse',Q2='Annahme Büro: 60 cm Bewegungsfläche';
const NAME={wc:'WC',lv:'Lavabo',du:'Dusche',wa:'Badewanne'},IN={wc:'im WC',lv:'im Lavabo',du:'in der Dusche',wa:'in der Badewanne'};
const KEIN=/^(pp|velo|rw|da|ah|speier|ba|kb|ks)/;
const art=s=>s&&s.s?C.ausst.art(s):'';
const cm=v=>String(Math.round(v*200)/2);
const raum=e=>C.M.rooms.find(r=>r.lv===e.lv&&r.poly&&r.poly.length>2&&C.inPoly(e.p,r.vwBase||r.poly));
function lokal(e){const X=Z.symXf(e),o=X([0,0]),ax=sub(X([1,0]),o),ay=sub(X([0,1]),o);return p=>{const d=sub(p,o);return[dot(d,ax),dot(d,ay)]}}
const ring=P=>P.map((a,i)=>[a,P[(i+1)%P.length]]);
// Strecke auf den Streifen lo ≤ Achse k ≤ hi beschnitten
function streifen([a,b],k,lo,hi){const d=b[k]-a[k];let t0=0,t1=1;if(Math.abs(d)<1e-9){if(a[k]<lo||a[k]>hi)return null}else{const u=(lo-a[k])/d,v=(hi-a[k])/d;t0=Math.max(0,Math.min(u,v));t1=Math.min(1,Math.max(u,v));if(t1-t0<1e-9)return null}
 const q=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return[q(t0),q(t1)]}
// nächstes Hindernis ab der Linie «Achse n = von» in Richtung s (±1), im Streifen lo..hi der anderen Achse
function nah(L,O,n,s,von,lo,hi){let b={g:9,o:null,y:0};for(const o of O)for(const e of o.seg){const c=streifen(e.map(L),1-n,lo,hi);if(!c)continue;const G=c.map(p=>(p[n]-von)*s),g=Math.min(...G);if(g>-T&&g<b.g-1e-6)b={g:Math.max(0,g),o,y:c[G.indexOf(g)][1-n]}}return b}
// Abstand neben dem Apparat (s = -1/1), gemessen der Wand entlang; WC, Bidet und Urinal ab Achse. Gleiche Zahl für Prüfung und Masslinie (mod/apmass.js).
// Der Spülkasten steckt in der Vorwand und zählt nicht: sonst gälte das Ende der eigenen Vorwand als Wand daneben.
// y = Tiefe, auf der die Masslinie liegt: vorne am Apparat, neben einer schrägen Wand an der engsten Stelle
const abAchse=e=>art(e)==='wc'||/^(bidet|urinal)/.test(e.s);
const seitlich=(e,s,O)=>{const [w,d]=Z.symSize(e),L=lokal(e),von=abAchse(e)?w/2:s<0?0:w,q=nah(L,O,0,s,von,Math.min(d-.1,Math.max(.1,C.raumname.einTiefe(e)+.03)),d),v=d-.06,k=q.o&&nah(L,[q.o],0,s,von,v-.005,v+.005);return{...q,s,von,y:k&&k.o&&Math.abs(k.g-q.g)<.002?v:q.y}};
const seite=(e,s,r)=>seitlich(e,s,hindernisse(r).filter(o=>o.id!==e.id));
// tiefste freie Fläche von 60 cm Breite vor der Front a..b
function front(L,O,n,s,von,a,b){const w=Math.min(MASS.vor,b-a);let best={g:-1,o:null};for(let x=a;x<=b-w+1e-6;x+=.05){const q=nah(L,O,n,s,von,x+.01,x+w-.01);if(q.g>best.g)best=q}return best}
function schnitt(P,Q){let R=P;const fl=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-p[1]*q[0]},0),g=Math.sign(fl(Q))||1;
 for(let i=0;i<Q.length&&R.length;i++){const a=Q[i],e=sub(Q[(i+1)%Q.length],a),f=q=>g*(e[0]*(q[1]-a[1])-e[1]*(q[0]-a[0])),N=[];for(let j=0;j<R.length;j++){const p=R[j],q=R[(j+1)%R.length],x=f(p),y=f(q);if(x>=0)N.push(p);if(x*y<0){const t=x/(x-y);N.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}R=N}return R}

function hindernisse(r){const sy=new Map((C.M.symb||[]).map(s=>[s.id,s])),out=[{id:'',name:'Wand',wand:1,seg:ring(r.poly)}];
 for(const h of C.aufschlag.obstacles(r.lv)){const s=sy.get(h.id);if(!schnittRaum(h.poly,r))continue;
  if(s){const S=Z.SYM[s.s],a=art(s);if(s.ab||!S||KEIN.test(s.s)||S.g==='Umgebung'||C.symbole3&&C.symbole3.lose(s))continue;
   if(a==='du'){if(s.s==='dusche'&&!s.ein){const X=Z.symXf(s),[w,d]=Z.symSize(s);out.push({id:s.id,art:a,name:'Glaswand',seg:[[X([w,0]),X([w,d])]]})}continue}// der Duschboden ist frei begehbar
   out.push({id:s.id,art:a,name:NAME[a]||String(h.name).split(/[,(]| \d/)[0].trim(),seg:ring(h.poly)});continue}
  out.push({id:h.id,name:h.name,seg:ring(h.poly)})}
 return out}
const schnittRaum=(P,r)=>P.some(p=>C.inPoly(p,r.poly))||C.inPoly(P.reduce((a,p)=>[a[0]+p[0]/P.length,a[1]+p[1]/P.length],[0,0]),r.poly);
const nr=o=>C.on?C.on(o):o.nr||o.id;

function pruefeRaum(r){const A=(C.M.symb||[]).filter(e=>e.lv===r.lv&&e.p&&!e.ab&&NAME[art(e)]&&raum(e)===r);if(!A.length)return[];
 const lv=C.lvOf(r.lv),wo=(lv?lv.name+' ':'')+(r.name||'Bad')+': ',out=[],O=hindernisse(r),paar=new Set(),key=(a,b)=>[a,b].sort().join('|');
 const box=new Map(A.map(e=>[e.id,Z.geoS(e).box])),rs=C.rollstuhl&&(C.rollstuhl.an||C.sia500&&C.sia500())?new Set(C.rollstuhl.flaechen(r.lv).filter(x=>!x.ok).map(x=>x.id)):new Set();
 // 1. ineinander
 for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){let a=A[i],b=A[j];if(a.s===b.s)continue;/* gleiche Apparate: mod/schluss.js */if(art(a)==='du'||art(a)==='wa'&&art(b)!=='du')[a,b]=[b,a];
  const R=schnitt(box.get(a.id),box.get(b.id));if(R.length<3)continue;const L=lokal(b),P=R.map(L),t=Math.min(...[0,1].map(k=>Math.max(...P.map(p=>p[k]))-Math.min(...P.map(p=>p[k]))));if(t<.02)continue;
  paar.add(key(a.id,b.id));out.push(['f',`${wo}Zu wenig Platz, ${NAME[art(a)]} steht ${cm(t)} cm ${IN[art(b)]}.`,a.id,'Plausibilität (Apparate stehen ineinander)'])}
 const ohne=e=>O.filter(o=>o.id!==e.id&&!paar.has(key(o.id,e.id)));
 for(const e of A){const a=art(e),[w,d]=Z.symSize(e),L=lokal(e),H0=ohne(e);
  // 2. seitlich
  const [ql,qr]=a==='wc'?[-1,1].map(s=>seitlich(e,s,H0)):[];
  if(ql&&ql.o&&qr.o&&ql.g+qr.g<2*MASS.wc-T){const n=q=>q.o.wand?'Wand':'«'+q.o.name+'»',g=ql.g+qr.g;for(const q of [ql,qr])if(q.o.id&&q.o.art!=='du')paar.add(key(e.id,q.o.id));
   out.push(['w',`${wo}Zu wenig Platz neben dem WC: zwischen ${n(ql)} und ${n(qr)} sind es ${cm(g)} cm, mindestens ${cm(2*MASS.wc)} cm (je ${cm(MASS.wc)} cm ab Achse, üblich ${cm(MASS.wcUeblich)}), es fehlen ${cm(2*MASS.wc-g)} cm.`,e.id,QW])}
  else if(a==='wc'||a==='lv')for(const s of [-1,1]){const F=a==='wc'?H0:H0.filter(o=>o.wand||o.art==='du'||o.art==='wa'),q=seitlich(e,s,F),m=MASS[a];
   if(!q.o||q.g>=m-T||a==='lv'&&q.o.wand&&q.g<.01)continue;if(q.o.id&&paar.has(key(e.id,q.o.id)))continue;if(q.o.id&&q.o.art!=='du')paar.add(key(e.id,q.o.id));
   out.push(['w',`${wo}Zu wenig Platz neben ${a==='wc'?'dem WC':'dem Lavabo'} bis ${q.o.wand?'zur Wand':'«'+q.o.name+'»'}: ${cm(q.g)} cm${a==='wc'?' ab Achse, mindestens '+cm(m)+' cm (üblich '+cm(MASS.wcUeblich)+')':', üblich '+cm(m)+' cm'}, es fehlen ${cm(m-q.g)} cm.`,e.id,a==='wc'?QW:Q1])}
  // 3. davor
  if(rs.has(e.id))continue;let q;const V=ohne(e);
  if(a==='wc'||a==='lv')q=nah(L,V,1,1,d,Math.min(.05,w/4),w-Math.min(.05,w/4));
  else{q=front(L,V,1,1,d,0,w);if(a==='du'&&e.s==='dusche'){const z=front(L,V,0,-1,0,0,d);if(z.g>q.g)q=z}}
  if(q.o&&q.g<MASS.vor-T)out.push(['w',`${wo}Zu wenig Platz ${a==='du'?'am Einstieg der Dusche':'vor '+(a==='wa'?'der Badewanne':'dem '+NAME[a])} bis ${q.o.wand?'zur Wand':'«'+q.o.name+'»'}: ${cm(q.g)} cm, nötig ${cm(MASS.vor)} cm, es fehlen ${cm(MASS.vor-q.g)} cm.`,e.id,Q2])}
 // 4. hinter der Tür; geht sie in den Raum auf, prüft es mod/aufschlag.js
 for(const o of C.M.open){if(o.kind!=='tuer'||o.ab||o.art||o.ea==='garage')continue;const W=C.M.walls.find(x=>x.id===o.wall);if(!W||W.lv!==r.lv)continue;const I=C.infC.get(W.id)||C.info(W),n=I.ly.length;
  for(const [f,s] of [[I.d[0],1],[I.d[n],-1]]){if(!C.inPoly(C.pt(I,o.t,f+s*.1),r.poly))continue;const dreh=!(o.oa==='s'||/schiebe|HS/i.test(o.tpl||''));if(dreh&&(o.swing==='in'?1:-1)===s)continue;
   const p0=C.pt(I,o.t-o.w/2,f),L=p=>{const d=sub(p,p0);return[dot(d,I.u),dot(d,I.n)*s]},q=front(L,O.filter(x=>!x.wand),1,1,0,0,o.w);
   if(q.o&&q.g<MASS.vor-T)out.push(['w',`${wo}Zu wenig Platz hinter ${nr(o)} bis «${q.o.name}»: ${cm(q.g)} cm, nötig ${cm(MASS.vor)} cm, es fehlen ${cm(MASS.vor-q.g)} cm.`,o.id,Q2])}}
 return out}
export function pruefen(){const M=C.M,o=[];if(!M||!C.ausst||!(M.symb||[]).length)return o;C.joints();for(const r of M.rooms||[])if(r.poly&&r.poly.length>2)try{o.push(...pruefeRaum(r))}catch(e){console.warn('badplatz',e)}return o}
H.checks.push(pruefen);
// beim Setzen gleich sagen, was fehlt
H.symGesetzt=H.symGesetzt||[];H.symGesetzt.push(e=>{if(!NAME[art(e)])return'';C.joints();if(C.apmass)C.apmass.nachSetzen(e);const r=raum(e),m=r&&pruefeRaum(r).find(c=>c[2]===e.id);return m?' '+m[1]:''});
C.badplatz={pruefen,pruefeRaum,MASS,seite,abAchse,raum};
