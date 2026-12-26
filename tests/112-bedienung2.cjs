// Bedienung wie Revit/Archicad (mod/bedienung2.js): Auswahlfenster links/rechts ziehen (ganz drin / berührt),
// Rechtsklick = Menü, Mausrad = verschieben; Wand mit Länge|Winkel tippen, Bezugslinie mit Leertaste, Esc/Enter;
// Hilfsmasse beim Ansetzen und an Bauteilen (anklicken, tippen); Messen; Fang beim Verschieben; fixe Masse.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
const near=(a,b,e=1e-3)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const S=async(x,y)=>p.evaluate(([x,y])=>{const r=document.querySelector('#svg').getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);// mod:ug6 Lage der Zeichnung frisch (linke Spalte wird beim Werkzeug Wand breiter)
 const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const ev=(f,a)=>p.evaluate(f,a);
 const drag=async(a,b,o={})=>{await p.mouse.move(a[0],a[1]);await p.mouse.down(o);await p.mouse.move(b[0],b[1],{steps:10});await p.waitForTimeout(80);if(o.mitte)await o.mitte();await p.mouse.up(o);await p.waitForTimeout(150)};
 await view(5,4,60);
 /* ---------- 1. Maus ---------- */
 // links ziehen auf leerer Fläche verschiebt nicht mehr
 let pv0=await ev(()=>({...CAD.pv}));
 await drag(await S(11.5,-0.3),await S(12.5,-1.2));
 let r=await ev(()=>({hl:[...CAD.hl],sel:CAD.sel,pv:{...CAD.pv},ans:document.querySelector('#ans').textContent}));
 ok(near(r.pv.cx,pv0.cx,1e-6)&&near(r.pv.cy,pv0.cy,1e-6)&&/Nichts im Fenster/.test(r.ans),'links ziehen verschiebt den Plan nicht mehr, leeres Fenster');
 // links ziehen links→rechts auf leerer Fläche: Fenster «ganz drin» – nur die Innenwand W6 (x 6.2, y 0…4.6)
 await drag(await S(5.9,-0.6),await S(6.5,4.75),{mitte:async()=>{ok(await ev(()=>document.querySelector('#svg [data-b2box="win"]')!==null),'Fenster blau beim Ziehen (ganz drin)');await p.screenshot({path:'/tmp/cadtest-b2-box.png'})}});
 r=await ev(()=>({hl:[...CAD.hl],sel:CAD.sel,pv:{...CAD.pv}}));
 ok((r.sel==='W6'||r.hl.includes('W6'))&&!r.hl.includes('W1')&&!r.hl.includes('W5'),'links→rechts: nur ganz drin gewählt '+JSON.stringify(r));
 // rechts→links (in einem Raum anfangen): berührt
 await p.keyboard.press('Escape');
 await drag(await S(7.4,2.6),await S(5.8,2.0),{mitte:async()=>ok(await ev(()=>document.querySelector('#svg [data-b2box="cross"]')!==null),'Fenster grün gestrichelt (berührt)')});
 r=await ev(()=>({hl:[...CAD.hl],sel:CAD.sel}));
 ok(r.hl.includes('W6')&&!r.hl.includes('W1'),'rechts→links: berührte Wand gewählt '+JSON.stringify(r.hl));
 // rechte Taste ziehen = Fenster, Klick = Menü
 await p.keyboard.press('Escape');
 await drag(await S(5.9,-0.6),await S(6.5,4.75),{button:'right'});
 r=await ev(()=>({hl:[...CAD.hl],sel:CAD.sel,menu:!!document.querySelector('#kxMenu'),pv:{...CAD.pv}}));
 ok((r.sel==='W6'||r.hl.includes('W6'))&&!r.menu,'rechts ziehen = Auswahlfenster, kein Menü, kein Verschieben');
 await p.keyboard.press('Escape');
 const m=await S(3,2);await p.mouse.click(m[0],m[1],{button:'right'});await p.waitForTimeout(250);
 ok(await ev(()=>!!document.querySelector('#kxMenu')),'rechts klicken = Kontextmenü');
 await p.keyboard.press('Escape');await p.mouse.click(box.x+5,box.y+box.height-30);await p.waitForTimeout(100);
 // Mausrad drücken und ziehen = verschieben
 pv0=await ev(()=>({...CAD.pv}));
 await drag(await S(3,2),await S(4,2),{button:'middle'});
 r=await ev(()=>({...CAD.pv}));ok(near(r.cx,pv0.cx-1,0.05)&&near(r.cy,pv0.cy,0.02),'Mausrad ziehen verschiebt den Plan '+(r.cx-pv0.cx).toFixed(3));
 // zwei Finger: verschieben (Touch-Zeiger)
 pv0=await ev(()=>({...CAD.pv}));
 await ev(([x,y])=>{const s=CAD.svg,E=(t,id,x,y)=>s.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,isPrimary:id===11,button:0,buttons:1}));
  E('pointerdown',11,x,y);E('pointerdown',12,x+100,y);for(let i=1;i<=5;i++){E('pointermove',11,x+i*10,y);E('pointermove',12,x+100+i*10,y)}E('pointerup',11,x+50,y);E('pointerup',12,x+150,y)},[box.x+300,box.y+300]);
 r=await ev(()=>({...CAD.pv,hl:CAD.hl.size}));ok(near(r.cx,pv0.cx-50/pv0.s,0.02)&&near(r.s,pv0.s,1e-6),'zwei Finger verschieben '+(r.cx-pv0.cx).toFixed(3));
 await view(5,4,60);
 /* ---------- 2.–4. Wand: Länge|Winkel, Esc/Enter, Bezugslinie ---------- */
 await p.keyboard.press('Escape');await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await view(13,-1,45);await p.keyboard.press('w');await p.waitForTimeout(100);
 ok(await ev(()=>CAD.tool==='wall'&&CAD.bedienung2.REF==='aussen'),'Aussenwand: Bezugslinie Aussenkante als Standard');await p.keyboard.press(' ');ok(await ev(()=>CAD.bedienung2.REF==='achse'),'Leertaste: Achse');
 const T=await ev(()=>CAD.tw({type:CAD.wtype}));
 await p.mouse.click(...await S(12,0));await p.waitForTimeout(80);
 await p.mouse.move(...await S(14,0.05),{steps:4});await p.waitForTimeout(80);
 ok(await ev(()=>!!document.querySelector('#svg [data-b2refline="achse"]')),'gestrichelte Bezugslinie beim Zeichnen');
 await p.keyboard.type('3');await p.waitForTimeout(80);
 r=await ev(()=>({vis:getComputedStyle(document.querySelector('#b2in')).display,v:document.querySelector('#b2L').value,f:document.activeElement.id}));
 ok(r.vis==='block'&&r.v==='3'&&r.f==='b2L','Zahl tippen öffnet Länge|Winkel am Cursor '+JSON.stringify(r));
 await p.keyboard.press('Enter');await p.waitForTimeout(150);
 let w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{a:w.a,b:w.b,n:CAD.M.walls.length}});
 ok(near(w.a[0],12)&&near(w.a[1],0)&&near(w.b[0],15)&&near(w.b[1],0),'Wand 3.00 m gesetzt '+JSON.stringify(w));
 // zweite Wand: 2.00 m, 40° zur vorigen Wand, auf der Seite des Cursors (links = nach oben)
 await p.mouse.move(...await S(15.5,1.5),{steps:4});await p.waitForTimeout(60);
 await p.keyboard.type('2');await p.keyboard.press('Tab');await p.keyboard.type('40');await p.waitForTimeout(80);
 ok(await ev(()=>document.activeElement.id==='b2A'&&document.querySelector('#b2A').value==='40'),'Tab springt zum Winkel');
 await p.screenshot({path:'/tmp/cadtest-b2-winkel.png'});
 await p.keyboard.press('Enter');await p.waitForTimeout(150);
 w=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{a:w.a,b:w.b}});
 ok(near(w.a[0],15)&&near(w.a[1],0)&&near(w.b[0],15+2*Math.cos(40*Math.PI/180))&&near(w.b[1],2*Math.sin(40*Math.PI/180)),'Winkel 40° relativ zur vorigen Wand '+JSON.stringify(w));
 // Esc beendet, Enter nimmt das Werkzeug wieder auf
 await p.keyboard.press('Escape');await p.waitForTimeout(80);ok(await ev(()=>CAD.tool==='wall'&&!CAD.drawPts.length),'Esc einmal beendet den Zug, Werkzeug bleibt');
 await p.keyboard.press('Escape');await p.waitForTimeout(80);ok(await ev(()=>CAD.tool==='sel'),'Esc zweimal beendet das Werkzeug');
 await p.keyboard.press('Enter');await p.waitForTimeout(80);ok(await ev(()=>CAD.tool==='wall'),'Enter = letztes Werkzeug (Wand) wieder');
 // Bezugslinie: Leertaste → links bündig
 await p.mouse.move(...await S(12,-3));await p.keyboard.press(' ');await p.waitForTimeout(60);
 ok(await ev(()=>CAD.bedienung2.REF==='links'),'Leertaste: links bündig');
 r=await ev(()=>[...document.querySelectorAll('#svg text')].some(t=>/Bezug: links bündig/.test(t.textContent)));ok(r,'Anzeige am Cursor «Bezug: links bündig»');
 await p.mouse.click(...await S(12,-3));await p.waitForTimeout(60);await p.mouse.move(...await S(14,-3),{steps:3});await p.waitForTimeout(60);
 ok(await ev(()=>!!document.querySelector('#svg [data-b2refline="links"]')),'Bezugslinie gestrichelt (links bündig)');
 await p.screenshot({path:'/tmp/cadtest-b2-bezug.png'});
 await p.mouse.click(...await S(15,-3));await p.waitForTimeout(100);
 await p.mouse.move(...await S(15,-4.5),{steps:3});await p.mouse.click(...await S(15,-5));await p.waitForTimeout(100);
 const W2=await ev(()=>CAD.M.walls.slice(-2).map(w=>({a:w.a,b:w.b}))),R=await ev(()=>CAD.drawPts.slice(-3));
 ok(near(W2[0].a[1],R[0][1]-T/2)&&near(W2[0].a[0],R[0][0])&&near(W2[1].b[0],R[1][0]-T/2)&&near(W2[0].b[0],W2[1].a[0])&&near(W2[0].b[1],W2[1].a[1])&&near(W2[1].a[0],R[1][0]-T/2)&&near(W2[1].a[1],R[0][1]-T/2),'links bündig: Wandfläche auf der Bezugslinie, Ecke verbunden '+JSON.stringify(W2));
 await p.keyboard.press('Escape');await p.keyboard.press('Enter');await p.keyboard.press(' ');await p.keyboard.press(' ');await p.waitForTimeout(60);
 ok(await ev(()=>CAD.bedienung2.REF==='aussen'),'Leertaste: rechts bündig → Aussenkante');
 /* ---------- 5. Hilfsmasse beim Ansetzen ---------- */
 await view(4,2,70);
 const yi=await ev(()=>{CAD.joints();const I=CAD.infC.get('W1');return I.d[0]});
 await p.mouse.move(...await S(3,yi),{steps:3});await p.waitForTimeout(120);
 r=await ev(()=>[...document.querySelectorAll('#svg [data-b2host] text')].map(t=>t.textContent));
 const exp=await ev(([T])=>{CAD.joints();const c=CAD.clear(CAD.M.walls.find(w=>w.id==='W1'));const T6=CAD.infC.get('W6').T;return[CAD.fm(3-T/2-c[0]),CAD.fm(6.2-T6/2-(3+T/2))]},[T]);
 ok(r.length===2&&r.includes(exp[0])&&r.includes(exp[1]),'Ansetzen an Wand: Abstand links/rechts '+JSON.stringify(r)+' erwartet '+JSON.stringify(exp));
 await p.screenshot({path:'/tmp/cadtest-b2-ansetzen.png'});
 await p.keyboard.press('Escape');
 /* ---------- 5. Hilfsmasse an einem Bauteil: anklicken, tippen; 8. fix ---------- */
 await view(3,3,70);
 await p.keyboard.press('b');await p.waitForTimeout(80);
 await p.mouse.click(...await S(1.6,2.2));await p.waitForTimeout(200);
 const st=await ev(()=>{const s=CAD.M.stuetzen[CAD.M.stuetzen.length-1];return s&&{id:s.id,p:s.p,b:s.b,sel:CAD.sel}});
 ok(st&&st.sel===st.id,'Stütze gesetzt und gewählt '+JSON.stringify(st));
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');ok(await ev(()=>CAD.tool==='sel'),'Esc (Grösse) und Esc (Werkzeug)');await p.mouse.click(...await S(1.6,2.2));await p.waitForTimeout(200);
 r=await ev(()=>({sel:CAD.sel,n:document.querySelectorAll('#svg [data-b2bt] [data-b2ed]').length,k:[...document.querySelectorAll('#svg [data-b2bt] [data-b2ed]')].map(g=>g.dataset.b2ed)}));
 ok(r.sel===st.id&&r.n>=3,'gewählte Stütze zeigt Abstände zu den Wänden '+JSON.stringify(r));
 await p.screenshot({path:'/tmp/cadtest-b2-stuetze.png'});
 const xi=await ev(()=>{CAD.joints();const I=CAD.infC.get('W4');return I.d[0]});// Innenfläche Westwand
 let lb=await p.locator(`#svg [data-b2ed="b:${st.id}:xm"] rect`).boundingBox();await p.mouse.click(lb.x+lb.width/2,lb.y+lb.height/2);await p.waitForTimeout(150);
 ok(await ev(()=>document.activeElement.id==='txtin'),'Mass angeklickt: Eingabe offen');
 await p.keyboard.press('Control+A');await p.keyboard.type('0.60');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 let sp=await ev(id=>{const s=CAD.M.stuetzen.find(x=>x.id===id);return{p:s.p,b:s.b,fix:s.b2fix}},st.id);
 ok(near(sp.p[0]-sp.b/2,xi+0.6,0.002)&&sp.fix&&sp.fix.xm,'Abstand 0.60 eingetippt: Stütze springt, Seite fixiert '+JSON.stringify(sp)+' '+xi);
 ok(await ev(id=>!!document.querySelector(`#svg [data-b2ed="b:${id}:xm"] path`),st.id),'fixiertes Mass mit Schloss');
 // Breite ändern: wächst zur freien Seite (Osten), Abstand bleibt 0.60
 await p.fill('#props input[data-bk="b"]','40');await p.press('#props input[data-bk="b"]','Enter');await p.waitForTimeout(250);
 sp=await ev(id=>{const s=CAD.M.stuetzen.find(x=>x.id===id);return{p:s.p,b:s.b}},st.id);
 ok(near(sp.b,0.4)&&near(sp.p[0]-sp.b/2,xi+0.6,0.002),'Breite 40: fixe Seite bleibt, wächst nach Osten '+JSON.stringify(sp));
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 sp=await ev(id=>{const s=CAD.M.stuetzen.find(x=>x.id===id);return{p:s.p,b:s.b}},st.id);ok(near(sp.b,0.25)&&near(sp.p[0]-sp.b/2,xi+0.6,0.002),'Ctrl+Z: ein Schritt zurück');
 // Dachfenster (Obergeschoss): Abstände anklicken und tippen
 await ev(()=>{const C=CAD;C.M.cur='OG';C.M.roof.df=C.M.roof.df||[];C.M.roof.df.push({s:.4,c:.5,side:-1,w:.78,h:1.18});C.commit();C.levelsUI&&C.levelsUI()});await view(5,4,60);
 const dfi=await ev(()=>CAD.M.roof.df.length-1);
 let db=await p.locator(`#svg [data-bdf="${dfi}"]`).first().boundingBox();await p.mouse.click(db.x+db.width/2,db.y+db.height/2);await p.waitForTimeout(250);
 r=await ev(()=>[...document.querySelectorAll('#svg [data-b2bt] [data-b2ed]')].map(g=>g.dataset.b2ed));ok(r.length>=3,'Dachfenster zeigt Abstände zu den Wänden '+r.join());
 lb=await p.locator(`#svg [data-b2ed="b:DACH:xp:${dfi}"] rect`).boundingBox();await p.mouse.click(lb.x+lb.width/2,lb.y+lb.height/2);await p.waitForTimeout(150);
 await p.keyboard.press('Control+A');await p.keyboard.type('0.60');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 r=await ev(i=>{const g=document.querySelector(`#svg [data-b2ed="b:DACH:xp:${i}"] text`);return g&&g.textContent},dfi);ok(r==='0.60','Dachfenster springt: 0.60 zur Wand');
 await p.keyboard.press('Escape');await ev(()=>{CAD.M.cur='EG';CAD.levelsUI&&CAD.levelsUI();CAD.refresh()});
 // Öffnung: Abstand links eintippen, dann Breite – links bleibt
 await p.keyboard.press('Escape');await view(5,1,70);
 const op=await ev(()=>{const o=CAD.M.open.find(o=>o.wall==='W1'&&o.kind==='fenster');const I=CAD.infC.get('W1');return{id:o.id,c:CAD.pt(I,o.t,0)}});
 await p.mouse.click(...await S(op.c[0],op.c[1]));await p.waitForTimeout(200);ok(await ev(id=>CAD.sel===id,op.id),'Fenster gewählt');
 lb=await p.locator('#svg [data-ed="ol"] rect').boundingBox();await p.mouse.click(lb.x+lb.width/2,lb.y+lb.height/2);await p.waitForTimeout(150);
 await p.keyboard.press('Control+A');await p.keyboard.type('0.50');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 let D=await ev(id=>{const o=CAD.findAny(id),D=CAD.oMass(o);return{l:D.lo-D.left,r:D.right-D.hi,w:o.w,fl:o.b2fl}},op.id);
 ok(near(D.l,0.5)&&D.fl,'Abstand links 0.50 eingetippt und fixiert '+JSON.stringify(D));
 ok(await ev(()=>!!document.querySelector('#svg [data-b2lock="ol"]')),'Schloss am Mass links');
 lb=await p.locator('#svg [data-ed="ow"] rect').boundingBox();await p.mouse.click(lb.x+lb.width/2,lb.y+lb.height/2);await p.waitForTimeout(150);
 await p.keyboard.press('Control+A');await p.keyboard.type(String(D.w+0.2));await p.keyboard.press('Enter');await p.waitForTimeout(250);
 const D2=await ev(id=>{const o=CAD.findAny(id),D=CAD.oMass(o);return{l:D.lo-D.left,r:D.right-D.hi,w:o.w}},op.id);
 ok(near(D2.w,D.w+0.2)&&near(D2.l,0.5)&&near(D2.r,D.r-0.2),'Breite +20 cm: Öffnung wächst zur freien Seite, 0.50 stimmen '+JSON.stringify(D2));
 await p.screenshot({path:'/tmp/cadtest-b2-fix.png'});
 /* ---------- 6. Messen ---------- */
 await p.keyboard.press('Escape');await view(5,4,60);
 await p.click('#rb [data-t="messen"]');await p.waitForTimeout(100);ok(await ev(()=>CAD.tool==='messen'),'Werkzeug Messen (Register Zeichnen)');
 ok(await ev(()=>{const b=[...document.querySelectorAll('#rb .rbp[data-rbp="0"] .rbb')];return b.findIndex(x=>x.dataset.t==='messen')<=1}),'Messen vorne in der Leiste');
 const nd=await ev(()=>CAD.M.dims.length);
 await p.mouse.click(...await S(0.17,0.17));await p.waitForTimeout(80);await p.mouse.move(...await S(6.0,4.5),{steps:4});await p.mouse.click(...await S(6.125,4.525));await p.waitForTimeout(150);
 r=await ev(()=>({ms:CAD.bedienung2.MS,t:[...document.querySelectorAll('#svg [data-b2mess] text')].map(t=>t.textContent).join(),n:CAD.M.dims.length}));
 ok(r.ms&&r.ms.fix&&/^L \d/.test(r.t)&&/Δx/.test(r.t)&&/°/.test(r.t)&&r.n===nd,'Messen zeigt Länge, Δx/Δy, Winkel, kein Mass '+r.t);
 await p.screenshot({path:'/tmp/cadtest-b2-messen.png'});
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 /* ---------- 7. Fang beim Verschieben einer Wand ---------- */
 await view(6,4,70);
 const a6=await S(6.2,0.8),b6=await S(6.03,0.8);
 await p.mouse.move(a6[0],a6[1]);await p.mouse.down();await p.mouse.move(b6[0],b6[1],{steps:12});await p.waitForTimeout(100);
 r=await ev(()=>({lab:CAD.bedienung2.WSNAP&&CAD.bedienung2.WSNAP.lab,line:!!document.querySelector('#svg [data-b2wsnap]')}));
 ok(r.lab&&/Flucht/.test(r.lab)&&r.line,'Wand verschieben: Fang mit Spurlinie '+r.lab);
 await p.screenshot({path:'/tmp/cadtest-b2-wfang.png'});
 await p.mouse.up();await p.waitForTimeout(200);
 r=await ev(()=>{const w=CAD.M.walls.find(w=>w.id==='W6');return w.a[0]});ok(near(r,6.0),'Wand rastet in der Flucht der Nachbarwand ein (x '+r+')');
 // Wandende ziehen: Fang wie beim Zeichnen (Spur/Kante), nicht nur Wandende
 await view(12,-1,60);
 const w3=await ev(()=>CAD.M.walls.find(w=>Math.abs(w.a[0]-12)<1e-6&&Math.abs(w.a[1])<1e-6).id);
 await p.mouse.click(...await S(13,0));await p.waitForTimeout(150);ok(await ev(id=>CAD.sel===id,w3),'Wand gewählt');
 const tg=await ev(()=>{CAD.joints();const I=CAD.infC.get('W2');return[10+I.T/2,0]});
 const ga=await S(12,0),gb=await S(tg[0]+0.06,0.05);
 await p.mouse.move(ga[0],ga[1]);await p.mouse.down();await p.mouse.move(gb[0],gb[1],{steps:12});await p.waitForTimeout(100);
 r=await ev(()=>CAD.snapInfo&&CAD.snapInfo.lab);await p.mouse.up();await p.waitForTimeout(150);
 const wa=await ev(id=>CAD.findAny(id).a,w3);
 ok(r&&near(wa[0],tg[0],0.002)&&near(wa[1],0,0.002),'Wandende: Fang an der Aussenkante der Hauswand ('+r+') '+JSON.stringify(wa));
 // Kontrollbild: Wand an die Südwand ansetzen, Länge tippen
 await view(4.5,2.5,75);await p.keyboard.press('w');await p.waitForTimeout(80);
 await p.mouse.click(...await S(3,yi));await p.waitForTimeout(80);await p.mouse.move(...await S(3.02,2.2),{steps:4});await p.waitForTimeout(80);
 await p.keyboard.type('2.5');await p.waitForTimeout(120);
 ok(await ev(()=>document.querySelectorAll('#svg [data-b2host] text').length===2),'Hilfsmasse auch nach dem ersten Punkt (Ansatz an der Wand)');
 await p.screenshot({path:'/tmp/bedienung2-ergebnis.png'});
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 console.log('errs',errs);
}catch(e){console.log('FEHLER',e.message);await p.screenshot({path:'/tmp/cadtest-b2-fehler.png'})}
await zu()})();
