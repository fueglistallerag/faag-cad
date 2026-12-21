// Stand der Version unten rechts in der Statusleiste (Christian 21.12.2026: «Versionsnummer»).
// Bei jedem Aufspielen auf main nachführen (Datum Zeit, Kurzname).
export const VERSION='21.12.2026 16:00';
function setzen(){const b=document.getElementById('stbar');if(!b)return false;let s=document.getElementById('bzver');
 if(!s){s=document.createElement('span');s.id='bzver';s.style.cssText='margin-left:auto;padding:0 8px;font-size:11px;line-height:22px;color:#6b7280;white-space:nowrap';b.appendChild(s)}
 s.textContent='Stand '+VERSION;s.title='Version vom '+VERSION+'. Steht hier ein älterer Stand: Strg+F5 drücken.';return true}
window.BZ_VERSION=VERSION;
const t=setInterval(()=>{if(setzen()){clearInterval(t);new MutationObserver(()=>{if(!document.getElementById('bzver'))setzen()}).observe(document.getElementById('stbar'),{childList:true})}},300);
