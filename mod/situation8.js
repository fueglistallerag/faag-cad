// mod:situation8 – Situation zuoberst (Christian 22.12.2026: «wenn wir ein neues Projekt haben, startet dies entweder in der Akquise
// und von dort kommen Daten oder wir starten in der Situation und legen mal die Parameter fest mit Grenzabstand, Gewässer, Strassen,
// Höhenlinien, Ausrichtung etc. daher müsste Situation zuoberst sein, vor den Grundrissen»).
// 1. Linke Liste: Gruppe «Situation» steht vor «Grundrisse».
// 2. Ein Projekt ohne gezeichnete Wände (neu, leer) öffnet in der Situation.
const C=window.CAD,H=C.HOOKS;
function vorne(){const t=document.getElementById('pbtree');if(!t)return;const s=t.querySelector(':scope>[data-g="sit"]');if(s&&t.firstElementChild!==s)t.insertBefore(s,t.firstElementChild)}
const leer=()=>!(C.M&&(C.M.walls||[]).length)&&!(C.M&&C.M.store&&(C.M.store.walls||[]).length);
function zurSituation(){if(localStorage.getItem('bzcad-kein-sitstart')==='1'||!leer()||!C.GEL||!C.GEL.openSit||C.viewMode==='sit')return;C.GEL.openSit()}
H.start.push(()=>{const t=document.getElementById('pbtree');if(t){new MutationObserver(vorne).observe(t,{childList:true});vorne()}
 setTimeout(zurSituation,300);
 const p=document.getElementById('proj');if(p)p.addEventListener('change',()=>setTimeout(zurSituation,0))});
C.situation8={vorne,zurSituation};
