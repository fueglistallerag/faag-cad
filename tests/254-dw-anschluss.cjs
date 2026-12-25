// Test 254 (mod:huelle, mod:gefaelle6): Dachwasser-Anschluss der Terrasse (Christian 25.12.2026: «kein DW Anschluss»).
// Ablauf ohne Fallrohr steht im Plan rot «DW fehlt», ein Klick setzt das Fallrohr aussen vor der Brüstung; Leitung unter der Abdichtung
// durch die Brüstung in den Wasserfangkasten (Fassade, 3D), im Schnitt geschnitten; Kehle angeschrieben, schmaler Streifen hinter dem Ablauf ohne Kehle.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>c[1]),re);
const fr=()=>ev(()=>(CAD.M.fallrohr||[]).filter(e=>/^T\|/.test(e.key||'')).map(e=>({key:e.key,p:e.p,da:e.da,innen:e.innen})));
try{
await W(800);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,12],[0,12]]);Wl('OG',[[0,6],[12,6],[12,12],[0,12]]);C.commit();C.select(null);C.setLevel('OG');C.renderPlan()});await W(600);
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da={art:'einlauf',p:[6,.6]};C.commit()});await W(400);
// wie bei 911: das automatische Fallrohr wurde einmal gelöscht
await ev(()=>{const C=CAD,k=(C.M.fallrohr||[]).filter(e=>/^T\|/.test(e.key||''));for(const e of k){C.M.store.fallrohr.splice(C.M.store.fallrohr.indexOf(e),1);C.M.huelle.done=[...new Set([...(C.M.huelle.done||[]),e.key])]}C.commit();C.renderPlan()});await W(500);
ok((await fr()).length===0,'Fallrohr gelöscht, wird nicht von selbst wieder gesetzt');
ok((await chk('Ablauf ohne Fallrohr')).length===1,'Prüfung: «Ablauf ohne Fallrohr»');
const g=p.locator('[data-dwfehlt] text');ok(await g.count()===1&&(await g.textContent())==='DW fehlt','Plan: Ablauf ohne Fallrohr rot «DW fehlt» angeschrieben');
ok(await ev(()=>getComputedStyle(document.querySelector('[data-dwfehlt] text')).fill.replace(/\s/g,'')==='rgb(215,0,21)'),'«DW fehlt» rot');
await g.click();await W(700);
let F=await fr();ok(F.length===1&&!F[0].innen&&F[0].p[1]<-.15&&Math.abs(F[0].da[0]-6)<1e-6,'Klick auf «DW fehlt»: Fallrohr aussen vor der Brüstung, nicht darin '+JSON.stringify(F));
ok(await p.locator('[data-dwfehlt]').count()===0,'Hinweis weg');
ok((await chk('Ablauf ohne Fallrohr')).length===0,'Meldung weg');
ok(await ev(()=>!!document.querySelector('[data-rwl]')),'Plan: Leitung vom Einlauf zum Fallrohr');
// Höhe der Leitung: unter der Abdichtung beim Ablauf, nicht über dem Belag
const G=await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],x=C.huelle.pipes().find(x=>/^T\|/.test(x.e.key));return{zTop:x.g.zTop,ok:t.ok,zd:t.zd,za:C.gef6.zAb(t,x.e.da),via:x.g.via}});
ok(G.via==='terrasse'&&G.zTop<G.za&&G.zTop>G.zd&&G.zTop<G.ok,'Leitung unter der Abdichtung, über der Rohdecke ('+JSON.stringify(G)+')');
// Fassade: Wasserfangkasten oben am Fallrohr
await p.click('#pbtree >> text=Fassade Süd');await W(1500);
ok(await ev(()=>document.querySelector('#svg').innerHTML.length>1000),'Fassade gezeichnet');
// Kehle: Ablauf weit vor der Brüstung → Kehle angeschrieben; nahe → keine Kehle
await p.click('#pbtree >> text=Obergeschoss');await W(800);
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da=Object.assign({},en.da,{p:[6,1.4]});C.commit();C.renderPlan()});await W(600);
ok(await ev(()=>document.querySelectorAll('[data-g6l=kehle]').length>0&&[...document.querySelectorAll('#svg text')].some(e=>e.textContent==='Kehle')),'Ablauf 1 m vor der Kante: Kehle gezeichnet und angeschrieben');
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da=Object.assign({},en.da,{p:[6,.6]});const s=C.t3.ent(t,true);s.g6=s.g6||{};s.g6.f=[{p:[2,4]}];C.commit();C.renderPlan()});await W(600);
const nF=await ev(()=>CAD.gef6.felder(CAD.huelle.ana().terr[0]).length);
ok(nF===2&&await ev(()=>document.querySelectorAll('[data-g6l=kehle]').length===0),'zwei Abläufe, Streifen hinter dem Ablauf schmal: keine Kehle ('+nF+' Felder)');
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
