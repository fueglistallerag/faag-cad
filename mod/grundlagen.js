// mod:grundlagen – Register «Grundlagen» (Christian 21.12.2026: «die Eigenschaften will ich mit der Einordnung der Parzelle auch
// gleich zu Beginn festlegen, können dann aber über ein neues Menüreiter oben mit Grundlagen angepasst werden. Geschosshöhe kommt
// dort rein, Kote OK F.B., Decke über Erdgeschoss, Aufbau Decke über Erdgeschoss, Bodenplatte, Fundation. Türlisten und
// Fensterlisten bei Import / Export» – «Geschosshöhen sind pro Geschoss anpassbar, in den Grundlagen wie auch im Plan. Wenn ich die
// Kote ändere, verschiebt sich das Geschoss und alles rundum passt sich an.»)
//  1. Register «Grundlagen» oben: Knöpfe «Geschosse und Decken», «Bodenplatte und Fundation», «Bauteiltypen». Klick aufs Register
//     öffnet das Feld «Grundlagen» über dem Plan (wie Listen). Eigenschaften «nichts gewählt» zeigen nur noch eine Zeile dazu.
//  2. Je Geschoss: Kote OK FB (Geschoss verschieben: Geschoss darunter wird höher/tiefer, alle darüber wandern mit, ihre Höhe
//     bleibt), Geschosshöhe (darüber verschoben), Decke darüber als Typ (Basis aus dem Bürokatalog DE …) oder nur Betonstärke.
//  3. Bürostandards (Christian 21.12.2026): Decke 28 cm, über Tiefgarage 35 cm (Typ «DE 47 TG»), Bodenaufbau 2 WD + 2 TS + 6.5 UB
//     Anhydrit + 1.5 Belag = 12 cm, Bodenplatte 25 cm (Typ «BP 25»), Dämmung unter der Bodenplatte nach Energienachweis,
//     Frostriegel 80 cm, wenn die Bodenplatte unter dem EG liegt (kein Keller). Mit Untergeschoss kein Frostriegel.
//  4. Projektstart: sobald die Parzelle übernommen ist (mod/parzelle.js), öffnet sich das Feld einmal mit «Projektstart» und
//     den Bürowerten; «Übernehmen» bestätigt (M.grund.ok).
//  5. Import/Export › Listen: «Türliste», «Fensterliste» (nummeriert im Uhrzeigersinn, zeigt die Liste).
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const cm=v=>{const x=Math.round(v*1000)/10;return String(x)},num=v=>parseFloat(String(v).replace(',','.').replace('−','-'));
const ty=()=>C.typen||{all:()=>({}),get:()=>null,sync(){}};
const SBP=.25,SFR=.8;// Bürostandard Bodenplatte, Frostriegel
const kote=z=>C.kote?C.kote(z):(z>=0?'+':'−')+Math.abs(z).toFixed(2);
const DK=lv=>(lv&&+lv.db)||.28;
// Kontrollierte Lüftung (Christian 25.12.2026): «Da wir kontrollierte Lüftung haben, wird der Beton nicht weniger als 28 cm sein … bei den Grundeinstellungen vom Projekt».
// M.grund.kwl 'ja'|'nein'; aus BAUZENTRO (Entscheid «technik.lueftung», mod/bzserver) übernommen, wenn noch offen. Bei Gefälle im Beton gilt das Minimum am Tiefpunkt.
// UG in der Dämmhülle (Bürostandard rundum); Geschoss unter Terrain = OK FB unter −0.50
C.ugHuelle=id=>{const M=C.M;if(!M||(M.grund||{}).ugD==='beheizt')return false;const l=C.lvOf(id);return!!(l&&l.z<-.5)};
const KWLMIN=.28;C.kwl=()=>((C.M.grund||{}).kwl==='ja'?KWLMIN:0);
const istEG=lv=>lv&&(lv.id==='EG'||/erdgeschoss/i.test(lv.name||''));
const keller=()=>{const L=C.M.levels;return L.length>0&&!istEG(L[0])};
const s50=()=>Object.assign({fr:SFR,ter:'fb'},C.M.s50||{});
const bp=()=>Object.assign({d:SBP,xps:.12},C.M.bp||{});
const topFlach=lv=>{const M=C.M,R=M.roof,d=R&&R.dt&&ty().get(R.dt);return lv===M.levels[M.levels.length-1]&&d&&d.gr==='flach'?d:null};

/* ---------- Aussehen ---------- */
document.head.insertAdjacentHTML('beforeend',`<style id="grcss">
#grP{position:absolute;top:10px;right:10px;bottom:10px;width:min(640px,calc(100% - 20px));background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:5;display:flex;flex-direction:column;font-size:13px}
#grP .grh{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--rand,#ddd)}#grP .grh b{font-size:15px}
#grP .grh .x{margin-left:auto;border:0;background:none;font-size:20px;line-height:1;cursor:pointer;color:#666;padding:2px 6px}
#grP .grb{overflow:auto;padding:8px 14px 14px}#grP h4{margin:14px 0 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--leise,#667)}
#grP .grstart{margin:6px 0 4px;padding:8px 10px;background:#eef5ff;border:1px solid #c9dcf3;border-radius:8px;color:#1f4d80}
#grP table{border-collapse:collapse;width:100%}#grP th{text-align:left;font-weight:500;color:#667;font-size:11.5px;padding:3px 6px 3px 0;white-space:nowrap}
#grP td{padding:3px 6px 3px 0;border-top:1px solid #eef1f4;vertical-align:middle}#grP td.n{font-weight:600;white-space:nowrap}
#grP input{width:64px;padding:4px 5px;border:1px solid #bbb;border-radius:4px;font:inherit;text-align:right;box-sizing:border-box}#grP input:disabled{background:#f4f6f9;color:#555;border-color:#e0e4e9}
#grP select{padding:4px 4px;border:1px solid #bbb;border-radius:4px;font:inherit;max-width:250px}#grP td select{max-width:175px}#grP td input{width:58px}#grP .sub{color:#666;font-size:12px;margin:4px 0}
#grP .grrow{display:flex;align-items:center;gap:8px;margin:4px 0}#grP .grrow>label{width:150px;color:#445}#grP .grly{font-size:12px;color:#445;margin:2px 0 0}
#grP .grly span{display:inline-block;min-width:44px;text-align:right;margin-right:6px;color:#111}#grP .grft{display:flex;gap:8px;padding:10px 14px;border-top:1px solid var(--rand,#ddd);align-items:center}
#grP .grft small{color:#667}
.grhin{margin:8px 0;padding:7px 9px;border:1px solid #d5dbe2;border-radius:8px;background:#f8fafc;font-size:12px;color:#334}.grhin .btns{margin-top:6px}
</style>`);

/* ---------- Feld «Grundlagen» ---------- */
let OPEN=false,START=false;
function typOpt(attr,cur,cat,grs,none){const L=Object.values(ty().all()).filter(d=>d.cat===cat&&grs.includes(d.gr));
 return`<select data-gr="${attr}">${none?`<option value="">${esc(none)}</option>`:''}${L.map(d=>`<option value="${esc(d.k)}" ${d.k===cur?'selected':''}>${esc(d.kurz+' – '+d.name)}</option>`).join('')}</select>`}
function html(){const M=C.M,L=M.levels.slice().reverse(),b=bp(),k=s50(),FAUF=C.FAUF||[],fa=FAUF.reduce((s,l)=>s+(+l[1]),0);
 let h='';
 if(START)h+=`<div class="grstart"><b>Projektstart.</b> Parzelle übernommen. Die Grundlagen sind mit den Bürowerten vorausgefüllt – prüfen, anpassen, «Übernehmen». Später jederzeit hier im Register Grundlagen.</div>`;
 {const g=GG(),z0=C.kz0?C.kz0():0,eg=M.levels.find(istEG),hv=C.georef&&C.georef.hvor;
  if(FRAGE&&eg&&Math.abs(eg.z-(FRAGE.old+FRAGE.d))>1e-4)FRAGE=null;/* Rückgängig */
  h+=`<h4 data-grsec="nn">Höhenbezug</h4><div class="grrow"><label>±0.00 = OK FB EG</label><input data-gr="nn" value="${g?(g.ref+z0).toFixed(2):''}" style="width:84px"><small class="sub">m ü. M.</small></div>`;
  if(hv!=null&&g&&Math.abs(hv-(g.ref+z0))>.004)h+=`<p class="sub">Terrain am Gebäude (swissALTI3D / AV): ${hv.toFixed(2)} m ü. M. <button class="ib" data-grb="hvor">als ±0.00 übernehmen</button></p>`;
  if(FRAGE&&eg)h+=`<div class="grstart" data-grfrage="1"><b>Erdgeschoss um ${FRAGE.d>0?'+':'−'}${Math.abs(FRAGE.d).toFixed(2)} m verschoben.</b> ±0.00 mitverschieben?<div class="btns"><button class="ib pri" data-grb="nnmit">Ja: EG bleibt ±0.00 (${g?(g.ref+eg.z).toFixed(2):''} m ü. M.)</button><button class="ib" data-grb="nnbleibt">Nein: ±0.00 bleibt, EG auf ${(FRAGE.d>0?'+':'−')+Math.abs(FRAGE.d).toFixed(2)}</button></div></div>`;
  else if(eg&&M.grund&&isFinite(M.grund.z0)&&Math.abs(eg.z-z0)>.004)h+=`<p class="sub">Das Erdgeschoss liegt auf ${kote(eg.z)} (±0.00 wurde nicht mitverschoben). <button class="ib" data-grb="nnmit">±0.00 auf OK FB EG setzen</button></p>`;
  h+=`<p class="sub">±0.00 ist immer OK FB EG; Gebäude höher oder tiefer setzen = Meereshöhe hier ändern. Die Kote am EG im Schnitt lässt sich auch direkt anklicken.</p>`}
 h+=`<h4 data-grsec="geschosse">Geschosse und Decken</h4><table><tr><th>Geschoss</th><th>Kote OK FB</th><th>Geschosshöhe cm</th><th>Decke darüber</th><th>Beton cm</th><th>UK roh</th></tr>`;
 for(const lv of L){const fl=topFlach(lv),ukr=lv.z+lv.h-C.FA-DK(lv),eg=istEG(lv);
  h+=`<tr data-grlv="${esc(lv.id)}"><td class="n">${esc(lv.name)}</td>`+
   `<td><input data-gr="z:${esc(lv.id)}" value="${Math.abs(lv.z-(C.kz0?C.kz0():0))<.005?'±0.00':kote(lv.z)}" title="${eg?'Kote OK FB EG ändern: das EG und alles darüber verschiebt sich, danach die Frage, ob ±0.00 mitgeht':'Kote ändern: das Geschoss verschiebt sich, das Geschoss darunter wird höher bzw. tiefer, alles darüber wandert mit'}"></td>`+
   `<td><input data-gr="h:${esc(lv.id)}" value="${cm(lv.h)}" title="Geschosshöhe OK FB bis OK FB; darüber liegende Geschosse werden verschoben"></td>`+
   (fl?`<td colspan="2" class="sub">gehört zum Flachdach (${esc(fl.kurz)})</td>`:`<td>${typOpt('dt:'+lv.id,lv.dt||'','decke',['decke','balkon'],'– nur Betonstärke –')}</td><td><input data-gr="db:${esc(lv.id)}" value="${cm(DK(lv))}"></td>`)+
   `<td>${kote(ukr)}</td></tr>`}
 h+=`</table><p class="sub">Bürostandard: Decke 28 cm, über Tiefgarage 35 cm («DE 47 TG»). Im Schnitt lassen sich Geschosshöhe und Kote auch direkt anklicken.</p>`;
 {const kw=(M.grund||{}).kwl,kq=(M.grund||{}).kwlQ;
  h+=`<div class="grrow" data-grsec="kwl"><label>Kontrollierte Lüftung</label><select data-gr="kwl">${[['','– offen –'],['ja','ja'],['nein','nein']].map(([a,t])=>`<option value="${a}" ${(kw||'')===a?'selected':''}>${t}</option>`).join('')}</select><small class="sub">${kq?'aus BAUZENTRO (Entscheid Lüftung). ':''}${kw==='ja'?'Decken mind. '+cm(KWLMIN)+' cm Beton (Lüftungsrohre in der Decke), darunter Meldung.':''}</small></div>`}
 {const rb=C.rbStd?C.rbStd():.08;/* Christian 26.12.2026: Fensterrahmen 8 cm als Grundlage */
  h+=`<div class="grrow" data-grsec="frahmen"><label>Fensterrahmen cm</label><input data-gr="fRahmen" inputmode="decimal" size="4" value="${cm(rb)}"><small class="sub">Blendrahmen, davon 2 cm sichtbar, der Rest ist von der Dämmung überdeckt. Bürovorgabe 8 cm. Eigene Werte je Fenstertyp bleiben.</small></div>`;
  {const ue=C.huelle&&C.huelle.uebOf?(+C.M.deckUeb>0?+C.M.deckUeb:.25):.4;h+=`<div class="grrow" data-grsec="deckueb"><label>Deckenversatz Überlappung cm</label><input data-gr="deckUeb" inputmode="decimal" size="4" value="${cm(ue)}"><small class="sub">Wo eine abgesenkte Terrassendecke an die Decke innen stösst: so weit überlappen sich die Decken (Betonbalken). Bürovorgabe 40 cm, im Schnitt je Versatz anklickbar. Statik nach Angabe Bauingenieur.</small></div>`}}
 if(M.levels.some(l=>l.z<-.5)){const ud=(M.grund||{}).ugD||'';/* Bürostandard Christian 25.12.2026: UG immer rundum gedämmt, auch kalter Keller und unter der Bodenplatte */
  h+=`<div class="grrow" data-grsec="ugd"><label>Dämmung UG</label><select data-gr="ugD">${[['','rundum'],['beheizt','nur beheizte Räume']].map(([a,t])=>`<option value="${a}" ${ud===a?'selected':''}>${t}</option>`).join('')}</select><small class="sub">${ud?'Kalte Kellerwände ohne Dämmung möglich.':'Bürostandard: ganzes UG in der Dämmhülle, auch unter der Bodenplatte.'}</small></div>`}
 h+=`<h4>Bodenaufbau (gehört zum Raum)</h4><div class="grly">${FAUF.map(l=>`<div><span>${cm(+l[1])} cm</span>${esc(l[2]==='Unterlagsboden'?'Unterlagsboden Anhydrit':l[2]==='Belag'?'Belag (Platten / Parkett)':l[2])}</div>`).join('')}<div><span><b>${cm(fa)} cm</b></span><b>Total</b> (Bürostandard)</div></div>`;
 if(C.FU){const k=C.FU.klein(),b=C.fugKlein();/* mod:fugen Christian 26.12.2026: Räume bis 15 m² keine Unterteilung */
  h+=`<div class="grrow" data-grsec="fug"><label>Fugen im Unterlagsboden: Räume ganz bis m²</label><input data-gr="fugk" value="${k}"><small class="sub">Grössere Räume werden an den Raumecken geteilt. ${k===b?'Bürostandard.':`Nur dieses Projekt, Bürostandard ${b} m². <button class="ib" data-grb="fugb">Als Bürostandard für alle</button>`}</small></div>`}
 h+=`<h4 data-grsec="bp">Bodenplatte und Fundation</h4>`+
  `<div class="grrow"><label>Typ</label>${typOpt('bp',b.dt||'','decke',['boden'],'– Beton/Dämmung von Hand –')}</div>`+
  `<div class="grrow"><label>Beton cm</label><input data-gr="bpd" value="${cm(+b.d||SBP)}"></div>`+
  `<div class="grrow"><label>Dämmung unten cm</label><input data-gr="xps" value="${cm(+b.xps||0)}"><small class="sub">nach Energienachweis (0 = keine)</small></div>`+
  `<div class="grrow"><label>Frostriegel</label><select data-gr="fr">${[[0,'keiner'],[.8,'80 cm unter Terrain (Büro)'],[1,'100 cm unter Terrain'],[1.2,'120 cm unter Terrain']].map(([a,t])=>`<option value="${a}" ${Math.abs(a-(+k.fr||0))<1e-6?'selected':''}>${t}</option>`).join('')}</select></div>`+
  `<p class="sub">${keller()?'Mit Untergeschoss: die Bodenplatte liegt tief genug, ein Frostriegel entsteht nur, wo sie höher als die Frosttiefe liegt.':'Bodenplatte unter dem Erdgeschoss (kein Keller): Frostriegel rundum unter den Aussenwänden, mit Perimeterdämmung.'}</p>`+
  `<div class="grrow"><label>Terrain aussen</label><select data-gr="ter">${[['fb','= Boden innen ±0.00'],[-.1,'−0.10'],['ann','−0.22'],[-.3,'−0.30'],[-.5,'−0.50']].concat(['fb','ann',-.1,-.3,-.5].some(x=>String(x)===String(k.ter))?[]:[[k.ter,kote(+k.ter)]]).map(([a,t])=>`<option value="${a}" ${String(a)===String(k.ter)?'selected':''}>${t}</option>`).join('')}</select></div>`;
 return h}
function draw(){const p=$('#grP');if(!p)return;const b=p.querySelector('.grb'),st=b.scrollTop,f=document.activeElement&&p.contains(document.activeElement)?document.activeElement.dataset.gr:null;
 const zf=C.zoneBox&&C.zoneBox.contains(document.activeElement)?document.activeElement:null;b.innerHTML=html();if(C.zoneBox){b.appendChild(C.zoneBox);if(zf)zf.focus()}/* mod:spalte */p.querySelector('.grft').innerHTML=(START?`<button class="ib pri" data-grb="ok">Übernehmen</button>`:'')+`<button class="ib" data-grb="typen">Bauteiltypen …</button><small>Ändert sofort Grundriss, Schnitt, Fassade, 3D und Mengen. Ctrl+Z holt zurück.</small>`;
 b.scrollTop=st;if(f){const e=b.querySelector(`[data-gr="${CSS.escape(f)}"]`);if(e)e.focus()}}
function oeffnen(sec,start){START=!!start;let p=$('#grP');
 if(!p){p=document.createElement('div');p.id='grP';p.setAttribute('role','dialog');p.setAttribute('aria-label','Grundlagen');
  p.innerHTML='<div class="grh"><b>Grundlagen</b><span class="sub">Geschosse, Decken, Bodenplatte, Fundation – für das ganze Projekt</span><button class="x" data-grb="x" title="Schliessen">×</button></div><div class="grb"></div><div class="grft"></div>';
  ($('#view')||document.body).appendChild(p);
  p.addEventListener('change',onChange);p.addEventListener('click',onClick);
  p.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')schliessen();if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();e.target.blur()}/* Enter löst «change» aus – nur einmal anwenden */})}
 OPEN=true;draw();if(sec){const s=p.querySelector(`[data-grsec="${sec}"]`);if(s)s.scrollIntoView({block:'start'})}}
function schliessen(){const p=$('#grP');if(p)p.remove();OPEN=false;START=false}
function bestaetigen(){const M=C.M;M.grund=Object.assign({},M.grund||{},{ok:1,am:new Date().toISOString().slice(0,10)});C.commit();schliessen();C.say('Grundlagen übernommen. Anpassen jederzeit im Register Grundlagen.')}

/* ---------- Höhenbezug ±0.00 (Christian 21.12.2026: «Wo stelle ich ein, welcher Punkt 0.00 ist») ---------- */
// g.ref = m ü. M. von Modell-z 0; ±0.00 liegt auf C.kz0() (= OK FB EG, ausser «±0.00 bleibt»: M.grund.z0).
let FRAGE=null;
/* EG verschoben (Christian 21.12.2026: «0.00 kann man auch die Höhe über Meer anpassen. Das wäre das einfachste»): ±0.00 bleibt immer OK FB EG, es ändert nur die Meereshöhe; keine Rückfrage */
function egNN(d){const M=C.M;if(M.grund)delete M.grund.z0;FRAGE=null;C.commit();const g=GG(),eg=M.levels.find(istEG);C.say(`Erdgeschoss ${d>0?'+':'−'}${Math.abs(d).toFixed(2)} m, alles darüber mit. ±0.00 = OK FB EG${g&&eg?' = '+(g.ref+eg.z).toFixed(2)+' m ü. M.':''}.`)}const GG=()=>C.GEL&&C.GEL.G&&C.GEL.G();
function setNN(v){const g=GG();if(!g||!isFinite(v))return;if(v<200||v>4700)return C.say('±0.00 in m ü. M. eingeben (z. B. 443.65).');g.ref=Math.round((v-(C.kz0?C.kz0():0))*1e4)/1e4;g.refOk=true;C.commit();C.say(`±0.00 = OK FB EG = ${v.toFixed(2)} m ü. M.`)}
function nnMit(){const M=C.M;if(M.grund)delete M.grund.z0;FRAGE=null;C.commit();const g=GG(),eg=M.levels.find(istEG);C.say(`±0.00 = OK FB EG${g&&eg?' = '+(g.ref+eg.z).toFixed(2)+' m ü. M.':''}.`)}
function nnBleibt(){const M=C.M;if(!FRAGE)return;M.grund=Object.assign({},M.grund||{},{z0:FRAGE.old});FRAGE=null;C.commit();const eg=M.levels.find(istEG);C.say(`±0.00 bleibt, das Erdgeschoss liegt auf ${kote(eg.z)}.`)}
C.TXX.nn={get:()=>{const g=GG();return g?(g.ref+(C.kz0?C.kz0():0)).toFixed(2):''},set:(id,f,v)=>{const n=num(v);if(isFinite(n))setNN(n);C.renderPlan()}};
// EG auf anderem Weg verschoben (Schnitt, 3D …): darüber liegende Geschosse nachziehen, wenn sie sonst überlappen, und fragen
H.refresh.push(()=>{const M=C.M;if(!M||!M.levels)return;const i=M.levels.findIndex(istEG);if(i<0)return;const eg=M.levels[i];
 if(!M.grund||!isFinite(M.grund.egz)){M.grund=Object.assign({},M.grund||{},{egz:eg.z});return}
 const d=Math.round((eg.z-M.grund.egz)*1e4)/1e4;if(Math.abs(d)<1e-4)return;const old=M.grund.egz;M.grund.egz=eg.z;
 setTimeout(()=>{const nx=M.levels[i+1];if(nx&&nx.z<eg.z+eg.h-1e-4)for(let j=i+1;j<M.levels.length;j++)M.levels[j].z=Math.round((M.levels[j].z+d)*1e4)/1e4;
  egNN(d)},0)});

/* ---------- Ändern ---------- */
// Kote OK FB eines Geschosses: das Geschoss darunter wird um die Differenz höher/tiefer, alle Geschosse ab diesem wandern mit
// (ihre Höhen bleiben). Unterstes Geschoss: es bekommt die neue Kote, seine Höhe ändert sich so, dass das Geschoss darüber bleibt.
function setKote(id,z){const M=C.M,i=M.levels.findIndex(l=>l.id===id);if(i<0||!isFinite(z))return;const lv=M.levels[i];
 if(istEG(lv)){const d=Math.round((z-lv.z)*1e4)/1e4;if(Math.abs(d)<1e-5)return;
  if(i>0){const lo=M.levels[i-1],nh=lo.h+d;if(nh<2-1e-6||nh>6+1e-6)return C.say(`${lo.name} würde ${C.fm(nh)} m hoch – Geschosshöhe zwischen 2.00 und 6.00 m.`);lo.h=Math.round(nh*1e4)/1e4}
  const old=lv.z;for(let j=i;j<M.levels.length;j++)M.levels[j].z=Math.round((M.levels[j].z+d)*1e4)/1e4;
  M.grund=Object.assign({},M.grund||{},{egz:lv.z});egNN(d);return}
 const d=Math.round((z-lv.z)*1e4)/1e4;if(Math.abs(d)<1e-5)return;
 if(i>0){const lo=M.levels[i-1],nh=lo.h+d;if(nh<2-1e-6||nh>6+1e-6)return C.say(`${lo.name} würde ${C.fm(nh)} m hoch – Geschosshöhe zwischen 2.00 und 6.00 m.`);
  lo.h=Math.round(nh*1e4)/1e4;for(let j=i;j<M.levels.length;j++)M.levels[j].z=Math.round((M.levels[j].z+d)*1e4)/1e4}
 else{const nh=lv.h-d;if(M.levels.length>1&&(nh<2-1e-6||nh>6+1e-6))return C.say(`${lv.name} würde ${C.fm(nh)} m hoch – Geschosshöhe zwischen 2.00 und 6.00 m.`);
  lv.z=Math.round(z*1e4)/1e4;if(M.levels.length>1)lv.h=Math.round(nh*1e4)/1e4}
 C.commit();C.say(`${lv.name}: OK FB ${kote(lv.z)}${i>0?', '+M.levels[i-1].name+' '+C.fm(M.levels[i-1].h)+' m hoch, darüber verschoben':''}.`)}
function rahmenSetzen(v){const M=C.M;if(!(v>=.04&&v<=.2))return C.say('Fensterrahmen zwischen 4 und 20 cm.');M.fRahmen=Math.round(v*1000)/1000;C.commit();C.say(`Fensterrahmen ${cm(M.fRahmen)} cm: Licht, Grundriss, Schnitt, Fassade, 3D und Fensterliste angepasst.`);return true}
function onChange(e){const t=e.target,a=t.dataset&&t.dataset.gr;if(!a)return;const M=C.M,[k,id]=a.split(':'),v=t.value,n=num(v),lv=id&&C.lvOf(id);
 if(k==='z'){const s0=String(v).trim();if(/^±?0([.,]0*)?$/.test(s0))setKote(id,C.kz0?C.kz0():0);else if(isFinite(n))setKote(id,n+(C.kz0?C.kz0():0));return draw()}
 if(k==='nn'){setNN(n);return draw()}
 if(k==='fRahmen'){if(isFinite(n))rahmenSetzen(n/100);return draw()}
 if(k==='deckUeb'){if(isFinite(n)&&n>=10&&n<=200){C.M.deckUeb=Math.round(n)/100;C.commit();C.say(`Überlappung am Deckenversatz ${Math.round(n)} cm.`)}else C.say('Überlappung zwischen 10 und 200 cm.');return draw()}
 if(k==='ugD'){M.grund=Object.assign({},M.grund||{});if(v)M.grund.ugD=v;else delete M.grund.ugD;C.commit();C.say(v?'Dämmung UG nur um beheizte Räume.':'Dämmung UG rundum (Bürostandard).');return draw()}
 if(k==='kwl'){M.grund=Object.assign({},M.grund||{});if(v)M.grund.kwl=v;else delete M.grund.kwl;delete M.grund.kwlQ;C.commit();C.say(v==='ja'?'Kontrollierte Lüftung: Decken mind. '+cm(KWLMIN)+' cm.':v==='nein'?'Ohne kontrollierte Lüftung.':'Lüftung offen.');return draw()}
 if(k==='fugk'){const F=C.FU.S();if(!isFinite(n)||n<0||n>200){C.say('Fläche 0 bis 200 m².');return draw()}if(n===C.fugKlein())delete F.klein;else F.klein=n;C.commit();C.say('Räume bis '+n+' m² ohne Fugen im Raum.');return draw()}
 if(k==='h'){if(isFinite(n)&&lv)C.setLvH(id,n>20?n/100:n);return draw()}
 if(k==='dt'&&lv){lv.dt=v||undefined;ty().sync();C.commit();if(v)C.say('Decke über '+lv.name+': '+ty().get(v).name+'.');return draw()}
 if(k==='db'&&lv){if(!isFinite(n)||n<10||n>80){C.say('Betonstärke 10 bis 80 cm.');return draw()}lv.db=n/100;lv.dt=undefined;C.commit();C.say('Decke über '+lv.name+': Beton '+cm(lv.db)+' cm.');return draw()}
 if(k==='bp'){M.bp=Object.assign(bp(),M.bp||{});M.bp.dt=v||undefined;ty().sync();C.commit();if(v)C.say('Bodenplatte: '+ty().get(v).name+'.');return draw()}
 if(k==='bpd'||k==='xps'){if(!isFinite(n)||n<0||n>(k==='bpd'?80:50)||(k==='bpd'&&n<12)){C.say(k==='bpd'?'Bodenplatte 12 bis 80 cm.':'Dämmung 0 bis 50 cm.');return draw()}
  M.bp=Object.assign(bp(),M.bp||{});M.bp[k==='bpd'?'d':'xps']=n/100;M.bp.dt=undefined;C.commit();return draw()}
 if(k==='fr'||k==='ter'){M.s50=Object.assign(s50(),M.s50||{});M.s50[k]=k==='fr'||isFinite(+v)?+v:v;C.commit();
  C.say(k==='fr'?(+v?'Frostriegel '+Math.round(+v*100)+' cm unter Terrain.':'Ohne Frostriegel.'):'Terrain aussen '+(v==='fb'?'gleich Boden innen.':'geändert.'));return draw()}}
function onClick(e){const b=e.target.closest('[data-grb]');if(!b)return;const a=b.dataset.grb;
 if(a==='fugb'){const F=C.FU.S(),k=C.FU.klein();C.fugKlein(k);delete F.klein;C.commit();C.say('Bürostandard: Räume bis '+k+' m² ohne Fugen im Raum.');return draw()}
 if(a==='x')return schliessen();if(a==='nnmit'){nnMit();return draw()}if(a==='nnbleibt'){nnBleibt();return draw()}if(a==='hvor'){const hv=C.georef&&C.georef.hvor;if(hv!=null)setNN(hv);return draw()}if(a==='ok')return bestaetigen();if(a==='typen'&&C.typen&&C.typen.open)return C.typen.open(null)}

/* ---------- Eigenschaften «nichts gewählt»: nur noch eine Zeile ---------- */
function hinweis(lv){if(!lv)return'';const fl=topFlach(lv);
 return`<div class="grhin" data-grhin="1">Geschosshöhe ${C.fm(lv.h)} m · OK FB ${kote(lv.z)} · ${fl?'Decke = Flachdach':'Decke darüber '+cm(DK(lv))+' cm'}<div class="btns"><button class="ib" data-grund="open">Grundlagen …</button></div></div>`}
document.querySelector('#props').addEventListener('click',e=>{const b=e.target.closest('[data-grund]');if(b)oeffnen()});

/* ---------- Register und Knöpfe ---------- */
const ICG='<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 9h16M4 15h16M9 3v18"/>';
if(C.RB){C.RB.extra.push(()=>[
 {tab:'Grundlagen',group:'Projekt',icon:ICG,label:'Geschosse und Decken',title:'Geschosshöhen, Koten OK FB, Decke je Geschoss mit Aufbau',run:()=>oeffnen('geschosse'),on:()=>OPEN},
 {tab:'Grundlagen',group:'Projekt',icon:'<path d="M3 15h18v3H3z"/><path d="M5 18v3M19 18v3M8 18v3h8v-3"/><path d="M3 12h18" stroke-dasharray="2 2"/>',label:'Bodenplatte und Fundation',title:'Bodenplatte, Dämmung nach Energienachweis, Frostriegel, Terrain aussen',run:()=>oeffnen('bp')},
 {tab:'Grundlagen',group:'Projekt',icon:'<path d="M4 20V9l8-5 8 5v11z"/><path d="M4 14h16" stroke-dasharray="2 2"/>',label:'Zone und Brandschutz',title:'Gemeinde, Zone, Parzelle, Terrain, Gebäudeart und Angaben zum Brandschutz für die Prüfung',run:()=>oeffnen('zone')},// mod:spalte
 {tab:'Grundlagen',group:'Projekt',icon:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',label:'Verlauf',title:'Wer hat wann was geändert, KI-Schritte, zu einem Stand zurück',run:()=>C.team&&C.team.verlaufAuf()},
 {tab:'Grundlagen',group:'Bauteile',icon:'<rect x="4" y="4" width="16" height="16"/><path d="M4 8h16M4 11h16M4 16h16"/>',label:'Bauteiltypen',title:'Bürokatalog: Wände, Decken, Dächer, Untersichten',run:()=>C.typen&&C.typen.open&&C.typen.open(null)},
 {tab:'Import/Export',group:'Listen',icon:'<rect x="5" y="3" width="10" height="18"/><circle cx="12.5" cy="12" r=".9"/><path d="M17 8h4M17 12h4M17 16h4"/>',label:'Türliste',title:'Nummeriert alle Türen je Geschoss im Uhrzeigersinn und zeigt die Türliste (Export CSV/Excel dort)',run:()=>liste('tuer')},
 {tab:'Import/Export',group:'Listen',icon:'<rect x="4" y="5" width="12" height="14"/><path d="M10 5v14M4 12h12"/><path d="M18 8h3M18 12h3M18 16h3"/>',label:'Fensterliste',title:'Nummeriert alle Fenster je Geschoss im Uhrzeigersinn und zeigt die Fensterliste (Export CSV/Excel dort)',run:()=>liste('fenster')}])}
function liste(k){C.numberAll(k);C.commit();if(C.listenDialog&&C.listenDialog.offen)C.listenDialog.offen(k);else C.showList(k)}
// Klick aufs Register «Grundlagen» öffnet das Feld (ein Register ohne Inhalt wäre ein Klick zu viel)
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#rb [data-rbtab]');if(t&&t.title==='Grundlagen'&&!OPEN)setTimeout(()=>oeffnen(),0)});

/* ---------- Projektstart: nach der Parzelle einmal öffnen ---------- */
let PZ0=null;
H.start.push(()=>{const g=C.GEL&&C.GEL.G&&C.GEL.G();PZ0=g&&g.parzQ?JSON.stringify(g.parzQ):null;if(OPEN)draw()});
let VW0=null;// Startfeld: wer die Ansicht wechselt, will zuerst anderes – das Feld geht zu (später im Register Grundlagen)
H.refresh.push(()=>{const M=C.M;if(!M)return;const g=C.GEL&&C.GEL.G&&C.GEL.G(),q=g&&g.parzQ?JSON.stringify(g.parzQ):null;
 {const vw=C.viewMode+'|'+M.cur;if(START&&OPEN&&VW0&&vw!==VW0){schliessen();C.say('Grundlagen später im Register «Grundlagen» festlegen.')}VW0=vw}
 if(q&&q!==PZ0&&!(M.grund&&M.grund.ok)){PZ0=q;setTimeout(()=>oeffnen(null,true),0);return}PZ0=q;if(OPEN)draw()});

/* ---------- Befehl ---------- */
H.commands.push(s=>{if(/^(grundlagen|geschosse|geschosshöhen?)$/.test(s)){oeffnen();return'Grundlagen: Geschosse, Decken, Bodenplatte, Fundation.'}
 const m=s.match(/^kote\s+(\S+)\s+([-−+]?\d+(?:[.,]\d+)?)$/);if(m){const lv=C.M.levels.find(l=>l.id.toLowerCase()===m[1]||String(l.name).toLowerCase()===m[1]);if(!lv)return;setKote(lv.id,num(m[2]));return'Kote '+lv.name+' '+kote(lv.z)+'.'}});

C.grundlagen={oeffnen,schliessen,setKote,hinweis,get offen(){return OPEN}};

// Meldung: Decke dünner als das Minimum mit kontrollierter Lüftung
// ältere Zeichnung mit 7 cm Fensterrahmen: Hinweis mit «Beheben», nie still umstellen
C.HOOKS.checks.push(()=>{const M=C.M;if(!M||+M.fRahmen>0||!M.open.some(o=>o.kind==='fenster'&&!o.ab))return[];return[['h',`Fensterrahmen ${cm(C.rbStd())} cm (alte Vorgabe), Bürovorgabe ist ${cm(C.RAHMEN_STD)} cm.`,null,'Grundlagen']]});
C.HOOKS.start.push(()=>{if(C.hgFix&&!C.hgFix.some(f=>f[1]==='Fensterrahmen 8 cm'))C.hgFix.push([/^Fensterrahmen .* Bürovorgabe ist/,'Fensterrahmen 8 cm',()=>{rahmenSetzen(C.RAHMEN_STD);return'Fensterrahmen 8 cm übernommen.'}])});
C.HOOKS.checks.push(()=>{const mn=C.kwl();if(!mn)return[];const out=[],M=C.M,top=M.levels[M.levels.length-1];
 for(const lv of M.levels){if(lv===top||topFlach(lv))continue;const d=DK(lv);if(d<mn-.004)out.push(['w',`Decke über ${lv.name}: Beton ${cm(d)} cm, mit kontrollierter Lüftung mind. ${cm(mn)} cm (Grundlagen).`,null])}
 const A=C.huelle&&C.huelle.ana&&C.huelle.ana();if(A)for(const t of A.terr){const d=t.zd-t.zu;if(d<mn-.004)out.push(['w',`Decke unter der Terrasse ${t.hi?t.hi.name:''}: Beton ${cm(d)} cm, mit kontrollierter Lüftung mind. ${cm(mn)} cm.`,null])}
 return out});

/* ---------- Kote je Geschoss links in der Liste (Christian 26.12.2026: «Wo kann ich denn einstellen, auf welcher Höhe das Erdgeschoss ist
   oder wo ich jetzt meine Wände einzeichne?») – derselbe Wert wie in der Tabelle oben, anklicken = eintippen ---------- */
{const css=document.createElement('style');css.textContent='#pbtree li[data-pb^="l:"] .lvk::after{content:attr(data-k)}#pbtree li[data-pb^="l:"] .lvk{float:right;min-width:8px;min-height:12px;font-size:11px;color:#667;margin-left:6px;padding:0 4px;border-radius:3px;cursor:text}#pbtree li[data-pb^="l:"] .lvk:hover{background:#e8f0ff;color:#0a5bd8}#pbtree li.on .lvk{color:inherit;opacity:.85}';document.head.appendChild(css)}
function lvKoten(){const t=document.getElementById('pbtree');if(!t||!C.M)return;const z0=C.kz0?C.kz0():0;
 for(const li of t.querySelectorAll('li[data-pb^="l:"]')){const id=li.dataset.pb.slice(2),L=C.lvOf(id);if(!L)continue;const tx=Math.abs(L.z-z0)<.005?'±0.00':kote(L.z);let s=li.querySelector('.lvk');
  if(s&&s.dataset.k===tx)continue;if(!s){s=document.createElement('span');s.className='lvk';s.dataset.lvk=id;s.title='OK fertig Boden: anklicken und eintippen (gleich wie im Register Grundlagen)';li.appendChild(s)}s.dataset.k=tx/* als ::after, nicht im Text des Geschossnamens */}}
document.addEventListener('pointerdown',e=>{const s=e.target.closest&&e.target.closest('#pbtree .lvk');if(!s)return;e.preventDefault();e.stopPropagation();
 const id=s.dataset.lvk,L=C.lvOf(id);if(!L)return;const r=s.getBoundingClientRect(),inp=document.createElement('input');inp.value=s.dataset.k||'';inp.className='lvkin';
 Object.assign(inp.style,{position:'fixed',left:(r.left-4)+'px',top:(r.top-3)+'px',width:'72px',zIndex:3000,font:'12px system-ui',padding:'2px 4px'});document.body.appendChild(inp);inp.select();inp.focus();
 let fertig=false;const zu=ok=>{if(fertig)return;fertig=true;const v=inp.value.trim();inp.remove();if(!ok)return;const n=num(v);const z0=C.kz0?C.kz0():0;
  if(/^±?0([.,]0*)?$/.test(v))setKote(id,z0);else if(isFinite(n))setKote(id,n+z0);C.refresh&&C.refresh();lvKoten()};
 inp.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter')zu(true);if(ev.key==='Escape')zu(false)});inp.addEventListener('blur',()=>zu(false))},true);
for(const ty of ['click','mousedown','dblclick'])document.addEventListener(ty,e=>{if(e.target.closest&&e.target.closest('#pbtree .lvk')){e.stopPropagation();e.preventDefault()}},true);
H.refresh.push(lvKoten);H.start.push(()=>{const t=document.getElementById('pbtree');if(t)new MutationObserver(()=>lvKoten()).observe(t,{childList:true,subtree:false});lvKoten()});
