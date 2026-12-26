// Fang, Bearbeiten, Achsraster/Hilfslinien, Abbruch in Abschnitten (mod/fang.js) – echte Klicks
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER',t);process.exitCode=1}else console.log('ok',t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const box0=async()=>p.locator('#svg').boundingBox();
const S=async(x,y)=>{const box=await box0();const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const cmd=async t=>{await p.click('#cmd');await p.fill('#cmd',t);await p.keyboard.press('Enter');await p.waitForTimeout(150);return (await p.textContent('#ans')).trim()};
const M=()=>p.evaluate(()=>{const M=CAD.M;return{walls:M.walls.map(w=>({id:w.id,a:w.a,b:w.b,ab:!!w.ab})),open:M.open.map(o=>({id:o.id,wall:o.wall,t:o.t})),axes:(M.axes||[]).map(a=>a.name),hl:(M.hlines||[]).length,rooms:M.rooms.length}});

/* 1. Abbruch im Beispielhaus: nur Abschnitt bis zu den Anschlüssen */
// längste Wand mit einem T-Stoss in der Mitte suchen
const cand=await p.evaluate(()=>{for(const w of CAD.M.walls.filter(w=>w.lv===CAD.M.cur)){const st=CAD.fang.stations(w);if(st.length>=3){const I=CAD.info(w);const s=(st[0]+st[1])/2;if(CAD.opsOf(w).some(o=>Math.abs(o.t-s)<o.w/2+.1))continue;return{id:w.id,st,L:I.L,p:CAD.pt(I,s,0)}}}return null});
ok(cand,'Wand mit Anschluss gefunden '+JSON.stringify(cand&&cand.st));
const n0=(await M()).walls.length;
await p.keyboard.press('x');await p.waitForTimeout(100);
await p.evaluate(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=70;CAD.renderPlan()},cand.p);
await p.mouse.move(...await S(...cand.p));await p.waitForTimeout(150);
await p.screenshot({path:'/tmp/cadtest-fang-abbr0.png'});
await p.mouse.click(...await S(...cand.p));await p.waitForTimeout(200);
let m=await M();const abw=m.walls.filter(w=>w.ab);
const ablen=await p.evaluate(()=>CAD.M.walls.filter(w=>w.ab&&w.lv===CAD.M.cur).map(w=>CAD.info(w).L));
ok(m.walls.length===n0+(cand.st.length>2?1:0)+(cand.st[1]>0&&cand.st.length>3?0:0)||m.walls.length>n0,'Wand geteilt ('+n0+' → '+m.walls.length+')');
ok(ablen.some(L=>Math.abs(L-(cand.st[1]-cand.st[0]))<0.01),'nur Abschnitt '+(cand.st[1]-cand.st[0]).toFixed(2)+' m Abbruch, nicht ganze Wand '+cand.L.toFixed(2)+' ('+ablen.map(x=>x.toFixed(2))+')');
await p.screenshot({path:'/tmp/cadtest-fang-abbr1.png'});
// nochmals klicken: bleibt bestehen und wird wieder zusammengefügt
await p.mouse.click(...await S(...cand.p));await p.waitForTimeout(200);
m=await M();ok(m.walls.length===n0&&!m.walls.some(w=>w.id===cand.id&&w.ab),'zurück: wieder eine Wand ('+m.walls.length+')');
// Zwei Punkte
await p.click('[data-abm="punkte"]');
const I2=await p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id),I=CAD.info(w);return{a:CAD.pt(I,0.6,0),b:CAD.pt(I,1.6,0)}},cand.id);
await p.mouse.click(...await S(...I2.a));await p.mouse.move(...await S(...I2.b));await p.waitForTimeout(100);await p.screenshot({path:'/tmp/cadtest-fang-abbr2.png'});
await p.mouse.click(...await S(...I2.b));await p.waitForTimeout(200);
const ab2=await p.evaluate(()=>CAD.M.walls.filter(w=>w.ab&&w.lv===CAD.M.cur).map(w=>+CAD.info(w).L.toFixed(3)));
ok(ab2.some(L=>Math.abs(L-1)<0.06),'zwei Punkte: Stück 1.00 m Abbruch ('+ab2+')');
await p.keyboard.press('Control+z');await p.waitForTimeout(200);
ok((await M()).walls.length===n0,'Rückgängig');

/* 2. Leeres Blatt: Fang und Winkel */
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
await p.evaluate(()=>{CAD.pv.cx=4;CAD.pv.cy=3;CAD.pv.s=60;CAD.renderPlan()});
await p.evaluate(()=>{CAD.bedienung2.REF='achse'});// Masse unten sind Achsmasse
await p.click('[data-t="wall"]');await p.click('[data-wfang="15"]');
await p.mouse.click(...await S(0,0));await p.mouse.click(...await S(6,0));await p.mouse.click(...await S(6,4));await p.keyboard.press('Escape');await p.keyboard.press('Escape');/* mod:enteresc: 1. Esc beendet den Zug, 2. das Werkzeug */
// Mittelpunkt
await p.click('[data-t="wall"]');
await p.mouse.move(...await S(3.05,0.04));await p.waitForTimeout(100);
let si=await p.evaluate(()=>CAD.snapInfo);ok(si&&si.fk==='mid'&&Math.abs(si.p[0]-3)<1e-6,'Mitte '+JSON.stringify(si&&[si.fk,si.p]));
await p.screenshot({path:'/tmp/cadtest-fang-mid.png'});
await p.mouse.move(...await S(6.03,4.02));await p.waitForTimeout(100);
si=await p.evaluate(()=>CAD.snapInfo);ok(si&&si.fk==='end','Endpunkt '+(si&&si.fk));
// schräge Wand mit 15°-Fang: Start 0,0 Richtung ~32°
await p.mouse.click(...await S(0,0));await p.mouse.move(...await S(2.5,1.55));await p.waitForTimeout(100);
const pr=await p.evaluate(()=>CAD.preview&&CAD.preview.pts);const ang=Math.atan2(pr[1][1]-pr[0][1],pr[1][0]-pr[0][0])*180/Math.PI;
ok(Math.abs(ang-30)<0.01,'Winkelfang 30° ('+ang.toFixed(2)+')');
await p.screenshot({path:'/tmp/cadtest-fang-winkel.png'});
// Länge und Winkel tippen
let r=await cmd('L 2 W 30');ok(/unter 30/.test(r),'L 2 W 30: '+r);
r=await cmd('1.5<120');ok(/120/.test(r),'1.5<120: '+r);
const last=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>Math.abs(Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])-1.5)<1e-6)||CAD.M.walls[CAD.M.walls.length-1];return[w.a,w.b]});
ok(Math.abs(Math.hypot(last[1][0]-last[0][0],last[1][1]-last[0][1])-1.5)<1e-5&&Math.abs(Math.atan2(last[1][1]-last[0][1],last[1][0]-last[0][0])*180/Math.PI-120)<1e-4,'Wand 1.50 m unter 120°');
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// Schnittpunkt Achse/Kante + Lot: neue Wand von (2,3) Richtung Wand 6,0-6,4: Lot
await p.waehlen();await p.click('[data-t="wall"]');await p.mouse.click(...await S(3,2.6));// zuerst sicher zurück zur Auswahl: Klick auf das aktive Werkzeug beendet es
await p.mouse.move(...await S(5.84,2.66));await p.waitForTimeout(100);si=await p.evaluate(()=>CAD.snapInfo);
ok(si&&(si.fk==='perp'||si.fk==='kante'||si.fk==='polar'||si.fk==='spur'||/parallel|⟂|rechtwinklig/.test(si.lab||'')),'Lot/Kante beim Zeichnen: '+(si&&si.lab));
await p.screenshot({path:'/tmp/cadtest-fang-lot.png'});
await p.keyboard.press('Escape');await p.keyboard.press('Escape');

/* 3. Achsraster und Hilfslinien */
r=await cmd('Achsraster 3 2 3.00');ok(/3 × 2/.test(r),r);
m=await M();ok(m.axes.join()==='1,2,3,A,B','Achsen 1,2,3,A,B');
await p.click('[data-t="hilfsl"]');await p.mouse.click(...await S(1.5,-1));await p.mouse.click(...await S(1.5,6));await p.waitForTimeout(100);
ok((await M()).hl===1,'Hilfslinie durch Klicks');
// Fang auf Schnittpunkt Hilfslinie × Achse 1
await p.click('[data-t="wall"]');const ay=await p.evaluate(()=>CAD.M.axes[4].a[1]);
await p.mouse.move(...await S(1.55,ay+0.05));await p.waitForTimeout(100);si=await p.evaluate(()=>CAD.snapInfo);
ok(si&&si.fk==='int'&&Math.abs(si.p[0]-1.5)<0.01&&Math.abs(si.p[1]-ay)<1e-6,'Schnittpunkt Achse × Hilfslinie '+JSON.stringify(si&&[si.fk,si.p]));
await p.screenshot({path:'/tmp/cadtest-fang-raster.png'});
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// Hilfslinie anklicken + Entf
await p.waehlen();await p.mouse.click(...await S(1.5,5.5));await p.waitForTimeout(100);
ok(await p.evaluate(()=>CAD.sel&&CAD.sel.startsWith('HLN')),'Hilfslinie gewählt');await p.keyboard.press('Delete');await p.waitForTimeout(100);
ok((await M()).hl===0,'Hilfslinie gelöscht');
// Druck enthält Achsen, keine Hilfslinien
const sm=await p.evaluate(()=>{const m0=__cad.sheetMarkup();CAD.fang.addHline([0,7],[1,7]);CAD.commit();const m1=__cad.sheetMarkup(),A=CAD.M.axes;CAD.M.axes=[];CAD.commit();const m2=__cad.sheetMarkup();CAD.M.axes=A;CAD.commit();return{n:A.length,hl:CAD.M.hlines.length,gleich:m0.replace(/\d+:\d\d/g,'')===m1.replace(/\d+:\d\d/g,''),ax:m1.length-m2.length}});console.log(JSON.stringify(sm));
ok(sm.n>0&&sm.hl>0&&sm.gleich&&sm.ax>100,'Blatt mit Achsen, ohne Hilfslinien');
await p.evaluate(()=>{CAD.setBlatt(false)});await cmd('Hilfslinien löschen');

/* 4. Bearbeiten */
await p.waehlen();await p.evaluate(()=>{CAD.pv.cx=4;CAD.pv.cy=0;CAD.pv.s=50;CAD.renderPlan()});
// Fenster in die Wand 0,0-6,0
await p.evaluate(()=>{const w=CAD.M.walls.find(w=>Math.abs(w.a[1])<1e-6&&Math.abs(w.b[1])<1e-6);CAD.placeOpening(w,'fenster',CAD.FTPL[0].id,2);CAD.commit()});
const w0=await p.evaluate(()=>CAD.M.walls.find(w=>Math.abs(w.a[1])<1e-6&&Math.abs(w.b[1])<1e-6).id);
await p.mouse.click(...await S(4.5,-0.02));await p.waitForTimeout(150);
ok(await p.evaluate(id=>CAD.sel===id,w0),'Wand gewählt');
ok(await p.isVisible('#fxbar'),'Werkzeugleiste Bearbeiten sichtbar');
await p.screenshot({path:'/tmp/cadtest-fang-bar.png'});
// Versatz 1.20 auf die Südseite
await p.click('[data-fx="versatz"]');await p.fill('#fx_d','120');/* Feld kommt nach dem Knopf (mod:befehle) */await p.mouse.click(...await S(3,-2));await p.waitForTimeout(150);
m=await M();const off=m.walls.find(w=>Math.abs(w.a[1]+1.2)<1e-6&&Math.abs(w.b[1]+1.2)<1e-6);ok(off,'Versatz-Kopie bei y = -1.20');
ok(off&&m.open.some(o=>o.wall===off.id),'Fenster mitkopiert');
// Drehen 90° per Befehl (Kopie ist gewählt)
r=await cmd('dreh 90');m=await M();const rot=m.walls.find(w=>w.id===off.id);ok(rot&&Math.abs(rot.a[0]-rot.b[0])<1e-6,'dreh 90: '+r);
ok(m.open.some(o=>o.wall===off.id),'Fenster wandert mit');
// Spiegeln per Klick: zwei Punkte senkrechte Achse x=8
await p.click('[data-f2fx="spa"] >> visible=true');/* Symbol «Spiegeln» spiegelt sofort an der Mitte; Achse aus zwei Punkten = eigenes Symbol (mod:kontext3) */await p.mouse.click(...await S(8,0));await p.mouse.click(...await S(8,3));await p.waitForTimeout(150);
const mir=await p.evaluate(id=>CAD.M.walls.find(w=>w.id===id),off.id);ok(mir&&mir.a[0]>8,'gespiegelt an x = 8 ('+mir.a+')');
// Teilen per Befehl
await p.mouse.click(...await S(4.5,-0.02));await p.waitForTimeout(100);
const nW=(await M()).walls.length;r=await cmd('teilen 4.00');ok((await M()).walls.length===nW+1,'teilen: '+r);
// Reihe
await p.evaluate(()=>CAD.select(null));await p.mouse.click(...await S(6.02,3.5));await p.waitForTimeout(100);
const nW2=(await M()).walls.length;r=await cmd('reihe 2 1.00');ok((await M()).walls.length===nW2+2,'reihe: '+r);
// Stutzen: schräge Wand 0,0 → 30° (2 m) bis an die Wand x=6 verlängern
const sl=await p.evaluate(()=>CAD.M.walls.find(w=>Math.abs(Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI-30)<.01).id);
await p.evaluate(id=>CAD.select(id),sl);await p.click('[data-fx="stutzen"]');
// auf die Wand x = 6 klicken, wo sie frei liegt (die Bearbeiten-Leiste weicht den Fensterkoten aus und kann über y = 1.5 stehen)
let ziel=null;for(const y of [1.5,2.2,2.9,0.8]){const q=await S(6.0,y);if(await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return!!(e&&e.closest('#svg'))},q)){ziel=q;break}}
await p.mouse.click(...ziel);await p.waitForTimeout(150);
const st=await p.evaluate(id=>CAD.M.walls.find(w=>w.id===id),sl);ok(Math.abs(Math.max(st.a[0],st.b[0])-6)<1e-6,'verlängert bis Achse x = 6 ('+st.b+')');
// Ausrichten: neue Wand parallel y=2.9 an Flucht der Wand y=0 (Innenseite)
await p.evaluate(()=>{const w=CAD.addWall(CAD.M.cur,[1,-3],[4,-3],'IW15');CAD.commit();CAD.select(w.id)});
const al=await p.evaluate(()=>CAD.sel);await cmd('ausrichten');/* Befehl AL: Symbol in der Minileiste richtet Symbole an der Wand aus (mod:symbole3) */await p.mouse.click(...await S(2.3,-0.1));await p.waitForTimeout(150);
const alw=await p.evaluate(id=>{const w=CAD.M.walls.find(w=>w.id===id),I=CAD.info(w);return{y:w.a[1],T:I.T}},al);
const tw0=await p.evaluate(id=>CAD.info(CAD.M.walls.find(w=>w.id===id)).T,w0);
ok(Math.abs((alw.y+alw.T/2)-(-tw0/2))<1e-6||Math.abs((alw.y-alw.T/2)-(-tw0/2))<1e-6,'ausgerichtet an Flucht y = '+(-tw0/2).toFixed(3)+' (Achse '+alw.y.toFixed(3)+')');
await p.evaluate(()=>{CAD.select(null);CAD.pv.cx=5;CAD.pv.cy=1;CAD.pv.s=45;CAD.renderPlan()});
await p.screenshot({path:'/tmp/cadtest-fang-bearb.png'});
const u0=await p.evaluate(()=>CAD.undoS.length);await p.keyboard.press('Control+z');await p.waitForTimeout(100);ok(await p.evaluate(()=>CAD.undoS.length)<u0,'Rückgängig');
console.log('errs',errs);await zu()})();
