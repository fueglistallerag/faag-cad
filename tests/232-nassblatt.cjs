// Nasszellenblatt nach der Kontrolle vom 25.12.2026: Spülkasten ganz in der Vorwand, Rinne an der Wand von Wand bis Glas und einstellbar, Wände in ganzer
// Stärke plus 15 cm, Platten und Ausstattung auch auf Blättern von früher. Erfundenes Bad im Beispielhaus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const nz=()=>p.click('#pbtree [data-g="pl"] [data-pb="nz:"]'),blatt=()=>p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().nz);
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,tx,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false};const b=C.SYMB.geoS(e).box;e.p=[tx-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e);return e};
 setz('ZS1','wc',x1,y0+1.1);setz('ZS2','lavabo',x1,y0+1.8);setz('ZS3','dusche',x1,y1-.45);C.commit();
 C.vorwandstd.anstellen(C.M.symb.find(e=>e.id==='ZS1'));C.commit();
 // Stand wie auf einem alten Blatt: WC 5 cm zu tief, keine Platten, keine Ausstattung
 const e=C.M.symb.find(e=>e.id==='ZS1'),x=C.vorwandstd.vorwandVon(e);e.p=[e.p[0]-x.F.n[0]*.05,e.p[1]-x.F.n[1]*.05];C.commit()});
const hb=()=>p.evaluate(()=>CAD.vorwandstd.vorwandVon(CAD.M.symb.find(e=>e.id==='ZS1')).L.hb);
ok(Math.abs(await hb()+.05)<.001&&await p.evaluate(()=>{CAD.checks();return CAD.CHK.some(c=>/WC-Spülkasten steckt 5 cm im Mauerwerk/.test(c[1]))}),'zu tiefes WC wird gemeldet');
// Zeichnung von früher öffnen: Spülkasten steht danach in der Vorwand (auch im Grundriss 1:50), mit Meldung und nur einmal
const alt=await p.evaluate(()=>CAD.snap());
await p.evaluate(s=>{const m=JSON.parse(s);delete m.wcv;CAD.setModel(m);CAD.commit()},alt);
ok(Math.abs(await hb())<.001,'beim Öffnen in die Vorwand gestellt');
ok(await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(q=>q.id==='ZS1'),x=C.vorwandstd.vorwandVon(e);C.checks();return C.raumname.einTiefe(e)<=x.v.vw.d+.001&&!C.CHK.some(c=>/WC-Spülkasten steckt/.test(c[1]))}),'kein Teil im Mauerwerk, kein Hinweis mehr');
await p.waitForFunction(()=>/Ein WC mit dem Spülkasten in die Vorwand gestellt/.test(document.body.textContent));ok(true,'Meldung beim Öffnen');
// Glaswand der Dusche: beim Öffnen an die offene Seite, danach nur noch ein Hinweis mit «Beheben»
{const g=await p.evaluate(s=>{const C=CAD,D=()=>C.M.symb.find(e=>e.id==='ZS3'),an=()=>C.ausst.glasAnWand(D());const o=[];
 for(const mir of [false,true]){for(const w of [1,2]){const m=JSON.parse(s);m.wcv=w;m.store.symb.find(e=>e.id==='ZS3').mir=mir;C.setModel(m);C.commit();C.checks();const k=C.CHK.find(c=>/Glaswand der Dusche steht an der Wand/.test(c[1]));const vor=an(),p0=D().p.join();if(k){C.hgFix.find(q=>q[0].test(k[1]))[2](k);C.commit()}o.push({mir,w,vor,k:!!k,nach:an(),p:p0===D().p.join()})}}return o},alt);
ok(g.every(q=>!q.nach&&q.p)&&g.filter(q=>q.w===1).every(q=>!q.vor)&&g.filter(q=>q.w===2&&q.vor&&q.k).length===1,'Glaswand steht an der offenen Seite '+JSON.stringify(g))}
await p.evaluate(s=>{CAD.setModel(JSON.parse(s));CAD.commit()},alt);ok(Math.abs(await hb()+.05)<.001,'nur einmal je Zeichnung');
await nz();await blatt();ok(Math.abs(await hb())<.001,'Nachführen stellt den Spülkasten in die Vorwand');
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');delete r.pl;delete r.plf;delete r.plA;delete C.M.nz[0].pls;for(const e of C.M.symb){delete e.ausst;delete e.auv}C.commit()});
await nz();ok(await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');return r.pl.length>0&&r.pl.every(q=>q.rh)&&CAD.M.symb.find(e=>e.id==='ZS1').ausst.some(t=>t.k==='buerste')}),'altes Blatt: Platten raumhoch und Ausstattung mit WC-Bürste');
await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');r.pl=[];delete r.plA;CAD.M.symb.find(e=>e.id==='ZS1').ausst=[];CAD.commit()});await nz();
ok(await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');return!(r.pl||[]).length&&!CAD.M.symb.find(e=>e.id==='ZS1').ausst.length}),'von Hand Gelöschtes bleibt weg');
// Rinne: an der Vorwand, von Wand bis Glas
const R=()=>p.evaluate(()=>CAD.ausst.rinne(CAD.M.symb.find(e=>e.id==='ZS3')));let r=await R();
ok(Math.abs(r.y0)<.01&&r.x1-r.x0>.88&&r.x1-r.x0<1.03,'Rinne an der Vorwand, '+(r.x1-r.x0).toFixed(3)+' lang');
// Wände: ganze Stärke und darüber hinaus
const w=await p.evaluate(()=>{const C=CAD,E=C.M.nz[0],X=C.nasszelle.geo(E);C.renderVP({id:'_t',v:'nz:'+E.id+'.G',sc:20});C.renderPlan();return X.G.map(g=>{const k=g.K[0],m=[0,1].map(i=>(k.a[i]+k.b[i])/2),S=C.z20.stapel(X.r.lv,m,g.d),d=S[S.length-1][1];const q=X.L(m);return g.aus-(q[0]*g.n[0]+q[1]*g.n[1])-d})});
ok(w.every(v=>v>.145),'jede Wand ganz, dazu 15 cm: '+w.map(v=>v.toFixed(2)).join(' '));
// Rinne im Grundriss der Nasszelle ziehen, einstellen, weglassen
await p.evaluate(()=>CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.G'));const g=p.locator('#plan [data-nzaus="ZS3:rinne"] [pointer-events="all"]').first();await g.waitFor({state:'visible'});
let b=await g.boundingBox(),s=await p.evaluate(()=>CAD.pv.s);const m=[b.x+b.width/2,b.y+b.height/2];await p.mouse.move(...m);await p.mouse.down();await p.mouse.move(m[0]-s*.1,m[1],{steps:4});await p.mouse.move(m[0]-s*.2,m[1],{steps:4});await p.mouse.up();
r=await R();ok(r.v==='frei'&&Math.abs(r.y0-.2)<.02,'Rinne 20 cm von der Wand weggezogen');
await p.fill('#props [data-auri="ZS3:l"]','70');await p.keyboard.press('Tab');await p.waitForFunction(()=>{const r=CAD.ausst.rinne(CAD.M.symb.find(e=>e.id==='ZS3'));return Math.abs(r.x1-r.x0-.7)<.001});ok(true,'Länge 70 eingetippt');
await p.selectOption('#props [data-auri="ZS3:v"]','links');r=await R();ok(r.v==='links'&&r.y1-r.y0>.8,'Rinne an der Seite');
await p.selectOption('#props [data-auri="ZS3:v"]','punkt');r=await R();ok(Math.abs(r.x1-r.x0-.15)<.001,'Punktablauf');
await p.selectOption('#props [data-auri="ZS3:v"]','wand');ok(await p.evaluate(()=>!CAD.M.symb.find(e=>e.id==='ZS3').ri),'zurück an die Wand');
// Vorwand zu wenig tief: gemeldet, «Beheben» vertieft
await p.evaluate(()=>{const C=CAD;C.bad3.setTiefe(C.M.walls.find(w=>w.vw),.10);C.checks()});ok(await p.evaluate(()=>CAD.CHK.some(c=>/zu wenig tief für den Spülkasten/.test(c[1]))),'zu dünne Vorwand gemeldet');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('errs ["'+String(e).replace(/"/g,"'").slice(0,500)+'"]');process.exit(1)});
