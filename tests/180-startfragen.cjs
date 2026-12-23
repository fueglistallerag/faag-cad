// mod:startfragen – Startfragen beim Projektstart (Christian 22.12.2026: «Gibt es ein Flachdach oder ein Steildach? … gerade fix schon
// im Projekt drinnen»). Neues Projekt: Seite erscheint, Antworten legen Geschosse und Dach an. Gezeichnetes Projekt: nichts ändert sich.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(1200);ok(!(await p.locator('#sfP').count()),'Beispielprojekt (schon gezeichnet): keine Startfragen von selbst');
// Neues Projekt
await ev(()=>CAD.RB.datei.neu('leer'));await W(900);
ok(await p.locator('#sfP').isVisible(),'Neues Projekt: Startfragen erscheinen');
for(const k of ['dach:flach','og:2','oben:attika','ug:tg','art:neu','hz:wps'])await p.click(`#sfP [data-sf="${k}"]`);
await p.click('#sfP [data-sfok]');await W(400);
const r=await ev(()=>({lv:CAD.M.levels.map(l=>l.id+':'+l.z.toFixed(2)+(l.db?'/'+l.db:'')),dach:CAD.M.roof&&CAD.M.roof.typ,st:CAD.M.start,pv:CAD.M.pv,ans:document.querySelector('#ans').textContent}));console.log(JSON.stringify(r));
ok(r.lv.join(',')==='UG:-3.00/0.35,EG:0.00,OG:2.80,2.OG:5.60,AT:8.40','Geschosse UG (TG, Decke 35 cm), EG, OG, 2.OG, Attika');
ok(r.dach==='flach','Dach: Flachdach');ok(r.st&&r.st.a&&r.st.a.dach==='flach','Antworten im Projekt gespeichert');ok(!(await p.locator('#sfP').count()),'Seite zu nach «Übernehmen»');
// Grundlagen › Startfragen: wieder öffnen, vorbelegt
await p.click('#rb [data-rbtab]:has-text("Grundlagen")');await W(200);await p.click('#rb [data-rbk="x:Grundlagen/Startfragen"]');await W(300);
ok(await ev(()=>!!document.querySelector('#sfP [data-sf="dach:flach"].on')),'Grundlagen › Startfragen: wieder offen, Antworten vorbelegt');
await p.click('#sfP [data-sfzu]');await W(200);
// gezeichnetes Projekt: Dach und Geschosse bleiben
await ev(()=>{CAD.setModel(CAD.sample());CAD.commit()});await W(400);
const vor=await ev(()=>({lv:CAD.M.levels.map(l=>l.id).join(','),dach:CAD.M.roof&&CAD.M.roof.typ}));
await p.fill('#cmd','startfragen');await p.press('#cmd','Enter');await W(300);
ok(await ev(()=>/schon etwas gezeichnet/.test(document.querySelector('#sfP').textContent)),'gezeichnetes Projekt: Hinweis, dass Gezeichnetes bleibt');
await p.click('#sfP [data-sf="dach:walm"]');await p.click('#sfP [data-sf="og:3"]');await p.click('#sfP [data-sfok]');await W(300);
const nach=await ev(()=>({lv:CAD.M.levels.map(l=>l.id).join(','),dach:CAD.M.roof&&CAD.M.roof.typ,ans:document.querySelector('#ans').textContent}));console.log(nach.ans);
ok(nach.lv===vor.lv&&nach.dach===vor.dach&&/Nicht geändert/.test(nach.ans),'gezeichnetes Projekt: Geschosse und Dach unverändert, Meldung «Nicht geändert»');
// EG-Kote: aus UG berechnen (BauV AG § 23: Terrain an der Fassadenlinie im Mittel + 0.80 m), provisorisch bis bestätigt
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G();const T=[];for(let x=-30;x<=30;x+=5)for(let y=-30;y<=30;y+=5)T.push([x,y,440+0.05*y]);g.tp.gew=T;g.ref=441.11;g.refHand=true;CAD.commit()});
await p.fill('#cmd','startfragen');await p.press('#cmd','Enter');await W(300);await p.click('#sfP [data-sf="eg:ug"]');await W(150);
const vs=await ev(()=>({t:document.querySelector('#sfP').textContent,u:CAD.startfragen.egAusUG()}));ok(/Vorschlag .*BauV AG § 23/.test(vs.t)&&vs.u,'«aus UG berechnen»: Vorschlag mit Regel (BauV AG § 23)');
await p.click('#sfP [data-sfok]');await W(300);
const k=await ev(()=>{const g=CAD.GEL.G();return{ref:g.ref,prov:g.refProv,kopf:document.body.textContent.includes('provisorisch')}});console.log(JSON.stringify(k),vs.u);
ok(Math.abs(k.ref-vs.u.z)<1e-9&&Math.abs(vs.u.z-Math.floor((vs.u.t+0.8)*100+1e-6)/100)<1e-9&&k.prov,'±0.00 = mittleres Terrain + 0.80 (abgerundet), provisorisch');
ok(k.kopf,'Kopfzeile zeigt «provisorisch»');
ok(await ev(()=>/PROVISORISCH/.test(CAD.aushub.csv(false))),'Aushub nennt provisorische Höhen');
ok(await ev(()=>/provisorisch/.test(CAD.pk3.okWert())),'Plankopf (Planblatt/PDF): OK FB = ±0.00 provisorisch');
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(600);ok(await ev(()=>/±0\.00 = [0-9.]+ provisorisch/.test(document.querySelector('#svg').textContent)),'Situation: ±0.00-Kote provisorisch');
await p.fill('#cmd','±0.00 bestätigen');await p.press('#cmd','Enter');await W(300);
ok(await ev(()=>CAD.GEL.G().refProv===false),'«±0.00 bestätigen»: nicht mehr provisorisch');
ok(await ev(()=>!/provisorisch/.test(CAD.pk3.okWert())),'Plankopf nach Bestätigen ohne «provisorisch»');
// eintippen
await p.fill('#cmd','startfragen');await p.press('#cmd','Enter');await W(300);await p.click('#sfP [data-sf="eg:wert"]');await W(150);await p.fill('#sfEg','443.70');await p.click('#sfP [data-sfok]');await W(300);
ok(await ev(()=>{const g=CAD.GEL.G();return Math.abs(g.ref-443.70)<1e-9&&!g.refProv}),'Kote eingetippt: 443.70, fest');
console.log('errs',errs);if(fehler.length)console.log('FEHLER gesamt',fehler);await zu()})();
