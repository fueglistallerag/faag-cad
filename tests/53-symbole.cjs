// Symbole: an der Wand ausrichten, Griffe Drehen/Spiegeln im Plan, Fang Kante an Kante, Farbe nach Phase, neue Symbole
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m);console.log('FEHLER',m)}};
const S=async q=>p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const klick=async q=>{const [x,y]=await S(q);await p.mouse.move(x-3,y-3);await p.mouse.move(x,y);await p.mouse.click(x,y);await p.waitForTimeout(80)};
const sym=k=>p.evaluate(k=>CAD.M.symb.filter(s=>s.s===k).map(s=>({p:s.p,rot:s.rot||0,mir:!!s.mir,nr:s.nr,id:s.id})),k);
const near=(a,b,t=.01)=>Math.abs(a-b)<t;
const zoom=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
// Bad (Dusche/WC). Wandkanten wie gezeichnet: West 3.9625, Ost 5.9275, Süd 4.6625, Nord 7.8325 (Innenputz)
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(200);
await zoom(4.95,6.25,140);
// Neue Symbole in der Palette, Aussenhahn auch unter Sanitär/Umgebung
for(const k of ['wc','wcsk','lavabo','lavabo2','dusche','wanne','urinal','wm','tu','spuele','herd','kuehl','pp','velo'])ok(await p.locator(`#topt [data-zsym="${k}"]`).count()===1,'Palette '+k);
ok(await p.locator('#topt [data-zsym="ah"]').count()===3,'Aussenhahn in drei Gruppen');
// WC an die Ostwand: dreht sich selbst, Rückseite an der Wandkante
await p.click('#topt [data-zsym="wc"]');await klick([5.7,6.1]);
let w=(await sym('wc'))[0];ok(w&&w.rot===270&&near(w.p[0],5.9275-.345),'WC an Ostwand ausgerichtet '+JSON.stringify(w));
// Waschtisch an die Nordwand
await p.click('#topt [data-zsym="lavabo"]');await klick([4.6,7.6]);
w=(await sym('lavabo'))[0];ok(w&&w.rot===0&&near(w.p[1],7.8325-.23),'Waschtisch an Nordwand '+JSON.stringify(w));
// Dusche an die Westwand, fängt die Raumecke unten
await p.click('#topt [data-zsym="dusche"]');await klick([4.2,5.1]);
w=(await sym('dusche'))[0];ok(w&&w.rot===90&&near(w.p[0],3.9625+.45)&&near(w.p[1],4.6625+.45),'Dusche in der Ecke '+JSON.stringify(w));
// Leertaste dreht vor dem Setzen (R bleibt Raum-Werkzeug)
await p.click('#topt [data-zsym="wm"]');await p.keyboard.press(' ');await p.keyboard.down('Alt');await klick([5.2,5.3]);await p.keyboard.up('Alt');
ok((await sym('wm'))[0].rot===90,'Leertaste dreht, Alt = frei');
// Farbe: Umbau, neu → rot
ok(await p.evaluate(()=>[...document.querySelectorAll('#svg g[data-sym="wc"] path')].some(x=>x.getAttribute('stroke')==='#e10600')),'Neu ist rot');
await p.screenshot({path:'/tmp/cadtest-sym-bad50.png'});
// Wählen: nur ein Drehen/Spiegeln im Eigenschaftenfeld, Griffe im Plan
await p.keyboard.press('v');await p.waitForTimeout(100);
const dId=(await sym('dusche'))[0].id;await klick([4.4,5.3]);ok(await p.evaluate(id=>CAD.sel===id,dId),'Dusche wählen');
await p.waitForTimeout(150);
ok(await p.locator('#props [data-za="rot"]').count()===1&&await p.locator('#props [data-za="mir"]').count()===1,'Drehen/Spiegeln einmal');
ok(await p.locator('#fxbar [data-fx="dreh"]').isVisible().catch(()=>false)&&await p.locator('#fxbar [data-fx="spiegeln"]').isVisible().catch(()=>false),'Minileiste: Drehen/Spiegeln auch für Symbole (mod:symbole3)');
ok(await p.locator('#fxbar [data-fx="reihe"]').isVisible(),'Reihe bleibt');
// Spiegel-Griff: Dusche (Glaswand auf der anderen Seite)
const g0=await p.evaluate(()=>document.querySelector('#svg g[data-sym="dusche"]').innerHTML);
{const b=await p.locator('[data-zg="mir"] circle').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(150)}
ok((await sym('dusche'))[0].mir===true,'Spiegel-Griff');await p.screenshot({path:'/tmp/cadtest-sym-griffe.png'});
ok(await p.evaluate(g0=>document.querySelector('#svg g[data-sym="dusche"]').innerHTML!==g0,g0),'Spiegeln ändert die Zeichnung');
// Dreh-Griff: Klick = 90°, Ziehen = frei mit 15°
{const b=await p.locator('[data-zg="rot"] circle').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(150)}
ok((await sym('dusche'))[0].rot===180,'Dreh-Griff Klick 90° '+(await sym('dusche'))[0].rot);
// Griff sitzt in der Mitte (Christian 26.12.2026): herausziehen, dann um 60° schwenken
{const b=await p.locator('[data-zg="rot"] circle').boundingBox();const c=await S((await sym('dusche'))[0].p);await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(c[0]+100,c[1],{steps:4});await p.mouse.move(c[0]+50,c[1]+87,{steps:6});await p.mouse.up();await p.waitForTimeout(150)}
{const r=(await sym('dusche'))[0].rot;ok(r%15===0&&r!==180,'Dreh-Griff ziehen '+r)}
await p.keyboard.press('Control+z');await p.waitForTimeout(150);
// Waschtisch: symmetrisch → Spiegeln gesperrt, kein Spiegel-Griff
await klick([4.6,7.55]);await p.waitForTimeout(150);
ok(await p.evaluate(()=>CAD.findAny(CAD.sel).s==='lavabo'),'Waschtisch wählen');
ok(await p.locator('#props [data-za="mir"]').isDisabled()&&await p.locator('[data-zg="mir"]').count()===0,'symmetrisch: Spiegeln gesperrt');
// Status Abbruch → gelb gestrichelt
await p.selectOption('#props [data-zk="ph"]','ab');await p.waitForTimeout(200);
ok(await p.evaluate(()=>{const s=CAD.M.symb.find(x=>x.s==='lavabo');return s.ab&&s.ph==='b'}),'Abbruch gesetzt');
await p.keyboard.press('Escape');await p.waitForTimeout(100);
ok(await p.evaluate(()=>[...document.querySelectorAll('#svg g[data-sym="lavabo"] path')].some(x=>x.getAttribute('stroke')==='#c9a000'&&x.getAttribute('stroke-dasharray'))),'Abbruch gelb gestrichelt');
// Ziehen: WC entlang der Wand, bleibt an der Wand
{const a=await S([5.42,6.1]),b=await S([5.12,6.8])/* neben der Masszahl der Kette (Vorwand, mod:vorwandstd) */;await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move(b[0],b[1],{steps:8});await p.mouse.up();await p.waitForTimeout(150)}
w=(await sym('wc'))[0];ok(near(w.p[0],5.9275-.345)&&w.p[1]>6.5&&w.rot===270,'WC ziehen bleibt an der Wand '+JSON.stringify(w));
// Linie zeichnen fängt die Ecke eines Symbols
await p.keyboard.press('Escape');await p.keyboard.press('l');await p.waitForTimeout(100);
const ec=await p.evaluate(()=>{const s=CAD.M.symb.find(x=>x.s==='wm');return CAD.SYMB.geoS(s).box[2]});
await klick([ec[0]+.03,ec[1]+.02]);await klick([ec[0]+.8,ec[1]+.4]);
ok(await p.evaluate(ec=>{const z=CAD.M.zeich[CAD.M.zeich.length-1];return z&&Math.hypot(z.pts[0][0]-ec[0],z.pts[0][1]-ec[1])<.005},ec),'Fang an Symbolecke');
await p.keyboard.press('Control+z');await p.waitForTimeout(100);
await p.evaluate(()=>CAD.select(null));await p.keyboard.press('Escape');await zoom(4.95,6.25,140);await p.screenshot({path:'/tmp/cadtest-sym-bad50b.png'});
await p.click('#ssel [data-s="100"]');await p.waitForTimeout(200);await zoom(4.95,6.25,70);await p.screenshot({path:'/tmp/cadtest-sym-bad100.png'});
// Parkplätze Kante an Kante, nummeriert; Velo
await p.keyboard.press('y');await p.waitForTimeout(150);await zoom(16,3,40);
await p.click('#topt [data-zsym="pp"]');await klick([14,3]);await klick([16.42,3.08]);await klick([18.95,2.95]);
const pp=await sym('pp');ok(pp.length===3&&near(pp[1].p[0]-pp[0].p[0],2.5,.002)&&near(pp[2].p[0]-pp[1].p[0],2.5,.002)&&near(pp[1].p[1],pp[0].p[1],.002),'Parkplätze Kante an Kante '+JSON.stringify(pp.map(x=>x.p)));
ok(pp.map(x=>x.nr).join()==='1,2,3','Parkplätze nummeriert');
await p.click('#topt [data-zsym="velo"]');await klick([21,3]);const vw=await p.evaluate(()=>CAD.velo3.size(CAD.M.symb.filter(s=>s.s==='velo')[0])[0]);await klick([21+vw+.02,3.05]);// mod:velo3 Veloabstellplatz setzt eine Reihe (Rack 90°, 6 Velo)
const ve=await sym('velo');ok(ve.length===2&&near(ve[1].p[0]-ve[0].p[0],vw,.002),'Velo Reihe '+JSON.stringify(ve.map(x=>x.p)));
await p.click('#props >> nth=0').catch(()=>{});
await p.locator('#topt [data-zsym="ah"]').nth(1).click();await klick([12,2]);ok((await sym('ah')).length===1,'Aussenhahn aus Gruppe Sanitär');
await p.evaluate(()=>CAD.select(null));await p.screenshot({path:'/tmp/cadtest-sym-pp.png'});
// Speichern/Laden
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(600);
ok((await sym('pp')).length===3&&(await sym('dusche'))[0].mir===true,'nach Neuladen');
console.log('errs',errs);await zu()})();
