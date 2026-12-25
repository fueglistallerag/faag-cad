// Test 312: Der Schnitt stockt nicht (Christian 25.12.2026: «Bewegt sich stockt 10s, bewegt sich wieder», «Grundriss geht, Schnitt geht nicht»).
// Die Platzsuche der Bauteiltexte (mod/masszahl.js) prüfte jede Stelle gegen jede Fläche. Gezählt wird die Arbeit, nicht die Zeit.
const {oeffnen}=require('./hilfe.cjs');const T=require('./tempo-modell.cjs');
const GRENZE=3000;
(async()=>{const {p,errs,zu}=await oeffnen();let bad=0;const ok=(b,t)=>{console.log(b?'  ok':'  FEHLER',t);if(!b)bad++};
const ev=(f,a)=>p.evaluate(f,a);await ev(T.bauen);
await ev(()=>{window.PIF=0;const P=SVGGeometryElement.prototype,f=P.isPointInFill;P.isPointInFill=function(q){PIF++;return f.call(this,q)};CAD.scale=50;__cad.setView('schnitt')});await p.waitForTimeout(1500);
const r=await ev(()=>{const O=[];for(const z of [1,1.6,.7]){CAD.pv.s*=z;PIF=0;CAD.renderPlan();O.push(PIF)}return{O,texte:document.querySelectorAll('#svg g[data-aufbau]').length,neben:document.querySelectorAll('#svg [data-aufneben]').length}});
ok(r.texte>0,'Bauteiltexte im Schnitt: '+r.texte+', davon verschoben '+r.neben);
ok(Math.max(...r.O)<GRENZE,'genaue Flächenprüfungen je Bild: '+r.O.join(', ')+' (höchstens '+GRENZE+')');
if(bad)errs.push(bad+' Fehler');console.log('errs',JSON.stringify(errs));await zu();if(bad)process.exit(1)})();
