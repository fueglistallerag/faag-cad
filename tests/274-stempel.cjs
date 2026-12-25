// Test 274 (mod:planausgabe, mod:bestand7, Christian 25.12.2026 «ENTWURF grösser und rot … Wo kann ich umstellen, dass es nicht mehr Entwurf ist sondern definitiv? Ist dies auch mit Bestand abschliessen?»):
// 1. Stempel ENTWURF gross und rot, anklickbar: Entwurf / Vorabzug / Definitiv; Definitiv prüft das Blatt, fehlende Angaben stehen im Feld.
// 2. «Bestand abschliessen» beim Neubau nicht im Kopf, bei unbekannter Art mit Rückfrage, beim Umbau wie bisher.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
const haus=art=>ev(a=>{const C=CAD,M=C.blank();if(a)M.start={a:{art:a}};M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:2.8}];C.setModel(M);const Q=[[0,0],[10,0],[10,8],[0,8]];
 for(let i=0;i<4;i++)C.addWall('EG',Q[i],Q[(i+1)%4],Object.keys(C.WT||{AW36:1})[0]);C.commit();(C.setView||window.__cad.setView)('plan');C.renderPlan()},art);
const kopf=()=>ev(()=>{const d=document.querySelector('#b7ph');return d&&d.style.display!=='none'?d.innerText:''});
// 2. Bestand-Knopf je Projektart
await haus('neu');await W(400);ok(!/Bestand/.test(await kopf()),'Neubau: kein «Bestand abschliessen» im Kopf ('+await kopf()+')');
await haus('umbau');await W(400);ok(/Bestand abschliessen/.test(await kopf()),'Umbau: Knopf «Bestand abschliessen»');
await haus('');await W(400);ok(/Umbau: Bestand fertig/.test(await kopf()),'unbekannt: eindeutig beschriftet');
await p.click('#b7ph [data-b7="abfrage"]');await W(200);ok(/Alles Gezeichnete wird Bestand/.test(await kopf())&&await ev(()=>CAD.M.walls.every(w=>w.ph!=='b')),'unbekannt: zuerst Rückfrage, noch nichts umgestellt');
await p.click('#b7ph [data-b7="abnein"]');await W(200);ok(await ev(()=>CAD.M.walls.every(w=>w.ph!=='b')),'Nein: nichts umgestellt');
await p.click('#b7ph [data-b7="abfrage"]');await W(150);await p.click('#b7ph [data-b7="abja"]');await W(300);ok(await ev(()=>CAD.M.walls.every(w=>w.ph==='b')&&CAD.M.pv==='umbau'),'Ja: alles Bestand, Umbau');
// 1. Stempel
await haus('neu');await W(300);
await p.click('[data-pb="p+:"]');await W(400);await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await W(500);
const st=await ev(()=>{const t=document.querySelector('#svg [data-pastat] text');return t&&{s:t.textContent,f:t.getAttribute('fill'),h:+t.getAttribute('font-size')}});
ok(st&&st.s==='ENTWURF'&&/d00000/i.test(st.f)&&st.h>=6,'ENTWURF rot und gross: '+JSON.stringify(st));
await p.screenshot({path:'/tmp/t274-entwurf.png'});
const klick=async()=>{const b=await p.locator('#svg [data-pastat] text').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await W(250)};
await klick();ok(await ev(()=>{const d=document.querySelector('#paStatPop');return d&&/Entwurf/.test(d.innerText)&&/Vorabzug/.test(d.innerText)&&/Definitiv/.test(d.innerText)}),'Stempel anklicken: Entwurf, Vorabzug, Definitiv');
await p.screenshot({path:'/tmp/t274-pop.png'});
await p.click('#paStatPop [data-pst="vorab"]');await W(300);ok(await ev(()=>CAD.M.sheets[0].status==='vorab'&&!!document.querySelector('#svg [data-vorabzug]')),'Vorabzug gesetzt, roter Stempel');
const vb=await p.locator('#svg [data-vorabzug]').boundingBox();await p.mouse.click(vb.x+vb.width/2,vb.y+vb.height/2);await W(250);
await p.click('#paStatPop [data-pst="frei"]');await W(400);
const r=await ev(()=>({st:CAD.M.sheets[0].status,txt:document.querySelector('#svg [data-pastat] text')?.textContent||'',pop:document.querySelector('#paStatPop')?.innerText||''}));
ok(r.st==='frei'?/^DEFINITIV/.test(r.txt):r.pop.length>0&&/<li|\n/.test(r.pop),'Definitiv: gesetzt oder fehlende Angaben im Feld ('+r.st+' '+r.txt+' '+r.pop.slice(0,120).replace(/\n/g,' / ')+')');
ok(!/[Ff]reigegeben|FREIGEGEBEN/.test(await ev(()=>document.querySelector('#svg').innerHTML+document.querySelector('#props').innerText)),'nirgends «freigegeben»');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})();
