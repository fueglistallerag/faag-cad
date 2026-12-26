// Inline: Text im Plan ändern (Doppelklick, Enter/Esc/Tab), Bauteile mit Grösse am Cursor, Aussparung als Rechteck/Kreis/Polygon
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const W=ms=>p.waitForTimeout(ms||150);
 await p.evaluate(()=>{__cad.pv.cx=3;__cad.pv.cy=4;__cad.pv.s=65;__cad.renderPlan()});await W(300);
 await p.click('#ssel [data-s="50"]');await W(200);
 const box=await p.locator('#svg').boundingBox();
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const ctr=async sel=>{const b=await p.locator('#svg '+sel).first().boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
 const edOn=()=>p.evaluate(()=>getComputedStyle(document.querySelector('#inlEd')).display!=='none');
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');await p.keyboard.press('v');

 // 1. Raumname per Doppelklick
 const rid=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.lv===CAD.M.cur);return r.id});
 const nm0=await p.evaluate(id=>CAD.M.rooms.find(r=>r.id===id).name,rid);
 await p.mouse.dblclick(...await ctr(`[data-tx="r:${rid}:name"]`));await W();
 ok(await edOn(),'Doppelklick auf Raumname öffnet Feld im Plan');
 ok(await p.evaluate(n=>document.querySelector('#inlEd').value===n,nm0),'Feld zeigt bisherigen Namen');
 await p.keyboard.type('Wohnzimmer');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(id=>CAD.M.rooms.find(r=>r.id===id).name==='Wohnzimmer',rid),'Raumname geändert');
 ok(await p.evaluate(id=>document.querySelector(`#svg [data-tx="r:${id}:name"]`).textContent==='Wohnzimmer',rid),'Plan zeigt neuen Namen');
 // Esc bricht ab
 await p.mouse.dblclick(...await ctr(`[data-tx="r:${rid}:name"]`));await W();await p.keyboard.type('Falsch');await p.keyboard.press('Escape');await W();
 ok(await p.evaluate(id=>CAD.M.rooms.find(r=>r.id===id).name==='Wohnzimmer',rid)&&!(await edOn()),'Esc bricht ab');
 // Raum gewählt: ein Klick auf den Bodenbelag genügt, Tab springt weiter
 await p.evaluate(id=>CAD.select(id),rid);await W();
 await p.mouse.click(...await ctr(`[data-tx="r:${rid}:b"]`));await W();
 ok(await edOn(),'Klick auf Text des gewählten Raums öffnet Feld');
 await p.keyboard.type('Eichenparkett');await p.keyboard.press('Tab');await W(250);
 ok(await p.evaluate(id=>CAD.M.rooms.find(r=>r.id===id).fb==='Eichenparkett',rid),'Bodenbelag geändert (Tab übernimmt)');
 ok(await p.evaluate(()=>document.activeElement.id==='inlEd'),'Tab: nächstes Feld offen');
 await p.keyboard.type('Weissputz');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(id=>CAD.M.rooms.find(r=>r.id===id).fw==='Weissputz',rid),'Wand im Raumstempel geändert');
 await p.screenshot({path:'/tmp/cadtest-inl1.png'});

 // 2. Stütze: setzen, Grösse tippen (live), Enter
 await p.keyboard.press('Escape');await p.keyboard.press('b');await W();await p.click('[data-bm="stuetze"]');
 await p.mouse.click(...await S(3,2.3));await W();
 ok(await edOn()&&await p.evaluate(()=>document.querySelector('#inlEd').value==='25×25'),'Stütze gesetzt, Feld am Cursor mit 25×25');
 await p.keyboard.type('30x30');await W();
 ok(await p.evaluate(()=>Math.abs(CAD.M.stuetzen[0].b-.3)<1e-6),'Tippen ändert die Stütze sofort');
 await p.keyboard.press('Enter');await W();
 const sid=await p.evaluate(()=>CAD.M.stuetzen[0].id);
 ok(await p.evaluate(id=>document.querySelector(`#svg [data-tx="bt:${id}:size"]`).textContent==='Stütze 30×30',sid),'Beschriftung «Stütze 30×30» bei 1:50');
 // nächste Stütze nimmt die zuletzt verwendete Grösse
 await p.mouse.click(...await S(5,2.3));await W();await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>CAD.M.stuetzen.length===2&&Math.abs(CAD.M.stuetzen[1].b-.3)<1e-6),'zweite Stütze 30×30 (zuletzt verwendet)');
 // Beschriftung anklicken und ändern
 await p.keyboard.press('v');await p.evaluate(id=>CAD.select(id),sid);await W();
 await p.mouse.dblclick(...await ctr(`[data-tx="bt:${sid}:size"]`));await W();
 ok(await edOn(),'Doppelklick auf Stützen-Beschriftung öffnet Feld');
 await p.keyboard.press('Control+a');await p.keyboard.type('ø35');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(id=>{const s=CAD.findAny(id);return s.form==='rund'&&Math.abs(s.b-.35)<1e-6},sid),'Stütze per Text auf Ø 35 geändert');
 await p.click('#ssel [data-s="100"]');await W();
 ok(await p.evaluate(id=>document.querySelector(`#svg [data-tx="bt:${id}:size"]`)?.textContent==='ST Ø 35',sid),'1:100 kurz «ST Ø 35»');
 await p.click('#ssel [data-s="50"]');await W();

 // Unterzug
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');
 await p.mouse.click(...await S(1,3.2));await p.mouse.move(...await S(4,3.2),{steps:3});await p.mouse.click(...await S(6,3.2));await W();
 await p.keyboard.type('20/45');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>{const u=CAD.M.unterzuege[0];return u&&Math.abs(u.bw-.2)<1e-6&&Math.abs(u.h-.45)<1e-6}),'Unterzug 20/45 getippt');

 // 3. Aussparung: Rechteck mit Länge×Breite in Metern
 await p.click('[data-bm="aussp"]');await W();
 await p.mouse.click(...await S(7,1));await W();await p.mouse.move(...await S(8,2),{steps:3});
 await p.keyboard.press('Control+a');await p.keyboard.type('0.6×0.4');await W();await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>{const a=CAD.M.aussp[0];const xs=a.poly.map(q=>q[0]),ys=a.poly.map(q=>q[1]);return Math.abs(Math.max(...xs)-Math.min(...xs)-.6)<1e-6&&Math.abs(Math.max(...ys)-Math.min(...ys)-.4)<1e-6&&Math.abs(Math.min(...xs)-7)<.02}),'Aussparung 60×40 aus «0.6×0.4»');
 // Kreis
 await p.click('[data-ilf="rund"]');await W();
 await p.mouse.click(...await S(8.3,1.4));await W();await p.keyboard.press('Control+a');await p.keyboard.type('d30');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>{const a=CAD.M.aussp[1];return a&&a.form==='rund'&&Math.abs(a.d-.3)<1e-6&&a.poly.length>=20}),'Aussparung Kreis Ø 30 aus «d30»');
 // Polygon mit getippten Seitenlängen
 await p.click('[data-ilf="poly"]');await W();
 await p.mouse.click(...await S(1,1));await W();
 await p.mouse.move(...await S(2.5,1.02),{steps:3});await p.keyboard.type('100');await p.keyboard.press('Enter');await W();
 await p.mouse.move(...await S(2,2.5),{steps:3});await p.keyboard.type('80');await p.keyboard.press('Enter');await W();
 await p.mouse.move(...await S(1,2),{steps:3});await W();
 await p.screenshot({path:'/tmp/cadtest-inl2.png'});
 await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>{const a=CAD.M.aussp[2];if(!a||a.poly.length!==3)return false;const d=Math.hypot(a.poly[1][0]-a.poly[0][0],a.poly[1][1]-a.poly[0][1]);return Math.abs(d-1)<.01}),'Aussparung Polygon mit 1.00 m Seite');
 // Sonderbauteil Rechteck
 await p.click('[data-bm="sonder"]');await W();await p.click('[data-ilf="rect"]');await W();
 await p.mouse.click(...await S(3.5,6));await W();await p.keyboard.press('Control+a');await p.keyboard.type('120x50');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>{const f=(CAD.M.forms||[]).find(f=>f.name==='Sonderbauteil');if(!f)return false;const xs=f.poly.map(q=>q[0]);return Math.abs(Math.max(...xs)-Math.min(...xs)-1.2)<1e-6}),'Sonderbauteil 120×50');
 // Kamin
 await p.click('[data-bm="kamin"]');await W();const nK=await p.evaluate(()=>CAD.M.kamine.length);
 await p.mouse.click(...await S(6,6));await W();await p.keyboard.type('40x40');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(n=>CAD.M.kamine.length===n+1&&Math.abs(CAD.M.kamine[n].b-.4)<1e-6,nK),'Kamin 40×40 gesetzt');
 // Dachaufbau: Art rechts wählen → Lüftung über Dach, Beschriftung ohne Nummer, Höhe 0.30 über Dach
 {const kid=await p.evaluate(n=>CAD.M.kamine[n].id,nK);await p.keyboard.press('Escape');await p.evaluate(id=>{CAD.sel=id;CAD.refresh()},kid);await W();
  await p.selectOption('#props select[data-k="kart"]','lueftung');await W();
  const r=await p.evaluate(id=>{const K=CAD.M.kamine.find(k=>k.id===id);return{art:K.art,ttl:document.querySelector('#props .ttl').textContent,svg:CAD.svg.textContent}},kid);
  ok(r.art==='lueftung'&&r.ttl==='Lüftung über Dach'&&/Lüftung über Dach 40×40|LÜ 40\/40/.test(r.svg)&&!/\bK\d\b/.test(r.svg),'Dachaufbau als Lüftung, ohne Nummer: '+r.ttl);
  ok(await p.evaluate(()=>![...document.querySelectorAll('[data-pb]')].some(e=>/^k:/.test(e.dataset.pb))&&!!document.querySelector('[data-pb="k+:"]')&&/Dachaufbau/.test(document.querySelector('[data-pb="k+:"]').textContent)),'Leiste: nur «Dachaufbau», keine Einträge K1, K2')}
 await p.screenshot({path:'/tmp/cadtest-inl3.png'});

 // Freier Text und Türmass
 await p.keyboard.press('Escape');await p.keyboard.press('v');
 await p.evaluate(()=>{CAD.M.texts.push({id:'TX9',lv:CAD.M.cur,p:[4,7],txt:'Notiz'});CAD.commit()});await W();
 await p.mouse.dblclick(...await ctr('[data-tx="t:TX9:txt"]'));await W();await p.keyboard.press('Control+a');await p.keyboard.type('Garderobe neu');await p.keyboard.press('Enter');await W();
 ok(await p.evaluate(()=>CAD.M.texts.find(t=>t.id==='TX9').txt==='Garderobe neu'),'freier Text geändert');
 const did=await p.evaluate(()=>{const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(h&&h.closest('#svg'))};const o=CAD.M.open.find(o=>o.kind==='tuer'&&!o.art&&o.w<1&&vis(document.querySelector(`#svg [data-tx="o:${o.id}:w"]`)));return o&&o.id});
 if(did){const w0=await p.evaluate(id=>CAD.tuerMass(CAD.M.open.find(o=>o.id===id),'w'),did);
  await p.mouse.dblclick(...await ctr(`[data-tx="o:${did}:w"]`));await W();await p.keyboard.press('Control+a');await p.keyboard.type(String(Math.round(w0*100)-10));await p.keyboard.press('Enter');await W();
  ok(await p.evaluate(([id,w])=>Math.abs(CAD.tuerMass(CAD.M.open.find(o=>o.id===id),'w')-(w-.1))<1e-6,[did,w0]),'Türbreite über Türmass im Plan geändert')}

 // Plankopf und Ansichtstitel auf dem Planblatt
 await p.click('[data-pb="p+:"]');await W(500);
 await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await W(500);
 await p.mouse.dblclick(...await ctr('[data-tx="pk:S:projekt"]'));await W();
 ok(await edOn(),'Doppelklick auf Plankopf-Feld öffnet Feld');
 await p.keyboard.press('Control+a');await p.keyboard.type('Neubau Musterstrasse 5');await p.keyboard.press('Tab');await W(300);
 ok(await p.evaluate(()=>CAD.pkGet().projekt==='Neubau Musterstrasse 5'),'Projekt im Plankopf geändert');
 await p.keyboard.press('Control+a');await p.keyboard.type('Bauherrschaft Muster AG');await p.keyboard.press('Enter');await W(300);
 ok(await p.evaluate(()=>CAD.pkGet().bauherr==='Bauherrschaft Muster AG'),'Tab: Bauherrschaft im Plankopf geändert');
 await p.mouse.dblclick(...await ctr('[data-tx="vp:0:tt"]'));await W();await p.keyboard.press('Control+a');await p.keyboard.type('Grundriss EG Wohnen');await p.keyboard.press('Enter');await W(300);
 ok(await p.evaluate(()=>CAD.shCur().vps[0].tt==='Grundriss EG Wohnen'&&document.querySelector('#svg [data-tx="vp:0:tt"]').textContent==='Grundriss EG Wohnen'),'Ansichtstitel geändert');
 await p.screenshot({path:'/tmp/cadtest-inl4.png'});
 // Grösse lesen
 ok(await p.evaluate(()=>{const P=CAD.parseSize;const a=P('25/25'),b=P('0.25 x 0.30 m'),c=P('Ø 0.3'),d=P('Stütze 20×20');return a.a===.25&&a.b===.25&&b.b===.3&&c.rund&&c.a===.3&&d.a===.2}),'Grössen in cm und m erkannt');
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
