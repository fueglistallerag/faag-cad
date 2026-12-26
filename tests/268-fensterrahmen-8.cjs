// Fensterrahmen 8 cm als Grundlage (Christian 26.12.2026: «Fensterrahmen kannst du statt 5, 8cm machen als Grundlage»; Karte: «Rahmen 8,
// davon 2 sichtbar»): neue Projekte 8 cm, im Plan 6 | 1.08 | 6 bei 1.20 Rohmass. Ältere Zeichnungen behalten 7 cm, bis «Beheben» oder
// Grundlagen › Fensterrahmen umstellt. Eigener Wert im Fenstertyp bleibt.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
ok(await ev(()=>CAD.blank().fRahmen===.08),'neues Projekt: Fensterrahmen 8 cm');
const bau=async fr=>ev(fr=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;if(fr==null)delete M.fRahmen;else M.fRahmen=fr;M.levels.splice(1);M.levels[0].id='EG';M.cur='EG';
 const P=[[0,0],[8,0],[8,6],[0,6]];for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:'EG',a:P[i],b:P[(i+1)%4],type:'AW36'});
 M.open.push({id:'O1',kind:'fenster',wall:M.walls[0].id,t:4,w:1.2,h:1.4,sill:.9});M.open.push({id:'O2',kind:'fenster',wall:M.walls[1].id,t:3,w:1.2,h:1.4,sill:.9,ft:'MYT'});
 M.ftypen=[{id:'MYT',art:'fe',name:'Eigener Typ',rb:.07}];C.commit()},fr);
// ältere Zeichnung ohne Wert
await bau(null);await W(300);
const chk=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Fensterrahmen/.test(c[1])));
let r=await ev(()=>({lap:CAD.lapO(CAD.M.open[0]),fr:CAD.M.fRahmen}));ok(Math.abs(r.lap-.05)<1e-6&&r.fr==null,'ältere Zeichnung bleibt bei 7 cm (Überdeckung 5), nichts still umgestellt');
let c=await chk();ok(c.length===1&&/Bürovorgabe ist 8 cm/.test(c[0][1]),'Meldung: Fensterrahmen 7 cm, Bürovorgabe 8 cm');
// Beheben über die Prüfliste wie ein Mensch: Eintrag mit «Beheben»
const fx=await ev(()=>{const c=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Fensterrahmen/.test(c[1]));const F=(CAD.hgFix||[]).find(f=>f[0].test(c[1]));return F?F[2](c):null});
ok(/8 cm/.test(fx||''),'Beheben: '+fx);
r=await ev(()=>({lap:CAD.lapO(CAD.M.open[0]),own:CAD.lapO(CAD.M.open[1]),fr:CAD.M.fRahmen}));
ok(Math.abs(r.lap-.06)<1e-6&&r.fr===.08,'danach Rahmen 8 cm, davon 2 sichtbar: Überdeckung 6 cm');ok(Math.abs(r.own-.05)<1e-6,'eigener Fenstertyp mit 7 cm bleibt');
c=await chk();ok(!c.length,'danach keine Meldung');
// Grundriss 1:50: Kette 6 | 1.08 | 6
await ev(()=>{CAD.setScale(50);CAD.renderPlan()});await W(500);
const t=await ev(()=>[...document.querySelectorAll('#svg text')].map(x=>x.textContent.trim()));
ok(t.includes('1.08')&&t.filter(x=>x==='6').length>=2,'Grundriss 1:50: 6 | 1.08 | 6 ('+t.filter(x=>/^(6|1\.08|1\.10|5)$/.test(x)).join(' ')+')');
// Grundlagen: Feld Fensterrahmen eintippen
await ev(()=>{const b=[...document.querySelectorAll('button,[role=tab]')].find(b=>b.textContent.trim()==='Grundlagen');b&&b.click()});await W(500);
const inp=p.locator('[data-gr="fRahmen"]');ok(await inp.count()>=1,'Grundlagen: Feld «Fensterrahmen cm»');
if(await inp.count()){await inp.first().fill('9');await inp.first().press('Tab');await W(400);r=await ev(()=>({fr:CAD.M.fRahmen,lap:CAD.lapO(CAD.M.open[0])}));ok(Math.abs(r.fr-.09)<1e-6&&Math.abs(r.lap-.07)<1e-6,'Fensterrahmen 9 cm eingetippt: Überdeckung 7 cm')}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
