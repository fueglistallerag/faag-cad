// mod:pruef7 – Prüfliste ohne Flut (Christian 21.12.2026: «mit solch vielen Fehlern … sind die Fehler ein Witz und bringen gar nichts»).
// Gleiche Ursache = eine Meldung: Meldungen derselben Regel am selben Bauteil/Raum (Text gleich bis auf Zahlen) werden eine
// Meldung mit Anzahl; Listen derselben Art ohne Bauteil («Fehlt für die Baueingabe: …») werden eine Meldung mit allen Punkten.
// Doppelte Meldungen (gleicher Text, gleiches Bauteil) fallen weg. Läuft als erster HOOKS.chkFilter (vor dem Abhaken in mod/symbole3.js),
// damit Abhaken und «erledigt» die zusammengefasste Meldung treffen.
// Dazu (in anderen Dateien, markiert // mod:pruef7): Fugenplan-Meldungen nur bei offenem Fugenplan und eine je Raum, Felder genau
// (mod/fugen.js), «Beheben» in der Liste (mod/pruefung.js), Türanschlag auf der Aufschlagseite (index.html anschlag()),
// Revisionswolke um alles, was zum geänderten Bauteil gezeichnet ist (mod/freeze.js).
const C=window.CAD,H=C.HOOKS;H.chkFilter=H.chkFilter||[];
const ORD={f:0,w:1,i:2};
const norm=t=>String(t).replace(/[-+]?\d+(?:[.,']\d+)*/g,'#').replace(/\s+/g,' ').trim();
// «Präfix: Rest» – Präfix ohne Zahlen, Rest kurz (Listenpunkt)
const teile=t=>{const m=/^([^:]{4,60}): (.{1,70}?)\.?$/.exec(String(t));return m&&!/\d/.test(m[1])?[m[1],m[2]]:null};
function gruppieren(L){if(!Array.isArray(L)||L.length<2)return L;
 // 1) doppelt und gleiche Regel am selben Bauteil (nur Zahlen anders)
 const G=new Map(),out=[];
 for(const c of L){if(!c)continue;const k=c[0]+'|'+(c[2]||'')+'|'+norm(c[1]);const g=G.get(k);if(!g){const n={c,txt:new Set([c[1]])};G.set(k,n);out.push(n)}else g.txt.add(c[1])}
 let R=out.map(g=>{if(g.txt.size<2)return g.c;const c=g.c.slice();c[1]=String(c[1]).replace(/\.$/,'')+' (und '+(g.txt.size-1)+' weitere Stelle'+(g.txt.size>2?'n':'')+' gleicher Art).';return c});
 // 2) Listen derselben Art ohne Bauteil: ab 3 Punkten eine Meldung
 const P=new Map();R.forEach((c,i)=>{if(c[2])return;const t=teile(c[1]);if(!t)return;const k=c[0]+'|'+t[0];if(!P.has(k))P.set(k,[]);P.get(k).push([i,t[1]])});
 const weg=new Set();for(const [k,arr] of P){if(arr.length<3)continue;const [i0]=arr[0],c=R[i0].slice(),pre=teile(c[1])[0];
  c[1]=pre+': '+arr.map(a=>a[1]).join(', ')+' ('+arr.length+').';R[i0]=c;arr.slice(1).forEach(a=>weg.add(a[0]))}
 if(weg.size)R=R.filter((_,i)=>!weg.has(i));
 return R}
H.chkFilter.unshift(gruppieren);
C.pruef7={gruppieren,norm};
