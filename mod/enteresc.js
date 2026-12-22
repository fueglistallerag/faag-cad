// mod:enteresc – Enter und Esc beim Zeichnen wie in Revit (Christian 22.12.2026):
//  Enter beendet den laufenden Zug (Wandkette, Linie …), das Werkzeug bleibt mit denselben Einstellungen, der nächste Klick beginnt neu.
//  Esc einmal beendet ebenfalls nur den Zug, nochmals Esc verlässt das Werkzeug. Enter ohne Werkzeug holt das letzte zurück (mod/bedienung2).
//  Ein eingetipptes Mass bestätigt Enter wie bisher zuerst (das Eingabefeld fängt die Taste selbst ab).
const C=window.CAD;
const ZUG=new Set(['wall','freiform','gelaender','gelbau','rail']);
const busy=()=>document.getElementById('kxDel')||(C.kontext&&(C.kontext.MENU||C.kontext.MODE))||document.querySelector('.ctxmenu:not([hidden]),#ctx[style*="block"]');
const isInput=t=>t&&t.matches&&t.matches('input,select,textarea,[contenteditable="true"]');
function zugEnde(how){const n=C.drawPts.length;C.drawPts.length=0;C.preview=null;try{C.hint&&C.hint()}catch(_){}C.renderPlan();
 C.say(how==='enter'?'Zug beendet – das Werkzeug bleibt, der nächste Klick beginnt neu. Esc verlässt das Werkzeug.':'Zug abgebrochen – das Werkzeug bleibt. Nochmals Esc verlässt es.');return n}
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;if(isInput(e.target))return;
 if(C.viewMode!=='plan'||C.blatt||!C.tool||C.tool==='sel')return;if(e.key!=='Enter'&&e.key!=='Escape')return;
 if(busy())return;if(!ZUG.has(C.tool))return;/* nur Werkzeuge mit Zug (Wandkette …); Massketten, Kamera usw. wie bisher */
 if(!C.drawPts||!C.drawPts.length)return;
 e.preventDefault();e.stopImmediatePropagation();zugEnde(e.key==='Enter'?'enter':'esc')},true);
C.enterEsc={zugEnde};
