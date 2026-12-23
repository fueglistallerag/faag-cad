// mod:bibliothek1 – ein Knopf «Bibliothek» (Christian 23.12.2026: «alles unter Symbole hatte den Vorteil, dass ich in der
// Suchleiste einfach den Begriff eingegeben habe und es direkt gefunden habe. Daher alles unter einem … mit einem Klick dort»).
// Der Knopf «Symbol» heisst «Bibliothek» (Name an einer Stelle: C.BIB_NAME). Die Büro-Bibliothek (mod/biblio: importierte
// Herstellerobjekte) hat keinen eigenen Knopf mehr: ihre Objekte stehen in derselben Liste als Gruppe «Herstellerobjekte»,
// das Suchfeld findet sie mit; «Herstellerobjekt laden …» öffnet die Büro-Bibliothek zum Importieren und Verwalten.
// Rückgängig: die Zeile in mod/index.js entfernen – dann gilt wieder «Symbol» + eigener Knopf «Bibliothek».
const C=window.CAD,H=C.HOOKS;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
C.BIB_NAME='Bibliothek';
// 1. Knopf umbenennen (Werkzeugliste aus mod/zeichnen2d.js)
for(const t of C.TOOLS||[])if(t[0]==='symbol')t[1]=C.BIB_NAME;
// 2. Knopf «Büro-Bibliothek (n)» weg; Import der Herstellerdateien bleibt unter Import/Export
// Im Register Import/Export bleibt der Import der Herstellerdateien, er heisst dort «Hersteller» (ein Name, eine Wirkung)
if(C.RB){if(C.RB.lbl)C.RB.lbl['x:Einfügen/Bibliothek']='Hersteller';if(C.RB.ort)C.RB.ort['pb:bib:']=0/* Knopf «Büro-Bibliothek (n)» aus H.pb */}
// 3. Herstellerobjekte in der Liste des Werkzeugs
const LIB=()=>(C.biblio&&C.biblio.LIB)||[];
function gruppe(){const L=LIB();
 const it=o=>`<button class="tpl lsic s3i s3bib" data-zsym="${esc('bib: '+[o.prod,o.hs,o.kat].filter(Boolean).join(' '))}" data-bibo="${esc(o.id)}" title="${esc(o.prod||'')}${o.hs?' – '+esc(o.hs):''}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 7l8-4 8 4v10l-8 4-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/></svg><span>${esc(o.prod||'Objekt')}${o.hs?' <small>'+esc(o.hs)+'</small>':''}</span></button>`;
 return (L.length?`<h4 class="s3g s3bibg" data-s3g="Herstellerobjekte">Herstellerobjekte (Büro-Bibliothek)</h4><div class="s3l">${L.map(it).join('')}</div>`:'<i class="s3bibg" hidden></i>')+
  `<div class="s3bibw" style="margin-top:6px"><button class="tpl lsic s3bibm" data-bibmgr="1" title="Herstellerobjekte importieren (IFC, DWG, DXF, STEP, GLB, ZIP von BIMobject/CADENAS) und verwalten"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 4v12M6 10l6 6 6-6M4 20h16"/></svg><span>Herstellerobjekt laden …</span></button></div>`}
for(let i=0;i<H.toolOpt.length;i++){const f=H.toolOpt[i];H.toolOpt[i]=t=>{let x=f(t);
 if(t==='symbol'&&typeof x==='string'&&x.includes('class="s3box')&&!x.includes('s3bibg'))x=x.replace('<p class="sub s3leer"',gruppe()+'<p class="sub s3leer"');return x}}
// Klick: Objekt einsetzen bzw. Büro-Bibliothek öffnen (vor dem Symbol-Klick in mod/symbole3.js)
document.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('#topt [data-bibmgr]');
 if(m){e.stopPropagation();e.preventDefault();if(C.tool==='symbol')C.setTool('sel');/* Setzen aus der Büro-Bibliothek braucht das Auswahlwerkzeug */C.biblio&&C.biblio.READY.then(()=>C.biblio.panel());return}
 const b=e.target.closest&&e.target.closest('.s3bib[data-bibo]');if(!b||!b.closest('#topt'))return;/* nur in der Liste links, nicht in der Büro-Bibliothek selbst */e.stopPropagation();e.preventDefault();
 const o=LIB().find(q=>q.id===b.dataset.bibo);if(!o)return;if(C.tool==='symbol')C.setTool('sel');
 if(o.typ){C.say('«'+(o.prod||'Material')+'»: Raum wählen, dann rechts unter «Belag aus Bibliothek» als Boden oder Wand wählen.');return}
 C.biblio.starten(o)},true);
// Büro-Bibliothek geändert (Import, Löschen): Liste neu, wenn das Werkzeug offen ist
H.start&&H.start.push(()=>{C.biblio&&C.biblio.READY&&C.biblio.READY.then(()=>{if(C.tool==='symbol'&&C.toolOpt)C.toolOpt()})});
C.bibliothek1={gruppe};
