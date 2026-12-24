// mod:bnoregeln – Gemeinderegeln (Christian 22.12.2026: «Wieso prüft CAD nicht Gemeinderegeln? … Plus auch, wie viel das man abgraben dürfte»).
// Haus 10.335 × 8.335 m mit UG am Hang (12 %, fällt nach Süden). Abgrabung je Fassade gegen die Regel der Gemeinde: Villmergen 1/3 (Kanton),
// Rudolfstetten ½ und 3 m, Widen talseitig ganz; Werte aus BAUZENTRO gehen vor; nicht gelesene BNO wird gesagt.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const C=CAD,M=C.M,eg=M.levels.find(l=>l.id==='EG');M.levels.unshift({...eg,id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});
 M.walls.filter(w=>w.lv==='EG'&&/^AW/.test(w.type)).forEach((w,i)=>M.walls.push({...JSON.parse(JSON.stringify(w)),id:'WU'+i,lv:'UG'}));
 C.geo.set({E:2660995,N:1243564});const g=C.GEL.G(),T=[];for(let x=-30;x<=40;x+=5)for(let y=-30;y<=40;y+=5)T.push([x,y,440+.12*(y-4)]);g.tp.gew=T;g.ref=440.3;g.refHand=true;g.rot=0;
 M.pruef={gem:'villmergen',zone:'WI',gemBfs:'4080'};g.parzQ={bfs:'4080',gem:'Villmergen'};g.bno.gem='4080_villmergen';g.bno.zone='WI';C.commit()});
const lage=()=>ev(()=>{const A=CAD.bnor.abgrabung();CAD.refresh(false);return{kein:A.kein,F:(A.F||[]).map(f=>({n:f.name,L:+f.L.toFixed(2),ab:+f.ab.toFixed(2),max:f.max&&+f.max.toFixed(2),zu:f.zuviel,hoch:f.zuhoch,tal:f.tal})),chk:(CAD.CHK||[]).map(c=>[c[0],c[1],c[3]])}});
const F=(r,n)=>r.F.find(f=>f.n===n),M=(r,re)=>r.chk.find(c=>re.test(c[1]));
let r=await lage();console.log(JSON.stringify(r.F));
ok(r.F.length===4&&F(r,'Süd').tal&&!F(r,'Nord').tal,'vier Fassaden, Süd = Talseite');
ok(r.F.every(f=>f.ab===0)&&M(r,/nichts abgegraben.*neues Terrain nicht erfasst/),'ohne neues Terrain: gesagt, dazu was erlaubt wäre');
ok(Math.abs(F(r,'Süd').max-10.335/3)<.02&&/BauV § 23 Abs. 2; BNO Villmergen sagt nichts/.test(M(r,/nichts abgegraben/)[2]),'Villmergen: 1/3 je Fassade nach BauV, BNO sagt nichts');
// Tür 3.00 m im UG nach Süden: beginnt unter dem massgebenden Terrain, muss freigelegt werden → zählt
await ev(()=>{const C=CAD,w=C.M.walls.filter(w=>w.lv==='UG').find(w=>{C.joints();const I=C.infC.get(w.id),q=C.pt(I,I.L/2,0);return q[1]<1});window.__s=w.id;const I=C.infC.get(w.id);C.M.open.push({id:'TU1',wall:w.id,t:I.L/2,w:3,h:2.1,kind:'tuer'});C.commit()});
r=await lage();ok(F(r,'Süd').ab===3&&!F(r,'Süd').zu&&M(r,/Fassade Süd: 3\.00 m von 10\.3\d m abgegraben/)&&M(r,/nur aus Türen und Fenstern/),'Tür im UG 3.00 m: zählt als Abgrabung, eingehalten');
await ev(()=>{CAD.M.open.find(o=>o.id==='TU1').w=5;CAD.commit()});
r=await lage();ok(F(r,'Süd').zu&&M(r,/Fassade Süd: 5\.00 m.*erlaubt 1\/3/)[0]==='f','Tür 5.00 m: über 1/3 → Fehler');
// Neues Terrain: Süden auf 6 m Breite 1.50 m tiefer
await ev(()=>{const C=CAD,g=C.GEL.G();C.M.open=C.M.open.filter(o=>o.id!=='TU1');const T=[];for(let x=-30;x<=40;x+=1)for(let y=-10;y<=20;y+=1){const z=440+.12*(y-4);T.push([x,y,x>=2&&x<=8&&y<=0?z-1.5:z])}g.tp.neu=T;C.commit()});
r=await lage();console.log(JSON.stringify(r.F));ok(F(r,'Süd').zu&&F(r,'Süd').ab>5.9&&F(r,'Süd').ab<8.1&&F(r,'Nord').ab===0,'neues Terrain: Abgrabung nur im Süden, rund 6–8 m');
// Kniestock, Gesamthöhe am Hang: −0.50 m in Villmergen
{const h=await ev(()=>CAD.GEL.bnoMax());ok(Math.abs(h.gh-11)<1e-6&&/Hang 12 %: −0\.50 m, BNO Villmergen § 7/.test(h.ghTxt)&&!M(r,/Terrain fehlt/),"Hang 12 %: Gesamthöhe 11.50 − 0.50 = 11.00 m, Terrain aus der Situation gelesen")}
// andere Gemeinden
const gem=(bfs,g,z)=>ev(([bfs,g,z])=>{const G=CAD.GEL.G();G.parzQ={bfs,gem:g};CAD.M.pruef={gem:{4062:'berikon',4081:'widen',4075:'rudolfstetten'}[bfs]||'',zone:z,gemBfs:bfs};CAD.commit()},[bfs,g,z]);
await gem('4081','Widen','W2');r=await lage();ok(F(r,'Süd').max===F(r,'Süd').L&&!F(r,'Süd').zu&&Math.abs(F(r,'West').max-F(r,'West').L/3)<.02,'Widen: talseitig ganze Länge, übrige Seiten 1/3');
ok(M(r,/Geschosshöhe im Durchschnitt 2\.80 m, erlaubt 3\.20/),'Widen ohne Höhen: Geschosshöhe 3.20 m nach BauV');
await gem('4075','Rudolfstetten-Friedlisberg','E2');r=await lage();ok(Math.abs(F(r,'Süd').max-F(r,'Süd').L/2)<.02&&F(r,'Süd').zu&&/§ 73 Abs\. 1/.test(M(r,/Fassade Süd/)[2]),'Rudolfstetten: 1/2 nach § 73');
ok(await ev(()=>CAD.bnor.regel('abgrabungHoehe').wert)===3,'Rudolfstetten: höchstens 3 m hoch');
await gem('4062','Berikon','W2');r=await lage();ok(await ev(()=>CAD.bnor.regel('kniestock').wert)===.95,'Berikon: Kniestock 0.95 m statt 1.20 m');ok(M(r,/Kniestock.*0\.95 m/),'Kniestock-Meldung mit dem Wert von Berikon');
await gem('4099','Musterhausen','');r=await lage();ok(M(r,/Musterhausen.*noch nicht aus der BNO gelesen/)&&M(r,/noch nicht aus der BNO gelesen/)[0]==='w','nicht gelesene Gemeinde: Warnung statt still bestehen');
// Werte aus BAUZENTRO gehen vor, bestätigt = kein Hinweis
await gem('4080','Villmergen','WI');await ev(()=>{CAD.M.pruef.gem='villmergen';CAD.bnor.setzen({gemeinde:'Villmergen',fassung:'BNO Test',regeln:[{art:'abgrabungAnteil',wert:80,herkunft:'BNO',paragraf:'§ 99',bestaetigt:true}]},'4080');CAD.commit()});
r=await lage();ok(F(r,'Süd').max>8.2&&/§ 99/.test(M(r,/Fassade Süd/)[2])&&!M(r,/noch nicht bestätigt/),'BAUZENTRO-Wert gilt, bestätigt ohne Hinweis');
await ev(()=>CAD.bnor.setzen(null));
// Zonen mit vollem Namen aus BAUZENTRO treffen das Kürzel im CAD (Villmergen, Widen)
const zn=await ev(()=>{const B=n=>CAD.GEL.BNO[n].z;CAD.bzZonen({gemeinde:'Villmergen',zonen:[{code:'Wohnzone I',az:.41,gh:11,gk:4},{code:'Wohn- / Arbeitszone WA II',az:.77,gh:14,gk:5}]},'4080');CAD.bzZonen({gemeinde:'Widen',zonen:[{code:'Wohnzone W2',az:.44,gk:6}]},'4081');
 return[B('4080_villmergen').WI.gh,B('4080_villmergen').WAII.gh,Object.keys(B('4080_villmergen')).length,B('4081_widen').W2.gak]});console.log(JSON.stringify(zn));
ok(zn[0]===11&&zn[1]===14&&zn[2]===6&&zn[3]===6,'BAUZENTRO-Zone mit vollem Namen gilt für das Kürzel, nichts doppelt');
// Übersteuern nur mit Begründung, in der Situation rechts
await ev(()=>CAD.GEL.openSit());await p.waitForSelector('[data-bnorbox]');
ok(await p.locator('[data-abgrf]').count()===4,'Situation: Tabelle mit vier Fassaden');
await p.click('[data-bnordet] summary');await p.fill('[data-bnor="wert"]','90');await p.press('[data-bnor="wert"]','Tab');await p.waitForFunction(()=>CAD.M.bnoR&&CAD.M.bnoR.abgrabungAnteil);
ok(await ev(()=>CAD.bnor.regel('abgrabungAnteil').herkunft)==='KANTON','ohne Begründung gilt weiter die Regel');
await p.fill('[data-bnor="grund"]','Ausnahme bewilligt');await p.press('[data-bnor="grund"]','Tab');await p.waitForFunction(()=>CAD.bnor.regel('abgrabungAnteil').herkunft==='HAND');
r=await lage();ok(!F(r,'Süd').zu&&/von Hand: Ausnahme bewilligt/.test(M(r,/Fassade Süd/)[2]),'mit Begründung übersteuert, steht in der Meldung');
ok(await ev(()=>/höchstens 90 % je Fassade/.test(CAD.bnor.text())),'Startfrage EG-Kote nennt die Regel');
// Balkone im Grenzabstand (Christian 24.12.2026: 1.50 m, ein Drittel der Fassade, je Gemeinde abweichend; BauV § 21)
await ev(()=>{delete CAD.M.bnoR;CAD.commit()});
const V=(...a)=>ev(L=>CAD.bnor.vorsprung(L.map(([fk,tief,von,bis,L])=>({n:'Balkon',fk,tief,von,bis,L}))),a);
let v=await V(['s',1.5,0,3.5,12],['n',2.66,0,3,12]);console.log(JSON.stringify(v));
ok(v[0].ok&&!v[1].ok&&/2\.66 m tief, frei sind 1\.50 m ab Fassade/.test(v[1].grund)&&/BauV § 21 Abs\. 1; BNO Villmergen sagt nichts/.test(v[1].quelle),'Balkon 1.50 m frei, 2.66 m zählt zum Gebäude');
v=await V(['s',1.4,0,3,12],['s',1.4,8,11,12]);ok(!v[0].ok&&!v[1].ok&&Math.abs(v[0].summe-6)<1e-9&&/zusammen 6\.00 m breit, frei sind 1\/3 = 4\.00 m/.test(v[0].grund),'zwei Balkone an einer Fassade: Breite zusammengezählt');
v=await V(['s',1.4,1,4.5,12],['s',1.4,1,4.5,12],['w',1.4,0,3,9]);ok(v.every(x=>x.ok)&&Math.abs(v[0].summe-3.5)<1e-9,'Balkone übereinander zählen einmal, andere Fassade für sich');
await ev(()=>CAD.bnor.setzen({gemeinde:'Villmergen',fassung:'BNO Test',regeln:[{art:'vorsprungTiefe',wert:1.2,herkunft:'BNO',paragraf:'§ 98',bestaetigt:true}]},'4080'));
v=await V(['s',1.4,0,3,12]);ok(!v[0].ok&&/§ 98/.test(v[0].quelle)&&v[0].maxBreit===4,'abweichende BNO geht vor, fehlende Art fällt auf den Kanton zurück');
await ev(()=>CAD.bnor.setzen({gemeinde:'Dietikon',fassung:'BO',regeln:[{art:'vorsprungTiefe',wert:null,herkunft:'OFFEN'},{art:'vorsprungAnteil',wert:null,herkunft:'OFFEN'}]},'4080'));
v=await V(['s',1,0,1,12]);ok(!v[0].ok&&/keine Regel erfasst/.test(v[0].grund),'ohne erfasste Regel: zählt mit und wird gesagt');await ev(()=>CAD.bnor.setzen(null));
console.log('errs',JSON.stringify(errs));await zu()})();
