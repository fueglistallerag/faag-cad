// Vorhangfassade (mod/vorhang.js): Rechtsklick auf Aussenwand › Vorhangfassade davor, Fassade/Schnitt/3D, Art wechseln, Rastertext anklicken
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const S=async(x,y)=>p.evaluate(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
const rk=async(x,y)=>{await p.mouse.click(...await S(x,y),{button:'right'});await p.waitForTimeout(250)};
// 1. Südwand W1 rechtsklicken › Vorhangfassade davor (Pfosten-Riegel, Raster 1.25)
await rk(5,-.1);await p.click('#kxMenu .it:has-text("Vorhangfassade davor")');await p.waitForTimeout(200);
ok(await p.isVisible('#vhDlg [data-vha="pr"].on'),'Fenster mit Art Pfosten-Riegel');
await p.fill('#vhDlg [data-vhd="ax"]','1.25');await p.press('#vhDlg [data-vhd="ax"]','Tab');await p.waitForTimeout(100);
await p.click('#vhDlg [data-vhb="ok"]');await p.waitForTimeout(300);
let V=await p.evaluate(()=>CAD.M.vorh[0]);ok(V&&V.wall==='W1'&&V.art==='pr'&&V.ax===1.25,'VH vor W1, PR 1.25');
const G=await p.evaluate(()=>{const g=CAD.vorhang.geo(CAD.M.vorh[0]);return{L:g.s1-g.s0,dA:g.dA,dO:g.dO,n:CAD.vorhang.posts(g,CAD.M.vorh[0]).length,z:[g.z0,g.z1]}});
console.log(G);ok(G.L>10.3&&G.L<10.9&&Math.abs(G.dO-G.dA-.05)<1e-6&&G.n===10&&G.z[1]===2.8,'Datenprüfung: folgt der Wand, 5 cm vor Dämmung, 10 Pfosten, Höhe 2.80');
ok(await p.evaluate(()=>document.querySelectorAll('#svg g[data-id="VH1"] polygon').length)>10,'Grundriss 1:50: Profile geschnitten');
await p.screenshot({path:'/tmp/vh-63-plan50.png'});
// 1:100
await p.click('#ssel [data-s="100"]');await p.waitForTimeout(300);ok(await p.evaluate(()=>document.querySelector('#svg [data-vhl="VH1"]').textContent)==='PR 1.25/1.50','Rastertext «PR 1.25/1.50» 1:100');
await p.screenshot({path:'/tmp/vh-63-plan100.png'});
// 2. Fassade Süd zeigt Pfosten
await p.click('#pbtree >> text=Fassade Süd');await p.waitForTimeout(500);
const nR=await p.evaluate(()=>document.querySelectorAll('#svg g[data-vhe="VH1"] rect').length);ok(nR>=10+3,'Fassade Süd: Pfosten und Riegel ('+nR+')');
await p.screenshot({path:'/tmp/vh-63-fassade.png'});
// 3. Rastertext in der Fassade anklicken, Raster ändern
{const b=await p.locator('#svg [data-vhl="VH1"]').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2)}await p.waitForTimeout(200);ok(await p.isVisible('#vhDlg'),'Rastertext öffnet das Fenster');
await p.fill('#vhDlg [data-vhd="az"]','1.4');await p.press('#vhDlg [data-vhd="az"]','Tab');await p.click('#vhDlg [data-vhb="ok"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.M.vorh[0].az)===1.4,'Raster vertikal 1.40');
// 4. Ostwand: Holzschalung über 2 Geschosse per Rechtsklick im Grundriss
await p.click('#pbtree >> text=Erdgeschoss');await p.waitForTimeout(400);
await rk(10.1,2);await p.click('#kxMenu .it:has-text("Vorhangfassade davor")');await p.waitForTimeout(200);
await p.click('#vhDlg [data-vha="holz"]');await p.selectOption('#vhDlg [data-vhd="nlv"]','2');await p.waitForTimeout(100);await p.click('#vhDlg [data-vhb="ok"]');await p.waitForTimeout(300);
V=await p.evaluate(()=>CAD.M.vorh[1]);ok(V.art==='holz'&&V.nlv===2&&V.wall==='W2','Holzschalung vor W2 über 2 Geschosse');
await p.click('#pbtree >> text=Obergeschoss');await p.waitForTimeout(300);ok(await p.evaluate(()=>!!document.querySelector('#svg g[data-id="VH2"]')),'auch im Obergeschoss');
await p.click('#pbtree >> text=Fassade Ost');await p.waitForTimeout(500);
ok(await p.evaluate(()=>{const g=document.querySelector('#svg g[data-vhe="VH2"]');return g&&g.querySelector('clipPath')&&(g.querySelector('path').getAttribute('d').match(/M/g)||[]).length>1}),'Fassade Ost: Schalung mit ausgesparten Fenstern');
await p.screenshot({path:'/tmp/vh-63-ost.png'});
await p.click('#pbtree >> text=Schnitt A');await p.waitForTimeout(500);
ok(await p.evaluate(()=>CAD.elevData().cuts.filter(c=>c.mat==='holz').length)>3,'Schnitt: Schalung und Lattung geschnitten');
await p.screenshot({path:'/tmp/vh-63-schnitt.png'});
// 5. Art der Südfassade auf Holzschalung wechseln (Rechtsklick auf die Fassade)
await p.click('#pbtree >> text=Erdgeschoss');await p.waitForTimeout(400);
const pd=await p.evaluate(()=>{const g=CAD.vorhang.geo(CAD.M.vorh[0]);return CAD.pt(g.I,3.3,(g.dA+g.dB)/2)});
await rk(...pd);ok(await p.evaluate(()=>document.querySelector('#kxMenu').innerText.includes('Art und Raster')),'Rechtsklick auf Vorhangfassade');
await p.click('#kxMenu .it:has-text("Art und Raster")');await p.waitForTimeout(200);await p.click('#vhDlg [data-vha="holz"]');await p.click('#vhDlg [data-vhb="ok"]');await p.waitForTimeout(300);
V=await p.evaluate(()=>CAD.M.vorh[0]);ok(V.art==='holz'&&V.fill==='holz'&&V.ax===.14,'Art gewechselt: Holzschalung');
ok(await p.evaluate(()=>document.querySelector('#svg [data-vhl="VH1"]').textContent.startsWith('HS')),'Plan zeigt HS');
// 6. Befehl und Rückgängig
await p.fill('#cmd','glasbrüstung');await p.press('#cmd','Enter');await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.M.vorh[0].art)==='gb','Befehl «glasbrüstung»');
await p.click('#undo');await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.M.vorh[0].art)==='holz','Rückgängig');
// 7. 3D
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);
ok(await p.evaluate(()=>CAD.scene.children.some(g=>g.children&&g.children.some(m=>m.userData&&m.userData.vorh))),'3D: Vorhangfassaden');
await p.screenshot({path:'/tmp/vh-63-3d.png'});
const ch=await p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).map(c=>c[1]).filter(t=>/Vorhang|Bekleidung|Glasbrüstung/.test(t)));console.log(ch);
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
