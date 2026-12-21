// mod:ug6 – Rückmeldungen Christian 21.12.2026 (nachmittags)
// 1. Leeres Untergeschoss: das Geschoss darüber erscheint grau als Unterlage (Wände gefüllt, wie ein Bestandesplan), oben im Plan
//    «Wände übernehmen»: die Aussenwände darüber kommen als UG-Wände in Beton (Typ «UG-Wand BE 25 / SA / XPS 22»), aussen bündig
//    mit der Fassade darüber, Ecken neu verschnitten. Mit dem Rechtsklick auf die graue Unterlage (mod/symbole3.js) geht es weiterhin
//    wandweise. «+ Geschoss darunter» (mod/phasen2.js) legt das UG leer an.
// 3. Raumstempel frei von Türbögen, Apparaten, Möbeln, Treppen und anderen Stempeln: liegt der Stempel darauf, rückt er an den
//    nächsten freien Punkt im Raum (nur die Darstellung, das Modell bleibt). Ein Raum pro Feld: mod/raum5.js.
// 4. Loggia/Balkon/Terrasse als Raum gezeichnet (Name), über dem Erdgeschoss: offene Kanten (keine Wand) ohne Absturzsicherung =
//    Fehler SIA 358 mit Marke; Schnellkorrektur «Brüstung massiv», «Glasgeländer», «Staketen» (nie automatisch). Die Vorderkante
//    (Deckenstirn) wird als durchgezogene Linie gezeichnet. Die Terrassenprüfung (mod/gelaender.js) bekommt dieselben drei Knöpfe.
// 5. Massketten: dieselbe automatische Kette nur einmal; eine automatische Kette, die eine eigene Kette (Mass-Werkzeug) wiederholt,
//    fällt weg. (Teilmasse aus gerundeten Punkten, Gesamtmass ohne zweites fast gleiches: im Kern/mod/masse3.js.)
// 6. Linke Spalte breiter, solange «Wand zusammenstellen» offen ist (ohne Umbruch); die Zeichnung bleibt dabei am Bildschirm stehen.
const C=window.CAD,H=C.HOOKS;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const r4=v=>Math.round(v*1e5)/1e5,esc=s=>C.esc(String(s??'')),f2=v=>(+v).toFixed(2);
const $=s=>document.querySelector(s);
H.planPost=H.planPost||[];H.planUnder=H.planUnder||[];

/* ================= 6. Linke Spalte breiter (Wand zusammenstellen) ================= */
{const st=document.createElement('style');st.textContent=
 /* nur solange «Wand zusammenstellen» offen ist (Werkzeug Wand oder Wand gewählt), sonst bleibt die Spalte schmal */
 /* nur solange «Wand zusammenstellen» offen ist (Werkzeug Wand oder Wand gewählt); kein Menü über dem Plan (Test 133) */
 'html body.ug6breit #app{grid-template-columns:236px minmax(0,1fr) var(--sw,250px)!important}'+
 '#ug6bar{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #cfd6de;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.12);padding:6px 8px 6px 12px;font-size:12.5px;color:#333;white-space:nowrap}'+
 '#ug6bar button{font:inherit;font-size:12.5px;border:0;border-radius:7px;padding:5px 10px;cursor:pointer;background:var(--akzent,#0a84ff);color:#fff}#ug6bar button.sek{background:#fff;color:var(--akzent,#0a84ff);border:1px solid #cfd6de}';
 document.head.appendChild(st)}

// Die Ansicht rückt im selben Augenblick nach (wie mod/oberflaeche.js bei der rechten Spalte): die Zeichnung bleibt am Bildschirm stehen
function breit(){const on=!!document.querySelector('#pb.kzon #topt .bk'),B=document.body;if(B.classList.contains('ug6breit')===on)return;
 const v=$('#view'),r0=v&&v.getBoundingClientRect();B.classList.toggle('ug6breit',on);const r1=v&&v.getBoundingClientRect();
 const pv=C.pv;if(!r0||!r1||!pv||!pv.s||C.viewMode!=='plan')return;const dx=(r1.left-r0.left)+(r1.width-r0.width)/2;if(Math.abs(dx)<.5)return;
 const A=[pv.cx,pv.cy],a=C.W2S(A),ex=C.W2S([A[0]+1,A[1]]),ey=C.W2S([A[0],A[1]+1]),j=[[ex[0]-a[0],ey[0]-a[0]],[ex[1]-a[1],ey[1]-a[1]]],det=j[0][0]*j[1][1]-j[0][1]*j[1][0];if(Math.abs(det)<1e-9)return;
 pv.cx+=(j[1][1]*dx)/det;pv.cy+=(-j[1][0]*dx)/det;C.renderPlan()}
H.start.push(()=>{const pb=$('#pb');if(pb)new MutationObserver(breit).observe(pb,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});breit()});

/* ================= 1. Leeres Untergeschoss ================= */
const wallsOf=lv=>C.M.walls.filter(w=>w.lv===lv&&!w.bg);
const isAW=w=>{const T=C.WT[w.type]||{};return /^AW/.test(w.type||'')||!!T.aw||(T.layers||[]).some(l=>l[0]==='daemm')};
// Quelle: leeres Geschoss unter Terrain (oder leeres Geschoss ohne Geschoss darunter) → Geschoss darüber mit Wänden
function quelle(lv){const M=C.M,i=M.levels.findIndex(l=>l.id===lv);if(i<0||wallsOf(lv).length)return null;const L=M.levels[i];
 const below=i>0?M.levels[i-1]:null;if(below&&wallsOf(below.id).length)return null;const up=M.levels[i+1];if(!up||!wallsOf(up.id).length)return null;
 return (L.z||0)<-.01||!below?up:null}
const ugTyp=()=>C.WT.AWU?'AWU':C.WT.FAE597?'FAE597':Object.keys(C.WT).find(k=>(C.WT[k].layers||[])[0]&&C.WT[k].layers[0][0]==='beton'&&C.WT[k].layers.some(l=>l[0]==='daemm'))||'AW38';
// Aussenwände von src als Betonwände ins Geschoss lv: Aussenseite bündig, Ecken über die neuen Achsen geschnitten
function uebernehmen(lv,src){const M=C.M,typ=ugTyp(),T1=C.WT[typ].layers.reduce((s,l)=>s+l[1],0);
 const ws=wallsOf(src.id).filter(w=>isAW(w)&&!w.arc&&!w.ab);if(!ws.length)return 'Keine Aussenwände in «'+src.name+'».';
 // Innenseite: Mittelpunkt der Aussenwände (Grundriss geschlossen genug für Wohnbau)
 let cx=0,cy=0;for(const w of ws){cx+=w.a[0]+w.b[0];cy+=w.a[1]+w.b[1]}const cen=[cx/ws.length/2,cy/ws.length/2];
 const L=ws.map(w=>{const I=C.info(w);let a=w.a,b=w.b,n=I.n;const innen=dot(sub(cen,mul(add(a,b),.5)),n)>0;
  // neue Achse: Aussenfläche bleibt (±T/2), Beton innen; Richtung so, dass die erste Schicht (Beton) innen liegt
  if(!innen){[a,b]=[b,a];n=mul(n,-1)}const off=(T1-I.T)/2,sh=mul(n,off);return{w,a:add(a,sh),b:add(b,sh),a0:a,b0:b}});
 const hit=(P,Q)=>{const r=sub(P.b,P.a),s=sub(Q.b,Q.a),d=cr(r,s);if(Math.abs(d)<1e-9)return null;const t=cr(sub(Q.a,P.a),s)/d;return add(P.a,mul(r,t))};
 for(const P of L)for(const k of ['a','b']){const e=P[k+'0'];const Q=L.find(q=>q!==P&&(len(sub(q.a0,e))<.005||len(sub(q.b0,e))<.005));if(!Q)continue;const x=hit(P,Q);if(x&&len(sub(x,P[k]))<1)P[k]=x}
 let n=0;for(const P of L){if(M.walls.some(x=>x.lv===lv&&len(sub(x.a,P.a))<.005&&len(sub(x.b,P.b))<.005))continue;M.walls.push({id:C.nid('W'),lv,a:P.a.map(r4),b:P.b.map(r4),type:typ});n++}
 if(!n)return 'Diese Wände sind schon da.';C.commit();C.levelsUI&&C.levelsUI();
 return `${n} ${n===1?'Wand':'Wände'} aus «${src.name}» als ${C.WT[typ].name} übernommen (aussen bündig). Rückgängig: Ctrl+Z.`}
const ugOk=()=>C.M&&C.viewMode==='plan'&&!C.blatt&&!C.blattLayout;
function bar(){const pl=$('#plan');if(!pl)return;let b=$('#ug6bar');const src=ugOk()&&quelle(C.M.cur);
 if(!src){if(b)b.remove();return}const lv=C.lvOf(C.M.cur);
 const t=`<span>«${esc(lv.name)}» ist leer · grau: ${esc(src.name)}</span><button type="button" data-ug6="aw" title="Aussenwände von «${esc(src.name)}» als UG-Wände in Beton übernehmen (aussen bündig)">Wände übernehmen</button>`;
 if(!b){b=document.createElement('div');b.id='ug6bar';pl.appendChild(b)}if(b.dataset.k!==lv.id+'|'+src.id){b.dataset.k=lv.id+'|'+src.id;b.innerHTML=t}}
H.refresh.push(()=>{try{bar()}catch(e){console.warn('ug6',e)}});
document.addEventListener('click',e=>{const k=e.target.closest&&e.target.closest('#ug6bar [data-ug6]');if(!k)return;const src=quelle(C.M.cur);if(!src)return;C.say(uebernehmen(C.M.cur,src));bar()});
// Unterlage grau gefüllt (zusätzlich zur gestrichelten Kontur von mod/symbole3.js)
H.planUnder.push(lv=>{if(!ugOk()||lv!==C.M.cur)return'';const src=quelle(lv);if(!src)return'';let u='';
 for(const w of wallsOf(src.id))C.wallPieces(w,(i,p)=>{u+=`<polygon points="${C.PL(p)}"/>`});
 return `<g data-ug6ul="${esc(src.id)}" fill="#c3c9d0" fill-opacity=".55" stroke="#9aa4ae" stroke-width=".6" pointer-events="none">${u}</g>`});
H.commands.push(s=>{if(/^(ug-)?wände (aus (dem )?eg )?übernehmen( beton)?$/.test(s)&&quelle(C.M.cur))return uebernehmen(C.M.cur,quelle(C.M.cur))});

/* ================= 3. Raumstempel frei ================= */
const HIND=new Set(['symb','ebk','bib','stair','stuetzen','forms','kamin']);
function stempelFrei(){const svg=C.svg;if(!svg||!ugOk()||C.drag||C.preview)return 0;const sr=svg.getBoundingClientRect();if(!sr.width)return 0;
 const lv=C.M.cur,rooms=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2);if(!rooms.length)return 0;
 const bx=el=>{const r=el.getBoundingClientRect();return{x0:r.left-sr.left,y0:r.top-sr.top,x1:r.right-sr.left,y1:r.bottom-sr.top}};
 const ov=(a,b,m=0)=>a.x0<b.x1+m&&a.x1>b.x0-m&&a.y0<b.y1+m&&a.y1>b.y0-m;
 // Hindernisse: Türen (Blatt, Bogen, Beschriftung), Apparate, Möbel, Treppen, Stützen, Kamine
 const hin=[];const seen=new Set();
 for(const e of svg.querySelectorAll('[data-id]')){const id=e.getAttribute('data-id');if(seen.has(id))continue;const k=C.kindOf(id);
  let ok=HIND.has(k);if(k==='open'){const o=C.M.open.find(x=>x.id===id);ok=!!o&&o.kind==='tuer'}if(!ok)continue;seen.add(id);
  const el=C.findAny(id);if(el&&el.lv&&el.lv!==lv)continue;
  if(k==='open'){for(const c of e.querySelectorAll('path,line[data-t5blatt],polygon[data-t5blatt],polygon[data-d50="blatt"],text'))if(!c.closest('[data-tx]')||c.tagName==='text'){const b=bx(c);if(b.x1-b.x0>0.5||b.y1-b.y0>0.5)hin.push(b)}continue}
  const b=bx(e);if(b.x1>b.x0&&b.y1>b.y0)hin.push(b)}
 const placed=[];let n=0;
 for(const r of rooms){const nm=svg.querySelector(`[data-tx="r:${r.id}:name"]`);if(!nm)continue;let g=nm.closest('g[pointer-events="none"]');if(!g||!g.contains(nm)||g.querySelector('[data-id]')||g===svg)g=nm;
  if(g.closest('[data-id]'))continue;
  const B=bx(g);if(B.x1-B.x0<1)continue;const P=r.poly.map(q=>{const s=C.W2S(q);return s});
  const inP=b=>{const m=2;return [[b.x0+m,b.y0+m],[b.x1-m,b.y0+m],[b.x1-m,b.y1-m],[b.x0+m,b.y1-m],[(b.x0+b.x1)/2,(b.y0+b.y1)/2]].every(q=>C.inPoly(q,P))};
  const frei=b=>!hin.some(h=>ov(b,h,2))&&!placed.some(h=>ov(b,h,3));
  if(frei(B)&&(inP(B)||!fits(P,B))){placed.push(B);continue}
  const w=B.x1-B.x0,h=B.y1-B.y0,st=Math.max(4,Math.min(w,h)/4),maxR=Math.max(...P.map(q=>Math.hypot(q[0]-(B.x0+w/2),q[1]-(B.y0+h/2))));let best=null;
  for(let rr=st;rr<=maxR&&!best;rr+=st){const nn=Math.max(8,Math.round(2*Math.PI*rr/st));let bd=1e9;
   for(let k=0;k<nn;k++){const a=k/nn*2*Math.PI,dx=Math.cos(a)*rr,dy=Math.sin(a)*rr,c={x0:B.x0+dx,y0:B.y0+dy,x1:B.x1+dx,y1:B.y1+dy};
    if(!inP(c)||!frei(c))continue;const d=Math.abs(dy)*1.15+Math.abs(dx);if(d<bd){bd=d;best={c,dx,dy}}}}
  if(!best){placed.push(B);continue}
  const t=g.getAttribute('transform')||'';g.setAttribute('transform',`translate(${best.dx.toFixed(1)},${best.dy.toFixed(1)})${t?' '+t:''}`);g.setAttribute('data-ug6frei',`${best.dx.toFixed(0)},${best.dy.toFixed(0)}`);placed.push(best.c);n++}
 return n}
// passt der Stempel überhaupt in den Raum? (sonst bleibt er, wo er ist)
function fits(P,B){const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return Math.max(...xs)-Math.min(...xs)>B.x1-B.x0+4&&Math.max(...ys)-Math.min(...ys)>B.y1-B.y0+4}

/* ================= 5. Doppelte automatische Massketten ================= */
// Segmente der automatischen Ketten: Masslinie (Mittelpunkt = Zahl) und der Block von der Linie bis zur Zahl
function autoSegs(){const out=[];for(const grp of C.svg.querySelectorAll('[data-autodim]'))for(const t of grp.querySelectorAll('text')){
  if(parseFloat(t.getAttribute('y')||'-1')>0)continue;const m=/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)/.exec(t.getAttribute('transform')||'');if(!m)continue;const cx=+m[1],cy=+m[2];
  let e=t.previousElementSibling,ln=null;for(let k=0;k<8&&e;k++,e=e.previousElementSibling){if(e.tagName==='line'){const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2');
    if(Math.hypot((x1+x2)/2-cx,(y1+y2)/2-cy)<1.5&&Math.hypot(x2-x1,y2-y1)>3){ln=e;break}}}
  if(!ln)continue;const p=[+ln.getAttribute('x1'),+ln.getAttribute('y1')],q=[+ln.getAttribute('x2'),+ln.getAttribute('y2')];const els=[];let x=ln;while(x&&x!==t){els.push(x);x=x.nextElementSibling}els.push(t);
  const nx=t.nextElementSibling;if(nx&&nx.tagName==='text'&&nx.getAttribute('transform')===t.getAttribute('transform'))els.push(nx);
  const u=nrm(sub(q,p));out.push({p,q,u,els,txt:t.textContent})}return out}
function doppelWeg(){if(!ugOk()||!C.svg)return 0;const S=autoSegs();if(!S.length)return 0;
 // Reihen: gleiche Richtung und gleiche Lage quer dazu
 const rows=[];for(const s of S){const hz=Math.abs(s.u[0])>=Math.abs(s.u[1]),u=hz?[1,0]:[0,1],nq=[-u[1],u[0]],off=dot(s.p,nq);
  let R=rows.find(r=>r.hz===hz&&Math.abs(r.off-off)<1.2);if(!R){R={hz,off,u,segs:[]};rows.push(R)}R.segs.push(s)}
 const key=R=>R.segs.map(s=>{const a=dot(s.p,R.u),b=dot(s.q,R.u);return[Math.min(a,b),Math.max(a,b)]}).sort((x,y)=>x[0]-y[0]).map(v=>v.map(x=>Math.round(x)).join('-')).join('|');
 // eigene Ketten (Mass-Werkzeug) im Geschoss: gleiche Punkte → automatische Reihe fällt weg
 const own=[];for(const d of C.M.dims.filter(d=>d.lv===C.M.cur&&d.pts&&d.pts.length>1)){const P=d.pts.map(q=>C.W2S(q));const v=sub(P[P.length-1],P[0]);const hz=Math.abs(v[0])>=Math.abs(v[1]);
  const xs=P.map(q=>hz?q[0]:q[1]).sort((a,b)=>a-b);own.push({hz,xs})}
 const e=C.extents(C.M.cur)||[0,0,0,0],mid=C.W2S([(e[0]+e[2])/2,(e[1]+e[3])/2]);
 const seen=new Map();let n=0;
 for(const R of rows){const k=(R.hz?'h':'v')+key(R);let dup=false;
  // gleiche Reihe auf derselben Seite des Gebäudes schon gezeichnet
  const side=Math.sign(R.off-(R.hz?mid[1]:mid[0]));if(seen.has(k)&&seen.get(k).some(o=>Math.sign(o-(R.hz?mid[1]:mid[0]))===side))dup=true;
  if(!dup){const xs=[...new Set(R.segs.flatMap(s=>[dot(s.p,R.u),dot(s.q,R.u)]).map(v=>Math.round(v)))].sort((a,b)=>a-b);
   if(xs.length>2&&own.some(o=>o.hz===R.hz&&o.xs.length===xs.length&&o.xs.every((v,i)=>Math.abs(v-xs[i])<2)))dup=true}
  if(dup){for(const s of R.segs)for(const e of s.els)e.remove();n++;continue}
  if(!seen.has(k))seen.set(k,[]);seen.get(k).push(R.off)}
 return n}

H.planPost.push(()=>{try{doppelWeg()}catch(e){console.warn('ug6 Ketten',e)}try{stempelFrei()}catch(e){console.warn('ug6 Stempel',e)}
 // Prüfmarken über den Trefferlinien des Dachs (lagen darüber, die Marke liess sich nicht anklicken)
 // nur über die Trefferlinien des Dachs (mod/dach4.js) heben, Griffe anderer Module bleiben darüber
 try{const m=C.svg&&C.svg.querySelector(':scope>.hgmarks'),h=[...C.svg.querySelectorAll(':scope>.d4hit')].pop();if(m&&h&&(m.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING))h.after(m)}catch(e){}});

/* ================= 4. Loggia/Balkon als Raum: Absturzsicherung SIA 358 ================= */
const QS='SIA 358 (Absturzsicherung ab Absturzhöhe 1.00 m, Schutzhöhe 1.00 m, 0.90 m auf massiver Brüstung ≥ 20 cm)';
const RXL=/ohne Absturzsicherung \(Loggia\)/;
C.KINDS.push('bruestung');C.XK.push({k:'bruestung',pre:'BR',name:'Brüstung'});
const brList=()=>C.M.bruestung||(C.M.bruestung=[]);// Sicht des Kerns (Phase/Variante), beim commit in M.store übernommen
const AUSSEN=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
// Kante liegt an einer Wand (Wandfläche innerhalb 25 cm, parallel)?
function anWand(lv,a,b){const u=nrm(sub(b,a)),L=len(sub(b,a));let cov=0;const N=Math.max(3,Math.round(L/.2));
 for(let k=0;k<N;k++){const q=add(a,mul(u,(k+.5)*L/N));if(C.M.walls.some(w=>{if(w.lv!==lv||w.ab)return false;const I=C.infC.get(w.id)||C.info(w);const v=sub(q,I.a),s=dot(v,I.u);if(s<-.05||s>I.L+.05)return false;return Math.abs(dot(v,I.n))<=I.T/2+.25}))cov++}
 return cov/N}
function gesichert(lv,a,b){const u=nrm(sub(b,a)),L=len(sub(b,a)),iv=[];
 for(const g of (C.M.gelaender||[]).concat(brList())){if(g.lv!==lv||!g.a||!g.b)continue;const v=nrm(sub(g.b,g.a));if(Math.abs(cr(u,v))>.08)continue;if(Math.abs(cr(u,sub(mul(add(g.a,g.b),.5),a)))>.6)continue;
  const s0=dot(sub(g.a,a),u),s1=dot(sub(g.b,a),u);iv.push([Math.min(s0,s1),Math.max(s0,s1)])}
 iv.sort((x,y)=>x[0]-y[0]);let c=0,cov=0;for(const [x,y] of iv){const x0=Math.max(x,c),y0=Math.min(y,L);if(y0>x0){cov+=y0-x0;c=y0}}return cov>=L-.1}
// offene Kanten der Aussenräume eines Geschosses über dem Terrain (Absturzhöhe ≥ 1.00 m)
function offeneKanten(lv){const L=C.lvOf(lv);if(!L)return[];const M=C.M,hA=L.z||0;/* Boden über ±0.00 ≈ Terrain */
 if(hA<1)return[];const out=[];
 for(const r of M.rooms){if(r.lv!==lv||!AUSSEN.test(r.name||'')||!r.poly||r.poly.length<3)continue;const P=r.poly;
  for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length],Ln=len(sub(b,a));if(Ln<.3)continue;if(anWand(lv,a,b)>.5)continue;out.push({r,a,b,L:Ln,hA,ok:gesichert(lv,a,b)})}}
 return out}
H.checks.push(()=>{const o=[];try{const M=C.M;const per=new Map();for(const l of M.levels)for(const e of offeneKanten(l.id)){if(e.ok)continue;const k=e.r.id;if(!per.has(k))per.set(k,[]);per.get(k).push(e)}
 for(const [id,E] of per){const r=E[0].r,L=E.reduce((s,e)=>s+e.L,0),lv=C.lvOf(r.lv);o.push(['f',`${lv?lv.name:''}: ${r.name} – Absturzhöhe ${f2(E[0].hA)} m, ${f2(L)} m offene Kante ohne Absturzsicherung (Loggia). SIA 358: Brüstung oder Geländer 1.00 m.`,id,QS])}}catch(e){console.warn('ug6 Prüfung',e)}return o});
// Schnellkorrektur: an jede offene Kante, nie automatisch
function sichern(rid,art){const r=C.M.rooms.find(x=>x.id===rid);if(!r)return null;const E=offeneKanten(r.lv).filter(e=>e.r===r&&!e.ok);if(!E.length)return 'Schon gesichert.';
 const M=C.M;let n=0;
 for(const e of E){const u=nrm(sub(e.b,e.a)),c=C.centroid?C.centroid(r.poly):r.poly.reduce((s,q)=>add(s,mul(q,1/r.poly.length)),[0,0]);let nO=[u[1],-u[0]];if(dot(sub(c,e.a),nO)>0)nO=mul(nO,-1);
  if(art==='massiv'){const id=nidP('BR');brList().push({id,lv:r.lv,a:e.a.map(r4),b:e.b.map(r4),n:nO.map(r4),d:.2,h:1.0});n++}
  else{if(!M.gelaender)M.gelaender=[];const id=nidP('GL',M.gelaender);M.gelaender.push({id,lv:r.lv,a:e.a.map(r4),b:e.b.map(r4),art,mont:'stirn',n:nO.map(r4)});n++}}
 return art==='massiv'?`Massive Brüstung 20 cm, 1.00 m hoch an ${n} Kante(n) von «${r.name}» (SIA 358).`:`${art==='glas'?'Glasgeländer':'Staketengeländer'} an ${n} Kante(n) von «${r.name}», Schutzhöhe 1.00 m (SIA 358).`}
function nidP(p,arr){let m=0;for(const a of [arr||[],brList(),C.M.gelaender||[],(C.M.store&&C.M.store.gelaender)||[]])for(const g of a)if(String(g.id).startsWith(p)){const v=+String(g.id).slice(p.length);if(v>m)m=v}return p+(m+1)}
if(C.hgFix){C.hgFix.push([RXL,'Brüstung massiv',c=>sichern(c[2],'massiv')],[RXL,'Glasgeländer',c=>sichern(c[2],'glas')],[RXL,'Staketen',c=>sichern(c[2],'stak')]);
 // Terrassenprüfung (mod/gelaender.js): zusätzlich zu «Geländer setzen» (Art wie zuletzt) direkt Glasgeländer/Staketen
 const RX=/Rand ohne Absturzsicherung \(SIA 358/,FX=C.hgFix,i0=FX.findIndex(f=>f[1]==='Geländer setzen'&&f[0].test('Terrasse – Absturzhöhe 2.00 m, 3.00 m Rand ohne Absturzsicherung (SIA 358: ab 1.00 m Geländer nötig).'));
 if(i0>=0){const G=FX[i0][2],mit=art=>c=>{const vor=new Set((C.M.gelaender||[]).map(g=>g.id));const r=G(c);for(const g of C.M.gelaender||[])if(!vor.has(g.id))g.art=art;return r&&r.replace(/^Geländer/,art==='glas'?'Glasgeländer':'Staketengeländer')};
  FX.splice(i0+1,0,[RX,'Glasgeländer',mit('glas')],[RX,'Staketen',mit('stak')])}}
if(C.pruefInfo){const v0=C.pruefInfo.vorschlag;C.pruefInfo.vorschlag=c=>RXL.test(c[1])?'An der offenen Kante eine massive Brüstung, ein Glasgeländer oder Staketen setzen (Knopf unten).':v0(c)}
// Zeichnen: Vorderkante (Deckenstirn) durchgezogen, offene ungesicherte Kante rot gestrichelt, Brüstungen
H.planDraw.push(lv=>{if(C.viewMode!=='plan'&&C.viewMode!=='beide')return'';let o='';try{const W=C.W2S,P=q=>W(q).map(v=>v.toFixed(1)).join(',');
 for(const e of offeneKanten(lv)){const a=W(e.a),b=W(e.b);o+=`<line data-ug6stirn="${esc(e.r.id)}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.35)}" stroke-linecap="square"/>`;
  if(!e.ok&&!C.PRINTING)o+=`<line data-ug6offen="1" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#d0021b" stroke-width="2" stroke-dasharray="6 4" transform="translate(0,0)"/>`}
 for(const g of brList()){if(g.lv!==lv)continue;const n=g.n||[0,1],d=g.d||.2,R=[g.a,g.b,add(g.b,mul(n,-d)),add(g.a,mul(n,-d))];
  o+=`<polygon data-id="${esc(g.id)}" points="${R.map(P).join(' ')}" fill="${C.fillOf?C.fillOf('beton'):'#ddd'}" stroke="${C.sel===g.id?'#0a84ff':'#111'}" stroke-width="${C.lw(.35)}"/>`}}catch(e){console.warn('ug6',e)}
 return o?`<g data-ug6lg="1" pointer-events="visiblePainted">${o.replace(/<line /g,'<line pointer-events="none" ')}</g>`:''});
H.props.push((el,id)=>{if(!el||!/^BR\d/.test(id||''))return;const L=len(sub(el.b,el.a));return`<p class="ttl">Brüstung ${esc(id)}</p><p class="sub">Massiv, Beton ${Math.round((el.d||.2)*100)} cm, OK ${f2(el.h||1)} m über Boden · Länge ${f2(L)} m (SIA 358).</p>`});
H.build3.push((model3,{li,pick})=>{const M=C.M,THREE=C.THREE;if(!THREE)return;for(const g of brList()){const i=M.levels.findIndex(l=>l.id===g.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z,n=g.n||[0,1],d=g.d||.2;
  const R=[g.a,g.b,add(g.b,mul(n,-d)),add(g.a,mul(n,-d))],a=[],ids=[];C.prism(a,ids,g.id,R,z,z+(g.h||1));if(!a.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xc8c8c4,roughness:.9}));m.userData.ids=ids;m.castShadow=true;m.receiveShadow=true;model3.add(m);pick.push(m)}});

C.ug6={quelle,uebernehmen,stempelFrei,doppelWeg,offeneKanten,sichern,autoSegs};
