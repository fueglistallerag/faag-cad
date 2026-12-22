// Visualisierung «Mit echtem Licht rechnen» (Pathtracing) und Sonne (Schattenstudie) in der 3D-Ansicht
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1200,height:700}});
const fs=require('fs');const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t)};
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1200);
// Sonne: 21.12., 10 Uhr -> tiefe Sonne im Südosten
await p.click('#rd_sonne');await p.waitForTimeout(300);
await p.click('[data-rd="dat:12-21"]');
await p.locator('#rd_std').fill('10');await p.waitForTimeout(400);
const s1=await p.evaluate(()=>[document.querySelector('#rd_sun').textContent,__cad.M.render.datum,__cad.M.render.std,CAD.sun.position.y-CAD.sun.target.position.y]);console.log('sonne',s1);
ok(s1[1]==='12-21'&&s1[2]===10,'Datum/Uhrzeit');ok(/Höhe 1\d°/.test(s1[0]),'Wintersonne tief');
await p.screenshot({path:'/tmp/cadtest-r1.png'});
await p.click('[data-rd="dat:06-21"]');await p.waitForTimeout(300);
const s2=await p.evaluate(()=>document.querySelector('#rd_sun').textContent);console.log('sommer',s2);ok(/Höhe [4-6]\d°/.test(s2)&&/Sommerzeit/.test(s2),'Sommersonne');
await p.click('[data-rd="zu"]');
// Rückfall ohne Pathtracer (Bibliothek nicht erreichbar)
await p.route('**/three-gpu-pathtracer@*/**',r=>r.abort());
await p.click('#viz');await p.waitForSelector('[data-rd="neu"]');await p.click('[data-rd="neu"]');await p.waitForTimeout(3000);
const fb=await p.evaluate(()=>[document.querySelector('#rd_st').textContent,__render.on]);console.log('rueckfall',fb);ok(/Nur Rasterdarstellung/.test(fb[0])&&!fb[1],'Rückfall');
errs.splice(0,errs.length,...errs.filter(e=>!/ERR_FAILED/.test(e)));await p.click('[data-rd="zu"]');await p.unroute('**/three-gpu-pathtracer@*/**');
// Foto mit Pathtracer
await p.click('#viz');if(!await p.isVisible('[data-rd="neu"]'))await p.click('#viz');await p.click('[data-rd="neu"]');await p.waitForSelector('#rd_mehr');await p.evaluate(()=>{document.querySelector('#rd_mehr').open=true});
/* Fenster baut sich nach dem Öffnen neu auf (#rd_q wird ersetzt, «mehr» wieder zu): öffnen, bis die Auswahl bedienbar ist */await p.waitForFunction(()=>{const d=document.querySelector('#rd_mehr'),q=document.querySelector('#rd_q');if(d&&!d.open)d.open=true;return q&&!q.disabled&&q.offsetParent!==null},null,{timeout:60000});/* das Fenster kann nach dem Laden des Pathtracers nochmals neu aufgebaut werden (auf GitHub später): wählen, bis die Wahl gilt */for(let i=0;i<15;i++){try{await p.evaluate(()=>{const d=document.querySelector('#rd_mehr');if(d)d.open=true});await p.selectOption('#rd_q','entwurf',{timeout:3000});await p.waitForTimeout(300);if(await p.evaluate(()=>{const q=document.querySelector('#rd_q');return q&&q.value==='entwurf'}))break}catch(e){await p.waitForTimeout(500)}}
await p.waitForFunction(()=>window.__render.on&&window.__render.pt&&window.__render.pt.samples>=3,null,{timeout:150000});
const st=await p.evaluate(()=>[document.querySelector('#rd_st').textContent,__render.pt.samples]);console.log('foto',st);
await p.screenshot({path:'/tmp/cadtest-r2.png'});
// Bild speichern (Bildschirm)
const [d]=await Promise.all([p.waitForEvent('download'),p.click('[data-rd="png"]')]);const f=await d.path();const buf=fs.readFileSync(f);console.log('png',d.suggestedFilename(),buf.length);
ok(buf.slice(1,4).toString()==='PNG'&&buf.length>20000,'PNG');fs.writeFileSync('/tmp/cadtest-r-foto.png',buf);
// Standpunkt Augenhöhe, speichern
await p.click('[data-rd="auge"]');await p.waitForTimeout(800);
const cy=await p.evaluate(()=>[CAD.cam.position.y-CAD.ground.position.y,__cad.M.render.senk]);console.log('auge',cy);ok(Math.abs(cy[0]-1.6)<.05&&cy[1],'Augenhöhe');
await p.fill('#rd_vn','Strasse');await p.click('[data-rd="vsave"]');
await p.click('[data-rd="vogel"]');await p.waitForTimeout(300);await p.click('[data-rd="v:0"]');await p.waitForTimeout(300);
const v=await p.evaluate(()=>[__cad.M.render.views.map(v=>v.n),CAD.cam.position.y-CAD.ground.position.y]);console.log('views',v);ok(v[0][0]==='Strasse'&&Math.abs(v[1]-1.6)<.05,'Standpunkt');
await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/cadtest-r3.png'});
// Stopp, beenden
await p.click('[data-rd="stop"]');ok(await p.evaluate(()=>__render.stop),'Stopp');
await p.click('[data-rd="zu"]');await p.waitForTimeout(500);ok(!(await p.evaluate(()=>__render.on)),'beendet');
console.log('errs',errs);await zu()})();
