// Planausgabe: Planliste, Änderungswolke mit Index, Freigabe, Stapel-PDF/Druck/ZIP
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1;fehler.push(m)}else console.log('ok',m)};const fehler=[];
(async()=>{const {p,errs,zu}=await oeffnen();
const ev=f=>p.evaluate(f);
// zwei Blätter: Grundriss EG und Schnitt
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);await p.selectOption('#lvadd','s:A');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
const ids=await ev(()=>CAD.M.sheets.map(s=>s.id));ok(ids.length===2,'zwei Blätter');
const box=async()=>{const b=await p.locator('#plan svg').boundingBox();return b};
async function ziehe(x0,y0,x1,y1){await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move((x0+x1)/2,(y0+y1)/2,{steps:4});await p.mouse.move(x1,y1,{steps:4});await p.mouse.up();await p.waitForTimeout(300)}
async function formular(t,g){await p.waitForSelector('#paForm',{state:'visible'});await p.fill('#paT',t);if(g)await p.selectOption('#paG',g);await p.click('#paOk');await p.waitForTimeout(400)}
// 1) Wolke im Grundriss
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);await p.click('.tool[data-t="wolke"]');await p.waitForTimeout(200);
let b=await box();await ziehe(b.x+b.width*.4,b.y+b.height*.35,b.x+b.width*.6,b.y+b.height*.55);
await formular('Fenster Küche 120 statt 100 breit','Wunsch Bauherrschaft');
let r=await ev(()=>({idx:CAD.M.sheets.map(s=>s.idx),aend:CAD.M.aend,w:CAD.M.wolken.length,cl:document.querySelectorAll('#svg .pa-wolke').length}));
ok(r.idx[0]==='a'&&!r.idx[1],'Index Grundriss-Blatt a: '+r.idx);ok(r.aend.length===1&&r.aend[0].sh[0]===ids[0]&&/Küche/.test(r.aend[0].t),'Änderungsliste gefüllt');ok(r.cl===1,'Wolke im Grundriss gezeichnet');
await p.screenshot({path:'/tmp/pa-1-grundriss.png'});
// 2) Wolke im Schnitt (Werkzeug bleibt im Schnitt)
await p.click('[data-pb="s:A"]');await p.waitForTimeout(400);await p.click('.tool[data-t="wolke"]');await p.waitForTimeout(200);
ok(await ev(()=>CAD.viewMode==='schnitt'&&CAD.tool==='wolke'),'Wolke im Schnitt aktiv');
b=await box();await ziehe(b.x+b.width*.45,b.y+b.height*.3,b.x+b.width*.6,b.y+b.height*.5);await formular('Brüstung OG 1.00 m','Auflage Behörde');
r=await ev(()=>CAD.M.sheets.map(s=>s.idx));ok(r[0]==='a'&&r[1]==='a','Index Schnitt-Blatt a');
await p.screenshot({path:'/tmp/pa-2-schnitt.png'});
// 3) Wolke direkt auf dem Blatt 1 (Taste Q)
await p.click(`[data-pb="p:${ids[0]}"]`);await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.keyboard.press('c');await p.waitForTimeout(200);
ok(await ev(()=>CAD.tool==='wolke'&&CAD.viewMode==='layout'),'Wolke auf dem Blatt aktiv');
b=await box();await ziehe(b.x+b.width*.25,b.y+b.height*.25,b.x+b.width*.4,b.y+b.height*.4);await formular('Plankopf ergänzt','Korrektur');
r=await ev(()=>({idx:CAD.M.sheets.map(s=>s.idx),pk:document.querySelector('#svg').innerHTML.includes('Plankopf ergänzt (Korrektur)'),w:document.querySelectorAll('#svg .pa-wolke').length}));
ok(r.idx[0]==='b','Index Blatt 1 auf b');ok(r.pk,'Änderung im Plankopf sichtbar');ok(r.w>=2,'Wolken auf dem Blatt (Ansicht + Blatt): '+r.w);
// 4) Freigabe: ohne Nordpfeil Fehler, mit Nordpfeil freigegeben
await p.keyboard.press('Escape');await p.mouse.click(b.x+5,b.y+5);await p.waitForTimeout(300);
await p.uncheck('[data-pkk="nord"]');await p.waitForTimeout(300);await p.click('[data-pa="frei"]');await p.waitForTimeout(300);
r=await ev(()=>({st:CAD.M.sheets[0].status,err:document.querySelector('.pa-err')?.textContent||''}));ok(r.st!=='frei'&&/Nordpfeil/.test(r.err),'Freigabe ohne Nordpfeil verweigert');
await p.check('[data-pkk="nord"]');await p.waitForTimeout(300);await p.click('[data-pa="frei"]');await p.waitForTimeout(300);
r=await ev(()=>({st:CAD.M.sheets[0].status,fd:CAD.M.sheets[0].fdat,svg:document.querySelector('#svg').innerHTML.includes('FREIGEGEBEN')}));ok(r.st==='frei'&&r.fd&&r.svg,'Blatt freigegeben mit Datum');
// Planliste auf dem Blatt
await p.check('[data-pa="pliste"]');await p.waitForTimeout(400);ok(await ev(()=>!!document.querySelector('#svg [data-paliste]')),'Planliste auf dem Blatt');
await p.screenshot({path:'/tmp/pa-3-blatt.png'});
// 5) Planliste links unter «Listen» › «Ausgabe, Freigabe …» (mod:menue7)
await p.click('#pbtree [data-pb="lst:plan"]');await p.waitForTimeout(300);await p.click('#lsP [data-m7="pa"]');await p.waitForTimeout(300);
r=await ev(()=>[...document.querySelectorAll('#paList tr[data-plrow]')].map(t=>t.textContent));ok(r.length===2&&/Freigegeben/.test(r[0])&&/Entwurf/.test(r[1]),'Planliste: '+r.join(' | '));
await p.screenshot({path:'/tmp/pa-4-liste.png'});
let [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-plx="csv"]')]);let s=fs.readFileSync(await d.path(),'utf8');ok(/Nr\.;Name;Format;Massstab;Index;Datum;Status/.test(s)&&s.split('\n').length>=3,'CSV');
await p.click('[data-pl="all"]');await p.waitForTimeout(200);
[d]=await Promise.all([p.waitForEvent('download'),p.click('[data-plx="zip"]')]);let z=fs.readFileSync(await d.path());ok(z.readUInt32LE(0)===0x04034b50&&z.includes('<svg'),'ZIP mit SVG ('+z.length+' B)');
fs.writeFileSync('/tmp/pa-plaene.zip',z);
[d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('[data-plx="pdf"]')]);let pd=fs.readFileSync(await d.path());fs.writeFileSync('/tmp/pa-plaene.pdf',pd);
const seiten=(pd.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;ok(pd.slice(0,4).toString()==='%PDF'&&seiten===2,'PDF mit '+seiten+' Seiten');
// Drucken: Druckansicht mit 2 Seiten
await p.evaluate(()=>{window.print=()=>{window.__gedruckt=1}});
await p.click('[data-plx="print"]');await p.waitForTimeout(400);r=await ev(()=>({n:document.querySelectorAll('#printbox .pap svg').length,pg:document.querySelector('#printbox style').textContent,g:window.__gedruckt}));
ok(r.n===2&&/@page pa0\{size:841mm 594mm/.test(r.pg)&&r.g,'Druckansicht 2 Seiten mit @page');
// 6) Änderungen: Aufgabe erledigen
await p.click('[data-pb="pal:aend"]');await p.waitForTimeout(300);const n=await p.locator('[data-wdone]').count();ok(n===3,'3 Änderungen als Aufgabe');
await p.locator('[data-wdone]').first().check();await p.waitForTimeout(200);ok(await ev(()=>CAD.M.wolken[0].done===true),'Aufgabe erledigt');
await p.screenshot({path:'/tmp/pa-5-aend.png'});
await p.click('[data-plx="zu"]');
// Wolke im neuen Blatt-Index bei freigegebenem Blatt -> wieder Entwurf
const msg=await ev(()=>CAD.planausgabe.addWolke({v:'l:EG',a:[0,0],b:[1,1]},{d:'13.12.2026',t:'Test',g:'Korrektur',aufg:false}));
r=await ev(()=>CAD.M.sheets[0]);ok(r.idx==='c'&&r.status!=='frei'&&/wieder Entwurf/.test(msg),'freigegebenes Blatt nach Änderung wieder Entwurf, Index c');
ok(await ev(()=>CAD.planausgabe.nextIdx('z')==='aa'&&CAD.planausgabe.nextIdx('–')==='a'),'Index-Folge');
console.log('fehler',fehler);console.log('errs',errs.concat(fehler));await zu()})();
