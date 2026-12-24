// Test 221 (Christian 24.12.2026): erfundenes Testhaus wie das Pilotprojekt (schief, gedreht, Loggia, Attika mit offener Ecke)
// öffnen und jede Ansicht aufbauen: keine Fehler, Räume vollständig, Dach ganz, Grundriss/Fassaden/Schnitt/3D/Situation zeichnen etwas.
// Bilder in /tmp/t221-*.png zum Anschauen vor dem Aufschalten.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
const pe=[];p.on('pageerror',e=>pe.push(String(e.message)));
const vor=await baueTesthaus(p);await p.reload();await p.waitForFunction(()=>window.__cadStart,null,{timeout:40000});await p.waitForTimeout(2500);
const r=await p.evaluate(()=>({rooms:CAD.M.store.rooms.map(r=>r.id),lg:(CAD.M.store.rooms.find(r=>r.id==='TRL')||{}).poly,auf:window.__cadAufbauFehler||[],kanten:CAD.roofGeo().edges.length}));
ok(vor.rooms.every(i=>r.rooms.includes(i)),'alle Räume nach dem Öffnen da ('+r.rooms.length+'/'+vor.rooms.length+')');
ok(r.kanten===4,'Attikadach: 4 Kanten (nicht Dreieck): '+r.kanten);
ok(!r.auf.length,'kein Teil beim Aufbau ausgefallen '+JSON.stringify(r.auf).slice(0,120));
await p.addStyleTag({content:'#opP{display:none!important}'});
const V=[['eg',()=>{CAD.M.cur='EG';window.__cad.setView('plan')}],['og',()=>{CAD.M.cur='OG';window.__cad.setView('plan')}],['attika',()=>{CAD.M.cur='AT';window.__cad.setView('plan')}],
 ['sued',()=>{CAD.M.ans='sued';window.__cad.setView('ansicht')}],['ost',()=>{CAD.M.ans='ost';window.__cad.setView('ansicht')}],['schnitt',()=>window.__cad.setView('schnitt')],['d3',()=>window.__cad.setView('d3')]];
for(const [n,f] of V){await p.evaluate(f);await p.waitForTimeout(1200);await p.mouse.move(700,450);await p.keyboard.press('Home');await p.waitForTimeout(600);
 const k=await p.evaluate(v=>v==='d3'?CAD.model3.children.length:document.querySelectorAll('#plan svg path,#plan svg line,#plan svg polygon,#plan svg rect').length,n);
 ok(k>(n==='d3'?8:20),n+': gezeichnet ('+k+' Elemente)');await p.screenshot({path:'/tmp/t221-'+n+'.png'})}
ok(!pe.length,'keine Seitenfehler '+pe.slice(0,2).join(' | '));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
