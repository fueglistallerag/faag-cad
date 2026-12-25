// mod:aufbautext – Bodenaufbau im Schnitt als Text eintippen (Christian 25.12.2026: «Dort werde ich eigentlich gerade reinschreiben und den
// Unterlagsboden, Trittschalldämmung, Wärmedämmung rauslöschen und beim Zementüberzug einfach 3 cm anschreiben und dann sollte es eigentlich
// auch gerade im Plan anpassen»). Text «Boden …:» anklicken → Feld mit einer Zeile je Schicht (Name und mm), Zeile löschen = Schicht weg,
// Zeile dazu = neue Schicht. Übernehmen ändert den Typ im Projekt (mod/typen aufText), Schnitt, 3D und Mengen ziehen nach.
const C=window.CAD;
let ED=null;
function zu(){if(ED){ED.remove();ED=null}}
function auf(g,x,y){zu();const key=g.dataset.aufed||'';const li=+key.split(':')[1];if(!(li>=0))return;
 const tx=[...g.querySelectorAll('text')].map(t=>t.textContent),head=g.dataset.aufgilt?tx.shift():'';
 const d=document.createElement('div');d.id='aufEd';d.style.cssText=`position:fixed;left:${Math.min(x,innerWidth-330)}px;top:${Math.min(y,innerHeight-300)}px;z-index:60;background:#fff;border:1px solid #888;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.2);padding:8px;width:310px;font-size:12px`;
 d.innerHTML=`<b>${C.esc(head||'Boden')}</b><div style="color:#555;margin:2px 0 4px">Je Zeile Schicht und Stärke in mm. Zeile löschen = Schicht weg.</div><textarea rows="${Math.max(4,tx.length+1)}" style="width:100%;box-sizing:border-box;font:13px/1.35 ${C.FONT||'sans-serif'}">${C.esc(tx.join('\n'))}</textarea><div class="aufErr" style="color:#b00020;margin-top:3px"></div><div style="display:flex;gap:6px;justify-content:flex-end;margin-top:4px"><button class="ib" data-auf="nein">Abbrechen</button><button class="ib pri" data-auf="ja">Übernehmen</button></div>`;
 document.body.appendChild(d);ED=d;const ta=d.querySelector('textarea');ta.focus();
 const ok=()=>{const r=C.typen&&C.typen.aufText?C.typen.aufText(li,ta.value.split('\n'),tx):{err:'Typen fehlen.'};if(r.err){d.querySelector('.aufErr').textContent=r.err;return}zu();C.commit();C.say(r.msg)};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-auf]');if(!b)return;if(b.dataset.auf==='ja')ok();else zu()});
 ta.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();zu()}if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ok()}e.stopPropagation()})}
document.addEventListener('pointerdown',e=>{if(ED&&!ED.contains(e.target)&&!e.target.closest('[data-aufed]')){zu();return}const g=e.target.closest&&e.target.closest('[data-aufed]');if(!g||e.button!==0)return;
 e.stopImmediatePropagation();e.preventDefault();auf(g,e.clientX+8,e.clientY+8)},true);
C.aufbautext={auf,zu};
