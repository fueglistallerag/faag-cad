// mod:phasen2 – Phasen richtig (Christian 21.12.2026)
// 1. «Ein Abbruchobjekt heisst nicht, dass alle anderen Wände neu sind.» Wer ein Projekt zuerst zeichnet (Phase Neu, Vorgabe)
//    und dann etwas abbricht oder auf Umbau stellt, hat damit den Bestand gezeichnet: alles bis dahin Gezeichnete wird
//    Bestand (schwarz), nur das Abgebrochene gelb, erst danach Gezeichnetes rot. Einmal je Projekt (M.phUmbau), auch für
//    schon gespeicherte Projekte im falschen Zustand (Abbruch vorhanden, sonst kein Bestand).
// 2. Farben nur im Umbau-Plan eines Projekts mit Bestand (Kern phCol, mod/zeichnen2d.js symCol); Neubau und Neuzustand schwarz,
//    Feld «Status» im Neubau ausgeblendet (Kern phRow).
// 3. Geschossliste: «+ Geschoss darüber» (der bisherige Knopf aus der Statusleiste, jetzt hier) und «+ Geschoss darunter».
const C=window.CAD,H=C.HOOKS,$=s=>document.querySelector(s);
const PK=['walls','open','stairs','symb','bib','ebk'];// Bauteile mit Phase
const els=(M,k)=>{const a=new Set();for(const e of (M.store&&M.store[k])||[])a.add(e);for(const e of M[k]||[])a.add(e);return [...a]};
function umbauStart(){const M=C.M;if(!M||!M.store||M.phUmbau)return false;
 const all=PK.flatMap(k=>els(M,k).map(e=>[k,e])).concat((M.kamine||[]).map(e=>['kamine',e]));
 const abb=all.some(([,e])=>e.ab);if(M.pv!=='umbau'&&!abb)return false;
 M.phUmbau=1;
 if(all.some(([,e])=>e.ph==='b'&&!e.ab))return false;// es gibt schon Bestand: nichts ändern
 // Bestand = alles bereits Gespeicherte (Phase Neu oder ohne Phase) und Stücke davon (Phase ausdrücklich Neu);
 // eben erst Gezeichnetes hat noch keine Phase (wird erst beim Speichern gesetzt) und bleibt Neu.
 const st=new Set();for(const k of PK)for(const e of (M.store[k]||[]))st.add(e);for(const e of M.kamine||[])st.add(e);
 let n=0;for(const [,e] of all){if(e.ab)continue;if(e.ph==='n'||(e.ph===undefined&&st.has(e))){e.ph='b';n++}}
 if(n&&C.say){const vor=(document.querySelector('#ans')||{}).textContent;setTimeout(()=>{const t=n+' bisher gezeichnete Bauteile sind jetzt Bestand (schwarz). Neu Gezeichnetes wird rot, Abbruch gelb.',a=document.querySelector('#ans .txt');
  if(a&&document.querySelector('#ans').textContent!==vor)a.insertAdjacentText('beforeend',' '+t);else C.say(t)},0)}// Meldung der eben ausgeführten Aktion (z. B. Abbruch) bleibt stehen
 return n>0}
H.vorCommit=H.vorCommit||[];H.vorCommit.unshift(umbauStart);// vor mod/moebel.js (setzt die Phase neuer Symbole)
H.start.push(()=>{if(umbauStart()){C.renderPlan&&C.renderPlan()}});
{const ps=$('#phsel');if(ps)ps.addEventListener('change',()=>setTimeout(()=>{if(umbauStart()){C.save&&C.save();C.refresh&&C.refresh(true)}},0))}

/* ---------- Geschoss darunter / darüber in der Geschossliste ---------- */
function geschossUnten(){const M=C.M,lo=M.levels.reduce((a,l)=>l.z<a.z?l:a,M.levels[0]);
 const nU=M.levels.filter(l=>l.z<-0.01).length+1;let id=nU===1?'UG':nU+'.UG';if(M.levels.some(l=>l.id===id)){let i=M.levels.length;while(M.levels.some(l=>l.id==='G'+i))i++;id='G'+i}
 const h=lo.h||2.6,L={id,name:nU===1?'Untergeschoss':nU+'. Untergeschoss',z:+(lo.z-h).toFixed(4),h};M.levels.splice(M.levels.indexOf(lo),0,L);
 // mod:ug6 Untergeschoss leer anlegen (Christian 21.12.2026 «UG ist noch nichts»): das Geschoss darüber erscheint grau als Unterlage,
 // «Wände übernehmen» setzt die Aussenwände als UG-Wände in Beton (mod/ug6.js). Vorher: Aussenwände 1:1 kopiert (gleicher Typ, gedämmtes Mauerwerk).
 const n=0;
 M.cur=id;C.commit();C.levelsUI&&C.levelsUI();
 return 'Neues Geschoss «'+L.name+'» unter «'+lo.name+'»'+(n?' mit den Aussenwänden ('+n+')':'')+', Höhe '+C.fm(h)+' m. Grau: «'+lo.name+'» als Unterlage – «Wände übernehmen» setzt die Aussenwände in Beton. Rückgängig: Ctrl+Z.'}
C.geschossUnten=geschossUnten;
H.pbClick.push((k,v)=>{if(k!=='l+')return;if(v==='u')C.say(geschossUnten());return true});
H.commands.push(s=>/^(\+ ?)?(geschoss darunter|geschoss unten|untergeschoss( hinzufügen| anlegen)?|ug( hinzufügen| anlegen)?)$/.test(s)?geschossUnten():undefined);
// der Knopf «+ Geschoss» (Dialog oben: Aussenwände oder 1:1, mod/bedienung.js) wohnt jetzt zuoberst in der Geschossliste
const css=document.createElement('style');css.textContent=
 '#pbtree li.p2add{padding:0;list-style:none}#pbtree li.p2add>#addlv{all:unset;display:block;width:100%;box-sizing:border-box;padding:3px 8px;cursor:pointer;color:var(--akzent,#0a84ff);font-size:12px}'+
 '#pbtree li.p2add>#addlv:hover,#pbtree li[data-pb="l+:u"]:hover{background:var(--akz2,#eef4ff)}#pbtree li[data-pb="l+:u"]{color:var(--akzent,#0a84ff)}';
document.head.appendChild(css);
let ADD=null;// Knopf merken: das Neuzeichnen der Liste hängt ihn aus dem Dokument
function addlvHin(){const b=ADD=document.getElementById('addlv')||ADD,ul=$('#pbtree [data-g="gr"] ul');if(!b||!ul)return;
 let li=ul.querySelector('li.p2add');if(li&&li.firstChild===b){if(ul.firstChild!==li)ul.insertBefore(li,ul.firstChild)/* immer zuoberst, über der Dachaufsicht (Christian 26.12.2026) */;return}
 if(!li){li=document.createElement('li');li.className='p2add';ul.insertBefore(li,ul.firstChild)}
 li.appendChild(b);b.className='';b.textContent='+ Geschoss darüber';b.title='Neues Geschoss oben: nur Aussenwände oder ganzes Geschoss 1:1 kopieren, auch mehrfach'}
H.refresh.push(addlvHin);H.start.push(()=>{setTimeout(addlvHin,0);const t=$('#pbtree');if(t)new MutationObserver(addlvHin).observe(t,{childList:true})});
