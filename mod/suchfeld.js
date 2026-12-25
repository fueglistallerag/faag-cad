// mod:suchfeld – Finden und Befehlen in einem Feld (Kernliste Nr. 13, Christian 16.12.2026: «Suchfeld finde ich gut … kann mit der
// KI-Befehlszeile kombiniert werden»). Ersetzt Filter/Sichtbarkeiten: «Türen EI30» hebt vorübergehend hervor.
// - Befehlsfeld #cmd = das eine Feld: Ctrl+K oder «/» springt hinein, Vorschläge beim Tippen (Pfeiltasten, Enter):
//   Finden, Bauteile, Werkzeuge, Ansichten/Blätter, Befehle, Hilfe.
// - Finden: «Fenster Holz», «Türen EI30», «Räume unter 10 m²», «Wände Beton OG» → Mehrfachauswahl (hl), Rest abgedunkelt,
//   Leiste mit Anzahl, ‹ › springt zum nächsten Treffer, Esc oder leeres Feld hebt auf, «so drucken» merkt es fürs Blatt.
// - Befehlen auf die Treffer: «alle auf Kunststoff», «alle auf EI30», «alle löschen» (Rückfrage), «Breite 1.20», «Höhe 2.10»,
//   «Brüstung 90», «alle Abbruch»; «Schnitt durch die Treppe». Je ein Rückgängig-Schritt. Sätze gehen weiter an mod/ki.js.
// - Index je Modellstand (C.VER), Suche über vorbereitete Texte (Zeit in C.SF_MS).
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s),esc=s=>C.esc(String(s==null?'':s));
const cm=x=>Math.round(x*100),f2=x=>(Math.round(x*100)/100).toFixed(2);

/* ---------- Text normalisieren ---------- */
function nz(s){return String(s||'').toLowerCase().replace(/(\d),(\d)/g,'$1.$2').replace(/ß/g,'ss').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/[éè]/g,'e')
 .replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/²/g,'2').replace(/­/g,'').replace(/[-_,;:()«»"'!?]/g,' ').replace(/\b(r?ei|e)\s+(\d{2})\b/g,'$1$2').replace(/\s+/g,' ').trim()}
const hasW=(t,tok)=>(' '+t).includes(' '+tok);

/* ---------- Index ---------- */
let IDX=[],IKEY='';
const lvName=id=>{const l=C.lvOf(id);return l?l.name:id||''};
const phW=e=>e.ph==='b'?(e.ab?'abbruch':'bestand'):'neu';
function ctr(id){const e=C.findAny(id),k=C.kindOf(id);if(!e)return null;
 try{if(k==='room'){const P=e.poly;let x=0,y=0;P.forEach(q=>{x+=q[0];y+=q[1]});return[x/P.length,y/P.length]}
  if(k==='wall')return[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2];
  if(k==='open'){const w=C.M.walls.find(v=>v.id===e.wall);C.joints();const I=C.infC.get(w.id);return C.pt(I,e.t,(I.d[0]+I.d[I.ly.length])/2)}
  if(k==='stair'){const P=C.stairGeo(e).poly;let x=0,y=0;P.forEach(q=>{x+=q[0];y+=q[1]});return[x/P.length,y/P.length]}
  if(k==='kamin'){const P=C.kRect(e);let x=0,y=0;P.forEach(q=>{x+=q[0];y+=q[1]});return[x/P.length,y/P.length]}}catch(err){}
 if(e.p)return e.p;if(e.a)return e.a;return null}
function levelOf(id){const e=C.findAny(id);if(!e)return null;if(C.kindOf(id)==='open'){const w=C.M.walls.find(v=>v.id===e.wall);return w&&w.lv}return e.lv}
function build(){const M=C.M,L=[];const lvT=lv=>lv?nz(lv+' '+lvName(lv)):'';
 for(const o of M.open){const w=M.walls.find(v=>v.id===o.wall);if(!w)continue;const isF=o.kind==='fenster';const nm=C.on(o);
  const t=nz([isF?'fenster':'tur ture',o.art||'',o.mat||'',o.typName||'',o.fam||'',o.tpl||'',cm(o.w)+'/'+cm(o.h),o.nr?'nr '+o.nr+' '+o.nr:'',o.bsk?o.bsk+' brandschutz brandschutztur':'',phW(o),lvT(w.lv)].join(' '));
  L.push({id:o.id,k:isF?'fenster':'tuer',lv:w.lv,t,w:o.w,name:nm,sub:[o.mat,o.bsk&&o.bsk.replace(/^(E|EI)(\d)/,'$1 $2'),cm(o.w)+'/'+cm(o.h),lvName(w.lv)].filter(Boolean).join(' · ')})}
 for(const w of M.walls){const T=C.WT[w.type]||{};const mats=(T.layers||[]).map(l=>C.MATNAME[l[0]]||l[0]).join(' ');
  L.push({id:w.id,k:'wall',lv:w.lv,t:nz(['wand mauer',w.type,T.kurz||'',T.name||'',mats,w.bsk?w.bsk+' brandschutz':'',phW(w),lvT(w.lv)].join(' ')),name:(T.name||T.kurz||'Wand'),sub:[T.kurz,lvName(w.lv)].filter(Boolean).join(' · ')})}
 for(const r of M.rooms){const a=Math.abs(C.polyArea(r.poly));L.push({id:r.id,k:'room',lv:r.lv,area:a,t:nz(['raum',r.name||'',r.nutz||'',r.nr||'',(C.NUTZ||{})[r.nutz]||'',lvT(r.lv)].join(' ')),name:r.name||'Raum',sub:[f2(a)+' m²',r.nutz,lvName(r.lv)].filter(Boolean).join(' · ')})}
 for(const st of M.stairs)L.push({id:st.id,k:'stair',lv:st.lv,t:nz('treppe '+phW(st)+' '+lvT(st.lv)),name:'Treppe '+cm(st.w||1),sub:lvName(st.lv)});
 for(const K of M.kamine||[])L.push({id:K.id,k:'kamin',lv:K.lv||(M.levels[0]||{}).id,t:nz('kamin '+phW(K)),name:'Kamin',sub:''});
 const ord=id=>{const i=M.levels.findIndex(l=>l.id===id);return i<0?99:i};L.sort((a,b)=>ord(a.lv)-ord(b.lv));return L}
function index(){const k=[C.VER,C.M.pv,C.M.av,C.M.open.length,C.M.walls.length,C.M.rooms.length].join('|');if(k!==IKEY){IDX=build();IKEY=k}return IDX}

/* ---------- Suche zerlegen ---------- */
const VERB=/^(?:zeig(?:e|en)?|finde?n?|such(?:e|en)?|markier\w*|hervorheb\w*|wo sind|wo ist)\b\s*/;
const STOP=new Set(['alle','alles','die','der','das','den','dem','mir','mit','im','in','aus','und','sind','ist','auf','mal','bitte','mit','hervor','an']);
const KIND={fenster:'fenster',tur:'tuer',turen:'tuer',ture:'tuer',wand:'wall',wande:'wall',mauer:'wall',mauern:'wall',raum:'room',raume:'room',treppe:'stair',treppen:'stair',kamin:'kamin',kamine:'kamin',offnung:'open',offnungen:'open'};
const KNM={fenster:['Fenster','Fenster'],tuer:['Tür','Türen'],wall:['Wand','Wände'],room:['Raum','Räume'],stair:['Treppe','Treppen'],kamin:['Kamin','Kamine'],open:['Öffnung','Öffnungen']};
function parse(q){let s=nz(q).replace(/^(?:bauzentro|claude)\s+/,'');const P={q,verb:false,kinds:new Set(),lv:null,num:null,toks:[],find:false,hits:[]};
 if(VERB.test(s)){P.verb=true;s=s.replace(VERB,'')}
 const nm=s.match(/(?:^|\s)(unter|kleiner als|kleiner|weniger als|bis|<|uber|grosser als|grosser|mehr als|ab|>)\s*(\d+(?:\.\d+)?)\s*(m2|qm|m|cm)?(?=\s|$)/);
 if(nm){P.num={op:/unter|klein|wenig|bis|</.test(nm[1])?'<':'>',v:+nm[2],u:nm[3]||''};s=s.replace(nm[0],' ')}
 const lvs=C.M.levels.map(l=>[l.id,nz(l.id),nz(l.name)]);
 for(let t of s.split(' ')){if(!t||STOP.has(t))continue;
  if(KIND[t]){P.kinds.add(KIND[t]);continue}
  const kx=Object.keys(KIND).sort((a,b)=>b.length-a.length).find(k=>t.length>k.length+2&&t.endsWith(k));
  if(kx){P.kinds.add(KIND[kx]);t=t.slice(0,-kx.length)}// «Brandschutztüren» → Türen + «brandschutz»
  const lv=lvs.find(x=>x[1]===t||x[2]===t);if(lv){P.lv=lv[0];continue}
  P.toks.push(t)}
 // kurze Befehle des Kerns nicht wegnehmen: «kamin» allein setzt einen Kamin
 const lone=!P.verb&&!P.toks.length&&!P.lv&&!P.num&&P.kinds.size===1&&P.kinds.has('kamin');
 P.find=(P.verb||P.kinds.size>0)&&!lone&&(P.kinds.size>0||P.toks.length>0);
 if(!P.find)return P;
 const ks=P.kinds;P.hits=index().filter(e=>{
  if(ks.size&&!(ks.has(e.k)||(ks.has('open')&&(e.k==='fenster'||e.k==='tuer'))))return false;
  if(P.lv&&e.lv!==P.lv)return false;
  if(P.num){const fl=P.num.u==='m2'||P.num.u==='qm'||(e.k==='room'&&!P.num.u);let x=fl?e.area:e.w;if(x==null)return false;let v=P.num.v;if(!fl&&(P.num.u==='cm'||(!P.num.u&&v>=10)))v/=100;if(P.num.op==='<'?!(x<v):!(x>v))return false}
  for(const t of P.toks)if(!hasW(e.t,t))return false;return true});
 return P}
function labOf(P){const k=[...P.kinds][0];const nm=k&&KNM[k]?KNM[k][1]:'Bauteile';return nm+(P.toks.length?' '+P.toks.join(' '):'')+(P.num?' '+(P.num.op==='<'?'unter':'über')+' '+P.num.v+(P.num.u==='m2'||P.num.u==='qm'||k==='room'&&!P.num.u?' m²':P.num.u?' '+P.num.u:''):'')+(P.lv?' '+P.lv:'')}

/* ---------- Hervorheben ---------- */
let SF=null;// {q,lab,ids,i}
const active=()=>!!(SF&&SF.ids.length&&C.hl&&C.hl.size&&C.hl.has(SF.ids[0]));
const sv=v=>{const f=C.setView||(window.__cad&&window.__cad.setView);if(f)f(v)};
function doFind(P,keepText){const ids=P.hits.map(e=>e.id);SF={q:P.q,lab:labOf(P),ids,i:-1};
 if(C.viewMode==='layout'||C.viewMode==='schnitt'||C.viewMode==='ansicht')sv('plan');
 C.sel=null;C.hl=new Set(ids);
 if(ids.length&&!ids.some(id=>levelOf(id)===C.M.cur)){const lv=levelOf(ids[0]);if(lv)C.setLevel(lv);C.hl=new Set(ids)}
 C.refresh(true);bar();
 if(keepText){const c=$('#cmd');c.value=P.q;setTimeout(()=>{c.value=P.q;c.select()},0)}
 if(!ids.length)return 'Keine Treffer für «'+P.q+'».';
 const per={};ids.forEach(id=>{const l=levelOf(id);per[l]=(per[l]||0)+1});
 const pl=Object.keys(per).length>1?' ('+Object.entries(per).map(([l,n])=>l+' '+n).join(', ')+')':'';
 return `${ids.length} Treffer: ${SF.lab}${pl}. Hervorgehoben, Rest abgedunkelt. › springt zum nächsten, Esc hebt auf. Danach z. B. «alle auf Kunststoff», «Breite 1.20», «alle löschen», «so drucken».`}
function clearSF(quiet){const had=!!SF;if(SF&&C.hl&&SF.ids.some(id=>C.hl.has(id)))C.hl=new Set();SF=null;askClose();bar();if(had){C.refresh(true);if(!quiet)C.say('Hervorhebung aufgehoben.')}}
function step(d){if(!active())return;const n=SF.ids.length;SF.i=((SF.i+d)%n+n)%n;const id=SF.ids[SF.i];const lv=levelOf(id);
 if(C.viewMode!=='plan'&&C.viewMode!=='beide')sv('plan');
 if(lv&&lv!==C.M.cur){const h=C.hl;C.setLevel(lv);C.hl=h}
 const c=ctr(id);if(c){C.pv.cx=c[0];C.pv.cy=c[1];if(C.pv.s<70)C.pv.s=90}
 C.renderPlan();bar();const ix=index().find(e=>e.id===id);C.say(`Treffer ${SF.i+1} von ${n}: ${ix?ix.name+(ix.sub?' · '+ix.sub:''):id}`)}

/* ---------- Leiste mit Anzahl ---------- */
function bar(){let b=$('#sfBar');const host=$('#plan');if(!host)return;
 if(!b){b=document.createElement('div');b.id='sfBar';host.appendChild(b);
  b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{const x=e.target.closest('[data-sf],[data-sfd]');if(!x)return;e.stopPropagation();
   if(x.dataset.sfd){delPick(x.dataset.sfd);return}
   const a=x.dataset.sf;if(a==='next')step(1);else if(a==='prev')step(-1);else if(a==='druck')C.say(soDrucken());else if(a==='x')clearSF()})}
 if(ASK){b.className='on ask';b.innerHTML=ASK.html;return}
 if(!active()){b.className='';b.innerHTML='';return}
 const n=SF.ids.length;const S=C.shCur&&C.shCur();
 b.className='on';b.innerHTML=`<b data-sfn>${n}</b> Treffer · ${esc(SF.lab)}<button data-sf="prev" title="Vorheriger Treffer">‹</button><span class="pos">${SF.i<0?'–':SF.i+1}/${n}</span><button data-sf="next" title="Nächster Treffer (zoomt hin)">›</button>`+
  `<button data-sf="druck" title="Hervorhebung fürs aktuelle Planblatt merken${S?' (Plan '+esc(S.nr)+')':''}">So drucken</button><button data-sf="x" title="Hervorhebung aufheben (Esc)">×</button>`}

/* ---------- Löschen mit Rückfrage ---------- */
let ASK=null;
function askClose(){if(ASK){ASK=null;bar()}}
const PHK=['wall','open','stair','kamin'];
function bestand(ids){if(C.M.pv==='bestand')return[];return ids.filter(id=>{const e=C.findAny(id);return e&&PHK.includes(C.kindOf(id))&&e.ph==='b'&&!e.ab})}
function delAsk(ids){const b=bestand(ids);ASK={ids,b};
 ASK.html=`<span>${ids.length} Treffer löschen?${b.length?' '+b.length+' davon Bestand.':''}</span>`+(b.length?`<button data-sfd="ab" class="pri">Abbruch (gelb)</button><button data-sfd="weg">Ganz weg</button>`:`<button data-sfd="del" class="pri">Löschen</button>`)+`<button data-sfd="x">Abbrechen</button>`;
 bar();return `${ids.length} Treffer löschen? Oben im Plan bestätigen.`}
function delIds(ids){let n=0;for(const id of ids){if(C.kindOf(id)==='open'){const k=C.M.open.length;C.M.open=C.M.open.filter(o=>o.id!==id);if(C.M.open.length!==k)n++;continue}if(C.del(id))n++}return n}
function delPick(v){if(!ASK)return;const {ids,b}=ASK;ASK=null;if(v==='x'){bar();C.say('Nichts gelöscht.');return}
 let msg;if(v==='ab'){const bs=new Set(b);b.forEach(id=>{const e=C.findAny(id);e.ph='b';e.ab=true});const n=delIds(ids.filter(id=>!bs.has(id)));if(C.M.pv==='neu')C.M.pv='umbau';msg=b.length+' als Abbruch (gelb) markiert'+(n?', '+n+' neue gelöscht':'')}
 else msg=delIds(ids)+' gelöscht';
 SF=null;C.sel=null;C.hl=new Set();C.commit();bar();C.say(msg+'. Ctrl+Z holt zurück.')}

/* ---------- Befehle auf die Treffer ---------- */
function targets(){if(active())return SF.ids.filter(id=>C.findAny(id));if(C.hl&&C.hl.size>1)return[...C.hl].filter(id=>C.findAny(id));return null}
function setAll(ids,raw){const v=nz(raw);let n=0;const what=new Set();
 const fm=C.FMAT.find(x=>nz(x)===v);const ei=v.match(/^(ei|e)\s?(30|60|90)$|^(ohne|kein\w*)( brandschutz)?$/);
 const wt=Object.entries(C.WT).find(([k,t])=>nz(k)===v||nz(t.kurz)===v||nz(t.name)===v);const nu=Object.keys(C.NUTZ||{}).find(x=>nz(x)===v);
 for(const id of ids){const k=C.kindOf(id),e=C.findAny(id);if(!e)continue;
  if(k==='open'&&fm&&e.mat!==fm){e.mat=fm;n++;what.add('Material '+fm)}
  else if(ei&&(k==='wall'||(k==='open'&&e.kind==='tuer'))){const val=ei[3]?'':(ei[1].toUpperCase()+ei[2]);if((e.bsk||'')!==val){if(val)e.bsk=val;else delete e.bsk;n++;what.add(val?val.replace(/^(E|EI)(\d)/,'$1 $2'):'ohne Brandschutz')}}
  else if(k==='wall'&&wt&&e.type!==wt[0]){e.type=wt[0];n++;what.add('Typ '+wt[1].kurz)}
  else if(k==='room'&&nu&&e.nutz!==nu){e.nutz=nu;n++;what.add('Nutzung '+nu)}}
 if(!n){const hint=fm||ei||wt||nu?'Schon so.':`«${raw}» passt nicht zu den Treffern. Fenster/Türen: ${C.FMAT.join(', ')}; Türen/Wände: EI30, EI60, ohne; Wände: Wandtyp (z. B. ${Object.values(C.WT).slice(0,2).map(t=>t.kurz).join(', ')}); Räume: ${Object.keys(C.NUTZ||{}).join(', ')}.`;return hint}
 C.commit();return `${n} ${n===1?'Bauteil':'Bauteile'} geändert: ${[...what].join(', ')}. Ctrl+Z holt zurück.`}
function setMass(ids,f,raw,u){let v=+raw;if(u==='cm'||(!u&&v>=10))v/=100;if(u==='mm')v/=1000;let n=0,skip=0;
 for(const id of ids){if(C.kindOf(id)!=='open')continue;const o=C.findAny(id);
  if(f==='w'){const w=C.M.walls.find(x=>x.id===o.wall);const z=C.tuerZu(o).w,b=Math.round((v+z)*1e5)/1e5,r=C.fitOpening(w,o.t,b,o);if(r.err){skip++;continue}if(z)o.dg=1;/* mod:leibung */o.w=b;o.t=r.t;n++}
  else if(f==='sill'){if(o.kind!=='fenster')continue;o.sill=v;n++}else{const z=C.tuerZu(o).h;if(z)o.dg=1;o.h=Math.round((v+z)*1e5)/1e5;n++}}
 if(!n)return skip?`Passt bei keinem Treffer in die Wand (${skip}×).`:'Keine Fenster oder Türen unter den Treffern.';
 C.commit();return `${n} Öffnungen: ${({w:'Breite',h:'Höhe',sill:'Brüstung'})[f]} ${cm(v)} cm${skip?`, ${skip} passen nicht in die Wand (unverändert)`:''}. Ctrl+Z holt zurück.`}
function soDrucken(off){const S=C.shCur&&C.shCur();if(!S)return 'Noch kein Planblatt: links unter «Pläne» auf «+ Planblatt» klicken, dann «so drucken».';
 if(off){if(!S.sfHl)return 'Plan '+S.nr+' hat keine gemerkte Hervorhebung.';delete S.sfHl;C.commit();return 'Hervorhebung auf Plan '+S.nr+' entfernt.'}
 if(!active())return 'Zuerst suchen, z. B. «Türen EI30».';S.sfHl={q:SF.lab,ids:SF.ids.slice()};C.commit();return `Plan ${S.nr}: ${SF.ids.length} Treffer (${SF.lab}) werden farbig gedruckt, der Rest blass. «so drucken aus» entfernt es.`}
function schnittDurch(what){const P=parse(/^(treppe|kamin)/.test(nz(what))?nz(what):'zeig '+what);let h=P.hits.filter(e=>e.lv===C.M.cur);if(!h.length)h=P.hits;
 if(!h.length)return /trepp/.test(nz(what))?'Im Modell gibt es keine Treppe.':'«'+what+'» nicht gefunden.';
 const e=h[0],el=C.findAny(e.id),c=ctr(e.id);if(!c)return 'Lage nicht bestimmbar.';
 let u=[1,0];if(e.k==='stair'&&el.dir)u=el.dir;else if(e.k==='wall'){const d=[el.b[0]-el.a[0],el.b[1]-el.a[1]],l=Math.hypot(d[0],d[1])||1;u=[-d[1]/l,d[0]/l]}
 const ex=C.extents(e.lv)||[c[0]-6,c[1]-6,c[0]+6,c[1]+6];const R=Math.hypot(ex[2]-ex[0],ex[3]-ex[1])/2+1.5;
 // Linie bis knapp ausserhalb des Gebäudes
 let t0=-R,t1=R;for(const s of [-1,1]){for(let t=0;t<R;t+=.1){const p=[c[0]+u[0]*t*s,c[1]+u[1]*t*s];if(p[0]<ex[0]-1.5||p[0]>ex[2]+1.5||p[1]<ex[1]-1.5||p[1]>ex[3]+1.5){if(s<0)t0=-t;else t1=t;break}}}
 const a=[+(c[0]+u[0]*t0).toFixed(3),+(c[1]+u[1]*t0).toFixed(3)],b=[+(c[0]+u[0]*t1).toFixed(3),+(c[1]+u[1]*t1).toFixed(3)];
 C.secGet();const used=new Set(C.M.secs.map(s=>s.id));let id=null;for(let i=0;i<26&&!id;i++){const x=String.fromCharCode(65+i);if(!used.has(x))id=x}id=id||'S'+used.size;
 C.M.secs.push({id,a,b});C.M.secA=id;if(e.lv!==C.M.cur)C.M.cur=e.lv;C.commit();sv('schnitt');
 return `Schnitt ${id} durch ${e.k==='stair'?'die Treppe':e.name} angelegt (${e.k==='stair'?'in Laufrichtung':'quer'}). Im Grundriss lässt sich die Linie verschieben, Ctrl+Z holt zurück.`}

const RX={
 mat:/^(?:alle|alles|diese|die treffer)\s+(?:auf|in|zu|nach|als)\s+(.+?)(?:\s+(?:andern|setzen|stellen|machen|wechseln))?$/,
 mat2:/^(?:material|typ|nutzung|brandschutz)\s+(?:auf\s+)?(.+)$/,
 del:/^(?:alle|alles|diese|die treffer)\s+(?:loschen|entfernen|weg)$/,
 mass:/^(breite|hohe|brustung)\s*(?:=|auf)?\s*(\d+(?:\.\d+)?)\s*(m|cm|mm)?$/,
 ab:/^(?:alle|alles|diese)\s+(?:als\s+)?(?:abbruch|abbrechen)$/,
 druck:/^so drucken$|^(?:hervorhebung|markierung)\s+(?:drucken|merken|aufs blatt)$/,
 druckAus:/^so drucken (?:aus|weg|entfernen)$|^(?:hervorhebung|markierung)\s+(?:vom blatt\s+)?(?:aus|entfernen)$/,
 schnitt:/^(?:mach\w*\s+|zeichn\w*\s+|leg\w*\s+)?(?:einen\s+)?schnitt\s+(?:durch|uber|bei)\s+(?:die\s+|den\s+|das\s+|der\s+)?(.+)$/};
async function runHook(q){const s=nz(q).replace(/[.]+$/,'');let m;
 if(RX.druckAus.test(s)){C.say(soDrucken(true));return true}
 if(RX.druck.test(s)){C.say(soDrucken());return true}
 if((m=s.match(RX.schnitt))){C.say(schnittDurch(m[1]));return true}
 const ids=targets();const isBulk=RX.mat.test(s)||RX.del.test(s)||RX.ab.test(s)||(ids&&(RX.mass.test(s)||RX.mat2.test(s)));
 if(!isBulk)return false;
 if(!ids||!ids.length){C.say('Zuerst suchen, z. B. «Fenster Holz», dann «alle auf Kunststoff».');return true}
 if(RX.del.test(s)){C.say(delAsk(ids));return true}
 if(RX.ab.test(s)){const b=bestand(ids);if(!b.length){C.say('Unter den Treffern ist kein Bestand.');return true}b.forEach(id=>{const e=C.findAny(id);e.ph='b';e.ab=true});if(C.M.pv==='neu')C.M.pv='umbau';C.commit();C.say(b.length+' als Abbruch (gelb) markiert. Ctrl+Z holt zurück.');return true}
 if((m=s.match(RX.mass))){C.say(setMass(ids,m[1]==='breite'?'w':m[1]==='hohe'?'h':'sill',m[2],m[3]));return true}
 m=s.match(RX.mat)||s.match(RX.mat2);C.say(setAll(ids,m[1]));return true}
C.HOOKS.run=C.HOOKS.run||[];C.HOOKS.run.unshift(runHook);
// Finden als letzter Befehl der Befehlszeile (nach den anderen Erweiterungen, vor den Mustern des Kerns)
const known=t=>index().some(e=>hasW(e.t,t));
H.commands.push((s,q)=>{const P=parse(q);if(!P.find)return;if(!P.hits.length){if(P.verb||(!/\d/.test(q)&&P.toks.every(known)))return doFind(P,true);return}return doFind(P,true)});

/* ---------- Vorschläge ---------- */
const CMDS=[['Schnitt durch die Treppe','schnitt durch die treppe'],['Vermassen nach SIA 400','vermassen'],['Innenmasse setzen','innenmasse'],['Türliste','türliste'],['Fensterliste','fensterliste'],
 ['Planblatt mit Plankopf','blatt'],['Drucken / PDF','drucken'],['Neue Variante','neue variante'],['Brandschutz prüfen','brandschutz'],['Bauteiltypen','typen'],['Rückgängig','rückgängig'],['Alles wählen','alles wählen']];
C.SF_CMDS=CMDS;// mod:leiste – weitere Einträge (aus der Leiste genommene Knöpfe bleiben über das Suchfeld erreichbar)
const BULK=[['Alle auf Kunststoff','alle auf kunststoff'],['Alle auf Holz-Metall','alle auf holz-metall'],['Alle auf EI30','alle auf ei30'],['Breite 1.20','breite 1.20'],['Alle löschen','alle löschen'],['So drucken','so drucken']];
const VIEWK=/^(l|s|a|3|p|sit|dt|nwv|abw|det)$/;
let ITEMS=[],AI=-1,HELP=null;
function helpRows(){if(HELP)return HELP;HELP=[...document.querySelectorAll('#help tr')].map(tr=>{const td=tr.querySelectorAll('td');if(td.length<2)return null;const a=td[0].textContent.trim(),b=td[1].textContent.trim();return{a,b,t:nz(a+' '+b),ta:nz(a)}}).filter(Boolean);return HELP}
function all(t,toks){return toks.every(k=>t.includes(k))}
function suggest(q){const t0=performance.now();const out=[];const s=nz(q);if(!s)return out;const toks=s.split(' ').filter(x=>x&&!STOP.has(x));
 const P=parse(q);
 if(P.find)out.push({g:'Finden',lab:labOf(P),sub:P.hits.length?P.hits.length+' Treffer'+(P.hits.length?' – Enter hebt hervor':''):'keine Treffer',cnt:P.hits.length,run:()=>{C.say(doFind(P,true))}});
 const tg=targets();if(tg&&tg.length){const bx=BULK.filter(b=>nz(b[0]).startsWith(s));
  if(RX.mat.test(s)||RX.del.test(s)||RX.mass.test(s)||RX.ab.test(s))out.push({g:'Befehl',lab:q,sub:'auf '+tg.length+' Treffer anwenden',run:()=>submit(q)});
  else bx.slice(0,3).forEach(b=>out.push({g:'Befehl',lab:b[0],sub:'auf '+tg.length+' Treffer',run:()=>submit(b[1])}))}
 if(toks.length){let n=0;for(const e of index()){if(!all(e.t,toks))continue;if(P.find&&P.hits.length>1&&n>=3)break;out.push({g:'Bauteil',lab:e.name,sub:e.sub,run:()=>goTo(e.id)});if(++n>=5)break}
  let m=0;for(const T of C.TOOLS){if(!T[1])continue;const tn=nz(T[1]);if(toks.every(k=>tn.includes(k))){out.push({g:'Werkzeug',lab:T[1],sub:T[2]?'Taste '+T[2]:'',run:()=>{C.setTool(T[0]);C.say('Werkzeug '+T[1]+'.')}});if(++m>=3)break}}
  let v=0,f=0;const seen=new Set();for(const el of document.querySelectorAll('[data-pb]')){const k=el.dataset.pb;if(seen.has(k))continue;const nm=el.textContent.replace(/­/g,'').trim();if(!nm||!all(nz(nm),toks))continue;seen.add(k);const isV=VIEWK.test(k.split(':')[0])&&!k.includes('+');
   if(isV?v>=4:f>=3)continue;isV?v++:f++;out.push({g:isV?'Ansicht':'Funktion',lab:nm,sub:'',run:()=>{const x=[...document.querySelectorAll('[data-pb]')].find(z=>z.dataset.pb===k);if(x){if(C.rbReveal){const r=C.rbReveal('[data-pb="'+k+'"]');if(r){const t=document.querySelector(r);if(t)t.click()}}x.click()}}})}
  let c=0;for(const [a,b] of CMDS){if(all(nz(a+' '+b),toks)){out.push({g:'Befehl',lab:a,sub:'',run:()=>submit(b)});if(++c>=3)break}}
  let h=0;for(const r of helpRows()){if(all(r.t,toks)){out.push({g:'Hilfe',lab:r.a,sub:r.b.slice(0,80)+(r.b.length>80?' …':''),run:()=>C.say('**'+r.a+'**: '+r.b)});if(++h>=3)break}}}
 C.SF_MS=performance.now()-t0;return out.slice(0,14)}
function submit(text){const c=$('#cmd');c.value=text;closeDrop();const f=$('#cmdf');if(f.requestSubmit)f.requestSubmit();else f.dispatchEvent(new Event('submit',{cancelable:true}))}
function goTo(id){const lv=levelOf(id);if(C.viewMode!=='plan'&&C.viewMode!=='beide')sv('plan');if(lv&&lv!==C.M.cur)C.setLevel(lv);C.select(id);const c=ctr(id);if(c){C.pv.cx=c[0];C.pv.cy=c[1];if(C.pv.s<70)C.pv.s=90;C.renderPlan()}
 const e=index().find(x=>x.id===id);C.say((e?e.name+(e.sub?' · '+e.sub:''):id)+' gewählt.')}
function drop(){let d=$('#sfDrop');if(!d){d=document.createElement('div');d.id='sfDrop';$('#cmdf').appendChild(d);
  d.addEventListener('pointerdown',e=>{e.preventDefault();const r=e.target.closest('[data-si]');if(r){const it=ITEMS[+r.dataset.si];closeDrop();if(it)it.run()}})}return d}
function renderDrop(){const d=drop();if(!ITEMS.length){d.className='';d.innerHTML='';return}let g='',o='';
 ITEMS.forEach((it,i)=>{if(it.g!==g){g=it.g;o+=`<div class="sfg">${esc(g)}</div>`}o+=`<div class="sfi${i===AI?' on':''}" data-si="${i}"><b>${esc(it.lab)}</b>${it.sub?`<span>${esc(it.sub)}</span>`:''}${it.cnt!=null?`<em data-sfc>${it.cnt}</em>`:''}</div>`});
 d.innerHTML=o+'<div class="sff">↑↓ wählen · Enter ausführen · Esc schliesst</div>';d.className='on';const a=d.querySelector('.sfi.on');if(a)a.scrollIntoView({block:'nearest'})}
function closeDrop(){ITEMS=[];AI=-1;const d=$('#sfDrop');if(d){d.className='';d.innerHTML=''}}

/* ---------- Plan: abdunkeln, Ring, gedruckte Hervorhebung ---------- */
let CURVP=null;
{const V=C.VX;if(V){const i0=V.vpIn;V.vpIn=vp=>{if(i0)i0(vp);CURVP=vp&&String(vp.v||'').startsWith('l:')?vp:null}}}
function shapes(id){const e=C.findAny(id),k=C.kindOf(id);if(!e)return[];try{
 if(k==='room')return[e.poly];if(k==='stair')return[C.stairGeo(e).poly];if(k==='kamin')return[C.kRect(e)];
 if(k==='wall'){const I=C.infC.get(e.id);if(!I)return[];const n=I.ly.length;return[[C.pt(I,0,I.d[0]),C.pt(I,I.L,I.d[0]),C.pt(I,I.L,I.d[n]),C.pt(I,0,I.d[n])]]}
 if(k==='open'){const w=C.M.walls.find(v=>v.id===e.wall);const I=w&&C.infC.get(w.id);if(!I)return[];const n=I.ly.length,lo=e.t-e.w/2,hi=e.t+e.w/2;return[[C.pt(I,lo,I.d[0]-.08),C.pt(I,hi,I.d[0]-.08),C.pt(I,hi,I.d[n]+.08),C.pt(I,lo,I.d[n]+.08)]]}}catch(err){}return[]}
H.planDraw.push(lv=>{
 if(CURVP){const vp=CURVP;CURVP=null;const S=(C.sheets()||[]).find(S=>(S.vps||[]).includes(vp));if(!S||!S.sfHl)return '';
  const ids=S.sfHl.ids.filter(id=>levelOf(id)===lv&&C.findAny(id));if(!ids.length)return '';C.joints();
  const ex=C.extents(lv)||[0,0,10,8];const p=C.W2S([ex[0]-3,ex[3]+3]),q=C.W2S([ex[2]+3,ex[1]-3]);
  let o=`<g class="sfPrint" pointer-events="none"><rect x="${Math.min(p[0],q[0])}" y="${Math.min(p[1],q[1])}" width="${Math.abs(q[0]-p[0])}" height="${Math.abs(q[1]-p[1])}" fill="#fff" fill-opacity=".62"/>`;
  for(const id of ids)for(const P of shapes(id))o+=`<polygon points="${C.PL(P)}" fill="#ff9f0a" fill-opacity=".5" stroke="#d26a00" stroke-width="${C.lw?C.lw(.35):1}"/>`;return o+'</g>'}
 if(!active()||C.viewMode==='layout')return '';
 const sel=SF.ids.map(id=>`#svg [data-id="${id}"]`).join(',');let o=`<style>#svg [data-id]{opacity:.22}${sel}{opacity:1}</style>`;
 if(SF.i>=0){const id=SF.ids[SF.i];if(levelOf(id)===lv){const c=ctr(id);if(c){const s=C.W2S(c);o+=`<circle cx="${s[0]}" cy="${s[1]}" r="22" fill="none" stroke="#0a84ff" stroke-width="2.5" stroke-dasharray="5 3" pointer-events="none" data-sfring="1"/>`}}}
 return o});
H.refresh.push(()=>{if(SF&&!active()&&!ASK){SF=null}bar()});

/* ---------- Feld, Tasten ---------- */
H.start.push(()=>{const c=$('#cmd');if(!c||c.dataset.sf)return;c.dataset.sf='1';c.placeholder='Suchen oder befehlen … (Ctrl+K)';c.title='Suchen: «Türen EI30», «Räume unter 10 m²» · Befehlen: «Fenster 120/140 …», «alle auf Kunststoff»';
 c.addEventListener('input',()=>{if(!c.value.trim()){if(SF)clearSF();closeDrop();return}ITEMS=suggest(c.value);AI=-1;renderDrop()});
 c.addEventListener('focus',()=>{if(c.value.trim()){ITEMS=suggest(c.value);AI=-1;renderDrop()}});
 c.addEventListener('blur',()=>setTimeout(closeDrop,120));
 c.addEventListener('keydown',e=>{const open=ITEMS.length>0;
  if(e.key==='ArrowDown'&&open){e.preventDefault();AI=(AI+1)%ITEMS.length;renderDrop();return}
  if(e.key==='ArrowUp'&&open){e.preventDefault();AI=AI<=0?ITEMS.length-1:AI-1;renderDrop();return}
  if(e.key==='Enter'&&open&&AI>=0){e.preventDefault();e.stopPropagation();const it=ITEMS[AI];closeDrop();it.run();return}
  if(e.key==='Enter'){closeDrop();return}
  if(e.key==='Escape'){if(open){e.preventDefault();e.stopPropagation();closeDrop();return}if(SF){clearSF();c.value=''}return}
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!c.value){e.preventDefault();C.undo();C.say('Rückgängig gemacht.');return}
  if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='y'||e.shiftKey&&e.key.toLowerCase()==='z')&&!c.value){e.preventDefault();C.redo();return}});
 bar()});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();e.stopPropagation();const c=$('#cmd');if(C.rbReveal)C.rbReveal('#cmd');c.focus();c.select();if(c.value.trim()){ITEMS=suggest(c.value);renderDrop()}return}
 if(e.key==='Escape'&&!e.target.matches('input,select,textarea')){if(ASK){askClose();return}if(SF)clearSF(true)}},true);
C.sfFind=q=>{const P=parse(q);return P.find?doFind(P):null};C.sfParse=parse;C.sfSuggest=suggest;

const CSS=`#sfDrop{display:none;position:absolute;left:44px;bottom:calc(100% + 6px);width:min(680px,80vw);max-height:62vh;overflow:auto;background:#fff;border:1px solid #d5dbe2;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.18);z-index:2000;padding:4px 0;font-size:13px}
#sfDrop.on{display:block}#sfDrop .sfg{font-size:11px;color:#7a8592;text-transform:uppercase;letter-spacing:.04em;padding:6px 12px 2px}
#sfDrop .sfi{display:flex;gap:10px;align-items:baseline;padding:5px 12px;cursor:pointer}#sfDrop .sfi:hover{background:#f2f5f8}#sfDrop .sfi.on{background:#e6f0fb}
#sfDrop .sfi b{font-weight:600;white-space:nowrap}#sfDrop .sfi span{color:#66707b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}#sfDrop .sfi em{font-style:normal;background:#0a84ff;color:#fff;border-radius:9px;padding:0 7px;font-size:12px}
#sfDrop .sff{border-top:1px solid #eef1f4;color:#8a949e;font-size:11px;padding:5px 12px 2px;margin-top:4px}
#sfBar{display:none;position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:30;background:#fff;border:1px solid #c9d6e4;border-radius:18px;box-shadow:0 3px 12px rgba(0,0,0,.12);padding:4px 6px 4px 14px;font-size:13px;align-items:center;gap:6px;white-space:nowrap}
#sfBar.on{display:flex}#view.layout #sfBar.on:not(.ask),#view.schnitt #sfBar.on:not(.ask),#view.ansicht #sfBar.on:not(.ask){display:none}#sfBar b{color:#0a84ff}#sfBar button{border:1px solid #d5dbe2;background:#f7f9fb;border-radius:12px;height:26px;min-width:26px;padding:0 8px;cursor:pointer;font-size:13px}
#sfBar button:hover{background:#e6f0fb}#sfBar .pos{color:#66707b;min-width:34px;text-align:center}#sfBar.ask{border-color:#e0a100}#sfBar button.pri{background:#0a84ff;color:#fff;border-color:#0a84ff}`;
{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
