// mod:badtrenn – Trennwand zwischen zwei Nasszellen per Rechtsklick (Christian 22.12.2026:
// «Auf beiden Seiten eine Vorwand, respektive ist das auch getrennt durch 2 Gipsständerwände … mit einem Rechtsklick»).
// Rechtsklick auf eine Wand › «Bad-Trennwand»:
//  · «Vorwand beidseitig»: die Wand bleibt, auf beiden Seiten kommt eine Gipsständer-Vorwand (Bürostandard 15 cm, mod/bad3),
//    Apparate auf beiden Seiten hängen an ihrer Vorwand.
//  · «Zwei Gipsständerwände»: die Wand wird durch zwei Gipsständerwände GSW 12.5 (Bürotyp GS12, mod/typen) mit
//    Installationsraum dazwischen ersetzt. Die Aussenflächen bleiben, wo sie waren (Räume behalten ihre Grösse);
//    ist die alte Wand dünner als 2 × 12.5 cm + 5 cm Installationsraum, wächst die Trennwand gleichmässig nach beiden Seiten
//    und die Apparate rücken mit. Massive Wand ersetzt → Hinweis, dass sie tragend sein kann (Entscheid Bauingenieur).
const C=window.CAD,H=C.HOOKS;
const r4=v=>Math.round(v*1e5)/1e5,add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const GS='GS12',GSD=.125,SPALT=.05;
const inPlan=()=>C.viewMode==='plan'||C.viewMode===undefined||C.viewMode==='grundriss';
const nm=s=>{const e=C.SYMB&&C.SYMB.entry&&C.SYMB.entry(s.s);return e&&e.name?e.name.split(/[,(]/)[0].trim():s.s};
function massiv(w){const t=C.WT&&C.WT[w.type];if(!t)return true;return t.gr!=='leicht'}

function beidseitig(w){if(!C.bad3)return;const a=C.bad3.vorwandAn(w,null,null,1),b=C.bad3.vorwandAn(w,null,null,-1);
 const n=[a,b].filter(Boolean).length;
 if(n===2)C.say('Bad-Trennwand: Vorwand auf beiden Seiten (je '+Math.round(C.bad3.VWD*100)+' cm Gipsständer), Apparate hängen an ihrer Vorwand.');
 return n}

function zweiStaender(w){const I=C.infC.get(w.id)||C.info(w);if(!I)return null;
 const dHi=Math.max(...I.d),dLo=Math.min(...I.d),T=dHi-dLo,mid=(dHi+dLo)/2;
 const tot=Math.max(T,2*GSD+SPALT),grow=(tot-T)/2;
 const wasMassiv=massiv(w);
 // Apparate je Seite merken (bevor die Wand wegfällt)
 const seiten={};for(const s of [1,-1]){const F=C.bad3?C.bad3.face(w,s):null;seiten[s]=F?C.bad3.appsAt(F).map(a=>a.s):[]}
 const mk=(s)=>{// Achse der neuen GSW: Aussenfläche auf Seite s (um grow nach aussen), Wand 12.5 cm nach innen
  const off=mid+s*(tot/2-GSD/2);const P=mul(I.n,off);
  const v={id:C.nid('W'),lv:w.lv,a:add(I.a,P).map(r4),b:add(I.a,add(P,mul(I.u,I.L))).map(r4),type:GS,bt:{von:w.id}};
  if(w.h)v.h=w.h;if(w.phase)v.phase=w.phase;return v};
 // Achse von w kann versetzt sein (Bezugslinie): I.a liegt auf der Achse, d sind Abstände der Flächen zur Achse
C.select(null);/* gewählte alte Wand verschwindet */
 const i=C.M.walls.indexOf(w);const v1=mk(1);C.M.walls.splice(i,1,v1);const v2=mk(-1);C.M.walls.splice(i+1,0,v2);// nid erst nach dem Einfügen (sonst gleiche ID)
 // Öffnungen in der alten Wand (Türen) auf die erste neue Wand
 for(const o of C.M.open||[])if(o.wall===w.id)o.wall=v1.id;
 let n=0;if(grow>1e-4)for(const s of [1,-1])for(const sy of seiten[s]){sy.p=add(sy.p,mul(I.n,s*grow)).map(r4);n++}
 C.commit();C.select(v1.id);
 C.say('Bad-Trennwand: zwei Gipsständerwände GSW 12.5 mit '+Math.round((tot-2*GSD)*1000)/10+' cm Installationsraum'+
  (grow>1e-4?' – Trennwand '+Math.round(grow*2000)/10+' cm dicker, '+n+' Apparat'+(n===1?'':'e')+' mitgerückt':'')+'.'+
  (wasMassiv?' Achtung: die ersetzte Wand war massiv und kann tragend sein – das entscheidet der Bauingenieur.':''));
 return[v1,v2]}

H.ctx.push((el,id,p)=>{if(!el||!id||C.kindOf(id)!=='wall'||!inPlan()||el.vw||el.arc)return null;
 return[{t:'Bad-Trennwand: Vorwand beidseitig (15 cm)',f:()=>beidseitig(el)},
        {t:'Bad-Trennwand: zwei Gipsständerwände',f:()=>zweiStaender(el)}]});
C.badtrenn={beidseitig,zweiStaender};
