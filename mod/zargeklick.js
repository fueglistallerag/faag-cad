// mod:zargeklick – Zargen, Durchklicken, Terrassen (Christian 20.12.2026)
// 1. Zargen: bis und mit 1:50 zeichnet mod/detail50.js immer die Normzarge (Umfassungszarge UD Standard, Falz auf der
//    Aufschlagseite), ohne Auswahl. Erst im 1:20 wird die Zarge ausgearbeitet (Blechprofil mit Spiegel, Rückbug, Falz,
//    Dichtung, Hinterfüllung) und der Typ ist wählbar (rechts «Zarge» oder Rechtsklick › Zarge): Normstandard UD / UD47 / SD,
//    weitere nach Auswahl. Masse nach Herstellertabelle (Fall B, beidseitiger Maueranschlag): Rohmass Breite = Licht + B,
//    Rohmass Höhe = Licht + A, Bodeneinstand 40 mm, Zargentiefe ZT = Wandstärke + 30 mm. Typwechsel hält das Licht, das
//    Rohmass (Öffnung in der Wand) wächst mit.
// 2. Durchklicken: liegen Elemente übereinander (Stütze in der Wand, Stütze unter der Terrasse, Symbol auf dem Raum), tritt
//    eine Fläche (Raum, Terrasse, Dach, Freiform) hinter die kleinen Elemente darin zurück; nochmals an dieselbe Stelle klicken oder Tab schaltet zum nächsten (Kern: hitId fragt
//    HOOKS.hitPick).
// 3. Terrassenname: Klick auf den Namen (Terrasse gewählt) oder Doppelklick macht ihn eintippbar, gespeichert an der Terrasse
//    (C.M.terrasse, Feld zk). Ohne Eintrag ordnet die Geometrie ein: überdeckt und dreiseitig umschlossen = Loggia,
//    auskragend = Balkon, sonst Terrasse.
// 4. Notüberlauf «NÜ»: Griff am Nocken, ziehen verschiebt ihn dem Terrassenrand entlang.
// 5. Terrasse ziehen: gewählte Terrasse/Flachdach zeigt an jeder Kante einen Griff. Ziehen nach aussen vergrössert die Fläche
//    (Fang an Wänden und an der Aussenkante des Geschosses darunter), die Zahl am Griff (Breite/Tiefe) ist eintippbar.
const C=window.CAD,H=C.HOOKS;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],
 len=a=>Math.hypot(a[0],a[1]),cr=(a,b)=>a[0]*b[1]-a[1]*b[0];
const f1=v=>(+v).toFixed(1),esc=s=>C.esc(String(s??'')),BLUE='#0a84ff';
const r4=v=>Math.round(v*1e5)/1e5/* mod:genau Geometrie auf 0.01 mm */;
const cm=v=>String(Math.round(v*100));

/* ================= 1. Zargen ================= */
// Herstellertabelle (Keller-Zargen, Werte «ideal», mm): A = Höhe, B = Breite (Fall B: beidseitiger Maueranschlag); ft = Falztiefe
const ZT=[
 {id:'UD',n:'UD Normzarge (Standard)',k:'UD',a:40,b:80,ft:40,std:1},
 {id:'UD47',n:'UD47 (T3450)',k:'UD47',a:40,b:90,ft:47,std:1},
 {id:'SD',n:'SD Normzarge, Falztiefe bis 67 mm',k:'SD',a:40,b:90,ft:67,std:1},
 {id:'D-UD',n:'D-UD Doppelfalz (T5000)',k:'D-UD',a:60,b:120,ft:40,df:1},
 {id:'W-UD',n:'W-UD (T3001)',k:'W-UD',a:70,b:130,ft:40},
 {id:'W-D-UD',n:'W-D-UD Doppelfalz (T5001)',k:'W-D-UD',a:80,b:170,ft:40,df:1},
 {id:'V-UD',n:'V-UD (T3002)',k:'V-UD',a:55,b:110,ft:40},
 {id:'V-D-UD',n:'V-D-UD Doppelfalz (T5002)',k:'V-D-UD',a:65,b:130,ft:40,df:1},
 {id:'W-V-UD',n:'W-V-UD (T3003)',k:'W-V-UD',a:85,b:160,ft:40},
 {id:'ST-UD',n:'ST-UD (T3017)',k:'ST-UD',a:45,b:90,ft:40},
 {id:'E-UD',n:'E-UD (T3080)',k:'E-UD',a:35,b:80,ft:40},
 {id:'Z-UD',n:'Z-UD (T3030)',k:'Z-UD',a:60,b:120,ft:40},
 {id:'D-SD',n:'D-SD Doppelfalz (T6000)',k:'D-SD',a:60,b:120,ft:67,df:1},
 {id:'A-SD',n:'A-SD (T4090)',k:'A-SD',a:80,b:160,ft:67}];
const zt=o=>ZT.find(z=>z.id===o.zt)||ZT[0];
const fein=()=>C.scale<=20;
const isDoor=o=>o&&o.kind==='tuer'&&!o.art&&!o.ea;
// Kennwerte einer Tür (m)
function zMass(o){const z=zt(o),w=C.M.walls.find(v=>v.id===o.wall),I=w&&(C.infC.get(w.id)||C.info(w));const T=I?Math.abs(I.d[I.d.length-1]-I.d[0]):.15;
 return{z,rb:o.w,rh:o.h,lb:o.w-z.b/1000,lh:o.h-z.a/1000,wst:T,ztief:T+.03,be:.04}}

function door20(x,w,I,isS){const n=I.ly.length,lo=x.t-x.w/2,hi=x.t+x.w/2,Q=(t,d)=>C.pt(I,t,d),lw=C.lw,pc=C.phCol(x),col=isS?BLUE:(pc&&pc!==C.phCol(w))?pc:'#111';
 const g=x.swing==='in'?1:-1,f=g>0?I.d[0]:I.d[n],fo=g>0?I.d[n]:I.d[0],s=Math.sign(f-fo)||1,T=Math.abs(f-fo);// d = f − s·v: v = Tiefe in die Wand ab Aufschlagseite
 const z=zt(x),a=Math.min(z.b/2000,x.w/4),fb=.015,ft=Math.min(z.ft/1000,T*.6),sp=.06,rb=.014;
 const P=(t0,k,u,v)=>Q(t0+k*u,f-s*v),PS=pts=>pts.map(q=>C.W2S(q).map(f1).join(',')).join(' ');
 let o=`<polygon data-id="${x.id}" points="${PS([Q(lo,I.d[0]),Q(hi,I.d[0]),Q(hi,I.d[n]),Q(lo,I.d[n])])}" fill="${isS?'#dbeafe':'#fff'}" fill-opacity="${isS?.6:.01}" stroke="none"/>`;
 for(const [t0,k] of [[lo,1],[hi,-1]]){
  // Hinterfüllung (Mörtel) zwischen Zarge und Leibung
  o+=`<polygon points="${PS([[0,0],[a-fb,0],[a-fb,ft],[a,ft],[a,T],[0,T]].map(q=>P(t0,k,q[0],q[1])))}" fill="#e9e6df" stroke="none" pointer-events="none"/>`;
  // Leibung (Rohbau)
  o+=`<polyline points="${PS([P(t0,k,0,-.0),P(t0,k,0,T)])}" fill="none" stroke="${col}" stroke-width="${lw(.25)}" pointer-events="none"/>`;
  // Blechprofil: Rückbug, Spiegel Öffnungsseite, Falz, Leibung, Spiegel Schliessseite, Rückbug
  const pr=[[a-fb-sp,rb],[a-fb-sp,-.0015],[a-fb,-.0015],[a-fb,ft],[a,ft],[a,T+.0015],[a-sp,T+.0015],[a-sp,T-rb]];
  if(z.df)pr.splice(4,1,[a-fb/2,ft],[a-fb/2,ft+.012],[a,ft+.012]);// Doppelfalz: zweite Stufe
  o+=`<polyline data-zk="profil" points="${PS(pr.map(q=>P(t0,k,q[0],q[1])))}" fill="none" stroke="${col}" stroke-width="${lw(.35)}" stroke-linejoin="miter" pointer-events="none"/>`;
  // Dichtung im Falz
  o+=`<polygon data-zk="dichtung" points="${PS([[a-fb+.003,ft-.007],[a-.002,ft-.007],[a-.002,ft],[a-fb+.003,ft]].map(q=>P(t0,k,q[0],q[1])))}" fill="#555" stroke="none" pointer-events="none"/>`}
 // Türblatt im Falz, 90° offen, Aufschlag
 const hs=x.hinge==='l'?lo:hi,os=x.hinge==='l'?hi:lo,k=x.hinge==='l'?1:-1,wl=Math.max(.2,x.w-2*a+2*fb-.004),ht=hs+k*(a-fb+.002),d0=f+s*.002;
 o+=`<polygon data-zk="blatt" points="${PS([[ht,d0],[ht+k*ft,d0],[ht+k*ft,d0+s*wl],[ht,d0+s*wl]].map(q=>Q(q[0],q[1])))}" fill="#fff" stroke="${col}" stroke-width="${lw(.35)}" pointer-events="none"/>`;
 o+=C.griffSym(Q(ht,d0),mul(I.n,s),mul(I.u,k),wl,ft,col);
 {const h0=Q(ht,d0),leaf=Q(ht,d0+s*wl),o0=Q(os-k*(a-fb),d0),A=C.W2S(leaf),B=C.W2S(o0),r=wl*C.pv.s,sw=cr(sub(leaf,h0),sub(o0,h0))>0?0:1;
  o+=`<path d="M${f1(A[0])} ${f1(A[1])}A${f1(r)} ${f1(r)} 0 0 ${sw} ${f1(B[0])} ${f1(B[1])}" fill="none" stroke="${col}" stroke-width="${lw(.13)}" pointer-events="none"/>`}
 // Bruch Rohmass Breite/Höhe, darunter Zarge und Licht
 const fs=C.T(2.0);if(fs>=5){const tp=C.W2S(Q(x.t,f+s*C.pm(5.4)));const ang=C.txtW(I.u);const m=zMass(x);
  o+=`<g pointer-events="none" data-zk="bruch" font-family="${C.FONT}" font-size="${f1(fs)}" fill="${isS?BLUE:'#111'}" text-anchor="middle" transform="translate(${f1(tp[0])},${f1(tp[1])}) rotate(${f1(ang)})">${x.nr?`<text y="${f1(-fs*1.3)}" fill="#9a5b13" data-tx="o:${x.id}:nr">${esc(x.nr)}</text>`:''}<text y="${f1(-fs*.15)}" data-tx="o:${x.id}:w">${C.tuerLD(x)}${C.fmD(C.tuerMass(x,'w'))}</text><line x1="${f1(-fs*1.1)}" x2="${f1(fs*1.1)}" y1="${f1(fs*.2)}" y2="${f1(fs*.2)}" stroke="currentColor" stroke-width="${lw(.13)}"/><text y="${f1(fs*1.15)}" data-tx="o:${x.id}:h">${C.fmD(C.tuerMass(x,'h'))}</text>${C.leibO&&C.leibO(x)?C.tuerZeile(x,fs)/* mod:leibung */:`<text y="${f1(fs*2.3)}" font-size="${f1(fs*.72)}" fill="#555" data-zk="zlbl">Zarge ${esc(z.k)} · roh ${cm(m.rb)}/${cm(m.rh)}</text>`}</g>`}
 return `<g data-id="${x.id}" data-zarge="${esc(z.id)}">${o}</g>`}
// zuerst: im 1:20 jede Tür (auch mit Typ «Stahlzarge»)
H.openSym.unshift((x,w,isS)=>{if(!fein()||!isDoor(x)||(C.M.d50&&C.M.d50.aus===true))return null;const I=C.infC.get(w.id);if(!I)return null;try{return door20(x,w,I,isS)}catch(e){console.warn(e);return null}});

// Typ wechseln: Licht bleibt, Rohmass wächst mit
function setZt(o,id){const z0=zt(o),z1=ZT.find(z=>z.id===id)||ZT[0];if(z0.id===z1.id&&o.zt)return;
 o.w=r4(o.w+(z1.b-z0.b)/1000);o.h=r4(o.h+(z1.a-z0.a)/1000);if(z1.id==='UD')delete o.zt;else o.zt=z1.id;
 const w=C.M.walls.find(v=>v.id===o.wall);if(w&&C.fitOpening){const r=C.fitOpening(w,o.t,o.w,o);if(r&&r.t!==undefined&&!r.err)o.t=r.t}
 C.commit();const m=zMass(o);C.say(`Zarge ${z1.k}: Licht ${cm(m.lb)}/${cm(m.lh)}, Rohmass ${cm(m.rb)}/${cm(m.rh)} (B ${z1.b} mm, A ${z1.a} mm).`)}
const zOpts=o=>{const cur=zt(o).id,op=L=>L.map(z=>`<option value="${z.id}"${z.id===cur?' selected':''}>${esc(z.n)} · B ${z.b} / A ${z.a}</option>`).join('');
 return`<optgroup label="Normstandard">${op(ZT.filter(z=>z.std))}</optgroup><optgroup label="Weitere">${op(ZT.filter(z=>!z.std))}</optgroup>`};
// mod:spalte: Zusatz unter den Kernfeldern (Durchgang, Anschlag, Status, Abstand); vorher ersetzte er sie
H.propsAdd.push((el,id)=>{if(!id||C.kindOf(id)!=='open'||!isDoor(el)||C.leibO&&C.leibO(el)/* mod:leibung Aussentür hat einen Blockrahmen */)return'';const m=zMass(el);
 if(!fein())return`<p class="sub" data-zk="zinfo"><b>Zarge</b>: Normzarge UD (Umfassungszarge, automatisch) · Licht ${cm(m.lb)}/${cm(m.lh)} · Rohmass ${cm(m.rb)}/${cm(m.rh)}. Typ wählbar im <a href="#" data-zka="m20">Massstab 1:20</a>.</p>`;
 return`<h4>Zarge</h4>`+C.row('Typ',`<select data-zk="zt">${zOpts(el)}</select>`)+
  `<p class="sub" data-zk="zinfo">Rohmass ${cm(m.rb)}/${cm(m.rh)} = Licht ${cm(m.lb)}/${cm(m.lh)} + B ${m.z.b} / A ${m.z.a} mm · Bodeneinstand 40 mm · Zargentiefe ${Math.round(m.ztief*1000)} mm (Wand ${Math.round(m.wst*1000)} + 30) · Falz auf der Aufschlagseite.</p>`});
document.addEventListener('change',e=>{const s=e.target.closest&&e.target.closest('select[data-zk="zt"]');if(!s)return;const o=C.sel&&C.findAny(C.sel);if(isDoor(o))setZt(o,s.value)});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-zka="m20"]');if(!a)return;e.preventDefault();zuMst20(C.sel)});
function zuMst20(id){const o=id&&C.findAny(id);C.setScale(20);if(isDoor(o)){const w=C.M.walls.find(v=>v.id===o.wall),I=w&&C.infC.get(w.id);if(I){const q=C.pt(I,o.t,(I.d[0]+I.d[I.d.length-1])/2);C.pv.cx=q[0];C.pv.cy=q[1];C.pv.s=Math.max(C.pv.s,600)}}C.renderPlan();C.refresh&&C.refresh(false)}
(H.ctx=H.ctx||[]).push((el,id)=>{if(!id||C.kindOf(id)!=='open'||!isDoor(el))return null;
 if(!fein())return[{t:'Zarge ausarbeiten (1:20)',f:()=>{C.select(id);zuMst20(id)}}];
 return[{t:'Zarge',key:'›',sub:()=>ZT.map(z=>({t:(z.id===zt(el).id?'✓ ':'')+z.n,f:()=>{const o=C.findAny(id);if(o)setZt(o,z.id)}}))}]});
C.TOOLDEFS&&C.TOOLDEFS.push({name:'zarge_typ',description:'Setzt den Zargentyp einer Tür (UD, UD47, SD, D-UD …). Licht bleibt, Rohmass wächst mit.',inputSchema:{type:'object',properties:{tuer:{type:'string'},typ:{type:'string',enum:ZT.map(z=>z.id)}},required:['tuer','typ']},
 execute(a){const o=C.findAny(a.tuer);if(!isDoor(o))return'Keine Tür '+a.tuer;setZt(o,a.typ);return C.ok?C.ok('Zarge '+a.typ):'Zarge '+a.typ}});
C.zarge={typen:ZT,mass:zMass,set:setZt};

/* ================= 2. Durchklicken ================= */
H.hitPick=H.hitPick||[];
const NAMES={wall:'Wand',room:'Raum',open:'Öffnung',stair:'Treppe',kamin:'Kamin',dim:'Masskette',text:'Text'};
function nameOf(id){const k=C.kindOf(id),el=C.findAny(id);if(!el)return id;
 if(k==='stair'){const L=C.M.levels,i=L.findIndex(l=>l.id===el.lv),n=j=>L[j]?L[j].name||L[j].id:'';return'Treppe '+n(i)+(L[i+1]?' – '+n(i+1):'')}
 if(k==='room')return'Raum '+(el.name||'');if(k==='open')return el.kind==='tuer'?'Tür':'Fenster';
 if(C.btLabel&&/^(BS|BU|BA)/.test(id)){const t=C.btLabel(el);if(t)return t.replace(/<[^>]*>/g,'')}
 if(id.startsWith('GT')){const t=(C.huelle.terr(el.lv)||[])[0];return t?(zkName(t)||'Terrasse'):'Terrasse'}
 const x=(C.XK||[]).find(q=>q.k===k);return NAMES[k]||(x?x.name.replace(/n$/,''):k)}
// Kandidaten an einem Bildschirmpunkt: kleine zuerst (liegt ein Element ganz in einem anderen, kommt es davor)
function stack(cx,cy){if(!C.svg)return[];const els=document.elementsFromPoint(cx,cy),ids=[],box=new Map();
 for(const e of els){if(!C.svg.contains(e))continue;const g=e.closest('[data-id]');if(!g)continue;const id=g.dataset.id;if(!id||ids.includes(id))continue;if(!C.findAny(id))continue;ids.push(id);box.set(id,g.getBoundingClientRect())}
 // nur Flächen (Raum, Terrasse, Dach, Freiform, 2D-Fläche, Aussparung) treten zurück – Masse, Achsen, Wände bleiben in ihrer Reihenfolge
 const flaeche=id=>{const k=C.kindOf(id);return k==='room'||k==='terrasse'||id==='DACH'||/^(FF|ZE|BA)/.test(id)};
 const inside=(a,b)=>{if(!flaeche(b)||flaeche(a))return false;const A=box.get(a),B=box.get(b);return A.left>=B.left-1&&A.right<=B.right+1&&A.top>=B.top-1&&A.bottom<=B.bottom+1&&A.width*2<=B.width&&A.height*2<=B.height};
 const out=[];for(const id of ids){let i=out.findIndex(r=>inside(id,r));if(i<0)out.push(id);else out.splice(i,0,id)}return out}
const GRIP='[data-door],[data-grip],[data-ed],[data-sec],[data-hgm],[data-zkk],[data-zknue],.grip,[data-b2ed],[data-bdf],[data-zg],[data-kxbg]';// Griffe gehen vor
let LAST={x:-99,y:-99,ids:[],tUp:0},PEND=null;const MEMO=new WeakMap();
const planSel=()=>C.viewMode==='plan'&&!C.blatt&&C.tool==='sel'&&!(C.schieben6&&C.schieben6.MV);/* beim Verschieben/Kopieren setzt der Klick den Punkt */
H.hitPick.push(e=>{if(!e||e.clientX==null||!planSel())return undefined;if(MEMO.has(e))return MEMO.get(e);
 const top=document.elementFromPoint(e.clientX,e.clientY);if(!top||!C.svg.contains(top)||!top.closest('[data-id]')||top.closest(GRIP))return undefined;
 const L=stack(e.clientX,e.clientY);let r;
 if(L.length<2)r=undefined;
 else if(e.type==='pointerdown'||e.type==='mousedown'){
  const same=LAST.arm&&Math.hypot(e.clientX-LAST.x,e.clientY-LAST.y)<6&&L.join()===LAST.ids.join();/* ein Rechtsklick zählt nicht als erster Klick fürs Durchklicken (Waschtisch per Rechtsklick gewählt, dann Linksklick: bleibt der Waschtisch) */
  if(same&&C.sel&&L.includes(C.sel)&&e.button===0&&!e.shiftKey){r=C.sel;PEND={x:e.clientX,y:e.clientY,L,ver:C.VER,sel:C.sel}}else{r=L[0];PEND=null}
  LAST={x:e.clientX,y:e.clientY,ids:L,tUp:LAST.tUp,arm:e.button===0}}
 else r=C.sel&&L.includes(C.sel)?C.sel:L[0];
 MEMO.set(e,r);return r});
function cycle(L,back){const i=L.indexOf(C.sel),nx=L[(i+(back?L.length-1:1)+L.length)%L.length];C.select(nx);C.say(`Durchklicken ${L.indexOf(nx)+1}/${L.length}: ${nameOf(nx)} · nochmals klicken oder Tab = nächstes.`)}
// erst nach kurzer Pause weiterschalten: ein Doppelklick (Text ändern) schaltet nicht
let TMR=0;window.addEventListener('pointerdown',()=>{clearTimeout(TMR)},true);
window.addEventListener('pointerup',e=>{const now=Date.now(),gap=now-LAST.tUp;LAST.tUp=now;const P=PEND;PEND=null;
 if(!P||e.button!==0||!planSel())return;if(Math.hypot(e.clientX-P.x,e.clientY-P.y)>4||gap<380)return;
 TMR=setTimeout(()=>{if(!C.sel||C.sel!==P.sel||C.VER!==P.ver||!P.L.includes(C.sel)||!planSel())return;cycle(P.L)},260)},true);// nur wenn der Klick nichts geändert hat
// vor mod/masse2.js (Tab = Bezug der Hilfsmasse): nur wenn am letzten Klickpunkt mehrere Elemente liegen
H.keys.unshift((e,k)=>{if(e.key!=='Tab'||!planSel()||C.drawPts&&C.drawPts.length)return false;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return false;
 if(!C.sel||LAST.ids.length<2||!LAST.ids.includes(C.sel))return false;e.preventDefault();cycle(LAST.ids,e.shiftKey);return true});
// halt(): der Klick hat schon etwas gewählt (Modul der Küche, mod/reihe.js), nicht aufs nächste Element weiterschalten
C.durchklicken={stack,halt:()=>clearTimeout(TMR)};

/* ================= 3.–5. Terrassen ================= */
const A_=()=>C.huelle&&C.huelle.ana();
const dbox=t=>{const R=t.deckR||[];if(!R.length)return t.bx;return[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))]};
const elOf=t=>(C.M.terrasse||[]).find(e=>e.lv===t.hi.id);
const inT=(A,t,p,deck)=>{const k=A.at(p);return k>=0&&!!(deck?t.deck[k]:t.set[k])};
const deckPt=(A,t)=>{for(const k of t.cells)if(t.deck[k])return[r4(A.cx(k%A.nx)),r4(A.cy((k/A.nx)|0))];return[(t.bx[0]+t.bx[2])/2,(t.bx[1]+t.bx[3])/2]};
function entry(t,make){const A=A_(),el=elOf(t);if(!A||!el)return null;const L=Array.isArray(el.zk)?el.zk:[];let e=L.find(q=>q&&q.p&&inT(A,t,q.p));
 if(!e&&make){if(!Array.isArray(el.zk))el.zk=[];e={p:t.lblC?[r4(t.lblC[0]),r4(t.lblC[1])]:deckPt(A,t)};if(!inT(A,t,e.p))e.p=deckPt(A,t);el.zk.push(e);el.fix=1}return e}
// Einordnung aus der Geometrie
function klass(t){const A=A_(),M=C.M;if(!A)return null;const li=t.li,deck=t.cells.filter(k=>t.deck[k]);if(!deck.length)return null;
 const up=A.IN[li+2],cov=up?deck.filter(k=>up[k]).length/deck.length:0;
 // Seiten: Randlinien der Deckfläche, aussen Haus (Geschoss darüber) = zu
 const sides={};for(const e of t.deckB||[]){const L=len(sub(e.b,e.a));if(L<.05)continue;const m=mul(add(e.a,e.b),.5),q=add(m,mul(e.n,.06)),k=A.at(q),key=e.n.join(','),zu=k>=0&&A.IN[li+1][k]?1:0;sides[key]=sides[key]||[0,0];sides[key][0]+=L;sides[key][1]+=zu*L}
 const zu=Object.values(sides).filter(s=>s[1]>=s[0]*.5).length;
 if(cov>=.6&&zu>=3)return'Loggia';
 const lo=M.levels[li],below=li>0?A.IN[li-1]:null;
 if(below&&lo.z>.5&&M.levels[li-1].z>-.5){const fr=deck.filter(k=>!below[k]).length/deck.length;if(fr>=.6)return'Balkon'}
 return null}
function zkName(t){const e=entry(t,false);if(e&&e.nm)return e.nm;return t.s&&t.s.belag==='platten'?klass(t):null}
C.zkName=zkName;C.zkKlass=klass;
C.TXX=C.TXX||{};
const terrBy=(id,ci)=>{const el=C.findAny(id);if(!el)return null;return(C.huelle.terr(el.lv)||[]).find(t=>String(t.ci)===String(ci))||null};
C.TXX.tn={get:(id,f)=>{const t=terrBy(id,f);if(!t)return null;return zkName(t)||(t.s.belag==='platten'?'Terrasse':t.s.belag==='kies'?'Flachdach Kies':'Flachdach begrünt')},
 set:(id,f,v)=>{const t=terrBy(id,f);if(!t)return;const e=entry(t,true);if(!e)return;const auto=t.s.belag==='platten'?(klass(t)||'Terrasse'):'';if(v&&v!==auto)e.nm=v;else delete e.nm;C.commit();C.say(v?`Name «${v}» gespeichert.`:'Name automatisch: '+(auto||'Flachdach')+'.')}};
// Notüberlauf: Lage auf dem Rand
function onRand(t,p){let best=null,bd=1e9;for(const e of t.outer||[]){const u=sub(e.b,e.a),L=len(u);if(L<.45)continue;const v=mul(u,1/L),s=Math.max(.2,Math.min(L-.2,dot(sub(p,e.a),v))),q=add(e.a,mul(v,s)),d=len(sub(q,p));if(d<bd){bd=d;best={p:q,n:e.n,v}}}return best}
C.zkNue=t=>{const e=entry(t,false);return e&&e.nue?onRand(t,e.nue):null};
// Erweiterungen (gezogene Kanten) für das Geschoss darunter
// Loggia/Balkon (Raum als Aussenraum angeschrieben) hat eigene Kanten (mod/balkon): eine gezogene Terrassenfläche darüber oder daneben gilt nicht
// (Christian 24.12.2026, 911: graue Flächen ohne Plattenraster in Loggia und Wohnraum, Löcher in der Balkonbrüstung, Platte unter dem Balkon –
// beim Ziehen des angewählten Balkons hatte die Terrasse Flächen angehängt)
const AUSR=/loggia|balkon|terrasse|sitzplatz|laube|veranda/i;
const bbR=P=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}return[x0,y0,x1,y1]};
const ovR=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
const loggienAuf=ids=>C.M.rooms.filter(r=>ids.includes(r.lv)&&AUSR.test(r.name||'')&&r.poly&&r.poly.length>2).map(r=>bbR(r.poly));
const anLoggia=(R,ids)=>{const A=(R[2]-R[0])*(R[3]-R[1]);return A>0&&loggienAuf(ids).some(b=>ovR(R,b)>A*.2)};
C.zkExt=lvId=>{const M=C.M,i=M.levels.findIndex(l=>l.id===lvId),hi=M.levels[i+1];if(!hi)return[];const el=(M.terrasse||[]).find(e=>e.lv===hi.id);return el&&Array.isArray(el.ext)?el.ext.filter(R=>!anLoggia(R,[lvId,hi.id])):[]};

// Zeichnen: NÜ-Griff, Kantengriffe mit Mass
const SP=p=>C.W2S(p);
H.planDraw.push(lv=>{if(C.viewMode!=='plan')return'';const A=A_();if(!A)return'';let o='';
 for(const t of A.terr){if(t.hi.id!==lv)continue;const el=elOf(t);if(!el)continue;const isS=C.sel===el.id;
  const N=C.t3?null/* mod:terrasse3 Griffe dort */:t.nue;if(N){const c=SP(add(N.p,mul(N.n,.05)));o+=`<g data-zknue="${esc(lv)}|${t.ci}" style="cursor:move"><title>Notüberlauf (NÜ) – ziehen: dem Rand entlang verschieben</title><circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${isS?6:9}" fill="${isS?'#fff':'transparent'}" stroke="${isS?BLUE:'none'}" stroke-width="1.5"/></g>`}
  if(!isS||C.blatt)continue;
  if(t.bx&&anLoggia(t.bx,[t.lo.id,t.hi.id]))continue;/* Terrasse einer Loggia/eines Balkons: Kanten zieht mod/balkon */
  const lng={};(t.deckB||[]).forEach((e,i)=>{const k=e.n.join(','),L=len(sub(e.b,e.a));if(!lng[k]||L>lng[k][1])lng[k]=[i,L]});// je Seite ein Mass (an der längsten Kante)
  (t.deckB||[]).forEach((e,i)=>{const L=len(sub(e.b,e.a));if(L<.6)return;const m=mul(add(e.a,e.b),.5),c=SP(m),hz=Math.abs(e.n[1])>.5,db=dbox(t),ext=hz?db[3]-db[1]:db[2]-db[0];
   const q=SP(add(m,mul(e.n,-Math.min(.45,ext*.2))));
   o+=`<g data-zkk="${esc(lv)}|${t.ci}|${i}" style="cursor:${hz?'ns':'ew'}-resize"><title>Kante ziehen: Terrasse vergrössern (Fang an Wand und Geschoss darunter)</title><rect x="${f1(c[0]-6)}" y="${f1(c[1]-6)}" width="12" height="12" fill="#fff" stroke="${BLUE}" stroke-width="2" transform="rotate(45 ${f1(c[0])} ${f1(c[1])})"/></g>`;
   if(lng[e.n.join(',')][0]===i)o+=`<g data-zkm="1"><rect x="${f1(q[0]-17)}" y="${f1(q[1]-8)}" width="34" height="16" rx="4" fill="#fff" stroke="${BLUE}" stroke-width="1" pointer-events="none"/><text data-tx="tk:${el.id}:${t.ci}|${i}" x="${f1(q[0])}" y="${f1(q[1]+4)}" text-anchor="middle" font-size="11" fill="${BLUE}" font-family="${C.FONT}" pointer-events="none">${C.fm(ext)}</text></g>`})}
 if(DR&&DR.prev){const P=DR.prev.map(SP);o+=`<g pointer-events="none"><polygon points="${P.map(q=>q.map(f1).join(',')).join(' ')}" fill="${BLUE}22" stroke="${BLUE}" stroke-width="1.5" stroke-dasharray="5 3"/><text x="${f1(DR.lp[0])}" y="${f1(DR.lp[1])}" font-size="12" font-weight="600" fill="${BLUE}" font-family="${C.FONT}" text-anchor="middle">${DR.d>=0?'+':''}${C.fm(DR.d)}${DR.snap?' · '+DR.snap:''}</text></g>`}
 return o});

// Kante: Strecke, Normale, Lage
function edgeOf(lv,ci,i){const A=A_();if(!A)return null;const t=A.terr.find(x=>x.hi.id===lv&&String(x.ci)===String(ci));if(!t)return null;const e=(t.deckB||[])[+i];return e?{A,t,e}:null}
// Fangwerte quer zur Kante: Wandkanten (Geschoss der Terrasse und darunter), Aussenkante des Geschosses darunter
function fangWerte(K){const {A,t,e}=K,hz=Math.abs(e.n[1])>.5,ax=hz?1:0,lat=hz?0:1,lo=Math.min(e.a[lat],e.b[lat])-1.5,hi=Math.max(e.a[lat],e.b[lat])+1.5,out=[];
 // nur die Wandoberflächen (nicht die Schichtgrenzen), Wände quer zur Zugrichtung
 for(const w of C.M.walls){if(w.lv!==t.lo.id&&w.lv!==t.hi.id||w.arc)continue;const I=C.infC.get(w.id)||C.info(w);if(!I||Math.abs(I.u[ax])>.02)continue;const l0=Math.min(w.a[lat],w.b[lat])-.4,l1=Math.max(w.a[lat],w.b[lat])+.4;if(l1<lo||l0>hi)continue;
  for(const d of [I.d[0],I.d[I.d.length-1]])out.push({v:I.a[ax]+I.n[ax]*d,k:'Wand'})}
 for(const s of (A.edges[t.li]||[]))if(Math.abs(s.n[ax])>.5&&Math.max(s.a[lat],s.b[lat])>lo&&Math.min(s.a[lat],s.b[lat])<hi)out.push({v:s.a[ax],k:'Aussenkante '+t.lo.name});
 return out}
function plan(K,d,snapOn){const {e}=K,hz=Math.abs(e.n[1])>.5,ax=hz?1:0,c0=e.a[ax];let c=c0+d*e.n[ax],snap='';
 if(snapOn){const tol=12/C.pv.s;let bd=tol;for(const f of fangWerte(K)){const dd=Math.abs(f.v-c);if(dd<bd&&Math.abs(f.v-c0)>.01){bd=dd;c=f.v;snap=f.k}}}
 return{c0,c,d:(c-c0)*e.n[ax],snap,ax}}
function rectOf(K,c0,c){const {e}=K,hz=Math.abs(e.n[1])>.5;const l0=hz?Math.min(e.a[0],e.b[0]):Math.min(e.a[1],e.b[1]),l1=hz?Math.max(e.a[0],e.b[0]):Math.max(e.a[1],e.b[1]);
 return hz?[r4(l0),r4(Math.min(c0,c)),r4(l1),r4(Math.max(c0,c))]:[r4(Math.min(c0,c)),r4(l0),r4(Math.max(c0,c)),r4(l1)]}
// anwenden: gezogene Fläche anhängen oder eine schon gezogene verändern
function apply(K,d,c0,c){const el=elOf(K.t);if(!el)return'Keine Terrasse.';if(Math.abs(d)<.01)return null;const {e}=K,hz=Math.abs(e.n[1])>.5,ax=hz?1:0,lat=hz?0:1;
 if(!Array.isArray(el.ext))el.ext=[];
 // Kante liegt auf einer schon gezogenen Fläche: deren Seite verschieben
 const sideIdx=e.n[ax]>0?(ax?3:2):(ax?1:0),l0=Math.min(e.a[lat],e.b[lat]),l1=Math.max(e.a[lat],e.b[lat]);
 const R=el.ext.find(r=>Math.abs(r[sideIdx]-c0)<.005&&r[lat]<=l0+.005&&r[lat+2]>=l1-.005);
 if(R){R[sideIdx]=r4(c);if(R[2]-R[0]<.05||R[3]-R[1]<.05)el.ext.splice(el.ext.indexOf(R),1)}
 else if(d>0)el.ext.push(rectOf(K,c0,c));
 else return'Verkleinern geht nur bei einer gezogenen Fläche – sonst die Wände darunter ändern.';
 el.fix=1;if(!el.ext.length)delete el.ext;C.commit();return null}
let DR=null;
H.down.unshift((e,p)=>{if(C.viewMode!=="plan"||e.button!==0||C.tool!=="sel")return false;const t=e.target.closest&&e.target.closest('[data-zkk],[data-zknue]');if(!t)return false;
 if(t.dataset.zknue){const [lv,ci]=t.dataset.zknue.split('|'),A=A_(),T=A&&A.terr.find(x=>x.hi.id===lv&&String(x.ci)===ci);if(!T)return false;const el=elOf(T);if(el&&C.sel!==el.id)C.select(el.id);
  DR={nue:1,lv,ci,moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true}
 const [lv,ci,i]=t.dataset.zkk.split('|'),K=edgeOf(lv,ci,i);if(!K)return false;DR={K,p0:p,d:0,moved:false};try{C.svg.setPointerCapture(e.pointerId)}catch(_){}return true});
H.move.push((e,p)=>{if(!DR)return false;
 if(DR.nue){const A=A_(),T=A&&A.terr.find(x=>x.hi.id===DR.lv&&String(x.ci)===DR.ci);if(!T)return true;const q=onRand(T,p);if(!q)return true;const en=entry(T,true);if(!en)return true;en.nue=[r4(q.p[0]),r4(q.p[1])];DR.moved=true;C.renderPlan();return true}
 const K=DR.K,d=dot(sub(p,DR.p0),K.e.n),r=plan(K,d,!e.altKey);DR.d=r.d;DR.c0=r.c0;DR.c=r.c;DR.snap=r.snap;DR.moved=DR.moved||Math.abs(d)*C.pv.s>3;
 const R=rectOf(K,r.c0,r.c);DR.prev=[[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]];const m=mul(add(K.e.a,K.e.b),.5),hz=Math.abs(K.e.n[1])>.5,lp=hz?[m[0],r.c]:[r.c,m[1]];DR.lp=add(SP(lp),[0,-12]);C.renderPlan();return true});
H.up.push((e,p)=>{if(!DR)return false;const d=DR;DR=null;
 if(d.nue){if(d.moved){C.commit();C.say('Notüberlauf (NÜ) verschoben – bleibt auf dem Terrassenrand.')}else C.renderPlan();return true}
 if(!d.moved||Math.abs(d.d)<.01){C.renderPlan();return true}
 const err=apply(d.K,d.d,d.c0,d.c);if(err){C.say(err);C.renderPlan()}else C.say(`Terrasse ${d.d>0?'vergrössert':'verkleinert'} um ${C.fm(Math.abs(d.d))} m${d.snap?' (Fang: '+d.snap+')':''}. Zahl am Griff anklicken = Mass eintippen.`);return true});
// Mass am Griff eintippen: Breite/Tiefe der Terrasse
C.TXX.tk={get:(id,f)=>{const el=C.findAny(id);if(!el)return null;const [ci,i]=f.split('|'),K=edgeOf(el.lv,ci,i);if(!K)return null;const hz=Math.abs(K.e.n[1])>.5,db=dbox(K.t);return C.fm(hz?db[3]-db[1]:db[2]-db[0])},
 set:(id,f,v)=>{const el=C.findAny(id);if(!el)return;const [ci,i]=f.split('|'),K=edgeOf(el.lv,ci,i);if(!K)return;const n=C.lenEin?C.lenEin(v,{heur:true}):parseFloat(String(v).replace(',','.'));if(!(n>.3&&n<60))return C.say('Mass zwischen 0.30 und 60 m eintippen.');
  const hz=Math.abs(K.e.n[1])>.5,db=dbox(K.t),cur=hz?db[3]-db[1]:db[2]-db[0],d=n-cur,ax=hz?1:0,c0=K.e.a[ax],c=c0+d*K.e.n[ax];const err=apply(K,d,c0,c);if(err)C.say(err);else C.say(`Terrasse: ${C.fm(n)} m.`)}};
