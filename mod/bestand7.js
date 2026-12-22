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

/* ---------- Kopf: Phase als Knöpfe ---------- */
const css=document.createElement('style');css.textContent=
 '#b7ph{position:absolute;z-index:4;display:inline-flex;gap:0;font:600 12px Arial,sans-serif}#b7ph button{all:unset;cursor:pointer;padding:3px 9px;border:1px solid #c9ced6;background:#fff;color:#333;line-height:16px}'+
 '#b7ph button+button{border-left:none}#b7ph button:first-child{border-radius:5px 0 0 5px}#b7ph button:last-child{border-radius:0 5px 5px 0}#b7ph button:only-child{border-radius:5px}'+
 '#b7ph button.on[data-b7="bestand"]{background:#111;color:#fff;border-color:#111}#b7ph button.on[data-b7="umbau"]{background:linear-gradient(90deg,#e10600 50%,#f2c200 50%);color:#fff;border-color:#e10600;text-shadow:0 0 2px #000}'+
 '#b7ph button.on[data-b7="neu"]{background:#e10600;color:#fff;border-color:#e10600}#b7ph button[data-b7="ab"]{color:#0a84ff;border-color:#0a84ff}#b7ph button:hover{filter:brightness(.95)}'+
 '#phsel{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;overflow:hidden}'/* doppelt zum Kopf: unsichtbar, bleibt für Befehle */;
document.head.appendChild(css);
function kopf(){const h=$('#plbl'),pl=$('#plan');if(!h||!pl||!C.M)return;let d=$('#b7ph');
 if(!d){d=document.createElement('span');d.id='b7ph';pl.appendChild(d);/* im Plan neben dem Titel «Erdgeschoss · 1:50», die Kopfzeile ist voll */
  d.addEventListener('click',e=>{const b=e.target.closest('[data-b7]');if(!b)return;e.stopPropagation();const v=b.dataset.b7;
   if(v==='ab'){C.say(abschliessen());return}if(v==='bestand'){C.say(korrigieren());return}setPv(v);b.blur()})}
 const vm=C.viewMode,zeig=vm!=='layout';let html='';
 if(zeig){if(hasB()){const pv=C.M.pv||'neu';html=[['bestand','Bestand','Bestand korrigieren: Fehler im Bestandesplan beheben, zählt nicht als Umbau'],['umbau','Umbau','Bestand schwarz, Abbruch gelb, Neu rot'],['neu','Neu','So wird es: Abbruch ausgeblendet']]
   .map(([v,t,ti])=>`<button data-b7="${v}" class="${pv===v?'on':''}" title="${ti}">${t}</button>`).join('')}
  else if(C.M.walls&&C.M.walls.length)html='<button data-b7="ab" title="Das Gezeichnete ist der Bestandesplan: alles wird Bestand (schwarz). Danach wird Neues rot und Abbruch gelb markiert – von selbst.">Bestand abschliessen</button>'}
 if(d.innerHTML!==html)d.innerHTML=html;
 const r=h.getBoundingClientRect(),q=pl.getBoundingClientRect();d.style.display=html&&r.width?'':'none';if(r.width){d.style.top=(r.top-q.top-1)+'px';d.style.right=(q.right-r.left+8)+'px'/* links neben dem Titel, der Würfel rechts bleibt frei */}}
addEventListener('resize',()=>kopf());
let KR=0;const kopfBald=()=>{if(!KR)KR=requestAnimationFrame(()=>{KR=0;kopf()})};
H.refresh.push(kopf);H.start.push(()=>setTimeout(kopf,0));H.planDraw.push(()=>{kopfBald();return''});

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
