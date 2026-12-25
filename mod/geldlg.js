// mod:geldlg – Geländer-Baukasten, Bedienung: Auswahl rechts bzw. am Werkzeug, «Muster zeichnen», eigene Typen fürs Projekt oder als
// Bürostandard, Prüfung SIA 358/BFU mit Schnellkorrektur und begründeter Abweichung, Mengen, Befehle (Christian 22.12.2026).
// Rechnen und Zeichnen der Teile: mod/gelbau.js. Bürotypen: localStorage «bzcad-geltypen» {<Typ-ID>:{id,name,art,sp,mu}}, je Typ ein Eintrag, damit
// mod/buerostd.js beim Abgleich mit BAUZENTRO Typen von zwei Personen zusammenführt, statt eine Liste durch die andere zu ersetzen. Ein Bürotyp wird beim Verwenden ins Projekt kopiert (C.M.geltypen), damit alte Projekte bleiben, wie sie sind.
import {ART,TRAG,HL,FARBE,spec,vorgabe,typen,musterOf,pruefen,text,vorschau,ausSatz,umriss,kopie} from './gelbau.js';
import {MONT} from './gelaender.js';
const C=window.CAD,H=C.HOOKS,LS='bzcad-geltypen';
const esc=s=>C.esc(String(s??'')),$=(s,r=document)=>r.querySelector(s),num=v=>{const x=parseFloat(String(v).replace(',','.'));return isFinite(x)?x:null};
const f1=v=>String(Math.round(v*10)/10),cm=v=>f1(v*100),r4=v=>Math.round(v*1e4)/1e4;
const LAST=()=>C.gelLast,isGL=id=>/^GL\d/.test(id||'');
const buero=()=>{try{const o=JSON.parse(localStorage.getItem(LS)||'{}');return[...(Array.isArray(o.typen)?o.typen:[]),...Object.values(o).filter(t=>t&&!Array.isArray(t)&&t.id&&t.name)]}catch(e){return[]}};
const bueroSetzen=L=>{try{localStorage.setItem(LS,JSON.stringify(Object.fromEntries(L.map(t=>[t.id,t]))));window.dispatchEvent(new CustomEvent('bzcad-buerostd',{detail:LS}));return true}catch(e){return false}};
try{if(Array.isArray(JSON.parse(localStorage.getItem(LS)||'{}').typen))bueroSetzen(buero())}catch(e){}
const neuId=()=>'gt'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const typAn=el=>el&&el.typ&&(typen().find(t=>t.id===el.typ)||buero().find(t=>t.id===el.typ));

/* ================= Felder (rechts am Geländer und am Werkzeug) ================= */
// [Schlüssel, Beschriftung, Einheit (Faktor je m), Schritt]
const FE={stak:[['sb','Stab Breite mm',1000,1],['sa','Lichter Abstand cm',100,.5]],glas:[['gd','Glasstärke mm',1000,1]],streck:[['ml','Masche lang mm',1000,1],['mk','Masche kurz mm',1000,1],['ms','Stegbreite mm',1000,.5]],
 geflecht:[['gw','Maschenweite mm',1000,1],['gs','Draht Ø mm',1000,.5]],loch:[['ld','Loch Ø mm',1000,1],['lt','Lochabstand mm',1000,1]],blech:[['bd','Blechstärke mm',1000,.5]],seil:[['ea','Abstand cm',100,.5],['ed','Seil Ø mm',1000,1]],muster:[]};
const opt=(O,v)=>O.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v??'')?'selected':''}>${esc(b)}</option>`).join('');
const sel=(k,O,v,at='gb')=>`<select data-${at}="${k}">${opt(O,v)}</select>`,inp=(k,v,f,st)=>`<input type="number" data-gb="${k}" value="${f1(v*f)}" step="${st}" min="0">`;
function felder(el,g){const s=spec(el),R=C.row,P=typen(),B=buero().filter(b=>!P.some(p=>p.id===b.id));let o='';
 if(P.length||B.length)o+=R('Typ',`<select data-gb="typ"><option value="">– frei –</option>${P.length?`<optgroup label="Projekt">${opt(P.map(t=>[t.id,t.name]),el.typ)}</optgroup>`:''}${B.length?`<optgroup label="Bürostandard">${opt(B.map(t=>[t.id,t.name]),el.typ)}</optgroup>`:''}</select>`);
 o+=R('Füllung',sel('art',Object.entries(ART),s.art,'glk'));
 if(s.art==='muster')o+=`<div class="btns"><button class="ib" data-gba="zeichnen">${s.m?'Muster ändern':'Muster zeichnen'}</button></div>`+(s.m&&s.m.mod!=='blech'?R('Rahmen',sel('ra',[[1,'mit Rahmen'],[0,'ohne Rahmen']],+s.ra?1:0)):'');
 for(const [k,t,f,st] of FE[s.art])o+=R(t,inp(k,s[k],f,st));
 if(s.art==='geflecht')o+=R('Art',sel('gf',[['diag','Diagonalgeflecht'],['quad','Wellengitter (quadratisch)']],s.gf));if(s.art==='seil')o+=R('Richtung',sel('er',[['v','senkrecht'],['h','waagrecht (bekletterbar)']],s.er));
 o+=R('Tragwerk',sel('trag',Object.entries(TRAG),s.trag));if(s.trag==='pf')o+=R('Pfosten alle cm (max.)',inp('pa',s.pa,100,5))+R('Pfosten Breite mm',inp('pb',s.pb,1000,5))+(el.mont==='kons'?'':R('Montageplatte breit mm',inp('mb',s.mb,1000,5))+R('Montageplatte hoch mm',inp('mh',s.mh,1000,5)));
 o+=R('Handlauf',sel('hl',Object.entries(HL),s.hl))+R('Farbe',sel('fa',Object.entries(FARBE).map(([k,v])=>[k,v[0]]),s.fa));if(s.art!=='glas')o+=R('Farbe Füllung',sel('ff',[['','wie Tragwerk'],...Object.entries(FARBE).map(([k,v])=>[k,v[0]])],s.ff));
 o+=R('Montage',sel('mont',Object.entries(MONT),el.mont||'stirn','glk'));
 if(!g)return o;
 const p=pruefen(g),z=p.o;o=(g.kind==='voll'||g.kind==='aufsatz'?`<div class="gbv">${vorschau(g,232,104,{pr:p,id:'p'})}</div>`:'')+o;
 o+=`<div class="gbp ${z.length?z.some(x=>x.s==='f')&&!el.begr?'f':'w':'ok'}">${z.length?z.map(x=>esc(x.t)+'.').join('<br>'):g.kind==='keins'?'Brüstung genügt.':'SIA 358 und BFU eingehalten'+(p.oeff>.02?`: grösste Öffnung ${cm(p.oeff)} cm.`:'.')}</div>`;
 if(z.length||el.begr)o+=C.row('Bewusst abweichen',`<input data-gb="begr" value="${esc(el.begr||'')}" placeholder="Begründung" title="Ausnahme nur mit Einverständnis des Werkeigentümers (SIA 358 Ziffer 0 3). Die Begründung steht in der Prüfliste.">`);
 const t=typAn(el);o+=`<div class="gbt"><input data-gbn="1" placeholder="Name des Typs" value="${esc(t?t.name:'')}"><button class="ib" data-gba="projekt">Im Projekt speichern</button><button class="ib" data-gba="buero">Als Bürostandard</button>${t&&buero().some(b=>b.id===t.id)?'<button class="ib" data-gba="bueroweg" title="Der Typ bleibt in diesem Projekt">Aus Bürostandard entfernen</button>':''}</div>`+
  ((C.M.gelaender||[]).filter(x=>x.lv===el.lv).length>1?'<div class="btns"><button class="ib" data-gba="alle">Auf alle Geländer im Geschoss übertragen</button></div>':'');return o}
C.gelUI={felder,oeffnen:zeichner,typAnwenden,buero};

/* ---------- Ändern ---------- */
const ziel=t=>{if(t.closest('#topt'))return{el:LAST(),werk:1};const el=C.sel&&isGL(C.sel)&&C.findAny(C.sel);return el?{el}:null};
function fertig(z){if(z.werk){C.toolOpt();return}const L=LAST();L.art=z.el.art;L.mont=z.el.mont||'stirn';L.sp=kopie(z.el.sp||{});if(z.el.typ)L.typ=z.el.typ;else delete L.typ;C.commit()}
function setze(el,k,v){const d=vorgabe(el.art);el.sp=el.sp||{};if(v===d[k]||v==null)delete el.sp[k];else el.sp[k]=v;if(!Object.keys(el.sp).length)delete el.sp}
function typAnwenden(el,id){let t=typen().find(x=>x.id===id);if(!t){const b=buero().find(x=>x.id===id);if(!b)return false;t=kopie(b);C.M.geltypen=typen().concat([t])}el.art=t.art||'muster';el.sp=kopie(t.sp||{});if(t.mu)el.sp.mu=t.id;el.typ=t.id;return true}
function artSetzen(z,v){const el=z.el;if(v===el.art)return;const b={};for(const k of ['trag','pa','pb','hl','fa','ff'])if(el.sp&&el.sp[k]!==undefined)b[k]=el.sp[k];
 if(v==='muster'){const m=typen().find(t=>t.mu);if(!m){zeichner(z);return'offen'}b.mu=m.id}el.art=v;el.sp=b;delete el.typ}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;const gb=t.dataset.gb,gk=t.dataset.glk;if(!gb&&!(gk&&gk!=='h'))return;const z=ziel(t);if(!z)return;const el=z.el;
 if(gk==='mont')el.mont=t.value;else if(gk==='art'){if(artSetzen(z,t.value)==='offen'){z.werk?C.toolOpt():C.refresh();return}}
 else if(gb==='typ'){if(t.value)typAnwenden(el,t.value);else delete el.typ}
 else if(gb==='begr'){const v=t.value.trim();if(v)el.begr=v;else delete el.begr}
 else if(t.tagName==='SELECT'){setze(el,gb,gb==='ra'?+t.value:t.value);delete el.typ}
 else{const F=(FE[el.art]||[]).find(x=>x[0]===gb),f=F?F[2]:gb==='pa'?100:1000,v=num(t.value);setze(el,gb,v>0||v===0&&/^m[bh]$/.test(gb)?r4(v/f):null);if(gb==='lt'||gb==='ld'){const s=spec(el);if(s.lt<s.ld*1.1)setze(el,'lt',r4(s.ld*1.5))}delete el.typ}
 fertig(z)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-gba]');if(!b)return;const z=ziel(b);if(!z)return;const a=b.dataset.gba,el=z.el;
 if(a==='zeichnen'){zeichner(z);return}
 if(a==='alle'){let n=0;for(const x of C.M.gelaender)if(x!==el&&x.lv===el.lv){x.art=el.art;x.mont=el.mont;if(el.sp)x.sp=kopie(el.sp);else delete x.sp;if(el.typ)x.typ=el.typ;else delete x.typ;n++}C.commit();C.say(`Auf ${n} weitere Geländer im Geschoss übertragen.`);return}
 if(a==='bueroweg'){const t=typAn(el);if(t){if(!typen().some(x=>x.id===t.id))C.M.geltypen=typen().concat([kopie(t)]);bueroSetzen(buero().filter(x=>x.id!==t.id));fertig(z);C.say(`«${t.name}» ist kein Bürostandard mehr. In diesem Projekt bleibt der Typ.`)}return}
 const name=($('[data-gbn]',b.closest('.gbt'))||{}).value.trim();if(!name){C.say('Zuerst dem Typ einen Namen geben.');$('[data-gbn]',b.closest('.gbt')).focus();return}
 speichern(el,name,a==='buero')});
function speichern(el,name,fuerAlle){const mu=el.art==='muster'?musterOf((el.sp||{}).mu):null;
 // gleicher Name = gleicher Typ; ein Muster behält seine Nummer, damit alle Geländer damit verbunden bleiben
 let t=mu?typen().find(x=>x.id===el.sp.mu):typen().find(x=>x.name===name&&!x.mu);if(!t){t={id:neuId()};C.M.geltypen=typen().concat([t])}
 const sp=kopie(el.sp||{});delete sp.mu;Object.assign(t,{name,art:el.art,sp});if(mu)t.mu=mu;el.typ=t.id;if(mu)el.sp.mu=t.id;
 let ok=true;if(fuerAlle)ok=bueroSetzen(buero().filter(x=>x.id!==t.id&&x.name!==name).concat([kopie(t)]));fertig({el});C.say(!ok?'Bürostandard konnte nicht gespeichert werden (Speicher voll). Der Typ ist im Projekt gespeichert.':fuerAlle?`«${name}» ist Bürostandard und steht in jedem Projekt zur Wahl.`:`«${name}» ist in diesem Projekt gespeichert.`)}

/* ================= Prüfung ================= */
H.checks.push(()=>{const o=[];for(const el of C.M.gelaender||[]){if(el.ab||el.ph==='b')continue;const g=C.gelGeo(el);if(!g)continue;let p;try{p=pruefen(g)}catch(e){console.warn('gelbau Prüfung',e);continue}
  for(const x of p.o)o.push([el.begr?'i':x.s,`Geländer ${el.id} (${text(el)}): ${x.t}${el.begr?' – bewusst abweichend: '+el.begr:''}.`,el.id,'SIA 358 (Geländer und Brüstungen), BFU-Fachdokumentation 2.003']);
  // seitlich: Lücke bis zur Wand, zur Brüstung oder zum nächsten Geländer
  if(g.kind!=='keins')for(const [E,p,k,wo] of [[g.e0,g.a,-1,'a'],[g.e1,g.b,1,'b']]){if(E)continue;const d=C.gelSpalt(p,[g.u[0]*k,g.u[1]*k],el.lv,el.id);if(d>.1205)o.push([el.begr?'i':'f',`Geländer ${el.id} (${text(el)}): Lücke ${cm(d)} cm am ${wo==='a'?'Anfang':'Ende'} bis zum nächsten Bauteil, keine Kugel Ø 12 cm darf durchpassen.${el.begr?' Bewusst abweichend: '+el.begr+'.':''}`,el.id,'SIA 358 Ziffer 3 22, BFU-Fachdokumentation 2.003'])}
  // Dachrand vor dem Geländer, breit genug zum Stehen: Hinweis, nie still höher (Entscheid beim Büro)
  if(g.soll>1&&g.need<g.soll-.0005)o.push([el.begr?'i':'w',`Rand vor Geländer ${el.id}: ${C.fm(g.hP)} m hoch und begehbar, die Schutzhöhe zählt ab dort. Nötig ${C.fm(g.soll)} m ab Belag, gezeichnet ${C.fm(g.need)} m.${el.begr?' Bewusst abweichend: '+el.begr+'.':''}`,el.id,'SIA 358 Ziffer 3 12, BFU-Fachdokumentation 2.003 Kap. 6.1'])}return o});
if(C.hgFix){const F=(re,t,f)=>C.hgFix.push([re,t,c=>{const el=C.findAny(c[2]);if(!el||!isGL(c[2])||el.begr)return null;return f(el)}]);
 for(const RH of [/^Geländer GL\d+ .*: Höhe .*nötig/,/^Rand vor Geländer GL\d+: /])F(RH,'Höhe nach SIA 358',el=>{delete el.h;const g=C.gelGeo(el);if(g&&g.soll>g.need+.0005)el.h=Math.ceil(g.soll*200-1e-6)/200;return `Schutzhöhe ${C.fm(g?Math.max(g.soll,g.need):1)} m nach SIA 358 gesetzt.`});
 C.hgFix.push([/^Geländer GL\d+ .*: Lücke .* am (Anfang|Ende)/,'Bis zum Bauteil verlängern',c=>{const el=C.findAny(c[2]),g=el&&C.gelGeo(el);if(!g)return null;const k=/am Anfang/.test(c[1])?-1:1,d=C.gelSpalt(k<0?g.a:g.b,[g.u[0]*k,g.u[1]*k],el.lv,el.id);if(!d)return null;const L=Math.hypot(el.b[0]-el.a[0],el.b[1]-el.a[1])||1,v=[(el.b[0]-el.a[0])/L*k*d,(el.b[1]-el.a[1])/L*k*d],P=k<0?'a':'b';el[P]=[Math.round((el[P][0]+v[0])*1e4)/1e4,Math.round((el[P][1]+v[1])*1e4)/1e4];return `Geländer um ${cm(d)} cm verlängert.`}]);
 F(/^Geländer GL\d+ .*: Spalt /,'Stirnseitig montieren',el=>{if((el.mont||'stirn')==='stirn')return null;el.mont='stirn';return 'Geländer stirnseitig, nah an der Kante.'});
 F(/^Geländer GL\d+ \(Staketen\): Öffnung/,'Lichter Abstand 12 cm',el=>{setze(el,'sa',null);return 'Staketen mit höchstens 12 cm lichtem Abstand.'});
 F(/^Geländer GL\d+ \(Seile .*\): (Öffnung|Bekletterbar)/,'Seile senkrecht, 10 cm',el=>{setze(el,'er',null);setze(el,'ea',null);return 'Seile senkrecht, alle 10 cm.'});
 F(/^Geländer GL\d+ \((Streckmetall|Drahtgeflecht)\): Maschenweite/,'Masche verkleinern',el=>{for(const k of ['ml','mk','gw'])setze(el,k,null);return 'Maschenweite unter 40 mm.'});
 F(/^Geländer GL\d+ \(Lochblech\): Löcher/,'Löcher Ø 10 mm',el=>{setze(el,'ld',null);setze(el,'lt',null);return 'Lochblech Ø 10 mm.'});
 const RM=/^Geländer GL\d+ .*(: Eigenes Muster ist noch nicht|: Öffnung|: Bekletterbar)/;C.hgFix.push([{test:t=>RM.test(t)&&!/\((Staketen|Seile |Glas|Blech|Lochblech|Streckmetall|Drahtgeflecht)/.test(t)},'Muster ändern',c=>{const el=C.findAny(c[2]);if(el&&el.art==='muster')setTimeout(()=>zeichner({el}),0);return null}])}

/* ================= Mengen ================= */
H.mengenRows=H.mengenRows||[];H.mengenRows.push(put=>{for(const el of C.M.gelaender||[]){if(el.ab||el.ph==='b')continue;const g=C.gelGeo(el);if(!g||g.kind==='keins')continue;put('272.2','Geländer '+(g.kind==='handlauf'?'nur Handlauf':text(el,1)),(C.lvOf(el.lv)||{}).name||el.lv,g.L,'m',[el.id],el.lv)}});

/* ================= Befehle ================= */
// «geländer glas pfosten 1.20 handlauf holz», «geländer streckmetall ohne pfosten», «geländer muster rauten 10x20»
H.commands.push((s,orig)=>{const m=s.match(/^gel(?:ä|ae)nder\s+(.+)$/);if(!m||/^(setzen|terrasse|terrassen|überall|zeichnen|werkzeug)$/.test(m[1]))return;const q=m[1],G=C.sel&&isGL(C.sel)&&C.findAny(C.sel),el=G||LAST();
 const mu=q.match(/^(?:muster|struktur)\s+(.+)$/);
 if(mu){const g=G&&C.gelGeo(G),x=ausSatz(mu[1],feldH(g));if(!x)return 'Das Muster kenne ich nicht. Möglich: Rauten 10x20, schräge Stäbe alle 8 cm 60 Grad, Kreise 10 cm, Wellen, Schilf, Blech mit Schlitzen. Oder «Muster zeichnen».';const t={id:neuId(),name:mu[1][0].toUpperCase()+mu[1].slice(1),art:'muster',sp:{},mu:x};C.M.geltypen=typen().concat([t]);const b=kopie(el.sp||{});for(const k of Object.keys(b))if(!['trag','pa','pb','hl','fa','ff'].includes(k))delete b[k];el.art='muster';el.sp=Object.assign(b,{mu:t.id});el.typ=t.id}
 else{const A=[['geflecht',/geflecht|maschendraht|drahtnetz|wellengitter/],['streck',/streckmetall|strickmetall|streckgitter/],['loch',/lochblech/],['glas',/glas/],['seil',/seil/],['stak',/staket|stäbe|staebe/],['blech',/blech/]].find(a=>a[1].test(q));const z={el,werk:!G};
  const hl=q.match(/handlauf\s+(holz|rund|flach|rohr|ohne)/)||q.match(/(ohne) handlauf/),pf=q.match(/pfosten\s*(?:alle\s*)?(\d+(?:[.,]\d+)?)/),fa=Object.entries(FARBE).find(([k,v])=>new RegExp('\\b'+(k==='verz'?'verzinkt|feuerverzinkt':k==='cns'?'chromstahl|edelstahl|inox':k==='rost'?'corten|rost':k==='mess'?'messing|bronze':v[0].split(' ')[0].toLowerCase())).test(q));
  if(!A&&!hl&&!pf&&!fa&&!/pfosten/.test(q))return;if(A)artSetzen(z,A[0]);if(A&&A[0]==='geflecht'&&/wellengitter/.test(q))setze(el,'gf','quad');if(/ohne pfosten/.test(q))setze(el,'trag','ohne');else if(/pfosten/.test(q))setze(el,'trag',null);if(pf){let v=num(pf[1]);if(v>8)v/=100;setze(el,'pa',r4(v))}if(hl)setze(el,'hl',hl[1]);if(fa)setze(el,'fa',fa[0])}
 if(G)fertig({el:G});else{C.setTool('gelaender')}return `${G?'Geländer '+G.id:'Neues Geländer'}: ${text(el,1)}.${G?'':' Zwei Punkte entlang der Kante klicken, Doppelklick = ganze Kante.'}`});

/* ================= Muster zeichnen ================= */
const feldH=g=>{if(!g)return .85;const s=spec(g.el),pf=s.trag==='pf';return Math.max(.1,r4(g.top-.05-(pf?g.zFill:g.zPost+.06)-.04))};
const DEMO=el=>({el,L:2.6,base:0,zP:0,top:1,zPost:0,zFill:.08,kind:'voll',hP:0,wP:0,massiv:false,E:null});
const START=[['Rauten','Rauten 10x20'],['Schräge Stäbe','schräge Stäbe alle 10 cm 70 Grad'],['Kreise','Kreise 10 cm'],['Wellen','Wellen alle 10 cm'],['Schilf','Schilf'],['Blech mit Schlitzen','Blech mit Schlitzen alle 9 cm'],['Blech mit Rauten','Blech mit Rauten 10x20']];
let D=null;
function zeichner(z){schliessen();const el=z.el,g=!z.werk&&C.gelGeo(el),alt=el.art==='muster'&&(el.sp||{}).mu,t=alt&&typen().find(x=>x.id===alt);
 D={z,g:g&&g.kind==='voll'?g:null,id:t?t.id:null,name:t?t.name:'',mu:t?kopie(t.mu):{w:.2,h:feldH(g&&g.kind==='voll'?g:null),mod:'stab',fit:'ganz',t:.01,el:[]},wz:'l',sel:-1,pts:[],cur:null,undo:[],bild:null,v:null,b:.01};
 const d=document.createElement('div');d.id='gbDlg';d.innerHTML=`<div class="gbh"><b>Eigenes Geländer: ein Feld zeichnen</b><span>Das CAD wiederholt das Feld zwischen den Pfosten.</span><button data-gd="x" title="Schliessen (Esc)">×</button></div><div class="gbb"><div class="gbl"></div><div class="gbc"><svg id="gbsvg"></svg><div class="gbs"></div></div><div class="gbr"></div></div>`;document.body.appendChild(d);
 const s=$('#gbsvg',d);s.addEventListener('pointerdown',runter);s.addEventListener('pointermove',bewegen);s.addEventListener('pointerup',hoch);s.addEventListener('dblclick',e=>{e.preventDefault();abschluss()});s.addEventListener('contextmenu',e=>e.preventDefault());
 s.addEventListener('wheel',e=>{e.preventDefault();const p=roh(e),k=Math.exp(-e.deltaY*.0015),v=D.v,n=Math.max(80,Math.min(9000,v.k*k));v.x=p[0]-(p[0]-v.x)*v.k/n;v.y=p[1]-(p[1]-v.y)*v.k/n;v.k=n;malen()},{passive:false});
 d.addEventListener('click',klick);d.addEventListener('change',aendern);d.addEventListener('pointerdown',e=>e.stopPropagation());document.addEventListener('keydown',tasten,true);D.d=d;passend();leiste();malen();rechts()}
function schliessen(){if(!D)return;document.removeEventListener('keydown',tasten,true);D.d.remove();clearTimeout(D.tm);D=null}
const svgE=()=>$('#gbsvg',D.d);
function passend(){const b=svgE().getBoundingClientRect(),k=Math.min((b.height-50)/D.mu.h,(b.width-40)/(D.mu.w*1.6));D.v={k,x:D.mu.w/2-b.width/2/k,y:D.mu.h/2-b.height/2/k}}
const roh=e=>{const b=svgE().getBoundingClientRect();return[(e.clientX-b.left)/D.v.k+D.v.x,(b.bottom-e.clientY)/D.v.k+D.v.y]};
const S=p=>{const b=svgE().getBoundingClientRect();return[((p[0]-D.v.x)*D.v.k).toFixed(1),(b.height-(p[1]-D.v.y)*D.v.k).toFixed(1)]};
// Fang: vorhandene Punkte (auch im Nachbarfeld, damit das Muster anschliesst), dann Raster 0.5 cm; mit Umschalt frei
function fang(p,e,ohne){if(e&&e.shiftKey)return p.map(r4);const T=9/D.v.k,W=D.mu.w,Hh=D.mu.h;let b=null,bd=T;D.mu.el.forEach((x,i)=>{if(i===ohne)return;for(const q of x.p||(x.t==='k'?[[x.x,x.y]]:umriss(x).p))for(const o of [0,W,-W]){const d=Math.hypot(q[0]+o-p[0],q[1]-p[1]);if(d<bd){bd=d;b=[q[0]+o,q[1]]}}});if(b)return b.map(r4);
 const R=(v,...x)=>{for(const g of x)if(Math.abs(v-g)<T)return g;return Math.round(v*200)/200};return[r4(R(p[0],0,W,W/2)),r4(R(p[1],0,Hh,Hh/2))]}
const merken=()=>{D.undo.push(JSON.stringify(D.mu));if(D.undo.length>80)D.undo.shift()};
const treffer=p=>{const T=8/D.v.k;let b=-1,bd=T;D.mu.el.forEach((x,i)=>{const u=umriss(x),n=u.p.length,m=u.zu?n:n-1;for(let j=0;j<m;j++){const a=u.p[j],c=u.p[(j+1)%n],vx=c[0]-a[0],vy=c[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/(vx*vx+vy*vy||1))),d=Math.max(0,Math.hypot(p[0]-a[0]-vx*t,p[1]-a[1]-vy*t)-(x.w||0)/2);if(d<bd){bd=d;b=i}}});return b};
// Griffe des gewählten Elements
const griffe=x=>x.t==='r'?[[x.x,x.y],[x.x+x.b,x.y+x.h]]:x.t==='k'?[[x.x,x.y],[x.x+x.r,x.y]]:x.p;
function griffSetzen(x,i,p){if(x.t==='r'){const G=griffe(x);G[i]=p;Object.assign(x,{x:G[0][0],y:G[0][1],b:r4(G[1][0]-G[0][0]),h:r4(G[1][1]-G[0][1])})}else if(x.t==='k'){if(i){x.r=Math.max(.003,r4(Math.hypot(p[0]-x.x,p[1]-x.y)))}else{x.x=p[0];x.y=p[1]}}else x.p[i]=p}
function runter(e){svgE().setPointerCapture(e.pointerId);const q=roh(e);if(e.button!==0){D.schieb=[e.clientX,e.clientY];return}
 if(D.wz==='w'){const G=D.sel>=0?griffe(D.mu.el[D.sel]):[],gi=G.findIndex(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<9/D.v.k);if(gi>=0){merken();D.zieh={gi};return}
  D.sel=treffer(q);if(D.sel>=0){merken();D.zieh={von:q,x0:kopie(D.mu.el[D.sel]),leer:1}}leiste();malen();return}
 const p=fang(q,e),L=D.pts[D.pts.length-1];if(L&&Math.hypot(L[0]-p[0],L[1]-p[1])<.002)return;D.pts.push(p);
 if((D.wz==='r'||D.wz==='k')&&D.pts.length===2)abschluss();else malen()}
function bewegen(e){const q=roh(e);if(D.schieb){D.v.x-=(e.clientX-D.schieb[0])/D.v.k;D.v.y+=(e.clientY-D.schieb[1])/D.v.k;D.schieb=[e.clientX,e.clientY];malen();return}
 if(D.zieh){const x=D.mu.el[D.sel];if(D.zieh.gi!==undefined)griffSetzen(x,D.zieh.gi,fang(q,e,D.sel));else{D.zieh.leer=0;const f=e.shiftKey?v=>r4(v):v=>Math.round(v*200)/200,dx=f(q[0]-D.zieh.von[0]),dy=f(q[1]-D.zieh.von[1]),y=kopie(D.zieh.x0);if(y.p)y.p=y.p.map(p=>[r4(p[0]+dx),r4(p[1]+dy)]);else{y.x=r4(y.x+dx);y.y=r4(y.y+dy)}D.mu.el[D.sel]=y}malen();spaeter();return}
 if(D.wz!=='w'){D.cur=fang(q,e);malen()}}
function hoch(){if(D.zieh){if(D.zieh.leer)D.undo.pop();D.zieh=null;leiste();spaeter()}D.schieb=null}
function neuesEl(P){const w=D.b;if(D.wz==='l')return P.length>1?{t:'l',w,p:P}:null;if(D.wz==='p')return P.length>2?{t:'p',zu:1,f:1,w,p:P}:null;if(P.length<2)return null;const [a,b]=P;if(D.wz==='r')return Math.abs(b[0]-a[0])>.002&&Math.abs(b[1]-a[1])>.002?{t:'r',x:a[0],y:a[1],b:r4(b[0]-a[0]),h:r4(b[1]-a[1]),f:0,w}:null;const r=r4(Math.hypot(b[0]-a[0],b[1]-a[1]));return r>.002?{t:'k',x:a[0],y:a[1],r,f:0,w}:null}
function abschluss(){if(!D.pts.length)return;const x=neuesEl(D.pts);D.pts=[];if(x){merken();D.mu.el.push(x);D.sel=D.mu.el.length-1}leiste();malen();spaeter()}
function zurueck(){if(D.pts.length){D.pts.pop();malen();return}const s=D.undo.pop();if(!s)return;D.mu=JSON.parse(s);D.sel=-1;leiste();malen();spaeter()}
function weg(){if(D.sel<0)return;merken();D.mu.el.splice(D.sel,1);D.sel=-1;leiste();malen();spaeter()}
function tasten(e){if(!D)return;const inI=e.target&&e.target.matches&&e.target.matches('input,select,textarea');
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(D.pts.length){if(D.wz==='l'||D.wz==='p')abschluss();else{D.pts=[];malen()}}else schliessen();return}
 if(inI){if(e.key==='Enter'){e.stopPropagation();if(e.target.dataset.ge==='satz')satz();else e.target.blur()}return}
 e.stopPropagation();if(e.key==='Enter'){e.preventDefault();abschluss()}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();weg()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();zurueck()}}
const WZ={w:'Wählen',l:'Stab / Linie',r:'Rechteck',k:'Kreis',p:'Fläche'};
function leiste(){const m=D.mu,x=m.el[D.sel],R=(a,b)=>`<label>${a}</label>${b}`,N=(k,v,st=.5)=>`<input type="number" data-ge="${k}" value="${v}" step="${st}">`;
 $('.gbl',D.d).innerHTML=`<div class="gbw">${Object.entries(WZ).map(([k,v])=>`<button data-gw="${k}" class="${D.wz===k?'on':''}">${v}</button>`).join('')}</div>
 <div class="gbg">${R('Feld Breite cm',N('w',cm(m.w)))}${R('Feld Höhe cm',N('h',cm(m.h)))}${R('Ausführung',`<select data-ge="mod">${opt([['stab','Stäbe'],['blech','Blech, Löcher']],m.mod)}</select>`)}${R(m.mod==='blech'?'Blechstärke mm':'Tiefe mm',N('t',f1(m.t*1000),1))}${R('Randfelder',`<select title="Ganze Felder: das Muster wird leicht gestreckt, bis es zwischen den Pfosten aufgeht. Anschneiden: Muster in wahrer Grösse, mittig, am Pfosten abgeschnitten." data-ge="fit">${opt([['ganz','ganze Felder'],['rand','anschneiden']],m.fit)}</select>`)}${R(m.mod==='blech'?'Schlitzbreite mm':'Stabbreite mm',N('b',f1((x&&x.w||D.b)*1000),1))}</div>
 ${x?`<div class="gbg gbx"><b>Gewählt: ${{l:'Stab',r:'Rechteck',k:'Kreis',p:'Fläche'}[x.t]}</b>${x.t==='r'?R('Breite cm',N('eb',cm(Math.abs(x.b)),.1))+R('Höhe cm',N('eh',cm(Math.abs(x.h)),.1)):x.t==='k'?R('Durchmesser cm',N('er',cm(x.r*2),.1)):''}${x.t!=='l'&&m.mod!=='blech'?R('Füllung',`<select data-ge="ef">${opt([[0,'nur Umriss'],[1,'voll']],x.f?1:0)}</select>`):''}<button data-gd="weg">Löschen</button></div>`:''}
 <div class="gbg gbx"><b>Vorlage oder Satz</b><input class="gbq" data-ge="satz" placeholder="z. B. schräge Stäbe alle 8 cm 60 Grad"><div class="gbv7">${START.map(([a,b])=>`<button data-gs="${esc(b)}">${a}</button>`).join('')}</div></div>
 <div class="gbg gbx"><b>Skizze oder Foto zum Nachzeichnen</b><input class="gbq" type="file" accept="image/*" data-ge="bild">${D.bild?R('Breite cm',N('bw',cm(D.bild.w)))+'<button data-gd="bildweg">Bild entfernen</button>':''}</div>
 <div class="btns"><button data-gd="zurueck" title="Ctrl+Z">Rückgängig</button><button data-gd="leer">Alles löschen</button><button data-gd="passend">Einpassen</button></div>`}
function malen(){const m=D.mu,s=svgE(),v=D.v,b=s.getBoundingClientRect(),P=p=>S(p).join(','),W=m.w,Hh=m.h;let o='';
 if(D.bild){const a=S([0,D.bild.w*D.bild.v]);o+=`<image href="${D.bild.u}" x="${a[0]}" y="${a[1]}" width="${D.bild.w*v.k}" height="${D.bild.w*D.bild.v*v.k}" preserveAspectRatio="none" opacity=".5"/>`}
 const st=[.005,.01,.05,.1].find(x=>x*v.k>=9)||.1,x0=Math.floor(v.x/st)*st,y0=Math.floor(v.y/st)*st;let g='';for(let x=x0;x<v.x+b.width/v.k;x+=st)g+=`M${S([x,0])[0]} 0V${b.height}`;for(let y=y0;y<v.y+b.height/v.k;y+=st)g+=`M0 ${S([0,y])[1]}H${b.width}`;o+=`<path d="${g}" stroke="#e6eaf0" fill="none"/>`;
 const el=(x,dx,op,on)=>{const u=umriss(x),q=u.p.map(p=>P([p[0]+dx,p[1]])).join(' '),voll=u.zu&&(u.f||m.mod==='blech'),col=on?'#0a84ff':m.mod==='blech'?'#5b6673':'#22272e';return`<${u.zu?'polygon':'polyline'} points="${q}" fill="${voll?(m.mod==='blech'?'#fff':col):'none'}" stroke="${col}" stroke-width="${voll?1.5:Math.max(1.5,(x.w||.01)*v.k).toFixed(1)}" opacity="${op}"/>`};
 if(m.mod==='blech'){const a=S([-W,Hh]);o+=`<rect x="${a[0]}" y="${a[1]}" width="${3*W*v.k}" height="${Hh*v.k}" fill="#c9d0d7" opacity=".6"/>`}
 for(const dx of [-W,W])for(const x of m.el)o+=el(x,dx,.28);m.el.forEach((x,i)=>{o+=el(x,0,1,i===D.sel)});
 const n=D.pts.length?neuesEl(D.pts.concat(D.cur?[D.cur]:[]))||(D.pts.length>1||D.cur?{t:'l',w:.002,p:D.pts.concat(D.cur?[D.cur]:[])}:null):null;if(n)o+=el(n,0,.7,true);
 const a=S([0,Hh]);o+=`<rect x="${a[0]}" y="${a[1]}" width="${W*v.k}" height="${Hh*v.k}" fill="none" stroke="#0a84ff" stroke-dasharray="6 4" pointer-events="none"/>`;
 if(D.wz==='w'&&D.sel>=0)for(const p of griffe(m.el[D.sel])){const q=S(p);o+=`<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="#fff" stroke="#0a84ff" stroke-width="2"/>`}
 if(D.cur&&D.wz!=='w'){const q=S(D.cur);o+=`<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="none" stroke="#0a84ff"/>`}
 s.innerHTML=o;const L=D.pts[D.pts.length-1],c=D.cur;$('.gbs',D.d).textContent=L&&c?`${cm(Math.hypot(c[0]-L[0],c[1]-L[1]))} cm, ${f1(Math.atan2(c[1]-L[1],c[0]-L[0])*180/Math.PI)}°`+(D.wz==='l'||D.wz==='p'?' · Enter oder Doppelklick beendet':' · zweiter Klick beendet'):D.wz==='w'?'Anklicken wählt, ziehen verschiebt. Mausrad zoomt, rechte Taste verschiebt das Blatt.':c?`${cm(c[0])} / ${cm(c[1])} cm · Fang 0.5 cm, mit Umschalt frei`:'Ersten Punkt klicken.'}
const spaeter=()=>{clearTimeout(D.tm);D.tm=setTimeout(()=>D&&rechts(),120)};
function probe(){const el=kopie({art:'muster',sp:D.z.el.sp||{}});for(const k of Object.keys(el.sp))if(!['trag','pa','pb','hl','fa','ff','ra'].includes(k))delete el.sp[k];el._mu=D.mu;return D.g?Object.assign({},D.g,{el}):DEMO(el)}
function rechts(){const g=probe(),p=pruefen(g),leer=!D.mu.el.length,n=$('[data-gd-name]',D.d);if(n)D.name=n.value;
 $('.gbr',D.d).innerHTML=`<b>${D.g?'Eingepasst in dieses Geländer':'Eingepasst (Beispiel 2.60 m)'}</b><div class="gbv">${vorschau(g,330,190,{pr:p,id:'d'})}</div><div class="gbp ${leer?'':p.o.length?p.o.some(x=>x.s==='f')?'f':'w':'ok'}">${leer?'Noch nichts gezeichnet.':p.o.length?p.o.map(x=>esc(x.t)+'.').join('<br>'):`SIA 358 und BFU eingehalten: grösste Öffnung ${cm(p.oeff)} cm.`}</div>
 <label class="gbnl">Name<input data-gd-name="1" value="${esc(D.name)}" placeholder="z. B. Rautengeländer"></label><label class="gbck"><input type="checkbox" data-gd-buero="1" ${D.buero?'checked':''}> auch als Bürostandard speichern</label><div class="btns"><button class="gbok" data-gd="ok" ${leer?'disabled':''}>Übernehmen</button><button data-gd="x">Abbrechen</button></div>`}
function satz(q){const i=$('[data-ge="satz"]',D.d);q=q||i.value;const m=ausSatz(q,D.mu.h);if(!m){$('.gbs',D.d).textContent='Das kenne ich nicht. Möglich: Rauten, schräge Stäbe, Kreise, Wellen, Schilf, Schlitze, je mit Massen; «Blech mit …» schneidet aus.';return}merken();D.mu=m;D.sel=-1;D.pts=[];if(!D.name){const n=q.replace(/\s+(alle|\d).*$/,'');D.name=n[0].toUpperCase()+n.slice(1)};const n=$('[data-gd-name]',D.d);if(n&&!n.value)n.value=D.name;passend();leiste();malen();rechts()}
function klick(e){const w=e.target.closest('[data-gw]'),s=e.target.closest('[data-gs]'),b=e.target.closest('[data-gd]');if(w){D.pts=[];D.wz=w.dataset.gw;D.sel=-1;leiste();malen();return}if(s){satz(s.dataset.gs);return}if(!b)return;const a=b.dataset.gd;
 if(a==='x')schliessen();else if(a==='weg')weg();else if(a==='zurueck')zurueck();else if(a==='passend'){passend();malen()}else if(a==='leer'){merken();D.mu.el=[];D.sel=-1;D.pts=[];leiste();malen();rechts()}else if(a==='bildweg'){D.bild=null;leiste();malen()}else if(a==='ok')uebernehmen()}
function aendern(e){const t=e.target,k=t.dataset.ge;if(t.dataset.gdBuero){D.buero=t.checked;return}if(!k||k==='satz')return;const m=D.mu,x=m.el[D.sel],v=num(t.value);
 if(k==='bild'){const f=t.files&&t.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{if(!D)return;const q=i.naturalHeight/i.naturalWidth;D.bild={u:r.result,v:q,w:m.h/q};leiste();malen()};i.src=r.result};r.readAsDataURL(f);return}
 if(k==='bw'){if(v>0)D.bild.w=v/100;malen();return}merken();
 if(k==='w'&&v>=2)m.w=r4(v/100);else if(k==='h'&&v>=5)m.h=r4(v/100);else if(k==='t'&&v>0)m.t=v/1000;else if(k==='mod'||k==='fit')m[k]=t.value;else if(k==='b'&&v>0){D.b=v/1000;if(x)x.w=D.b}
 else if(x&&k==='ef')x.f=+t.value;else if(x&&k==='eb'&&v>0)x.b=Math.sign(x.b)*v/100;else if(x&&k==='eh'&&v>0)x.h=Math.sign(x.h)*v/100;else if(x&&k==='er'&&v>0)x.r=v/200;
 if(k==='mod'&&m.mod==='blech'&&m.t>.006)m.t=.004;leiste();malen();rechts()}
function uebernehmen(){if(!D.mu.el.length)return;if(D.pts.length)abschluss();const z=D.z,el=z.el,name=($('[data-gd-name]',D.d).value||'').trim()||'Eigenes Muster '+(typen().filter(t=>t.mu).length+(D.id?0:1));
 let t=D.id&&typen().find(x=>x.id===D.id);if(!t){t={id:neuId()};C.M.geltypen=typen().concat([t])}const sp=kopie(el.sp||{});for(const k of Object.keys(sp))if(!['trag','pa','pb','hl','fa','ff','ra'].includes(k))delete sp[k];
 Object.assign(t,{name,art:'muster',sp:kopie(sp),mu:D.mu});const ex=z.werk?el:C.findAny(el.id);if(ex){ex.art='muster';ex.sp=Object.assign(sp,{mu:t.id});ex.typ=t.id}const bu=D.buero;if(bu)bueroSetzen(buero().filter(x=>x.id!==t.id&&x.name!==name).concat([kopie(t)]));
 schliessen();if(z.werk)C.commit();if(ex)fertig({el:ex,werk:z.werk});const n=(C.M.gelaender||[]).filter(x=>x.sp&&x.sp.mu===t.id).length;C.say(`«${name}» gespeichert${bu?' und als Bürostandard abgelegt':''}${n>1?`, gilt für ${n} Geländer`:''}.`)}

const css=document.createElement('style');css.textContent=`
.gbv{border:1px solid var(--rand);border-radius:8px;overflow:hidden;background:#fff;margin:4px 0 8px}.gbv svg{display:block;width:100%;height:auto}
.gbp{border-left:3px solid #2e7d32;background:#eaf5eb;padding:5px 8px;border-radius:4px;font-size:12px;line-height:1.35;margin:6px 0}.gbp.f{border-color:#b3261e;background:#fdecea}.gbp.w{border-color:#d4a017;background:#fef6e0}
.gbt{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.gbt input{flex:1 1 100%;border:1px solid var(--rand);border-radius:7px;padding:5px 7px;font:inherit}
#gbDlg{position:fixed;inset:5vh 5vw;z-index:2000;background:#fff;border:1px solid #c9ced6;border-radius:12px;box-shadow:0 18px 50px #0004;display:flex;flex-direction:column;font:13px/1.35 system-ui,sans-serif;color:#16181d}
#gbDlg .gbh{display:flex;gap:10px;align-items:baseline;padding:10px 14px;border-bottom:1px solid #e3e6ea}#gbDlg .gbh b{font-size:15px}#gbDlg .gbh span{color:#61656e;flex:1}#gbDlg .gbb{display:flex;flex:1;min-height:0}
#gbDlg button{font:inherit;padding:5px 9px;border:1px solid #c9ced6;background:#f7f8fa;border-radius:7px;cursor:pointer}#gbDlg button.on,#gbDlg .gbok{background:#1f4e79;color:#fff;border-color:#1f4e79}#gbDlg button:disabled{opacity:.45}
#gbDlg .gbl{width:250px;overflow:auto;padding:10px 12px;border-right:1px solid #e3e6ea}#gbDlg .gbr{width:360px;overflow:auto;padding:12px 14px;border-left:1px solid #e3e6ea}#gbDlg .gbc{flex:1;min-width:0;display:flex;flex-direction:column}
#gbDlg #gbsvg{flex:1;width:100%;min-height:0;touch-action:none;cursor:crosshair;background:#fcfdfe}#gbDlg .gbs{padding:5px 10px;border-top:1px solid #e3e6ea;color:#61656e;font-size:12px;min-height:18px}
#gbDlg .gbw{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}#gbDlg .gbg{display:grid;grid-template-columns:104px minmax(0,1fr);gap:5px 8px;align-items:center;margin:6px 0}#gbDlg .gbg label{color:#61656e;font-size:12px}#gbDlg input:not([type=checkbox]),#gbDlg select{font:inherit;width:100%;box-sizing:border-box;border:1px solid #c9ced6;border-radius:6px;padding:4px 6px;background:#fff}
#gbDlg .gbx{border-top:1px solid #eef0f3;padding-top:8px}#gbDlg .gbx b,#gbDlg .gbq,#gbDlg .gbv7,#gbDlg .gbx>button{grid-column:1/-1}#gbDlg .gbv7{display:flex;flex-wrap:wrap;gap:4px}#gbDlg .gbv7 button{font-size:12px;padding:3px 7px}#gbDlg .btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#gbDlg .gbnl{display:block;margin:10px 0 6px;color:#61656e}#gbDlg .gbck{display:flex;gap:6px;align-items:center}
@media(max-width:1000px){#gbDlg{inset:0;border-radius:0}#gbDlg .gbl{width:200px}#gbDlg .gbr{width:250px}}`;document.head.appendChild(css);
