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

/* ---------- Prüfung: lichte Breite zwischen den Rahmen ---------- */
// Nutzbare Breite mindestens 0.80 m: SIA 500 Ziff. 3.3 (Procap Merkblatt A133, 09/2020). Beim Mehrfamilienhaus meldet mod/pruefung.js strenger (Fluchtweg).
const MIN=.8,ROH=1.2,cm=v=>Math.round(v*100);
H.checks.push(()=>(C.M.pruef||{}).typ==='mfh'?[]:C.M.open.filter(o=>!o.ab&&o.ph!=='b'&&o.ea!=='garage'&&C.leibO(o)&&C.tuerLicht(o)<MIN-.005).map(o=>['w',
 `${C.on(o)}: Durchgang nur ${cm(C.tuerLicht(o))} cm (${C.fm(o.w)} m roh, ${cm(C.lapO(o))} cm Leibungsdämmung und 2 cm Rahmen je Seite), mind. ${cm(MIN)} cm.`,o.id,'SIA 500 Ziff. 3.3 (Türen, nutzbare Breite), beim Einfamilienhaus Empfehlung']));
if(C.hgFix)C.hgFix.push([/Durchgang nur \d+ cm .*Leibungsdämmung/,'Tür auf passendes Rohmass verbreitern',c=>{const o=C.M.open.find(x=>x.id===c[2]),w=o&&C.M.walls.find(x=>x.id===o.wall);if(!w)return null;
 const knapp=Math.ceil((o.w-C.tuerLicht(o)+MIN)*100-1e-6)/100,B=o.ea==='haustuer'||knapp>=ROH?[knapp]:[ROH,1.15,1.1,1.05,knapp].filter((b,i,a)=>b>=knapp-1e-9&&a.indexOf(b)===i),w0=o.w,t0=o.t;
 // 1.20 m wie bei 597; wo die Tür damit an eine Querwand stösst oder nicht 90° aufgeht, das nächste schmalere Mass
 const frei=()=>{const g=C.anschlag?C.anschlag(o):null,m2=C.masse2,a=o.ea||!m2?90:(m2.t5||m2).doorLimit(o)/* wie die Prüfung, ohne die 5 cm Luft der Zeichnung */;return(g==null||g>=.0995)&&a>=89.5};let grund='',erst=null;
 for(const b of B){const f=C.fitOpening(w,t0,b,o);if(f.err){grund=grund||f.err;continue}o.w=b;o.t=f.t;if(!erst)erst=[b,f.t];if(frei()){erst=[b,f.t];break}o.w=w0;o.t=t0}
 if(erst){[o.w,o.t]=erst;const ok=frei();return`${C.on(o)} auf ${C.fm(o.w)} m roh verbreitert, Durchgang ${cm(C.tuerLicht(o))} cm${Math.abs(o.t-t0)>.0005?', '+cm(Math.abs(o.t-t0))+' cm verschoben':''}.`+(ok?'':' Die Tür stösst an eine Wand: Lage oder Anschlag anpassen.')}
 return'Geht nicht: '+grund}]);

/* ---------- Eigenschaften: Dicke der Leibungsdämmung ---------- */
const dran=o=>{if(!o||o.kind!=='tuer')return false;if(C.leibO(o))return true;return o.leibd===0&&!!C.leibO(Object.assign({},o,{leibd:undefined}))};
H.propsAdd=H.propsAdd||[];H.propsAdd.push((el,id)=>{if(!id||C.kindOf(id)!=='open'||!dran(el))return'';const b=C.lapO(el);
 return`<div class="row" data-lb="leib"><label>Leibungsdämmung cm</label><input type="text" data-lbd value="${cm1(b)}" title="Dämmung mit Putz seitlich und am Sturz, bis an den Rahmen. Leer = Vorgabe"></div><p class="sub">Fertiges Licht ${C.fm(el.w-2*b)} × ${C.fm(el.h-b)} m, roh ${C.fm(el.w)} × ${C.fm(el.h)} m.${el.ea==='garage'?'':` Durchgang zwischen den Rahmen ${C.fm(C.tuerLicht(el))} m.`}</p>`});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.lbd===undefined||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!dran(o))return;
 const v=parseFloat(String(t.value).replace(',','.'));if(isFinite(v))o.leibd=Math.max(0,Math.min(.15,v/100));else delete o.leibd;C.commit();C.renderProps()});
