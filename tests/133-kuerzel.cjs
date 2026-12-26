// mod:kuerzel – Revit-Tastenkürzel (zwei Buchstaben, Einzeltaste ohne Folgetaste, Zahlen nie Kürzel, Strg+Shift+K Liste/Ändern,
// Import Revit KeyboardShortcuts.xml, Tooltips, HH/HR, SA, ZP, Fang einmalig, Sperren) und Kontextleiste links (Wand, Fenster, Esc, «‹ Pläne»).
const {oeffnen}=require('./hilfe.cjs');
const fs=require('fs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const W=(ms=120)=>p.waitForTimeout(ms);
 const S=async(x,y)=>{const bx=await p.locator('#svg').boundingBox();const q=await ev(([x,y])=>CAD.W2S([x,y]),[x,y]);return [bx.x+q[0],bx.y+q[1]]};
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const tool=()=>ev(()=>CAD.tool);
 const ctx=()=>ev(()=>({on:CAD.kuerzel.ctxOn,titel:document.querySelector('#kzCtx .kzct').textContent,tree:getComputedStyle(document.querySelector('#pbtree')).display,topt:!!document.querySelector('#pb #topt')}));
 const leer=async()=>{const q=await S(14.5,-2.5);await p.mouse.click(q[0],q[1]);await W(80)};
 await view(5,4,60);await leer();

 /* ---------- 1. W dann A = Wand, Kontextleiste erscheint ---------- */
 ok(await tool()==='sel','Start: Wählen');
 let c=await ctx();ok(!c.on&&c.tree!=='none'&&c.topt,'links die Pläne, Optionen-Feld wohnt in der linken Leiste');
 await p.keyboard.press('w');await p.keyboard.press('a');
 ok(await tool()==='wall','W dann A → Wandwerkzeug');
 c=await ctx();ok(c.on&&c.titel==='Wand'&&c.tree==='none','Kontextleiste: Pläne weggeglitten, «Wand» mit Optionen '+JSON.stringify(c));
 ok(await p.locator('#kzCtx #topt .bk').isVisible(),'Wand zusammenstellen steht links in der Leiste');
 await W(300);const tb=await ev(()=>{const t=document.querySelector('#topt').getBoundingClientRect(),pb=document.querySelector('#pb').getBoundingClientRect(),sv=document.querySelector('#svg').getBoundingClientRect();return{t:t.toJSON(),pb:pb.toJSON(),sv:sv.toJSON()}});
 ok(tb.t.left>=tb.pb.left-1&&tb.t.right<=tb.pb.right+1&&tb.sv.left>=tb.pb.right-1,'kein abgesetztes Menü über dem Plan, keine Breite verloren');
 ok(await ev(()=>{const b=document.querySelector('#rb [data-t="wall"]');return b&&/WA/.test(b.title)}),'Tooltip des Wand-Knopfs nennt «WA»');
 ok(await ev(()=>{const b=document.querySelector('#rb [data-t="fenster"]');return b&&/WN/.test(b.title)}),'Tooltip des Fenster-Knopfs nennt «WN»');
 await p.screenshot({path:'/tmp/kuerzel-ergebnis.png'});

 /* ---------- 2. Im Wandwerkzeug: Länge tippen bleibt Länge ---------- */
 const n0=await ev(()=>CAD.M.walls.length);
 let a=await S(12,1);await p.mouse.move(a[0],a[1]);await p.mouse.click(a[0],a[1]);await W(80);
 let b=await S(14,1);await p.mouse.move(b[0],b[1],{steps:4});await W(60);
 await p.keyboard.type('3.5');await W(60);
 ok(await tool()==='wall','Ziffern lösen kein Kürzel aus');
 await p.keyboard.press('Enter');await W(150);
 const nw=await ev(n0=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{n:CAD.M.walls.length-n0,L:Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])}},n0);
 ok(nw.n===1&&Math.abs(nw.L-3.5)<0.01,'Wand mit getippter Länge 3.50 m gesetzt '+JSON.stringify(nw));
 await p.keyboard.press('Escape');await W(60);

 /* ---------- 3. Esc bringt die Pläne zurück ---------- */
 await p.keyboard.press('Escape');await W(150);
 c=await ctx();ok(await tool()==='sel'&&!c.on&&c.tree!=='none','Esc: Werkzeug beendet, Pläne wieder da');

 /* ---------- 4. Einzeltaste ohne Folgetaste, Enter = letztes Werkzeug ---------- */
 await p.keyboard.press('r');ok(await ev(()=>CAD.kuerzel.PEND)==='r'||await tool()==='room','R wartet auf eine zweite Taste');
 ok(await tool()==='room','R allein (keine Folgetaste) → Raum');
 await p.keyboard.press('Escape');await W(60);await p.keyboard.press('Escape');await W(60);
 await p.keyboard.press('Enter');await W(80);
 ok(await tool()==='room','Enter: letztes Werkzeug wieder (Raum)');
 await p.keyboard.press('Escape');await W(60);await p.keyboard.press('Escape');await W(60);
 await p.keyboard.press('d');await p.keyboard.press('r');ok(await tool()==='tuer','DR → Tür');
 c=await ctx();ok(c.on&&/Tür/.test(c.titel),'Kontextleiste: Tür-Vorlage');
 await p.keyboard.press('Escape');await W(60);

 /* ---------- 5. Kontextleiste: «‹ Pläne» und zurück ---------- */
 await p.keyboard.press('w');await p.keyboard.press('a');
 await p.click('#kzCtx [data-kzback]');await W(150);
 c=await ctx();ok(await tool()==='wall'&&!c.on&&c.tree!=='none','«‹ Pläne»: Pläne zurück, Werkzeug bleibt');
 ok(await p.locator('#kzOpen').isVisible(),'Knopf «Optionen: Wand ›» oben in der Pläne-Liste');
 await p.click('#kzOpen');await W(150);ok((await ctx()).on,'Optionen wieder offen');
 await p.keyboard.press('Escape');await W(80);

 /* ---------- 6. Element gewählt: Wand-Optionen ändern die Wand ---------- */
 const wq=await S(5,0);await p.mouse.click(wq[0],wq[1]);await W(200);
 ok(await ev(()=>CAD.sel)==='W1','Wand W1 gewählt');
 c=await ctx();ok(c.on&&/^Wand /.test(c.titel),'Kontextleiste zeigt die gewählte Wand: '+c.titel);
 ok(/Diese Wand/.test(await p.locator('#kzCtx #topt .bk').innerText()),'«Diese Wand» mit Material, Stärke, Zusätzen');
 const wt0=await ev(()=>CAD.wtype);
 await p.locator('#kzCtx [data-bkk="beton"]').click();await W(200);
 const ty=await ev(()=>CAD.M.walls.find(w=>w.id==='W1').type);
 ok(/beton|AW38/i.test(ty)||/Beton/.test(await ev(t=>CAD.WT[t].name,ty)),'Klick auf «Beton» ändert den Aufbau der Wand: '+ty);
 await p.keyboard.press('Escape');await W(150);
 ok(!(await ctx()).on,'Esc: Auswahl weg, Pläne zurück');
 ok(await ev(()=>CAD.wtype)===wt0,'Werkzeugtyp fürs Zeichnen bleibt unverändert');
 await ev(()=>CAD.undo());await W(100);

 /* ---------- 7. Fenster gewählt: Vorlage ----------*/
 const fid=await ev(()=>CAD.M.open.find(o=>o.kind==='fenster'&&CAD.findAny(o.wall).lv===CAD.M.cur&&o.tpl!=='F60'&&o.tpl!=='HS300').id);
 const fp=await ev(id=>{const o=CAD.M.open.find(x=>x.id===id),w=CAD.M.walls.find(x=>x.id===o.wall),L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return[w.a[0]+(w.b[0]-w.a[0])*o.t/L,w.a[1]+(w.b[1]-w.a[1])*o.t/L]},fid);
 const fq=await S(fp[0],fp[1]);await p.mouse.click(fq[0],fq[1]);await W(200);
 if(await ev(()=>CAD.sel)!==fid)await ev(id=>CAD.select(id),fid);
 c=await ctx();ok(c.on&&c.titel==='Fenster','Fenster gewählt: Kontextleiste «Fenster»');
 await p.locator('#kzCtx [data-kzvl]').click();await p.locator('#kzCtx [data-kzft="F60"]').click();await W(150);
 ok(await ev(id=>{const o=CAD.M.open.find(x=>x.id===id);return o.tpl==='F60'&&Math.abs(o.w-.6)<1e-6},fid),'Vorlage «Badfenster 60/60» übernommen');
 await ev(()=>CAD.undo());await p.keyboard.press('Escape');await W(100);

 /* ---------- 8. Strg+Shift+K: Liste, Kürzel ändern ---------- */
 await p.keyboard.press('Control+Shift+K');await W(150);
 ok(await p.locator('#kzDlg.on').isVisible(),'Strg+Shift+K öffnet die Liste');
 const txt=await p.locator('#kzDlg').innerText();
 for(const k of ['Ausrichten','Spiegeln (Achse wählen)','Feine Linien','Fang Endpunkt','Leertaste'])ok(txt.includes(k),'Liste nennt «'+k+'»');
 const inp=p.locator('#kzDlg [data-kzc="wall"]');await inp.click();await inp.fill('WA, WW');await p.keyboard.press('Enter');await W(100);
 ok(await ev(()=>CAD.kuerzel.codesOf(CAD.kuerzelListe.CMDS.find(c=>c.id==='wall')).join()==='WA,WW'),'Kürzel geändert: WA, WW');
 ok(await ev(()=>Object.keys(localStorage).some(k=>k.startsWith('bzcad-tastenkuerzel')&&!!JSON.parse(localStorage.getItem(k)).wall)),'lokal gespeichert');
 // XML-Import (erfundene kleine Datei)
 const xml=`<?xml version="1.0" encoding="utf-8"?>\n<Shortcuts>\n <ShortcutItem CommandName="Door" CommandId="ID_OBJECTS_DOOR" Shortcuts="DQ" Paths="Architecture&gt;Build"/>\n <ShortcutItem CommandName="Zoom All to Fit" CommandId="ID_ZOOM_ALL" Shortcuts="ZZ#ZA" Paths="View"/>\n <ShortcutItem CommandName="Thin Lines" CommandId="ID_THIN_LINES" Shortcuts="TL#TLX" Paths="View"/>\n <ShortcutItem CommandName="Gebäudemodell drucken" CommandId="ID_FOO_BAR" Shortcuts="QX" Paths="Datei"/>\n <ShortcutItem CommandName="Wall" CommandId="ID_OBJECTS_WALL" Paths="Architecture"/>\n</Shortcuts>`;
 fs.writeFileSync('/tmp/kz-test-shortcuts.xml',xml);
 await p.setInputFiles('#kzFile','/tmp/kz-test-shortcuts.xml');await W(300);
 const res=await p.locator('#kzImpRes').innerText();
 ok(/3 Revit-Befehle übernommen/.test(res),'Import: 3 Befehle übernommen ('+res.replace(/\n/g,' ')+')');
 ok(/Unbekannt/.test(res)&&/Gebäudemodell drucken/.test(res),'Import meldet den unbekannten Befehl');
 ok(/TLX/.test(res),'Import meldet Kürzel mit mehr als zwei Buchstaben');
 ok(await ev(()=>CAD.kuerzel.codesOf(CAD.kuerzelListe.CMDS.find(c=>c.id==='door')).join()==='DQ'),'Tür jetzt DQ');
 await p.click('#kzDlg [data-kzd="zu"]');await W(100);ok(!(await p.locator('#kzDlg.on').count()),'Liste geschlossen');
 await p.keyboard.press('d');await p.keyboard.press('q');ok(await tool()==='tuer','DQ (importiert) → Tür');
 await p.keyboard.press('Escape');await W(60);
 await p.keyboard.press('w');await p.keyboard.press('w');ok(await tool()==='wall','WW (eigenes Kürzel) → Wand');
 await p.keyboard.press('Escape');await W(60);
 await p.keyboard.press('Control+Shift+K');await W(100);await p.click('#kzDlg [data-kzd="std"]');await W(100);await p.keyboard.press('Escape');await W(80);
 ok(await ev(()=>!document.querySelector('#kzDlg.on')&&CAD.kuerzel.codesOf(CAD.kuerzelListe.CMDS.find(c=>c.id==='door')).join()==='DR'),'Standard wiederhergestellt, Esc schliesst');

 /* ---------- 9. HH / HR, SA, ZP ---------- */
 await p.mouse.click(wq[0],wq[1]);await W(150);
 await p.keyboard.press('h');await p.keyboard.press('h');await W(100);
 ok(await ev(()=>{const e=document.querySelector('#svg [data-id="W1"]');return e&&getComputedStyle(e).display==='none'&&document.querySelector('#kzTmp').style.display==='block'}),'HH: Wand temporär ausgeblendet, Hinweisrahmen sichtbar');
 await p.screenshot({path:'/tmp/kz/hh.png'});
 await p.keyboard.press('h');await p.keyboard.press('r');await W(100);
 ok(await ev(()=>{const e=document.querySelector('#svg [data-id="W1"]');return e&&getComputedStyle(e).display!=='none'&&document.querySelector('#kzTmp').style.display==='none'}),'HR: zurückgesetzt, Rahmen weg');
 await p.mouse.click(wq[0],wq[1]);await W(150);
 await p.keyboard.press('s');await p.keyboard.press('a');await W(100);
 const sa=await ev(()=>({n:CAD.hl.size,all:[...CAD.hl].every(id=>CAD.findAny(id).type===CAD.findAny('W1').type)}));
 ok(sa.n>1&&sa.all,'SA: alle Wände gleichen Typs gewählt ('+sa.n+')');
 await p.keyboard.press('Escape');await W(80);
 await view(5,4,60);await W(500);const bx=await p.locator('#svg').boundingBox();
 await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);await p.mouse.wheel(0,-400);await W(500);
 const s1=await ev(()=>CAD.pv.s);ok(s1>61,'gezoomt');
 await p.keyboard.press('z');await p.keyboard.press('p');await W(100);
 ok(Math.abs(await ev(()=>CAD.pv.s)-60)<1e-6,'ZP: vorheriger Zoom');
 await p.keyboard.press('z');await p.keyboard.press('a');await W(150);ok(errs.length===0,'ZA ohne Fehler');

 /* ---------- 10. Fang einmalig SM, Sperren PN ---------- */
 await view(5,4,60);await p.keyboard.press('w');await p.keyboard.press('a');
 await p.keyboard.press('s');await p.keyboard.press('m');
 ok(await ev(()=>CAD.kuerzelListe.ONCE)==='mid','SM: Fang Mittelpunkt für den nächsten Klick');
 a=await S(4.75,-0.4);await p.mouse.move(a[0],a[1],{steps:3});await p.mouse.click(a[0],a[1]);await W(100);
 const dp=await ev(()=>CAD.drawPts[0]);ok(dp&&Math.abs(dp[0]-5)<1e-6&&Math.abs(dp[1])<1e-6,'erster Wandpunkt rastet in der Mitte von W1 ein '+JSON.stringify(dp));
 ok(await ev(()=>CAD.kuerzelListe.ONCE)==null,'Fang nur einmal');
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(80);
 await p.mouse.click(wq[0],wq[1]);await W(150);
 await p.keyboard.press('p');await p.keyboard.press('n');await W(80);
 ok(await ev(()=>!!CAD.M.walls.find(w=>w.id==='W1').pin),'PN: Wand gesperrt');
 await ev(()=>{const w=CAD.M.walls.find(w=>w.id==='W1');w.a=[w.a[0]+1,w.a[1]];CAD.commit()});await W(80);
 ok(await ev(()=>CAD.M.walls.find(w=>w.id==='W1').a[0])===0,'gesperrte Wand bleibt am Ort');
 await p.keyboard.press('u');await p.keyboard.press('p');await W(80);
 ok(await ev(()=>!CAD.M.walls.find(w=>w.id==='W1').pin),'UP: entsperrt');
 await p.keyboard.press('Escape');await W(80);
 /* ---------- 11. Eingabefeld: keine Kürzel ---------- */
 await p.click('#cmd');await p.keyboard.type('wa');await W(80);
 ok(await tool()==='sel'&&await ev(()=>document.querySelector('#cmd').value)==='wa','im Eingabefeld sind W und A nur Buchstaben');
 await ev(()=>{document.querySelector('#cmd').value='';document.activeElement.blur()});
 // Revit-Liste Christian 21.12.2026: EL Höhenkote, KS Kürzelliste, MI Spiegeln, EH/UN
 await p.keyboard.press('Escape');{const bb=await p.locator('#svg').boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2)}
 await p.keyboard.press('e');await p.keyboard.press('l');ok(await tool()==='kote','E dann L → Höhenkote');
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 await p.keyboard.press('k');await p.keyboard.press('s');ok(await p.locator('#kzDlg').isVisible(),'K dann S → Liste der Kürzel');
 ok(await ev(()=>['MI','EH','UN','EL','KS','RE'].every(k=>CAD.revitKuerzel.some(x=>x[0]===k))),'MI, EH, UN, EL, KS, RE in der Liste');
 await p.keyboard.press('Escape');
}catch(e){console.log('FEHLER',e.message);await p.screenshot({path:'/tmp/kz/fehler.png'});errs.push(e.message)}
console.log('errs',errs);await zu()})();
