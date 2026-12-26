// mod:raum5 – Raumflächen genau aus den Wänden (Christian 21.12.2026: «die Raumflächen hat es recht verrissen»).
// Haus wie im Bild: Aussenwände mit schräger Nordwand, schräge Innenwand (Korridor mit Treppe), zwei schräge Zimmerwände
// (die zweite kopiert und Ende gezogen), Bad mit Wand 3 cm vor der Korridorwand (Lücke < 5 cm). Alles per Klick/Tippen.
// Prüft: Anzahl Räume = Anzahl Felder, jede Fläche = Feld ±0.01 m², keine Überlappung (Räume/Wände), Namen bleiben.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
let fail=0;const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)fail=1};
// polygon-clipping auch hier (unabhängige Nachrechnung)
const PCt=fs.readFileSync('/tmp/cdn/polygon-clipping@0.15.7/package/dist/polygon-clipping.umd.min.js','utf8');const PCm={exports:{}};new Function('module','exports',PCt)(PCm,PCm.exports);const PC=PCm.exports;
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const g=P=>{let Q=area(P)<0?P.slice().reverse():P.slice();Q=Q.map(q=>[Math.round(q[0]*1e6)/1e6,Math.round(q[1]*1e6)/1e6]);return[[...Q,Q[0]]]};
const mpA=mp=>mp.reduce((s,pg)=>s+Math.abs(area(pg[0].slice(0,-1)))-pg.slice(1).reduce((t,h)=>t+Math.abs(area(h.slice(0,-1))),0),0);
const inP=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:900}});p.on('console',m=>{if(m.type()==='warning'&&/raum5/.test(m.text()))console.log('WARN',m.text().slice(0,300))});
try{
 const W=t=>p.waitForTimeout(t);
 await p.evaluate(()=>CAD.raum5.bereit());
 ok(await p.evaluate(()=>CAD.raum5.aktiv),'polygon-clipping geladen, raum5 aktiv');
 // Beispielhaus bleibt unverändert (Räume = Felder)
 const bsp=await p.evaluate(()=>CAD.M.levels.map(l=>CAD.raum5.schief(l.id)));ok(bsp.every(x=>!x),'Beispielhaus: Räume passen schon ('+bsp+')');
 await p.evaluate(()=>{const C=CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.commit();C.setScale(100);C.pv.cx=8.8;C.pv.cy=5.3;C.pv.s=42;C.renderPlan()});await W(200);
 const S=async(x,y)=>p.evaluate(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([x,y]);return[r.left+q[0],r.top+q[1]]},[x,y]);
 const klick=async q=>{await p.mouse.move(...await S(...q),{steps:5});await W(80);await p.mouse.click(...await S(...q));await W(180)};
 const tipp=async t=>{const mm=t.match(/^@(-?[\d.]+),(-?[\d.]+)$/);if(mm){const dx=+mm[1],dy=+mm[2];let an=Math.atan2(dy,dx)*180/Math.PI;if(an<0)an+=360;t='@'+Math.hypot(dx,dy).toFixed(6)+'<'+an.toFixed(9)}const n=await p.evaluate(()=>CAD.M.walls.length);await p.fill('#cmd',t);await p.press('#cmd','Enter');await p.waitForFunction(n=>CAD.M.walls.length>n,n,{timeout:5000});await W(150)};
 const fertig=async()=>{await p.keyboard.press('Escape');await W(80);await p.keyboard.press('Escape');await W(80);await p.waehlen();await W(120)};
 const typ=async t=>{if(await p.$('[data-wt="'+t+'"]')){await p.click('[data-wt="'+t+'"]');await W(100)}};
 // 1. Aussenwände: Süd, Ost per Klick, schräge Nordwand getippt, West zurück zum Anfang
 await p.click('[data-t="wall"]');await W(150);await typ('AW36');await p.fill('#cmd','bezug achse');await p.press('#cmd','Enter');await W(150);// die Masse unten sind Achsmasse
 await klick([0,0]);await klick([17.6,0]);await klick([17.6,7.1]);await tipp('@-17.6,3.5');await klick([0,0]);await fertig();
 let n=await p.evaluate(()=>CAD.M.walls.length);ok(n===4,'4 Aussenwände ('+n+')');
 ok(await p.evaluate(()=>{const w=CAD.M.walls[2];return Math.abs(w.b[0])<1e-6&&Math.abs(w.b[1]-10.6)<1e-5}),'Nordwand schräg bis (0 / 10.60)');
 // 2. schräge Korridorwand parallel zur Nordwand
 await p.click('[data-t="wall"]');await W(150);await typ('IW15');await klick([0,8.2]);await tipp('@17.6,-3.5');await fertig();
 // 3. schräge Zimmerwand S1 von der Südwand bis an die Korridorwand
 const yK=x=>8.2-3.5/17.6*x;
 await p.click('[data-t="wall"]');await W(150);await typ('IW15');await klick([6.6,0]);await tipp('@0.8,'+(yK(7.4)).toFixed(4));await fertig();
 const s1=await p.evaluate(()=>CAD.M.walls[CAD.M.walls.length-1].id);
 // 4. S2 = Kopie von S1 (Kürzel CO, Richtung zeigen, 4.00 tippen), dann oberes Ende an die Korridorwand ziehen
 const G=id=>p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id);return w&&{a:w.a,b:w.b}},id);
 let A=await G(s1);await p.mouse.click(...await S(A.a[0]*.7+A.b[0]*.3,A.a[1]*.7+A.b[1]*.3));await W(200);
 ok(await p.evaluate(id=>CAD.sel===id,s1),'S1 angeklickt');
 const ids0=await p.evaluate(()=>CAD.M.walls.map(w=>w.id));
 await p.keyboard.type('CO');await W(300);await p.mouse.move(...await S(A.a[0]*.7+A.b[0]*.3+3,A.a[1]*.7+A.b[1]*.3),{steps:6});await W(150);
 await p.fill('#cmd','4');await p.press('#cmd','Enter');await W(400);
 let s2=await p.evaluate(ids=>CAD.M.walls.filter(w=>!ids.includes(w.id)).map(w=>w.id)[0],ids0);
 let B=await G(s2);ok(!!B&&Math.abs(B.a[0]-A.a[0]-4)<1e-6&&Math.abs(B.a[1]-A.a[1])<1e-6,'S2 kopiert, 4.00 m daneben ('+(B&&B.a.map(v=>v.toFixed(3)))+')');
 await p.keyboard.press('Escape');await W(100);
 // oberes Ende (ragt 0.80 m in den Korridor) bis an die Korridorwand ziehen
 await p.mouse.click(...await S(B.a[0]*.7+B.b[0]*.3,B.a[1]*.7+B.b[1]*.3));await W(200);
 const top=B.b[1]>B.a[1]?'b':'a',E=B[top],u=[(B.a[0]-B.b[0]),(B.a[1]-B.b[1])],uL=Math.hypot(...u),uu=top==='b'?[u[0]/uL,u[1]/uL]:[-u[0]/uL,-u[1]/uL];
 const tx=E[0]+uu[0]*0.79,ty=E[1]+uu[1]*0.79;// Achse etwa an der Korridorwand (genaue Lage folgt aus dem Ziehen)
 await p.mouse.move(...await S(...E));await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(...await S(E[0]+(tx-E[0])*i/8,E[1]+(ty-E[1])*i/8));await p.mouse.up();await W(300);
 B=await G(s2);const yb=Math.max(B.a[1],B.b[1]),xb=B.a[1]>B.b[1]?B.a[0]:B.b[0];
 ok(yb<yK(xb)+.5&&yb>yK(xb)-.07,'S2 oben gekürzt, endet an/in der Korridorwand (Ende y '+yb.toFixed(3)+', Korridorwand '+yK(xb).toFixed(3)+')');
 // 5. Bad: Wand quer von S1 weg, Wand hoch bis 3 cm vor die Korridorwand (Lücke)
 await p.click('[data-t="wall"]');await W(150);await typ('IW15');await klick([6.6+0.8*4.2/yK(7.4),4.2]);await tipp('@'+(9.6-(6.6+0.8*4.2/yK(7.4))).toFixed(4)+',0');
 const yTop=yK(9.6)-.0625*Math.hypot(1,3.5/17.6)-.03;await tipp('@0,'+(yTop-4.2).toFixed(4));await fertig();
 // 6. Treppe im Korridor
 await p.evaluate(()=>{const C=CAD,st=C.mkStair('EG',[0.9,9.4-0.19886*0.9],[5,9.4-0.19886*5],1.0);C.M.stairs.push(st);C.commit()});
 await W(300);
 // ---- Prüfen ----
 const R=await p.evaluate(()=>{const C=CAD,fx=C.raum5.felder('EG');return{walls:fx.walls,rooms:C.M.rooms.filter(r=>r.lv==='EG').map(r=>({id:r.id,name:r.name,poly:r.poly})),F:fx.F.map(f=>({A:f.A,poly:f.poly}))}});
 console.log('Räume',R.rooms.map(r=>r.name+' '+Math.abs(area(r.poly)).toFixed(2)).join(', '));
 ok(R.F.length===5,'5 geschlossene Felder (Korridor, links, Bad, Mitte, rechts): '+R.F.length);
 ok(R.rooms.length===R.F.length,'Anzahl Räume '+R.rooms.length+' = Anzahl Felder '+R.F.length);
 const dick=(P,d)=>{let Q=area(P)<0?P.slice().reverse():P;const n=Q.length;return Q.map((p,i)=>{const a=Q[(i-1+n)%n],b=Q[(i+1)%n],n1=nrm([p[1]-a[1],a[0]-p[0]]),n2=nrm([b[1]-p[1],p[0]-b[0]]),m=nrm([n1[0]+n2[0],n1[1]+n2[1]]),c=m[0]*n1[0]+m[1]*n1[1];return[p[0]+m[0]*d/c,p[1]+m[1]*d/c]})};
 const nrm=v=>{const l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
 const U0=PC.union(...R.walls.map(g)),Ud=PC.union(...R.walls.map(P=>g(dick(P,1e-4))));
 const holes=[];for(const pg of Ud)for(const h of pg.slice(1))holes.push(h.slice(0,-1));
 const outer=U0.map(pg=>pg[0].slice(0,-1)).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
 // jede Raumfläche = Loch der Wandvereinigung (ausser Bad/Korridor, die über die 3-cm-Lücke ein Loch bilden)
 let maxWall=0,maxPair=0;
 for(const r of R.rooms){const a=Math.abs(area(r.poly));
  const wa=mpA(PC.intersection(g(r.poly),U0));maxWall=Math.max(maxWall,wa);
  const hh=holes.find(h=>inP(labelIn(r.poly),h));const ha=hh?Math.abs(area(hh)):0;
  if(hh&&Math.abs(ha-a)<.01)ok(true,r.name+': Fläche '+a.toFixed(3)+' = Feld '+ha.toFixed(3)+' m²');
  else ok(hh&&a<ha&&R.rooms.filter(x=>inP(labelIn(x.poly),hh)).length===2,r.name+': Fläche '+a.toFixed(3)+' (Feld mit Lücke '+ha.toFixed(3)+')')}
 function labelIn(P){let best=null,bd=-1;const b=[Math.min(...P.map(q=>q[0])),Math.min(...P.map(q=>q[1])),Math.max(...P.map(q=>q[0])),Math.max(...P.map(q=>q[1]))];for(let i=1;i<20;i++)for(let j=1;j<20;j++){const q=[b[0]+(b[2]-b[0])*i/20,b[1]+(b[3]-b[1])*j/20];if(!inP(q,P))continue;let d=1e9;for(let k=0;k<P.length;k++){const a=P[k],c=P[(k+1)%P.length],v=[c[0]-a[0],c[1]-a[1]],t=Math.max(0,Math.min(1,((q[0]-a[0])*v[0]+(q[1]-a[1])*v[1])/(v[0]*v[0]+v[1]*v[1]))) ;d=Math.min(d,Math.hypot(q[0]-a[0]-v[0]*t,q[1]-a[1]-v[1]*t))}if(d>bd){bd=d;best=q}}return best}
 for(let i=0;i<R.rooms.length;i++)for(let j=i+1;j<R.rooms.length;j++)maxPair=Math.max(maxPair,mpA(PC.intersection(g(R.rooms[i].poly),g(R.rooms[j].poly))));
 ok(maxWall<1e-4,'kein Raum über einer Wand (max. '+maxWall.toExponential(1)+' m²)');
 ok(maxPair<1e-4,'keine Überlappung der Räume (max. '+maxPair.toExponential(1)+' m²)');
 const sum=R.rooms.reduce((s,r)=>s+Math.abs(area(r.poly)),0),soll=Math.abs(area(outer))-mpA(U0);
 ok(Math.abs(sum-soll)<.01,'Summe Räume '+sum.toFixed(3)+' = innen ohne Wände '+soll.toFixed(3)+' m² (nur die 3-cm-Lücke fehlt)');
 ok(R.rooms.every(r=>r.poly.every(q=>inP(q,outer)||outer.some((v,k)=>{const c=outer[(k+1)%outer.length];return Math.abs((c[0]-v[0])*(q[1]-v[1])-(c[1]-v[1])*(q[0]-v[0]))<1e-6}))),'alle Räume im Gebäude');
 // Bad hat eigene Fläche trotz 3-cm-Lücke
 const bad=R.F.find(f=>inP([8.6,5.3],f.poly));ok(!!bad&&bad.A>3&&bad.A<6,'Bad trotz 3-cm-Lücke geschlossen ('+(bad&&bad.A.toFixed(2))+' m²)');
 await p.screenshot({path:'/tmp/raum5-1.png'});
 // 7. Namen eintippen, dann Wand verschieben (S2 um 0.30 m) → Räume neu geschnitten, Namen bleiben
 const nm=await p.evaluate(()=>{const C=CAD,rs=C.M.rooms,fn=(x,y)=>rs.find(r=>C.inPoly([x,y],r.poly));const m={Korridor:[3,8.3],Zimmer:[3,3],Bad:[8.6,5.3],'Zimmer Mitte':[9,2],Wohnen:[15,3]};
  for(const [k,q] of Object.entries(m)){const r=fn(...q);if(r){r.name=k;r.nameFix=1}}C.commit();return rs.map(r=>r.name).sort()});
 ok(nm.join()==='Bad,Korridor,Wohnen,Zimmer,Zimmer Mitte','Namen gesetzt: '+nm.join(', '));
 B=await G(s2);await p.mouse.click(...await S(B.a[0]*.6+B.b[0]*.4,B.a[1]*.6+B.b[1]*.4));await W(200);
 ok(await p.evaluate(id=>CAD.sel===id,s2),'S2 angeklickt');
 await p.keyboard.type('MV');await W(300);await p.mouse.move(...await S(B.a[0]*.6+B.b[0]*.4+2,B.a[1]*.6+B.b[1]*.4),{steps:6});await W(150);
 await p.fill('#cmd','0.3');await p.press('#cmd','Enter');await W(500);await p.keyboard.press('Escape');await W(150);
 const B2=await G(s2);ok(Math.abs(B2.a[0]-B.a[0]-.3)<1e-6,'S2 um 0.30 m verschoben');
 const R2=await p.evaluate(()=>{const C=CAD,fx=C.raum5.felder('EG'),rs=C.M.rooms.filter(r=>r.lv==='EG');return{rs:rs.map(r=>({name:r.name,A:Math.abs(C.polyArea(r.poly))})),F:fx.F.map(f=>f.A),schief:C.raum5.schief('EG')}});
 console.log('nach MV',JSON.stringify(R2.rs));
 ok(R2.rs.length===5&&R2.rs.map(r=>r.name).sort().join()===nm.join(),'Namen bleiben nach dem Verschieben');
 const zm=R2.rs.find(r=>r.name==='Zimmer Mitte'),wo=R2.rs.find(r=>r.name==='Wohnen');
 ok(!R2.schief&&zm&&wo&&R2.F.some(a=>Math.abs(a-zm.A)<.01)&&R2.F.some(a=>Math.abs(a-wo.A)<.01),'Zimmer Mitte '+(zm&&zm.A.toFixed(2))+' / Wohnen '+(wo&&wo.A.toFixed(2))+' m² folgen der Wand');
 // 8. Rückgängig holt den alten Schnitt zurück, ohne dass raum5 dazwischenfunkt
 await p.keyboard.press('Control+z');await W(400);
 const R3=await p.evaluate(()=>({w:CAD.M.walls.length,n:CAD.M.rooms.length,sch:CAD.raum5.schief('EG')}));ok(R3.n===5&&!R3.sch,'Ctrl+Z: Wand zurück, 5 Räume passen');
 // 9. Verrissenes Projekt (Rechteck-Räume wie im Bild) → beim Laden bereinigt
 const R4=await p.evaluate(async()=>{const C=CAD,m=JSON.parse(JSON.stringify(C.M));m.rooms=m.rooms.filter(r=>r.name!=='Zimmer Mitte');
  m.rooms.push({id:'Rx1',lv:'EG',name:'Schlafzimmer',nutz:'Schlafen',poly:[[8,-1],[12,-1],[12,3],[8,3]]},{id:'Rx2',lv:'EG',name:'Schlafzimmer b',nutz:'Schlafen',poly:[[7.5,3.2],[9,3.2],[9,4],[7.5,4]]},{id:'Rx3',lv:'EG',name:'Raum ?',nutz:'Wohnen',poly:[[18.5,1],[20,1],[20,2],[18.5,2]]});
  const z=m.rooms.find(r=>r.name==='Zimmer');z.poly=[[0,0],[6,0],[6,6],[0,6]];
  delete m.store;m.ulKey='alt'+Date.now();/* älteres, verrissenes Projekt öffnen */C.undoS=[];C.redoS=[];C.sel=null;C.M=m;C.setModel(m);C.refresh&&C.refresh(true);await new Promise(r=>setTimeout(r,600));
  return{rs:C.M.rooms.map(r=>({name:r.name,A:Math.abs(C.polyArea(r.poly))})),sch:C.raum5.schief('EG'),F:C.raum5.felder('EG').F.length,undo:C.undoS.length}});
 console.log('nach Laden',JSON.stringify(R4));
 ok(!R4.sch&&R4.rs.length===R4.F,'verrissene Räume beim Laden bereinigt: '+R4.rs.length+' Räume = '+R4.F+' Felder');
 ok(R4.rs.some(r=>r.name==='Schlafzimmer')&&!R4.rs.some(r=>r.name==='Raum ?'||r.name==='Schlafzimmer b'),'Name «Schlafzimmer» bleibt, Reste weg: '+R4.rs.map(r=>r.name).join(', '));
 ok(R4.undo===1,'Bereinigung ist ein Rückgängig-Schritt');
 // Bild 1:100
 await p.evaluate(()=>{const C=CAD;C.sel=null;C.setScale(100);C.pv.cx=8.8;C.pv.cy=5.3;C.pv.s=42;C.renderPlan()});await W(300);
 await p.screenshot({path:'/tmp/raum5-ergebnis.png'});
 await p.evaluate(()=>{const C=CAD;C.setScale(50);C.pv.cx=8.8;C.pv.cy=5.3;C.pv.s=42;C.renderPlan()});await W(300);await p.screenshot({path:'/tmp/raum5-50.png'});
}catch(e){console.log('FEHLER '+e.stack);fail=1}
console.log('errs',fail?['Test fehlgeschlagen']:errs);if(fail)process.exitCode=1;await zu()})();
