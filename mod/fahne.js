// mod:fahne – Raumstempel und Masszahlen mit Verbindungslinie (Christian 23.12.2026: «Raummasse und Raumbezeichnungen
// können auch mit einer Verbindungslinie nach aussen gesetzt werden»).
//  · Passt der Stempel nicht in den Raum, setzt ihn mod/ug6.js (stempelFrei) neben das Haus; Punkt im Raum und Linie zeigen, wozu er gehört.
//  · Passt eine Zahl nicht in ihr Feld, setzt sie mod/masszahl.js (ordnen) daneben, ebenfalls mit Linie.
//  · Beides lässt sich ziehen. Gespeichert wird der Abstand in Metern, so geht die Lage mit Raum und Wand mit:
//    Raum r.stpl = [dx,dy] ab Raummitte, Zahl M.zahl['Geschoss|Kette|Feld'] = [dx,dy] ab Mitte des Feldes.
//  · Rechtsklick: zurück auf automatisch.
const C=window.CAD,H=C.HOOKS,NS='http://www.w3.org/2000/svg';
H.ctx=H.ctx||[];H.ctxLeer=H.ctxLeer||[];
const r4=v=>+v.toFixed(4);
// Abstand in Metern ↔ Bildpunkte (auch im gedrehten Plan)
const px=d=>{const a=C.W2S([0,0]),b=C.W2S(d);return[b[0]-a[0],b[1]-a[1]]},welt=(dx,dy)=>{const a=C.S2W(0,0),b=C.S2W(dx,dy);return[b[0]-a[0],b[1]-a[1]]};

/* ---------- Verbindungslinie ---------- */
// von p zum nächsten Punkt des Kastens b (Bildpunkte), mit punkt = Punkt am Anfang
function linie(p,b,punkt){const q=[Math.max(b.x0,Math.min(b.x1,p[0])),Math.max(b.y0,Math.min(b.y1,p[1]))],g=document.createElementNS(NS,'g');g.setAttribute('data-fahne','1');g.setAttribute('pointer-events','none');
 g.innerHTML=`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#111" stroke-width="${C.lw(.13)}"/>`+(punkt?`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${Math.max(1.5,C.T(.5)).toFixed(1)}" fill="#111"/>`:'');return g}

/* ---------- Raumstempel nach aussen ---------- */
// Nächste freie Stelle neben dem Haus: ausserhalb aller Räume, keine Linie, kein Text, kein anderer Stempel. A = Punkt im Raum, w/h = Grösse des Stempels
const WEIT=130,LANG=30;// mm auf dem Papier: Suchkreis, längste Linie (oder 5 m)
function aussen(A,w,h,{raeume,eigen,linien,belegt,R}){const mm=C.ppmm(),st=3*mm,S=C.blatt&&C.SHEET;
 const im=q=>raeume.some(P=>C.inPoly(q,P));
 const ok=c=>{if(S&&(c.x0<S.x+25*mm||c.x1>S.x+S.w-15*mm||c.y0<S.y+15*mm||c.y1>S.y+S.h-75*mm))return false;
  for(const x of [c.x0,(c.x0+c.x1)/2,c.x1])for(const y of [c.y0,(c.y0+c.y1)/2,c.y1])if(im([x,y]))return false;
  return!belegt.some(b=>c.x0<b.x1+3&&c.x1>b.x0-3&&c.y0<b.y1+3&&c.y1>b.y0-3)&&!linien(c)};
 let best=null,bis=WEIT*mm;for(let r=st;r<=bis;r+=st){const n=Math.max(12,Math.round(2*Math.PI*r/st/2));
  for(let k=0;k<n;k++){const a=k/n*2*Math.PI,cx=A[0]+Math.cos(a)*(r+w/2),cy=A[1]+Math.sin(a)*(r+h/2),c={x0:cx-w/2,y0:cy-h/2,x1:cx+w/2,y1:cy+h/2};if(!ok(c))continue;
   const q=[Math.max(c.x0,Math.min(c.x1,A[0])),Math.max(c.y0,Math.min(c.y1,A[1]))],l=Math.hypot(q[0]-A[0],q[1]-A[1])||1,u=[(q[0]-A[0])/l,(q[1]-A[1])/l];
   // die Linie geht nur durch den eigenen Raum und die Fassade, nie durch andere Räume, und bleibt kurz (Plankontrolle 24.12.2026)
   if(eigen){let quer=l>LANG*mm&&l>5*C.pv.s;for(let s=2*mm;s<l&&!quer;s+=.3*mm){const z=[A[0]+u[0]*s,A[1]+u[1]*s];quer=raeume.some(P=>P!==eigen&&C.inPoly(z,P))}if(quer)continue}
   const v=l+(R?C.masszahl.treffer(R,[(A[0]+q[0])/2,(A[1]+q[1])/2],u[0],u[1],l/2,1,true)*4*mm:0);// möglichst kurz und nicht durch Texte
   if(!best||v<best.v)best={v,c}}
  if(best)bis=Math.min(bis,best.v+st)}
 return best&&best.c}

/* ---------- Zahl: Schlüssel und feste Lage ---------- */
function gruppe(t){return t.closest('[data-iakey],[data-ak],[data-id]')}
function schluessel(t){const g=gruppe(t);if(!g)return null;const k=g.getAttribute('data-iakey')||g.getAttribute('data-ak')||g.getAttribute('data-id'),i=[...g.querySelectorAll('text[data-mz]')].findIndex(x=>x.getAttribute('data-mzi')===t.getAttribute('data-mzi')&&x.hasAttribute('data-mzi')||x===t);return C.M.cur+'|'+k+'|'+i}
const fest=t=>C.M&&C.M.zahl?C.M.zahl[schluessel(t)]:null;
function zahlSetz(k,v){const o=Object.assign({},C.M.zahl);if(v)o[k]=v;else delete o[k];if(Object.keys(o).length)C.M.zahl=o;else delete C.M.zahl}

/* ---------- Ziehen ---------- */
let P=null,WIEDER=false,RT=null;
const imPlan=()=>C.viewMode==='plan'&&!C.inVP&&C.tool==='sel';
const trans=t=>{const m=/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)/.exec(t.getAttribute('transform')||'');return m?[+m[1],+m[2]]:[0,0]};
const stempelVon=r=>{const n=C.svg.querySelector(`[data-tx="r:${CSS.escape(r.id)}:name"]`);if(!n)return null;const g=n.closest('g[pointer-events="none"]');return g&&g.contains(n)&&g!==C.svg&&!g.querySelector('[data-id]')?g:n};
const zahlBei=e=>{const t=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.tagName==='text'||x.tagName==='tspan'),z=t&&t.closest('text[data-mz]');return z&&C.svg.contains(z)&&!z.closest('.hint,defs')&&gruppe(z)?z:null};
function stempelBei(e){for(const r of C.M.rooms){if(r.lv!==C.M.cur)continue;const g=stempelVon(r);if(!g||g.closest('[data-id]'))continue;const b=g.getBoundingClientRect();if(b.width&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)return{r,g}}return null}
// Der Klick gilt weiterhin dem Text (eintippen) oder dem Raum: erst wer zieht, verschiebt. Darum hier merken und den Klick beim Loslassen nachholen.
window.addEventListener('pointerdown',e=>{if(WIEDER)return;P=RT=null;if(!C.svg||!C.svg.contains(e.target)||!imPlan())return;if(e.button===2){const z=zahlBei(e);RT=z&&schluessel(z);return}if(e.button!==0||e.shiftKey||C.preview||C.drag||e.target.closest('[data-hgm],[data-t3],[data-grip],[data-ed],[data-b2ed],[data-m2ed],[data-amed]')||document.activeElement&&document.activeElement.matches('input,textarea,select')&&document.activeElement.closest('#plan'))return;
 const z=e.target.closest('text[data-mz]')&&zahlBei(e);let x=null;if(z){const k=schluessel(z),mid=z.hasAttribute('data-mzm')?z.getAttribute('data-mzm').split(',').map(Number):trans(z),q=trans(z);if(k)x={k,d0:[q[0]-mid[0],q[1]-mid[1]]}}
 else{const d=e.target.closest('[data-id]');if(d&&C.kindOf(d.getAttribute('data-id'))!=='room'||e.target.closest('.grip'))return;const s=stempelBei(e);if(s){const b=s.g.getBoundingClientRect(),o=C.svg.getBoundingClientRect(),m=C.W2S(C.labelPt(s.r.poly));x={r:s.r,d0:[(b.left+b.right)/2-o.left-m[0],(b.top+b.bottom)/2-o.top-m[1]]}}}
 if(!x)return;P=Object.assign(x,{x:e.clientX,y:e.clientY,ziel:e.target,init:{zeit:e.timeStamp,bubbles:true,cancelable:true,composed:true,clientX:e.clientX,clientY:e.clientY,button:0,buttons:1,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,detail:e.detail}});
 e.stopImmediatePropagation();e.preventDefault()},true);
window.addEventListener('pointermove',e=>{if(!P)return;if(!(e.buttons&1)){P=null;return}const dx=e.clientX-P.x,dy=e.clientY-P.y;if(!P.mv&&Math.hypot(dx,dy)<4)return;P.mv=true;
 const v=welt(P.d0[0]+dx,P.d0[1]+dy).map(r4);if(P.r)P.r.stpl=v;else zahlSetz(P.k,v);C.renderPlan()},true);
window.addEventListener('pointerup',e=>{const p=P;if(!p)return;P=null;if(p.mv){e.stopImmediatePropagation();const kurz=p.k&&Math.hypot(...px(C.M.zahl[p.k]))<C.T(.8);if(kurz)zahlSetz(p.k,null);C.commit();C.say(kurz?'Masszahl wieder automatisch.':(p.r?'Raumstempel':'Masszahl')+' verschoben. Rechtsklick holt die automatische Lage zurück.');return}
 WIEDER=true;try{(p.ziel.isConnected?p.ziel:C.svg).dispatchEvent(Object.defineProperty(new PointerEvent('pointerdown',p.init),'timeStamp',{value:p.init.zeit}))}finally{WIEDER=false}},true);

/* ---------- Zurück auf automatisch ---------- */
const zMenu=()=>{const k=RT;return k&&C.M.zahl&&C.M.zahl[k]?[{t:'Masszahl: Lage automatisch',f(){zahlSetz(k,null);C.commit();C.say('Masszahl wieder automatisch.')}}]:[]};
H.ctx.push((el,id)=>{const L=zMenu();if(el&&el.stpl&&C.kindOf(id)==='room')L.push({t:'Raumstempel: Lage automatisch',f(){delete el.stpl;C.commit();C.say('Raumstempel wieder automatisch.')}});return L});
H.ctxLeer.push(zMenu);
C.fahne={linie,aussen,fest,px,welt};
