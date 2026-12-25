// Test 222 (Plankontrolle Pilotprojekt 24.12.2026): «Planblatt» legt den Grundriss aufs Papier, auch wenn Umgebung/Kataster
// weit über das Gebäude hinausreicht (Format springt nicht auf A0, Grundriss nicht neben dem Papier). Erfundenes Testhaus.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await baueTesthaus(p);
// Katasterlinie 300 m vom Haus entfernt (wie Geometerdaten im Grundriss)
await p.evaluate(()=>{CAD.HOOKS.planDraw.push(()=>{const a=CAD.W2S([-300,-200]),b=CAD.W2S([320,260]);return `<line data-kataster="1" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#000"/>`});CAD.M.cur='OG';window.__cad.setView('plan')});
await p.waitForTimeout(800);
const r=await p.evaluate(()=>{CAD.planblatt();const S=CAD.sheets().find(x=>x.id===CAD.M.curSheet);const vp=S.vps[0],R=CAD.renderVP({id:'_t222',v:vp.v,sc:vp.sc});return {fmt:S.fmt,w:R.w,h:R.h,at:vp.at||[vp.x,vp.y]}});
console.log(JSON.stringify(r));
ok(r.fmt!=='A0','Format nach dem Gebäude, nicht A0: '+r.fmt);
ok(r.w<400&&r.h<360/* 1:50 mit Fassadenpfeilen rundum (mod:werk50) */,'Grundriss-Ausdehnung auf dem Blatt '+r.w.toFixed(0)+'×'+r.h.toFixed(0)+' mm (ohne Kataster)');
await p.screenshot({path:'/tmp/t222.png'});
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
