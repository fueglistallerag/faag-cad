// Test 270 (mod:masse2, Christian 25.12.2026 «Reduit ist nicht per se kalt … im Wohnbereich normal mit Bodenheizung und beheizt»):
// Reduit/Abstellraum/Lager/Technik/Waschküche gelten in einem Wohngeschoss als warm, im Kellergeschoss als kalt; Garage bleibt kalt;
// am Raum übersteuerbar (r.kalt). Raum ohne Namen heisst in der Meldung «Raum <Nr> (ohne Namen)», nicht «Raum ?».
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,t)=>{if(!c){fehler.push(t);console.log('FEHLER',t)}else console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ev=f=>p.evaluate(f);
// Zimmer 1 im Wohngeschoss wird Reduit: keine Dämmung verlangt
let r=await ev(()=>{const C=CAD,z=C.M.rooms.find(x=>x.name==='Zimmer 1');z.name='Reduit';z.nutz='Abstellen';C.commit();C.checks();
 return{kalt:C.masse2.roomKalt(z),w:C.CHK.filter(c=>/Reduit \(kalt\)/.test(c[1])).length}});
ok(r.kalt===false&&r.w===0,'Reduit im Wohngeschoss warm, keine Dämmwarnung '+JSON.stringify(r));
for(const n of['Abstellraum','Lager','Technik','Waschküche']){const k=await ev(n=>{const C=CAD,z=C.M.rooms.find(x=>x.name==='Reduit'||x.name0===n||x._t);z._t=1;z.name=n;C.commit();return C.masse2.roomKalt(z)},n);ok(k===false,n+' im Wohngeschoss warm')}
// Garage bleibt kalt
r=await ev(()=>{const C=CAD,z=C.M.rooms.find(x=>x._t);z.name='Garage';C.commit();C.checks();return{kalt:C.masse2.roomKalt(z),w:C.CHK.filter(c=>/Garage \(kalt\) ohne Dämmung/.test(c[1])).length}});
ok(r.kalt===true&&r.w>0,'Garage kalt, Dämmwarnung bleibt '+JSON.stringify(r));
// von Hand kalt gesetzt: Warnung kommt
r=await ev(()=>{const C=CAD,z=C.M.rooms.find(x=>x._t);z.name='Reduit';z.kalt=true;C.commit();C.checks();return C.CHK.filter(c=>/Reduit \(kalt\) ohne Dämmung/.test(c[1])).length});
ok(r>0,'Reduit von Hand kalt: Warnung');
// Geschoss nur mit Keller und Reduit: kalt
r=await ev(()=>{const C=CAD,lv=C.M.rooms.find(x=>x._t).lv;const alle=C.M.rooms.filter(x=>x.lv===lv);const alt=alle.map(x=>[x.name,x.nutz,x.kalt]);
 alle.forEach(x=>{x.name='Keller';x.nutz='Abstellen';delete x.kalt});const z=alle.find(x=>x._t);z.name='Reduit';const k=C.masse2.roomKalt(z);
 alle.forEach((x,i)=>{x.name=alt[i][0];x.nutz=alt[i][1];if(alt[i][2]==null)delete x.kalt;else x.kalt=alt[i][2]});return k});
ok(r===true,'Reduit in einem Geschoss nur mit Kellern: kalt');
// Raum ohne Namen in der Meldung
r=await ev(()=>{const C=CAD,z=C.M.rooms.find(x=>x._t);delete z.kalt;z.name='Garage';const nb=C.M.rooms.find(x=>x.lv===z.lv&&x!==z&&C.M.walls.some(w=>{const t=C.masse2.thermo(w);return t&&t.warm.r===x}));if(!nb)return'kein Nachbar';nb.name='Raum ?';C.commit();C.checks();
 return C.CHK.filter(c=>/\(warm\) und Garage \(kalt\)/.test(c[1])).map(c=>c[1]).join(' | ')});
ok(/Raum [^ ]+ \(ohne Namen\) \(warm\)/.test(r)&&!/Raum \? /.test(r),'Raum ohne Namen mit Nummer: '+r.slice(0,160));
console.log('errs',JSON.stringify(errs));if(errs.length||fehler.length)process.exitCode=1;await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
