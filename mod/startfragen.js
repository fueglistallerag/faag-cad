// mod:startfragen – kurze Startfragen beim Projektstart (Christian 22.12.2026: «mit einem Projekt anfangen … eine kurze Checkfrage …
// Gibt es ein Flachdach oder ein Steildach? … ein paar Sachen zu definieren, die wir gerade einfliessen lassen und dann auch gerade
// fix schon im Projekt drinnen ist»).
// Eine Seite zum Anklicken, jede Frage überspringbar, später im Register Grundlagen › «Startfragen» änderbar. Gefragt wird nur, was im
// CAD etwas auslöst: Neubau/Umbau (Phase), Dachform (Dachvorgabe), Geschosse über dem EG und Attika/Dachgeschoss, Untergeschoss/
// Tiefgarage (Geschosse, Decke über TG 35 cm nach Bürostandard), Bauweise (Wandtyp beim Zeichnen), Heizung (Vorgabe im Projekt, M.start.a.hz). Was BAUZENTRO, Parzelle und Zone
// schon wissen (Parzelle, Zone, Minergie, ±0.00), wird nur angezeigt.
// Gezeichnetes wird nie ungefragt geändert: Geschosse und Dach werden nur in einem leeren Projekt angelegt; sonst bleiben die Antworten
// als Vorgabe gespeichert (M.start) und die Seite sagt, was nicht angewendet wurde.
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const FR=[
 ['art','Bauvorhaben',[['neu','Neubau'],['umbau','Umbau / Anbau']]],
 ['dach','Dach',[['flach','Flachdach'],['sattel','Satteldach'],['walm','Walmdach'],['pult','Pultdach']]],
 ['og','Vollgeschosse über dem EG',[['0','keins'],['1','1'],['2','2'],['3','3']]],
 ['oben','Darüber',[['keins','nichts'],['attika','Attika'],['dg','Dachgeschoss']]],
 ['ug','Unter dem EG',[['kein','kein Keller'],['ug','Untergeschoss'],['tg','UG mit Tiefgarage']]],
 ['bau','Bauweise',[['massiv','Massivbau'],['holz','Holzbau']]],
 ['hz','Heizung',[['wpl','Wärmepumpe Luft'],['wps','Erdsonde'],['fw','Fernwärme'],['holz','Holz / Pellets'],['andere','andere']]]];
// Weitere Fragen: hier eine Zeile [Schlüssel, Frage, [[Wert, Text], …]] anfügen; was sie auslöst, in anwenden() (Christian 22.12.2026:
// «Vielleicht kommen wir dann während dem Entwickeln noch mehr Sachen in den Sinn»).
// EG-Kote (Christian 22.12.2026: «EG Meter über Meer wäre auch noch eine Frage … anklicken, noch nicht bekannt. Und es muss nachher aber
// irgendwo bestätigt werden … Es kann auch sein, dass wir die EG-Kote berechnen aufgrund von der UG-Berechnung, wie viel vom UG
// rausschauen darf»). eingeben = fest; «noch nicht bekannt» = aus dem Terrain, provisorisch; «aus UG berechnen» = höchste Kote, bei der das
// UG noch Untergeschoss ist: BauV AG § 23 Abs. 1 (IVHB Ziff. 6.2): Untergeschosse dürfen im Mittel nicht mehr als 0.80 m über die
// Fassadenlinie hinausragen → OK FB EG höchstens mittleres massgebendes Terrain an der Fassadenlinie + 0.80 m. Die BNO kann Abgrabungen
// anders regeln (§ 23 Abs. 2): mod:bnoregeln zeigt und prüft sie. Provisorisch (g.refProv) steht überall dabei, bis «Bestätigen».
const UGMASS=0.80;
/* Eigene Fragen des Büros (Christian 22.12.2026: «Wenn ich noch eine Frage habe und ich finde doch, die muss ergänzt werden, dann soll die
   überall dann vorkommen»): liegen in BAUZENTRO unter den Bürovorgaben (Schlüssel startfragen, BZ_SERVER.buero, Brücke buero.sichern),
   ohne BAUZENTRO im Browser. Die Antworten bleiben je Projekt in M.start.a['b_'+id]. Eigene Fragen lösen im CAD nichts aus, sie halten fest. */
const LKEY='bzcad-startfragen-buero';
let EIG=null,EV=0,NEU=false,WEG=null;
const bruecke=()=>{const b=window.BZ_BRUECKE||(C.bauzentro);return b&&b.buero&&window.BZ_SERVER?b.buero:null};
function eigene(){if(EIG)return EIG;try{const w=window.BZ_SERVER&&window.BZ_SERVER.buero&&window.BZ_SERVER.buero.startfragen;if(w&&w.wert&&Array.isArray(w.wert.fragen)){EIG=w.wert.fragen;EV=w.version||0;return EIG}}catch(e){}
 if(!bruecke()){try{const j=JSON.parse(localStorage.getItem(LKEY)||'null');if(j&&Array.isArray(j.fragen)){EIG=j.fragen;return EIG}}catch(e){}}
 EIG=[];return EIG}
async function eigeneSichern(L,neu){const b=bruecke();
 if(!b){EIG=L;try{localStorage.setItem(LKEY,JSON.stringify({fragen:L}))}catch(e){}return'im Browser gespeichert (ohne BAUZENTRO)'}
 try{const st=await b.sichern('startfragen',{fragen:L},EV);EV=st.version;EIG=L;return'für das ganze Büro gespeichert'}
 catch(e){if(e&&e.status===409&&e.aktuell){const akt=(e.aktuell.wert&&e.aktuell.wert.fragen)||[];EV=e.aktuell.version||0;
   const M2=neu?akt.filter(f=>f.id!==neu.id).concat([neu]):L.filter(f=>akt.some(x=>x.id===f.id));// neu anfügen bzw. entfernen auf dem neuesten Stand
   try{const st=await b.sichern('startfragen',{fragen:M2},EV);EV=st.version;EIG=M2;return'für das ganze Büro gespeichert (zusammen mit einer Änderung von '+(e.aktuell.von||'jemand anderem')+')'}catch(e2){EIG=akt;return'nicht gespeichert: '+((e2&&e2.message)||'BAUZENTRO antwortet nicht')}}
  return'nicht gespeichert: '+((e&&e.message)||'BAUZENTRO antwortet nicht')}}
function eigeneZeilen(){const L=eigene();return L.map(f=>{const k='b_'+f.id,v=A[k];
 return`<div class="sfr sfe"><label>${esc(f.frage)} <button type="button" class="sfx" data-sfweg="${esc(f.id)}" title="Frage für alle Projekte entfernen">${WEG===f.id?'wirklich entfernen?':'×'}</button></label><div>`+
  (f.art==='wahl'?f.optionen.map((o,i)=>`<button type="button" data-sfe="${esc(f.id)}" data-i="${i}" class="${v===o?'on':''}">${esc(o)}</button>`).join(''):`<input class="sftxt" data-sft="${esc(f.id)}" value="${esc(v||'')}" placeholder="Antwort">`)+`</div></div>`}).join('')+
 (NEU?`<div class="sfneu"><b>Frage fürs ganze Büro</b><input id="sfNF" placeholder="z. B. Lift gewünscht?"><input id="sfNA" placeholder="Antworten mit Komma, z. B. ja, nein (leer = Text eintippen)"><div><button type="button" class="pri" data-sfneu="ok">Für alle Projekte speichern</button><button type="button" data-sfneu="zu">Abbrechen</button></div></div>`:
  `<div class="sfplus"><button type="button" data-sfneu="auf">+ Frage fürs ganze Büro ergänzen</button></div>`)}
function texteLesen(){document.querySelectorAll('#sfP [data-sft]').forEach(i=>{const v=i.value.trim();A['b_'+i.dataset.sft]=v||undefined})}
async function neuSpeichern(){const f=($('#sfNF')||{}).value||'',o=(($('#sfNA')||{}).value||'').split(',').map(x=>x.trim()).filter(Boolean);
 const frage=f.replace(/\s+/g,' ').trim();if(!frage){C.say('Bitte zuerst die Frage eintippen.');return}
 if(o.length===1){C.say('Zum Anklicken braucht es mindestens zwei Antworten (mit Komma getrennt), oder das Feld leer lassen.');return}
 const id=(frage.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,24)||'frage')+'-'+Date.now().toString(36).slice(-4);
 const neu={id,frage:frage.slice(0,200),art:o.length?'wahl':'text',optionen:o.slice(0,10)};texteLesen();
 const L=eigene().concat([neu]);NEU=false;const m=await eigeneSichern(L,neu);draw();C.say('Frage «'+neu.frage+'» '+m+'.')}
async function wegSpeichern(id){texteLesen();const L=eigene().filter(f=>f.id!==id);WEG=null;const m=await eigeneSichern(L,null);draw();C.say('Frage entfernt, '+m+'. Antworten in bestehenden Projekten bleiben gespeichert.')}
const offeneEigene=()=>{const a=(C.M&&C.M.start&&C.M.start.a)||{};return eigene().filter(f=>a['b_'+f.id]==null)};
let OPEN=false,A={},AUTO=false;
const leer=()=>{const M=C.M;return !!M&&!(M.walls||[]).length&&!(M.rooms||[]).length&&!(M.stairs||[]).length};
function bekannt(){const o=[],g=C.GEL&&C.GEL.G&&C.GEL.G(),pk=(C.pkGet&&C.pkGet())||{},M=C.M;
 if(g&&g.nr)o.push(['Parzelle',g.nr+(pk.gemeinde?' '+pk.gemeinde:'')]);
 const z=(M.pruef&&M.pruef.zone)||(g&&g.bno&&g.bno.zone);if(z)o.push(['Zone',z]);
 try{const s=C.NW&&C.NW.S&&C.NW.S();if(s&&s.boni&&s.boni.minergie)o.push(['Minergie','ja'+(s.boniQ?' ('+s.boniQ+')':'')])}catch(e){}

 return o}
function terrMittel(){const G=C.GEL,g=G.G(),k=g.mass&&(g.tp[g.mass]||[]).length?g.mass:(g.tp.gew||[]).length?'gew':null;if(!k)return null;
 let R=null;try{const U=G.umriss();if(U&&U.length)R=U.map(pg=>pg[0]).sort((a,b)=>b.length-a.length)[0]}catch(e){}if(!R||R.length<3)R=G.footHull();if(!R||R.length<3)return null;
 let sw=0,sz=0;for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/0.5));for(let j=0;j<n;j++){const t=(j+.5)/n,z=G.hAt(k,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);if(z!=null){sz+=z*L/n;sw+=L/n}}}
 return sw?{z:sz/sw,k}:null}
function egAusUG(){const t=terrMittel();if(!t)return null;return{z:Math.floor((t.z+UGMASS)*100+1e-6)/100,t:t.z,k:t.k}}
function koteZeile(){const g=C.GEL.G(),v=A.eg,ug=egAusUG(),prov=!!g.refProv,fest=(g.refHand||g.refOk)&&!prov;
 return`<div class="sfr"><label>OK FB EG (±0.00) m ü. M.</label><div><button type="button" data-sf="eg:wert" class="${v==='wert'?'on':''}">eintippen</button><button type="button" data-sf="eg:offen" class="${v==='offen'?'on':''}">noch nicht bekannt</button><button type="button" data-sf="eg:ug" class="${v==='ug'?'on':''}">aus UG berechnen</button>`+
 (v==='wert'?`<div class="sfin"><input id="sfEg" type="number" step="0.01" placeholder="z. B. 443.70" value="${fest?(+g.ref).toFixed(2):''}"> m ü. M.</div>`:'')+
 (v==='ug'?`<div class="sfin">${ug?`Vorschlag <b>${ug.z.toFixed(2)}</b> m ü. M. = Terrain an der Fassadenlinie im Mittel ${ug.t.toFixed(2)} + 0.80 m (BauV AG § 23 Abs. 1, IVHB 6.2). ${C.bnor?esc(C.bnor.text()):'BNO der Gemeinde prüfen (Abgrabungen § 23 Abs. 2).'}`:'Dafür fehlen Terrain oder Gebäudeumriss.'}</div>`:'')+
 (v==='offen'?`<div class="sfin">±0.00 bleibt provisorisch aus dem Terrain und steht überall so angeschrieben, bis es bestätigt ist.</div>`:'')+
 (prov?`<div class="sfin">Jetzt provisorisch: ${(+g.ref).toFixed(2)} m ü. M. <button type="button" data-sfbest="1">Bestätigen</button></div>`:'')+`</div></div>`}
function draw(){let P=$('#sfP');if(!OPEN){if(P)P.remove();return}const host=$('#plan')||document.body;
 if(!P){P=document.createElement('div');P.id='sfP';host.appendChild(P);P.addEventListener('click',klick);P.addEventListener('pointerdown',e=>e.stopPropagation())}
 const B=bekannt(),L=leer();
 P.innerHTML=`<div class="sfk"><b>Startfragen</b><span>Antippen, was zutrifft. Alles überspringbar, später unter Grundlagen › «Startfragen».</span></div>`+
  koteZeile()+FR.map(([k,t,opt])=>`<div class="sfr"><label>${esc(t)}</label><div>${opt.map(([v,l])=>`<button type="button" data-sf="${k}:${v}" class="${A[k]===v?'on':''}">${esc(l)}</button>`).join('')}</div></div>`).join('')+
  eigeneZeilen()+
  (B.length?`<div class="sfb"><label>Schon bekannt</label><div>${B.map(([a,b])=>`<span><i>${esc(a)}</i> ${esc(b)}</span>`).join('')}</div></div>`:'')+
  (L?'':`<p class="sfh">Es ist schon etwas gezeichnet: Geschosse und Dach bleiben, wie sie sind. Die Antworten gelten als Vorgabe für Neues.</p>`)+
  `<div class="sff"><button type="button" class="pri" data-sfok="1">Übernehmen</button><button type="button" data-sfzu="1">Später</button></div>`}
function klick(e){const b=e.target.closest('button');if(!b)return;
 if(b.dataset.sfe){const f=eigene().find(x=>x.id===b.dataset.sfe);if(f){texteLesen();const k='b_'+f.id,o=f.optionen[+b.dataset.i];A[k]=A[k]===o?undefined:o;draw()}return}
 if(b.dataset.sfneu){texteLesen();if(b.dataset.sfneu==='auf'){NEU=true;draw();setTimeout(()=>{const i=$('#sfNF');if(i)i.focus()},0)}else if(b.dataset.sfneu==='zu'){NEU=false;draw()}else neuSpeichern();return}
 if(b.dataset.sfweg){if(WEG===b.dataset.sfweg)wegSpeichern(WEG);else{texteLesen();WEG=b.dataset.sfweg;draw()}return}
 if(b.dataset.sf){const [k,v]=b.dataset.sf.split(':');A[k]=A[k]===v?undefined:v;if(k==='dach'&&v==='flach'&&A.oben==='dg')A.oben=undefined;draw();if(k==='eg'&&v==='wert')setTimeout(()=>{const i=$('#sfEg');if(i)i.focus()},0);return}
 if(b.dataset.sfbest){C.say(bestaetigen());draw();return}
 if(b.dataset.sfzu){schliessen();C.say('Startfragen später unter Grundlagen › «Startfragen».');return}
 if(b.dataset.sfok)C.say(anwenden())}
function oeffnen(auto){AUTO=auto===true;NEU=false;WEG=null;const M=C.M;A=Object.assign({},(M&&M.start&&M.start.a)||{});OPEN=true;if(!AUTO&&C.grundlagen&&C.grundlagen.offen)C.grundlagen.schliessen();/* mod:spalte Felder liegen nie übereinander */ draw()}
function schliessen(){OPEN=false;draw();const M=C.M;if(M&&!M.start){M.start={a:{},spaeter:true}}}
// Geschosse für ein leeres Projekt: EG bleibt, darüber og Vollgeschosse und Attika/DG, darunter UG
function geschosse(a){const M=C.M,eg=M.levels.find(l=>Math.abs(l.z)<1e-6)||M.levels[0];if(!eg)return'';const h=eg.h||2.8,L=[];
 const ug=a.ug==='ug'||a.ug==='tg';if(ug)L.push({id:'UG',name:'Untergeschoss',z:-(a.ug==='tg'?3.0:2.8),h:a.ug==='tg'?3.0:2.8,...(a.ug==='tg'?{db:.35}:{})});
 L.push(eg);let z=h;const n=+a.og||0;for(let i=1;i<=n;i++){L.push({id:i===1?'OG':i+'.OG',name:i===1?'Obergeschoss':i+'. Obergeschoss',z,h});z+=h}
 if(a.oben==='attika')L.push({id:'AT',name:'Attika',z,h});if(a.oben==='dg')L.push({id:'DG',name:'Dachgeschoss',z,h});
 const alt=M.levels.map(l=>l.id).join(',');M.levels=L.map(l=>Object.assign({},eg,{name:l.name,id:l.id,z:+l.z.toFixed(4),h:l.h},l.db?{db:l.db}:{}));
 if(!M.levels.some(l=>l.id===M.cur))M.cur=eg.id;return M.levels.map(l=>l.id).join(',')!==alt?M.levels.map(l=>l.name).join(', '):''}
function holzTyp(){try{const T=C.typen&&C.typen.all&&C.typen.all();for(const k in T||{}){const t=T[k];if(t&&t.gr==='holz'&&/aussen|AW/i.test((t.name||'')+k))return k}}catch(e){}return null}
function bestaetigen(){const g=C.GEL.G();if(!g.refProv&&(g.refHand||g.refOk))return'±0.00 ist schon bestätigt: '+(+g.ref).toFixed(2)+' m ü. M.';g.refProv=false;g.refHand=true;g.refOk=true;C.commit();return'±0.00 bestätigt: OK FB EG = '+(+g.ref).toFixed(2)+' m ü. M.'}
function kote(a,done){const g=C.GEL.G();if(!a.eg)return;
 if(a.eg==='wert'){const i=$('#sfEg'),v=i?parseFloat(String(i.value).replace(',','.')):NaN;if(isFinite(v)&&v>200&&v<4700){g.ref=Math.round(v*100)/100;g.refHand=true;g.refOk=true;g.refProv=false;done.push('±0.00 = '+g.ref.toFixed(2)+' m ü. M.')}else{a.eg='offen'}}
 if(a.eg==='ug'){const u=egAusUG();if(u){g.ref=u.z;g.refHand=true;g.refProv=true;done.push('±0.00 aus UG: '+u.z.toFixed(2)+' m ü. M. (provisorisch, bitte bestätigen)')}else a.eg='offen'}
 if(a.eg==='offen'){g.refProv=true;g.refHand=false;done.push('±0.00 provisorisch aus dem Terrain'+(g.o?' ('+(+g.ref).toFixed(2)+')':'')+', später bestätigen')}}
function anwenden(){const M=C.M;if(!M)return'';if(OPEN)texteLesen();const a={};for(const k in A)if(A[k]!=null)a[k]=A[k];const L=leer(),done=[],nicht=[];kote(a,done);
 M.start={a,am:new Date().toISOString().slice(0,10)};
 if(a.art){if(L){M.pv=a.art==='umbau'?'bestand':'neu';done.push(a.art==='umbau'?'Umbau: zuerst Bestand zeichnen, dann «Bestand abschliessen»':'Neubau')}else nicht.push('Phase')}
 if(a.dach){if(L||!M.roof||M.roof.auto!==false){if(L){M.roof=Object.assign({},M.roof||{},{typ:a.dach});done.push({flach:'Flachdach',sattel:'Satteldach',walm:'Walmdach',pult:'Pultdach'}[a.dach])}else nicht.push('Dach')}}
 if(a.og!=null||a.oben||a.ug){if(L){const t=geschosse(a);if(t)done.push('Geschosse '+t+(a.ug==='tg'?' (Decke über TG 35 cm)':''))}else nicht.push('Geschosse')}
 if(a.bau){if(a.bau==='holz'){const k=holzTyp();if(k){C.wtype=k;done.push('Wände: Holzbau')}else done.push('Holzbau vorgemerkt (kein Holz-Wandtyp im Katalog)')}else{C.wtype='AW36';done.push('Wände: Massivbau')}}
 {const n=eigene().filter(f=>a['b_'+f.id]!=null).length;if(n)done.push(n+(n===1?' eigene Frage':' eigene Fragen')+' beantwortet')}
 if(a.hz)done.push('Heizung vorgemerkt: '+{wpl:'Wärmepumpe Luft',wps:'Erdsonde',fw:'Fernwärme',holz:'Holz / Pellets',andere:'andere'}[a.hz]);
 OPEN=false;draw();C.commit();try{C.renderPlan();C.renderProps&&C.renderProps()}catch(e){}
 return'Startfragen übernommen'+(done.length?': '+done.join(' · '):'')+'.'+(nicht.length?' Nicht geändert, weil schon gezeichnet: '+nicht.join(', ')+' (von Hand anpassen).':'')}
// einmal je Projekt, nur wenn es leer ist (neues Projekt); gezeichnete Projekte über Grundlagen › Startfragen
let PID=null;
function pruefen(){const M=C.M;if(!M)return;const id=M.projId||M.ulKey||'';if(id===PID)return;PID=id;if(!M.start&&leer()){const kommen=()=>{if(PID!==id||!leer()||C.M.start||OPEN)return;if(C.tool!=='sel'||C.drag){setTimeout(kommen,1000);return}/* nie über den Plan, während gezeichnet wird: das Fenster schluckte sonst den nächsten Klick */oeffnen(true)};setTimeout(kommen,400)}else if(OPEN){OPEN=false;draw()}}
// von selbst geöffnet und der Benutzer macht etwas anderes: Feld geht zu (wie das Startfeld der Grundlagen), später unter Grundlagen
document.addEventListener('pointerdown',e=>{if(!OPEN||!AUTO)return;const P=$('#sfP');if(P&&P.contains(e.target))return;schliessen();C.say('Startfragen später unter Grundlagen › «Startfragen».')},true);
H.start.push(()=>setTimeout(pruefen,800));H.refresh.push(()=>setTimeout(pruefen,0));
H.commands.push(s=>{s=String(s).trim();if(/^(startfragen|projektstart fragen|checkfragen)$/i.test(s)){oeffnen();return'Startfragen: antippen, was zutrifft.'}if(/^(±0\.00|0\.00|eg-?kote|kote eg)\s+bestätigen$/i.test(s))return bestaetigen();return null});
try{if(C.RB)C.RB.extra.push({tab:'Grundlagen',group:'Projekt',icon:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8l1.5 1.5L13 7M9 13l1.5 1.5L13 12M15 8h1M15 13h1M9 18h6"/>',label:'Startfragen',title:'Startfragen: Neubau/Umbau, Dach, Geschosse, Untergeschoss, Bauweise',run:()=>oeffnen()})}catch(e){}
document.head.insertAdjacentHTML('beforeend',`<style>
#sfP{position:absolute;top:10px;left:10px;width:min(470px,calc(100% - 20px));max-height:calc(100% - 20px);overflow:auto;background:#fff;border:1px solid var(--rand,#ddd);border-radius:12px;box-shadow:0 6px 24px #0002;z-index:3;/* unter Feldern wie Unterlage (z 4), die man danach öffnet */padding:10px 12px;font-size:13px}
#sfP .sfk b{font-size:15px;display:block}#sfP .sfk span{color:#6b7280;font-size:12px}
#sfP .sfr,#sfP .sfb{display:grid;grid-template-columns:150px 1fr;gap:6px;align-items:center;margin-top:8px}#sfP label{color:#374151}
#sfP .sfr button{border:1px solid #cfd5dd;background:#fff;border-radius:16px;padding:3px 10px;margin:2px 4px 2px 0;font-size:12px;cursor:pointer}
#sfP .sfr button.on{background:#1f5fbf;border-color:#1f5fbf;color:#fff}
#sfP .sfb span{display:inline-block;background:#f3f4f6;border-radius:6px;padding:2px 6px;margin:2px 4px 2px 0;font-size:12px}#sfP .sfb i{color:#6b7280;font-style:normal}
#sfP .sfin{flex-basis:100%;font-size:12px;color:#374151;margin:4px 0}#sfP .sfin input{width:100px;padding:2px 4px;border:1px solid #cfd5dd;border-radius:4px}#sfP .sfin button{border:1px solid #1f5fbf;color:#1f5fbf;background:#fff;border-radius:6px;padding:1px 8px;cursor:pointer;margin-left:6px}
#sfP .sfh{color:#92400e;background:#fffbeb;border-radius:6px;padding:6px 8px;font-size:12px;margin:8px 0 0}
#sfP .sfr button.sfx{border:0;background:none;color:#9ca3af;cursor:pointer;font-size:11px;padding:0 2px;margin:0}#sfP .sfr button.sfx:hover{color:#b91c1c}
#sfP .sftxt{width:100%;padding:3px 6px;border:1px solid #cfd5dd;border-radius:6px;font-size:12px}
#sfP .sfplus button{border:0;background:none;color:#1f5fbf;cursor:pointer;padding:6px 0 0;font-size:12px}
#sfP .sfneu{margin-top:10px;padding:8px;border:1px dashed #9fb7e0;border-radius:8px;display:grid;gap:6px}#sfP .sfneu input{padding:4px 6px;border:1px solid #cfd5dd;border-radius:6px;font-size:12px}#sfP .sfneu button{border:1px solid #cfd5dd;background:#fff;border-radius:6px;padding:4px 10px;margin-right:6px;cursor:pointer}#sfP .sfneu .pri{background:#1f5fbf;border-color:#1f5fbf;color:#fff}
#sfP .sff{display:flex;gap:8px;margin-top:10px}#sfP .sff button{border:1px solid #cfd5dd;background:#fff;border-radius:6px;padding:5px 12px;cursor:pointer}#sfP .sff .pri{background:#1f5fbf;border-color:#1f5fbf;color:#fff}
</style>`);
C.startfragen={bestaetigen,egAusUG,oeffnen,schliessen,anwenden,eigene,offeneEigene,get offen(){return OPEN},get antworten(){return A}};
