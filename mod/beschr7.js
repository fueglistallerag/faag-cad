// mod:beschr7 – Christian 21.12.2026 («Koten auf Terrasse unter den Platten», «Text liegt auch darunter», «bitte korrekt machen»):
// 1. Zeichenreihenfolge im Grundriss (auch 1:50/1:100, Planblatt, PDF/SVG – das Blatt übernimmt dieses SVG):
//    Flächen/Beläge zuunterst (direkt über den Raumflächen, unter den Wänden), dann die Bauteile, dann alle Beschriftungen
//    (Raumstempel, Texte, Koten, Masse, Gefällepfeile, Ablauf/NÜ/Speier, Änderungswolken, Prüfmarken) zuoberst, Griffe ganz oben.
//    Generisch nach dem Zeichnen (Haken planPost, läuft vor praezis): Module markieren Flächen mit data-flaeche="1",
//    eigene Beschriftungen mit data-beschr="1" – oder tragen einen CSS-Selektor in C.beschr7.flaeche / .beschr ein.
// 2. Kote auf Terrasse/Loggia = OK Belag an dieser Stelle (mit Gefälle aus mod/gefaelle6.js): Stempel der Terrasse (mod/huelle.js),
//    Höhenkote K (mod/gelaende.js). Von Hand eingetippte Gefälle-Koten gehen mit, wenn die Terrasse in der Höhe wandert
//    (EG verschoben, Geschosshöhe geändert im Register Grundlagen) – Stempel und Koten stimmen danach weiter überein.
// 3. Garage: Raum mit Garagentor (Einbauteil) oder Auto/Parkfeld darin heisst automatisch «Garage» (2 Autos/Parkfelder oder
//    Breite ≥ 5.50 m «Doppelgarage»), solange der Name nicht von Hand gesetzt ist (mod/raumname.js, Haken raumVorschlag).
//    Die AZ (mod/nachweise.js) erkennt den Raum am Namen und zieht ihn ab.
const C=window.CAD,H=C.HOOKS;
H.planPost=H.planPost||[];H.vorCommit=H.vorCommit||[];H.raumVorschlag=H.raumVorschlag||[];

/* ================= 1. Zeichenreihenfolge ================= */
const CFG={
 // Flächen: Terrassenbelag mit Plattenraster/Kies/Begrünung (mod/huelle.js) und seine Trefferfläche
 flaeche:['[data-flaeche]','g[clip-path^="url(#hucl_"]','g[data-terr]'],
 // Beschriftungen
 beschr:['[data-beschr]','text[data-tx^="r:"]','text[data-tx^="tn:"]','[data-g6]','[data-t3pf]','[data-t3l]','[data-t3h]','.pa-wolke',
  '[data-hk]','[data-pruef]','.hgmarks','[data-autodim]','[data-wsel]','g[data-winkel]'],
 // Griffe bleiben zuoberst (sonst lägen anklickbare Masse darüber)
 griff:['[data-grip]','.grip','[style*="cursor:move"]','[data-t3]','[data-g6g]','[data-dfg]','[data-dfm]']};
C.beschr7={cfg:CFG};
const topOf=(el,svg)=>{while(el&&el.parentNode&&el.parentNode!==svg)el=el.parentNode;return el&&el.parentNode===svg?el:null};
function ordnen(){const svg=C.svg;if(!svg||C.viewMode!=='plan')return;const kids=svg.children;if(!kids.length)return;
 const sammeln=sel=>{const s=new Set();for(const e of svg.querySelectorAll(sel.join(','))){const t=topOf(e,svg);if(t&&t.tagName!=='defs')s.add(t)}return s};
 const fl=sammeln(CFG.flaeche),bs=sammeln(CFG.beschr),gr=sammeln(CFG.griff);
 // Texte und Massketten des Kerns (oberste Ebene, data-id TX… bzw. D…)
 for(const e of kids){const id=e.getAttribute('data-id');if(!id)continue;if(e.tagName==='text'&&id.startsWith('TX'))bs.add(e);else if(e.tagName==='g'&&id[0]==='D'&&C.kindOf(id)==='dim')bs.add(e)}
 for(const e of fl){bs.delete(e);gr.delete(e)}for(const e of gr)bs.delete(e);
 // a) Flächen direkt nach den Raumflächen (vor Unterlage und Wänden)
 if(fl.size){let anc=null,bg=null;for(const e of kids){if(!bg&&e.tagName==='rect')bg=e;if(e.tagName==='polygon'&&(e.getAttribute('data-id')||'')[0]==='R'&&C.kindOf(e.getAttribute('data-id'))==='room')anc=e}anc=anc||bg;
  const ref=anc?anc.nextSibling:svg.firstChild;for(const e of [...kids].filter(x=>fl.has(x)))svg.insertBefore(e,ref)}
 // b) Beschriftungen ans Ende, Griffe danach (Reihenfolge untereinander bleibt)
 const L=[...kids],bL=L.filter(x=>bs.has(x)),gL=L.filter(x=>gr.has(x));
 for(const e of bL)svg.appendChild(e);for(const e of gL)svg.appendChild(e);
 daFrei(svg,bL)}
// «DA» neben dem Ablaufsymbol: liegt eine Kote oder ein anderer Text darauf, rechts → links → oben → unten ausweichen
function daFrei(svg,bL){const T=[];for(const g of bL)for(const t of (g.tagName==='text'?[g]:g.querySelectorAll('text')))T.push(t);
 const da=T.filter(t=>t.textContent.trim()==='DA');if(!da.length)return;const s=C.pv.s,box=t=>t.getBoundingClientRect(),ov=(a,b)=>a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5;
 const hin=T.filter(t=>!da.includes(t)).map(box).filter(r=>r.width>0),RL=C.ruhelage,alt=RL.lesen('da'),neu=[];/* mod:ruhelage gleiche Seite bei jedem Zoom */
 for(const [nr,t] of da.entries()){const x0=+t.getAttribute('x'),y0=+t.getAttribute('y');if(!isFinite(x0)||!isFinite(y0))continue;const sx=x0-.2*s,sy=y0-.06*s,fs=+t.getAttribute('font-size')||8,g=.2*s;
  const K=[[x0,y0,'start'],[sx-g,y0,'end'],[sx,sy-g-fs*.25,'middle'],[sx,sy+g+fs*.85,'middle']];
  const a0=t.getAttribute('text-anchor');let ok=false;
  for(const [i,[x,y,a]] of K.entries()){if(alt&&alt[nr]!=null&&alt[nr]>=0&&i!==alt[nr])continue;t.setAttribute('x',x.toFixed(1));t.setAttribute('y',y.toFixed(1));t.setAttribute('text-anchor',a);const r=box(t);if(alt&&alt[nr]===i||!hin.some(h=>ov(r,h))){hin.push(r);ok=true;neu[nr]=i;break}}
  if(!ok){t.setAttribute('x',x0);t.setAttribute('y',y0);if(a0)t.setAttribute('text-anchor',a0);else t.removeAttribute('text-anchor');neu[nr]=-1}}
 if(!alt)RL.merken('da',neu)}
H.planPost.unshift(()=>{try{ordnen()}catch(e){console.warn('beschr7',e)}});
C.beschr7.ordnen=ordnen;

/* ================= 2. Kote = OK Belag ================= */
const ana=()=>{try{return C.huelle&&C.huelle.ana()}catch(e){return null}};
function terrAt(lv,p){const A=ana();if(!A||!p)return null;const k=A.at(p);if(k<0)return null;for(const t of A.terr)if(t.hi.id===lv&&t.deck[k])return t;return null}
// Höhe OK Belag (Modell-z) einer Terrasse im Punkt p – mit Gefälle die echte Höhe dort
function okBelag(t,p){if(!t)return null;try{if(C.gef6&&p){const z=C.gef6.z(t,p);if(isFinite(z))return z}}catch(e){}return t.ok}
C.okBelag=okBelag;
C.koteBelag=(lv,p)=>{const t=terrAt(lv,p);return t?{z:okBelag(t,p),t:'OK Belag'}:null};
C.beschr7.terrAt=terrAt;
// Eingetippte Gefälle-Koten (absolute Höhen in g6.z0 / g6.f[i].z) wandern mit der Terrasse mit
function koteMit(){if(!(C.M.terrasse||[]).some(e=>(e.t3||[]).some(q=>q&&q.g6)))return;/* mod:tempo ohne eingetippte Koten nichts zu tun */const A=ana();if(!A||!C.t3)return;
 for(const t of A.terr){let en=null;try{en=C.t3.ent(t,false)}catch(e){}const s=en&&en.g6;if(!s)continue;
  const hat=s.z0!=null||(s.f||[]).some(f=>f&&f.z!=null);if(!hat){delete s.zr;continue}
  if(s.zr==null||!isFinite(+s.zr)){s.zr=t.ok;continue}
  const d=Math.round((t.ok-s.zr)*1e5)/1e5;if(Math.abs(d)<1e-5)continue;
  const r=v=>Math.round((+v+d)*1e5)/1e5;if(s.z0!=null&&isFinite(+s.z0))s.z0=r(s.z0);for(const f of s.f||[])if(f&&f.z!=null&&isFinite(+f.z))f.z=r(f.z);s.zr=t.ok}}
H.vorCommit.push(()=>{try{koteMit()}catch(e){console.warn('beschr7',e)}});
H.start.push(()=>{try{koteMit()}catch(e){}});

/* ================= 3. Garage erkennen ================= */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function bdDist(p,poly){let m=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],v=sub(b,a),l2=dot(v,v)||1e-12,t=Math.max(0,Math.min(1,dot(sub(p,a),v)/l2));m=Math.min(m,Math.hypot(p[0]-a[0]-v[0]*t,p[1]-a[1]-v[1]*t))}return m}
function tor(r){for(const o of C.M.open||[]){if(o.ea!=='garage'||o.ab)continue;const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==r.lv)continue;
  let I;try{I=C.infC.get(w.id)||C.info(w)}catch(e){continue}if(!I)continue;
  for(const t of [o.t,o.t+(o.w||0)/2]){const q=C.pt(I,t,0);if(bdDist(q,r.poly)<(I.T||.3)/2+.12)return true}}return false}
function mitte(e){try{const Z=C.SYMB,[w,d]=Z.symSize(e),X=Z.symXf(e);return X([w/2,d/2])}catch(x){return e.p}}
function autos(r){let pw=0,pp=0;for(const e of C.M.symb||[]){if(e.lv!==r.lv||e.ab||!e.p)continue;
  if(C.autos?C.autos.ist(e.s):/^fz_(pw|klein)$/.test(e.s)){if(C.inPoly(mitte(e),r.poly))pw++}
  else if(e.s==='pp'&&e.pt!=='moto'){if(C.inPoly(mitte(e),r.poly))pp+=Math.max(1,Math.round(+e.n||1))}}
 return Math.max(pw,pp)}
// Breite = kurze Seite des flächengleichen Rechtecks (wie mod/raumname.js «Gang»)
function breite(r){const A=Math.abs(C.polyArea(r.poly));let P=0;for(let i=0;i<r.poly.length;i++){const a=r.poly[i],b=r.poly[(i+1)%r.poly.length];P+=Math.hypot(b[0]-a[0],b[1]-a[1])}
 const s=P/2,dis=s*s-4*A;return dis>0?(s-Math.sqrt(dis))/2:s/2}
function garage(r){if(!r||!r.poly||r.poly.length<3)return null;const n=autos(r);if(!n&&!tor(r))return null;return n>=2||breite(r)>=5.5-1e-6?'Doppelgarage':'Garage'}
H.raumVorschlag.push(garage);
C.beschr7.garage=garage;
