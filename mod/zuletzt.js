// mod:zuletzt – Christian 22.12.2026: «Start aus BAUZENTRO soll echt dort immer sein, wo ich das letzte Mal aufgehört habe zu arbeiten.
// … wenn ich ein neues Projekt starte, dann in der Situation.» Je Projekt (BAUZENTRO) und Browser wird die Ansicht gemerkt:
// Ansicht (Situation, Grundriss, Fassade, Schnitt, Planblatt, 3D), Geschoss, Ausschnitt. Reine Ansicht: zählt nicht als Änderung am Plan.
// Neues/leeres Projekt: Situation (mod/situation8). Bekanntes Projekt ohne gemerkte Ansicht: Grundriss, nicht 3D.
const C=window.CAD,H=C.HOOKS;
const P=()=>window.BZ_SERVER&&window.BZ_SERVER.projekt||null;
const KEY=()=>{const p=P();return p&&p.id?'bzcad-sicht:'+p.id:null};
const setView=v=>(C.setView||window.__cad.setView)(v);
let BEREIT=false,LETZT='';
function lesen(){const M=C.M;if(!M)return null;const o={vm:C.viewMode,cur:M.cur,ans:M.ans||null,secA:M.secA||null,sheet:M.curSheet||null};
 if(C.viewMode==='plan'||C.viewMode==='sit'||C.viewMode==='ansicht'||C.viewMode==='schnitt')o.pv={cx:C.pv.cx,cy:C.pv.cy,s:C.pv.s};
 if(C.viewMode==='d3'&&C.cam&&C.ctl)o.cam={p:C.cam.position.toArray(),t:C.ctl.target.toArray()};return o}
function merken(){if(!BEREIT)return;const k=KEY();if(!k)return;const o=lesen();if(!o)return;const s=JSON.stringify(o);if(s===LETZT)return;LETZT=s;try{localStorage.setItem(k,s)}catch(_){}}
const leer=()=>!(C.M&&(C.M.walls||[]).length);
function herstellen(){const k=KEY();if(!k)return;let o=null;try{o=JSON.parse(localStorage.getItem(k)||'null')}catch(_){}
 const M=C.M;if(!M)return;
 if(!o){if(leer())return;/* situation8 */if(C.viewMode!=='plan')setView('plan');C.fitPlan&&C.fitPlan();return}
 try{if(o.cur&&C.lvOf&&C.lvOf(o.cur))M.cur=o.cur;
  if(o.vm==='sit'){C.GEL&&C.GEL.openSit?C.GEL.openSit():setView('plan')}
  else if(o.vm==='ansicht'){if(o.ans)M.ans=o.ans;setView('ansicht')}
  else if(o.vm==='schnitt'){if(o.secA)M.secA=o.secA;setView('schnitt')}
  else if(o.vm==='layout'&&o.sheet&&(M.sheets||[]).some(s=>s.id===o.sheet)){M.curSheet=o.sheet;setView('layout')}
  else if(o.vm==='d3'){setView('d3');if(o.cam)setTimeout(()=>{try{C.cam.position.fromArray(o.cam.p);C.ctl.target.fromArray(o.cam.t);C.ctl.update&&C.ctl.update()}catch(_){}},80)}
  else setView('plan');
  if(o.pv&&o.vm!=='d3'&&o.vm!=='layout'){C.pv.cx=o.pv.cx;C.pv.cy=o.pv.cy;C.pv.s=o.pv.s}
  C.refresh?C.refresh():C.renderPlan()}catch(e){console.warn('zuletzt',e)}}
// Hat jemand schon selbst geklickt, getippt oder die Ansicht gewechselt, bevor der Stand geladen ist, bleibt seine Ansicht (nie mitten ins Arbeiten springen).
let SELBST=false;const selbst=()=>{SELBST=true};for(const ev of ['pointerdown','keydown','wheel'])window.addEventListener(ev,selbst,{capture:true,once:true});
const sicht=()=>[C.viewMode,C.pv&&C.pv.cx,C.pv&&C.pv.cy,C.pv&&C.pv.s,C.M&&C.M.cur].join('|');
H.start.push(()=>{if(!KEY())return;const t0=Date.now();
 (function warten(){const S=C.bzSpeicher&&C.bzSpeicher.S;if((S&&S.bereit)||Date.now()-t0>15000){const s0=sicht();setTimeout(()=>{if(!SELBST&&sicht()===s0)herstellen();BEREIT=true;merken()},400);return}setTimeout(warten,200)})();
 setInterval(merken,1500);window.addEventListener('pagehide',merken);document.addEventListener('visibilitychange',merken)});
C.zuletzt={merken,herstellen,lesen};
