// Import: Bestandesplan (PDF, Bild, DXF) unter Artifact-Bedingungen (strenge CSP: kein fetch zum CDN, kein Worker,
// keine blob:-Bilder) und IFC aus Revit/Archicad bearbeitbar übernehmen (eigener Export IFC4, Revit-IFC2X3-Fixture).
const {oeffnen}=require('./hilfe.cjs');const {ulMenu}=require('./ul-hilfe.cjs');const fs=require('fs'),os=require('os'),path=require('path');
const FX=f=>path.join(__dirname,'fixtures',f);
const CAD_DIR='/mnt/project-files/cad/';
const CSP="default-src 'self' https://cdn.jsdelivr.net; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data:; worker-src 'none'; connect-src 'self'; font-src * data:";
const T0=Date.now();
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,m)=>{if(!c)errs.push('FEHLER: '+m);console.log((c?'ok  ':'NEIN')+' '+m+'  ['+Math.round((Date.now()-T0)/1000)+' s]')};
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'imp-'));
 const copy=(src,name)=>{const f=path.join(tmp,name);fs.copyFileSync(src,f);return f};
 // .mjs vom CDN mit richtigem Typ (wie jsdelivr), Seite mit CSP wie im claude.ai-Artifact
 await p.route(u=>u.href.startsWith('https://cdn.jsdelivr.net/npm/')&&u.href.endsWith('.mjs'),r=>{const m=r.request().url().replace('https://cdn.jsdelivr.net/npm/','').match(/^((?:@[^/]+\/)?[^/@]+@[^/]+)\/(.*)$/);r.fulfill({path:path.join('/tmp/cdn',m[1],'package',m[2]),contentType:'application/javascript'})});
 await p.route(u=>u.pathname==='/index.html',async r=>{const res=await r.fetch();r.fulfill({response:res,headers:{...res.headers(),'content-security-policy':CSP}})});
 await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
 const choose=async(sel,file)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles(file)};
 const visible=async()=>p.evaluate(()=>{const r=document.querySelector('#svg').getBoundingClientRect();return [...document.querySelectorAll('#svg [data-ul]')].filter(e=>{const b=e.getBoundingClientRect();return b.width>50&&b.height>50&&b.right>r.left&&b.left<r.right&&b.bottom>r.top&&b.top<r.bottom}).map(e=>e.dataset.ul)});
 const ans=()=>p.textContent('#ans');
 /* ---------- 1. Bestandesplan laden ---------- */
 await p.selectOption('#proj','leer');await p.waitForTimeout(200);
 await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);ok(await p.isVisible('#ulp'),'Import › Bestand / Unterlage öffnet das Feld Unterlage');// mod:register ein Knopf
 // PDF
 const pdf=fs.existsSync(CAD_DIR)&&fs.readdirSync(CAD_DIR).find(f=>/\.pdf$/i.test(f))?path.join(CAD_DIR,fs.readdirSync(CAD_DIR).find(f=>/\.pdf$/i.test(f))):FX('probe-plan.pdf');
 await choose('[data-u="laden"]',copy(pdf,'plan.pdf'));
 await p.waitForFunction(()=>Object.values(UNTERLAGE.UL).flat().some(u=>u.pages),null,{timeout:60000});await p.waitForTimeout(400);
 let v=await visible();ok(v.length===1,'PDF ist im Plan sichtbar ('+(await ans()).slice(10,90)+')');
 ok(await p.evaluate(()=>document.querySelector('#svg image[data-ul]').getAttribute('href').startsWith('data:')),'blob:-Bilder gesperrt → data:-Adresse');
 if(await p.isVisible('#ul_pg')){await p.selectOption('#ul_pg','2');await p.waitForFunction(()=>UNTERLAGE.cur().page===2,null,{timeout:30000});ok(true,'PDF Seite 2 gewählt')}
 await p.screenshot({path:'/tmp/cadtest-imp-pdf.png'});
 // Bild (1:100): Massstab über zwei Punkte und bekannte Länge
 const png=fs.existsSync(CAD_DIR+'802 Probe E0 v4 - A-EG-1-100.png')?CAD_DIR+'802 Probe E0 v4 - A-EG-1-100.png':FX('probe-eg-100.png');
 await choose('[data-u="laden"]',copy(png,'eg-100.png'));await p.waitForFunction(()=>UNTERLAGE.cur()&&UNTERLAGE.cur().kind==='img'&&!UNTERLAGE.cur().pages,null,{timeout:20000});await p.waitForTimeout(400);
 v=await visible();ok(v.includes(await p.evaluate(()=>UNTERLAGE.act)),'Bild ist im Plan sichtbar');
 const sc=async m=>p.evaluate(m=>{const s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},m);
 const box=await p.evaluate(()=>{const u=UNTERLAGE.cur();const b=document.querySelector('#svg image[data-ul="'+u.id+'"]').getBoundingClientRect();return[b.left,b.top,b.width,b.height]});
 const s0=await p.evaluate(()=>UNTERLAGE.cur().s);
 await ulMenu(p,'Massstab korrigieren');/* mod:unterlage2 Korrektur über Rechtsklick */const A=[box[0]+box[2]*.3,box[1]+box[3]*.5],B=[box[0]+box[2]*.7,box[1]+box[3]*.5];
 await p.mouse.click(...A);await p.waitForTimeout(80);await p.mouse.click(...B);await p.waitForTimeout(150);
 const d0=await p.evaluate(()=>Math.hypot(UNTERLAGE.pts[1][0]-UNTERLAGE.pts[0][0],UNTERLAGE.pts[1][1]-UNTERLAGE.pts[0][1]));
 await p.fill('#ul_len',(d0*2).toFixed(3));await p.keyboard.press('Enter');await p.waitForTimeout(150);
 const s1=await p.evaluate(()=>[UNTERLAGE.cur().s,UNTERLAGE.cur().cal]);ok(Math.abs(s1[0]/s0-2)<.02&&s1[1],'Bild massstäblich eingepasst (Faktor '+(s1[0]/s0).toFixed(3)+')');
 await p.screenshot({path:'/tmp/cadtest-imp-bild.png'});
 // DXF (Kopie, Original bleibt unverändert)
 const dxf=fs.existsSync(CAD_DIR+'802 Probe E0 v4 - A-EG.dxf')?CAD_DIR+'802 Probe E0 v4 - A-EG.dxf':FX('probe-eg.dxf');
 await choose('[data-u="laden"]',copy(dxf,'eg.dxf'));await p.waitForFunction(()=>UNTERLAGE.cur()&&UNTERLAGE.cur().kind==='dxf',null,{timeout:20000});await p.waitForTimeout(300);
 ok((await visible()).length>=1&&await p.locator('#svg g[data-ul] path').count()>0,'DXF ist im Plan sichtbar');
 // Gespeichert: grosse Bilder in IndexedDB, nach Neuladen wieder da
 await p.waitForTimeout(600);
 // DWG / Revit: klare Meldung
 await choose('[data-u="laden"]',(()=>{const f=path.join(tmp,'plan.dwg');fs.writeFileSync(f,'AC1032');return f})());await p.waitForTimeout(300);
 ok(/DXF/.test(await ans())&&/DWG/.test(await ans()),'DWG: Hinweis «als DXF oder PDF exportieren»');
 await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>{const L=Object.values(UNTERLAGE.UL).flat();return L.length===3&&L.filter(u=>u.kind==='img').every(u=>u.img.src&&u.img.src.startsWith('data:'))}),'Unterlagen nach Neuladen wieder da (Bilder aus IndexedDB)');
 await p.evaluate(()=>{for(const u of Object.values(UNTERLAGE.UL).flat())u.vis=false});
 /* ---------- 2. IFC: eigener IFC4-Export wieder einlesen ---------- */
 await p.selectOption('#proj','bsp');await p.waitForTimeout(400);
 const [d]=await Promise.all([p.waitForEvent('download'),p.click('#rb [data-rbk="ex:ifc"]')/* mod:aufr */]);const own=path.join(tmp,'eigen.ifc');fs.copyFileSync(await d.path(),own);
 const ref0=await p.evaluate(()=>({w:CAD.M.walls.length,o:CAD.M.open.length,r:CAD.M.rooms.length,t:CAD.M.walls.map(w=>w.type).sort().join()}));
 const rvt=path.join(tmp,'haus.rvt');fs.writeFileSync(rvt,'x');
 await choose('[data-pb="ein:ifc"]',rvt);await p.waitForSelector('#impx h3');ok(/Exportieren › IFC/.test(await p.textContent('#impx')),'.rvt: Hinweis, wie man in Revit IFC exportiert');
 await p.click('#impx [data-ix="zu"]');
 const pln=path.join(tmp,'haus.pln');fs.writeFileSync(pln,'x');await choose('[data-pb="ein:ifc"]',pln);await p.waitForSelector('#impx h3');ok(/Speichern unter › IFC/.test(await p.textContent('#impx')),'.pln: Hinweis für Archicad');await p.click('#impx [data-ix="zu"]');
 await choose('[data-pb="ein:ifc"]',own);await p.click('#ifcQ [data-ifcq="own"]');/* mod:register Frage */await p.waitForSelector('#impx #ixsum',{timeout:30000});
 const sum=await p.textContent('#impx #ixsum');console.log('   ',sum);ok(new RegExp(ref0.w+' Wände').test(sum)&&/2 Geschosse/.test(sum),'Vorschau: Zusammenfassung');
 ok(await p.locator('#ixsk polygon').count()>4,'Vorschau: Grundriss-Skizze');
 await p.screenshot({path:'/tmp/cadtest-imp-vorschau.png'});
 await p.click('#impx [data-ix="ok"]');await p.waitForTimeout(600);
 const m1=await p.evaluate(()=>({w:CAD.M.walls.length,o:CAD.M.open.length,r:CAD.M.rooms.length,t:CAD.M.walls.map(w=>w.type).sort().join(),lv:CAD.M.levels.map(l=>l.id+':'+l.z+'/'+l.h).join(),neu:Object.keys(CAD.M.wtImport||{}).length,f:CAD.M.open.filter(o=>o.kind==='fenster').map(o=>Math.round(o.w*100)+'/'+Math.round(o.h*100)+'/'+Math.round(o.sill*100)).sort().join()}));
 console.log('   ',JSON.stringify(m1),JSON.stringify(ref0));
 ok(m1.w===ref0.w&&m1.o===ref0.o&&m1.r===ref0.r,'Eigenes IFC4 zurück: gleich viele Wände, Öffnungen, Räume');
 ok(m1.t===ref0.t&&m1.neu===0,'Wandtypen wiedererkannt (keine neuen Typen)');
 ok(m1.lv==='EG:0/2.8,OG:2.8/2.8','Geschosse mit Höhen');
 await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-imp-eigen.png'});
 // Bearbeitbar: Wand anklicken und rechts ändern
 const wsel=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.lv==='EG');const I=CAD.info(w),c=CAD.pt(I,I.L/2,0),s=CAD.W2S(c),r=CAD.svg.getBoundingClientRect();return{id:w.id,x:r.left+s[0],y:r.top+s[1]}});
 await p.click('[data-t="sel"]').catch(()=>{});await p.mouse.click(wsel.x,wsel.y);await p.waitForTimeout(300);ok(await p.evaluate(()=>!!CAD.sel&&CAD.sel.startsWith('W')),'übernommene Wand lässt sich anwählen: '+await p.evaluate(()=>CAD.sel));
 /* ---------- 3. Revit-IFC2X3 (Fixture) ---------- */
 await choose('[data-pb="ein:ifc"]',FX('revit-ifc2x3.ifc'));await p.click('#ifcQ [data-ifcq="own"]');/* mod:register Frage */await p.waitForSelector('#impx #ixsum',{timeout:30000});
 const s2=await p.textContent('#impx');ok(/5 Wände \(1 Schichtwand zusammengeführt\)/.test(s2)&&/2 Fenster/.test(s2)&&/1 Tür(?!en)/.test(s2)&&/Räume werden aus den Wänden erkannt/.test(s2),'Revit-Vorschau: Schichtwände zusammengeführt, Fenster, Türen');
 ok(/Landeskoordinaten/.test(s2)&&/10\.0°/.test(s2)&&/±0\.00/.test(s2),'LV95 verschoben, Drehung 10° erkannt, Höhe auf ±0.00');
 await p.screenshot({path:'/tmp/cadtest-imp-revit-vorschau.png'});
 await p.click('#impx [data-ix="ok"]');await p.waitForTimeout(800);
 const m2=await p.evaluate(()=>({w:CAD.M.walls.map(w=>[w.type,+w.a[0].toFixed(2),+w.a[1].toFixed(2),+w.b[0].toFixed(2),+w.b[1].toFixed(2)]),o:CAD.M.open.map(o=>[o.kind,o.w,o.h,o.sill,CAD.M.walls.find(w=>w.id===o.wall).type]),r:CAD.M.rooms.length,
  st:CAD.M.stairs.length,c:(CAD.M.stuetzen||[]).length,lv:CAD.M.levels.map(l=>l.id+'/'+l.name+'/'+l.h+'/'+(l.db||'')).join(),lv95:CAD.M.lv95,ref:CAD.austausch.REFS.map(r=>r.objs.map(o=>o.typ).join()).join('|')}));
 console.log('   ',JSON.stringify(m2));
 ok(m2.w.length===5&&m2.w.filter(w=>w[0]==='AW36').length===4&&m2.w.filter(w=>w[0]==='IW15').length===1,'Revit: 4 Aussenwände = AW 33.5 (Putz abgetrennt), 1 Innenwand IW 12.5');
 ok(m2.w.every(w=>Math.abs(w[1]-w[3])<.01||Math.abs(w[2]-w[4])<.01),'Wände rechtwinklig ausgerichtet');
 ok(m2.o.length===3&&m2.o.some(o=>o[0]==='fenster'&&o[1]===1.2&&o[2]===1.4&&Math.abs(o[3]-.9)<.01)&&m2.o.some(o=>o[0]==='tuer'&&o[1]===.9&&o[2]===2.1&&o[4]==='IW15'),'Fenster 120/140 Brüstung 90 und Tür 90/210 in ihrer Wand');
 ok(m2.r===2,'2 Räume aus den Wänden erkannt');
 ok(m2.st===1&&m2.c===1,'Treppe und Stütze übernommen');
 ok(/EG\/Erdgeschoss\/2\.9\/0\.25/.test(m2.lv),'Geschoss EG 2.90, Decke 25 cm aus IfcSlab');
 ok(m2.lv95&&m2.lv95.e>2600000&&m2.lv95.n>1200000,'LV95-Verschiebung im Projekt gespeichert');
 ok(/IFCROOF/.test(m2.ref)&&!/IFCCHIMNEY/.test(m2.ref),'Dach als 3D-Referenz (alte Import-Referenz ersetzt)');ok(await p.evaluate(()=>CAD.M.roof.typ==='kein'),'kein zweites automatisches Dach');
 await p.evaluate(()=>{CAD.M.cur='EG';CAD.fitPlan();CAD.refresh()});await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-imp-revit.png'});
 await p.click('[data-pb="3:"]').catch(()=>{});await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/cadtest-imp-revit-3d.png'});await p.click('[data-pb="l:EG"]').catch(()=>{});
 // Rückgängig holt das vorherige Modell
 await p.click('#undo');await p.waitForTimeout(400);ok(await p.evaluate(n=>CAD.M.walls.length===n,m1.w),'Rückgängig: vorheriges Modell wieder da');
 // Nur als Referenz
 const nref=await p.evaluate(()=>CAD.austausch.REFS.length);
 await choose('[data-pb="ein:ifc"]',FX('revit-ifc2x3.ifc'));await p.click('#ifcQ [data-ifcq="ref"]');await p.waitForFunction(n=>CAD.austausch.REFS.length===n+1,nref,{timeout:60000});// mod:register Frage › Referenz
 ok(await p.evaluate(n=>CAD.austausch.REFS.length===n+1&&CAD.austausch.REFS[n].objs.length>=10,nref),'Nur als Referenz: alle Körper im 3D');
 // Befehl
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),(async()=>{await p.fill('#cmd','ifc übernehmen');await p.press('#cmd','Enter')})()]);ok(!!fc,'Befehl «ifc übernehmen» öffnet die Dateiwahl');
 const real=errs.filter(e=>!/Content Security Policy|Refused to connect|Fetch API cannot load|ERR_BLOCKED/.test(e));errs.length=0;errs.push(...real);
 {while(errs.some(e=>/wasm|falling back to ArrayBuffer/i.test(e)&&!/FEHLER/.test(e)))errs.splice(errs.findIndex(e=>/wasm|falling back to ArrayBuffer/i.test(e)&&!/FEHLER/.test(e)),1)}/* mod:register CSP wie im Artifact sperrt das WASM von web-ifc → Referenz über den eigenen STEP-Leser */console.log('errs',errs);await zu()})();
