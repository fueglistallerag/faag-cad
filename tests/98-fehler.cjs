// mod:fehler – Rückmeldungen Christian 17.12.2026: Mass und Text getrennt, Text schreiben im Artifact (ohne prompt()),
// Masslinie fängt auf bestehender Masslinie und wird eine Kette, Änderungswolke wählen/ändern/löschen.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();
const ev=(f,a)=>p.evaluate(f,a);
// wie im Artifact: Browser-Dialoge gesperrt (Aufruf = Fehler)
await ev(()=>{for(const k of ['prompt','confirm','alert'])window[k]=()=>{throw new Error(k+'() im Artifact gesperrt')}});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
// Bildschirmpunkt (Seite) eines Modellpunkts
const scr=async q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const E=await ev(()=>CAD.extents('EG'));
// Ausschnitt: Bereich südlich des Hauses gross (genau klicken)
await ev(E=>{CAD.pv.cx=(E[0]+E[2])/2;CAD.pv.cy=E[1]-3;CAD.pv.s=90;CAD.renderPlan()},E);await p.waitForTimeout(200);

/* ---------- 1. zwei Knöpfe Mass und Text ---------- */
await p.click('.tool[data-t="mass"]');await p.waitForTimeout(200);
const sicht=t=>ev(t=>{const b=[...document.querySelectorAll('.tool[data-t="'+t+'"]')].find(b=>b.offsetParent);return b?b.textContent.trim():''},t);
let r=await ev(()=>({seg:!!document.querySelector('#topt [data-mm]'),tool:CAD.tool}));r.m=await sicht('mass');
await p.locator('#rb [data-rbtab]',{hasText:'Beschriften'}).first().click();await p.waitForTimeout(150);r.t=await sicht('text');// «Vermassen» steht seit 22.12.2026 unter Zeichnen neben «Messen»
ok(/^Vermassen/.test(r.m)&&!/Text/.test(r.m)&&/^Text/.test(r.t),'Zwei Knöpfe: «Vermassen» (Zeichnen) und «Text» (Beschriften) '+JSON.stringify(r));
ok(!r.seg&&r.tool==='mass','Mass ohne Umschalter Mass/Text');
await p.screenshot({path:'/tmp/fehler-1-knoepfe.png',clip:{x:0,y:0,width:900,height:140}});

/* ---------- 2. Text schreiben, wählen, ziehen, ändern, löschen ---------- */
await p.click('.tool[data-t="text"]');await p.waitForTimeout(200);
ok(await ev(()=>CAD.tool==='text'),'Werkzeug Text aktiv');
const T0=[E[0]+1,E[1]-1.5];let s=await scr(T0);
await p.mouse.click(s[0],s[1]);await p.waitForTimeout(250);
r=await ev(()=>{const i=document.getElementById('txtin');return{vis:getComputedStyle(i).display!=='none',fok:document.activeElement===i}});
ok(r.vis&&r.fok,'Klick in den Plan: Textfeld direkt im Plan, mit Fokus '+JSON.stringify(r));
await p.keyboard.type('Neuer Sitzplatz');await p.screenshot({path:'/tmp/fehler-2-texteingabe.png'});
await p.keyboard.press('Enter');await p.waitForTimeout(300);
r=await ev(()=>CAD.M.texts.filter(t=>t.txt==='Neuer Sitzplatz').map(t=>({id:t.id,p:t.p})));
ok(r.length===1,'Enter übernimmt den Text '+JSON.stringify(r));const tid=r[0]&&r[0].id;
// Esc bricht ab
const T1=[E[0]+5,E[1]-1.5];s=await scr(T1);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(250);await p.keyboard.type('weg damit');await p.keyboard.press('Escape');await p.waitForTimeout(200);
ok(await ev(()=>!CAD.M.texts.some(t=>t.txt==='weg damit')&&getComputedStyle(document.getElementById('txtin')).display==='none'),'Esc bricht ab');
// wählen und ziehen
await p.waehlen();await p.waitForTimeout(200);
let bb=await p.locator(`#svg text[data-id="${tid}"]`).boundingBox();
await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(250);
ok(await ev(id=>CAD.sel===id,tid),'Text anklicken wählt ihn');await p.waitForTimeout(500);// sonst zählt das Drücken als Doppelklick
const p0=await ev(id=>CAD.M.texts.find(t=>t.id===id).p.slice(),tid);
await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+60,bb.y+bb.height/2+30,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
const p1=await ev(id=>CAD.M.texts.find(t=>t.id===id).p.slice(),tid);
ok(p1[0]-p0[0]>0.4&&p0[1]-p1[1]>0.2,'Text ziehen verschiebt ihn '+JSON.stringify([p0,p1]));
// Doppelklick ändert
bb=await p.locator(`#svg text[data-id="${tid}"]`).boundingBox();
await p.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(300);
ok(await ev(()=>{const i=document.getElementById('inlEd');return i&&getComputedStyle(i).display!=='none'}),'Doppelklick öffnet das Feld');
await p.keyboard.press('Control+A');await p.keyboard.type('Sitzplatz neu');await p.keyboard.press('Enter');await p.waitForTimeout(300);
ok(await ev(id=>(CAD.M.texts.find(t=>t.id===id)||{}).txt==='Sitzplatz neu',tid),'Text geändert');
await p.screenshot({path:'/tmp/fehler-2-text.png'});
// Entf löscht
bb=await p.locator(`#svg text[data-id="${tid}"]`).boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(250);
await p.keyboard.press('Delete');await p.waitForTimeout(300);
if(await p.isVisible('#kxDel [data-d="weg"]').catch(()=>false)){await p.click('#kxDel [data-d="weg"]');await p.waitForTimeout(200)}
ok(await ev(id=>!CAD.M.texts.some(t=>t.id===id),tid),'Entf löscht den Text');

/* ---------- 3. Masslinie fängt auf bestehender Masslinie, Kette ---------- */
const Y=E[1]-2,X=Math.round(E[0])+1;
await ev(()=>{CAD.M.texts=CAD.M.texts.filter(t=>t.lv!==CAD.M.cur||!/Sitzplatz/.test(t.txt))});
const n0=await ev(()=>CAD.M.dims.length);
async function mass(xa,xb,yl,dy){await p.werkzeug('mass','.tool[data-t="mass"]');/* mod:menue7 */await p.waitForTimeout(150);
 let a=await scr([xa,Y]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(120);a=await scr([xb,Y]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(120);
 await p.keyboard.press('Enter');await p.waitForTimeout(150);a=await scr([(xa+xb)/2,yl]);await p.mouse.move(a[0],a[1]+(dy||0),{steps:4});await p.waitForTimeout(150)}
await mass(X,X+2,Y-1);let a=await scr([X+1,Y-1]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(300);
r=await ev(n0=>CAD.M.dims.slice(n0).map(d=>({n:d.pts.length,y:d.base[1]})),n0);ok(r.length===1&&Math.abs(r[0].y-(Y-1))<0.03,'erste Masslinie gesetzt '+JSON.stringify(r));const Y1=r[0]&&r[0].y;
// zweite Kette rechts daneben, Maus 4 px neben der Linie der ersten: Fang
await mass(X+2,X+4,Y-1,4);
r=await ev(()=>({g:!!document.querySelector('#svg [data-dimfang]'),t:(document.querySelector('#svg [data-dimfang] text')||{}).textContent,b:CAD.dimPlace&&CAD.dimPlace.base[1]}));
ok(r.g&&Math.abs(r.b-Y1)<1e-6,'Fanglinie sichtbar, Masslinie rastet auf der Linie der ersten ein '+JSON.stringify(r));
await p.screenshot({path:'/tmp/fehler-3-fang.png'});
a=await scr([X+3,Y-1]);await p.mouse.click(a[0],a[1]+4);await p.waitForTimeout(300);
r=await ev(n0=>CAD.M.dims.slice(n0).map(d=>({n:d.pts.length,y:d.base[1],ts:CAD.chainGeo(d).ts.length})),n0);
ok(r.length===1&&r[0].ts===3,'berührende Masslinien auf derselben Linie: eine Kette mit 2 Massen '+JSON.stringify(r));
// dritte Kette weiter rechts, tiefer gesetzt, dann auf die Linie ziehen
await mass(X+6,X+8,Y-2.5);a=await scr([X+7,Y-2.5]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(300);
await p.waehlen();await p.waitForTimeout(150);
const d3=await ev(n0=>CAD.M.dims.slice(n0).find(d=>Math.abs(d.base[1]-(CAD.M.dims[n0].base[1]))>0.5).id,n0);
a=await scr([X+7,Y-2.5]);const b2=await scr([X+7,Y-1]);
await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move(a[0],(a[1]+b2[1])/2,{steps:4});await p.mouse.move(b2[0],b2[1]+3,{steps:4});await p.waitForTimeout(100);
ok(await ev(()=>!!document.querySelector('#svg [data-dimfang]')),'beim Ziehen: Fanglinie');
await p.screenshot({path:'/tmp/fehler-3-ziehen.png'});
await p.mouse.up();await p.waitForTimeout(300);
r=await ev(([n0,d3])=>{const L=CAD.M.dims.slice(n0);return{n:L.length,ys:L.map(d=>+d.base[1].toFixed(4))}},[n0,d3]);
ok(r.n===2&&r.ys[0]===r.ys[1],'gezogene Masslinie auf derselben Höhe, nicht berührend: bleibt eigene Kette '+JSON.stringify(r));
// jetzt die Lücke schliessen: Kette X+4..X+6 auf der Linie -> alles eine Kette
await mass(X+4,X+6,Y-1,-3);a=await scr([X+5,Y-1]);await p.mouse.click(a[0],a[1]-3);await p.waitForTimeout(300);
r=await ev(n0=>CAD.M.dims.slice(n0).map(d=>CAD.chainGeo(d).ts.length),n0);
ok(r.length===1&&r[0]>=5,'Lücke geschlossen: alles eine Kette, keine Doppelketten '+JSON.stringify(r));
await p.keyboard.press('Escape');await p.screenshot({path:'/tmp/fehler-3-kette.png'});

/* ---------- 4. Änderungswolke wählen, Grösse, ändern, löschen ---------- */
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
await ev(E=>{CAD.pv.cx=(E[0]+E[2])/2;CAD.pv.cy=(E[1]+E[3])/2;CAD.pv.s=60;CAD.renderPlan()},E);await p.waitForTimeout(200);
await p.click('.tool[data-t="wolke"]');await p.waitForTimeout(200);
let B=await p.locator('#plan svg').boundingBox();
const z=async(x0,y0,x1,y1)=>{await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move((x0+x1)/2,(y0+y1)/2,{steps:4});await p.mouse.move(x1,y1,{steps:4});await p.mouse.up();await p.waitForTimeout(300)};
await z(B.x+B.width*.4,B.y+B.height*.35,B.x+B.width*.55,B.y+B.height*.55);
await p.waitForSelector('#paForm',{state:'visible'});await p.fill('#paT','Fenster Zimmer 3 breiter');await p.click('#paOk');await p.waitForTimeout(400);
r=await ev(()=>({w:CAD.M.wolken.length,idx:CAD.M.sheets[0].idx,aend:(CAD.M.aend||[]).filter(a=>a.w).length}));ok(r.w===1&&r.idx==='a'&&r.aend===1,'Wolke gesetzt, Index a, Eintrag in der Änderungsliste '+JSON.stringify(r));
await p.waehlen();await p.waitForTimeout(200);
const rect=async()=>ev(()=>{const w=CAD.M.wolken[0],r=CAD.svg.getBoundingClientRect(),a=CAD.W2S(w.a),b=CAD.W2S(w.b);return[r.left+Math.min(a[0],b[0]),r.top+Math.min(a[1],b[1]),r.left+Math.max(a[0],b[0]),r.top+Math.max(a[1],b[1])]});
let R=await rect();
// Klick auf den Wolkenrand
await p.mouse.click(R[0],(R[1]+R[3])/2);await p.waitForTimeout(250);
ok(await ev(()=>CAD.planausgabe.WS===CAD.M.wolken[0].id&&!!document.querySelector('#svg [data-wsel]')),'Klick auf den Wolkenrand wählt die Wolke (Griffe sichtbar)');
await p.screenshot({path:'/tmp/fehler-4-gewaehlt.png'});
// leer klicken = abwählen, dann aufs Index-Dreieck
await ev(()=>{CAD.planausgabe.WS=null;CAD.renderPlan()});
const tri=await p.locator('#svg .pa-wolke path').nth(1).boundingBox();await p.mouse.click(tri.x+tri.width/2,tri.y+tri.height*.7);await p.waitForTimeout(250);
ok(await ev(()=>CAD.planausgabe.WS===CAD.M.wolken[0].id),'Klick aufs Index-Dreieck wählt die Wolke');
// Griff unten rechts ziehen = grösser
const w0=await ev(()=>JSON.parse(JSON.stringify(CAD.M.wolken[0])));
await p.mouse.move(R[2],R[3]);await p.mouse.down();await p.mouse.move(R[2]+40,R[3]+30,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
let R2=await rect();ok(R2[2]-R[2]>30&&R2[3]-R[3]>20&&Math.abs(R2[0]-R[0])<1.5&&Math.abs(R2[1]-R[1])<1.5,'Eckgriff ändert die Grösse '+JSON.stringify([R.map(Math.round),R2.map(Math.round)]));
// Rand ziehen = verschieben
await p.mouse.move(R2[0],(R2[1]+R2[3])/2);await p.mouse.down();await p.mouse.move(R2[0]-50,(R2[1]+R2[3])/2+20,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
let R3=await rect();ok(Math.abs((R2[0]-R3[0])-50)<2&&Math.abs((R3[2]-R3[0])-(R2[2]-R2[0]))<1.5,'Wolke ziehen verschiebt sie');
// Doppelklick: Datum/Text/Grund
await p.mouse.dblclick(R3[0],(R3[1]+R3[3])/2);await p.waitForTimeout(300);
r=await ev(()=>({vis:getComputedStyle(document.getElementById('paForm')).display!=='none',ttl:document.querySelector('#paForm .ttl').textContent,t:document.getElementById('paT').value}));
ok(r.vis&&/bearbeiten/.test(r.ttl)&&r.t==='Fenster Zimmer 3 breiter','Doppelklick öffnet Datum/Text/Grund '+JSON.stringify(r));
await p.screenshot({path:'/tmp/fehler-4-bearbeiten.png'});
await p.fill('#paT','Fenster Zimmer 3 auf 140 cm');await p.selectOption('#paG','Korrektur');await p.click('#paOk');await p.waitForTimeout(300);
r=await ev(()=>({t:CAD.M.wolken[0].t,g:CAD.M.wolken[0].g,a:(CAD.M.aend||[]).find(a=>a.w===CAD.M.wolken[0].id).t}));
ok(r.t==='Fenster Zimmer 3 auf 140 cm'&&r.g==='Korrektur'&&/140 cm \(Korrektur\)/.test(r.a),'geändert, Änderungsliste nachgeführt '+JSON.stringify(r));
// Klick ins Innere wählt (dort liegt nur ein Raum), Entf löscht
await ev(()=>{CAD.planausgabe.WS=null;CAD.renderPlan()});R=await rect();
await p.mouse.click((R[0]+R[2])/2,(R[1]+R[3])/2);await p.waitForTimeout(250);
r=await ev(()=>({ws:CAD.planausgabe.WS,hit:(()=>{return null})()}));
ok(r.ws,'Klick ins Innere wählt die Wolke');
await p.keyboard.press('Delete');await p.waitForTimeout(300);
r=await ev(()=>({w:CAD.M.wolken.length,aend:(CAD.M.aend||[]).filter(a=>a.w).length,idx:CAD.M.sheets[0].idx||null}));
ok(r.w===0&&r.aend===0&&r.idx!=='a','Entf löscht die Wolke, Eintrag aus der Änderungsliste weg, Index zurück '+JSON.stringify(r));
await p.keyboard.press('Control+z');await p.waitForTimeout(300);
ok(await ev(()=>CAD.M.wolken.length===1),'Rückgängig holt die Wolke zurück');

/* ---------- Rückfragen ohne Browser-Dialog ---------- */
const q=ev(()=>CAD.frage({titel:'Name',wert:'A'}).then(v=>window.__fq=v));await p.waitForTimeout(100);
await p.waitForSelector('#cfFrage input');await p.fill('#cfFrage input','Testname');await p.click('#cfFrage [data-f="ok"]');await q;
ok(await ev(()=>window.__fq==='Testname'),'eigene Rückfrage statt prompt()');
console.log('errs',errs);await zu()})();
