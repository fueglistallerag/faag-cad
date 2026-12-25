// mod:bestand7 – Neubau / Umbau ohne Einstellen (Christian 22.12.2026):
// «Rot zeichnen tun wir nur, wenn wir einen Bestand haben … Bei einem Neubau haben wir das nicht.»
// «Ich muss auch zuerst sagen, das ist der Bestandesplan, so ist es erledigt.»
// 1. Neubau = im Projekt nichts auf Bestand/Abbruch: normale Farben, im Kopf nur das Geschoss und der Knopf «Bestand abschliessen».
// 2. «Bestand abschliessen»: alles Gezeichnete wird Bestand, das Projekt ist ein Umbau (Ansicht Umbau).
//    Danach markiert das CAD selbst: neu Gezeichnetes = Neu (rot), Bestand löschen = Abbruch (gelb, Rückfrage mit Enter = Abbruch,
//    mod/kontext.js), Bestandeswand verschieben = alte Lage Abbruch + neue Lage Neu, Öffnung in einer Bestandeswand = Ausbruch gelb.
// 3. Im Kopf beim Umbau drei Knöpfe «Bestand · Umbau · Neu» (farbig, anklickbar); «Bestand» = Bestand korrigieren (zählt nicht als Umbau).
//    Der Phasen-Schalter unten ist damit doppelt und ausgeblendet (#phsel bleibt im Dokument für Befehle und Tests).
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s);
const PK=['walls','open','stairs','symb','bib','ebk'];
const els=k=>{const M=C.M,a=new Set();for(const e of (M.store&&M.store[k])||[])a.add(e);for(const e of M[k]||[])a.add(e);return [...a]};
const hasB=()=>{const M=C.M;return !!(M&&M.store&&PK.some(k=>els(k).some(e=>e.ph==='b'||e.ab)))};
function setPv(v){const s=$('#phsel');if(!s)return;s.value=v;if(s.onchange)s.onchange({target:s});C.varUI&&C.varUI()}

function abschliessen(){const M=C.M;if(!M)return'Kein Projekt.';C.syncView&&C.syncView();
 let n=0;for(const k of PK)for(const e of els(k)){if(e.ab)continue;if(e.ph!=='b'){e.ph='b';n++}}
 for(const e of M.kamine||[])if(e.ph!=='b'){e.ph='b';n++}
 if(!n&&!hasB())return'Noch nichts gezeichnet: zuerst den Bestand zeichnen oder einlesen, dann «Bestand abschliessen».';
 M.phUmbau=1;M.bestandFertig=1;M.pv='umbau';C.sel=null;C.hl&&C.hl.clear();C.commit();setPv('umbau');
 return n+' Bauteile sind jetzt Bestand (schwarz). Ab jetzt: neu Gezeichnetes wird rot, Gelöschtes vom Bestand gelb (Abbruch). Fehler im Bestand: oben «Bestand» = Bestand korrigieren.'}
function korrigieren(){if(!hasB())return'Es gibt noch keinen Bestand: das Projekt ist ein Neubau.';setPv('bestand');
 return'Bestand korrigieren: Änderungen gelten als Bestand, Löschen löscht ganz. Fertig: oben «Umbau».'}
C.bestand7={abschliessen,korrigieren,hasB};
// Christian 25.12.2026 («Phase neu. Weiss nicht»): Phase nur, wo es einen Umbau gibt. Neubau = Startfrage «Neubau» oder nichts auf Bestand/Abbruch.
C.umbauProjekt=()=>{try{return hasB()||artOf()==='umbau'||!!(C.M&&C.M.bestandFertig)}catch(_){return false}};

/* ---------- Kopf: Phase als Knöpfe ---------- */
const css=document.createElement('style');css.textContent=
 '#b7ph{position:relative;display:inline-flex;margin:0 3px;vertical-align:middle;flex:none;font:600 11.5px Arial,sans-serif}#b7ph button{all:unset;cursor:pointer;padding:2px 7px;border:1px solid #c9ced6;border-radius:5px;background:#fff;color:#333;line-height:16px;white-space:nowrap}'+
 '#b7ph>button[data-pv="bestand"]{background:#111;color:#fff;border-color:#111}#b7ph>button[data-pv="umbau"]{background:linear-gradient(90deg,#e10600 50%,#f2c200 50%);color:#fff;border-color:#e10600;text-shadow:0 0 2px #000}'+
 '#b7ph>button[data-pv="neu"]{background:#e10600;color:#fff;border-color:#e10600}#b7ph button[data-b7="ab"]{color:#0a84ff;border-color:#0a84ff}#b7ph button:hover{filter:brightness(.95)}'+
 '#b7pop{display:none;position:fixed;z-index:80;background:#fff;border:1px solid #c9ced6;border-radius:7px;box-shadow:0 4px 14px #0003;padding:4px;flex-direction:column;gap:2px;width:260px}#b7ph.auf #b7pop{display:flex}'+
 '#b7pop button{display:block;border:0;border-radius:5px;padding:4px 8px;white-space:normal}#b7pop button b{display:block}#b7pop button small{display:block;font-weight:400;color:#666;font-size:11px}#b7pop button.on{background:#eef4ff}'+
 '#phsel{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;overflow:hidden}'/* doppelt: unsichtbar, bleibt für Befehle */;
document.addEventListener('pointerdown',e=>{const d=$('#b7ph');if(d&&d.classList.contains('auf')&&!d.contains(e.target))d.classList.remove('auf')},true);
document.head.appendChild(css);
// Projektart: Startfrage «Bauvorhaben» (M.start.a.art) oder BAUZENTRO (projektDaten.art), sonst unbekannt
let FRAGE=0;const artOf=()=>{const a=C.M&&C.M.start&&C.M.start.a&&C.M.start.a.art;if(a)return a;const p=C.projektDaten&&C.projektDaten();const t=p&&(p.art||p.projektart||'');return/umbau|anbau|sanier/i.test(t)?'umbau':/neubau/i.test(t)?'neu':''};
function kopf(){const h=$('#phsel');if(!h||!C.M)return;let d=$('#b7ph');
 if(!d||d.previousElementSibling!==h){if(!d){d=document.createElement('span');d.id='b7ph'}h.insertAdjacentElement('afterend',d);/* an Stelle des bisherigen Phasen-Schalters (Statusleiste); im Plan deckte es Griffe zu */
  d.addEventListener('click',e=>{const b=e.target.closest('[data-b7]');if(!b)return;e.stopPropagation();const v=b.dataset.b7;
   if(v==='menu'){d.classList.toggle('auf');const pp=$('#b7pop');if(pp&&d.classList.contains('auf')){const r=b.getBoundingClientRect();pp.style.left=r.left+'px';pp.style.top='';pp.style.bottom=(innerHeight-r.top+4)+'px'}return}d.classList.remove('auf');
   if(v==='abfrage'){FRAGE=1;kopf();return}if(v==='abnein'){FRAGE=0;kopf();return}if(v==='abja'){FRAGE=0;C.say(abschliessen());kopf();return}
   if(v==='ab'){C.say(abschliessen());return}if(v==='bestand'){C.say(korrigieren());return}setPv(v);b.blur()})}
 const vm=C.viewMode,zeig=vm!=='layout';let html='';
 const NM={bestand:'Bestand',umbau:'Umbau',neu:'Neu'};
 if(zeig){if(hasB()){const pv=C.M.pv||'neu';
   html=`<button data-b7="menu" data-pv="${pv}" class="on" title="Phase: was gezeigt wird (Bestand · Umbau · Neu)">${NM[pv]} ▴</button><span id="b7pop">`+[['bestand','Bestand','Bestand korrigieren: Fehler im Bestandesplan beheben, zählt nicht als Umbau'],['umbau','Umbau','Bestand schwarz, Abbruch gelb, Neu rot'],['neu','Neu','So wird es: Abbruch ausgeblendet']]
   .map(([v,t,ti])=>`<button data-b7="${v}" class="${pv===v?'on':''}" title="${ti}"><b>${t}</b><small>${ti}</small></button>`).join('')+'</span>'}
  else if(C.M.walls&&C.M.walls.length){const art=artOf();/* Christian 25.12.2026: hielt den Knopf für die Planfreigabe → beim Neubau nicht anbieten */
   if(art==='umbau')html='<button data-b7="ab" title="Das Gezeichnete ist der Bestandesplan: alles wird Bestand (schwarz). Danach wird Neues rot und Abbruch gelb markiert – von selbst.">Bestand abschliessen</button>';
   else if(art!=='neu')html=FRAGE?'<span data-b7frage style="font-weight:400;padding:0 4px">Alles Gezeichnete wird Bestand (Umbau).</span><button data-b7="abja">Ja, Umbau</button><button data-b7="abnein">Nein</button>'
    :'<button data-b7="abfrage" title="Nur bei einem Umbau: das Gezeichnete ist der Bestandesplan. Mit der Planfreigabe hat das nichts zu tun.">Umbau: Bestand fertig</button>'}}
 if(d.innerHTML!==html)d.innerHTML=html;d.style.display=html?'':'none'}
addEventListener('resize',()=>kopf());
let KR=0;const kopfBald=()=>{if(!KR)KR=requestAnimationFrame(()=>{KR=0;kopf()})};
H.refresh.push(kopf);H.start.push(()=>setTimeout(kopf,0));H.planDraw.push(()=>{kopfBald();return''});

/* ---------- Neubau mit Bauteilen auf Bestand/Abbruch: Meldung mit «Beheben», nie still ändern ---------- */
const FALSCH=/^Neubau: \d+ Bauteile? (gilt|gelten) als Bestand oder Abbruch/;
H.checks&&H.checks.push(()=>{const M=C.M;if(!M||artOf()!=='neu'||M.bestandFertig)return[];let n=0,id=null;for(const k of PK)for(const e of els(k))if(e.ph==='b'||e.ab){n++;id=id||e.id}
 return n?[['w',`Neubau: ${n} Bauteil${n>1?'e gelten':' gilt'} als Bestand oder Abbruch und ${n>1?'werden':'wird'} in Plänen, Mengen und Kosten so gezählt. «Beheben» macht alle zu Neu.`,id]]:[]});
if(C.hgFix)C.hgFix.push([FALSCH,'Alle zu Neu',()=>{let n=0;for(const k of PK)for(const e of els(k)){if(e.ab){delete e.ab;n++}if(e.ph==='b'){delete e.ph;n++}}for(const e of C.M.kamine||[])if(e.ph==='b'){delete e.ph;n++}
 if(!n)return null;C.M.pv='neu';C.commit();return n+' Bauteile sind jetzt Neu.'}]);

/* ---------- Befehle ---------- */
H.commands.push(s=>/^(bestand abschliessen|bestandesplan fertig|bestand fertig|umbau starten)$/.test(s)?abschliessen():/^(bestand korrigieren|bestand bearbeiten)$/.test(s)?korrigieren():undefined);

/* ---------- Bestandeswand verschoben: alte Lage Abbruch, neue Lage Neu (erst nach «Bestand abschliessen», M.bestandFertig) ---------- */
let PREV=null;// Lage der Bestandeswände seit dem letzten Speichern, je Wandobjekt (neues Modell/Rückgängig = neue Objekte, kein Vergleich)
const lage=w=>JSON.stringify([w.a,w.b,w.lv,w.type]);
function merk(){PREV=new WeakMap();for(const w of (C.M&&C.M.walls)||[])if(w.ph==='b'&&!w.ab)PREV.set(w,{l:lage(w),o:JSON.parse(JSON.stringify(w))})}
H.vorCommit=H.vorCommit||[];
H.vorCommit.push(()=>{const M=C.M;if(!M||M.pv!=='umbau'||!M.bestandFertig||!PREV||!hasB())return;// nur nach «Bestand abschliessen»
 const B=M.walls.filter(w=>w.ph==='b'&&!w.ab),mv=B.filter(w=>{const p=PREV.get(w);return p&&p.l!==lage(w)});
 if(!mv.length||mv.length===B.length)return;// ganzes Gebäude gedreht/verschoben (Projektnorden, Lage): keine Abbrüche
 for(const w of mv){const p=PREV.get(w);
  if(p.o.lv!==w.lv)continue;// Geschoss gewechselt: keine Kopie
  const L=q=>Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]);if(Math.abs(L(p.o)-L(w))>.001||p.o.type!==w.type)continue;// nur echtes Verschieben/Drehen, nicht Teilen, Kürzen, Typwechsel
  const alt=Object.assign(JSON.parse(JSON.stringify(p.o)),{id:C.nid('W'),ph:'b',ab:true});delete alt.var;delete alt.hide;M.walls.push(alt);w.ph='n';
  C.say&&setTimeout(()=>C.say('Bestandeswand verschoben: alte Lage als Abbruch (gelb), neue Lage Neu (rot).'),0)}});
H.refresh.push(merk);H.start.push(merk);

/* ---------- Ausbruch: neue Öffnung in einer Bestandeswand gelb hinterlegt (nur Ansicht Umbau) ---------- */
H.planUnder.push(lv=>{const M=C.M;if(!M||M.pv!=='umbau'||!hasB())return'';let o='';
 for(const op of M.open||[]){if((op.ph||'n')!=='n'||op.ab)continue;const w=M.walls.find(x=>x.id===op.wall);if(!w||w.lv!==lv||w.ph!=='b'||w.ab)continue;
  const I=C.info(w),T=I.T,a=I.d[0],b=I.d[I.d.length-1],P=[C.pt(I,op.t-op.w/2,a),C.pt(I,op.t+op.w/2,a),C.pt(I,op.t+op.w/2,b),C.pt(I,op.t-op.w/2,b)].map(C.W2S);
  if(T>0)o+=`<polygon data-b7aus="${op.id}" points="${P.map(q=>q.join(',')).join(' ')}" fill="#f2c200" stroke="#c9a000" stroke-width=".8" pointer-events="none"/>`}
 return o});
