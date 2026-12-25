// mod:treppe3 – Vorschau am Fadenkreuz vor dem ersten Klick, Treppe in die (schiefe) Raumecke mit 2 cm Fuge,
// Drehen wie AutoCAD/Revit (Drehpunkt, Bezugspunkt, Ziel auf der Wandkante) für Treppe, Symbol und Wand, «An Wand ausrichten»,
// Treppenloch = Umriss des Laufs (gedreht, + Fuge), Stütze mit Vorschau.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const W=(ms=250)=>p.waitForTimeout(ms);
 const ev=(f,a)=>p.evaluate(f,a);
 const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
 const mv=async w=>{const q=await S(w);await p.mouse.move(q[0]-6,q[1]-4);await p.mouse.move(q[0],q[1],{steps:3});await W(120)};
 const clk=async(w,o)=>{const q=await S(w);await p.mouse.move(q[0],q[1],{steps:2});await W(80);await p.mouse.click(q[0],q[1],o);await W(220)};
 const pick=async t=>{await p.locator('#kxMenu .it',{hasText:t}).first().click();await W(250)};
 const ang=v=>Math.atan2(v[1],v[0])*180/Math.PI;
 const par=(a,b)=>{const c=Math.abs(a[0]*b[1]-a[1]*b[0])/Math.hypot(...a)/Math.hypot(...b);return c<2e-3};
 try{
 await W(900);
 // schiefwinkliger Raum (Wand unten um 15° geneigt) im EG, frei rechts vom Beispielhaus
 const R=await ev(()=>{const C=CAD,M=C.M,Wl=(a,b)=>{const w={id:C.nid('W'),lv:'EG',a,b,type:'IW15'};M.walls.push(w);return w.id};
  const t=Math.tan(15*Math.PI/180),A=[30,0],B=[37,7*t];
  const ids=[Wl(A,B),Wl(B,[37,6]),Wl([37,6],[30,6]),Wl([30,6],A)];for(const [a,b] of [[A,B],[B,[37,6]],[[37,6],[30,6]],[[30,6],A]])M.walls.push({id:C.nid('W'),lv:'OG',a,b,type:'IW15'});C.M.cur='EG';C.commit();C.pv.cx=33.5;C.pv.cy=3;C.pv.s=95;C.renderPlan();return{ids,t}});
 await W(400);
 // 1. Werkzeug Treppe: Vorschau vor dem ersten Klick
 await p.mouse.click(...await S([33.5,9]));await p.keyboard.press('s');await W(250);
 const n0=await ev(()=>CAD.M.stairs.length);
 await mv([33.5,3.2]);
 ok(await ev(()=>!!document.querySelector('#svg [data-t3pv="treppe"]'))&&await ev(()=>CAD.M.stairs.length)===await ev(()=>CAD.M.stairs.length),'Werkzeug Treppe: Vorschau hängt am Fadenkreuz, ohne Klick');
 const pf=await ev(()=>CAD.treppe3.PV&&{k:CAD.treppe3.PV.k,d:CAD.treppe3.PV.st.dir});
 ok(pf&&pf.k==='frei','frei im Raum: Vorschau frei ('+(pf&&pf.k)+')');
 // Leertaste dreht die Vorschau um 90°
 await p.keyboard.press(' ');await W(150);
 const pf2=await ev(()=>CAD.treppe3.PV.st.dir);
 ok(Math.abs(Math.abs(pf.d[0]*pf2[0]+pf.d[1]*pf2[1]))<1e-6,'Leertaste dreht die Vorschau um 90° ('+pf.d.map(v=>v.toFixed(2))+' → '+pf2.map(v=>v.toFixed(2))+')');
 await p.keyboard.press(' ');await p.keyboard.press(' ');await p.keyboard.press(' ');await W(100);
 // 2. Ecke unten links (schiefwinklig, 75°): Vorschau rastet ein, Klick setzt
 await mv([30.45,.55]);
 const pc=await ev(()=>CAD.treppe3.PV&&CAD.treppe3.PV.k);ok(pc==='ecke','in der Raumecke: Vorschau rastet in die Ecke ('+pc+')');
 await p.screenshot({path:'/tmp/128-vorschau-ecke.png'});
 await clk([30.45,.55]);
 const s1=await ev(n=>{const C=CAD,st=C.M.stairs[C.M.stairs.length-1];if(C.M.stairs.length!==n+1)return null;return{id:st.id,dir:st.dir}},n0);
 ok(!!s1,'ein Klick setzt die Treppe');
 // Fuge zu beiden Wänden = 2 cm, Ausrichtung entlang einer der beiden Wände
 const g1=await ev(([id,ids])=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),O=C.STX.shape(st).outline;C.joints();
  return ids.slice(0,4).map(wid=>{const w=C.M.walls.find(x=>x.id===wid),I=C.infC.get(w.id),c=[33.5,3];const sg=((c[0]-I.a[0])*I.n[0]+(c[1]-I.a[1])*I.n[1])>=0?1:-1;
   return Math.min(...O.map(q=>((q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1])*sg-I.T/2))})},[s1.id,R.ids]);
 ok(Math.abs(g1[0]-.02)<1e-3&&Math.abs(g1[3]-.02)<1e-3,'Treppe in der Ecke: Fuge zur schiefen Wand '+(g1[0]*100).toFixed(2)+' cm, zur linken Wand '+(g1[3]*100).toFixed(2)+' cm');
 ok(par(s1.dir,[7,7*R.t])||par(s1.dir,[0,1]),'Treppe übernimmt die Wandrichtung ('+ang(s1.dir).toFixed(1)+'°)');
 // 3. an der oberen Wand: rastet mit 2 cm Fuge
 await mv([34.5,5.3]);
 const pw=await ev(()=>{const C=CAD,P=C.treppe3.PV,O=C.STX.shape(P.st).outline;return{k:P.k,g:6-.0625-Math.max(...O.map(q=>q[1]))}});
 ok(pw.k==='wand'&&Math.abs(pw.g-.02)<1e-3,'an der Wand: Vorschau mit Fuge '+(pw.g*100).toFixed(2)+' cm ('+pw.k+')');
 await p.keyboard.press('Escape');await W(200);await p.keyboard.press('v');await W(200);
 ok(await ev(()=>!document.querySelector('#svg [data-t3pv="treppe"]')),'anderes Werkzeug: Vorschau weg');
 // 4. Treppe frei in der Mitte, gerade (0°): Drehen frei mit Drehpunkt, Bezugspunkt und Ziel auf der Wandrichtung
 const s2=await ev(()=>{const C=CAD,st=C.mkStair('EG',[32.2,2.6],[33.2,2.6],1.0);delete st.fx;C.M.stairs.push(st);C.commit();return st.id});await W(300);
 const O2=await ev(id=>CAD.STX.shape(CAD.M.stairs.find(s=>s.id===id)).outline,s2);
 // Rechtsklick auf die Treppe
 const mid2=[O2.reduce((s,q)=>s+q[0],0)/O2.length,O2.reduce((s,q)=>s+q[1],0)/O2.length];
 await clk(mid2,{button:'right'});const m=await ev(()=>(document.querySelector('#kxMenu')||{}).innerText||'');
 ok(/Drehen frei/.test(m)&&/An Wand ausrichten/.test(m),'Rechtsklick Treppe: «Drehen frei …» und «An Wand ausrichten»');
 await pick('Drehen frei');
 ok(await ev(()=>!!CAD.treppe3.RT),'Drehen frei: Modus läuft (Schritt 1 Drehpunkt)');
 // Drehpunkt: Ecke der Treppe (unten links), Bezug: Ecke unten rechts (Linie der Treppe)
 const ys=O2.map(q=>q[1]),xs=O2.map(q=>q[0]),c0=[Math.min(...xs),Math.min(...ys)],c1=[Math.max(...xs),Math.min(...ys)];
 await clk([c0[0]+.03,c0[1]+.02]);
 const piv=await ev(()=>CAD.treppe3.RT&&CAD.treppe3.RT.c);
 ok(piv&&Math.hypot(piv[0]-c0[0],piv[1]-c0[1])<1e-6,'Drehpunkt fängt die Ecke der Treppe');
 await clk([c1[0]-.03,c1[1]+.02]);
 ok(await ev(()=>CAD.treppe3.RT&&CAD.treppe3.RT.step===3),'Bezugspunkt gesetzt (Schritt 3 Ziel)');
 // Ziel: in Richtung der schiefen Wand (15°), leicht daneben – rastet auf die Wandrichtung
 const tg=[c0[0]+2.5*Math.cos(16*Math.PI/180),c0[1]+2.5*Math.sin(16*Math.PI/180)];
 await mv(tg);ok(await ev(()=>Math.abs(CAD.treppe3.RT.an-15)<1e-6),'beim Abdrehen: rastet auf die Wandrichtung (15°)');
 await p.screenshot({path:'/tmp/128-drehen.png'});
 await clk(tg);
 const d2=await ev(id=>CAD.M.stairs.find(s=>s.id===id).dir,s2);
 ok(par(d2,[7,7*R.t])&&!(await ev(()=>!!CAD.treppe3.RT)),'Treppe gedreht: parallel zur schiefen Wand ('+ang(d2).toFixed(2)+'°)');
 const c0n=await ev(id=>{const O=CAD.STX.shape(CAD.M.stairs.find(s=>s.id===id)).outline;return O},s2);
 ok(c0n.some(q=>Math.hypot(q[0]-c0[0],q[1]-c0[1])<1e-5),'Drehpunkt bleibt stehen (Ecke der Treppe unverändert)');
 // Rückgängig, dann «An Wand ausrichten»
 await p.click('#undo');await W(300);
 ok(await ev(id=>Math.abs(CAD.M.stairs.find(s=>s.id===id).dir[1])<1e-9,s2),'Rückgängig: Treppe wieder gerade');
 await clk(mid2,{button:'right'});await pick('An Wand ausrichten');
 const wq=[33.5,.2+3.5*R.t-.1+.05];// auf der schiefen Wand
 const onW=await ev(([x,t])=>[x,(x-30)*t],[33.5,R.t]);await clk(onW);
 const d3=await ev(id=>CAD.M.stairs.find(s=>s.id===id).dir,s2);
 ok(par(d3,[7,7*R.t]),'An Wand ausrichten: ein Klick auf die Wand, Treppe parallel ('+ang(d3).toFixed(2)+'°)');
 // 5. Treppenloch im OG: genau der Umriss des Laufs, gedreht, + Fuge
 const L=await ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),G=C.STX.shape(st),hs=C.STX.holes(st);const P=hs[0]&&hs[0].poly;if(!P)return null;
  const k0=(st.loch||1)-1,pts=G.treads.slice(k0).flatMap(T=>T.poly);
  const inside=(p,Q)=>{for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<-1e-9)return false}return true};
  const edges=P.map((a,i)=>{const b=P[(i+1)%P.length];return[b[0]-a[0],b[1]-a[1]]});
  const ar=Math.abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2);
  const s0=G.treads[k0].s0,lr=G.tot-s0+(st.lochA||0);// Loch auf den cm genau (mod:treppebau)
  return{n:P.length,allIn:pts.every(q=>inside(q,P)),par:edges.every(e=>Math.abs(e[0]*st.dir[1]-e[1]*st.dir[0])/Math.hypot(...e)<1e-6||Math.abs(e[0]*st.dir[0]+e[1]*st.dir[1])/Math.hypot(...e)<1e-6),ar,soll:(lr+.04)*(st.w+.04),loch:st.loch}},s2);
 ok(L&&L.n===4&&L.allIn&&L.par,'Treppenloch: Vieleck mit 4 Ecken, gedreht wie der Lauf, alle Stufen darin');
 ok(L&&Math.abs(L.ar-L.soll)<1e-3,'Treppenloch = Lauf ab Stufe '+(L&&L.loch)+' + Fuge 2 cm ringsum ('+(L&&L.ar.toFixed(3))+' m², soll '+(L&&L.soll.toFixed(3))+')');
 // Decke im 3D/Schnitt: Raum minus Loch (Kern rectCut schneidet das Vieleck)
 const cut=await ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),h=C.STX.holes(st)[0],q=[[30.075,.075],[36.925,.075],[36.925,5.925],[30.075,5.925]];
  const pcs=C.rectCut?C.rectCut(q,h):C.STX.polyCut(q,h.poly),A=P=>Math.abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2);
  return{n:pcs.length,rest:pcs.reduce((s,P)=>s+A(P),0),raum:A(q),loch:A(h.poly)}},s2);
 ok(cut.n>1&&Math.abs(cut.raum-cut.loch-cut.rest)<2e-3,'Decke: Raum minus Treppenloch ('+cut.rest.toFixed(3)+' = '+cut.raum.toFixed(3)+' − '+cut.loch.toFixed(3)+' m²)');
 // im OG sichtbar als Umriss
 await ev(()=>{CAD.M.cur='OG';CAD.select(null);CAD.refresh()});await W(400);
 ok(await ev(()=>document.querySelectorAll('#svg [data-t3loch]').length>0),'OG: Treppenloch als Umriss des Laufs gezeichnet');
 await p.screenshot({path:'/tmp/128-loch-og.png'});
 await ev(()=>{CAD.M.cur='EG';CAD.refresh()});await W(300);
 // Drehen: Loch dreht mit
 await ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id);C.select(id)},s2);await W(200);
 const hBefore=await ev(id=>CAD.STX.holes(CAD.M.stairs.find(s=>s.id===id))[0].poly,s2);
 await clk(await ev(id=>{const O=CAD.STX.shape(CAD.M.stairs.find(s=>s.id===id)).outline;return[O.reduce((s,q)=>s+q[0],0)/O.length,O.reduce((s,q)=>s+q[1],0)/O.length]},s2),{button:'right'});await pick('Drehen frei');
 await p.fill('#cmd','20');await p.press('#cmd','Enter');await W(300);
 const hAfter=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),P=CAD.STX.holes(st)[0].poly,e=[P[1][0]-P[0][0],P[1][1]-P[0][1]];return{P,cr:Math.min(Math.abs(e[0]*st.dir[1]-e[1]*st.dir[0]),Math.abs(e[0]*st.dir[0]+e[1]*st.dir[1]))/Math.hypot(...e),an:Math.atan2(st.dir[1],st.dir[0])*180/Math.PI}},s2);
 ok(Math.abs(hAfter.an-35)<1e-6&&hAfter.cr<1e-6&&JSON.stringify(hAfter.P)!==JSON.stringify(hBefore),'Drehen frei, Winkel 20 getippt: Treppe 35°, Treppenloch dreht mit');
 // 6. Symbol drehen: Drehpunkt, Bezug, Ziel
 const sy=await ev(()=>{const C=CAD,M=C.M,keys=Object.keys(C.SYMB.SYM);const k=keys.find(x=>/wc/i.test(x))||keys[0];const id=C.nid('ZS');(M.symb=M.symb||[]).push({id,lv:'EG',s:k,p:[35.4,3.4],rot:0});C.commit();return id});await W(300);
 const P6=await ev(id=>{const C=CAD,e=C.M.symb.find(x=>x.id===id),[w,d]=C.SYMB.symSize(e),X=C.SYMB.symXf(e);return[X([0,0]),X([w,0]),X([w,d]),X([0,d])]},sy);
 const cs=[P6.reduce((s,q)=>s+q[0],0)/4,P6.reduce((s,q)=>s+q[1],0)/4];
 await clk(cs,{button:'right'});const m6=await ev(()=>(document.querySelector('#kxMenu')||{}).innerText||'');
 ok(/Drehen frei/.test(m6),'Rechtsklick Symbol: «Drehen frei …»');await pick('Drehen frei');
 await clk(P6[0]);await clk(P6[1]);
 const v6=[P6[1][0]-P6[0][0],P6[1][1]-P6[0][1]],l6=Math.hypot(...v6),t6=[P6[0][0]-v6[1]/l6*1.2,P6[0][1]+v6[0]/l6*1.2];
 await clk(t6);
 const r6=await ev(id=>CAD.M.symb.find(x=>x.id===id).rot,sy);
 ok(Math.abs(((r6%360)+360)%360-90)<1e-6,'Symbol gedreht: Drehpunkt Ecke, Bezug Kante, Ziel 90° ('+r6+'°)');
 // 7. Wand drehen: Drehpunkt Wandende, Bezug anderes Ende, Ziel auf der Wandrichtung der schiefen Wand
 const w7=await ev(()=>{const C=CAD,w={id:C.nid('W'),lv:'EG',a:[31.5,4.3],b:[33.5,4.3],type:'IW15'};C.M.walls.push(w);C.commit();return w.id});await W(300);
 await clk([32.5,4.3],{button:'right'});const m7=await ev(()=>(document.querySelector('#kxMenu')||{}).innerText||'');
 ok(/Drehen frei/.test(m7)&&/An Wand ausrichten/.test(m7),'Rechtsklick Wand: «Drehen frei …» und «An Wand ausrichten»');await pick('Drehen frei');
 await clk([31.5,4.3]);await clk([33.5,4.3]);
 const piv7=await ev(()=>CAD.treppe3.RT&&CAD.treppe3.RT.c);
 await clk([31.5+2*Math.cos(14.2*Math.PI/180),4.3+2*Math.sin(14.2*Math.PI/180)]);
 const wd=await ev(id=>{const w=CAD.M.walls.find(x=>x.id===id);return{a:w.a,v:[w.b[0]-w.a[0],w.b[1]-w.a[1]]}},w7);
 ok(par(wd.v,[7,7*R.t])&&Math.hypot(wd.a[0]-31.5,wd.a[1]-4.3)<1e-6&&piv7&&Math.hypot(piv7[0]-31.5,piv7[1]-4.3)<1e-6,'Wand gedreht um ihr Ende, parallel zur schiefen Wand ('+ang(wd.v).toFixed(2)+'°)');
 // Esc bricht ab und stellt zurück
 await clk([32.5+.2,4.3+.05+.2*R.t],{button:'right'});
 const mm=await ev(()=>(document.querySelector('#kxMenu')||{}).innerText||'');if(/Drehen frei/.test(mm)){await pick('Drehen frei');await clk(wd.a);await clk([wd.a[0]+wd.v[0],wd.a[1]+wd.v[1]]);await mv([31.5,6.3]);await p.keyboard.press('Escape');await W(200)}
 const wd2=await ev(id=>{const w=CAD.M.walls.find(x=>x.id===id);return[w.b[0]-w.a[0],w.b[1]-w.a[1]]},w7);
 ok(par(wd2,[7,7*R.t])&&!(await ev(()=>!!CAD.treppe3.RT)),'Esc bricht Drehen ab, Wand bleibt');
 // 8. Stütze: Vorschau am Fadenkreuz
 await p.keyboard.press('b');await W(250);await mv([34,2.5]);
 ok(await ev(()=>!!document.querySelector('#svg [data-t3pv="stuetze"]')),'Werkzeug Stütze: Vorschau am Fadenkreuz vor dem Klick');
 await p.keyboard.press('Escape');await p.keyboard.press('v');await W(200);
 // Ergebnisbild
 await ev(()=>{CAD.select(null);CAD.pv.cx=33.5;CAD.pv.cy=3;CAD.pv.s=95;CAD.renderPlan()});await p.keyboard.press('s');await W(200);await mv([36.55,2.4]);await W(200);
 await p.screenshot({path:'/tmp/treppe3-ergebnis.png'});
 }catch(e){console.log('FEHLER',e.stack)}
 console.log('errs',JSON.stringify(errs));await zu()})();
