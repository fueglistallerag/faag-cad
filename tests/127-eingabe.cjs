// Eingabe/Masse/Bedienung (mod/eingabe.js, Christian 20.12.2026): Ziffern nie als Tastenkürzel (bei allen Werkzeugen),
// Kreis-Radius tippen, Einheit m/cm (Einstellungen), tolerante Eingabe, mm-genau (17.22⁵), Winkel messen,
// LV95-Kopfzeile, Aufklappmenüs als Liste, Befehlszeile ehrlich/Synonyme/BAUZENTRO.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
const near=(a,b,e=1e-4)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const box=await p.locator('#svg').boundingBox();
 const S=async(x,y)=>{const bx=await p.locator('#svg').boundingBox();const q=await ev(([x,y])=>CAD.W2S([x,y]),[x,y]);return [bx.x+q[0],bx.y+q[1]]};
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const W=(ms=120)=>p.waitForTimeout(ms);
 const werkzeug=async t=>{const sel=`#rb [data-t="${t}"]`;const l=p.locator(sel).first();if(await l.count()&&await l.isVisible()){await l.click()}else{const s2=await ev(s=>CAD.rbReveal?CAD.rbReveal(s):null,sel);if(s2){await p.click(s2);await W(80)}if(await l.count()&&await l.isVisible())await l.click();else await ev(t=>CAD.setTool(t),t)}await W(80)};
 const reset=async()=>{for(let i=0;i<3;i++){await p.keyboard.press('Escape');await W(40)}await ev(()=>{if(CAD.viewMode!=='plan')(CAD.setView||window.__cad.setView)('plan');if(CAD.tool!=='sel')CAD.setTool('sel');CAD.select(null);document.querySelector('#cmd').value='';CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=60;CAD.renderPlan();document.activeElement&&document.activeElement.blur&&document.activeElement.blur()});await W(60)};
 await view(5,4,60);
 /* ---------- 1. Ziffern lösen bei keinem Werkzeug ein Kürzel aus ---------- */
 const tools=await ev(()=>CAD.TOOLS.map(t=>t[0]).filter(t=>t!=='sel'));
 for(const t of tools){
  await werkzeug(t);const vor=await ev(()=>CAD.tool);
  const a=await S(11.3,2),b=await S(12.3,3);await p.mouse.move(a[0],a[1]);await p.mouse.click(a[0],a[1]);await W(60);await p.mouse.move(b[0],b[1],{steps:3});
  // mod:artif-Dialoge u.ä. nicht wegklicken: nur tippen
  await p.keyboard.type('9.23');await W(40);await p.keyboard.press('3');await p.keyboard.press('-');await W(60);
  const r=await ev(()=>({vm:CAD.viewMode,tool:CAD.tool}));
  ok(r.vm==='plan'&&r.tool===vor,'Werkzeug '+t+': «9.233-» springt nicht ins 3D und wechselt das Werkzeug nicht '+JSON.stringify(r));
  await reset()}
 // Zeichnen: alle Unterwerkzeuge
 for(const zt of ['linie','pline','bogen','kreis','rechteck','schraff']){
  await werkzeug('zeichnen');await p.click(`#topt [data-zt="${zt}"]`);await W(60);
  const a=await S(11.3,2),b=await S(12.3,3);await p.mouse.click(a[0],a[1]);await p.mouse.move(b[0],b[1],{steps:3});
  await p.keyboard.type('3');await W(60);
  const r=await ev(()=>({tool:CAD.tool,zt:CAD.zeichnen2d.st.zt,pts:CAD.zeichnen2d.st.pts.length,vm:CAD.viewMode,box:!!CAD.eingabe.BOX,ae:document.activeElement&&document.activeElement.id,v:document.activeElement&&document.activeElement.value}));
  if(!r.box)await p.screenshot({path:'/tmp/eg/fail.png'});ok(r.vm==='plan'&&r.box&&r.ae==='egInp'&&r.v==='3','Zeichnen › '+zt+': «3» öffnet das Zahlenfeld statt 3D '+JSON.stringify(r));
  await reset()}
 // Verschieben und Drehen (Rechtsklick-Menü): Zahl geht in die Befehlszeile, nicht ins 3D
 for(const was of ['Verschieben','Drehen frei']){
  const q=await S(3,2);await p.mouse.click(q[0],q[1],{button:'right'});await W(200);
  const it=p.locator('#kxMenu >> text=/^'+was+'/').first();
  if(await it.count()){await it.click();await W(100);const m=await S(4,3);await p.mouse.move(m[0],m[1],{steps:3});await p.keyboard.type('3');await W(60);
   const r=await ev(()=>({vm:CAD.viewMode,cmd:document.querySelector('#cmd').value||(document.querySelector('#s6in')||{}).value/* mod:schieben6 Feld am Zeiger */,mode:CAD.kontext&&CAD.kontext.MODE&&CAD.kontext.MODE.k}));
   ok(r.vm==='plan'&&r.cmd==='3','Rechtsklick › '+was+': «3» in die Befehlszeile, kein 3D '+JSON.stringify(r));
   await p.keyboard.press('Escape');await reset()}else{console.log('(Menüpunkt',was,'nicht im Menü – übersprungen)');await reset()}}
 // ohne Werkzeug bleibt 3 = 3D
 await p.mouse.move(box.x+30,box.y+box.height-40);await p.keyboard.press('3');await W(500);ok(await ev(()=>CAD.viewMode==='d3'),'ohne Werkzeug: 3 = 3D wie bisher');
 await p.keyboard.press('3');await W(400);await reset();await view(5,4,60);

 /* ---------- 2. Kreis: Radius tippen, tolerant ---------- */
 const kreis=async(cx,cy,txt)=>{await werkzeug('zeichnen');await p.click('#topt [data-zt="kreis"]');await W(60);const c=await S(cx,cy),d=await S(cx+1,cy);await p.mouse.click(c[0],c[1]);await p.mouse.move(d[0],d[1],{steps:3});
  await p.keyboard.type(txt);await W(60);await p.keyboard.press('Enter');await W(120);return ev(()=>{const z=CAD.M.zeich[CAD.M.zeich.length-1];return{t:z.t,r:Math.hypot(z.pts[1][0]-z.pts[0][0],z.pts[1][1]-z.pts[0][1]),vm:CAD.viewMode}})};
 let n0=await ev(()=>CAD.M.zeich.length);
 for(const [txt,r] of [['9.23',9.23],['923cm',9.23],['9,23',9.23],['923 cm',9.23],['9.23m',9.23],['0.4',0.4]]){
  const k=await kreis(11.5,2,txt);ok(k.t==='kreis'&&near(k.r,r)&&k.vm==='plan','Kreis Radius «'+txt+'» → '+k.r.toFixed(4)+' m');await reset()}
 ok(await ev(()=>CAD.M.zeich.length)===n0+6,'sechs Kreise gezeichnet');
 // Eigenschaften: «Radius m», Eingabe mit Einheit
 const kid=await ev(()=>CAD.M.zeich[CAD.M.zeich.length-2].id);await ev(id=>CAD.select(id),kid);await W(150);
 let lab=await ev(()=>{const i=document.querySelector('#props [data-zk="rad"]');return i?i.closest('.row,tr,div').textContent:''});
 ok(/Radius m/.test(lab),'Eigenschaften: «Radius m» (Büro-Einheit) – '+lab.trim().slice(0,30));
 await p.fill('#props [data-zk="rad"]','1056cm');await p.press('#props [data-zk="rad"]','Enter');await W(150);
 ok(near(await ev(id=>{const z=CAD.findAny(id);return Math.hypot(z.pts[1][0]-z.pts[0][0],z.pts[1][1]-z.pts[0][1])},kid),10.56),'Eigenschaften: «1056cm» → 10.56 m');
 await reset();
 /* ---------- Einheit cm über Datei › Einstellungen ---------- */
 await p.click('[data-rbk="x:Grundlagen/Einstellungen"]');await p.evaluate(()=>{if(CAD.grundlagen&&CAD.grundlagen.offen)CAD.grundlagen.schliessen()});/* mod:menue7 Feld Grundlagen (öffnet mit dem Register) zu */await W(200);
 ok(await ev(()=>!!document.querySelector('#einstDlg [data-egeh]')),'Einstellungen: Masseinheit');
 await p.selectOption('#einstDlg [data-egeh]','cm');await W(100);ok(await ev(()=>CAD.einheit()==='cm'),'Einheit jetzt cm');
 await ev(()=>{document.querySelector('#einstDlg').style.display='none'});
 let k=await kreis(11.5,3,'923');ok(near(k.r,9.23),'cm-Büro: «923» = 9.23 m');await reset();
 k=await kreis(11.5,5,'9.23m');ok(near(k.r,9.23),'cm-Büro: «9.23m» = 9.23 m');
 await ev(()=>CAD.select(CAD.M.zeich[CAD.M.zeich.length-1].id));await W(150);
 lab=await ev(()=>{const i=document.querySelector('#props [data-zk="rad"]');return{l:i.closest('.row,tr,div').textContent,v:i.value}});
 ok(/Radius cm/.test(lab.l)&&lab.v==='923','Eigenschaften: «Radius cm» 923 '+JSON.stringify(lab));
 await reset();await ev(()=>CAD.setEinheit('m'));
 // BAUZENTRO-Betrieb: Einheit vom Server
 ok(await ev(()=>{window.BZ_SERVER={einheit:'cm'};const a=CAD.einheit();delete window.BZ_SERVER;return a==='cm'&&CAD.einheit()==='m'}),'BAUZENTRO: window.BZ_SERVER.einheit gilt');
 ok(await ev(()=>[CAD.lenEin('150'),CAD.lenEin('9,23'),CAD.lenEin('923 cm'),CAD.lenEin("17'225 mm"),CAD.lenParse('abc')].join('|'))==='1.5|9.23|9.23|17.225|','Schnellfelder: 150 → 1.50, 9,23, 923 cm, 17\'225 mm');

 /* ---------- 3. mm-genau: 17.225 ---------- */
 ok(await ev(()=>[CAD.fmMm(17.225),CAD.fmMm(17.227),CAD.fmMm(17.23),CAD.lenIn(17.225)].join('|'))==='17.22⁵|17.227|17.23|17.225','Anzeige 17.22⁵ / 17.227 / 17.23, Feld 17.225');
 await werkzeug('zeichnen');await p.click('#topt [data-zt="linie"]');await W(60);await view(5,0,60);
 {const a=await S(1,-3),b=await S(5,-3);await p.mouse.click(a[0],a[1]);await p.mouse.move(b[0],b[1],{steps:3});await p.keyboard.type('17,225');await W(80);
  ok(await ev(()=>{const t=[...document.querySelectorAll('#egIn [data-egl]')].map(x=>x.textContent).join();return /Länge/.test(t)}),'Linie: Feld «Länge»');
  await p.keyboard.press('Enter');await W(150);}
 const li=await ev(()=>{const z=CAD.M.zeich[CAD.M.zeich.length-1];return{t:z.t,L:Math.hypot(z.pts[1][0]-z.pts[0][0],z.pts[1][1]-z.pts[0][1]),id:z.id}});
 ok(li.t==='linie'&&near(li.L,17.225),'Linie «17,225» → 17.225 m');
 await reset();await ev(id=>CAD.select(id),li.id);await W(150);
 ok(await ev(()=>document.querySelector('#props [data-zk="len"]').value)==='17.225','Eigenschaften zeigen 17.225 (mm-genau)');
 await reset();
 // Messen: Länge tippen, Anzeige 17.22⁵
 await view(9,-1,40);
 await werkzeug('messen');{const a=await S(0,-4),b=await S(6,-4);await p.mouse.click(a[0],a[1]);await W(60);await p.mouse.move(b[0],b[1],{steps:3});await p.keyboard.type('17.225');await W(60);await p.keyboard.press('Enter');await W(150)}
 let r=await ev(()=>({ms:CAD.bedienung2.MS,t:[...document.querySelectorAll('#svg [data-b2mess] text')].map(t=>t.textContent).join(),ans:document.querySelector('#ans').textContent,vm:CAD.viewMode}));
 ok(r.ms&&r.ms.fix&&/L 17\.22⁵ m/.test(r.t)&&/17\.22⁵/.test(r.ans)&&r.vm==='plan','Messen: «17.225» getippt → «L 17.22⁵ m» '+r.t);
 await reset();await view(5,4,60);
 /* ---------- 4. Winkel messen ---------- */
 const E=await ev(()=>{const W=CAD.M.walls.filter(w=>w.lv===CAD.M.cur);for(let i=0;i<W.length;i++)for(let j=i+1;j<W.length;j++)for(const a of ['a','b'])for(const b of ['a','b'])if(Math.hypot(W[i][a][0]-W[j][b][0],W[i][a][1]-W[j][b][1])<0.01){
   const u=[W[i].b[0]-W[i].a[0],W[i].b[1]-W[i].a[1]],v=[W[j].b[0]-W[j].a[0],W[j].b[1]-W[j].a[1]];if(Math.abs(u[0]*v[1]-u[1]*v[0])>0.1)return{P:W[i][a],w1:W[i].id,w2:W[j].id,m1:[(W[i].a[0]+W[i].b[0])/2,(W[i].a[1]+W[i].b[1])/2],m2:[(W[j].a[0]+W[j].b[0])/2,(W[j].a[1]+W[j].b[1])/2]}}return null});
 ok(E,'Wandecke im Beispielhaus '+JSON.stringify(E&&E.P));
 await werkzeug('messen');{const q=await S(E.P[0]+0.05,E.P[1]+0.05);await p.mouse.move(q[0]-30,q[1]-30);await p.mouse.move(q[0],q[1],{steps:4});await W(120)}
 r=await ev(()=>{const g=document.querySelector('#svg [data-egwinkel]');return g?{w:+g.dataset.egwinkel,t:g.textContent}:null});
 ok(r&&near(r.w,90,0.01)&&/Innen 90\.00° · Aussen 270\.00°/.test(r.t),'Messen über der Wandecke: Innen 90.00° / Aussen 270.00° '+JSON.stringify(r));
 await p.screenshot({path:'/tmp/eingabe-winkel.png'});
 // zwei Wandkanten anklicken
 {const a=await S(...E.m1),b=await S(...E.m2);await p.mouse.click(a[0],a[1]);await W(80);await p.mouse.move(b[0],b[1],{steps:4});await p.mouse.click(b[0],b[1]);await W(200)}
 r=await ev(()=>({g:(document.querySelector('#svg [data-egwinkel2]')||{}).textContent||'',ans:document.querySelector('#ans').textContent}));
 ok(/90\.00°/.test(r.g)&&/Winkel zwischen den Wänden: 90\.00°/.test(r.ans),'Messen: zwei Wandkanten → Winkel 90.00° '+r.g);
 await p.screenshot({path:'/tmp/eingabe-ergebnis.png'});
 await reset();
 /* ---------- 5. LV95 in der Kopfzeile ---------- */
 const hd=async lv=>{await ev(lv=>{CAD.GEL.G().o=null;CAD.M.lv95=lv;CAD.commit()},lv);await W(150);return ev(()=>document.querySelector('#geohd').textContent)};
 let h=await hd({e:1246947,n:2671100});ok(/^LV95 E 2'671'100 \/ N 1'246'947/.test(h),'vertauschte Werte: E/N richtig – '+h);
 h=await hd({e:600000,n:200000});ok(/^LV95 E 2'600'000 \/ N 1'200'000/.test(h),'LV03 → LV95 – '+h);
 await ev(()=>{CAD.GEL.G().o=[1335636,623555];CAD.M.lv95=null;CAD.commit()});await W(150);h=await ev(()=>document.querySelector('#geohd').textContent);
 ok(/ungültig/.test(h)&&!/1'335'636/.test(h),'unbrauchbare Lage nicht als LV95 – '+h);
 await ev(()=>{CAD.GEL.G().o=null;CAD.M.lv95=null;CAD.commit()});
 /* ---------- 6. Aufklappmenüs als Liste ---------- */
 await p.click('#rb [data-lsgal="symbol"]');await W(250);
 r=await ev(()=>{const g=document.querySelector('#lsGal'),i=g.querySelector('.lsgi'),gg=g.querySelector('.lsgg');return{w:g.getBoundingClientRect().width,fd:getComputedStyle(i).flexDirection,gd:getComputedStyle(gg).flexDirection,svg:!!i.querySelector('svg'),txt:i.textContent.trim().slice(0,20)}});
 ok(r.w<=360&&r.fd==='row'&&r.gd==='column'&&r.svg&&r.txt,'Galerie Symbol: Liste untereinander mit Symbol und Text '+JSON.stringify(r));
 await p.screenshot({path:'/tmp/eingabe-galerie.png'});
 await p.keyboard.press('Escape');await W(100);
 await werkzeug('zeichnen');
 r=await ev(()=>{const z=document.querySelector('#topt .zsub'),b=[...z.querySelectorAll('.tpl')];const R=b.map(x=>x.getBoundingClientRect());return{fd:getComputedStyle(z).flexDirection,svg:b.every(x=>x.querySelector('svg')),unter:R.every((q,i)=>i===0||q.top>=R[i-1].bottom-1),n:b.length,t:b.map(x=>x.textContent).join('|')}});
 ok(r.fd==='column'&&r.svg&&r.unter&&r.n>=7&&/Kreis/.test(r.t),'2D-Menü: Linie, Polylinie, Bogen, Kreis … untereinander mit Symbol '+r.t);
 await p.screenshot({path:'/tmp/eingabe-2dmenue.png',clip:{x:box.x,y:box.y,width:320,height:320}});
 await p.click('#topt [data-zt="kreis"]');await W(80);ok(await ev(()=>CAD.zeichnen2d.st.zt==='kreis'&&document.querySelector('#topt [data-zt="kreis"]').classList.contains('on')),'Liste: Kreis anklicken wählt Kreis');
 await reset();
 /* ---------- 7. Befehlszeile ---------- */
 const befehl=async q=>{await p.fill('#cmd',q);await p.click('#go');await W(450);const a=await ev(()=>({ans:document.querySelector('#ans').textContent,tool:CAD.tool,vm:CAD.viewMode,prev:(document.querySelector('#kiPrev')||{style:{}}).style.display}));if(a.prev==='block')await p.click('#kiNo');return a};
 r=await befehl('mach mir es zimmer 4x3 meter');ok(r.tool==='room'&&/4\.00 × 3\.00/.test(r.ans),'«mach mir es zimmer 4x3 meter» → Raum 4 × 3 '+r.ans.slice(9,70));await reset();
 r=await befehl('zeig 3d');ok(r.vm==='d3','«zeig 3d» → 3D');await reset();
 r=await befehl('Kreis Radius 2.5m');ok(r.tool==='zeichnen'&&await ev(()=>CAD.zeichnen2d.st.zt==='kreis')&&/Mittelpunkt/.test(r.ans)&&/2\.5/.test(r.ans),'«Kreis Radius 2.5m» → Werkzeug Kreis '+r.ans.slice(9,80));await reset();
 r=await befehl('hallo wie gehts');ok(/verstehe ich ohne BAUZENTRO noch nicht/.test(r.ans)&&/Beispiele/.test(r.ans)&&!/Ausgeführt/.test(r.ans),'Unbekannt: ehrliche Meldung mit Beispielen');
 const n1=await ev(()=>CAD.M.walls.length);
 r=await befehl('wand vermassen');ok(!/verstehe ich/.test(r.ans)&&r.tool==='sel','fester Befehl «wand vermassen» bleibt wie bisher');
 await ev(()=>{CAD.bauzentro={befehl:async t=>({text:'BAUZENTRO hat «'+t+'» erledigt.'})}});
 r=await befehl('verschiebe das bad nach norden');ok(/BAUZENTRO hat «verschiebe das bad nach norden» erledigt/.test(r.ans),'BAUZENTRO-Betrieb: freier Satz geht an CAD.bauzentro.befehl');
 r=await befehl('raum 4 x 3');ok(r.tool==='room'&&!/BAUZENTRO hat/.test(r.ans),'BAUZENTRO-Betrieb: feste Befehle bleiben lokal');
 await ev(()=>{delete CAD.bauzentro});await reset();
 ok(await ev(n=>CAD.M.walls.length===n,n1),'Befehle: nichts ungefragt geändert');
}catch(e){console.log('FEHLER',e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
