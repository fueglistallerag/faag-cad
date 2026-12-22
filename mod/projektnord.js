// mod:projektnord – Projektnorden aus einer Gebäudekante oder Grenze (Christian 21.12.2026: «Situationsplan echt geordnet …
//  zum Zeichnen … am besten dreht, dass auf der längeren Seite … die gerade liegt und nachher die Wände im rechten Winkel nach oben
//  gehen»; Grundsatz 20.12.2026: das Modell bleibt orthogonal, der Geometerplan dreht darunter).
// 1. Situation immer echt nach Norden: die Ansicht der Situation dreht um die Drehung der Georeferenz (C.SROT im Kern, wie C.VROT
//    für «Plan drehen»); der Nordpfeil zeigt dann nach oben. Grundriss, Schnitte, Fassaden bleiben im Projektnorden.
// 2. Rechtsklick auf eine schräge Wand › «Als Projektnorden» bzw. Rechtsklick an eine Parzellengrenze › «Grenze als Projektnorden»:
//    Modell (alle Geschosse), Parzelle/Umgebung und Unterlagen drehen gemeinsam so, dass diese Kante waagrecht (oder senkrecht,
//    was näher liegt) liegt. Die Georeferenz dreht mit: in LV95 bleibt alles, wo es war (Situation unverändert), nur das Zeichnen
//    geht jetzt rechtwinklig zu dieser Kante. Ein Schritt, Ctrl+Z macht ihn rückgängig.
const C=window.CAD,H=C.HOOKS;
const DEG=Math.PI/180;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const RT=(p,deg)=>{const a=(deg||0)*DEG,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c]};
const G=()=>C.GEL&&C.GEL.G();
const geoOk=()=>{const g=G();return !!(g&&g.o&&isFinite(g.o[0]))};

// Situation echt nach Norden
H.refresh.push(()=>{const g=G(),r=geoOk()?(+g.rot||0):0;if(C.SROT!==r){C.SROT=r;if(C.viewMode==='sit')C.renderPlan()}});
H.start.push(()=>{const g=G();C.SROT=geoOk()?(+g.rot||0):0});

// Winkel, um den gedreht werden muss: Kante auf die nächste Achse (−45° … 45°)
function winkelZu(a,b){let t=Math.atan2(b[1]-a[1],b[0]-a[0])/DEG;t=((t%90)+90)%90;if(t>45)t-=90;return Math.round(t*1e6)/1e6}
function alleIds(){const M=C.M,L=[...(M.walls||[]),...(M.rooms||[]),...(M.dims||[]),...(M.texts||[]),...(M.stairs||[]),...(M.kamine||[])];
 for(const x of C.XK||[])if(Array.isArray(M[x.k]))L.push(...M[x.k]);return[...new Set(L.map(e=>e&&e.id).filter(Boolean))]}
function drehen(theta,wo){if(!theta||Math.abs(theta)<1e-6){C.say(`${wo} liegt schon gerade.`);return false}
 const K=C.kontext;if(!K||!K.snapOf||!K.xform||!K.rotF){C.say('Drehen nicht verfügbar.');return false}
 const Hh=C.GEL.footHull(),cm=P=>{let A=0,x=0,y=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],k=a[0]*b[1]-b[0]*a[1];A+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k}return Math.abs(A)>1e-9?[x/3/A,y/3/A]:null};
 const ids=alleIds();let c=Hh.length?[Hh.reduce((s,q)=>s+q[0],0)/Hh.length,Hh.reduce((s,q)=>s+q[1],0)/Hh.length]:null;// gleiche Mitte wie GEL.siteRot (Mittel der Hülle), sonst wandert die Lageif(!c){const e=C.extents(C.M.cur);c=e?[(e[0]+e[2])/2,(e[1]+e[3])/2]:[0,0]}
 const g0=G(),toLV=q=>{const g=G(),a=(g.rot||0)*DEG;return[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)]};
 const an=-theta,S=K.snapOf(ids),T=K.rotF(c,an),Lb=geoOk()?toLV(c):null;K.xform(S,T.fp,T.fv,an,null);C.refitRooms=true;
 // Dach mit eigener Geometrie (Punkte) mitdrehen
 const R=C.M.roof;if(R)for(const k of ['poly','pts','a','b','p'])if(Array.isArray(R[k])){if(typeof R[k][0]==='number')R[k]=T.fp(R[k]);else R[k]=R[k].map(q=>Array.isArray(q)?T.fp(q):q)}
 // Parzelle, Umgebung, Georeferenz: siteRot dreht um die Gebäudemitte (jetzt schon gedreht, gleiche Mitte) und gleicht g.rot aus
 const g=G();if(g&&C.GEL.siteRot)C.GEL.siteRot(an);
 // siteRot dreht um die Mitte der neuen Hülle; weicht sie ab, Gebäude in LV95 zurückschieben (Parzelle bleibt, siteMove)
 if(Lb&&C.GEL.siteMove){const La=toLV(c),e=[Lb[0]-La[0],Lb[1]-La[1]];if(Math.hypot(e[0],e[1])>1e-7)C.GEL.siteMove(RT([-e[0],-e[1]],-(+g.rot||0)).map(v=>v))}
 // Unterlagen (Bestandespläne, fremde DWG): mitdrehen; Geometerpläne in LV95 folgen der Georeferenz
 const U=window.UNTERLAGE;if(U&&U.UL)for(const u of Object.values(U.UL).flat()){if(!u)continue;if(u.g3&&u.g3.lv95&&C.ul3&&C.ul3.geoPlace&&C.ul3.geoPlace(u))continue;
  u.r=(+u.r||0)+an*DEG;u.t=T.fp(u.t||[0,0]);u._sig=null}
 if(U&&U.save)U.save();if(C.M.planRot){delete C.M.planRot;C.VROT=0}
 C.commit();if(C.allesZeigen&&C.viewMode==='plan')C.allesZeigen();
 C.say(`${wo} als Projektnorden: Modell, Parzelle und Unterlagen um ${(Math.round(an*100)/100).toFixed(2)}° gedreht – Wände jetzt rechtwinklig dazu. In LV95 bleibt alles an seinem Ort (Situation weiter nach Norden). Rückgängig mit Ctrl+Z.`);return true}

/* ---------- Seite wählen (Christian 22.12.2026: «die Wand mit 1757 will ich als horizontale Wand haben, unten dran im Plan und dann so
   den Plan ausrichten»): nach der Wahl der Wand oder Grenze sagt man, wo sie im Plan liegen soll – unten (Vorgabe), oben, links, rechts.
   Gemessen wird mit der Normalen der Kante, die vom Haus (bei einer Grenze: von der Parzelle) weg zeigt. */
const SEITEN=[['unten',-90],['oben',90],['links',180],['rechts',0]];
const mitte=P=>P&&P.length?[P.reduce((s,q)=>s+q[0],0)/P.length,P.reduce((s,q)=>s+q[1],0)/P.length]:null;
function bezug(wo){if(wo==='Grenze'){const g=G();return mitte(g&&g.parz)}return mitte(C.GEL.footHull())}
function seiteWinkel(a,b,ref,seite){const t=Math.atan2(b[1]-a[1],b[0]-a[0])/DEG,m=[(a[0]+b[0])/2,(a[1]+b[1])/2];let n=t-90;
 if(ref){const nx=Math.cos(n*DEG),ny=Math.sin(n*DEG);if(nx*(m[0]-ref[0])+ny*(m[1]-ref[1])<0)n=t+90}
 const ziel=(SEITEN.find(x=>x[0]===seite)||SEITEN[0])[1];let an=ziel-n;an=((an%360)+540)%360-180;// −180 … 180
 return Math.round(-an*1e6)/1e6}// drehen() dreht um −theta
function seiteJetzt(a,b,ref){for(const [k] of SEITEN)if(Math.abs(seiteWinkel(a,b,ref,k))<0.01)return k;return null}
function nachSeite(a,b,wo,seite,lbl){const th=seiteWinkel(a,b,bezug(wo),seite);if(Math.abs(th)<1e-6){C.say(`${lbl||wo} liegt schon ${seite} im Plan.`);return false}
 const ok=drehen(th,lbl||wo);if(ok)C.say(`${lbl||wo} liegt jetzt waagrecht/senkrecht ${seite} im Plan. Modell, Parzelle und Unterlagen gemeinsam gedreht, in LV95 bleibt alles am Ort. Rückgängig mit Ctrl+Z.`);return ok}
let WAHL=null;
function wahlZu(){if(WAHL){WAHL.remove();WAHL=null}}
function wahl(a,b,wo,x,y){wahlZu();const L=Math.hypot(b[0]-a[0],b[1]-a[1]),lbl=`${wo} ${L.toFixed(2)} m`,jetzt=seiteJetzt(a,b,bezug(wo));
 const d=document.createElement('div');d.id='pnWahl';d.className='ctxm';
 d.innerHTML=`<div class="hd">${lbl} als Projektnorden: wo soll sie im Plan liegen?</div>`+SEITEN.map(([k],i)=>`<div class="it${jetzt===k?' aus':''}" data-pnseite="${k}">${k[0].toUpperCase()+k.slice(1)}${i?'':' (Vorgabe)'}${jetzt===k?' <small>liegt schon so</small>':''}</div>`).join('');
 document.body.appendChild(d);const r=d.getBoundingClientRect();d.style.left=Math.max(4,Math.min(x,innerWidth-r.width-6))+'px';d.style.top=Math.max(4,Math.min(y,innerHeight-r.height-6))+'px';WAHL=d;
 d.onpointerdown=e=>e.stopPropagation();d.onclick=e=>{const it=e.target.closest('[data-pnseite]');if(!it||it.classList.contains('aus'))return;wahlZu();nachSeite(a,b,wo,it.dataset.pnseite,lbl)};
 C.say(`${lbl}: wählen, wo sie im Plan liegen soll (Enter = unten, Esc = abbrechen).`)}
document.addEventListener('pointerdown',e=>{if(WAHL&&!WAHL.contains(e.target))wahlZu()},true);
document.addEventListener('keydown',e=>{if(!WAHL)return;if(e.key==='Escape'){wahlZu();C.say('Abgebrochen.');e.preventDefault();e.stopPropagation()}
 if(e.key==='Enter'){const it=WAHL.querySelector('[data-pnseite]:not(.aus)');if(it){e.preventDefault();e.stopPropagation();it.click()}}},true);
document.head.insertAdjacentHTML('beforeend','<style>#pnWahl{position:fixed;z-index:60;background:#fff;border:1px solid #ccd;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:4px 0;min-width:220px;font-size:13px}#pnWahl .hd{padding:6px 12px;color:#555;font-size:12px;max-width:280px}#pnWahl .it{padding:6px 12px;cursor:pointer}#pnWahl .it:hover{background:#eef3fb}#pnWahl .it.aus{color:#999;cursor:default}#pnWahl small{color:#888}</style>');
const seitenMenu=(a,b,wo,lbl)=>{const j=seiteJetzt(a,b,bezug(wo));return SEITEN.map(([k],i)=>({t:k[0].toUpperCase()+k.slice(1)+' im Plan'+(i?'':' (Vorgabe)')+(j===k?' ✓':''),f:()=>nachSeite(a,b,wo,k,lbl)}))};

// Rechtsklick auf eine Wand: Untermenü unten/oben/links/rechts
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{if(!el||!id||C.kindOf(id)!=='wall'||!el.a||!el.b||el.arc)return null;if(C.viewMode!=='plan'&&C.viewMode!=='beide')return null;
 const L=Math.hypot(el.b[0]-el.a[0],el.b[1]-el.a[1]),lbl='Wand '+L.toFixed(2)+' m';return[{t:'Als Projektnorden ('+lbl+')',key:'›',sub:()=>seitenMenu(el.a,el.b,'Wand',lbl)}]});
// Rechtsklick an eine Parzellengrenze (Grundriss oder Situation)
function grenzeBei(p){const g=G();if(!g||!g.parz||g.parz.length<3||!p)return null;const P=g.parz,tol=Math.max(.6,8/((C.pv&&C.pv.s)||20));let best=null;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],v=sub2(b,a),L2=v[0]*v[0]+v[1]*v[1];if(L2<1)continue;const u=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/L2)),d=Math.hypot(p[0]-a[0]-v[0]*u,p[1]-a[1]-v[1]*u);
  if(d<tol&&(!best||d<best.d))best={a,b,d,L:Math.sqrt(L2)}}return best}
const sub2=(a,b)=>[a[0]-b[0],a[1]-b[1]];
(H.ctxLeer=H.ctxLeer||[]).push(p=>{if(!['plan','beide','sit'].includes(C.viewMode))return[];const e=grenzeBei(p);if(!e)return[];const lbl='Grenze '+e.L.toFixed(2)+' m';
 return[{t:`Grenze als Projektnorden (${e.L.toFixed(2)} m)`,key:'›',sub:()=>seitenMenu(e.a,e.b,'Grenze',lbl)}]});
H.commands.push(s=>{const m=s.match(/^projektnorden (?:aus )?(?:wand )?(w\w+)(?: (unten|oben|links|rechts))?$/i);if(!m)return null;const w=C.M.walls.find(x=>x.id.toLowerCase()===m[1].toLowerCase());if(!w)return'Wand nicht gefunden.';nachSeite(w.a,w.b,'Wand',(m[2]||'unten').toLowerCase());return' '});
C.projektnord={drehen,winkelZu,grenzeBei,seiteWinkel,nachSeite,wahl,bezug};
