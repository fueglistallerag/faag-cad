// 2D-Zeichnen und Symbole im Grundriss: echte Klicks
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m);console.log('FEHLER',m)}};
const S=async q=>{const r=await p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);return r};
const klick=async q=>{const [x,y]=await S(q);await p.mouse.move(x,y);await p.mouse.click(x,y);await p.waitForTimeout(80)};
const n=k=>p.evaluate(k=>(window.CAD.M[k]||[]).length,k);
// Werkzeug per Knopf und Taste
await p.click('.tool[data-t="zeichnen"]');await p.waitForTimeout(200);
ok(await p.locator('#topt [data-zt="bogen"]').count()===1,'Unterauswahl fehlt');
// Linie in Zimmer 1 (frei, Alt)
await p.keyboard.down('Alt');await klick([1,5.5]);await klick([3,6.3]);await p.keyboard.up('Alt');
ok(await n('zeich')===1,'Linie nicht gezeichnet');
// gestrichelt, 0.5 mm, Rechteck
await p.selectOption('#topt [data-zo="la"]','strich');await p.selectOption('#topt [data-zo="sw"]','0.5');
await p.click('#topt [data-zt="rechteck"]');await klick([1,7]);await klick([2.5,7.6]);
ok(await p.evaluate(()=>{const e=CAD.M.zeich[1];return e&&e.t==='rechteck'&&e.la==='strich'&&e.sw===.5}),'Rechteck/Linienart');
// Kreis, Bogen
await p.click('#topt [data-zt="kreis"]');await klick([8,2]);await klick([8.5,2]);
await p.click('#topt [data-zt="bogen"]');await klick([7,3]);await klick([8,3.6]);await klick([9,3]);
// Schraffur (Polygon, Enter)
await p.click('#topt [data-zt="schraff"]');await p.selectOption('#topt [data-zo="sch"]','beton');
for(const q of [[1,1],[3,1],[3,2.5],[1,2.5]])await klick(q);await p.keyboard.press('Enter');await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.M.zeich.some(e=>e.t==='schraff'&&e.sch==='beton'&&e.pts.length===4)),'Schraffur');
// Polylinie mit Doppelklick
await p.click('#topt [data-zt="pline"]');await klick([4,1]);await klick([5,1]);{const [x,y]=await S([5,2]);await p.mouse.dblclick(x,y)}await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.M.zeich.some(e=>e.t==='pline'&&e.pts.length===3)),'Polylinie');
// Text mit Hinweislinie
await p.click('#topt [data-zt="text"]');await klick([2,2]);await klick([4.5,3.5]);await klick([5.5,3.5]);
await p.fill('#props [data-zk="txt"]','Sichtbeton');await p.press('#props [data-zk="txt"]','Enter');await p.waitForTimeout(150);
ok(await p.evaluate(()=>CAD.M.zeich.some(e=>e.t==='text'&&e.txt==='Sichtbeton')),'Text');
ok(await n('zeich')===7,'Anzahl Zeichnungen '+await n('zeich'));
// Symbol: Taste Y, Palette rechts
await p.click('header .brand').catch(()=>{});/* mod:bedienung: Kopfzeile neu verteilt, neutral klicken */await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(200);
ok(await p.locator('#topt [data-zsym="wc"]').count()===1,'Palette fehlt');
await p.click('#topt [data-zsym="lavabo"]');await klick([4.5,7.3]);
await p.click('#topt [data-zsym="bett160"]').catch(()=>{});await p.waitForTimeout(100);
ok(await p.locator('#topt [data-zsym="bett160"]').count()===1,'Palette bleibt nach Setzen');
await p.keyboard.press(' ');await p.keyboard.down('Alt');await klick([2,5.8]);await p.keyboard.up('Alt');/* mod:symbole3 Bett richtet sich sonst an der Wand aus; Alt = frei */
await p.click('#topt [data-zsym="kueche"]');await klick([8,1]);
await p.click('#topt [data-zsym="tisch6"]');await klick([3,2.5]);
await p.click('#topt [data-zsym="steckdose"]');await klick([1,4.4]);
await p.click('#topt [data-zsym="pp"]');for(let i=0;i<3;i++)await p.keyboard.press(' ');await klick([11.2,4]);
const ohneNt=()=>p.evaluate(()=>CAD.M.symb.filter(s=>s.s!=='nachttisch').length);// mod:nachttisch kommen am Doppelbett von selbst dazu
ok(await ohneNt()===6,'Symbole '+await ohneNt());console.log('Nachttische',await p.evaluate(()=>JSON.stringify([CAD.M.symb.find(s=>s.s==='bett160'),...CAD.M.symb.filter(s=>s.s==='nachttisch')].map(e=>[e.s,e.p,e.rot,e.nt&&e.nt.s]))));
ok(await p.evaluate(()=>CAD.M.symb.find(s=>s.s==='bett160').rot===90),'Drehen vor dem Setzen');
await p.screenshot({path:'/tmp/cadtest-z1.png'});
// Wählen, drehen, spiegeln, verschieben
await p.keyboard.press('v');await p.waitForTimeout(100);
await klick([8,1]);ok(await p.evaluate(()=>CAD.sel&&CAD.sel.startsWith('ZS')),'Symbol wählen');
const r0=await p.evaluate(()=>CAD.findAny(CAD.sel).rot||0);await p.click('#fxbar [data-bfa="r9"]');await p.click('#fxbar [data-fx="spiegeln"]');await p.waitForTimeout(100);
ok(await p.evaluate(r0=>{const s=CAD.findAny(CAD.sel);return s.rot===(270-r0+360)%360&&s.mir/* gedreht um 90°, dann links/rechts gespiegelt, wie es am Bildschirm steht (Test 356) */},r0),'drehen/spiegeln');
{const [x,y]=await S([3.6,2.3]);const [x2,y2]=await S([4.1,2.3]);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x2,y2,{steps:6});await p.mouse.up();await p.waitForTimeout(100)}
ok(await p.evaluate(()=>{const s=CAD.M.symb.find(s=>s.s==='tisch6');return Math.abs(s.p[0]-3.5)<.02}),'Symbol verschieben');
// Linie wählen, Griff ziehen, Länge eintippen
await klick([2,5.9]);ok(await p.evaluate(()=>CAD.sel&&CAD.sel.startsWith('ZE')),'Linie wählen');
await p.fill('#props [data-zk="len"]','150');await p.press('#props [data-zk="len"]','Enter');await p.waitForTimeout(100);
ok(await p.evaluate(()=>{const e=CAD.findAny(CAD.sel);return Math.abs(Math.hypot(e.pts[1][0]-e.pts[0][0],e.pts[1][1]-e.pts[0][1])-1.5)<.001}),'Länge');
{const g=await p.locator('[data-zg="0"]').boundingBox();await p.mouse.move(g.x+6,g.y+6);await p.mouse.down();const [x2,y2]=await S([1,5]);await p.mouse.move(x2,y2,{steps:6});await p.mouse.up();await p.waitForTimeout(100)}
ok(await p.evaluate(()=>{const e=CAD.findAny(CAD.sel);return Math.abs(e.pts[0][0]-1)<.06&&Math.abs(e.pts[0][1]-5)<.06}),'Griff ziehen');
// Löschen und Rückgängig
const vor=await n('zeich');await p.keyboard.press('Delete');await p.waitForTimeout(100);ok(await n('zeich')===vor-1,'Löschen');
await p.keyboard.press('Control+z');await p.waitForTimeout(150);ok(await n('zeich')===vor,'Rückgängig');
// Phase: Variante B → Element nur dort
// 3D: Körper für Möbel
await p.keyboard.press('3');await p.waitForTimeout(800);
ok(await p.evaluate(()=>{let k=0;CAD.scene.traverse(o=>{if(o.userData&&o.userData.sym2d)k++});return k>0}),'3D-Körper');
await p.click('text=Oben offen');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/cadtest-z3d.png'});await p.click('text=Oben offen');await p.keyboard.press('3');await p.waitForTimeout(300);
// DXF
const dxf=await p.evaluate(()=>__cad.dxfText());ok(dxf.includes('EG_SYMBOL')&&dxf.includes('EG_ZEICHNUNG')&&dxf.includes('EG_SCHRAFFUR'),'DXF');
// Speichern und neu laden
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(600);
ok(await ohneNt()===6&&await n('zeich')===7,'nach Neuladen');
await p.evaluate(()=>{CAD.select(null)});await p.waitForTimeout(100);
// Zoom auf Bad für Bild
await p.evaluate(()=>{CAD.pv.cx=4.5;CAD.pv.cy=6;CAD.pv.s=140;CAD.renderPlan()});await p.screenshot({path:'/tmp/cadtest-z2.png'});
console.log('errs',errs);await zu()})();
