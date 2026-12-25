// Ansichten: mehrere Schnitte zeichnen, Massstäbe 1:200/1:20, Strichstärken je Material, Darstellungen mit Regeln
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);else console.log('ok',t)};
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>window.CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
await p.evaluate(()=>{window.__cad.fitPlan();window.__cad.renderPlan()});await p.waitForTimeout(200);
const e=await p.evaluate(()=>window.CAD.extents(window.CAD.M.cur));
// Schnitt B zeichnen: Werkzeug über Projektbrowser «+ Schnitt»
await p.click('[data-pb="s+:"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>window.CAD.tool)==='schnitt','Werkzeug Schnitt aktiv');
const xm=(e[0]+e[2])/2+0.4;
await p.mouse.click(...await S(xm,e[1]-1.2));await p.mouse.move(...await S(xm,e[3]+0.5));await p.mouse.click(...await S(xm,e[3]+1.2));
await p.mouse.move(...await S(xm+1.5,(e[1]+e[3])/2),{steps:3});await p.screenshot({path:'/tmp/cad27-vorschau.png'});
await p.mouse.click(...await S(xm+1.5,(e[1]+e[3])/2));await p.waitForTimeout(300);
const secs=await p.evaluate(()=>JSON.stringify(window.CAD.M.secs));console.log(secs);
ok(JSON.parse(secs).length===2&&JSON.parse(secs)[1].id==='B','Schnitt B angelegt');
ok(await p.locator('[data-sec="B"]').count()===1,'Kennzeichnung B im Grundriss');
ok(await p.locator('[data-pb="s:B"]').count()===1,'Schnitt B im Projektbrowser');
await p.screenshot({path:'/tmp/cad27-grundriss.png'});
// Schnitt B öffnen
await p.click('[data-pb="s:B"]');await p.waitForTimeout(600);
ok((await p.textContent('#plbl')).includes('Schnitt B–B'),'Schnitt B geöffnet: '+await p.textContent('#plbl'));
await p.screenshot({path:'/tmp/cad27-schnittB.png'});
await p.click('[data-pb="s:A"]');await p.waitForTimeout(400);
ok((await p.textContent('#plbl')).includes('Schnitt A–A'),'Schnitt A wieder');
// Massstäbe
await p.click('[data-pb^="l:EG"]');await p.waitForTimeout(400);
for(const s of [200,20,50]){await p.click(`#ssel [data-s="${s}"]`);await p.waitForTimeout(250);ok(await p.evaluate(()=>window.CAD.scale)===s,'Massstab 1:'+s);
 if(s===20){ok(await p.locator('[data-putz]').count()===1,'Putz im 1:20');await p.evaluate(()=>{const C=window.CAD,e=C.extents(C.M.cur);C.pv.cx=e[0]+.3;C.pv.cy=e[3]-.3;C.pv.s=900;C.renderPlan()});await p.screenshot({path:'/tmp/cad27-1zu20.png'})}
 if(s===200){await p.screenshot({path:'/tmp/cad27-1zu200.png'});ok(await p.locator('[data-putz]').count()===0,'kein Putz 1:200')}}
// Ecke im 1:50: Mauerwerk dick, Dämmung fein
await p.screenshot({path:'/tmp/cad27-1zu50.png'});
const lw=await p.evaluate(()=>{const C=window.CAD;return [C.VX.mlw('mauer',0),C.VX.mlw('daemm',0),C.VX.mlw('beton',0)]});ok(lw[0]>lw[1]&&lw[2]>=lw[0],'Strich Beton ≥ Backstein > Dämmung (Büropläne 597/617: beide 0.35 bei 1:50) '+lw);
// Darstellung Elektro über Leiste
await p.evaluate(()=>{window.__cad.fitPlan();window.__cad.renderPlan()});
await p.selectOption('#vtpl','el');await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.CAD.M.vt)==='el','Darstellung Elektro aktiv');
ok(await p.evaluate(()=>[...document.querySelectorAll('#svg polygon[data-id^="W"]')].every(x=>x.getAttribute('fill')==='#ececec')),'Wände grau');
await p.screenshot({path:'/tmp/cad27-elektro.png'});
// Darstellung bearbeiten: Werkplan + Regel Holz-Metall-Fenster blau
await p.selectOption('#vtpl','wp');await p.waitForTimeout(200);
await p.selectOption('#vtpl','!e');await p.waitForTimeout(200);
await p.click('#vxdlg [data-y="ex1"]');await p.waitForTimeout(100);await p.click('#vxdlg [data-y="ex3"]');await p.waitForTimeout(100);
await p.click('#vxdlg [data-y="use"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.CAD.ansichten.tpls().find(t=>t.id==='wp').rules.length===2),'Regeln gespeichert');
ok(await p.evaluate(()=>document.querySelector('#svg').innerHTML.includes('#0a64d8')),'Fenster blau');
await p.screenshot({path:'/tmp/cad27-werkplan-regeln.png'});
// Strichstärken-Dialog
await p.selectOption('#vtpl','!l');await p.waitForTimeout(200);
await p.fill('[data-lw="mauer:2"]','0.7');await p.press('[data-lw="mauer:2"]','Tab');await p.waitForTimeout(100);
ok(await p.evaluate(()=>window.CAD.VX.mlw('mauer',0))===0.7,'Strichstärke Backstein 1:50 geändert');
await p.click('#vxdlg [data-z="zu"]');
// Planblatt mit Schnitt B und Darstellung Bauherr
await p.selectOption('#vtpl','');await p.waitForTimeout(100);
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);
ok(await p.locator('#lvadd option[value="s:B"]').count()===1,'Schnitt B platzierbar');
await p.selectOption('#lvadd','s:B');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
await p.mouse.click(600,560);await p.waitForTimeout(300);
await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
await p.selectOption('[data-lk="tv"]','bh');await p.waitForTimeout(400);
ok(await p.evaluate(()=>{const v=window.CAD.M.sheets[0].vps;return v[0].v==='s:B'&&v[1].tv==='bh'&&v[1].sc===100}),'Ansicht auf Blatt mit Darstellung Bauherr 1:100');
await p.screenshot({path:'/tmp/cad27-blatt.png'});
// Rückgängig erhält Schnitte
ok(await p.evaluate(()=>{const C=window.CAD;return C.vpTitle(C.M.sheets[0].vps[0])})==='Schnitt B–B','Titel Schnitt B–B');
console.log('errs',errs);await zu()})();
