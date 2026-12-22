// Test 153 (mod:buerostd, mod:typen): Bürostandards zentral im BAUZENTRO (Christian 22.12.2026: Grundlagen nur für ein Projekt
// «macht keinen Sinn»). Attrappe der Brücke buero.holen()/sichern(schluessel, wert, basis) mit Version je Schlüssel wie /api/cad/buero:
// 1. Browser-Stand geht beim ersten Mal ins BAUZENTRO. 2. Anderer PC ändert DE 40 → Projekt zeichnet weiter mit dem bisherigen
// Aufbau, Hinweis «Bürostandard geändert», Übernehmen. 3. Schicht nur für dieses Projekt ändern, dann «Als Bürostandard für alle».
// 4. Zusammentreffen (409): nichts geht verloren.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(500);
await ev(()=>{localStorage.setItem('bzcad-buero',JSON.stringify({name:'Muster Architektur AG'}));
 const srv=window.SRV={w:{},stoer:null};const cl=o=>JSON.parse(JSON.stringify(o));
 const E=(t)=>{const x=srv.w[t];const e=new Error('x');e.status=409;e.aktuell={version:x.version,wert:cl(x.wert),von:'Marc'};return e};
 CAD.bauzentro={buero:{holen:async()=>({werte:cl(srv.w)}),
  sichern:async(t,wert,basis)=>{const x=srv.w[t]||{version:0};if(srv.stoer&&srv.stoer.t===t){const st=srv.stoer;srv.stoer=null;srv.w[t]={version:x.version+1,wert:st.wert,von:'Marc'};throw E(t)}
   if(basis!==x.version)throw E(t);srv.w[t]={version:x.version+1,wert:cl(wert),von:'Christian'};return{version:x.version+1,am:'',von:'Christian'}}}};
 const M=CAD.M;M.levels.find(l=>l.z===0).dt='D28';CAD.typen.sync();CAD.commit()});
await ev(()=>CAD.bueroStd.holen());await W(300);
ok(await ev(()=>SRV.w.buero.version===1&&SRV.w.buero.wert.name==='Muster Architektur AG'),'1. Browser-Stand ist im BAUZENTRO (Version 1)');
// 2. anderer PC ändert DE 40: Unterlagsboden 8 / Wärmedämmung 0.5
await ev(()=>{const d=JSON.parse(JSON.stringify(CAD.typen.get('D28')));d.ly[1][1]=.08;d.ly[3][1]=.005;const x=SRV.w.typen||{version:0,wert:{}};SRV.w.typen={version:x.version+1,wert:Object.assign({},x.wert,{D28:d}),von:'Marc'}});
await ev(()=>CAD.bueroStd.holen());await W(400);await ev(()=>CAD.renderPlan());await W(300);
ok(await ev(()=>JSON.parse(localStorage.getItem('bzcad-typen')).D28.ly[1][1]===.08),'2. neuer Bürostand im Browser');
ok(await ev(()=>CAD.typen.get('D28').ly[1][1]===.065),'Projekt zeichnet weiter mit dem bisherigen Aufbau (nie still)');
ok(await p.locator('#bstdHinweis').isVisible(),'Hinweis «Bürostandard geändert»');
ok(/DE 40/.test(await p.locator('#bstdHinweis').textContent()),'Hinweis nennt DE 40');
await p.click('#bstdHinweis [data-bstd="ja"]');await W(300);
ok(await ev(()=>CAD.typen.get('D28').ly[1][1]===.08)&&!(await p.locator('#bstdHinweis').isVisible()),'Übernommen: Projekt zeichnet mit dem neuen Bürostandard');
// 3. Schicht nur für dieses Projekt, dann als Bürostandard
await ev(()=>{CAD.M.cur=CAD.M.levels.find(l=>l.z===0).id;CAD.sel='SDK:'+CAD.M.cur;CAD.renderProps()});await W(300);
const inp=p.locator('#props table.lyed input[data-lyf="t"]').first();await inp.fill('2');await inp.press('Tab');await W(400);
ok(await ev(()=>!!CAD.M.typen.D28&&JSON.parse(localStorage.getItem('bzcad-typen')).D28.ly[0][1]===.015),'Schicht geändert nur für dieses Projekt, Bürostandard unverändert');
ok(await p.locator('#props [data-lybuero]').count()===1,'Knopf «Als Bürostandard für alle»');
await p.click('#props [data-lybuero]');await W(2200);
ok(await ev(()=>!CAD.M.typen.D28&&SRV.w.typen.wert.D28.ly[0][1]===.02),'Als Bürostandard für alle: im BAUZENTRO, Projektkopie weg (Version '+await ev(()=>SRV.w.typen.version)+')');
// 4. Zusammentreffen: Marc hat gleichzeitig Bürodaten geändert
await ev(()=>{SRV.stoer={t:'buero',wert:{name:'Muster Architektur AG',ort:'Musterhausen'}};const o=JSON.parse(localStorage.getItem('bzcad-buero'));o.tel='000 000 00 00';localStorage.setItem('bzcad-buero',JSON.stringify(o));CAD.refresh()});
await W(2500);
ok(await ev(()=>SRV.w.buero.wert.ort==='Musterhausen'&&SRV.w.buero.wert.tel==='000 000 00 00'),'409: beide Änderungen sind drin '+await ev(()=>JSON.stringify(SRV.w.buero)));
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
