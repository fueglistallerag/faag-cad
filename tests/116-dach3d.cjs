// Test 116 (mod:dach3d): Dach im 3D – Leiste «Dach» bleibt im 3D, Mass antippen und eintippen, First-Griff ziehen,
// Dachgeschoss per Knopf (Wände bis unter das Dach, wachsen mit), BNO-Kniestock mit Schnellkorrektur. Kurz gehalten (SwiftShader).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({modus:'3d',viewport:{width:1440,height:860}});p.setDefaultTimeout(90000);
const F=m=>console.log('FEHLER',m),ok=(c,m)=>{if(!c)F(m);else console.log('ok',m)};
await p.waitForTimeout(1500);
await p.evaluate(()=>{const C=CAD;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(5,4,5));C.cam.position.copy(C.T3(-9,-12,11));C.ctl.update()});await p.waitForTimeout(300);
// 1. Leiste «Dach»: bleibt im 3D, Dach gewählt, Masse am Dach
await p.click('[data-pb="r:"]');await p.waitForTimeout(900);
let s=await p.evaluate(()=>({vm:CAD.viewMode,sel:CAD.sel,labs:[...document.querySelectorAll('#d3dOv .d3l')].map(e=>e.textContent),h:document.querySelectorAll('#d3dOv .d3h').length,bar:document.querySelector('#d3dBar').style.display}));
console.log(JSON.stringify(s));ok(s.vm==='d3'&&s.sel==='DACH','Leiste Dach bleibt im 3D und wählt das Dach');ok(s.labs.some(t=>/^First/.test(t))&&s.labs.some(t=>/^Neigung/.test(t))&&s.labs.some(t=>/^Kniestock/.test(t))&&s.h===3,'Masse und Griffe am Dach');ok(s.bar==='block','Dachleiste unten');
const box=async sel=>{const b=await p.locator(sel).boundingBox();return b?[b.x+b.width/2,b.y+b.height/2]:null};
// 2. Neigung antippen, 38 eintippen
let b=await box('#d3dOv .d3l[data-l="neig"]');await p.mouse.click(b[0],b[1]);await p.waitForTimeout(250);
ok(await p.evaluate(()=>!!document.querySelector('#d3dOv input.d3i')),'Eingabefeld am Mass');
await p.keyboard.press('Control+a');await p.keyboard.type('38');await p.keyboard.press('Enter');await p.waitForTimeout(900);
s=await p.evaluate(()=>({n:CAD.M.roof.neig,vm:CAD.viewMode,zF:CAD.roofGeo().zF}));console.log(JSON.stringify(s));ok(s.n===38&&s.vm==='d3','Neigung 38° eingetippt, bleibt im 3D');
// 3. First-Griff 40 px nach oben ziehen: First steigt, Neigung folgt
b=await box('#d3dOv .d3h[data-h="first"]');const zF0=s.zF;
await p.mouse.move(b[0],b[1]);await p.mouse.down();for(let i=1;i<=5;i++){await p.mouse.move(b[0],b[1]-8*i);await p.waitForTimeout(60)}await p.mouse.up();await p.waitForTimeout(900);
s=await p.evaluate(()=>({n:CAD.M.roof.neig,zF:CAD.roofGeo().zF,u:CAD.undoS.length}));console.log('First gezogen',JSON.stringify(s),zF0);ok(s.zF>zF0+.2&&s.n>38,'First-Griff hebt den First, Neigung folgt');
// 4. Dachgeschoss (Knopf in der Dachleiste)
await p.click('#d3dBar [data-dg="1"]');await p.waitForTimeout(1500);
const wall=()=>p.evaluate(()=>{const C=CAD,M=C.M,top=M.levels[M.levels.length-1],RG=C.roofGeo(),ws=M.walls.filter(w=>w.lv===top.id);let maxY=-1e9;const ids=new Set(ws.map(w=>w.id));
 // höchster Punkt der Dachgeschosswände im 3D und Unterseite Dach am First
 C.model3.traverse(o=>{if(!o.isMesh||!o.userData.ids)return;const pa=o.geometry.attributes.position;o.userData.ids.forEach((id,t)=>{if(!ids.has(id))return;for(let k=0;k<3;k++)maxY=Math.max(maxY,pa.getY(3*t+k))})});
 return{lv:M.levels.map(l=>l.id),top:top.id,name:top.name,n:ws.length,types:[...new Set(ws.map(w=>w.type))],dg:M.roof.dg,maxY,zUF:RG.zF-RG.dv,zE:RG.zE,kn:C.dach3d.kniestock(),z:top.z}});
let w=await wall();console.log('DG',JSON.stringify(w));
ok(w.dg&&w.name==='Dachgeschoss'&&w.n===4&&w.types.join()==='AW36','Dachgeschoss mit 4 Aussenwänden AW36 angelegt');
ok(Math.abs(w.maxY-w.zUF)<.08,'Giebelwand reicht bis unter die Dachfläche am First ('+w.maxY.toFixed(2)+' / '+w.zUF.toFixed(2)+')');
ok(await p.evaluate(()=>[...document.querySelectorAll('#pbtree *')].some(e=>e.textContent.trim()==='Dachgeschoss')),'Dachgeschoss in der Geschossliste');
// 5. Kniestock antippen 1.00 → Wände wachsen mit (kein Spalt)
b=await box('#d3dOv .d3l[data-l="knie"]');await p.screenshot({path:'/tmp/cadtest-116a.png'});const hitK=await p.evaluate(b=>{const e=document.elementFromPoint(b[0],b[1]);return e&&(e.className+' '+(e.dataset.l||e.dataset.h||''))},b);console.log('Kniestock-Mass',JSON.stringify(b),hitK);await p.mouse.click(b[0],b[1]);await p.waitForTimeout(250);console.log('Eingabe',await p.evaluate(()=>!!document.querySelector('#d3dOv input.d3i')));await p.keyboard.press('Control+a');await p.keyboard.type('1.00');await p.keyboard.press('Enter');await p.waitForTimeout(1500);
const w2=await wall();console.log('Kniestock 1.00',JSON.stringify(w2));ok(Math.abs(w2.kn-1)<.006,'Kniestock 1.00 eingetippt');ok(w2.zE>w.zE+.05&&Math.abs(w2.maxY-w2.zUF)<.08,'Wände wachsen mit dem Dach (kein Spalt)');
// 6. BNO: Kniestock max. 0.80 → Meldung rot, Schnellkorrektur
await p.evaluate(()=>{CAD.M.pruef=Object.assign({},CAD.M.pruef||{},{gem:'remetschwil_alt',zone:'DS'});CAD.commit()});await p.waitForTimeout(900);
const bt=await p.evaluate(()=>({t:document.querySelector('#d3dBar').innerText,bad:!!document.querySelector('#d3dOv .d3l[data-l="knie"].bad')}));console.log(bt.t.replace(/\n/g,' | '));
ok(/Kniestock 1\.00 m über 0\.80 m/.test(bt.t)&&bt.bad,'BNO-Kniestock live rot markiert');
await p.click('#d3dBar [data-fix="knie"]');await p.waitForTimeout(1300);
const k3=await p.evaluate(()=>CAD.dach3d.kniestock());ok(Math.abs(k3-.8)<.006,'Schnellkorrektur Kniestock 0.80 ('+k3.toFixed(3)+')');
await p.screenshot({path:'/tmp/dach3d-ergebnis.png'});
// 7. Befehl
await p.fill('#cmd','firsthöhe 9.80');await p.press('#cmd','Enter');await p.waitForTimeout(1300);
const z4=await p.evaluate(()=>CAD.roofGeo().zF);ok(Math.abs(z4-9.8)<.006,'Befehl «firsthöhe 9.80» ('+z4.toFixed(3)+')');
console.log('errs',errs);await zu()})();
