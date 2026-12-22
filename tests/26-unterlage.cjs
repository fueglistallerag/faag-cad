// Unterlage (DXF, Bild, PDF) laden, Massstab, verschieben, ausrichten, sperren, Wände erkennen, übernehmen, rückgängig
const {oeffnen}=require('./hilfe.cjs');const {ulMenu,ulMenuTexte}=require('./ul-hilfe.cjs');/* mod:unterlage2 Korrekturen über Rechtsklick */const path=require('path');
const FX=f=>path.join(__dirname,'fixtures',f);
const fail=m=>{throw new Error(m)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const ev=f=>p.evaluate(f);
const scr=async m=>ev(new Function('return (()=>{const s=CAD.W2S('+JSON.stringify(m)+');const r=CAD.svg.getBoundingClientRect();return [r.left+s[0],r.top+s[1]]})()'));
const W=()=>ev(()=>[CAD.M.walls.length,CAD.M.open.length,CAD.M.rooms.length]);
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
// Werkzeug wählen, Datei über den Knopf laden
await p.werkzeug('unterlage');/* mod:menue7 */await p.waitForTimeout(200);
if(!await p.isVisible('#ulp'))fail('Feld Unterlage fehlt');
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await fc.setFiles(FX('probe-eg.dxf'));
await p.waitForSelector('[data-ul] path');const nl=await ev(()=>document.querySelectorAll('#ulp [data-lay]').length);if(nl<5)fail('Layer fehlen '+nl);
// Layer aus/ein
await p.click('#ulp label:has-text("A_TEXT") input');await p.waitForTimeout(100);if(await ev(()=>UNTERLAGE.cur().dxf.layers.A_TEXT.on))fail('Layer aus geht nicht');
await p.click('#ulp label:has-text("A_TEXT") input');
// Massstab über zwei Punkte (Fang auf DXF-Endpunkte): Strecke doppelt so lang eingeben, dann zurück
const seg=await ev(()=>{const u=UNTERLAGE.cur(),S=UNTERLAGE.segsOf(u).S;return S.reduce((a,b)=>Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1])>Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1])?b:a)});
const L0=Math.hypot(seg[1][0]-seg[0][0],seg[1][1]-seg[0][1]);
const s0=await ev(()=>UNTERLAGE.cur().s);
await ulMenu(p,'Massstab korrigieren');for(const q of seg){const s=await scr(q);await p.mouse.move(s[0]+3,s[1]-2);await p.mouse.click(s[0]+3,s[1]-2);await p.waitForTimeout(80)}
await p.fill('#ul_len',String((2*L0).toFixed(3)));await p.click('[data-u="len"]');await p.waitForTimeout(100);
const s1=await ev(()=>UNTERLAGE.cur().s);if(Math.abs(s1/s0-2)>.01)fail('Massstab '+s1/s0);
const segN=await ev(()=>{const u=UNTERLAGE.cur(),S=UNTERLAGE.segsOf(u).S;return S.reduce((a,b)=>Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1])>Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1])?b:a)});
{const b=await p.locator('#svg').boundingBox();await p.mouse.move(b.x+b.width*.7,b.y+b.height*.5);for(let i=0;i<3;i++){await p.mouse.wheel(0,200);await p.waitForTimeout(60)}}// herauszoomen wie ein Mensch
await ulMenu(p,'Massstab korrigieren');for(const q of segN){const s=await scr(q);await p.mouse.click(s[0]+2,s[1]+2);await p.waitForTimeout(80)}
await p.fill('#ul_len',L0.toFixed(4));await p.keyboard.press('Enter');await p.waitForTimeout(100);
if(Math.abs(await ev(()=>UNTERLAGE.cur().s)-s0)>1e-3)fail('Massstab zurück');
// Verschieben: Bezugspunkt, Zielpunkt
const t0=await ev(()=>UNTERLAGE.cur().t.slice());
await ulMenu(p,'Verschieben');{const a=await scr([t0[0]+3,t0[1]+3]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(60);await p.mouse.click(a[0]+80,a[1]);await p.waitForTimeout(100)}
const t1=await ev(()=>UNTERLAGE.cur().t.slice());if(t1[0]-t0[0]<.5)fail('verschieben '+(t1[0]-t0[0]));
// Ausrichten: Linie leicht schräg -> nach Ausrichten rechtwinklig
await ev(()=>{const u=UNTERLAGE.cur();u.r+=.05});await ev(()=>CAD.renderPlan());
const sg=await ev(()=>{const u=UNTERLAGE.cur(),S=UNTERLAGE.segsOf(u).S;return S.reduce((a,b)=>Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1])>Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1])?b:a)});
await ulMenu(p,'Ausrichten');for(const q of sg){const s=await scr(q);await p.mouse.click(s[0]+1,s[1]+1);await p.waitForTimeout(80)}
const sg3=await ev(()=>{const u=UNTERLAGE.cur(),S=UNTERLAGE.segsOf(u).S;const L=S.reduce((a,b)=>Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1])>Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1])?b:a);return Math.min(Math.abs(L[1][0]-L[0][0]),Math.abs(L[1][1]-L[0][1]))});
if(sg3>.005)fail('ausrichten '+sg3);
// Gleich gesperrt (mod:unterlage2): ziehen bewegt nicht; Panel ohne Knöpfe Ausblenden/Sperren/Verschieben
if(!await ev(()=>UNTERLAGE.cur().lock))fail('nicht gleich gesperrt');
for(const k of ['vis','lock','move','mass','rot'])if(await p.$(`#ulp [data-u="${k}"]`))fail('Knopf im Feld sollte weg sein: '+k);
const t2=await ev(()=>UNTERLAGE.cur().t.slice());
{const a=await scr([t2[0]+4,t2[1]+4]);await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move(a[0]+60,a[1]+30,{steps:4});await p.mouse.up()}
if(await ev(()=>UNTERLAGE.cur().t[0])!==t2[0])fail('gesperrt, aber verschoben');
await ulMenu(p,'Entsperren');if(await ev(()=>UNTERLAGE.cur().lock))fail('Entsperren');
{const a=await scr([t2[0]+4,t2[1]+4]);await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move(a[0]+60,a[1],{steps:4});await p.mouse.up()}
if(await ev(()=>UNTERLAGE.cur().t[0])===t2[0])fail('entsperrt, aber nicht verschoben');
if(!(await ulMenuTexte(p)).some(t=>/^Sperren/.test(t)))fail('Rechtsklick: Sperren fehlt');
await ulMenu(p,'Sperren');if(!await ev(()=>UNTERLAGE.cur().lock))fail('Sperren');
// Fang beim Wandzeichnen auf DXF-Endpunkte
await p.click('[data-t="wall"]');{const q=sg[0];const qq=await ev(()=>{const u=UNTERLAGE.cur(),P=UNTERLAGE.segsOf(u).P;return P[5]});const s=await scr(qq);await p.mouse.click(s[0]+4,s[1]-3);
 const dp=await ev(()=>CAD.drawPts[0]);if(!dp||Math.hypot(dp[0]-qq[0],dp[1]-qq[1])>1e-6)fail('kein Fang auf DXF '+JSON.stringify([dp,qq]));await p.keyboard.press('Escape')}
await p.werkzeug('unterlage');/* mod:menue7 */
// Wände erkennen -> Vorschau -> Übernehmen
await p.click('[data-u="erk"]');await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.walls.length);
const d=await ev(()=>({w:UNTERLAGE.det.walls.length,aw:UNTERLAGE.det.walls.filter(w=>w.type.startsWith('AW')).length,o:UNTERLAGE.det.open.length}));
console.log('erkannt DXF',JSON.stringify(d));if(d.w<10||d.aw<3||d.o<5)fail('zu wenig erkannt');
if(!await ev(()=>document.querySelectorAll('[data-det]').length))fail('Vorschau fehlt');
await p.screenshot({path:'/tmp/cadtest-unterlage-1.png'});
await p.selectOption('#ul_iw','IW15');if(await ev(()=>UNTERLAGE.det.walls.some(w=>!w.type.startsWith('AW')&&w.type!=='IW15')))fail('Innenwand-Typ');
await p.selectOption('#ul_iw','');
await p.click('[data-u="ok"]');await p.waitForTimeout(300);
const n1=await W();console.log('übernommen',n1);if(n1[0]<10||n1[1]<5||n1[2]<2)fail('Übernehmen');
await p.screenshot({path:'/tmp/cadtest-unterlage-2.png'});
await p.keyboard.press('Control+z');await p.waitForTimeout(200);if((await W())[0]!==0)fail('rückgängig');
await p.keyboard.press('Control+y');await p.waitForTimeout(200);if((await W())[0]!==n1[0])fail('wiederholen');
// Befehl: Aussenwände 36
await p.click('[data-u="erk"]');await p.waitForTimeout(300);
await p.fill('#cmd','Aussenwände 36');await p.press('#cmd','Enter');await p.waitForTimeout(200);
if(await ev(()=>UNTERLAGE.det.walls.some(w=>w.ext&&w.type!=='AW36')))fail('Befehl Aussenwände');
await p.click('[data-u="weg"]');
// Ausblenden, Löschen
await p.locator('#ul_op').fill('0');await p.waitForTimeout(100);if(await ev(()=>UNTERLAGE.cur().vis))fail('Deckkraft 0 blendet nicht aus');if(await ev(()=>document.querySelectorAll('[data-ul]').length))fail('ausblenden');
await p.click('[data-u="del"]');if(await ev(()=>UNTERLAGE.UL.EG.length))fail('löschen');
// Bild auf den Plan ziehen
await p.selectOption('#proj','leer');await p.waitForTimeout(300);await p.werkzeug('unterlage');/* mod:menue7 */
await ev(async()=>{const b=await (await fetch('/tests/fixtures/probe-eg-100.png')).blob();const dt=new DataTransfer();dt.items.add(new File([b],'probe-eg-100.png',{type:'image/png'}));
 const pl=document.querySelector('#plan'),r=pl.getBoundingClientRect();for(const t of ['dragenter','dragover','drop'])pl.dispatchEvent(new DragEvent(t,{dataTransfer:dt,bubbles:true,cancelable:true,clientX:r.left+400,clientY:r.top+300}))});
await p.waitForSelector('image[data-ul]');await p.waitForFunction(()=>!document.querySelector('#ul_busy'),null,{timeout:30000});
if(!await ev(()=>UNTERLAGE.cur().cal)&&!await p.isVisible('#ulp .warn'))fail('Hinweis Massstab fehlt');
// Massstab: Aussenkante links oben bis links unten = 10.96 m (aus der DXF)
{const a=await ev(()=>{const u=UNTERLAGE.cur();return [UNTERLAGE.F2M(u,[262,-326]),UNTERLAGE.F2M(u,[262,-1755])]});await ulMenu(p,'Massstab korrigieren');for(const q of a){const s=await scr(q);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(80)}
 await p.fill('#ul_len','10.96');await p.click('[data-u="len"]')}
await p.waitForFunction(()=>!document.querySelector('#ul_busy'),null,{timeout:30000});await ev(()=>{window.__det1=UNTERLAGE.det});
await p.click('[data-u="erk"]');await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det!==window.__det1&&UNTERLAGE.det.walls.length,null,{timeout:15000});
const di=await ev(()=>({w:UNTERLAGE.det.walls.length,aw:UNTERLAGE.det.walls.filter(w=>w.ext).length,o:UNTERLAGE.det.open.length,t:UNTERLAGE.det.walls.map(w=>Math.round(w.t*100))}));
console.log('erkannt Bild',JSON.stringify(di));if(process.env.DBG)console.log(await ev(()=>JSON.stringify(UNTERLAGE.det.walls.map(w=>[w.a.map(x=>+x.toFixed(2)),w.b.map(x=>+x.toFixed(2)),w.t,w.type]))));if(di.w<8||di.aw<3||di.o<3)fail('Bild: zu wenig erkannt');
await p.screenshot({path:'/tmp/cadtest-unterlage-3.png'});
await p.click('[data-u="ok"]');await p.waitForTimeout(300);const n2=await W();console.log('Bild übernommen',n2);if(n2[0]<8)fail('Bild übernehmen');
await p.screenshot({path:'/tmp/cadtest-unterlage-4.png'});
// PDF mit zwei Seiten: Seite 2 wählen, 1:100, erkennen
await p.click('[data-u="del"]');await p.selectOption('#proj','leer');await p.waitForTimeout(300);await p.werkzeug('unterlage');/* mod:menue7 */
{const [f2]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f2.setFiles(FX('probe-plan.pdf'))}
await p.waitForSelector('#ul_pg',{timeout:20000});await p.evaluate(()=>{window.__det0=UNTERLAGE.det});await p.selectOption('#ul_pg','2');await p.waitForFunction(()=>UNTERLAGE.cur().page===2);
await p.screenshot({path:'/tmp/cadtest-unterlage-5a.png'});
await p.waitForFunction(/* mod:unterlage2 neue Seite wird gleich erkannt */()=>UNTERLAGE.det&&UNTERLAGE.det!==window.__det0&&UNTERLAGE.det.walls.length,null,{timeout:20000});await p.waitForFunction(/* Erkennung im Worker: erst das fertige Ergebnis prüfen, nicht einen Zwischenstand */()=>UNTERLAGE.det.walls.length>=5&&UNTERLAGE.det.open.length,null,{timeout:30000}).catch(()=>{});
const dp=await ev(()=>({w:UNTERLAGE.det.walls.map(w=>[w.type,Math.round(Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])*100)]),o:UNTERLAGE.det.open.map(o=>[o.kind,Math.round(o.wd*100)])}));
console.log('erkannt PDF',JSON.stringify(dp));if(dp.w.length<5||!dp.o.length)fail('PDF: zu wenig erkannt');
await p.screenshot({path:'/tmp/cadtest-unterlage-5.png'});
// Nur ein Knopf «Wände erkennen»; ohne claude.ai keine KI-Meldung, mit Claude prüft es unsichere Stellen von selbst (Christian 19.12.2026)
if(await p.$('[data-u="ki"]'))fail('Knopf «Mit KI» sollte weg sein');
if(/claude\.ai/.test(await p.textContent('#ans')))fail('ohne claude.ai keine KI-Meldung erwartet');
await ev(()=>{window.__kiN=0;window.claude={use:async()=>async()=>{window.__kiN++;const d=UNTERLAGE.det;return{text:JSON.stringify({waende:d.walls.map(w=>({a:w.a,b:w.b,dicke_cm:Math.round(w.t*100),aussen:!!w.ext})),oeffnungen:[],raeume:[]})}}}});
const un=await ev(()=>UNTERLAGE.det.walls.filter(w=>w.pruef).length+UNTERLAGE.det.open.filter(o=>o.pruef).length);
await p.click('[data-u="erk"]');
if(un){await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.ki,null,{timeout:15000}).catch(()=>fail('KI nicht von selbst zugezogen ('+un+' unsicher)'));console.log('ok KI von selbst bei',un,'unsicheren Stellen')}
else{await p.waitForTimeout(800);if(await ev(()=>window.__kiN))fail('KI ohne unsichere Stellen gerufen')}
await ev(()=>{delete window.claude});
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
