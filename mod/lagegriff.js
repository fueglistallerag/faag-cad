// mod:lagegriff – Haus in der Situation direkt drehen und schieben (Christian 22.12.2026: «Im Panel steht per Winkel drin, das sehe ich
// auch nicht. Pfeiltasten schieben sehe ich auch nicht.»). Haus in der Situation anklicken: Drehgriff ⟳ in der Mitte des Hauses (ziehen = drehen,
// rastet parallel zu Grenzabstandslinie und Parzellengrenze ein, Shift = ganze Grad), daneben ein Kästchen mit eintippbarem Winkel und
// dem Hinweis fürs Verschieben (Haus ziehen fängt an Grenzabstand und Grenze, Pfeiltasten 1 cm / Shift 10 cm).
// Gedreht wird wie im Panel «Lage drehen °» (C.GEL.lageSetzen): das Haus bleibt im Modell, Parzelle und Umgebung drehen darunter.
const C=window.CAD,H=C.HOOKS;
const $=s=>document.querySelector(s);
let SEL=false,ROT=null;
const GEL=()=>C.GEL;
const cen=P=>{const n=P.length||1;return[P.reduce((s,q)=>s+q[0],0)/n,P.reduce((s,q)=>s+q[1],0)/n]};
function hull(){try{const U=GEL().umriss();if(U&&U.length)return U.map(pg=>pg[0]).flat()}catch(e){}return GEL().footHull()}
function scr(p){const s=C.W2S(p),r=C.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]}
function lage(){const P=hull();if(!P||P.length<3)return null;const S=P.map(scr),c=scr(cen(P));const y0=Math.min(...S.map(q=>q[1])),x1=Math.max(...S.map(q=>q[0])),y1=Math.max(...S.map(q=>q[1]));return{c,top:y0,right:x1,bottom:y1}}
// Winkel (Grad, 0…180) aller Ziellinien, für das Einrasten beim Drehen
function zielWinkel(){const L=(C.ausrichten&&C.ausrichten.ziele&&C.ausrichten.ziele())||[];return L.filter(z=>/Grenzabstand|Parzellengrenze/.test(z.art)).map(z=>{const a=scr(z.a),b=scr(z.b);return Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI})}
function hausWinkel(){const P=hull();if(!P||P.length<2)return[];const out=[];for(let i=0;i<P.length;i++){const a=scr(P[i]),b=scr(P[(i+1)%P.length]);if(Math.hypot(b[0]-a[0],b[1]-a[1])>8)out.push(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI)}return out}
const setW=w=>{const d=w-GEL().lageW();if(Math.abs(d)>1e-9)GEL().siteRot(d)};// ohne commit (beim Ziehen), commit beim Loslassen
const m90=x=>{let v=((x%90)+90)%90;if(v>45)v-=90;return v};
function zeigen(){let k=$('#lgKnopf'),b=$('#lgBox');const on=SEL&&C.viewMode==='sit'&&C.tool==='sel'&&!(C.ausrichten&&C.ausrichten.aktiv);
 if(!on){if(k)k.remove();if(b)b.remove();return}
 const L=lage();if(!L){if(k)k.remove();if(b)b.remove();return}
 if(!k){k=document.createElement('div');k.id='lgKnopf';k.title='Ziehen: Haus drehen (rastet parallel zu Grenzabstand und Grenze ein, Shift = ganze Grad)';k.textContent='⟳';document.body.appendChild(k);k.addEventListener('pointerdown',rotStart)}
 if(!b){b=document.createElement('div');b.id='lgBox';b.innerHTML=`<b>Lage des Hauses</b><label>Drehen <input id="lgWinkel" type="number" step="0.1"> °</label><div class="h">⟳ ziehen: drehen · Haus ziehen: verschieben, fängt an Grenzabstand und Grenze · Pfeiltasten 1 cm, Shift 10 cm · Rechtsklick auf eine Hausseite: an Linie ausrichten</div>`;document.body.appendChild(b);
  const w=b.querySelector('#lgWinkel');w.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){GEL().lageSetzen(w.value);w.select();zeigen()}if(e.key==='Escape')w.blur()});w.addEventListener('change',()=>{GEL().lageSetzen(w.value);zeigen()});b.addEventListener('pointerdown',e=>e.stopPropagation())}
 k.style.left=(L.c[0]-14)+'px';k.style.top=(L.c[1]-14)+'px';/* in der Mitte wie bei allen Elementen (Christian 26.12.2026) */
 const r=C.svg.getBoundingClientRect();let bx=L.right+18,by=L.c[1]-40;if(bx+250>r.right)bx=Math.max(r.left+6,L.c[0]-125),by=L.bottom+14;b.style.left=bx+'px';b.style.top=Math.min(Math.max(by,r.top+4),r.bottom-120)+'px';
 const w=b.querySelector('#lgWinkel');if(document.activeElement!==w)w.value=GEL().lageW().toFixed(2)}
function rotStart(e){e.preventDefault();e.stopPropagation();const ae=document.activeElement;if(ae&&ae.blur)ae.blur();const L=lage();if(!L)return;ROT={c:L.c,a0:null,w0:GEL().lageW(),s:null,ziel:zielWinkel(),moved:false};
 const mv=ev=>rotMove(ev),up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);const R=ROT;ROT=null;if(R&&R.moved){C.commit();C.say('Haus gedreht: '+GEL().lageW().toFixed(2)+'°'+(R.fang?' · parallel zur '+R.fang:'')+'.')}zeigen()};
 window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up)}
function rotMove(e){if(!ROT)return;if(ROT.a0==null){const x=e.clientX-ROT.c[0],y=e.clientY-ROT.c[1];if(Math.hypot(x,y)<24)return;ROT.a0=Math.atan2(y,x)*180/Math.PI}let a=Math.atan2(e.clientY-ROT.c[1],e.clientX-ROT.c[0])*180/Math.PI,d=a-ROT.a0;while(d>180)d-=360;while(d<-180)d+=360;
 // Richtung am Bildschirm einmal bestimmen: 1° Drehung und schauen, wohin die Hausseite wandert
 if(ROT.s==null){const rel=()=>{const z=zielWinkel(),h=hausWinkel();return z.length&&h.length?h[0]-z[0]:h[0]||0};const h0=rel();setW(ROT.w0+1);const h1=rel();setW(ROT.w0);let dd=(h1-h0);while(dd>180)dd-=360;while(dd<-180)dd+=360;ROT.s=dd>=0?1:-1}
 let w=ROT.w0+ROT.s*d;w=e.shiftKey?Math.round(w):Math.round(w*10)/10;ROT.fang=null;
 // Einrasten: eine Hausseite parallel zu einer Ziellinie (±0.8° am Bildschirm)
 if(!e.shiftKey&&ROT.ziel.length){setW(w);const hw=hausWinkel(),ZW=zielWinkel();let best=null;for(const z of ZW)for(const h of hw){const x=m90(z-h);if(Math.abs(x)<0.8&&(!best||Math.abs(x)<Math.abs(best)))best=x}
  if(best!=null){w=w+ROT.s*best;ROT.fang='Grenze / Grenzabstandslinie'}}
 setW(w);ROT.moved=true;C.renderPlan();zeigen();C.say('Drehen: '+GEL().lageW().toFixed(2)+'°'+(ROT.fang?' · parallel':''))}
// Haus anklicken wählt es; Klick daneben hebt die Wahl auf
H.down.unshift((e,p)=>{if(C.viewMode!=='sit'||e.button!==0)return false;const t=e.target;SEL=!!(t&&t.closest&&t.closest('[data-sgeb]'));setTimeout(zeigen,0);return false});
H.refresh.push(()=>setTimeout(zeigen,0));
const zoomRefresh=()=>{if(SEL)requestAnimationFrame(zeigen)};
window.addEventListener('resize',zoomRefresh);document.addEventListener('wheel',zoomRefresh,{passive:true});document.addEventListener('pointerup',zoomRefresh,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SEL&&!(document.activeElement&&document.activeElement.id==='lgWinkel')){SEL=false;zeigen()}if(SEL&&/^Arrow/.test(e.key))setTimeout(zeigen,0)});
document.head.insertAdjacentHTML('beforeend',`<style>
#lgKnopf{position:fixed;z-index:40;width:28px;height:28px;border-radius:50%;background:#1f5fbf;color:#fff;font:600 17px/28px system-ui;text-align:center;cursor:grab;box-shadow:0 2px 6px rgba(0,0,0,.25);user-select:none;touch-action:none}
#lgKnopf:active{cursor:grabbing}
#lgBox{position:fixed;z-index:40;width:240px;background:#fff;border:1px solid #cfd8e6;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.14);padding:6px 8px;font-size:12px;line-height:1.35}
#lgBox label{display:flex;align-items:center;gap:6px;margin:4px 0}#lgBox input{width:80px;padding:2px 4px;border:1px solid #cfd5dd;border-radius:4px}
#lgBox .h{color:#5b6470;font-size:11px}
</style>`);
C.lagegriff={get sel(){return SEL},set sel(v){SEL=!!v;zeigen()},zeigen};
