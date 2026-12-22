// Register «Grundlagen» (mod:grundlagen): Geschosshöhe, Kote OK FB (Geschoss verschiebt sich, darüber wandert mit), Decke je
// Geschoss mit Typ (Bürostandard 28 cm, über Tiefgarage 35 cm), Bodenaufbau 12 cm, Bodenplatte 25 cm / Dämmung, Frostriegel;
// Eigenschaften «nichts gewählt» nur noch Hinweis; Tür-/Fensterliste unter Import/Export; Projektstart nach der Parzelle.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
// Bürostandards im Kern
const k=await ev(()=>({fa:CAD.FA,fauf:CAD.FAUF.map(l=>l[1]),db:CAD.typen.get('D28').ly.map(l=>l[1]),tg:CAD.typen.get('D35'),bp:CAD.typen.get('BP25')}));
ok(Math.abs(k.fa-.12)<1e-9&&Math.abs(k.fauf.reduce((s,x)=>s+x,0)-.12)<1e-9,'Bodenaufbau 12 cm: '+k.fauf.join(' / '));
ok(k.tg&&k.tg.ly.some(l=>l[0]==='beton'&&Math.abs(l[1]-.35)<1e-9),'Decke über Tiefgarage 35 cm als Typ');
ok(k.bp&&k.bp.ly.some(l=>l[0]==='beton'&&Math.abs(l[1]-.25)<1e-9),'Bodenplatte 25 cm als Typ');
// Nichts gewählt: nur Hinweis, keine Felder
await p.keyboard.press('Escape');await ev(()=>CAD.select(null));await W(150);
ok(await ev(()=>!!document.querySelector('#props [data-grhin]')&&!document.querySelector('#props [data-k="lvh"]')&&!document.querySelector('#props [data-bk="db"]')&&!document.querySelector('#props [data-act="tl"]')),'Eigenschaften «nichts gewählt»: nur Hinweis auf Grundlagen');
ok(await ev(()=>/28 cm/.test(document.querySelector('#props [data-grhin]').textContent)),'Hinweis nennt Decke 28 cm (Bürostandard)');
// Register öffnen
await p.click('#rb [data-rbtab="6"]');await p.waitForSelector('#grP');
ok(await ev(()=>document.querySelectorAll('#grP tr[data-grlv]').length===CAD.M.levels.length),'Feld Grundlagen: eine Zeile je Geschoss');
// Geschosshöhe EG 300 → OG verschoben
await p.fill('#grP [data-gr="h:EG"]','300');await p.press('#grP [data-gr="h:EG"]','Enter');await W(150);
let L=await ev(()=>CAD.M.levels.map(l=>[l.id,l.z,l.h]));
ok(L[0][2]===3&&Math.abs(L[1][1]-3)<1e-9,'Geschosshöhe EG 3.00, OG auf +3.00 '+JSON.stringify(L));
// Kote OG +3.20 → EG 3.20 hoch, OG verschoben, OG-Höhe bleibt
const h1=L[1][2];
await p.fill('#grP [data-gr="z:OG"]','3.20');await p.press('#grP [data-gr="z:OG"]','Enter');await W(150);
L=await ev(()=>CAD.M.levels.map(l=>[l.id,l.z,l.h]));
ok(Math.abs(L[0][2]-3.2)<1e-9&&Math.abs(L[1][1]-3.2)<1e-9&&Math.abs(L[1][2]-h1)<1e-9,'Kote OG +3.20: EG 3.20 hoch, OG verschoben '+JSON.stringify(L));
// Wände des OG wandern mit (3D/Schnitt rechnet aus der Kote)
ok(await ev(()=>{const D=(window.__cad.setView('schnitt'),CAD.elevData());window.__cad.setView('plan');return D.cuts.some(c=>c.z0>3.1&&c.z0<3.2)}),'Schnitt: OG beginnt über +3.10');
ok(await ev(()=>document.querySelector('#grP [data-gr="z:EG"]').value==='±0.00'),'OK FB Erdgeschoss zeigt ±0.00 (verschieben: Test 151)');
// Decke über EG: Typ über Tiefgarage
await p.selectOption('#grP select[data-gr="dt:EG"]','D35');await W(150);
ok(await ev(()=>{const l=CAD.lvOf('EG');return l.dt==='D35'&&Math.abs(l.db-.35)<1e-9&&document.querySelector('#grP [data-gr="db:EG"]').value==='35'}),'Decke über EG: DE 46 TG, Beton 35');
await p.fill('#grP [data-gr="db:EG"]','30');await p.press('#grP [data-gr="db:EG"]','Enter');await W(150);
ok(await ev(()=>{const l=CAD.lvOf('EG');return !l.dt&&Math.abs(l.db-.3)<1e-9}),'Betonstärke von Hand 30 cm (Typ aufgehoben)');
// Bodenplatte und Fundation
await p.click('[data-rbk="x:Grundlagen/Bodenplatte und Fundation"]');await W(150);
await p.selectOption('#grP select[data-gr="bp"]','BP25');await W(150);
ok(await ev(()=>CAD.M.bp.dt==='BP25'&&Math.abs(CAD.M.bp.d-.25)<1e-9),'Bodenplatte BP 25');
await p.fill('#grP [data-gr="xps"]','20');await p.press('#grP [data-gr="xps"]','Enter');await W(150);
ok(await ev(()=>Math.abs(CAD.M.bp.xps-.2)<1e-9&&!CAD.M.bp.dt),'Dämmung unter der Bodenplatte 20 cm (nach Energienachweis)');
await p.selectOption('#grP select[data-gr="fr"]','1');await W(150);
ok(await ev(()=>CAD.M.s50.fr===1),'Frostriegel 100 cm');
await p.screenshot({path:'/tmp/cadtest-grundlagen-1.png'});
await p.click('#grP [data-grb="x"]');ok(!(await p.$('#grP')),'Feld geschlossen');
// Türliste: links unter «Listen» (mod:menue7, vorher Import/Export)
await p.click('#pbtree [data-pb="lst:tuer"]');await W(300);
ok(await ev(()=>CAD.M.open.filter(o=>o.kind==='tuer').every(o=>o.nr)&&!!document.querySelector('#lsP')),'Listen › Türliste: nummeriert und Liste offen');
await ev(()=>{const x=document.querySelector('#lsP [data-ls="x"]');if(x)x.click()});
// Projektstart: Parzelle übernommen → Feld öffnet sich einmal, «Übernehmen» bestätigt
await ev(()=>{CAD.GEL.G().parzQ={nr:'123',gem:'Musterhausen',fl:600};CAD.commit()});await p.waitForSelector('#grP .grstart');
ok(true,'Projektstart: Feld Grundlagen mit Bürowerten');
await p.click('#grP [data-grb="ok"]');await W(150);
ok(await ev(()=>CAD.M.grund&&CAD.M.grund.ok===1&&!document.querySelector('#grP')),'Übernehmen bestätigt die Grundlagen');
await ev(()=>CAD.commit());await W(150);ok(!(await p.$('#grP')),'kein zweites Mal');
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
