// mod:befehle – Befehle des gewählten Bauteils fix in der Leiste oben, gleiche Liste wie der Rechtsklick (Christian 26.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});const ok=(b,t)=>{console.log((b?'ok ':'FEHLER ')+t);if(!b)errs.push(t)};
const ev=(f,a)=>p.evaluate(f,a);const da=(t)=>p.waitForFunction(t=>document.querySelector('#bfl .bfn').textContent.startsWith(t),t);
const st=()=>ev(()=>({top:document.querySelector('#view').getBoundingClientRect().top,aus:[...document.querySelectorAll('#bfl [data-bfa]')].filter(b=>b.disabled).map(b=>b.dataset.bfa).join(),bef:[...document.querySelectorAll('#bfl [data-bf]')].filter(b=>b.offsetWidth).map(b=>b.textContent),x:Math.round(document.querySelector('#bfl [data-bfa="del"]').getBoundingClientRect().left)}));
await da('Bauteil anklicken');const s0=await st();ok(s0.aus==='mv,co,r9,ro,mm,del'&&!s0.bef.length,'ohne Auswahl alles grau');
// Echt klicken: Innenwand an einer Stelle ohne Öffnung
const wand=()=>ev(()=>{const C=CAD,r=C.svg.getBoundingClientRect();for(const w of C.M.walls){if(w.lv!==C.M.cur||!/^IW/.test(w.type))continue;const I=C.infC.get(w.id);for(let t=.5;t<I.L-.4;t+=.1){if(C.M.open.some(o=>o.wall===w.id&&Math.abs(o.t-t)<o.w/2+.3))continue;const q=C.W2S(C.pt(I,t,(I.d[0]+I.d[I.d.length-1])/2)),x=q[0]+r.left,y=q[1]+r.top,e=document.elementFromPoint(x,y);if(e&&C.svg.contains(e)&&(e.closest('[data-id]')||{dataset:{}}).dataset.id===w.id)return{id:w.id,x,y,a:w.a.slice(),type:w.type}}}});
const w=await wand();await p.mouse.click(w.x,w.y);await da('Wand');const s1=await st();
ok(await ev(()=>CAD.sel)===w.id&&s1.aus===''&&s1.bef[0].startsWith('Typ wechseln'),'Wand gewählt: allgemeine Befehle frei, dazu '+s1.bef.join(' | '));
ok(s1.top===s0.top&&s1.x===s0.x,'nichts springt: Plan und «Löschen» am gleichen Ort');
// gleiche Einträge wie im Rechtsklick
const gl=await ev(()=>{const C=CAD,m=C.befehle.m,flach=L=>L.flatMap(r=>r&&r.t?(r.t.startsWith('Mehr')?flach(r.sub()):[r.t]):[]);const soll=flach(m.L),ist=[...[...document.querySelectorAll('#bfl [data-bf]')].filter(b=>b.offsetWidth).map(b=>b.title.replace(/ \([^)]*\)$/,'')),...C.befehle.rest.filter(r=>r.t).map(r=>r.t)];const A=['Verschieben','Kopieren','Drehen 90°','Drehen frei …','Spiegeln ↔','Löschen','Abbruch (gelb)'];return soll.filter(t=>!A.includes(t)&&!ist.some(i=>i===t||t.startsWith(i)))});
ok(!gl.length,'jeder Rechtsklick-Befehl ist in der Leiste oder unter «Mehr» '+gl.join());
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
await ev(()=>CAD.select('F1'));await da('Fenster');const s2=await st();ok(s2.aus==='r9,ro,mm'&&s2.bef[0].startsWith('Öffnungsart')&&s2.top===s0.top,'Fenster: Drehen und Spiegeln grau, eigene Befehle');
// anderes Register: Zeile bleibt
await p.click('#rb [data-rbtab]:has-text("Beschriften")');ok((await st()).top===s0.top&&(await st()).bef.length>2,'bleibt in jedem Register gleich');
// schmal: Rest unter Mehr, nichts abgeschnitten
await p.setViewportSize({width:1100,height:800});await p.waitForFunction(()=>innerWidth===1100&&document.querySelector('#bfl [data-bfm]').offsetWidth>0);await ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const sm=await ev(()=>({r:document.querySelector('#bfl [data-bfm]').getBoundingClientRect().right,n:CAD.befehle.rest.length}));ok(sm.r<=1100&&sm.n>3,'schmales Fenster: «Mehr» sichtbar, '+sm.n+' Befehle darin');
await p.click('#bfl [data-bfm]');await p.waitForSelector('#kxMenu');await p.keyboard.press('Escape');
await p.click('#bfl [data-bfa="del"]');await p.waitForFunction(()=>!CAD.findAny('F1')||document.querySelector('#kxDel'));ok(true,'Löschen wie Entf');
// mod:leistenfarbe
await p.click('#rb [data-rbtab]:has-text("Zeichnen")');ok(await ev(()=>['wall','fenster','tuer'].every(t=>/fill="#/.test(document.querySelector(`#rb .rbb[data-t="${t}"] svg`).innerHTML))&&/fill="#/.test(document.querySelector('#rb .rbb[data-pb="r:"] svg').innerHTML)),'Symbole mit Materialfarben');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
