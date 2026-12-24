// Projektdatei mit eigenen Wandtypen in einem Browser öffnen, der sie nicht kennt (24.12.2026: «Datei nicht lesbar»). Echte Dateiauswahl.
const fs=require('fs'),os=require('os'),path=require('path');
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const f=path.join(os.tmpdir(),'eigene-typen-'+process.pid+'.bzcad');let a=await oeffnen();const errs=[];
try{
 const m=await a.p.evaluate(()=>{const m=JSON.parse(JSON.stringify(CAD.M)),t={k:'PT_test200',cat:'wand',gr:'massiv',kurz:'T 20',name:'Testwand 20',ly:[['beton',.2,'Beton']],putz:[0,0]};m.typen={PT_test200:t};
  for(const L of [m.walls,m.store&&m.store.walls])for(const w of L||[])if(w.id==='W5')w.type='PT_test200';return m});
 await a.zu();fs.writeFileSync(f,JSON.stringify({format:'bzcad',version:1,name:'Test',model:m}));
 a=await oeffnen();const {p}=a;await p.setInputFiles('#rbfile',f);await p.waitForTimeout(1500);
 ok(await p.evaluate(()=>!!CAD.M.typen&&!!CAD.M.typen.PT_test200),'Datei geöffnet');
 ok(await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.id==='W5');return w.type==='PT_test200'&&Math.abs(CAD.infC.get('W5').T-.2)<1e-6}),'eigener Wandtyp gilt: 20 cm');
 errs.push(...a.errs);
}catch(e){console.log(e.message);process.exitCode=1;errs.push(e.message)}
finally{fs.rmSync(f,{force:true})}
console.log('errs',JSON.stringify(errs));await a.zu()})();
