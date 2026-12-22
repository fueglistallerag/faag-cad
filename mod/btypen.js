// mod:btypen – Rolle (Administrator/Zeichner) und Bürovorgaben unter Datei › Einstellungen (Christian 17.12.2026:
// «Bürostandards müssen irgendwo in der Einstellung sein, aber das darf eigentlich nur für Administratoren verfügbar sein»).
// · C.rolle = 'admin' | 'zeichner' (Vorgabe admin, localStorage bzcad-rolle). Im Büro kommt die Rolle später aus BAUZENTRO.
// · Zeichner: Bürovorgaben nur lesen – «Als Bürovorgabe speichern», Import/Export der Bürovorgaben und Bürostandard-Einstellungen
//   sind ausgeblendet bzw. gesperrt (body.rolle-zeichner, CSS unten; mod/typen.js und mod/ki.js fragen C.rolle selbst ab).
// · Datei › Einstellungen: Büro – Rolle umschalten, Bürostandards …, Bauteiltypen …, Stifte und Muster ….
const C=window.CAD;const H=C.HOOKS;
const RK='bzcad-rolle',ROLLEN={admin:'Administrator',zeichner:'Zeichner'};
let ROLLE='admin';try{const r=localStorage.getItem(RK);if(ROLLEN[r])ROLLE=r}catch(e){}
function setRolle(r){if(!ROLLEN[r])return ROLLE;ROLLE=r;try{localStorage.setItem(RK,r)}catch(e){}anwenden();return ROLLE}
function anwenden(){document.body.classList.toggle('rolle-zeichner',ROLLE==='zeichner');
 // offene Dialoge neu aufbauen, damit sie die Rolle sofort zeigen
 const sk=document.getElementById('kiSk');if(sk&&sk.classList.contains('on')&&C.kiSk)C.kiSk.open();
 if(document.getElementById('tyDlg')&&C.typen)C.typen.open(null)}
Object.defineProperty(C,'rolle',{configurable:true,enumerable:true,get:()=>ROLLE,set:v=>{setRolle(v)}});

{const s=document.createElement('style');s.textContent=`
#dmenuL .bsrol{display:flex;gap:4px;padding:2px 10px 4px}#dmenuL .bsrol button{flex:1;justify-content:center}#dmenuL .bsrol button.on{background:#0a84ff;color:#fff;border-color:#0a84ff;font-weight:600}
#dmenuL .bshin{display:block;padding:0 12px 6px;font-size:11px;color:#778}
body.rolle-zeichner [data-da="std"],body.rolle-zeichner [data-pk2x="streset"],body.rolle-zeichner [data-pk2x="lsadd"],body.rolle-zeichner [data-pk2x="fmadd"],
body.rolle-zeichner [data-lsdel],body.rolle-zeichner [data-fmdel],body.rolle-zeichner #pk2lsn,body.rolle-zeichner #pk2lsd,body.rolle-zeichner #pk2fmn,body.rolle-zeichner #pk2fmt,
body.rolle-zeichner #pk2fmw,body.rolle-zeichner #pk2fma,body.rolle-zeichner #pk2fmc,body.rolle-zeichner [data-pk3buero]{display:none!important}
body.rolle-zeichner #pk2St input,body.rolle-zeichner #pk2St select{pointer-events:none;opacity:.65}`;document.head.appendChild(s)}

// Datei-Menü: Abschnitt «Einstellungen: Büro» (das Menü baut sich bei jedem Öffnen neu)
function stifteOeffnen(){if(C.stifteDlg){C.stifteDlg();return true}/* mod:aufr nur noch hier, nicht mehr im Register Ansicht */const x=(C.RB&&C.RB.extra||[]).map(f=>{try{return f()}catch(e){return null}}).find(o=>o&&o.label==='Stifte und Muster');if(x){x.run();return true}C.say('Stifte und Muster: Register Ansicht › Darstellung.');return false}
function menuErg(){const m=document.getElementById('dmenuL');if(!m||m.querySelector('[data-bset]'))return;const z=ROLLE==='zeichner',lies=z?'<small>nur lesen</small>':'';
 const h=`<hr data-bshr="1"><h5>Einstellungen: Büro</h5><div class="bsrol" role="group" aria-label="Rolle">${Object.entries(ROLLEN).map(([k,n])=>`<button data-bset="rolle:${k}" class="${k===ROLLE?'on':''}" title="Rolle ${n}">${n}</button>`).join('')}</div>`+
  `<span class="bshin">Rolle: ${ROLLEN[ROLLE]}. Im Büro kommt die Rolle aus BAUZENTRO.</span>`+
  `<button data-bset="sk">Bürostandards …${lies||'<small>Fensterlage, Bodenaufbau, Beschriftung</small>'}</button>`+
  `<button data-bset="ty">Bauteiltypen …${lies||'<small>Standardaufbauten als Bürovorgabe</small>'}</button>`+
  `<button data-bset="st">Stifte und Muster …${lies||'<small>Linienstärken, Schraffuren</small>'}</button>`;
 const lg=m.querySelector('[data-logo]');let hr=null;if(lg){let e=lg.previousElementSibling;while(e&&e.tagName!=='HR')e=e.previousElementSibling;hr=e}
 if(hr)hr.insertAdjacentHTML('beforebegin',h);else m.insertAdjacentHTML('beforeend',h)}
function menuInit(){const m=document.getElementById('dmenuL');if(!m)return false;
 new MutationObserver(()=>{if(m.classList.contains('on'))menuErg()}).observe(m,{attributes:true,attributeFilter:['class'],childList:true});
 m.addEventListener('click',e=>{const b=e.target.closest('[data-bset]');if(!b)return;const a=b.dataset.bset;
  if(a.startsWith('rolle:')){const r=setRolle(a.slice(6));C.say('Rolle: '+ROLLEN[r]+(r==='zeichner'?' – Bürovorgaben nur lesen.':' – Bürovorgaben bearbeitbar.')+' Im Büro kommt die Rolle aus BAUZENTRO.');return}
  if(a==='sk'&&C.kiSk)C.kiSk.open();if(a==='ty'&&C.typen)C.typen.open(null);if(a==='st')stifteOeffnen()});return true}
// mod:menue7 nicht mehr im Datei-Menü (Christian 21.12.2026): Bürostandards, Bauteiltypen, Stifte im Register Grundlagen (mod/menue7.js), Rolle per Befehl «rolle zeichner|admin»
C.btypen={menuErg,menuInit,stifteOeffnen,setRolle,ROLLEN};
H.start.push(()=>document.body.classList.toggle('rolle-zeichner',ROLLE==='zeichner'));

H.commands.push(s=>{const m=s.match(/^rolle(?:\s+(admin\w*|zeichner\w*))?$/);if(!m)return;
 if(!m[1])return 'Rolle: '+ROLLEN[ROLLE]+'. Umschalten: «rolle zeichner» oder «rolle admin» (im Büro kommt die Rolle aus BAUZENTRO).';// mod:menue7
 {const r=setRolle(/^z/.test(m[1])?'zeichner':'admin');return 'Rolle: '+ROLLEN[r]+(r==='zeichner'?' – Bürovorgaben nur lesen.':' – Bürovorgaben bearbeitbar.')+' Im Büro kommt die Rolle aus BAUZENTRO.'}});// mod:menue7
