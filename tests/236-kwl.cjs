// Kontrollierte Lüftung in den Grundlagen (Christian 25.12.2026: «kontrollierte Lüftung … Beton nicht weniger als 28 cm … bei den Grundeinstellungen vom Projekt»).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
const meld=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/kontrollierter Lüftung/.test(c[1])).map(c=>c[1]));
await ev(()=>{const C=CAD;C.M.levels[0].db=.24;C.commit()});
ok((await meld()).length===0,'ohne Angabe keine Meldung');
await ev(()=>CAD.grundlagen&&CAD.grundlagen.oeffnen?CAD.grundlagen.oeffnen('kwl'):document.querySelector('[data-cmd="grundlagen"]'));await W(300);
const da=await ev(()=>!!document.querySelector('select[data-gr="kwl"]'));
if(!da){await ev(()=>{const b=[...document.querySelectorAll('button,[role=button]')].find(b=>/Grundlagen|Geschosse/.test(b.textContent||b.title||''));b&&b.click()});await W(400)}
ok(await ev(()=>!!document.querySelector('select[data-gr="kwl"]')),'Grundlagen: Feld «Kontrollierte Lüftung»');
await p.selectOption('select[data-gr="kwl"]','ja');await W(300);
ok(await ev(()=>CAD.M.grund&&CAD.M.grund.kwl==='ja'&&CAD.kwl()===.28),'Wahl «ja» gespeichert, Minimum 28 cm');
let m=await meld();ok(m.length===1&&/24 cm/.test(m[0]),'Decke 24 cm: Meldung '+JSON.stringify(m));
await ev(()=>{const C=CAD;C.M.levels[0].db=.28;C.commit()});
ok((await meld()).length===0,'Decke 28 cm: keine Meldung');
await p.selectOption('select[data-gr="kwl"]','nein');await W(200);await ev(()=>{const C=CAD;C.M.levels[0].db=.24;C.commit()});
ok((await meld()).length===0,'«nein»: keine Meldung');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('236-kwl.cjs: errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
