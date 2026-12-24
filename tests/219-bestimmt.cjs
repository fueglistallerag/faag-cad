// Reicht die Vermassung? (Christian 24.12.2026: «wie der Baumeister die Wände stellt und auch wir die Pläne zeichnen, wenn mit der Vermassung alles
// gezeichnet werden und gebaut werden kann, dann haben wir genug Vermassung»). Das CAD rechnet nach, was aus den Massen folgt, und ergänzt den Rest.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});
try{
 const fehlt=lv=>p.evaluate(lv=>{if(lv)CAD.M.cur=lv;CAD.scale=50;CAD.fitPlan();CAD.renderPlan();return CAD.innenmass.pruefung(CAD.M.cur).map(x=>x.art+':'+(x.o||x.w||''))},lv);
 const ketten=()=>p.evaluate(()=>CAD.innenmass.layout(CAD.M.cur).filter(K=>K.art==='kette').map(K=>K.keys[0]+' '+K.seg.map(s=>s.t.replace(/<.*?>/g,'')).join('|')));
 for(const lv of ['EG','OG']){const f=await fehlt(lv);ok(!f.length,'Musterhaus '+lv+': jede Wand und Öffnung bestimmt '+f)}
 // Gegenprobe: ohne die Kette mit den Türen meldet die Prüfung genau diese Türen
 await fehlt('EG');await p.evaluate(()=>{CAD.M.innenAus=['m:W5'];CAD.renderPlan()});let f=await fehlt();
 ok(['oeffnung:T2','oeffnung:T3'].every(x=>f.includes(x)),'Kette gelöscht: Prüfung nennt die Türen '+f);ok(!(await ketten()).some(k=>/^m:W5 /.test(k)),'gelöschte Kette kommt nicht von selbst wieder');
 await p.evaluate(()=>{delete CAD.M.innenAus;CAD.renderPlan()});ok(!(await fehlt()).length,'zurückgeholt: wieder vollständig');
 // Vorwand: in der bestehenden Kette ergänzt; freistehende Wand mit Tür: eigenes Mass
 const vor=(await ketten()).length;
 await p.evaluate(()=>{const C=CAD;C.addWall('EG',[2,1.2],[2,2.8],'IW15');C.commit()});f=await fehlt();const K=await ketten();
 ok(!f.length&&K.length>vor,'freistehende Wand im Zimmer: Lage, Länge und Dicke ergänzt '+JSON.stringify(K.filter(k=>/^q:/.test(k))));
 ok(K.length-vor<=3,'höchstens drei kurze Masse dafür: '+(K.length-vor));
 // Klick auf die Wand dort, wo ihr kurzes Mass darüberliegt: die Wand
 const kl=await p.evaluate(()=>{const w=CAD.M.walls[CAD.M.walls.length-1],I=CAD.infC.get(w.id),K=CAD.innenmass.layout('EG').find(K=>K.keys[0]==='q:'+w.id&&Math.abs(K.u[0]*I.u[0]+K.u[1]*I.u[1])<.01),t=(K.a[0]-I.a[0])*I.u[0]+(K.a[1]-I.a[1])*I.u[1],q=CAD.W2S(CAD.pt(I,t,.03)),r=CAD.svg.getBoundingClientRect();return{id:w.id,x:q[0]+r.left,y:q[1]+r.top}});
 await p.mouse.click(kl.x,kl.y);await p.waitForTimeout(200);ok(await p.evaluate(id=>CAD.sel===id,kl.id),'Klick auf die Wand unter dem kurzen Mass wählt die Wand');await p.keyboard.press('Escape');
 await p.keyboard.press('Control+z');
 // schiefes Haus mit schiefer Zwischenwand und Tür
 await p.evaluate(()=>{const C=CAD;C.setModel(C.blank());C.M.cur='EG';const W=(a,b,t)=>C.addWall('EG',a,b,t||'AW36');W([0,0],[9,0]);W([9,0],[9,5]);W([9,5],[1.4,7]);W([1.4,7],[0,0]);W([4,0],[5,6.05],'IW15');W([4.5,3],[9,3],'IW15');C.commit();return C.raum5.bereit()});
 await p.evaluate(()=>{const C=CAD;[[2,3],[7,1.5],[7,4]].forEach((q,i)=>{if(C.M.rooms.some(r=>C.inPoly(q,r.poly)))return;const g=C.raum5.felder('EG').F.find(f=>C.inPoly(q,f.poly));if(g)C.addRoom('EG',g.poly,null,'Zimmer '+(i+1),'auto')});C.commit()});
 f=await fehlt();ok(await p.evaluate(()=>CAD.M.rooms.length>=3),'schiefes Haus mit drei Räumen');ok(!f.length,'schiefes Haus: alles bestimmt '+f+' '+JSON.stringify(await ketten()));
 // jede Zahl trägt etwas bei oder gehört zur Kette einer Wand: keine Kette ohne Wand
 ok((await ketten()).every(k=>/^[mq]:W/.test(k)),'jede Kette gehört zu einer Wand');
 // übernommenes Mass, dessen Raum weg ist: der Punkt ohne Wand fällt weg; ein selbst gesetztes Mass bleibt, wie es ist
 const los=await p.evaluate(()=>{const C=CAD,P=()=>[[4.4,2],[8.82,2],[12,2]];C.M.dims.push({id:'D90',lv:'EG',pts:P(),dir:[1,0],base:[0,2],ia:['s:alt']},{id:'D91',lv:'EG',pts:P(),dir:[1,0],base:[0,2.2]});C.commit();return['D90','D91'].map(i=>C.M.dims.find(d=>d.id===i)?.pts.length)});
 ok(los[0]===2&&los[1]===3,'loses Ende weg, eigenes Mass bleibt '+los);await p.evaluate(()=>{CAD.M.dims=CAD.M.dims.filter(d=>!/^D9/.test(d.id));CAD.commit()});
 // Loggia, deren Umriss über die Wand ins Zimmer reicht: kein Mass endet mitten im Zimmer
 const mitten=await p.evaluate(()=>{const C=CAD;C.setModel(C.blank());C.M.cur='EG';C.scale=50;const W=(a,b,t)=>C.addWall('EG',a,b,t||'AW36');W([0,0],[5,0]);W([5,0],[5,5]);W([5,5],[0,5]);W([0,5],[0,0]);W([5,5],[9,5]);W([9,0],[5,0]);C.commit();
  C.M.rooms.push({id:'R1',lv:'EG',name:'Wohnen',poly:[[.18,.18],[4.82,.18],[4.82,4.82],[.18,4.82]]},{id:'R2',lv:'EG',name:'Loggia',poly:[[4.2,.18],[9,.18],[9,4.82],[4.2,4.82]]});C.renderPlan();
  return C.innenmass.layout('EG').filter(K=>K.art==='kette').flatMap(K=>K.pts).filter(q=>Math.abs(q[0]-4.2)<.05).length});
 ok(mitten===0,'Umriss über die Wand hinaus: kein Mass endet im Zimmer '+mitten);
 // 1:200: Verbindungslinie eines Raumnamens läuft durch keinen anderen Raum
 const quer=await p.evaluate(()=>{const C=CAD;C.setModel(C.blank());C.M.cur='EG';const R=[];for(let i=0;i<3;i++)for(let j=0;j<4;j++){const x=i*1.3,y=j*1.3,P=[[x,y],[x+1.2,y],[x+1.2,y+1.2],[x,y+1.2]];C.addRoom('EG',P,null,'Hauswirtschaft '+i+j,'auto');}C.commit();for(const r of C.M.rooms)R.push(r.poly);C.scale=200;C.fitPlan();C.renderPlan();
  const L=[...C.svg.querySelectorAll('[data-fahner] line')];let q=0;for(const l of L){const a=['x1','y1','x2','y2'].map(k=>+l.getAttribute(k)),r=new Set();for(let t=0;t<=1;t+=.01){const w=C.S2W(a[0]+(a[2]-a[0])*t,a[1]+(a[3]-a[1])*t);R.forEach((P,i)=>{if(C.inPoly(w,P))r.add(i)})}if(r.size>1)q++}return[L.length,q]});
 ok(quer[0]>0&&quer[1]===0,'1:200: Hinweislinien nur durch den eigenen Raum '+quer);
}catch(e){console.log(String(e.stack||e).slice(0,900));errs.push(String(e).slice(0,300))}
console.log('errs',JSON.stringify(errs));await zu()})();
