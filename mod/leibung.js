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

/* ---------- Eigenschaften: Dicke der Leibungsdämmung ---------- */
const dran=o=>{if(!o||o.kind!=='tuer')return false;if(C.leibO(o))return true;return o.leibd===0&&!!C.leibO(Object.assign({},o,{leibd:undefined}))};
H.propsAdd=H.propsAdd||[];H.propsAdd.push((el,id)=>{if(!id||C.kindOf(id)!=='open'||!dran(el))return'';const b=C.lapO(el);
 return`<div class="row" data-lb="leib"><label>Leibungsdämmung cm</label><input type="text" data-lbd value="${cm1(b)}" title="Dämmung mit Putz seitlich und am Sturz, bis an den Rahmen. Leer = Vorgabe"></div><p class="sub">Fertiges Licht ${C.fm(el.w-2*b)} × ${C.fm(el.h-b)} m, roh ${C.fm(el.w)} × ${C.fm(el.h)} m.</p>`});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.lbd===undefined||!t.closest('#props'))return;const o=C.sel&&C.findAny(C.sel);if(!dran(o))return;
 const v=parseFloat(String(t.value).replace(',','.'));if(isFinite(v))o.leibd=Math.max(0,Math.min(.15,v/100));else delete o.leibd;C.commit();C.renderProps()});
