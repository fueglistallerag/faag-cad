// mod:offenepunkte – Fenster «Offene Punkte» beim Öffnen eines Projekts (Christian 22.12.2026: «Jedes Mal, wenn ich den Plan öffne, soll die
// Frageliste wieder kommen, falls sie noch nicht abgehökelt ist. Und wenn ich irgendwelche Punkte habe, soll das in dieser … Meldung kommen …
// eigentlich soll die automatisch kommen … Und ich kann auch dort mir wieder Notizen machen zum Plan, dass ich weiss, das muss ich noch
// machen, wenn ich das nächste Mal daran arbeite»).
// Eine Liste in drei Teilen:
//  1. Startfragen: nicht beantwortet (auch eigene Fragen des Büros) und ±0.00 noch nicht bestätigt.
//  2. Fehler aus der Prüfung (keine zweite Prüfung: C.CHK, nur Art «Fehler», gleicher Text einmal). Klick springt zur Stelle wie im Panel.
//  3. Eigene Notizen zum Plan (M.notizen: Text, Initialen, Datum, erledigt) – im Projekt gespeichert, gehen mit dem Speichern in BAUZENTRO
//     mit, damit auch die anderen sie sehen.
// Kommt von selbst beim Öffnen eines Projekts, solange etwas offen ist; ist alles erledigt, kommt es nicht. Blockiert nichts (Klick in den
// Plan schliesst es), jederzeit unter Grundlagen › «Offene Punkte». «Beim Öffnen zeigen» je Benutzer im Fenster (Vorgabe ein).
// Öffnen und Schliessen ändern die Zeichnung nicht; nur Notizen anlegen, abhaken, löschen gilt als Änderung.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
let OPEN=false,AUTO=false,ALLE=false;
const wer=()=>{try{const b=window.BZ_SERVER&&window.BZ_SERVER.benutzer;if(b&&b.kuerzel)return b.kuerzel}catch(e){}return(localStorage.getItem('bzcad-user')||'').split(/\s+/).map(w=>w[0]||'').join('').toUpperCase().slice(0,3)||'–'};
const PKEY=()=>'bzcad-op-zeigen-'+wer();
const zeigenBeimOeffnen=()=>localStorage.getItem(PKEY())!=='0';
const heute=()=>new Date().toLocaleDateString('de-CH');
const notizen=neu=>{const M=C.M;if(!M)return[];if(!Array.isArray(M.notizen)){if(!neu)return[];/* nur lesen ändert die Zeichnung nicht, sonst fragt BAUZENTRO nach F5 grundlos nach zwei Ständen */M.notizen=[]}return M.notizen};

function startPunkte(){const M=C.M,o=[];if(!M)return o;const g=C.GEL&&C.GEL.G&&C.GEL.G();
 const st=M.start,leer=!st||st.spaeter||!Object.keys(st.a||{}).length;
 const eig=(C.startfragen&&C.startfragen.offeneEigene&&C.startfragen.offeneEigene())||[];
 if(leer)o.push({t:'Startfragen noch nicht beantwortet',k:'start'});
 else if(eig.length)o.push({t:eig.length===1?'Eigene Startfrage offen: «'+eig[0].frage+'»':eig.length+' eigene Startfragen offen',k:'start'});
 if(g&&g.o&&(g.refProv||!(g.refHand||g.refOk)))o.push({t:'EG-Kote (±0.00) noch nicht bestätigt'+(isFinite(+g.ref)?': '+(+g.ref).toFixed(2)+' m ü. M. provisorisch':''),k:'kote'});
 return o}
/* Werkleitungsauskunft (Christian 26.12.2026): die eingelesenen Leitungen (M.kanal.wl, Kanalisations-Strang)
   tragen das Datum der Auskunft. Swisscom gilt 3 Monate: danach vor dem Aushub neu holen. */
const WLNAME={swisscom:'Swisscom',upc:'Sunrise',sunrise:'Sunrise'};
function wlPunkte(heuteD){const M=C.M,wl=M&&M.kanal&&Array.isArray(M.kanal.wl)?M.kanal.wl:[],o=[],per=new Map();
 const h=heuteD||new Date();
 wl.forEach(l=>{if(!l||!/^\d{4}-\d{2}-\d{2}$/.test(l.datum||''))return;const k=String(l.med||l.datei||'?');const v=per.get(k);if(!v||l.datum>v)per.set(k,l.datum)});
 per.forEach((d,k)=>{const ab=new Date(d+'T12:00:00');ab.setMonth(ab.getMonth()+3);if(ab<h){const t=d.split('-').reverse().join('.');
  o.push({t:'Werkleitungsauskunft '+(WLNAME[k]||k)+' vom '+t+' ist älter als 3 Monate: vor dem Aushub neu holen',k:'wl'})}});
 return o}
C.offenePunkteWl=wlPunkte;
// Nur Fehler, gleicher Text (ohne Geschoss davor) einmal
function pruefPunkte(){const L=C.CHK||[],seen=new Map();L.forEach((c,i)=>{if(!c||c[0]!=='f')return;const t=String(c[1]||'').replace(/^[A-Z0-9.]{1,5} · /,'');if(!seen.has(t))seen.set(t,{t,i,n:1});else seen.get(t).n++});return[...seen.values()]}
function anzahl(){return startPunkte().length+wlPunkte().length+pruefPunkte().length+notizen().filter(n=>!n.erl).length}

function draw(){let P=$('#opP');if(!OPEN){if(P)P.remove();return}const host=$('#plan')||document.body;
 if(!P){P=document.createElement('div');P.id='opP';host.appendChild(P);P.addEventListener('click',klick);P.addEventListener('change',wechsel);P.addEventListener('pointerdown',e=>e.stopPropagation());
  P.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&e.target.id==='opNeu'){e.preventDefault();neu()}if(e.key==='Escape')schliessen()})}
 const S=startPunkte(),F=pruefPunkte(),N=notizen(),No=N.filter(n=>!n.erl),Ne=N.filter(n=>n.erl),FZ=ALLE?F:F.slice(0,8);
 P.innerHTML=`<div class="opk"><b>Offene Punkte</b><button type="button" class="opx" data-op="zu" title="Schliessen">×</button></div>`+
  `<h5>Startfragen</h5>`+(S.length?S.map(p=>`<div class="opr"><span>${esc(p.t)}</span><button type="button" data-op="${p.k}">${p.k==='kote'?'Bestätigen …':'Öffnen'}</button></div>`).join(''):'<p class="opok">Alles beantwortet.</p>')+
  (()=>{const L=wlPunkte();return L.length?`<h5>Werkleitungen</h5>`+L.map(p=>`<div class="opr" data-opwl><span>${esc(p.t)}</span></div>`).join(''):''})()+
  `<h5>Aus der Prüfung</h5>`+(F.length?FZ.map(p=>`<div class="opr opf" data-opi="${p.i}" title="Zur Stelle springen"><span>${esc(p.t)}${p.n>1?` <small>(${p.n}×)</small>`:''}</span></div>`).join('')+(F.length>FZ.length?`<button type="button" class="opl" data-op="alle">${F.length-FZ.length} weitere anzeigen</button>`:''):'<p class="opok">Keine Fehler.</p>')+
  `<h5>Notizen zum Plan</h5>`+No.map(n=>notiz(n)).join('')+
  `<div class="opneu"><input id="opNeu" placeholder="Notiz für das nächste Mal, z. B. Fenster Süd mit Bauherr klären"><button type="button" data-op="neu">Hinzufügen</button></div>`+
  (Ne.length?`<details class="operl"><summary>${Ne.length} erledigt</summary>${Ne.map(n=>notiz(n)).join('')}</details>`:'')+
  `<label class="opz"><input type="checkbox" data-op="zeigen"${zeigenBeimOeffnen()?' checked':''}> Beim Öffnen eines Projekts zeigen, wenn etwas offen ist</label>`}
const notiz=n=>`<div class="opn${n.erl?' erl':''}"><input type="checkbox" data-opn="${esc(n.id)}"${n.erl?' checked':''} title="${n.erl?'wieder offen':'erledigt'}"><span>${esc(n.t)}<small>${esc(n.von||'')} ${esc(n.am||'')}${n.erl?' · erledigt '+esc(n.erlVon||'')+' '+esc(n.erlAm||''):''}</small></span><button type="button" class="opx" data-opdel="${esc(n.id)}" title="Notiz löschen">×</button></div>`;
function neu(){const i=$('#opNeu'),t=i&&i.value.replace(/\s+/g,' ').trim();if(!t){if(i)i.focus();return}
 notizen(true).push({id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:t.slice(0,400),von:wer(),am:heute(),erl:false});C.commit();draw();const j=$('#opNeu');if(j)j.focus();C.say('Notiz gespeichert: «'+t+'».')}
function klick(e){const r=e.target.closest('[data-opi]');if(r&&!e.target.closest('button')){springen(+r.dataset.opi);return}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.opdel){const L=notizen(),i=L.findIndex(n=>n.id===b.dataset.opdel);if(i>=0){const t=L[i].t;L.splice(i,1);C.commit();draw();C.say('Notiz gelöscht: «'+t+'» (Ctrl+Z holt sie zurück).')}return}
 const k=b.dataset.op;if(!k)return;
 if(k==='zu'){schliessen();return}
 if(k==='alle'){ALLE=true;draw();return}
 if(k==='neu'){neu();return}
 if(k==='start'||k==='kote'){schliessen();if(C.startfragen)C.startfragen.oeffnen();if(k==='kote')C.say('EG-Kote: eintippen oder Vorschlag aus UG nehmen, dann «Bestätigen».');return}}
function wechsel(e){const t=e.target;
 if(t.dataset.op==='zeigen'){localStorage.setItem(PKEY(),t.checked?'1':'0');C.say(t.checked?'Offene Punkte kommen beim Öffnen eines Projekts.':'Offene Punkte kommen nicht mehr von selbst; unter Grundlagen › «Offene Punkte» jederzeit.');return}
 if(t.dataset.opn){const n=notizen().find(x=>x.id===t.dataset.opn);if(!n)return;n.erl=t.checked;if(t.checked){n.erlVon=wer();n.erlAm=heute()}else{delete n.erlVon;delete n.erlAm}C.commit();draw()}}
function springen(i){const el=document.querySelector('#checks [data-i="'+i+'"]');if(el){schliessen();el.click()}}
function oeffnen(auto){AUTO=auto===true;ALLE=false;OPEN=true;if(!AUTO&&C.grundlagen&&C.grundlagen.offen)C.grundlagen.schliessen();/* mod:spalte Felder liegen nie übereinander */ draw()}
function schliessen(){OPEN=false;draw()}
// beim Öffnen eines Projekts: einmal je Projekt, nur wenn etwas offen ist und die Startfragen nicht schon von selbst kommen
let PID=null;
function pruefen(){const M=C.M;if(!M)return;const id=M.projId||M.ulKey||'';if(id===PID)return;PID=id;if(OPEN){OPEN=false;draw()}
 // von selbst nur bei einem echten Projekt: aus BAUZENTRO geöffnet oder schon mit Startfragen begonnen (nicht beim Beispielhaus)
 // läuft gerade ein Zeichenwerkzeug, wartet das Fenster: sonst deckt es den Plan zu und schluckt den nächsten Klick
 const kommen=()=>{if(PID!==id||!zeigenBeimOeffnen()||OPEN)return;if(C.tool!=='sel'||C.drag){setTimeout(kommen,1000);return}const bz=!!(window.BZ_SERVER&&window.BZ_SERVER.projekt);if(!bz&&!(C.M&&C.M.start))return;if(C.startfragen&&C.startfragen.offen)return;try{C.checks&&C.checks()}catch(e){}if(anzahl())oeffnen(true)};setTimeout(kommen,1600)}
document.addEventListener('pointerdown',e=>{if(!OPEN||!AUTO)return;const P=$('#opP');if(P&&P.contains(e.target))return;schliessen()},true);
H.start.push(()=>setTimeout(pruefen,900));H.refresh.push(()=>{setTimeout(pruefen,0);if(OPEN&&!document.activeElement?.closest?.('#opP'))draw()});
H.commands.push(s=>{s=String(s).trim();if(/^(offene punkte|pendenzen|notizen|was ist offen\??)$/i.test(s)){oeffnen();return'Offene Punkte: Startfragen, Prüfung und Notizen zum Plan.'}
 const m=s.match(/^notiz[:\s]+(.+)$/i);if(m){notizen(true).push({id:'n'+Date.now().toString(36),t:m[1].trim().slice(0,400),von:wer(),am:heute(),erl:false});C.commit();if(OPEN)draw();return'Notiz gespeichert: «'+m[1].trim()+'».'}return null});
try{if(C.RB)C.RB.extra.push({tab:'Grundlagen',group:'Projekt',icon:'<path d="M5 5h14v10H9l-4 4z"/><path d="M9 9h6M9 12h4"/>',label:'Offene Punkte',title:'Offene Punkte: Startfragen, Fehler aus der Prüfung, eigene Notizen zum Plan',run:()=>oeffnen()})}catch(e){}
document.head.insertAdjacentHTML('beforeend',`<style>
#opP{position:absolute;top:10px;left:10px;width:min(440px,calc(100% - 20px));max-height:calc(100% - 20px);overflow:auto;background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:2;/* unter Startfragen (3) und Unterlage (4) */padding:10px 12px;font-size:13px}
#opP .opk{display:flex;justify-content:space-between;align-items:center}#opP .opk b{font-size:15px}
#opP h5{margin:10px 0 4px;font-size:12px;color:#6b7280;font-weight:600;text-transform:none}
#opP .opr{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 6px;border-radius:6px;background:#f9fafb;margin:2px 0}
#opP .opf{background:#fef2f2;cursor:pointer}#opP .opf:hover{background:#fee2e2}#opP .opr small{color:#9ca3af}
#opP .opr button,#opP .opneu button{border:1px solid #1f5fbf;color:#1f5fbf;background:#fff;border-radius:6px;padding:2px 8px;cursor:pointer;white-space:nowrap;font-size:12px}
#opP .opok{margin:2px 0;color:#15803d;font-size:12px}#opP .opl{border:0;background:none;color:#1f5fbf;cursor:pointer;font-size:12px;padding:2px 0}
#opP .opn{display:flex;gap:6px;align-items:flex-start;padding:3px 0}#opP .opn span{flex:1}#opP .opn small{display:block;color:#9ca3af;font-size:11px}#opP .opn.erl span{color:#9ca3af;text-decoration:line-through}
#opP .opx{border:0;background:none;color:#9ca3af;cursor:pointer;font-size:14px;line-height:1;padding:0 4px}#opP .opx:hover{color:#b91c1c}
#opP .opneu{display:flex;gap:6px;margin-top:4px}#opP .opneu input{flex:1;padding:4px 6px;border:1px solid #cfd5dd;border-radius:6px;font-size:12px}
#opP .operl{margin-top:6px;font-size:12px;color:#6b7280}#opP .opz{display:block;margin-top:10px;color:#6b7280;font-size:12px}
</style>`);
C.offenePunkte={oeffnen,schliessen,anzahl,startPunkte,pruefPunkte,get offen(){return OPEN}};
