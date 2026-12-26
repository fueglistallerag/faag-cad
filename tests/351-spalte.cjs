// mod:spalte – links das gewählte Bauteil, rechts die Prüfung, beide Spalten ziehbar; Kennzahlen, Verlauf, Zone an einem Ort (Christian 26.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:900}});const ok=(b,t)=>{console.log((b?'ok ':'FEHLER ')+t);if(!b)errs.push(t)};
const ev=(f,a)=>p.evaluate(f,a),bild=async n=>{if(process.env.BILD)await p.screenshot({path:`${process.env.BILD}/s-${n}.png`})};
const wahl=async id=>{await ev(id=>CAD.select(id),id);await p.waitForTimeout(250)};
const st=()=>ev(()=>{const v=e=>!!e&&e.offsetWidth>0,P=document.querySelector('#props');return{links:v(P)&&!!P.closest('#kzCtx'),rechts:v(P)&&!!P.closest('#side'),pr:v(document.querySelector('#checks')),t:P.textContent}});
const ids=await ev(()=>{const M=CAD.M,l=M.cur;return{wand:M.walls.find(w=>w.lv===l&&/^AW/.test(w.type)).id,fenster:M.open.find(o=>o.kind==='fenster').id,tuer:M.open.find(o=>o.kind==='tuer').id,raum:M.rooms.find(r=>r.lv===l).id,treppe:M.stairs[0].id}});
const s0=await st();ok(!s0.links&&!s0.rechts&&s0.pr,'nichts gewählt: rechts nur die Prüfung');
for(const [n,id] of Object.entries(ids)){await wahl(id);const s=await st();ok(s.links&&!s.rechts&&s.pr,n+': Eigenschaften links, rechts die Prüfung');await bild(n)}
// Jede Tür, auch die Innentür mit Zarge, zeigt Durchgang, Anschlag und Abstand
ok(await ev(()=>CAD.M.open.filter(o=>o.kind==='tuer'&&CAD.findAny(o.wall).lv===CAD.M.cur).every(o=>{CAD.select(o.id);return['w','h','hinge','swing','pos'].every(k=>document.querySelector(`#kzCtx #props [data-k="${k}"]`))})),'alle Türen mit Durchgang, Anschlag, Aufgehen und Abstand');
// Übrige Bauteile (Christian 26.12.2026 «Eigenschaften von der Treppe auch auf die linke Seite, allgemein alles»)
const ub=await ev(()=>{const C=CAD,M=C.M,l=M.cur,add=(k,e)=>{(M[k]=M[k]||[]).push(e);return e.id};const r=[['Stütze',add('stuetzen',{id:C.nid('BS'),lv:l,p:[3,2],form:'eckig',b:.25,t:.25,rot:0,mat:'beton'})],['Unterzug',add('unterzuege',{id:C.nid('BU'),lv:l,a:[1,2],b:[5,2],bw:.25,h:.4,mat:'beton'})],['Geländer',add('gelaender',{id:C.nid('GL'),lv:l,a:[12,1],b:[15,1],art:'staketen'})],['Referenzlinie',add('refl',{id:C.nid('RL'),lv:l,a:[-2,4],b:[12,4],name:'A'})],['Symbol',add('symb',{id:C.nid('ZS'),lv:l,s:'wc',p:[3,3],rot:0})],['Kamin',M.kamine[0].id],['Dach','DACH'],['Decke','SDK:'+l]];C.commit();return r});
for(const [n,id] of ub){await wahl(id);const s=await st(),d=await ev(()=>{const L=[...document.querySelectorAll('#kzCtx .d4f [data-d4f="sattel"],#kzCtx #props [data-k="rtyp"]')].filter(e=>e.offsetWidth).length,rot=[...document.querySelectorAll('#kzCtx #props button')].filter(b=>b.offsetWidth&&b.textContent.trim()==='Löschen').length;return L<2&&!rot});ok(s.links&&!s.rechts&&d,n+': alles links, nichts doppelt')}
await wahl(ids.treppe);ok(await ev(()=>[...document.querySelectorAll('#kzCtx #props .row label')].slice(0,3).map(l=>l.textContent).join()==='Form,Breite cm,Auftritt cm'&&document.querySelectorAll('#kzCtx [data-k="sw"],#kzCtx [data-kzf="sw"]').length===1),'Treppe: Form, Breite, Auftritt zuoberst, Breite nur einmal');
await wahl(null);await p.keyboard.press('Control+z');await p.waitForTimeout(200);
// Wand: jedes nur einmal
await wahl(ids.wand);const w=await ev(()=>{const K=document.querySelector('#kzCtx'),S=document.querySelector('#side'),t=[...S.querySelectorAll('button,select,label')].filter(e=>e.offsetWidth).map(e=>e.textContent).join('|');return{typ:!!K.querySelector('#props [data-k="type"]'),vh:[...K.querySelectorAll('button')].filter(b=>/Vorhangfassade/.test(b.textContent)&&b.offsetWidth).length,r:/tauschen|Vorhangfassade|Brüstung 1|Bis Decke|Grundlagen|^Bericht|Verlauf|Kennzahlen/.test(t),feu:/Feuerwiderstand/.test(K.textContent),br:/Bis Decke/.test(K.textContent),kz:!!document.querySelector('#kz')}});
ok(!w.typ&&w.vh===1&&!w.r&&w.feu&&w.br&&!w.kz,'Wand: rechts nichts doppelt, links Höhe, Feuerwiderstand und Vorhangfassade '+JSON.stringify(w));
// Innen/Aussen tauschen an der Wand
const sw=()=>ev(i=>JSON.stringify([CAD.findAny(i).a,CAD.findAny(i).b,CAD.findAny(i).flip]),ids.wand),a0=await sw();await p.click('#bfl [data-bf]:has-text("Innen/Aussen tauschen")');await p.waitForFunction(([i,a])=>JSON.stringify([CAD.findAny(i).a,CAD.findAny(i).b,CAD.findAny(i).flip])!==a,[ids.wand,a0]);ok(true,'Innen/Aussen tauschen aus der Leiste');
await p.keyboard.press('Control+z');await p.waitForFunction(([i,a])=>JSON.stringify([CAD.findAny(i).a,CAD.findAny(i).b,CAD.findAny(i).flip])===a,[ids.wand,a0]);
// Vorhangfassade als Zusatz
await wahl(ids.wand);const nv=await ev(()=>CAD.M.vorh.length);await p.click('#kzCtx [data-vhz]');await p.click('button:has-text("Davor hängen")');await p.waitForFunction(n=>CAD.M.vorh.length>n,nv);ok(true,'Vorhangfassade als Zusatz gesetzt');await bild('vorhang');await p.keyboard.press('Control+z');await p.waitForTimeout(300);
// Breite ziehen: rechts und links, Plan bleibt stehen, bleibt nach F5
await wahl(null);const B=()=>ev(()=>({l:Math.round(document.querySelector('#pb').getBoundingClientRect().width),r:Math.round(document.querySelector('#side').getBoundingClientRect().width),q:CAD.svg.getBoundingClientRect().left+CAD.W2S([2,2])[0]}));
const b0=await B();const zieh=async(n,dx)=>{const g=await p.locator(`.spz[data-spz=${n}]`).boundingBox();await p.mouse.move(g.x+4,g.y+300);await p.mouse.down();await p.mouse.move(g.x+4+dx/2,g.y+300,{steps:4});await p.mouse.move(g.x+4+dx,g.y+300,{steps:4});await p.mouse.up();await p.waitForTimeout(200)};
await zieh('side',-120);const b1=await B();ok(b0.r===330&&b1.r===450&&Math.abs(b1.q-b0.q)<1.5,'rechte Spalte 330 → '+b1.r+', Plan bleibt stehen ('+(b1.q-b0.q).toFixed(1)+')');
await zieh('pb',60);const b2=await B();ok(b2.l===b0.l+60&&Math.abs(b2.q-b1.q)<1.5,'linke Spalte +60, Plan bleibt stehen ('+(b2.q-b1.q).toFixed(1)+')');await bild('breit');
await zieh('side',400);ok((await B()).r===240,'rechts nie schmaler als 240');await zieh('side',-210);
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.spalte&&CAD.M&&document.querySelector('#checks .chk'),null,{timeout:60000});const b3=await B();ok(b3.r===450&&b3.l===b2.l,'Breite gemerkt nach F5 '+JSON.stringify(b3));
for(const n of ['side','pb'])await p.dblclick(`.spz[data-spz=${n}]`);await p.waitForTimeout(200);const b4=await B();ok(b4.r===330&&b4.l===b0.l,'Doppelklick stellt die Breite zurück');
// Zu und auf
await p.click('#sidex');await p.waitForTimeout(200);ok(!(await st()).pr&&/\d/.test(await p.textContent('#sidetog')),'Prüfung ausgeblendet, Zahl der Fehler bleibt am Rand');await wahl(ids.fenster);const z=await st();ok(z.links&&!z.pr,'zu bleibt zu, auch wenn ein Bauteil gewählt wird');await bild('zu');await p.click('#sidetog');await p.waitForTimeout(200);ok((await st()).pr,'wieder offen');
// Schnitt, Fassade, 3D: gleiche Aufteilung
for(const m of ['Schnitt A','Fassade Süd','3D-Ansicht']){await wahl(null);await p.click('#pbtree >> text='+m);await p.waitForTimeout(1200);await wahl(ids.fenster);const s=await st();ok(s.links&&!s.rechts&&s.pr,m+': Fenster links');await bild(m)}
await wahl(null);await p.click('#pbtree >> text=Erdgeschoss');await p.waitForTimeout(300);
// Grundlagen › Verlauf
await p.click('[data-rbk="x:Grundlagen/Verlauf"]');await p.waitForSelector('#vlDlg #kiHist',{state:'attached'});ok(await p.isVisible('#vlDlg #tmVl'),'Grundlagen › Verlauf: Änderungen und KI-Schritte');await bild('verlauf');await p.keyboard.press('Escape');await p.waitForTimeout(200);ok(!await p.isVisible('#vlDlg'),'Verlauf mit Esc zu');
// Zone und Brandschutz unter Grundlagen
await p.click('button:has-text("Zone und Brandschutz")').catch(async()=>{await p.click('text="Grundlagen"');await p.click('button:has-text("Zone und Brandschutz")')});await p.waitForSelector('#pqs');ok(await p.isVisible('#zbBox #pqs')&&await p.isVisible('#bs2'),'Grundlagen › Zone und Brandschutz');await bild('zone');await p.keyboard.press('Escape');
// Symbole und Küche (Christian 26.12.2026 «Eigenschaften links»): Eigenschaften zuoberst, Tauschliste darunter zugeklappt
const kid=await ev(()=>{const e={id:CAD.nid('ZS'),lv:CAD.M.cur,s:'kueche',p:[4,3],rot:0,w:3.6};CAD.M.symb.push(e);CAD.commit();return e.id});await wahl(kid);
ok(await ev(()=>{const y=s=>{const e=document.querySelector('#kzCtx '+s);return e&&e.offsetWidth?e.getBoundingClientRect().top:NaN};return y('[data-zk="w"]')<y('[data-mbmod="0"]')&&y('[data-mbmod="0"]')<y('[data-mbos]')&&y('[data-mbos]')<y('[data-mbfa^="kfr"]')&&y('[data-mbfa^="kfr"]')<y('[data-mbfa^="kpl"]')&&y('[data-mbfa^="kpl"]')<y('.s3td>summary')&&!document.querySelector('.s3td').open}),'Küche: Breite, Module, Oberschränke, Front, Arbeitsplatte, dann «Symbol tauschen» zu');await bild('kueche');
await p.click('#topt .s3td>summary');await p.click('#topt [data-zsym="tisch4"]');ok(await ev(i=>CAD.findAny(i).s==='tisch4',kid),'Symbol tauschen aufgeklappt: Klick tauscht');
// Werkzeug mit eigenen Einstellungen: auch links (Parkfeld)
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.keyboard.press('y');await p.click('#topt [data-zsym="pp"]');await p.waitForTimeout(200);
ok(await ev(()=>{const e=document.querySelector('#kzCtx [data-ppt]');return!!e&&e.offsetWidth>0&&!document.querySelector('#side #props')}),'Parkfeld: Anordnung links');await bild('parkfeld');await p.keyboard.press('Escape');await p.keyboard.press('v');
// Prüfung zu: Wählen und Abwählen lässt den Plan stehen, auch mit der Maus
await p.click('#sidex');await wahl(null);const pv0=await ev(()=>CAD.pv.cx);
for(const id of [ids.wand,ids.raum]){await wahl(id);await wahl(null);await p.mouse.move(700,400);await p.keyboard.press('Escape')}
ok(await ev(x=>Math.abs(CAD.pv.cx-x)<1e-9,pv0),'Wählen und Abwählen: Plan rutscht nicht');await p.click('#sidetog');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('FEHLER '+e.message);process.exit(1)});
