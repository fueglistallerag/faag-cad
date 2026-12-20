// mod:hintergrund – Live-Prüfung im Plan (Marken, Klick = Begründung, Beheben, ein/aus, nicht im PDF),
// Mengen/Kosten ausklappbar, Neuberechnung entprellt und nie während des Ziehens.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const S=async w=>{const r=await p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);return r};
 try{
 // 2. Fenster zu klein → Marke am Raum
 const cand=await p.evaluate(()=>{const C=CAD;C.joints();for(const r of C.M.rooms.filter(r=>r.lv===C.M.cur&&['Wohnen','Schlafen','Kochen'].includes(r.nutz))){const ws=C.windowsOfRoom(r).filter(o=>o.kind==='fenster');const A=Math.abs(C.polyArea(r.poly));
  if(ws.length===1&&ws[0].w*ws[0].h>=A/10){const o=ws[0],w=C.M.walls.find(x=>x.id===o.wall),I=C.infC.get(w.id);return{r:r.id,name:r.name,o:o.id,w0:o.w,c:C.pt(I,o.t,0)}}}return null});
 ok(!!cand,'Raum mit einem Fenster gefunden: '+(cand&&cand.name+' / '+cand.o));
 const has=id=>p.evaluate(id=>!!document.querySelector(`#svg [data-hgm="${id}"]`),id);
 ok(!(await has(cand.r)),'vorher keine Marke am Raum');
 await p.mouse.click(...await S(cand.c));await p.waitForTimeout(250);
 ok(await p.evaluate(id=>CAD.sel===id,cand.o),'Fenster angeklickt');
 const r0=await p.evaluate(()=>CAD.hg.runs);
 await p.fill('#props input[data-k="w"]','40');await p.press('#props input[data-k="w"]','Enter');
 const r1=await p.evaluate(()=>CAD.hg.runs);
 ok(r1===r0,'direkt nach der Änderung noch keine Prüfung (entprellt)');
 await p.waitForTimeout(900);
 ok(await p.evaluate(()=>CAD.hg.runs)>r0,'nach kurzer Pause geprüft');
 ok(!(await has(cand.r)),'Warnung am Raum: im Plan erst nach dem Anwählen (mod:plausi ruhige Marken)');
 {const i=await p.evaluate(id=>CAD.CHK.findIndex(c=>c[2]===id&&/Fensterfläche/.test(c[1])),cand.r);ok(i>=0,'Warnung in der Prüfliste');await p.click(`#checks .chk[data-i="${i}"]`);await p.waitForTimeout(400)}
 ok(await has(cand.r),'Klick in der Prüfliste: Marke am Raum erscheint');
 const col=await p.evaluate(id=>document.querySelector(`#svg [data-hgm="${id}"]`).dataset.s,cand.r);ok(col==='w','orange Marke (Warnung)');
 const zt=await p.textContent('#hgz');ok(/⚠ \d+/.test(zt),'Zähler in der Kopfzeile: '+zt);
 // Klick auf die Marke
 const selVor=await p.evaluate(()=>CAD.sel);
 const bb=await p.evaluate(id=>{const r=document.querySelector(`#svg [data-hgm="${id}"] circle`).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},cand.r);
 await p.mouse.click(bb[0],bb[1]);await p.waitForTimeout(250);
 const pt=await p.evaluate(()=>{const d=document.querySelector('#hgpop');return d&&d.offsetParent?d.textContent:''});
 ok(/Fensterfläche/.test(pt)&&/Regel/.test(pt)&&/BauV/.test(pt),'Klick zeigt Regel und Begründung: '+pt.slice(0,140));
 ok(/Vorschlag/.test(pt),'Vorschlag steht da');
 ok(await p.evaluate(s=>CAD.sel===s,selVor),'Klick auf die Marke wählt nichts anderes an');
 await p.screenshot({path:'/tmp/88-marke.png'});
 // Beheben
 await p.click('#hgpop button.hgfix');await p.waitForTimeout(900);
 const wN=await p.evaluate(id=>CAD.M.open.find(o=>o.id===id).w,cand.o);ok(wN>0.4,'Beheben vergrössert das Fenster auf '+wN+' m');
 ok(!(await has(cand.r)),'Marke nach dem Beheben weg');
 // wieder kleiner machen (für die nächsten Schritte), über Rückgängig
 await p.click('#undo');await p.waitForTimeout(900);
 await p.evaluate(id=>CAD.select(id),cand.r);await p.waitForTimeout(300);// mod:plausi Warnung nur am gewählten Bauteil
 ok(await has(cand.r),'Rückgängig: Marke wieder da');

 // 3. ein-/ausblenden, nicht auf Blatt/PDF
 await p.click('#hgz');await p.waitForSelector('#hgmarken:visible');
 ok(await p.evaluate(()=>!document.body.classList.contains('rbzu')&&document.querySelectorAll('#checks .chk').length>0),'Klick auf den Zähler öffnet die Liste der Meldungen (Christian 20.12.2026)');
 await p.click('#hgmarken');await p.waitForFunction(()=>document.querySelectorAll('#svg [data-hgm]').length===0);
 ok(true,'Knopf über der Liste blendet die Marken aus');
 await p.click('#hgmarken');await p.waitForFunction(()=>document.querySelectorAll('#svg [data-hgm]').length>0);
 ok(true,'nochmals blendet sie ein');
 await p.click('#hgz',{modifiers:['Shift']});await p.waitForFunction(()=>document.querySelectorAll('#svg [data-hgm]').length===0);
 await p.click('#hgz',{modifiers:['Shift']});await p.waitForFunction(()=>document.querySelectorAll('#svg [data-hgm]').length>0);ok(true,'Shift+Klick schaltet die Marken');
 await p.evaluate(()=>CAD.setBlatt(!CAD.blatt));/* mod:planblatt «Planblatt» legt jetzt ein Blatt an, Blattansicht direkt */await p.waitForTimeout(400);
 ok(await p.evaluate(()=>CAD.blatt&&document.querySelectorAll('#svg [data-hgm]').length===0),'Blattansicht ohne Marken');
 const pdf=await p.evaluate(()=>{const C=CAD,m=C.sheetMarkup()||'';const vp=C.renderVP({id:'hgtest',v:'l:'+C.M.cur,sc:50});return{len:m.length,blatt:/hgm/.test(m),vp:/hgm/.test(vp.inner)}});
 ok(pdf.len>1000&&!pdf.blatt,'PDF/SVG-Blatt ohne Marken');ok(!pdf.vp,'Ansicht auf dem Planblatt ohne Marken');
 await p.evaluate(()=>CAD.setBlatt(!CAD.blatt));/* mod:planblatt «Planblatt» legt jetzt ein Blatt an, Blattansicht direkt */await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!CAD.blatt&&document.querySelectorAll('#svg [data-hgm]').length>0),'zurück im Grundriss: Marken wieder da');
 await p.waitForTimeout(300);

 // 4. Mengen/Kosten
 ok(!(await p.evaluate(()=>!!document.querySelector('#hgmarken'))),'Feld Mengen/Kosten standardmässig zu');
 await p.click('#hgmb');await p.waitForTimeout(400);
 const v1=await p.evaluate(()=>({sum:document.querySelector('#hgmarken [data-mk="sum"]').textContent,gf:document.querySelector('#hgmarken [data-mk="gft"]').textContent,rows:document.querySelectorAll('#hgmarken tr[data-key]').length,txt:document.querySelector('#hgmarken').textContent}));
 ok(/CHF [\d’']+/.test(v1.sum)&&v1.rows>5,'aufgeklappt: Zahlen da ('+v1.sum+', GF '+v1.gf+' m², '+v1.rows+' Positionen)');
 ok(/HNF/.test(v1.txt)&&/NGF/.test(v1.txt)&&/211/.test(v1.txt)&&/221/.test(v1.txt)&&/Annahme/.test(v1.txt),'SIA 416, BKP und Quelle «Annahme» stehen da');
 await p.screenshot({path:'/tmp/88-mengen.png'});
 // Wand verlängern (längste Aussenwand über das Feld Länge, anschliessende Wand wandert mit)
 await p.screenshot({path:'/tmp/88-vor-wand.png'});
 const wid=await p.evaluate(()=>{const C=CAD,b=C.svg.getBoundingClientRect(),ws=C.M.walls.filter(w=>w.lv===C.M.cur&&String(w.type).startsWith('AW')).sort((a,b)=>C.info(b).L-C.info(a).L);
  for(const w of ws){const I=C.infC.get(w.id),ops=C.opsOf(w)||[];for(const f of [.25,.35,.45,.55,.65,.75,.2,.8]){const t=I.L*f;if(!ops.every(o=>Math.abs(o.t-t)>o.w/2+.25))continue;const c=C.pt(I,t,0),s=C.W2S(c),e=document.elementFromPoint(b.left+s[0],b.top+s[1]),h=e&&e.closest('[data-id]');if(h&&h.dataset.id===w.id)return{id:w.id,c,L:I.L,t}}}return null});
 await p.mouse.click(...await S(wid.c));await p.waitForTimeout(250);
 ok(await p.evaluate(id=>CAD.sel===id,wid.id),'Wand angeklickt');
 const lenSel='#props input[data-k="len"]';const L0=+(await p.inputValue(lenSel));
 await p.fill(lenSel,String(Math.round(L0+50)));await p.press(lenSel,'Enter');
 const v2=await p.evaluate(()=>document.querySelector('#hgmarken [data-mk="sum"]').textContent);
 ok(v2===v1.sum,'direkt danach noch der alte Wert');
 await p.waitForTimeout(1000);
 const v3=await p.evaluate(()=>document.querySelector('#hgmarken [data-mk="sum"]').textContent);
 ok(v3!==v1.sum,'Wand verlängert: nach kurzer Pause neuer Wert: '+v1.sum+' → '+v3);
 // Preis ändern (Projektwert)
 await p.click('#hgmarken tr[data-key^="273.0"] td.p');await p.fill('#hgmarken tr[data-key^="273.0"] td.p input','2000');await p.press('#hgmarken tr[data-key^="273.0"] td.p input','Enter');await p.waitForTimeout(900);
 ok(await p.evaluate(()=>{const t=document.querySelector('#hgmarken tr[data-key^="273.0"]');return t&&/Projekt/.test(t.textContent)&&/2’000|2'000/.test(t.textContent)}),'Preis anklicken setzt Projektwert');
 // Export
 const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#hgmarken [data-mk="kv"]')]);
 const kv=JSON.parse(require('fs').readFileSync(await d1.path(),'utf8'));
 ok(Array.isArray(kv)&&kv.length>5&&['bkp','text','menge','einheit','preis','betrag'].every(k=>k in kv[0]),'Ins BAUZENTRO-KV: JSON im KV-Format ('+kv.length+' Positionen)');
 const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#hgmarken [data-mk="csv"]')]);
 const cs=require('fs').readFileSync(await d2.path(),'utf8');ok(/BKP;Text/.test(cs)&&/HNF/.test(cs),'CSV mit Flächen und BKP');
 // Zustand gemerkt
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('bzcad-hintergrund')).mk===true),'offen gemerkt');

 // 5. Ziehen einer Wand: keine Neuberechnung während des Ziehens
 await p.click('#hgmarken [data-mk="x"]');await p.waitForTimeout(900);
 const runs0=await p.evaluate(()=>[CAD.hg.runs,CAD.hg.mruns]);
 const wc=await p.evaluate(({id,t:tt})=>{const wid={t:tt};const C=CAD,I=C.infC.get(id);return C.pt(I,Math.min(I.L-.2,wid.t),0)},{id:wid.id,t:wid.t});
 const a=await S(wc);await p.mouse.move(a[0],a[1]);await p.mouse.down();
 for(let i=1;i<=4;i++){await p.mouse.move(a[0]+i*12,a[1]+i*12,{steps:3});await p.waitForTimeout(400)}
 const mid=await p.evaluate(()=>[CAD.hg.runs,CAD.hg.mruns,!!CAD.drag]);
 ok(mid[2],'Wand wird gezogen');
 ok(mid[0]===runs0[0]&&mid[1]===runs0[1],'während des Ziehens (1.6 s) keine Neuberechnung ('+runs0+' → '+mid.slice(0,2)+')');
 await p.mouse.up();await p.waitForTimeout(1100);
 const after=await p.evaluate(()=>[CAD.hg.runs,CAD.hg.mruns]);
 ok(after[0]>runs0[0]&&after[1]>runs0[1],'nach dem Loslassen neu gerechnet ('+after+')');
 // 6. Tempo vorher/nachher (Beispielhaus und 3 Geschosse mehr)
 const mess=async lbl=>{const r=await p.evaluate(async()=>{const C=CAD,t=f=>{const a=performance.now();for(let i=0;i<8;i++)f();return +((performance.now()-a)/8).toFixed(1)};
  C.hg.aus=true;const alt={commit:t(()=>C.commit()),anwaehlen:t(()=>C.select(C.M.walls[0].id))};C.hg.aus=false;C.select(null);
  const neu={commit:t(()=>C.commit()),anwaehlen:t(()=>C.select(C.M.walls[0].id))};C.select(null);await new Promise(r=>setTimeout(r,1500));
  return{waende:C.M.walls.length,vorher_ms:alt,nachher_ms:neu,hintergrund_ms:C.hg.last,mengen_ms:C.hg.ST.mlast}});console.log('Zeiten '+lbl+': '+JSON.stringify(r));return r};
 const m1=await mess('Beispielhaus');
 await p.evaluate(()=>{CAD.bedienung.geschossNeu(3,true)});await p.waitForTimeout(900);
 const m2=await mess('gross');
 ok(m2.nachher_ms.commit<m2.vorher_ms.commit,'Änderung im grossen Modell schneller ('+m2.vorher_ms.commit+' → '+m2.nachher_ms.commit+' ms)');

 }catch(e){console.log('FEHLER '+e.message)}
 console.log('errs',errs);await zu()})();
