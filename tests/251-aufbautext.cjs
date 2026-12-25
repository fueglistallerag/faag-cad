// mod:aufbautext – Bodenaufbau im Schnitt als Text eintippen (Christian 25.12.2026: «Unterlagsboden, Trittschalldämmung, Wärmedämmung rauslöschen
// und beim Zementüberzug einfach 3 cm anschreiben und dann sollte es eigentlich auch gerade im Plan anpassen»). OK fertig Boden bleibt, die Platte rückt.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({w:1500,h:950});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};
await p.click('#pbtree >> text=Schnitt A');await W(1500);
const txt=k=>ev(k=>{const g=document.querySelector(`[data-aufed="${k}"]`);return g?[...g.querySelectorAll('text')].map(t=>t.textContent):null},k);
const t0=await txt('B:0');
ok(t0&&t0.some(s=>/^Bodenplatte Beton 250/.test(s))&&t0.some(s=>/XPS/.test(s)),'Text zeigt alle Schichten bis unter die Platte '+JSON.stringify(t0));
const bp=()=>ev(()=>{const C=CAD,D=C.elevData(),z=C.M.levels[0].z;const b=D.cuts.filter(c=>c.mat==='beton'&&c.z1<=z+1e-6&&c.z1>z-.2&&c.z1-c.z0>.2);return b.length?Math.max(...b.map(c=>c.z1)):null});
const z0=await bp();ok(Math.abs(z0-(-.12))<.002,'vorher OK Bodenplatte −0.12 '+z0);
// Text anklicken und eintippen
const box=await p.locator('[data-aufed="B:0"] text').nth(2).boundingBox();await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await W(300);
ok(await p.locator('#aufEd textarea').count()===1,'Klick auf den Text öffnet das Eingabefeld');
await p.fill('#aufEd textarea','Zementüberzug 30\nBodenplatte Beton 250\nXPS 120');await p.click('#aufEd [data-auf="ja"]');await W(800);
ok(await p.locator('#aufEd').count()===0,'übernommen');
const fa=await ev(()=>CAD.faOf(CAD.M.levels[0]));ok(Math.abs(fa-.03)<1e-6,'Bodenaufbau auf der Platte 3 cm '+fa);
const z1=await bp();ok(Math.abs(z1-(-.03))<.002,'Bodenplatte rückt hinauf: OK −0.03, OK fertig Boden bleibt ±0.00 '+z1);
const t1=await txt('B:0');ok(t1&&t1.length===4&&/^Zementüberzug 30/.test(t1[1])&&!t1.some(s=>/Unterlagsboden|Trittschall/.test(s)),'Text danach '+JSON.stringify(t1));
const kote=await ev(()=>[...document.querySelectorAll('#svg text')].map(t=>t.textContent).filter(s=>/OK RD/.test(s)));ok(kote.some(s=>/[−-]0\.03/.test(s)),'Kote OK RD −0.03 '+JSON.stringify(kote));
// Fehler: Bodenplatte gelöscht
const box2=await p.locator('[data-aufed="B:0"] text').nth(1).boundingBox();await p.mouse.click(box2.x+box2.width/2,box2.y+box2.height/2);await W(300);
await p.fill('#aufEd textarea','Zementüberzug 30');await p.click('#aufEd [data-auf="ja"]');await W(300);
ok(/Bodenplatte/.test(await p.locator('#aufEd .aufErr').textContent()),'ohne Bodenplatte: Hinweis, nichts geändert');await p.keyboard.press('Escape');
// Decke darüber: Regel 12 cm bleibt
const r=await ev(()=>CAD.typen.aufText(1,['Parkett 15','Unterlagsboden 50','Betondecke 280']));ok(r.err&&/12/.test(r.err),'über der Decke bleibt der Bodenaufbau 12 cm '+JSON.stringify(r));
await ev(()=>CAD.undo());await W(400);ok(Math.abs(await ev(()=>CAD.faOf(CAD.M.levels[0]))-.12)<1e-6,'Ctrl+Z holt den alten Aufbau zurück');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
