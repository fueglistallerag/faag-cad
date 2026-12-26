// Test 274 (mod:planausgabe, mod:bestand7, Christian 25.12.2026 «ENTWURF grösser und rot … Wo kann ich umstellen, dass es nicht mehr Entwurf ist sondern definitiv? Ist dies auch mit Bestand abschliessen?»):
// 1. Stempel VORABZUG gross und rot, anklickbar: Vorabzug / Definitiv («Entwurf weglassen»); Definitiv prüft das Blatt, der Ausdruck ist dann ohne Stempel.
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
const heute=await p.evaluate(()=>new Date().toLocaleDateString('de-CH'));
ok(st&&st.s==='VORABZUG '+heute&&/d00000/i.test(st.f)&&st.h>=6,'neues Blatt: VORABZUG rot, gross, mit Datum: '+JSON.stringify(st));
const aus=()=>ev(()=>CAD.paperSvg(CAD.M.sheets[0],true).replace(/<[^>]+>/g,' '));
ok((await aus()).includes('VORABZUG '+heute)&&!/ENTWURF/i.test(await aus()),'Ausgabe: VORABZUG, nirgends Entwurf');
await ev(()=>{CAD.M.sheets[0].status='';CAD.commit()});ok(/VORABZUG/.test(await aus()),'älteres Blatt mit Status Entwurf zeigt VORABZUG');
const klick=async()=>{const b=await p.locator('#svg [data-pastat] text').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await W(250)};
await klick();ok(await ev(()=>{const d=document.querySelector('#paStatPop');return d&&!/Entwurf/.test(d.innerText)&&/Vorabzug/.test(d.innerText)&&/Definitiv/.test(d.innerText)}),'Stempel anklicken: Vorabzug, Definitiv');
await p.click('#paStatPop [data-pst="frei"]');await W(400);
let r=await ev(()=>({st:CAD.M.sheets[0].status,pop:document.querySelector('#paStatPop')?.innerText||''}));
ok(r.st==='frei'||/\n/.test(r.pop),'Definitiv: gesetzt oder fehlende Angaben im Feld '+JSON.stringify(r));
await ev(()=>{document.querySelector('#paStatPop')?.remove();const S=CAD.M.sheets[0];S.status='frei';S.fdat='01.02.2027';S.pliste=true;CAD.commit()});await W(300);
ok(/Definitiv 01\.02\.2027/.test(await ev(()=>document.querySelector('#svg [data-pastat]').textContent)),'Bildschirm: Anzeige Definitiv mit Datum');
ok(!/definitiv|vorabzug/i.test(await aus()),'Ausgabe definitiv: ohne Stempel, auch in der Planliste auf dem Blatt');
await klick();await p.click('#paStatPop [data-pst="vorab"]');await W(300);ok(await ev(()=>CAD.M.sheets[0].status!=='frei'&&/VORABZUG/.test(document.querySelector('#svg [data-pastat]').textContent)),'zurück auf Vorabzug');
ok(!/[Ff]reigegeben|FREIGEGEBEN/.test(await ev(()=>document.querySelector('#svg').innerHTML+document.querySelector('#props').innerText)),'nirgends «freigegeben»');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})();
