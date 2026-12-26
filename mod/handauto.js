// Automatisch erzeugte Bauteile von Hand anpassen (Christian 21.12.2026: «Brüstungen oder auch andere Bauteile und Symbole sollen
// bearbeitbar sein, damit man von Hand die Anpassungen vornehmen kann»). Grundsatz: das Programm schlägt vor, ein Griff übersteuert,
// die Handänderung bleibt, Rechtsklick «Zurück auf automatisch» holt den Vorschlag zurück.
// Brüstung / Dachrand der Terrasse: Griff oben auf der Brüstung im Schnitt und in der Fassade, senkrecht ziehen (1 cm),
// Höhe über OK Belag im Feld daneben eintippen (data-tx="hp:<GT-Id>:h"). Gespeichert als terrasse.hp (m über OK Belag).
const C=window.CAD,H=C.HOOKS;
const BL='#1f6fd1',esc=s=>C.esc(String(s==null?'':s));
const isElev=()=>C.viewMode==='ansicht'||C.viewMode==='schnitt';
const AUTO=s=>s.rand==='bruestung'?1:.15;
const entry=id=>(C.M.terrasse||[]).find(e=>e.id===id);
let DRAG=null,LAST=[];

// Brüstungen im aktuellen Schnitt / in der aktuellen Fassade: aus den Abdeckungen (Schnitt) bzw. den Flächen (Fassade)
function bru(D){const out=[];if(!C.huelle||!D||!D.E)return out;
 for(const lv of C.M.levels)for(const t of C.huelle.terr(lv.id)){const e=entry(t.s.id)||(C.M.terrasse||[]).find(x=>x.lv===t.hi.id);if(!e)continue;
  const kh=C.krone?C.krone.KRONE.hO+C.krone.KRONE.bl:.025/* Abdeckblech nach Detail 26 */;
  const segs=D.E.cut?D.cuts.filter(c=>(c.krone===1||c.krone==='holz'||(c.mat==='frame'&&Math.abs(c.z1-c.z0-.025)<1e-6))&&Math.abs(c.z0-t.zp)<1e-6)
   :D.items.filter(i=>i.t==='p'&&i.fill==='#fff'&&i.pts&&Math.abs(i.pts[0][1]-t.zp)<1e-6&&Math.abs(i.pts[2][1]-t.zp-kh)<1e-6);
  if(!segs.length)continue;const s=segs.reduce((a,b)=>(b.u1-b.u0)>(a.u1-a.u0)?b:a);
  out.push({id:e.id,t,u:(s.u0+s.u1)/2,u1:s.u1,z:t.zp+kh,hand:e.hp!=null,h:t.zp-t.ok})}
 return out}

H.elevDraw.push(D=>{LAST=[];if(!isElev()||!D||!D.E)return'';try{LAST=bru(D)}catch(e){return''}if(!LAST.length)return'';
 const T=C.T,fs=Math.max(8,T(1.8));let o='<g class="grip" data-hit="1">';
 for(const b of LAST){const s=C.W2S([b.u,b.z]),q=C.W2S([b.u1,b.z]);
  o+=`<rect data-hpg="${esc(b.id)}" x="${(s[0]-5).toFixed(1)}" y="${(s[1]-5).toFixed(1)}" width="10" height="10" fill="${b.hand?'#fde68a':'#fff'}" stroke="${BL}" stroke-width="1.5" style="cursor:ns-resize"><title>Brüstung: ziehen ändert die Höhe, Rechtsklick = zurück auf automatisch</title></rect>`;
  o+=`<text data-tx="hp:${esc(b.id)}:h" x="${(q[0]+6).toFixed(1)}" y="${(q[1]-4).toFixed(1)}" font-size="${fs}" font-family="${C.FONT}" fill="${BL}" style="cursor:text">Brüstung ${C.fm(b.h)}</text>`}
 return o+'</g>'});

// Höhe eintippen: Text «Brüstung 1.13» anklicken (Christian 25.12.2026, ohne Zusatz «von Hand»; der gelbe Griff zeigt die Handänderung)
C.TXX.hp={get:(id)=>{const b=LAST.find(x=>x.id===id);return b?C.fm(b.h):''},
 set:(id,f,v)=>{const e=entry(id);if(!e)return;const s=String(v).trim().toLowerCase();if(s===''||s==='auto'||s==='a'){delete e.hp}else{let x=parseFloat(s.replace(',','.'));if(!isFinite(x))return;if(x>5)x/=100;e.hp=Math.max(.05,Math.min(2.5,Math.round(x*100)/100))}C.commit();C.renderPlan()}};

H.down.unshift((e,p)=>{if(!isElev()||e.button!==0)return false;const g=e.target&&e.target.closest&&e.target.closest('[data-hpg]');if(!g)return false;
 const b=LAST.find(x=>x.id===g.dataset.hpg);if(!b)return false;DRAG={id:b.id,ok:b.t.ok,z0:p[1],h0:b.h,moved:false};return true});
H.move.push((e,p)=>{if(!DRAG)return false;const e2=entry(DRAG.id);if(!e2)return true;const h=Math.max(.05,Math.min(2.5,Math.round((DRAG.h0+p[1]-DRAG.z0)*100)/100));
 if(e2.hp!==h){e2.hp=h;DRAG.moved=true;C.renderPlan()}return true});
H.up.push(()=>{if(!DRAG)return false;const d=DRAG;DRAG=null;if(d.moved){C.commit();const e=entry(d.id);C.say(`Brüstung von Hand: ${C.fm(e.hp)} über Belag. Rechtsklick auf den Griff = zurück auf automatisch.`)}return true});

function zurueck(id){const e=entry(id);if(!e||e.hp==null)return;delete e.hp;C.commit();C.renderPlan();C.say(`Brüstung wieder automatisch (${C.fm(AUTO(e))} über Belag).`)}
// Rechtsklick auf den Griff (der Griff ist kein Bauteil: Eintrag im Menü der Ansicht)
const near=p=>{const a=C.W2S(p);return LAST.find(b=>{const s=C.W2S([b.u,b.z]);return Math.hypot(s[0]-a[0],s[1]-a[1])<=12})};
(H.ctxLeer=H.ctxLeer||[]).push(p=>{if(!isElev())return[];const b=near(p);if(!b)return[];const en=entry(b.id);if(!en)return[];
 return en.hp==null?[{t:'Brüstung: automatisch ('+C.fm(AUTO(en))+' über Belag)',f:()=>C.say('Die Brüstung ist automatisch. Griff ziehen oder die Zahl doppelklicken ändert sie.')}]:[{t:'Brüstung zurück auf automatisch',f:()=>zurueck(b.id)}]});

C.handauto={zurueck,bru:()=>LAST.slice()};
