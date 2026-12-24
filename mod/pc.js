// mod:pc – polygon-clipping einmal laden, für alle Module (24.12.2026).
// Als gewöhnliches Skript statt mit «new Function»: Im BAUZENTRO verbietet die Sicherheitsregel (CSP ohne unsafe-eval) das Ausführen
// von Text. Dort fehlten darum exakte Räume (Treppenstufen an schiefen Wänden), Decken, Fugen und Hüllen, auf GitHub nicht.
let P=null;
export function pcHolen(){return P||(P=new Promise(ok=>{const g=()=>window.polygonClipping&&window.polygonClipping.union?window.polygonClipping:null;if(g())return ok(g());
 const s=document.createElement('script');s.src=new URL('./polygon-clipping.min.js',import.meta.url).href;s.onload=()=>ok(g());s.onerror=()=>{console.warn('polygon-clipping nicht geladen');ok(null)};document.head.appendChild(s)}))}
