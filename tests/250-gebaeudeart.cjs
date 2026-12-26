// Christian 25.12.2026: «911 ist ein ZFH, Handlauf erst ab MFH. Dann müsste keine Warnung kommen.»
// Gebäudeart folgt Projekt und Wohnungszahl; SIA 500 und Handlauf beidseitig erst ab Mehrfamilienhaus (4 Wohneinheiten, BauV AG § 18 und 37)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,zu,errs}=await oeffnen({viewport:{width:1500,height:900}});const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)process.exitCode=1};
const lage=(projekt,whg,typ)=>p.evaluate(([projekt,whg,typ])=>{const M=CAD.M;M.plankopf=Object.assign({},M.plankopf,{projekt,art:'',gebaeudeart:''});M.nw=M.nw||{};M.nw.be=Object.assign({},M.nw.be,{whg});M.pruef=typ?{typ}:{};
  M.stairs.forEach(s=>{delete s.hl;delete s.ph});CAD.commit();
  const L=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}),w=r=>L.filter(c=>c[0]==='w'&&!/Durchgang/.test(c[1])/* 80 cm gelten überall (Bürovorgabe) */&&r.test(c[1]+' '+(c[3]||''))).length,g=CAD.gebArt();
  const T=L.filter(c=>/SIA 500/.test(c[1]+' '+(c[3]||''))).map(c=>CAD.pruefInfo.themaOf(c));return{gr:T.filter(t=>/^Hindernisfrei/.test(t)).length,typ:g.typ,mfh:g.mfh,hand:w(/Handlauf auf beiden/),sia:w(/SIA 500/)}},[projekt,whg,typ]);
let r=await lage('Neubau ZFH Musterhausen','','');console.log(r);ok(r.typ==='efh'&&!r.mfh&&!r.hand&&!r.sia,'Zweifamilienhaus: keine Warnung Handlauf, keine Warnung SIA 500');ok(!r.gr,'Zweifamilienhaus: keine Gruppe Hindernisfrei');
r=await lage('Neubau MFH Musterhausen','','');console.log(r);ok(r.mfh&&r.hand>0&&r.sia>0&&r.gr>0,'MFH aus den Projektdaten: beide Warnungen');
r=await lage('Musterhaus','3','');ok(r.typ==='mfh'&&!r.mfh&&!r.hand&&!r.sia,'3 Wohnungen: Brandschutz als MFH, SIA 500 noch nicht Pflicht');
r=await lage('Musterhaus','4','');ok(r.mfh&&r.hand>0,'ab 4 Wohnungen Pflicht');
r=await lage('Neubau ZFH Musterhausen','','mfh');ok(r.mfh&&r.hand>0,'von Hand gewählt geht vor');
// Auswahl in der Prüfung folgt dem Projekt, auch nachdem dort etwas anderes geändert wurde
await lage('Neubau MFH Musterhausen','','');r=await p.evaluate(()=>{CAD.refresh(false);const s=document.querySelector('#pq [data-pk="typ"]'),a=s&&s.value,t=document.querySelector('#pq [data-pk="ter"]');t.value='-0.3';t.dispatchEvent(new Event('change',{bubbles:true}));return[a,CAD.M.pruef.typ,CAD.M.pruef.ter,document.querySelector('#pq [data-pk="typ"]').value]});
console.log(r);ok(r[3]==='mfh'&&r[1]===undefined&&r[2]==='-0.3','Auswahl «Gebäude» zeigt Mehrfamilienhaus aus dem Projekt und bleibt nicht auf der Vorgabe hängen');
// Zweifamilienhaus: befreit ist nur das EFH mit Einliegerwohnung (VKF BSR 15-15 Z. 3.7.3), nach BSV 2026 Entwurf (Art. 444) jedes Haus bis 2 Wohnungen
const bs=(projekt,reg)=>p.evaluate(([projekt,reg])=>{const M=CAD.M;Object.assign(M.plankopf,{projekt});M.nw.be.whg='';M.pruef={reg};M.stairs.forEach(s=>s.w=.8);CAD.commit();
  const L=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}});return{frei:L.filter(c=>/keine VKF-Anforderung/.test(c[1])).length,ba:L.filter(c=>/eigene Brandabschnitte/.test(c[1])&&/Z\. 3\.2\.3.*3\.7\.3/.test(c[3])).map(c=>c[1]),tr:L.filter(c=>/Laufbreite 80 cm\. Erschliesst/.test(c[1])).length}},[projekt,reg]);
r=await bs('Neubau ZFH Musterhausen','2015');console.log(r);ok(!r.frei&&r.ba.length===1&&/EI 30/.test(r.ba[0])&&/Gebäudeversicherung/.test(r.ba[0])&&r.tr>0,'ZFH, geltendes Recht: Wohnungen sind eigene Brandabschnitte');
r=await bs('Neubau ZFH Musterhausen','2026');ok(r.frei===1&&!r.ba.length&&!r.tr,'ZFH, Entwurf 2026: keine Anforderung, auch nicht an die Treppe');
r=await bs('Neubau EFH Musterhausen','2015');ok(r.frei===1&&!r.ba.length&&!r.tr,'EFH: keine Anforderung');
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
