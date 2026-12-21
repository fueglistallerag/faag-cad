// mod:unterlage3 – Geometerplan als Basis, grosse Unterlagen ohne Hänger, Zoom/Alles zeigen, an Linie ausrichten, Einpassen
// mit 2 Punkten, Baulinie mit Live-Prüfung, Start-Hinweis. Echt geklickt.
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
const GEN=require('./fixtures/geometer-lv95.gen.cjs');const {ulMenu}=require('./ul-hilfe.cjs');
const FX=f=>path.join(__dirname,'fixtures',f);
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,m)=>{if(!c)errs.push('FEHLER: '+m);console.log((c?'ok  ':'NEIN')+' '+m)};
 const ev=(f,a)=>p.evaluate(f,a);
 const scr=m=>ev(m=>{const s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},m);
 const lang=()=>ev(()=>{const L=window.__lt||[];window.__lt=[];return L.length?Math.max(...L):0});
 const lt=()=>ev(()=>{window.__lt=[];if(window.__lto)return;window.__lto=new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lt.push(Math.round(e.duration))});window.__lto.observe({entryTypes:['longtask']})});
 // Leinwand des Geometerplans auf Inhalt prüfen (Bild ist da und nicht leer)
 const bildDa=()=>ev(()=>!!document.querySelector('#svg image[data-ul3]'));
 try{
 // ---------- 6) Start-Hinweis im leeren Projekt
 await p.selectOption('#proj','leer');await p.waitForTimeout(400);
 ok(await p.isVisible('#ul3start'),'leeres Projekt: Start-Hinweis sichtbar');
 const st=await p.textContent('#ul3start');ok(/Lage \/ Adresse/.test(st)&&/Geometerplan \(DWG\/DXF\) laden/.test(st)&&/An Linie ausrichten/.test(st),'Hinweis nennt Lage, Geometerplan, ausrichten');
 ok(await ev(()=>document.querySelector('#ul3start [data-ul3s="aus"]').disabled),'«An Linie ausrichten» erst mit Basis');
 // ---------- 3) Geometer-DXF in LV95 über den Knopf im Hinweis
 await lt();
 {const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('#ul3start [data-ul3s="geo"]')]);await f.setFiles(FX('geometer-lv95.dxf'))}
 await p.waitForSelector('#cfFrage [data-f="ok"]',{timeout:20000});
 ok(/Projektnullpunkt/.test(await p.textContent('#cfFrage'))&&/Parzelle/.test(await p.textContent('#cfFrage')),'ohne Georeferenz: Projektnullpunkt aus der Parzelle vorgeschlagen');
 await p.click('#cfFrage [data-f="ok"]');await p.waitForTimeout(500);
 const g=await ev(()=>({ok:CAD.geo.ok,E:CAD.geo.E,N:CAD.geo.N,u:(()=>{const u=UNTERLAGE.cur();return{g3:!!u.g3,lv95:u.g3&&u.g3.lv95,s:u.s,kat:Object.fromEntries(Object.entries(u.dxf.layers).map(([k,l])=>[k,l.kat]))}})()}));
 console.log(JSON.stringify(g));
 ok(g.ok&&Math.abs(g.E-GEN.C0[0])<.5&&Math.abs(g.N-GEN.C0[1])<.5,'Georeferenz = Mitte der Parzelle 4793 (E '+g.E+' / N '+g.N+')');
 ok(g.u.g3&&g.u.lv95&&g.u.s===1,'Unterlage als Geometerplan, LV95, Einheit m');
 ok(g.u.kat['01211']==='geb'&&g.u.kat['01611']==='parz'&&g.u.kat['01651']==='gp'&&g.u.kat['01619']==='nr'&&g.u.kat['01131']==='fix'&&g.u.kat['01221']==='bb'&&g.u.kat['Hoehenkurven']==='hk','AV-Layer zugeordnet (Gebäude, Grenze, Grenzpunkt, Nummer, Fixpunkt, Bodenbedeckung, Höhen)');
 // Parzellenmitte liegt im Modell bei 0/0, Ecke der Parzelle lagerichtig
 const ecke=await ev(c=>{const u=UNTERLAGE.cur(),E=[c[0]+15*Math.cos(c[2])+12*Math.sin(c[2]),c[1]+15*Math.sin(c[2])-12*Math.cos(c[2])],f=[E[0]-u.g3.o[0],E[1]-u.g3.o[1]];return{m:UNTERLAGE.F2M(u,f),loc:CAD.geo.toLoc(E)}},[GEN.C0[0],GEN.C0[1],GEN.A]);
 ok(Math.hypot(ecke.m[0]-ecke.loc[0],ecke.m[1]-ecke.loc[1])<.01,'Grenzpunkt liegt genau auf seiner LV95-Koordinate');
 // Georeferenz nachträglich ändern (z. B. Adresse): Geometerplan wandert mit
 const ecke2=await ev(c=>{CAD.geo.set({E:CAD.geo.E+37.5,N:CAD.geo.N-12.25});CAD.refresh();const u=UNTERLAGE.cur(),E=[c[0]+15*Math.cos(c[2])+12*Math.sin(c[2]),c[1]+15*Math.sin(c[2])-12*Math.cos(c[2])],f=[E[0]-u.g3.o[0],E[1]-u.g3.o[1]];return{m:UNTERLAGE.F2M(u,f),loc:CAD.geo.toLoc(E)}},[GEN.C0[0],GEN.C0[1],GEN.A]);
 ok(Math.hypot(ecke2.m[0]-ecke2.loc[0],ecke2.m[1]-ecke2.loc[1])<.01,'nach Änderung der Georeferenz liegt der Grenzpunkt wieder auf seiner Koordinate');
 await ev(()=>{CAD.geo.set({E:CAD.geo.E-37.5,N:CAD.geo.N+12.25});CAD.refresh()});
 await p.waitForFunction(()=>!!document.querySelector('#svg image[data-ul3]'),null,{timeout:10000});ok(await bildDa(),'Geometerplan gezeichnet (Bild in Bildschirmauflösung)');
 ok(/Geometerplan/.test(await p.textContent('#ulp'))&&/Gebäude/.test(await p.textContent('#ulp'))&&/Parzellengrenze/.test(await p.textContent('#ulp')),'Feld links: Geometerplan mit Arten statt «nicht zugeordnet»');
 ok(!await p.$('#ulp [data-u="erk"]'),'kein «Wände erkennen» beim Geometerplan');
 // ---------- 2) Zoom-Grenzen und Alles zeigen
 const r=await ev(()=>{const b=CAD.svg.getBoundingClientRect();return[b.left+b.width/2+100,b.top+b.height/2]});
 await p.mouse.move(r[0],r[1]);for(let i=0;i<40;i++){await p.mouse.wheel(0,400);await p.waitForTimeout(15)}
 const s1=await ev(()=>CAD.pv.s);ok(s1<4,'weit hinauszoomen geht (Massstab '+s1.toFixed(3)+' px/m < 4)');
 for(let i=0;i<2;i++){await p.mouse.wheel(0,-400);await p.waitForTimeout(15)}
 const s2=await ev(()=>CAD.pv.s);ok(s2>s1*1.5&&s2<20,'wieder hineinzoomen ohne Sprung ('+s2.toFixed(3)+')');
 for(let i=0;i<60;i++){await p.mouse.wheel(0,-400);await p.waitForTimeout(5)}
 ok(await ev(()=>CAD.pv.s)>200,'weit hineinzoomen geht');
 await p.mouse.click(r[0]-400,r[1]-150);await p.keyboard.press('Home');await p.waitForTimeout(300);
 const box=await ev(()=>{const u=UNTERLAGE.cur(),b=UNTERLAGE.modelBox(u),sv=CAD.svg,a=CAD.W2S([b[0],b[1]]),c=CAD.W2S([b[2],b[3]]);return{a,c,W:sv.clientWidth,H:sv.clientHeight}});
console.log(JSON.stringify(box),await ev(()=>[CAD.pv.s,CAD.blatt,CAD.viewMode,document.activeElement.id,document.querySelector('#ans').textContent]));
 ok(await ev(()=>{const e=CAD.extents(CAD.M.cur);if(!e){const u=UNTERLAGE.cur(),b=UNTERLAGE.modelBox(u),A=CAD.W2S([b[0],b[1]]),B=CAD.W2S([b[2],b[3]]),W=CAD.svg.clientWidth,H=CAD.svg.clientHeight;return Math.min(A[0],B[0])>=-2&&Math.max(A[0],B[0])<=W+2&&Math.min(A[1],B[1])>=-2&&Math.max(A[1],B[1])<=H+2}const a=CAD.W2S([e[0],e[1]]),c=CAD.W2S([e[2],e[3]]);return Math.abs(c[0]-a[0])>CAD.svg.clientWidth*.4||Math.abs(c[1]-a[1])>CAD.svg.clientHeight*.4}),'Pos1 «Alles zeigen»: leeres Geschoss → ganzer Geometerplan, sonst das Gebäude gross (mod:fassade4)');
 {const R=await ev(()=>{const b=CAD.svg.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]});await p.mouse.move(R[0],R[1]);await p.mouse.click(R[0],R[1],{button:"right"});await p.waitForSelector('#kxMenu',{timeout:5000});await p.locator('#kxMenu .it',{hasText:'Alles zeigen (mit Unterlagen)'}).first().click();await p.waitForTimeout(300)}
 {const box=await ev(()=>{const u=UNTERLAGE.cur(),b=UNTERLAGE.modelBox(u),sv=CAD.svg,a=CAD.W2S([b[0],b[1]]),c=CAD.W2S([b[2],b[3]]);return{a,c,W:sv.clientWidth,H:sv.clientHeight}});
 ok(Math.min(box.a[0],box.c[0])>=-2&&Math.max(box.a[0],box.c[0])<=box.W+2&&Math.min(box.a[1],box.c[1])>=-2&&Math.max(box.a[1],box.c[1])<=box.H+2,'Rechtsklick «Alles zeigen (mit Unterlagen)» zeigt den ganzen Geometerplan')}
 // ---------- 5) An Linie ausrichten: Parzellengrenze (25°) → waagrecht
 ok(!await ev(()=>document.querySelector('#ul3start [data-ul3s="aus"]').disabled),'mit Basis: «An Linie ausrichten» frei');
 await p.click('#ul3start [data-ul3s="aus"]');await p.waitForTimeout(150);ok(await p.isVisible('#ul3hint'),'Hinweis «Linie anklicken» unten');
 // Südgrenze der Parzelle 4793: Mitte = lokal R(0,-12)
 const ms=await ev(()=>{const a=25*Math.PI/180;return[12*Math.sin(a),-12*Math.cos(a)]});
 {const zz=await ev(()=>CAD.pv.s);if(zz<8){await ev(()=>{CAD.pv.s=12;CAD.pv.cx=0;CAD.pv.cy=0;CAD.renderPlan()})}}
 {const s=await scr([ms[0]+2*Math.cos(25*Math.PI/180),ms[1]+2*Math.sin(25*Math.PI/180)]);await p.mouse.click(s[0],s[1])}await p.waitForTimeout(200);
 ok(await ev(()=>!!document.querySelector('[data-ul3lin]')),'Linie gewählt (markiert)');
 await p.click('#ul3hint [data-ul3="wa"]');await p.waitForTimeout(400);
 const rot=await ev(()=>({rot:CAD.geo.rot,m:(()=>{const u=UNTERLAGE.cur(),c=[2663100,1246200],a=25*Math.PI/180,E1=[c[0]-15*Math.cos(a)+12*Math.sin(a),c[1]-15*Math.sin(a)-12*Math.cos(a)],E2=[c[0]+15*Math.cos(a)+12*Math.sin(a),c[1]+15*Math.sin(a)-12*Math.cos(a)];return[UNTERLAGE.F2M(u,[E1[0]-u.g3.o[0],E1[1]-u.g3.o[1]]),UNTERLAGE.F2M(u,[E2[0]-u.g3.o[0],E2[1]-u.g3.o[1]])]})(),ans:document.querySelector('#ans').textContent}));
 console.log(JSON.stringify(rot));
 ok(Math.abs(rot.rot-25)<.01,'Projektnorden folgt: M.gel.rot = 25°');
 ok(Math.abs(rot.m[0][1]-rot.m[1][1])<.01,'Parzellengrenze liegt jetzt waagrecht im Plan');
 ok(/Ausgerichtet/.test(rot.ans),'Meldung «Ausgerichtet …»');
 ok(!await p.isVisible('#ul3start'),'Start-Hinweis verschwindet, sobald die Basis steht');
 // ---------- 7) Linie der Unterlage als Abstandslinie (3.70 m), Wand zu nah → Prüfung
 const uf=await ev(()=>{const u=UNTERLAGE.cur(),c=[2663100,1246200],a=25*Math.PI/180,E=[c[0]+10*Math.cos(a)-9*Math.sin(a),c[1]+10*Math.sin(a)+9*Math.cos(a)];return UNTERLAGE.F2M(u,[E[0]-u.g3.o[0],E[1]-u.g3.o[1]])});
 await ev(()=>{CAD.pv.s=20;CAD.pv.cx=0;CAD.pv.cy=4;CAD.renderPlan()});await p.waitForTimeout(200);
 {const s=await scr(uf);await p.mouse.move(s[0],s[1]);await p.mouse.click(s[0],s[1],{button:'right'})}
 await p.waitForSelector('#kxMenu',{timeout:5000});
 const mt=await p.$$eval('#kxMenu .it',a=>a.map(x=>x.textContent));console.log(mt.join(' | '));
 ok(mt.some(t=>/Alles zeigen \(mit Unterlagen\)/.test(t)),'Rechtsklick: «Alles zeigen (mit Unterlagen)»');
 ok(mt.some(t=>/Einpassen mit 2 Punkten/.test(t))&&mt.some(t=>/Auf Koordinaten setzen/.test(t)),'Rechtsklick: Einpassen mit 2 Punkten, Auf Koordinaten setzen');
 await p.locator('#kxMenu .it',{hasText:'als Baulinie'}).first().click();
 await p.waitForSelector('#cfFrage input');ok(await p.inputValue('#cfFrage input')==='3.70','Abstand vorgeschlagen 3.70 m');
 await p.click('#cfFrage [data-f="ok"]');await p.waitForTimeout(300);
 const bl=await ev(()=>CAD.M.baul);ok(bl&&bl.length===1&&bl[0].d===3.7&&Math.abs(bl[0].p[0][1]-bl[0].p[1][1])<.02,'Abstandslinie übernommen (waagrecht, 3.70 m)');
 ok(await ev(()=>!!document.querySelector('[data-baul]')),'Abstandslinie im Plan');
 // Wand zeichnen, die zu nah an der Linie liegt
 await p.click('[data-t="wall"]');await p.waitForTimeout(150);
 const yl=bl[0].p[0][1],xa=bl[0].p[0][0]+15;
 for(const q of [[xa,yl-6],[xa+5,yl-6],[xa+5,yl-1.5]]){const s=await scr(q);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(120)}
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 const chk=await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Abstandslinie/.test(c[1])));console.log(JSON.stringify(chk));
 ok(await ev(()=>CAD.M.walls.length)>=2,'Wände gezeichnet');
 ok(chk.length===1&&chk[0][0]==='f'&&/verlangt sind 3\.70 m/.test(chk[0][1]),'Prüfung in Alltagssprache: zu nah an der Abstandslinie');
 ok(await ev(()=>!!document.querySelector('[data-baulmass="zu"]')),'Mass zur Linie rot im Plan');
 await p.screenshot({path:'/tmp/unterlage3-ergebnis.png'});
 // ---------- 4) PDF A0 1:500: Massstab, Einpassen mit 2 Punkten
 GEN.pdfA0('/tmp/ul3-a0.pdf');
 await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);await lt();
 {const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles('/tmp/ul3-a0.pdf')}
 await p.waitForFunction(()=>UNTERLAGE.cur()&&UNTERLAGE.cur().kind==='img'&&UNTERLAGE.cur().img&&UNTERLAGE.cur().img.src,null,{timeout:90000});await p.waitForTimeout(1500);
 const pu=await ev(()=>{const u=UNTERLAGE.cur();return{msst:u.msst,src:u.calSrc,w:u.img.w,h:u.img.h,b:UNTERLAGE.modelBox(u)}});console.log(JSON.stringify(pu));
 ok(pu.msst===500,'PDF: Massstab 1:500 aus dem Plan gelesen');
 ok(Math.abs((pu.b[3]-pu.b[1])-594.5)<3,'A0 hoch 1:500 = 594 m Höhe im Modell (nicht riesig, nicht 1:50) – '+(pu.b[3]-pu.b[1]).toFixed(1)+' m');
 ok(Math.max(pu.w,pu.h)<=3000,'PDF nur in Bildschirmauflösung gezeichnet ('+pu.w+' × '+pu.h+' px)');
 const lpdf=await lang();ok(lpdf<200,'PDF A0 laden und Wände erkennen ohne Hänger (Erkennung im Worker, längster Block '+lpdf+' ms)');
 // Einpassen mit 2 Punkten: zwei Punkte der Unterlage auf zwei Punkte im Modell
 const pdfU=await ev(()=>UNTERLAGE.cur().id),s0pdf=await ev(()=>UNTERLAGE.cur().s);
 await ev(()=>{CAD.pv.s=1.5;CAD.pv.cx=UNTERLAGE.modelBox(UNTERLAGE.cur())[0]+300;CAD.pv.cy=UNTERLAGE.modelBox(UNTERLAGE.cur())[1]+300;CAD.renderPlan()});
 await p.click('[data-t="sel"]');await p.waitForTimeout(150);
 await ulMenu(p,'Einpassen mit 2 Punkten');
 ok(await p.isVisible('#ul3hint')&&/Punkt in der Unterlage/.test(await p.textContent('#ul3hint')),'Einpassen: Hinweis Schritt 1');
 const A1=await ev(()=>{const b=UNTERLAGE.modelBox(UNTERLAGE.cur());return[b[0]+250,b[1]+250]}),B1=[A1[0]+40,A1[1]-30],A2=[A1[0]+100,A1[1]+60],B2=[B1[0]+50,B1[1]+80];
 // Ziel: Strecke 100 m (A1→A2 ≈ 116.6 m) auf neue Länge, gedreht
 for(const q of [A1,B1,A2,B2]){const s=await scr(q);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(120)}
 const fz=await ev(([id,a1,a2,b1,b2])=>{const u=Object.values(UNTERLAGE.UL).flat().find(x=>x.id===id);return{ans:document.querySelector('#ans').textContent,mode:!!CAD.ul3.MODE}},[pdfU,A1,A2,B1,B2]);
 ok(!fz.mode&&/eingepasst/.test(fz.ans),'Einpassen mit 2 Punkten ausgeführt ('+fz.ans.slice(0,80)+')');
 const pz=await ev(([id,a1,a2,b1,b2])=>{const u=Object.values(UNTERLAGE.UL).flat().find(x=>x.id===id);return{s:u.s,msst:u.msst}},[pdfU,A1,A2,B1,B2]);
 const k=Math.hypot(B2[0]-B1[0],B2[1]-B1[1])/Math.hypot(A2[0]-A1[0],A2[1]-A1[1]);ok(Math.abs(pz.s/s0pdf/k-1)<.1,'Massstab nach dem Einpassen stimmt (×'+(pz.s/s0pdf).toFixed(3)+' statt ×'+k.toFixed(3)+')');
 // ---------- 1) grosse DXF (200 000 Linien): nie > 200 ms am Stück, Fortschritt
 GEN.gross('/tmp/ul3-gross.dxf',200000);const sz=fs.statSync('/tmp/ul3-gross.dxf').size;
 await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);await lt();const t0=Date.now();
 {const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles('/tmp/ul3-gross.dxf')}
 await p.waitForSelector('#ul3prog',{timeout:10000});ok(/Lese/.test(await p.textContent('#ul3prog'))&&await p.isVisible('#ul3prog button'),'Fortschritt mit «Abbrechen» ('+(sz/1e6).toFixed(1)+' MB)');
 // während des Lesens bleibt die Seite bedienbar: Zoom per Rad
 const sA=await ev(()=>CAD.pv.s);await p.mouse.move(r[0],r[1]);await p.mouse.wheel(0,-200);await p.waitForTimeout(50);ok(await ev(()=>CAD.pv.s)!==sA,'während des Lesens zoomt der Plan');
 await p.waitForFunction(()=>!document.querySelector('#ul3prog'),null,{timeout:120000});
 await p.waitForFunction(()=>{const u=UNTERLAGE.cur();return u&&u.g3&&u.g3.ne>=199000&&document.querySelector('#svg image[data-ul3="'+u.id+'"]')},null,{timeout:60000});
 const tl=Date.now()-t0,lmax=await lang();console.log('gross: Ladezeit',tl,'ms, längster Block',lmax,'ms');
 ok(lmax<200,'Hauptthread nie > 200 ms am Stück beim Laden und Zeichnen (längster Block '+lmax+' ms)');
 // zoomen/verschieben mit dem grossen Plan: kein Block > 200 ms
 await lt();for(let i=0;i<10;i++){await p.mouse.wheel(0,i<5?300:-300);await p.waitForTimeout(40)}await p.waitForTimeout(1500);
 const lz=await lang();ok(lz<200,'Zoomen mit 200 000 Linien ohne Hänger (längster Block '+lz+' ms)');
 // Abbrechen
 GEN.gross('/tmp/ul3-gross2.dxf',700000);
 {const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles('/tmp/ul3-gross2.dxf')}
 await p.waitForSelector('#ul3prog button',{timeout:10000});await p.click('#ul3prog button');
 await p.waitForFunction(()=>!document.querySelector('#ul3prog'),null,{timeout:20000});ok(/abgebrochen/.test(await p.textContent('#ans')),'Abbrechen wirkt');
 // ---------- 1) Start mit gespeicherter grosser Unterlage: sofort bedienbar, Plan kommt verzögert
 const nUL=await ev(()=>Object.values(UNTERLAGE.UL).flat().length);
 await p.reload();await lt().catch(()=>{});const t1=Date.now();
 await p.waitForFunction(()=>window.CAD&&CAD.M&&document.querySelector('#svg'),null,{timeout:20000});const tStart=Date.now()-t1;
 await lt();
 await p.waitForFunction(()=>Object.values(UNTERLAGE.UL).flat().filter(u=>u.g3).every(u=>CAD.ul3.DATA[u.id]),null,{timeout:30000});
 ok(await ev(()=>Object.values(UNTERLAGE.UL).flat().length)===nUL,'nach dem Neuladen: alle Unterlagen wieder da');
 await p.waitForTimeout(1500);const ls=await lang();console.log('Start',tStart,'ms, längster Block danach',ls);
 ok(ls<200,'Nachladen des grossen Plans nach dem Start ohne Hänger (längster Block '+ls+' ms)');
 ok(await ev(()=>Math.abs(CAD.geo.rot-25)<.01&&CAD.M.baul.length===1),'Projektnorden und Abstandslinie gespeichert');
  // Unterlagen gehören zum Projekt: im leeren Blatt ist der Geometerplan weg, Rückgängig bringt ihn mit dem Projekt zurück
 {const n0=await ev(()=>Object.values(UNTERLAGE.UL).flat().length);await p.selectOption('#proj','leer');await p.waitForTimeout(200);
  const n1=await ev(()=>Object.values(UNTERLAGE.UL).flat().length);ok(n0>0&&n1===0,'neues leeres Blatt ohne die Unterlage des anderen Projekts ('+n0+' → '+n1+')');
  await p.keyboard.press('Control+z');await p.waitForTimeout(200);const n2=await ev(()=>Object.values(UNTERLAGE.UL).flat().length);ok(n2===n0,'Ctrl+Z: Projekt mit seiner Unterlage zurück ('+n2+')')}
}catch(e){errs.push('FEHLER Ausnahme: '+e.message);console.log(e)}
 console.log('errs',errs);await zu();process.exit(errs.length?1:0)})();
