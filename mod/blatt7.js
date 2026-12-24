// mod:blatt7 – Nachweisblätter Baugesuch sauber (Christian 21.12.2026)
// 1. AZ- und Geschossflächen-/Kubisch-Ansichten zeigen nur das Gebäude mit den Flächen: keine Parzellen, Höhenlinien, Luftbild,
//    Geometer-/Umgebungsdaten, Gewässer, Nachbarn, Unterlagen, Schnittlinien («im Hintergrund die Parzellen und Höhenlinien aber
//    etwas wild. dies braucht es dort nicht»). Was trotzdem weit über das Gebäude hinausragt, fällt weg, damit der Rahmen der
//    Ansicht (und damit ihr Titel) eng um die Zeichnung liegt.
// 2. Festes Raster auf den Nachweisblättern («AZ sheet layout odd»): Reihe 1 Situation/Grundriss Baugespann, Reihe 2 Geschosse
//    von unten nach oben (UG, EG, OG, Attika), Reihe 3 Schnitte/Fassaden; in einer Reihe gleiche Zellenbreite, Zeichnungen unten
//    bündig, Titel direkt darunter. Alles links der Tabellenspalte (200 mm) und innerhalb des Rahmens; kleinstes Format, das passt.
// 3. Baugespann: Untergrund je Profilstange (worauf sie steht) – Standard «Wiese»; «Belag» nur auf einer Terrasse/einem Vorplatz/
//    Sitzplatz im Erdgeschoss, «Dach» nur auf einem bestehenden Bauteil darunter (Phase Bestand); von Hand umstellbar
//    (Punkt im Baugespann-Grundriss anklicken oder Liste rechts). «Villmergen ist alles eine Wiese.»
const C=window.CAD;
const XV=C.HOOKS.views;

/* ---------- 1. Hintergrund weg ---------- */
// Elemente der Umgebung/Unterlagen (Attribute der jeweiligen Module) und Schnittmarken
const WEG=['[data-ul]','[data-ul3]','[data-ul3s]','[data-ul3lin]','[data-ul3p]','[data-dtmhl]','[data-dtm]','[data-geokote]','[data-geohp]','[data-geoter]',
 '[data-grenzpkt]','[data-bauzone]','[data-galinie]','[data-gatxt]','[data-gewraum]','[data-gewlinie]','[data-gewtxt]','[data-hwzone]','[data-luftbild]',
 '[data-kataster]','[data-katdetail]','[data-baeume]','[data-zonen]','[data-stg]','[data-ausschnitt]','[data-ausrahmen]','[data-ausgriff]','[data-hgm]',
 '.hgmarks','.hint','[data-sec]','[data-s2flip]','[data-raster]','[data-rgp]','[data-rga]','[data-rgd]','[data-rgm]','[data-rgspan]','[data-baul]',
 '[data-baulmass]','[data-baulhit]','[data-ug6ul]','[data-dwl]','[data-dwp]','[data-dwraum]','[data-dwmark]','[data-dwrahmen]','[data-umgstr]','[data-umgmitte]',
 '[data-snb]','[data-sgeb]','[data-grpt]','[data-avtxt]','[data-nord]','[data-ivhb]'].join(',');
const FORM='line,polyline,polygon,path,rect,circle,ellipse,text,image,use';
// art: az|ga|kub (Grundriss), lv: Geschoss. Läuft nach dem Zeichnen der Nachweis-Ansicht (mod/nachweise.js render).
function sauber(art,lv){const sv=C.svg;if(!sv)return 0;let n=0;
 sv.querySelectorAll(WEG).forEach(e=>{if(!e.closest('[data-nw]')){e.remove();n++}});
 if(!['az','ga','kub'].includes(art))return n;n+=rest(sv,lv);
 // Flächenangabe (mod/nachweise.js data-nwcap) unter den Inhalt, darunter folgt auf dem Blatt der Titel
 const cp=sv.querySelector('[data-nwcap]');if(cp){const hid=[cp,...[...sv.children].filter(q=>q.tagName==='rect'&&+q.getAttribute('width')>=sv.clientWidth-1)];hid.forEach(q=>q.style.display='none');let bb=null;try{bb=sv.getBBox()}catch(e){}hid.forEach(q=>q.style.display='');
  if(bb&&bb.height)cp.setAttribute('transform',`translate(0 ${(bb.y+bb.height+Math.max(10,C.T(4))).toFixed(1)})`)}
 return n}
function rest(sv,lv){let n=0;
 // Rest: alles, was mehr als 6 m über das Gebäude hinausragt (Kurven, Nachbarn, Strassen ohne eigenes Merkmal)
 const e=C.extents(lv);if(!e)return n;const m=6,a=C.W2S([e[0]-m,e[3]+m]),b=C.W2S([e[2]+m,e[1]-m]);
 const R=sv.getBoundingClientRect(),bx=[Math.min(a[0],b[0])+R.left,Math.min(a[1],b[1])+R.top,Math.max(a[0],b[0])+R.left,Math.max(a[1],b[1])+R.top];
 for(const el of [...sv.querySelectorAll(FORM)]){if(el.closest('defs,clipPath,pattern,mask,marker,symbol,[data-nw]'))continue;
  const r=el.getBoundingClientRect();if(!r.width&&!r.height)continue;
  if(r.left<bx[0]-1||r.top<bx[1]-1||r.right>bx[2]+1||r.bottom>bx[3]+1){el.remove();n++}}
 // leere Gruppen weg
 for(const g of [...sv.querySelectorAll('g')].reverse())if(!g.children.length&&!g.textContent.trim()&&!g.closest('defs'))g.remove();
 return n}

/* ---------- 2. Raster auf dem Blatt ---------- */
const reihe=v=>{const a=String(v).replace(/^nw:/,'').split('.')[0];return a==='azsit'||a==='hangsit'||a==='bg'?0:a==='az'||a==='ga'||a==='kub'?1:2};
const RAND={l:28,r:215,o:20,u:16},GAP=12,TIT=13;// Titel: 8 mm unter der Zeichnung + Massstab 6.5 mm
// setzt vp.x/vp.y; true = alles passt aufs Blatt
function raster(S){const RG=[1,2,0];S.vps.sort((p,q)=>RG.indexOf(reihe(p.v))-RG.indexOf(reihe(q.v)));/* Plankopf: Massstab/Balken der Geschosse zuerst */const [W,H]=C.shDim(S),x0=RAND.l,x1=W-RAND.r,y0=RAND.o,y1=H-RAND.u;
 const R=[[],[],[]];S.vps.forEach(vp=>R[reihe(vp.v)].push(vp));let y=y0,ok=true;
 for(const row of R){if(!row.length)continue;const rs=row.map(vp=>C.renderVP(vp)),cw=Math.max(...rs.map(r=>r.w));
  // Zeilen umbrechen: gleiche Zellenbreite, so viele nebeneinander wie Platz haben
  const per=Math.max(1,Math.floor((x1-x0+GAP)/(cw+GAP)));if(cw>x1-x0)ok=false;
  for(let i=0;i<row.length;i+=per){const part=row.slice(i,i+per),pr=rs.slice(i,i+per),h=Math.max(...pr.map(r=>r.h));
   part.forEach((vp,j)=>{const r=pr[j],left=x0+j*(cw+GAP);vp.x=Math.round((left+r.w/2)*10)/10;vp.y=Math.round((y+h-r.h/2)*10)/10});
   y+=h+TIT+GAP}}
 if(y-GAP>y1)ok=false;return ok}
C.nwPlace=raster;C.nwSauber=sauber;

/* ---------- 3. Baugespann: Untergrund der Profilstangen ---------- */
const UNTER=['Wiese','Belag','Dach'];
const BELAG=/terrasse|sitzplatz|vorplatz|platz|zugang|weg|belag|parkplatz|parkfeld|zufahrt|hof/i;
const inP=(p,P)=>C.inPoly(p,P);
const segD=(p,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],L=v[0]*v[0]+v[1]*v[1]||1e-12,t=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L));return Math.hypot(p[0]-a[0]-v[0]*t,p[1]-a[1]-v[1]*t)};
const randD=(p,P)=>{let d=1e9;for(let i=0;i<P.length;i++)d=Math.min(d,segD(p,P[i],P[(i+1)%P.length]));return d};
// Untergrund aus dem Modell: x={p,z}, L=Geschosse aufsteigend, geo(lv)=levelGeo
function unterAuto(x,N){const L=C.M.levels.slice().sort((a,b)=>a.z-b.z);
 // Dach: Punkt deutlich innerhalb eines bestehenden Geschosses, das unter der Stange endet (Aufstockung, Anbau auf Bestand)
 for(const l of L){if(l.z+l.h>x.z-.05)continue;const ws=C.M.walls.filter(w=>w.lv===l.id);if(!ws.length||!ws.every(w=>w.ph==='b'&&!w.ab))continue;
  const g=N.levelGeo(l.id);if(g.gf&&inP(x.p,g.gf)&&randD(x.p,g.gf)>.1)return'Dach'}
 // Belag: Terrasse/Vorplatz/Sitzplatz (Raum im Erdgeschoss bzw. untersten Geschoss über Terrain) an der Stelle
 const eg=L.find(l=>Math.abs(l.z)<.01)||L.find(l=>N.levelKind(l)!=='UG')||L[0];
 if(eg)for(const r of C.M.rooms.filter(r=>r.lv===eg.id&&BELAG.test(r.name||''))){if(inP(x.p,r.poly)||randD(x.p,r.poly)<.1)return'Belag'}
 return'Wiese'}
const key=p=>p[0].toFixed(2)+'/'+p[1].toFixed(2);
// wird von bgCalc() (mod/nachweise.js) für jeden Profilpunkt aufgerufen
// Höhe des Dachs unter der Stange: oberstes Geschoss unter ihr, dessen Umriss den Punkt enthält
function dachZ(x,N){const L=C.M.levels.slice().sort((a,b)=>b.z-a.z);for(const l of L){if(l.z+l.h>x.z-.05)continue;const g=N.levelGeo(l.id);if(g.gf&&(inP(x.p,g.gf)||randD(x.p,g.gf)<.1))return l.z+l.h}return null}
C.bgUnter=(x,N)=>{const s=N.S(),h=s.bgU&&s.bgU[key(x.p)];x.unterAuto=unterAuto(x,N);x.unter=UNTER.includes(h)?h:x.unterAuto;x.unterHand=UNTER.includes(h);x.dachZ=x.unter==='Dach'?dachZ(x,N):null;return x.unter};
function setzen(p,v){const s=C.NW.S();s.bgU=s.bgU||{};const k=key(p);if(v&&UNTER.includes(v))s.bgU[k]=v;else delete s.bgU[k];C.commit();C.renderPlan();C.renderProps&&C.renderProps()}
// Klick auf einen Profilpunkt im Baugespann-Grundriss: Wiese → Belag → Dach → wieder automatisch
document.addEventListener('mousedown',e=>{if(C.viewMode!=='nw'||e.button!==0)return;const g=e.target.closest&&e.target.closest('#svg [data-nwpkt]');if(!g)return;
 const B=C.NW.bgCalc(),x=B.pts.find(q=>q.nr===g.dataset.nwpkt);if(!x)return;e.stopPropagation();e.preventDefault();
 const v=UNTER[(UNTER.indexOf(x.unter)+1)%UNTER.length],h=v===x.unterAuto?null:v;
 setzen(x.p,h);C.say(`Profilstange ${x.nr} steht auf: ${v}${h?' (von Hand)':' (automatisch)'}.`)},true);
document.addEventListener('change',e=>{const t=e.target.closest&&e.target.closest('[data-bgu]');if(!t)return;const B=C.NW.bgCalc(),x=B.pts.find(q=>q.nr===t.dataset.bgu);if(x)setzen(x.p,t.value||null)});
// Liste rechts in der Baugespann-Ansicht
C.bgUnterHtml=B=>`<div data-bgulist="1">${B.pts.map(x=>C.row(x.nr+' '+(x.zeigt||''),`<select data-bgu="${x.nr}"><option value="">${C.esc(x.unterAuto)} (automatisch)</option>${UNTER.map(u=>`<option value="${u}" ${x.unterHand&&x.unter===u?'selected':''}>${u}</option>`).join('')}</select>`)).join('')}</div>`;
void XV;
// Grundriss auf einem Planblatt: Umgebung/Unterlagen weg und nichts mehr als 6 m über das Gebäude hinaus, sonst springt das Format
// auf A0 und der Grundriss liegt neben dem Papier (Plankontrolle 911, 24.12.2026). Aufruf aus renderVP (index.html).
C.blattSauber=lv=>{const sv=C.svg;if(!sv)return;sv.querySelectorAll(WEG).forEach(e=>{if(!e.closest('[data-nw]'))e.remove()});rest(sv,lv)};
// Situation auf einem Planblatt: Ausschnitt Parzelle und Gebäude plus 25 m, statt des ganzen Katasters auf A0 (Plankontrolle 911, 24.12.2026)
C.blattBox=k=>{if(k!=='sit')return null;const sv=C.svg;if(!sv)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 // gezeichnete Parzelle und Neubau (Lage gedreht wie in der Situation), Rand 25 m
 for(const el of sv.querySelectorAll('[data-parzgruen],[data-bauparz],[data-neubau]')){let b;try{b=el.getBBox()}catch(e){continue}const m=el.getCTM&&sv.getCTM?sv.getCTM().inverse().multiply(el.getCTM()):null;
  const pts=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>m?[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]:[x,y]);
  for(const [x,y] of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}
 if(!(x1>x0))return null;const m=C.T?C.T(25000/(C.scale||500)):0;return[x0-m,y0-m,x1+m,y1+m]};
