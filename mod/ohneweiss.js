// mod:ohneweiss – Kein weisser Hof um Texte und Masszahlen (Christian 25.12.2026, Probeausdruck 1:50: «ohne Weiss»).
// Der weisse Rand (stroke="#fff" + paint-order) löschte Wände, Linien und sogar die Nachbarzeilen mehrzeiliger Bauteiltexte.
// Läuft als letzte Nachbearbeitung in Grundriss, Schnitt und Fassade (nach mod/masszahl). Platz schaffen die Module selbst
// (mod/masszahl schiebt Zahlen an freie Stellen, mod/ug6 stempelFrei die Raumstempel).
const C=window.CAD,H=C.HOOKS;
const BILDSCHIRM=/#0a84ff|#e8590c|var\(--sel|var\(--acc/i,WEISS=/^(#fff|#ffffff|white|var\(--panel\))$/i;
function ohne(root){root=root||C.svg;if(!root)return 0;let n=0;
 for(const t of root.querySelectorAll('text[stroke],tspan[stroke]')){if(!WEISS.test(t.getAttribute('stroke')||'')||t.closest('.hint,.grip,.hgm,[data-hit]')||BILDSCHIRM.test(t.getAttribute('fill')||''))continue;// Hilfen nur am Bildschirm (blau/orange) behalten ihren Rand, sie werden nie gedruckt
  for(const a of ['stroke','stroke-width','stroke-linejoin','paint-order'])t.removeAttribute(a);t.removeAttribute('data-mzhof');n++}
 return n}
H.start.push(()=>{H.planPost=H.planPost||[];H.planPost.push(()=>{try{ohne()}catch(e){console.warn('ohneweiss',e)}});
 H.elevAfter=H.elevAfter||[];H.elevAfter.push(()=>{try{ohne()}catch(e){console.warn('ohneweiss',e)}})});
C.ohneweiss={ohne};
