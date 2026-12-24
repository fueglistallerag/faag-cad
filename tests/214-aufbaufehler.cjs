// Test 214 (Christian 24.12.2026, Projekt 911 aus BAUZENTRO: Leiste links leer, 3D nur grau, Laden dauert länger):
// bricht beim Öffnen ein Teil mit einem Fehler ab, baut der Rest trotzdem auf: Liste links da, 3D zeigt das Haus,
// Grundriss da, Ladeansicht verschwindet sofort (nicht erst nach 8 s), unten steht der Fehler im Klartext.
// Ausserdem: Ladeansicht mit dem BAUZENTRO-Zeichen. Alles erfunden (Beispielhaus).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
const pe=[];p.on('pageerror',e=>pe.push(String(e.message||e)));
// eine Erweiterung, die beim Start und bei jedem Neuzeichnen scheitert (wie ein Datenfehler in einer Zeichnung)
await p.addInitScript(()=>{let w;Object.defineProperty(window,'CAD',{configurable:true,get(){return w},set(c){if(c&&c.HOOKS){c.HOOKS.start.unshift(()=>{throw new Error('Probe Start')});c.HOOKS.refresh.unshift(()=>{throw new Error('Probe Neuzeichnen')})}Object.defineProperty(window,'CAD',{value:c,writable:true,configurable:true})}})});
await p.route(u=>/\/mod\/index\.js/.test(u.href),async r=>{await new Promise(z=>setTimeout(z,1200));await r.fallback()});
await p.reload({waitUntil:'commit'});
await p.waitForSelector('#laden svg.lz',{state:'visible',timeout:20000}).then(()=>ok(true,'Ladeansicht zeigt das BAUZENTRO-Zeichen'),()=>ok(false,'Ladeansicht zeigt das BAUZENTRO-Zeichen'));
await p.screenshot({path:'/tmp/laden-logo.png'});
await p.waitForFunction(()=>window.__cadStart,null,{timeout:40000});
const t0=await p.evaluate(()=>window.__cadStart.t);
await p.waitForFunction(()=>document.documentElement.classList.contains('bereit'),null,{timeout:20000});
const dt=await p.evaluate(t=>Date.now()-t,t0);ok(dt<4000,'Oberfläche nach dem Start sofort da, nicht erst nach 8 s ('+dt+' ms)');
const r=await p.evaluate(()=>({li:document.querySelectorAll('#pbtree [data-pb]').length,gr:!!document.querySelector('#pbtree [data-pb^="l:"]'),walls:document.querySelectorAll('#svg [data-id^="W"], #svg .wall').length,fehl:window.__cadAufbauFehler||[]}));
ok(r.li>=8&&r.gr,'Liste links aufgebaut ('+r.li+' Einträge)');
ok(r.fehl.some(t=>/Probe Start/.test(t)),'Fehler beim Start festgehalten: '+r.fehl.join(' | '));
await p.waitForTimeout(700);
const say=await p.evaluate(()=>document.querySelector('#ans').textContent);ok(/nicht aufgebaut/.test(say)&&/Probe Start/.test(say),'Meldung unten im Klartext: «'+say.slice(0,120)+'»');
// 3D: das Haus ist da
await p.evaluate(()=>window.__cad.setView('d3'));await p.waitForTimeout(1500);
const n3=await p.evaluate(()=>{let n=0;CAD.scene.traverse(o=>{if(o.isMesh&&o.visible)n++});return n});ok(n3>8,'3D zeigt das Haus ('+n3+' Teile)');
await p.screenshot({path:'/tmp/aufbaufehler-3d.png'});
// weiterzeichnen geht: Geschoss wechseln baut den Grundriss neu
await p.evaluate(()=>window.__cad.setView('plan'));await p.click('#pbtree [data-pb^="l:"]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelectorAll('#svg path, #svg polygon').length>20),'Grundriss gezeichnet');
// 911: Zeichnung mit eigenem Wandtyp kommt herein (wie aus dem BAUZENTRO-Speicher) → Typ sofort bekannt, Neuzeichnen ohne Fehler
{const r2=await p.evaluate(()=>{const m=JSON.parse(JSON.stringify(CAD.M)),w=(m.walls||[])[0];if(!w)return {fehlt:true};const t=JSON.parse(JSON.stringify(CAD.typen.get(w.type)));t.k='ZZ214';t.name='Eigene Probewand 214';m.typen=Object.assign({},m.typen||{},{ZZ214:t});w.type='ZZ214';if(m.store&&m.store.walls&&m.store.walls[0])m.store.walls[0].type='ZZ214';
 const vor=(window.__cadAufbauFehler||[]).length;let e=null,wt=false;try{CAD.setModel(m);wt=!!CAD.WT.ZZ214&&CAD.WT.ZZ214.name==='Eigene Probewand 214';/* sofort, vor dem Neuzeichnen */CAD.commit()}catch(x){e=String(x)}return {e,wt,neu:(window.__cadAufbauFehler||[]).slice(vor).filter(t=>!/Probe/.test(t))}});
 ok(!r2.fehlt&&!r2.e&&r2.wt&&!r2.neu.length,'Zeichnung mit eigenem Wandtyp geladen: Typ sofort da, kein Fehler '+JSON.stringify(r2))}
ok(!pe.some(t=>/Probe/.test(t)),'Probe-Fehler bricht nichts ab (keine unbehandelten Fehler)');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs.filter(e=>!/Probe/.test(e))));await zu();if(fehler.length)process.exit(1)})();
