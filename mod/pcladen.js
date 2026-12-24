// polygon-clipping laden, ohne eval (Christian 24.12.2026, 911 aus BAUZENTRO: Autos und Zacken in der Situation).
// Vorher holte jedes Modul den Text und führte ihn mit new Function aus. Die Sicherheitsregel von BAUZENTRO
// (CSP ohne 'unsafe-eval') verbietet das: polygon-clipping fehlte dort still, der Hausumriss fiel auf die
// einzelnen Wandstücke zurück, Autos in der Garage galten als «draussen». Jetzt einmal als <script> (script-src 'self').
let P=null;
export function pcLaden(){if(P)return P;P=new Promise(res=>{const da=()=>{const g=globalThis.polygonClipping;res(g&&(g.union?g:g.default&&g.default.union?g.default:null)||null)};
 if(globalThis.polygonClipping)return da();const s=document.createElement('script');s.src=new URL('./polygon-clipping.min.js',import.meta.url).href;s.async=true;s.onload=da;s.onerror=()=>res(null);document.head.appendChild(s)});return P}
