// mod:projektwahl – oben Projekt ▾ (Suche) · Variante · Plan (Christian 22.12.2026). Zwei Projekte im Browser hin und her,
// jedes behält seinen Stand; Variante anlegen über «+ Variante»; Plan wählen. Beispielhaus/Leeres Blatt und «Planblatt» oben weg.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const sicht=s=>ev(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>4&&r.height>4&&c.display!=='none'&&+c.opacity>0.1},s);
ok(!(await sicht('#proj'))&&!(await sicht('#blatt')),'oben keine Auswahl «Beispielhaus / Leeres Blatt», kein Knopf «Planblatt»');
ok(await sicht('#pwProj')&&await sicht('#pwVar')&&await sicht('#pwPlan'),'oben Projekt ▾, Variante, Plan');
ok(!(await ev(()=>/Prototyp/.test(document.querySelector('header').textContent))),'kein «Prototyp» in der Kopfzeile');
// Projekt A: Name, speichern; Projekt B neu (Datei › Neu über die Projektliste)
await ev(()=>{CAD.pkGet().projekt='Musterhaus A';CAD.pkGet().projnr='901';CAD.commit();CAD.RB.datei.speichern()});const wA=await ev(()=>CAD.M.walls.length);
await p.click('#pwProj');await p.waitForSelector('#pwMenu');ok(await ev(()=>/Musterhaus A/.test(document.querySelector('#pwMenu').textContent)),'Projektliste zeigt das gespeicherte Projekt');
await p.click('#pwMenu [data-pwneu]');await W(500);
await ev(()=>{CAD.pkGet().projekt='Musterhaus B';CAD.pkGet().projnr='902';CAD.commit();CAD.RB.datei.speichern()});ok(await ev(()=>CAD.M.walls.length===0),'Neues Projekt leer (nie Beispielhaus)');
// Suche «901» → A öffnen
await p.click('#pwProj');await p.waitForSelector('#pwSuch');await p.fill('#pwSuch','901');await W(150);
ok(await ev(()=>document.querySelectorAll('#pwMenu [data-pwid]').length===1),'Suche nach Nummer: ein Treffer');
await p.click('#pwMenu [data-pwid]');await W(600);
ok(await ev(n=>CAD.pkGet().projekt==='Musterhaus A'&&CAD.M.walls.length===n,wA),'Projekt A wieder offen, mit seinen Wänden');
await p.click('#pwProj');await p.fill('#pwSuch','Musterhaus B');await W(150);await p.click('#pwMenu [data-pwid]');await W(600);
ok(await ev(()=>CAD.pkGet().projekt==='Musterhaus B'&&CAD.M.walls.length===0),'zurück zu Projekt B, ohne Reste von A');
// Plan wählen
await ev(()=>{const s=document.querySelector('#pwPlan');s.dataset.sig='';CAD.projektwahl.planSync()});
const opts=await ev(()=>[...document.querySelectorAll('#pwPlan optgroup')].map(g=>g.label));ok(opts.some(t=>/Grundriss/.test(t))&&opts.some(t=>/Pläne/.test(t)),'Planauswahl mit Gruppen: '+opts.join(', '));
await p.selectOption('#pwPlan',{label:'Situation 1:500'}).catch(()=>{});await W(400);ok(await ev(()=>CAD.viewMode==='sit'),'Plan «Situation» oben gewählt');
// Variante anlegen
p.once('dialog',d=>d.accept('V1').catch(()=>{}));await p.selectOption('#pwVar','+');await W(400);
const fr=await ev(()=>!!document.querySelector('#cfFrage'));if(fr){await p.fill('#cfFrage input','Variante B').catch(()=>{});await p.keyboard.press('Enter');await W(400)}
const v=await ev(()=>({vs:CAD.M.variants,av:CAD.M.av,top:document.querySelector('#pwVar').value}));console.log(JSON.stringify(v));
ok(v.vs.length>=2&&v.top===v.av&&v.av!=='Basis','Variante angelegt und oben ausgewählt ('+v.av+')');
console.log('errs',errs);if(fehler.length)console.log('FEHLER gesamt',fehler);await zu()})();
