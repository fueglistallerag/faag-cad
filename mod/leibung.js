// mod:leibung – Dämmung bis an Fensterbank, Türrahmen und Tor (Probeausdruck 1:50 vom 911, Christian 25.12.2026)
// 1. Aussentür und Garagentor: Leibungsdämmung samt Putz seitlich und am Sturz. Rechnung und Zeichnung liegen im Kern (C.leibO, C.lapO, wallPieces mit
//    m.lb), hier nur das Eingabefeld. Vorlage: Werkplan 597-010 (Tor 5.12 roh, 5.00 fertig) und Detail 597-37Z D71 (Sturz 6 cm).
// 2. Schnitt: die Aussendämmung läuft schräg bis unter die Fensterbank (Details 597-26Z D21, 802-020 D16), vorher blieb darunter ein leerer Spalt.
const C=window.CAD,H=C.HOOKS;
const cm1=v=>String(Math.round(v*1000)/10);

/* ---------- Schnitt: Dämmung unter der Fensterbank ---------- */
// Unterkante des Blechs als Linie von [uI,zI] am Rahmen nach [uO,zO] an der Tropfkante
function unterkante(c){const P=c.poly;if(c.bank&&P.length===6)return[P[5],P[4]];
 if(c.ft&&/^(stahl|fbstein)$/.test(c.mat)&&P.length>=4)return[P[P.length-1],P[P.length-2]];return null}
H.elevPost.push(D=>{if(!D.E||!D.E.cut)return;const cuts=D.cuts;
 for(const b of cuts.filter(c=>c.poly)){const L=unterkante(b);if(!L)continue;const [p,q]=L,du=q[0]-p[0];if(Math.abs(du)<.05)continue;
  const u0=Math.min(p[0],q[0]),u1=Math.max(p[0],q[0]),z=u=>p[1]+(q[1]-p[1])*(u-p[0])/du;
  for(let i=0;i<cuts.length;i++){const c=cuts[i];if(c.poly||c.thin||!/^(daemm|putz)$/.test(c.mat)||c.u0<u0-.03||c.u1>u1+.03)continue;
   const za=z(c.u0),zb=z(c.u1),d=Math.min(za,zb)-c.z1;if(d<-.03||d>.12||c.z1-c.z0<.05)continue;
   cuts[i]=Object.assign({},c,{poly:[[c.u0,c.z0],[c.u1,c.z0],[c.u1,zb],[c.u0,za]],z1:Math.max(za,zb),lb:1})}}});

/* ---------- Durchgangsmass der Aussentür ---------- */
// Christian 25.12.2026: eingegeben wird der Durchgang (80 = 80 cm zwischen den Rahmen), das Rohmass folgt daraus. Umrechnung im Kern (C.tuerZu, C.tuerMass,
// C.tuerRoh). Wo der Platz fehlt: Meldung «zu breit», Lösung 4 cm Leibungsdämmung. Bestehende Türen bleiben, bis jemand «Beheben» klickt.
// Nutzbare Breite mindestens 0.80 m: SIA 500 Ziff. 3.3 (Procap Merkblatt A133, 09/2020). Beim Mehrfamilienhaus meldet mod/pruefung.js strenger (Fluchtweg).
const MIN=.8,DUENN=.04,TORH=2.125,cm=v=>Math.round(v*100),r5=v=>Math.round(v*1e5)/1e5,cm1h=v=>String(Math.round(v*1e4)/100);
const wandOf=o=>C.M.walls.find(x=>x.id===o.wall),aussen=o=>o.kind==='tuer'&&!o.ab&&o.ph!=='b'&&o.ea!=='garage'&&!!C.leibO(o);
// Dicke der Leibungsdämmung, 0 beim Anschlagstein im Einsteinmauerwerk
const lapD=o=>{const L=C.leibO(o);return L&&L.as?0:C.lapO(o)};
// steht frei: Anschlag 10 cm neben dem Band und 90° Öffnung (wie die Prüfung, ohne die 5 cm Luft der Zeichnung)
const frei=o=>{const g=C.anschlag?C.anschlag(o):null,m2=C.masse2,a=o.ea||!m2?90:(m2.t5||m2).doorLimit(o),D=C.oDist?C.oDist(o):null;return(g==null||g>=.0995)&&a>=89.5&&(!D||(D.lo-D.left>-.002&&D.right-D.hi>-.002))/* nicht in eine Querwand */};
// Tür mit Durchgang b, Leibungsdämmung d und Anschlag h probeweise setzen; {w,t} wenn sie Platz hat, sonst null. Die Tür bleibt unverändert.
function probe(o,b,d,h){const w=wandOf(o);if(!w)return null;const w0=o.w,t0=o.t,l0=o.leibd,h0=o.hinge,hat='leibd'in o;C.still=1;/* keine Meldung beim Probieren */try{if(d!=null)o.leibd=d;if(h)o.hinge=h;o.w=r5(b+C.tuerZu(o).w);const f=C.fitOpening(w,t0,o.w,o);if(f.err)return null;o.t=f.t;return frei(o)?{w:o.w,t:f.t}:null}
 finally{C.still=0;o.w=w0;o.t=t0;o.hinge=h0;if(hat)o.leibd=l0;else delete o.leibd}}
// grösster Durchgang bis 1.20 m auf 1 cm, der an dieser Stelle Platz hat (der Reihe nach: der Platz ist nicht stetig, etwa an schrägen Wänden)
function platz(o,d,h){for(let b=120;b>=60;b--)if(probe(o,b/100,d,h))return b/100;return 0}
const andere=o=>o.hinge==='r'?'l':'r';
// was an dieser Stelle weiterhilft: dünnere Dämmung oder Anschlag wechseln, nur wenn es mehr gibt als p
function hilft(o,p){const d=lapD(o),q=d>DUENN+.001?platz(o,DUENN):0,a=o.ea?0:platz(o,d,andere(o)),L=[];if(q>p+.001)L.push(`mit ${cm(DUENN)} cm Leibungsdämmung haben ${cm(q)} cm Platz`);if(a>p+.001)L.push(`mit Anschlag ${o.hinge==='r'?'links':'rechts'} haben ${cm(a)} cm Platz`);return L.join(', ')}
const decke=o=>{const w=wandOf(o),l=w&&C.lvOf(w.lv);return l?l.h-(+C.FA||.12)-((+l.db)||.28):9};
function setzen(o,b,d,h){const p=probe(o,b,d,h);if(!p)return null;const H0=o.dg?C.tuerMass(o,'h'):o.h;/* eingetippte Durchgangshöhe bleibt; bei bisherigen Türen gilt neu das eingetragene Mass als Durchgangshöhe */if(d!=null)o.leibd=d;if(h)o.hinge=h;o.w=p.w;o.t=p.t;o.dg=1;o.tpl='frei';const hn=r5(H0+C.tuerZu(o).h);if(hn<=o.h+1e-6||(o.sill||0)+hn<=decke(o)+1e-6){o.h=hn;return{h:''}}return{h:' Die Höhe bleibt, darüber ist kein Platz.'}}
C.tuerPlatz=platz;C.tuerProbe=probe;
/* ---------- Durchgang jeder Tür, überall gleich gerechnet (Christian 25.12.2026: «ich will überall mind. 80cm Durchgang») ---------- */
// zwischen den Rahmen: Aussentür mit Leibungsdämmung, Türtyp mit Stahlzarge, sonst Normzarge (mod/zargeklick). Schiebetür und Durchbruch haben keinen Rahmen, dort zählt die Öffnung.
// null = kein Durchgang (Garagentor, Nische, Wanddurchbruch über dem Boden)
const durch=(o,k='w')=>{if(!o||o.kind!=='tuer'||o.ea==='garage'||o.art==='nische'||(o.art==='durchbruch'&&((o.sill||0)>.05||o.h<1.8)))return null;if(o.art)return o[k];if(o.ea==='haustuer'&&k==='w')return C.tuerLicht(o);/* nur der Flügel, ohne Seitenteil */if(C.leibO(o))return C.tuerMass(o,k);
 const T=o.ft&&C.ftypen?C.ftypen.typ(o.ft):null;if(T&&T.kind==='tuer'&&T.zf)return r5(C.ftypen.ld(o,T)[k]);if(!C.zarge)return o[k];const z=C.zarge.mass(o);return r5(k==='h'?z.lh:z.lb)};
C.durchgang=durch;
const innen=o=>o.ab||o.ph==='b'||aussen(o)?false:durch(o)!=null;
// Innentür mit Rohmass b (und Anschlag h): {t} an der alten Stelle oder bis 10 cm daneben. Anschlag und Öffnungswinkel stimmen danach, oder sind nicht schlechter als vorher
const lage=o=>{const g=C.anschlag?C.anschlag(o):null,m2=C.masse2;return{g:g==null?9:g,a:m2?(m2.t5||m2).doorLimit(o):90}};
function probeI(o,b,h){const w=wandOf(o);if(!w)return null;const w0=o.w,t0=o.t,h0=o.hinge;C.still=1;
 try{const V=o.art?null:lage(o),gut=()=>{const D=C.oDist?C.oDist(o):null;if(D&&!(D.lo-D.left>-.002&&D.right-D.hi>-.002))return false;if(!V)return true;const N=lage(o);return(N.g>=.0995||(!h&&N.g>=V.g-1e-6))&&(N.a>=89.5||(!h&&N.a>=V.a-.1))};
  if(h)o.hinge=h;o.w=b;for(let i=0;i<=20;i++){const v=(i%2?1:-1)*Math.ceil(i/2)/100;o.t=t0;const f=C.fitOpening(w,t0+v,b,o);if(f.err)continue;o.t=f.t;if(Math.abs(f.t-t0)<.105&&gut())return{t:f.t}}return null}finally{C.still=0;o.w=w0;o.t=t0;o.hinge=h0}}
const QU='Bürovorgabe: überall mind. 80 cm Durchgang';
H.checks.push(()=>{const out=[];for(const o of C.M.open){if(!aussen(o)){if(innen(o)){const b=durch(o);if(b<MIN-.0005)out.push(['w',`${C.on(o)}: Durchgang nur ${cm(b)} cm (${C.fm(o.w)} m roh${o.w-b>.001?o.ea==='haustuer'?', mit Seitenteil und Rahmen':`, Zarge ${cm((o.w-b)/2)} cm je Seite`:''}), mind. ${cm(MIN)} cm.`,o.id,QU])}continue}const b=C.tuerLicht(o),d=lapD(o),wd=C.fm(o.w);
  if(o.dg&&b>=MIN-.005&&!frei(o)){const p=platz(o,d),x=hilft(o,p);
   out.push(['w',`${C.on(o)}: ${cm(b)} cm Durchgang ist hier zu breit (${wd} m roh). ${p?`Platz haben höchstens ${cm(p)} cm`:'So geht die Tür nicht ganz auf'}${x?', '+x:''}.`,o.id,'Anschlag mind. 10 cm, Öffnung 90°'])}
  else if(b<MIN-.005){const p=platz(o,d),x=p<MIN-.005?hilft(o,p):'';
   out.push(['w',`${C.on(o)}: Durchgang nur ${cm(b)} cm (${wd} m roh, ${cm(d)} cm Leibungsdämmung und 2 cm Rahmen je Seite), mind. ${cm(MIN)} cm.`+(p<MIN-.005?` ${cm(MIN)} cm ist hier zu breit${x?', '+x:''}.`:''),o.id,QU])}}
 // Garagentor: die fertige Höhe ist ein Mindestmass, die Dämmung am Sturz liegt darüber
 for(const o of C.M.open)if(o.ea==='garage'&&!o.ab&&o.ph!=='b'&&C.leibO(o)&&C.tuerMass(o,'h')<TORH-.0005)out.push(['w',`${C.on(o)}: Tor fertig nur ${cm1h(C.tuerMass(o,'h'))} cm hoch (${cm1h(o.h)} cm roh, ${cm1(C.lapO(o))} cm Dämmung am Sturz), mind. ${cm1h(TORH)} cm.`,o.id,'Bürostandard Garagentor']);
 return out});
if(C.hgFix)C.hgFix.push(
 [/Tor fertig nur .* cm hoch/,'Sturz höher setzen',c=>{const o=C.M.open.find(x=>x.id===c[2]);if(!o)return null;const h=r5(TORH+C.tuerZu(o).h);if((o.sill||0)+h>decke(o)+1e-6)return`Geht nicht: roh ${cm1h(h)} cm, unter der Decke sind nur ${cm1h(decke(o))} cm.`;o.h=h;o.dg=1;o.tpl='frei';return`${C.on(o)}: Sturz roh auf ${cm1h(h)} cm, fertig ${cm1h(TORH)} cm hoch.`}],
 [/Durchgang nur \d+ cm(?!.*Leibungsdämmung)/,'Auf 80 cm verbreitern',c=>{const o=C.M.open.find(x=>x.id===c[2]);if(!o)return null;const b=r5(MIN+o.w-durch(o)),t0=o.t,n=C.on(o);let p=probeI(o,b),um='';if(!p&&!o.art&&(p=probeI(o,b,andere(o)))){o.hinge=andere(o);um=`, Anschlag neu ${o.hinge==='r'?'rechts':'links'}`}/* nur so hat sie Platz */if(!p)return`Geht nicht: ${n} braucht ${C.fm(b)} m roh, das hat hier keinen Platz. Lage oder Wand anpassen.`;
  const zu=C.tuerZu(o).h,hn=r5(o.h+zu);if(!o.dg&&zu&&(o.sill||0)+hn<=decke(o)+1e-6)o.h=hn;/* das bisher eingetragene Mass gilt neu als Durchgang, auch in der Höhe */o.w=b;o.t=p.t;if(zu)o.dg=1;if(!o.ft)o.tpl='frei';return`${C.on(o)}: Durchgang ${cm(MIN)} cm, ${C.fm(b)} m roh${um}${Math.abs(p.t-t0)>.005?`, ${cm(Math.abs(p.t-t0))} cm verschoben`:''}.`}],
 [/Durchgang nur \d+ cm .*Leibungsdämmung|cm Durchgang ist hier zu breit/,'Rohmass anpassen',c=>{const o=C.M.open.find(x=>x.id===c[2]);if(!o)return null;const d=lapD(o),zu=!!o.dg,soll=zu?C.tuerLicht(o):Math.max(MIN,o.ea==='haustuer'?MIN:Math.min(1,o.w)),St=[1,.9,MIN].filter(b=>b<soll-.001),L=[soll,...St],t0=o.t;
  const text=b=>`${C.on(o)}: Durchgang ${cm(b)} cm, ${C.fm(o.w)} m roh${Math.abs(o.t-t0)>.005?', '+cm(Math.abs(o.t-t0))+' cm verschoben':''}`;
  // eingetippter Durchgang bleibt: dünnere Dämmung, sonst Anschlag wechseln. Bisherige Türen: Rohmass grösser, die Dämmung bleibt, solange es Platz hat
  if(zu&&soll>=MIN-.005){if(d>DUENN&&setzen(o,soll,DUENN))return text(soll)+`, Leibungsdämmung ${cm(DUENN)} cm.`;if(!o.ea&&setzen(o,soll,null,andere(o)))return text(soll)+`, Anschlag ${o.hinge==='r'?'rechts':'links'}.`}
  for(const e of d>DUENN?[null,DUENN]:[null])for(const b of L)if(b>=MIN-.001&&probe(o,b,e)){const hh=setzen(o,b,e).h,x=b<soll-.001?hilft(o,b):'';
   return text(b)+(e!=null?`, Leibungsdämmung ${cm(e)} cm, mit ${cm(d)} cm zu breit`:'')+'.'+(b<soll-.001?` ${cm(soll)} cm ist hier zu breit${x?', '+x:''}.`:'')+hh}
  return`Geht nicht: ${cm(MIN)} cm Durchgang ist hier auch mit ${cm(DUENN)} cm Leibungsdämmung zu breit. Lage oder Anschlag anpassen.`}]);

/* ---------- Eigenschaften: Dicke der Leibungsdämmung ---------- */
const dran=o=>{if(!o||o.kind!=='tuer')return false;const L=C.leibO(o);if(L)return !L.as/* Anschlagstein: mod/tueranschluss */;return o.leibd===0&&!!C.leibO(Object.assign({},o,{leibd:undefined}))};
H.propsAdd=H.propsAdd||[];H.propsAdd.push((el,id)=>{if(!id||C.kindOf(id)!=='open'||!dran(el))return'';const b=C.lapO(el);
 const roh=`roh ${C.fmD(el.w)} × ${C.fmD(el.h)} m`;
 return`<div class="row" data-lb="leib"><label>Leibungsdämmung cm</label><input type="text" data-lbd value="${cm1(b)}" title="Dämmung mit Putz seitlich und am Sturz, bis an den Rahmen. Leer = Vorgabe"></div><p class="sub">${el.ea==='garage'?`Fertiges Licht ${C.fm(el.w-2*b)} × ${C.fmD(el.h-b)} m, ${roh}.`:`Durchgang ${C.fm(C.tuerLicht(el))} × ${C.fm(C.tuerMass(el,'h'))} m, ${roh}.`}</p>`});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.lbd===undefined||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!dran(o))return;
 const v=parseFloat(String(t.value).replace(',','.'));const m={w:C.tuerMass(o,'w'),h:C.tuerMass(o,'h')},w0=o.w,h0=o.h;if(isFinite(v))o.leibd=Math.max(0,Math.min(.15,v/100));else delete o.leibd;
 // eingetippter Durchgang bleibt, das Rohmass folgt der Dämmung
 if(o.dg){const z=C.tuerZu(o);o.h=r5(m.h+z.h);o.w=r5(m.w+z.w);const f=C.fitOpening(wandOf(o),o.t,o.w,o);if(f.err){o.w=w0;o.h=h0;C.say('Rohmass bleibt: '+f.err)}else o.t=f.t}
 C.commit();C.renderProps()});
