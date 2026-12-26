// mod:befehle – Befehle des gewählten Bauteils fix in der Leiste oben, gleiche Liste wie der Rechtsklick (Christian 26.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});const ok=(b,t)=>{console.log((b?'ok ':'FEHLER ')+t);if(!b)errs.push(t)};
const ev=(f,a)=>p.evaluate(f,a);const da=(t)=>p.waitForFunction(t=>document.querySelector('#bfl .bfn').textContent.startsWith(t),t);
const st=()=>ev(()=>({top:document.querySelector('#view').getBoundingClientRect().top,aus:[...document.querySelectorAll('#bfl [data-bfa]')].filter(b=>b.disabled).map(b=>b.dataset.bfa).join(),bef:[...document.querySelectorAll('#bfl [data-bf]')].filter(b=>b.offsetWidth).map(b=>b.textContent),x:Math.round(document.querySelector('#bfl [data-bfa="del"]').getBoundingClientRect().left)}));
await da('Nichts gewählt');const s0=await st();ok(s0.aus==='mv,co,r9,ro,dp,mm,mw,ma,kop,of,ar,tr,ab,sl,al,del'&&s0.bef.join()==='Alles wählen,Plan drehen …,Mit Umgebung zeigen','ohne Auswahl: Bauteil-Befehle grau, dafür die vom Rechtsklick auf die leere Fläche '+s0.bef);
await p.click('#bfl [data-bf]:has-text("Plan drehen")');await p.fill('#cfFrage input','20');await p.keyboard.press('Enter');await p.waitForSelector('#bfl [data-bf]:has-text("Plan gerade")');await p.click('#bfl [data-bf]:has-text("Plan gerade")');await p.waitForFunction(()=>!CAD.VROT);ok(true,'Plan drehen und Plan gerade aus der Leiste');
await p.click('#bfl [data-bf]:has-text("Alles wählen")');await p.waitForFunction(()=>CAD.hl.size>5&&!document.querySelector('#bfl [data-bfa="mv"]').disabled);ok(true,'Alles wählen aus der Leiste');await p.keyboard.press('Escape');await da('Nichts gewählt');
// Text neben den Symbolen, zwei übereinander, und Farbe in jedem Register (Christian 26.12.2026)
{const r=await ev(()=>{const q=k=>document.querySelector(`#bfl [data-bfa="${k}"]`).getBoundingClientRect(),W=document.querySelector('#bfl');return{t:[...W.querySelectorAll('.bfa')].every(b=>b.querySelector('span').offsetWidth>10),zwei:q('co').top>q('mv').bottom-2&&Math.abs(q('co').left-q('mv').left)<2,h:W.offsetHeight,x:W.scrollWidth<=W.clientWidth}});ok(r.t&&r.zwei&&r.x,'Befehle mit Text, zwei übereinander '+JSON.stringify(r));
 const leer=[];for(const i of await ev(()=>[...document.querySelectorAll('#rb [data-rbtab]')].map(b=>b.dataset.rbtab))){await p.click(`#rb [data-rbtab="${i}"]`);leer.push(...await ev(()=>[...document.querySelectorAll('#rb .rbp.on .rbb')].filter(b=>b.offsetWidth&&!['lsMehr','lsGear'].includes(b.id)&&!/(fill|stroke)="#/.test(b.innerHTML)).map(b=>b.textContent)))}
 ok(await ev(()=>[...document.querySelectorAll('#rb .rbp[data-rbp="0"] .rbg .rbb')].filter(b=>b.id!=='lsGear'&&b.querySelector('span')).every(b=>getComputedStyle(b.querySelector('span')).display!=='none')),'jedes Werkzeug mit Text');
 ok(await ev(()=>[...document.querySelectorAll('#rb [data-rbtab]')].every(t=>{t.click();const w=document.querySelector('#rb .rbp.on').getBoundingClientRect();return Math.abs(w.height-64)<1&&[...document.querySelectorAll('#rb .rbp.on .rbb')].every(b=>!b.offsetWidth||b.getBoundingClientRect().bottom<=w.bottom-14)})),'jedes Register gleich hoch, kein Text abgeschnitten');
 ok(!leer.length,'jedes Symbol in jedem Register mit Farbe '+leer);await p.click('#rb [data-rbtab="0"]')}
// Echt klicken: Innenwand an einer Stelle ohne Öffnung
const wand=()=>ev(()=>{const C=CAD,r=C.svg.getBoundingClientRect();for(const w of C.M.walls){if(w.lv!==C.M.cur||!/^IW/.test(w.type))continue;const I=C.infC.get(w.id);for(let t=.5;t<I.L-.4;t+=.1){if(C.M.open.some(o=>o.wall===w.id&&Math.abs(o.t-t)<o.w/2+.3))continue;const q=C.W2S(C.pt(I,t,(I.d[0]+I.d[I.d.length-1])/2)),x=q[0]+r.left,y=q[1]+r.top,e=document.elementFromPoint(x,y);if(e&&C.svg.contains(e)&&(e.closest('[data-id]')||{dataset:{}}).dataset.id===w.id)return{id:w.id,x,y,a:w.a.slice(),type:w.type}}}});
const w=await wand();await p.mouse.click(w.x,w.y);await da('Wand');const s1=await st();
ok(await ev(()=>CAD.sel)===w.id&&s1.aus===''&&s1.bef[0].startsWith('Typ wechseln'),'Wand gewählt: allgemeine Befehle frei, dazu '+s1.bef.join(' | '));
ok(s1.top===s0.top&&s1.x===s0.x,'nichts springt: Plan und «Löschen» am gleichen Ort');
// gleiche Einträge wie im Rechtsklick
const gl=await ev(()=>{const C=CAD,m=C.befehle.m,flach=L=>L.flatMap(r=>r&&r.t?(r.t.startsWith('Mehr')?flach(r.sub()):[r.t]):[]);const soll=flach(m.L),ist=[...[...document.querySelectorAll('#bfl [data-bf]')].filter(b=>b.offsetWidth).map(b=>b.title.replace(/ \([^)]*\)$/,'')),...C.befehle.rest.filter(r=>r.t).map(r=>r.t)];const A=['Wand teilen (hier)','Spiegeln ↕','Drehen um Punkt …','Spiegeln an Achse …','Versetzen …','Reihe …','Stutzen / Verlängern …','Abrunden …','Teilen …','Ausrichten an Flucht …','Verschieben','Kopieren','Drehen 90°','Drehen frei …','Spiegeln ↔','Löschen','Abbruch (gelb)'];return soll.filter(t=>!A.includes(t)&&!ist.some(i=>i===t||t.startsWith(i)))});
ok(!gl.length,'jeder Rechtsklick-Befehl ist in der Leiste oder unter «Mehr» '+gl.join());
// schwebende Leiste: gleiche Befehle, gleiche Reihenfolge, nur Symbole; alles auch im Rechtsklick
const mi=await ev(()=>({oben:[...document.querySelectorAll('#bfl [data-bfa]')].map(b=>b.dataset.bfa).join(),mini:[...document.querySelectorAll('#fxbar [data-bfk]')].map(b=>b.dataset.bfk).join(),t:document.querySelector('#fxbar').textContent.trim(),k:[...document.querySelectorAll('#fxK [data-bf]')].map(b=>b.title.split(':')[0]),b:CAD.befehle.m.L.length,pen:+document.querySelector('#fxbar').dataset.pen,ohne:[...document.querySelectorAll('#fxbar button')].filter(b=>!b.title).length}));
ok(mi.oben===mi.mini&&!mi.t&&mi.k.length>4&&mi.k[0]==='Typ wechseln'&&!mi.ohne&&mi.pen===0,'schwebende Leiste: gleiche Befehle, nur Symbole, Name im Hinweis '+JSON.stringify(mi));
// Versetzen von oben: Feld für den Abstand, dann Seite anklicken
const nW=await ev(()=>CAD.M.walls.length);await p.click('#bfl [data-bfa="of"]');await p.waitForSelector('#bfw.auf');await p.keyboard.type('80');await p.mouse.click(w.x,w.y+70);
await p.waitForFunction(n=>CAD.M.walls.length===n+1,nW);ok(await ev(a=>Math.abs(Math.abs(CAD.M.walls[CAD.M.walls.length-1].a[1]-a[1])-.8)<1e-6||Math.abs(Math.abs(CAD.M.walls[CAD.M.walls.length-1].a[0]-a[0])-.8)<1e-6,w.a)&&!await p.isVisible('#bfw'),'Versetzen aus der Leiste oben: Kopie im Abstand 0.80');
await p.keyboard.press('Control+z');await p.waitForFunction(n=>CAD.M.walls.length===n,nW);
await p.mouse.click(w.x,w.y);await da('Wand');
// Befehl aus der schwebenden Leiste
const h0=await ev(i=>CAD.findAny(i).h||0,w.id);await p.click('#fxK [title^="Als Brüstung"]');await p.waitForFunction(([i,h])=>(CAD.findAny(i).h||0)!==h,[w.id,h0]);ok(true,'schwebende Leiste: Als Brüstung');await p.keyboard.press('Control+z');await p.waitForFunction(([i,h])=>(CAD.findAny(i).h||0)===h,[w.id,h0]);
await p.mouse.click(w.x,w.y);await da('Wand');
// Untermenü Typ wechseln
await p.click('#bfl [data-bf="0"]');await p.waitForSelector('#kxMenu');await p.click('#kxMenu .it:has-text("Innen")');
const ty=await ev(()=>[...document.querySelectorAll('#kxMenu .it')].map(x=>x.textContent).find(t=>/ – /.test(t)&&!/✓/.test(t)));await p.click(`#kxMenu .it:has-text(${JSON.stringify(ty)})`);
await p.waitForFunction(([i,t])=>CAD.M.walls.find(w=>w.id===i).type!==t,[w.id,w.type]);ok(true,'Typ aus der Leiste gewechselt: '+ty);
await p.keyboard.press('Control+z');await p.waitForFunction(([i,t])=>CAD.M.walls.find(w=>w.id===i).type===t,[w.id,w.type]);
// Verschieben mit getipptem Abstand: Enter darf den Knopf nicht nochmals auslösen
await p.mouse.click(w.x,w.y);await da('Wand');await p.click('#bfl [data-bfa="mv"]');await p.mouse.move(w.x+20,w.y+90,{steps:4});await p.keyboard.type('0.30');await p.keyboard.press('Enter');
await p.waitForFunction(([i,a])=>{const w=CAD.M.walls.find(w=>w.id===i);return Math.hypot(w.a[0]-a[0],w.a[1]-a[1])>.05},[w.id,w.a]);
const nach=await ev(i=>({a:CAD.M.walls.find(w=>w.id===i).a,mode:!!CAD.kontext.MODE,f:document.activeElement.tagName}),w.id);ok(!nach.mode&&nach.f!=='BUTTON','Verschieben 0.30 fertig, kein zweites Mal gestartet '+JSON.stringify([w.a,nach.a]));
await p.keyboard.press('Control+z');await p.waitForFunction(([i,a])=>{const w=CAD.M.walls.find(w=>w.id===i);return Math.hypot(w.a[0]-a[0],w.a[1]-a[1])<.001},[w.id,w.a]);
// Fenster: Drehen/Spiegeln grau
await ev(()=>CAD.select('F1'));await da('Fenster');const s2=await st();ok(s2.aus==='r9,ro,dp,mm,mw,ma,kop,of,tr,ab,sl,al'&&s2.bef[0].startsWith('Öffnungsart')&&s2.top===s0.top,'Fenster: Drehen und Spiegeln grau, eigene Befehle');
// anderes Register: Zeile bleibt
await p.click('#rb [data-rbtab]:has-text("Gelände")');ok((await st()).top===s0.top&&(await st()).bef.length>2,'bleibt in jedem Register gleich');
// schmal: Rest unter Mehr, nichts abgeschnitten
await p.setViewportSize({width:1100,height:800});await p.waitForFunction(()=>innerWidth===1100&&document.querySelector('#bfl [data-bfm]').offsetWidth>0);await ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const sm=await ev(()=>({r:document.querySelector('#bfl [data-bfm]').getBoundingClientRect().right,n:CAD.befehle.rest.length}));ok(sm.r<=1100&&sm.n>3,'schmales Fenster: «Mehr» sichtbar, '+sm.n+' Befehle darin');
await p.click('#bfl [data-bfm]');await p.waitForSelector('#kxMenu');await p.keyboard.press('Escape');
await p.click('#bfl [data-bfa="del"]');await p.waitForFunction(()=>!CAD.findAny('F1')||document.querySelector('#kxDel'));ok(true,'Löschen wie Entf');
// mod:leistenfarbe
await p.click('#rb [data-rbtab]:has-text("Zeichnen")');ok(await ev(()=>['wall','fenster','tuer'].every(t=>/fill="#/.test(document.querySelector(`#rb .rbb[data-t="${t}"] svg`).innerHTML))&&/fill="#/.test(document.querySelector('#rb .rbb[data-pb="r:"] svg').innerHTML)),'Symbole mit Materialfarben');
// ein Register für Zeichnen, Ändern, Beschriften; was keinen Platz hat unter «Mehr», dort anklickbar
const T=await ev(()=>[...document.querySelectorAll('#rb [data-rbtab]')].map(b=>b.textContent));ok(!T.includes('Ändern')&&!T.includes('Beschriften'),'ein Register: '+T.join());
await p.click('#lsMehr');await p.click('#lsMehrL [data-t="kote"]');ok(await ev(()=>CAD.tool==='kote'&&!document.querySelector('#lsMehrL.auf')),'Kote unter «Mehr»');await p.keyboard.press('Escape');await p.keyboard.press('Escape');
await p.setViewportSize({width:1500,height:900});await p.waitForFunction(()=>document.querySelector('#rb .rbp.on>.rbg [data-t="kote"]'));ok(true,'breit: Kote wieder direkt in der Leiste');
// Knöpfe von Schnitt und 3D stehen oben, nichts mehr über der Zeichnung
await p.click('#pbtree [data-pb="s:A"]');await p.waitForSelector('#bfv [data-e="flip"]',{state:'visible'});ok(await ev(()=>!document.querySelector('#view #etb,#view #detbar,#view #d3bar')),'Schnitt: Knöpfe in der Leiste oben');
const a0=await ev(()=>JSON.stringify(CAD.secGet()));await p.click('#bfv [data-e="flip"]');await p.waitForFunction(a=>JSON.stringify(CAD.secGet())!==a,a0);ok((await st()).top===s0.top,'Blickrichtung gedreht, Plan springt nicht');
const l0=await ev(()=>CAD.M.aufLab!==false);await p.click('#bfv [data-db="auf"]');ok(await ev(()=>CAD.M.aufLab!==false)!==l0,'Aufbauten beschriften');
await p.click('#pbtree [data-pb="3:"]');await p.waitForSelector('#bfv #cut',{state:'visible'});ok(!await p.isVisible('#bfv [data-e="flip"]')&&(await st()).top===s0.top,'3D: eigene Knöpfe, die vom Schnitt weg');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
