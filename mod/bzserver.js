// mod:bzserver – das CAD im BAUZENTRO (Christian 20.12.2026: «wenn wir es auf einen Server laden müssen, dann laden wir es
// auf den Server wie Bauzentro und verbinden es»). Läuft das CAD unter https://<bauzentro>/cad/, setzt BAUZENTRO
// window.BZ_SERVER {projekt, benutzer:{kuerzel,name}, bueroName, ki} und die Brücke CAD.bauzentro
// {erkennen, bild, mangel, projekt}. Dann:
// 1. KI-Bild (Visualisierung): aktuelle 3D-Ansicht als PNG + Satz → Bildmaschine des Büros (Einstellungen › KI › Bilder),
//    Fenster mit Vorher/Nachher-Schieber, Speichern als PNG, «Nochmals» mit geändertem Satz. Vorlagen Aussenansicht,
//    Innenraum, Draufsicht möbliert (Verkaufsplan), Weissmodell. Ohne BAUZENTRO: Hinweis.
// 2. Plan-Erkennung: «Wände erkennen» lässt unsichere Stellen von der KI des Büros prüfen (statt claude.ai) – Bild und
//    Pixel-Erkennung gehen an /api/plan-erkennung, das Ergebnis (Schema docs/PLAN-ERKENNUNG.md im BAUZENTRO) wird
//    Vorschau wie die Pixel-Erkennung, «Übernehmen» legt Bestand an. Aufruf aus mod/unterlage.js (mitKI, // mod:bzserver).
// 3. Projektdaten aus BAUZENTRO (Plankopf, Adresse → Georeferenz startet von selbst), Initialen/Name aus der Anmeldung.
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const bz=()=>C.bauzentro||window.BZ_BRUECKE||null;
const aktiv=()=>!!(window.BZ_SERVER||bz());
const setView=v=>(C.setView||window.__cad.setView)(v);

/* ================= Projektdaten und Benutzer ================= */
let PROJ=null,ZP=0,WP=0;
// Kommt BAUZENTRO gerade nicht, holt es die Projektdaten (Parzelle, Adresse, Zonenwerte) später von selbst nach (24.12.2026)
async function projektHolen(){const b=bz();if(!b||!b.projekt)return null;clearTimeout(ZP);ZP=0;
 try{PROJ=await b.projekt();WP=0}catch(e){const st=e&&e.status,nein=st===400||st===403||st===404;if(!WP)C.say('Projektdaten aus BAUZENTRO nicht geladen: '+(e&&e.message||e)+(nein?'':' – wird von selbst nochmals versucht.'));
  if(!nein){WP=Math.min(120e3,(WP||2500)*2);ZP=setTimeout(projektHolen,WP)}return null}
 if(!PROJ)return null;
 // erst wenn die Zeichnung offen ist: vorher eingetragen, ersetzt der geladene Stand Parzelle und Adresse wieder (24.12.2026)
 while(C.bzSpeicher&&window.BZ_SERVER&&window.BZ_SERVER.projekt&&!C.bzSpeicher.S.bereit){if(C.bzSpeicher.S.defekt)return PROJ;await new Promise(q=>setTimeout(q,200))}
 const o={projekt:PROJ.name||'',projnr:PROJ.nummer||'',bauherr:PROJ.bauherr||'',bauherradr:Array.isArray(PROJ.bauherrAnschrift)?PROJ.bauherrAnschrift.filter(Boolean).join(' | '):(PROJ.bauherrAnschrift||''),adresse:PROJ.adresse||'',
  gemeinde:[PROJ.plz,PROJ.ort].filter(Boolean).join(' ')||PROJ.gemeinde||'',parzelle:PROJ.parzelle||'',quelle:'BAUZENTRO'};
 // Lüftung aus dem Entscheid «technik.lueftung» (BAUZENTRO), nur wenn im Projekt noch offen; von Hand gewählt bleibt (Christian 25.12.2026)
 {const lu=String(PROJ.lueftung||'');const M=C.M;if(lu&&!(M.grund&&M.grund.kwl)){M.grund=Object.assign({},M.grund||{},{kwl:/komfort|kontrolliert/i.test(lu)?'ja':'nein',kwlQ:'BAUZENTRO'})}}
 {const q=C.pkGet();if(PROJ.egrid&&!q.egrid)q.egrid=String(PROJ.egrid).trim();if(PROJ.bfs&&!q.bfs)q.bfs=String(PROJ.bfs)}// vor der Parzellensuche (mod:parzelle prüft Nummer ↔ EGRID)
 const p=C.pkGet(),anders=['projekt','projnr','bauherr','bauherradr','adresse','gemeinde','parzelle'].some(k=>o[k]&&String(p[k]||'')!==o[k]);
 if(anders&&C.projektDaten){try{C.projektDaten(o)}catch(e){console.warn('bzserver: Zeichnen',e)}C.say(`Projekt ${esc(o.projnr)} «${esc(o.projekt)}» aus BAUZENTRO übernommen${o.adresse?' – die Adresse wird bei geo.admin.ch gesucht.':'.'}`)}
 if(PROJ.egrid&&!p.egrid)p.egrid=PROJ.egrid;
 /* Vorkalkulation (Christian 21.12.2026: Minergie-P «ist in der Vorkalkulation in BAUZENTRO drin»): Bonus nur dort pflegen, CAD übernimmt */
 if(PROJ.zonen&&C.bzZonen)try{C.bzZonen(PROJ.zonen,PROJ.bfs)}catch(e){console.warn('Zonenwerte BAUZENTRO',e)}// Einstellungen › Akquise = Quelle (22.12.2026)
 if(C.bnor)C.bnor.setzen(PROJ.regeln,PROJ.bfs);// mod:bnoregeln Gemeinderegeln (Abgrabung, Kniestock, Hang …), gleiche Quelle
 {const v=PROJ.vorkalkulation;if(v&&C.NW&&C.NW.S){const s=C.NW.S(),ja=v.minergieP==='ja'||v.minergieP===true;if(!!s.boni.minergie!==ja||s.boniQ!=='aus der BAUZENTRO-Vorkalkulation'){s.boni.minergie=ja;s.boniQ='aus der BAUZENTRO-Vorkalkulation';if(C.commit)C.commit()}
  if(ja&&+v.minergiePProzent>0)s.miProz=+v.minergiePProzent;if(+v.grundstueckflaeche>0)s.vkFl=+v.grundstueckflaeche;if(+v.az>0)s.vkAz=+v.az}}
 if(PROJ.bfs&&!p.bfs)p.bfs=String(PROJ.bfs);// mod:parzelle BFS-Nr. für die Parzellensuche
 return PROJ}
function benutzer(){const s=window.BZ_SERVER;if(!s||!s.benutzer||!s.benutzer.name)return;
 const b=C.benutzer||{};if(b.name!==s.benutzer.name||(s.benutzer.kuerzel&&b.kuerzel!==s.benutzer.kuerzel))C.benutzer={name:s.benutzer.name,kuerzel:s.benutzer.kuerzel||''}}

/* ================= KI-Bild ================= */
const ARTEN=[['aussen','Aussenansicht'],['innen','Innenraum'],['draufsicht','Draufsicht möbliert (Verkaufsplan)'],['weiss','Weissmodell']];
// Innenraum: nichts dazu erfinden (Christian 22.12.2026)
const INNEN='INTERIOR, STRICT: the room is exactly as drawn. Keep every wall, ceiling, window, door, stair and every piece of furniture at its position, size and number. Do not add furniture, lamps, plants, pictures, curtains, rugs or decoration. An empty room stays empty. Only make materials, light and surfaces look real.'
 // «Nachbarhäuser wurden erfunden» (Christian 25.12.2026): auch der Blick aus dem Fenster kommt aus dem Modell
 +' VIEW THROUGH THE WINDOWS, STRICT: show outside only what the input shows there: the same balcony, railing, terrain and the same buildings with the same outlines, as plain volumes without windows. Where the input shows only sky or bright light, show only sky or bright light. Never invent neighbouring houses, streets, trees or a landscape.';
const KI={art:'aussen',vorher:null,nachher:null,blob:null,laeuft:false,satz:''};
// was der Architekt selbst dazuschreibt, und nur das (Christian 23.12.2026: Vase auf dem Tisch, Lichtstimmung)
const auftrag=()=>KI.art!=='innen'?KI.satz:INNEN+(KI.satz?` EXCEPTION, the architect asks for this in addition (may be in German): «${KI.satz}». Add exactly this in realistic scale and nothing else, without changing or covering windows and doors.`:'');
const kam=()=>C.kamera&&C.kamera.an;
// Kameraansicht = Innenraum, sonst Aussenansicht; von Hand gewählt (KI.wahl) bleibt, solange die Ansicht gleich bleibt
function artNach(inn){if(KI.wahl===inn)return;KI.wahl=null;if(inn){if(KI.art==='aussen')KI.art='innen'}else if(KI.art==='innen')KI.art='aussen'}
function satz(){const i=$('#st_vp');return i?i.value.trim():kam()?kam().zus||'':KI.satz}
// quelle: liefert {blob, vorgabe, karte, vorher?, zurueck?}; ohne Angabe die 3D-Ansicht (mod/viz8.js), sonst das eigene Foto (mod/fotoab.js)
async function kiBild(neuSatz,quelle,nochmals){if(KI.laeuft)return;const b=bz();
 const nein=t=>{C.say(t);if(quelle||nochmals){dlg();stat(t,true)}};
 if(!b||!b.bild)return nein('Stimmungsbilder gibt es im BAUZENTRO unter CAD (Projekt › Pläne › «CAD (Test)»). «Exakt (Modell)» geht überall.');
 if(window.BZ_SERVER&&window.BZ_SERVER.ki===false)return nein('Das Modul «Sprachmodell» ist in BAUZENTRO ausgeschaltet – damit auch das Stimmungsbild.');
 if(!quelle&&!nochmals&&C.viewMode!=='d3'&&C.viewMode!=='beide')setView('d3');
 if(!nochmals)artNach(!quelle&&!!kam());
 KI.laeuft=true;KI.pr=null;if(neuSatz!=null){KI.satz=neuSatz.trim();if(!quelle&&kam()&&(kam().zus||'')!==KI.satz){kam().zus=KI.satz;C.kamera.merken(true);C.render.panel(C.render.pnl)}}else KI.satz=satz();dlg();stat('Stimmungsbild wird erstellt … (meist 20–60 Sekunden)');
 try{if(!nochmals||!KI.A){await new Promise(q=>setTimeout(q,30));KI.quelle=quelle||null;const A=KI.A=quelle?await quelle():await C.vis.aufnahme();if(KI.vorher)URL.revokeObjectURL(KI.vorher);KI.vorher=URL.createObjectURL(A.vorher||A.blob);KI.korr=''}
  dlg();const A=KI.A,r=await b.bild(A.blob,{prompt:auftrag()+(KI.korr?' '+KI.korr:''),art:KI.art,vorgabe:A.vorgabe,ansicht:A.foto?'foto':'modell'});
  const e=await C.vis.pruefen(r.blob,A.karte);let blob=r.blob,zus='';
  if(A.zurueck){const z=e.anders?null:await A.zurueck(r.blob);if(!z)throw new Error('Die KI hat den Bildausschnitt verändert, das Haus würde nicht mehr am richtigen Ort stehen. Nochmals versuchen oder «Exakt (Modell)» verwenden.');blob=z;zus=' Die Umgebung ist dein Originalfoto.'}
  KI.blob=blob;KI.pr=e;if(KI.nachher)URL.revokeObjectURL(KI.nachher);KI.nachher=URL.createObjectURL(blob);
  KI.info=`${r.anbieter==='GEMINI'?'Google Gemini':'OpenAI'}${r.modell?' · '+r.modell:''}${r.kosten!=null?' · ca. CHF '+Number(r.kosten).toFixed(2):''}`;
  KI.korr=korrektur(e);KI.laeuft=false;dlg();
  if(e.anders)stat('Fertig, aber die KI hat den Bildausschnitt verändert. Ein Vergleich mit dem Modell ist nicht möglich: bitte selbst genau anschauen.',true);
  else if(e.text)stat(`Weicht vom Modell ab: ${e.text} (rot markiert). ${KI.art==='innen'&&KI.satz?'Ist es deine Ergänzung, stimmt es. Sonst nicht verwenden':'So nicht verwenden'}, «Nochmals» schickt die Korrektur mit.${zus}`,true);
  else stat('Fertig. Beim Vergleich mit dem Modell keine Abweichung an Fenstern, Türen und Umriss gefunden. Trotzdem kurz selbst anschauen.'+zus);
  C.say('Stimmungsbild erstellt ('+KI.info+').')}
 catch(e){KI.laeuft=false;const t=String(e&&e.message||e);dlg();stat(t,true);C.say('Stimmungsbild: '+t)}}
// was beim letzten Mal falsch war, geht beim «Nochmals» mit
function korrektur(e){if(!e||e.anders||!e.text)return'';const T=[],lage=b=>`${Math.round((b.x+b.w/2)/e.W*100)}%/${Math.round((b.y+b.h/2)/e.H*100)}%`;
 if(e.neu.length&&!(KI.art==='innen'&&KI.satz))T.push('CORRECTION: the previous result invented openings in the main building at (x/y of image) '+e.neu.slice(0,6).map(lage).join(', ')+'. There is only plain wall there.');
 if(e.weg.length)T.push('CORRECTION: the previous result removed windows or doors at '+e.weg.slice(0,6).map(lage).join(', ')+'. Keep them.');
 if(e.nachbar.length)T.push('CORRECTION: the neighbouring houses must stay blank, without any windows.');return T.join(' ')}
function stat(t,err){const s=$('#bzKiSt');if(s){s.textContent=t;s.style.color=err?'#b00020':'#444'}}
function dlg(){let d=$('#bzKiDlg');
 if(!d){d=document.createElement('div');d.id='bzKiDlg';d.style.cssText='position:fixed;inset:0;background:rgba(20,20,20,.55);z-index:9000;display:flex;align-items:center;justify-content:center';
  d.innerHTML=`<div style="background:#fff;border-radius:8px;max-width:min(1100px,96vw);width:96vw;max-height:94vh;display:flex;flex-direction:column;box-shadow:0 8px 30px rgba(0,0,0,.35);font:13px/1.4 inherit">
   <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #ddd"><b style="flex:1">Stimmungsbild (KI)</b><button class="ib" data-bzk="zu" title="Schliessen (Esc)">Schliessen</button></div>
   <div id="bzKiBox" style="position:relative;flex:none;min-height:200px;background:#eee;overflow:hidden;user-select:none"></div>
   <div style="padding:8px 12px;display:flex;flex-direction:column;gap:6px;border-top:1px solid #ddd">
    <input type="range" id="bzKiSl" min="0" max="100" value="50" aria-label="Vorher/Nachher">
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select id="bzKiArt">${ARTEN.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>
     <input type="text" id="bzKiSatz" placeholder="Was anders sein soll, z. B. Holzfassade, Abendlicht, Herbst" style="flex:1;min-width:200px">
     <button class="ib" data-bzk="nochmals">Nochmals</button><button class="ib" data-bzk="neu" title="Ansicht neu aufnehmen (nach dem Drehen im 3D)">Neue Ansicht</button><button class="ib" data-bzk="png">Speichern (PNG)</button></div>
    <div id="bzKiSt" style="color:#444"></div></div></div>`;
  document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d){zu();return}const k=e.target.closest('[data-bzk]');if(!k)return;const a=k.dataset.bzk;
   if(a==='zu')zu();else if(a==='nochmals')kiBild($('#bzKiSatz').value,null,true);else if(a==='neu'){const q=KI.quelle;zu();kiBild($('#bzKiSatz').value,q)}else if(a==='png')speichern()});
  d.addEventListener('input',e=>{if(e.target.id==='bzKiSl')schieber()});
  d.addEventListener('change',e=>{if(e.target.id==='bzKiArt')KI.art=e.target.value});
  d.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bzKiSatz'){e.preventDefault();kiBild(e.target.value,null,true)}if(e.key==='Escape')zu()})}
 d.style.display='flex';$('#bzKiArt').value=KI.art;const st=$('#bzKiSatz');if(document.activeElement!==st)st.value=KI.satz||'';
 for(const k of d.querySelectorAll('[data-bzk="nochmals"],[data-bzk="neu"],#bzKiArt'))k.disabled=KI.laeuft;d.querySelector('[data-bzk="png"]').disabled=KI.laeuft||!KI.blob;
 const box=$('#bzKiBox'),img=(u,id,extra='')=>u?`<img id="${id}" src="${u}" alt="" draggable="false" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;${extra}">`:'';
 box.innerHTML=img(KI.vorher,'bzKiV')+img(KI.nachher,'bzKiN','clip-path:inset(0 0 0 50%)')+(KI.nachher?'<div id="bzKiStrich" style="position:absolute;top:0;bottom:0;left:50%;width:2px;background:#fff;box-shadow:0 0 3px #000;pointer-events:none"></div>':'')+
  marken()+(KI.laeuft?'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.55);font-weight:600">Stimmungsbild wird erstellt …</div>':'');
 box.style.height=Math.round(Math.min(window.innerHeight*.66,900))+'px';
 const sl=$('#bzKiSl');sl.disabled=!KI.nachher;schieber()}
// Abweichungen rot umrandet (Lage im Bild → Lage im Fenster wie object-fit:contain)
function marken(){const e=KI.pr;if(!e||e.anders||!e.text||KI.laeuft)return'';const B=(L,t)=>L.map(b=>`<rect x="${b.x-4}" y="${b.y-4}" width="${b.w+8}" height="${b.h+8}"><title>${t}</title></rect>`).join('');
 return`<svg id="bzKiMk" viewBox="0 0 ${e.W} ${e.H}" preserveAspectRatio="xMidYMid meet" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" fill="none" stroke="#e00020" stroke-width="${Math.max(2,e.W/400)}">${B(e.neu,'gibt es im Modell nicht')}${B(e.nachbar,'erfunden')}<g stroke-dasharray="10 6">${B(e.weg,'fehlt')}</g></svg>`}
function schieber(){const v=+($('#bzKiSl')||{value:50}).value,n=$('#bzKiN'),s=$('#bzKiStrich');if(n)n.style.clipPath=`inset(0 0 0 ${v}%)`;if(s)s.style.left=v+'%'}
function zu(){const d=$('#bzKiDlg');if(d)d.style.display='none'}
async function speichern(){if(!KI.blob)return;const nm=(C.pkGet().projnr||'projekt')+'_ki-bild_'+KI.art+'.png';
 if(await C.dl(nm,KI.blob,'image/png'))C.say('Stimmungsbild gespeichert: '+esc(nm));else C.say('Stimmungsbild konnte nicht gespeichert werden.')}

// Zeile im Feld Visualisierung/Foto (mod/render.js, Haken rdpExtra) – statt «kommt mit dem BAUZENTRO-Server»
H.rdpExtra=H.rdpExtra||[];
H.rdpExtra.push(k=>{if(k!=='ki')return'';
 if(!aktiv())return`<div class="r" data-bzki="aus" style="color:#8a6100">Stimmungsbilder gibt es im BAUZENTRO unter CAD.</div>`;
 if(!KI.laeuft)artNach(!!kam());
 return`<div class="r" style="gap:4px;flex-wrap:wrap" data-bzki="zeile"><select id="bz_kiart" title="Vorlage">${ARTEN.map(([v,n])=>`<option value="${v}"${KI.art===v?' selected':''}>${n}</option>`).join('')}</select>
  <button class="ib" data-bzki="go" title="Aktuelle 3D-Ansicht als Vorlage, Text aus «Wie soll es aussehen?»">Stimmungsbild erstellen</button></div>`});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bzki="go"]');if(!b)return;const s=$('#bz_kiart');if(s)KI.art=s.value;kiBild()});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='bz_kiart'){KI.art=e.target.value;KI.wahl=!!(C.kamera&&C.kamera.an)/* von Hand gewählt: gilt, solange die Ansicht gleich bleibt */}});

/* ================= Plan-Erkennung über BAUZENTRO ================= */
// x: Kontext aus mod/unterlage.js {raster, F2M, getDet, setDet, typeFor, erkennen, busy, cnt}
let ERK=false;// läuft schon ein Auftrag (Laden + Knopf kurz nacheinander), nicht doppelt senden
async function erkennenUL(u,x,auto){const b=bz();if(!b||!b.erkennen)return false;
 if(!globalThis.BZERK)return false;
 if(ERK){C.say('Die KI von BAUZENTRO liest den Plan schon – das Ergebnis kommt hier an.');return true}
 ERK=true;try{return await erkennenBZ(u,x,auto,b)}finally{ERK=false}}
async function erkennenBZ(u,x,auto,b){
 if(!x.getDet()){const r=await x.erkennen(u);if(r)C.say(r)}
 const d0=x.getDet();if(!d0||d0.uid!==u.id)return true;
 let ras;try{ras=await x.raster(u)}catch(e){C.say('Der Plan liess sich nicht lesen: '+esc(e&&e.message||e));return true}
 const mp=u.s/ras.r;// Meter je Rasterpunkt (aus dem gesetzten Massstab)
 const R=BZERK.ausBild(null,ras.w,ras.h,{rgba:ras.px,ch:4,mpp:mp,dpi:ras.dpi});
 const c=document.createElement('canvas');c.width=ras.w;c.height=ras.h;c.getContext('2d').putImageData(new ImageData(ras.px instanceof Uint8ClampedArray?ras.px:new Uint8ClampedArray(ras.px),ras.w,ras.h),0,0);
 const png=await new Promise(q=>c.toBlob(q,'image/png'));if(!png){C.say('Der Plan liess sich nicht als Bild senden.');return true}
 const vorschlag={walls:R.walls||[],open:R.open||[],stairs:R.stairs||[],mpp:R.mpp||mp};
 const pn=C.pkGet().projnr,name=(pn&&pn!=='000'?pn+' ':'')+(u.name||'Plan')+(C.M.levels.find(l=>l.id===u.lv)?' '+C.M.levels.find(l=>l.id===u.lv).name:'');
 x.busy(auto?'Einige Stellen sind unsicher – die KI von BAUZENTRO liest den Plan …':'Die KI von BAUZENTRO liest den Plan …');
 let E;try{E=await b.erkennen(png,{mpp:mp,dpi:ras.dpi?Math.round(ras.dpi):undefined,massstab:u.msst||undefined,vorschlag,name:name.slice(0,120),
   fortschritt:f=>x.busy('KI liest den Plan'+(f.schritt?' – '+f.schritt:f.status==='WARTET'?' – wartet':'')+' …')})}
 catch(e){x.busy();C.say('BAUZENTRO: '+esc(e&&e.message||e)+' Die Erkennung ohne KI bleibt.');return true}
 x.busy();
 const det=ausErgebnis(E,u,ras,mp,x,d0);if(!det){C.say('BAUZENTRO hat keine Wände zurückgegeben – die Erkennung ohne KI bleibt.');return true}
 x.setDet(det);const n=x.cnt(),un=(E.unsicherheiten||[]).length,vw=(E.verworfen||[]).length;
 C.say(`KI (BAUZENTRO): ${n.w} Wände (${n.aw} Aussen-, ${n.iw} Innenwände), ${n.t} Türen, ${n.f} Fenster${det.texts.length?', '+det.texts.length+' Räume':''}`+
  `${E.massstab&&E.massstab.wert?', Massstab 1:'+E.massstab.wert:''}${E.statistik&&E.statistik.kosten!=null?', ca. CHF '+Number(E.statistik.kosten).toFixed(2):''}. `+
  (un?un+' Stellen unsicher (rot gestrichelt). ':'')+(vw?vw+' Funde verworfen. ':'')+'Prüfen, dann «Übernehmen».','BAUZENTRO');
 return true}
// Ergebnis (Meter, Ursprung unten links, y oben) → Rasterpunkte → Modell, wie die Pixel-Erkennung (det)
function ausErgebnis(E,u,ras,mp,x,d0){if(!E||!Array.isArray(E.waende)||!E.waende.length)return null;
 const K=E.koordinaten||{},ms=+K.mpp||mp,Hh=+K.bildHoehe||ras.h;
 const px=p=>[p[0]/ms,Hh-p[1]/ms],toM=p=>{const q=px(p);return x.F2M(u,[ras.b[0]+q[0]/ras.r,-(ras.b[1]+q[1]/ras.r)])};
 const k=mp/ms;// Meter des Ergebnisses → Meter im Modell (gleiche Bildpunkte)
 const r3=v=>Math.round(v*1000)/1000,r2=v=>Math.round(v*100)/100,nrm=a=>{const l=Math.hypot(a[0],a[1])||1;return[a[0]/l,a[1]/l]};
 const walls=E.waende.map(w=>{const t=r3((+w.staerke||.15)*k),ext=w.art==='aussen',s=+w.sicherheit;
  return{a:toM(w.a).map(r3),b:toM(w.b).map(r3),t,ext,mat:'',src:'bild',conf:s,lays:[],type:x.typeFor(t,ext,'','bild'),
   pruef:s<.6?(w.quelle==='ki'?'Wand nur von der KI gesehen – Lage prüfen':'Wand unsicher erkannt'):''}});
 const FEN=new Set(['fenster','fenstertuer','fensterfront']);
 const open=[];for(const o of E.oeffnungen||[]){const W=walls[o.wand];if(!W)continue;const L=Math.hypot(W.b[0]-W.a[0],W.b[1]-W.a[1]);
  const q={wi:o.wand,t:r2((+o.lage||0)*k),wd:r2((+o.breite||.9)*k),kind:FEN.has(o.art)?'fenster':'tuer',conf:+o.sicherheit};
  if(o.art==='durchgang')q.art='durchbruch';if(o.art==='fensterfront')q.front=1;if(o.art==='doppeltuer')q.dbl=1;
  if(q.kind==='tuer'&&(o.drehpunkt==='a'||o.drehpunkt==='b')&&o.art!=='doppeltuer'&&o.art!=='schiebetuer'&&o.art!=='durchgang'){
   const uw=nrm([W.b[0]-W.a[0],W.b[1]-W.a[1]]),c=[W.a[0]+uw[0]*q.t,W.a[1]+uw[1]*q.t],sg=o.drehpunkt==='a'?-1:1,nl=[-uw[1],uw[0]],ss=o.aufschlag==='rechts'?-1:1;
   q.hp=[c[0]+uw[0]*sg*q.wd/2,c[1]+uw[1]*sg*q.wd/2];q.sp=[c[0]+nl[0]*ss*.5,c[1]+nl[1]*ss*.5]}
  q.pruef=o.sicherheit<.6?(q.kind==='fenster'?'Fenster unsicher erkannt':'Tür unsicher erkannt'):'';
  if(q.t>0&&q.t<L)open.push(q)}
 const texts=(E.raeume||[]).filter(r=>r.name&&Array.isArray(r.punkt)).map(r=>({x:String(r.name).slice(0,30),p:toM(r.punkt)}));
 const info=(E.unsicherheiten||[]).slice(0,30).map(z=>z.text).filter(Boolean);
 return{...d0,walls,open,texts:texts.length?texts:(d0.texts||[]),stamps:texts.length?null:d0.stamps,ki:true,bz:{massstab:E.massstab,verworfen:E.verworfen||[],geschoss:E.geschoss||null},info:[...(d0.info||[]).slice(0,1),...info]}}

/* ================= Start ================= */
/* ================= Ein Stand je BAUZENTRO-Projekt, Projektliste oben =================
   Christian 22.12.2026: «wenn ich von Bauzentrum aus CAD aufmache, möchte ich dann in diesem Projekt arbeiten …
   oben die gleiche Liste …, dass ich auch im CAD kann zwischen Projekten wechseln». Jedes Projekt hat seinen eigenen
   Stand im Browser (bzcad-bz-<id>, fällt nie aus «Zuletzt geöffnet» heraus); ohne Stand beginnt es leer in der
   Situation (Parzelle und Umgebung aus BAUZENTRO), nie mit dem Beispielhaus. «Neu» bleibt fürs freie Zeichnen. */
// Lesen, Schreiben und Abgleichen: mod/bzspeicher.js. Hier nur: welches Projekt, welche Ansicht.
function projektModell(){const S=window.BZ_SERVER,P=S&&S.projekt;if(!P||!P.id)return false;
 // gehört das zuletzt offene Modell einem anderen Projekt und hat dieses noch keinen eigenen Stand: dort sichern
 const id=C.M&&C.M.bzId;if(id&&id!==P.id)try{if(!localStorage.getItem('bzcad-bz-m-'+id))localStorage.setItem('bzcad-bz-'+id,C.snap())}catch(e){}
 if(!C.bzSpeicher.start())return false;C.sel=null;if(C.hl)C.hl.clear();try{C.commit()}catch(e){console.warn('bzserver: Zeichnen',e)}/* sonst fehlen Projektliste und Projektdaten */
 if(!(C.M.walls||[]).length)try{setView('sit')}catch(e){}
 try{window.__cad.fitPlan();C.renderPlan()}catch(e){}return true}
function projektListe(){const S=window.BZ_SERVER,L=S&&S.projekte;if(!Array.isArray(L)||!L.length||$('#bzProj'))return;
 const cur=S.projekt&&S.projekt.id,sel=document.createElement('select');sel.id='bzProj';sel.className='ib';sel.title='Projekt aus BAUZENTRO wechseln – jedes Projekt behält seinen eigenen Stand';
 sel.innerHTML=(cur?'':'<option value="">Projekt wählen …</option>')+L.map(p=>`<option value="${esc(p.id)}"${p.id===cur?' selected':''}>${esc(p.nummer+' '+p.name+(p.ort?' · '+p.ort:''))}</option>`).join('');
 sel.onchange=async()=>{const id=sel.value;if(!id||id===cur)return;await C.bzSpeicher.vorWechsel();const u=new URL(location.href);u.searchParams.set('projekt',id);location.href=u.toString()};
 const pj=$('#proj');if(pj){pj.style.display='none';pj.after(sel)}else{const n=$('#pjst');if(n)n.after(sel)}}
H.start.push(()=>{if(!aktiv())return;benutzer();projektModell();projektListe();setTimeout(()=>{projektHolen()},0);window.addEventListener('online',()=>{if(ZP)projektHolen()})});
H.commands.push(s=>{if(/^(ki[- ]?bild|ki bild erstellen|visualisierung ki)$/.test(s)){kiBild();return aktiv()?'Stimmungsbild wird erstellt …':'Stimmungsbilder gibt es im BAUZENTRO unter CAD.'}
 if(/^(projekt aus bauzentro|projektdaten aus bauzentro)$/.test(s)){if(!aktiv())return 'Nur im BAUZENTRO unter CAD.';projektHolen();return 'Hole die Projektdaten aus BAUZENTRO …'}});
C.bzserver={aktiv,kiBild,erkennenUL,ausErgebnis,projektHolen,get KI(){return KI},dlg,zu};
