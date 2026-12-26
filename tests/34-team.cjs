// Team: Verlauf, Variante aus Stand, Datei/Zusammenführen, Live zwischen Tabs, API/postMessage/MCP, Punktwolke, Aufmass, Freiform, Vorhangfassade, Tragwerk, 4D, IFC
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),path=require('path');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
// 1. Name = angemeldeter Benutzer (mod:aufr: keine eigene Abfrage im Verlauf; Prototyp: Datei › Einstellungen)
ok(!(await p.$('#tmName')),'keine Namensabfrage im Verlauf');
await p.click('[data-rbk="x:Grundlagen/Einstellungen"]');await p.evaluate(()=>{if(CAD.grundlagen&&CAD.grundlagen.offen)CAD.grundlagen.schliessen()});/* mod:menue7 Feld Grundlagen (öffnet mit dem Register) zu */await p.click('#einstDlg [data-es="edit"]');await p.fill('#einstDlg [data-esf="name"]','Christian');await p.click('#einstDlg [data-es="ok"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.querySelector('#tmVu').innerText.includes('Christian')),'Name gesetzt');
// 2. Raum zeichnen (zwei Klicks)
await p.keyboard.press('r');for(const q of [[11.5,.5],[14,3]])await p.mouse.click(...await p.evaluate(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q));await p.waitForTimeout(300);await p.keyboard.press('Escape');
let last=await p.evaluate(()=>CAD.team.H.entries.at(-1));console.log(last.desc);ok(last.user==='Christian'&&/Raum|Wände/.test(last.desc),'Verlauf: Raum gezeichnet');
const nAfterRoom=await p.evaluate(()=>CAD.team.H.entries.length);
// 3. Wandtyp ändern über API
const wid=await p.evaluate(()=>CAD.M.walls.find(w=>w.type==='IW15'&&w.lv==='EG').id);
await p.evaluate(id=>CAD.api.call('set_property',{id,eigenschaft:'wandtyp',wert:'IW20'}),wid);
last=await p.evaluate(()=>CAD.team.H.entries.at(-1).desc);ok(last.includes('Wand '+wid+' Wandtyp geändert'),'Verlauf: '+last);
// 4. Früheren Stand anklicken, als Variante abzweigen
await p.click('[data-rbk="x:Grundlagen/Verlauf"]');await p.click(`#tmVl [data-tme]:nth-child(3)`);await p.waitForTimeout(200);
await p.click('[data-tma="var"]');await p.waitForTimeout(300);
const v=await p.evaluate(()=>[CAD.M.av,CAD.M.variants.join(),CAD.M.walls.length,CAD.M.store.walls.filter(w=>(w.hide||[]).includes('V1')).length]);console.log(v);ok(v[0]==='V1'&&v[3]>0,'Variante V1 aus früherem Stand');
await p.selectOption('#vsel2','Basis');await p.waitForTimeout(300);
// 5. Speichern (Menü) und Zusammenführen
const [d]=await Promise.all([p.waitForEvent('download'),(async()=>{await p.click('#tmProj');await p.click('[data-tm="save"]')})()]);
const file=JSON.parse(fs.readFileSync(await d.path(),'utf8'));ok(file.format==='bzcad'&&file.verlauf.length>=3,'Datei .bzcad mit Verlauf');
// «Anna» ändert dieselbe Wand anders und legt einen Raum an
const th=JSON.parse(JSON.stringify(file));th.von='Anna';const tw=th.model.store.walls.find(w=>w.id===wid&&!w.var);tw.type='LW10';const tr=JSON.parse(JSON.stringify(th.model.store.rooms[0]));tr.id='R90';tr.name='Annas Raum';tr.poly=tr.poly.map(q=>[q[0]+30,q[1]]);th.model.store.rooms.push(tr);
th.verlauf.push({id:'anna1',t:Date.now(),user:'Anna',desc:'Wand geändert'});fs.writeFileSync('/tmp/cadtest-anna.bzcad',JSON.stringify(th));
await p.evaluate(id=>CAD.api.call('set_property',{id,eigenschaft:'wandtyp',wert:'AW36'}),wid);
await p.click('#tmProj');const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-tm="merge"]')]);await fc.setFiles('/tmp/cadtest-anna.bzcad');await p.waitForTimeout(500);
let m=await p.evaluate(()=>[CAD.team.CONF.length,CAD.M.rooms.some(r=>r.id==='R90'),document.querySelectorAll('[data-konflikt]').length,document.querySelector('#props').innerText]);console.log(m.slice(0,3));
ok(m[0]===1&&m[1]&&m[2]===1,'Zusammenführen: 1 Konflikt markiert, Annas Raum übernommen');
await p.screenshot({path:'/tmp/cadtest-team-konflikt.png'});
await p.click('[data-tmc="0:t"]');await p.waitForTimeout(200);ok(await p.evaluate(id=>CAD.M.walls.find(w=>w.id===id).type,wid)==='LW10','Konflikt: Fassung Anna gewählt');
await p.click('[data-tma="cok"]');ok(await p.evaluate(()=>CAD.team.CONF.length)===0,'Konflikte erledigt');
// 6. Live zwischen zwei Tabs
// zweiter «Tab» als iframe derselben Seite (gleicher Browser-Speicher)
await p.evaluate(()=>{const f=document.createElement('iframe');f.id='tab2';f.src='index.html';f.style.cssText='position:fixed;right:0;bottom:0;width:900px;height:600px;z-index:99;background:#fff';document.body.appendChild(f)});
await p.waitForFunction(()=>{const w=document.querySelector('#tab2').contentWindow;return w.CAD&&w.CAD.M&&w.CAD.M.levels&&w.CAD.team});await p.waitForTimeout(800);
const p2=p.frames().find(f=>f!==p.mainFrame());
await p2.click('#tmProj');await p2.click('[data-tm="live"]');await p.evaluate(()=>CAD.team.setLive(false));await p.evaluate(()=>document.querySelector('#tmProj').click());await p.evaluate(()=>document.querySelector('[data-tm="live"]').click());/* mod:register Knopf Team steht weiter rechts (Referenzmodelle davor) → Menü unter dem iframe */await p.waitForTimeout(500);
await p2.evaluate(()=>{CAD.team.setLive(false);CAD.team.setLive(true)});await p.waitForTimeout(600);
ok(await p2.evaluate(()=>CAD.M.rooms.some(r=>r.id==='R90')),'Live: Stand übernommen');
await p.evaluate(()=>CAD.api.add_room({x0:40,y0:0,breite:3,tiefe:3,name:'Live-Raum'}));await p.waitForTimeout(400);
ok(await p2.evaluate(()=>CAD.M.rooms.some(r=>r.name==='Live-Raum')&&CAD.team.H.entries.at(-1).desc.includes('(live)')),'Live: Raum im zweiten Tab');
await p2.evaluate(()=>CAD.team.setLive(false));await p.evaluate(()=>CAD.team.setLive(false));await p.evaluate(()=>document.querySelector('#tab2').remove());
// 7. API, postMessage, MCP-Datei
const mcp=await p.evaluate(async()=>{const j=await (await fetch('mod/mcp-tools.json')).json();return JSON.stringify(j.tools)===JSON.stringify(CAD.api.tools())});ok(mcp,'mcp-tools.json = CAD.api.tools()');
const pm=await p.evaluate(()=>new Promise(r=>{window.addEventListener('message',e=>{if(e.data&&e.data.typ==='bzcad-antwort')r(e.data)});window.postMessage({typ:'bzcad',id:7,befehl:'list_elements',args:{art:'raum',geschoss:'EG'}},'*')}));ok(pm.ok&&pm.id===7&&pm.ergebnis.length>3,'postMessage list_elements');
const ifc=await p.evaluate(()=>CAD.api.call('export_ifc',{}).ergebnis.inhalt);ok(/FILE_SCHEMA\(\('IFC4'\)\)/.test(ifc)&&/IFCWALL\(/.test(ifc)&&/IFCSPACE\(/.test(ifc)&&!/[^\x00-\x7f]/.test(ifc),'IFC4-Export');
fs.writeFileSync('/tmp/cadtest-team.ifc',ifc);
ok((await p.evaluate(()=>CAD.api.call('add_wall',{x1:0,y1:0,x2:0.01,y2:0}))).ok===false,'API meldet Fehler');
// 8. Punktwolke (LV95-Koordinaten) laden
{const L=[];for(let i=0;i<120000;i++){const s=Math.random(),z=Math.random()*2.6,side=i%4;let x,y;if(side===0){x=s*10.33;y=0}else if(side===1){x=10.33;y=s*8.6}else if(side===2){x=s*10.33;y=8.6}else{x=0;y=s*8.6}L.push((2650000+x).toFixed(3)+' '+(1250000+y).toFixed(3)+' '+(400+z).toFixed(3)+' 120 90 200')}fs.writeFileSync('/tmp/cadtest-wolke.xyz',L.join('\n'))}
const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-pb="tm:pc"]')]);await fc2.setFiles('/tmp/cadtest-wolke.xyz');await p.waitForTimeout(1200);
let pc=await p.evaluate(()=>[CAD.team.PC&&CAD.team.PC.n,CAD.team.PC.off.join(),document.querySelector('[data-pc]')?document.querySelector('[data-pc]').getAttribute('d').length:0,!!CAD.model3.children.find(o=>o.isPoints)]);console.log(pc);
ok(pc[0]===120000&&pc[2]>1000&&pc[3],'Punktwolke im Grundriss und 3D');
await p.fill('[data-tp="b0"]','50');await p.press('[data-tp="b0"]','Tab');await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/cadtest-team-wolke.png'});
await p.click('[data-tma="pcdel"]');
// 9. Aufmass (Tablet)
await p.setViewportSize({width:1024,height:768});
await p.click('[data-pb="tm:auf"]');await p.waitForTimeout(200);
await p.click('#tmAuf [data-au^="r:"]');await p.waitForTimeout(200);
await p.click('[data-aw="0"]');await p.keyboard.type('vier Meter zwölf');await p.keyboard.press('Enter');await p.keyboard.type('3,05');
await p.setInputFiles('[data-af="0"]',{name:'w.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8Dwn4GBgYGJgYGBAQAm8gID4nB2/gAAAABJRU5ErkJggg==','base64')});await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/cadtest-team-aufmass.png'});
await p.click('[data-au="save"]');await p.waitForTimeout(200);
const au=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.aufmass);return r&&[r.aufmass.werte[0],r.aufmass.werte[1],(r.fotos||[]).length]});console.log(au);ok(au&&au[0]===4.12&&au[1]===3.05&&au[2]===1,'Aufmass mit Diktat-Text und Foto gespeichert');
await p.click('[data-au="back"]');await p.click('[data-au="neu"]');await p.fill('[data-an="name"]','Keller neu');
await p.click('[data-anl="0"]');await p.keyboard.type('5.20');await p.keyboard.press('Enter');await p.keyboard.type('380');await p.click('[data-au="nmake"]');await p.waitForTimeout(300);
const nr=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.name==='Keller neu');if(!r)return null;const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]);return[+(Math.max(...xs)-Math.min(...xs)).toFixed(3),+(Math.max(...ys)-Math.min(...ys)).toFixed(3)]});ok(nr&&nr[0]===5.2&&nr[1]===3.8,'Neuer Raum aus Massen 5.20 x 3.80');
await p.click('[data-au="back"]');await p.click('[data-au="zu"]');await p.setViewportSize({width:1440,height:860});await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.team.parseMass('drei Meter fünf')===3.05&&CAD.team.parseMass('4.120')===4.12&&CAD.team.parseMass('drei komma vier fünf')===3.45),'Diktat-Zahlen');
// 10. Freiform zeichnen
await p.evaluate(()=>window.__cad.fitPlan());await p.waitForTimeout(200);
await p.click('[data-pb="tm:ff"]');{await p.evaluate(()=>{const c=CAD.pv;c.cx=8;c.cy=-6;c.s=45;CAD.renderPlan()});const Q=[];for(const q of [[4,-4],[8,-4],[8.5,-7],[4.3,-7.2]])Q.push(await p.evaluate(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q));for(const q of Q.slice(0,3))await p.mouse.click(...q);await p.mouse.dblclick(...Q[3])}await p.waitForTimeout(300);
const ff=await p.evaluate(()=>CAD.M.forms.length&&CAD.M.forms[0]);ok(ff&&ff.poly.length===4,'Freiform gezeichnet');
await p.fill('[data-tf="h"]','250');await p.press('[data-tf="h"]','Tab');await p.fill('[data-tf="top"]','40');await p.press('[data-tf="top"]','Tab');await p.waitForTimeout(200);
ok(await p.evaluate(()=>CAD.M.forms[0].h===2.5&&CAD.M.forms[0].top===.4),'Freiform Höhe/Loft');
// 11. Vorhangfassade: Südwand von Wohnen als VF
const sw=await p.evaluate(()=>{const w=CAD.M.walls.filter(w=>w.lv==='EG'&&w.type.startsWith('AW')&&Math.abs(w.a[1]-w.b[1])<.01).sort((a,b)=>a.a[1]-b.a[1])[0];CAD.api.set_property({id:w.id,eigenschaft:'wandtyp',wert:'VF'});return w.id});
await p.evaluate(id=>CAD.select(id),sw);await p.waitForTimeout(200);ok(await p.evaluate(()=>!!document.querySelector('[data-tvf="ax"]')),'VF: Raster im Eigenschaftenfeld');
await p.fill('[data-tvf="ax"]','90');await p.press('[data-tvf="ax"]','Tab');await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/cadtest-team-plan.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(400);ok(await p.evaluate(()=>!!document.querySelector('[data-vfe]')),'VF in Fassade Süd');
await p.screenshot({path:'/tmp/cadtest-team-fassade.png'});
// 12. Tragwerk
await p.evaluate(()=>CAD.api.set_structure({quelle:'Test',elemente:[{typ:'stuetze',a:[5,4,0],b:[5,4,2.8],breite_m:.25},{typ:'traeger',a:[0.5,4,2.6],b:[9.8,4,2.6],breite_m:.2,hoehe_m:.4}]}));
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);ok(await p.evaluate(()=>!!document.querySelector('[data-tw]')),'Tragwerk im Grundriss');
// 13. 3D und 4D
await p.click('[data-pb="3:"]');await p.waitForTimeout(600);await p.screenshot({path:'/tmp/cadtest-team-3d.png'});
await p.click('#tm4d');await p.waitForTimeout(400);
const r4=p.locator('#tm4r');const bb=await r4.boundingBox();await p.mouse.click(bb.x+bb.width*0.3,bb.y+bb.height/2);await p.waitForTimeout(400);
const s4=await p.evaluate(()=>[document.querySelector('#tm4l').textContent,CAD.model3.children.filter(o=>o.isMesh&&o.userData.tmIds).reduce((s,m)=>s+m.userData.ids.length,0),CAD.model3.children.filter(o=>o.isMesh&&o.userData.tmIds).reduce((s,m)=>s+m.userData.tmIds.length,0)]);console.log(s4);
ok(s4[1]<s4[2]*0.8&&/Rohbau|Fundament/.test(s4[0]),'4D: Baufortschritt');
await p.screenshot({path:'/tmp/cadtest-team-4d.png'});
await p.click('#tm4d');await p.waitForTimeout(300);
// 14. Datei wieder öffnen
const [d2]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>{document.querySelector('#tmProj').click();document.querySelector('[data-tm="save"]').click()})]);const f2=await d2.path();
await p.evaluate(()=>{CAD.setModel(CAD.blank());CAD.commit()});await p.click('#tmProj');ok(await p.isVisible('[data-tm="open"]'),'Menü offen');await p.setInputFiles('#tmFile',f2);await p.waitForFunction(()=>CAD.M.forms.length===1,null,{timeout:5000});
ok(await p.evaluate(()=>CAD.M.forms.length===1&&CAD.M.rooms.some(r=>r.name==='Keller neu')&&CAD.team.H.entries.at(-1).desc.startsWith('Projekt geöffnet')),'Datei geöffnet');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
