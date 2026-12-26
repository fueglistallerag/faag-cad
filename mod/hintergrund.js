// mod:hintergrund – Live-Prüfung im Plan und Mengen/Kosten, beides im Hintergrund gerechnet (Christian 16.12.2026:
// «Live Prüfung und Mengen, Kosten super, darf das Programm aber nicht langsam machen.»).
// 1. Tempo: Der Kern rief checks() bei JEDEM refresh (auch beim blossen Anwählen) synchron auf. Jetzt: CAD.chkLater()
//    merkt sich nur «Modell geändert» und rechnet ca. 300 ms nach der letzten Änderung im Leerlauf (requestIdleCallback),
//    jede Prüfung (HOOKS.checks) in einem eigenen Häppchen; während Ziehen/gedrückter Maus wird nie gerechnet.
//    Unverändertes Modell (Anwählen, Zoomen) = keine neue Rechnung. Ein Web Worker geht hier nicht sinnvoll: die Prüfungen
//    brauchen die Wandgeometrie des Kerns (joints/infC, Räume, Öffnungen) und viele Erweiterungen mit DOM-Zugriff.
//    Wer C.CHK ausserhalb eines refresh liest, bekommt den frischen Stand (rechnet dann sofort) – alte Aufrufe bleiben gültig.
// 2. Marken im Grundriss: rot (Fehler) / orange (Warnung) «!» am Bauteil, Klick = Regel, Begründung, Vorschlag, «Beheben».
//    Kopfzeile «⚠ n» blendet die Marken ein/aus. Klasse «hint»: Blatt, PDF und SVG-Export entfernen sie (renderVP/sheetMarkup).
// 3. Mengen/Kosten: Kopfzeile «Mengen/Kosten» klappt unten ein Feld auf (Zustand gemerkt): SIA 416, AZ, Mengen und Kosten
//    nach BKP, Export CSV, «Ins BAUZENTRO-KV» (JSON [{bkp,text,menge,einheit,preis,betrag}]). Rechnet auch zugeklappt.
const C=window.CAD,H=C.HOOKS;
H.chkDone=H.chkDone||[];H.hgDone=H.hgDone||[];
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s??''));
const f2=v=>(Math.round(v*100)/100).toFixed(2),f1=v=>(Math.round(v*10)/10).toFixed(1);
const chf=v=>Math.round(v).toLocaleString('de-CH');
const LS='bzcad-hintergrund';
const UI=(()=>{try{return Object.assign({mk:false,marks:true,neu:false},JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){return{mk:false,marks:true,neu:false}}})();
const saveUI=()=>{try{localStorage.setItem(LS,JSON.stringify(UI))}catch(e){}};

/* ---------- Planung der Rechnung ---------- */
const ST={dirty:true,inRF:false,sig:null,m:null,timer:0,job:null,down:false,runs:0,mruns:0,last:null,mlast:null,aus:false,log:[],MK:null};
const origGet=Object.getOwnPropertyDescriptor(C,'CHK').get,origSet=Object.getOwnPropertyDescriptor(C,'CHK').set;
const origChecks=C.checks;
const sigOf=()=>{const M=C.M;return M?[C.VER,M.pv,M.av,C.lastSnap]:null};
const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const busy=()=>ST.down||!!C.drag;
const ruhig=()=>!C.tempo||C.tempo.ruhe(350);// mod:tempo erst rechnen, wenn Maus und Tasten ruhen, sonst wartet der nächste Klick auf die Prüfung
const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:400}):setTimeout(()=>f({timeRemaining:()=>8,didTimeout:true}),0);
function mark(){ST.dirty=true;clearTimeout(ST.timer);ST.job=null;ST.timer=setTimeout(start,300)}
// vom Kern in refresh() statt checks() aufgerufen
C.chkLater=()=>{if(ST.aus){origChecks();ST.sig=sigOf();ST.m=C.M;ST.dirty=false;return}// wie bisher (nur zum Messen)
 const s=sigOf();if(!ST.dirty&&ST.m===C.M&&same(s,ST.sig))return;// nichts geändert (Anwählen, Geschoss wechseln …)
 ST.inRF=true;queueMicrotask(()=>{ST.inRF=false});mark()};
H.refresh.push(()=>{ST.inRF=false});
// C.CHK frisch halten für alle, die es ausserhalb eines refresh lesen (Befehle, Claude-Werkzeuge, Tests)
Object.defineProperty(C,'CHK',{configurable:true,enumerable:true,get(){if(ST.dirty&&!ST.inRF&&!busy()&&C.M)now();return origGet()},set(x){origSet(x)}});
C.checks=function(){const r=origChecks.apply(this,arguments);ST.sig=sigOf();ST.m=C.M;ST.dirty=false;return r};
function now(){clearTimeout(ST.timer);ST.job=null;const t0=performance.now();origChecks();ST.sig=sigOf();ST.m=C.M;ST.dirty=false;done(performance.now()-t0,false)}
function start(){if(busy()||!ruhig()){ST.timer=setTimeout(start,200);return}
 const s0=sigOf(),m0=C.M,fs=H.checks.slice(),res=[],job={s0,m0,i:0,t:0,max:0};ST.job=job;
 const step=dl=>{if(ST.job!==job)return;// neuere Änderung: verworfen
  if(busy()||C.M!==m0||!same(sigOf(),s0)){ST.job=null;mark();return}
  if(!ruhig()){setTimeout(()=>idle(step),150);return}
  do{const f=fs[job.i++],a=performance.now();try{res.push(...((f&&f())||[]))}catch(e){console.warn('Prüfung',e)}const d=performance.now()-a;job.t+=d;job.max=Math.max(job.max,d)}
  while(job.i<fs.length&&dl.timeRemaining()>6);
  if(job.i<fs.length){idle(step);return}
  idle(fin)};
 const fin=()=>{if(ST.job!==job)return;if(busy()||C.M!==m0||!same(sigOf(),s0)){ST.job=null;mark();return}
  if(!ruhig()){setTimeout(()=>idle(fin),150);return}
  const keep=H.checks,a=performance.now();H.checks=[()=>res];try{origChecks()}finally{H.checks=keep}const d=performance.now()-a;job.t+=d;job.max=Math.max(job.max,d);
  ST.job=null;ST.sig=s0;ST.m=m0;ST.dirty=false;done(job.t,true,job.max)};
 idle(step)}
function done(ms,redraw,max){ST.runs++;ST.last={ms:+ms.toFixed(1),max:max!=null?+max.toFixed(1):+ms.toFixed(1),zeit:Date.now()};ST.log.push(ST.last);if(ST.log.length>50)ST.log.shift();
 for(const f of H.chkDone)try{f()}catch(e){console.warn(e)}
 zaehler();if(redraw&&C.viewMode==='plan'&&!busy()&&mkey(marken(C.M.cur))!==ST.mkey)C.renderPlan();// nur neu zeichnen, wenn sich die Marken ändern
 idle(function mk(){if(ST.dirty||busy())return;if(!ruhig()){setTimeout(()=>idle(mk),150);return}const a=performance.now();try{ST.MK=calcMK()}catch(e){console.warn('Mengen',e);return}ST.mruns++;ST.mlast={ms:+(performance.now()-a).toFixed(1)};mkHead();if(UI.mk)mkBody();for(const f of H.hgDone)try{f(ST.MK)}catch(e){}})}
window.addEventListener('pointerdown',()=>{ST.down=true},true);
window.addEventListener('pointerup',()=>{ST.down=false},true);window.addEventListener('pointercancel',()=>{ST.down=false},true);window.addEventListener('blur',()=>{ST.down=false});

/* ---------- Marken im Grundriss ---------- */
function lvOfEl(id){const el=C.findAny(id);if(!el)return null;if(el.lv)return el.lv;if(el.wall){const w=C.M.walls.find(x=>x.id===el.wall);return w&&w.lv}return null}
function anchor(id){const M=C.M,el=C.findAny(id);if(!el)return null;const k=C.kindOf(id),S=C.W2S;
 const offN=(I,t,d)=>{const a=S(C.pt(I,t,0)),b=S(C.pt(I,t,1)),n=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(n[0],n[1])||1;return[a[0]+n[0]/L*d,a[1]+n[1]/L*d]};
 if(el.wall){const w=M.walls.find(x=>x.id===el.wall),I=w&&C.infC.get(w.id);if(!I)return null;const px=I.T*C.pv.s;return offN(I,el.t,px/2+14)}
 if(k==='wall'){const I=C.infC.get(el.id);if(!I)return null;return offN(I,I.L/2,I.T*C.pv.s/2+14)}
 if(el.poly&&el.poly.length>2){const c=S(C.labelPt?C.labelPt(el.poly):C.centroid(el.poly));return[c[0]-34,c[1]-24]}
 if(el.a&&el.dir){const c=S(el.a);return[c[0]+12,c[1]-12]}
 if(Array.isArray(el.a)&&Array.isArray(el.b)&&el.a.length===2){const c=S([(el.a[0]+el.b[0])/2,(el.a[1]+el.b[1])/2]);return[c[0]+14,c[1]-16]}// mod:treppe2 Unterzug/Linienbauteil: Marke in der Mitte
 if(el.x!=null&&el.y!=null){const c=S([el.x,el.y]);return[c[0]+14,c[1]-14]}
 if(el.p){const c=S(el.p);return[c[0]+12,c[1]-12]}return null}
// mod:plausi – ruhigere Marken (Christian 19.12.2026: Flut von «!»/«?» deckt den Plan zu): im Plan nur Fehler (rot) und nur,
// wenn es nicht zu viele sind (höchstens MAXF Bauteile je Geschoss); Warnungen/Hinweise und unsichere Stellen aus der
// Plan-Erkennung («?») erst am angewählten Bauteil (Anwählen im Plan oder Eintrag in der Prüfliste anklicken).
// Mehrere Meldungen am selben Bauteil = eine Marke mit Zahl.
const MAXF=6;
const erk=c=>/^Aus Plan erkannt/.test(c[1]);
function marken(lv){if(!UI.marks||C.viewMode!=='plan'||C.blatt)return[];// Blattansicht = wie gedruckt: ohne Marken
const G=new Map(),selS=new Set([C.sel,...(C.hl||[])].filter(Boolean));
 for(const c of origGet()||[]){if(!c[2]||String(c[2]).startsWith('lv:'))continue;if(!G.has(c[2]))G.set(c[2],[]);G.get(c[2]).push(c)}
 const cand=[];for(const [id,L0] of G){if(lvOfEl(id)!==lv)continue;const on=selS.has(id),L=on?L0:L0.filter(c=>c[0]==='f');if(!L.length)continue;cand.push({id,L,on})}
 const nf=cand.filter(m=>!m.on).length;ST.voll=nf>MAXF?nf:0;
 const out=[];for(const m of cand){if(!m.on&&ST.voll)continue;const p=anchor(m.id);if(!p)continue;
  for(const q of out)if(Math.hypot(q.p[0]-p[0],q.p[1]-p[1])<18){p[0]+=19}
  const s=m.L.some(c=>c[0]==='f')?'f':m.L.some(c=>c[0]==='w')?'w':'i';
  out.push({id:m.id,p,L:m.L,s,q:m.L.every(erk),pq:m.L.some(erk)})}return out}
const mkey=ms=>ms.map(m=>m.id+m.s+m.L.length).join(',')+'|'+(ST.voll||0);
H.planDraw.push(lv=>{const v0=ST.voll,ms=marken(lv);ST.mkey=mkey(ms);if(ST.voll!==v0)zaehler();/* mod:plausi */if(!ms.length)return'';
 return `<g class="hint hgmarks">`+ms.map(m=>`<g class="hint hgm" data-hgm="${esc(m.id)}" data-s="${m.s}"${m.pq?` data-pruef="${esc(m.id)}"`:''} style="cursor:pointer"><title>${esc(m.L.map(c=>c[1]).join('\n'))}</title><circle cx="${m.p[0].toFixed(1)}" cy="${m.p[1].toFixed(1)}" r="8.5" fill="${m.q?'#fff':m.s==='f'?'#d0021b':m.s==='w'?'#f08c00':'#3b7dd8'}" stroke="${m.q?'#e03131':'#fff'}" stroke-width="1.6"${m.q?' stroke-dasharray="3 2"':''}/><text x="${m.p[0].toFixed(1)}" y="${(m.p[1]+4.2).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" font-family="Arial,sans-serif" fill="${m.q?'#e03131':'#fff'}" pointer-events="none">${m.q?'?':m.s==='i'?'i':'!'}</text>${m.L.length>1?`<text x="${(m.p[0]+9).toFixed(1)}" y="${(m.p[1]-6).toFixed(1)}" font-size="9" font-weight="700" font-family="Arial,sans-serif" fill="#333" pointer-events="none">${m.L.length}</text>`:''}</g>`).join('')+'</g>'});
// Klick auf eine Marke: vor dem Kern abfangen (kein Anwählen/Ziehen)
let onMark=false;
C.svg.addEventListener('pointerdown',e=>{const m=e.target.closest&&e.target.closest('[data-hgm]');if(!m){onMark=false;return}onMark=true;e.stopPropagation();e.preventDefault();ST.down=false;pop(m.dataset.hgm,m)},true);
for(const ev of ['pointerup','click','dblclick'])C.svg.addEventListener(ev,e=>{if(onMark){e.stopPropagation();if(ev!=='pointerup')onMark=false}},true);

/* ---------- Beheben ---------- */
const FIX=[
 [/Fensterfläche .* unter 1\/10/,'Fenster vergrössern',c=>{const M=C.M,r=M.rooms.find(x=>x.id===c[2]);if(!r)return null;const A=Math.abs(C.polyArea(r.poly)),need=A/10;
  const ws=C.windowsOfRoom(r).filter(o=>o.kind==='fenster').sort((a,b)=>b.w-a.w);let fa=ws.reduce((s,o)=>s+C.fenA(o),0);
  for(const o of ws){const w=M.walls.find(x=>x.id===o.wall);while(fa<need-1e-6){const nw=Math.round((o.w+.05)*100)/100,f=C.fitOpening(w,o.t,nw,o);if(f.err)break;fa+=(nw-o.w)*o.h;o.w=nw;o.t=f.t}if(fa>=need-1e-6)break}
  return fa>=need-1e-6?`Fenster vergrössert: ${f2(fa)} m² ≥ ${f2(need)} m².`:'Fenster so weit vergrössert, wie die Wand es zulässt ('+f2(fa)+' m²) – zweites Fenster nötig.'}],
 [/lichte Breite \d+ cm/,'Tür verbreitern',c=>{const M=C.M,o=M.open.find(x=>x.id===c[2]);if(!o)return null;const m=c[1].match(/mind\. (\d+) cm/),soll=(m?+m[1]/100:.8)+o.w-((C.durchgang&&C.durchgang(o))??o.w)/* mod:leibung roh = licht + Rahmen */;const w=M.walls.find(x=>x.id===o.wall);if(!w)return null;
  const f=C.fitOpening(w,o.t,soll,o);if(f.err)return 'Geht nicht: '+f.err;o.w=soll;o.t=f.t;return `${C.on(o)} auf ${Math.round(soll*100)} cm verbreitert.`}],
 [/Anschlag nur/,'Tür verschieben',c=>{const M=C.M,o=M.open.find(x=>x.id===c[2]);if(!o||!C.anschlag)return null;const w=M.walls.find(x=>x.id===o.wall),t0=o.t;/* mod:pruef7 Aufschlagseite wie die Prüfung, schrittweise (schräge Wand: Abstand wächst nicht 1:1) */
  for(let k=0;k<60;k++){const g=C.anschlag(o);if(g>=.0995)return `${C.on(o)} um ${Math.round(Math.abs(o.t-t0)*100)} cm verschoben (Anschlag ${Math.round(g*100)} cm).`;const sg=o.hinge!=='r'?1:-1,t=o.t+sg*Math.max(.02,.10-g+.005),f=C.fitOpening(w,t,o.w,o);if(f.err||f.t===undefined||(f.t-o.t)*sg<1e-4)break;o.t=f.t}
  o.t=t0;return 'Geht nicht: zu wenig Platz in der Wand.'}],];
const fixOf=c=>FIX.find(([r])=>r.test(c[1]));
const fixesOf=c=>FIX.filter(([r])=>r.test(c[1]));// mod:plausi mehrere Schnellkorrekturen je Meldung
const popL=id=>(origGet()||[]).filter(c=>c[2]===id).sort((a,b)=>'fwi'.indexOf(a[0])-'fwi'.indexOf(b[0]));// mod:plausi auch Hinweise
// «Beheben» ausführen, für alle Listen gleich (Christian 26.12.2026: «ich habe schon x mal beheben gedrückt, die Meldung kommt aber immer wieder»).
// Danach wird sofort geprüft: steht dieselbe Meldung unverändert da, würde aus einer Warnung ein Fehler oder hebt es ein früheres «Beheben» auf, bleibt die Zeichnung, wie sie war, und
// der Grund wird gesagt. Neue Warnungen werden genannt. Abgehaktes kommt nicht zurück, nur weil «Beheben» etwas um Zentimeter verschoben hat.
// Rückgabe: Text, oder null (nicht automatisch behebbar)
const gleichK=c=>c[0]+'|'+(c[2]||'')+'|'+String(c[1]).replace(/[\d.,]+/g,'#');
const FOLGE=new Set();
// Kreise über mehrere «Beheben» (auch an derselben Wand): Warnungen und Fehler, die behoben wurden, seit zuletzt von Hand gezeichnet wurde.
// Käme eine davon durch ein weiteres «Beheben» wieder, bleibt die Zeichnung, wie sie ist. Hinweise (Rundung auf cm) dürfen wiederkommen.
// Wandnamen zählen mit (W5 zu W12 ist nicht W5 zu W14), Masse nicht.
const loesK=c=>c[0]+'|'+(c[2]||'')+'|'+String(c[1]).replace(/(^|[^A-Za-z\d.,])\d[\d.,]*/g,'$1#');
let GELOEST=new Set(),NACH=null;
C.beheben=(F,c)=>{const vor=(C.CHK||[]).slice(),hat=vor.some(q=>q[1]===c[1]&&q[2]===c[2]),K=new Set(vor.map(gleichK)),s0=C.snap(),l0=C.lastSnap,u0=C.undoS.slice(),r0=C.redoS.slice(),halt=C.symbole3&&C.symbole3.halten?C.symbole3.halten():null;
 const zurueck=()=>{C.setModel(JSON.parse(s0));C.undoS=u0;C.redoS=r0;C.lastSnap=l0;C.save(l0);C.refresh(true)};
 if(s0!==NACH)GELOEST=new Set();let r=null;try{r=F[2](c)}catch(e){console.warn('Beheben',e);if(C.snap()!==s0)zurueck();return null}if(r==null)return null;C.commit();
 let nach=(C.CHK||[]).slice();if(halt)nach=halt(nach);
 const neu=nach.filter(q=>!K.has(gleichK(q))&&q[2]!==c[2]&&q[0]!=='i'),art=q=>String(q[1]).replace(/^.*?·[^:]*:/,'').replace(/[\d.,]+/g,'#'),zahl=(L,q)=>L.filter(x=>x[0]==='f'&&art(x)===art(q)).length,
  /* automatischer Raumname wandert von einem Raum zum andern: derselbe Fehler am Nachbarraum ist kein neuer, solange es nicht mehr werden (Test 351) */nf=neu.find(q=>q[0]==='f'&&zahl(nach,q)>zahl(vor,q));
 if(hat&&nach.some(q=>q[1]===c[1]&&q[2]===c[2])){zurueck();return/^(Geht nicht|Kein )/.test(r)?r:'Nichts geändert: So lässt sich die Meldung hier nicht beheben, bitte von Hand anpassen.'}
 // aus einem Fehler darf ein anderer werden (er wird genannt, z. B. Garagentor weg → «Zimmer 1: kein Fenster»), aus einer Warnung kein Fehler
 if(nf&&c[0]!=='f'){zurueck();return'Nichts geändert, sonst käme ein neuer Fehler dazu: '+nf[1]}
 // zwei «Beheben», die sich gegenseitig rückgängig machen
 const kreis=neu.find(q=>FOLGE.has(gleichK(q)+'>'+gleichK(c)));if(kreis){zurueck();return'Nichts geändert: Dieses «Beheben» macht ein früheres rückgängig, danach käme wieder: '+kreis[1]}
 const oft=nach.find(q=>q[0]!=='i'&&!K.has(gleichK(q))&&loesK(q)!==loesK(c)&&GELOEST.has(loesK(q)));if(oft){zurueck();return'Nichts geändert: Dieses «Beheben» macht ein früheres rückgängig, danach käme wieder: '+oft[1]}
 for(const q of neu)FOLGE.add(gleichK(c)+'>'+gleichK(q));
 GELOEST.add(loesK(c));NACH=C.snap();
 if(C.viewMode==='plan')C.renderPlan();/* die Prüfung oben lief sofort, die Marken im Plan stammen noch von vorher */
 return r.replace(/\s*Ctrl\+Z holt zurück\.$/,'').replace(/([^.!?])$/,'$1.')+(neu.length?` Neu in der Prüfung: ${neu[0][1]}${neu.length>1?` (und ${neu.length-1} weitere)`:''}`:'')+' Ctrl+Z holt zurück.'};
C.hgFix=FIX;// mod:treppe – andere Module hängen eigene «Beheben» an
function quelle(c){return c[3]||(C.pruefInfo?C.pruefInfo.srcOf(c):'')}
function vorschlag(c){return C.pruefInfo?C.pruefInfo.vorschlag(c):''}
function pop(id,anchorEl){let d=$('#hgpop');if(!d){d=document.createElement('div');d.id='hgpop';$('#plan').appendChild(d);
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x!=null){d.remove();return}
   if(b.dataset.zeig){const el=C.findAny(b.dataset.zeig);d.remove();if(el)C.select(b.dataset.zeig);return}
   if(b.dataset.fix!=null){const [fi,fk]=String(b.dataset.fix).split(':').map(Number),c=popL(d.dataset.id)[fi];const F=c&&fixesOf(c)[fk||0];/* mod:plausi */if(!F)return;const r=C.beheben(F,c);d.remove();C.say(r==null?'Nicht automatisch behebbar.':r)}})}
 const L=popL(id);d.dataset.id=id;/* mod:plausi */
 d.innerHTML=`<div class="hgph"><b>Prüfung</b><span>${esc(id)}</span><button data-x title="Schliessen">×</button></div>`+L.map((c,i)=>{const FF=fixesOf(c),v=vorschlag(c);/* mod:plausi */return`<div class="hgpi ${c[0]}"><div class="hgpt">${c[0]==='f'?'Fehler':c[0]==='w'?'Warnung':'Hinweis'}</div><div class="hgpb">${esc(c[1])}</div><div class="hgpq"><span>Regel</span> ${esc(quelle(c)||'–')}</div>${v?`<div class="hgpv"><span>Vorschlag</span> ${esc(v)}</div>`:''}${FF.map((F,k)=>`<button class="hgfix" data-fix="${i}:${k}">${FF.length>1?'':'Beheben: '}${esc(F[1])}</button> `).join('')}</div>`}).join('')+`<div class="hgpf"><button data-zeig="${esc(id)}">Bauteil anwählen</button></div>`;
 const pr=$('#plan').getBoundingClientRect(),ar=anchorEl.getBoundingClientRect();let x=ar.right-pr.left+8,y=ar.top-pr.top-8;
 d.style.left='0px';d.style.top='0px';const w=d.offsetWidth,h=d.offsetHeight;if(x+w>pr.width-8)x=ar.left-pr.left-w-8;if(y+h>pr.height-8)y=pr.height-h-8;d.style.left=Math.max(8,x)+'px';d.style.top=Math.max(8,y)+'px'}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const d=$('#hgpop');if(d)d.remove()}});

/* ---------- Kopfzeile ---------- */
function kopf(){if($('#hgz'))return;const u=$('#undo');if(!u)return;
 u.insertAdjacentHTML('beforebegin',`<button class="ib" id="hgz" title="Live-Prüfung">⚠ 0</button><button class="ib" id="hgmb" title="Mengen und Kosten unten auf-/zuklappen">Mengen/Kosten</button>`);
 // Christian 20.12.2026: «Ich kann dort nur klicken, passiert aber nichts» → Klick öffnet die Liste der Meldungen (rechte Spalte «Prüfung»);
 // Marken im Plan ein/aus: Knopf über der Liste (#hgmk) oder Shift+Klick
 const marks=()=>{UI.marks=!UI.marks;saveUI();zaehler();C.renderPlan();C.say(UI.marks?'Prüfmarken im Grundriss eingeblendet.':'Prüfmarken ausgeblendet (Zähler bleibt).')};C.hgMarks=marks;
 $('#hgz').onclick=e=>{if(e.shiftKey){marks();return}if(document.body.classList.contains('rbzu')){const t=$('#sidetog');if(t)t.click()}
  const ch=$('#checks');if(!ch)return;mkBtn();const h=ch.previousElementSibling&&ch.previousElementSibling.id==='pq'?ch.previousElementSibling:ch;
  requestAnimationFrame(()=>{(h.previousElementSibling||h).scrollIntoView({block:'start',behavior:'smooth'});ch.classList.remove('hgblink');void ch.offsetWidth;ch.classList.add('hgblink')});
  const L=origGet()||[],f=L.filter(c=>c[0]==='f').length,w=L.filter(c=>c[0]==='w').length;C.say(`Prüfung: ${f} Fehler, ${w} Warnungen – Liste rechts. Eintrag anklicken zeigt das Bauteil.`)};
 $('#hgmb').onclick=()=>{UI.mk=!UI.mk;saveUI();mkShow()}}
function mkBtn(){let b=$('#hgmarken');const ch=$('#checks');if(!ch)return;if(!b){b=document.createElement('button');b.type='button';b.id='hgmarken';b.className='ib';b.onclick=()=>{C.hgMarks();mkBtn()};const h=ch.parentNode.querySelector('#pq')||ch;h.parentNode.insertBefore(b,h)}
 b.textContent=UI.marks?'Marken im Plan ausblenden':'Marken im Plan einblenden'}
function zaehler(){const b=$('#hgz');if(!b)return;const L=origGet()||[],f=L.filter(c=>c[0]==='f').length,w=L.filter(c=>c[0]==='w').length;
 b.textContent=(f+w?'⚠ ':'✓ ')+(f+w);b.className='ib'+(f?' hgf':w?' hgw':' hgok')+(UI.marks?'':' hgoff');
 b.title=`Live-Prüfung: ${f} Fehler, ${w} Warnungen. Klick: Marken im Grundriss ${UI.marks?'ausblenden':'einblenden'}. Liste rechts unter «Prüfung».`+(ST.voll?` Im Plan nur am angewählten Bauteil: zu viele Fehler (${ST.voll}).`:' Im Plan stehen nur Fehler; Warnungen am angewählten Bauteil.')/* mod:plausi */}

/* ---------- Mengen und Kosten ---------- */
// Kennwerte CHF je Einheit, ohne MWST, Richtwerte Wohnbau Massivbau (Annahme Büro, Stand 2026) – Projektwert (M.kw) bzw. Typwert (kw) gehen vor
const KW=[['211.5|Decke','Decken/Bodenplatten Beton',230,'m²'],['211.5','Wände Beton',280,'m²'],['211.6','Wände Mauerwerk',210,'m²'],['271.1','Leichtbauwände',130,'m²'],['271.0|Decke','Deckenputz',40,'m²'],['271.0','Wandputz',38,'m²'],
 ['221.0','Fenster',950,'m²'],['221.6','Aussentüren',4500,'Stk'],['273.0','Innentüren',1400,'Stk'],
 ['282.4','Wandbeläge Platten',160,'m²'],['281','Bodenbeläge',110,'m²'],['282','Wandbeläge',45,'m²'],['283','Deckenbekleidungen',45,'m²'],['285','Malerarbeiten',28,'m²']];
const BKPN={'211':'Baumeisterarbeiten','271':'Gipserarbeiten','221':'Fenster, Aussentüren','273':'Schreinerarbeiten','281':'Bodenbeläge','282':'Wandbeläge','283':'Deckenbekleidungen','285':'Malerarbeiten'};
const kwOf=(bkp,text)=>KW.find(([k])=>{const [b,t]=k.split('|');return bkp.startsWith(b)&&(!t||text.startsWith(t))})||null;
const isNeu=e=>!UI.neu||(e.ph||'n')==='n';
function calcMK(){const M=C.M;C.joints();const DB=.28;
 // SIA 416
 const F=M.levels.slice().sort((a,b)=>a.z-b.z).map(l=>{const u={HNF:0,NNF:0,VF:0,FF:0};let ngf=0;
  for(const r of M.rooms.filter(r=>r.lv===l.id)){const A=Math.abs(C.polyArea(r.poly)),k=C.NUTZ[r.nutz]||'HNF';u[k]=(u[k]||0)+A;ngf+=A}
  let kf=0;for(const w of M.walls.filter(w=>w.lv===l.id&&!w.ab)){const I=C.infC.get(w.id),E=C.J.get(w.id);if(!I||!E)continue;I.ly.forEach((ly,i)=>{const s0=(E[0].lay[i][0]+E[0].lay[i][1])/2,s1=(E[1].lay[i][0]+E[1].lay[i][1])/2;kf+=Math.max(0,s1-s0)*ly[1]})}
  return{id:l.id,name:l.name,...u,ngf,kf,gf:ngf+kf,gv:(ngf+kf)*l.h}});
 const T=F.reduce((s,r)=>{for(const k of ['HNF','NNF','VF','FF','ngf','kf','gf','gv'])s[k]=(s[k]||0)+r[k];return s},{});
 let az=null;try{if(C.NW&&C.NW.azCalc)az=C.NW.azCalc()}catch(e){}
 // Mengen
 const rows=[],ix=new Map(),put=(bkp,text,menge,einh,extra)=>{if(menge<=1e-6)return;const k=bkp+'|'+text;let r=ix.get(k);if(!r){r={bkp,text,menge:0,einheit:einh,m3:0,stk:0,orte:[],typkw:null};ix.set(k,r);rows.push(r)}r.menge+=menge;if(extra){if(extra.m3)r.m3+=extra.m3;if(extra.stk)r.stk+=extra.stk;if(extra.ort)r.orte.push([extra.ort,menge]);if(extra.kw!=null)r.typkw=extra.kw}};
 for(const w of M.walls){if(w.ab||!isNeu(w))continue;const lv=C.lvOf(w.lv),I=C.info(w),Ty=C.WT[w.type];if(!lv||!I||!Ty)continue;const ops=C.opsOf(w)||[],hw=C.wandHm(w,lv.h-DB),A=Math.max(0,I.L*hw-ops.reduce((s,o)=>s+o.w*Math.min(C.rohF(o).h,hw),0));
  const core=Ty.layers.find(l=>l[0]==='mauer'||l[0]==='beton'),bkp=core?(core[0]==='beton'?'211.5':'211.6'):'271.1';let kw=null;try{const t=C.typen&&C.typen.get&&C.typen.get(w.type);if(t&&t.kw!=null)kw=+t.kw}catch(e){}
  put(bkp,'Wand '+(Ty.kurz||w.type)+' – '+(Ty.name||''),A,'m²',{m3:A*I.T,kw})}
 for(const l of M.levels){const f=F.find(x=>x.id===l.id);if(!f||f.gf<=0)continue;const d=l.db||DB;put('211.5','Decke Beton '+Math.round(d*100)+' cm',f.gf,'m²',{m3:f.gf*d,ort:l.id})}
 for(const o of M.open){const w=M.walls.find(x=>x.id===o.wall);if(!w||o.ab||!isNeu(o))continue;
  if(o.kind==='fenster')put('221.0','Fenster',o.w*C.rohF(o).h,'m²',{stk:1});
  else if(o.kind==='tuer'){const aw=C.WT[w.type]&&C.WT[w.type].layers.some(l=>l[0]==='daemm');put(aw?'221.6':'273.0',(aw?'Aussentür ':'Innentür ')+Math.round(o.w*100)+'/'+Math.round(o.h*100),1,'Stk',{stk:1})}}
 // Beläge/Putze je Raum aus mod/mengen (Katalog der Oberflächen)
 try{if(C.mengen&&C.mengen.mengen)for(const r of C.mengen.mengen()){if(!r.ids.length||C.kindOf(r.ids[0])!=='room')continue;if(UI.neu&&r.ids.some(id=>{const e=C.findAny(id);return e&&(e.ph||'n')!=='n'}))continue;put(r.bkp,r.text,r.menge,r.einh,{ort:r.ort})}}catch(e){console.warn(e)}
 const kwP=M.kw||{};
 for(const r of rows){const key=r.bkp+'|'+r.text,K=kwOf(r.bkp,r.text);if(kwP[key]!=null){r.preis=+kwP[key];r.quelle='Projekt'}else if(r.typkw!=null){r.preis=r.typkw;r.quelle='Typ'}else{r.preis=K?K[2]:80;r.quelle='Annahme'}r.betrag=r.menge*r.preis}
 rows.sort((a,b)=>a.bkp.localeCompare(b.bkp,'de',{numeric:true})||a.text.localeCompare(b.text,'de',{numeric:true}));
 const G=new Map();for(const r of rows){const g=r.bkp.slice(0,3);if(!G.has(g))G.set(g,{bkp:g,name:BKPN[g]||'BKP '+g,betrag:0});G.get(g).betrag+=r.betrag}
 const sum=rows.reduce((s,r)=>s+r.betrag,0);
 return{F,T,az,rows,G:[...G.values()],sum,ver:C.VER}}
const css=document.createElement('style');css.textContent=`
#hgmarken{font-size:11px;margin:2px 0 6px}#checks.hgblink{animation:hgbl .5s ease-in-out 3}@keyframes hgbl{0%,100%{background:none}50%{background:#ffe9a8}}#hgz.hgf{color:#fff;background:#d0021b;border-color:#d0021b}#hgz.hgw{color:#fff;background:#f08c00;border-color:#f08c00}#hgz.hgok{color:#2f7d32}#hgz.hgoff{opacity:.55;text-decoration:line-through}
#hgmb.on{background:var(--akz2,#e8f0fe);color:var(--ink,#111);border-color:var(--akzent,#0a84ff)}
#hgpop{position:absolute;z-index:56/* über der Werkzeugleiste am Bauteil (55): «Beheben» immer erreichbar */;width:300px;max-width:calc(100% - 16px);background:#fff;border:1px solid var(--rand,#ccc);border-radius:10px;box-shadow:0 6px 24px #0003;font-size:12px;line-height:1.35;padding:8px 10px}
#hgpop .hgph{display:flex;gap:6px;align-items:center;margin-bottom:4px}#hgpop .hgph span{color:#777;flex:1}#hgpop .hgph button{border:0;background:none;font-size:16px;cursor:pointer;line-height:1}
#hgpop .hgpi{border-left:3px solid #f08c00;padding:4px 0 6px 8px;margin:4px 0}#hgpop .hgpi.f{border-color:#d0021b}
#hgpop .hgpi.i{border-color:#3b7dd8}#hgpop .hgpi.i .hgpt{color:#3b7dd8!important}/* mod:plausi */
#hgpop .hgpt{font-weight:700;font-size:11px;text-transform:uppercase;color:#f08c00}#hgpop .hgpi.f .hgpt{color:#d0021b}
#hgpop .hgpq span,#hgpop .hgpv span{font-weight:700;color:#555}#hgpop .hgpq{color:#555;margin-top:2px}#hgpop .hgpv{color:#1d5fa8;margin-top:2px}
#hgpop button.hgfix,#hgpop .hgpf button{font:inherit;font-size:12px;margin-top:5px;border:1px solid var(--akzent,#0a84ff);color:var(--akzent,#0a84ff);background:#fff;border-radius:7px;padding:3px 8px;cursor:pointer}
#hgpop button.hgfix{background:var(--akzent,#0a84ff);color:#fff}#hgpop .hgpf{border-top:1px solid #eee;margin-top:4px;padding-top:2px}
#hgmk{position:absolute;left:10px;right:10px;bottom:10px;height:min(46%,420px);z-index:5;background:#fff;border:1px solid var(--rand,#ccc);border-radius:12px;box-shadow:0 6px 24px #0002;display:flex;flex-direction:column;font-size:12px}
#hgmk .hgmh{display:flex;gap:8px;align-items:center;padding:6px 10px;border-bottom:1px solid #eee;flex-wrap:wrap}#hgmk .hgmh b{font-size:13px}#hgmk .hgmh .k{color:#555}#hgmk .hgmh .sp{flex:1}
#hgmk .hgmh button{font:inherit;font-size:12px;border:1px solid #ccc;background:#fff;border-radius:7px;padding:2px 8px;cursor:pointer}#hgmk .hgmh button:hover{border-color:var(--akzent,#0a84ff)}
#hgmk .hgmb{flex:1;overflow:auto;display:grid;grid-template-columns:minmax(300px,2fr) 3fr;gap:14px;padding:8px 10px}
#hgmk table{border-collapse:collapse;width:100%}#hgmk th,#hgmk td{padding:2px 5px;border-bottom:1px solid #f0f0f0;text-align:right;white-space:nowrap}#hgmk th{color:#666;font-weight:600;background:#fafafa;position:sticky;top:0}
#hgmk td.t,#hgmk th.t{text-align:left;white-space:normal}#hgmk tr.g td{font-weight:700;background:#f6f8fb}#hgmk tr.s td{font-weight:700;border-top:2px solid #333}
#hgmk td.q{color:#999;font-size:10.5px}#hgmk td.q.Projekt{color:#1d5fa8}#hgmk td.q.Typ{color:#2f7d32}#hgmk td.p{cursor:text;color:#1d5fa8;text-decoration:underline dotted}
#hgmk h4{margin:2px 0 4px;font-size:12px}#hgmk .az{margin:6px 0;color:#333}#hgmk .note{color:#888;font-size:10.5px;margin-top:6px}`;
document.head.appendChild(css);
function mkShow(){let p=$('#hgmk');const b=$('#hgmb');if(b)b.classList.toggle('on',UI.mk);if(!UI.mk){if(p)p.remove();return}
 if(!p){p=document.createElement('div');p.id='hgmk';$('#plan').appendChild(p);
  p.addEventListener('click',e=>{const b=e.target.closest('button');if(b){const a=b.dataset.mk;if(a==='x'){UI.mk=false;saveUI();mkShow()}else if(a==='csv')csv();else if(a==='kv')kv();return}
   const td=e.target.closest('td.p');if(td)editPreis(td)});
  p.addEventListener('change',e=>{if(e.target.dataset.mk==='neu'){UI.neu=e.target.checked;saveUI();ST.MK=calcMK();mkBody();mkHead()}})}
 if(!ST.MK){try{ST.MK=calcMK()}catch(e){}}mkHead();mkBody()}
function mkHead(){const p=$('#hgmk'),b=$('#hgmb'),K=ST.MK;if(b&&K)b.title=`Mengen und Kosten: GF ${f1(K.T.gf||0)} m², Kosten ca. CHF ${chf(K.sum)} – Klick klappt unten auf/zu`;if(!p||!K)return;
 let h=p.querySelector('.hgmh');if(!h){h=document.createElement('div');h.className='hgmh';p.prepend(h)}
 h.innerHTML=`<b>Mengen und Kosten</b><span class="k" data-mk="gf">GF ${f1(K.T.gf||0)} m²</span><span class="k" data-mk="sum">Kosten ca. CHF ${chf(K.sum)}</span>${K.az&&K.az.ist!=null?`<span class="k">AZ ${K.az.ist.toFixed(3)}</span>`:''}<span class="sp"></span><label class="k"><input type="checkbox" data-mk="neu"${UI.neu?' checked':''}> nur Neubauteile</label><button data-mk="csv" title="Mengen und Kosten als CSV (Excel, Semikolon)">CSV</button><button data-mk="kv" title="JSON-Datei im KV-Format für BAUZENTRO herunterladen">Ins BAUZENTRO-KV</button><button data-mk="x" title="Zuklappen">×</button>`}
function mkBody(){const p=$('#hgmk'),K=ST.MK;if(!p||!K)return;let b=p.querySelector('.hgmb');if(!b){b=document.createElement('div');b.className='hgmb';p.appendChild(b)}
 const sc=b.scrollTop,fl=['HNF','NNF','VF','FF'];
 const t1=`<div><h4>Flächen SIA 416 (m²)</h4><table><tr><th class="t">Geschoss</th>${fl.map(k=>`<th>${k}</th>`).join('')}<th>NGF</th><th>KF</th><th>GF</th></tr>`+
  K.F.map(r=>`<tr><td class="t">${esc(r.name)}</td>${fl.map(k=>`<td>${f1(r[k]||0)}</td>`).join('')}<td>${f1(r.ngf)}</td><td>${f1(r.kf)}</td><td>${f1(r.gf)}</td></tr>`).join('')+
  `<tr class="s"><td class="t">Total</td>${fl.map(k=>`<td>${f1(K.T[k]||0)}</td>`).join('')}<td>${f1(K.T.ngf||0)}</td><td>${f1(K.T.kf||0)}</td><td data-mk="gft">${f1(K.T.gf||0)}</td></tr></table>`+
  `<div class="az">GV ca. ${f1(K.T.gv||0)} m³ (GF × Geschosshöhe)${K.az?` · anrechenbare GF ${f1(K.az.sum)} m²`+(K.az.ist!=null?` · AZ ${K.az.ist.toFixed(3)}${K.az.az!=null?' (zulässig '+K.az.az+')':''} · ${esc(K.az.status)}`:' · AZ offen (Parzelle fehlt)'):''}</div>`+
  (K.G.length?`<h4>Kosten nach BKP</h4><table><tr><th class="t">BKP</th><th class="t">Arbeitsgattung</th><th>CHF</th></tr>${K.G.map(g=>`<tr><td class="t">${g.bkp}</td><td class="t">${esc(g.name)}</td><td>${chf(g.betrag)}</td></tr>`).join('')}<tr class="s"><td class="t"></td><td class="t">Total (ohne MWST, ohne Nebenkosten)</td><td>${chf(K.sum)}</td></tr></table>`:'')+`</div>`;
 let t2=`<div><h4>Mengen und Kosten je BKP</h4><table><tr><th class="t">BKP</th><th class="t">Text</th><th>Menge</th><th></th><th>CHF/Einh.</th><th class="t">Quelle</th><th>Betrag</th></tr>`;let g0='';
 for(const r of K.rows){const g=r.bkp.slice(0,3);if(g!==g0){g0=g;const G=K.G.find(x=>x.bkp===g);t2+=`<tr class="g"><td class="t">${g}</td><td class="t">${esc(G.name)}</td><td></td><td></td><td></td><td></td><td>${chf(G.betrag)}</td></tr>`}
  const ex=r.einheit==='m²'&&r.m3?` <span style="color:#888">(${f1(r.m3)} m³)</span>`:r.einheit==='m²'&&r.stk?` <span style="color:#888">(${r.stk} Stk)</span>`:'';
  t2+=`<tr data-key="${esc(r.bkp+'|'+r.text)}"><td class="t">${esc(r.bkp)}</td><td class="t">${esc(r.text)}${ex}${r.orte.length>1?`<br><span style="color:#888;font-size:10.5px">${r.orte.map(o=>esc(o[0])+' '+f1(o[1])).join(' · ')}</span>`:''}</td><td>${r.einheit==='Stk'?Math.round(r.menge):f1(r.menge)}</td><td class="t">${r.einheit}</td><td class="p" title="Preis anklicken und ändern (gilt für dieses Projekt)">${chf(r.preis)}</td><td class="q ${r.quelle}">${r.quelle}</td><td>${chf(r.betrag)}</td></tr>`}
 t2+=`<tr class="s"><td class="t"></td><td class="t">Total</td><td></td><td></td><td></td><td></td><td>${chf(K.sum)}</td></tr></table><div class="note">Kennwerte «Annahme»: Richtwerte Wohnbau Massivbau (CHF ohne MWST, Stand 2026), nur zur Grobschätzung ±25 %. Preis anklicken = Projektwert. Mengen: Wände netto (Länge × Geschosshöhe − Öffnungen), Decken = GF je Geschoss, Beläge je Raum aus den Oberflächen.</div></div>`;
 b.innerHTML=t1+t2;b.scrollTop=sc}
function editPreis(td){const tr=td.closest('tr'),key=tr.dataset.key;if(!key||td.querySelector('input'))return;const r=ST.MK.rows.find(x=>x.bkp+'|'+x.text===key);if(!r)return;
 td.innerHTML=`<input type="number" step="1" value="${Math.round(r.preis)}" style="width:70px;font:inherit;text-align:right">`;const i=td.querySelector('input');i.focus();i.select();
 const ok=()=>{const v=i.value.trim();const M=C.M;M.kw=Object.assign({},M.kw||{});if(v==='')delete M.kw[key];else if(!isNaN(+v))M.kw[key]=+v;C.commit()};
 i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();i.blur()}else if(e.key==='Escape'){i.value=String(Math.round(r.preis));i.blur()}e.stopPropagation()});i.addEventListener('blur',ok,{once:true})}
function fname(ext){const P=C.pkGet?C.pkGet():{};return ((P.projnr&&P.projnr!=='000'?P.projnr+'_':'')+(P.projekt||'projekt')).replace(/[^\wäöüÄÖÜ.-]+/g,'_').slice(0,50)+'_'+ext}
function frisch(){if(ST.dirty)now();ST.MK=calcMK();return ST.MK}
async function csv(){const K=frisch(),q=s=>{s=String(s);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s},n=v=>String(Math.round(v*100)/100).replace('.',',');
 const L=[['Flächen SIA 416'],['Geschoss','HNF','NNF','VF','FF','NGF','KF','GF']];K.F.forEach(r=>L.push([r.name,n(r.HNF),n(r.NNF),n(r.VF),n(r.FF),n(r.ngf),n(r.kf),n(r.gf)]));L.push(['Total',n(K.T.HNF||0),n(K.T.NNF||0),n(K.T.VF||0),n(K.T.FF||0),n(K.T.ngf||0),n(K.T.kf||0),n(K.T.gf||0)]);
 if(K.az&&K.az.ist!=null)L.push(['AZ',n(K.az.ist)]);L.push([]);L.push(['BKP','Text','Ort','Menge','Einheit','CHF/Einheit','Quelle','Betrag CHF']);
 for(const r of K.rows){L.push([r.bkp,r.text,'',n(r.menge),r.einheit,n(r.preis),r.quelle,n(r.betrag)]);if(r.orte.length>1)r.orte.forEach(o=>L.push(['','',o[0],n(o[1]),r.einheit,'','','']))}
 L.push([]);K.G.forEach(g=>L.push([g.bkp,g.name,'','','','','',n(g.betrag)]));L.push(['','Total','','','','','',n(K.sum)]);
 if(await C.dl(fname('mengen-kosten.csv'),'﻿'+L.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv'))C.say('Mengen und Kosten als CSV gespeichert (Excel: Semikolon).')}
async function kv(){const K=frisch(),r2=v=>Math.round(v*100)/100;
 const data=K.rows.map(r=>({bkp:r.bkp,text:r.text,menge:r2(r.menge),einheit:r.einheit,preis:r2(r.preis),betrag:r2(r.betrag)}));
 if(await C.dl(fname('kv.json'),JSON.stringify(data,null,1),'application/json'))C.say(`KV-Datei für BAUZENTRO gespeichert (${data.length} Positionen, CHF ${chf(K.sum)}). In BAUZENTRO unter Kosten › KV importieren.`)}

/* ---------- Start, Befehle ---------- */
H.start.push(()=>{kopf();zaehler();mkShow()});
H.commands.push(s=>{if(/^(mengen ?\/? ?kosten|kosten|kostenschätzung)$/.test(s)){UI.mk=true;saveUI();mkShow();return 'Mengen und Kosten unten aufgeklappt.'}
 if(/^(prüfmarken|marken) (aus|ein)$/.test(s)){UI.marks=/ein$/.test(s);saveUI();zaehler();C.renderPlan();return 'Prüfmarken '+(UI.marks?'eingeblendet.':'ausgeblendet.')}});
C.hg={ST,UI,calcMK,now,get runs(){return ST.runs},get mruns(){return ST.mruns},get last(){return ST.last},get MK(){return ST.MK},
 set aus(v){ST.aus=!!v},get aus(){return ST.aus},marken:()=>marken(C.M.cur),csv,kv};
