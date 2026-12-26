// mod:leistenfarbe – Farbe in der Menüleiste (Christian 26.12.2026: «etwas Farbe reinbringen, wenn es Sinn macht»)
// Die Symbole im Register «Zeichnen» tragen die Materialfarben der Pläne: Backstein, Dämmung gelb, Glas blau, Holz, Beton grau,
// Masse grün. Umriss dunkel. Reines Rot bleibt Fehlern und «Löschen», Grau heisst «nicht wählbar».
const C=window.CAD,RB=C.RB;
const SYM={
 't:messen':'<path d="M3 16.5L16.5 3 21 7.5 7.5 21z" fill="#ffe08a"/><path d="M7 12.5l2 2M10 9.5l2.5 2.5M13 6.5l2 2"/>',
 't:mass':'<path d="M3 6v12M21 6v12M3 13h18" stroke="#2e7d32" stroke-width="1.8"/><path d="M1.5 14.5l3-3M19.5 14.5l3-3" stroke="#2e7d32"/>',
 't:room':'<rect x="3" y="4" width="18" height="16" fill="#e9a48c"/><rect x="6.5" y="7.5" width="11" height="9" fill="#fff"/>',
 't:wall':'<path d="M3 5h18v4H3z" fill="#fff1a0"/><path d="M3 9h18v10H3z" fill="#f0b8a2"/><path d="M5 19l8-10M11 19l8-10" stroke-width="1" stroke="#a0522d"/>',
 't:ff':'<path d="M5 19L4 9l7-5 9 5-3 10z" fill="#f0b8a2"/>',
 't:fenster':'<rect x="4" y="4" width="16" height="16" fill="#bfe0f7"/><path d="M12 4v16M4 12h16"/>',
 't:tuer':'<rect x="6" y="3" width="12" height="18" fill="#dcb27c"/><circle cx="15" cy="12.5" r="1" fill="currentColor"/>',
 't:treppe':'<path d="M3 20v-4h4.5v-4H12V8h4.5V4H21v16z" fill="#cfd4da"/>',
 't:bauteil':'<path d="M8 3h8v18H8z" fill="#b8bec6"/><path d="M4 3h16M4 21h16"/>',
 'pb:r:':'<path d="M3 12L12 4l9 8" /><path d="M5.5 10.5V20h13v-9.5L12 4.5z" fill="#fff"/><path d="M2.5 12.5L12 4l9.5 8.5-1.5 1.5L12 7l-8 7z" fill="#d9825b"/>',
 't:zeichnen':'<path d="M4 20l1-4L16 5l3 3L8 19z" fill="#8fd3cf"/><path d="M14 7l3 3"/>',
 't:symbol':'<path d="M4 11h16v7H4z" fill="#a9d8b0"/><path d="M6 11V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4z" fill="#cdeacf"/><path d="M6 18v2M18 18v2"/>',
 't:refl':'<path d="M4 20L20 4" stroke-dasharray="4 2 1 2" stroke="#d17b00" stroke-width="1.8"/>'};
if(RB&&RB.sym){Object.assign(RB.sym,SYM);
 document.head.insertAdjacentHTML('beforeend',`<style id="lfcss">${Object.keys(SYM).map(k=>k[0]==='t'?`#rb .rbb[data-t="${k.slice(2)}"] svg`:`#rb .rbb[data-pb="${k.slice(3)}"] svg`).join(',')}{stroke-width:1.3}</style>`);
 RB.render()}
