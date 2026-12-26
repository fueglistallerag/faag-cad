// Beton am Antritt schräg abschneiden (Christian 25.12.2026, rote Linie im Treppenschnitt): zwei Punkte klicken, Griffe, Masse, entfernen;
// wirkt auf Lauf und Decke in Treppenplan, Schnitt 1:50, 3D und Mengen
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});const ev=(f,a)=>p.evaluate(f,a);let n=0;const ok=(c,t,x)=>{console.log((c?'OK ':'FEHLER ')+t+(c||x===undefined?'':' '+JSON.stringify(x)));if(!c)n++};
const nah=(a,b,t=.006)=>Math.abs(a-b)<=t;
await ev(()=>{const C=CAD;C.M.stairs.length=0;C.M.open.length=0;const T=C.M.walls.find(w=>w.lv==='EG').type,eg=C.M.levels.findIndex(l=>l.id==='EG'),og=C.M.levels[eg+1].id;C.M.walls.length=0;C.M.rooms.length=0;
 for(const lv of ['EG',og]){const W=(id,a,b)=>C.M.walls.push({id:id+lv,lv,a,b,type:T});W('A',[0,0],[9,0]);W('B',[9,0],[9,6]);W('C',[9,6],[0,6]);W('D',[0,6],[0,0]);C.M.rooms.push({id:'R'+lv,lv,name:'Wohnen',poly:[[.5,.5],[8.5,.5],[8.5,5.5],[.5,5.5]]})}
 C.M.stairs.push({id:'S1',lv:'EG',a:[2,3],dir:[1,0],w:1,g:.28});C.commit();const st=C.M.stairs[0],k=C.STX.lochS(st);C.M.stairs.push({id:'S2',lv:og,a:[2+k-.43,3],dir:[1,0],w:1,g:.28});C.commit();C.secGet();C.M.secs=[{id:'A',a:[-1,3],b:[10,3]}];C.M.secA='A';C.commit()});
const daten=()=>ev(()=>{const C=CAD,st=C.M.stairs[1],P=C.STX.profil(st),A=C.STX.asc(st),V=Math.abs(C.polyArea(P.beton)),d=C.schraeg.decke('EG')[0];const mt=C.STX.menge(st).V;return{asc:st.asc||null,V,mt,A:A&&{E:A.E,R:A.R,B:A.B,rest:A.rest,w:A.winkel,sH:A.dk&&A.dk.sH,zU:A.dk&&A.dk.zU,zO:A.dk&&A.dk.zO},dv:d?d.V:0,fz:{uh:P.fz.uh,zh:P.fz.zh,zR:P.fz.zR,x0:P.fz.x0}}});
const d0=await daten();ok(!d0.asc&&d0.dv===0,'Ohne Schnitt bleibt die senkrechte Fläche',d0);
// Schnitt 1:50: Treppe wählen, Knopf, zwei Punkte
await ev(()=>{__cad.setView('schnitt');CAD.fitElev&&CAD.fitElev();CAD.select('S2');const C=CAD,q=[2+C.STX.lochS(C.M.stairs[0])+1,C.lvOf('EG').z+2.7];C.pv.cx=q[0]+1;C.pv.cy=q[1];C.pv.s=220;C.renderPlan();C.renderProps()});
await p.waitForSelector('[data-asca=an]');
const pkt=(s,z)=>ev(([s,z])=>{const C=CAD,st=C.M.stairs[1],E=C.elevSetup(),u=(st.a[0]-E.O[0])*E.u[0]+(st.a[1]-E.O[1])*E.u[1]+s*(st.dir[0]*E.u[0]+st.dir[1]*E.u[1]),q=C.W2S([u,C.lvOf(st.lv).z+z]),r=C.svg.getBoundingClientRect();return[q[0]+r.left,q[1]+r.top]},[s,z]);
const sH=await ev(()=>{const C=CAD,st=C.M.stairs[1];return 2+C.STX.lochS(C.M.stairs[0])-st.a[0]});const zU=-.12-.28;
const k=(d0.fz.uh-sH)/.3,su=d0.fz.uh-k*(d0.fz.zh-zU);
await p.click('[data-asca=an]');await p.mouse.click(...await pkt(d0.fz.uh+.01,d0.fz.zh+.01));await p.mouse.move(...await pkt(su+.1,zU));await p.mouse.click(...await pkt(su,zU+.005));
let d=await daten();ok(d.asc&&nah(d.A.E[0],d0.fz.uh)&&nah(d.A.E[1],d0.fz.zh)&&nah(d.A.B[1],zU,.001)&&nah(d.A.B[0],su,.01),'Zwei Punkte im Schnitt: Oberkante der senkrechten Fläche und UK Decke gefangen',d);
ok(nah(d.V,d0.V-.3*(d0.fz.uh-d.A.R[0])/2,.001)&&d.mt<d0.mt,'Betonmenge des Laufs um das Dreieck kleiner',[d.V,d0.V]);
ok(nah(d.dv,.28*(d.A.sH-d.A.B[0])/2*1.04,.004),'Betonmenge der Decke um den Keil kleiner',d.dv);
let c=await ev(()=>{const C=CAD,D=C.elevData(),a=D.cuts.filter(c=>c.asc==='S2');return{n:a.length,p:a[0]&&a[0].poly.length,fl:C.M.stairs[1]&&D.items.concat(D.cuts).filter(x=>x.tb==='S2'&&x.fz&&x.fz.asc).length}});ok(c.n===1&&c.p>=4&&c.fl===1,'Schnitt: Deckenstirn und Lauf schräg',c);
ok(await ev(()=>/Reststärke/.test(document.querySelector('#props').textContent)&&/Bauingenieur/.test(document.querySelector('#props').textContent)),'Reststärke rechts angeschrieben');
// 3D: Decke hat den Streifen ausgespart, dafür den Keil
c=await ev(()=>{const C=CAD,k=C.STX.keile('EG'),d=C.STX.asc(C.M.stairs[1]);return{n:k.length,b:k[0]&&k[0][2]-k[0][0],soll:d.dk.sH-d.dk.sU}});ok(c.n===1&&nah(c.b,c.soll,.002),'3D: Streifen aus der Decke',c);
await ev(()=>__cad.setView('d3'));await p.waitForFunction(()=>CAD.model3&&(()=>{let n=0;CAD.model3.traverse(o=>{if(o.userData.ids&&o.userData.ids.length&&o.userData.ids.every(i=>i==='S2'))n++});return n})()>0||!CAD.model3);c=await ev(()=>{const C=CAD,T=C.THREE,s=C.M.stairs[1],A=C.STX.asc(s),z0=C.lvOf(s.lv).z;C.scene.updateMatrixWorld(true);return[.1,-.05,-.2,-.3].map(z=>{const W=t=>C.T3(s.a[0]+t,s.a[1]+.2,z0+z),a=W(1),R=new T.Raycaster(a,W(0).sub(a).normalize(),0,2),h=R.intersectObject(C.model3,true)[0];return[z,A.s(z),h?1-h.distance:null]})});ok(c.every(q=>q[2]!==null&&nah(q[1],q[2],.004)),'3D: Lauf und Decke bilden eine schräge Fläche',c);
await ev(()=>{__cad.setView('schnitt');CAD.select('S2');const C=CAD;C.pv.cx=2+C.STX.lochS(C.M.stairs[0])+2;C.pv.cy=C.lvOf('EG').z+2.7;C.pv.s=220;C.renderPlan()});
// Griff ziehen
let g=await p.locator('[data-ascg=u]').boundingBox();await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();const z1=await pkt(su-.08,zU);await p.mouse.move(z1[0]+9,z1[1]);await p.mouse.move(...z1);await p.mouse.up();
let e=await daten();ok(e.A&&nah(e.A.B[0],su-.08,.012)&&nah(e.A.E[1],d.A.E[1],.002)&&e.dv>d.dv,'Unteren Griff ziehen: Linie flacher, oben bleibt',e);
// Masse
await p.fill('[data-ascf=w]','60');await p.press('[data-ascf=w]','Tab');e=await daten();ok(nah(e.A.w,60,.05),'Winkel eintippen',e.A);
await p.fill('[data-ascf=a]','40');await p.press('[data-ascf=a]','Tab');e=await daten();ok(nah(e.A.R[0]-e.fz.x0,.4,.001)&&nah(e.A.w,60,.05),'Auflage eintippen',e.A);
await p.fill('[data-ascf=a]','1');await p.press('[data-ascf=a]','Tab');const e2=await daten();ok(nah(e2.A.R[0],e.A.R[0],.001),'Zu wenig Auflage wird nicht angenommen',e2.A);
await p.keyboard.press('Control+z');await p.waitForTimeout(100);e=await daten();ok(e.asc&&!nah(e.A.R[0]-e.fz.x0,.4,.001),'Rückgängig',e.A);
await ev(()=>CAD.select('S2'));await p.click('[data-asca=weg]');e=await daten();ok(!e.asc&&nah(e.V,d0.V,1e-6)&&e.dv===0,'Entfernen: wie vorher',e);
// Treppenplan 1:20 auf dem Blatt
await ev(()=>CAD.detailplan.bereit);await ev(()=>{const C=CAD;C.detailplan.plan('t');const E=C.M.dp.find(E=>E.el==='S2');C.blattEdit.oeffne('dp',E.id+'.1')});await p.waitForFunction(()=>CAD.viewMode==='dp'&&document.querySelector('#beakt'));
const pd=(s,z)=>ev(([s,z])=>{const C=CAD,q=C.detailplan.lageLauf(C.blattEdit.cur('dp')),w=C.W2S([q.S.eL+s,z]),r=C.svg.getBoundingClientRect();return[w[0]+r.left,w[1]+r.top]},[s,z]);
await p.mouse.click(...await pd(.15,.05));await p.waitForSelector('[data-asca=an]');await p.click('[data-asca=an]');await p.mouse.click(...await pd(d0.fz.uh,d0.fz.zh));await p.mouse.move(...await pd(su+.05,zU));await p.mouse.click(...await pd(su,zU));
d=await daten();ok(d.asc&&nah(d.A.B[0],su,.012)&&nah(d.A.E[0],d0.fz.uh,.004),'Im Treppenplan zwei Punkte klicken',d);
ok(await ev(()=>document.querySelectorAll('#beakt [data-dpasc]').length===1&&document.querySelectorAll('[data-ascg]').length===2),'Treppenplan: Masse und Griffe');
g=await p.locator('[data-ascg=o]').boundingBox();await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();const z2=await pd(d0.fz.uh,d0.fz.zh-.1);await p.mouse.move(z2[0]-9,z2[1]);await p.mouse.move(...z2);await p.mouse.up();e=await daten();ok(e.A&&nah(e.A.E[1],d.A.E[1]-.1)&&nah(e.A.B[0],d.A.B[0],.004),'Oberen Griff auf dem Blatt ziehen',e.A);
const blatt=await ev(()=>{const C=CAD,S=C.sheets().find(S=>S.dp&&C.detailplan.eintrag(S.dp).el==='S2');return C.paperSvg(S,true)});ok(/data-dpasc/.test(blatt)&&!/data-ascg/.test(blatt),'Gedruckt ohne Griffe');
ok(await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).some(c=>/schräg abgeschnitten.*Bauingenieur/.test(c[1]))),'Prüfung: vom Bauingenieur bestätigen');
await p.click('[data-asca=an]');await p.keyboard.press('Escape');e=await daten();ok(e.asc&&await ev(()=>!document.querySelector('[data-asca=an].on')),'Esc bricht ab, Schnitt bleibt');
console.log(n?n+' Fehler':'alles OK');console.log('errs',JSON.stringify(errs));await zu();if(n)process.exitCode=1})()
