// Test 220 (mod:untersicht, Christian 24.12.2026): im 3D lässt sich so drehen, dass man von unten schaut;
// dann ist das Gelände durchsichtig, von oben wieder normal. Erfundenes Beispielhaus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.evaluate(()=>window.__cad.setView('d3'));await p.waitForTimeout(1500);
// echt mit der Maus drehen: Kamera nach unten ziehen (Maus nach oben) bis unter den Boden
const b=await p.locator('#view canvas').first().boundingBox();const cx=b.x+b.width/2,cy=b.y+b.height/2;
await p.mouse.move(cx,cy);await p.mouse.down({button:'middle'});for(let i=0;i<30;i++){await p.mouse.move(cx,cy-12*i);await p.waitForTimeout(16)}await p.mouse.up({button:'middle'});await p.waitForTimeout(800);
const r=await p.evaluate(()=>({pol:CAD.ctl.getPolarAngle(),max:CAD.ctl.maxPolarAngle,unter:CAD.untersicht.aktiv(),op:CAD.untersicht.boden().map(m=>m.material.opacity)}));
console.log(JSON.stringify(r));
ok(r.pol>Math.PI*.55,'Kamera unter dem Boden (Polwinkel '+(r.pol*180/Math.PI).toFixed(0)+'°)');
ok(r.unter&&r.op.length&&r.op.every(o=>o<.5),'Gelände von unten durchsichtig ('+r.op.length+' Flächen)');
await p.screenshot({path:'/tmp/t220-unten.png'});
await p.mouse.move(cx,b.y+40);await p.mouse.down({button:'middle'});for(let i=0;i<60;i++){await p.mouse.move(cx,b.y+40+9*i);await p.waitForTimeout(16)}await p.mouse.up({button:'middle'});await p.waitForTimeout(800);
const r2=await p.evaluate(()=>({pol:CAD.ctl.getPolarAngle(),unter:CAD.untersicht.aktiv(),op:CAD.untersicht.boden().map(m=>m.material.opacity)}));
console.log(JSON.stringify(r2));ok(r2.pol<Math.PI*.5&&!r2.unter&&r2.op.every(o=>o===1),'zurück nach oben: Gelände wieder deckend');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
