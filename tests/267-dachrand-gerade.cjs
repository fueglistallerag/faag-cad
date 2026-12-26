// Dachrand je Kante (Christian 25.12.2026 16:59: «wenn wir einen auskragenden Dachrand haben, dann braucht es das eine Detail, wenn es ein
// gerader Dachrand ist, dann braucht es das andere Detail»): Kante mit Vorsprung = Detail 11/27 (Vordach), Kante ohne Vorsprung = Detail 05:
// Fassadendämmung bis unter die Abdeckung hochgezogen, Blech 5 % nach innen, Tropfkante vor der Fassade, Abdichtung innen hochgezogen.
// Umstellen über den Dachvorsprung der Kante; das Dach wird nie von selbst grösser.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 M.levels.splice(1);M.levels[0].id='EG';M.cur='EG';M.roof={typ:'flach'};
 const P=[[0,0],[10,0],[10,8],[0,8]];for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:'EG',a:P[i],b:P[(i+1)%4],type:'AW36'});
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,7.8],[.2,7.8]]});C.commit();
 C.flachdach.standard();C.dach4.alle(.6);C.commit()});await W(500);
const g0=await ev(()=>{const g=CAD.roofGeo();return{v:g.vors,d05:g.solids.filter(s=>s.d05).length,rand:!!g.rand}});
ok(g0.rand&&g0.v.every(v=>Math.abs(v-.6)<1e-6)&&!g0.d05,'Vorsprung 60 cm überall: Vordach nach Detail 11/27, kein Detail 05');
// eine Kante gerade
const ki=await ev(()=>{const g=CAD.roofGeo();let k=0;g.edges.forEach((e,i)=>{if(e.n[1]<-.9)k=i});CAD.dach4.setEdge(k,0);return k});await W(500);
const g1=await ev(k=>{const C=CAD,g=C.roofGeo(),e=g.edges[k],dT=C.flachdach.aussenD(e),S=g.solids.filter(s=>s.d05),dm=S.find(s=>s.mat==='daemm'),bl=S.filter(s=>s.blech);
 const sOf=q=>(q[0]-e.a[0])*e.n[0]+(q[1]-e.a[1])*e.n[1];const ds=dm?dm.bot.map(sOf):[];const bs=bl.flatMap(s=>s.bot.map(sOf));
 return{v:g.vors,dT,d0:Math.max(...ds),d1:Math.min(...ds),zTop:dm?Math.max(...dm.top.map(q=>q[2])):0,zR:g.zR,blMax:Math.max(...bs),blMin:Math.min(...bs),blTop:Math.max(...bl.flatMap(s=>s.top.map(q=>q[2]))),
  gef:(()=>{const c=bl.find(s=>Math.abs(Math.max(...s.bot.map(sOf))-Math.min(...s.bot.map(sOf)))>.1);if(!c)return 0;const o=c.top.map(q=>[sOf(q),q[2]]).sort((a,b)=>b[0]-a[0]);return(o[0][1]-o[o.length-1][1])/(o[0][0]-o[o.length-1][0])})(),
  andere:g.solids.filter(s=>s.d05&&s.mat==='daemm').length}},ki);
ok(Math.abs(g1.v[ki])<1e-6&&g1.v.filter(v=>v>.5).length===3,'nur diese Kante ohne Vorsprung, die anderen behalten 60 cm');
ok(g1.andere===1&&Math.abs(g1.dT-.175)<.03,'Detail 05 nur an der geraden Kante; Dämmstärke aus der Wand ('+g1.dT.toFixed(3)+')');
ok(Math.abs(g1.d0)<.002&&Math.abs(g1.d1+g1.dT)<.002,'Dämmung bündig mit der Fassade, so stark wie die Fassadendämmung');
ok(g1.zTop>g1.zR&&g1.blTop>g1.zTop,'Dämmung bis unter die Abdeckung, Blech obenauf ('+g1.zTop.toFixed(3)+' / '+g1.blTop.toFixed(3)+')');
ok(Math.abs(g1.blMax-.03)<.002&&g1.blMin<-g1.dT,'Blech 3 cm vor der Fassade (Tropfkante) und über die Dämmung nach innen');
ok(Math.abs(g1.gef-.05)<.005,'Abdeckung 5 % nach innen ('+(g1.gef*100).toFixed(1)+' %)');
// Schnitt durch die gerade Kante: Dachaufbau endet an der Dämmung, Aufbordung und Beschriftung
await ev(k=>{const C=CAD,g=C.roofGeo(),e=g.edges[k],m=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2];C.M.secs=C.M.secs||[];if(!C.M.secs[0])C.M.secs.push({id:'S1',name:'Schnitt A'});
 C.M.secs[0].a=[m[0]-e.n[0]*4,m[1]-e.n[1]*4];C.M.secs[0].b=[m[0]+e.n[0]*3,m[1]+e.n[1]*3];C.commit()},ki);await W(400);
await p.click('#pbtree >> text=Schnitt A');await W(1200);await ev(()=>CAD.setScale(50));await W(800);
const s1=await ev(()=>{const svg=document.querySelector('#svg');return{d05:!!svg.querySelector('[data-d05] polyline'),txt:/Detail 05/.test(svg.textContent),keil:!!svg.querySelector('[data-d05] polygon')}});
ok(s1.d05&&s1.keil,'Schnitt: Abdichtung innen hochgezogen und Bitumenkeil');ok(s1.txt,'Schnitt: «Dachrand gerade (Detail 05)» angeschrieben');
const s2=await ev(()=>{const C=CAD,D=C.elevData();const k=(D.d05||[])[0];if(!k)return null;const ui=k.u-k.s*k.d;const L=D.cuts.filter(c=>c.ty==='dach'&&c.mat!=='holz');
 const rand=L.map(c=>k.s>0?c.u1:c.u0);return{n:L.length,ok:rand.every(v=>Math.abs(v-ui)<.004||Math.abs(v-ui)>1)}});
ok(s2&&s2.n>0&&s2.ok,'Schnitt: Dachaufbau endet an der hochgezogenen Dämmung');
// zurück auf Vorsprung: wieder Detail 11/27
await ev(k=>{CAD.dach4.setEdge(k,.6)},ki);await W(300);ok(await ev(()=>!CAD.roofGeo().solids.some(s=>s.d05)),'Vorsprung wieder eintippen: Vordach nach Detail 11/27');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
