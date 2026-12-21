// mod:kontext – Rechtsklick-Menü, Entf bei allen Arten, Shift-/Rahmenauswahl, Fenster ziehen/löschen, Sonderbauteil ziehen, Bogen aus gerader Wand
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>p.evaluate(([x,y])=>{const r=document.querySelector('#svg').getBoundingClientRect(),q=__cad.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);// mod:ug6 Lage der Zeichnung frisch (linke Spalte wird beim Werkzeug Wand breiter)
 const menu=()=>p.evaluate(()=>{const m=document.querySelector('#kxMenu');return m?m.innerText:''});
 const pick=async t=>{await p.locator('#kxMenu .it',{hasText:t}).first().click();await p.waitForTimeout(150)};
 const rclick=async(x,y)=>{await p.mouse.click(...await S(x,y),{button:'right'});await p.waitForTimeout(150)};
 await view(5,4,60);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');

 // 0) Bogenwand ist kein eigenes Werkzeug mehr, Taste O tut nichts
 ok(await p.locator('.tool[data-t="bogen"]').count()===0,'kein Knopf «Bogenwand» in der Leiste');
 await p.keyboard.press('o');ok(await p.evaluate(()=>CAD.tool==='sel'),'Taste O ohne Werkzeug');

 // 1) Fenster anklicken + Entf: nur das Fenster weg, Wand bleibt
 let n0=await p.evaluate(()=>({w:CAD.M.walls.length,o:CAD.M.open.length}));
 await p.mouse.click(...await S(3,-.15));await p.waitForTimeout(100);
 ok(await p.evaluate(()=>CAD.sel==='F1'),'Klick in die Fensteröffnung wählt das Fenster');
 // Fenster ziehen: Live-Masse sichtbar, Lage ändert sich
 const f0=await S(3,-.15);await p.mouse.move(...f0);await p.mouse.down();await p.mouse.move(f0[0]+30,f0[1],{steps:3});
 const live=await p.evaluate(()=>document.querySelectorAll('#svg text').length&&[...document.querySelectorAll('#svg g[pointer-events="none"] text')].filter(t=>t.getAttribute('fill')==='#0a84ff').length);
 await p.mouse.move(f0[0]+60,f0[1],{steps:3});await p.mouse.up();await p.waitForTimeout(150);
 ok(live>=2,'Live-Masse beim Ziehen ('+live+')');
 ok(await p.evaluate(()=>Math.abs(CAD.M.open.find(o=>o.id==='F1').t-4)<.06&&CAD.M.open.find(o=>o.id==='F1').wall==='W1'),'Fenster der Wand entlang gezogen');
 await p.keyboard.press('Delete');await p.waitForTimeout(150);/* Beispielhaus = Bestand im Umbau: Rückfrage, «Ganz weg» (16.12.2026) */ok(await p.evaluate(()=>!!document.querySelector('#kxDel')),'Entf auf Bestand fragt nach');await p.click('#kxDel [data-d="weg"]');await p.waitForTimeout(150);
 let n1=await p.evaluate(()=>({w:CAD.M.walls.length,o:CAD.M.open.length,W1:CAD.M.walls.some(w=>w.id==='W1'),F2:CAD.M.open.some(o=>o.id==='F2')}));
 ok(n1.w===n0.w&&n1.o===n0.o-1&&n1.W1&&n1.F2,'Entf löscht nur das Fenster, Wand und andere Fenster bleiben');
 // Rechtsklick auf ein Fenster › Löschen: ebenso
 await rclick(8,-.15);ok(/Aufgehrichtung wechseln/.test(await menu())&&/Vorlage/.test(await menu()),'Menü Fenster: Aufgehrichtung, Vorlage');
 await pick('Vorlage');ok(/Zurück/.test(await menu()),'Untermenü Vorlage');await p.keyboard.press('Escape');ok(!(await menu()),'Esc schliesst das Menü');
 await rclick(8,-.15);await pick('Löschen');
 ok(await p.evaluate(()=>CAD.M.walls.some(w=>w.id==='W1')&&!CAD.M.open.some(o=>o.id==='F2')),'Menü «Löschen» beim Fenster: Wand bleibt');
 // Tür über den runden Pfeil ziehen = verschieben, kurz klicken = Aufgehrichtung
 const T1=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='T2');return{t:o.t,h:o.hinge+o.swing}});
 await p.mouse.click(...await S(3.2,4.6));await p.waitForTimeout(100);ok(await p.evaluate(()=>CAD.sel==='T2'),'Tür gewählt');
 const d0=await S(3.2,4.6);await p.mouse.click(...d0);await p.waitForTimeout(100);
 ok(await p.evaluate(h=>{const o=CAD.M.open.find(o=>o.id==='T2');return o.hinge+o.swing!==h},T1.h),'Klick auf den Pfeil wechselt die Aufgehrichtung');
 await p.mouse.move(...d0);await p.mouse.down();await p.mouse.move(d0[0]-30,d0[1],{steps:4});await p.mouse.up();await p.waitForTimeout(100);
 ok(await p.evaluate(t=>CAD.M.open.find(o=>o.id==='T2').t<t-.3,T1.t),'Tür am Pfeil gezogen = verschoben');

 // 2) Elemente aller Arten anlegen (ausserhalb des Hauses)
 await view(16,4,55);
 await p.keyboard.press('b');await p.click('[data-bm="stuetze"]');await p.mouse.click(...await S(13,1));
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');await p.mouse.click(...await S(12.5,2.5));await p.mouse.click(...await S(15,2.5));
 await p.keyboard.press('b');await p.click('[data-bm="aussp"]');await p.mouse.click(...await S(16,.5));await p.mouse.click(...await S(17,1.5));
 await p.keyboard.press('y');await p.mouse.click(...await S(19,1));await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 await p.evaluate(()=>{const M=CAD.M;
  M.forms.push({id:'FF1',lv:'EG',poly:[[12,4],[14,4],[14,5.5],[12,5.5]],z0:0,h:1,top:1,mat:'beton',name:'Sonderbauteil'});
  M.texts.push({id:'TX9',lv:'EG',p:[16,4.5],txt:'Notiz'});
  CAD.fang.addAxis([12,7],[19,7],'X');CAD.fang.addHline([12,8],[19,8]);
  M.zeich.push({id:'ZE1',lv:'EG',t:'linie',pts:[[16.5,5.5],[18.5,5.5]],la:'voll',sw:.35});
  CAD.commit()});
 const ids=await p.evaluate(()=>{const M=CAD.M;return{BS:M.stuetzen[0].id,BU:M.unterzuege[0].id,BA:M.aussp[0].id,ZS:M.symb[0].id,AXS:M.axes[0].id,HLN:M.hlines[0].id}});
 console.log('ids',JSON.stringify(ids));
 await p.keyboard.press('v');await p.screenshot({path:'/tmp/cadtest-kx1.png'});

 // 3) Sonderbauteil ziehen
 const ff=await S(13,4.75);await p.mouse.move(...ff);await p.mouse.down();await p.mouse.move(ff[0]+55,ff[1],{steps:5});await p.mouse.up();await p.waitForTimeout(100);
 ok(await p.evaluate(()=>Math.abs(CAD.M.forms[0].poly[0][0]-13)<.06&&CAD.sel==='FF1'),'Sonderbauteil verschoben');
 // Text ziehen
 const tx=await S(16,4.5);await p.mouse.move(tx[0]+4,tx[1]-3);await p.mouse.down();await p.mouse.move(tx[0]+4,tx[1]+52,{steps:5});await p.mouse.up();await p.waitForTimeout(100);
 const tmov=await p.evaluate(()=>CAD.M.texts.find(t=>t.id==='TX9').p[1]);ok(tmov<4.1,'Text gezogen ('+tmov+')');

 // 4) Shift-Klick wählt mehrere Arten, Ziehen verschiebt gemeinsam, Entf löscht alle
 await p.keyboard.press('Escape');
 await p.mouse.click(...await S(14,4.75));await p.keyboard.down('Shift');
 await p.mouse.click(...await S(13,1));await p.mouse.click(...await S(18.5,7));await p.mouse.click(...await S(17.5,5.5));await p.keyboard.up('Shift');await p.waitForTimeout(100);
 let hl=await p.evaluate(()=>[...CAD.hl].sort());ok(hl.length===4&&hl.includes('FF1')&&hl.includes(ids.BS)&&hl.includes(ids.AXS)&&hl.includes('ZE1'),'Shift-Klick: 4 Arten gewählt '+hl);
 ok(await p.evaluate(()=>/Sonderbauteil/.test(document.querySelector('#props').innerText)&&!/undefined/.test(document.querySelector('#props').innerText)),'Mehrfachauswahl rechts richtig benannt');
 const bs0=await p.evaluate(()=>CAD.M.stuetzen[0].p[1]);const g0=await S(13,1);await p.mouse.move(...g0);await p.mouse.down();await p.mouse.move(g0[0],g0[1]-27.5,{steps:5});await p.mouse.up();await p.waitForTimeout(100);
 ok(await p.evaluate(b=>Math.abs(CAD.M.stuetzen[0].p[1]-b-.5)<.06&&Math.abs(CAD.M.forms[0].poly[0][1]-4.5)<.06&&Math.abs(CAD.M.axes[0].a[1]-7.5)<.06&&Math.abs(CAD.M.zeich[0].pts[0][1]-6)<.06,bs0),'Gruppe gemeinsam verschoben');
 // Shift-Klick entfernt wieder
 await p.keyboard.down('Shift');await p.mouse.click(...await S(18.5,7.5));await p.keyboard.up('Shift');
 ok(await p.evaluate(()=>CAD.hl.size===3&&!CAD.hl.has(CAD.M.axes[0].id)),'Shift-Klick entfernt aus der Auswahl');
 await p.keyboard.press('Delete');await p.waitForTimeout(100);
 ok(await p.evaluate(()=>!CAD.M.forms.length&&!CAD.M.stuetzen.length&&!CAD.M.zeich.length&&CAD.M.axes.length===1),'Entf löscht die Mehrfachauswahl');
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);ok(await p.evaluate(()=>CAD.M.forms.length===1&&CAD.M.stuetzen.length===1),'Ctrl+Z holt zurück');
 // Rahmenauswahl (Shift-Ziehen) fasst Erweiterungen
 await p.keyboard.press('Escape');const r0=await S(15.6,2.2),r1=await S(19.6,.2);await p.keyboard.down('Shift');await p.mouse.move(...r0);await p.mouse.down();await p.mouse.move(...r1,{steps:5});await p.mouse.up();await p.keyboard.up('Shift');await p.waitForTimeout(100);
 hl=await p.evaluate(()=>[...CAD.hl].sort());ok(hl.includes(ids.BA)&&hl.includes(ids.ZS),'Rahmen wählt Aussparung und Symbol '+hl);
 await p.keyboard.press('Escape');

 // 5) Entf bei jeder Art einzeln (anklicken + Entf)
 const kinds=await p.evaluate(()=>{const M=CAD.M,c=q=>q;return[
  ['Stütze',M.stuetzen[0].id,M.stuetzen[0].p],['Unterzug',M.unterzuege[0].id,[(M.unterzuege[0].a[0]+M.unterzuege[0].b[0])/2,M.unterzuege[0].a[1]]],['Aussparung',M.aussp[0].id,[16.5,1]],
  ['Symbol',M.symb[0].id,M.symb[0].p],['Sonderbauteil','FF1',CAD.centroid(M.forms[0].poly)],['Text','TX9',M.texts.find(t=>t.id==='TX9').p],
  ['Achse',M.axes[0].id,[15.5,M.axes[0].a[1]]],['Hilfslinie',M.hlines[0].id,[15.5,8]],['2D-Linie','ZE1',[17.5,M.zeich[0].pts[0][1]]]]});
 for(const [nm,id,q] of kinds){await p.keyboard.press('Escape');const s=await S(q[0],q[1]);
  const hit=await p.evaluate(([x,y])=>{const el=document.elementFromPoint(x,y);const g=el&&el.closest('[data-id]');return g?g.dataset.id:null},s);
  await p.mouse.click(s[0]+(nm==='Text'?4:0),s[1]-(nm==='Text'?3:0));await p.waitForTimeout(80);
  const was=await p.evaluate(()=>CAD.sel);await p.keyboard.press('Delete');await p.waitForTimeout(80);
  ok(was===id&&!(await p.evaluate(id=>!!CAD.findAny(id),id)),'Entf löscht '+nm+' ('+id+', Treffer '+hit+')')}
 // Fallrohr (aus dem Beispiel)
 const gr=await p.evaluate(()=>(CAD.M.fallrohr||[]).filter(e=>e.lv==='EG').map(e=>({id:e.id,p:e.p}))[0]);
 if(gr){await view(gr.p[0],gr.p[1],80);await p.mouse.click(...await S(gr.p[0],gr.p[1]));await p.keyboard.press('Delete');await p.waitForTimeout(100);
  ok(!(await p.evaluate(id=>(CAD.M.fallrohr||[]).some(e=>e.id===id),gr.id)),'Entf löscht Fallrohr')}else console.log('kein Fallrohr im Beispiel');

 // 6) Rechtsklick-Menü: Drehen, Spiegeln, Kopieren, Phase, Verschieben
 await p.evaluate(()=>{CAD.M.forms.push({id:'FF2',lv:'EG',poly:[[12,4],[15,4],[15,5],[12,5]],z0:0,h:1,top:1,mat:'beton',name:'Sockel'});CAD.commit()});await view(16,4,55);
 await rclick(13,4.5);let m=await menu();ok(/Drehen 90°/.test(m)&&/Spiegeln/.test(m)&&/Kopieren/.test(m)&&/Phase/.test(m)&&/Löschen\s*Entf/.test(m),'Menü Sonderbauteil mit Befehlen und Tastenkürzel');
 await pick('Drehen 90°');ok(await p.evaluate(()=>{const P=CAD.M.forms.find(f=>f.id==='FF2').poly,xs=P.map(q=>q[0]);return Math.abs(Math.max(...xs)-Math.min(...xs)-1)<1e-6}),'Drehen 90° per Rechtsklick');
 await rclick(13.5,4.5);await pick('Kopieren');await p.mouse.click(...await S(13.5,4.5));/* mod:schieben6 Basispunkt */await p.mouse.move(...await S(16,4.5),{steps:4});await p.mouse.click(...await S(17,4.5));await p.waitForTimeout(100);
 ok(await p.evaluate(()=>CAD.M.forms.length===2&&CAD.M.forms.some(f=>f.id!=='FF2'&&Math.min(...f.poly.map(q=>q[0]))>15.5)),'Kopieren: Kopie hängt an der Maus, Klick setzt');
 await rclick(13.5,4.5);await p.locator('#kxMenu [data-kxph="ab"]').click();await p.waitForTimeout(100);ok(await p.evaluate(()=>CAD.M.forms.find(f=>f.id==='FF2').ab===true),'Phase Abbruch per Rechtsklick');
 const y0=await p.evaluate(()=>Math.min(...CAD.M.forms.find(f=>f.id==='FF2').poly.map(q=>q[1])));await rclick(13.5,4.5);await pick('Verschieben');await p.mouse.move(...await S(13.5,6.5),{steps:4});await p.keyboard.press('Escape');
 ok(await p.evaluate(y0=>Math.abs(Math.min(...CAD.M.forms.find(f=>f.id==='FF2').poly.map(q=>q[1]))-y0)<.001&&!CAD.kontext.MODE,y0),'Verschieben mit Esc abgebrochen');
 await rclick(13.5,4.5);await pick('Drehen frei');await p.fill('#cmd','30');await p.press('#cmd','Enter');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>{const P=CAD.M.forms.find(f=>f.id==='FF2').poly;return Math.abs(Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])*180/Math.PI%90)>1}),'Drehen frei mit getipptem Winkel');
 // Ctrl+D = Kopieren
 await p.mouse.click(...await S(13.5,4.5));const nf=await p.evaluate(()=>CAD.M.forms.length);await p.mouse.move(...await S(13.5,4.5));await p.keyboard.press('Control+d');await p.mouse.click(...await S(13.5,4.5));/* mod:schieben6 Basispunkt */await p.mouse.move(...await S(13.5,7),{steps:3});await p.mouse.click(...await S(13.5,7));
 ok(await p.evaluate(n=>CAD.M.forms.length===n+1&&!CAD.schieben6.MV,nf),'Ctrl+D kopiert');
 // leerer Bereich
 await rclick(22,9);m=await menu();ok(/Ganzes Blatt zeigen/.test(m)&&/Alles wählen/.test(m),'Menü im leeren Bereich');await pick('Ganzes Blatt zeigen');
 // Wand-Menü: teilen
 await view(5,4,60);await rclick(3.3,8.1);ok(/Wand teilen/.test(await menu()),'Wand-Menü: Wand teilen');const nw=await p.evaluate(()=>CAD.M.walls.length);await pick('Wand teilen');
 ok(await p.evaluate(n=>CAD.M.walls.length===n+1,nw),'Wand per Rechtsklick geteilt');

 // 7) Bogen aus gerader Wand: Rechtsklick › Bogen erstellen › ziehen › klicken
 await p.evaluate(()=>{CAD.M.forms.splice(0);CAD.addWall('EG',[12,0],[12,8],'AW36');CAD.commit()});
 const wid=await p.evaluate(()=>CAD.M.walls[CAD.M.walls.length-1].id);
 await p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id);CAD.placeOpening(w,'fenster','F120',4.2);CAD.commit()},wid);
 await view(12.5,4,70);await rclick(12,2);ok(/Bogen erstellen/.test(await menu()),'Wand-Menü: Bogen erstellen');await pick('Bogen erstellen');
 await p.mouse.move(...await S(13,4),{steps:4});await p.mouse.move(...await S(13.6,4),{steps:4});await p.waitForTimeout(100);
 ok(/Stich 1.60/.test(await p.evaluate(()=>document.querySelector('#svg').textContent)),'Live-Mass Stich beim Ziehen');
 await p.mouse.click(...await S(13.6,4));await p.waitForTimeout(200);
 let A=await p.evaluate(()=>{const ws=CAD.M.walls.filter(w=>w.bg&&w.arc&&w.arc.a[0]===12);const o=CAD.M.open.find(o=>ws.some(w=>w.id===o.wall));return{n:ws.length,f:ws[0]&&ws[0].arc.f,type:ws[0]&&ws[0].type,o:!!o,one:new Set(ws.map(w=>w.bg)).size}});
 ok(A.n>5&&A.one===1&&Math.abs(Math.abs(A.f)-1.6)<.02&&A.type==='AW36'&&A.o,'Bogenwand mit Wandtyp und Fenster: '+JSON.stringify(A));
 ok(await p.evaluate(()=>CAD.sel&&CAD.M.walls.find(w=>w.id===CAD.sel).bg),'Bogenwand gewählt');
 await p.keyboard.press('Escape');await p.evaluate(()=>{__cad.select(null)});
 await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-kx-bogen50.png',clip:{x:236,y:40,width:940,height:720}});
 await p.evaluate(()=>{CAD.setScale(100)});await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-kx-bogen100.png',clip:{x:236,y:40,width:940,height:720}});
 await p.evaluate(()=>{CAD.setScale(50)});
 // Griff in der Mitte ziehen = Stich ändern
 await p.mouse.click(...await S(13.24,2));await p.waitForTimeout(100);
 const gp=await p.evaluate(()=>{const g=document.querySelector('[data-kxbg] circle');const r=g.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 await p.mouse.move(...gp);await p.mouse.down();await p.mouse.move(gp[0]+35,gp[1],{steps:5});await p.mouse.up();await p.waitForTimeout(200);
 A=await p.evaluate(()=>{const ws=CAD.M.walls.filter(w=>w.bg&&w.arc&&w.arc.a[0]===12);return{f:ws[0].arc.f,o:CAD.M.open.some(o=>ws.some(w=>w.id===o.wall))}});
 ok(Math.abs(Math.abs(A.f)-2.1)<.03&&A.o,'Griff gezogen: Stich '+A.f);
 // Entf auf ein Bogenstück löscht die ganze Bogenwand nicht stückweise: Rechtsklick › Gerade machen
 await rclick(12+Math.abs(A.f)-.05,3.2);ok(/Gerade machen/.test(await menu()),'Bogen-Menü: Gerade machen');await pick('Gerade machen');
 A=await p.evaluate(()=>{const ws=CAD.M.walls.filter(w=>w.a[0]===12&&w.b[0]===12);return{n:ws.length,bg:ws.some(w=>w.bg),o:CAD.M.open.some(o=>ws.some(w=>w.id===o.wall))}});
 ok(A.n===1&&!A.bg&&A.o,'Wieder gerade, Fenster bleibt');
 // Schnitt: Rechtsklick zeigt Menü
 await p.click('[data-pb="s:A"]').catch(()=>{});await p.waitForTimeout(300);
 if(await p.evaluate(()=>CAD.viewMode==='schnitt')){const sb=await p.locator('#svg').boundingBox();await p.mouse.click(sb.x+sb.width/2,sb.y+sb.height/2,{button:'right'});await p.waitForTimeout(150);ok(!!(await menu()),'Rechtsklick im Schnitt zeigt Menü');await p.keyboard.press('Escape')}
}catch(e){errs.push(e.message);console.log(e.message)}
console.log('errs',errs);await zu()})();
