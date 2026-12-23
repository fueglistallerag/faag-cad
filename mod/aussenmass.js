// mod:aussenmass – Masse antippen treibt die Wand (Christian 21.12.2026):
//  1. Masszahlen der automatischen Massketten (Gesamtmass aussen, Teilmasse) mit einfachem Klick antippen und eintippen:
//     die Wand (bzw. die Öffnung) am beweglichen Ende verschiebt sich, angeschlossene Wände wandern mit (Ecken bleiben zu),
//     Öffnungen behalten ihren Abstand zur festen Seite, Räume werden nachgeführt.
//  2. Angewählte Aussenwand: blaues Zusatzmass «aussen» (Rohbau aussen). Im Eingabefeld der Wandlänge wechselt
//     Tab/Leertaste Achse → innen → aussen; eingetipptes Aussenmass setzt die Wand so, dass aussen genau das Mass entsteht.
//  3. Anzeige mit hochgestelltem halben cm (C.fmMm), Eingabe tolerant (C.lenEin, m/cm nach Büroeinstellung).
//  4. Feste Seite für alle eintippbaren Masse (Wandlänge, Hilfsmasse, Massketten, Raummasse): das Ende näher beim Klick
//     bewegt sich, das andere bleibt fest (Pin-Symbol). Pin antippen oder Taste F wechselt die feste Seite, Vorschau sofort.
//     Klick in die Mitte der Masszahl: oben/rechts bewegt sich (Hilfsmass: das angewählte Bauteil).
const C=window.CAD,H=C.HOOKS;
H.planPost=H.planPost||[];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */,fm=v=>C.fmMm?C.fmMm(v):C.fm(v),esc=s=>C.esc(String(s??''));
const BLAU='#0a84ff',NS='http://www.w3.org/2000/svg';
const inPlan=()=>C.viewMode==='plan'&&!C.blattLayout;
const kxMode=()=>!!(C.kontext&&C.kontext.MODE);// Bogen/Verschieben/Drehen von mod:kontext läuft
const info=w=>C.infC.get(w.id)||C.info(w);
const wallsLv=lv=>C.M.walls.filter(w=>w.lv===(lv||C.M.cur));
const isAW=w=>/^AW/.test(w.type||'')||!!(C.WT[w.type]&&(C.WT[w.type].aw||(C.WT[w.type].layers||[]).some(l=>l[0]==='daemm')));
const parse=s=>{if(C.lenEin)return C.lenEin(s);let v=parseFloat(String(s).replace(',','.'));if(isNaN(v))return null;return v>=20?v/100:v};

/* ================= Wandflächen ================= */
// Fläche einer Wand (side +1: Seite I.d[0], -1: Seite I.d[n]) bis zu den Flächen der anstossenden Wände (Rohbau, ohne Putz):
// läuft die anstossende Wand auf diese Seite weiter, endet die Fläche an deren naher Fläche, sonst an der fernen (Aussenecke)
function faceSeg(w,side){const I=info(w),n=I.ly.length,d=side>0?I.d[0]:I.d[n],sg=Math.sign(d)||side;const S=[0,I.L];
 for(const [e,k] of [[0,'a'],[1,'b']]){const at=wallAtEnd(w,k);if(!at)continue;const O=at.O,on=O.ly.length,P=C.pt(I,0,d);
  const den=cr(I.u,O.u);if(Math.abs(den)<1e-6)continue;
  const ss=[O.d[0],O.d[on]].map(od=>{const Q=add(O.a,mul(O.n,od));return cr(sub(Q,P),O.u)/den});
  const offs=[at.o.a,at.o.b].map(q=>dot(sub(q,I.a),I.n)),ext=sg>0?Math.max(...offs)>I.T/2+0.01:Math.min(...offs)<-I.T/2-0.01;
  const inward=e===0?Math.max(...ss):Math.min(...ss),outward=e===0?Math.min(...ss):Math.max(...ss);S[e]=ext?inward:outward}
 return{a:C.pt(I,S[0],d),b:C.pt(I,S[1],d),d,s0:S[0],s1:S[1],L:Math.abs(S[1]-S[0])}}
// Aussenseite einer Wand: +1/-1 oder 0 (unbekannt)
function outSide(w){const I=info(w),R=C.M.rooms.filter(r=>r.lv===w.lv);
 const has=sg=>[.5,.25,.75].some(f=>{const q=C.pt(I,I.L*f,sg*(I.T/2+.25));return R.some(r=>C.inPoly(q,r.poly))});
 const p=has(1),m=has(-1);if(p&&!m)return -1;if(m&&!p)return 1;
 if(isAW(w)){let s=0;I.ly.forEach((l,i)=>{if(l[0]==='daemm')s+=(I.d[i]+I.d[i+1])/2*l[1]});if(s)return Math.sign(s)}
 return 0}
const MODES=['achse','innen','aussen'],MN={achse:'Achse',innen:'innen',aussen:'aussen'};
// Strecke der Wandlänge je Bezug: {a,b} in Weltkoordinaten (a = Seite von w.a)
function wlSeg(w,mode){const I=info(w);if(mode==='achse')return{a:I.a,b:I.b};
 let os=outSide(w);if(!os){const f1=faceSeg(w,1),f2=faceSeg(w,-1);os=f1.L>=f2.L?1:-1}// unbekannt: längere Fläche = aussen
 const f=faceSeg(w,mode==='aussen'?os:-os);return{a:f.a,b:f.b}}
const wlVal=(w,mode)=>{const s=wlSeg(w,mode);return dist(s.a,s.b)};

/* ================= Wand am Masspunkt ================= */
// Wand, auf deren Fläche/Achse der Punkt q liegt (quer zur Messrichtung u)
function wallAtPt(q,u,lv,skip){let best=null;for(const w of wallsLv(lv)){if(skip&&skip===w)continue;const I=info(w);if(Math.abs(dot(I.u,u))>0.2)continue;const rel=sub(q,I.a),al=dot(rel,I.u),off=dot(rel,I.n);
  if(Math.abs(off)>I.T/2+0.006)continue;const out=al<0?-al:al>I.L?al-I.L:0;if(out>6)continue;const sc=out+Math.abs(off)*.1;if(!best||sc<best.sc)best={w,I,sc}}return best}
// Öffnungskante am Punkt q (Wand parallel zu u, nächste Wand quer zur Messrichtung)
function openAtPt(q,u,lv){let best=null;for(const o of C.M.open){const w=C.M.walls.find(x=>x.id===o.wall);if(!w||w.lv!==(lv||C.M.cur))continue;const I=info(w);if(Math.abs(Math.abs(dot(I.u,u))-1)>0.01)continue;
  const tq=dot(sub(q,I.a),I.u),dn=Math.abs(dot(sub(q,I.a),I.n));if(dn>4)continue;
  for(const [e,te] of [['lo',o.t-o.w/2],['hi',o.t+o.w/2]])if(Math.abs(te-tq)<0.003&&(!best||dn<best.dn))best={o,w,I,e,dn}}return best}
// Wand an einem Wandende (Ecke oder T-Stoss), nicht parallel
function wallAtEnd(w,k){const I=info(w),P=w[k];let best=null;for(const o of wallsLv(w.lv)){if(o===w)continue;const O=info(o);if(Math.abs(cr(I.u,O.u))<0.1)continue;
  const rel=sub(P,O.a),al=dot(rel,O.u),off=Math.abs(cr(O.u,rel));if(off>O.T/2+0.02||al<-0.02||al>O.L+0.02)continue;const sc=off;if(!best||sc<best.sc)best={o,O,sc}}return best}
function moveWall(w,off){if(Math.abs(off)<1e-7)return;const dr=C.wallDragStart(w,w.a);C.wallDragMove(dr,off);C.joints()}

/* ================= Eingabe ================= */
// ED: {art:'wl'|'seg', key, mi (bewegliches Ende 0/1), mode, id, A,B (seg), sel, hilfs}
let ED=null;
function ends(){if(!ED)return null;if(ED.art==='wl'){const w=C.findAny(ED.id);if(!w)return null;const s=wlSeg(w,ED.mode);return[s.a,s.b]}return[ED.A,ED.B]}
function curVal(){const E=ends();return E?dist(E[0],E[1]):null}
function tag(){let t=document.getElementById('amTag');if(!t){t=document.createElement('div');t.id='amTag';
  t.style.cssText='position:absolute;z-index:6;background:#16181d;color:#fff;opacity:.88;border-radius:9px;padding:2px 8px;font:600 11px/16px '+(C.FONT||'sans-serif')+';pointer-events:none;white-space:nowrap';
  document.getElementById('plan').appendChild(t)}return t}
function tagSet(){const t=tag(),inp=document.getElementById('txtin');if(!ED){t.style.display='none';return}
 const m=ED.art==='wl'?MN[ED.mode]+' · Tab · ':ED.hilfs&&C.masse2?'bis '+({roh:'Rohbau innen',achse:'Achse',aussen:'aussen'}[C.masse2.MODE]||'')+' · Tab · ':'';
 t.textContent=m+'Pin = feste Seite · F wechselt';t.style.left=inp.style.left;const y=parseFloat(inp.style.top),ph=document.getElementById('plan').clientHeight;
 t.style.top=(y+34>ph-70?y-22:y+34)+'px';t.style.display='block'}
function close(){const inp=document.getElementById('txtin');ED=null;if(inp){inp.style.display='none';delete inp.dataset.m2;delete inp.dataset.b2;delete inp.dataset.am;inp.oninput=null;inp.onblur=null}tagSet();try{C.renderPlan()}catch(_){}}
function open(ed,g){const inp=document.getElementById('txtin'),pl=document.getElementById('plan').getBoundingClientRect(),b=g.getBoundingClientRect();
 ED=ed;const cur=curVal();if(cur==null){ED=null;return}
 inp.style.left=(b.left-pl.left-4)+'px';inp.style.top=(b.top-pl.top-4)+'px';inp.style.width='90px';inp.style.display='block';
 inp.value=C.lenIn?C.lenIn(cur):fm(cur);inp.dataset.m2='1';inp.dataset.b2='1';inp.dataset.am='1';inp.placeholder='';
 setTimeout(()=>{inp.focus();inp.select()},0);tagSet();
 inp.oninput=()=>C.renderPlan();
 inp.onkeydown=ev=>{ev.stopPropagation();const k=ev.key;
  if(k==='Enter'){ev.preventDefault();const v=parse(inp.value),E=ED;close();if(v==null||!E)return;apply(E,v);return}
  if(k==='Escape'){ev.preventDefault();close();return}
  if(k==='f'||k==='F'){ev.preventDefault();flip();return}
  if(k==='Tab'||k===' '){ev.preventDefault();cycle();return}};
 const mine=ED;inp.onblur=()=>setTimeout(()=>{if(!ED||ED!==mine)return;if(ED.keep){ED.keep=false;inp.focus();return}if(document.activeElement!==inp)close()},150);
 C.renderPlan()}
function flip(){if(!ED)return;ED.mi=1-ED.mi;C.renderPlan();const E=ends();C.say('Feste Seite gewechselt: '+(E?sideName(E[1-ED.mi],E[ED.mi]):'')+' bleibt stehen.')}
function cycle(){if(!ED)return;const inp=document.getElementById('txtin');
 if(ED.art==='wl'){ED.mode=MODES[(MODES.indexOf(ED.mode)+1)%3];const v=curVal();inp.value=C.lenIn?C.lenIn(v):fm(v);inp.select();tagSet();C.renderPlan();return}
 if(ED.hilfs&&C.masse2&&ED.key){const {key,mi}=ED;ED=null;inp.style.display='none';C.masse2.cycleMode();
  const g=C.svg.querySelector(`[data-m2ed="${key}"]`);if(g){const S=m2Seg(g.closest('[data-m2dim]'));if(S)open({art:'seg',key,A:S.A,B:S.B,mi,hilfs:true,sel:C.sel},g)}else tagSet()}}
// Name der Seite eines Punkts relativ zum anderen (Norden/Süden/Osten/Westen)
function sideName(P,Q){const d=sub(P,Q);return Math.abs(d[1])>=Math.abs(d[0])?(d[1]>0?'oben':'unten'):(d[0]>0?'rechts':'links')}
// bewegliches Ende aus dem Klickpunkt: näher beim Klick bewegt sich; Mitte → oben/rechts (oder Vorgabe def)
function pickEnd(A,B,p,def){const u=nrm(sub(B,A)),L=dist(A,B);if(p&&L>1e-6){const t=dot(sub(p,A),u)/L;if(t<0.4)return 0;if(t>0.6)return 1}
 if(def!=null)return def;const d=sub(B,A);return Math.abs(d[1])>=Math.abs(d[0])?(d[1]>0?1:0):(d[0]>0?1:0)}

/* ================= Anwenden ================= */
function apply(E,v){if(!(v>0.02)){C.say('Mass zu klein.');return}
 if(E.art==='wl')return applyWl(E,v);return applySeg(E,v)}
function applyWl(E,v){const w=C.findAny(E.id);if(!w)return;C.joints();const k=E.mi?'b':'a';let msg='';
 for(let it=0;it<4;it++){C.joints();const cur=wlVal(w,E.mode),dd=v-cur;if(Math.abs(dd)<2e-4)break;const I=info(w),uo=E.mi?I.u:mul(I.u,-1);
  const at=wallAtEnd(w,k);
  if(at){const P0=[...w[k]];moveWall(at.o,dd*dot(uo,at.O.n));const moved=dot(sub(w[k],P0),uo);
   if(Math.abs(moved-dd)>1e-3){// Ende ist nicht mitgekommen (Gleiten): selbst nachziehen
    const rest=dd-moved;w[k]=add(w[k],mul(uo,rest));if(k==='a')C.M.open.forEach(o=>{if(o.wall===w.id)o.t=r4(o.t+rest)})}
   msg='Wand '+at.o.id+' verschoben, Ecken bleiben geschlossen'}
  else{w[k]=add(w[k],mul(uo,dd));if(k==='a')C.M.open.forEach(o=>{if(o.wall===w.id)o.t=r4(o.t+dd)});msg='freies Wandende verschoben'}}
 // mod:genau Wandenden nicht runden (Richtung bleibt exakt)
 C.refitRooms=true;C.commit();const I=info(w);
 C.say('Wandlänge '+MN[E.mode]+' '+fm(v)+' m: '+msg+'. Fest: '+sideName(E.mi?I.a:I.b,E.mi?I.b:I.a)+'. Ctrl+Z holt zurück.')}
function applySeg(E,v){const P=E.mi?E.B:E.A,Q=E.mi?E.A:E.B,away=nrm(sub(P,Q)),cur=dist(E.A,E.B),dd=v-cur;if(Math.abs(dd)<1e-5)return;
 const lv=C.M.cur,u=nrm(sub(E.B,E.A));C.joints();
 /* Mass Haus–Grenze (Christian 22.12.2026: «kann zwar ein Mass eingeben, es übernimmt es aber nicht»): die Grenze bleibt immer fest,
    das ganze Haus verschiebt sich längs des Masses (wie der Grenzabstand in der Situation), egal welche Seite der Pin zeigt */
 const site=C.GEL&&C.GEL.aufGrenze;if(site){const gP=site(P),gQ=site(Q),wP=wallAtPt(P,u,lv),wQ=wallAtPt(Q,u,lv);
  if((gP&&!gQ&&wQ)||(gQ&&!gP&&wP)){const Gr=gP&&!gQ?P:Q,Hs=Gr===P?Q:P,dir=nrm(sub(Hs,Gr));C.GEL.gebSchieben(mul(dir,v-cur));C.commit();
   const nm={parz:'Parzellengrenze',nb:'Nachbarparzelle',geb:'Nachbargebäude',av:'Objekt der Vermessung'}[gP&&!gQ?gP:gQ];
   C.say('Mass '+fm(v)+' m: das Haus ist verschoben, die '+nm+' bleibt fest. Ctrl+Z holt zurück.');return}}
 const op=E.noOpen?null:openAtPt(P,u,lv);
 /* mod:innenmass Mass einer Öffnung (beide Enden dieselbe Tür): die Breite ändert sich, nicht die Lage */
 const oq=op&&openAtPt(Q,u,lv);if(op&&oq&&oq.o===op.o&&oq.e!==op.e){const o=op.o,w0=o.w,nt=o.t+dd/2*dot(away,op.I.u),f=C.fitOpening(op.w,nt,v,o);if(f.err||Math.abs(f.t-nt)>0.001){C.say((f.err||'So viel Platz hat es nicht')+' – '+C.on(o)+' bleibt '+fm(w0)+' m breit.');return}
  o.t=r4(nt);o.w=r4(v);C.commit();C.say(C.on(o)+': Breite '+fm(v)+' m. Ctrl+Z holt zurück.');return}
 if(op){const nt=op.o.t+dd*dot(away,op.I.u),f=C.fitOpening(op.w,nt,op.o.w,op.o);if(f.err||Math.abs(f.t-nt)>0.001){C.say((f.err||'So viel Platz hat es nicht')+' – '+C.on(op.o)+' bleibt.');return}
  op.o.t=r4(f.t);C.commit();C.say('Mass '+fm(v)+' m: '+C.on(op.o)+' verschoben, die andere Seite bleibt fest.');return}
 const W=wallAtPt(P,u,lv);if(!W){if((E.key==='rx'||E.key==='ry')&&C.edApply)return C.edApply(E.key,v);/* Raum ohne Wände: wie bisher */C.say('Nicht übernommen: am beweglichen Ende liegt keine Wand und keine Grenze. Mit F die andere Seite bewegen.');if(C.meldung)C.meldung('Mass nicht übernommen: am beweglichen Ende liegt keine Wand.');return}
 moveWall(W.w,dd*dot(away,W.I.n));C.refitRooms=true;C.commit();
 C.say('Mass '+fm(v)+' m: Wand '+W.w.id+' verschoben ('+sideName(P,Q)+'), '+sideName(Q,P)+' bleibt fest. Ctrl+Z holt zurück.')}

/* ================= Masse aus dem Plan lesen ================= */
const S2Wp=(x,y)=>C.S2W(+x,+y);
// Kern-Mass (edDim): Gruppe mit Linien vor dem Label; a/b = Anfang der Hilfslinien
function edSeg(g){const pv=g.previousElementSibling;if(!pv)return null;const ls=pv.querySelectorAll('line');if(ls.length<3)return null;
 return{A:S2Wp(ls[0].getAttribute('x1'),ls[0].getAttribute('y1')),B:S2Wp(ls[1].getAttribute('x1'),ls[1].getAttribute('y1')),line:ls[2]}}
// Hilfsmass mod:masse2
function m2Seg(g){if(!g)return null;const l=g.querySelector('line');if(!l)return null;
 return{A:S2Wp(l.getAttribute('x1'),l.getAttribute('y1')),B:S2Wp(l.getAttribute('x2'),l.getAttribute('y2')),line:l}}
// automatische Masskette: Masszahl → Masslinie
function chainSeg(t){if(!t||t.tagName!=='text'||t.closest('[data-id]')||!C.svg.contains(t))return null;if(!/^\s*\d+[.,]?\d*/.test(t.textContent||''))return null;
 if(parseFloat(t.getAttribute('y')||'-1')>0)return null;// Zahl unter der Linie (Öffnungshöhe)
 const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t.getAttribute('transform')||'');if(!m)return null;const cx=+m[1],cy=+m[2];
 let e=t.previousElementSibling,ln=null;for(let k=0;k<8&&e;k++,e=e.previousElementSibling){if(e.tagName==='line'){const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2');
  if(Math.hypot((x1+x2)/2-cx,(y1+y2)/2-cy)<1.5&&Math.hypot(x2-x1,y2-y1)>8){ln=[x1,y1,x2,y2];break}}}
 if(!ln)return null;return{A:C.S2W(ln[0],ln[1]),B:C.S2W(ln[2],ln[3])}}
const SEGKEYS=['wgp','wgm','rx','ry'];

/* ================= Klicks ================= */
H.down.unshift((e,p)=>{if(e.button!==0||!inPlan()||!e.target||!e.target.closest||(kxMode()&&!ED))return false;const t=e.target;
 // Pin: feste Seite wechseln
 if(t.closest('[data-ampin]')){e.preventDefault();e.stopPropagation();if(ED){ED.keep=true;flip()}return true}
 if(ED&&!t.closest('#txtin'))close();
 // Wandlänge (Kern) und Zusatzmass aussen
 const wl=t.closest('[data-ed="wl"],[data-amed]');
 if(wl&&C.sel&&C.kindOf(C.sel)==='wall'){e.preventDefault();const w=C.findAny(C.sel);const mode=wl.dataset.amed||'achse';const s=wlSeg(w,mode);
  const mi=pickEnd(s.a,s.b,null);setTimeout(()=>open({art:'wl',id:w.id,mode,mi},wl),0);return true}
 // Hilfsmass mod:masse2 (Wand) – Zahl oder Masslinie
 const m2=t.closest('[data-m2ed^="w:"],[data-amhit^="m2:"]');
 if(m2){const grp=m2.closest('[data-m2dim]'),key=grp&&grp.dataset.m2dim;const S=m2Seg(grp);if(S){e.preventDefault();const mi=pickEnd(S.A,S.B,m2.dataset.amhit?p:null,0);
  const lab=grp.querySelector('[data-m2ed]')||m2;setTimeout(()=>open({art:'seg',key,A:S.A,B:S.B,mi,hilfs:true,sel:C.sel,noOpen:true},lab),0);return true}}
 // Kern-Masse: Abstand zur Nachbarwand, Raummasse
 const ce=t.closest(SEGKEYS.map(k=>`[data-ed="${k}"],[data-amhit="ed:${k}"]`).join(','));
 if(ce){const key=ce.dataset.ed||ce.dataset.amhit.slice(3),lab=C.svg.querySelector(`[data-ed="${key}"]`);const S=lab&&edSeg(lab);if(S){e.preventDefault();
  const def=key.startsWith("wg")?0:null;const mi=pickEnd(S.A,S.B,ce.dataset.amhit?p:null,def);setTimeout(()=>open({art:'seg',key,A:S.A,B:S.B,mi,hilfs:key.startsWith('wg'),noOpen:true},lab),0);return true}}
 // automatische Masskette: Masszahl
 const setzt=[C.biblio&&C.biblio.PLACE,C.import2&&C.import2.PLACE,C.sanitas&&C.sanitas.SETZ,C.georef&&C.georef.PICK].some(Boolean);// Objekt setzen oder Punkt abgreifen läuft: Klick auf eine Zahl gehört dorthin
 const busy=setzt||C.tool!=='sel'||kxMode()||C.preview||C.drag||(C.drawPts&&C.drawPts.length);// Zeichnen/Ziehen läuft (z.B. Bogen-Stich): Zahl nicht abfangen
 const tx=!busy&&t.closest('text');if(tx&&!tx.closest('[data-id]')&&!tx.closest('.hint')){const S=chainSeg(tx);if(S&&dist(S.A,S.B)>0.01){e.preventDefault();
  const mi=pickEnd(S.A,S.B,p);setTimeout(()=>open({art:'seg',key:null,A:S.A,B:S.B,mi},tx),0);return true}}
 return false});
// Rechtsklick geht wie bisher durch (mod:masse2 Massmenü)
H.keys.unshift((e,k)=>{if(k==='escape'&&ED){close();return true}return false});

/* ================= Zeichnen ================= */
// Zusatzmass aussen an der angewählten Aussenwand
function aussenDim(){const id=C.sel;if(!id||C.hl.size>1||C.drag||kxMode()||!inPlan()||C.kindOf(id)!=='wall')return'';const w=C.findAny(id);if(!w||!isAW(w))return'';
 const os=outSide(w);if(!os)return'';C.joints();const I=info(w),f=faceSeg(w,os),L=f.L;if(L<0.05)return'';
 const t='aussen '+fm(L),wd=t.length*7+12,w1=fm(I.L).length*7.4+12;
 // Abstand so, dass die Zahl nicht auf dem blauen Wandmass (Mitte der Achse) liegt
 const nx=Math.abs(I.n[0]),ny=Math.abs(I.n[1]),kpx=Math.min(nx>0.05?((wd+w1)/2+6)/nx:1e9,ny>0.05?26/ny:1e9),dm=Math.max(0.45,kpx/C.pv.s-Math.abs(f.d));
 const off=mul(I.n,os*dm),A=add(f.a,off),B=add(f.b,off),pa=C.W2S(f.a),pb=C.W2S(f.b),p=C.W2S(A),q=C.W2S(B),c=C.W2S(mul(add(A,B),.5));
 return `<g data-amaussen="${esc(id)}"><g pointer-events="none"><line x1="${pa[0]}" y1="${pa[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${BLAU}" stroke-width=".8"/><line x1="${pb[0]}" y1="${pb[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${BLAU}" stroke-width=".8"/>`+
  `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${BLAU}" stroke-width="1.2" stroke-dasharray="5 3"/><circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${BLAU}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="${BLAU}"/></g>`+
  `<g data-amed="aussen" style="cursor:text"><title>Aussenmass (Rohbau aussen) antippen und eintippen</title><rect x="${c[0]-wd/2}" y="${c[1]-10}" width="${wd}" height="20" rx="5" fill="#fff" stroke="${BLAU}" stroke-width="1.5"/>`+
  `<text x="${c[0]}" y="${c[1]+4.5}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${BLAU}" font-family="${C.FONT}">${esc(t)}</text></g></g>`}
H.planDraw.push(lv=>{if(lv!==C.M.cur)return'';try{return aussenDim()}catch(e){console.warn(e);return''}});
// Pin am festen Ende, Pfeil am beweglichen Ende, Vorschau der neuen Lage
function pinSvg(){const E=ends();if(!E)return'';const mi=ED.mi,P=E[mi],F=E[1-mi],away=nrm(sub(P,F));const inp=document.getElementById('txtin');
 const v=inp&&inp.style.display!=='none'?parse(inp.value):null,cur=dist(E[0],E[1]);const fp=C.W2S(F),pp=C.W2S(P),as=nrm([away[0],-away[1]]);let o='';
 if(v!=null&&v>0.02&&Math.abs(v-cur)>1e-4){const N=add(F,mul(away,v)),np=C.W2S(N),ns=[-as[1],as[0]];
  o+=`<g pointer-events="none" data-amvor="1"><line x1="${pp[0]}" y1="${pp[1]}" x2="${np[0]}" y2="${np[1]}" stroke="${BLAU}" stroke-width="2.2" stroke-dasharray="4 3"/>`+
   `<line x1="${np[0]-ns[0]*14}" y1="${np[1]-ns[1]*14}" x2="${np[0]+ns[0]*14}" y2="${np[1]+ns[1]*14}" stroke="${BLAU}" stroke-width="2.2"/></g>`}
 // Pfeil am beweglichen Ende
 const ax=pp[0]+as[0]*10,ay=pp[1]+as[1]*10,bx=-as[1],by=as[0];
 o+=`<path pointer-events="none" data-ampfeil="${mi}" d="M${ax+as[0]*9} ${ay+as[1]*9}L${ax+bx*5} ${ay+by*5}L${ax-bx*5} ${ay-by*5}Z" fill="${BLAU}"/>`;
 // Pin (Stecknadel) am festen Ende
 const x=fp[0],y=fp[1];
 o+=`<g data-ampin="${1-mi}" style="cursor:pointer" transform="translate(${x},${y})"><title>Feste Seite – antippen (oder F) wechselt</title>`+
  `<circle r="11" fill="#fff" stroke="${BLAU}" stroke-width="1.8"/><circle cy="-3" r="3.6" fill="${BLAU}"/><path d="M0 0.5V7" stroke="${BLAU}" stroke-width="2" stroke-linecap="round"/></g>`;
 return `<g data-ampins="1">${o}</g>`}
H.planPost.push(()=>{if(!inPlan()||!C.svg)return;try{
 // Trefferlinien entlang der Masslinien: Klick nahe einem Ende bewegt dieses Ende
 const hit=(l,key)=>{const h=document.createElementNS(NS,'line');for(const a of ['x1','y1','x2','y2'])h.setAttribute(a,l.getAttribute(a));h.setAttribute('stroke','transparent');h.setAttribute('stroke-width','10');
  h.setAttribute('pointer-events','stroke');h.setAttribute('data-amhit',key);h.style.cursor='text';const t=document.createElementNS(NS,'title');t.textContent='Mass antippen: dieses Ende bewegt sich';h.appendChild(t);return h};
 for(const g of C.svg.querySelectorAll('[data-m2dim^="w:"]')){const l=g.querySelector('line');if(l&&!g.querySelector('[data-amhit]'))g.insertBefore(hit(l,'m2:'+g.dataset.m2dim),g.firstChild.nextSibling)}
 for(const k of SEGKEYS){const lab=C.svg.querySelector(`[data-ed="${k}"]`);const S=lab&&edSeg(lab);if(S&&S.line)lab.parentNode.insertBefore(hit(S.line,'ed:'+k),lab)}
 if(ED){const g=document.createElementNS(NS,'g');g.innerHTML=pinSvg();C.svg.appendChild(g.firstChild||g)}
}catch(e){console.warn(e)}});
// Auswahl gewechselt → Eingabe schliessen
H.refresh.push(()=>{if(ED&&ED.art==='wl'&&C.sel!==ED.id)close();else if(ED&&ED.sel&&C.sel!==ED.sel)close()});

C.aussenmass={get ED(){return ED},apply,faceSeg,outSide,wlSeg,wlVal,wallAtPt,wallAtEnd,pickEnd,flip,close};
