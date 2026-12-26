// Fast rechtwinklige Wand: Meldung mit «Beheben», danach exakt 90° und dieselben Aussenmasse (mod/rechtwinklig.js, Christian 26.12.2026);
// dazu C.aussenmass.setzeMass (Schnittstelle für die KI-Leiste).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a),ok=(b,t)=>{console.log(b?'ok  ':'FEHLER',t);if(!b)errs.push(t)};
const nah=(a,b,e=1e-5)=>Math.abs(a-b)<e;
const haus=(schief,oben)=>ev(([schief,oben])=>{for(const k of ['walls','rooms','open','stairs','dims','texts','symb'])if(CAD.M.store[k])CAD.M.store[k]=[];for(const k of CAD.XK)if(Array.isArray(CAD.M.store[k.k]))CAD.M.store[k.k]=[];CAD.M.cur='EG';
 const P=[[0,0],[17.31,0],[17.31,oben],[0,10.15]],S=CAD.M.store;[[0,1],[1,2],[2,3],[3,0]].forEach(([i,j],n)=>S.walls.push({id:'W'+(n+1),lv:'EG',a:P[i],b:P[j],type:'AW36'}));CAD.sel=null;CAD.aussenmass.vergessen();CAD.commit();
 const A=CAD.aussenmass,w=id=>CAD.findAny(id);if(oben<10){A.setzeMass('W1',17.575);A.setzeMass('W2',7.05);A.setzeMass('W4',10.56,{ende:0})}
 const w2=w('W2'),L=w2.b[1]-w2.a[1];A.eckeNach('EG',[[...w2.b],[w2.b[0]-L*Math.tan(schief*Math.PI/180),w2.b[1]]]);
 if(oben<10&&schief){A.laengeSetzen(w2,'b','aussen',7.05);A.laengeSetzen(w('W4'),'a','aussen',10.56);A.laengeSetzen(w('W1'),'b','aussen',17.575)}
 CAD.commit();CAD.pv.cx=9;CAD.pv.cy=5;CAD.pv.s=50;CAD.renderPlan()},[schief,oben]);
const G=()=>ev(()=>{CAD.joints();const o={};for(const w of CAD.M.walls)o[w.id]={v:CAD.aussenmass.wlVal(w,'aussen'),g:Math.abs(Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI)};return o});
const M=()=>ev(()=>CAD.CHK.filter(c=>/neben dem rechten Winkel/.test(c[1])).map(c=>c.slice(0,3)));
await haus(0,6.6);ok((await M()).length===0,'gerades Haus mit schräger Wand: keine Meldung');
await haus(.3,6.6);let g=await G(),m=await M();console.log(JSON.stringify(g));
ok(m.length===1&&m[0][2]==='W2'&&/0\.3°/.test(m[0][1]),'eine Meldung an der schiefen Wand: '+JSON.stringify(m));const v=g;
await ev(()=>CAD.select('W2'));await W(400);const b=p.locator('button',{hasText:'Rechtwinklig stellen'}).first();ok(await b.count()>0,'Knopf «Beheben: Rechtwinklig stellen»');await b.click();await W(500);
g=await G();console.log(JSON.stringify(g));ok(nah(g.W2.g,90,1e-6)&&nah(g.W1.g,0,1e-6)&&nah(g.W4.g,90,1e-6),'alle drei Wände exakt rechtwinklig');
for(const k of ['W1','W2','W4'])ok(nah(g[k].v,v[k].v),k+' aussen bleibt '+v[k].v.toFixed(4)+' → '+g[k].v.toFixed(4));
ok((await M()).length===0,'Meldung weg');await p.screenshot({path:'/tmp/t335.png'});
await p.keyboard.press('Control+z');await W(200);ok((await M()).length===1,'Ctrl+Z holt zurück');
await haus(.4,10.15);ok((await M()).some(x=>x[2]==='W2'),'Rechteck mit schiefer Wand gemeldet');await ev(()=>{CAD.rechtwinklig.ausrichten('W2');CAD.commit()});g=await G();ok(nah(g.W2.g,90,1e-6)&&(await M()).length===0,'Rechteck ausgerichtet');
// setzeMass
await haus(0,6.6);let r=await ev(()=>{const A=CAD.aussenmass,n=CAD.undoS.length,a=A.setzeMass('W2',7.2,{bezug:'aussen',ende:1,fest:[{id:'W4',bezug:'aussen',wert:10.56},{id:'W1',bezug:'aussen',wert:17.575}]}),v=['W1','W2','W4'].map(i=>A.wlVal(CAD.findAny(i),'aussen')),vor=JSON.stringify(CAD.M.walls),b=A.setzeMass('W3',20,{fest:[{id:'W4',wert:10.56}]});return{a,v,b,gleich:vor===JSON.stringify(CAD.M.walls),undo:CAD.undoS.length===n,c:A.setzeMass('W99',3)}});
ok(r.a.ok&&nah(r.a.ist,7.2)&&nah(r.v[0],17.575)&&nah(r.v[2],10.56),'setzeMass: Mass genau, feste Masse bleiben');ok(!r.b.ok&&r.b.grund&&r.gleich,'setzeMass: geht nicht auf → unverändert, Grund: '+r.b.grund);ok(r.undo&&!r.c.ok,'setzeMass: kein commit, unbekannte Wand sauber');
await zu();console.log('errs',JSON.stringify(errs))})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
