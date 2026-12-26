// mod:garnitur – Garnituren im Grundriss 1:50 anwählen und verschieben (Christian 26.12.2026: «Handtuchstange, WC Papierhalter, etc. kann ich im
// Grundriss nicht anwählen. Möchte diese überall auch verschieben können, nicht nur im Detailplan»).
// Handtuch- und Duschtuchhalter, Papierhalter, WC-Bürste, Spiegelschrank, Armatur und Duschrinne: anklicken = blau, Masse rechts; ziehen = der Wand
// entlang oder an eine andere Wand des Raums; Pfeiltasten 1 cm (Shift 10 cm); Entf lässt das Teil weg.
// Es sind dieselben Teile wie im Nasszellenplan 1:20 (s.ausst am Apparat, mod/nassaus.js), darum stimmen Grundriss, Ansichten und 3D immer überein.
const C=window.CAD,H=C.HOOKS,A=C.ausst;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],r4=v=>Math.round(v*1e4)/1e4,halb=v=>Math.round(v*200)/200;
let GW=null,ZG=null;// gewähltes Teil {id,k}, laufendes Ziehen
const an=()=>C.viewMode==='plan'&&!C.blatt&&C.tool==='sel'&&C.scale<=50;
const app=()=>GW&&C.findAny(GW.id),teil=()=>{const e=app();return e&&(e.ausst||[]).find(t=>t.k===GW.k)};
const da=()=>{const e=app();return!!e&&e.lv===C.M.cur&&(GW.k==='rinne'?!!A.rinne(e):!!teil())};
const nam=()=>GW.k==='rinne'?'Duschrinne':A.name(app(),GW.k);
const weg=()=>{GW=ZG=null};
// Teil unter dem Zeiger, das nächste zuerst; schmale Teile haben 5 px Rand
function treffer(p){const tol=5/C.pv.s;let best=null;for(const e of C.M.symb||[]){if(e.lv!==C.M.cur||!e.p||e.ab)continue;for(const {k,P} of A.griffe(e,1)){
  let d=1e9;for(let i=0;i<P.length;i++){const a=P[i],v=sub(P[(i+1)%P.length],a),w=sub(p,a),l=v[0]*v[0]+v[1]*v[1]||1,t=Math.max(0,Math.min(1,(v[0]*w[0]+v[1]*w[1])/l));d=Math.min(d,Math.hypot(w[0]-v[0]*t,w[1]-v[1]*t))}
  if(C.inPoly(p,P))d=0;if(d<=tol&&(!best||d<best.d))best={d,id:e.id,k}}}return best}
// Alles, was über den Teilen liegt und selbst angeklickt wird
const DRUEBER='.grip,[data-grip],[data-ed],[data-tx],[data-sec],[data-door],[data-k3ang],[data-k3angt],[data-vr],[data-tr2],[data-tr2ed],[data-bdf],[data-kxbg]';
H.down.unshift((e,p)=>{if(e.button!==0||!an()||e.shiftKey||C.kontext&&C.kontext.MODE)return false;const t=e.target.closest&&!e.target.closest(DRUEBER)?treffer(p):null;
 if(!t){if(GW){weg();C.renderPlan();if(!C.sel)C.renderProps()}return false}
 const neu=!GW||GW.id!==t.id||GW.k!==t.k;if(C.sel||C.hl.size)C.select(null);GW={id:t.id,k:t.k};const s=app(),q=teil();ZG={p,s,t:q,t0:q&&{...q},ri:s.ri&&{...s.ri},bew:false};
 try{C.svg.setPointerCapture(e.pointerId)}catch(_){}C.renderPlan();C.renderProps();if(neu)C.say(nam()+': ziehen oder Pfeiltasten verschieben, Masse links, Entf lässt weg.');return true});
const schieben=(D,rund)=>{if(GW.k==='rinne')A.rinneZiehen(ZG.s,ZG.ri,D,rund);else A.planZiehen(ZG.s,ZG.t,ZG.t0,D,rund)};
H.move.unshift((e,p)=>{if(!ZG)return false;const d=sub(p,ZG.p);if(!ZG.bew&&Math.hypot(...d)*C.pv.s<=3)return true;ZG.bew=true;schieben(d,e.altKey?r4:halb);C.renderPlan();return true});
const fertig=()=>{C.commit();C.renderPlan();C.renderProps()};
H.up.unshift(()=>{if(!ZG)return false;const b=ZG.bew;ZG=null;if(b){fertig();const t=teil();C.say(nam()+' verschoben, auch im Nasszellenplan und im 3D.'+(t&&A.imWeg(app(),t)?' Steht vor einer Öffnung oder einem Apparat, bitte prüfen.':''))}return true});
H.keys.unshift((e,k)=>{if(!GW||!an()||!da())return false;
 if(k==='escape'){if(ZG){const {s,t,t0,ri}=ZG;if(t){for(const x of Object.keys(t))delete t[x];Object.assign(t,t0)}else if(ri)s.ri=ri;else delete s.ri}weg();C.renderPlan();C.renderProps();return true}
 if(ZG)return false;
 if(k==='delete'||k==='backspace'){e.preventDefault();const s=app(),n=nam();if(GW.k==='rinne')A.rinneSetzen(s,'v','ohne');else s.ausst=s.ausst.filter(t=>t.k!==GW.k);weg();fertig();C.say(n+' weggelassen. Ctrl+Z holt es zurück.');return true}
 const v={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,1],arrowdown:[0,-1]}[k];if(!v)return false;e.preventDefault();const st=e.shiftKey?.1:.01,s=app(),t=teil();
 ZG={s,t,t0:t&&{...t},ri:s.ri&&{...s.ri}};schieben([v[0]*st,v[1]*st],r4);ZG=null;fertig();return true});
H.modelSet.push(weg);
H.planDraw.unshift(()=>{if(GW&&(C.sel||C.hl.size||!an()||!da()))weg();return''});
H.props.unshift(el=>{if(el||!GW||!an()||!da())return null;const e=app();return`<p class="ttl">${C.esc(nam())}</p><p class="sub">Gehört zu: ${C.esc(C.SYMB.SYM[e.s].n)}. Ziehen verschiebt, auch an eine andere Wand. Gleich in Grundriss, Nasszellenplan und 3D.</p>`+A.block(e,GW.k)});
(H.auswahlWeg=H.auswahlWeg||[]).push(()=>{const w=!!GW;GW=null;return w});
(H.auswahl=H.auswahl||[]).push(()=>GW&&an()&&da()?'GA:'+GW.id+':'+GW.k:null);// mod:spalte Eigenschaften links
C.garnitur={ist:(id,k)=>!!GW&&GW.id===id&&GW.k===k,treffer,get wahl(){return GW}};
