// mod:menue7 – Menü und Register aufräumen (Entscheide Christian 21.12.2026, verbindlich):
// 1. Datei-Menü nur: Neu, Öffnen, Speichern unter, Zuletzt geöffnet (mod/oberflaeche.js). Bürostandards, Bauteiltypen,
//    Stifte und Muster, Einstellungen (Benutzer, Masseinheit) als Knöpfe im Register «Grundlagen» › Büro (hier).
// 2. Listen links in der Planliste (Gruppe «Listen»): anklicken öffnet, ziehen aufs Planblatt legt die Tabelle (S.ltabs).
//    Türliste/Fensterliste/Planliste nicht mehr im Register Import/Export; Tür-/Fensterliste nummerieren beim Öffnen wie bisher.
// 3. Kein Knopf «Wählen» (mod/oberflaeche.js): Esc oder erneuter Klick auf das aktive Werkzeug.
// 4. Ein Knopf «Geometer / DTM laden»: erkennt die Datei und ruft den passenden Import (mod/geometer.js, mod/dtm.js mit
//    mod/import2.js für LandXML/DWG, Geometerplan ohne Höhen → Unterlage/Geometerplan mod/unterlage3.js).
const C=window.CAD,H=C.HOOKS,RB=C.RB;
const esc=s=>C.esc(String(s==null?'':s));
const $=s=>document.querySelector(s);

/* ---------- Register: was wegfällt (Funktion bleibt über den neuen Ort) ---------- */
if(RB&&RB.ort){Object.assign(RB.ort,{
 'x:Import/Export/Türliste':0,'x:Import/Export/Fensterliste':0,// → links Listen
 'pb:pal:liste':0,// Planliste → links Listen (Ausgabe/Freigabe über den Knopf in der Liste)
 'x:Gelände/Geometer-Daten':0,'x:Gelände/DTM laden':0})}// → «Geometer / DTM laden»

/* ---------- 1. Register Grundlagen › Büro ---------- */
function stifte(){if(C.stifteDlg)return C.stifteDlg();for(const f of RB.extra){let r;try{r=typeof f==='function'?f():f}catch(e){continue}
  for(const it of [].concat(r||[]))if(it&&it.label==='Stifte und Muster'&&it.tab!=='Grundlagen'){it.run();return}}C.say('Stifte und Muster sind hier nicht verfügbar.')}
if(RB){if(RB.groups&&RB.groups.Grundlagen&&!RB.groups.Grundlagen.includes('Büro'))RB.groups.Grundlagen.push('Büro');
 RB.extra.push(()=>{const z=C.rolle==='zeichner'?' (Rolle Zeichner: nur lesen)':'';return[
  {tab:'Grundlagen',group:'Büro',icon:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',label:'Bürostandards',title:'Bürostandards: Fensterlage, Bodenaufbau, Beschriftung'+z,run:()=>{if(C.kiSk)C.kiSk.open();else C.say('Bürostandards sind hier nicht verfügbar.')}},
  {tab:'Grundlagen',group:'Büro',icon:'<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/><path d="M4 20h16" stroke-dasharray="2 2"/>',label:'Stifte und Muster',title:'Linienstärken je Massstab, Linienstile, Füllmuster'+z,run:stifte},
  {tab:'Grundlagen',group:'Büro',icon:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',label:'Einstellungen',title:'Angemeldeter Benutzer, Kürzel, Masseinheit',run:()=>{if(C.einstellungen)C.einstellungen();else C.say('Einstellungen sind hier nicht verfügbar.')}}]})}

/* ---------- 2. Listen in der Planliste links ---------- */
const VOR=['tuer','fenster','raum','az','gf','mat'];// mod:listen8 ohne Doppel: Fensterliste nach Typ in der Fensterliste, keine Planliste, eine Materialliste
const KURZ={az:'AZ-Liste',gf:'GF-Liste'};
function listen(){const L=C.listen&&C.listen.LISTS;if(!L)return[];const H8=(C.listen8&&C.listen8.VERSTECKT)||new Set();const ks=[...VOR.filter(k=>L[k]),...Object.keys(L).filter(k=>!VOR.includes(k)&&!H8.has(k))];
 const out=ks.map(k=>({k,n:KURZ[k]||L[k].name,t:L[k].name}));const e=C.M&&C.M.listen&&C.M.listen.eigene||[];for(const x of e)out.push({k:x.id,n:x.name,t:'Eigene Liste: '+x.name});return out}
const listeOffen=()=>!!$('#lsP');
H.pb.unshift(({g})=>{const L=listen();// gleich nach «Pläne»
if(!L.length)return'';const cur=listeOffen()&&C.listen.cur;
 return g('lst','Listen',L.map(x=>`<li data-pb="lst:${esc(x.k)}" draggable="true" class="${cur===x.k?'on':''}" title="${esc(x.t)} – anklicken öffnet, aufs Planblatt ziehen legt die Tabelle">${esc(x.n)}</li>`).join(''))});
if(RB&&RB.keep)RB.keep.add('lst');
function nummern(k){if((k==='tuer'||k==='fenster')&&C.numberAll){C.numberAll(k);return true}return false}// wie bisher Import/Export › Tür-/Fensterliste
function oeffnen(k){if(!C.listen)return C.say('Listen sind hier nicht verfügbar.');if(nummern(k))C.commit();C.listen.oeffnen(k);if(C.pbUI)C.pbUI()}
H.pbClick.push((k,v)=>{if(k!=='lst')return false;oeffnen(v);return true});
// Ziehen aufs Planblatt: Tabelle an der Stelle, wo sie fallen gelassen wurde (linke obere Ecke, mm)
document.addEventListener('drop',e=>{if(C.viewMode!=='layout'||!e.dataTransfer)return;const v=e.dataTransfer.getData('text/plain')||'';if(!/^lst:/.test(v))return;
 e.preventDefault();e.stopPropagation();const k=v.slice(4),d=listen().find(x=>x.k===k);if(!d)return;
 let S=C.shCur&&C.shCur();if(!S){S=C.newSheet('A3');S.name=d.t}const p=C.lmm?C.lmm(e):[30,22];nummern(k);
 S.ltabs=S.ltabs||[];S.ltabs.push({l:k,x:Math.round(p[0]),y:Math.round(p[1])});C.M.curSheet=S.id;C.commit();C.renderPlan();if(C.renderProps)C.renderProps();
 C.say(d.t+' auf Plan '+S.nr+' gelegt. Ziehen verschiebt die Tabelle, rechts beim Blatt entfernen.')},true);
// Planliste: Ausgabe/Freigabe (PDF, Druck, ZIP) aus der Liste heraus – früher eigener Knopf «Planliste» unter Import/Export
function paKnopf(){const p=$('#lsP');if(!p)return;const s=p.querySelector('[data-lssel]'),row=p.querySelectorAll('.lsb .lsf')[1];if(!s||!row)return;
 const da=row.querySelector('[data-m7="pa"]');if(s.value!=='plan'||!C.planausgabe){if(da)da.remove();return}
 if(!da)row.insertAdjacentHTML('afterbegin','<button class="ib" data-m7="pa" title="Blätter freigeben, als PDF, Druck oder ZIP ausgeben">Ausgabe, Freigabe …</button>')}
{let mo=null;new MutationObserver(()=>{const p=$('#lsP');if(p&&!p.dataset.m7){p.dataset.m7='1';mo=new MutationObserver(paKnopf);mo.observe(p.querySelector('.lsb'),{childList:true});paKnopf();if(C.pbUI)C.pbUI()}
  if(!p&&mo){mo.disconnect();mo=null;if(C.pbUI)C.pbUI()}}).observe($('#view'),{childList:true})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-m7="pa"]');if(b&&C.planausgabe)C.planausgabe.openList('liste')});

/* ---------- 4. Ein Knopf «Geometer / DTM laden» ---------- */
const ACC='.dxf,.dwg,.xml,.landxml,.csv,.txt,.pts,.xyz,.asc,.tif,.tiff,.itf,.xtf';
const ext=f=>(String(f.name||'').toLowerCase().match(/\.([a-z0-9]+)$/)||[])[1]||'';
// dtm: Geländemodell-Raster (ausdünnen, ±0.00) · geo: Höhenpunkte/-kurven/LandXML vom Geometer · dxf: Inhalt prüfen · itf: Interlis
function art(f){const x=ext(f);if(/^(xyz|asc|tif|tiff|geotiff)$/.test(x))return'dtm';/* LandXML: Geometer-Import (Dreiecke über mod/import2, Wahl heute/ursprünglich) */if(/^(itf|xtf|ili)$/.test(x))return'itf';if(x==='dxf')return'dxf';return'geo'}
const geox=()=>$('#geox');
function texte(){const b=geox();if(!b)return;const h=b.querySelector('h3');if(h&&!/Geometer-Daten → Terrain/.test(h.textContent))return;
 if(h)h.textContent='Geometer / DTM laden';const s=b.querySelector('h3+.sub');if(s)s.textContent='Eine Datei, BAUZENTRO erkennt die Art: Höhenpunkte und Höhenkurven vom Geometer (DXF, DWG, Punktliste CSV/TXT), Geländemodell (swissALTI3D XYZ, ESRI-Grid .asc), LandXML. DXF ohne Höhen: als Geometerplan (Unterlage).';
 const i=b.querySelector('#geofile');if(i)i.accept=ACC}
let MO=null;
function laden(){if(!C.geometer){if(C.dtm)return C.dtm.waehlen();return C.say('Geometer-Import ist hier nicht verfügbar.')}
 C.geometer.start();texte();const b=geox();if(b&&!MO){MO=new MutationObserver(texte);MO.observe(b,{childList:true})}}
function hinweis(t){if(C.geometer){C.geometer.start();texte()}const b=geox();const z=b&&b.querySelector('.zone');if(z)z.insertAdjacentHTML('afterend',`<p class="warn" data-m7warn="1">${esc(t)}</p>`);C.say(esc(t))}
async function route(f){const a=art(f),b=geox();
 if(a==='itf')return hinweis('Interlis (ITF/XTF) liest BAUZENTRO CAD noch nicht. Bitte beim Geometer die Höhen als DXF, LandXML oder Punktliste (CSV) bestellen – oder den Plan als DXF/DWG.');
 if(a==='dtm'){if(b)b.style.display='none';if(/^(tif|tiff|geotiff)$/.test(ext(f)))return hinweis('GeoTIFF wird hier nicht gelesen. Bitte als XYZ exportieren (swisstopo bietet swissALTI3D auch als XYZ an; QGIS: Raster › Konvertieren › «Raster nach XYZ») oder als ESRI-Grid (.asc).');
  return C.dtm?C.dtm.oeffnen(f):hinweis('DTM-Import ist hier nicht verfügbar.')}
 if(a==='dxf'){// Geometerplan (AV-Layer Liegenschaften/Gebäude, z. B. GEOBAU 01611/01211) → Basis-Unterlage (Koten im Plan übernimmt mod/parzelle.js);
  // reine Höhendatei (Punkte, Höhenkurven ohne AV-Layer) → Geometer-Höhen. Ohne Höhenpunkte und ohne AV: ebenfalls Unterlage.
  let av=false,R=null;try{const t=await f.text(),L=new Set();const re=/(?:^|\n)\s*8\r?\n([^\r\n]*)/g;let m;while((m=re.exec(t))&&L.size<400)L.add(m[1].trim());
   av=!!(C.ul3&&C.ul3.avKat)&&[...L].some(n=>/^(parz|geb)$/.test(C.ul3.avKat(n)))}catch(e){av=false}
  if(!av){try{R=await C.geometer.lesen(f)}catch(e){R=null}if(R&&R.X&&R.X.length>=3)return C.geometer.oeffnen(f)}
  const U=window.UNTERLAGE;if(U&&U.laden){if(b)b.style.display='none';if(C.tool!=='unterlage')C.setTool('unterlage');
   C.say('«'+esc(f.name)+'» '+(av?'ist ein Geometerplan (Liegenschaften, Gebäude): als Basis geladen, Höhenkoten daraus gehen ins Gelände.':'hat keine Höhenpunkte: als Plan (Unterlage) geladen.'));return U.laden(f)}
  return C.geometer.oeffnen(f)}
 return C.geometer.oeffnen(f)}
// Datei im Dialog gewählt oder hineingezogen: vor mod/geometer.js abfangen, wenn ein anderer Import zuständig ist
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='geofile')return;const f=t.files&&t.files[0];if(!f||art(f)==='geo')return;e.stopImmediatePropagation();e.stopPropagation();t.value='';route(f)},true);
document.addEventListener('drop',e=>{const bx=e.target&&e.target.closest&&e.target.closest('#geox');if(!bx)return;const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(!f||art(f)==='geo')return;e.preventDefault();e.stopPropagation();route(f)},true);
if(RB)RB.extra.push(()=>({tab:'Import',group:'Gelände',icon:'<path d="M3 18l5-7 4 4 3-5 6 8z"/><circle cx="17" cy="6" r="2"/>',label:'Geometer / DTM laden',
 title:'Geometer-Daten oder Geländemodell laden: DXF, DWG, Punktliste CSV/TXT, swissALTI3D XYZ, ESRI-Grid .asc, LandXML – die Art wird erkannt',run:laden}));
H.commands.push(s=>{if(/^(geometer ?\/ ?dtm|gelände laden|geometer und dtm)$/.test(s)){setTimeout(laden,0);return'Geometer / DTM: Datei ziehen oder wählen …'}});

C.menue7={laden,route,art,listen,oeffnen};
