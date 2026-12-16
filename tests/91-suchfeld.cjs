// mod:suchfeld – ein Feld zum Finden und Befehlen: Ctrl+K, Vorschläge, Hervorheben, Befehle auf die Treffer, Rückgängig, Esc
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const W=t=>p.waitForTimeout(t);
 const typ=async t=>{await p.keyboard.type(t,{delay:15});await W(150)};
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');

 // 1) Ctrl+K springt ins Feld, Platzhalter
 await p.keyboard.press('Control+k');await W(100);
 ok(await p.evaluate(()=>document.activeElement&&document.activeElement.id==='cmd'),'Ctrl+K fokussiert das Feld');
 ok(/Suchen oder befehlen/.test(await p.getAttribute('#cmd','placeholder')),'Platzhalter «Suchen oder befehlen …»');

 // 2) «fenster holz» → Vorschlagsliste mit Anzahl
 const nHolz=await p.evaluate(()=>CAD.M.open.filter(o=>o.kind==='fenster'&&/^holz/i.test(o.mat||'')).length);
 await typ('fenster holz');
 const dr=await p.evaluate(()=>{const d=document.querySelector('#sfDrop');const c=d&&d.querySelector('[data-sfc]');return{on:d&&d.classList.contains('on'),n:c?+c.textContent:-1,txt:d?d.innerText:''}});
 ok(dr.on&&dr.n===nHolz&&nHolz>0,'Vorschlagsliste zeigt die Anzahl ('+dr.n+' Fenster Holz/Holz-Metall)');
 ok(/Treffer/.test(dr.txt),'Vorschlag «Finden … Treffer»');
 const ms=await p.evaluate(()=>{const t=performance.now();for(let i=0;i<20;i++)CAD.sfSuggest('fenster holz');return (performance.now()-t)/20});
 ok(ms<16,'Suche schnell: '+ms.toFixed(2)+' ms je Tastendruck');
 await p.screenshot({path:'/tmp/cadtest-sf1.png'});

 // 3) Enter → Treffer hervorgehoben, Rest abgedunkelt, Leiste mit Anzahl
 await p.keyboard.press('Enter');await W(300);
 let st=await p.evaluate(()=>({hl:CAD.hl.size,bar:(document.querySelector('#sfBar.on [data-sfn]')||{}).textContent,dim:!!document.querySelector('#svg style')&&/opacity:\.22/.test(document.querySelector('#svg style').textContent)}));
 ok(st.hl===nHolz,'Enter hebt alle Treffer hervor (hl.size '+st.hl+')');
 ok(+st.bar===nHolz,'Leiste oben zeigt '+st.bar+' Treffer');
 ok(st.dim,'Rest im Grundriss abgedunkelt');
 await p.screenshot({path:'/tmp/cadtest-sf2.png'});

 // 4) Pfeil zum nächsten Treffer (zoomt hin)
 const pv0=await p.evaluate(()=>[CAD.pv.cx,CAD.pv.cy]);
 await p.click('#sfBar [data-sf="next"]');await W(200);
 const pv1=await p.evaluate(()=>[CAD.pv.cx,CAD.pv.cy,!!document.querySelector('[data-sfring]'),CAD.hl.size]);
 ok((pv1[0]!==pv0[0]||pv1[1]!==pv0[1])&&pv1[2]&&pv1[3]===nHolz,'› springt zum ersten Treffer, Ring, Hervorhebung bleibt');
 await p.screenshot({path:'/tmp/cadtest-sf3.png'});

 // 5) «alle auf kunststoff» → Material der Treffer geändert (ein Schritt)
 await p.click('#cmd');await p.keyboard.press('Control+a');await typ('alle auf kunststoff');await p.keyboard.press('Enter');await W(300);
 const ids=await p.evaluate(()=>[...CAD.hl]);
 let mats=await p.evaluate(ids=>ids.map(id=>CAD.findAny(id).mat),ids);
 ok(ids.length===nHolz&&mats.every(m=>m==='Kunststoff'),'«alle auf kunststoff» ändert '+mats.length+' Fenster');
 // 6) Ctrl+Z im leeren Feld → zurück
 await p.keyboard.press('Control+z');await W(300);
 mats=await p.evaluate(ids=>ids.map(id=>CAD.findAny(id).mat),ids);
 ok(mats.every(m=>/^Holz/.test(m)),'Ctrl+Z holt das Material zurück');
 // 7) Esc hebt die Hervorhebung auf
 await p.keyboard.press('Escape');await W(200);
 st=await p.evaluate(()=>({hl:CAD.hl.size,bar:!!document.querySelector('#sfBar.on'),dim:!!document.querySelector('#svg style')&&/opacity:\.22/.test(document.querySelector('#svg style').textContent)}));
 ok(st.hl===0&&!st.bar&&!st.dim,'Esc hebt die Hervorhebung auf');

 // 8) Brandschutztür setzen (im Beispiel keine): Tür anklicken, rechts EI 30 wählen
 const tid=await p.evaluate(()=>{const d=CAD.M.open.find(o=>o.kind==='tuer'&&CAD.M.walls.find(w=>w.id===o.wall).lv===CAD.M.cur&&!o.art);return d.id});
 await p.evaluate(()=>{CAD.fitPlan();CAD.renderPlan()});await W(150);
 const tc=await p.evaluate(id=>{const o=CAD.findAny(id),w=CAD.M.walls.find(v=>v.id===o.wall);CAD.joints();const I=CAD.infC.get(w.id);return CAD.W2S(CAD.pt(I,o.t,(I.d[0]+I.d[I.ly.length])/2))},tid);
 await p.mouse.click(box.x+tc[0],box.y+tc[1]);await W(200);
 ok(await p.evaluate(id=>CAD.sel===id,tid),'Tür '+tid+' gewählt');
 await p.selectOption('[data-bs2="bsk"]','EI30');await W(200);
 ok(await p.evaluate(id=>CAD.findAny(id).bsk==='EI30',tid),'Tür auf EI 30 gesetzt');
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 await p.keyboard.press('Control+k');await typ('türen ei30');await p.keyboard.press('Enter');await W(300);
 st=await p.evaluate(()=>[...CAD.hl]);
 ok(st.length===1&&st[0]===tid,'«türen ei30» findet die Brandschutztür');
 await p.keyboard.press('Escape');await p.keyboard.press('Control+k');await typ('Brandschutztüren');await p.keyboard.press('Enter');await W(300);
 ok(await p.evaluate(id=>CAD.hl.size===1&&CAD.hl.has(id),tid),'«Brandschutztüren» findet sie auch');

 // 9) Räume unter 10 m², Wände Beton OG
 await p.keyboard.press('Control+a');await typ('räume unter 10 m²');await p.keyboard.press('Enter');await W(300);
 const nk=await p.evaluate(()=>CAD.M.rooms.filter(r=>Math.abs(CAD.polyArea(r.poly))<10).map(r=>r.id).sort().join());
 ok(await p.evaluate(()=>[...CAD.hl].sort().join())===nk&&nk.length>0,'«räume unter 10 m²» findet '+nk);
 await p.keyboard.press('Control+a');await typ('wände backstein og');await p.keyboard.press('Enter');await W(300);
 const wb=await p.evaluate(()=>({n:CAD.hl.size,ok:[...CAD.hl].every(id=>CAD.findAny(id).lv==='OG'&&CAD.kindOf(id)==='wall'),cur:CAD.M.cur}));
 ok(wb.n>0&&wb.ok&&wb.cur==='OG','«wände backstein og»: '+wb.n+' Wände im OG, Geschoss gewechselt');

 // 10) Vorschläge: Werkzeug und Ansicht per Pfeiltaste
 await p.keyboard.press('Escape');await p.keyboard.press('Control+k');await p.keyboard.press('Control+a');await typ('schnitt a');
 const items=await p.evaluate(()=>[...document.querySelectorAll('#sfDrop .sfi')].map(x=>x.innerText.split('\n')[0]));
 ok(items.includes('Schnitt A'),'Vorschlag Ansicht «Schnitt A» ('+items.join(' | ')+')');
 const idx=items.indexOf('Schnitt A');for(let i=0;i<=idx;i++)await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await W(300);
 ok(await p.evaluate(()=>CAD.viewMode==='schnitt'),'Pfeiltasten + Enter öffnen den Schnitt');
 await p.keyboard.press('Control+k');await p.keyboard.press('Control+a');await typ('wand');
 const it2=await p.evaluate(()=>[...document.querySelectorAll('#sfDrop .sfg')].map(x=>x.textContent));
 ok(it2.includes('Werkzeug')&&it2.includes('Finden'),'«wand» schlägt Finden und Werkzeug vor ('+it2.join(', ')+')');
 await p.keyboard.press('Escape');

 // 11) Schnitt durch die Treppe
 const ns=await p.evaluate(()=>CAD.M.secs.length);
 await p.keyboard.press('Control+k');await p.keyboard.press('Control+a');await typ('schnitt durch die treppe');await p.keyboard.press('Enter');await W(400);
 const sx=await p.evaluate(()=>({n:CAD.M.secs.length,vm:CAD.viewMode,S:CAD.M.secs[CAD.M.secs.length-1],st:CAD.stairGeo(CAD.M.stairs[0]).poly}));
 const inside=(()=>{const xs=sx.st.map(q=>q[0]),ys=sx.st.map(q=>q[1]);const y=sx.S.a[1];return Math.abs(sx.S.a[1]-sx.S.b[1])<1e-6&&y>Math.min(...ys)&&y<Math.max(...ys)})();
 ok(sx.n===ns+1&&sx.vm==='schnitt'&&inside,'«schnitt durch die treppe» legt Schnitt '+sx.S.id+' durch die Treppe an und öffnet ihn');
 await p.screenshot({path:'/tmp/cadtest-sf4.png'});

 // 12) so drucken: Planblatt mit Grundriss EG, Hervorhebung merken, im Blatt farbig
 await p.click('[data-pb="p+:"]');await W(400);
 await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await W(400);
 await p.click('[data-pb="l:EG"]');await W(300);
 await p.keyboard.press('Control+k');await p.keyboard.press('Control+a');await typ('türen ei30');await p.keyboard.press('Enter');await W(300);
 await p.click('#sfBar [data-sf="druck"]');await W(300);
 ok(await p.evaluate(id=>{const S=CAD.shCur();return S&&S.sfHl&&S.sfHl.ids.includes(id)},tid),'«So drucken» merkt die Hervorhebung fürs Blatt');
 const sid=await p.evaluate(()=>CAD.shCur().id);
 await p.click(`[data-pb="p:${sid}"]`);await W(500);
 ok(await p.evaluate(()=>!!document.querySelector('#svg .sfPrint polygon')),'Planblatt zeigt die Treffer farbig');
 await p.screenshot({path:'/tmp/cadtest-sf5.png'});

 // 13) alle löschen mit Rückfrage, dann Ctrl+Z
 await p.click('[data-pb="l:EG"]');await W(300);
 await p.keyboard.press('Control+k');await p.keyboard.press('Control+a');await typ('türen ei30');await p.keyboard.press('Enter');await W(300);
 await p.keyboard.press('Control+a');await typ('alle löschen');await p.keyboard.press('Enter');await W(300);
 ok(await p.evaluate(id=>!!document.querySelector('#sfBar.ask')&&!!CAD.findAny(id),tid),'«alle löschen» fragt zuerst nach');
 await p.click('#sfBar [data-sfd="weg"]');await W(300);
 ok(await p.evaluate(id=>!CAD.findAny(id),tid),'«Ganz weg» löscht die Tür');
 await p.click('#cmd');await p.keyboard.press('Control+z');await W(300);
 ok(await p.evaluate(id=>!!CAD.findAny(id),tid),'Ctrl+Z holt sie zurück');

 // 14) bestehende Befehle laufen weiter: «zeig alle holz-metall fenster» (Chip), «kamin» setzt Kamin
 await p.keyboard.press('Control+k');await p.keyboard.press('Control+a');await typ('Zeig alle Holz-Metall-Fenster');await p.keyboard.press('Enter');await W(300);
 ok(await p.evaluate(()=>CAD.hl.size>0&&[...CAD.hl].every(id=>CAD.findAny(id).mat==='Holz-Metall')),'«Zeig alle Holz-Metall-Fenster» hebt hervor');
 await p.keyboard.press('Escape');
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
