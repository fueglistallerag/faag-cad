// Bedienung (mod/bedienung.js): Fadenkreuz, Fang beim Vermassen, Doppelketten, Fensterflügel, Geschoss kopieren, Abbruch – echte Klicks
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER',t);process.exitCode=1}else console.log('ok',t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const box0=async()=>p.locator('#svg').boundingBox();
const S=async(x,y)=>{const box=await box0();const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const cmd=async t=>{await p.click('#cmd');await p.fill('#cmd',t);await p.keyboard.press('Enter');await p.waitForTimeout(250);
 if(await p.locator('#kiPrev button:has-text("Ausführen")').count()&&await p.locator('#kiPrev button:has-text("Ausführen")').first().isVisible()){await p.locator('#kiPrev button:has-text("Ausführen")').first().click();await p.waitForTimeout(250)}
 return (await p.textContent('#ans')).trim()};

/* 4. Fensterflügel: gestrichelt, kein Scharnierpunkt */
const fs=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.kind==='fenster'&&o.oa!=='fest'&&o.oa!=='k'&&o.oa!=='s'&&o.tpl!=='HS300'&&CAD.M.walls.some(w=>w.id===o.wall&&w.lv===CAD.M.cur));const w=CAD.M.walls.find(w=>w.id===o.wall);return CAD.openSym(o,w,false)});
ok(!/<circle/.test(fs),'Fenster ohne Scharnierpunkt');
ok((fs.match(/stroke-dasharray/g)||[]).length>=2,'Flügel und Bogen gestrichelt');

/* 3. Doppelketten: Innenvermassung ohne doppelte Ketten; Aussenketten ohne gleiche Kette */
let r=await cmd('vermassen');
const dup=await p.evaluate(()=>{const L=CAD.innenmass.layout(CAD.M.cur);if(!L.length)throw new Error('keine Innenmasse');const raum=q=>{const r=CAD.M.rooms.find(r=>r.lv===CAD.M.cur&&CAD.inPoly(q,r.poly));return r?r.id:''};/* doppelt = gleiche Masse in denselben Räumen; jeder Raum trägt sein eigenes Mass (mod/innenmass 22.12.2026) */const keys=L.filter(k=>k.art==='kette').map(d=>{const u=d.u;return d.pts.slice(1).map((q,i)=>raum([(q[0]+d.pts[i][0])/2,(q[1]+d.pts[i][1])/2])).join('/')+' '+(Math.abs(u[0])>.5?'x':'y')+':'+[...new Set(d.pts.map(q=>Math.round((q[0]*u[0]+q[1]*u[1])*1000)))].sort((a,b)=>a-b).join(',')});return keys.length-new Set(keys).size});
ok(dup===0,'Innenvermassung ohne Doppelketten: '+r);
await p.selectOption('#proj','leer');await p.waitForTimeout(300);
await p.locator('#sfP [data-sfzu]').waitFor({timeout:5000});await p.click('#sfP [data-sfzu]');// Startfragen liegen beim neuen Projekt über dem Plan
await p.evaluate(()=>{CAD.pv.cx=4;CAD.pv.cy=3;CAD.pv.s=55;CAD.renderPlan()});
await p.click('[data-t="wall"]');await p.waitForTimeout(400);// die linke Spalte wird breiter
for(const q of [[0,0],[8,0],[8,6],[0,6],[0,0]])await p.mouse.click(...await S(...q));
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
const nTxt=await p.evaluate(()=>(CAD.autoDims(CAD.M.cur).match(/<text/g)||[]).length);
ok(nTxt===4,'Rechteck ohne Öffnungen: je Seite nur eine Kette ('+nTxt+' Masszahlen)');

/* 1. Fadenkreuz */
await p.waehlen();
await p.mouse.move(...await S(3,3));await p.waitForTimeout(80);
await p.waitForFunction(()=>!document.body.classList.contains('bdxf'));/* nach einem Fang kommt der Zeiger kurz verzögert zurück */let xh=await p.evaluate(()=>({d:getComputedStyle(document.getElementById('bdxh')).display,c:document.body.classList.contains('bdxh'),cur:getComputedStyle(document.getElementById('svg')).cursor,xy:CAD.bedienung.xy}));
const m33=await p.evaluate(()=>CAD.W2S([3,3]));
ok(xh.d==='block'&&xh.c&&/^url\(.*5 5, crosshair$/.test(xh.cur),'Fadenkreuz sichtbar, der Mauszeiger ist das kleine Kreuz (mod:tempo, Christian 25.12.2026)');
ok(Math.abs(xh.xy[0]-m33[0])<1.5&&Math.abs(xh.xy[1]-m33[1])<1.5,'Mitte = Mausposition');
// Wand-Werkzeug: nahe der Ecke springt die Mitte auf den Fangpunkt, Klick setzt genau dort
await p.click('[data-t="wall"]');
const c0=await S(8,6);await p.mouse.move(c0[0]+5,c0[1]+4);await p.waitForTimeout(80);
xh=await p.evaluate(()=>({xy:CAD.bedienung.xy,sp:CAD.snapInfo&&CAD.snapInfo.p,spS:CAD.snapInfo&&CAD.W2S(CAD.snapInfo.p)}));
ok(xh.xy[2]&&Math.abs(xh.xy[0]-xh.spS[0])<1&&Math.abs(xh.xy[1]-xh.spS[1])<1,'Fadenkreuz auf Fangpunkt '+JSON.stringify(xh.sp));
await p.screenshot({path:'/tmp/cadtest-bed-fadenkreuz.png'});
await p.mouse.click(c0[0]+5,c0[1]+4);await p.waitForTimeout(80);
const dp=await p.evaluate(()=>CAD.drawPts[0]);
ok(dp&&Math.abs(dp[0]-xh.sp[0])<1e-6&&Math.abs(dp[1]-xh.sp[1])<1e-6,'Klick = Mitte des Fadenkreuzes');
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
// Schnitt: Fadenkreuz auch dort
await p.click('#pb >> text=Schnitt A').catch(e=>console.log('kein Schnitt',e.message));await p.waitForTimeout(300);
{const bx=await box0();await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);await p.mouse.move(bx.x+bx.width/2+7,bx.y+bx.height/2+5);await p.waitForTimeout(80);
 const v=await p.evaluate(()=>[CAD.viewMode,getComputedStyle(document.getElementById('bdxh')).display]);ok(v[0]==='schnitt'&&v[1]==='block','Fadenkreuz im Schnitt '+v);
 await p.screenshot({path:'/tmp/cadtest-bed-schnitt.png'})}
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);
r=await cmd('fadenkreuz aus');ok(/aus/.test(r),r);
await p.mouse.move(...await S(3,3));await p.waitForTimeout(60);
ok(await p.evaluate(()=>getComputedStyle(document.getElementById('bdxh')).display)==='none','Fadenkreuz aus');
r=await cmd('fadenkreuz an');

/* 2. Fang beim Vermassen */
await p.click('[data-t="mass"]');await p.waitForTimeout(80);
const corner=await p.evaluate(()=>{const w=CAD.M.walls[0],I=CAD.info(w),n=I.ly.length;return CAD.pt(I,1.5,I.d[n])});
await p.mouse.move(...await S(4,3));await p.waitForTimeout(80);
let st=await p.textContent('#bdmass');ok(/kein Fang/.test(st),'leer: '+st);
await p.screenshot({path:'/tmp/cadtest-bed-mass0.png'});
await p.mouse.move(...await S(2.7,0.02));await p.waitForTimeout(80);
st=await p.textContent('#bdmass');ok(/Wand gefangen/.test(st),'auf der Wand: '+st);
await p.screenshot({path:'/tmp/cadtest-bed-mass1.png'});
const ec=await p.evaluate(()=>{const w=CAD.M.walls[0];CAD.joints();const I=CAD.infC.get(w.id),E=CAD.J.get(w.id),n=I.ly.length;return CAD.pt(I,E[0].lay[n-1][1],I.d[n])});
const ecS=await S(...ec);await p.mouse.move(ecS[0]+4,ecS[1]+3);await p.waitForTimeout(80);
st=await p.textContent('#bdmass');ok(/Punkt gefangen/.test(st),'Ecke: '+st);
await p.mouse.click(ecS[0]+4,ecS[1]+3);
const ec2=await p.evaluate(()=>{const w=CAD.M.walls[0];const I=CAD.infC.get(w.id),E=CAD.J.get(w.id),n=I.ly.length;return CAD.pt(I,E[1].lay[n-1][1],I.d[n])});
const e2S=await S(...ec2);await p.mouse.move(e2S[0]-3,e2S[1]+3);await p.waitForTimeout(80);
const svgTxt=await p.evaluate(()=>document.getElementById('svg').innerHTML);
ok(/>1</.test(svgTxt)&&svgTxt.includes('stroke-dasharray="6 3"'),'gesetzter Punkt nummeriert, Vorschau der Masslinie');
await p.screenshot({path:'/tmp/cadtest-bed-mass2.png'});
await p.keyboard.press('Escape');await p.keyboard.press('Escape');

/* 6. Abbruch an gezeichneten Wänden */
await p.click('[data-t="wall"]');await p.mouse.click(...await S(1,3));await p.mouse.click(...await S(6,3));await p.keyboard.press('Escape');await p.keyboard.press('Escape');
const fw=await p.evaluate(()=>CAD.M.walls.find(w=>Math.abs(w.a[1]-3)<1e-6&&Math.abs(w.b[1]-3)<1e-6).id);
await p.click('[data-t="fenster"]');await p.mouse.move(...await S(4.5,3));await p.waitForTimeout(80);await p.mouse.click(...await S(4.5,3));await p.waitForTimeout(150);await p.keyboard.press('Escape');
const nOp=await p.evaluate(id=>CAD.M.open.filter(o=>o.wall===id).length,fw);ok(nOp===1,'Fenster in freier Wand');
await p.keyboard.press('x');await p.waitForTimeout(100);
let ta=await p.textContent('#topt');ok(/Neuzustand/.test(ta),'Hinweis Phase: Neuzustand');
await p.mouse.move(...await S(2,3));await p.waitForTimeout(80);await p.screenshot({path:'/tmp/cadtest-bed-abbr0.png'});
const opT=await p.evaluate(()=>{const o=CAD.M.open.find(o=>CAD.M.walls.some(w=>w.id===o.wall&&Math.abs(w.a[1]-3)<1e-6));return o.t-o.w/2});
await p.mouse.click(...await S(2,3));await p.waitForTimeout(200);
let ab=await p.evaluate(()=>CAD.M.walls.filter(w=>w.ab).map(w=>+CAD.info(w).L.toFixed(3)));
r=(await p.textContent('#ans')).trim();
ok(ab.length===1&&Math.abs(ab[0]-opT)<0.02,'freie Wand: Stück bis zum Fenster '+ab+' erwartet '+opT.toFixed(3)+' ('+r+')');
ok(/Fenster/.test(r),'Meldung nennt das Stück');
ta=await p.textContent('#topt');ok(/Umbau/.test(ta),'Hinweis Phase jetzt Umbau');
// Aussenwand (Ecke, keine Anschlüsse, kein Fenster) → ganze Wand und klare Meldung
await p.mouse.click(...await S(8,3));await p.waitForTimeout(200);
r=(await p.textContent('#ans')).trim();ok(/ganze Wand/.test(r),r);
await p.click('#ssel [data-s="100"]');await p.waitForTimeout(150);
let html=await p.evaluate(()=>document.getElementById('svg').innerHTML);
ok(/stroke="#c9a000" stroke-dasharray/.test(html),'1:100: Abbruch gelb gestrichelt sichtbar');
await p.screenshot({path:'/tmp/cadtest-bed-abbr1.png'});
await p.click('text="1:50"');/* mod:kuerzel genau «1:50» (nicht «Situation 1:500» in der Pläne-Liste, die beim Werkzeug weggleitet) */await p.waitForTimeout(150);
html=await p.evaluate(()=>document.getElementById('svg').innerHTML);ok(/stroke="#c9a000" stroke-dasharray/.test(html),'1:50: Abbruch gelb gestrichelt');
await p.screenshot({path:'/tmp/cadtest-bed-abbr2.png'});
await p.selectOption('#phsel','neu');await p.waitForTimeout(150);
html=await p.evaluate(()=>document.getElementById('svg').innerHTML);ok(!/stroke="#c9a000"/.test(html),'Neuzustand: Abbruch ausgeblendet');
await p.selectOption('#phsel','umbau');await p.waitForTimeout(150);

/* 5. Geschoss kopieren */
await p.keyboard.press('Escape');await p.waehlen();
await p.selectOption('#proj','bsp');await p.waitForTimeout(400);
const cnt=lv=>p.evaluate(lv=>{const M=CAD.M,ws=M.walls.filter(w=>w.lv===lv);return{lv:M.levels.length,w:ws.length,r:M.rooms.filter(r=>r.lv===lv).length,o:M.open.filter(o=>ws.some(w=>w.id===o.wall)).length,s:M.stairs.filter(s=>s.lv===lv).length}},lv);
const L0=await p.evaluate(()=>CAD.M.levels.map(l=>l.id));
await p.click('[data-pb="l:EG"]').catch(()=>{});await p.waitForTimeout(150);
const eg=await cnt('EG');
const cov=await p.evaluate(()=>{const ids=['proj','b7ph','addlv','undo','redo','blatt','exp','hbtn'];return ids.filter(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();if(!r.width||e.classList.contains('pw-alt'))return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !(t&&(t===e||e.contains(t)))})});
ok(!cov.length,'Kopfzeile: nichts verdeckt '+cov);
await p.click('#addlv');await p.waitForTimeout(100);
ok(await p.locator('#bdlv').isVisible(),'Auswahl beim «+ Geschoss»');
await p.screenshot({path:'/tmp/cadtest-bed-geschoss0.png'});
await p.check('#bdlv input[value="ganz"]');await p.fill('#bdlvn','3');await p.click('#bdlvok');await p.waitForTimeout(300);
const lv1=await p.evaluate(()=>CAD.M.levels.map(l=>[l.id,l.name,l.z,l.h]));
ok(lv1.length===L0.length+3,'3 Geschosse angelegt: '+JSON.stringify(lv1));
const last=lv1[lv1.length-1];const c3=await cnt(last[0]);
ok(c3.w===eg.w&&c3.r===eg.r&&c3.o===eg.o&&c3.s===eg.s,'1:1 kopiert '+JSON.stringify(eg)+' → '+JSON.stringify(c3));
ok(lv1.slice(1).every((l,i)=>Math.abs(l[2]-(lv1[i][2]+lv1[i][3]))<1e-6),'Höhen gestapelt');
await p.screenshot({path:'/tmp/cadtest-bed-geschoss1.png'});
// nur Aussenwände wie bisher
await p.click('#addlv');await p.click('#bdlvok');await p.waitForTimeout(300);
const lv2=await p.evaluate(()=>CAD.M.levels[CAD.M.levels.length-1].id);const c4=await cnt(lv2);
ok(c4.r<=1&&c4.o===0&&c4.w>0,'nur Aussenwände: '+JSON.stringify(c4));
await p.keyboard.press('Control+z');await p.waitForTimeout(200);
r=await cmd('geschoss kopieren 2');const lv3=await p.evaluate(()=>CAD.M.levels.length);
ok(lv3===lv1.length+2,'Befehl «geschoss kopieren 2»: '+r);

console.log('errs',errs);await zu()})();
