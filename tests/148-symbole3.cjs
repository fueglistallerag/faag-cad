// mod:symbole3 – Symbolliste links (auch Tauschen), Prüfung abhaken bleibt weg, Möbel fein/gestrichelt, Möbel an der Wand,
// Minileiste für Symbole, Nachbargeschoss als Unterlage mit Fang und «Wände übernehmen» (Christian 21.12.2026)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m);console.log('FEHLER',m)}else console.log('  ok',m)};
const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const klick=async(q,o={})=>{const [x,y]=await S(q);await p.mouse.move(x-4,y-4);await p.mouse.move(x,y);await p.mouse.click(x,y,o);await p.waitForTimeout(120)};
const menu=async re=>{const b=await p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('#kxMenu button,#kxMenu [data-kx],#kxMenu .it')].find(x=>re.test(x.textContent));if(!b)return null;const r=b.getBoundingClientRect();return[r.left+10,r.top+r.height/2]},re.source);if(b){await p.mouse.click(b[0],b[1]);await p.waitForTimeout(300)}return !!b};
const near=(a,b,t=.01)=>Math.abs(a-b)<t;

/* ---------- Raum mit schräger Wand wie bett.png ---------- */
await p.evaluate(()=>{const C=window.CAD;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id;
 const P=[[0,0],[5,0],[5,6],[1.2,6]];for(let i=0;i<4;i++){C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit()}
 C.scale=50;C.pv.cx=2.6;C.pv.cy=3;C.pv.s=95;C.renderPlan()});
await p.waitForTimeout(200);
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(250);

/* ---------- 1. Liste links ---------- */
const n=await p.evaluate(()=>({links:document.querySelectorAll('#topt .s3i').length,rechts:document.querySelectorAll('#props [data-zsym]').length,gr:document.querySelectorAll('#topt h4.s3g').length,on:document.querySelector('#pb').classList.contains('kzon')}));
ok(n.links>50&&n.gr>=6&&n.on,'Symbol: Liste links mit Bildchen und Gruppen ('+n.links+' Einträge, '+n.gr+' Gruppen)');
ok(n.rechts===0,'Palette rechts nicht doppelt');
ok(await p.evaluate(()=>!document.querySelector('#topt').textContent.includes('Auswahl rechts')),'kein Hinweis «Auswahl rechts» mehr');
await p.click('#topt [data-s3q]');await p.keyboard.type('couch');await p.waitForTimeout(150);
const vis=await p.evaluate(()=>[...document.querySelectorAll('#topt .s3i')].filter(b=>b.style.display!=='none').map(b=>b.dataset.zsym));
ok(vis.slice(0,3).join()==='sofa,sofa2,ecksofa'&&vis.every(k=>/sofa|sessel|couchtisch|lounge/.test(k)),'Suche «couch» findet zuerst die Sofas ('+vis.join(',')+')');
await p.keyboard.press('Escape');await p.waitForTimeout(80);
ok(await p.evaluate(()=>[...document.querySelectorAll('#topt .s3i')].every(b=>b.style.display!=='none')),'Esc leert die Suche');
await p.screenshot({path:'/tmp/symbole3-liste.png'});

/* ---------- 4. Bett an die schräge Wand: dreht sich auf die Wandrichtung ---------- */
await p.click('#topt [data-zsym="bett160"]');await p.waitForTimeout(120);
ok(await p.evaluate(()=>document.querySelector('#topt [data-zsym="bett160"]').classList.contains('on')),'Bett in der Liste markiert');
// westliche Wand (1.2,6)→(0,0): Bett nahe der Wand setzen
await klick([1.75,3]);
const bett=await p.evaluate(()=>{const C=CAD,b=C.M.symb.find(s=>s.s==='bett160'),w=C.M.walls[3],I=C.info(w);return{rot:b.rot,p:b.p,id:b.id,wa:((Math.atan2(I.u[1],I.u[0])*180/Math.PI)+360)%360}});
const par=(r,wa)=>{const d=((r-wa)%90+90)%90;return Math.min(d,90-d)<.05};
ok(bett.rot%90!==0&&par(bett.rot,bett.wa),'Bett an der schrägen Wand ausgerichtet (Drehung '+bett.rot+'°, Wand '+bett.wa.toFixed(2)+'°)');
// Tisch frei im Raum, dann nahe der Ostwand: Flucht (hier 0°/90°), dann an die schräge Wand gezogen
await p.click('#topt [data-zsym="tisch4"]');await klick([3.3,1.6]);
// Stuhl an die schräge Wand: dreht auf deren Flucht
await p.click('#topt [data-zsym="stuhl"]');await klick([1.15,4.6]);
const st=await p.evaluate(()=>CAD.M.symb.find(s=>s.s==='stuhl').rot);
ok(par(st,bett.wa),'Stuhl nahe der schrägen Wand auf deren Flucht ('+st+'°)');

/* ---------- 3. Möbel fein/gestrichelt, Einbauten normal ---------- */
await p.click('#topt [data-zsym="schrank_e"]');await klick([4.5,3.2]);
await p.keyboard.press('Escape');await p.keyboard.press('v');await p.waitForTimeout(150);
const li=await p.evaluate(()=>{const g=k=>document.querySelector(`#svg g[data-sym="${k}"]`);const da=k=>[...g(k).querySelectorAll('path')].some(x=>x.getAttribute('stroke-dasharray'));
 return{bett:!!g('bett160').dataset.lose&&da('bett160'),tisch:!!g('tisch4').dataset.lose&&da('tisch4'),einbau:!!g('schrank_e').dataset.lose&&da('schrank_e')}});
ok(li.bett&&li.tisch,'Bett und Tisch gestrichelt (lose Möbel)');ok(li.einbau,'Einbauschrank gestrichelt wie das Bett (Christian 26.12.2026)');

/* ---------- 1. Gesetztes Symbol anklicken: Liste zum Tauschen ---------- */
const back0=await p.evaluate(id=>{const C=CAD,e=C.findAny(id),[w]=C.SYMB.symSize(e);return C.SYMB.symXf(e)([w/2,0])},bett.id);
await klick([2.5,3.4]);
ok(await p.evaluate(id=>CAD.sel===id,bett.id),'Bett angewählt');
const t=await p.evaluate(()=>({tausch:!!document.querySelector('#topt .s3tausch'),on:(document.querySelector('#topt .s3i.on')||{}).dataset,titel:(document.querySelector('#kzCtx .kzct')||{}).textContent,sicht:document.querySelector('#pb').classList.contains('kzon')}));
ok(t.tausch&&t.on&&t.on.zsym==='bett160'&&t.sicht,'Links dieselbe Liste, aktuelles Symbol markiert (Titel «'+t.titel+'»)');
ok(await p.evaluate(()=>!document.querySelector('#topt .s3td').open),'Symbol tauschen zuerst zugeklappt');await p.click('#topt .s3td>summary');await p.click('#topt [data-zsym="bett90"]');await p.waitForTimeout(200);
const b2=await p.evaluate(id=>{const C=CAD,e=C.findAny(id),[w]=C.SYMB.symSize(e);return{s:e.s,rot:e.rot,back:C.SYMB.symXf(e)([w/2,0])}},bett.id);
ok(b2.s==='bett90'&&near(b2.rot,bett.rot,1e-6)&&near(b2.back[0],back0[0],1e-4)&&near(b2.back[1],back0[1],1e-4),'Getauscht: Bett 90, Drehung und Kopfende bleiben');
await p.screenshot({path:'/tmp/symbole3-tausch.png'});

/* ---------- 4. Minileiste für Symbole: Drehen, Spiegeln, An Wand ausrichten ---------- */
await klick([3.3,1.6]);const tid=await p.evaluate(()=>CAD.sel);
ok(await p.evaluate(()=>CAD.findAny(CAD.sel).s==='tisch4'),'Tisch angewählt');
const r0=await p.evaluate(()=>CAD.findAny(CAD.sel).rot||0);
ok(await p.locator('#fxbar [data-fx="dreh"]').isVisible(),'Minileiste: Drehen sichtbar');
await p.click('#fxbar [data-fx="dreh"]');await p.waitForTimeout(150);
ok(await p.evaluate(([id,r0])=>CAD.findAny(id).rot===(r0+90)%360,[tid,r0]),'Minileiste: Tisch um 90° gedreht');
await p.evaluate(id=>{const e=CAD.findAny(id);e.rot=20;e.p=[4.2,1.6];CAD.commit();CAD.select(id)},tid);await p.waitForTimeout(150);
ok(await p.locator('#fxbar [data-s3al]').isEnabled(),'Minileiste: Ausrichten auch für Symbole');
await p.click('#fxbar [data-s3al]');await p.waitForTimeout(150);
const ta=await p.evaluate(id=>CAD.findAny(id),tid);
ok(ta.rot%90===0,'An Wand ausrichten: Tisch parallel ('+ta.rot+'°)');
// Sofa spiegeln über die Minileiste
await p.evaluate(()=>{const C=CAD,lv=C.M.cur;C.M.symb.push({id:'ZSOFA',lv,s:'ecksofa',p:[3,4.6],rot:0});C.commit();C.select('ZSOFA')});await p.waitForTimeout(150);
await p.click('#fxbar [data-fx="spiegeln"]');await p.waitForTimeout(150);
ok(await p.evaluate(()=>!!CAD.findAny('ZSOFA').mir),'Minileiste: Ecksofa gespiegelt');
await p.evaluate(()=>{CAD.scale=50;CAD.pv.cx=2.6;CAD.pv.cy=3;CAD.pv.s=95;CAD.select(null);CAD.renderPlan()});await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/symbole3-moebel-50.png'});
await p.evaluate(()=>{CAD.scale=100;CAD.pv.s=60;CAD.renderPlan()});await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/symbole3-moebel-100.png'});
await p.evaluate(()=>{CAD.scale=50;CAD.renderPlan()});

/* ---------- 5. Nachbargeschoss als Unterlage ---------- */
await p.evaluate(()=>{const C=CAD,M=C.M;M.levels.unshift({id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});C.commit();C.setLevel('UG');C.pv.cx=2.6;C.pv.cy=2.4;C.pv.s=95;C.renderPlan()});await p.waitForTimeout(250);
ok(await p.evaluate(()=>document.querySelectorAll('#svg g.s3ul polygon').length>=8),'leeres UG zeigt das EG grau als Unterlage');
await p.screenshot({path:'/tmp/symbole3-ug.png'});
// Wand zeichnen: Fang an der Ecke der Wand darüber
// Aussenecke Südwest der Wände darüber = Schnittpunkt der äusseren Wandkanten
const ecke=await p.evaluate(()=>{const C=CAD,ws=C.M.walls.filter(w=>w.lv!=='UG'),A=C.info(ws[0]),B=C.info(ws[3]);let best=null;
 for(const da of [A.d[0],A.d[A.ly.length]])for(const db of [B.d[0],B.d[B.ly.length]]){const p1=C.pt(A,0,da),p2=C.pt(B,0,db),u=A.u,v=B.u,den=u[0]*v[1]-u[1]*v[0];if(Math.abs(den)<1e-9)continue;
  const t=((p2[0]-p1[0])*v[1]-(p2[1]-p1[1])*v[0])/den,q=[p1[0]+u[0]*t,p1[1]+u[1]*t];if(!best||q[0]+q[1]<best[0]+best[1])best=q}return best});
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.waitForTimeout(150);await p.evaluate(()=>{CAD.bedienung2.REF='achse'});
{const [x,y]=await S(ecke);await p.mouse.move(x+30,y+30);await p.mouse.move(x+4,y+3,{steps:4});await p.waitForTimeout(80);await p.mouse.click(x+4,y+3);await p.waitForTimeout(120);
 const [x2,y2]=await S([ecke[0]+2,ecke[1]+1.5]);await p.mouse.move(x2,y2,{steps:4});await p.mouse.click(x2,y2);await p.waitForTimeout(120)}
await p.keyboard.press('Escape');await p.waitForTimeout(100);await p.keyboard.press('Escape');
const wug=await p.evaluate(()=>CAD.M.walls.filter(w=>w.lv==='UG').map(w=>[w.a,w.b]));
// Startpunkt liegt exakt auf den Kanten der beiden Wände darüber (Ecke = Schnittpunkt der Wandkanten)
ok(wug.length>=1&&wug.some(([a,b])=>Math.hypot(a[0]-ecke[0],a[1]-ecke[1])<1e-4),'Wand im UG rastet exakt an der Aussenecke der Wände darüber ein '+JSON.stringify(wug[0]&&wug[0][0])+' = '+JSON.stringify(ecke));
await p.evaluate(()=>{const C=CAD;C.M.walls=C.M.walls.filter(w=>w.lv!=='UG');C.commit()});await p.keyboard.press('v');await p.waitForTimeout(150);
// Rechtsklick auf die graue Wand → Aussenwände übernehmen
await klick([5,3],{button:'right'});
ok(await menu(/Aussenwände übernehmen/),'Rechtsklick auf die Unterlage › «Aussenwände übernehmen»');
const cp=await p.evaluate(()=>{const C=CAD,a=C.M.walls.filter(w=>w.lv==='UG'),b=C.M.walls.filter(w=>w.lv!=='UG');return{n:a.length,exakt:a.every(w=>b.some(x=>x.a[0]===w.a[0]&&x.a[1]===w.a[1]&&x.b[0]===w.b[0]&&x.b[1]===w.b[1]&&x.type===w.type))}});
ok(cp.n===4&&cp.exakt,'4 Aussenwände exakt ins UG kopiert');
ok(await p.evaluate(()=>document.querySelectorAll('#svg g.s3ul').length===1),'UG (zuunterst) zeigt das EG weiter als Basis');
await p.evaluate(()=>{CAD.setLevel('EG');CAD.renderPlan()});await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.querySelectorAll('#svg g.s3ul').length===0),'EG: Unterlage vom Geschoss darunter wie bisher (Kern), keine zweite von oben');
await p.evaluate(()=>{CAD.setLevel('EG');CAD.renderPlan()});

/* ---------- 2. Prüfung: abhaken bleibt weg, bis sich das Element ändert (Beispielhaus) ---------- */
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan')});await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(800);
await p.evaluate(()=>{const C=CAD;C.setLevel('EG');C.renderPlan()});await p.waitForTimeout(600);
const f0=await p.evaluate(()=>{const L=CAD.CHK.filter(c=>c[0]==='f'&&c[2]&&!String(c[2]).startsWith('lv:'));const m=L.find(c=>/Antritt/.test(c[1])&&document.querySelector(`#svg [data-hgm="${c[2]}"]`))||L.find(c=>document.querySelector(`#svg [data-hgm="${c[2]}"]`));return m?{t:m[1],id:m[2]}:null});
ok(!!f0,'Fehler mit Marke im Plan: '+(f0&&f0.t));
if(f0){
 const zoomTo=async()=>p.evaluate(id=>{const m=document.querySelector(`#svg [data-hgm="${id}"]`);return !!m},f0.id);
 const mk=await p.locator(`#svg [data-hgm="${f0.id}"] circle`).boundingBox();
 await p.mouse.click(mk.x+mk.width/2,mk.y+mk.height/2);await p.waitForTimeout(250);
 ok(await p.locator('#hgpop [data-s3ab]').count()>=1,'Marke: Knopf «Abhaken» im Fenster');
 await p.screenshot({path:'/tmp/symbole3-pruef-pop.png'});
 const i=await p.evaluate(t=>{const d=document.querySelector('#hgpop');return [...d.querySelectorAll('.hgpi')].findIndex(x=>x.textContent.includes(t))},f0.t);
 await p.locator('#hgpop [data-s3ab]').nth(Math.max(0,i)).click();await p.waitForTimeout(700);
 const r=await p.evaluate(f=>({inL:CAD.CHK.some(c=>c[1]===f.t&&c[2]===f.id),liste:[...document.querySelectorAll('#checks .chk .ct')].some(x=>x.textContent===f.t)}),f0);
 ok(!r.inL&&!r.liste,'Abgehakt: Meldung weg (Liste und Prüfung)');
 // weitere Fehler am selben Bauteil (Treppe: Austritt) ebenfalls abhaken → Marke weg
 for(let k=0;k<4;k++){const m=await p.locator(`#svg [data-hgm="${f0.id}"] circle`);if(!await m.count())break;const bb=await m.boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(250);
  const t2=await p.evaluate(t=>[...document.querySelectorAll('#hgpop .hgpi .hgpb')].map(x=>x.textContent),f0.t);ok(!t2.includes(f0.t),'Fenster der Marke ohne die abgehakte Meldung');
  if(!await p.locator('#hgpop [data-s3ab]').count())break;await p.locator('#hgpop [data-s3ab]').first().click();await p.waitForTimeout(700)}
 ok(!await p.evaluate(id=>!!document.querySelector(`#svg [data-hgm="${id}"]`),f0.id),'alle Fehler am Bauteil abgehakt: keine rote Marke mehr');
 // Neu rechnen ohne Änderung: bleibt weg
 await p.evaluate(()=>{CAD.renderPlan();CAD.commit()});await p.waitForTimeout(700);
 ok(await p.evaluate(f=>!CAD.CHK.some(c=>c[1]===f.t&&c[2]===f.id),f0),'nach erneuter Prüfung immer noch weg');
 ok(await p.evaluate(()=>/abgehakt/.test((document.querySelector('#checks .s3q')||{}).textContent||'')),'Liste: «n abgehakt · zeigen»');
 // Element ändern: Meldung kommt wieder
 await p.evaluate(id=>{const e=CAD.findAny(id);e.s3test=1;CAD.commit()},f0.id);await p.waitForTimeout(700);
 ok(await p.evaluate(f=>CAD.CHK.some(c=>c[2]===f.id&&c[0]==='f'),f0),'Element geändert: Meldung kommt wieder');
 // ✓ in der Liste rechts: verschwindet ebenfalls
 const n0=await p.evaluate(()=>CAD.CHK.length);
 await p.evaluate(()=>{const b=document.querySelector('#sidetog');if(document.body.classList.contains('rbzu')&&b)b.click()});await p.waitForTimeout(200);
 const btn=p.locator('#checks .chk [data-pqa="ok"]').first();
 if(await btn.count()){await btn.scrollIntoViewIfNeeded();await btn.click();await p.waitForTimeout(700);
  ok(await p.evaluate(n0=>CAD.CHK.length===n0-1,n0),'✓ in der Liste: Meldung verschwindet');}
 else ok(false,'kein ✓ in der Liste');
}
await p.screenshot({path:'/tmp/symbole3-ergebnis.png'});
console.log('errs',errs);await zu()})();
