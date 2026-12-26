// Test 200 (mod:treppenwand): Beton unten, Backstein oben an der Treppe, aussen bündig → Absatz innen (Christian 23.12.2026:
// «Schnitt durch Beton im UG und Backstein im EG entlang einer Treppe gibt einen Absatz, welchen wir nicht wollen. Dort kommt eine
// Fehlermeldung. Wand aufdoppeln oder auch Beton oder Backstein 25cm machen»). Meldung, drei Lösungen an der Wand, aussen bleibt bündig.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);await W(500);
const bau=()=>ev(()=>{const C=CAD,M=C.M,dx=-.0125;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;M.typen={};
 const eg=M.levels.find(l=>l.z===0).id,og=M.levels.find(l=>l.z>0).id;window.EG=eg;window.OG=og;
 const Wd=(id,lv,a,b,t)=>M.walls.push({id,lv,a,b,type:t});
 Wd('WU1',eg,[0,8],[0,0],'AW38');Wd('WU2',eg,[6,8],[0,8],'AW38');Wd('WU3',eg,[6,0],[6,8],'AW38');Wd('WU4',eg,[0,0],[6,0],'AW38');
 Wd('WO1',og,[dx,8],[dx,0],'AW36');Wd('WO2',og,[6,8-dx],[0,8-dx],'AW36');Wd('WO3',og,[6-dx,0],[6-dx,8],'AW36');Wd('WO4',og,[0,dx],[6,dx],'AW36');
 M.stairs.push({id:'S1',lv:eg,a:[.7,1],dir:[0,1],w:1,g:.28});M.cur=og;C.tool='sel';C.sel=null;C.commit();C.fitPlan&&C.fitPlan()});
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>c[1]),re);
const innen=()=>ev(()=>{CAD.joints();const f=(id,s)=>{const I=CAD.infC.get(id);return I.a[0]+I.n[0]*(s>0?Math.max(...I.d):Math.min(...I.d))};return{iu:f('WU1',1),io:f('WO1',1),au:f('WU1',-1),ao:f('WO1',-1)}});
const klickWand=async id=>{const q=await ev(id=>{const C=CAD,I=(C.joints(),C.infC.get(id)),m=[I.a[0]+I.u[0]*I.L*.1,I.a[1]+I.u[1]*I.L*.1],s=C.W2S(m),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},id);await p.mouse.click(q[0],q[1]);await W(400)};
await bau();await p.click('[data-pb="l:'+await ev(()=>OG)+'"]').catch(()=>{});await W(500);
let m=await chk('Treppenwand');ok(m.length===1&&/Absatz 2\.5 cm/.test(m[0]),'Meldung Absatz 2.5 cm ('+m[0]+')');
ok((await chk('Deckenstirn und Dämmung springen')).length===0,'aussen bündig (keine Meldung Wand über Wand)');
await klickWand('WO1');ok(await ev(()=>CAD.sel)==='WO1','Wand oben angeklickt');
const t=await p.locator('#props [data-twfix]').allTextContents();console.log(JSON.stringify(t));ok(t.length===1,'eine Lösung an der Wand (Beton nicht unter 18 cm, Backstein nie aufgedoppelt)');
ok(!t.some(x=>/Aufdoppeln/.test(x))&&t.some(x=>/Backstein 20 cm statt 17\.5/.test(x))&&t.some(x=>/Beton 17\.5 cm/.test(x))===false,'Backstein 20 cm; Beton nicht unter 18 cm');
const vor=await innen();
// Lösung 2: Backstein dicker
await p.locator('#props [data-twfix]',{hasText:'Backstein 20 cm'}).click();await W(400);
let n=await innen();ok(Math.abs(n.io-n.iu)<.002,'innen bündig ('+n.io.toFixed(3)+' / '+n.iu.toFixed(3)+')');ok(Math.abs(n.ao-vor.ao)<.002,'aussen bleibt');
ok((await chk('Treppenwand')).length===0&&(await chk('Deckenstirn und Dämmung springen')).length===0,'keine Meldung mehr');
ok(await ev(()=>/Backstein 20/.test(JSON.stringify(CAD.WT[CAD.M.walls.find(w=>w.id==='WO1').type].layers))),'Typ mit Backstein 20 cm');
ok(await ev(()=>{const k=CAD.M.walls.find(w=>w.id==='WO1').type,t=CAD.WT[k],b=(CAD.M.typen[k]||{}).bk;return /Backstein 20(?!\d)/.test(t.name)&&!/17\.5/.test(t.name)&&(!b||b.d===.2)}),'Name und Baukasten mit 20 cm: '+await ev(()=>CAD.WT[CAD.M.walls.find(w=>w.id==='WO1').type].name));
ok(await ev(()=>CAD.M.walls.find(w=>w.id==='WO2').type==='AW36'),'andere Wände unverändert');ok(await p.locator('#props [data-twab]').count()===0,'Hinweis an der Wand weg');
await p.screenshot({path:'/tmp/tw1.png'});
// Bestehende Aufdoppelung wird dabei zu einem Stein; über die Prüfliste (Christian 26.12.2026: keine Backsteinaufdoppelung)
await bau();await W(400);
const q=await ev(()=>{const C=CAD,w=C.M.walls.find(w=>w.id==='WO1'),ly=C.WT[w.type].layers.map(l=>l.slice()),k=ly.findIndex(l=>l[0]==='mauer'),d=ly.findIndex(l=>l[0]==='daemm');ly[k][1]=.15;ly.splice(d<k?k+1:k,0,['mauer',.025,'Backstein 2.5 (Aufdoppelung)']);C.treppenwand.setLy(w,1,ly,'alt');C.commit();
 const c=C.HOOKS.checks.flatMap(f=>f()||[]).find(c=>/an der Treppenwand/.test(c[1])),F=C.hgFix.filter(F=>F[0].test(c[1]));const r=F[0][2](c);C.commit();return{n:F.map(f=>f[1]),r,ly:C.WT[C.M.walls.find(w=>w.id==='WO1').type].layers.filter(l=>l[0]==='mauer')}});
ok(!q.n.some(x=>/doppel/i.test(x))&&q.ly.length===1&&Math.abs(q.ly[0][1]-.2)<1e-6,'aus der Aufdoppelung wird ein Backstein 20 cm '+JSON.stringify(q));
n=await innen();ok(Math.abs(n.io-n.iu)<.002&&Math.abs(n.ao-vor.ao)<.002,'innen bündig, aussen bleibt');
// Rückgängig
await bau();await W(400);await klickWand('WO1');await p.locator('#props [data-twfix]').first().click();await W(400);await p.keyboard.press('Control+z');await W(400);ok(await ev(()=>CAD.M.walls.find(w=>w.id==='WO1').type==='AW36'),'Rückgängig stellt die Wand zurück');
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
