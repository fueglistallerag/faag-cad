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
function breit(ohneBild){const on=!!document.querySelector('#pb.kzon #topt .bk'),B=document.body;if(B.classList.contains('ug6breit')===on)return;
 const v=$('#view'),r0=v&&v.getBoundingClientRect();B.classList.toggle('ug6breit',on);const r1=v&&v.getBoundingClientRect();
 const pv=C.pv;if(!r0||!r1||!pv||!pv.s||C.viewMode!=='plan')return;const dx=(r1.left-r0.left)+(r1.width-r0.width)/2;if(Math.abs(dx)<.5)return;
 const A=[pv.cx,pv.cy],a=C.W2S(A),ex=C.W2S([A[0]+1,A[1]]),ey=C.W2S([A[0],A[1]+1]),j=[[ex[0]-a[0],ey[0]-a[0]],[ex[1]-a[1],ey[1]-a[1]]],det=j[0][0]*j[1][1]-j[0][1]*j[1][0];if(Math.abs(det)<1e-9)return;
 pv.cx+=(j[1][1]*dx)/det;pv.cy+=(-j[1][0]*dx)/det;if(ohneBild!==true)C.renderPlan()}
H.vorWahl=H.vorWahl||[];H.vorWahl.push(()=>breit(true));// mod:tempo nach mod/kuerzel (Optionen der Wand)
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
H.planUnder.push(lv=>{if(!ugOk()||lv!==C.M.cur||C.PRINTING)return'';const src=quelle(lv);if(!src)return'';let u='';
 for(const w of wallsOf(src.id))C.wallPieces(w,(i,p)=>{u+=`<polygon points="${C.PL(p)}"/>`});
 return `<g data-ug6ul="${esc(src.id)}" fill="#c3c9d0" fill-opacity=".55" stroke="#9aa4ae" stroke-width=".6" pointer-events="none">${u}</g>`});
H.commands.push(s=>{if(/^(ug-)?wände (aus (dem )?eg )?übernehmen( beton)?$/.test(s)&&quelle(C.M.cur))return uebernehmen(C.M.cur,quelle(C.M.cur))});

/* ================= 3. Raumstempel frei ================= */
const HIND=new Set(['symb','ebk','bib','stair','stuetzen','forms','kamin']);
function stempelFrei(){const svg=C.svg;if(!svg||!C.M||C.viewMode!=='plan')return 0;const sr=svg.getBoundingClientRect();if(!sr.width)return 0;
 const lv=C.M.cur,rooms=C.M.rooms.filter(r=>r.lv===lv&&r.poly&&r.poly.length>2);if(!rooms.length)return 0;
 const bx=el=>{const r=el.getBoundingClientRect();return{x0:r.left-sr.left,y0:r.top-sr.top,x1:r.right-sr.left,y1:r.bottom-sr.top}};
 const ov=(a,b,m=0)=>a.x0<b.x1+m&&a.x1>b.x0-m&&a.y0<b.y1+m&&a.y1>b.y0-m;
 if(C.drag||C.preview)return stempelHalten(rooms,bx);// beim Ziehen bleibt die Lage, gerechnet wird danach
 {const n=stempelRuhe(rooms,bx);if(n!=null)return n}// mod:ruhelage beim Zoomen und Verschieben gleicher Ort
 const K1=C.ruhelage.k()*.6;/* Luft zu Türen und Möbeln 0.3 mm auf dem Papier */
 // Hindernisse: Türen (Blatt, Bogen, Beschriftung), Apparate, Möbel, Treppen, Stützen, Kamine
 const hin=[];const seen=new Set(),mx=new Map(),form=(b,e)=>{b.U=e.tagName!=='text'&&C.masszahl?C.masszahl.huelle(e,[sr.left,sr.top],mx):null;return b};
 // wie viel vom Stempel über einem Ding liegt: 0 = frei, sonst 0.5 … 1.5
 const drauf=(b,h,m)=>{if(!ov(b,h,m))return 0;if(!h.U)return 1;const d=C.masszahl.deckung(b,h.U,m);return d>1e-4?.5+d:0};
 for(const e of svg.querySelectorAll('[data-id]')){const id=e.getAttribute('data-id');if(seen.has(id))continue;const k=C.kindOf(id);
  let ok=HIND.has(k);if(k==='open'){const o=C.M.open.find(x=>x.id===id);ok=!!o&&o.kind==='tuer'}if(!ok)continue;seen.add(id);
  const el=C.findAny(id);if(el&&el.lv&&el.lv!==lv)continue;
  if(k==='open'){for(const c of e.querySelectorAll('path,line[data-t5blatt],polygon[data-t5blatt],polygon[data-d50="blatt"],text'))if(!c.closest('[data-tx]')||c.tagName==='text'){const b=bx(c);if(b.x1-b.x0>0.5||b.y1-b.y0>0.5)hin.push(form(b,c))}continue}
  const b=bx(e);if(b.x1>b.x0&&b.y1>b.y0)hin.push(form(b,e))}
 const L=stempelListe(rooms,bx);
 if(!L.length)return 0;
 // Linien und Texte wie bei den Masszahlen (Christian 23.12.2026): Dachfenster, First, Schnittlinien, Achsen, gesetzte Masse
 const R=C.masszahl?C.masszahl.hindernisse(svg,new Set([...L.map(x=>x.g),...svg.querySelectorAll('[data-freeze-wolke],.pa-wolke')].flatMap(g=>[g,...g.querySelectorAll('*')]))/* Revisionswolken legen sich nachher um den Stempel */):null;
 if(R)for(const z of R.G.values())for(const o of z)if(o.g<1)o.g=0;else if(o.bogen)o.g=.15;// Plattenraster zählt nicht, sonst wäre nirgends Platz; ein Bogen aus vielen Stücken zählt etwa wie eine Linie
 const LUFT=C.ppmm(),LUFTN=LUFT;// 1 mm auf dem Papier
 const linien=(b,LUFT=LUFTN)=>R?Math.min(30,C.masszahl.treffer(R,[(b.x0+b.x1)/2,(b.y0+b.y1)/2],1,0,(b.x1-b.x0)/2+LUFT,(b.y1-b.y0)/2+LUFT)):0;// höchstens so viel wie knapp eine Ecke ausserhalb: lieber über einem Möbel als aus dem Raum
 const placed=[];let n=0;const LG={};LAGE={M:C.M,s:C.pv.s,k:C.M.cur+'|'+C.scale,L:LG};
 // von Hand gesetzte zuerst, die anderen weichen ihnen aus
 const vonHand=x=>{const m=C.W2S(C.labelPt(x.r.poly)),d=C.fahne.px(x.r.stpl);return[m[0]+d[0]-(x.B.x0+x.B.x1)/2,m[1]+d[1]-(x.B.y0+x.B.y1)/2]};
 for(const x of L)if(x.r.stpl){const [dx,dy]=vonHand(x);LG[x.r.id]=[dx,dy];placed.push(ruecken(x,dx,dy));n++}
 const raus=[];
 for(const x of L){const {r,g,B,P}=x;if(r.stpl)continue;
  const aus=b=>{const m=2*K1;return [[b.x0+m,b.y0+m],[b.x1-m,b.y0+m],[b.x1-m,b.y1-m],[b.x0+m,b.y1-m]].filter(q=>!C.inPoly(q,P)).length};
  const inP=b=>C.inPoly([(b.x0+b.x1)/2,(b.y0+b.y1)/2],P);
  // Kosten: Ecken ausserhalb des Raums, Dinge und andere Stempel darunter, dann Linien. 0 = frei
  const fest=b=>aus(b)*40+(hin.reduce((s,h)=>s+drauf(b,h,2*K1),0)+placed.filter(h=>ov(b,h,3*K1)).length*2)*10;
  const w=B.x1-B.x0,h=B.y1-B.y0,st=Math.max(4*K1,Math.min(w,h)/4),maxR=Math.max(...P.map(q=>Math.hypot(q[0]-(B.x0+w/2),q[1]-(B.y0+h/2))));
  let best={k:fest(B)+linien(B),c:B,dx:0,dy:0};best.w=best.k;
  for(let rr=st;rr<=maxR&&best.k>0;rr+=st){const nn=Math.max(8,Math.round(2*Math.PI*rr/st));
   for(let k=0;k<nn;k++){const a=k/nn*2*Math.PI,dx=Math.cos(a)*rr,dy=Math.sin(a)*rr,c={x0:B.x0+dx,y0:B.y0+dy,x1:B.x1+dx,y1:B.y1+dy};if(!inP(c))continue;
    const weg=(Math.abs(dy)*1.15+Math.abs(dx))/(maxR*2.2+1)*.9;let v=fest(c);if(v+weg>=best.w)continue;v+=linien(c);if(v+weg<best.w)best={k:v,w:v+weg,c,dx,dy}}}
  // knapp daneben: rund um die beste Lage in feinen Schritten und mit weniger Luft nachsuchen (schmales Feld zwischen Wand und Massen)
  if(best.k>0){const eng=K1;best.k=fest(best.c)+linien(best.c,eng);best.w=best.k+(Math.abs(best.dy)*1.15+Math.abs(best.dx))/(maxR*2.2+1)*.9;const b0=best,f=Math.max(1.5*K1,st/6);for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const dx=b0.dx+i*f,dy=b0.dy+j*f,c={x0:B.x0+dx,y0:B.y0+dy,x1:B.x1+dx,y1:B.y1+dy};if(!i&&!j||!inP(c))continue;
   const weg=(Math.abs(dy)*1.15+Math.abs(dx))/(maxR*2.2+1)*.9;let v=fest(c);if(v+weg>=best.w)continue;v+=linien(c,eng);if(v+weg<best.w)best={k:v,w:v+weg,c,dx,dy}}}
  // zu gross für den Raum: nach dem Platzieren der übrigen neben das Haus. Ist die Schrift am Bildschirm grösser als auf dem Papier (weit weg), bleibt sie im Raum
  if(aus(best.c)&&!C.ruhelage.grob()&&!(C.NW&&C.NW.imNachweis&&C.NW.imNachweis())/* Nachweispläne: Stempel bleibt im Raum (Plankontrolle 911: «Zimmer 3» auf der Terrasse) */){raus.push(x);x.innen=best;continue}
  if(best.dx||best.dy){ruecken(x,best.dx,best.dy);n++}LG[r.id]=[best.dx,best.dy];
  // kein freier Platz: weisser Hof hält die Schrift lesbar
  if(best.k>0)for(const t of g.tagName==='text'?[g]:g.querySelectorAll('text')){if(t.hasAttribute('paint-order'))continue;const b0=bx(t);if(!linien({x0:b0.x0+LUFT,x1:b0.x1-LUFT,y0:b0.y0+LUFT,y1:b0.y1-LUFT})&&!hin.some(h=>drauf(b0,h,0)))continue;
   t.setAttribute('stroke','#fff');t.setAttribute('stroke-width',((parseFloat(t.getAttribute('font-size'))||9)*.3).toFixed(1));t.setAttribute('stroke-linejoin','round');t.setAttribute('paint-order','stroke');t.setAttribute('data-mzhof','1')}
  placed.push(best.c)}
 const raeume=L.map(x=>x.P);
 for(const x of raus){const {r,B}=x,A=C.W2S(C.labelPt(r.poly)),c=C.fahne.aussen(A,B.x1-B.x0,B.y1-B.y0,{raeume,eigen:x.P,linien,belegt:[...placed,...hin],R});const d=c?[c.x0-B.x0,c.y0-B.y0]:[x.innen.dx,x.innen.dy];LG[r.id]=d;placed.push(ruecken(x,...d));n++}
 // Mitte des Stempels ab Raummitte in Metern
 const RU={};for(const {r,B} of L)if(!r.stpl&&LG[r.id]){const m=C.W2S(C.labelPt(r.poly)),d=LG[r.id];RU[r.id]=[C.fahne.welt((B.x0+B.x1)/2+d[0]-m[0],(B.y0+B.y1)/2+d[1]-m[1]),JSON.stringify(r.poly)]}
 C.ruhelage.merken('stempel',RU);
 return n}
// gemerkte Lage (mod/ruhelage.js); null = noch keine oder ein Raum hat sich geändert
function stempelRuhe(rooms,bx){const RU=C.ruhelage.lesen('stempel');if(!RU)return null;const L=stempelListe(rooms,bx);if(L.some(({r})=>!r.stpl&&(!RU[r.id]||RU[r.id][1]!==JSON.stringify(r.poly))))return null;
 const LG={};LAGE={M:C.M,s:C.pv.s,k:C.M.cur+'|'+C.scale,L:LG};for(const x of L){const {r,B}=x,m=C.W2S(C.labelPt(r.poly)),d=C.fahne.px(r.stpl||RU[r.id][0]),v=[m[0]+d[0]-(B.x0+B.x1)/2,m[1]+d[1]-(B.y0+B.y1)/2];if(!r.stpl&&Math.hypot(...v)<.05)v[0]=v[1]=0;LG[r.id]=v;ruecken(x,...v)}
 return L.length}
// Stempel (Name, Tabelle, BF/FF) und ihre Räume in Bildpunkten
function stempelListe(rooms,bx){const svg=C.svg,L=[];for(const r of rooms){const nm=svg.querySelector(`[data-tx="r:${r.id}:name"]`);if(!nm)continue;let g=nm.closest('g[pointer-events="none"]');if(!g||!g.contains(nm)||g.querySelector('[data-id]')||g===svg)g=nm;
  if(g.closest('[data-id]'))continue;const B=bx(g);if(B.x1-B.x0>=1)L.push({r,g,B,P:r.poly.map(q=>C.W2S(q))})}return L}
// Stempel rücken; liegt seine Mitte nicht mehr im Raum, kommt die Verbindungslinie dazu (mod/fahne.js)
let LAGE=null;
function ruecken({r,g,B,P},dx,dy){const c={x0:B.x0+dx,y0:B.y0+dy,x1:B.x1+dx,y1:B.y1+dy};if(dx||dy){const t=g.getAttribute('transform')||'';g.setAttribute('transform',`translate(${dx.toFixed(2)},${dy.toFixed(2)})${t?' '+t:''}`);g.setAttribute('data-ug6frei',`${dx.toFixed(0)},${dy.toFixed(0)}`)}
 const A=C.W2S(C.labelPt(r.poly)),drin=C.inPoly([(c.x0+c.x1)/2,(c.y0+c.y1)/2],P);if(!drin&&!(A[0]>c.x0&&A[0]<c.x1&&A[1]>c.y0&&A[1]<c.y1)){const l=C.fahne.linie(A,{x0:c.x0-2,y0:c.y0-1,x1:c.x1+2,y1:c.y1+1},true);l.setAttribute('data-fahner',r.id);g.before(l)}
 return c}
function stempelHalten(rooms,bx){if(!LAGE||LAGE.M!==C.M||LAGE.k!==C.M.cur+'|'+C.scale)return 0;for(const x of stempelListe(rooms,bx)){const d=LAGE.L[x.r.id];if(d&&LAGE.s===C.pv.s)ruecken(x,d[0],d[1])}return 0}

/* ================= 5. Doppelte automatische Massketten ================= */
// Segmente der automatischen Ketten: Masslinie (Mittelpunkt = Zahl) und der Block von der Linie bis zur Zahl
function autoSegs(){const out=[];for(const grp of C.svg.querySelectorAll('[data-autodim]'))for(const t of grp.querySelectorAll('text')){
  if(parseFloat(t.getAttribute('y')||'-1')>0)continue;const m=/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)/.exec(t.getAttribute('transform')||'');if(!m)continue;const cx=+m[1],cy=+m[2];
  let e=t.previousElementSibling,ln=null;for(let k=0;k<8&&e;k++,e=e.previousElementSibling){if(e.tagName==='line'){const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2');
    if(Math.hypot((x1+x2)/2-cx,(y1+y2)/2-cy)<1.5&&Math.hypot(x2-x1,y2-y1)>3){ln=e;break}}}
  if(!ln)continue;const p=[+ln.getAttribute('x1'),+ln.getAttribute('y1')],q=[+ln.getAttribute('x2'),+ln.getAttribute('y2')];const els=[];let x=ln;while(x&&x!==t){els.push(x);x=x.nextElementSibling}els.push(t);
  const nx=t.nextElementSibling;if(nx&&nx.tagName==='text'&&nx.getAttribute('transform')===t.getAttribute('transform'))els.push(nx);
  const u=nrm(sub(q,p));out.push({p,q,u,els,txt:t.textContent})}return out}
function doppelWeg(){if(!C.M||C.viewMode!=='plan'||!C.svg)return 0;const S=autoSegs();if(!S.length)return 0;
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
  const seite=o=>Math.sign(R.hz?o-mid[1]:-o-mid[0]),side=seite(R.off);if(seen.has(k)&&seen.get(k).some(o=>seite(o)===side))dup=true;// senkrecht ist off = −x: links und rechts sind zwei Seiten, wie oben und unten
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
const QS='SIA 358 (Absturzsicherung ab Absturzhöhe 1.00 m, Schutzhöhe 1.00 m, 0.90 m nur für die massive Brüstung ≥ 20 cm selbst)';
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
// Loggia, die mod/huelle als Terrasse erkennt (22.12.2026): Aufbau, Rand und Absturzsicherung kommen von der Terrasse
function terrUnter(lv,r){try{if(!C.huelle||!C.huelle.ana)return null;const A=C.huelle.ana();if(!A)return null;const c=r.poly.reduce((s,q)=>[s[0]+q[0]/r.poly.length,s[1]+q[1]/r.poly.length],[0,0]),k=A.at(c);if(k<0)return null;
 return (A.terr||[]).find(t=>t.hi&&t.hi.id===lv&&t.set[k])||null}catch(e){return null}}
// ungesicherte Kanten einer Terrasse (wie mod/gelaender offen(), ohne dessen Datei zu ändern)
function terrOffen(t){if(!C.gelP||t.s.belag!=='platten'||t.s.rand==='bruestung')return[];const G=C.M.gelaender||[];
 return C.gelP(t).free.filter(e=>e.hA>1.0+1e-3&&!G.some(g=>g.lv===t.hi.id&&Math.abs(cr(e.u,nrm(sub(g.b,g.a))))<.08&&Math.abs(cr(e.u,sub(mul(add(g.a,g.b),.5),e.a)))<.6))}
function offeneKanten(lv){const L=C.lvOf(lv);if(!L)return[];const M=C.M,hA=L.z||0;/* Boden über ±0.00 ≈ Terrain */
 if(hA<1)return[];const out=[];
 for(const r of M.rooms){if(r.lv!==lv||!AUSSEN.test(r.name||'')||!r.poly||r.poly.length<3)continue;if(terrUnter(lv,r))continue;/* liegt auf einer Terrasse (mod/huelle): deren Prüfung gilt, nicht doppelt */const P=r.poly;
  for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length],Ln=len(sub(b,a));if(Ln<.3)continue;if(anWand(lv,a,b)>.5)continue;out.push({r,a,b,L:Ln,hA,ok:gesichert(lv,a,b)})}}
 return out}
H.checks.push(()=>{const o=[];try{const M=C.M;const per=new Map();for(const l of M.levels)for(const e of offeneKanten(l.id)){if(e.ok)continue;const k=e.r.id;if(!per.has(k))per.set(k,[]);per.get(k).push(e)}
 for(const [id,E] of per){const r=E[0].r,L=E.reduce((s,e)=>s+e.L,0),lv=C.lvOf(r.lv);o.push(['f',`${lv?lv.name:''}: ${r.name} – Absturzhöhe ${f2(E[0].hA)} m, ${f2(L)} m offene Kante ohne Absturzsicherung (Loggia). SIA 358: Brüstung oder Geländer 1.00 m.`,id,QS])}}catch(e){console.warn('ug6 Prüfung',e)}return o});
// Schnellkorrektur: an jede offene Kante, nie automatisch
function sichern(rid,art){const r=C.M.rooms.find(x=>x.id===rid);if(!r)return null;const E=offeneKanten(r.lv).filter(e=>e.r===r&&!e.ok);if(!E.length)return 'Schon gesichert.';
 const M=C.M;let n=0;
 for(const e of E){const u=nrm(sub(e.b,e.a)),c=C.centroid?C.centroid(r.poly):r.poly.reduce((s,q)=>add(s,mul(q,1/r.poly.length)),[0,0]);let nO=[u[1],-u[0]];if(dot(sub(c,e.a),nO)>0)nO=mul(nO,-1);
  if(art==='massiv'){const id=nidP('BR');brList().push({id,lv:r.lv,r:r.id,a:e.a.map(r4),b:e.b.map(r4),n:nO.map(r4),d:.2,h:1.0});n++}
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
  if(!e.ok&&!C.PRINTING)o+=`<line data-ug6fix="${esc(e.r.id)}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="transparent" stroke-width="14" style="cursor:pointer;pointer-events:stroke"><title>Absturzsicherung fehlt (SIA 358) – anklicken zum Wählen</title></line>`+`<line data-ug6offen="1" pointer-events="none" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#d0021b" stroke-width="2" stroke-dasharray="6 4" transform="translate(0,0)"/>`}
 for(const g of brList()){if(g.lv!==lv)continue;const n=g.n||[0,1],d=g.d||.2,R=[g.a,g.b,add(g.b,mul(n,-d)),add(g.a,mul(n,-d))];
  o+=`<polygon data-id="${esc(g.id)}" points="${R.map(P).join(' ')}" fill="${C.fillOf?C.fillOf(g.mat||'beton'):'#ddd'}" stroke="${C.sel===g.id?'#0a84ff':'#111'}" stroke-width="${C.lw(.35)}"/>`}}catch(e){console.warn('ug6',e)}
 return o?`<g data-ug6lg="1" pointer-events="visiblePainted">${o.replace(/<line /g,'<line pointer-events="none" ')}</g>`:''});
H.props.push((el,id)=>{if(!el||!/^BR\d/.test(id||''))return;const L=len(sub(el.b,el.a)),h=el.h||1,mat=el.mat||'beton';
 return`<p class="ttl">Brüstung ${esc(id)}</p><p class="sub">Massiv, Länge ${f2(L)} m.</p>`+
  C.row('Höhe OK über Boden cm',`<input type="number" step="1" data-ug6br="h" value="${Math.round(h*100)}">`)+
  C.row('Stärke cm',`<input type="number" step="1" data-ug6br="d" value="${Math.round((el.d||.2)*100)}">`)+
  C.row('Material',`<select data-ug6br="mat">${[['beton','Beton'],['mauer','Mauerwerk']].map(([k,n])=>`<option value="${k}" ${k===mat?'selected':''}>${n}</option>`).join('')}</select>`)+
  `<p class="sub" style="${h<1-1e-6?'color:#d0021b':''}">${h<1-1e-6?'Unter 1.00 m: SIA 358 verlangt 1.00 m Schutzhöhe (0.90 m genügt nur bei massiver Brüstung ab 20 cm Dicke).':'SIA 358: Schutzhöhe 1.00 m erfüllt.'}</p>`});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||!t.dataset.ug6br)return;const g=brList().find(x=>x.id===C.sel);if(!g)return;const k=t.dataset.ug6br;
 if(k==='mat')g.mat=t.value;else{const v=parseFloat(String(t.value).replace(',','.'));if(!isFinite(v))return;if(k==='h')g.h=Math.max(.3,Math.min(2,v/100));if(k==='d')g.d=Math.max(.1,Math.min(.5,v/100))}C.commit()});
H.build3.push((model3,{li,pick})=>{const M=C.M,THREE=C.THREE;if(!THREE)return;for(const g of brList()){const i=M.levels.findIndex(l=>l.id===g.lv);if(i<0||(C.cutTop&&i>li))continue;const z=M.levels[i].z,n=g.n||[0,1],d=g.d||.2;
  const R=[g.a,g.b,add(g.b,mul(n,-d)),add(g.a,mul(n,-d))],a=[],ids=[];C.prism(a,ids,g.id,R,z,z+(g.h||1));if(!a.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xc8c8c4,roughness:.9}));m.userData.ids=ids;m.castShadow=true;m.receiveShadow=true;model3.add(m);pick.push(m)}});

/* Brüstung hält am Abschluss (Christian 23.12.2026: «Brüstung muss beim Abschluss stehen und kann nicht verschoben werden, muss ja
   irgendwo halten»). Vor jedem Speichern: Liegt die Loggia auf einer Terrasse (mod/huelle), wird eine von Hand gesetzte Brüstung zum
   Rand dieser Terrasse (exakt auf der Fassade, an die Seitenwände angeschlossen, mod/tuer5) und das freie Stück verschwindet. Sonst
   springt eine verschobene Brüstung auf die offene Kante ihrer Loggia zurück. Höhe und Stärke bleiben. */
const cen=P=>P.reduce((s,q)=>[s[0]+q[0]/P.length,s[1]+q[1]/P.length],[0,0]),dst=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
let BRSAG=0;
function brHalten(){const L=C.M.bruestung;if(!L||!L.length)return;let n=0,m=0;
 for(let i=L.length-1;i>=0;i--){const g=L[i];if(!g||!g.a||!g.b)continue;const rs=C.M.rooms.filter(r=>r.lv===g.lv&&AUSSEN.test(r.name||'')&&r.poly&&r.poly.length>2);if(!rs.length)continue;
  const mp=mul(add(g.a,g.b),.5),r=rs.find(q=>q.id===g.r)||rs.slice().sort((x,y)=>dst(mp,cen(x.poly))-dst(mp,cen(y.poly)))[0];if(dst(mp,cen(r.poly))>10)continue;
  if(terrUnter(g.lv,r)){const el=(C.M.terrasse||[]).find(e=>e.lv===g.lv);if(el){if(el.rand!=='bruestung'){el.rand='bruestung';el.fix=1}L.splice(i,1);n++;continue}}
  const u=nrm(sub(g.b,g.a)),P=r.poly;let best=null,bd=1e9;
  for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length],Ln=len(sub(b,a));if(Ln<.3||anWand(g.lv,a,b)>.5)continue;const v=nrm(sub(b,a));if(Math.abs(cr(u,v))>.08)continue;
   const d=Math.abs(cr(v,sub(mp,a)));if(d<bd){bd=d;best=[a,b]}}
  if(!best)continue;const [a,b]=best;const ein=Math.abs(cr(nrm(sub(b,a)),sub(g.a,a)))<.01&&Math.abs(cr(nrm(sub(b,a)),sub(g.b,a)))<.01;
  g.r=r.id;if(ein&&Math.min(dst(g.a,a)+dst(g.b,b),dst(g.a,b)+dst(g.b,a))<.01)continue;
  const ve=nrm(sub(b,a));let nO=[ve[1],-ve[0]];if(dot(sub(cen(P),a),nO)>0)nO=mul(nO,-1);g.a=a.map(r4);g.b=b.map(r4);g.n=nO.map(r4);m++}
 if((n||m)&&C.say&&Date.now()-BRSAG>1500){BRSAG=Date.now();C.say(n?'Brüstung steht jetzt am Abschluss der Loggia, als Fortsetzung der Fassade und an die Seitenwände angeschlossen.':'Die Brüstung bleibt an der offenen Kante der Loggia (sie muss dort halten). Höhe und Stärke rechts ändern.')}}
(H.vorCommit||(H.vorCommit=[])).push(()=>{try{brHalten()}catch(e){console.warn('ug6 Brüstung',e)}});

C.ug6={quelle,uebernehmen,stempelFrei,doppelWeg,offeneKanten,sichern,autoSegs,terrSichern:(...a)=>terrSichern(...a),terrBruestung:(...a)=>terrBruestung(...a)};

/* Rote Linie anklicken (Christian 22.12.2026: «die Loggia habe ich sogar angeschrieben, aber es passiert nichts … mit der Absturzsicherung
   vorne dran»): sagt, was fehlt, und bietet Brüstung, Staketen oder Glas an. Das ist der erste Vorschlag; danach durch Anklicken alles
   anpassen (Geländer: Baukasten mod/gelaender.js, Brüstung: Höhe/Stärke hier). Nie automatisch. */
let WAHL=null;
function wahlZu(){if(WAHL){WAHL.remove();WAHL=null}}
function terrWahl(lv){const A=C.huelle&&C.huelle.ana&&C.huelle.ana();const t=A&&(A.terr||[]).find(q=>q.hi&&q.hi.id===lv&&terrOffen(q).length);if(!t)return null;
 const r=C.M.rooms.find(q=>q.lv===lv&&AUSSEN.test(q.name||'')&&q.poly&&terrUnter(lv,q)===t),E=terrOffen(t);return{t,name:r?r.name:'Terrasse',E,el:(C.M.terrasse||[]).find(e=>e.lv===lv)}}
function terrSichern(lv,art){const w=terrWahl(lv);if(!w||!w.el)return null;const el=w.el;
 if(art==='massiv'){el.rand='bruestung';el.fix=1;return{msg:'Massive Brüstung 1.00 m an der offenen Kante (SIA 358).',sel:el.id}}
 const L=w.E.reduce((s,e)=>s+e.L,0),hA=Math.max(...w.E.map(e=>e.hA)),txt=`Terrasse – Absturzhöhe ${f2(hA)} m, ${f2(L)} m Rand ohne Absturzsicherung (SIA 358: ab 1.00 m Geländer nötig).`;
 const f=(C.hgFix||[]).find(q=>q[1]===(art==='glas'?'Glasgeländer':'Staketen')&&q[0].test(txt));if(!f)return null;const vor=new Set((C.M.gelaender||[]).map(g=>g.id));const m=f[2](['f',txt,el.id]);
 const neu=(C.M.gelaender||[]).find(g=>!vor.has(g.id));return{msg:m,sel:neu?neu.id:el.id}}
// Geländer am Rand einer Terrasse wieder durch die Brüstung ersetzen (alle Geländer an diesem Terrassenrand)
function gelTerr(g){if(!C.huelle||!C.huelle.ana||!C.gelP)return null;const A=C.huelle.ana();if(!A)return null;const u=nrm(sub(g.b,g.a)),m=mul(add(g.a,g.b),.5);
 for(const t of A.terr||[]){if(!t.hi||t.hi.id!==g.lv||t.s.belag!=='platten')continue;const E=C.gelP(t).free||[];if(E.some(e=>Math.abs(cr(e.u,u))<.08&&Math.abs(cr(e.u,sub(m,e.a)))<.6))return{t,E}}return null}
function terrBruestung(gid){const M=C.M,g=(M.gelaender||[]).find(x=>x.id===gid);if(!g)return null;const q=gelTerr(g);if(!q)return null;const el=(M.terrasse||[]).find(e=>e.lv===g.lv);if(!el)return null;
 const auf=x=>{const u=nrm(sub(x.b,x.a)),m=mul(add(x.a,x.b),.5);return x.lv===g.lv&&q.E.some(e=>Math.abs(cr(e.u,u))<.08&&Math.abs(cr(e.u,sub(m,e.a)))<.6)};
 const weg=M.gelaender.filter(auf);for(const x of weg){C.del?C.del(x.id):M.gelaender.splice(M.gelaender.indexOf(x),1)}el.rand='bruestung';el.fix=1;return{n:weg.length,sel:el.id}}
(H.ctx=H.ctx||[]).push((el,id)=>{if(!el||!id||!/^GL/.test(id)||!gelTerr(el))return null;
 return[{t:'Statt Geländer: Brüstung (Beton)',f:()=>{const r=terrBruestung(id);if(!r)return;C.commit();C.selTeil='bru';C.select(r.sel);C.say(`Brüstung Beton 1.00 m statt ${r.n} Geländer (SIA 358). Ctrl+Z holt zurück.`)}}]});
function wahlAuf(rid,x,y){wahlZu();let E,nm,TL=null;
 if(rid.startsWith('T:')){TL=rid.slice(2);const w=terrWahl(TL);if(!w)return;E=w.E;nm=w.name}
 else{const r=C.M.rooms.find(q=>q.id===rid);if(!r)return;E=offeneKanten(r.lv).filter(e=>e.r===r&&!e.ok);nm=r.name}if(!E.length)return;
 const L=E.reduce((s,e)=>s+e.L,0);WAHL=document.createElement('div');WAHL.id='ug6wahl';
 WAHL.style.cssText=`position:fixed;left:${Math.min(x+8,innerWidth-300)}px;top:${Math.min(y+8,innerHeight-170)}px;z-index:40;background:#fff;border:1px solid #cfd6de;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.18);padding:10px 12px;font-size:13px;width:280px`;
 WAHL.innerHTML=`<b style="color:#d0021b">Absturzsicherung fehlt</b><div style="margin:4px 0 8px;color:#444">«${esc(nm)}»: ${f2(L)} m offene Kante, Absturzhöhe ${f2(E[0].hA)} m. SIA 358: Schutzhöhe 1.00 m.</div>`+
  `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="ib pri" data-ug6w="massiv">Brüstung massiv</button><button class="ib" data-ug6w="stak">Staketen</button><button class="ib" data-ug6w="glas">Glas</button></div>`+
  `<div style="margin-top:6px;color:#666;font-size:12px">Erster Vorschlag – danach anklicken und alles anpassen.</div>`;
 document.body.appendChild(WAHL);
 WAHL.addEventListener('pointerdown',ev=>ev.stopPropagation());
 WAHL.addEventListener('click',ev=>{const b=ev.target.closest('[data-ug6w]');if(!b)return;const art=b.dataset.ug6w;const vor=new Set([...brList(),...(C.M.gelaender||[])].map(g=>g.id));
  if(TL){const r=terrSichern(TL,art);wahlZu();C.commit();if(r){C.sel=r.sel;C.renderProps&&C.renderProps();C.renderPlan&&C.renderPlan();C.say((r.msg||'Gesetzt.')+(art==='massiv'?' Höhe im Schnitt am Griff ziehen oder eintippen.':' Anklicken zum Anpassen.'))}return}
  const msg=sichern(rid,art);wahlZu();C.commit();const neu=[...brList(),...(C.M.gelaender||[])].find(g=>!vor.has(g.id));if(neu){C.sel=neu.id;C.renderProps&&C.renderProps()}C.renderPlan&&C.renderPlan();if(msg)C.say(msg+' Anklicken zum Anpassen.')})}
// Trefferlinie über der rot gestrichelten Terrassenkante (mod/gelaender zeichnet sie ohne Klick)
H.planDraw.push(lv=>{if(C.viewMode!=='plan'||C.blatt||C.PRINTING)return'';let o='';try{const A=C.huelle&&C.huelle.ana&&C.huelle.ana();if(!A)return'';const W=C.W2S;
 for(const t of A.terr||[]){if(!t.hi||t.hi.id!==lv)continue;for(const e of terrOffen(t)){const a=W(add(e.a,mul(e.n,.12))),b=W(add(e.b,mul(e.n,.12)));
  o+=`<line data-ug6fix="T:${esc(lv)}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="transparent" stroke-width="14" style="cursor:pointer" pointer-events="stroke"><title>Absturzsicherung fehlt (SIA 358) – anklicken zum Wählen</title></line>`}}}catch(e){console.warn('ug6 Terrassenkante',e)}return o});
H.down.unshift((e,p)=>{const t=e.target&&e.target.closest&&e.target.closest('[data-ug6fix]');if(!t||e.button!==0)return false;wahlAuf(t.getAttribute('data-ug6fix'),e.clientX,e.clientY);return true});
document.addEventListener('pointerdown',e=>{if(WAHL&&!WAHL.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-ug6fix]')))wahlZu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')wahlZu()});
