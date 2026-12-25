// mod:kamera – Kameraansicht innen (Christian 22.12.2026): zwei Klicks im Grundriss, Ausschnitt, Tageszeit, Helligkeit, Licht im Raum,
// Bild = Rahmen, Karte fürs KI-Bild, verschieben/drehen/löschen im Plan, nicht im Druck, Rückgängig.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1100,height:700}}),ok=(c,t)=>{console.log(c?'ok  ':'FEHLT',t);if(!c)errs.push('FEHLER '+t)};
const S=q=>p.evaluate(q=>{const s=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},q),K=()=>p.evaluate(()=>CAD.M.kameras&&CAD.M.kameras[0]?JSON.parse(JSON.stringify(CAD.M.kameras[0])):null);
const offen=()=>p.waitForFunction(()=>CAD.kamera.an&&CAD.viz&&document.querySelector('#ka_n'),null,{timeout:30000});
const vorher=await p.evaluate(()=>[CAD.cam.position.toArray(),CAD.cam.fov,CAD.viz]);
// setzen
await p.click('.tool[data-t="kamera"]');await p.mouse.click(...await S([5.7,.6]));await p.mouse.move(...await S([3,2.5]));ok(await p.locator('#svg .kaS').count()===1,'Vorschau beim Zielen');await p.mouse.click(...await S([1.5,3.4]));await offen();await p.waitForTimeout(400);
let k=await K();ok(k.n==='Wohnen/Essen'&&k.lv==='EG'&&Math.abs(k.p[0]-5.7)<.02&&Math.abs(k.r-146.3)<1.5&&k.h===1.6,'Standort, Richtung, Name vom Raum, 1.60 m');
const g=await p.evaluate(()=>{const c=CAD.cam,d=new CAD.THREE.Vector3();c.getWorldDirection(d);return{vm:CAD.viewMode,y:c.position.y,x:c.position.x,z:c.position.z,r:Math.atan2(-d.z,d.x)*180/Math.PI,cut:CAD.cutTop,wuerfel:getComputedStyle(document.querySelector('#d3bar')).display,li:document.querySelector('[data-pb="ka:KA1"]').className}});
ok(g.vm==='d3'&&Math.abs(g.y-1.61)<.03&&Math.abs(g.x-5.7)<.02&&Math.abs(g.z+.6)<.02&&Math.abs(g.r-k.r)<.1&&!g.cut&&g.wuerfel==='none'&&g.li==='on','3D steht genau in der Kamera, ganzes Haus');
// Rahmen: was im Rahmen liegt, liegt im Bild; Bild und Karte haben denselben Ausschnitt
const r=await p.evaluate(async()=>{const T=CAD.THREE,R=CAD.kamera.rahmen(CAD.kamera.an),F=[[.2,3.5,.9],[.2,2.9,1.6]].map(q=>CAD.T3(...q).project(CAD.cam)).map(v=>[((v.x+1)/2*R.W-R.x)/R.w,((1-v.y)/2*R.H-R.y)/R.h]);
 const mk=document.querySelector('#kaR>i').getBoundingClientRect(),pn=document.querySelector('#rdp').getBoundingClientRect();
 const c=CAD.cam.clone();const w0=CAD.renderer.domElement.width;CAD.kamera.stellen(CAD.kamera.an,1.5,true);if(CAD.kamera.an.senk){}const B=[[.2,3.5,.9],[.2,2.9,1.6]].map(q=>CAD.T3(...q).project(CAD.cam)).map(v=>[(v.x+1)/2,(1-v.y)/2]);CAD.cam.copy(c);
 const A=await CAD.vis.aufnahme(600),d=A.bild.getContext('2d').getImageData(0,0,A.bild.width,A.bild.height).data,K=A.karte;let n=0,h=0,g=[0,0,0,0,0,0,0];for(let i=0;i<K.kat.length;i++){g[K.kat[i]]++;if(K.kat[i]===4){n++;if(d[4*i]+d[4*i+1]+d[4*i+2]<240)h++}}
 return{F,B,a:A.bild.width/A.bild.height,frei:mk.left>=pn.right,rahmen:n,dunkel:h/n,g}});
ok(r.F.every((f,i)=>Math.hypot(f[0]-r.B[i][0],f[1]-r.B[i][1])<.004),'Rahmen am Bildschirm = gespeichertes Bild '+JSON.stringify([r.F,r.B]));
ok(Math.abs(r.a-1.5)<.01&&r.frei,'Format 3:2, Fenster verdeckt den Rahmen nicht');ok(r.rahmen>200&&r.dunkel>.85,'Karte deckt sich mit dem Bild (Fensterrahmen '+r.rahmen+' Punkte, '+Math.round(r.dunkel*100)+' %)');ok(r.g[3]>200&&r.g[5]===0,'Karte kennt das Fenster');
// umschauen, Ausschnitt, gehen
const m=await p.evaluate(()=>{const R=CAD.kamera.rahmen(CAD.kamera.an),b=CAD.renderer.domElement.getBoundingClientRect();return[b.left+R.x+R.w/2,b.top+R.y+R.h/2]});
await p.mouse.move(...m);await p.mouse.down();await p.mouse.move(m[0]+60,m[1]+10);await p.mouse.up();let k2=await K();ok(k2.r>k.r+3&&k2.neig>0&&!(await p.evaluate(()=>CAD.sel)),'Ziehen schaut um, wählt nichts');
await p.mouse.wheel(0,-240);await p.waitForTimeout(100);k2=await K();ok(k2.w<74,'Mausrad macht den Ausschnitt enger');await p.keyboard.press('ArrowUp');ok((await K()).p[0]<k2.p[0]-.05,'Pfeiltaste geht vorwärts');
await p.selectOption('#ka_f','1:1');await p.fill('#ka_h','1.2');await p.waitForTimeout(150);ok(Math.abs(await p.evaluate(()=>CAD.cam.position.y)-1.21)<.03,'Augenhöhe');
// Licht
const L=()=>p.evaluate(()=>({e:CAD.renderer.toneMappingExposure,u:CAD.scene.environmentIntensity,s:CAD.sun.intensity,l:(CAD.scene.children.find(c=>c.name==='kamera-licht')||{children:[]}).children.length}));
const l0=await L();await p.click('[data-rd="dat:12-21"]');await p.fill('#rd_std','19');await p.waitForTimeout(200);const l1=await L();ok(l0.s>1&&l1.s===0&&l1.u<l0.u*.1,'21.12. um 19 Uhr ist es dunkel');
await p.check('#ka_kunst');await p.fill('#ka_hell','1');await p.waitForTimeout(200);const l2=await L();ok(l2.l===1&&Math.abs(l2.e/l1.e-2)<.01,'Licht im Raum an, Helligkeit +1 = doppelt');
ok(await p.evaluate(()=>CAD.M.render.datum!=='12-21'),'Datum gehört zur Kamera, nicht zum Aussen-3D');
await p.evaluate(()=>{CAD.fein.zeit=3000});await p.fill('#ka_n','Stube');// Abbrechen: nichts gespeichert, danach geht es wieder
{const t=Date.now();await p.click('[data-rd="png"]');await p.click('[data-rd="png"]:text("Abbrechen")');await p.waitForSelector('[data-rd="png"]:text("Bild speichern")',{timeout:60000});ok(/abgebrochen/.test(await p.evaluate(()=>document.body.innerText)),'Bild speichern lässt sich abbrechen ('+(Date.now()-t)+' ms)')}
const tb=Date.now(),[d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-rd="png"]')]).catch(async e=>{console.log('Zeiten',await p.evaluate(()=>JSON.stringify([CAD.fein.log,CAD.fein.S.probe])));throw e});console.log('Zeiten',Date.now()-tb,await p.evaluate(()=>JSON.stringify([CAD.fein.log,CAD.fein.S.probe])));ok(/Stube/.test(d.suggestedFilename()),'Bild gespeichert '+d.suggestedFilename());const b=require('fs').readFileSync(await d.path());ok(b.readUInt32BE(16)===1920&&b.readUInt32BE(20)===1920,'Bild quadratisch 1920');
// KI-Bild im selben Fenster: Innenraum, nichts dazu
await p.evaluate(()=>{window.__ki=null;CAD.bauzentro=Object.assign(CAD.bauzentro||{},{bild:async(b,o)=>{window.__ki=o;return{blob:b,anbieter:'GEMINI'}}})});
await p.click('[data-rd="art:ki"]');ok(await p.isVisible('#ka_f'),'gleiches Fenster beim KI-Bild');await p.evaluate(()=>CAD.bzserver.kiBild());const o=await p.evaluate(()=>window.__ki&&[window.__ki.art,window.__ki.prompt,!!window.__ki.vorgabe]);ok(o&&o[0]==='innen'&&/Do not add furniture/.test(o[1])&&o[2],'KI-Auftrag Innenraum');
ok(!/EXCEPTION/.test(o[1]),'ohne Text nur das Gezeichnete');await p.evaluate(()=>CAD.bzserver.zu());await p.fill('#st_vp','Vase auf dem Tisch');await p.waitForTimeout(700);ok((await K()).zus==='Vase auf dem Tisch','Ergänzung je Kamera gemerkt');
await p.evaluate(()=>CAD.bzserver.kiBild());const o2=await p.evaluate(()=>window.__ki.prompt);ok(/Do not add furniture[\s\S]*EXCEPTION[\s\S]*«Vase auf dem Tisch»/.test(o2),'Ergänzung geht mit, sonst nichts');
await p.click('[data-bzk="zu"]');
// zurück: alles wie vorher
await p.keyboard.press('Escape');await p.waitForTimeout(500);const z=await p.evaluate(()=>[CAD.viewMode,CAD.cam.fov,CAD.viz,!!CAD.cam.view&&CAD.cam.view.enabled,CAD.scene.children.some(c=>c.name==='kamera-licht')]);ok(z[0]==='plan'&&z[1]===vorher[1]&&z[2]===vorher[2]&&!z[3]&&!z[4],'Esc führt zurück in den Grundriss');
// im Plan: Symbol, nicht im Druck, ziehen, drehen, löschen, rückgängig
ok(await p.locator('#svg .kaS').count()===1&&!/kaS|data-ka=/.test(await p.evaluate(()=>CAD.sheetMarkup?CAD.sheetMarkup():'')),'Symbol im Plan, nicht auf dem Blatt');
k=await K();let q=await S(k.p);await p.mouse.move(...q);await p.mouse.down();const q2=await S([3,2]);await p.mouse.move((q[0]+q2[0])/2,(q[1]+q2[1])/2);await p.mouse.move(...q2);await p.mouse.up();k2=await K();ok(Math.hypot(k2.p[0]-3,k2.p[1]-2)<.05,'Symbol ziehen verschiebt');
const c=await p.locator('#svg [data-kag]').boundingBox();await p.mouse.move(c.x+c.width/2,c.y+c.height/2);await p.mouse.down();await p.mouse.move(...await S([3,3]));await p.mouse.move(...await S([3,4]));await p.mouse.up();ok(Math.abs((await K()).r-90)<1.5,'Punkt vorne dreht');
await p.keyboard.press('Delete');ok(!await K(),'Entf löscht');await p.keyboard.press('Control+z');k=await K();ok(k&&Math.abs(k.r-90)<1.5&&k.n==='Stube','Rückgängig');
await p.mouse.dblclick(...await S(k.p));await offen();await p.click('#pbtree [data-pb="3:"]');await p.waitForTimeout(300);ok(await p.evaluate(()=>!CAD.kamera.an&&CAD.viewMode==='d3'),'«3D-Ansicht» zeigt wieder das ganze Haus');
console.log('errs',errs);await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log(String(e.stack||e).slice(0,900));process.exit(1)});
