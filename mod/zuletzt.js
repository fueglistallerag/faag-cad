// mod:zuletzt – Christian 22.12.2026: «Start aus BAUZENTRO soll echt dort immer sein, wo ich das letzte Mal aufgehört habe zu arbeiten.
// … wenn ich ein neues Projekt starte, dann in der Situation.» 25.12.2026: «wenn ich mit F5 neu lade, springt es immer auf das 3D.»
// Je Projekt und Browser wird gemerkt: Ansicht (alles aus der Liste links, Kamera, geteilte Ansicht), Geschoss, Massstab, Ausschnitt.
// Das offene Register merkt sich mod/oberflaeche.js. Zuerst gilt, was dieses Fenster zuletzt zeigte (sessionStorage, übersteht F5),
// sonst das zuletzt benützte Fenster (localStorage). Reine Ansicht: steht nie in der Zeichnung und zählt nicht als Änderung.
// Neues/leeres Projekt: Situation (mod/situation8). Bekanntes Projekt ohne gemerkte Ansicht oder Ansicht gelöscht: Grundriss, nicht 3D.
const C=window.CAD,H=C.HOOKS;
const P=()=>window.BZ_SERVER&&window.BZ_SERVER.projekt||null,BZ=()=>!!(P()&&P().id);
const KEY=()=>'bzcad-sicht:'+(BZ()?P().id:'frei');
const setView=v=>window.__cad.setView(v),baum=()=>document.getElementById('pbtree');
const li=k=>{const t=baum();return t&&k?t.querySelector('[data-pb="'+CSS.escape(k)+'"]'):null};
const bilder=n=>new Promise(q=>{const f=()=>n--?requestAnimationFrame(f):q();f()});
// Im Hintergrund stehen Bilder still, dann genügt eine Pause
const gezeichnet=()=>document.hidden?new Promise(q=>setTimeout(q,60)):bilder(3);
let FREI=false;try{FREI=!!localStorage.getItem('bzcad-proto-v4')}catch(_){}/* ohne BAUZENTRO: nur zur Zeichnung, die schon da war, nicht zu einer neuen */
let BEREIT=false,LETZT='',ZIEL,LAUF=0;

function lesen(){const M=C.M;if(!M||C.PRINTING)return null;const blatt=C.blattEdit&&C.blattEdit.anOrt&&C.blattEdit.anOrt(),vm=blatt?'layout':C.viewMode,an=baum()&&baum().querySelector('li.on');
 const o={vm,pb:an?an.dataset.pb:null,cur:M.cur,ans:M.ans||null,secA:M.secA||null,sheet:M.curSheet||null,sc:C.scale};
 if(vm==='layout'){const L=C.LPV;if(L&&L.fit)o.lpv={ox:L.ox,oy:L.oy,s:L.s}}
 else if(vm!=='d3')o.pv={cx:C.pv.cx,cy:C.pv.cy,s:C.pv.s};
 if((vm==='d3'||vm==='beide')&&C.cam&&C.ctl){if(C.kamera&&C.kamera.an)o.ka=C.kamera.an.id;else o.cam={p:C.cam.position.toArray(),t:C.ctl.target.toArray()};const S=C.sketch&&C.sketch.CUT;if(S)o.cut={on:!!S.on,lv:S.lv}}
 const v=C.vergleich;if(v&&v.on&&!(C.varvergleich&&C.varvergleich.st&&C.varvergleich.st.on))o.teil={dir:v.dir,lage:v.lage};
 return o}
// Ohne BAUZENTRO nur für dieses Fenster und erst, wenn jemand etwas getan hat
function merken(){if(!BEREIT||(!BZ()&&!SELBST))return;const o=lesen();if(!o)return;const s=JSON.stringify(o);if(s===LETZT)return;LETZT=s;
 try{sessionStorage.setItem(KEY(),s)}catch(_){}if(BZ())try{localStorage.setItem(KEY(),s)}catch(_){}}
function ziel(){if(ZIEL===undefined){ZIEL=null;for(const l of BZ()?['sessionStorage','localStorage']:FREI?['sessionStorage']:[])try{const o=JSON.parse(window[l].getItem(KEY())||'null');if(o&&o.vm){ZIEL=o;break}}catch(_){}}return ZIEL}
const leer=()=>!(C.M&&(C.M.walls||[]).length);

const EIGEN=['plan','sit','ansicht','schnitt','layout','d3','beide'];// die übrigen (Detail, Abwicklung, Nachweis …) öffnet ihr Eintrag links
async function anwenden(o){const M=C.M,lauf=++LAUF;if(!M||!o)return;
 try{if(o.cur&&C.lvOf(o.cur))M.cur=o.cur;if(o.ans)M.ans=o.ans;if(o.secA&&(M.secs||[]).some(s=>s.id===o.secA))M.secA=o.secA;if(o.sc&&o.sc!==C.scale)C.setScale(o.sc);
  let vm=o.vm,da=true;const war=C.viewMode;
  if(vm==='schnitt')da=!o.secA||(M.secs||[]).some(s=>s.id===o.secA);
  else if(vm==='layout'){da=(M.sheets||[]).some(s=>s.id===o.sheet);if(da)M.curSheet=o.sheet}
  else if(vm==='plan')da=!o.cur||!!C.lvOf(o.cur);
  else if(!EIGEN.includes(vm)){da=!!li(o.pb);if(da&&war!==vm)C.RB.pbRun(o.pb)}
  if(!da)vm='plan';
  if(EIGEN.includes(vm)&&war!==vm)setView(vm);
  if(vm==='ansicht'||vm==='schnitt')C.etbUI&&C.etbUI();
  if(o.teil&&da&&C.vergleich&&!C.vergleich.on){const b=o.teil.lage&&o.teil.lage.b;if(b&&b.av&&b.av!=='Basis'&&!(M.variants||[]).includes(b.av))b.av='Basis';C.vergleich.dir=o.teil.dir;C.vergleich.open();C.vergleich.lage=o.teil.lage}
  C.refresh(false);
  await gezeichnet();if(lauf!==LAUF)return;// neue Ansichten stellen sich im ersten Bild selbst ein, erst danach gilt der gemerkte Ausschnitt
  if(!da){window.__cad.fitPlan();C.renderPlan();return}
  if(o.lpv){Object.assign(C.LPV,o.lpv,{fit:true});C.renderPlan()}
  if(o.pv&&o.pv.s>0){Object.assign(C.pv,o.pv);C.renderPlan();C.insBild&&C.insBild()}
  if(o.cut&&C.sketch&&(o.cut.on!==!!C.sketch.CUT.on||o.cut.on&&o.cut.lv!==C.sketch.CUT.lv)&&(!o.cut.on||C.lvOf(o.cut.lv)))C.sketch.cut(o.cut.on,o.cut.lv);
  if(o.ka&&C.kamera&&C.kamera.liste().some(k=>k.id===o.ka)){if(!C.kamera.an)await C.kamera.oeffnen(o.ka)}
  else if(o.cam&&C.cam&&C.ctl){C.cam.position.fromArray(o.cam.p);C.ctl.target.fromArray(o.cam.t);C.ctl.update();if(C.wake3)C.wake3()}
 }catch(e){console.warn('zuletzt',e)}}
async function herstellen(){const o=ziel();if(o)return anwenden(o);if(!BZ()||leer())return;/* situation8 */if(C.viewMode!=='plan')setView('plan');await gezeichnet();window.__cad.fitPlan();C.renderPlan()}

// Selbst etwas getan hat nur, wer die fertige Oberfläche vor sich hatte: Mausrad, Klick oder die noch gedrückte F5-Taste während des Ladens
// zählen nicht. Genau das hat die gemerkte Stelle gelöscht und ins 3D geführt (25.12.2026).
let SELBST=false,OFFEN=0;
// Am Mausrad gedreht, bevor etwas zu sehen war, kommt erst nach dem Laden an und würde den Ausschnitt verstellen
const altesRad=e=>{if(!OFFEN||e.timeStamp<OFFEN){e.preventDefault();e.stopImmediatePropagation()}};window.addEventListener('wheel',altesRad,{capture:true,passive:false});
const oeffne=()=>{if(OFFEN)return;OFFEN=performance.now();setTimeout(()=>window.removeEventListener('wheel',altesRad,{capture:true}),4000)};
for(const ev of ['pointerdown','keydown','wheel'])window.addEventListener(ev,e=>{if(!OFFEN||SELBST||!e.isTrusted||document.getElementById('bzDecke'))return;
 if(ev==='keydown'&&(e.repeat||/^(F\d+|Control|Shift|Alt|Meta|AltGraph)$/.test(e.key)||(e.ctrlKey||e.metaKey)&&/^r$/i.test(e.key)))return;SELBST=true},{capture:true,passive:true});
const zu=()=>{const S=C.bzSpeicher&&C.bzSpeicher.S;return BZ()&&S&&!S.bereit};
H.start.push(()=>{ziel();const t0=Date.now();(async()=>{await gezeichnet();
 // Zeichnung liegt schon im Browser: gleich dort weitermachen. Kommt sie noch aus BAUZENTRO, nochmals, sobald sie da ist.
 const m0=C.M;let frueh=false;if(!leer()){await herstellen();frueh=true;oeffne()}
 while(zu()&&Date.now()-t0<60000)await new Promise(q=>setTimeout(q,100));
 await gezeichnet();if(!frueh||(C.M!==m0&&!SELBST))await herstellen();
 oeffne();BEREIT=true;merken()})();
 setInterval(merken,1500);window.addEventListener('pagehide',merken);document.addEventListener('visibilitychange',merken)});
C.zuletzt={merken,herstellen,lesen,anwenden,ziel};
