// mod:schieben6 – Verschieben wie Revit/AutoCAD, Feinschieben, Drehen-Knopf, Apparate an der Wand, Raumname, Prüfung Absatz
// (Christian 21.12.2026 nachmittags)
// 1. Verschieben (MV, Minileiste, Rechtsklick) bewegt nur die gewählten Bauteile im aktuellen Geschoss. Angeschlossene Wände bleiben
//    verbunden: ihre Enden gleiten auf ihrer eigenen Linie zur verschobenen Wand (Ecken/T-Stösse bleiben zu); das Ende der verschobenen
//    Wand gleitet der Anschlusswand entlang. Andere Geschosse nie. Ein Rückgängig-Schritt.
//    Früher: nur die Wand selbst wanderte (Anschlüsse rissen auf, Räume wurden zusammengelegt) und der erste Klick setzte schon ab.
// 2. Basispunkt anklicken (Fang: Endpunkt, Ecke, Mitte, Wandflucht, Schnittpunkt – Symbol sichtbar), dann Zielpunkt (mit Fang).
//    Ohne Fang rastet der Weg im Zeichenraster, Shift = nur waagrecht/senkrecht. Eintippen: «1.20» (Richtung der Maus),
//    «1.20 45°», «x y» (Δx Δy) in ein Feld am Zeiger (Christian 26.12.2026: «kann ich auch das Mass eingeben»), Vorschau sofort. Kopieren (CO/CC, Ctrl+D) gleich. Vorschau als Geisterbild, das Modell ändert erst beim Absetzen.
// 3. Pfeiltasten schieben die Auswahl um 0.5 cm (Shift: 10 cm), relativ zum Bildschirm. Eine Serie = ein Rückgängig-Schritt.
// 4. Minileiste: Drehen-Knopf (Klick = 90° um die Mitte); Zahl tippen + Enter (Maus auf dem Knopf oder gleich nach dem Klick) dreht sofort.
// 5. Apparate (Sanitär, Küche) sind an ihre Wand gebunden (s.wb: Wand, Seite, Abstand). Wand verschoben → sie rücken mit;
//    Vorwand bleibt an ihrer Wand, Apparate an der Vorwand stehen davor.
// 6. Raum «Raum ? b» (geteilter Raum) gilt wieder als automatisch: Name aus den Apparaten (mod/raumname.js, DU/WC).
// 7. Küchenmodule: Reihenfolge nach dem Ziehen gespeichert (mod/bad3.js) – hier nur abgesichert (Test 156).
// 8. Prüfung: Absatz < 2 cm zwischen Wänden auf gleicher Flucht («bündig ziehen»), Wand läuft in ein Fenster/eine Tür.
const C=window.CAD,H=C.HOOKS,Z=C.SYMB;
H.vorCommit=H.vorCommit||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const DEG=Math.PI/180,BLAU='#0a84ff',OR='#e8590c',r9=v=>Math.round(v*1e9)/1e9;
const esc=s=>C.esc(String(s??'')),fm=v=>C.fm(v),f1=v=>(+v).toFixed(1);
const $=s=>document.querySelector(s);
const inPlan=()=>C.viewMode==='plan'&&!C.blatt;
const K=()=>C.kontext;
const winfo=w=>C.infC.get(w.id)||C.info(w);
const lvOfId=id=>{const e=C.findAny(id);if(!e)return null;if(C.kindOf(id)==='open'){const w=C.M.walls.find(x=>x.id===e.wall);return w?w.lv:null}return e.lv};

/* ================================================================ 1. Anschlüsse nachführen */
// Schnittpunkt der Geraden (p+s·u) und (q+t·v)
function xl(p,u,q,v){const den=cr(u,v);if(Math.abs(den)<1e-9)return null;const s=cr(sub(q,p),v)/den;return add(p,mul(u,s))}
// Wände (Kopie der Werte vor dem Verschieben) und verschobene Ids → neue Enden der Nachbarwände und der verschobenen Wände.
// alt: Map id → {a,b} vor dem Verschieben; d: Verschiebeweg. Gibt Liste [{w,k,P}] zurück (nichts geändert).
function folgen(movedIds,alt,d){const ms=new Set(movedIds),out=[],TOL=.012;
 const moved=C.M.walls.filter(w=>ms.has(w.id)&&!w.arc&&alt.has(w.id));if(!moved.length)return out;
 const lvs=new Set(moved.map(w=>w.lv));
 const line=w=>{const o=alt.get(w.id);return{a:o.a,b:o.b,u:nrm(sub(o.b,o.a)),L:dist(o.a,o.b)}};
 const on=(q,l)=>{const r=sub(q,l.a),al=dot(r,l.u);return Math.abs(cr(l.u,r))<TOL&&al>-TOL&&al<l.L+TOL?al:null};
 const dritte=(q,x,M)=>C.M.walls.some(y=>{if(y===x||y===M||y.lv!==x.lv||y.arc)return false;const o=alt.get(y.id)||y,u=nrm(sub(o.b,o.a));if(Math.abs(cr(u,nrm(sub(x.b,x.a))))<.05)return false;return on(q,{a:o.a,u,L:dist(o.a,o.b)})!=null});
 for(const x of C.M.walls){if(ms.has(x.id)||!lvs.has(x.lv)||x.arc)continue;const X={a:x.a,b:x.b,u:nrm(sub(x.b,x.a)),L:dist(x.a,x.b)};if(X.L<1e-6)continue;
  for(const M of moved){if(M.lv!==x.lv)continue;const l=line(M),la={a:add(l.a,d),u:l.u};
   // Ende der Nachbarwand liegt auf der verschobenen Wand (Ecke oder T)
   for(const k of ['a','b']){const al=on(x[k],l);if(al==null)continue;
    if(Math.abs(cr(X.u,l.u))>.05){const P=xl(x[k],X.u,la.a,la.u);if(P&&dist(P,x[k])<8)out.push({w:x,k,P})}
    else if((al<TOL||al>l.L-TOL)&&!dritte(x[k],x,M))out.push({w:x,k,P:add(x[k],d)})}// reine Verlängerung (keine dritte Wand am Punkt): Ende wandert mit
   // Ende der verschobenen Wand liegt auf der Nachbarwand (Ecke oder T): gleitet ihr entlang
   for(const k of ['a','b']){const q=l[k==='a'?'a':'b'];const al=on(q,X);if(al==null)continue;if(Math.abs(cr(X.u,l.u))<=.05)continue;
    const P=xl(add(q,d),l.u,x.a,X.u);if(P&&dist(P,add(q,d))<8)out.push({w:M,k,P})}}}
 return out}
// Änderungen anwenden; Öffnungen bleiben am Ort (Nachbarwand) bzw. an der verschobenen Wand
function folgenAnwenden(L,alt,d){for(const f of L){const w=f.w,o=alt.get(w.id),moved=!!o&&o.m;const a0=w.a.slice();w[f.k]=[r9(f.P[0]),r9(f.P[1])];
  if(f.k==='a'){const u=nrm(sub(w.b,w.a)),ref=moved?add(o.a,d):a0,da=dot(sub(w.a,ref),u);if(Math.abs(da)>1e-9)for(const op of C.M.open)if(op.wall===w.id)op.t-=da}}}
// Verschieben ausführen (Modell): Auswahl um d, Anschlüsse nachführen
function verschieben(ids,d,copy){const Kx=K();const S=Kx.snapOf(ids);const alt=new Map();
 for(const w of C.M.walls)alt.set(w.id,{a:w.a.slice(),b:w.b.slice(),m:ids.includes(w.id)});
 Kx.xform(S,q=>[r9(q[0]+d[0]),r9(q[1]+d[1])],v=>v,0,null);
 let n=0;if(!copy){const L=folgen(ids,alt,d);folgenAnwenden(L,alt,d);n=new Set(L.filter(f=>!ids.includes(f.w.id)).map(f=>f.w.id)).size}
 C.joints();return n}

/* ================================================================ 2. Modus Verschieben/Kopieren */
let MV=null;// {ids,copy,stage:'base'|'ziel',base,hov,d,cur}
function filterIds(ids){const lv=C.M.cur;return K().expand(ids).filter(id=>{if(id==='PK')return false;const l=lvOfId(id);return l==null||l===lv||C.kindOf(id)==='stair'&&C.treppe2.vonUnten(C.findAny(id))/* mod:treppe2 Treppe von unten */})}
function start(ids,p0,copy){if(!inPlan())return false;const all=ids||[];ids=filterIds(all);
 if(!ids.length){if(all.length){C.say('Die Auswahl liegt in einem anderen Geschoss – dort wählen, dann verschieben.');return true}return false}
 if(ids.length===1&&C.kindOf(ids[0])==='open')return false;// Fenster/Tür: der Wand entlang (mod/kontext.js)
 if(C.tool!=='sel')C.setTool('sel');
 MV={ids,copy:!!copy,stage:'base',base:null,hov:null,d:[0,0],p0:p0||C.cursor,cur:p0||C.cursor,t0:performance.now()};
 const tx=(copy?'Kopieren':'Verschieben')+': Basispunkt anklicken (Fang: Endpunkt, Ecke, Mitte, Wandflucht) – oder Weg tippen «Δx Δy» + Enter. Esc bricht ab.';
 C.say(tx);setTimeout(()=>{if(MV)C.say(tx)},0);barWeg();fokusFrei();feldZeigen();C.renderPlan();return true}
function snapAt(p){let s=null;try{s=C.snapPoint(p,{ends:true,faces:true})}catch(e){}if(!s||!s.p)return{p,fk:null,lab:''};
 const fk=s.fk||(s.kind==='pt'?'ecke':null);return{p:s.p,fk:s.fang||s.kind==='pt'?fk:null,lab:s.lab||(s.kind==='pt'?'Ecke':''),track:s.track}}
const dxy=(d,z=fm)=>{const s=C.schirm.vonModell(d);return'Δx '+z(s[0])+' · Δy '+z(s[1])};// wie am Bildschirm
function zielD(e,p){const s=snapAt(p);MV.hov=s;let d=sub(s.p,MV.base);
 if(!s.fk){const g=C.gs();d=[Math.round(d[0]/g)*g,Math.round(d[1]/g)*g]}
 if(e&&e.shiftKey)d=C.schirm.gerade(d);// waagrecht/senkrecht am Bildschirm
 MV.d=[r9(d[0]),r9(d[1])]}
function done(d){const m=MV;MV=null;barWeg();feldZu();if(!m)return;d=d||m.vor||m.d;const ae=document.activeElement;if(ae&&ae.id==='cmd')setTimeout(()=>ae.blur(),0);
 if(len(d)<1e-9){if(m.copy)abbruchKopie(m);C.refresh();const t=m.copy?'Keine Kopie (Weg 0).':'Nicht verschoben (Weg 0).';C.say(t);return t}
 const n=verschieben(m.ids,d,m.copy);C.refitRooms=true;C.commit();
 C.hl=new Set(m.ids.filter(id=>C.findAny(id)));C.sel=null;if(C.hl.size===1){C.sel=[...C.hl][0];C.hl.clear()}C.refresh();
 const tx=(m.copy?'Kopiert':'Verschoben')+': '+dxy(d)+' m ('+fm(len(d))+' m)'+(n?', '+n+(n===1?' angeschlossene Wand':' angeschlossene Wände')+' nachgeführt':'')+'. Ctrl+Z holt zurück.';C.say(tx);return tx}
function abbruchKopie(m){const ids=new Set(m.ids);C.M.open=C.M.open.filter(o=>!ids.has(o.wall));for(const id of m.ids)try{C.del(id,true)}catch(e){}C.sel=null;C.hl.clear();C.joints()}
function cancel(){const m=MV;MV=null;barWeg();feldZu();if(!m)return;if(m.copy)abbruchKopie(m);C.refresh();C.say('Abgebrochen.')}
function barWeg(){document.body.classList.toggle('s6mv',!!MV);const d=document.getElementById('fxbar');if(d&&MV)d.classList.add('weg')}
{const st=document.createElement('style');st.textContent='body.s6mv #fxbar{visibility:hidden!important;pointer-events:none!important}';document.head.appendChild(st)}

H.down.unshift((e,p)=>{if(!MV)return false;
 if(e.button===2){cancel();return true}
 if(e.button!==0)return true;
 if(MV.stage==='base'){const s=snapAt(p);MV.base=s.p;MV.stage='ziel';MV.d=[0,0];MV.hov=s;
  C.say((MV.copy?'Kopieren':'Verschieben')+': Zielpunkt anklicken (Fang wie beim Basispunkt, Shift = gerade) – oder Abstand tippen «1.20» + Enter. Esc bricht ab.');feldZeigen();C.renderPlan();return true}
 zielD(e,p);vorschau();done();return true});
H.move.unshift((e,p)=>{if(!MV)return false;MV.cur=p;if(MV.stage==='base')MV.hov=snapAt(p);else zielD(e,p);barWeg();vorschau();feldZeigen();C.renderPlan();return true});
H.up.unshift((e,p)=>!!MV);
// Tasten: Esc, Zahlen in die Befehlszeile, Enter
H.keys.unshift((e,k)=>{if(!MV)return false;
 if(k==='escape'){cancel();return true}
 if(/^[0-9.,\-]$/.test(e.key)){e.preventDefault();feldTippen(e.key);return true}
 if(k==='enter'&&MV.stage==='ziel'&&len(MV.d)>1e-9){done();return true}
 return false});
// Esc bricht ab, egal wo der Cursor steht (Befehlszeile, Feld in der Spalte links, Auswahlliste)
window.addEventListener('keydown',e=>{if(!MV||e.key!=='Escape'||!e.target||!e.target.matches||!e.target.matches('input,select,textarea'))return;
 if(e.target.id==='cmd')e.target.value='';e.target.blur();e.preventDefault();e.stopImmediatePropagation();cancel()},true);
// Tasten gehören nach einem Klick in den Plan dem Plan: Knopf, Auswahlliste oder Feld links verliert den Cursor, im BAUZENTRO-Fenster
// kommt er ins CAD (sonst landete Esc beim Fenster rundum und der Befehl lief weiter, Christian 26.12.2026)
function fokusFrei(){try{if(window!==window.top)window.focus()}catch(_){}const a=document.activeElement;if(a&&a!==document.body&&a.matches&&a.matches('button,select,input[type=checkbox],input[type=radio],iframe'))a.blur()}
C.svg.addEventListener('pointerdown',fokusFrei,true);
// läuft ein Befehl und fährt die Maus über den Plan, gehören die Tasten dem CAD, auch wenn zuletzt im BAUZENTRO-Rahmen geklickt wurde
C.svg.addEventListener('pointermove',()=>{try{if(window!==window.top&&!document.hasFocus()&&(MV||od()||(C.tool&&C.tool!=='sel')))window.focus()}catch(_){}},true);

/* ---------- Feld am Zeiger ---------- */
const LABN={end:'Endpunkt',ecke:'Ecke',mid:'Mitte',int:'Schnittpunkt',perp:'Lot',kante:'Wandflucht',achse:'Wandachse',raster:'Achse',hilfs:'Hilfslinie',spur:'Spur'};
// zeigt beim Verschieben/Kopieren laufend den Weg; Ziffer tippen schreibt hinein, Enter setzt, Esc bricht ab. Gilt auch für Fenster/Türen (mod/kontext.js OD).
const od=()=>{const o=K()&&K().OD;return o&&o.click?o:null};
function feldEl(){let d=$('#s6ein');if(d)return d;d=document.createElement('div');d.id='s6ein';d.innerHTML='<label><span data-s6l></span><input id="s6in" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Weg"><span data-s6u></span></label><small data-s6z></small>';
 $('#plan').appendChild(d);const i=d.querySelector('input');
 i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();feldOk()}else if(e.key==='Escape'){e.preventDefault();od()?(K().openCancel(),feldZu(),C.say('Abgebrochen.')):cancel()}});
 i.addEventListener('input',()=>{vorschau();feldZeigen();C.renderPlan()});return d}
const getippt=()=>{const i=$('#s6in');return i&&document.activeElement===i&&i.value.trim()?i.value:''};
function feldTippen(ch){const i=feldEl().querySelector('input');feldZeigen();i.style.display='';/* ohne Basispunkt ist das Feld noch weg, unsichtbar nimmt es keinen Cursor an */i.focus();i.value=ch;vorschau();feldZeigen();C.renderPlan()}
function feldZu(){const d=$('#s6ein');if(!d)return;d.style.display='none';const i=d.querySelector('input');i.value='';if(document.activeElement===i)i.blur()}
function feldZeigen(){const o=od();if(!MV&&!o)return feldZu();const d=feldEl(),i=d.querySelector('input'),tip=getippt(),v=MV?MV.vor||MV.d:null,zahl=C.fmMm||fm;
 const fang=MV&&MV.hov&&MV.hov.fk?(LABN[MV.hov.fk]||MV.hov.lab):'',basis=MV&&MV.stage==='base',weg=MV?len(v):o.o.wall===o.S.wall?Math.abs(o.o.t-o.S.t):null;
 d.querySelector('[data-s6l]').textContent=basis&&!tip?'Basispunkt anklicken'+(fang?': '+fang:''):MV&&MV.copy?'Kopieren um':'Verschieben um';i.style.display=basis&&!tip?'none':'';d.querySelector('[data-s6u]').textContent=basis&&!tip?'':C.einheit&&C.einheit()==='cm'?'cm':'m';
 if(document.activeElement!==i)i.value=weg==null?'':zahl(weg);
 d.querySelector('[data-s6z]').textContent=basis&&!tip?'oder Weg tippen · Esc bricht ab':tip?(MV&&MV.vorF)||'Enter setzt · Esc bricht ab':(fang?fang+' · ':'')+(MV?dxy(v,zahl)+' · ':'')+'Zahl tippen + Enter';
 d.style.display='block';const p=$('#plan').getBoundingClientRect(),s=C.svg.getBoundingClientRect(),q=MV?MV.cur:C.cursor,c=q?C.W2S(q):[s.width/2,s.height/2];
 let x=c[0]+s.left-p.left+22,y=c[1]+s.top-p.top+20;if(x+d.offsetWidth>p.width-6)x=c[0]+s.left-p.left-22-d.offsetWidth;if(y+d.offsetHeight>p.height-6)y=c[1]+s.top-p.top-20-d.offsetHeight;
 d.style.left=Math.max(4,x)+'px';d.style.top=Math.max(4,y)+'px'}
function feldOk(){const t=getippt();if(!t)return;if(od()){const v=C.lenEin(t);if(v==null){C.say('Zahl nicht erkannt – z. B. 1.20 oder 120 cm.');return}
  const f=K().openWeg(v,true);if(f)C.say('Nicht verschoben: '+f);else feldZu();return}
 const r=tippen(t);if(MV){$('[data-s6z]').textContent=r||'Zahl nicht erkannt';C.say(r||'Weg nicht erkannt – «1.20» (Richtung der Maus), «1.20 45°» oder «Δx Δy».')}}
// eingetippte Zahl: Geisterbild steht schon dort, wo Enter setzt
function vorschau(){if(!MV)return;MV.vor=null;MV.vorF='';const t=getippt();if(!t)return;const r=wegAus(t);if(!r)MV.vorF='Zahl nicht erkannt';else if(typeof r==='string')MV.vorF='Mit der Maus die Richtung zeigen';else MV.vor=r}
H.keys.unshift((e,k)=>{if(!od()||!/^[0-9.,\-]$/.test(e.key))return false;e.preventDefault();feldTippen(e.key);return true});
H.move.unshift(()=>{if(!MV&&od())setTimeout(()=>{if(od())feldZeigen()},0);return false});
H.down.push(()=>{if(!MV)feldZu();return false});
H.refresh.push(()=>{if(!MV&&!od())feldZu()});
{const st=document.createElement('style');st.textContent='#s6ein{position:absolute;display:none;z-index:7;pointer-events:none;background:#16181d;color:#fff;border-radius:8px;padding:5px 9px;font:600 12.5px/1.35 '+(C.FONT||'sans-serif')+';box-shadow:0 3px 12px rgba(0,0,0,.25);white-space:nowrap}#s6ein label{display:flex;align-items:center;gap:6px;color:#fff;margin:0}#s6ein input{width:74px;font:600 13px/1.3 inherit;font-family:inherit;color:#16181d;background:#fff;border:1.5px solid #fff;border-radius:5px;padding:2px 6px;margin:0}#s6ein input:focus{border-color:'+BLAU+';outline:none}#s6ein small{display:block;font-weight:400;font-size:11px;opacity:.85;margin-top:2px}';document.head.appendChild(st)}
// eingetippter Weg
// → Weg [dx,dy], Hinweistext oder null (nicht erkannt)
function wegAus(q){if(!MV)return null;const t=String(q).trim().toLowerCase().replace(/,(?=\d)/g,'.').replace(/[δΔ]?[xy]\s*=?\s*/g,'');
 const cm=x=>{let v=+x[1];if(x[2]==='cm'||(!x[2]&&C.einheit&&C.einheit()==='cm'))v/=100;else if(x[2]==='mm')v/=1000;return v};
 let r=t.match(/^(-?\d+(?:\.\d+)?)\s*(cm|mm|m)?\s*[\s;\/]\s*(-?\d+(?:\.\d+)?)\s*(cm|mm|m)?$/);
 if(r&&!/°/.test(t)){const dx=cm([0,r[1],r[2]]),dy=cm([0,r[3],r[4]||r[2]]);return C.schirm.zuModell([dx,dy])}
 r=t.match(/^(.+?)(?:\s+(-?\d+(?:\.\d+)?)\s*°)?$/);const L=r&&C.lenEin?C.lenEin(r[1]):null;if(L==null)return null;
 let u;if(r[2]!=null){const a=+r[2]*DEG;u=C.schirm.zuModell([Math.cos(a),Math.sin(a)])}else{u=richtung();if(!u)return 'Zuerst mit der Maus die Richtung zeigen (oder Basispunkt klicken), dann den Abstand tippen – oder «Δx Δy».'}
 return[r9(u[0]*L),r9(u[1]*L)]}
// Richtung: Basispunkt → Maus; ohne Basispunkt: Ausgangspunkt (Klick aufs Element) → Maus. Von Hand gezeigt ist sie nie genau, darum
// rastet sie auf waagrecht/senkrecht, das Lot zur gewählten Wand oder deren Richtung (was am nächsten liegt); eine Referenzlinie geht immer quer oder längs zu sich selbst.
function richtung(){const v=MV.stage==='ziel'?MV.d:(MV.p0&&MV.cur?sub(MV.cur,MV.p0):[0,0]);if(len(v)<1e-6)return null;
 const n=nrm(v),e=MV.ids.length===1&&C.findAny(MV.ids[0]),li=e&&strecke(e);
 const na=(ax,gr)=>{let b=null,bd=Math.cos(gr*DEG);for(const a of ax)for(const s of [1,-1]){const c=s*dot(a,n);if(c>=bd-1e-9){bd=c;b=mul(a,s)}}return b};
 const u=li&&nrm(sub(li[1],li[0])),ax=li?[u,[-u[1],u[0]]]:[];if(li&&C.kindOf(MV.ids[0])==='refl')return na(ax,45.01);
 const g=na([...ax,C.schirm.zuModell([1,0]),C.schirm.zuModell([0,1])],10);if(g)return g;// die nächstliegende Richtung
 const s=C.schirm.vonModell(v),a0=Math.atan2(s[1],s[0]),a=Math.round(a0/(15*DEG))*15*DEG;return Math.abs(a0-a)<2*DEG?C.schirm.zuModell([Math.cos(a),Math.sin(a)]):n}
const strecke=e=>Array.isArray(e.a)&&Array.isArray(e.b)&&e.a.length===2&&e.b.length===2&&isFinite(e.a[0])&&isFinite(e.b[0])&&!e.poly&&!e.arc?[e.a,e.b]:null;
function tippen(q){const r=wegAus(q);return Array.isArray(r)?done(r):r}
// vor mod/ki.js (Vorschau) und den übrigen Befehlen: der Weg wird sofort ausgeführt
H.run=H.run||[];H.run.unshift(q=>{if(!MV)return false;const r=tippen(q);if(r==null){C.say('Weg nicht erkannt – «1.20» (Richtung der Maus), «1.20 45°» oder «Δx Δy», z. B. «0 0.25». Esc bricht ab.');return true}if(r)C.say(r);return true});

/* ---------- Anzeige: Fangsymbol, Gummiband, Geisterbild ---------- */
function sym(c,k){const [x,y]=c,s=8;
 if(k==='end'||k==='ecke')return `<rect x="${x-s}" y="${y-s}" width="${2*s}" height="${2*s}" fill="none"/>`;
 if(k==='mid')return `<path d="M${x} ${y-s-1}L${x+s+1} ${y+s}H${x-s-1}Z" fill="none"/>`;
 if(k==='int')return `<path d="M${x-s} ${y-s}L${x+s} ${y+s}M${x+s} ${y-s}L${x-s} ${y+s}" fill="none"/>`;
 if(k==='perp')return `<path d="M${x-s} ${y+s}H${x+s}M${x} ${y+s}V${y-s}" fill="none"/>`;
 if(k==='kante'||k==='achse'||k==='raster'||k==='hilfs')return `<path d="M${x} ${y-s}L${x+s} ${y}L${x} ${y+s}L${x-s} ${y}Z" fill="none"/>`;
 return `<path d="M${x-4} ${y-4}L${x+4} ${y+4}M${x+4} ${y-4}L${x-4} ${y+4}" fill="none" stroke-width="1.4"/>`}
function ghost(d){const s=C.svg.getBoundingClientRect();let o='';const P=q=>C.W2S(add(q,d)),pl=a=>a.map(q=>{const v=P(q);return f1(v[0])+','+f1(v[1])}).join(' ');
 const sd0=C.W2S([0,0]),sd1=C.W2S(d),sv=[sd1[0]-sd0[0],sd1[1]-sd0[1]];
 for(const id of MV.ids){const k=C.kindOf(id),e=C.findAny(id);if(!e)continue;
  if(k==='wall'){const I=winfo(e),d0=Math.min(...I.d),d1=Math.max(...I.d);o+=`<polygon points="${pl([C.pt(I,0,d0),C.pt(I,I.L,d0),C.pt(I,I.L,d1),C.pt(I,0,d1)])}" fill="${BLAU}" fill-opacity=".14" stroke="${BLAU}" stroke-width="1.4" stroke-dasharray="5 3"/>`;continue}
  const li=strecke(e);if(li){const A=P(li[0]),B=P(li[1]);o+=`<line data-s6linie="${esc(id)}" x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${BLAU}" stroke-width="1.8" stroke-dasharray="7 4"/>`;continue}
  if(k==='room'&&e.poly){o+=`<polygon points="${pl(e.poly)}" fill="none" stroke="${BLAU}" stroke-width="1" stroke-dasharray="3 3"/>`;continue}
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const g of document.querySelectorAll(`#svg [data-id="${CSS.escape(id)}"]`)){const r=g.getBoundingClientRect();if(!r.width&&!r.height||r.width>3000)continue;x0=Math.min(x0,r.left-s.left);y0=Math.min(y0,r.top-s.top);x1=Math.max(x1,r.right-s.left);y1=Math.max(y1,r.bottom-s.top)}
  if(x0<x1)o+=`<rect x="${f1(x0+sv[0])}" y="${f1(y0+sv[1])}" width="${f1(x1-x0)}" height="${f1(y1-y0)}" fill="${BLAU}" fill-opacity=".1" stroke="${BLAU}" stroke-width="1.2" stroke-dasharray="5 3"/>`}
 // nachgeführte Wände (Vorschau)
 if(!MV.copy&&len(d)>1e-9){const alt=new Map();for(const w of C.M.walls)alt.set(w.id,{a:w.a,b:w.b,m:MV.ids.includes(w.id)});
  for(const f of folgen(MV.ids,alt,d)){if(MV.ids.includes(f.w.id))continue;const q=f.k==='a'?f.w.b:f.w.a,A=C.W2S(q),B=C.W2S(f.P);o+=`<line x1="${f1(A[0])}" y1="${f1(A[1])}" x2="${f1(B[0])}" y2="${f1(B[1])}" stroke="${BLAU}" stroke-width="1.2" stroke-dasharray="2 3"/>`}}
 return o}
H.planDraw.push(lv=>{if(!MV||lv!==C.M.cur||!inPlan())return '';let o=`<g class="hint" data-s6mv="${MV.stage}" pointer-events="none">`;
 const hv=MV.hov;
 const w=MV.vor||(MV.stage==='ziel'?MV.d:null);
 if(w)o+=ghost(w);
 if(MV.stage==='ziel'){const B=C.W2S(MV.base),T=C.W2S(add(MV.base,w));
  o+=`<line x1="${f1(B[0])}" y1="${f1(B[1])}" x2="${f1(T[0])}" y2="${f1(T[1])}" stroke="${OR}" stroke-width="1.2" stroke-dasharray="6 3"/>`+
   `<circle cx="${f1(B[0])}" cy="${f1(B[1])}" r="4" fill="#fff" stroke="${OR}" stroke-width="1.6"/>`;
  if(hv&&hv.fk&&!MV.vor)o+=`<g stroke="${OR}" stroke-width="2">${sym(T,hv.fk)}</g>`}
 else if(hv&&hv.fk)o+=`<g stroke="${OR}" stroke-width="2">${sym(C.W2S(hv.p),hv.fk)}</g>`;
 return o+'</g>'});

/* ================================================================ 3. Pfeiltasten: Feinschieben */
let SER=null;// {ids,t}
H.keys.unshift((e,k)=>{if(!/^arrow(left|right|up|down)$/.test(k))return false;if(!inPlan()||C.tool!=='sel'||MV||(K()&&K().MODE))return false;
 if(e.target&&e.target.matches&&e.target.matches('input,select,textarea'))return false;
 const ids=filterIds(K().selIds()).filter(id=>C.kindOf(id)!=='open');if(!ids.length)return false;
 e.preventDefault();const st=e.shiftKey?.10:.005;const v={arrowright:[1,0],arrowleft:[-1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
 const s0=C.S2W(200,200),s1=C.S2W(200+v[0]*100,200+v[1]*100);const u=nrm(sub(s1,s0)),d=[r9(u[0]*st),r9(u[1]*st)];
 const key=ids.slice().sort().join(','),now=performance.now(),serie=SER&&SER.key===key&&now-SER.t<1200&&C.undoS.length===SER.n;
 const n=verschieben(ids,d,false);C.refitRooms=true;C.commit();if(serie)C.undoS.pop();
 SER={key,t:now,n:C.undoS.length,sum:serie?add(SER.sum,d):d};
 C.hl=new Set(ids);C.sel=null;if(ids.length===1){C.sel=ids[0];C.hl.clear()}C.refresh();
 C.say('Geschoben um '+(st*100).toFixed(1).replace('.0','')+' cm (Shift = 10 cm) · gesamt '+dxy(SER.sum)+' m'+(n?', Anschlüsse nachgeführt':'')+'. Ctrl+Z holt die ganze Serie zurück.');return true});

/* ================================================================ 4. Minileiste: Drehen-Knopf */
const ROT='M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2v3.2h-3.2';
let ARM=null,BUF='';// ARM: Zeit des letzten Drehen-Klicks (Zahl tippen dreht nochmals), BUF: getippter Winkel
function drehKnopf(){const b=document.getElementById('fxbar');if(!b||!b.classList.contains('k3bar'))return;const d=b.querySelector('[data-fx="dreh"]');if(!d||d.dataset.s6)return;
 d.dataset.s6='1';d.title='Drehen (RO) – mit der Maus drehen (Fang 45°/90° und an Wänden), Winkel tippen + Enter dreht sofort.';d.classList.add('s6dreh');
 d.innerHTML=`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${ROT}"/></svg><span class="s6w">${BUF?esc(BUF)+'°':''}</span>`;
 const w=b.querySelector('#fx_w');if(w){const u=w.nextElementSibling;if(u&&u.classList.contains('u'))u.remove();const h=document.createElement('input');h.type='hidden';h.id='fx_w';h.value='90';w.replaceWith(h)}}
H.refresh.push(()=>{try{drehKnopf()}catch(e){console.warn('schieben6 dreh',e)}});
{const st=document.createElement('style');st.textContent='#fxbar.k3bar button.s6dreh{width:auto;min-width:26px;padding:0 3px;gap:2px}#fxbar.k3bar button.s6dreh .s6w{font-size:11px;font-weight:600;color:'+BLAU+'}#fxbar.k3bar button.s6dreh .s6w:empty{display:none}';document.head.appendChild(st)}
const overDreh=()=>{const d=document.querySelector('#fxbar [data-fx="dreh"]');return !!(d&&d.matches(':hover'))};
function drehen(an){const b=document.querySelector('#fxbar [data-fx="dreh"]'),h=document.getElementById('fx_w');if(!b||!h)return false;h.value=String(an);b.click();const h2=document.getElementById('fx_w');if(h2)h2.value='90';return true}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#fxbar [data-fx="dreh"]');if(b){ARM=performance.now();if(!e.isTrusted)return;BUF=''}},true);
document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('#fxbar [data-fx="dreh"]'))){ARM=null;if(BUF){BUF='';showBuf()}}},true);
function showBuf(){const s=document.querySelector('#fxbar [data-fx="dreh"] .s6w');if(s)s.textContent=BUF?BUF+'°':''}
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.target&&e.target.matches&&e.target.matches('input,select,textarea'))return;
 if(C.treppe3&&C.treppe3.RT)return;/* Drehen mit der Maus läuft: Zahl geht in die Befehlszeile (mod:treppe3) */
 const armed=(ARM&&performance.now()-ARM<15000)||overDreh();if(!armed||!document.querySelector('#fxbar [data-fx="dreh"]'))return;
 if(/^[0-9.,\-]$/.test(e.key)){BUF+=e.key===','?'.':e.key;showBuf();e.preventDefault();e.stopImmediatePropagation();return}
 if(e.key==='Backspace'&&BUF){BUF=BUF.slice(0,-1);showBuf();e.preventDefault();e.stopImmediatePropagation();return}
 if(e.key==='Enter'&&BUF){const v=parseFloat(BUF);BUF='';e.preventDefault();e.stopImmediatePropagation();if(isFinite(v)&&v){drehen(v);ARM=performance.now()}else{showBuf();C.say('Winkel nicht erkannt.')}return}
 if(e.key==='Escape'&&BUF){BUF='';showBuf();e.preventDefault();e.stopImmediatePropagation()}},true);

/* ================================================================ 5. Apparate an der Wand */
const SYM=Z&&Z.SYM||{};
function bindbar(s){const S=SYM[s.s];if(!S||!S.wand||S.el||s.ut)return false;if(s.s==='schrank_e')return true;/* mod:reihe Einbauschrank an der Wand; unter der Treppe hängt er an ihr */const g=[S.g,...(S.g2||[])].join(' ');
 return /Sanitär|Küche/.test(g)||/^ap_/.test(s.s)||/^(wc|wcsk|lavabo|lavabo2|lavabom|dusche|dusche120|wanne|urinal|bidet|kueche|spuele|herd|kuehl|trog)/.test(s.s)}
const face=(w,s)=>C.bad3&&C.bad3.face?C.bad3.face(w,s):null;
function rueck(s){const b=Z.geoS(s).box;if(!b)return null;return{back:mul(add(b[0],b[1]),.5),front:mul(add(b[2],b[3]),.5),bu:nrm(sub(b[1],b[0]))}}
// Fläche, an der der Apparat steht: zuerst die Vorwand (s.vw), dann die nächste Wandfläche
function wandFl(s){const R=rueck(s);if(!R)return null;let best=null;
 const ws=C.M.walls.filter(w=>w.lv===s.lv&&!w.arc);const pref=s.vw&&ws.find(w=>w.id===s.vw);
 for(const w of pref?[pref,...ws]:ws)for(const sd of [1,-1]){const F=face(w,sd);if(!F)continue;const h=dot(sub(R.back,F.P),F.n),t=dot(sub(R.back,F.P),F.u);
  if(h<-.2||h>.15||t<-.15||t>F.L+.15)continue;if(Math.abs(cr(R.bu,F.u))>Math.sin(12*DEG))continue;if(dot(sub(R.front,R.back),F.n)<=0)continue;
  const sc=Math.abs(h)+(w===pref?-1:0);if(!best||sc<best.sc)best={F,h,sc}}
 return best}
const same=(a,b)=>a&&b&&Math.abs(a[0]-b[0])<1e-7&&Math.abs(a[1]-b[1])<1e-7;
function binden(s){const b=wandFl(s),en=s.wb&&s.wb.e;/* mod:reihe eingerastete Enden */if(!b){if(en)s.wb={e:en};else delete s.wb;return}s.wb={...(en?{e:en}:{}),w:b.F.w.id,s:b.F.s,h:Math.round(b.h*1e6)/1e6,p:s.p.slice(),r:s.rot||0}}
function nachfuehren(){const M=C.M;if(!M||!M.walls||!C.bad3)return 0;let n=0;
 if(!M.walls.some(w=>w.vw)&&!(M.symb||[]).some(s=>s&&(s.wb||bindbar(s))))return 0;// nichts zu tun: kein joints() (Tempo)
 C.joints();
 // Vorwand bleibt an ihrer Wand (die Wand wurde verschoben → Vorwand rückt mit)
 for(const v of M.walls){if(!v.vw||!v.vw.h)continue;const h=M.walls.find(x=>x.id===v.vw.h);if(!h)continue;const F=face(h,v.vw.s);if(!F)continue;
  // Wand gedreht (Ende gezogen, rechtwinklig gestellt): Vorwand und ihre Apparate drehen mit, sie liegt immer parallel (Test 391)
  {const u=sub(v.b,v.a),L=len(u)||1,si=cr(u,F.u)/L*(dot(u,F.u)<0?-1:1);if(Math.abs(si)>1e-6&&Math.abs(si)<Math.sin(30*DEG)){const an=Math.asin(si),co=Math.cos(an),m=mul(add(v.a,v.b),.5),dr=p=>{const r=sub(p,m);return add(m,[r[0]*co-r[1]*si,r[0]*si+r[1]*co]).map(r9)};
   v.a=dr(v.a);v.b=dr(v.b);for(const s of M.symb||[])if(s&&(s.vw===v.id||s.wb&&s.wb.w===v.id)&&Array.isArray(s.p)){s.p=dr(s.p);s.rot=(s.rot||0)+an/DEG;if(s.wb){s.wb.p=s.p.slice();s.wb.r=s.rot}}n++}}
  const cur=dot(sub(mul(add(v.a,v.b),.5),F.P),F.n),sh=v.vw.d/2-cur;if(Math.abs(sh)>1e-6&&Math.abs(sh)<3){v.a=add(v.a,mul(F.n,sh)).map(r9);v.b=add(v.b,mul(F.n,sh)).map(r9);n++}}
 if(n)C.joints();
 for(const s of M.symb||[]){if(!s||!s.p||s.lv==null||!bindbar(s))continue;
  const wb=s.wb;if(!wb||!same(wb.p,s.p)||(wb.r||0)!==(s.rot||0)){binden(s);continue}// neu oder von Hand verschoben/gedreht: neu binden
  const w=M.walls.find(x=>x.id===wb.w);if(!w){delete s.wb;continue}const F=face(w,wb.s),R=rueck(s);if(!F||!R)continue;
  const h=dot(sub(R.back,F.P),F.n),dl=wb.h-h;if(Math.abs(dl)>1e-6){const v0=s.p;s.p=add(s.p,mul(F.n,dl)).map(r9);if(wb.e&&wb.e.p&&same(wb.e.p,v0))wb.e.p=s.p.slice();/* mod:reihe */n++}
  // steht der Apparat jetzt hinter einer Vorwand dieser Fläche (Vorwand neu angestellt)? → davor
  wb.p=s.p.slice();wb.r=s.rot||0}
 return n}
H.vorCommit.unshift(()=>{try{nachfuehren()}catch(e){console.warn('schieben6 apparate',e)}});
H.start.push(()=>{try{for(const s of C.M.symb||[])if(s&&s.p&&bindbar(s)&&!s.wb)binden(s)}catch(e){}});

/* ================================================================ 6. Raumname nach Teilen */
// Kern splitRoomsByWall nennt die zweite Hälfte «<Name> b» und kopiert nameAuto → mod/raumname.js hielt das für von Hand getippt.
H.vorCommit.unshift(()=>{try{for(const r of C.M.rooms||[]){if(typeof r.name!=='string')continue;const m=r.name.match(/^(.*) b$/);if(!m)continue;
  const base=m[1];if(base==='Raum ?'||(r.nameAuto!=null&&base===r.nameAuto)){r.name='Raum ?';delete r.nameAuto;delete r.nameFix;delete r.nutzAuto;delete r.nutzFix;r.name0='Raum ?'}}}catch(e){}});

/* ================================================================ 8. Prüfung */
const wn=w=>w.nr||w.id;
function absaetze(lv){const out=[],ws=C.M.walls.filter(w=>w.lv===lv&&!w.arc&&!w.vw);C.joints();
 for(let i=0;i<ws.length;i++)for(let j=i+1;j<ws.length;j++){const A=ws[i],B=ws[j],IA=winfo(A),IB=winfo(B);if(Math.abs(cr(IA.u,IB.u))>.002)continue;
  // Ende an Ende (Lücke < 5 cm in Längsrichtung)
  let near=1e9;for(const p of [A.a,A.b])for(const q of [B.a,B.b])near=Math.min(near,Math.abs(dot(sub(q,p),IA.u)));if(near>.05)continue;
  const pa=[A.a,A.b].map(q=>dot(sub(q,IA.a),IA.u)),pb=[B.a,B.b].map(q=>dot(sub(q,IA.a),IA.u));const ov=Math.min(Math.max(...pa),Math.max(...pb))-Math.max(Math.min(...pa),Math.min(...pb));if(ov>.05)continue;
  const off=dot(sub(IB.a,IA.a),IA.n),sg=dot(IA.n,IB.n)>0?1:-1;
  const fA=[Math.min(...IA.d),Math.max(...IA.d)],fB=[Math.min(...IB.d),Math.max(...IB.d)].map(x=>off+sg*x).sort((x,y)=>x-y);
  const dd=[fB[0]-fA[0],fB[1]-fA[1]];const ad=dd.map(Math.abs);if(Math.min(...ad)<.0005)continue;// eine Seite bündig: kein Absatz
  const k=ad[0]<=ad[1]?0:1,x=dd[k];if(Math.abs(x)>=.02)continue;
  const mover=IA.L<IB.L?A:B;out.push({A,B,mover,sh:mover===B?-x:x,n:IA.n,mm:Math.round(Math.abs(x)*1000*10)/10})}
 return out}
function inFenster(lv){const out=[];C.joints();const ws=C.M.walls.filter(w=>w.lv===lv&&!w.arc);
 for(const W of ws){const IW=winfo(W);for(const k of ['a','b']){const E=W[k];
  for(const X of ws){if(X===W)continue;const IX=winfo(X);if(Math.abs(cr(IW.u,IX.u))<.1)continue;const r=sub(E,IX.a),al=dot(r,IX.u),off=Math.abs(cr(IX.u,r));if(off>IX.T/2+.02||al<-.02||al>IX.L+.02)continue;
   const hw=IW.T/2/Math.max(.2,Math.abs(cr(IW.u,IX.u)));
   for(const o of C.M.open){if(o.wall!==X.id||o.art==='nische')continue;if(al+hw>o.t-o.w/2+.005&&al-hw<o.t+o.w/2-.005)out.push({W,X,o})}}}}
 return out}
H.checks.push(()=>{const out=[];try{const lv=C.M.cur,L=C.lvOf(lv),gn=L?L.name+', ':'';
 for(const a of absaetze(lv))out.push(['w',`${gn}Absatz ${String(a.mm).replace('.',',')} mm zwischen Wand ${wn(a.A)} und ${wn(a.B)} (gleiche Flucht) – wohl nicht gewollt.`,a.mover.id,'Wandanschluss']);
 for(const f of inFenster(lv))out.push(['w',`${gn}Wand ${wn(f.W)} läuft in ${C.on(f.o)} von Wand ${wn(f.X)}.`,f.o.id,'Wandanschluss'])}catch(e){console.warn('schieben6 prüfung',e)}return out});
function buendig(id){const a=absaetze(C.M.cur).find(x=>x.mover.id===id);if(!a)return null;const w=a.mover,I=winfo(w);
 const off=dot(mul(a.n,a.sh),I.n);const dr=C.wallDragStart(w,w.a);C.wallDragMove(dr,off);C.joints();C.refitRooms=true;// commit: mod/hintergrund.js nach der Schnellkorrektur
 return `Wand ${wn(w)} um ${String(a.mm).replace('.',',')} mm bündig gezogen.`}
if(C.hgFix)C.hgFix.push([/Absatz [\d,]+ mm zwischen Wand/,'bündig ziehen',c=>buendig(c[2])]);

/* ================================================================ Schnittstelle */
C.schieben6={start,cancel,done,verschieben,folgen,get MV(){return MV},nachfuehren,binden,wandFl,absaetze,inFenster,buendig,drehen};
