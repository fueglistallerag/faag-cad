// Phasen (Christian 16.12.2026): zuerst Bestand zeichnen, dann auf Umbau umstellen; Bestand löschen → wählen «Abbruch (gelb)» oder «Ganz weg» (Fehler/Korrektur); Phase je Bauteil umstellbar
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.walls&&CAD.M.walls.length&&CAD.kontext,null,{timeout:20000});await p.waitForTimeout(300);
// Phase Bestand wählen (echte Auswahl oben), Bestand: alle Wände sind Bestand
await p.selectOption('#phsel','bestand');await p.waitForTimeout(150);
await ev(()=>{CAD.M.walls.forEach(w=>{w.ph='b';delete w.ab});CAD.M.open.forEach(o=>{o.ph='b';delete o.ab});CAD.commit()});
const ids=await ev(()=>CAD.M.walls.filter(w=>w.lv===CAD.M.cur&&!w.bg).slice(0,4).map(w=>w.id));
const mid=async id=>p.evaluate(id=>{for(const e of document.querySelectorAll(`#svg [data-id="${id}"]`)){const r=e.getBoundingClientRect();for(const f of [.5,.3,.7,.15,.85]){const x=r.width>r.height?r.x+r.width*f:r.x+r.width/2,y=r.width>r.height?r.y+r.height/2:r.y+r.height*f,h=document.elementFromPoint(x,y),d=h&&h.closest&&h.closest('[data-id]');if(d&&d.dataset.id===id)return[x,y]}}return null},id);
const pick=async id=>{const m=await mid(id);await p.mouse.click(m[0],m[1]);await p.waitForTimeout(150);return ev(()=>CAD.sel)};
// in Phase Bestand: Entf löscht direkt (kein Abbruch)
let s=await pick(ids[3]);ok(s===ids[3],'Klick wählt die Wand '+s);
await p.keyboard.press('Delete');await p.waitForTimeout(200);
ok(!(await ev(()=>!!document.querySelector('#kxDel'))),'Phase Bestand: keine Rückfrage');
ok(await ev(id=>!CAD.M.walls.some(w=>w.id===id),ids[3]),'Phase Bestand: Wand ganz gelöscht');
// umstellen auf Umbau
await p.selectOption('#phsel','umbau');await p.waitForTimeout(200);
s=await pick(ids[0]);ok(s===ids[0],'Umbau: Klick wählt Bestandeswand');
await p.keyboard.press('Delete');await p.waitForTimeout(200);
ok(await ev(()=>!!document.querySelector('#kxDel')),'Umbau: Entf auf Bestand fragt nach');
const txt=await ev(()=>document.querySelector('#kxDel').innerText);ok(/Abbruch/.test(txt)&&/Ganz weg/.test(txt),'Auswahl Abbruch / Ganz weg');
await p.keyboard.press('Enter');await p.waitForTimeout(200);
ok(await ev(id=>{const w=CAD.M.walls.find(x=>x.id===id);return w&&w.ab===true},ids[0]),'Enter = Abbruch (gelb), Wand bleibt');
ok(!(await ev(()=>!!document.querySelector('#kxDel'))),'Rückfrage zu');
// gelb gezeichnet
ok(await ev(()=>/c9a000|f2c200/i.test(CAD.svg.innerHTML)),'Abbruch im Plan gelb');
// zweite Wand: «Ganz weg» anklicken
await pick(ids[1]);await p.keyboard.press('Delete');await p.waitForTimeout(200);
await p.click('#kxDel [data-d="weg"]');await p.waitForTimeout(200);
ok(await ev(id=>!CAD.M.walls.some(w=>w.id===id),ids[1]),'«Ganz weg» löscht die Bestandeswand');
// Esc bricht ab
await pick(ids[2]);await p.keyboard.press('Delete');await p.waitForTimeout(150);await p.keyboard.press('Escape');await p.waitForTimeout(150);
ok(await ev(id=>{const w=CAD.M.walls.find(x=>x.id===id);return w&&!w.ab},ids[2]),'Esc: nichts geändert');
// Shift+Entf löscht direkt
s=await pick(ids[2]);ok(s===ids[2],'gewählt '+s);await p.keyboard.press('Shift+Delete');await p.waitForTimeout(200);
ok(await ev(id=>!CAD.M.walls.some(w=>w.id===id),ids[2]),'Shift+Entf löscht Bestand ganz, ohne Rückfrage');
// neue Wand im Umbau: Entf löscht ohne Rückfrage
const nw=await ev(()=>{const w=CAD.addWall(CAD.M.cur,[20,20],[24,20],CAD.M.walls[0].type);CAD.commit();return (w&&w.id)||CAD.M.walls[CAD.M.walls.length-1].id});
ok(await ev(id=>(CAD.M.walls.find(w=>w.id===id)||{}).ph==='n',nw),'Neu gezeichnet im Umbau = Neu');
await ev(id=>{CAD.sel=id;CAD.renderPlan()},nw);await p.locator('#svg').hover();await p.keyboard.press('Delete');await p.waitForTimeout(200);
ok(await ev(id=>!CAD.M.walls.some(w=>w.id===id)&&!document.querySelector('#kxDel'),nw),'Neues Bauteil: Entf löscht direkt');
// Rechtsklick auf Bestandeswand: zwei Einträge, Phase umstellbar
const w4=await ev(()=>CAD.M.walls.find(w=>w.lv===CAD.M.cur&&!w.bg&&w.ph==='b'&&!w.ab).id);
const m4=await mid(w4);await p.mouse.click(m4[0],m4[1],{button:'right'});await p.waitForTimeout(250);
const mt=await ev(()=>(document.querySelector('#kxMenu')||{}).innerText||'');
ok(/Abbruch \(gelb\)/.test(mt)&&/Ganz löschen/.test(mt),'Rechtsklick: «Abbruch (gelb)» und «Ganz löschen»');
await p.click('#kxMenu [data-kxph="n"]');await p.waitForTimeout(200);
ok(await ev(id=>(CAD.M.walls.find(w=>w.id===id)||{}).ph==='n',w4),'Phase von Hand auf Neu');
await p.mouse.click(m4[0],m4[1],{button:'right'});await p.waitForTimeout(250);
await p.click('#kxMenu [data-kxph="b"]');await p.waitForTimeout(200);
ok(await ev(id=>(CAD.M.walls.find(w=>w.id===id)||{}).ph==='b',w4),'und zurück auf Bestand');
await p.mouse.click(m4[0],m4[1],{button:'right'});await p.waitForTimeout(250);
await p.locator('#kxMenu .it',{hasText:'Abbruch (gelb)'}).click();await p.waitForTimeout(200);
ok(await ev(id=>(CAD.M.walls.find(w=>w.id===id)||{}).ab===true,w4),'Rechtsklick «Abbruch (gelb)» markiert');
// Ctrl+Z holt zurück
await p.keyboard.press('Control+z');await p.waitForTimeout(200);
ok(await ev(id=>!(CAD.M.walls.find(w=>w.id===id)||{}).ab,w4),'Ctrl+Z nimmt Abbruch zurück');
console.log('errs',errs);await zu()})();
