// mod:typen – Bauteiltyp-Katalog des Büros (Vorgaben Marc, Mail 14.12.2026):
// Wand-, Decken-, Dach- und Untersichtstypen mit Schichten (Material, Bezeichnung, Dicke, Funktion, Schraffur, Linie).
// · Wände landen in C.WT (Kern) – alte Kürzel (AW36, AW38, IW15, IW20, LW10, importierte, Bestand) bleiben lesbar.
// · Decke je Geschoss (lv.dt → lv.db = tragende Schicht), Bodenplatte (M.bp.dt → d/xps), Dach (M.roof.dt → Flachdach:
//   Beton = Decke oberstes Geschoss, Rest = Dachstärke; Steildach: Schichten in C.RAUF).
// · Untersicht je Raum (r.us): abgehängte Decke 5 cm Raster 1×1 m, GK-Decke – im Grundriss gestrichelt, im Schnitt als Platte.
// · Typ-Editor: duplizieren, umbenennen, Schichten hinzufügen/entfernen/umsortieren, Dicke tippen, neue Typen;
//   Projekt (M.typen) vor Bürovorgaben (localStorage bzcad-typen) vor Katalog; Export/Import JSON.
// Rohmass-Regel bleibt: Putz steht nur in «putz» (erst 1:20 sichtbar), nicht in den Schichten.
const C=window.CAD;const H=C.HOOKS;
const esc=s=>C.esc(String(s==null?'':s)),cm1=v=>{const x=Math.round(v*1000)/10;return String(x)},$=s=>document.querySelector(s);

/* ---------- Materialien (Schraffur nach Bürolegende, SIA 400) ---------- */
Object.assign(C.HATCH,{abd:{g:'#222',m:'voll'},holzw:{g:'#fff',m:'linie',w:30,a:1.2,s:'#8a5a2b',st:.12},substrat:{g:'#fff',m:'linie',w:-30,a:1.6,s:'#4c7a2b',st:.12},kies:{g:'#efece4',m:'voll'}});
Object.assign(C.MATNAME,{abd:'Abdichtung',holzw:'Holzwerkstoff',substrat:'Substrat / Begrünung',kies:'Kies / Schutzschicht'});
Object.assign(C.COL3,{abd:0x333333,holzw:0xd9b98a,substrat:0x6b8f3a,kies:0xcfc8b8});
const MATS=['beton','mauer','daemm','holz','holzw','andere','install','luft','abd','ub','kies','substrat','ziegel','glas'];
const FN={trag:'tragend',daemm:'Dämmung',bekl:'Bekleidung',luft:'Luftschicht',abd:'Abdichtung',aufbau:'Aufbau'};
const fnOf=l=>l[3]||({beton:'trag',mauer:'trag',daemm:'daemm',luft:'luft',abd:'abd',ub:'aufbau',kies:'aufbau',substrat:'aufbau',ziegel:'bekl'})[l[0]]||'bekl';
const LWN={fein:.13,mittel:.25,dick:.35};const lwOf=l=>l[4]||(fnOf(l)==='trag'?'dick':fnOf(l)==='daemm'||fnOf(l)==='aufbau'?'fein':'mittel');

/* ---------- Katalog ---------- */
const CAT={wand:'Wände',decke:'Decken',dach:'Dächer',unter:'Untersichten'};
const GR={aussen:'Aussen',innen:'Innen',leicht:'Leicht',holz:'Holz',decke:'Geschossdecke',boden:'Bodenplatte / Fundament',balkon:'Balkon',flach:'Flachdach',steil:'Steildach',unter:'Untersicht'};
const GRS={wand:['aussen','innen','leicht','holz'],decke:['decke','boden','balkon'],dach:['flach','steil'],unter:['unter']};
// Bodenaufbau Bürostandard (Christian 21.12.2026): 2 WD + 2 TS + 6.5 UB Anhydrit + 1.5 Platten/Parkett = 12 cm
const A11=[['holz',.015,'Bodenbelag (Platten / Parkett)','aufbau'],['ub',.065,'Unterlagsboden Anhydrit','aufbau'],['daemm',.02,'Trittschalldämmung','aufbau'],['daemm',.02,'Wärmedämmung','aufbau']],A12=A11;
const W=(k,gr,kurz,name,ly,putz)=>({k,cat:'wand',gr,kurz,name,ly,putz:putz||[.01,.01]});
const D=(k,gr,kurz,name,ly)=>({k,cat:'decke',gr,kurz,name,ly});
const BS=t=>W('IB'+String(t*1000).replace(/0$/,''),'innen','IW '+cm1(t),'Innenwand Backstein '+cm1(t),[['mauer',t,'Backstein']]);
const BE=t=>W('IC'+Math.round(t*100),'innen','IW '+cm1(t)+' Beton','Innenwand Beton '+cm1(t),[['beton',t,'Beton']]);
const BUILTIN=[
 // Aussen
 W('AWZ','aussen','AW 37.5 ZM','Zweischalenmauerwerk BA 15 / MW 6 / LU 4 / BA 12.5',[['mauer',.15,'Backstein (tragend)'],['daemm',.06,'Mineralwolle'],['luft',.04,'Luftschicht'],['mauer',.125,'Backstein Vormauerung','bekl']],[.015,0]),
 W('AWU','aussen','AW 47.5 UG','UG-Wand BE 25 / SA / XPS 22 / NF 2',[['beton',.25,'Beton'],['abd',.005,'Sperranstrich (SA)'],['daemm',.22,'XPS'],['luft',.02,'Noppenfolie (NF)','abd']],[.01,0]),
 W('AWB','aussen','AW 37 BS','Aussenwand Backstein 15 / Steinwolle 22',[['mauer',.15,'Backstein'],['daemm',.22,'Steinwolle']],[.015,.01]),
 W('AWC','aussen','AW 49 BE','Aussenwand Beton 25 / Steinwolle 24',[['beton',.25,'Beton'],['daemm',.24,'Steinwolle']],[.01,.01]),
 W('AWS','aussen','AW 39 SX','Aussenwand Beton 25 / Schichtex 14',[['beton',.25,'Beton'],['daemm',.14,'Schichtex']],[.01,0]),
 W('AW36','aussen','AW 33.5','Aussenwand Backstein 17.5 + WD 16',[['mauer',.175,'Backstein'],['daemm',.16,'Wärmedämmung']],[.015,.01]),
 W('AW38','aussen','AW 36 Beton','Aussenwand Beton 20 + WD 16',[['beton',.2,'Beton'],['daemm',.16,'Wärmedämmung']]),
 // Innen (Backstein 12.5 = IW15, Beton 18 = IW20 wie bisher)
 BS(.10),W('IW15','innen','IW 12.5','Innenwand Backstein 12.5',[['mauer',.125,'Backstein']]),BS(.15),BS(.175),
 BE(.15),W('IW20','innen','IW 18 Beton','Innenwand Beton 18',[['beton',.18,'Beton']]),BE(.20),BE(.22),BE(.25),
 // Leicht
 W('GS12','leicht','GSW 12.5','Gipsständerwand 12.5, 1-fach beplankt',[['andere',.0125,'Gipsplatte 12.5'],['install',.10,'Ständer CW 100 / Mineralwolle'],['andere',.0125,'Gipsplatte 12.5']],[0,0]),
 W('GS24','leicht','GSW 24','Gipsständerwand 24, 2-fach beidseitig',[['andere',.025,'Gipsplatte 2×12.5'],['install',.19,'Ständer / Installation'],['andere',.025,'Gipsplatte 2×12.5']],[0,0]),
 W('GS35','leicht','GSW 35','Gipsständerwand 35, 2-fach beidseitig (Installationswand)',[['andere',.025,'Gipsplatte 2×12.5'],['install',.30,'Doppelständer / Installation'],['andere',.025,'Gipsplatte 2×12.5']],[0,0]),
 W('LW10','leicht','LW 10','Leichtbauwand 10',[['andere',.0125,'Gipsplatte'],['install',.075,'Ständer / Installation'],['andere',.0125,'Gipsplatte']],[0,0]),
 // Holz
 W('HLU','holz','Lukarne 24','Lukarnenwand Holz',[['andere',.015,'Gipsfaserplatte'],['daemm',.16,'Holzständer 16 / Mineralwolle'],['holzw',.018,'Holzwerkstoffplatte'],['luft',.03,'Hinterlüftung'],['holz',.02,'Holzverkleidung','bekl']],[0,0]),
 W('HFA','holz','Holzfassade 42','Holzfassade (Holzrahmenbau)',[['andere',.015,'Gipsfaserplatte'],['install',.05,'Installationsebene'],['daemm',.24,'Holzständer 24 / Zellulose'],['holzw',.06,'Holzfaserplatte'],['luft',.03,'Hinterlüftung'],['holz',.024,'Holzschalung','bekl']],[0,0]),
 W('HIW12','holz','HIW 12','Holzinnenwand 12',[['andere',.015,'Gipsfaserplatte'],['install',.09,'Holzständer 9 / Dämmung'],['andere',.015,'Gipsfaserplatte']],[0,0]),
 W('HDS','holz','3S 2.7','Dreischichtplatte 2.7',[['holz',.027,'Dreischichtplatte','trag']],[0,0]),
 W('HWP','holz','HWP 5','Holzwerkstoffplatte 5',[['holzw',.05,'Holzwerkstoffplatte','trag']],[0,0]),
 // Decken (von oben nach unten). Bürostandard (Christian 21.12.2026): über normalen Geschossen Beton 28, über Tiefgarage 35,
 // Bodenaufbau 12; Bodenplatte 25, Dämmung darunter nach Energienachweis. B20…B30 = bisherige Deckentypen (Schlüssel bleiben).
 D('D28','decke','DE 40','Decke Beton 28 / Bodenaufbau 12 (Bürostandard)',[...A11,['beton',.28,'Stahlbeton']]),
 D('D35','decke','DE 47 TG','Decke über Tiefgarage Beton 35 / Bodenaufbau 12 (Bürostandard)',[...A11,['beton',.35,'Stahlbeton']]),
 D('D28S','decke','DE 54','Decke Schichtex 14 / Beton 28 / Bodenaufbau 12',[...A11,['beton',.28,'Stahlbeton'],['daemm',.14,'Schichtex (unten)']]),
 D('DUG','decke','DE UG-EG','Decke UG–EG Schichtex 10 / BE 55 / Aufbau 24',[['holz',.02,'Bodenbelag','aufbau'],['ub',.08,'Unterlagsboden','aufbau'],['daemm',.04,'Trittschalldämmung','aufbau'],['daemm',.10,'Wärmedämmung','aufbau'],['beton',.55,'Stahlbeton'],['daemm',.10,'Schichtex (unten)']]),
 ...[.20,.22,.25,.30].map(t=>D('B'+Math.round(t*100),'decke','DE '+Math.round(t*100+12),'Decke Beton '+Math.round(t*100)+' / Bodenaufbau 12',[...A11,['beton',t,'Stahlbeton']])),
 D('DBK','balkon','BK 28','Balkonplatte Beton 28',[['beton',.28,'Stahlbeton']]),
 D('BP25','boden','BP 25','Bodenplatte Beton 25 / Bodenaufbau 12 / XPS 12 (Bürostandard)',[...A11,['beton',.25,'Bodenplatte Beton'],['daemm',.12,'XPS']]),
 D('DFU','boden','BP 48','Fundament XPS 20 / BE 25 / ZU 3',[['ub',.03,'Zementüberzug (ZU)','aufbau'],['beton',.25,'Bodenplatte Beton'],['daemm',.20,'XPS (unten)']]),
 // Dächer (von oben nach unten)
 {k:'DAG',cat:'dach',gr:'flach',kurz:'FD 78.5','name':'Flachdach Beton 35 / PIR 30 / ext. Begrünung 12',ly:[['substrat',.12,'Extensive Begrünung','aufbau'],['abd',.01,'Abdichtung 2-lagig'],['daemm',.30,'PIR'],['abd',.005,'Dampfsperre'],['beton',.35,'Stahlbeton']]},
 {k:'DAK',cat:'dach',gr:'flach',kurz:'FD 71.5',name:'Flachdach Beton 28 / Dämmung 30 / Dachaufbau 12',ly:[['kies',.12,'Dachaufbau (Kies, Schutzlage)','aufbau'],['abd',.01,'Abdichtung 2-lagig'],['daemm',.30,'Wärmedämmung'],['abd',.005,'Dampfsperre'],['beton',.28,'Stahlbeton']]},
 {k:'DST',cat:'dach',gr:'steil',kurz:'SD 41',name:'Steildach Holz (Bürostandard)',ly:[['ziegel',.05,'Ziegel / Lattung'],['luft',.06,'Konterlattung'],['holz',.02,'Unterdach'],['daemm',.24,'Sparren / Dämmung','trag'],['andere',.04,'Lattung / Gips']]},
 // Untersichten
 {k:'UAD',cat:'unter',gr:'unter',kurz:'AD 5',name:'Abgehängte Decke 5 cm, Raster 1×1 m',ly:[['andere',.05,'Rasterplatten 5 cm']],hang:.20,raster:1},
 {k:'UGK',cat:'unter',gr:'unter',kurz:'GK',name:'GK-Decke (abgehängt)',ly:[['andere',.025,'Gipskarton 2×12.5']],hang:.10,raster:0}];
const clone=o=>JSON.parse(JSON.stringify(o));
const BKEY=new Set(BUILTIN.map(d=>d.k));
const WT0={};for(const [k,v] of Object.entries(C.WT))WT0[k]=clone(v);// Kern-Typen wie geladen
const RAUF0=clone(C.RAUF);
function office(){try{return JSON.parse(localStorage.getItem('bzcad-typen'))||{}}catch(e){return{}}}
function setOffice(o){localStorage.setItem('bzcad-typen',JSON.stringify(o))}
const proj=()=>{const M=C.M;if(!M.typen)M.typen={};return M.typen};
// zusammengeführter Katalog: Projekt vor Büro vor Katalog
/* Bürostandard je Projekt festgehalten (Christian 22.12.2026, mod:buerostd): ein Projekt zeichnet mit dem Bürostand, den es zuletzt
   übernommen hat (M.bueroTypen); ändert sich der Bürostandard bei verwendeten Typen, fragt der Hinweis «Bürostandard geändert», nie still. */
const bstd=()=>{const M=C.M;return M&&M.bueroTypen?M.bueroTypen:office()};
// Zusatz in älteren Projekt- und Bürotypen weglassen (Christian 26.12.2026 «nach Energienachweis kann man löschen, dies muss so oder so so sein»)
const ENW=/( unten)?\s*\(?\s*nach Energienachweis\s*\)?/i;
function all(){const o={};for(const d of BUILTIN)o[d.k]=d;const of=bstd();for(const k in of)o[k]=of[k];const p=(C.M&&C.M.typen)||{};for(const k in p)o[k]=p[k];for(const k in o)if(o[k].ly&&o[k].ly.some(l=>ENW.test(l[2])))o[k]={...o[k],ly:o[k].ly.map(l=>ENW.test(l[2])?Object.assign(l.slice(),{2:l[2].replace(ENW,'')}):l)};return o}
const get=k=>all()[k];
const sumT=d=>d.ly.reduce((s,l)=>s+(+l[1]||0),0);
const tragI=d=>{let i=d.ly.findIndex(l=>fnOf(l)==='trag');if(i<0){let b=-1;d.ly.forEach((l,j)=>{if(l[1]>b){b=l[1];i=j}})}return i};
const parts=d=>{const i=tragI(d);return{oben:d.ly.slice(0,i),trag:d.ly[i]||['beton',.2],unten:d.ly.slice(i+1)}};
const toWT=d=>({name:d.name,kurz:d.kurz,layers:d.ly.map(l=>l[5]?[l[0],+l[1],l[2]||C.MATNAME[l[0]],l[3],l[4],l[5]]:[l[0],+l[1],l[2]||C.MATNAME[l[0]]])/* mod:buerotypen l[5] = Schraffur der Bürolegende (xps, eps, pir …) */,putz:(d.putz||[0,0]).slice(),gr:d.gr,ty:1,...(d.ly.some(l=>l[0]==='daemm')||d.gr!=='aussen'?{}:{aw:true})});

/* ---------- Anwenden ---------- */
let SIG='',PKEYS=new Set();
function apply(){const A=all(),M=C.M;
 // Wände in C.WT: Katalog/Büro/Projekt; Kern-Typen ohne Überschreibung wie geladen
 for(const k of Object.keys(WT0))if(!A[k])C.WT[k]=clone(WT0[k]);
 const now=new Set();for(const d of Object.values(A))if(d.cat==='wand'){C.WT[d.k]=toWT(d);now.add(d.k)}
 for(const k of PKEYS)if(!now.has(k)&&!WT0[k]&&!(M.walls||[]).some(w=>w.type===k))delete C.WT[k];PKEYS=now;
 // Steildach: Schichten in C.RAUF (von unten nach oben)
 const R=M.roof,rd=R&&R.dt&&A[R.dt];C.RAUF.splice(0,C.RAUF.length,...(rd&&rd.gr==='steil'&&R.typ!=='flach'?rd.ly.slice().reverse().map(l=>[l[0],+l[1],l[2]]):clone(RAUF0)));
 SIG=JSON.stringify(M.typen||{})+JSON.stringify(M.bueroTypen||{})+'|'+(R&&R.dt||'')}
// abgeleitete Werte ins Modell (nach Typwahl oder Typänderung)
function sync(){const M=C.M,A=all();
 for(const lv of M.levels){const d=lv.dt&&A[lv.dt];if(d){lv.db=+parts(d).trag[1]}}
 if(M.bp&&M.bp.dt&&A[M.bp.dt]){const p=parts(A[M.bp.dt]);M.bp.d=+p.trag[1];M.bp.xps=p.unten.filter(l=>l[0]==='daemm').reduce((s,l)=>s+(+l[1]),0)}
 const R=M.roof,rd=R&&R.dt&&A[R.dt];
 if(rd){const p=parts(rd);if(rd.gr==='flach'){const top=M.levels[M.levels.length-1];if(top){top.db=+p.trag[1];top.dt=undefined}R.dicke=Math.round(p.oben.reduce((s,l)=>s+(+l[1]),0)*1000)/1000}
  else R.dicke=Math.round(sumT(rd)*1000)/1000}
 apply()}
/* Bodenaufbau je Geschoss = obere Schichten des Deckentyps darunter (EG: Bodenplattentyp), nur wenn er total FA ergibt */
(H.fauf=H.fauf||[]).push(lvId=>{const M=C.M;if(!M)return null;const li=M.levels.findIndex(l=>l.id===lvId);if(li<0)return null;const k=li===0?(M.bp&&M.bp.dt||defBp()):M.levels[li-1].dt,d=k&&get(k);if(!d)return null;
 const o=parts(d).oben.filter(l=>+l[1]>0);if(!o.length||(li>0&&Math.abs(o.reduce((a,l)=>a+ +l[1],0)-C.FA)>.002))return null;/* auf der Bodenplatte frei (UG nur Zementüberzug 3 cm, Christian 25.12.2026), über Decken total FA */return o.map(l=>[l[0],+l[1],l[2]||C.MATNAME[l[0]],l[3],l[4],l[5]])});
// Typen aus dem Projekt gleich nach dem Laden setzen, nicht erst beim nächsten Neuzeichnen (Christian 24.12.2026, 911 aus BAUZENTRO:
// eine Zeichnung mit eigenen Wandtypen kam über den Speicher herein, die Typen fehlten noch → Aufbau brach ab, Leiste leer, 3D grau)
const nachLaden=()=>{if(!C.M||!C.M.walls)return;PKEYS=new Set();apply();for(const w of C.M.walls)if(!C.WT[w.type]&&WT0.IW15){C.WT[w.type]=clone(WT0.IW15);C.WT[w.type].name='Unbekannter Typ '+w.type}};
H.start.push(nachLaden);if(H.modelSet)H.modelSet.push(()=>{if(C.WT)nachLaden()});
/* Hinweis «Bürostandard geändert» (mod:buerostd): verwendete Typen, deren Bürostand sich seit der letzten Übernahme geändert hat */
const bDiff=()=>{const M=C.M,of=office(),sn=M.bueroTypen||{},ks=[...new Set([...Object.keys(of),...Object.keys(sn)])].filter(k=>JSON.stringify(of[k])!==JSON.stringify(sn[k]));
 return{alle:ks,benutzt:ks.filter(k=>!(M.typen||{})[k]&&used(k))}};
let BH=null;
function bHinweis(){const M=C.M;if(!M)return;if(!M.bueroTypen){M.bueroTypen=clone(office());return}/* erstes Öffnen: heutigen Bürostand festhalten */
 const d=bDiff();if(!d.alle.length){if(BH)BH.style.display='none';return}
 if(!d.benutzt.length){M.bueroTypen=clone(office());if(BH)BH.style.display='none';return}/* betrifft nichts im Projekt: still nachführen */
 const sig=JSON.stringify(d.benutzt.map(k=>[k,office()[k]]));if(M.bueroNein===sig){if(BH)BH.style.display='none';return}
 if(!BH){BH=document.createElement('div');BH.id='bstdHinweis';BH.style.cssText='position:fixed;left:50%;top:158px;transform:translateX(-50%);z-index:30;background:#fff8e1;border:1px solid #e0b000;border-radius:6px;padding:8px 12px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.15);max-width:640px';document.body.appendChild(BH);
  BH.addEventListener('click',e=>{const b=e.target.closest('[data-bstd]');if(!b)return;const M=C.M;if(b.dataset.bstd==='ja'){M.bueroTypen=clone(office());M.bueroNein=undefined;sync();C.commit();C.say('Bürostandard übernommen.')}else{M.bueroNein=BH.dataset.sig;C.commit();C.say('Projekt behält seine bisherigen Aufbauten.')}BH.style.display='none'})}
 const nm=d.benutzt.map(k=>{const t=office()[k]||(M.bueroTypen||{})[k];return t?t.kurz:k});
 BH.dataset.sig=sig;BH.innerHTML=`<b>Bürostandard geändert:</b> ${nm.map(esc).join(', ')}. Dieses Projekt zeichnet noch mit dem bisherigen Aufbau. <button class="ib pri" data-bstd="ja">Übernehmen</button> <button class="ib" data-bstd="nein">Bisherigen behalten</button>`;BH.style.display=''}
H.refresh.push(()=>{if(!C.M)return;try{bHinweis()}catch(e){console.warn(e)}});
H.refresh.push(()=>{if(!C.M)return;const s=JSON.stringify(C.M.typen||{})+JSON.stringify(C.M.bueroTypen||{})+'|'+(C.M.roof&&C.M.roof.dt||'');if(s!==SIG){apply();setTimeout(()=>C.renderPlan(),0)}});

/* ---------- Wand: Typ wechseln (Rechtsklick, Eigenschaften) ---------- */
const wallsOf=id=>{const ids=new Set([id,...C.hl]);return C.M.walls.filter(w=>ids.has(w.id))};
const grOfWT=k=>{const t=C.WT[k];if(!t)return'innen';if(t.gr)return t.gr;if(t.layers.some(l=>l[0]==='daemm')||t.aw)return'aussen';if(t.layers.some(l=>l[0]==='install'))return'leicht';return'innen'};
function setWallType(ws,k){for(const w of ws)w.type=k;C.commit();C.say((ws.length>1?ws.length+' Wände':'Wand')+': '+C.WT[k].kurz+' – '+C.WT[k].name+'. Ctrl+Z holt zurück.')}
H.ctx=H.ctx||[];
H.ctx.push((el,id)=>{if(!id)return[];const k=C.kindOf(id);
 if(k==='wall'&&el){const ws=wallsOf(id);
  return[{t:'Typ wechseln: '+((C.WT[el.type]||{}).kurz||el.type),key:'›',sub:()=>GRS.wand.map(g=>({t:GR[g],key:'›',sub:()=>Object.keys(C.WT).filter(t=>grOfWT(t)===g).map(t=>({t:C.WT[t].kurz+' – '+C.WT[t].name+(el.type===t?' ✓':''),f:()=>setWallType(ws,t)}))}))},
   {t:'Typ bearbeiten …',f:()=>openEd(el.type)}]}
 if(k==='room'&&el){const rs=[...new Set([id,...C.hl])].map(i=>C.M.rooms.find(r=>r.id===i)).filter(Boolean);
  return[{t:'Untersicht: '+(el.us&&get(el.us)?get(el.us).kurz:'keine'),key:'›',sub:()=>[['','keine']].concat(Object.values(all()).filter(d=>d.cat==='unter').map(d=>[d.k,d.name])).map(([v,n])=>({t:n+((el.us||'')===v?' ✓':''),f:()=>setUnter(rs,v)}))}]}
 return[]});
function setUnter(rs,v){for(const r of rs)r.us=v||undefined;C.commit();C.say(rs.length+(rs.length>1?' Räume':' Raum')+': '+(v?get(v).name:'keine Untersicht')+'.')}
// Wandtyp-Auswahl nach Gruppen (Eigenschaften und Werkzeug)
function regroup(root){const s=root.querySelector('select[data-k="type"]');if(s&&!s.dataset.tyg){const v=s.value;s.dataset.tyg=1;
  s.innerHTML=GRS.wand.map(g=>{const ks=Object.keys(C.WT).filter(t=>grOfWT(t)===g);return ks.length?`<optgroup label="${GR[g]}">${ks.map(t=>`<option value="${esc(t)}" ${t===v?'selected':''}>${esc(C.WT[t].kurz+' – '+C.WT[t].name)}</option>`).join('')}</optgroup>`:''}).join('');s.value=v}
 // Werkzeug Wand/Raum: Knöpfe nach Gruppen in einer Liste mit Bildlauf (deckt den Plan nicht zu)
 for(const at of ['wt','rt']){const bs=[...root.querySelectorAll(`button[data-${at}]`)];if(bs.length<6||root.querySelector('.tyscr'))continue;
  const box=document.createElement('div');box.className='tyscr';bs[0].parentNode.insertBefore(box,bs[0]);bs.filter(b=>!C.WT[b.dataset[at]]).forEach(b=>box.appendChild(b));
  for(const g of GRS.wand){const mine=bs.filter(b=>C.WT[b.dataset[at]]&&grOfWT(b.dataset[at])===g);if(!mine.length)continue;const h=document.createElement('div');h.className='tygr';h.textContent=GR[g];box.appendChild(h);mine.forEach(b=>box.appendChild(b))}
  const on=box.querySelector('button.on');if(on)box.scrollTop=Math.max(0,on.offsetTop-box.offsetTop-30)}}
for(const sel of ['#props','#topt']){const el=$(sel);if(el)new MutationObserver(()=>regroup(el)).observe(el,{childList:true,subtree:false})}

/* ---------- Eigenschaften: Decke, Bodenplatte, Dach, Raum, Wand ---------- */
const optT=(attr,cur,ds,none)=>`<select data-ty="${attr}">${none?`<option value="">${none}</option>`:''}${ds.map(d=>`<option value="${esc(d.k)}" ${d.k===cur?'selected':''}>${esc(d.kurz+' – '+d.name)}</option>`).join('')}</select>`;
const ofCat=(cat,grs)=>Object.values(all()).filter(d=>d.cat===cat&&(!grs||grs.includes(d.gr)));
const lyTxt=d=>d.ly.map(l=>`${esc(l[2]||C.MATNAME[l[0]])} ${cm1(+l[1])}`).join(' / ');
/* Schichten direkt ändern (Christian 21.12.2026: «Boden und Dachaufbau … im Schnitt anwählen … Aufbau anpassen»): Änderung gilt für den ganzen Typ im Projekt */
const lyShort=n=>String(n).replace(/\s*\(.*?\)\s*/g,' ').trim();
const lyEd=(k,set)=>{const d=k&&get(k);if(!d||!d.ly)return'';const mats=Object.keys(C.MATNAME||{});
 return`<table class="lyed" style="width:100%;border-collapse:collapse;font-size:12px" data-lyk="${esc(k)}"${set?` data-lyset="${set}"`:''}><tr><th>Schicht</th><th>cm</th></tr>${d.ly.map((l,i)=>`<tr title="${esc(l[2]||'')}"><td style="padding:1px 4px 1px 0"><select data-lyi="${i}" data-lyf="m" style="width:100%">${(mats.includes(l[0])?mats:[l[0],...mats]).map(m=>`<option value="${esc(m)}" ${m===l[0]?'selected':''}>${esc(m===l[0]&&l[2]?lyShort(l[2]):C.MATNAME[m]||m)}</option>`).join('')}</select></td><td style="width:4.8em"><input type="number" step="0.5" min="0" data-lyi="${i}" data-lyf="t" value="${+(+l[1]*100).toFixed(1)}" style="width:4.5em"></td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${cm1(d.ly.reduce((a,l)=>a+ +l[1],0))}</b></td></tr></table><p class="sub">${(C.M.typen||{})[k]?`Geändert nur für dieses Projekt.${admin()?` <button class="ib" data-lybuero="${esc(k)}">Als Bürostandard für alle</button>`:''}`:`Gilt für ${esc(d.kurz)} im ganzen Projekt. Ändern betrifft nur dieses Projekt.`}</p>`};
/* ohne gewählten Typ: Bürostandard passend zur Stärke (wird beim Ändern zugewiesen) */
const defDt=lv=>{const t=Math.round((+lv.db||.28)*100);return t===28?'D28':t===35?'D35':get('B'+t)?'B'+t:null};
const defBp=()=>{const b=C.M.bp||{};return Math.abs((+b.d||.25)-.25)<.001&&Math.abs((b.xps==null?.12:+b.xps)-.12)<.001?'BP25':null};
/* Typ dieses Projekts als Bürostandard für alle: ins Büro, Projektkopie weg, Projekt hält den neuen Bürostand */
function alsBuero(k){const M=C.M,d=get(k);if(!d)return;const o=office();o[k]=clone(d);setOffice(o);if(M.typen&&M.typen[k])delete M.typen[k];M.bueroTypen=clone(o);M.bueroNein=undefined}
const lySet=(k,i,f,v)=>{let MSG='';const d=get(k);if(!d)return;const P=proj(),n=JSON.parse(JSON.stringify(d));const l=n.ly[i];if(!l)return;
 if(f==='t'){const x=parseFloat(String(v).replace(',','.'));if(!isFinite(x)||x<0)return;l[1]=Math.round(x*10)/1000;
  const ti=tragI(n);if(i<ti&&n.cat==='decke'){/* Bodenaufbau bleibt total FA (Grundlagen): die Wärmedämmung gleicht aus */const ob=n.ly.slice(0,ti),j=ob.map((q,m)=>m).filter(m=>m!==i&&ob[m][0]==='daemm').pop();const diff=ob.reduce((a,q)=>a+ +q[1],0)-C.FA;
   if(Math.abs(diff)>.0005){if(j==null||+ob[j][1]-diff<-1e-6){C.say('Bodenaufbau muss total '+cm1(C.FA)+' cm bleiben (Grundlagen). So nicht möglich.');C.renderProps&&C.renderProps();return}ob[j][1]=Math.round((+ob[j][1]-diff)*1e4)/1e4;MSG=((ob[j][2]||'Wärmedämmung')+' gleicht aus: '+cm1(+ob[j][1])+' cm, Bodenaufbau bleibt '+cm1(C.FA)+' cm.')}}}else{l[0]=v;if(l[2]&&!String(l[2]).includes(C.MATNAME[v]||'§'))l[2]=undefined}
 P[k]=n;sync();C.commit();C.say(n.kurz+': Schicht geändert, gilt im ganzen Projekt.'+(MSG?' '+MSG:''))};
H.propsAdd.push((el,id)=>{const M=C.M;
 if(!el){if(!id)return'';/* mod:grundlagen */const lv=C.lvOf(M.cur),li=M.levels.indexOf(lv);if(!lv)return'';const top=li===M.levels.length-1&&M.roof&&M.roof.dt&&(get(M.roof.dt)||{}).gr==='flach';
  if(id==='SDK:BP'){const bp=M.bp||{};return`<h4 class="bt-h">Aufbau Bodenplatte</h4>`+C.row('Bodenplattentyp',optT('bp',bp.dt||'',ofCat('decke',['boden']),'– Beton/XPS von Hand –'))+(bp.dt?lyEd(bp.dt):lyEd(defBp(),'bp'))+`<div class="btns"><button class="ib" data-tyed="${esc(bp.dt||'')}">Bauteiltypen …</button></div>`}
  let h=`<h4 class="bt-h">Aufbau Decke über ${esc(lv.name)}</h4>`+(top?`<p class="sub">Oberstes Geschoss: die Decke gehört zum Flachdach (${esc(get(M.roof.dt).kurz)}).</p>`:C.row('Deckentyp',optT('dt',lv.dt||'',ofCat('decke',['decke','balkon']),'– nur Betonstärke –'))+(lv.dt&&get(lv.dt)?`<p class="sub" data-tyly="dt">${lyTxt(get(lv.dt))} cm</p>`:''));
  h+=top?lyEd(M.roof.dt):lv.dt?lyEd(lv.dt):lyEd(defDt(lv),'dt');
  return h+`<div class="btns"><button class="ib" data-tyed="${esc(lv.dt||'')}">Bauteiltypen …</button></div>`}
 const k=C.kindOf(id);
 if(k==='roof'){const R=M.roof;if(!R||R.typ==='kein')return'';const gr=R.typ==='flach'?['flach']:['steil'];
  return`<h4 class="bt-h">Dachaufbau</h4>`+C.row('Dachtyp',optT('rt',R.dt||'',ofCat('dach',gr),'– Stärke von Hand –'))+(R.dt&&get(R.dt)?`<p class="sub" data-tyly="rt">${lyTxt(get(R.dt))} cm</p>`:'')+lyEd(R.dt)}
 if(k==='room'){const u=el.us&&get(el.us);return`<h4 class="bt-h">Untersicht</h4>`+C.row('Untersicht',optT('us',el.us||'',ofCat('unter'),'keine'))+(u?C.row('Abhängung cm',`<input type="number" data-ty="ush" value="${Math.round((el.ush!=null?+el.ush:u.hang||.1)*100)}">`)+`<p class="sub">UK Untersicht ${C.fm(ukUnter(el))} m ab OK FB. Im Grundriss gestrichelt${u.raster?', Raster '+u.raster+'×'+u.raster+' m':''}.</p>`:'')+`<p class="sub">Bodenaufbau gehört zum Raum: ${C.fm(area(el.poly))} m² Nettofläche, endet an den Wänden.</p>`}
 if(k==='wall'){return`<div class="btns"><button class="ib" data-tyed="${esc(el.type)}">Typ bearbeiten …</button></div>`}
 return''});
const pp=$('#props');
pp.addEventListener('change',e=>{const t=e.target,M=C.M;
 if(t.dataset.bk==='db'){const lv=C.lvOf(M.cur);if(lv&&lv.dt){lv.dt=undefined;C.save&&C.save()}return}// Betonstärke von Hand: Katalogtyp gilt nicht mehr
 if(t.dataset.bk==='bpd'||t.dataset.bk==='xps'){if(M.bp)M.bp.dt=undefined;return}
 if(t.dataset.k==='rdicke'&&M.roof){M.roof.dt=undefined;return}
 if(t.dataset.lyf){const tb=t.closest('[data-lyk]');if(tb&&tb.dataset.lyset==='dt'){const lv=C.lvOf(M.cur);if(lv)lv.dt=tb.dataset.lyk}if(tb&&tb.dataset.lyset==='bp'){M.bp=Object.assign({d:.25,xps:.12},M.bp||{});M.bp.dt=tb.dataset.lyk}if(tb)lySet(tb.dataset.lyk,+t.dataset.lyi,t.dataset.lyf,t.value);return}
 const a=t.dataset.ty;if(!a)return;const v=t.value;
 if(a==='dt'){const lv=C.lvOf(M.cur);lv.dt=v||undefined;sync();C.commit();if(v)C.say('Decke über '+lv.name+': '+get(v).name+'.');return}
 if(a==='bp'){M.bp=Object.assign({d:.25,xps:.12},M.bp||{});M.bp.dt=v||undefined;sync();C.commit();if(v)C.say('Bodenplatte: '+get(v).name+'.');return}
 if(a==='rt'){M.roof.dt=v||undefined;sync();C.commit();if(v)C.say('Dach: '+get(v).name+'.');return}
 const el=C.sel&&C.findAny(C.sel);if(!el)return;
 if(a==='us'){el.us=v||undefined;el.ush=undefined;C.commit();return}
 if(a==='ush'){const n=parseFloat(String(v).replace(',','.'));if(isFinite(n))el.ush=Math.max(0,n/100);C.commit();return}});
pp.addEventListener('click',e=>{const lb=e.target.closest&&e.target.closest('[data-lybuero]');if(lb){const k=lb.dataset.lybuero,d=get(k);alsBuero(k);sync();C.commit();C.say((d?d.kurz:k)+' ist jetzt Bürostandard für alle Projekte'+(C.bueroStd&&C.bueroStd.stand.zentral?' und an jedem PC (BAUZENTRO).':' in diesem Browser.')+' Andere Projekte fragen beim Öffnen, ob sie ihn übernehmen.');return}const b=e.target.closest&&e.target.closest('[data-tyed]');if(b)openEd(b.dataset.tyed||null)});

/* ---------- Untersicht: Höhe, Grundriss, Schnitt ---------- */
const FA=()=>C.FA!=null?C.FA:.12,DK=lv=>(lv&&+lv.db)||.28;
function unterDeck(lv){const d=lv.dt&&get(lv.dt);return d?parts(d).unten.reduce((s,l)=>s+(+l[1]),0):0}
function ukRoh(lv){return lv.h-FA()-DK(lv)-unterDeck(lv)}// relativ zu OK FB
function ukUnter(r){const lv=C.lvOf(r.lv),u=get(r.us);if(!lv||!u)return 0;return ukRoh(lv)-(r.ush!=null?+r.ush:u.hang||.1)}
H.planDraw.push(lv=>{if(C.viewMode!=='plan'&&C.viewMode!=='layout')return'';let o='';const lw=C.lw(.13),T=C.T;
 for(const r of C.M.rooms){if(r.lv!==lv||!r.us)continue;const u=get(r.us);if(!u||!r.poly||r.poly.length<3)continue;
  const q=r.poly.map(C.W2S),pts=q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' '),cid='tyu_'+r.id,dash=`${T(2).toFixed(1)} ${T(1.2).toFixed(1)}`;
  o+=`<g data-tyu="${esc(r.id)}" pointer-events="none"><clipPath id="${cid}"><polygon points="${pts}"/></clipPath><g clip-path="url(#${cid})">`;
  o+=`<polygon points="${pts}" fill="none" stroke="#333" stroke-width="${(lw*3).toFixed(2)}" stroke-dasharray="${dash}"/>`;
  if(u.raster>0){const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),g=+u.raster;
   const sx=(x0+x1)/2-Math.floor((x1-x0)/2/g)*g,sy=(y0+y1)/2-Math.floor((y1-y0)/2/g)*g;// Raster mittig, gleiche Randstreifen
   for(let x=sx;x<x1-1e-3;x+=g)if(x>x0+1e-3){const a=C.W2S([x,y0]),b=C.W2S([x,y1]);o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#555" stroke-width="${lw}" stroke-dasharray="${dash}" data-tyr="1"/>`}
   for(let y=sy;y<y1-1e-3;y+=g)if(y>y0+1e-3){const a=C.W2S([x0,y]),b=C.W2S([x1,y]);o+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="#555" stroke-width="${lw}" stroke-dasharray="${dash}" data-tyr="1"/>`}}
  o+='</g>';const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]),p=C.W2S([Math.min(...xs)+.25,Math.max(...ys)-.3]),fs=Math.max(7,T(1.8));
  o+=`<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" font-size="${fs.toFixed(1)}" font-family="${C.FONT||'Arial'}" fill="#333">${esc(u.kurz)} UK ${C.fm(ukUnter(r))}</text></g>`}
 return o});
// Schnitt: Schichten unter der Decke (z.B. Schichtex), Untersicht
H.elevPost.push(D=>{const E=D.E,M=C.M;if(!E||!E.cut||!M)return;
 const U=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1],Dp=q=>(q[0]-E.O[0])*E.v[0]+(q[1]-E.O[1])*E.v[1];
 const ivCut=p=>{const us=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=Dp(a),db=Dp(b);if((da<=0&&db>0)||(da>0&&db<=0)){const t=da/(da-db);us.push(U([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))}}return us.length>=2?[Math.min(...us),Math.max(...us)]:null};
 for(const lv of M.levels){const d=lv.dt&&get(lv.dt),un=d?parts(d).unten:[],zUK=lv.z+lv.h-FA()-DK(lv);
  for(const r of M.rooms){if(r.lv!==lv.id)continue;const iv=ivCut(r.poly);if(!iv)continue;let z=zUK;
   for(const l of un){D.cuts.push({u0:iv[0],u1:iv[1],z0:z-l[1],z1:z,mat:l[0],ty:'unten'});z-=l[1]}
   const u=r.us&&get(r.us);if(u){const zb=lv.z+ukUnter(r),t=sumT(u);D.cuts.push({u0:iv[0],u1:iv[1],z0:zb,z1:zb+t,mat:u.ly[0][0],ty:'unter'})}}}
 /* Flachdach im Schnitt: mod/flachdach.js */});

/* ---------- Prüfung ---------- */
H.checks.push(()=>{const out=[],M=C.M;
 for(const lv of M.levels){const d=lv.dt&&get(lv.dt);if(!d)continue;const a=parts(d).oben.reduce((s,l)=>s+(+l[1]),0);
  if(a>0&&Math.abs(a-FA())>.005)out.push(['i',`Decke über ${lv.name}: Bodenaufbau ${cm1(a)} cm (${d.kurz}), die Geschosse rechnen mit ${cm1(FA())} cm – Geschosshöhe prüfen.`,null])}
 return out});

/* ---------- Mengen: Bodenaufbau = Nettofläche der Räume ---------- */
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=(p[j][0]+p[i][0])*(p[j][1]-p[i][1]);return Math.abs(s/2)};
function mengen(){const M=C.M,A=all(),out=[];const add=(k,art,wo,m2)=>{let x=out.find(q=>q.k===k&&q.art===art);if(!x){x={k,name:(A[k]||{}).name||k,art,wo:[],m2:0};out.push(x)}x.m2+=m2;if(!x.wo.includes(wo))x.wo.push(wo)};
 M.levels.forEach((lv,i)=>{const rs=M.rooms.filter(r=>r.lv===lv.id);
  const below=i===0?(M.bp&&M.bp.dt):M.levels[i-1].dt;if(below)add(below,'Bodenaufbau (netto, bis Wand)',lv.name,rs.reduce((s,r)=>s+area(r.poly),0));
  for(const r of rs)if(r.us)add(r.us,'Untersicht',lv.name,area(r.poly))});
 for(const x of out)x.m2=Math.round(x.m2*100)/100;return out}

/* ---------- Typ-Editor ---------- */
let DLG=null,CUR=null,CCAT='wand';
const CSS=`#tyDlg{position:fixed;inset:6vh 8vw;z-index:2000;background:#fff;border:1px solid #c9ced6;border-radius:12px;box-shadow:0 18px 50px #0003;display:flex;flex-direction:column;font:12.5px/1.35 system-ui,sans-serif;color:#0a2540}
#tyDlg .tyh{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #e3e6ea}#tyDlg .tyh b{font-size:15px;margin-right:auto}
#tyDlg .tyb{display:flex;flex:1;min-height:0}#tyDlg .tyl{width:300px;overflow:auto;border-right:1px solid #e3e6ea;padding:6px 8px}#tyDlg .tye{flex:1;overflow:auto;padding:10px 14px}
#tyDlg .tyc{display:flex;gap:2px;padding:0 14px;border-bottom:1px solid #e3e6ea;background:#fafbfc}#tyDlg button{font:inherit;padding:4px 8px;border:1px solid #c9ced6;background:#f7f8fa;border-radius:6px;cursor:pointer}#tyDlg button.on{background:#0a84ff;color:#fff;border-color:#0a84ff}
#tyDlg .tyc button{border:0;border-bottom:2px solid transparent;border-radius:0;background:none;padding:8px 18px 6px;color:#445;font-weight:600}#tyDlg .tyc button:hover{color:#0a2540;background:#eef1f5}#tyDlg .tyc button.on{color:#0a84ff;border-bottom-color:#0a84ff;background:none}#tyDlg .tyc small{font-weight:400;color:#889;margin-left:5px}/* mod:btypen Register-Reihe */
#tyDlg .tyg{margin:8px 0 2px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#667}#tyDlg .tyi{padding:4px 6px;border-radius:5px;cursor:pointer;display:grid;grid-template-columns:48px minmax(0,1fr);column-gap:8px;align-items:center}#tyDlg .tyi svg{grid-row:1/3;display:block}#tyDlg .tyi b{min-width:0;overflow:hidden;text-overflow:ellipsis;line-height:1.25}#tyDlg .tyi small{display:block;min-width:0;font-size:11px;line-height:1.25}/* mod:btypen zweizeilig mit Schichtbild */#tyDlg .tyi:hover{background:#eef4ff}#tyDlg .tyi.on{background:#dceaff}#tyDlg .tyi b{white-space:nowrap}#tyDlg .tyi small{color:#667;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#tyDlg .tyro{font-size:11.5px;color:#8a5a00;background:#fff7e0;border:1px solid #f0dca0;border-radius:6px;padding:3px 8px}
#tyDlg table{border-collapse:collapse;width:100%;margin:6px 0}#tyDlg td,#tyDlg th{border-bottom:1px solid #eef0f3;padding:3px 4px;text-align:left}#tyDlg th{font-size:11px;color:#667;font-weight:600}
#tyDlg input,#tyDlg select{font:inherit;padding:3px 4px;border:1px solid #c9ced6;border-radius:5px}#tyDlg input.n{width:62px;text-align:right}#tyDlg .sw{display:inline-block;width:22px;height:12px;border:1px solid #111;vertical-align:middle}
#topt .tyscr{max-height:230px;overflow:auto;margin-right:-4px;padding-right:4px}.tygr{margin:6px 0 1px;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#667}
#tyDlg .tyf{display:grid;grid-template-columns:130px 1fr;gap:4px 8px;align-items:center;max-width:620px}#tyDlg .tyx{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#tyDlg .tym{color:#556;font-size:12px}
`;
{const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}
const admin=()=>C.rolle!=='zeichner';// mod:btypen – Rolle aus mod/btypen.js (Vorgabe admin)
function openEd(k){if(k&&!get(k)&&C.WT[k])k=null;CUR=k&&get(k)?k:CUR;if(CUR&&get(CUR))CCAT=get(CUR).cat;
 if(!DLG){DLG=document.createElement('div');DLG.id='tyDlg';document.body.appendChild(DLG);DLG.addEventListener('click',onClick);DLG.addEventListener('change',onChange);DLG.addEventListener('pointerdown',e=>e.stopPropagation());DLG.addEventListener('keydown',e=>e.stopPropagation())}
 drawDlg();return 'Bauteiltypen geöffnet.'}
function closeEd(){if(DLG){DLG.remove();DLG=null}}
const srcOf=k=>(C.M.typen||{})[k]?(BKEY.has(k)||office()[k]?'Projekt (geändert)':'Projekt'):office()[k]?'Bürovorgabe':'Katalog';
const used=k=>{const M=C.M;return M.walls.filter(w=>w.type===k).length+M.levels.filter(l=>l.dt===k).length+(M.bp&&M.bp.dt===k?1:0)+(M.roof&&M.roof.dt===k?1:0)+M.rooms.filter(r=>r.us===k).length};
function drawDlg(){if(!DLG)return;const A=all(),ds=Object.values(A).filter(d=>d.cat===CCAT);if(!CUR||!A[CUR]||A[CUR].cat!==CCAT)CUR=ds[0]&&ds[0].k;const d=CUR&&A[CUR];
 const act=document.activeElement&&DLG.contains(document.activeElement)?document.activeElement.dataset.f:null;
 // mod:btypen – Kategorien als Register-Reihe über die ganze Breite, Liste zweizeilig mit Schichtbild; Bürovorgaben nur für die Administration
 const adm=admin(),nC=c=>Object.values(A).filter(x=>x.cat===c).length;
 let h=`<div class="tyh"><b>Bauteiltypen</b>${adm?`<button data-ta="exp" title="Alle Typen als JSON-Datei (Bürovorgaben)">Bürovorgaben exportieren</button><button data-ta="imp">Bürovorgaben importieren …</button><input type="file" accept=".json,application/json" id="tyFile" style="display:none">`:'<span class="tyro" title="Rolle aus BAUZENTRO">Bürovorgaben: nur lesen (Rolle Zeichner)</span>'}<button data-ta="zu">Schliessen</button></div><div class="tyc" role="tablist">`+
  Object.entries(CAT).map(([c,n])=>`<button role="tab" data-tc="${c}" class="${c===CCAT?'on':''}">${n}<small>${nC(c)}</small></button>`).join('')+`</div><div class="tyb"><div class="tyl"><svg width="0" height="0" style="position:absolute"><defs>${pdefs('tys_',.7)}</defs></svg>`;
 for(const g of GRS[CCAT]){const gs=ds.filter(x=>x.gr===g);if(!gs.length)continue;h+=`<div class="tyg">${GR[g]}</div>`+gs.map(x=>`<div class="tyi${x.k===CUR?' on':''}" data-tk="${esc(x.k)}" title="${esc(x.kurz+' – '+x.name+' ('+cm1(sumT(x))+' cm)')}">${strip(x)}<b>${esc(x.kurz)}</b><small>${esc(x.name)}</small></div>`).join('')}
 h+=`<div class="tyx"><button data-ta="neu">Neuer Typ</button></div></div><div class="tye">`;
 if(d){const T=sumT(d),n=used(d.k),wand=d.cat==='wand',mg=mengen().filter(x=>x.k===d.k);
  h+=`<div class="tyf"><label>Name</label><input data-f="name" value="${esc(d.name)}"><label>Kürzel</label><input data-f="kurz" value="${esc(d.kurz)}" style="width:140px"><label>Gruppe</label><select data-f="gr">${GRS[d.cat].map(g=>`<option value="${g}" ${g===d.gr?'selected':''}>${GR[g]}</option>`).join('')}</select>`+
   (wand?`<label>Putz innen / aussen</label><span><input class="n" data-f="pi" value="${cm1((d.putz||[0,0])[0])}"> / <input class="n" data-f="pa" value="${cm1((d.putz||[0,0])[1])}"> cm <span class="tym">nur Angabe, erst 1:20 gezeichnet (Rohmass SIA 400)</span></span>`:'')+
   (d.cat==='unter'?`<label>Abhängung</label><span><input class="n" data-f="hang" value="${cm1(d.hang||0)}"> cm</span><label>Raster</label><span><input class="n" data-f="raster" value="${d.raster||0}"> m <span class="tym">0 = ohne Raster</span></span>`:'')+
   `<label>Herkunft</label><span class="tym">${srcOf(d.k)} · Schlüssel ${esc(d.k)} · ${n?n+'× verwendet':'nicht verwendet'}</span></div>`;
  h+=`<table><tr><th></th><th>Material / Schraffur</th><th>Bezeichnung</th><th>Dicke cm</th><th>Funktion</th><th>Linie</th><th></th></tr>`+d.ly.map((l,i)=>{const hc=C.HATCH[l[0]]||{g:'#ccc'};
   return`<tr data-li="${i}"><td>${i+1}</td><td><span class="sw" style="background:${hc.m&&hc.m!=='voll'?'#fff':hc.g};${hc.s?`border-color:${hc.s}`:''}"></span> <select data-f="m">${MATS.map(m=>`<option value="${m}" ${m===l[0]?'selected':''}>${esc(C.MATNAME[m]||m)}</option>`).join('')}</select></td>
   <td><input data-f="n" value="${esc(l[2]||'')}" placeholder="${esc(C.MATNAME[l[0]]||'')}"></td><td><input class="n" data-f="t" value="${cm1(+l[1])}"></td>
   <td><select data-f="fn">${Object.entries(FN).map(([a,b])=>`<option value="${a}" ${a===fnOf(l)?'selected':''}>${b}</option>`).join('')}</select></td>
   <td><select data-f="lw">${Object.keys(LWN).map(a=>`<option ${a===lwOf(l)?'selected':''}>${a}</option>`).join('')}</select></td>
   <td style="white-space:nowrap"><button data-la="up" title="nach oben" ${i?'':'disabled'}>↑</button><button data-la="dn" title="nach unten" ${i<d.ly.length-1?'':'disabled'}>↓</button><button data-la="del" title="Schicht entfernen" ${d.ly.length>1?'':'disabled'}>✕</button></td></tr>`}).join('')+
   `<tr><td></td><td colspan="2"><button data-ta="lyadd">+ Schicht</button></td><td><b>${cm1(T)}</b></td><td colspan="3" class="tym">${wand?'Rohmass, von innen nach aussen':'von oben nach unten'}</td></tr></table>`;
  h+=`<div class="tyx"><button data-ta="dup">Duplizieren</button>${(C.M.typen||{})[d.k]&&(BKEY.has(d.k)||office()[d.k])?'<button data-ta="reset">Auf Vorgabe zurücksetzen</button>':''}${!BKEY.has(d.k)&&!office()[d.k]&&!n?'<button data-ta="del">Typ löschen</button>':''}${adm?'<button data-ta="buero" title="Diesen Typ für alle Projekte in diesem Browser speichern">Als Bürovorgabe speichern</button>':''}${wand&&C.sel&&C.kindOf(C.sel)==='wall'?'<button data-ta="setw">Der gewählten Wand zuweisen</button>':''}</div>`;
  if(mg.length)h+='<p class="tym" data-tymg="1">'+mg.map(x=>`${esc(x.art)}: <b>${C.fm(x.m2)} m²</b> (${esc(x.wo.join(', '))})`).join('<br>')+'</p>';
  h+=`<svg width="420" height="${wand?70:Math.max(60,T*260+20)}" data-typrev="1">${prev(d)}</svg>`}
 h+='</div></div>';DLG.innerHTML=h;
 if(act){const f=DLG.querySelector(`[data-f="${act}"]`);if(f)f.focus()}}
// kleine Vorschau des Aufbaus (Schraffur)
const patOf=(m,pre)=>{const h=C.HATCH[m]||{g:'#ccc'};if(!h.m||h.m==='voll')return h.g;return`url(#${pre}${m})`};
function pdefs(pre,f){return MATS.map(m=>{const h=C.HATCH[m];if(!h||!h.m||h.m==='voll')return'';const a=Math.max(2,(h.a||2)*2.2*f),sw=(.7*Math.max(f,.6)).toFixed(2);
  return`<pattern id="${pre}${m}" patternUnits="userSpaceOnUse" width="${a}" height="${a}" patternTransform="rotate(${h.w||0})"><rect width="${a}" height="${a}" fill="${h.g}"/><line x1="0" y1="0" x2="${h.m==='quer'?a:0}" y2="${h.m==='quer'?0:a}" stroke="${h.s}" stroke-width="${sw}"/>${h.m==='kreuz'?`<line x1="0" y1="0" x2="${a}" y2="0" stroke="${h.s}" stroke-width="${sw}"/>`:''}</pattern>`}).join('')}
// mod:btypen – kleines Schichtbild je Typ in der Liste (Wand: Schichten nebeneinander, innen links; Decke/Dach: übereinander)
function strip(d){const W=46,Hh=d.cat==='wand'?16:24,T=sumT(d)||.1,wand=d.cat==='wand';let o=`<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" data-tystrip="${esc(d.k)}" aria-hidden="true">`,x=.5;
 const L=wand?W-1:Hh-1,min=1.2,ts=d.ly.map(l=>Math.max(min,(+l[1]||0)/T*L)),sc=L/ts.reduce((s,t)=>s+t,0);
 d.ly.forEach((l,i)=>{const t=ts[i]*sc;o+=wand?`<rect x="${x.toFixed(2)}" y=".5" width="${t.toFixed(2)}" height="${Hh-1}" fill="${patOf(l[0],'tys_')}" stroke="#222" stroke-width="${lwOf(l)==='dick'?.9:.45}"/>`:`<rect x=".5" y="${x.toFixed(2)}" width="${W-1}" height="${t.toFixed(2)}" fill="${patOf(l[0],'tys_')}" stroke="#222" stroke-width="${lwOf(l)==='dick'?.9:.45}"/>`;x+=t});
 return o+'</svg>'}
function prev(d){const wand=d.cat==='wand',T=sumT(d),k=Math.min(wand?380/Math.max(T,.1):260,wand?900:400);let o='',x=10;
 const pat=m=>patOf(m,'typ_');
 o+=`<defs>${pdefs('typ_',1)}</defs>`;
 for(const l of d.ly){const t=Math.max(+l[1]*k,.8),sw=LWN[lwOf(l)]*2.4;o+=wand?`<rect x="${x.toFixed(1)}" y="8" width="${t.toFixed(1)}" height="50" fill="${pat(l[0])}" stroke="#111" stroke-width="${sw}"/>`:`<rect x="10" y="${x.toFixed(1)}" width="300" height="${t.toFixed(1)}" fill="${pat(l[0])}" stroke="#111" stroke-width="${sw}"/>`;x+=t}
 return o}
const mutable=k=>{const p=proj();if(!p[k])p[k]=clone(get(k));return p[k]};
function newKey(cat){const pre={wand:'PW',decke:'PD',dach:'PA',unter:'PU'}[cat];let n=1;const A=all();while(A[pre+n]||C.WT[pre+n])n++;return pre+n}
function changed(msg){sync();C.commit();if(msg)C.say(msg);drawDlg()}
function onClick(e){const b=e.target.closest('button,[data-tk]');if(!b)return;const A=all();
 if(b.dataset.tc){CCAT=b.dataset.tc;CUR=null;drawDlg();return}
 if(b.dataset.tk){CUR=b.dataset.tk;drawDlg();return}
 const a=b.dataset.ta,la=b.dataset.la;
 if(a==='zu')return closeEd();
 if((a==='exp'||a==='imp'||a==='buero')&&!admin())return C.say('Bürovorgaben ändert nur die Administration.');// mod:btypen
 if(a==='exp')return exportJSON();
 if(a==='imp'){const f=DLG.querySelector('#tyFile');f.onchange=()=>{const fi=f.files[0];if(fi)fi.text().then(importJSON)};f.click();return}
 if(a==='neu'){const k=newKey(CCAT),g=GRS[CCAT][0];const ly=CCAT==='wand'?[['mauer',.15,'Backstein']]:CCAT==='unter'?[['andere',.025,'Gipskarton']]:[...clone(A12),['beton',.25,'Stahlbeton']];
  proj()[k]={k,cat:CCAT,gr:g,kurz:'Neu '+k.slice(2),name:'Neuer Typ',ly,...(CCAT==='wand'?{putz:[.01,.01]}:{}),...(CCAT==='unter'?{hang:.1,raster:0}:{})};CUR=k;return changed('Neuer Typ '+k+' angelegt – Name und Schichten anpassen.')}
 const d=CUR&&A[CUR];if(!d)return;
 if(a==='dup'){const k=newKey(d.cat),c=clone(d);c.k=k;c.name=d.name+' (Kopie)';c.kurz=d.kurz+'*';proj()[k]=c;CUR=k;return changed('Typ dupliziert: '+c.kurz+'.')}
 if(a==='reset'){delete proj()[d.k];return changed('Typ '+d.kurz+' auf die Vorgabe zurückgesetzt.')}
 if(a==='del'){if(used(d.k))return C.say('Typ ist verwendet und kann nicht gelöscht werden.');delete proj()[d.k];CUR=null;return changed('Typ gelöscht.')}
 if(a==='buero'){alsBuero(d.k);return changed('Als Bürostandard gespeichert: '+d.kurz+' – gilt für alle Projekte'+(C.bueroStd&&C.bueroStd.stand.zentral?' und an jedem PC (BAUZENTRO).':' in diesem Browser.'))}
 if(a==='setw'){const ws=wallsOf(C.sel);return setWallType(ws,d.k)}
 if(a==='lyadd'){const x=mutable(d.k);x.ly.push(d.cat==='wand'?['daemm',.05,'Wärmedämmung']:['daemm',.02,'Dämmung']);return changed()}
 if(la){const i=+b.closest('[data-li]').dataset.li,x=mutable(d.k);
  if(la==='up'&&i>0)[x.ly[i-1],x.ly[i]]=[x.ly[i],x.ly[i-1]];if(la==='dn'&&i<x.ly.length-1)[x.ly[i+1],x.ly[i]]=[x.ly[i],x.ly[i+1]];if(la==='del'&&x.ly.length>1)x.ly.splice(i,1);return changed()}}
function onChange(e){const t=e.target,f=t.dataset.f;if(!f||!CUR)return;const x=mutable(CUR),v=t.value,num=parseFloat(String(v).replace(',','.'));
 const tr=t.closest('[data-li]');
 if(tr){const l=x.ly[+tr.dataset.li];if(f==='m')l[0]=v;if(f==='n')l[2]=v||undefined;if(f==='t'&&isFinite(num)&&num>0)l[1]=Math.round(num*10)/1000;
  if(f==='fn'){while(l.length<4)l.push(undefined);l[3]=v}if(f==='lw'){while(l.length<5)l.push(undefined);l[4]=v}return changed()}
 if(f==='name'||f==='kurz'){if(v.trim())x[f]=v.trim()}if(f==='gr')x.gr=v;
 if((f==='pi'||f==='pa')&&isFinite(num)){x.putz=(x.putz||[0,0]).slice();x.putz[f==='pi'?0:1]=Math.max(0,num/100)}
 if(f==='hang'&&isFinite(num))x.hang=Math.max(0,num/100);if(f==='raster'&&isFinite(num))x.raster=Math.max(0,num);
 changed()}
function exportJSON(){const A=all(),data={format:'faag-typen',version:1,datum:new Date().toISOString().slice(0,10),typen:Object.values(A)};
 C.dl('bauteiltypen.json',JSON.stringify(data,null,1),'application/json').then(ok=>{if(ok)C.say(data.typen.length+' Bauteiltypen exportiert (bauteiltypen.json).')})}// mod:artif – über dl()
function importJSON(txt){if(!admin()){C.say('Bürovorgaben importieren: nur für Administratoren.');return 0}let d;// mod:btypen
 try{d=JSON.parse(txt)}catch(e){return C.say('Datei ist kein gültiges JSON.')}
 const L=Array.isArray(d)?d:d&&Array.isArray(d.typen)?d.typen:null;if(!L)return C.say('Keine Bauteiltypen in der Datei (erwartet {format:"faag-typen", typen:[…]}).');
 const o=office();let n=0;for(const x of L){if(!x||!x.k||!CAT[x.cat]||!Array.isArray(x.ly)||!x.ly.length)continue;if(!x.ly.every(l=>Array.isArray(l)&&C.HATCH[l[0]]&&+l[1]>0))continue;
  const B=BUILTIN.find(q=>q.k===x.k);if(B&&JSON.stringify(B)===JSON.stringify(x))continue;o[x.k]=clone(x);n++}
 setOffice(o);changed(n+' Bürovorgabe'+(n===1?'':'n')+' importiert.');return n}
// Beschriftung Boden im Schnitt (mod/details.js): Schichten unter dem Bodenaufbau
function floor(li){const M=C.M,lv=M.levels[li];if(!lv)return[];if(li===0){const d=get((M.bp&&M.bp.dt)||defBp()||'');/* ohne gewählten Typ: Bürostandard BP 25 (mit XPS), Christian 25.12.2026 «Text zeigt alle Schichten» */if(d){const p=parts(d);return[[p.trag[2]||'Bodenplatte Beton',+p.trag[1]],...p.unten.map(l=>[l[2]||C.MATNAME[l[0]],+l[1]])]}return[['Bodenplatte Beton',(M.bp&&+M.bp.d)||.25]]}
 const lo=M.levels[li-1],d=lo.dt&&get(lo.dt);if(d){const p=parts(d);return[['Betondecke',+p.trag[1]],...p.unten.map(l=>[l[2]||C.MATNAME[l[0]],+l[1]])]}return[['Betondecke',DK(lo)]]}
// wie weit Schichten unter der Decke und Untersichten in das Geschoss reichen (für Beschriftungen)
function tiefe(lv){let t=unterDeck(lv);for(const r of C.M.rooms)if(r.lv===lv.id&&r.us&&get(r.us))t=Math.max(t,ukRoh(lv)+unterDeck(lv)-ukUnter(r)-0);return t}
/* mod:aufbautext Bodenaufbau im Schnitt als Text eintippen (Christian 25.12.2026: «Unterlagsboden, Trittschalldämmung, Wärmedämmung rauslöschen
   und beim Zementüberzug einfach 3 cm anschreiben und dann sollte es eigentlich auch gerade im Plan anpassen»). Zeilen von oben nach unten,
   je Zeile Schicht und Stärke in mm. Auf der Bodenplatte frei (OK FB bleibt, die Platte rückt), über Decken bleibt der Bodenaufbau total FA. */
const matRate=n=>{const t=(n||'').toLowerCase();return /zement|überzug|ueberzug|unterlags|anhydrit|estrich/.test(t)?'ub':/xps|eps|pur|pir|dämm|daemm|steinwolle|glaswolle|trittschall/.test(t)?'daemm':/kies|schotter|sicker/.test(t)?'kies':/abdicht|folie|bitumen|dampf/.test(t)?'abd':/beton/.test(t)?'beton':/parkett|holz|laminat/.test(t)?'holz':/backstein|mauer/.test(t)?'mauer':'andere'};
const BELW=/^(belag|parkett|platten|zementüberzug|laminat|naturstein|teppich|linoleum|hartbeton)/i;
function aufText(li,lines,orig){const OR=new Set((orig||[]).map(x=>String(x).trim().replace(/[\s:]+\d+(?:[.,]\d+)?\s*(mm|cm)?\s*$/,'').trim()));const M=C.M,lv=M.levels[li];if(!lv)return{err:'Geschoss fehlt.'};
 const k=li===0?((M.bp&&M.bp.dt)||defBp()):(M.levels[li-1].dt||defDt(M.levels[li-1])),d=k&&get(k);if(!d)return{err:'Kein Aufbau gefunden.'};
 const P0=lines.map(x=>String(x).trim()).filter(Boolean).map(x=>{const m=x.match(/^(.*?)[\s:]+(\d+(?:[.,]\d+)?)\s*(mm|cm)?\s*$/);if(!m)return{bad:x};const v=parseFloat(m[2].replace(',','.'));return{n:m[1].trim(),t:m[3]==='cm'?v/100:v/1000}});
 const bad=P0.find(q=>q.bad);if(bad)return{err:`«${bad.bad}»: bitte Schicht und Stärke in mm, z. B. «Zementüberzug 30».`};
 let L=P0;/* mod:unterbau Kies und Magerbeton gehören nicht zum Typ: Werte unter Bodenplatte (M.bp.kies/mb) */const UBX={};if(li===0)L=L.filter(q=>{if(/^kies/i.test(q.n)){UBX.kies=q.t;return false}if(/^magerbeton|^sauberkeit/i.test(q.n)){UBX.mb=q.t;return false}return true});
 if(li>0&&L.length&&/^weissputz/i.test(L[L.length-1].n)&&!parts(d).unten.some(l=>/putz/i.test(l[2]||'')))L=L.slice(0,-1);
 const ti=L.findIndex(q=>/bodenplatte|betondecke|beton\s*decke|stahlbeton|^beton\b/i.test(q.n)&&!/mager/i.test(q.n));if(ti<0)return{err:li===0?'Die Bodenplatte (Zeile «Bodenplatte Beton …») muss bleiben.':'Die Betondecke muss bleiben.'};
 const p=parts(d),nm=l=>(l[2]||C.MATNAME[l[0]]||'').toLowerCase(),frei=[...p.oben,...p.unten];
 const finde=(q,pool)=>{const t=q.n.toLowerCase();let i=pool.findIndex(l=>nm(l)===t);if(i<0)i=pool.findIndex(l=>{const a=nm(l).split(/[\s(/]/)[0];return a.length>3&&t.startsWith(a)});if(i<0&&BELW.test(q.n))i=pool.findIndex(l=>/^(boden)?belag/i.test(l[2]||''));return i<0?null:pool.splice(i,1)[0]};
 const neu=(q,lage)=>{const o=finde(q,frei);if(o){const l=o.slice();l[1]=Math.round(q.t*1e4)/1e4;if(!/^(boden)?belag/i.test(l[2]||''))l[2]=q.n;else if(!OR.has(q.n)){l[2]=q.n;const m=matRate(q.n);if(m!=='andere')l[0]=m}/* Belag umbenannt (z. B. Zementüberzug im UG): gilt fest */return l}const m=matRate(q.n);return[m,Math.round(q.t*1e4)/1e4,q.n,m==='beton'?'aufbau':undefined].filter((x,i)=>i<3||x!==undefined)};
 const ob=L.slice(0,ti).map(q=>neu(q,'o')),tr=p.trag.slice();tr[1]=Math.round(L[ti].t*1e4)/1e4;tr[2]=L[ti].n;tr[3]='trag';const un=L.slice(ti+1).map(q=>neu(q,'u'));
 if(!ob.length)return{err:'Mindestens eine Schicht über der '+(li===0?'Bodenplatte':'Decke')+' (z. B. «Zementüberzug 30»).'};
 const tot=ob.reduce((a,l)=>a+ +l[1],0);if(li>0&&Math.abs(tot-C.FA)>.0005)return{err:`Bodenaufbau über der Decke muss total ${cm1(C.FA)} cm bleiben (Grundlagen), eingetippt ${cm1(tot)} cm.`};
 if(!(tr[1]>=.1))return{err:'Tragende Schicht unter 10 cm geht nicht.'};
 const n=JSON.parse(JSON.stringify(d));n.ly=[...ob,tr,...un];const P=proj();P[k]=n;
 if(li===0){M.bp=Object.assign({d:.25,xps:.12},M.bp||{});M.bp.dt=k;if('kies' in UBX)M.bp.kies=UBX.kies;if('mb' in UBX){M.bp.mb=UBX.mb;try{const g=C.GEL&&C.GEL.G&&C.GEL.G();if(g&&g.aushub)g.aushub.mb=UBX.mb}catch(e){}}if(!('kies' in UBX)&&lines.length&&!lines.some(x=>/kies/i.test(x))&&(orig||[]).some(x=>/kies/i.test(x)))M.bp.kies=0;if(!('mb' in UBX)&&(orig||[]).some(x=>/magerbeton/i.test(x))&&!lines.some(x=>/magerbeton/i.test(x)))M.bp.mb=0}else if(!M.levels[li-1].dt)M.levels[li-1].dt=k;sync();
 return{msg:`${li===0?'Boden auf der Bodenplatte':'Boden '+lv.name}: ${ob.map(l=>(l[2]||C.MATNAME[l[0]])+' '+Math.round(l[1]*1000)).join(', ')}${li===0?` (${cm1(tot)} cm, OK fertig Boden bleibt, Bodenplatte liegt jetzt ${C.kote?C.kote(lv.z-tot):(lv.z-tot).toFixed(2)})`:''}. Gilt im ganzen Projekt, Ctrl+Z holt zurück.`}}
C.typen={aufText,parts,floor,tiefe,all,get,open:openEd,close:closeEd,mengen,importJSON,exportJSON,apply,sync,ukUnter,BUILTIN,BKEY,GR,GRS};

/* ---------- Leiste, Befehle ---------- */
C.RB&&C.RB.extra.push(()=>({tab:'Ändern',group:'Typen',icon:'<rect x="3" y="4" width="18" height="16"/><path d="M3 8h18M3 12h18M3 16h18M9 4v16" opacity=".6"/>',label:'Bauteiltypen',title:'Bauteiltypen: Wand-, Decken-, Dach- und Untersichtstypen bearbeiten',run(){openEd(C.sel&&C.kindOf(C.sel)==='wall'?(C.findAny(C.sel)||{}).type:null)},on:()=>!!DLG}));
H.commands.push(s=>{if(/^(bauteil)?typen$|^typ(en)?[- ]?editor$|^wandtypen bearbeiten$/.test(s))return openEd(C.sel&&C.kindOf(C.sel)==='wall'?(C.findAny(C.sel)||{}).type:null);
 let m=s.match(/^decke\s+typ\s+(\S+)/);if(m){const d=Object.values(all()).find(x=>x.cat==='decke'&&(x.k.toLowerCase()===m[1]||x.kurz.toLowerCase().replace(/\s+/g,'')===m[1]));if(!d)return'Deckentyp nicht gefunden.';const lv=C.lvOf(C.M.cur);lv.dt=d.k;sync();C.commit();return'Decke über '+lv.name+': '+d.name+'.'}
 return null});
H.keys.push(e=>{if(e.key==='Escape'&&DLG){closeEd();return true}return false});
