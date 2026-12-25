// Test 272 (mod:plankopf3, Christian 25.12.2026): kein «erstellt mit …» auf dem Blatt, Projekt-/Plannummer kleiner mit Luft
// zum Logo, Bauherr mit Strasse und Ort aus BAUZENTRO (ohne Adresse bleibt nur der Name). Nur erfundene Bauherren.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,t)=>{if(!c){fehler.push(t);console.log('FEHLER',t)}else console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan')});await p.reload();
await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);
await ev(()=>{CAD.projektDaten({projekt:'Neubau EFH Muster',projnr:'999',bauherr:'Max Muster'});CAD.renderPlan()});await p.waitForTimeout(300);
let t=await ev(()=>document.querySelector('#svg [data-pk3="bauherr"]').textContent);ok(t==='Max Muster','ohne Adresse nur der Name: '+t);
await ev(()=>{CAD.projektDaten({bauherradr:'Musterstrasse 5 | 1234 Musterhausen'});CAD.renderPlan()});await p.waitForTimeout(300);
t=await ev(()=>document.querySelector('#svg [data-pk3="bauherr"]').textContent);ok(t==='Max Muster | Musterstrasse 5 | 1234 Musterhausen','mit Strasse und Ort: '+t);
ok(await ev(()=>!/erstellt mit/.test(document.querySelector('#svg').innerHTML)&&!/erstellt mit/.test(CAD.paperSvg(CAD.shCur(),true))),'kein «erstellt mit», auch nicht im Export');
const r=await ev(()=>{const lg=document.querySelector('#svg [data-pk3logo]').getBoundingClientRect(),pn=document.querySelector('#svg [data-pk3="projnr"]'),b=pn.getBoundingClientRect(),gross=document.querySelector('#svg [data-pk3="inhalt"]');
 return{luft:b.top-lg.bottom,fs:+pn.getAttribute('font-size'),fsGross:+gross.getAttribute('font-size'),h:b.height}});
ok(r.fs<r.fsGross*.8,'Projektnummer kleiner als die grossen Zeilen: '+r.fs+' / '+r.fsGross);
ok(r.luft>r.h*.25,'Luft zwischen Logo und Projektnummer: '+r.luft.toFixed(1)+' px');
await p.screenshot({path:'/tmp/t272.png'});
console.log('errs',JSON.stringify(errs));if(errs.length||fehler.length)process.exitCode=1;await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
