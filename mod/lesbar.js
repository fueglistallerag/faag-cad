// mod:lesbar – Weit herausgezoomt verschwinden Texte und Masse von selbst (Christian 25.12.2026: «Statt einfach Text stehen lassen,
// kannst du den auch ausblenden, weil … komisch aus, wenn da alles so gefüllt ist mit dem Text»).
//  · Nur am Bildschirm und ohne Schalter. Planblatt, Druck und Export bleiben vollständig.
//  · Nah (Stufe 0) ändert sich nichts. Weiter weg (Stufe 1) bleibt nur, was lesbar ist und nichts überdeckt: zuerst die Raumnamen, dann
//    die Massketten (lange zuerst), dann Koten und Hilfstexte. Ganz weit weg (Stufe 2) nur noch Raumnamen, die in den Raum passen.
//  · Eine Masskette verschwindet immer als Ganzes, mit Linien. Angewähltes bleibt sichtbar.
//  · Kein Flackern: Die Stufen und jedes einzelne Stück wechseln beim Hinein- und Herauszoomen nicht am selben Punkt.
const C=window.CAD,H=C.HOOKS;H.planPost=H.planPost||[];H.elevAfter=H.elevAfter||[];
const GRENZE={plan:[22,9],schnitt:[32,11],ansicht:[32,11]};// Bildpunkte je Meter: darunter gilt Stufe 1 bzw. 2
const KLEIN=5,ST={},WEG=new Map();// kleinste lesbare Schrift; Stufe je Ansicht; was zuletzt weg war
const KETTE='[data-ak],[data-iakey],[data-w50breite],[data-w50hoehe],[data-gadim]';
const stufe=vm=>{const G=GRENZE[vm];if(!G)return 1;let s=ST[vm]||0;const z=C.pv.s;if(s<1&&z<G[0])s=1;if(s<2&&z<G[1])s=2;if(s>1&&z>G[1]*1.12)s=1;if(s>0&&z>G[0]*1.12)s=0;return ST[vm]=s};
// Text als Punktreihe entlang der Grundlinie (geht auch gedreht); r = halbe Schrifthöhe
function punkte(t){let b,m;try{b=t.getBBox();m=t.getScreenCTM()}catch(e){return null}if(!m||!b.width)return null;
 const k=Math.hypot(m.a,m.b),h=b.height*k,l=b.width*k,n=Math.max(1,Math.ceil(l/(h*.5))),y=b.y+b.height/2,P=[];
 for(let i=0;i<=n;i++){const x=b.x+b.width*i/n;P.push([m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f])}return{P,r:h*.36,l,h,fs:h/1.17}}
const stoesst=(a,b,f)=>{const d=(a.r+b.r)*f,d2=d*d;for(const p of a.P)for(const q of b.P)if((p[0]-q[0])**2+(p[1]-q[1])**2<d2)return true;return false};

// Dreieck (und Strich) einer Kote, die im Blatt direkt vor ihrem Text stehen
function zeichen(t){const L=[];let v=t.previousElementSibling;if(v&&v.tagName==='line'){L.push(v);v=v.previousElementSibling}return v&&v.tagName==='path'&&/^M\S+ \S+h[\d.]+l-/.test(v.getAttribute('d')||'')?[...L,v]:[]}

function lesbar(vm){const svg=C.svg;if(!svg||C.PRINTING||C.blatt||C.inVP||C.ruhelage&&C.ruhelage.probe||vm==='layout')return;const s=stufe(vm);if(!s){WEG.delete(vm);return}
 const elev=vm==='schnitt'||vm==='ansicht',alt=WEG.get(vm)||new Set(),neu=new Set(),E=new Map(),gew=new Set([C.sel,...C.hl].filter(Boolean));
 // Koten, die mod/koten.js weit weggeschoben hat, damit alle Platz haben, stehen wieder an ihrem Ort: was keinen Platz hat, verschwindet
 if(elev)for(const t of svg.querySelectorAll('[data-kotdy]')){t.setAttribute('transform',(t.getAttribute('transform')||'').replace(/translate\(0 [-\d.]+\) ?/,'').trim());t.removeAttribute('data-kotdy');if(!t.getAttribute('transform'))t.removeAttribute('transform')}
 for(const t of svg.querySelectorAll('text')){const titel=elev&&t.classList.contains('hint')&&t.getAttribute('font-weight')==='600';if(!t.textContent.trim()||t.closest('defs,.sheet,.blmask,[data-nord]')||!titel&&t.closest('.hint:not([data-ka])'))continue;
  const tx=t.getAttribute('data-tx')||'',id=t.closest('[data-id]'),fest=!elev&&!!t.closest('.grip,[data-b2ed],[data-m2ed]')||!!(id&&gew.has(id.getAttribute('data-id')));let e=t,art=3,g;
  if(titel)art=1;else
  if(/^r:.*:name$/.test(tx)||t.hasAttribute('data-w50raum')||t.hasAttribute('data-pnr')||t.hasAttribute('data-plparznr')||t.previousElementSibling&&(g=t.parentNode)!==svg&&g.querySelector(':scope>[data-tx^="r:"]')){art=0;if(t.parentNode!==svg&&t.parentNode.querySelector(':scope>[data-tx$=":name"]')&&!t.parentNode.hasAttribute('data-id'))e=t.parentNode}
  else if(g=t.closest(KETTE)){e=g;art=1}
  else if(t.hasAttribute('data-mz')&&(g=id||t.parentNode)!==svg){e=g;art=1}
  else if(t.getAttribute('data-avtxt')==='str')art=1;
  else if(g=t.closest('[data-aufbau]')){e=g;art=4}// Schichtaufbau: Hilfstext
  else if(elev&&t.parentNode===svg&&zeichen(t).length)art=2;// Geschosskote
  else if(!id&&(g=t.parentNode)!==svg&&g.childElementCount<12&&!g.querySelector('[data-id],g'))e=g;// Kote mit ihrem Zeichen
  let u=E.get(e);if(!u)E.set(e,u={e,art,T:[],fest,key:(e.getAttribute('data-ak')||e.getAttribute('data-iakey')||e.getAttribute('data-id')||'')+'|'+t.textContent+'|'+tx});u.fest=u.fest||fest;u.T.push(t)}
 const L=[...E.values()];for(const u of L){u.Q=u.T.map(t=>{const q=punkte(t);if(q)q.mz=+t.getAttribute('data-mz')||0;return q}).filter(Boolean);u.lang=u.Q.reduce((a,q)=>a+q.mz,0)}
 L.sort((a,b)=>(b.fest-a.fest)||a.art-b.art||b.lang-a.lang);
 const da=[];for(const u of L){if(!u.Q.length)continue;const war=alt.has(u.key),f=war?1.15:1;let weg=false;
  if(!u.fest){weg=u.Q.some(q=>q.fs<KLEIN*f)||s>1&&(u.art>0||elev)||u.art===4;
   if(!weg&&u.art===1&&u.Q[0].mz)weg=u.Q.filter(q=>q.l*f>q.mz*2).length>u.Q.length/2;// die meisten Zahlen passen nicht in ihr Feld
   if(!weg&&u.art===0&&vm==='plan'){const n=u.e.matches('[data-tx]')?u.e:u.e.querySelector('[data-tx$=":name"]'),r=n&&C.M.rooms.find(r=>'r:'+r.id+':name'===n.getAttribute('data-tx'));
    if(r){const x=r.poly.map(p=>C.W2S(p)),b=Math.max(...x.map(p=>p[0]))-Math.min(...x.map(p=>p[0]));weg=Math.max(...u.Q.map(q=>q.l))*f>b}}
   if(!weg)weg=u.Q.some(q=>da.some(d=>stoesst(q,d,f)));
   if(!weg&&u.art===1)weg=u.Q.some((q,i)=>u.Q.some((d,k)=>k<i&&stoesst(q,d,f*.85)))}
  if(!weg){da.push(...u.Q);continue}
  neu.add(u.key);const el=u.e.hasAttribute('data-id')&&!/^(dim|smass)$/.test(C.kindOf(u.e.getAttribute('data-id')))?u.T:[u.e];for(const x of el){x.setAttribute('data-lesb','weg');x.style.display='none';const v=x.previousElementSibling;if(v&&(v.hasAttribute('data-fahner')||v.hasAttribute('data-fahne')))v.style.display='none';if(elev&&x.parentNode===svg)for(const z of zeichen(x))z.style.display='none'}}
 if(elev&&s>1)for(const g of svg.querySelectorAll('[data-hkette],[data-fassmass],[data-ivhl]'))g.style.display='none';
 WEG.set(vm,neu)}
const an=()=>{try{lesbar(C.viewMode)}catch(e){console.warn('lesbar',e)}};
// ganz zuletzt, nach allen anderen Nachbearbeitungen
H.start.push(()=>setTimeout(()=>{H.planPost.push(an);H.elevAfter.push(an);if(H.view){const i=H.view.length;for(let k=0;k<i;k++){const f=H.view[k];H.view[k]=vm=>{const r=f(vm);if(r&&vm==='sit')an();return r}}}},0));
C.lesbar={stufe:()=>ST[C.viewMode]||0,GRENZE};
