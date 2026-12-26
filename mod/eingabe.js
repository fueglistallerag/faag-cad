// mod:eingabe – Eingabe, Masse, Bedienung (Christian 20.12.2026)
//  1. «Kreis aufziehen, Radius 9.23 eingeben, bei 3 springt er auf die 3D-Ansicht»: Solange ein Werkzeug aktiv ist
//     (oder Verschieben/Drehen läuft), lösen Ziffern, Punkt, Komma, Minus nie ein Tastenkürzel aus. Wo eine Zahl Sinn
//     ergibt, öffnet sich am Cursor ein Feld (#egIn): Zeichnen (Linie, Polylinie, Bogen, Schraffur = Länge, Kreis = Radius,
//     Rechteck = Breite × Tiefe), Messen (Länge); Verschieben/Drehen über das Kontextmenü → Befehlszeile.
//     Während eines Zahlen-Puffers (Ziehen in Schnitt/Fassade, Dachfenster) schlucken auch m/c/Leertaste.
//  2. Einheit: eine Büro-Einheit für alle Längenfelder (Standard m, Alternative cm), im BAUZENTRO aus
//     window.BZ_SERVER.einheit, sonst Datei › Einstellungen. Eingabe tolerant: «923cm», «9.23m», «9,23», «923 cm».
//     C.einheit(), C.lenParse(s) (streng), C.lenEin(s,{heur}) (Schnellfelder), C.lenIn(m) (Wert fürs Feld).
//  3. mm-genau: C.fmMm(17.225) = «17.22⁵», 17.227 → «17.227» (nur Werte, die auf den mm aufgehen – frei gezogene
//     Zufallswerte bleiben auf den cm); temporäre Masse, Messen, Schnellfelder.
//  4. Messen: Wandecke überfahren zeigt Innen-/Aussenwinkel (2 Stellen); zwei Wandkanten anklicken → Winkel der Wände.
//  6. Aufklappmenüs der Leiste (Galerien) und das 2D-Menü als Liste mit Symbol und Text.
//  7. Befehlszeile: Synonyme/Mundart («mach es zimmer 4x3 meter», «zeig 3d»), ehrliche Meldung, wenn nichts erkannt
//     wurde; im BAUZENTRO-Betrieb gehen freie Sätze an C.bauzentro.befehl(text).
const C=window.CAD;const H=C.HOOKS;
const $=s=>document.querySelector(s);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 cr=(a,b)=>a[0]*b[1]-a[1]*b[0],len=a=>Math.hypot(a[0],a[1]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l]},dist=(a,b)=>len(sub(a,b));
const esc=s=>C.esc(String(s??''));
const DEG=Math.PI/180;

/* ================= 2./3. Einheit und Zahlen ================= */
const EKEY='bzcad-einheit';
function einheit(){const s=window.BZ_SERVER&&String(window.BZ_SERVER.einheit||'').toLowerCase();if(s==='m'||s==='cm')return s;
 try{if(localStorage.getItem(EKEY)==='cm')return'cm'}catch(_){}return'm'}
function setEinheit(u){try{if(u==='cm')localStorage.setItem(EKEY,'cm');else localStorage.removeItem(EKEY)}catch(_){}C.refresh&&C.refresh(false)}
// «923cm», «9.23 m», «9,23», «17'225 mm», «-0.5» → Meter; ohne Einheit = Büro-Einheit
const NUMRE=/^([-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+))(mm|cm|dm|m)?$/;
function teile(s){s=String(s??'').trim().toLowerCase().replace(/^([-+]?\d+)⁵\s*(?:cm)?$/,'$1.5cm').replace(/⁵/g,'5')/* «17.57⁵» und «33⁵» wie auf dem Plan */.replace(/[’'`´\s]/g,'').replace(/meter$/,'m').replace(/zentimeter$/,'cm').replace(/millimeter$/,'mm');
 const m=s.match(NUMRE);if(!m)return null;const v=parseFloat(m[1].replace(',','.'));if(!isFinite(v))return null;return{v,u:m[2]||null,dez:/[.,]/.test(m[1])}}
const UF={mm:.001,cm:.01,dm:.1,m:1};
function lenParse(s,u){const t=teile(s);if(!t)return null;return r6(t.v*UF[t.u||u||einheit()])}
// Schnellfelder (Masse antippen, Hilfsmasse, Rechtsklick): ohne Einheit im m-Büro wie bisher «150» = 150 cm (ganze Zahl ≥ 20)
function lenEin(s,o={}){const t=teile(s);if(!t)return null;if(t.u)return r6(t.v*UF[t.u]);const u=einheit();if(u==='cm')return r6(t.v/100);
 if(o.heur!==false&&!t.dez&&Math.abs(t.v)>=20)return r6(t.v/100);return r6(t.v)}
const r6=v=>Math.round(v*1e6)/1e6;
// Wert für ein Eingabefeld in der Büro-Einheit, mm-genau
// Nur Werte, die auf den mm genau sind (getippt, gefangen), mit mm; frei gezogene Zufallswerte wie bisher auf den cm
const aufMm=v=>Math.abs(v*1000-Math.round(v*1000))<2e-3;
function lenIn(m,u){u=u||einheit();if(!isFinite(+m))return'';if(!aufMm(+m))m=Math.round(m*100)/100;if(u==='cm'){const c=Math.round(m*1000)/10;return String(c)}
 const mm=Math.round(m*1000);return mm%10?(mm/1000).toFixed(3):(mm/1000).toFixed(2)}
// Anzeige wie Plan-Mass: 17.225 → «17.22⁵», 17.227 → «17.227», 17.23 → «17.23»
// Alles andere rundet wie die Vermassung auf den halben cm (Christian 26.12.2026: «zeigt auch eine andere Zahl an als die Vermassung»)
function fmPlan(m){if(!isFinite(+m))return'';const h=Math.round(Math.abs(m)*200+.0025)/* genau zwischen zwei halben cm: überall gleich aufrunden */,sg=m<0&&h?'-':'';return sg+(Math.floor(h/2)/100).toFixed(2)+(h%2?'⁵':'')}
const nahMm=v=>Math.abs(v*1000-Math.round(v*1000))<.05;
function fmMm(m){if(!isFinite(+m))return'';if(!nahMm(+m))return fmPlan(m);const mm=Math.round(Math.abs(m)*1000),sg=m<0&&mm?'-':'',r=mm%10;
 if(!r)return sg+(mm/1000).toFixed(2);if(r===5)return sg+((mm-5)/1000).toFixed(2)+'⁵';return sg+(mm/1000).toFixed(3)}
const fmGrad=d=>(Math.round(d*100)/100).toFixed(2)+'°';
Object.assign(C,{einheit,setEinheit,lenParse,lenEin,lenIn,fmMm,fmPlan,fmGrad});

// Einstellungen: Masseinheit (Büro)
{const orig=C.einstellungen;if(orig)C.einstellungen=function(...a){const r=orig.apply(this,a);try{einstZeile()}catch(e){console.warn(e)}return r}}
function einstZeile(){const d=$('#einstDlg');if(!d||d.querySelector('[data-egeh]'))return;const t=d.querySelector('table');if(!t)return;const bz=window.BZ_SERVER&&window.BZ_SERVER.einheit;
 t.insertAdjacentHTML('beforeend',`<tr><th>Masseinheit</th><td><select data-egeh="1" ${bz?'disabled title="kommt aus BAUZENTRO"':''}><option value="m" ${einheit()==='m'?'selected':''}>m (Meter, wie auf Plänen)</option><option value="cm" ${einheit()==='cm'?'selected':''}>cm (Zentimeter)</option></select></td></tr>`);
 d.querySelector('[data-egeh]').addEventListener('change',e=>{setEinheit(e.target.value);C.say('Masseinheit: '+(einheit()==='cm'?'cm':'m')+'. Gilt für alle Längenfelder; «923cm», «9.23m» gehen immer.')})}

/* ================= 1. Zahlen lösen nie Kürzel aus ================= */
const NUMK=/^[0-9.,\-+]$/;
let BOX=null;// {kind, d, inp}
function boxEl(){let d=$('#egIn');if(d)return d;d=document.createElement('div');d.id='egIn';
 d.innerHTML='<label><span data-egl></span> <input id="egInp" inputmode="decimal" autocomplete="off" spellcheck="false"> <span data-egu></span></label><small data-egh></small>';
 ($('#plan')||document.body).appendChild(d);
 const inp=d.querySelector('input');
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();boxOk()}else if(e.key==='Escape'){e.preventDefault();boxZu();C.renderPlan()}});
 inp.addEventListener('input',()=>boxVorschau());inp.addEventListener('blur',()=>setTimeout(()=>{if(BOX&&document.activeElement!==inp)boxZu()},0));
 d.addEventListener('pointerdown',e=>e.stopPropagation());return d}
function boxAuf(kind,ch,label,hint){const d=boxEl(),inp=d.querySelector('input');BOX={kind,d,inp};
 d.querySelector('[data-egl]').textContent=label;d.querySelector('[data-egu]').textContent=kind==='z:rechteck'||kind==='raum'?einheit()+' (B x T)':einheit();d.querySelector('[data-egh]').textContent=hint||'Enter setzt · Esc bricht ab · «923cm» oder «9.23m» geht auch';
 inp.value=ch||'';d.style.display='block';boxPos();inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);boxVorschau()}
function boxPos(){if(!BOX)return;const pl=$('#plan').getBoundingClientRect(),sr=C.svg.getBoundingClientRect(),q=C.cursor;const c=q?C.W2S(q):[sr.width/2,sr.height/2];
 BOX.d.style.left=Math.max(4,Math.min(pl.width-250,c[0]+sr.left-pl.left+22))+'px';BOX.d.style.top=Math.max(4,Math.min(pl.height-64,c[1]+sr.top-pl.top+22))+'px'}
function boxZu(){if(!BOX)return;BOX.d.style.display='none';const f=document.activeElement;const b=BOX;BOX=null;if(f===b.inp)f.blur()}
const Z=()=>C.zeichnen2d;
// Richtung vom Ausgangspunkt zum Ende der gezeigten Vorschau (Christian 26.12.2026: «wenn ich … ein Mass eingebe springt sie in die andere Richtung»)
function richt(a,c){let d=c?sub(c,a):[0,0];if(len(d)<1e-6)d=C.schirm.zuModell([1,0]);return nrm(d)}
// Breite × Tiefe wie am Bildschirm, Seite nach dem Zeiger
function eckZiel(a,c,b,h){const s=c?C.schirm.viertel(sub(c,a),true):[1,1];return add(a,C.schirm.viertel([(Math.sign(s[0])||1)*b,(Math.sign(s[1])||1)*h]))}
function zZiel(v){const z=Z(),st=z.st,p=st.pts;if(!p.length)return null;const a=p[p.length-1];
 if(st.zt==='rechteck'){const t=String(v||'').toLowerCase().split(/\s*(?:x|×|\*|\/|;)\s*|\s+/).filter(Boolean);const b=lenParse(t[0]);if(b==null||b<=0)return null;const h=t[1]!=null?lenParse(t[1]):b;if(h==null||h<=0)return null;
  return{p:eckZiel(a,st.cur,b,h),txt:fmMm(b)+' × '+fmMm(h)+' m'}}
 const L=lenParse(v);if(L==null||L<=0)return null;const c0=st.zt==='kreis'?p[0]:a;return{p:add(c0,mul(richt(c0,st.cur),L)),txt:(st.zt==='kreis'?'Radius ':'Länge ')+fmMm(L)+' m'}}
function msZiel(v){const MS=C.bedienung2&&C.bedienung2.MS;if(!MS||MS.fix)return null;const L=lenParse(v);if(L==null||L<=0)return null;return{p:add(MS.a,mul(richt(MS.a,MS.b),L)),L}}
function rfZiel(v){const R=C.referenz&&C.referenz.start,s=C.snapInfo;if(!R)return null;const L=lenParse(v);if(L==null||L<=0)return null;return{p:add(R,mul(richt(R,C.referenz.ziel||s&&s.p||C.cursor),L)),L}}
// Raum: zweite Ecke aus «17.24 x 6.71» (Nettomass innen), Seite nach der Maus. Nur eine Zahl: Breite, die Tiefe kommt vom Zeiger
function raumZiel(v){const a=C.drawPts[0];if(!a)return null;const t=String(v||'').toLowerCase().split(/\s*(?:x|×|\*|\/|;)\s*|\s+/).filter(Boolean),b=lenParse(t[0]),c=C.cursor;if(b==null||b<=0)return null;
 const h=t[1]!=null?lenParse(t[1]):c?Math.abs(C.schirm.viertel(sub(c,a),true)[1]):1;if(h==null||h<=0)return null;return{p:eckZiel(a,c,b,h),b,h}}
function boxVorschau(){if(!BOX)return;const v=BOX.inp.value;
 if(BOX.kind==='raum'){const r=raumZiel(v);if(r){C.preview={type:'room',pts:[C.drawPts[0],r.p]};C.renderPlan()}return}
 if(BOX.kind.startsWith('z:')){const r=Z()&&zZiel(v);if(r){Z().st.cur=r.p;C.renderPlan()}}
 else if(BOX.kind==='messen'){const r=msZiel(v);if(r){C.bedienung2.MS.b=r.p;C.renderPlan()}}
 else if(BOX.kind==='refl'){const r=rfZiel(v);if(r){C.referenz.ziel=r.p;C.renderPlan()}}}
// Maus bewegt, während das Feld offen ist: neue Richtung, die getippte Länge bleibt stehen
H.move.unshift(()=>{if(BOX){if(BOX.kind==='refl')C.referenz.ziel=null;queueMicrotask(boxVorschau)}return false});
function boxOk(){if(!BOX)return;const k=BOX.kind,v=BOX.inp.value.trim();
 if(k.startsWith('z:')){const r=zZiel(v);if(!r){C.say(k==='z:rechteck'?'Grösse nicht erkannt – z. B. 4 x 3, 400 x 300 cm oder 4.5.':'Zahl nicht erkannt – z. B. 9.23, 923cm oder 9,23.');BOX.inp.select();return}
  boxZu();Z().clickZ(r.p);C.say(r.txt+' gesetzt.'+(['pline','schraff'].includes(Z().st.zt)?' Weiter klicken oder nächste Länge tippen, Enter = fertig.':''));C.renderPlan();return}
 if(k==='raum'){const r=raumZiel(v);if(!r||r.b<.3||r.h<.3){C.say(r?'Der Raum ist zu schmal.':'Grösse nicht erkannt – z. B. 4 x 3.5 oder 400 x 350 cm.');BOX.inp.select();return}
  const a=C.drawPts[0];boxZu();const x=C.addRoom(C.M.cur,[a,[r.p[0],a[1]],r.p,[a[0],r.p[1]]],null,'Wohnen',C.rtype);C.drawPts=[];C.preview=null;if(x)C.commitSel(x.id);else C.commit();C.hint();
  if(x){const X=x.poly.map(q=>q[0]),Y=x.poly.map(q=>q[1]),B=Math.max(...X)-Math.min(...X),D=Math.max(...Y)-Math.min(...Y);C.say('Raum '+fmMm(B)+' × '+fmMm(D)+' m gesetzt (Nettomass innen).'+(Math.abs(B-r.b)+Math.abs(D-r.h)>.001?' Getippt war '+fmMm(r.b)+' × '+fmMm(r.h)+': an die bestehende Wand daneben angeschlossen.':''))}return}
 if(k==='refl'){const r=rfZiel(v);boxZu();if(!r){C.referenz.ziel=null;C.say('Zahl nicht erkannt – z. B. 3.5 oder 350cm.');return}C.referenz.setze(r.p);return}
 if(k==='messen'){const r=msZiel(v);boxZu();if(!r){C.say('Zahl nicht erkannt – z. B. 3.5 oder 350cm.');return}const MS=C.bedienung2.MS;MS.b=r.p;MS.fix=true;C.drawPts=[];const d=C.schirm.vonModell(sub(MS.b,MS.a));
  C.say('Gemessen: '+fmMm(r.L)+' m · Δx '+fmMm(Math.abs(d[0]))+' · Δy '+fmMm(Math.abs(d[1]))+' · '+fmGrad(((Math.atan2(d[1],d[0])/DEG)+360)%360)+'. Nur Anzeige, kein Mass gesetzt.');C.renderPlan();return}
 boxZu()}
let SAGTE=0;
function schlucken(e,txt){e.preventDefault();LETZTZ=performance.now();if(txt&&performance.now()-SAGTE>2500){SAGTE=performance.now();C.say(txt)}return true}
let LETZTZ=0;// Zeit der letzten geschluckten Ziffer: «9.23 m» – das m danach ist kein Kürzel
function zahlTaste(e,k){if(/^[mc]$/i.test(e.key)&&C.tool&&C.tool!=='sel'&&performance.now()-LETZTZ<1500){e.preventDefault();return true}
 if(!NUMK.test(e.key))return false;
 const K=C.kontext;
 if((K&&K.MODE)||(C.treppe3&&(C.treppe3.RT||C.treppe3.AL))){const c=$('#cmd');if(c){c.focus();c.value=e.key;e.preventDefault()}return true}// Verschieben/Drehen: Zahl in die Befehlszeile (Enter)
 if(C.tool==='sel'||!C.tool)return false;
 if(C.tool==='zeichnen'&&Z()){const st=Z().st;if(st.zt==='text')return schlucken(e);
  if(!st.pts.length)return schlucken(e,'Zuerst den '+(st.zt==='kreis'?'Mittelpunkt':'Anfangspunkt')+' klicken, dann die Zahl tippen.');
  const lab=st.zt==='kreis'?'Radius':st.zt==='rechteck'?'Grösse':'Länge';e.preventDefault();boxAuf('z:'+st.zt,e.key,lab);return true}
 if(C.tool==='messen'){const MS=C.bedienung2&&C.bedienung2.MS;if(MS&&!MS.fix){e.preventDefault();boxAuf('messen',e.key,'Länge');return true}return schlucken(e,'Messen: zuerst den Anfangspunkt klicken, dann eine Länge tippen.')}
 if(C.tool==='refl'&&C.viewMode==='plan'){if(!C.referenz.start)return schlucken(e,'Referenzlinie: zuerst den Anfangspunkt klicken, dann eine Länge tippen.');e.preventDefault();boxAuf('refl',e.key,'Länge');return true}
 if(C.tool==='room'&&C.viewMode==='plan'&&!(C.waende&&C.waende.RF&&C.waende.RF!=='rect')){if(C.drawPts.length!==1)return schlucken(e,'Raum: zuerst eine Ecke klicken, dann Breite x Tiefe tippen.');e.preventDefault();boxAuf('raum',e.key,'Raum innen','Breite x Tiefe, z. B. 4 x 3.5 · Enter setzt · Esc bricht ab');return true}
 // alle anderen Werkzeuge: keine Kürzel (3 = 3D …), nur schlucken
 return schlucken(e)}
function keysHook(e,k){return zahlTaste(e,k)}
let KEYS_DA=false;
H.start.push(()=>{if(!KEYS_DA){KEYS_DA=true;H.keys.push(keysHook)}});
// Zahlen-Puffer anderer Module (Ziehen in Schnitt/Fassade, Dachfenster): Einheiten-Buchstaben nicht als Kürzel
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&t.matches&&t.matches('input,select,textarea'))return;
 const B=C.bearbeiten&&C.bearbeiten.DRAG,D=C.praezis&&C.praezis.DF;if(!((B&&B.buf)||(D&&D.buf)))return;
 if(/^[a-zäöü ]$/i.test(e.key)){e.preventDefault();e.stopPropagation()}},true);
// Feld folgt dem Cursor nicht (bleibt stehen), aber nach Werkzeugwechsel zu
H.refresh.push(()=>{if(BOX&&((BOX.kind.startsWith('z:')&&C.tool!=='zeichnen')||(BOX.kind==='messen'&&C.tool!=='messen')||(BOX.kind==='refl'&&C.tool!=='refl')||(BOX.kind==='raum'&&C.tool!=='room')))boxZu()});

/* ================= 4. Winkel messen ================= */
const wallsLv=()=>(C.M.walls||[]).filter(w=>w.lv===C.M.cur);
const twOf=w=>{try{return C.tw(w)}catch(_){return .2}};
function ecke(p){if(!p)return null;let best=null;const tolS=14/C.pv.s;const W=wallsLv();
 for(let i=0;i<W.length;i++)for(const ei of ['a','b']){const P=W[i][ei];const T1=twOf(W[i]);
  for(let j=i+1;j<W.length;j++)for(const ej of ['a','b']){const Q=W[j][ej];if(dist(P,Q)>0.03)continue;const T=Math.max(T1,twOf(W[j]));const d=dist(p,P);if(d>T*0.9+tolS)continue;
   const u1=nrm(sub(W[i][ei==='a'?'b':'a'],P)),u2=nrm(sub(W[j][ej==='a'?'b':'a'],P));if(Math.abs(cr(u1,u2))<1e-3&&dot(u1,u2)<0)continue;// gerade durch
   const inn=Math.acos(Math.max(-1,Math.min(1,dot(u1,u2))))/DEG;if(!best||d<best.d)best={d,P,u1,u2,inn,aus:360-inn,ids:[W[i].id,W[j].id]}}}
 return best}
function wandAn(p){let best=null;for(const w of wallsLv()){const u=sub(w.b,w.a),L=len(u);if(L<1e-6)continue;const n=mul(u,1/L),t=dot(sub(p,w.a),n);if(t<-0.02||t>L+0.02)continue;
  const d=Math.abs(cr(n,sub(p,w.a)));const T=twOf(w);if(d<=T/2+0.03+6/C.pv.s&&(!best||d<best.d))best={w,d,u:n}}return best}
let WIN=null;// Ergebnis zwei Kanten
function winkelText(inn){return 'Innen '+fmGrad(inn)+' · Aussen '+fmGrad(360-inn)}
function bogen(P,u1,u2,r){const a1=Math.atan2(u1[1],u1[0]),a2=Math.atan2(u2[1],u2[0]);let d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
 const pts=[];for(let i=0;i<=24;i++){const t=a1+d*i/24;pts.push(C.W2S(add(P,[Math.cos(t)*r,Math.sin(t)*r])))}return pts.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}
function pillSvg(c,t,col){const w=t.length*6.4+14;return `<rect x="${c[0]}" y="${c[1]}" width="${w}" height="19" rx="6" fill="${col}"/><text x="${c[0]+7}" y="${c[1]+13.5}" font-size="11.5" font-weight="600" fill="#fff" font-family="${C.FONT}">${esc(t)}</text>`}
(H.planOben=H.planOben||[]).push(()=>{if(C.tool!=='messen'||C.viewMode!=='plan')return'';let o='';const MS=C.bedienung2&&C.bedienung2.MS;
 if(!MS||MS.fix){const E=ecke(C.cursor);if(E){const r=Math.max(0.35,30/C.pv.s),q=C.W2S(E.P);
  o+=`<g class="hint" pointer-events="none" data-egwinkel="${E.inn.toFixed(2)}"><polyline points="${bogen(E.P,E.u1,E.u2,r)}" fill="none" stroke="#7c3aed" stroke-width="1.6"/><circle cx="${q[0]}" cy="${q[1]}" r="3" fill="#7c3aed"/>${pillSvg([q[0]+14,q[1]+12],'∠ '+winkelText(E.inn),'#7c3aed')}</g>`}}
 if(WIN&&MS&&MS.fix&&dist(MS.a,WIN.a)<1e-9&&dist(MS.b,WIN.b)<1e-9){const m=C.W2S(mul(add(MS.a,MS.b),.5));o+=`<g class="hint" pointer-events="none" data-egwinkel2="${WIN.inn.toFixed(2)}">${pillSvg([m[0]-60,m[1]+4],'∠ Wände '+fmGrad(WIN.inn)+' / '+fmGrad(180-WIN.inn),'#5b21b6')}</g>`}
 return o});
H.down.unshift((e,p)=>{if(C.tool!=='messen'||C.viewMode!=='plan'||e.button!==0)return false;const MS0=C.bedienung2&&C.bedienung2.MS,live=MS0&&!MS0.fix,E=!live?ecke(p):null;
 setTimeout(()=>{const MS=C.bedienung2&&C.bedienung2.MS;
  if(E&&MS&&!MS.fix){C.say('Wandecke: '+winkelText(E.inn)+'. Weiter: zweiten Punkt klicken für eine Länge.');return}
  if(MS&&MS.fix&&live){const A=wandAn(MS.a),B=wandAn(MS.b);WIN=null;
   if(A&&B&&A.w!==B.w&&Math.abs(cr(A.u,B.u))>1e-3){let inn=Math.acos(Math.min(1,Math.abs(dot(A.u,B.u))))/DEG;WIN={a:MS.a.slice(),b:MS.b.slice(),inn};
    const t=$('#ans .txt');const add2=' Winkel zwischen den Wänden: '+fmGrad(inn)+' / '+fmGrad(180-inn)+'.';if(t)t.textContent+=add2;else C.say(add2)}
   C.renderPlan()}},0);
 return false});

/* ================= 6. Aufklappmenüs als Liste ================= */
{const st=document.createElement('style');st.textContent=
`#egIn{position:absolute;z-index:6;display:none;background:#fff;border:1.5px solid #e8590c;border-radius:9px;box-shadow:0 6px 18px rgba(0,0,0,.18);padding:5px 8px;font:12px system-ui,sans-serif}
#egIn label{display:flex;align-items:center;gap:5px;font-weight:600}#egIn input{width:92px;font:600 13px system-ui,sans-serif;padding:2px 5px;border:1px solid #cfd6de;border-radius:5px}
#egIn small{display:block;color:#6b7280;font-size:10.5px;margin-top:2px}
#lsGal{width:min(340px,calc(100vw - 20px))}
#lsGal .lsgg{display:flex;flex-direction:column;gap:2px}
#lsGal .lsgi{flex-direction:row;align-items:center;text-align:left;min-height:0;padding:3px 8px 3px 4px;gap:10px;border-color:transparent;font-size:12px}
#lsGal .lsgi:hover{border-color:#d5e3f3}
#lsGal .lsgi svg{width:44px;height:32px}
#lsGal .lsgi>span{flex:1}
#lsGal .lsgi small{margin-left:auto;white-space:nowrap}
#lsGal .lsgi .lsed{top:50%;margin-top:-9px}
#topt .zsub{display:flex;flex-direction:column;gap:1px}
#topt .zsub .tpl{display:flex;align-items:center;gap:8px;text-align:left;padding:3px 8px 3px 4px;font-size:12px;border-color:transparent;background:none}
#topt .zsub .tpl:hover{background:#f2f6fb}#topt .zsub .tpl.on{background:#e9f2fc;border-color:var(--akzent,#1f4e79)}
#topt .zsub .tpl svg{width:22px;height:18px;flex:none;stroke:#333;fill:none;stroke-width:1.5}`;document.head.appendChild(st)}
const ZIC={linie:'<path d="M3 15L19 3"/>',pline:'<path d="M2 15l6-9 5 6 7-9"/>',bogen:'<path d="M3 15Q11 -3 19 15"/>',kreis:'<circle cx="11" cy="9" r="7"/>',
 rechteck:'<rect x="3" y="3" width="16" height="12"/>',schraff:'<rect x="3" y="3" width="16" height="12"/><path d="M3 9l6-6M3 15l12-12M9 15l10-10M15 15l4-4"/>',text:'<path d="M2 16l5-5h4"/><path d="M12 7h8M16 7v9"/>'};
const ZTX={text:'Text mit Hinweislinie'};
function zDeko(root){for(const b of root.querySelectorAll('.zsub .tpl[data-zt]:not([data-egic])')){const k=b.dataset.zt;b.dataset.egic='1';if(ZTX[k])b.textContent=ZTX[k];b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 22 18" aria-hidden="true">${ZIC[k]||''}</svg>`)}}
{const t=$('#topt');if(t)new MutationObserver(()=>zDeko(t)).observe(t,{childList:true,subtree:true})}

/* ================= 7. Befehlszeile ================= */
// freie Formulierungen → feste Befehle
const NUMU='(\\d+(?:[.,]\\d+)?)\\s*(mm|cm|m|meter)?';
function zahl(v,u){const m=lenParse(v+(u?(u==='meter'?'m':u):''),'m');return m==null?null:+m.toFixed(3)}
function umformen(q){let s=' '+q.toLowerCase().trim().replace(/[.!?]+$/,'')+' ';
 s=s.replace(/\b(bitte|mal|doch|grad|gschwind|schnell|jetzt|emal|e mal)\b/g,' ').replace(/\b(chasch|kannst|könntest|chönntsch|chönntisch|würdest)\s+(du\s+)?(mir\s+)?/g,' ')
  .replace(/\b(mach(e|ed|sch|st)?|mache mir|leg(e)?|zeichne?|zeichnisch|tue?|füeg|füge?|setz(e)?|erstell(e)?)\s+(mer|mir|mich|üs|uns)?\s*/g,'mach ')
  .replace(/\b(e|es|ä|äs|en|ein|eine|einen|eis|ei)\s+(?=(zimmer|raum|wand|fenster|tür|türe|kreis|linie|rechteck|treppe|kamin)\b)/g,'')
  .replace(/\bvo\b/g,'von').replace(/\buf\b/g,'auf').replace(/\bmeter\b/g,'m').replace(/\bzentimeter\b/g,'cm')
  .replace(/\s+/g,' ').trim();
 let m;
 // Ansicht
 if(/^(zeig(e)?|wechsle?|gang|geh|gehe|uf|auf|in|i|is|ins|zur?|zum)?\s*(mir\s+)?(die\s+|das\s+|de\s+|in\s+|is\s+|d\s+)?(3d|3-d|drei ?d)(\s*ansicht|\s*modell)?(\s+(zeigen|wechseln|aaluege|anschauen))?$/.test(s))return{cmd:'3d'};
 if(/^(zeig(e)?|zurück|zrugg|gang|geh)?\s*(zum|in|is|ins|zu)?\s*(den\s+|de\s+)?(grundriss|plan|2d)(\s+(zeigen|wechseln))?$/.test(s))return{cmd:'grundriss'};
 if(m=s.match(/^(?:zeig(?:e)?|gang|geh|wechsle?)?\s*(?:mir\s+)?(?:zum|ins|is|in|das|de|den|zu)?\s*(?:grundriss\s+)?(erdgeschoss|obergeschoss|eg|og|dachgeschoss|attika|untergeschoss|ug)(?:\s+grundriss)?$/))return{cmd:{erdgeschoss:'eg',obergeschoss:'og'}[m[1]]||m[1]};
 // Raum/Zimmer mit Grösse
 if(m=s.match(new RegExp('^(?:mach\\s+)?(raum|zimmer|büro|bad|küche|reduit|wc)\\s+'+NUMU+'\\s*(?:x|×|mal|auf|\\*|\\/)\\s*'+NUMU+'\\s*(.*)$'))){const a=zahl(m[2],m[3]),b=zahl(m[4],m[5]);if(a&&b)return{cmd:m[1]+' '+a+' x '+b+(m[6]?' '+m[6].trim():'')}}
 // Wand mit Koordinaten
 if(m=s.match(/^(?:mach\s+)?wand\s+(?:von\s+)?(-?\d+(?:[.,]\d+)?\s*\/\s*-?\d+(?:[.,]\d+)?)\s+(?:bis|nach|zu)\s+(-?\d+(?:[.,]\d+)?\s*\/\s*-?\d+(?:[.,]\d+)?)$/))return{cmd:'wand von '+m[1].replace(/\s/g,'')+' bis '+m[2].replace(/\s/g,'')};
 // Werkzeuge mit Zahl: Werkzeug wählen und sagen, wie es weitergeht
 const W2=(t,zt,was)=>{const v=s.match(new RegExp(NUMU+'(?:\\s*(?:x|×|mal|auf)\\s*'+NUMU+')?'));return{tool:t,zt,val:v?(zahl(v[1],v[2])+(v[3]?' x '+zahl(v[3],v[4]):'')):null,was}};
 if(/^(mach\s+)?kreis\b/.test(s))return W2('zeichnen','kreis','Kreis: Mittelpunkt klicken');
 if(/^(mach\s+)?rechteck\b/.test(s))return W2('zeichnen','rechteck','Rechteck: erste Ecke klicken');
 if(/^(mach\s+)?(linie|strich)\b/.test(s))return W2('zeichnen','linie','Linie: Anfangspunkt klicken');
 if(/^(mach\s+)?wand\b/.test(s))return W2('wall',null,'Wand: Anfangspunkt klicken');
 if(/^(mach\s+)?(fenster)\b/.test(s)&&!/\d/.test(s))return{tool:'fenster',was:'Fenster: in eine Wand klicken'};
 if(/^(mach\s+)?(tür|türe|tor)\b/.test(s)&&!/\d/.test(s))return{tool:'tuer',was:'Tür: in eine Wand klicken'};
 if(/^(mach\s+)?treppe\b/.test(s)&&!/\d/.test(s))return{tool:'treppe',was:'Treppe: Antritt klicken'};
 if(/^(mess(e|en)?|abmessen|wie (lang|weit|breit) ist)\b/.test(s))return{tool:'messen',was:'Messen: zwei Punkte klicken, über einer Wandecke steht der Winkel'};
 if(s!==q.toLowerCase().trim())return{cmd:s};
 return null}
const BEISPIELE='«Raum 4 x 3.5 Büro», «Wand von 0/0 bis 6/0», «Fenster 120/140 in die Südwand von Zimmer 1», «Kreis Radius 2», «3D», «OG», «Messen»';
const UNBEKANNT=/^Diesen Befehl kenne ich noch nicht|^Keine Treffer für/;
function ansTxt(){const a=$('#ans .txt');return a?a.textContent:''}
async function weiter(q,ich){for(const f of (H.run||[]))if(f!==ich&&await f(q))return true;let r=null;try{r=C.local(q)}catch(e){console.error(e)}if(r){C.say(r);return true}return false}
async function runHook(q){const ich=runHook;
 // zuerst so, wie es dasteht (feste Befehle, KI-Vorschau, Claude im Artifact)
 let ok=await weiter(q,ich);if(ok&&!UNBEKANNT.test(ansTxt()))return true;
 const u=umformen(q);
 if(u&&u.tool){if(C.viewMode!=='plan')(C.setView||window.__cad.setView)('plan');C.setTool(u.tool);if(u.zt&&Z()){Z().st.zt=u.zt;Z().st.pts=[];C.toolOpt();Z().zHint()}
  C.say(u.was+(u.val?', dann '+u.val+' tippen und Enter':'')+'.');return true}
 if(u&&u.cmd&&u.cmd!==q.toLowerCase().trim()){ok=await weiter(u.cmd,ich);if(ok&&!UNBEKANNT.test(ansTxt()))return true}
 const BZ=C.bauzentro;
 if(BZ&&typeof BZ.befehl==='function'){C.say('Frage BAUZENTRO …');try{const r=await BZ.befehl(q);C.say(r&&(r.text||r.antwort)||String(r||'BAUZENTRO hat nichts zurückgemeldet.'))}catch(e){C.say('BAUZENTRO ist gerade nicht erreichbar ('+(e&&e.message||e)+'). Feste Befehle gehen trotzdem: '+BEISPIELE+'.')}return true}
 C.say('Das verstehe ich ohne BAUZENTRO noch nicht – nichts geändert. Beispiele: '+BEISPIELE+'. «Befehle» zeigt alle.');return true}
H.run=H.run||[];H.run.unshift(runHook);

/* ================= Hilfe ================= */
C.eingabe={get BOX(){return BOX},umformen,ecke,boxZu};
