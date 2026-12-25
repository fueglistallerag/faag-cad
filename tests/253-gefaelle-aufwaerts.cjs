// Test 253 (mod:gefaelle6, mod:huelle): Gefälle ab Ablauf nach oben gerechnet (Christian 25.12.2026: «von dort her aufrechnen und nicht runter»),
// Mindestdämmung beim Ablauf, Meldung «Aufbau zu knapp» mit Beheben, Hochpunkt mit Griff an eine Ecke, Koten am Hochpunkt und beim Ablauf,
// Gefälle im Beton (Dämmung gleich dick), Fallrohr je Ablauf aussen mit Leitung oder innen, geht beim Verschieben des Ablaufs mit.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const view=(cx,cy,s)=>ev(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>c[1]),re);
const T=()=>ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],F=C.gef6.felder(t);return{ok:t.ok,zd:t.zd,zMax:C.gef6.zMax(t),zMin:C.gef6.zMin(t),H:F[0].H,D:F[0].D,n:F.length}});
try{
await W(800);
// lange Terrasse: EG 12 × 20, OG nur hinten 12 × 5 → Terrasse 15 m tief, ein Ablauf vorne
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,20],[0,20]]);Wl('OG',[[0,15],[12,15],[12,20],[0,20]]);C.commit();C.select(null);C.setLevel('OG');C.renderPlan()});await W(600);
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da={art:'einlauf',p:[6,.5]};C.commit()});await W(400);
let v=await T();
ok((await chk('Mindeststärke der Gefällsdämmung beim Ablauf offen')).length===1,'ohne Angabe Bauphysik: Mindestdämmung «offen» gemeldet');
ok(v.zMin>=v.zd+.01-1e-6,'Abdichtung beim Ablauf nie unter der Rohdecke ('+(v.zMin-v.zd).toFixed(3)+' m darüber)');
// Mindestdämmung 12 cm rechts eintragen
await ev(()=>{const C=CAD;C.select(C.M.terrasse[0].id);C.renderPlan()});await W(300);
await p.fill('#props [data-hu="dmin"]','0.12');await p.press('#props [data-hu="dmin"]','Tab');await W(500);
v=await T();
ok(Math.abs(v.zMin-(v.zd+.13))<1e-4,'Mindestdämmung 12 cm: Abdichtung beim Ablauf = Rohdecke + 12 + 1 cm ('+(v.zMin-v.zd).toFixed(3)+')');
ok((await chk('Mindeststärke der Gefällsdämmung beim Ablauf offen')).length===0,'Meldung «offen» weg');
const kn=await chk('Aufbau zu knapp');const fe=+((/fehlen (\d+) cm/.exec(kn[0]||'')||[])[1]||0);
ok(kn.length===1&&fe>0&&Math.abs(fe/100-(v.zMax+.07-v.ok))<.011,'nach oben gerechnet reicht der Aufbau nicht: «Aufbau zu knapp», fehlen '+fe+' cm');
const auf0=await ev(()=>CAD.M.terrasse[0].auf||.3);
await ev(()=>{const c=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Aufbau zu knapp/.test(c[1]));const F=CAD.hgFix.find(f=>f[0].test(c[1]));CAD.say(F[2](c))});await W(500);
v=await T();const auf1=await ev(()=>CAD.M.terrasse[0].auf);
ok(Math.abs(auf1-auf0-fe/100)<1e-6&&v.zMax+.07<=v.ok+1e-4&&Math.abs(v.zMin-(v.zd+.13))<.011,'Beheben: Aufbau +'+fe+' cm, höchster Punkt unter OK Terrasse, Mindestdämmung bleibt');
ok((await chk('Aufbau zu knapp')).length===0,'Meldung «Aufbau zu knapp» weg');
// Koten am Hochpunkt und beim Ablauf
await view(6,8,30);await W(400);
const kt=await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],F=C.gef6.felder(t),g=s=>(document.querySelector('[data-g6kt="'+s+'"]')||{}).textContent;return{a:g('a'),b:g('b'),aS:C.kote(C.gef6.zAb(t,F[0].H)),bS:C.kote(C.gef6.zAb(t,F[0].D))}});
ok(kt.a===kt.aS&&kt.b===kt.bS,'Plan: Kote am Hochpunkt '+kt.a+' und beim Ablauf '+kt.b);
// Hochpunkt-Griff an die Ecke [0,15] ziehen (fängt)
const gp=await ev(()=>{const e=document.querySelector('[data-g6g$="|0|h"] circle');if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});
ok(!!gp,'Griff «Hochpunkt» bei angewählter Terrasse');
const ziel=await ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0]+4,b.top+s[1]+3]},[0,14.64]);
if(gp){await p.mouse.move(gp[0],gp[1]);await p.mouse.down();await p.mouse.move((gp[0]+ziel[0])/2,(gp[1]+ziel[1])/2,{steps:4});await p.mouse.move(ziel[0],ziel[1],{steps:4});await p.mouse.up();await W(500)}
const hp=await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],s=C.t3.ent(t).g6||{};return{hp:s.hp0,H:C.gef6.felder(t)[0].H}});
ok(hp.hp&&hp.H&&Math.hypot(hp.H[0]-hp.hp[0],hp.H[1]-hp.hp[1])<1e-6&&hp.hp[0]<.4&&hp.hp[1]>14.2,'Hochpunkt gezogen und an der Ecke gefangen '+JSON.stringify(hp.hp));
// Gefälle im Beton: Schnitt zeigt Beton im Gefälle, Dämmung gleich dick
await p.selectOption('#props [data-hu="gefIn"]','beton');await W(500);
await ev(()=>{const M=CAD.M;M.secs=[{id:'A',a:[6,-1],b:[6,16]}];M.secA='A';CAD.commit()});
const sc=await ev(()=>{const C=CAD,v=C.viewMode;C.viewMode='schnitt';try{const D=C.elevData();const be=D.cuts.filter(c=>c.g6b),da=D.cuts.filter(c=>c.g6&&c.mat==='daemm');
 const th=da.length?da[0].poly:null;let dmx=0;if(th){const n=th.length/2;for(let i=0;i<n;i++)dmx=Math.max(dmx,Math.abs(th[i][1]-th[th.length-1-i][1]))}return{nb:be.length,bh:be.length?be[0].z1-be[0].z0:0,dmx}}finally{C.viewMode=v}});
ok(sc.nb>=1&&sc.bh>.05&&Math.abs(sc.dmx-.12)<.005,'Gefälle im Beton: Beton im Gefälle ('+sc.bh.toFixed(3)+' m Höhenunterschied), Dämmung überall '+sc.dmx.toFixed(3)+' m');
// Fallrohr je Ablauf: aussen an der Fassade mit Leitung, folgt dem Ablauf
const fr=()=>ev(()=>CAD.M.fallrohr.filter(e=>/^T\|/.test(e.key)).map(e=>({key:e.key,p:e.p,da:e.da,innen:!!e.innen})));
let F1=await fr();ok(F1.length===1&&!F1[0].innen&&F1[0].p[1]<0&&Math.abs(F1[0].da[0]-6)<1e-6,'Fallrohr aussen vor der Fassade beim Ablauf '+JSON.stringify(F1));
await ev(()=>{const C=CAD;C.select(null);C.setLevel('OG');C.renderPlan()});await W(300);
ok(await ev(()=>!!document.querySelector('[data-rwl]')),'Plan: Leitung vom Einlauf zum Fallrohr');
await ev(()=>{const C=CAD,t=C.huelle.ana().terr[0],en=C.t3.ent(t,true);en.da={art:'einlauf',p:[9,.5]};C.commit()});await W(400);
F1=await fr();ok(F1.length===1&&Math.abs(F1[0].p[0]-9)<.01&&Math.abs(F1[0].da[0]-9)<1e-6,'Ablauf verschoben: Fallrohr und Leitung gehen mit');
// Rechtsklick auf den Ablauf › Fallrohr innen
await view(9,3,60);await W(300);
const dq=await ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},[9,.5]);
await p.mouse.click(dq[0]+30,dq[1]-30);await W(200);await p.mouse.click(dq[0],dq[1],{button:'right'});await W(400);
const it=p.locator('text=Fallrohr innen (senkrecht durchs Gebäude)');ok(await it.count()>0,'Rechtsklick auf den Ablauf: «Fallrohr innen»');
if(await it.count())await it.first().click();await W(500);
F1=await fr();ok(F1.length===1&&F1[0].innen&&Math.abs(F1[0].p[0]-9)<1e-6,'Fallrohr innen unter dem Einlauf '+JSON.stringify(F1));
ok((await chk('Ablauf ohne Fallrohr|Fallrohr ohne Anschluss')).length===0,'keine Meldung zum Fallrohr');
await p.screenshot({path:'/tmp/253-gefaelle.png'});
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
