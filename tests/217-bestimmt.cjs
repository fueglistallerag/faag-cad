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
}catch(e){console.log(String(e.stack||e).slice(0,900));errs.push(String(e).slice(0,300))}
console.log('errs',JSON.stringify(errs));await zu()})();
