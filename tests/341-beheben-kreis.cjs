// Test 341 (mod/trennung, mod/hintergrund C.beheben): «Beheben» dreht sich nicht im Kreis (Christian 26.12.2026, 911: «ich habe schon x mal
// beheben gedrückt, die Meldung kommt aber immer wieder»). Eine obere Aussenwand steht schief über der unteren: eine Meldung, ein Klick, Ruhe,
// auch nach erneutem Prüfen und F5. Dazu: verschiedene Dämmstärke, Abgehaktes bleibt abgehakt, Unlösbares ändert nichts, alle «Beheben» enden.
const {oeffnen}=require('./hilfe.cjs'),{baueTesthaus}=require('./testhaus.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});p.setDefaultTimeout(30000);const ev=(f,a)=>p.evaluate(f,a);
const RX='steht schief über|cm (hinter|vor) der Wand im|Wand steht nicht auf Wand darunter|Aufbau aussen hat';
const M=()=>ev(rx=>{CAD.checks();return CAD.CHK.filter(c=>new RegExp(rx).test(c[1])&&/^TW[5-8]$/.test(c[2])).map(c=>[c[1],c[2]])},RX);
const lage=id=>ev(id=>{CAD.joints();const s=CAD.sockel.versatz(CAD.M.walls.find(w=>w.id===id));return s&&[s.d0,s.d1]},id);
try{
await baueTesthaus(p);await ev(()=>{CAD.M.open.length=0;CAD.commit()});
ok((await M()).length===0,'Ausgangslage ohne Versatz');
// 1) OG-Südwand um 1 cm vor, am anderen Ende 0.8 cm zurück; Nachbarn und Innenwand hängen daran
const richt=()=>ev(()=>['TW6','TW8','TW10'].map(id=>{const w=CAD.M.walls.find(x=>x.id===id);return Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])}));
await ev(()=>{const C=CAD,W=id=>C.M.walls.find(w=>w.id===id),w=W('TW5');C.joints();const I=C.infC.get('TW5'),v=(P,d)=>[P[0]+I.n[0]*d,P[1]+I.n[1]*d],a0=w.a,b0=w.b,na=v(a0,.01),nb=v(b0,-.008);
 for(const x of C.M.walls)if(x.lv==='OG'&&x!==w)for(const k of ['a','b']){if(Math.hypot(x[k][0]-a0[0],x[k][1]-a0[1])<.01)x[k]=na.slice();if(Math.hypot(x[k][0]-b0[0],x[k][1]-b0[1])<.01)x[k]=nb.slice()}w.a=na;w.b=nb;C.refitRooms=true;C.commit()});
let L=await M();ok(L.length===1&&L[0][1]==='TW5'&&/schief über der Wand im Erdgeschoss \(an einem Ende .* cm davor, am anderen .* cm dahinter|schief über der Wand im Erdgeschoss \(an einem Ende .* cm dahinter, am anderen .* cm davor/.test(L[0][0]),'genau eine Meldung für die schiefe Wand '+JSON.stringify(L));
ok(await ev(t=>CAD.hgFix.filter(F=>F[0].test(t)).length,L[0][0])===1,'genau ein «Beheben»');
// eine andere Meldung abhaken (Fenster fehlt im OG): sie darf durch das «Beheben» nicht zurückkommen
const kf=await ev(()=>{const c=CAD.CHK.find(c=>/Zimmer 1: kein Fenster/.test(c[1]));CAD.symbole3.abhaken([c]);CAD.checks();return CAD.CHK.some(c=>/Zimmer 1: kein Fenster/.test(c[1]))});ok(kf===false,'«kein Fenster» abgehakt');
const r0=await richt();
if(await ev(()=>document.body.classList.contains('rbzu')))await p.click('#hgz');
const Z=p.locator('#checks .chk',{hasText:'schief über der Wand im Erdgeschoss'});await Z.locator('[data-pqfix]').first().click();
await p.waitForFunction(()=>/gerade über die Wand darunter gestellt/.test(document.querySelector('#ans').textContent));
let d=await lage('TW5');ok(d&&Math.max(...d.map(Math.abs))<1e-6,'an beiden Enden bündig '+JSON.stringify(d));
ok((await M()).length===0,'keine Meldung mehr, keine neue');
const r1=await richt();ok(r0.every((a,i)=>Math.abs(a-r1[i])<1e-9),'Nachbarwände gleiten nur auf ihrer Achse (nicht schief)');
ok(await ev(()=>{const C=CAD,w=C.M.walls.find(x=>x.id==='TW5');return [w.a,w.b].every(P=>C.M.walls.some(x=>x!==w&&x.lv==='OG'&&[x.a,x.b].some(q=>Math.hypot(q[0]-P[0],q[1]-P[1])<1e-6)))}),'Ecken geschlossen');
ok(!(await ev(()=>CAD.CHK.some(c=>/Zimmer 1: kein Fenster/.test(c[1])))),'Abgehaktes bleibt abgehakt');
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.walls.some(w=>w.id==='TW5')&&CAD.sockel);
ok((await M()).length===0&&!(await ev(()=>CAD.CHK.some(c=>/Zimmer 1: kein Fenster/.test(c[1])))),'auch nach F5 ruhig');
// 2) dickere Dämmung oben: nicht schieben, sondern Aufbau angleichen
await ev(()=>{const C=CAD,w=C.M.walls.find(x=>x.id==='TW6'),t=C.WT[w.type],ly=t.layers.map(l=>l.slice()),I=C.infC.get(w.id),k=I.ly.findIndex(l=>l[0]==='daemm'),aus=k<I.core?1:-1;ly.find(l=>l[0]==='daemm')[1]+=.04;C.sockel.versatz(w);C.treppenwand.setLy(w,aus,ly,'dicker')});
await ev(()=>{CAD.commit()});L=await M();
ok(L.length===1&&/Aufbau aussen hat eine andere Stärke .* springt 4 cm vor/.test(L[0][0]),'Aufbau verschieden: eigene Meldung '+JSON.stringify(L));
if(L.length){const r=await ev(t=>{const c=CAD.CHK.find(c=>c[1]===t),F=CAD.hgFix.filter(F=>F[0].test(t));return[F.map(f=>f[1]).join(),CAD.beheben(F[0],c)]},L[0][0]);ok(r[0]==='Wandaufbau angleichen'&&/Wandaufbau wie bei der Wand darunter/.test(r[1]),'«Wandaufbau angleichen» '+r[1])}
ok((await M()).length===0,'danach ruhig');
// 3) «Beheben», das nichts löst oder einen Fehler schafft, lässt die Zeichnung, wie sie war
const X=await ev(()=>{const C=CAD;C.checks();const c=C.CHK.find(c=>c[0]!=='f'&&C.M.rooms.some(r=>r.id===c[2]))||C.CHK.find(c=>c[0]!=='f'),s=C.snap(),u=C.undoS.length;const a=C.beheben([/./,'x',()=>'Wand verschoben.'],c),gA=C.snap()===s&&C.undoS.length===u;
 const b=C.beheben([/./,'y',c=>{C.M.store.rooms.push({id:'R91',lv:'EG',name:'Falsch',nutz:'Wohnen',poly:[[40,40],[44,40],[44,44],[40,44]]});const r=C.M.rooms.find(r=>r.id===c[2]);if(r)r.name+=' neu';return 'Fertig.'}],c);return{a,gA,b,gB:C.snap()===s&&C.undoS.length===u}});
ok(/^Nichts geändert/.test(X.a)&&X.gA,'Meldung bliebe: nichts geändert '+X.a);ok(/^Nichts geändert, sonst käme ein neuer Fehler dazu/.test(X.b)&&X.gB,'neuer Fehler: nichts geändert '+X.b);
// zwei Prüfungen, die sich gegenseitig aufheben (künstlich): das zweite «Beheben» wird abgelehnt
const G=await ev(()=>{const C=CAD,H=C.HOOKS;C.M.kreisT=0;const f=()=>[C.M.kreisT?['w','Probe B steht falsch.','TW1']:['w','Probe A steht falsch.','TW2']];H.checks.push(f);C.commit();const l=re=>C.CHK.find(c=>re.test(c[1]));
 const a=C.beheben([/./,'a',()=>{C.M.kreisT=1;return'A gerichtet.'}],l(/Probe A/)),b=C.beheben([/./,'b',()=>{C.M.kreisT=0;return'B gerichtet.'}],l(/Probe B/)),t=C.M.kreisT;H.checks.splice(H.checks.indexOf(f),1);delete C.M.kreisT;C.commit();return{a,b,t}});
ok(/^A gerichtet\. Neu in der Prüfung: Probe B/.test(G.a)&&/macht ein früheres rückgängig/.test(G.b)&&G.t===1,'Kreis aus zwei «Beheben» wird erkannt '+JSON.stringify(G));
// 3b) die untere Wand steht selbst 4 mm neben dem rechten Winkel, die obere schief (911, W19 am 26.12.2026): ein Klick stellt sie bündig UND
// rechtwinklig; «Bündig stellen», «Rechtwinklig stellen» und «Auf ganzen cm stellen» heben sich danach nicht gegenseitig auf
await ev(()=>{const C=CAD;C.joints();const dreh=(id,da,db)=>{C.joints();const w=C.M.walls.find(x=>x.id===id),I=C.infC.get(id),v=(P,d)=>[P[0]+I.n[0]*d,P[1]+I.n[1]*d],a0=w.a,b0=w.b,na=v(a0,da),nb=v(b0,db);
  for(const x of C.M.walls)if(x.lv===w.lv&&x!==w)for(const k of ['a','b']){if(Math.hypot(x[k][0]-a0[0],x[k][1]-a0[1])<.01)x[k]=na.slice();if(Math.hypot(x[k][0]-b0[0],x[k][1]-b0[1])<.01)x[k]=nb.slice()}w.a=na;w.b=nb};
 const u=C.sockel.versatz(C.M.walls.find(w=>w.id==='TW5')).v.id;dreh(u,0,.004);dreh('TW5',0,-.014);C.refitRooms=true;C.commit()});
const M5=()=>ev(()=>{CAD.checks();return CAD.CHK.filter(c=>c[2]==='TW5'&&/schief über|cm (hinter|vor) der Wand im|neben dem rechten Winkel/.test(c[1])).map(c=>c[1])});
{const v=await M5();ok(v.some(t=>/schief über/.test(t)),'schief über einer nicht ganz rechtwinkligen Wand '+JSON.stringify(v));
 const r=await ev(()=>{const c=CAD.CHK.find(c=>c[2]==='TW5'&&/schief über/.test(c[1])),F=CAD.hgFix.find(F=>F[0].test(c[1]));return CAD.beheben(F,c)});const n=await M5(),d=await lage('TW5');
 ok(!n.length&&Math.max(...d.map(Math.abs))<.0026,'ein Klick: bündig (auf 2.5 mm) und rechtwinklig '+r+' '+JSON.stringify([n,d]))}
// 4) alle «Beheben» der Reihe nach, bis keines mehr etwas tut: nie zweimal dasselbe
const K=await ev(()=>{const C=CAD,z=new Map(),aus=new Set(),kreis=[];let n=0;for(;n<60;n++){C.checks();let h=null;for(const c of C.CHK){const F=C.hgFix.find(F=>F[0].test(c[1])&&!aus.has(F[1]+c[1]+c[2]));if(F){h=[F,c];break}}if(!h)break;const [F,c]=h,k=F[1]+c[1]+c[2],s=C.snap(),r=C.beheben(F,c);if(r==null||C.snap()===s){aus.add(k);continue}if(z.has(k)){kreis.push(k);aus.add(k)}z.set(k,1)}return{n,kreis}});
ok(K.n<60&&!K.kreis.length,'alle «Beheben» durchgeklickt, kein Kreis '+JSON.stringify(K));
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
