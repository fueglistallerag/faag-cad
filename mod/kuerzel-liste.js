// mod:kuerzel – Befehle hinter den Revit-Kürzeln (Liste, Aktionen, Abbildung der Revit-Befehlsnamen für den XML-Import).
// Jede Aktion nutzt die vorhandene Funktion (Werkzeug, Befehl, Kontextmenü, mod/fang.js), nichts doppelt.
const C=window.CAD;
const $=s=>document.querySelector(s);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1]),dist=(a,b)=>len(sub(a,b));

const tool=id=>()=>{if(!C.TOOLS.some(t=>t[0]===id))return C.say('Werkzeug «'+id+'» gibt es hier nicht.');C.setTool(id)};
const cmd=s=>()=>{let r=null;try{r=C.local(s)}catch(e){console.warn(e)}if(r)C.say(r);return r};
function selIds(){return C.kontext&&C.kontext.selIds?C.kontext.selIds():(C.sel?[C.sel]:[...C.hl])}
function cur(){const c=C.cursor;if(Array.isArray(c))return c;const e=C.extents(C.M.cur)||[0,0,10,8];return[(e[0]+e[2])/2,(e[1]+e[3])/2]}
const needSel=(f,was)=>()=>{const ids=selIds();if(!ids.length){C.say('Zuerst Bauteile wählen, dann '+(was||'das Kürzel')+'.');return}f(ids)};
const synth=key=>{const ev=new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true});document.body.dispatchEvent(ev)};
const KTEXT={wall:'Wände',room:'Räume',open:'Öffnungen',stair:'Treppen',dim:'Masse',text:'Texte'};

/* ---------- alle Element-Ids des Projekts mit Art ---------- */
function alleIds(){const out=[],M=C.M;for(const k of ['walls','rooms','open','stairs','dims','texts'])for(const e of M[k]||[])out.push(e.id);
 for(const x of C.XK||[])for(const e of M[x.k]||[])if(e&&e.id)out.push(e.id);if(M.kamine)for(const e of M.kamine)out.push(e.id);return out}
function art(id){const k=C.kindOf(id),el=C.findAny(id);if(k==='open'&&el)return 'open:'+el.kind;return k}
function typOf(id){const el=C.findAny(id),k=C.kindOf(id);if(!el)return '';if(k==='wall')return el.type;if(k==='open')return el.kind+'|'+(el.ft||el.tpl||'');if(k==='room')return el.nutz||'';return el.typ||el.type||el.art||''}

/* ---------- Spiegeln (Achse wählen) und Typ übertragen: Klickmodus ---------- */
let MODE=null;// {k:'mm'|'ma', src}
const modus=()=>MODE;
function modusEnde(t){MODE=null;if(t)C.say(t);C.renderPlan()}
function hitId(e){const t=e.target&&e.target.closest&&e.target.closest('#svg [data-id]');return t?t.dataset.id:null}
function down(e,p){if(!MODE||e.button!==0||C.viewMode!=='plan')return false;const id=hitId(e);
 if(MODE.k==='mm'){const el=id&&C.findAny(id);if(!el||!el.a||!el.b){C.say('Spiegeln: eine Wand oder Linie als Achse anklicken (Esc bricht ab).');return true}
  const r=C.fang&&C.fang.opSpiegel?C.fang.opSpiegel(el.a,el.b,false):'Spiegeln nicht verfügbar.';modusEnde(r);return true}
 if(MODE.k==='ma'){if(!id){C.say('Typ übertragen: ein Bauteil anklicken (Esc beendet).');return true}
  if(!MODE.src){MODE.src=id;C.say('Quelle: '+id+'. Jetzt die Bauteile anklicken, die den gleichen Typ bekommen (Esc beendet).');return true}
  const r=typUebertragen(MODE.src,id);C.say(r);return true}
 return false}
const OHNE=new Set(['id','lv','a','b','poly','wall','t','pts','dir','base','ph','nr','ks','hide','pin','name','c','p','pos','x','y','rot','hinge','kind','loch','hl','auto']);
function typUebertragen(src,dst){if(src===dst)return 'Das ist die Quelle selbst.';const a=C.findAny(src),b=C.findAny(dst);if(!a||!b)return 'Bauteil nicht gefunden.';
 if(art(src)!==art(dst))return 'Nur gleiche Bauteilart: Quelle ist '+(KTEXT[C.kindOf(src)]||art(src))+'.';
 let n=0;for(const [k,v] of Object.entries(a)){if(OHNE.has(k))continue;if(JSON.stringify(b[k])!==JSON.stringify(v)){b[k]=JSON.parse(JSON.stringify(v));n++}}
 if(!n)return 'Hat schon den gleichen Typ.';C.commit();return 'Typ übertragen ('+n+' Eigenschaft'+(n>1?'en':'')+'). Weitere anklicken oder Esc.'}

/* ---------- Sperren (PN/UP) ---------- */
const GEO=['a','b','poly','t','wall','dir','c','p','pos','x','y','rot','pts','base'];
const geoOf=el=>JSON.stringify(GEO.filter(k=>el[k]!==undefined).map(k=>[k,el[k]]));
function pin(on){const ids=selIds();if(!ids.length)return C.say('Zuerst Bauteile wählen.');let n=0;
 for(const id of ids){const el=C.findAny(id);if(!el)continue;if(on){el.pin=geoOf(el);n++}else if(el.pin){delete el.pin;n++}}
 C.commit();C.say(on?n+' Bauteil'+(n>1?'e':'')+' gesperrt – lässt sich nicht mehr verschieben (UP entsperrt).':n?n+' entsperrt.':'Nichts war gesperrt.')}
let PINMSG=0;
function pinPruef(){const M=C.M;if(!M)return;let n=0;
 for(const id of alleIds()){const el=C.findAny(id);if(!el||!el.pin||typeof el.pin!=='string')continue;if(geoOf(el)===el.pin)continue;
  try{for(const [k,v] of JSON.parse(el.pin))el[k]=v;n++}catch(e){}}
 if(n&&performance.now()-PINMSG>800){PINMSG=performance.now();setTimeout(()=>C.say(n+' gesperrte'+(n>1?'':'s')+' Bauteil'+(n>1?'e':'')+' bleibt am Ort. Entsperren: auswählen, UP.'),0)}}
function pinSvg(lv){let o='';for(const id of alleIds()){const el=C.findAny(id);if(!el||!el.pin||el.lv!==lv)continue;let m=null;
  if(el.a&&el.b)m=mul(add(el.a,el.b),.5);else if(el.poly)m=el.poly.reduce((s,q)=>add(s,mul(q,1/el.poly.length)),[0,0]);else if(el.a)m=el.a;
  else if(el.wall){const w=C.findAny(el.wall);if(w){const u=sub(w.b,w.a),L=len(u)||1;m=add(w.a,mul(u,el.t/L))}}
  if(!m)continue;const q=C.W2S(m);o+=`<g transform="translate(${q[0].toFixed(1)} ${(q[1]-4).toFixed(1)})" data-kzpin="${id}"><circle r="5.5" fill="#fff" stroke="#b45309" stroke-width="1.2"/><path d="M-2 -2.5h4M0 -2.5v5M-2.6 .6h5.2" stroke="#b45309" stroke-width="1.3" fill="none"/></g>`}
 return o?`<g class="hint" pointer-events="none">${o}</g>`:''}

/* ---------- Fang einmalig (SE/SM/SI/SC) ---------- */
let ONCE=null;const ONAME={end:'Endpunkt',mid:'Mittelpunkt',int:'Schnittpunkt',cen:'Zentrum'};
function fangStart(k){ONCE=k;C.say('Fang einmalig: '+ONAME[k]+' – gilt für den nächsten Klick.');C.renderPlan()}
function segs(lv){const S=[];for(const w of C.M.walls)if(w.lv===lv)S.push([w.a,w.b]);
 for(const r of C.M.rooms)if(r.lv===lv&&r.poly)for(let i=0;i<r.poly.length;i++)S.push([r.poly[i],r.poly[(i+1)%r.poly.length]]);
 for(const z of C.M.zeich||[])if(z.lv===lv&&Array.isArray(z.pts))for(let i=0;i+1<z.pts.length;i++)S.push([z.pts[i],z.pts[i+1]]);return S}
function xSeg(a,b,c,d){const r=sub(b,a),s=sub(d,c),den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;const q=sub(c,a),t=(q[0]*s[1]-q[1]*s[0])/den,u=(q[0]*r[1]-q[1]*r[0])/den;if(t<-1e-6||t>1+1e-6||u<-1e-6||u>1+1e-6)return null;return add(a,mul(r,t))}
function onceKand(p){const lv=C.M.cur,S=segs(lv),K=[];
 if(ONCE==='end')for(const s of S)K.push(s[0],s[1]);
 if(ONCE==='mid')for(const s of S)K.push(mul(add(s[0],s[1]),.5));
 if(ONCE==='int'){const near=S.filter(s=>{const d=sub(s[1],s[0]),L2=d[0]*d[0]+d[1]*d[1]||1e-9;let t=((p[0]-s[0][0])*d[0]+(p[1]-s[0][1])*d[1])/L2;t=Math.max(0,Math.min(1,t));return dist(add(s[0],mul(d,t)),p)<40/C.pv.s});
  for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){const x=xSeg(near[i][0],near[i][1],near[j][0],near[j][1]);if(x)K.push(x)}}
 if(ONCE==='cen'){for(const r of C.M.rooms)if(r.lv===lv&&r.poly){let A=0,cx=0,cy=0;const P=r.poly;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],f=a[0]*b[1]-b[0]*a[1];A+=f;cx+=(a[0]+b[0])*f;cy+=(a[1]+b[1])*f}if(Math.abs(A)>1e-9)K.push([cx/(3*A),cy/(3*A)])}
  for(const z of C.M.zeich||[])if(z.lv===lv&&z.c)K.push(z.c);for(const s of C.M.stuetzen||[])if(s.lv===lv&&s.p)K.push(s.p)}
 let best=null,bd=40/C.pv.s;for(const q of K){const d=dist(q,p);if(d<bd){bd=d;best=q}}return best}
C.HOOKS.snap=C.HOOKS.snap||[];
C.HOOKS.snap.unshift((p)=>{if(!ONCE||C.viewMode!=='plan')return null;const q=onceKand(p);return q?{p:q.slice(),kind:'pt',fang:true,fk:ONCE,lab:ONAME[ONCE]+' (einmalig)'}:null});
document.addEventListener('pointerdown',e=>{if(ONCE&&e.button===0&&e.target.closest&&e.target.closest('#svg'))setTimeout(()=>{ONCE=null},0)},true);
function onceSvg(){if(!ONCE||!C.cursor)return'';const q=onceKand(C.cursor);if(!q)return'';const s=C.W2S(q);
 return `<g class="hint" pointer-events="none" data-kzonce="${ONCE}"><rect x="${s[0]-6}" y="${s[1]-6}" width="12" height="12" fill="none" stroke="#0fa3a3" stroke-width="2"/><text x="${s[0]+9}" y="${s[1]-8}" font-size="11" fill="#0f766e" font-family="${C.FONT||'Arial'}">${ONAME[ONCE]}</text></g>`}

/* ---------- Zoom zurück (ZP) ---------- */
const ZH=[];let ZCUR=null,ZT=0,ZSKIP=false;
function zoomMerk(){const pv=C.pv;if(!pv||C.viewMode!=='plan')return;const z={cx:pv.cx,cy:pv.cy,s:pv.s};
 if(!ZCUR){ZCUR=z;return}if(Math.abs(z.cx-ZCUR.cx)+Math.abs(z.cy-ZCUR.cy)<1e-6&&Math.abs(z.s-ZCUR.s)<1e-6)return;
 const now=performance.now();if(ZSKIP){ZSKIP=false}else if(now-ZT>350){ZH.push(ZCUR);if(ZH.length>30)ZH.shift()}ZT=now;ZCUR=z}
function zoomZurueck(){const z=ZH.pop();if(!z)return C.say('Kein vorheriger Ausschnitt.');ZSKIP=true;Object.assign(C.pv,z);ZCUR=null;C.renderPlan();C.say('Vorheriger Ausschnitt (ZP).')}
function zoomAll(){if(C.allesZeigen)return C.allesZeigen();if(C.viewMode==='layout'){C.LPV.fit=false;C.renderPlan()}else{C.fitPlan();C.renderPlan()}}

/* ---------- temporär ausblenden / isolieren ---------- */
const T=()=>C.kuerzel.TMP;
function idsVonArt(ids){const a=new Set(ids.map(art));return alleIds().filter(id=>a.has(art(id)))}
function tmp(op){const ids=selIds(),t=T();
 if(op==='hr'){t.hide.clear();t.iso=null;C.kuerzel.tmpCss();return C.say('Temporäres Ausblenden/Isolieren zurückgesetzt.')}
 if(op==='rh'){t.rh=!t.rh;C.kuerzel.tmpCss();return C.say(t.rh?'Verdeckte Elemente werden blass gezeigt (RH nochmals = aus).':'Verdeckte Elemente wieder ausgeblendet.')}
 if(!ids.length)return C.say('Zuerst Bauteile wählen, dann '+op.toUpperCase()+'.');
 if(op==='hh'){ids.forEach(id=>t.hide.add(id))}
 if(op==='hc'){idsVonArt(ids).forEach(id=>t.hide.add(id))}
 if(op==='hi'){t.iso=new Set(ids)}
 if(op==='ic'){t.iso=new Set(idsVonArt(ids))}
 C.sel=null;C.hl=new Set();C.kuerzel.tmpCss();C.refresh();
 C.say({hh:'Element temporär ausgeblendet.',hc:'Kategorie temporär ausgeblendet.',hi:'Element temporär isoliert.',ic:'Kategorie temporär isoliert.'}[op]+' Nur in dieser Sitzung, nicht gespeichert · HR setzt zurück.')}

/* ---------- weitere Aktionen ---------- */
function gleicheWaehlen(){const ids=selIds();if(!ids.length)return C.say('Zuerst ein Bauteil wählen, dann SA.');const ts=new Set(ids.map(id=>art(id)+'#'+typOf(id)));
 const all=alleIds().filter(id=>ts.has(art(id)+'#'+typOf(id)));C.sel=null;C.hl=new Set(all);C.refresh();
 const lvs=new Set(all.map(id=>(C.findAny(id)||{}).lv).filter(Boolean));C.say(all.length+' gleiche Bauteile im ganzen Projekt gewählt'+(lvs.size>1?' ('+lvs.size+' Geschosse)':'')+'.')}
function aehnlich(){const ids=selIds();if(ids.length!==1)return C.say('Ein Bauteil wählen, dann CS: gleiches Werkzeug mit gleichem Typ.');const id=ids[0],k=C.kindOf(id),el=C.findAny(id);
 if(k==='wall'){C.setTool('wall');if(C.WT[el.type])C.wtype=el.type;C.toolOpt();return C.say('Neue Wand wie '+(C.WT[el.type]?C.WT[el.type].kurz:el.type)+'. Punkte anklicken.')}
 if(k==='open'){const f=el.kind==='fenster';C.setTool(f?'fenster':'tuer');if(f)C.ftpl=el.tpl;else C.ttpl=el.tpl;C.toolOpt();return C.say((f?'Fenster':'Tür')+' wie gewählt: über eine Wand fahren und klicken.')}
 const m={room:'room',stair:'treppe',dim:'mass',text:'text',symb:'symbol',zeich:'zeichnen',axes:'achse',hlines:'hilfsl',refl:'refl',stuetzen:'bauteil',unterzuege:'bauteil'}[k];
 if(m&&C.TOOLS.some(t=>t[0]===m)){C.setTool(m);return C.say('Neues Bauteil wie gewählt.')}C.say('Für diese Bauteilart gibt es kein Werkzeug «Ähnliches erstellen».')}
function loeschen(){const ids=selIds();if(!ids.length)return C.say('Nichts gewählt.');const gesperrt=ids.filter(id=>(C.findAny(id)||{}).pin);if(gesperrt.length)return C.say('Gesperrte Bauteile zuerst entsperren (UP).');synth('Delete')}
function sichtbarkeit(){C.say('Die Darstellung stellt sich selbst ein (Massstab, Phase, Planart) – kein Einstelldialog. Einzelnes ausblenden: HH/HC, isolieren: HI/IC. Oder unten suchen, z. B. «zeige alle Fenster».');
 const c=$('#cmd');if(c){if(C.rbReveal){const r=C.rbReveal('#cmd');if(r){const b=$(r);if(b)b.click()}}c.focus();c.select()}}
function feineLinien(){const on=!document.body.classList.contains('kzTL');document.body.classList.toggle('kzTL',on);C.say(on?'Feine Linien: alle Linien dünn (TL nochmals = normal).':'Linienstärken wieder wie im Plan.')}
function bauteilSuche(){if(C.TOOLS.some(t=>t[0]==='symbol'))C.setTool('symbol');setTimeout(()=>{const i=document.querySelector('#topt input[type=search],#topt input[placeholder*="uch"]');if(i)i.focus()},30);C.say('Bauteil/Symbol platzieren: links suchen oder anklicken.')}
function raumBeschr(){if(C.beschriftung&&C.beschriftung.set){C.beschriftung.set('rname',true);C.beschriftung.set('rstempel',true);C.say('Räume beschriftet: Name und Raumstempel (Nr., Fläche) in dieser Ansicht.')}else C.say('Raumstempel stehen automatisch im Plan.')}
function beschriften(){if(C.beschriftung&&C.beschriftung.offen){C.beschriftung.offen();C.say('Beschriften: Kategorien für diese Ansicht anhaken.')}else cmd('nummeriere fenster')()}
function geschoss(){const b=$('#addlv');if(b){b.click();C.say('Neues Geschoss oben angelegt (Rückgängig: Ctrl+Z).')}}

/* ---------- Liste ---------- */
// id, Kürzel, Name, Gruppe, Aktion, Werkzeug (für Tooltip), Revit-Befehle (CommandId / CommandName, auch deutsch)
const GRUPPEN=['Ändern','Architektur','Ansicht','Fang'];
const R=(id,codes,name,grp,run,o={})=>Object.assign({id,codes,name,grp,run},o);
const CMDS=[
 R('align',['AL'],'Ausrichten','Ändern',cmd('ausrichten'),{rv:['ID_ALIGN','Align','Ausrichten']}),
 R('move',['MV'],'Verschieben','Ändern',needSel(ids=>C.kontext.startMove(ids,cur(),false),'MV'),{rv:['ID_EDIT_MOVE','Move','Verschieben']}),
 R('copy',['CO','CC'],'Kopieren','Ändern',needSel(()=>C.kontext.doCopy(cur()),'CO')/* mod:genau: vorher wurde das Original verschoben (Esc löschte es) */,{rv:['ID_EDIT_COPY','Copy','Kopieren']}),
 R('rotate',['RO'],'Drehen','Ändern',needSel(ids=>C.kontext.startRot(ids,cur()),'RO'),{rv:['ID_EDIT_ROTATE','Rotate','Drehen']}),
 R('mirrorpick',['MM','MI'],'Spiegeln (Achse wählen)','Ändern',needSel(()=>{MODE={k:'mm'};C.say('Spiegeln: Wand oder Linie als Achse anklicken (Esc bricht ab).')},'MM'),{rv:['ID_EDIT_MIRROR','Mirror - Pick Axis','Spiegeln - Achse wählen']}),
 R('mirrordraw',['DM'],'Spiegeln (Achse zeichnen)','Ändern',cmd('spiegeln'),{rv:['ID_EDIT_MIRROR_LINE','Mirror - Draw Axis','Spiegeln - Achse zeichnen']}),
 R('trim',['TR'],'Stutzen/Dehnen für Ecke','Ändern',cmd('stutzen'),{tool:'stutzen',rv:['ID_TRIM_EXTEND_CORNER','Trim/Extend to Corner','Stutzen/Dehnen für Ecke']}),
 R('fillet',['AB'],'Abrunden (zwei Wände)','Ändern',()=>C.abrunden.start('runden'),{tool:'runden',info:'Radius tippen, 0 = Ecke'}),// mod:abrunden
 R('split',['SL'],'Element teilen','Ändern',cmd('teilen'),{rv:['ID_SPLIT','Split Element','Element teilen']}),
 R('offset',['OF'],'Versatz','Ändern',cmd('versatz'),{rv:['ID_OFFSET','Offset','Versatz']}),
 R('array',['AR'],'Reihe','Ändern',cmd('reihe'),{rv:['ID_EDIT_CREATE_PATTERN','Array','Reihe']}),
 R('similar',['CS'],'Ähnliches erstellen','Ändern',aehnlich,{rv:['ID_OBJECTS_CREATE_SIMILAR','Create Similar','Ähnliches erstellen']}),
 R('matchtype',['MA'],'Typ anpassen (Eigenschaften übertragen)','Ändern',()=>{const ids=selIds();MODE={k:'ma',src:ids.length===1?ids[0]:null};C.say(MODE.src?'Typ übertragen: Ziele anklicken (Esc beendet).':'Typ übertragen: zuerst die Quelle anklicken.')},{rv:['ID_MATCH_TYPE','Match Type Properties','Typeneigenschaften anpassen','Typ anpassen']}),
 R('delete',['DE'],'Löschen','Ändern',loeschen,{rv:['ID_BUTTON_DELETE','Delete','Löschen']}),
 R('pin',['PN'],'Sperren','Ändern',()=>pin(true),{rv:['ID_PIN_ELEMENTS','Pin','Fixieren','Sperren']}),
 R('unpin',['UP'],'Sperrung aufheben','Ändern',()=>pin(false),{rv:['ID_UNPIN_ELEMENTS','Unpin','Lösen','Sperrung aufheben']}),
 R('wall',['WA'],'Wand','Architektur',tool('wall'),{tool:'wall',rv:['ID_OBJECTS_WALL','Wall','Wand','Wall: Architectural','Wand: Architektur']}),
 R('door',['DR'],'Tür','Architektur',tool('tuer'),{tool:'tuer',rv:['ID_OBJECTS_DOOR','Door','Tür']}),
 R('window',['WN'],'Fenster','Architektur',tool('fenster'),{tool:'fenster',rv:['ID_OBJECTS_WINDOW','Window','Fenster']}),
 R('component',['CM'],'Bauteil platzieren','Architektur',bauteilSuche,{tool:'symbol',info:'öffnet die Bauteil-/Symbolsuche',rv:['ID_OBJECTS_FAMSYM','Place a Component','Component','Bauteil platzieren','Bauteil']}),
 R('grid',['GR'],'Raster','Architektur',tool('achse'),{tool:'achse',rv:['ID_OBJECTS_GRID','Grid','Raster']}),
 R('level',['LL'],'Ebene (Geschoss)','Architektur',geschoss,{info:'neues Geschoss oben',rv:['ID_OBJECTS_LEVEL','Level','Ebene']}),
 R('room',['RM'],'Raum','Architektur',tool('room'),{tool:'room',rv:['ID_OBJECTS_ROOM','Room','Raum']}),
 R('roomtag',['RT'],'Raumbeschriftung','Architektur',raumBeschr,{rv:['ID_OBJECTS_ROOM_TAG','Tag Room','Room Tag','Raum beschriften','Raumbeschriftung']}),
 R('dim',['DI'],'Bemassung','Architektur',tool('mass'),{tool:'mass',rv:['ID_ANNOTATIONS_DIMENSION_ALIGNED','Aligned Dimension','Aligned','Ausgerichtete Bemassung','Ausgerichtete Bemaßung']}),
 R('tag',['TG'],'Beschriften','Architektur',beschriften,{rv:['ID_TAG_BY_CATEGORY','Tag by Category','Nach Kategorie beschriften']}),
 R('text',['TX'],'Text','Architektur',tool('text'),{tool:'text',rv:['ID_OBJECTS_TEXT_NOTE','Text','Text Note']}),
 R('stair',['ST'],'Treppe','Architektur',tool('treppe'),{tool:'treppe',rv:['ID_OBJECTS_STAIRS','Stair','Treppe']}),
 R('refplane',['RP'],'Referenzlinie','Architektur',tool('refl'),{tool:'refl',rv:['ID_OBJECTS_REFERENCE_PLANE','Reference Plane','Referenzebene']}),
 R('detline',['DL'],'Detaillinie','Architektur',tool('zeichnen'),{tool:'zeichnen',rv:['ID_OBJECTS_DETAIL_CURVES','Detail Line','Detaillinie']}),
 R('vis',['VG','VV'],'Sichtbarkeit/Grafiken','Ansicht',sichtbarkeit,{info:'kein Dialog: Darstellung ist automatisch',rv:['ID_VIEW_CATEGORY_VISIBILITY','Visibility/ Graphics','Visibility/Graphics','Sichtbarkeit/Grafiken']}),
 R('thin',['TL'],'Feine Linien','Ansicht',feineLinien,{rv:['ID_THIN_LINES','Thin Lines','Dünne Linien','Feine Linien']}),
 R('hh',['HH','EH'],'Element temporär ausblenden','Ansicht',()=>tmp('hh'),{rv:['ID_TEMPHIDE_HIDE','Hide Element','Element ausblenden']}),
 R('hc',['HC'],'Kategorie temporär ausblenden','Ansicht',()=>tmp('hc'),{rv:['ID_TEMPHIDE_HIDE_CATEGORY','Hide Category','Kategorie ausblenden']}),
 R('hi',['HI'],'Element temporär isolieren','Ansicht',()=>tmp('hi'),{rv:['ID_TEMPHIDE_ISOLATE','Isolate Element','Element isolieren']}),
 R('ic',['IC'],'Kategorie temporär isolieren','Ansicht',()=>tmp('ic'),{rv:['ID_TEMPHIDE_ISOLATE_CATEGORY','Isolate Category','Kategorie isolieren']}),
 R('hr',['HR','UN'],'Temporäres Ausblenden/Isolieren zurücksetzen','Ansicht',()=>tmp('hr'),{rv:['ID_TEMPHIDE_RESET','Reset Temporary Hide/Isolate','Temporäres Ausblenden/Isolieren zurücksetzen']}),
 R('rh',['RH'],'Verdeckte Elemente ein/aus','Ansicht',()=>tmp('rh'),{rv:['ID_REVEAL_HIDDEN','Reveal Hidden Elements','Verdeckte Elemente einblenden']}),
 R('sa',['SA'],'Alle gleichen auswählen','Ansicht',gleicheWaehlen,{info:'gleiche Art und gleicher Typ, ganzes Projekt',rv:['ID_SELECT_ALL_INSTANCES_IN_PROJECT','Select All Instances: In Entire Project','In gesamtem Projekt']}),
 R('kote',['EL'],'Höhenkote','Architektur',tool('kote'),{tool:'kote',rv:['ID_SPOT_ELEVATION','Spot Elevation','Höhenkote']}),
 R('render',['RE'],'Visualisierung','Ansicht',()=>{if(C.viewMode!=='d3')(C.setView||window.__cad.setView)('d3');setTimeout(()=>{const b=$('#viz');if(b)b.click()},60)},{rv:['ID_RENDERING','Render','Rendern']}),
 R('kliste',['KS'],'Liste der Tastenkürzel','Ansicht',()=>C.kuerzel&&C.kuerzel.dlgAuf&&C.kuerzel.dlgAuf(),{rv:['ID_KEYBOARD_SHORTCUTS','Keyboard Shortcuts','Tastaturbefehle']}),
 R('zoomall',['ZE','ZF','ZA'],'Zoom alles','Ansicht',zoomAll,{rv:['ID_ZOOM_FIT','ID_ZOOM_ALL','Zoom to Fit','Zoom All to Fit','Zoom Grenzen','Zoom Alles']}),
 R('zoomprev',['ZP'],'Vorheriger Zoom','Ansicht',zoomZurueck,{rv:['ID_ZOOM_PREVIOUS','Previous Pan/Zoom','Vorheriger Pan/Zoom']}),
 R('snapend',['SE'],'Fang Endpunkt (einmal)','Fang',()=>fangStart('end'),{rv:['ID_SNAP_ENDPOINT','Snap to Endpoints','Endpunkte','Endpunkt']}),
 R('snapmid',['SM'],'Fang Mittelpunkt (einmal)','Fang',()=>fangStart('mid'),{rv:['ID_SNAP_MIDPOINT','Snap to Midpoints','Mittelpunkte','Mittelpunkt']}),
 R('snapint',['SI'],'Fang Schnittpunkt (einmal)','Fang',()=>fangStart('int'),{rv:['ID_SNAP_INTERSECTION','Snap to Intersections','Schnittpunkte','Schnittpunkt']}),
 R('snapcen',['SC'],'Fang Zentrum (einmal)','Fang',()=>fangStart('cen'),{rv:['ID_SNAP_CENTER','Snap to Centers','Zentren','Zentrum']})];
const SONDER=[['Tab','Überlappende Elemente, Ketten oder Fangpunkte durchschalten'],['Leertaste','Wandseite wechseln (Bezugslinie) bzw. Bauteil um 90° drehen'],['Enter','letztes Werkzeug wieder'],['Esc','Werkzeug beenden, Pläne links zurück'],['Strg+Shift+K','diese Liste']];
const norm=s=>String(s||'').toLowerCase().replace(/ß/g,'ss').replace(/[\s:\-_\/]+/g,' ').trim();
function revitBefehl(cid,name){const a=norm(cid),b=norm(name);for(const c of CMDS)for(const r of c.rv||[]){const x=norm(r);if(x&&(x===a||x===b))return c}return null}

C.kuerzelListe={CMDS,GRUPPEN,SONDER,revitBefehl,modus,modusEnde,down,plan:lv=>{zoomMerk();return pinSvg(lv)+onceSvg()},pinPruef,get ONCE(){return ONCE},alleIds};
