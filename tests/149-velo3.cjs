// mod:velo3 – Veloabstellplatz mit Typwahl, Reihe per Ziehen, Anzahl im Nachweis; BNO Spiel-/Grünfläche nur wenn geregelt (MFH); Zeichenraster nach Massstab
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m);console.log('FEHLER',m)}else console.log('ok',m)};
const S=async q=>p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const klick=async q=>{const [x,y]=await S(q);await p.mouse.move(x-3,y-3);await p.mouse.move(x,y);await p.mouse.click(x,y);await p.waitForTimeout(80)};
const zieh=async(a,b)=>{const [x0,y0]=await S(a),[x1,y1]=await S(b);await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move((x0+x1)/2,(y0+y1)/2,{steps:4});await p.mouse.move(x1,y1,{steps:4});await p.mouse.up();await p.waitForTimeout(150)};
const zoom=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
const velos=()=>p.evaluate(()=>CAD.M.symb.filter(s=>s.s==='velo').map(s=>({id:s.id,vt:s.vt,n:s.n,p:s.p,rot:s.rot||0,a:s.a})));
const near=(a,b,t=.01)=>Math.abs(a-b)<t;
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');
// ---------- 1. Veloabstellplatz ----------
await p.click('#ssel [data-s="100"]');await p.keyboard.press('y');await p.waitForTimeout(200);
await zoom(25,3,40);
await p.click('#topt [data-zsym="velo"]');await p.waitForTimeout(150);
ok(await p.locator('#props [data-vt]').count()===7,'Typwahl mit 7 Typen (Bildchen)');
ok(await p.locator('#props [data-vt] svg').count()===7,'jeder Typ mit Bildchen');
// Rack einseitig 90°: Reihe 3.00 m ziehen → (3.00 − 2×0.35)/0.45 + 1 = 6 Velo
await zieh([20,3],[23,3]);
let v=await velos();ok(v.length===1&&v[0].vt==='r90'&&v[0].n===6,'Ziehen 3.00 m → 6 Velo Rack 90° '+JSON.stringify(v));
let sz=await p.evaluate(id=>CAD.velo3.size(CAD.findAny(id)),v[0].id);ok(near(sz[0],.35*2+5*.45,.001)&&near(sz[1],1.9,.001),'Rack 90°: 6 × 450 + Rand 350, Tiefe 1900 → '+sz);
ok(await p.evaluate(()=>[...document.querySelectorAll('#svg text')].some(t=>t.textContent==='6 Velo · Rack 90°')),'Beschriftung «6 Velo · Rack 90°»');
// Reihe an der Nordwand des Bads (Innenkante y 7.8325): richtet sich aus
await zoom(4.95,6.4,110);
await zieh([4.1,7.55],[5.8,7.55]);
v=await velos();let w=v[1];ok(w&&w.n===3&&(w.rot===180||w.rot===0),'an der Wand: 1.70 m → 3 Velo, ausgerichtet '+JSON.stringify(w));
sz=await p.evaluate(id=>CAD.velo3.size(CAD.findAny(id)),w.id);
ok(w&&near(Math.abs(w.p[1]-7.8325),sz[1]/2,.003),'Rückseite an der Wandkante ('+w.p[1]+')');
// Klick ohne Ziehen: Typ Karussell gewählt → 12 Velo
await p.click('#props [data-vt="kar"]');await p.waitForTimeout(150);
await zoom(25,3,40);await klick([28,8]);
v=await velos();ok(v[2]&&v[2].vt==='kar'&&v[2].n===12,'Karussell: Klick setzt 12 Velo');
sz=await p.evaluate(id=>CAD.velo3.size(CAD.findAny(id)),v[2].id);ok(near(sz[0],4)&&near(sz[1],4),'Karussell Platzbedarf 4.00 m');
// Gesetztes Element anwählen und Typ/Anzahl rechts ändern
await p.keyboard.press('Escape');await p.keyboard.press('v');await p.waitForTimeout(100);
await p.evaluate(id=>CAD.select(id),v[0].id);await p.waitForTimeout(150);
await p.click('#props [data-vt="etage"]');await p.waitForTimeout(150);
let e=await p.evaluate(id=>CAD.findAny(id),v[0].id);ok(e.vt==='etage'&&e.n===16,'Typ Etage: 16 Velo');
sz=await p.evaluate(id=>CAD.velo3.size(CAD.findAny(id)),v[0].id);ok(near(sz[1],4.4,.001),'Etage Tiefe 2200 + Ausziehbereich 2200');
await p.fill('#props [data-vn]','10');await p.press('#props [data-vn]','Tab');await p.waitForTimeout(150);
e=await p.evaluate(id=>CAD.findAny(id),v[0].id);ok(e.n===10,'Anzahl 10 eingetippt');
const chk=await p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}));
const lvh=await p.evaluate(()=>CAD.lvOf('EG').h);
const et=chk.find(c=>/Etage zweistöckig: Raum zu niedrig/.test(c[1]));ok(lvh-.3<2.75?!!et&&et[2]===v[0].id:!et,'Prüfung Raumhöhe Etage mind. 2.75 m (EG '+lvh+') '+(et&&et[1]));
// alle Typen einmal: Grösse plausibel
const all=await p.evaluate(()=>Object.keys(CAD.velo3.VT).map(vt=>[vt,CAD.velo3.size({vt,n:CAD.velo3.VT[vt].def})]));
const SOLL={r90:[.35*2+5*.45,1.9],r180:[.35*2+5*.45+.225,3.2],r45:[1.687+5*.55,1.4],etage:[.6+7*.45,4.4],kar:[4,4],haken:[.7+5*.35,1.1],ebox:[1.48,.45]};
for(const [vt,s] of all)ok(near(s[0],SOLL[vt][0],.002)&&near(s[1],SOLL[vt][1],.002),'Grösse '+vt+' '+s.map(x=>x.toFixed(3)));
// Nachweis: Veloplätze aus dem Modell
const nv=await p.evaluate(()=>{CAD.M.pruef=Object.assign(CAD.M.pruef||{},{typ:'mfh'});/* Velos nur beim MFH (Christian 21.12.2026) */const L=CAD.NW.bePruef();return(L.find(x=>x.k==='velo')||{}).t});
const cnt=await p.evaluate(()=>CAD.velo3.count().n);ok(cnt===10+3+12&&/im Modell 25/.test(nv),'Nachweis Veloplätze aus dem Modell: '+nv);
// Bilder 1:100 und 1:50 mit allen Typen
await p.evaluate(()=>{const M=CAD.M,VT=CAD.velo3.VT;let x=40;for(const vt of Object.keys(VT)){const n=VT[vt].def,s=CAD.velo3.size({vt,n});M.symb.push({id:'ZSV'+vt,lv:M.cur,s:'velo',p:[x+s[0]/2,0],rot:0,vt,n});x+=s[0]+1.5}CAD.commit();CAD.select(null)});
console.log('checks velo',JSON.stringify(await p.evaluate(()=>{const ids=new Set(CAD.M.symb.filter(s=>s.s==='velo').map(s=>s.id));return CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>ids.has(c[2])||(Array.isArray(c[2])&&c[2].some(i=>ids.has(i))))})));
await p.click('#ssel [data-s="100"]');await zoom(53,0,26);await p.waitForTimeout(250);await p.screenshot({path:'/tmp/velo3-100.png'});
await p.click('#ssel [data-s="50"]');await zoom(46,0,62);await p.waitForTimeout(250);await p.screenshot({path:'/tmp/velo3-50.png'});
await zoom(62,0,62);await p.waitForTimeout(150);await p.screenshot({path:'/tmp/velo3-50b.png'});
// ---------- 2. BNO: Spielfläche nur MFH, Grünfläche nur wenn geregelt ----------
const be=async()=>p.evaluate(()=>{const L=CAD.NW.bePruef();return{spiel:L.find(x=>x.k==='spiel'),gruen:L.find(x=>x.k==='gruen')}});
await p.evaluate(()=>{CAD.M.pruef=Object.assign(CAD.M.pruef||{},{gem:'rudolfstetten',zone:'W2',typ:'efh'});CAD.commit()});
let r=await be();ok(!r.spiel,'EFH: kein Hinweis Spielfläche');ok(!!r.gruen,'Rudolfstetten regelt Grünfläche → Hinweis');
await p.evaluate(()=>{CAD.M.pruef.typ='mfh';CAD.commit()});r=await be();ok(!!r.spiel&&/Mehrfamilienhaus/.test(r.spiel.t),'MFH: Spielfläche 15 % aGF '+(r.spiel&&r.spiel.t));
await p.evaluate(()=>{CAD.M.pruef.gem='berikon';CAD.commit()});r=await be();ok(!r.spiel&&!r.gruen,'Gemeinde ohne Regel: weder Spiel- noch Grünfläche');
await p.evaluate(()=>{CAD.M.pruef.gem='rudolfstetten';delete CAD.M.pruef.typ;CAD.commit()});
r=await be();console.log('gruen',r.gruen&&r.gruen.t);ok(r.gruen&&(/im Modell/.test(r.gruen.t)||/Parzelle fehlt/.test(r.gruen.t)),'Grünfläche aus dem Modell gerechnet oder Parzelle fehlt');
const tx=await p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).map(x=>x[1]).filter(t=>/Baueingabe/.test(t)));
ok(!tx.some(t=>/Wert rechts unter «Nachweise» eintragen/.test(t)),'kein «Wert rechts eintragen» mehr');
// ---------- 3. Zeichenraster nach Massstab ----------
await p.keyboard.press('Escape');await p.click('#ssel [data-s="100"]');await p.keyboard.press('l');await p.waitForTimeout(150);
const pick=async(scale,s,a,b)=>{await p.click(`#ssel [data-s="${scale}"]`);await zoom(a[0],a[1],s);await p.waitForTimeout(100);await klick(a);await klick(b);await p.waitForTimeout(100);return p.evaluate(()=>{const z=CAD.M.zeich[CAD.M.zeich.length-1];return z&&z.pts})};
const onG=(v,g)=>Math.abs(v/g-Math.round(v/g))<1e-6;
let pts=await pick(100,40,[30.1234,-10.4567],[32.0371,-9.1113]);ok(pts&&pts.flat().every(v=>onG(v,.005))&&!pts.flat().every(v=>onG(v,.05)),'1:100 grob gezoomt: Punkte auf 0.5 cm '+JSON.stringify(pts));
pts=await pick(50,600,[30.1234,-12.4567],[30.6371,-12.1113]);ok(pts&&pts.flat().every(v=>onG(v,.005)),'1:50 stark gezoomt: weiterhin 0.5 cm (nicht 1 mm) '+JSON.stringify(pts));
pts=await pick(20,600,[30.1234,-14.4567],[30.6371,-14.1113]);ok(pts&&pts.flat().every(v=>onG(v,.001))&&!pts.flat().every(v=>onG(v,.005)),'1:20 Detail: 1 mm '+JSON.stringify(pts));
ok(await p.evaluate(()=>{CAD.setScale&&CAD.setScale(100);return CAD.gs()})===.005,'gs() 0.5 cm bei 1:100');
await p.click('#ssel [data-s="100"]');await p.keyboard.press('Escape');
await p.evaluate(()=>CAD.select(null));await zoom(53,0,26);await p.waitForTimeout(200);await p.screenshot({path:'/tmp/velo3-ergebnis.png'});
console.log('errs',errs);await zu()})();
