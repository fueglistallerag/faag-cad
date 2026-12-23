// Stand der Version oben beim Logo (Christian 21.12.2026: «Versionsnummer»). In der Statusleiste war kein Platz.
// Bei jedem Aufspielen auf main nachführen (Datum Zeit).
export const VERSION='23.12.2026 07:38';
function setzen(){const b=document.querySelector('header .brand');if(!b)return false;let s=document.getElementById('bzver');
 if(!s){s=document.createElement('small');s.id='bzver';s.style.cssText='display:block;font-size:10px;font-weight:400;color:#6b7280;white-space:nowrap;letter-spacing:0';b.appendChild(s)}
 s.textContent='Stand '+VERSION;s.title='Version vom '+VERSION+'. Steht hier ein älterer Stand: Strg+F5 drücken.';return true}
window.BZ_VERSION=VERSION;
const t=setInterval(()=>{if(setzen()){clearInterval(t);new MutationObserver(()=>{if(!document.getElementById('bzver'))setzen()}).observe(document.querySelector('header'),{childList:true,subtree:true})}},300);
