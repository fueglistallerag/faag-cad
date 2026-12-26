// mod:ki – KI-Befehl mit Vorschau, Büro-Skills (Bürostandards), Grundriss-Vorschläge aus Volumen
// 1) Befehle, die das Modell ändern, laufen zuerst als Probe: Plan «Ich werde: …», Geistbild im Grundriss, dann «Ausführen»/«Abbrechen».
//    Jeder KI-Schritt ist ein eigener Rückgängig-Schritt mit Bezeichnung, Verlauf unter Grundlagen › Verlauf.
// 2) Bürostandards in Klartext (Titel, Bereich, Text), lokal gespeichert, Export/Import JSON/Markdown; Zeilen «Name = Wert» als Voreinstellung.
// 3) Grundriss-Vorschläge: Fussabdruck + Raumprogramm → 3–5 Varianten, «Übernehmen» legt eine Variante im Variantensystem an.
const C=window.CAD;
const $=s=>document.querySelector(s);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]);
const nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]};
const fm=x=>(Math.round(x*100)/100).toFixed(2),cm=x=>Math.round(x*100),r2=x=>Math.round(x*1000)/1000;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=s=>parseFloat(String(s).replace(',','.'));
const area=r=>(r[2]-r[0])*(r[3]-r[1]);

/* ================= Optionen, Speicher ================= */
const OK_='bzcad-ki-opt',SK_='bzcad-ki-skills-v1';
let OPT={preview:true};try{Object.assign(OPT,JSON.parse(localStorage.getItem(OK_)||'{}'),{preview:true}/* mod:spalte Vorschau immer an */)}catch(e){}
const saveOpt=()=>{try{localStorage.setItem(OK_,JSON.stringify(OPT))}catch(e){}};

/* ================= Büro-Skills ================= */
const BEREICHE=['Allgemein','Wände','Fenster','Türen','Vermassung','Darstellung','Plan','Raum','Grundriss'];
const START=[
 {titel:'Fensterlage',bereich:'Fenster',text:'Fenster aussen Mauerwerk bündig mit 8–10 cm Anschlag, die Dämmung überdeckt den Rahmen.\nFensterlage = aussen Mauerwerk bündig\nAnschlag = 8 cm'},
 {titel:'Bodenaufbau',bereich:'Raum',text:'Bodenaufbau 12 cm (Platten/Parkett 15 / UB Anhydrit 65 / TS 20 / WD 20 mm) gehört zum Raum und endet an jeder Wand.\nBodenaufbau = 11 cm'},
 {titel:'Fensterbeschriftung',bereich:'Plan',text:'Fensterbeschriftung je Fassade auf einer Linie.'},
 {titel:'Nummerierung',bereich:'Türen',text:'Tür- und Fensternummern im Uhrzeigersinn ab Norden, je Geschoss.'}];
// mod:btypen (Christian 17.12.2026: «das ist Basics, das muss auch das Programm können, das muss nicht ein Bürostandard sein»):
// Grundregeln gelten fest im Programm und stehen nicht mehr in den Bürostandards. Unveränderte alte Einträge werden beim Laden entfernt.
const GRUND={'Mauerecken':'Mauerecken rechtwinklig gestossen. Die Dämmung läuft durchgehend um die Ecke, keine Wärmebrücke.',
 'Baueingabe':'Baueingabe 1:100: bestehende Wände schwarz, neue rot, Abbruch gelb.',
 'Vermassung':'Vermasst wird im Rohmass nach SIA 400 (Backstein 12.5, nicht 14.5). Der Putz ist erst im Detail 1:20 sichtbar. Aussen drei Massketten (Öffnungen, Vorsprünge, Gesamt), innen lichte Masse.',
 'Grundriss-Regeln':'Nasszellen übereinander oder an einem gemeinsamen Schacht. Jedes Zimmer mit Fenster, Fensterfläche mindestens 1/10 der Bodenfläche. Zimmer über den Gang erschlossen.\nGangbreite = 120 cm\nZimmer min = 10 m2\nFensterfläche = 1/10'};
const GRUNDREGELN=['Mauerecken rechtwinklig gestossen, die Dämmung läuft durchgehend um die Ecke (keine Wärmebrücke)','Rohmass nach SIA 400: Putz erst ab 1:20 gezeichnet','Baueingabe-Farben nach SIA 400: Bestand schwarz, Neu rot, Abbruch gelb'];
C.GRUNDREGELN=GRUNDREGELN;
let SKILLS=[];
function skLoad(){try{const s=JSON.parse(localStorage.getItem(SK_)||'null');if(Array.isArray(s)){SKILLS=s.filter(x=>!(x&&GRUND[x.titel]!=null&&String(x.text).trim()===GRUND[x.titel]));if(SKILLS.length!==s.length)try{localStorage.setItem(SK_,JSON.stringify(SKILLS))}catch(e){}return}}catch(e){}/* mod:btypen */SKILLS=START.map((s,i)=>({id:'SK'+(i+1),...s}))}
function skSave(){try{localStorage.setItem(SK_,JSON.stringify(SKILLS))}catch(e){}skApply()}
const skId=()=>{let n=1;while(SKILLS.some(s=>s.id==='SK'+n))n++;return 'SK'+n};

// Voreinstellungen aus den Parameter-Zeilen
const GEN0={cw:1.2,minZ:10,ratio:0.1,outer:'AW36',inner:'IW15'};let GEN={...GEN0};
const DEF={lage:null,mat:null};let ORIG=null;
function wtOf(v){const t=v.toLowerCase().replace(/\s+/g,'');for(const [k,w] of Object.entries(C.WT))if(t===k.toLowerCase()||t===w.kurz.toLowerCase().replace(/\s+/g,''))return k;
 for(const [k,w] of Object.entries(C.WT))if(w.name.toLowerCase().replace(/\s+/g,'').includes(t))return k;return null}
function valCm(v){const m=String(v).match(/(-?\d+(?:[.,]\d+)?)\s*(mm|cm|m)?/);if(!m)return null;const x=num(m[1]);return m[2]==='mm'?x/10:m[2]==='m'?x*100:x}
function params(text){const out=[];for(const ln of String(text||'').split('\n')){const m=ln.match(/^\s*[-•*]?\s*([A-Za-zÄÖÜäöüß][^=]{0,40}?)\s*=\s*(.+?)\s*$/);if(m)out.push({k:m[1].trim(),v:m[2].trim()})}return out}
// liefert [Status, angewandt?]
function applyParam(k,v,dry){const key=k.toLowerCase();let x;
 if(/anschlag/.test(key)){x=valCm(v);return x==null?['Wert nicht erkannt',false]:Math.abs(x-8)<0.6?['stimmt mit dem Kern überein (8 cm)',true]:['Hinweis: der Kern zeichnet 8 cm, Wert nur für Claude',false]}
 if(/fensterlage|^lage$/.test(key)){x=/innen/i.test(v)?'innen':/dämm|daemm/i.test(v)?'daemm':/mauer|mw/i.test(v)?'mw':null;if(!x)return['Wert nicht erkannt (aussen Mauerwerk bündig / innen bündig / aussen Dämmung bündig)',false];if(!dry)DEF.lage=x;return['neue Fenster: '+C.LAGE[x],true]}
 if(/fenstermaterial|^material$/.test(key)){x=C.FMAT.find(f=>f.toLowerCase()===v.toLowerCase().trim());if(!x)return['Material nicht erkannt ('+C.FMAT.join(', ')+')',false];if(!dry)DEF.mat=x;return['neue Fenster: '+x,true]}
 if(/brüstung|bruestung/.test(key)){x=valCm(v);if(x==null)return['Wert nicht erkannt',false];if(!dry)C.FTPL.forEach((t,i)=>{if(ORIG.sill[i]>0.7&&ORIG.sill[i]<1.0)t.sill=x/100});return['Fenster-Vorlagen: Brüstung '+Math.round(x)+' cm',true]}
 if(/türbreite|tuerbreite|innentür/.test(key)){x=valCm(v);const t=x&&C.TTPL.find(t=>Math.abs(t.w*100-x)<1);if(!t)return['keine Tür-Vorlage mit '+v,false];if(!dry)C.ttpl=t.id;return['Tür-Vorlage '+t.name,true]}
 if(/aussenwand/.test(key)){x=wtOf(v);if(!x)return['Wandtyp nicht erkannt',false];if(!dry)GEN.outer=x;return['Grundriss-Vorschläge: '+C.WT[x].kurz,true]}
 if(/innenwand/.test(key)){x=wtOf(v);if(!x)return['Wandtyp nicht erkannt',false];if(!dry)GEN.inner=x;return['Grundriss-Vorschläge: '+C.WT[x].kurz,true]}
 if(/wandtyp/.test(key)){x=wtOf(v);if(!x)return['Wandtyp nicht erkannt',false];if(!dry)C.wtype=x;return['Werkzeug Wand: '+C.WT[x].kurz,true]}
 if(/treppenbreite/.test(key)){x=valCm(v);if(!x)return['Wert nicht erkannt',false];if(!dry)C.stW=x/100;return['Treppe '+Math.round(x)+' cm breit',true]}
 if(/gangbreite|korridor/.test(key)){x=valCm(v);if(!x)return['Wert nicht erkannt',false];if(!dry)GEN.cw=x/100;return['Grundriss-Vorschläge: Gang '+Math.round(x)+' cm',true]}
 if(/zimmer/.test(key)){x=num(v);if(!(x>0))return['Wert nicht erkannt',false];if(!dry)GEN.minZ=x;return['Grundriss-Vorschläge: Zimmer mind. '+x+' m²',true]}
 if(/fensterfläche|fensterflaeche|belichtung/.test(key)){const f=v.match(/(\d+)\s*\/\s*(\d+)/);x=f?+f[1]/+f[2]:/%/.test(v)?num(v)/100:num(v);if(!(x>0&&x<1))return['Wert nicht erkannt (z.B. 1/10)',false];if(!dry)GEN.ratio=x;return['Grundriss-Vorschläge: Fenster ≥ '+Math.round(x*100)+' % der Bodenfläche',true]}
 if(/massstab/.test(key)){x=+(v.match(/(50|100)/)||[])[1];if(!x)return['nur 1:50 oder 1:100',false];if(!dry)C.setScale(x);return['Massstab 1:'+x,true]}
 if(/bodenaufbau/.test(key)){x=valCm(v);return x!=null&&Math.abs(x-(C.FA||.12)*100)<0.6?['stimmt mit dem Kern überein ('+Math.round((C.FA||.12)*1000)/10+' cm)',true]:['Hinweis: der Kern rechnet '+Math.round((C.FA||.12)*1000)/10+' cm, Wert nur für Claude',false]}
 return['nur für Claude (keine feste Voreinstellung)',false]}
function skApply(){if(!ORIG)return;GEN={...GEN0};DEF.lage=null;DEF.mat=null;C.FTPL.forEach((t,i)=>t.sill=ORIG.sill[i]);
 for(const s of SKILLS)for(const p of params(s.text))try{applyParam(p.k,p.v,false)}catch(e){console.error(e)}}
function skText(){return SKILLS.map(s=>`- [${s.bereich}] ${s.titel}: ${s.text.replace(/\n+/g,' · ')}`).join('\n')}
function skMd(){return '# Bürostandards\n\n'+SKILLS.map(s=>`## ${s.titel}\n_Bereich: ${s.bereich}_\n\n${s.text}\n`).join('\n')}
function skFromMd(t){const out=[];let cur=null;for(const ln of t.split(/\r?\n/)){const h=ln.match(/^##\s+(.+)$/);if(h){cur={titel:h[1].trim(),bereich:'Allgemein',text:''};out.push(cur);continue}if(!cur)continue;const b=ln.match(/^_Bereich:\s*(.+?)_\s*$/);if(b){cur.bereich=b[1].trim();continue}cur.text+=(cur.text?'\n':'')+ln}
 out.forEach(s=>s.text=s.text.trim());return out.filter(s=>s.titel)}
function skImport(text,name){let list=null;
 if(/\.json$/i.test(name||'')||/^\s*[\[{]/.test(text)){try{const j=JSON.parse(text);list=Array.isArray(j)?j:j.skills||j.standards}catch(e){return 'Datei ist kein gültiges JSON.'}}
 else list=skFromMd(text);
 if(!Array.isArray(list)||!list.length)return 'Keine Bürostandards in der Datei gefunden.';
 let n=0,u=0;for(const x of list){const s={titel:String(x.titel||x.title||'').trim(),bereich:String(x.bereich||x.area||'Allgemein'),text:String(x.text||'')};if(!s.titel)continue;const ex=SKILLS.find(k=>k.titel.toLowerCase()===s.titel.toLowerCase());if(ex){Object.assign(ex,s);u++}else{SKILLS.push({id:skId(),...s});n++}}
 skSave();return `${n} neu, ${u} aktualisiert.`}

/* ================= KI-Befehl mit Vorschau ================= */
let ZULETZT=null;// mod:kimass zuletzt ausgeführter Schritt, Knopf «Rückgängig» bleibt stehen
let PEND=null,BUSY=false,DRY=0,RUN=null;const HIST=[];
let DOWN=false;for(const [e,v] of [['pointerdown',true],['pointerup',false],['pointercancel',false]])window.addEventListener(e,()=>{DOWN=v},true);window.addEventListener('blur',()=>{DOWN=false});
const frei=()=>new Promise(r=>{const f=()=>DOWN?setTimeout(f,60):r();f()});// Schritte der KI warten, solange die Person etwas zieht
/* Verlauf der Aufträge je Projekt, nur in diesem Browser (Christian 26.12.2026: «sehe ich einen Verlauf?») */
let LOG=null,LOGK='';const logKey=()=>'bzcad-ki-verlauf:'+(C.M&&C.M.projId||'');
function logs(){const k=logKey();if(!LOG||LOGK!==k){LOGK=k;try{LOG=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){LOG=[]}if(!Array.isArray(LOG))LOG=[];for(const l of LOG)if(l.erg==='vorschau')l.erg='offen'}return LOG}
function logSp(){try{localStorage.setItem(LOGK,JSON.stringify(logs().slice(0,50),(k,v)=>k==='h'?undefined:v))}catch(e){}histUI()}
function buch(q,erg,text,x={}){const L=logs(),l={t:Date.now(),q,erg,text:String(text||'').replace(/\*\*/g,'').slice(0,600),...x};L.unshift(l);if(L.length>50)L.length=50;logSp();return l}
const mmss=ms=>{const t=Math.round(ms/1000);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const KN={walls:['Wand','Wände'],rooms:['Raum','Räume'],stairs:['Treppe','Treppen'],dims:['Masskette','Massketten'],texts:['Text','Texte'],kamine:['Kamin','Kamine'],fenster:['Fenster','Fenster'],tuer:['Tür','Türen']};
const kinds=()=>C.KINDS.concat(['kamine']);
const clone=x=>JSON.parse(JSON.stringify(x));
function viewState(){const M=C.M,o={};for(const k of C.KINDS)o[k]=clone(M[k]||[]);o.kamine=clone(M.kamine||[]);o.roof=JSON.stringify(M.roof||null);o.levels=JSON.stringify(M.levels||[]);return o}
const storeKey=()=>{const M=C.M;return JSON.stringify([C.KINDS.map(k=>(M.store&&M.store[k])||M[k]||[]),M.kamine||[],M.roof||null,M.levels||[]])};
function capture(){return{proj:C.M.projId,av:C.M.av,pv:C.M.pv,sk:storeKey(),snap:C.snap(),last:C.lastSnap,undo:C.undoS.slice(),redo:C.redoS.slice(),view:viewState(),sel:C.sel}}
function restore(st){C.setModel(JSON.parse(st.snap));C.undoS=st.undo;C.redoS=st.redo;C.lastSnap=st.last;C.sel=null;C.VER=C.VER+1;C.save()}
function kn(k,e){if(k==='open')return KN[e.kind]||['Öffnung','Öffnungen'];const x=C.XK.find(x=>x.k===k);return KN[k]||(x?[x.name,x.name]:['Bauteil','Bauteile'])}
function desc(k,e){try{
 if(k==='walls')return (C.WT[e.type]?C.WT[e.type].kurz:'Wand')+', '+fm(len(sub(e.b,e.a)))+' m';
 if(k==='rooms')return '«'+e.name+'» '+Math.abs(C.polyArea(e.poly)).toFixed(1)+' m²';
 if(k==='open')return (e.nr?e.nr+' ':'')+cm(e.w)+'/'+cm(e.h);
 if(k==='stairs')return 'Breite '+cm(e.w)+' cm';
 if(k==='texts')return '«'+(e.txt||e.t||'')+'»';
 if(k==='kamine')return cm(e.b)+'/'+cm(e.t);
 }catch(e){}return e.id}
const FLD={w:'Breite',h:'Höhe',sill:'Brüstung',mat:'Material',lage:'Lage',type:'Wandtyp',name:'Name',nutz:'Nutzung',a:'Lage',b:'Lage',t:'Lage',poly:'Form',ph:'Phase',ab:'Abbruch',hinge:'Anschlag',swing:'Aufgehen',dir:'Richtung',g:'Auftritt',nr:'Nummer',ok:'Höhe'};
function diff(A,B){const d={add:[],del:[],chg:[],roof:A.roof!==B.roof,levels:A.levels!==B.levels};
 for(const k of kinds()){const a=new Map((A[k]||[]).map(e=>[e.id,e])),b=new Map((B[k]||[]).map(e=>[e.id,e]));
  for(const [id,e] of b){if(!a.has(id))d.add.push([k,e]);else if(JSON.stringify(a.get(id))!==JSON.stringify(e))d.chg.push([k,e,a.get(id)])}
  for(const [id,e] of a)if(!b.has(id))d.del.push([k,e])}
 d.any=d.add.length+d.del.length+d.chg.length>0||d.roof||d.levels;return d}
function groups(list){const g=new Map();for(const it of list){const n=kn(it[0],it[1]);const key=n[0];if(!g.has(key))g.set(key,{n,items:[]});g.get(key).items.push(it)}return[...g.values()]}
const cnt=(n,c)=>c===1?(['Wand','Masskette','Treppe','Tür'].includes(n[0])?'eine '+n[0]:n[0]==='Fenster'||n[0]==='Text'?'ein '+n[0]:'einen '+n[0]):c+' '+n[1];
function steps(d,B){const out=[],VERB={add:['zeichnen','setzen'],del:'löschen',chg:'ändern'};
 for(const g of groups(d.add)){const v=g.n[0]==='Wand'?'zeichnen':g.n[0]==='Raum'?'anlegen':'setzen';out.push(cnt(g.n,g.items.length)[0].toUpperCase()+cnt(g.n,g.items.length).slice(1)+' '+v+': '+g.items.slice(0,4).map(it=>desc(it[0],it[1])).join(' · ')+(g.items.length>4?' …':''))}
 for(const g of groups(d.chg)){const f=new Set();g.items.forEach(([k,e,o])=>Object.keys({...e,...o}).forEach(x=>{if(JSON.stringify(e[x])!==JSON.stringify(o[x])&&FLD[x])f.add(FLD[x])}));
  const one=g.items.length===1?g.items[0]:null;let det='';if(one){const [k,e,o]=one;const ch=[];for(const x of ['w','h','sill'])if(e[x]!==o[x]&&e[x]!=null)ch.push(FLD[x]+' '+cm(o[x])+' → '+cm(e[x])+' cm');for(const x of ['mat','name','nutz','type'])if(e[x]!==o[x]&&e[x]!=null)ch.push(FLD[x]+' '+(x==='type'&&C.WT[e[x]]?C.WT[e[x]].kurz:e[x]));if(e.ab&&!o.ab)ch.push('als Abbruch');det=ch.join(', ')}
  out.push(cnt(g.n,g.items.length)[0].toUpperCase()+cnt(g.n,g.items.length).slice(1)+' ändern'+(det?': '+det:f.size?' ('+[...f].join(', ')+')':''))}
 for(const g of groups(d.del))out.push(cnt(g.n,g.items.length)[0].toUpperCase()+cnt(g.n,g.items.length).slice(1)+' löschen: '+g.items.slice(0,4).map(it=>desc(it[0],it[1])).join(' · ')+(g.items.length>4?' …':''));
 if(d.roof){const R=C.M.roof||{};out.push('Dach einstellen');}
 if(d.levels)out.push('Geschosse anpassen');
 return out}
function labelOf(d){const p=[];const PART={add:{Wand:'gezeichnet',Raum:'angelegt'},del:'gelöscht',chg:'geändert'};
 for(const g of groups(d.add))p.push(g.items.length+' '+(g.items.length===1?g.n[0]:g.n[1])+' '+(PART.add[g.n[0]]||'gesetzt'));
 for(const g of groups(d.chg))p.push(g.items.length+' '+(g.items.length===1?g.n[0]:g.n[1])+' geändert');
 for(const g of groups(d.del))p.push(g.items.length+' '+(g.items.length===1?g.n[0]:g.n[1])+' gelöscht');
 if(d.roof)p.push('Dach geändert');if(d.levels)p.push('Geschosse geändert');
 return 'KI: '+(p.slice(0,3).join(', ')||'Änderung')}

const EXEMPT=/^(rückgängig|zurück|undo|wiederholen|redo|ja|nein|ausführen|abbrechen|ok|los)$/;
const norm=q=>q.toLowerCase().trim().replace(/^(bauzentro|claude|hey bauzentro|hallo bauzentro)[,:]?\s*/,'').replace(/[.!?]+$/,'');
async function hookRun(q){
 const s=norm(q);
 if(PEND){if(/^(ja|ok|ausführen|los|mach( es)?|übernehmen)$/.test(s)){execPend();return true}
  if(/^(nein|abbrechen|stopp|verwerfen)$/.test(s)){cancelPend();return true}
  cancelPend(true)}
 if(BUSY){const f=$('#cmd');if(f&&!f.value)f.value=q;C.say('Die KI arbeitet noch an «'+(RUN?RUN.q:'')+'». Zeichnen kannst du weiter, der nächste Auftrag geht danach oder nach «Abbrechen».','KI');return true}
 if(ZULETZT&&!/^(rückgängig|zurück|undo|wiederholen|redo)$/.test(s)){ZULETZT=null;panelUI()}// neuer Befehl: Karte «Ausgeführt» schliessen, Ctrl+Z und Verlauf bleiben
 if(/^(rückgängig|zurück|undo|wiederholen|redo)$/.test(s))return false;
 if(C.tool==='wall'&&C.drawPts.length&&/^[0-9]+([.,][0-9]+)?$/.test(s))return false;// Länge beim Zeichnen: sofort
 if(C.treppe3&&C.treppe3.RT&&/^-?[0-9]+([.,][0-9]+)?°?$/.test(String(s).trim()))return false;// Winkel beim Drehen: sofort, auch wenn Nachbarwände mitlaufen
 const st0=capture();let r=null;
 const S=C.kimass&&C.viewMode!=='layout'?C.kimass.satz(q):null;if(S&&!S.vage){massSatz(q,S,st0);return true}// mod:kimass Wandmasse versteht das CAD selbst
 DRY++;
 try{r=C.local(q)}catch(e){console.error(e);r=null}finally{DRY--}
 if(r==null||r===false){if(storeKey()!==st0.sk)restore(st0);
  if(S){massSatz(q,S,st0);return true}// ohne Seite («wände 15»): zuerst die bestehenden Befehle, dort kann es die Wandstärke sein
  const sm=await samp();if(!sm){C.say('Diesen Befehl kenne ich noch nicht. «Befehle» zeigt, was die Befehlszeile kann, z. B. «Fenster 120/140 in die Südwand von Zimmer 1», «Wand von 0/0 bis 6/0», «Raum Polygon 0/0 4/0 4/3 0/3 Büro», «Treppe bei 2/3 nach Norden», «Grundriss Vorschläge 4.5 Zimmer». Freie Aufträge erledigt Claude, sobald die Seite in claude.ai offen ist.');return true}
  await claudeRun(q,sm,st0);return true}
 finish(q,st0,String(r),null,null);return true}
/* ---------- mod:kimass Probelauf neben der Zeichnung (Christian 26.12.2026: Wände verschwanden, während die KI rechnete) ----------
   Die Werkzeuge arbeiten an einer Kopie. Zeichnung, Bildschirm und Speicher bleiben bis «Ausführen» unverändert. */
let RUHE=0;{const f=C.say;C.say=(t,w)=>{if((C.STILL||performance.now()<RUHE)&&w!=='Claude'&&w!=='KI')return;return f(t,w==='KI'?undefined:w)}}// Meldungen aus dem Probelauf («Name gelöscht» …) gelten nicht der Zeichnung
function probe(P,fn){const M0=C.M,u=C.undoS,r=C.redoS,l=C.lastSnap,s=C.sel,h=C.hl,v=C.VER;C.STILL++;DRY++;
 const zu=()=>{C.setModel(M0);C.undoS=u;C.redoS=r;C.lastSnap=l;C.sel=s;C.hl=h;C.VER=v;C.STILL--;DRY--;RUHE=performance.now()+600;C.joints()};
 const merk=x=>{P.snap=C.snap();P.cur=C.M.cur;return x};let x;
 try{C.setModel(JSON.parse(P.snap));C.undoS=[];C.redoS=[];C.lastSnap=P.snap;C.hl=new Set();x=fn()}catch(e){zu();throw e}
 if(x&&typeof x.then==='function')return x.then(merk).finally(zu);
 try{return merk(x)}finally{zu()}}
// Vergleichsstand der Prüfung: was das CAD bei jedem Schritt ohnehin selbst nachführt, gilt nicht als Schaden der KI
function basis(P){probe(P,()=>{C.commit();P.basis=viewState()});return P}
function nein(q,G,ctext){buch(q,'nichts',G,RUN?RUN.log():{});C.hl=new Set();panelUI();C.refresh(false);C.say((ctext?ctext+'\n\n':'')+'**Nichts geändert.** '+G,'KI')}
// Wandmasse direkt aus dem Satz, ohne Claude
function massSatz(q,S,st0){const P={snap:C.snap(),cur:C.M.cur};let R;
 try{basis(P);R=probe(P,()=>{const r=C.kimass.anwenden(S);if(r.ok)C.commit();return r})}catch(e){console.error(e);R={ok:false,grund:'Das Mass liess sich nicht setzen ('+(e&&e.message||e)+').'}}
 if(!R.ok){nein(q,R.grund);if(R.ids){C.hl=new Set(R.ids);C.refresh(false)}return}
 fertig(q,st0,P,null,null,R.masse,R.zeilen)}
// Ergebnis des Probelaufs prüfen und als Vorschau zeigen
function fertig(q,st0,P,ctext,calls,masse,zeilen,fehl){
 const weiter=C.lastSnap!==st0.last;// die Person hat inzwischen gezeichnet: Schritte auf den neuen Stand übertragen
 if(weiter&&calls&&storeKey()!==st0.sk&&RUN&&RUN.gut.length){try{const N=nachspielen(RUN.gut,q,RUN.cur0);P=N.P;st0=N.st0;masse=[];zeilen=zeilen&&[...new Set(zeilen)]}catch(e){nein(q,'Du hast inzwischen weitergezeichnet, und der Auftrag passt nicht mehr dazu: '+(e&&(e.kurz||e.message)||e)+'. Deine Zeichnung ist, wie sie war.');return}}
 let after,sk,G=[],av,pv;probe({snap:P.snap},()=>{after=viewState();sk=storeKey();av=C.M.av;pv=C.M.pv;G=C.kimass?C.kimass.pruefe(P.basis||st0.view,after,q,{masse}):[]});
 const d=diff(st0.view,after);if((av!==st0.av||pv!==st0.pv)&&sk===st0.sk)d.any=false;
 if(!d.any){if(fehl&&fehl.length&&sk===st0.sk){nein(q,fehl[fehl.length-1].replace(/^\w/,c=>c.toUpperCase())+(/[.!?]$/.test(fehl[fehl.length-1])?'':'.')+' Bitte genauer sagen, was sich ändern soll.');return}// Claudes Text gilt hier nicht: kein Schritt wurde übernommen
  if(calls&&C.kimass&&C.kimass.nurMass(q)&&!(masse&&masse.length)){nein(q,'Die Wände sind, wie sie waren.',ctext);return}
  if(masse&&masse.length&&!ctext)C.say('Die Masse stimmen schon: '+masse.map(m=>m.name+' '+(C.fmMm?C.fmMm(m.wert):m.wert)+' m').join(', ')+'.','KI');else C.say(ctext||'Nichts zu ändern.',ctext?'Claude':'KI');buch(q,'antwort',ctext||'Nichts zu ändern.',RUN?RUN.log():{});
  if(sk===st0.sk&&P.snap!==st0.snap&&calls&&(av!==st0.av||calls.some(c=>/planblatt|variante|nachweis/.test(c[0]))))uebernehmen({afterSnap:P.snap,before:st0});return}
 if(G.length){nein(q,'Das Ergebnis wäre falsch: '+G.join('; ')+'.'+(ctext?'':' Bitte genauer sagen, was sich ändern soll.'));return}
 zeigen({q,d,steps:zeilen&&zeilen.length?zeilen:steps(d),label:masse&&masse.length?'KI: '+masse.map(m=>m.name+' '+(C.fmMm?C.fmMm(m.wert):m.wert)+' m').join(', '):labelOf(d),afterSnap:P.snap,afterCur:P.cur,after,before:st0,r:null,ctext,calls,masse,gut:RUN?RUN.gut:null,cur0:RUN?RUN.cur0:null,sanft:weiter||C.drawPts.length>0,xlog:RUN?RUN.log():{}})}
// andere Zeichnung offen (Projekt gewechselt, neu, geladen)? dann passt nichts mehr
const fremd=st=>{const a=idsVon(st.view),b=new Set(idsVon(viewState()));return(st.proj||'')!==(C.M.projId||'')||a.length>0&&!a.some(i=>b.has(i))};
// Neue Raumwände nahe einer Hausecke endeten bis 18 cm vor der bestehenden Wand (Veloraum, 26.12.2026): bis auf deren Achse führen
const RAUMWZ=new Set(['raum_anlegen','raum_polygon','raum_vieleck']);
function anschliessen(alt){const W=C.M.walls,neu=W.filter(w=>!alt.has(w.id)&&!w.arc);let n=0;
 for(const w of neu)for(const k of ['a','b']){const e=w[k],f=w[k==='a'?'b':'a'],u=nrm(sub(e,f));if(neu.some(o=>o!==w&&(len(sub(o.a,e))<.02||len(sub(o.b,e))<.02)))continue;let best=null;
  for(const o of W){if(o===w||o.arc||o.lv!==w.lv||!alt.has(o.id))continue;const v=nrm(sub(o.b,o.a)),den=cr(u,v);if(Math.abs(den)<.2)continue;const T=C.tw(o),d=sub(o.a,e),x=cr(d,v)/den,y=cr(d,u)/den,L=len(sub(o.b,o.a));
   if(x>1e-4&&x<T/2+C.tw(w)+.15&&y>-1e-6&&y<L+1e-6&&(!best||x<best))best=x}
  if(best){w[k]=add(e,mul(u,best)).map(x=>Math.round(x*1e6)/1e6);n++}}
 if(n){C.joints();C.commit()}}
const fuehre=(t,a)=>{if(!RAUMWZ.has(t.name))return t.execute(a);const alt=new Set(C.M.walls.map(w=>w.id)),x=t.execute(a);anschliessen(alt);return x};
// Dieselben Schritte auf dem heutigen Stand der Zeichnung nochmals ausführen und prüfen; neue Bauteile heissen dort evtl. anders
const idsVon=V=>{const o=[];for(const k of kinds())for(const e of V[k]||[])if(e&&e.id!=null)o.push(String(e.id));return o};
function nachspielen(gut,q,cur0){const st=capture(),P={snap:C.snap(),cur:C.M.cur},map={};if(cur0&&C.lvOf(cur0))probe(P,()=>{C.M.cur=cur0});basis(P);
 const um=v=>typeof v==='string'?(map[v]||v):Array.isArray(v)?v.map(um):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,um(x)])):v;
 for(const g of gut)probe(P,()=>{const A=viewState(),x=fuehre(g.t,um(g.a));if(x&&typeof x.then==='function')throw new Error('der Schritt «'+wn(g.t.name)+'» lässt sich nicht übertragen');
  const B=viewState(),G=C.kimass?C.kimass.pruefe(A,B,q,{}):[];if(G.length)throw new Error(G.join('; '));const da=new Set(idsVon(A)),neu=idsVon(B).filter(i=>!da.has(i));if(g.neu.length!==neu.length&&g.neu.length)throw new Error('der Schritt «'+wn(g.t.name)+'» ergäbe etwas anderes');g.neu.forEach((i,n)=>map[i]=neu[n])});
 return{P,st0:st}}
function finish(q,st0,r,ctext,calls){
 const after=viewState(),d=diff(st0.view,after);
 // Wechsel von Variante/Phase ist keine Modelländerung
 if((C.M.av!==st0.av||C.M.pv!==st0.pv)&&storeKey()===st0.sk)d.any=false;
 if(!d.any){if(ctext)C.say(ctext,'Claude');else if(r)C.say(r);return}
 const afterSnap=C.snap(),afterCur=C.M.cur;
 const P={q,d,steps:steps(d),label:labelOf(d),afterSnap,afterCur,after,before:st0,r,ctext,calls};
 DRY++;try{restore(st0)}finally{DRY--}
 zeigen(P)}
function zeigen(P){const {q,d,ctext,calls,afterCur}=P;PEND=P;ZULETZT=null;P.log=buch(q,'vorschau',ctext||P.label.replace(/^KI: /,''),{steps:P.steps.slice(0,12),...(P.xlog||{})});
 const eig=L=>(L||[]).filter(it=>!(it[0]==='fallrohr'&&it[1].auto)),nCh=eig(d.add).length+eig(d.chg).length+eig(d.del).length;// Fallrohre, die das CAD selbst nachführt, sind keine Änderung des Befehls
 const nW=(String(q).match(/[A-Za-zÄÖÜäöüé]{2,}/g)||[]).length;
 if(!OPT.preview&&!eig(d.del).length||(!calls&&!ctext&&!P.masse&&nCh<5&&nW<=3)){execPend();return}// kurze, klare Befehle (z. B. «L 2 W 30», «dreh 90») sofort; Sätze, Claude-Aufträge und grössere Änderungen mit Vorschau
 const ids=new Set();d.chg.concat(d.del).forEach(it=>ids.add(it[1].id));
 if(!P.sanft){// wer gerade zeichnet, behält Geschoss, Ansicht und Auswahl
 if(C.M.levels.some(l=>l.id===afterCur))C.M.cur=afterCur;
 C.hl=ids;C.sel=null;
 if(C.viewMode==='schnitt'||C.viewMode==='ansicht'||C.viewMode==='layout')C.setView('plan')}
 DRY++;try{C.refresh(true)}finally{DRY--}
 panelUI();C.say((ctext?ctext+'\n\n':'')+'**Vorschau:** '+P.label.slice(4)+'. «Ausführen» oder Enter übernimmt, Esc bricht ab.',ctext?'Claude':'KI')}
function uebernehmen(P){C.setModel(JSON.parse(P.afterSnap));C.undoS.push(P.before.last);if(C.undoS.length>100)C.undoS.shift();C.redoS=[];C.lastSnap=C.snap();C.VER=C.VER+1;C.save();C.refresh(true)}
function execPend(){let P=PEND;if(!P)return;PEND=null;
 if(C.lastSnap!==P.before.last){// seit der Vorschau weitergezeichnet: nie den alten Stand darüberlegen
  const l=P.log;if(l){const i=logs().indexOf(l);if(i>=0)logs().splice(i,1)}
  if(!P.gut||!P.gut.length){C.hl=new Set();panelUI();C.refresh(false);hookRun(P.q);return}
  try{const N=nachspielen(P.gut,P.q,P.cur0);let after;probe({snap:N.P.snap},()=>{after=viewState()});const d=diff(N.st0.view,after),L=x=>JSON.stringify([labelOf(x),x.del.map(([k,e])=>e.id)]),gleich=L(d)===L(P.d);
   P={...P,d,after,afterSnap:N.P.snap,afterCur:C.M.cur,before:N.st0,steps:steps(d),label:labelOf(d),sanft:true};
   if(!gleich){zeigen(P);C.say('Du hast inzwischen weitergezeichnet, darum ist die Vorschau neu. Bitte nochmals prüfen.','KI');return}
   P.log=buch(P.q,'vorschau',P.ctext||P.label,{steps:P.steps.slice(0,12),...(P.xlog||{})});P.cur=C.M.cur}
  catch(e){nein(P.q,'Du hast inzwischen weitergezeichnet, und der Auftrag passt nicht mehr dazu: '+(e&&(e.kurz||e.message)||e)+'. Deine Zeichnung ist, wie sie war.');return}}
 {const cu=P.sanft?C.M.cur:null;C.setModel(JSON.parse(P.afterSnap));if(cu&&C.lvOf(cu))C.M.cur=cu}C.undoS.push(P.before.last);if(C.undoS.length>100)C.undoS.shift();C.redoS=[];C.lastSnap=C.snap();C.VER=C.VER+1;C.save();C.hl=new Set();{const k=P.before&&P.before.sel;C.sel=k&&C.findAny(k)?k:null}// Auswahl bleibt, wenn das Bauteil noch da ist
 HIST.unshift({label:P.label,q:P.q,steps:P.steps,pos:C.undoS.length,ref:C.undoS[C.undoS.length-1],t:new Date()});
 ZULETZT=HIST[0];if(P.log){P.log.erg='ausgefuehrt';P.log.h=HIST[0];logSp()}C.refresh(true);panelUI();C.say('Ausgeführt – '+P.label+'.'+(P.r&&!/^Vorschau/.test(P.r)?' '+P.r:'')+' Rückgängig: Knopf unten rechts im Plan oder Ctrl+Z, alles in einem Schritt.')}
function cancelPend(silent){if(!PEND)return;if(PEND.log){PEND.log.erg='abgebrochen';logSp()}PEND=null;C.hl=new Set();panelUI();C.refresh(false);if(!silent)C.say('Abgebrochen – nichts geändert.')}
function addHist(label,q,stepsL){HIST.unshift({label,q,steps:stepsL||[],pos:C.undoS.length,ref:C.undoS[C.undoS.length-1],t:new Date()});buch(q||label,'ausgefuehrt',String(label).replace(/^KI: /,''),{steps:(stepsL||[]).slice(0,12),h:HIST[0]})}
const hState=h=>C.undoS.length>=h.pos&&C.undoS[h.pos-1]===h.ref?(C.undoS.length===h.pos?'top':'ok'):'undone';
const ERG={ausgefuehrt:['✓','Ausgeführt'],abgebrochen:['×','Abgebrochen'],nichts:['–','Nichts geändert'],antwort:['i','Antwort'],vorschau:['…','Vorschau offen'],offen:['×','Nicht ausgeführt'],fehler:['!','Fehler']};
function histHtml(){const L=logs();if(!L.length)return '<p class="sub">Noch keine Aufträge. Unten in die Befehlszeile schreiben.</p>';const heute=new Date().toDateString();
 return '<ol class="kih">'+L.map((l,i)=>{const h=l.h,st=h?hState(h):'',E=ERG[l.erg]||ERG.offen,d=new Date(l.t),zeit=(d.toDateString()===heute?'':d.getDate()+'.'+(d.getMonth()+1)+'. ')+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  const det=[...(l.steps||[]).map(x=>`<li>${esc(x)}</li>`),...(l.wz||[]).filter(w=>w[1]).map(w=>`<li class="kiwz">${esc(w[0])}: ${esc(w[1])}</li>`)].join('');
  return `<li class="${st==='undone'?'zu':''}"><b>${esc(l.q)}</b><span class="kierg ${esc(l.erg)}">${E[0]} ${E[1]}${st==='undone'?', rückgängig gemacht':''}</span> <span>${esc(h?h.label.replace(/^KI: /,''):l.text)}</span><small>${zeit}${l.ms?' · '+mmss(l.ms)+' min':''}${l.n?' · '+l.n+(l.n===1?' Schritt':' Schritte'):''}</small>${det?`<details><summary>Einzelheiten</summary><ul>${det}</ul></details>`:''}<div class="kihb">${st==='top'?`<button type="button" class="ib" data-kiu="${HIST.indexOf(h)}">↶ Rückgängig</button>`:''}<button type="button" class="ib" data-kin="${i}" title="Text wieder in die Befehlszeile setzen">Nochmals</button></div></li>`}).join('')+'</ol>'}
function histUI(){const a=$('#kiHist');if(a)a.innerHTML=histHtml();const b=$('#kiVlL');if(b&&$('#kiVl').classList.contains('on'))b.innerHTML=histHtml()}
function vlOpen(an){let el=$('#kiVl');if(!el){el=document.createElement('div');el.id='kiVl';el.setAttribute('role','dialog');el.setAttribute('aria-label','Verlauf der Aufträge');el.innerHTML='<div class="vlk"><b>Verlauf der Aufträge</b><button type="button" class="ib" id="kiVlX" title="Schliessen (Esc)">×</button></div><div id="kiVlL"></div>';$('#view').appendChild(el)}el.classList.toggle('on',an==null?!el.classList.contains('on'):an);histUI()}
function panelUI(){let el=$('#kiPrev');if(!el){el=document.createElement('div');el.id='kiPrev';$('#view').appendChild(el)}// im gemeinsamen Rahmen, damit Vorschau und «Rückgängig» auch im 3D sichtbar sind
 if(!PEND&&RUN){el.style.display='block';el.innerHTML=laufHtml();return}
 if(!PEND&&ZULETZT&&hState(ZULETZT)==='top'){el.style.display='block';el.innerHTML=`<b>Ausgeführt</b> <span class="sub">${esc(ZULETZT.label.replace(/^KI: /,''))}</span><div class="btns"><button class="ib pri" id="kiZur">↶ Rückgängig</button><button class="ib" id="kiGut">Behalten</button></div>`;return}
 if(!PEND){ZULETZT=null;el.style.display='none';el.innerHTML='';return}
 const P=PEND;el.style.display='block';
 el.innerHTML=`<b>Ich werde:</b>${P.d.del.length?`<p class="kiweg">Wird gelöscht: ${esc(P.d.del.slice(0,12).map(([k,e])=>kn(k,e)[0]+' '+desc(k,e)).join(' · '))}${P.d.del.length>12?' und '+(P.d.del.length-12)+' weitere':''}</p>`:''}<ol>${P.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${P.calls&&P.calls.length?`<p class="sub">Claude-Werkzeuge: ${esc(P.calls.map(c=>c[0]).join(', '))}</p>`:''}<p class="sub"><span class="kisw b"></span> neu/geändert <span class="kisw r"></span> wird gelöscht</p><div class="btns"><button class="ib pri" id="kiGo">Ausführen</button><button class="ib" id="kiNo">Abbrechen</button></div>`}

// Geistbild im Grundriss
function ghost(lv){if(!PEND)return '';const P=PEND,A=P.after,B=P.before.view,d=P.d;let o='<g class="kighost" pointer-events="none">';
 const PL=ps=>ps.map(C.P).join(' ');
 const wq=w=>{const u=nrm(sub(w.b,w.a)),n=[-u[1],u[0]],h=(C.WT[w.type]?C.tw(w):.2)/2;return[add(w.a,mul(n,h)),add(w.b,mul(n,h)),add(w.b,mul(n,-h)),add(w.a,mul(n,-h))]};
 const oq=(o2,walls)=>{const w=walls.find(x=>x.id===o2.wall);if(!w)return null;const u=nrm(sub(w.b,w.a)),n=[-u[1],u[0]],h=(C.WT[w.type]?C.tw(w):.2)/2+.06,c=add(w.a,mul(u,o2.t)),e=o2.w/2;return{lv:w.lv,q:[add(add(c,mul(u,-e)),mul(n,h)),add(add(c,mul(u,e)),mul(n,h)),add(add(c,mul(u,e)),mul(n,-h)),add(add(c,mul(u,-e)),mul(n,-h))]}};
 const shape=(k,e,walls,col,fo,dash)=>{try{
  if(k==='walls'&&e.lv===lv)return `<polygon points="${PL(wq(e))}" fill="${col}" fill-opacity="${fo+.25}" stroke="${col}" stroke-width="1.6"${dash}/>`;
  if(k==='rooms'&&e.lv===lv)return `<polygon points="${PL(e.poly)}" fill="${col}" fill-opacity="${fo}" stroke="${col}" stroke-width="1.4" stroke-dasharray="6 4"/>`;
  if(k==='open'){const g=oq(e,walls);if(g&&g.lv===lv)return `<polygon points="${PL(g.q)}" fill="${col}" fill-opacity=".75" stroke="${col}" stroke-width="1.4"/>`}
  if(k==='stairs'&&e.lv===lv){const G=C.stairGeo(e);return `<polygon points="${PL(G.poly)}" fill="${col}" fill-opacity="${fo}" stroke="${col}" stroke-width="1.4"${dash}/>`}
  if(k==='kamine'&&(!e.lv||e.lv===lv))return `<polygon points="${PL([[e.x-e.b/2,e.y-e.t/2],[e.x+e.b/2,e.y-e.t/2],[e.x+e.b/2,e.y+e.t/2],[e.x-e.b/2,e.y+e.t/2]])}" fill="${col}" fill-opacity=".5" stroke="${col}"/>`;
  if(k==='dims'&&e.lv===lv&&e.pts)return e.pts.map(p=>{const q=C.W2S(p);return `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${col}"/>`}).join('');
  if(k==='texts'&&e.lv===lv&&e.p){const q=C.W2S(e.p);return `<rect x="${q[0]-6}" y="${q[1]-14}" width="${Math.max(30,String(e.txt||'').length*7)}" height="18" fill="${col}" fill-opacity=".2" stroke="${col}"/>`}
 }catch(err){}return ''};
 const BL='#0a84ff',RD='#d32f2f';
 for(const [k,e] of d.del)o+=shape(k,e,B.walls,RD,.12,' stroke-dasharray="5 3"');
 for(const [k,e] of d.add.concat(d.chg))o+=shape(k,e,A.walls,BL,.14,'');
 return o+'</g>'}

/* ---------- Claude mit Bürostandards ---------- */
let SM=null;async function samp(){if(SM!==null)return SM;try{SM=window.claude&&window.claude.use?await window.claude.use('sample'):false}catch(e){SM=false}return SM}
function umriss(){const X=[],Y=[];C.joints();for(const w of C.M.walls)if(w.lv===C.M.cur){const h=(C.WT[w.type]?C.tw(w):.2)/2;for(const p of [w.a,w.b]){X.push(p[0]-h,p[0]+h);Y.push(p[1]-h,p[1]+h)}}
 return X.length?`x ${fm(Math.min(...X))} bis ${fm(Math.max(...X))}, y ${fm(Math.min(...Y))} bis ${fm(Math.max(...Y))}. Raum daneben: x0/y0 ist die lichte Ecke. Die bestehende Hauswand gilt als gemeinsame Wand: das lichte Mass beginnt genau an ihrer Aussenkante (nicht mit Abstand). Die übrigen Wände entstehen ausserhalb des lichten Masses`:'noch keine Wände'}
function sysPrompt(q,schon){const W=C.WT;return `Du bist der Assistent im BAUZENTRO | CAD eines Schweizer Architekturbüros. Antworte kurz auf Deutsch (Schweiz, «ss» statt «ß»), höchstens 3 Sätze. Führe Aufträge mit den Werkzeugen aus statt zu erklären; die Person sieht danach eine Vorschau und bestätigt. Koordinaten in Metern. Im Plan: oben = +y, rechts = +x. Nur Schweizer Normen (SIA 400, SIA 416, SIA 500, BauG/BauV AG, VKF).
Feste Regeln:
- Ändere nur, was verlangt ist. Bestehende Wände und Räume bleiben; nie löschen und neu zeichnen, um etwas zu ändern. Löschen nur, wenn der Auftrag es ausdrücklich sagt.
- Wandmasse nur mit wandmass_setzen, alle in einem Aufruf. Ohne Zusatz gilt bei Aussenwänden das Aussenmass. «Aussen» heisst aussen, nie durch ein lichtes Mass ersetzen.
- Geht etwas nicht genau wie verlangt oder ist der Auftrag mehrdeutig: nichts ändern, kurz sagen warum, oder eine kurze Frage stellen.
- Behaupte nur Änderungen, die ein Werkzeug bestätigt hat.
- Möglichst wenige Schritte. Das Modell steht unten vollständig, frag es nicht nochmals ab. Jedes Werkzeug meldet, was entstanden ist; kontrolliere nicht nach. Ist der Auftrag erfüllt, sofort mit einem Satz antworten, ohne weiteres Werkzeug. Nicht Verlangtes (Tür, Fenster, Masse) nicht ergänzen, höchstens im Satz erwähnen.
Bürostandards des Büros (verbindlich, gehen allgemeinen Gewohnheiten vor):
${skText()}
Werkzeuge u.a.: wandmass_setzen (Wandlänge ändern), wand_zeichnen (Punkte), raum_anlegen (Rechteck), raum_polygon, fenster_oder_tuer_setzen, treppe_setzen, dach, kamin, vermassen, kettenmass, auswahl, loeschen, bauteil_aendern, ansicht, planblatt_neu, variante, werkzeug_waehlen, grundriss_vorschlaege.
Wandtypen: ${Object.entries(W).map(([k,t])=>k+' = '+t.name).join('; ')}.
Wände des aktuellen Geschosses mit Lage im Plan und Massen: ${C.kimass?C.kimass.fuerKI():'–'}
Umriss des aktuellen Geschosses (Aussenkanten): ${umriss()}
Modell (JSON): ${C.modelSummary()}
Auftrag: ${q}${schon||''}`}
// Werkzeuge, die nur zeigen oder die Bedienung umstellen: laufen an der echten Zeichnung
const NURZEIGEN=new Set(['ansicht','markieren','werkzeug','werkzeug_waehlen','export']);
// bei einem reinen Masswunsch nicht dabei: neu zeichnen, löschen, verschieben
const NEUBAU=new Set(['raum_anlegen','raum_polygon','raum_vieleck','wand_zeichnen','bogenwand','loeschen','auswahl','cad_api','variante','unterlage']);
const WN={wandmass_setzen:'Wandmasse setzen',raum_anlegen:'Raum anlegen',raum_polygon:'Raum anlegen',raum_vieleck:'Raum anlegen',wand_zeichnen:'Wand zeichnen',bogenwand:'Bogenwand zeichnen',fenster_oder_tuer_setzen:'Fenster oder Tür setzen',bauteil_aendern:'Bauteil ändern',treppe_setzen:'Treppe setzen',loeschen:'Löschen',vermassen:'Vermassen',kettenmass:'Masskette setzen',dach:'Dach',kamin:'Kamin setzen',cad_api:'Modell lesen oder ändern',liste_lesen:'Liste lesen',pruefung:'Prüfung lesen',auswahl:'Auswählen',ansicht:'Ansicht wechseln'};
const wn=n=>WN[n]||n.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
// Anzeige, solange die KI arbeitet (Christian 26.12.2026: «Irgend eine Anzeige wie lange oder das etwas passiert»)
const meist=()=>{const t=logs().filter(l=>l.ms&&l.wz).slice(0,10).map(l=>l.ms).sort((a,b)=>a-b);return t.length>2?' · meist etwa '+Math.max(1,Math.round(t[t.length>>1]/1000))+' s':''};
function laufHtml(){const R=RUN,z=R.zeilen.slice(-4);return `<b><span class="kidreh"></span> KI arbeitet</b> <span class="sub" id="kiZt">${mmss(Date.now()-R.t0)}${R.meist}</span><p class="sub">«${esc(R.q.length>90?R.q.slice(0,90)+' …':R.q)}»</p>${z.length?`<ul class="kilz">${z.map(x=>`<li class="${x[1]?'':'zu'}">${x[1]?'✓':'–'} ${esc(x[0])}</li>`).join('')}</ul>`:''}<p>Schritt ${R.nr+1}: ${esc(R.tut)} …</p><p class="sub">Du kannst weiterzeichnen. Es ändert sich nichts, bis du die Vorschau ausführst.</p><div class="btns"><button type="button" class="ib" id="kiStop">Abbrechen</button></div>`}
const RUNDEN=3,FEHL_FOLGE=4;
async function claudeRun(q,sm,st0){BUSY=true;
 const calls=[],P={snap:C.snap(),cur:C.M.cur},P0=P.snap,masse=[],zeilen=[],fehl=[],nur=C.kimass&&C.kimass.nurMass(q);let kette=Promise.resolve(),folge=0,batch=0,offen=false,halt;
 const R=RUN={q,st0,t0:Date.now(),nr:0,zeilen:[],tut:'denkt nach',stop:false,gut:[],cur0:C.M.cur,wz:[],meist:meist(),log:()=>({ms:Date.now()-R.t0,n:R.nr,wz:R.wz.slice(-20)})},ruht=new Promise(r=>halt=r);R.halt=x=>{if(R.stop)return;R.stop=x;halt({halt:x})};
 const zeig=()=>{if(RUN===R&&!PEND)panelUI()},uhr=setInterval(()=>{const z=$('#kiZt');if(z)z.textContent=mmss(Date.now()-R.t0)+R.meist},1000);C.say('Die KI arbeitet, du kannst weiterzeichnen.','KI');zeig();
 const lauf=(t,a)=>{if(R.stop)return new Promise(()=>{});// beendet: keine Antwort mehr, damit auch die KI nicht weiterläuft
  R.nr++;R.tut=wn(t.name);zeig();calls.push([t.name,a]);
  const fehlt=((t.inputSchema||{}).required||[]).filter(k=>a[k]===undefined);if(fehlt.length)throw new Error('Angaben unvollständig, es fehlt: '+fehlt.join(', ')+'. Bitte denselben Aufruf vollständig und ohne lange Überlegung nochmals schicken.');
  if(NURZEIGEN.has(t.name)){DRY++;try{const x=t.execute(a);if(a&&a.geschoss&&C.lvOf(a.geschoss))probe(P,()=>{C.M.cur=a.geschoss});return x}finally{DRY--}}
  const key=JSON.stringify([t.name,a]);if(R.gut.some(g=>g.key===key))return okR('Schon ausgeführt, nicht nochmals. Ist der Auftrag erfüllt, jetzt mit einem Satz antworten.');
  // jeder Schritt wird für sich geprüft; ein schlechter gilt nicht, Claude bekommt den Grund
  if(!P.basis){basis(P);P.leer=P.snap}
  const vor={snap:P.snap,cur:P.cur};let A;
  const pr=x=>{const B=viewState(),G=C.kimass?C.kimass.pruefe(A,B,q,{masse:t.name==='wandmass_setzen'?[]:masse}):[];if(G.length)throw Object.assign(new Error('Nicht übernommen: '+G.join('; ')+'. Bestehende Bauteile ändern statt neu anlegen; geht es nicht genau wie verlangt, nichts ändern und das sagen.'),{kurz:'Das Ergebnis wäre falsch: '+G.join('; ')});
   const d=diff(A,B);if(!d.any)return x;const da=new Set(idsVon(A)),neu=idsVon(B).filter(i=>!da.has(i));R.gut.push({t,a,key,neu});R.zeilen.push([steps(d).slice(0,2).join(' · ').slice(0,90),true]);
   return okR((x&&x.info||'erledigt')+'. '+steps(d).join('. ')+(neu.length?'. Neue Bauteile: '+neu.join(', '):'')+'. Ist der Auftrag damit erfüllt, jetzt mit einem Satz antworten, ohne weiteres Werkzeug.')};
  const zur=e=>{P.snap=vor.snap;P.cur=vor.cur;throw e};
  try{const x=probe(P,()=>{A=viewState();const y=fuehre(t,a);return y&&typeof y.then==='function'?y.then(pr):pr(y)});
   if(x&&typeof x.then==='function'){document.body.classList.add('kiwarte');return x.catch(zur).finally(()=>document.body.classList.remove('kiwarte'))}return x}catch(e){zur(e)}};
 // ein Schritt nach dem andern, nie mitten in einer Mausbewegung der Person
 const exec=t=>({...t,execute(a){if(!offen){offen=true;batch++;setTimeout(()=>{offen=false},0)}
  const x=kette.then(frei).then(()=>lauf(t,a||{})).then(y=>{folge=0;R.wz.push([wn(t.name),'']);R.tut='denkt nach';zeig();return y},e=>{const g=(e&&(e.kurz||e.message)||String(e)).replace(/^unbekannt$/,'das Bauteil gibt es nicht (mehr)');folge++;fehl.push(g);R.wz.push([wn(t.name),g.slice(0,200)]);R.zeilen.push([wn(t.name)+' ging so nicht, sucht einen anderen Weg',false]);R.tut='denkt nach';zeig();if(folge>=FEHL_FOLGE)R.halt('fehler');throw e});kette=x.catch(()=>{});return x}});
 const T=C.TOOLDEFS.filter(t=>!nur||!NEUBAU.has(t.name)).map(exec);
 if(C.kimass)T.push(exec({name:'wandmass_setzen',description:'Ändert die Länge BESTEHENDER Wände auf ein genaues Mass (Meter). Der einzige Weg für Masswünsche wie «Wand rechts 7.05». Alle verlangten Masse in einem Aufruf. bezug: aussen (Vorgabe bei Aussenwänden, wie in der Masskette), innen (licht), achse. Schräge Nachbarwände passen sich an, rechte Winkel und andere Masse bleiben. schraege_anpassen: true, wenn der Auftrag das verlangt.',
   inputSchema:{type:'object',properties:{masse:{type:'array',items:{type:'object',properties:{wand_id:{type:'string'},mass_m:{type:'number'},bezug:{enum:['aussen','innen','achse']}},required:['wand_id','mass_m']}},schraege_anpassen:{type:'boolean'}},required:['masse']},
   execute(a){const r=C.kimass.setzen((a.masse||[]).map(m=>({id:m.wand_id,wert:m.mass_m,bezug:m.bezug})),{schraeg:!!a.schraege_anpassen});if(!r.ok)throw new Error(r.grund);C.commit();
    const G=C.kimass.pruefe(viewState(),viewState(),q,{masse:r.masse});if(G.length)throw new Error(G.join('; '));
    for(const m of r.masse){const i=masse.findIndex(x=>x.id===m.id&&x.bezug===m.bezug);if(i>=0)masse[i]=m;else masse.push(m)}zeilen.push(...r.zeilen);return okR(r.zeilen.join('; '))}}));
 const ende=()=>{clearInterval(uhr);BUSY=false};const fort=f=>{try{f()}finally{if(RUN===R)RUN=null;panelUI()}};
 let txt='',unfertig=false;
 try{for(let runde=1;;runde++){batch=0;const g0=R.gut.length;
   const schon=runde>1?'\nDavon ist im Modell oben schon erledigt: '+R.zeilen.filter(z=>z[1]).map(z=>z[0]).join('; ')+'. Nur noch ausführen, was fehlt. Fehlt nichts, mit einem Satz antworten.':'';
   const text=schon?probe({snap:P.snap},()=>sysPrompt(q,schon)):sysPrompt(q);
   const r=await Promise.race([sm(text,{tools:T,modelTier:'default',cache:false,onText:()=>{}}),ruht]);
   if(R.stop)break;txt=r&&r.text||'';await Promise.race([kette,ruht]);if(R.stop)break;
   const grenze=/(^|\n)Abgebrochen: zu viele Schritte\.?\s*$/.test(txt);txt=txt.replace(/(^|\n)Abgebrochen: zu viele Schritte\.?\s*$/,'').trim();// Grenze der Brücke: 12 Schritte je Durchgang, dann mit dem erreichten Stand weiter
   if(!grenze&&batch<11)break;
   if(runde>=RUNDEN||R.gut.length===g0){unfertig=grenze;break}}}
 catch(e){ende();fort(()=>{const g=(e&&e.code==='not_granted'?'Claude ist für diese Seite nicht freigegeben.':e&&e.code==='rate_limited'?'Gerade zu viele Anfragen – bitte kurz warten.':'Claude ist gerade nicht erreichbar.')+' Es ist nichts geändert.';buch(q,'fehler',g+(e&&e.message?' ('+e.message+')':''),R.log());C.say(g,'KI')});return}
 ende();
 if(R.stop==='abbruch'||R.stop==='fremd'||C.lastSnap!==st0.last&&fremd(st0)){const g=R.stop==='abbruch'?'Abgebrochen – nichts geändert.':'Der Auftrag an die KI ist beendet, weil eine andere Zeichnung offen ist. Nichts geändert.';fort(()=>{buch(q,'abgebrochen',g,R.log());C.say(g,'KI')});return}
 if(R.stop==='fehler')unfertig=true;
 if(P.leer&&P.snap===P.leer)P.snap=P0;// kein Schritt übernommen: auch das Nachgeführte nicht
 const grund=fehl.length?fehl[fehl.length-1].replace(/[.!?]+$/,''):'';
 if(unfertig&&!R.gut.length){fort(()=>nein(q,'Die KI kam mit diesem Auftrag nicht weiter.'+(grund?' Letzter Grund: '+grund+'.':'')+' Einzelheiten stehen im Verlauf.'));return}
 if(unfertig)txt='**Nicht alles fertig.** Die Vorschau zeigt, was gelungen ist.'+(grund?' Offen blieb: '+grund+'.':'');
 const nurM=R.gut.length>0&&R.gut.every(g=>g.t.name==='wandmass_setzen');
 fort(()=>fertig(q,st0,P,txt||'Erledigt.',calls,masse,nurM?zeilen:null,fehl))}

/* ---------- zusätzliche Befehle (Befehlszeile und Sprache) ---------- */
function pts(s){const out=[];const re=/\(?\s*(-?\d+(?:[.,]\d+)?)\s*[\/;|]\s*(-?\d+(?:[.,]\d+)?)\s*\)?/g;let m;while((m=re.exec(s)))out.push([num(m[1]),num(m[2])]);return out}
function wtFromText(s){const k=s.match(/\b(aw\s?3[68]|iw\s?1[25]|iw\s?20|lw\s?10)\b/);if(k){const x=k[1].replace(/\s/g,'').toUpperCase();return x==='IW12'?'IW15':x}
 if(/aussenwand|aussen/.test(s))return /beton/.test(s)?'AW38':'AW36';if(/leichtbau/.test(s))return 'LW10';if(/innenwand|innen/.test(s))return /beton/.test(s)?'IW20':'IW15';return null}
function drawWalls(lv,P,type){let n=0;for(let i=0;i<P.length-1;i++)if(C.addWall(lv,P[i],P[i+1],type))n++;return n}
function toolBy(name){const t=name.toLowerCase().trim();const syn={wählen:'sel',waehlen:'sel',auswahl:'sel',auswählen:'sel',tür:'tuer',türe:'tuer',text:'mass',mass:'mass',bemassung:'mass',vermassung:'mass'};if(syn[t])return syn[t];
 const x=C.TOOLS.find(x=>x[0]===t||x[1].toLowerCase()===t||x[1].toLowerCase().startsWith(t)||x[1].toLowerCase().split('/')[0]===t);return x?x[0]:null}
function befehle(){return `**Befehle** (tippen oder sagen):
- Bauteile: «Wand von 0/0 bis 6/0 bis 6/4 AW36», «Raum 4 x 3.5 Büro», «Raum Polygon 0/0 5/0 5/3 2/4 0/4 Wohnen», «Fenster 120/140 in die Südwand von Zimmer 1», «Treppe bei 2/3 nach Norden Breite 110», «Kamin», «Dach 30°», «Flachdach», «First Nord»
- Wandmasse: «Wand rechts 7.05, Wand links 10.56, schräge Wand angepasst», «Wand unten 17.575 innen», «diese Wand 4.20»
- Bearbeiten: «verschieb um 1.20 nach rechts», «löschen», «abbruch», «zeig alle Holz-Fenster», «alles wählen», «rückgängig»
- Masse: «vermassen», «Innenmasse», «Wand vermassen», «Masse löschen», «Türnummern»
- Werkzeuge: ${C.TOOLS.map(t=>'«Werkzeug '+t[1]+'»').join(', ')}
- Ansichten: «Grundriss», «3D», «Schnitt», «Fassade Süd», «OG», «1:100», «Blatt», «neues Planblatt A3», «Variante», «Variante Basis», «Phase Umbau»
- Einstellungen: «Bürostandards» (Register Grundlagen › Büro)
Ändert ein Befehl das Modell, zeige ich zuerst die Vorschau.`}
C.HOOKS.commands.push((s,q)=>{
 if(/^(befehle|was kannst du|ki hilfe|hilfe ki|liste der befehle)$/.test(s))return befehle();
 if(/^(bürostandards?|buerostandards?|skills?|standards|büro-skills)( bearbeiten| öffnen)?$/.test(s)){skOpen();return 'Bürostandards geöffnet.'}
 // mod:btypen – Grundriss-Vorschläge stillgelegt (Christian 17.12.2026, siehe IDEEN.md); Code bleibt, ist aber nicht mehr erreichbar
 {const m=s.match(/^(?:zeichn\w*\s+)?(?:eine?\s+)?wand\s+(?:von\s+)?(.+)$/);if(m){const P=pts(m[1]);if(P.length>=2){const ty=wtFromText(m[1].replace(/-?\d+(?:[.,]\d+)?\s*[\/;|]\s*-?\d+(?:[.,]\d+)?/g,' '))||C.wtype;const n=drawWalls(C.M.cur,P,ty);if(!n)return 'Die Punkte liegen zu nah beieinander.';C.commit();return `${n===1?'Wand':n+' Wände'} ${C.WT[ty].kurz} gezeichnet.`}}}
 {const m=s.match(/^(?:leg\w*\s+|zeichn\w*\s+)?(?:einen\s+)?raum\s+(?:polygon\s+|mit\s+(?:den\s+)?(?:ecken|punkten)\s+)?(.+)$/);if(m){const P=pts(m[1]);if(P.length>=3){
   const rest=q.replace(/^.*?raum\s+/i,'').replace(/polygon|mit (den )?(ecken|punkten)/ig,'').replace(/\(?\s*-?\d+(?:[.,]\d+)?\s*[\/;|]\s*-?\d+(?:[.,]\d+)?\s*\)?/g,' ').replace(/^\s*(namens|name|als)\s+/i,'').trim();
   const name=rest?rest.replace(/^(namens|name|als)\s+/i,'').replace(/^./,c=>c.toUpperCase()):null;const nutz=/bad|wc|dusche/i.test(rest)?'Bad/WC':/küche/i.test(rest)?'Kochen':/reduit|abstell/i.test(rest)?'Abstellen':/gang|korridor|diele|flur/i.test(rest)?'Verkehr':/zimmer/i.test(rest)?'Schlafen':'Wohnen';
   const r=C.addRoom(C.M.cur,P,name,nutz,C.rtype||'auto');if(!r)return 'Der Raum ist zu klein.';C.commit();return `Raum «${r.name}» angelegt, ${Math.abs(C.polyArea(r.poly)).toFixed(1)} m².`}}}
 {const m=s.match(/^(?:setz\w*\s+)?(?:eine?\s+)?treppe\s+(?:bei|an|ab|von|auf)\s+(.+?)\s+(?:nach\s+)?(nord|süd|sued|ost|west)\w*(.*)$/);if(m){const P=pts(m[1]);if(P.length){const d=C.SIDES[m[2]==='sued'?'süd':m[2]];const b=(m[3].match(/breite\s*(\d+(?:[.,]\d+)?)/)||[])[1];const st=C.mkStair(C.M.cur,P[0],add(P[0],d),b?num(b)/(num(b)>10?100:1):C.stW);C.M.stairs.push(st);C.commit();return `Treppe gesetzt, Lauf nach ${m[2]==='sued'?'Süden':m[2][0].toUpperCase()+m[2].slice(1)+'en'}, ${C.stairCalc(st).n} Steigungen.`}}}
 {const m=s.match(/^(?:werkzeug\s+(.+)|(.+?)\s+(?:zeichnen|werkzeug))$/);if(m){const t=toolBy(m[1]||m[2]);if(t){C.setTool(t);const x=C.TOOLS.find(x=>x[0]===t);return 'Werkzeug '+x[1]+' gewählt.'}}}
 {const m=s.match(/^(?:neues\s+planblatt|planblatt\s+neu|planblatt\s+(a[0-4]))(?:\s+(a[0-4]))?$/);if(m){const f=(m[1]||m[2]||'').toUpperCase();const b=document.querySelector('[data-pb="p+:"]');if(b)b.click();const S=C.shCur&&C.shCur();if(S&&f){S.fmt=f;C.commit()}return 'Neues Planblatt'+(S?' '+S.nr+' ('+S.fmt+')':'')+'. Ansichten aus der Liste links aufs Blatt ziehen.'}}
 {const m=s.match(/^variante\s+(basis|v\d+)$/);if(m){const v=m[1]==='basis'?'Basis':m[1].toUpperCase();if(!C.M.variants.includes(v))return 'Variante '+v+' gibt es nicht.';const sel=$('#vsel2');sel.value=v;sel.onchange({target:{value:v}});return v==='Basis'?'Basis.':'Variante '+v+'.'}}
 return null});

/* ---------- zusätzliche Claude-Werkzeuge ---------- */
const okR=t=>C.ok?C.ok(t):({ok:true,info:t});
function addToolDefs(){if(C.TOOLDEFS.some(t=>t.name==='wand_zeichnen'))return;const lvA=a=>a.geschoss&&C.lvOf(a.geschoss)?a.geschoss:C.M.cur;
 C.TOOLDEFS.push(
 {name:'wand_zeichnen',description:'Zeichnet eine Wand oder einen Wandzug durch Punkte (Wandachse, Meter). Mehr als zwei Punkte = zusammenhängende Wände.',inputSchema:{type:'object',properties:{geschoss:{type:'string'},punkte:{type:'array',items:{type:'array',items:{type:'number'}}},wandtyp:{enum:Object.keys(C.WT)}},required:['punkte']},
  execute(a){const lv=lvA(a);const n=drawWalls(lv,a.punkte,a.wandtyp||C.wtype);if(!n)throw new Error('Punkte zu nah');C.M.cur=lv;C.commit();return okR(n+' Wände gezeichnet')}},
 {name:'raum_polygon',description:'Legt einen Raum mit beliebigem Umriss an (Eckpunkte Nettomass, Meter, im oder gegen den Uhrzeigersinn). Wände rundherum entstehen automatisch.',inputSchema:{type:'object',properties:{geschoss:{type:'string'},punkte:{type:'array',items:{type:'array',items:{type:'number'}}},name:{type:'string'},nutzung:{enum:Object.keys(C.NUTZ)},wandtyp:{enum:Object.keys(C.WT).concat(['auto'])}},required:['punkte']},
  execute(a){const lv=lvA(a);const r=C.addRoom(lv,a.punkte,a.name,a.nutzung,a.wandtyp||'auto');if(!r)throw new Error('zu klein');C.M.cur=lv;C.commit();return okR('angelegt '+r.id)}},
 {name:'planblatt_neu',description:'Legt ein neues Planblatt (Layout mit Plankopf) an, format A4–A0.',inputSchema:{type:'object',properties:{format:{enum:['A4','A3','A2','A1','A0']}}},
  execute(a){const b=document.querySelector('[data-pb="p+:"]');if(b)b.click();const S=C.shCur&&C.shCur();if(S&&a.format){S.fmt=a.format;C.commit()}return okR('Planblatt '+(S?S.nr:''))}},
 {name:'variante',description:'Variantensystem: neu = neue Variante anlegen und aktivieren, wechseln = auf name (Basis, V1 …) umschalten.',inputSchema:{type:'object',properties:{aktion:{enum:['neu','wechseln']},name:{type:'string'}},required:['aktion']},
  execute(a){const sel=$('#vsel2');const v=a.aktion==='neu'?'+':a.name;if(a.aktion!=='neu'&&!C.M.variants.includes(v))throw new Error('Variante unbekannt');sel.value=v;sel.onchange({target:{value:v}});return okR('Variante '+C.M.av)}},
 {name:'werkzeug_waehlen',description:'Wählt ein Zeichenwerkzeug für die Person: '+C.TOOLS.map(t=>t[0]+' ('+t[1]+')').join(', ')+'.',inputSchema:{type:'object',properties:{werkzeug:{enum:C.TOOLS.map(t=>t[0])}},required:['werkzeug']},
  execute(a){C.setTool(a.werkzeug);return okR('ok')}},
 false&&{name:'grundriss_vorschlaege',description:'Öffnet die Grundriss-Vorschläge: aus dem Fussabdruck des aktuellen Geschosses (oder Rechteck breite_m × tiefe_m aussen) und dem Raumprogramm entstehen 3–5 Varianten zur Auswahl. Ändert das Modell nicht.',inputSchema:{type:'object',properties:{programm:{type:'string'},breite_m:{type:'number'},tiefe_m:{type:'number'}},required:['programm']},
  execute(a){grOpen(a.programm,true,a.breite_m&&a.tiefe_m?[a.breite_m,a.tiefe_m]:null);return okR(GR.list.length+' Varianten gezeigt: '+GR.list.map(L=>L.name).join('; '))}});
 for(let i=C.TOOLDEFS.length-1;i>=0;i--)if(!C.TOOLDEFS[i])C.TOOLDEFS.splice(i,1)}// mod:btypen

/* ================= Grundriss-Vorschläge ================= */
function parseProg(t){t=String(t||'').toLowerCase();const zm=t.match(/(\d+(?:[.,]5)?)\s*-?\s*(?:zimmer|zi\b|zi\.)/);const zi=zm?num(zm[1]):4.5;
 const bm=t.match(/(\d+|ein|zwei|drei)\s*(?:bäder|bad|badezimmer|nasszellen)/);const W={ein:1,zwei:2,drei:3};let bad=bm?(W[bm[1]]||+bm[1]):(zi>=4.5?2:1);
 const kg=/geschlossen|separat\w* küche|küche separat|eigene küche/.test(t);const red=/ohne reduit/.test(t)?false:/reduit|abstell/.test(t)?true:zi>=3.5;const buero=/büro|arbeitszimmer/.test(t);
 return{zi,nZ:Math.max(0,Math.floor(zi)-1),bad:Math.max(1,Math.min(3,bad)),kueche:kg?'geschlossen':'offen',reduit:red,buero}}
const progTxt=P=>`${P.zi} Zimmer · ${P.bad} ${P.bad>1?'Nasszellen':'Bad'} · Küche ${P.kueche}${P.reduit?' · Reduit':''}`;
const G=()=>C.WT[GEN.inner]?C.tw({type:GEN.inner}):.125;
const SPECS=[
 {name:'Mittelgang, Nasszellen am Eingang',split:'long',tagLow:true,wet:'nacht',wetPos:'start',flip:false,dN:.42},
 {name:'Mittelgang, Nasszellen am Ende',split:'long',tagLow:true,wet:'nacht',wetPos:'end',flip:true,dN:.45},
 {name:'Nasszellen-Kern beim Wohnen',split:'long',tagLow:true,wet:'tag',wetPos:'start',flip:false,dN:.46},
 {name:'Tag/Nacht quer geteilt',split:'short',tagLow:true,wet:'nacht',wetPos:'start',flip:false,dN:.45},
 {name:'Quer, Kern beim Wohnen',split:'short',tagLow:false,wet:'tag',wetPos:'end',flip:true,dN:.48},
 {name:'Wohnen nach Norden',split:'long',tagLow:false,wet:'nacht',wetPos:'start',flip:false,dN:.42}];
function layoutSpec(inner,P,sp){
 const g=G(),cw=GEN.cw,W=inner[2]-inner[0],D=inner[3]-inner[1];
 const h=sp.split==='long'?W>=D:W<D;// h: Gang entlang x
 const Lu=h?W:D,Lv=h?D:W;
 let dN=Math.min(4.8,Math.max(3.2,Lv*sp.dN)),dT=Lv-cw-2*g-dN;if(dT<3.2){dT=3.2;dN=Lv-cw-2*g-dT}if(dN<2.6)return null;
 const map=(u0,v0,u1,v1)=>{if(sp.flip){const a=Lu-u1,b=Lu-u0;u0=a;u1=b}let r;
  if(h)r=sp.tagLow?[inner[0]+u0,inner[1]+v0,inner[0]+u1,inner[1]+v1]:[inner[0]+u0,inner[3]-v1,inner[0]+u1,inner[3]-v0];
  else r=sp.tagLow?[inner[0]+v0,inner[1]+u0,inner[0]+v1,inner[1]+u1]:[inner[2]-v1,inner[1]+u0,inner[2]-v0,inner[1]+u1];return r.map(r2)};
 // Raumlisten
 const wets=[];for(let i=0;i<P.bad;i++)wets.push(i===0?{name:'Bad',nutz:'Bad/WC',fix:d=>Math.min(2.8,Math.max(1.9,5.5/d))}:{name:i===1?'Dusche/WC':'WC',nutz:'Bad/WC',fix:d=>Math.min(2.2,Math.max(1.6,3.8/d))});
 const zim=[];for(let i=0;i<P.nZ;i++)zim.push({name:P.buero&&i===P.nZ-1?'Büro':'Zimmer '+(i+1),nutz:P.buero&&i===P.nZ-1?'Wohnen':'Schlafen',flex:i===0?1.25:1});
 const red=P.reduit?[{name:'Reduit',nutz:'Abstellen',fix:d=>Math.max(1.2,Math.min(2,2.6/d))}]:[];
 const kue=P.kueche==='geschlossen'?[{name:'Küche',nutz:'Kochen',fix:d=>Math.max(2.6,Math.min(4,10/d))}]:[];
 const wohn={name:P.kueche==='geschlossen'?'Wohnen/Essen':'Wohnen/Essen/Küche',nutz:'Wohnen',flex:1};
 let nacht,tag;const wf=sp.wetPos==='start';
 if(sp.wet==='nacht'){nacht=wf?[...red,...wets,...zim]:[...red,...zim,...wets];tag=wf?[...kue,wohn]:[wohn,...kue]}
 else{nacht=wf?[...red,...zim]:[...zim,...red];tag=wf?[...wets,...kue,wohn]:[wohn,...kue,...wets]}
 if(!zim.length){tag=tag.concat(nacht);nacht=[]}
 const alloc=(items,d)=>{if(!items.length)return[];const av=Lu-g*(items.length-1);const fx=items.reduce((s,i)=>s+(i.fix?i.fix(d):0),0),fl=items.reduce((s,i)=>s+(i.flex||0),0);
  const per=fl?(av-fx)/fl:0;const ws=items.map(i=>i.fix?i.fix(d):i.flex*per);if(!fl){const k=ws.length-1;ws[k]+=av-fx}return ws};
 // zu eng? Reduit, dann Nasszellen in die Tagzone
 const minW=Math.max(2.4,GEN.minZ/dN);const zW=()=>{const ws=alloc(nacht,dN);return Math.min(...nacht.map((it,i)=>it.flex?ws[i]/it.flex:1e9))};
 if(nacht.length&&zW()<minW&&red.length&&nacht.includes(red[0])){nacht=nacht.filter(x=>x!==red[0]);tag=wf?[red[0],...tag]:[...tag,red[0]]}
 if(nacht.length&&zW()<minW&&sp.wet==='nacht'){nacht=nacht.filter(x=>!wets.includes(x));tag=wf?[...wets,...tag]:[...tag,...wets]}
 const rooms=[];
 const place=(items,v0,v1)=>{const ws=alloc(items,v1-v0);let u=0;items.forEach((it,i)=>{rooms.push({name:it.name,nutz:it.nutz,r:map(u,v0,u+ws[i],v1)});u+=ws[i]+g})};
 place(tag,0,dT);
 if(nacht.length){rooms.push({name:'Gang',nutz:'Verkehr',r:map(0,dT+g,Lu,dT+g+cw)});place(nacht,dT+2*g+cw,Lv)}
 return{name:sp.name,rooms,prog:P}}
// Türen, Fenster, Prüfung aus den Rechtecken
function derive(L,inner){const g=G(),tol=.03,R=L.rooms,ops=[],warn=[],okk=[];
 const adj=(A,B)=>{const a=A.r,b=B.r;const ox=[Math.max(a[0],b[0]),Math.min(a[2],b[2])],oy=[Math.max(a[1],b[1]),Math.min(a[3],b[3])];
  if(Math.abs(b[0]-a[2]-g)<tol&&oy[1]-oy[0]>.95)return{ax:'y',c:a[2],s0:oy[0],s1:oy[1]};if(Math.abs(a[0]-b[2]-g)<tol&&oy[1]-oy[0]>.95)return{ax:'y',c:a[0],s0:oy[0],s1:oy[1]};
  if(Math.abs(b[1]-a[3]-g)<tol&&ox[1]-ox[0]>.95)return{ax:'x',c:a[3],s0:ox[0],s1:ox[1]};if(Math.abs(a[1]-b[3]-g)<tol&&ox[1]-ox[0]>.95)return{ax:'x',c:a[1],s0:ox[0],s1:ox[1]};return null};
 const ptOf=(e,s)=>e.ax==='x'?[s,e.c]:[e.c,s];
 const gang=R.find(r=>r.nutz==='Verkehr');const wohn=R.find(r=>r.nutz==='Wohnen'&&/Wohnen/.test(r.name));
 const door=(rm,tpl,w)=>{const tgt=[gang,wohn].concat(R).find(o=>o&&o!==rm&&adj(rm,o));if(!tgt){warn.push(rm.name+' ohne Zugang');return}const e=adj(rm,tgt);
  const lenE=e.s1-e.s0;const s=lenE>w+.5?e.s0+.25+w/2:(e.s0+e.s1)/2;ops.push({kind:'tuer',tpl,w,p:ptOf(e,s),ax:e.ax,room:rm.name})};
 for(const rm of R){if(rm===gang)continue;if(rm===wohn&&!gang)continue;door(rm,rm===wohn?'T90':'T80',rm===wohn?.98:.88)/* mod:leibung Rohmass */}
 // Haustür
 const outer=rm=>{const r=rm.r,o=[];if(Math.abs(r[1]-inner[1])<.01)o.push({ax:'x',c:r[1],s0:r[0],s1:r[2],side:'sued'});if(Math.abs(r[3]-inner[3])<.01)o.push({ax:'x',c:r[3],s0:r[0],s1:r[2],side:'nord'});
  if(Math.abs(r[0]-inner[0])<.01)o.push({ax:'y',c:r[0],s0:r[1],s1:r[3],side:'west'});if(Math.abs(r[2]-inner[2])<.01)o.push({ax:'y',c:r[2],s0:r[1],s1:r[3],side:'ost'});return o};
 const lvO=C.lvOf(L.lv);if(lvO&&lvO.z>0.3)okk.push('Obergeschoss: Erschliessung über die Treppe, kein Hauseingang');else{const ent=(gang&&outer(gang).filter(e=>e.s1-e.s0<2.5)[0])||(wohn&&outer(wohn)[0]);if(ent){const s=(ent.s0+ent.s1)/2;ops.push({kind:'tuer',tpl:'T120',w:1.2,p:ptOf(ent,s),ax:ent.ax,room:'Eingang'})}else warn.push('kein Hauseingang')}
 // Fenster ≥ Anteil der Bodenfläche
 const FT={HS300:[3,2.3],F120:[1.2,1.4],F80:[.8,1.2]};
 for(const rm of R){if(rm===gang||rm.nutz==='Abstellen')continue;const A=area(rm.r),need=rm.nutz==='Bad/WC'?0:GEN.ratio*A;const ex=outer(rm).filter(e=>!ops.some(o=>o.room==='Eingang'&&o.ax===e.ax&&Math.abs((e.ax==='x'?o.p[1]:o.p[0])-e.c)<.01&&(e.ax==='x'?o.p[0]:o.p[1])>e.s0&&(e.ax==='x'?o.p[0]:o.p[1])<e.s1));
  if(!ex.length){if(rm.nutz!=='Bad/WC')warn.push(rm.name+' ohne Aussenwand');continue}
  const types=rm.nutz==='Bad/WC'?['F80']:/Wohnen\//.test(rm.name)?['HS300','F120']:['F120'];
  ex.sort((a,b)=>(b.s1-b.s0)-(a.s1-a.s0));const per=ex.map(()=>[]);let got=0,ti=0;
  for(let k=0;k<12&&(got<need||got===0);k++){const t=types[Math.min(ti,types.length-1)],w=FT[t][0];let j=-1,best=-1;ex.forEach((e,i)=>{const used=per[i].reduce((s,x)=>s+FT[x][0]+.6,0);const free=e.s1-e.s0-.4-used;if(free>=w+.2&&free>best){best=free;j=i}});
   if(j<0){if(ti<types.length-1){ti++;continue}break}per[j].push(t);got+=FT[t][0]*FT[t][1];if(t==='HS300')ti++;if(rm.nutz==='Bad/WC')break}
  ex.forEach((e,i)=>{const n=per[i].length;per[i].forEach((t,q)=>ops.push({kind:'fenster',tpl:t,w:FT[t][0],p:ptOf(e,e.s0+(e.s1-e.s0)*(q+.5)/n),ax:e.ax,room:rm.name}))});
  rm.glas=got;if(need&&got+1e-6<need)warn.push(`${rm.name}: Fenster ${got.toFixed(1)} m² < ${Math.round(GEN.ratio*100)} % (${need.toFixed(1)} m²)`)}
 // Mindestmasse
 for(const rm of R){const A=area(rm.r),b=Math.min(rm.r[2]-rm.r[0],rm.r[3]-rm.r[1]);
  if(rm.nutz==='Schlafen'||rm.name==='Büro'){if(A<GEN.minZ-1e-6)warn.push(`${rm.name} nur ${A.toFixed(1)} m² (mind. ${GEN.minZ})`);if(b<2.4)warn.push(`${rm.name} nur ${fm(b)} m breit`)}
  if(rm.nutz==='Bad/WC'&&A<(rm.name==='Bad'?3.8:2.4))warn.push(rm.name+' sehr klein ('+A.toFixed(1)+' m²)');
  if(rm===wohn&&A<20&&L.prog.zi>=2.5)warn.push('Wohnen nur '+A.toFixed(1)+' m²')}
 // Nasszellen übereinander: Abstand zu bestehenden Bädern anderer Geschosse
 const wet=R.filter(r=>r.nutz==='Bad/WC');let wd=null;const other=(C.M.store?C.M.store.rooms:C.M.rooms).filter(r=>r.nutz==='Bad/WC'&&r.lv!==L.lv);
 if(wet.length&&other.length){wd=Math.min(...wet.map(w=>{const c=[(w.r[0]+w.r[2])/2,(w.r[1]+w.r[3])/2];return Math.min(...other.map(o=>{const q=C.centroid(o.poly);return len(sub(c,q))}))}));if(wd<2.5)okk.push('Nasszellen über/unter den Bädern im '+other[0].lv);else okk.push('Nasszellen '+wd.toFixed(1)+' m neben den Bädern im '+other[0].lv)}
 const wetAdj=wet.length>1&&wet.some((a,i)=>wet.some((b,j)=>i!==j&&adj(a,b)));if(wetAdj)okk.push('Nasszellen nebeneinander (ein Schacht)');
 L.ops=ops;L.warn=warn;L.okk=okk;L.score=warn.length*10+(wd||0)-(wetAdj?2:0);
 L.hnf=R.filter(r=>C.NUTZ[r.nutz]==='HNF').reduce((s,r)=>s+area(r.r),0);return L}
function footprint(src){const M=C.M,lv=src.lv;
 if(src.mode==='rect'){const T=C.tw({type:GEN.outer});const e=C.extents(lv);const o=e?[e[0],e[1]]:[0,0];return{inner:[o[0]+T,o[1]+T,o[0]+src.B-T,o[1]+src.T-T].map(r2),T,keep:[],rebuild:true,info:`Rechteck ${fm(src.B)} × ${fm(src.T)} m aussen`}}
 const ws=M.walls.filter(w=>w.lv===lv);const e=C.extents(lv);if(!e||!ws.length)return null;
 const aw=ws.filter(w=>/^AW/.test(w.type));const T=aw.length?Math.max(...aw.map(w=>C.tw(w))):C.tw({type:GEN.outer});
 // Aussenwände = Achse auf dem Rand des Umrisses
 const onB=w=>{const I=C.info(w);const ax=Math.abs(I.u[0])>.99?'x':Math.abs(I.u[1])>.99?'y':null;if(!ax)return false;const c=ax==='x'?w.a[1]:w.a[0],h=C.tw(w)/2;return ax==='x'?(Math.abs(c-h-e[1])<.03||Math.abs(c+h-e[3])<.03):(Math.abs(c-h-e[0])<.03||Math.abs(c+h-e[2])<.03)};
 const keep=ws.filter(onB);const per=keep.reduce((s,w)=>s+len(sub(w.b,w.a)),0),bb=2*((e[2]-e[0])+(e[3]-e[1]));const rect=per>bb*0.9&&keep.every(w=>C.tw(w)===T);
 return{inner:[e[0]+T,e[1]+T,e[2]-T,e[3]-T].map(r2),T,keep:rect?keep.map(w=>w.id):[],rebuild:!rect,info:`${C.lvOf(lv).name}: ${fm(e[2]-e[0])} × ${fm(e[3]-e[1])} m aussen`+(rect?' (aus den Aussenwänden)':' – Umriss nicht rechteckig, Rechteck um die Wände verwendet')}}
function generate(src,P){const F=footprint(src);if(!F)return{F:null,list:[]};const out=[];
 for(const sp of SPECS){const L=layoutSpec(F.inner,P,sp);if(!L)continue;L.lv=src.lv;derive(L,F.inner);if(!out.some(o=>JSON.stringify(o.rooms.map(r=>r.r))===JSON.stringify(L.rooms.map(r=>r.r))))out.push(L)}
 out.sort((a,b)=>a.score-b.score);return{F,list:out.slice(0,5)}}
async function kiLayouts(F,P,src){const sm=await samp();if(!sm)return[];const g=G(),I=F.inner;
 const prompt=`Erzeuge 3 unterschiedliche Grundriss-Varianten für ein Geschoss eines Schweizer Wohnhauses. Innenmass (Rohbau, Meter): x von ${I[0]} bis ${I[2]}, y von ${I[1]} bis ${I[3]} (Norden = +y). Raumprogramm: ${progTxt(P)}.
Regeln: nur rechteckige Räume, zusammen decken sie das Innenmass ab; zwischen benachbarten Räumen genau ${g} m Abstand (Innenwand); ein Gang (nutzung Verkehr, ${GEN.cw} m breit) erschliesst alle Zimmer und Nasszellen und berührt eine Aussenwand (Hauseingang); jedes Zimmer an einer Aussenwand; Nasszellen nebeneinander (gemeinsamer Schacht); Wohnen nach Süden oder Westen. Bürostandards: ${skText()}
Antworte NUR mit JSON: {"varianten":[{"name":"kurzer Name","raeume":[{"name":"Zimmer 1","nutzung":"Schlafen","x0":0,"y0":0,"x1":0,"y1":0}]}]}. nutzung aus: ${Object.keys(C.NUTZ).join(', ')}.`;
 try{const r=await sm(prompt,{modelTier:'default',cache:false});const t=r&&r.text||'';const j=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));const out=[];
  for(const v of j.varianten||[]){const rooms=(v.raeume||[]).map(x=>({name:String(x.name||'Raum'),nutz:C.NUTZ[x.nutzung]?x.nutzung:'Wohnen',r:[x.x0,x.y0,x.x1,x.y1].map(Number).map(r2)})).filter(x=>x.r.every(isFinite)&&x.r[2]-x.r[0]>.9&&x.r[3]-x.r[1]>.9&&x.r[0]>=I[0]-.05&&x.r[1]>=I[1]-.05&&x.r[2]<=I[2]+.05&&x.r[3]<=I[3]+.05);
   const ov=rooms.some((a,i)=>rooms.some((b,k)=>k>i&&Math.min(a.r[2],b.r[2])-Math.max(a.r[0],b.r[0])>.05&&Math.min(a.r[3],b.r[3])-Math.max(a.r[1],b.r[1])>.05));if(rooms.length<3||ov)continue;
   const L={name:'KI: '+String(v.name||'Variante'),rooms,prog:P,lv:src.lv};derive(L,I);out.push(L)}return out}catch(e){console.warn('KI-Grundriss',e);return[]}}
function thumb(L,F,W=230,H=170){const I=F.inner,T=F.T,o=[I[0]-T,I[1]-T,I[2]+T,I[3]+T];const s=Math.min((W-10)/(o[2]-o[0]),(H-10)/(o[3]-o[1]));const ox=(W-(o[2]-o[0])*s)/2,oy=(H-(o[3]-o[1])*s)/2;
 const X=x=>ox+(x-o[0])*s,Y=y=>oy+(o[3]-y)*s;let v=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="kith"><rect x="${X(o[0])}" y="${Y(o[3])}" width="${(o[2]-o[0])*s}" height="${(o[3]-o[1])*s}" fill="#2b2d31"/>`;
 for(const rm of L.rooms){const r=rm.r;v+=`<rect x="${X(r[0])}" y="${Y(r[3])}" width="${(r[2]-r[0])*s}" height="${(r[3]-r[1])*s}" fill="${C.ROOMCOL[C.NUTZ[rm.nutz]]||'#fff'}"/>`}
 for(const op of L.ops){const p=op.p,hw=op.w/2,th=(op.room==='Eingang'||op.kind==='fenster'?T:G())+.02;
  const q=op.ax==='x'?[X(p[0]-hw),Y(p[1]+(op.kind==='fenster'||op.room==='Eingang'?(p[1]>(I[1]+I[3])/2?th:0):G()/2+.01)),op.w*s,th*s]:[X(p[0]-(op.kind==='fenster'||op.room==='Eingang'?(p[0]<(I[0]+I[2])/2?th:0):G()/2+.01)),Y(p[1]+hw),th*s,op.w*s];
  v+=`<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" fill="${op.kind==='fenster'?'#7fb8e6':'#fff'}"/>`}
 for(const rm of L.rooms){const r=rm.r,cx=X((r[0]+r[2])/2),cy=Y((r[1]+r[3])/2),wd=(r[2]-r[0])*s;if(wd<22)continue;const nm=rm.name.replace('Wohnen/Essen/Küche','Wohnen/Küche');const fs=Math.min(10,wd/(nm.length*0.62));
  v+=`<text x="${cx}" y="${cy-1}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="#16181d">${esc(nm)}</text><text x="${cx}" y="${cy+9}" font-size="8" text-anchor="middle" fill="#61656e">${area(r).toFixed(1)} m²</text>`}
 return v+'</svg>'}
const GR={list:[],F:null,src:null,P:null};
function grSrc(){const mode=(document.querySelector('input[name=kigrm]:checked')||{}).value||'walls';return{mode,lv:C.M.cur,B:num($('#kiGrB_').value)||12,T:num($('#kiGrT_').value)||9}}
function grOpen(prog,gen,rect){let el=$('#kiGr');if(!el){el=document.createElement('div');el.id='kiGr';el.className='kimodal';document.body.appendChild(el)}
 const hasW=C.M.walls.some(w=>w.lv===C.M.cur);const pr=(prog||'').trim()||GR.prog||'4.5 Zimmer, 2 Bäder, offene Küche';GR.prog=pr;
 el.innerHTML=`<div><h2>Grundriss-Vorschläge</h2>
 <div class="kigrf"><div><b>Fussabdruck</b><label><input type="radio" name="kigrm" value="walls" ${hasW&&!rect?'checked':''} ${hasW?'':'disabled'}> aus den Aussenwänden (${esc(C.lvOf(C.M.cur).name)})</label>
 <label><input type="radio" name="kigrm" value="rect" ${!hasW||rect?'checked':''}> Rechteck aussen <input id="kiGrB_" value="${rect?rect[0]:12}" size="4"> × <input id="kiGrT_" value="${rect?rect[1]:9}" size="4"> m</label></div>
 <div style="flex:1"><b>Raumprogramm</b><input id="kiGrP" value="${esc(pr)}" placeholder="z. B. 4.5 Zimmer, 2 Bäder, offene Küche, Reduit"></div>
 <button class="ib pri" id="kiGrGo">Vorschläge erzeugen</button></div>
 <p class="sub" id="kiGrI"></p><div id="kiGrL" class="kigrl"></div>
 <div class="btns"><button class="ib" id="kiGrX">Schliessen</button></div></div>`;
 el.classList.add('on');if(gen)grGen()}
async function grGen(){const src=grSrc(),P=parseProg($('#kiGrP').value);GR.prog=$('#kiGrP').value;const r=generate(src,P);GR.F=r.F;GR.src=src;GR.P=P;GR.list=r.list;
 if(!r.F){$('#kiGrI').textContent='Kein Fussabdruck: im Geschoss stehen keine Wände – Rechteck wählen.';$('#kiGrL').innerHTML='';return}
 $('#kiGrI').textContent=r.F.info+' · Innenmass '+fm(r.F.inner[2]-r.F.inner[0])+' × '+fm(r.F.inner[3]-r.F.inner[1])+' m · '+progTxt(P)+' · regelbasiert'+(window.claude&&window.claude.use?' – Claude ergänzt …':'');grList();
 if(window.claude&&window.claude.use){const k=await kiLayouts(r.F,P,src);if(k.length){GR.list=k.concat(GR.list).slice(0,5);$('#kiGrI').textContent=$('#kiGrI').textContent.replace(' – Claude ergänzt …',' + '+k.length+' von Claude');grList()}else $('#kiGrI').textContent=$('#kiGrI').textContent.replace(' – Claude ergänzt …',' (Claude ohne brauchbaren Vorschlag)')}}
function grList(){if(!GR.list.length){$('#kiGrL').innerHTML='<p>Für diesen Fussabdruck findet der Generator keine Aufteilung (zu klein für Gang und Zimmer). Grösseres Rechteck oder weniger Zimmer wählen.</p>';return}
 $('#kiGrL').innerHTML=GR.list.map((L,i)=>`<div class="kigrc ${L.warn.length?'w':''}" data-gi="${i}">${thumb(L,GR.F)}<b>${i+1}. ${esc(L.name)}</b><small>HNF ${L.hnf.toFixed(1)} m² · ${L.rooms.length} Räume · ${L.ops.filter(o=>o.kind==='fenster').length} Fenster</small>
 ${L.okk.map(t=>`<small class="ok">✓ ${esc(t)}</small>`).join('')}${L.warn.slice(0,3).map(t=>`<small class="wa">! ${esc(t)}</small>`).join('')}${L.warn.length?'':'<small class="ok">✓ Mindestmasse und Fensterfläche erfüllt</small>'}<button class="ib pri" data-gtake="${i}">Übernehmen</button></div>`).join('')}
function findWall(lv,p,ax){for(const w of C.M.walls){if(w.lv!==lv)continue;const I=C.info(w);if(ax==='x'?Math.abs(I.u[0])<.99:Math.abs(I.u[1])<.99)continue;const dd=Math.abs(cr(I.u,sub(p,I.a)));if(Math.abs(dd-I.T/2)>.035)continue;const s=dot(sub(p,I.a),I.u);if(s>.05&&s<I.L-.05)return{w,t:s}}return null}
function grTake(i){const L=GR.list[i],F=GR.F,src=GR.src;if(!L)return;const M=C.M,lv=src.lv;
 C.syncView();let n=1;while(M.variants.includes('V'+n))n++;const vn='V'+n;M.variants.push(vn);M.av=vn;C.buildView();
 const keep=new Set(F.keep),wl=new Set(M.walls.filter(w=>w.lv===lv).map(w=>w.id));
 M.open.filter(o=>wl.has(o.wall)).map(o=>o.id).forEach(C.del);
 M.rooms.filter(r=>r.lv===lv).map(r=>r.id).forEach(C.del);M.walls.filter(w=>w.lv===lv&&!keep.has(w.id)).map(w=>w.id).forEach(C.del);
 M.stairs.filter(s=>s.lv===lv).map(s=>s.id).forEach(C.del);M.dims.filter(d=>d.lv===lv).map(d=>d.id).forEach(C.del);M.texts.filter(t=>t.lv===lv).map(t=>t.id).forEach(C.del);
 C.joints();
 if(!keep.size){const I=F.inner;const tmp=C.addRoom(lv,[[I[0],I[1]],[I[2],I[1]],[I[2],I[3]],[I[0],I[3]]],'_tmp','Wohnen',GEN.outer);if(tmp)M.rooms.splice(M.rooms.indexOf(tmp),1);C.joints()}
 for(const rm of L.rooms){const r=rm.r;C.addRoom(lv,[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]],rm.name,rm.nutz,GEN.inner);C.joints()}
 let miss=0;for(const op of L.ops){const f=findWall(lv,op.p,op.ax);if(!f){miss++;continue}let res=C.placeOpening(f.w,op.kind,op.tpl,f.t);if(res.err)for(const dt of [.3,-.3,.6,-.6]){res=C.placeOpening(f.w,op.kind,op.tpl,f.t+dt);if(!res.err)break}if(res.err)miss++;else if(op.kind==='fenster'){if(DEF.lage)res.o.lage=DEF.lage;if(DEF.mat)res.o.mat=DEF.mat}}
 M.cur=lv;C.commit();$('#kiGr').classList.remove('on');
 addHist('KI: Grundriss-Variante '+vn+' übernommen','Grundriss-Vorschlag «'+L.name+'»',[L.rooms.length+' Räume',L.ops.filter(o=>o.kind==='tuer').length+' Türen',L.ops.filter(o=>o.kind==='fenster').length+' Fenster']);
 if(C.viewMode!=='plan'&&C.viewMode!=='beide')C.setView('plan');C.fitPlan();C.renderPlan();
 C.say(`Variante **${vn}** angelegt: «${L.name}» mit ${L.rooms.length} Räumen. Normal bearbeitbar; die Basis bleibt. Links unter «Variante» umschalten oder «Variante in Basis übernehmen».`+(miss?` ${miss} Öffnungen liessen sich nicht setzen.`:''))}

/* ================= Bürostandards-Editor ================= */
let SKSEL=null;
function skOpen(){let el=$('#kiSk');if(!el){el=document.createElement('div');el.id='kiSk';el.className='kimodal';document.body.appendChild(el)}if(!SKSEL||!SKILLS.some(s=>s.id===SKSEL))SKSEL=SKILLS[0]&&SKILLS[0].id;el.classList.add('on');skUI()}
function skUI(){const el=$('#kiSk'),s=SKILLS.find(x=>x.id===SKSEL),ro=C.rolle==='zeichner',RO=ro?' disabled':'';// mod:btypen – Zeichner: nur lesen
 el.innerHTML=`<div><h2>Bürostandards</h2><p class="sub">Was je Büro verschieden ist (Fensterlage, Bodenaufbau, Beschriftung, Nummerierung …). Claude bekommt alle Standards mit. Zeilen «Name = Wert» (z.B. «Anschlag = 8 cm», «Fensterlage = innen bündig») gelten zusätzlich als Voreinstellung.</p>
 ${ro?'<p class="kiro" data-skro="1">Nur lesen – Bürostandards ändert die Administration. Im Büro kommt die Rolle aus BAUZENTRO.</p>':''}
 <details class="kigrund"><summary>Fest im Programm (keine Einstellung)</summary><ul>${GRUNDREGELN.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>
 <div class="kisk"><ul class="kisl">${SKILLS.map(x=>`<li data-sk="${x.id}" class="${x.id===SKSEL?'on':''}"><span>${esc(x.titel)}</span><small>${esc(x.bereich)}</small></li>`).join('')}${ro?'':'<li data-sk="+" class="neu">+ Neuer Standard</li>'}</ul>
 <div class="kise">${s?`<label>Titel<input id="kiSkT" value="${esc(s.titel)}"${RO}></label><label>Bereich<select id="kiSkA"${RO}>${BEREICHE.concat(BEREICHE.includes(s.bereich)?[]:[s.bereich]).map(b=>`<option ${b===s.bereich?'selected':''}>${esc(b)}</option>`).join('')}</select></label>
 <label>Text<textarea id="kiSkX" rows="7"${RO}>${esc(s.text)}</textarea></label><div id="kiSkP">${skPar(s)}</div>${ro?'':'<div class="btns"><button class="ib" id="kiSkDel">Löschen</button></div>'}`:'<p>Kein Standard gewählt.</p>'}</div></div>
 <div class="btns">${ro?'':`<button class="ib" id="kiSkJ">Export JSON</button><button class="ib" id="kiSkM">Export Markdown</button><button class="ib" id="kiSkI">Import …</button><input type="file" id="kiSkF" accept=".json,.md,.txt,application/json,text/markdown" style="display:none"><button class="ib" id="kiSkR">Startbestand ergänzen</button>`}<span style="flex:1"></span><button class="ib" id="kiSkC">Schliessen</button></div><p class="sub" id="kiSkS"></p></div>`}
function skPar(s){const ps=params(s.text);if(!ps.length)return '<p class="sub">Keine Parameter-Zeile – nur als Text für Claude.</p>';return '<table class="kipt">'+ps.map(p=>{const [t,a]=applyParam(p.k,p.v,true);return `<tr><td>${esc(p.k)} = ${esc(p.v)}</td><td class="${a?'ok':'leise'}">${a?'✓ ':''}${esc(t)}</td></tr>`}).join('')+'</table>'}
let skT=null;function skEdit(){const s=SKILLS.find(x=>x.id===SKSEL);if(!s||C.rolle==='zeichner')return;s.titel=$('#kiSkT').value;s.bereich=$('#kiSkA').value;s.text=$('#kiSkX').value;
 const li=document.querySelector(`#kiSk [data-sk="${s.id}"]`);if(li)li.innerHTML=`<span>${esc(s.titel)}</span><small>${esc(s.bereich)}</small>`;$('#kiSkP').innerHTML=skPar(s);clearTimeout(skT);skT=setTimeout(()=>{skSave();$('#kiSkS').textContent='Gespeichert.'},250)}
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#kiSk .kise'))skEdit()});
document.addEventListener('change',e=>{if(e.target.id==='kiSkA')skEdit();
 if(e.target.id==='kiSkF'){const f=e.target.files[0];if(!f)return;f.text().then(t=>{const r=skImport(t,f.name);skUI();$('#kiSkS').textContent='Import: '+r})}});
document.addEventListener('click',async e=>{const t=e.target;if(!t.closest)return;
 const li=t.closest('#kiSk [data-sk]');if(li){if(li.dataset.sk==='+'){const s={id:skId(),titel:'Neuer Standard',bereich:'Allgemein',text:''};SKILLS.push(s);SKSEL=s.id;skSave();skUI();const ti=$('#kiSkT');ti.focus();ti.select()}else{SKSEL=li.dataset.sk;skUI()}return}
 const id=t.id;
 if(id==='kiSkDel'){const s=SKILLS.find(x=>x.id===SKSEL);if(s&&await C.frage('Standard «'+s.titel+'» löschen?',{ok:'Löschen',gefahr:true})){/* mod:artif */SKILLS=SKILLS.filter(x=>x!==s);SKSEL=SKILLS[0]&&SKILLS[0].id;skSave();skUI()}return}
 if(id==='kiSkJ'){const ok=await C.dl('buerostandards.json',JSON.stringify({art:'BAUZENTRO Bürostandards',version:1,skills:SKILLS.map(({titel,bereich,text})=>({titel,bereich,text}))},null,1),'application/json');$('#kiSkS').textContent=ok?'Als JSON gespeichert.':'Speichern nicht möglich.';return}
 if(id==='kiSkM'){const ok=await C.dl('buerostandards.md',skMd(),'text/markdown');$('#kiSkS').textContent=ok?'Als Markdown gespeichert.':'Speichern nicht möglich.';return}
 if(id==='kiSkI'){$('#kiSkF').click();return}
 if(id==='kiSkR'){let n=0;for(const s of START)if(!SKILLS.some(x=>x.titel===s.titel)){SKILLS.push({id:skId(),...s});n++}skSave();skUI();$('#kiSkS').textContent=n?n+' Standards aus dem Startbestand ergänzt.':'Startbestand ist vollständig vorhanden.';return}
 if(id==='kiSkC'||t===$('#kiSk')){$('#kiSk').classList.remove('on');return}
 if(id==='kiGrX'||t===$('#kiGr')){$('#kiGr').classList.remove('on');return}
 if(id==='kiGrGo'){grGen();return}
 if(t.dataset&&t.dataset.gtake!=null){grTake(+t.dataset.gtake);return}
 if(id==='kiSkB'){skOpen();return}
 if(id==='kiStop'){if(RUN)RUN.halt('abbruch');return}if(id==='kiVlB'){vlOpen();return}if(id==='kiVlX'){vlOpen(false);return}if(t.dataset&&t.dataset.kin!=null){const l=logs()[+t.dataset.kin],f=$('#cmd');if(l&&f){f.value=l.q;vlOpen(false);f.focus()}return}
 if(id==='kiZur'){if(ZULETZT&&hState(ZULETZT)==='top'){const h=ZULETZT;ZULETZT=null;C.undo();panelUI();C.say('Rückgängig: '+h.label.replace(/^KI: /,'')+'. Die Zeichnung ist wieder wie vorher.')}return}if(id==='kiGut'){ZULETZT=null;panelUI();return}
 if(id==='kiGo'){execPend();return}if(id==='kiNo'){cancelPend();return}
 if(t.dataset&&t.dataset.kiu!=null){const h=HIST[+t.dataset.kiu];if(h&&hState(h)==='top'){C.undo();C.say('Rückgängig: '+h.label+'.')}return}});
// Enter (leere Zeile) = Ausführen, Esc = Abbrechen; wer gerade zeichnet, beendet damit nur sein Werkzeug
const zeichnet=()=>C.drawPts.length>0||C.tool!=='sel';
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if($('#kiVl')&&$('#kiVl').classList.contains('on')){vlOpen(false);e.stopPropagation();e.preventDefault();return}for(const m of ['#kiSk','#kiGr'])if($(m)&&$(m).classList.contains('on')){$(m).classList.remove('on');e.stopPropagation();e.preventDefault();return}
  if(PEND&&(!zeichnet()||e.target.id==='cmd')){cancelPend();e.stopPropagation();e.preventDefault()}return}
 if(e.key==='Enter'&&PEND&&(e.target.id==='cmd'&&!e.target.value.trim()||e.target===document.body&&!zeichnet())){e.preventDefault();e.stopPropagation();execPend()}},true);

/* ================= Einhängen ================= */
C.HOOKS.run=C.HOOKS.run||[];C.HOOKS.run.push(hookRun);
C.HOOKS.planDraw.push(lv=>ghost(lv));
// mod:btypen – Bürostandards stehen unter Datei › Einstellungen (mod/btypen.js), nicht mehr im Register; «Grundriss-Vorschläge» entfernt (IDEEN.md)
C.HOOKS.pbClick.push((k,v)=>{if(k!=='ki')return false;if(v==='sk')skOpen();return true});
C.kiSk={open:skOpen,get list(){return SKILLS}};
let SEEN=null;
C.HOOKS.refresh.push(()=>{
 // Vorschau bleibt, wenn weitergezeichnet wurde (execPend rechnet sie neu); eine andere Zeichnung verwirft sie
 if(PEND&&!DRY&&C.lastSnap!==PEND.before.last&&fremd(PEND.before)){if(PEND.log){PEND.log.erg='abgebrochen'}PEND=null;C.hl=new Set();panelUI();C.say('Vorschau verworfen – eine andere Zeichnung ist offen.','KI')}
 if(RUN&&!DRY&&!C.STILL&&C.lastSnap!==RUN.st0.last&&fremd(RUN.st0))RUN.halt('fremd');
 // Voreinstellungen aus den Bürostandards für neue Fenster
 if(neueOeffnungen()&&!DRY){C.lastSnap=C.snap();C.save(C.lastSnap)}
 if(ZULETZT&&!PEND&&!DRY&&hState(ZULETZT)!=='top')panelUI();
 histUI()});
function neueOeffnungen(){let ch=false;if(SEEN)for(const o of C.M.open){if(o.ks)continue;o.ks=1;ch=true;if(o.kind!=='fenster')continue;if(DEF.lage&&o.lage==='mw'&&DEF.lage!=='mw')o.lage=DEF.lage;if(DEF.mat&&o.mat==='Holz-Metall'&&DEF.mat!=='Holz-Metall')o.mat=DEF.mat}return ch}
(C.HOOKS.vorCommit=C.HOOKS.vorCommit||[]).push(()=>{neueOeffnungen()});// mod:tempo vor dem Speichern, sonst wird der Stand nach jedem Fenster ein zweites Mal gebaut
C.HOOKS.start.push(()=>{
 ORIG={sill:C.FTPL.map(t=>t.sill)};skLoad();skApply();addToolDefs();
 (C.M.store?C.M.store.open:C.M.open).forEach(o=>o.ks=1);SEEN=true;// ks = Voreinstellung geprüft
 const st=document.createElement('style');st.textContent=`
#kiPrev{position:absolute;right:10px;bottom:38px;z-index:6;background:#fff;border:2px solid var(--sel);border-radius:12px;box-shadow:0 6px 24px #0002;padding:10px 12px;max-width:360px;font-size:13px;display:none}
#kiVl{display:none;position:absolute;left:10px;bottom:38px;z-index:7;width:min(460px,calc(100% - 20px));max-height:calc(100% - 60px);overflow:auto;background:#fff;border:1px solid var(--rand);border-radius:12px;box-shadow:0 6px 24px #0002;padding:10px 14px;font-size:13px}#kiVl.on{display:block}#kiVl .vlk{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
#kiVlB svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;pointer-events:none}
.kierg{font-size:12px;font-weight:600;color:var(--leise)}.kierg.ausgefuehrt{color:var(--ok)}.kierg.fehler{color:#b3261e}ol.kih .kihb{display:flex;gap:6px;margin-top:3px}ol.kih details{font-size:12px;color:var(--leise)}ol.kih details ul{margin:2px 0;padding-left:16px}
.kidreh{display:inline-block;width:12px;height:12px;border:2px solid var(--rand);border-top-color:var(--sel);border-radius:50%;vertical-align:-2px;animation:kidreh 1s linear infinite}@keyframes kidreh{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.kidreh{animation-duration:4s}}
#kiPrev p{margin:4px 0}#kiPrev .kilz{list-style:none;margin:4px 0;padding:0}#kiPrev .kilz .zu{color:var(--leise)}body.kiwarte #plan,body.kiwarte #three{pointer-events:none}
#kiPrev .kiweg{color:#b3261e;font-weight:600;margin:6px 0}#kiPrev ol{margin:6px 0 4px;padding-left:20px}#kiPrev li{margin:2px 0}#kiPrev .sub,.kimodal .sub{color:var(--leise);font-size:12px;margin:4px 0}
.ib.pri{background:var(--akzent);color:#fff;border-color:var(--akzent)}.ib.pri:hover{background:#163a5c}
.kisw{display:inline-block;width:10px;height:10px;border-radius:2px;vertical-align:-1px;margin:0 2px 0 6px}.kisw.b{background:#0a84ff}.kisw.r{background:#d32f2f}
ol.kih{margin:0;padding-left:18px}ol.kih li{margin:0 0 5px}ol.kih li span{display:block}ol.kih li small{color:var(--leise);display:block}ol.kih li.zu span{text-decoration:line-through;color:var(--leise)}ol.kih .ib{margin-top:2px}
.kiopt{display:flex;gap:6px;align-items:center;margin:6px 0 0}
.kimodal{position:fixed;inset:0;background:#0006;display:none;align-items:center;justify-content:center;z-index:11}.kimodal.on{display:flex}
.kimodal>div{background:#fff;border-radius:14px;padding:18px 22px;max-width:1260px;width:94%;max-height:90vh;overflow:auto}.kimodal h2{margin:0 0 8px;font-size:20px}
#kiSk>div{max-width:820px}.kisk{display:flex;gap:14px;margin-top:8px}.kisl{list-style:none;margin:0;padding:0;width:230px;flex:none;max-height:52vh;overflow:auto;border:1px solid var(--rand);border-radius:10px}
.kisl li{padding:7px 10px;border-bottom:1px solid #eef1f4;cursor:pointer}.kisl li small{display:block;color:var(--leise)}.kisl li.on{background:var(--akz2);font-weight:600}.kisl li.neu{color:var(--akzent)}
.kise{flex:1;display:flex;flex-direction:column;gap:8px}.kise label{display:flex;flex-direction:column;font-size:12px;color:var(--leise);gap:3px}.kise input,.kise select,.kise textarea{font:inherit;font-size:14px;color:var(--ink);border:1px solid var(--rand);border-radius:8px;padding:6px 8px}
.kiro{background:#fff7e0;border:1px solid #f0dca0;color:#7a5200;border-radius:8px;padding:6px 10px;font-size:13px;margin:6px 0}.kigrund{font-size:12.5px;color:var(--leise);margin:4px 0}.kigrund summary{cursor:pointer}.kigrund ul{margin:4px 0 0;padding-left:18px}
.kipt{border-collapse:collapse;font-size:12px;width:100%}.kipt td{border-top:1px solid #eef1f4;padding:3px 5px}.kipt .ok{color:var(--ok)}.kipt .leise{color:var(--leise)}
.kigrf{display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap}.kigrf label{display:block;font-size:13px;margin:3px 0}.kigrf b{display:block;font-size:13px;margin-bottom:3px}.kigrf input[type=text],.kigrf #kiGrP{width:100%;font:inherit;padding:7px 9px;border:1px solid var(--rand);border-radius:8px}.kigrf input[size]{padding:3px 5px;border:1px solid var(--rand);border-radius:6px}
.kigrl{display:flex;gap:12px;flex-wrap:wrap;margin-top:8px}.kigrc{border:1px solid var(--rand);border-radius:12px;padding:8px;width:232px;display:flex;flex-direction:column;gap:2px}.kigrc:hover{border-color:var(--akzent)}.kigrc small{font-size:11px;color:var(--leise)}.kigrc small.ok{color:var(--ok)}.kigrc small.wa{color:var(--warn)}.kigrc b{font-size:13px}.kigrc .ib{margin-top:6px;align-self:flex-start}.kith{background:#fafbfc;border-radius:6px}`;
 document.head.appendChild(st);const go=$('#go');if(go&&!$('#kiVlB'))go.insertAdjacentHTML('beforebegin','<button type="button" class="ib" id="kiVlB" title="Verlauf der Aufträge" aria-label="Verlauf der Aufträge"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg></button>');histUI()});
