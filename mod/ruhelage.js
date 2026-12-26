// mod:ruhelage – Masszahlen, Türgrössen und Raumstempel bleiben beim Zoomen und Verschieben am gleichen Ort
// (Christian 25.12.2026: «Wieso verschiebt sich so viel, wenn ich nur ein Mal mit der Maus scrolle?»).
//  · Der freie Platz wird einmal je Stand des Geschosses und Massstab gesucht und in Metern bzw. Schriftgrössen gemerkt. Zoomen und Verschieben
//    setzen nur noch die gemerkte Lage (schneller, und Bildschirm, Planblatt und PDF sind gleich).
//  · Ist die Schrift am Bildschirm grösser als auf dem Papier (weit weg) oder fehlen Angaben, wird die Lage einmal unsichtbar in der
//    Auflösung des Planblatts gerechnet (4 Bildpunkte je mm), nicht mit der vergrösserten Schrift.
//  · Beim Ziehen gilt die gemerkte Lage nur, wo sich nichts bewegt hat; neu gerechnet wird beim Loslassen (commit).
const C=window.CAD,H=C.HOOKS,LK=4;
const LAGEN=new Map();let probe=false;
// Bildpunkte im Verhältnis zum Planblatt: feste Abstände der Platzsuche wachsen mit, sonst fände sie je Zoom einen anderen Ort
const k=()=>C.ppmm()/LK;
const grob=()=>C.T(2.2)<7;// kleinste Schrift am Bildschirm greift
const bewegt=()=>!!(C.drag||C.preview);
const key=()=>[C.M.cur,C.scale,C.VROT||0,C.M.pv,C.M.av,!!C.blatt,!!C.chains,!!C.fbs].join('|');
// Was auf dem Geschoss steht, je Bild einmal: einige Module passen Bauteile nach dem Zeichnen ohne commit an (z. B. alte Symbole umwandeln)
let STAND='';const stand=()=>{const m=C.M,l=m.cur;return Object.values(m).map(L=>Array.isArray(L)&&L.length&&L[0]&&typeof L[0]==='object'?JSON.stringify(L.filter(e=>e&&e.lv===l),(n,v)=>typeof v==='string'&&v.length>500?v.length:v):'').join('')};
function eintrag(neu){const s=key();let e=LAGEN.get(s);if(e&&(e.M!==C.M||e.ver!==C.VER||e.stand!==STAND)){LAGEN.delete(s);e=null}
 if(!e&&neu){e={M:C.M,ver:C.VER,stand:STAND};if(LAGEN.size>40)LAGEN.clear();LAGEN.set(s,e)}return e||null}
const lesen=was=>{const e=eintrag(false);return e&&e[was]||null};
// nur merken, was in richtiger Schriftgrösse und in Ruhe gerechnet wurde
const merken=(was,v)=>{if(bewegt()||grob()&&!probe)return;eintrag(true)[was]=v};
// vor dem Zeichnen: weit weg und noch keine Lage bekannt → einmal in der Auflösung des Planblatts rechnen
function vorher(zeichnen){if(probe||C.viewMode!=='plan')return;if(!bewegt())STAND=stand();if(bewegt()||!grob()||lesen('fertig')||!C.svg.clientWidth)return;const v=C.pv,a=[v.cx,v.cy,v.s];probe=true;
 try{v.s=LK*1000/C.scale;zeichnen();merken('fertig',true)}catch(e){console.warn('ruhelage',e)}finally{probe=false;[v.cx,v.cy,v.s]=a}}
C.ruhelage={k,grob,lesen,merken,vorher,bewegt,get probe(){return probe},leeren:()=>LAGEN.clear()};
