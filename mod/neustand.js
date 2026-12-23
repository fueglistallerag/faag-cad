// mod:neustand – ein offenes CAD merkt, wenn ein neuer Stand aufgespielt ist (Christian sah lange den alten Stand).
// Alle 3 Minuten (und beim Zurückkehren ins Fenster) wird mod/version.js frisch gelesen; ist VERSION neuer, erscheint oben
// «Neuer Stand … – Neu laden». Der Knopf speichert zuerst (Browser und BAUZENTRO), dann wird neu geladen.
const C=window.CAD;
let ZULETZT=0,GEZEIGT='';
async function pruefen(){if(Date.now()-ZULETZT<60000)return;ZULETZT=Date.now();
 let t='';try{const r=await fetch('mod/version.js?n='+Date.now(),{cache:'no-store'});if(!r.ok)return;t=await r.text()}catch(_){return}
 const m=t.match(/VERSION='([^']+)'/);if(!m)return;const neu=m[1],alt=window.BZ_VERSION||'';if(!alt||neu===alt||neu===GEZEIGT)return;GEZEIGT=neu;zeigen(neu)}
function zeigen(v){let d=document.getElementById('neustand');if(!d){d=document.createElement('div');d.id='neustand';document.body.appendChild(d)}
 d.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9999;background:#0a84ff;color:#fff;padding:7px 12px;border-radius:10px;box-shadow:0 4px 18px #0003;font:13px system-ui;display:flex;gap:10px;align-items:center';
 d.innerHTML='<span>Neuer Stand vom '+v.replace(/[<>&]/g,'')+' ist da.</span><button id="neustand_ok" style="background:#fff;color:#0a84ff;border:0;border-radius:7px;padding:4px 10px;font-weight:600;cursor:pointer">Speichern und neu laden</button><button id="neustand_x" title="Später" style="background:none;border:0;color:#fff;font-size:16px;cursor:pointer">×</button>';
 d.querySelector('#neustand_x').onclick=()=>d.remove();
 d.querySelector('#neustand_ok').onclick=async()=>{const b=d.querySelector('#neustand_ok');b.disabled=true;b.textContent='Speichert …';
  try{C.save&&C.save()}catch(_){}try{if(C.bzSpeicher&&C.bzSpeicher.aktiv)await C.bzSpeicher.jetzt()}catch(_){}try{C.zuletzt&&C.zuletzt.merken()}catch(_){}
  const u=new URL(location.href);u.searchParams.set('v',Date.now());location.replace(u.toString())}}
setTimeout(()=>{setInterval(pruefen,180000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pruefen()})},5000);
C.neustand={pruefen:()=>{ZULETZT=0;return pruefen()},zeigen};
