// Test 219 (mod:dach4, Christian 24.12.2026, Bild Attikadach «halb geschnitten»): schliesst eine Ecke der obersten Wände
// nicht ganz (7 cm Lücke, gedrehte Attika wie im Pilotprojekt), bleibt der Dachumriss vollständig statt eines Dreiecks.
// Erfundenes Beispielhaus, schräg gedreht.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
const r=await p.evaluate(async()=>{const C=CAD,M=C.M;M.roof.typ='flach';C.commit();await new Promise(r=>setTimeout(r,200));
 const top=M.levels[M.levels.length-1].id,n0=C.roofGeo().edges.length,nv=4;
 // ganzes Haus um 12° drehen (schiefe Wände wie 911)
 const a=12*Math.PI/180,rot=q=>[q[0]*Math.cos(a)-q[1]*Math.sin(a),q[0]*Math.sin(a)+q[1]*Math.cos(a)];
 for(const w of M.walls){w.a=rot(w.a);w.b=rot(w.b)}C.commit();await new Promise(r=>setTimeout(r,200));const n1=C.roofGeo().edges.length;
 // oberste Wände neu: leicht schiefes Viereck (Winkel 89.4°/90.6°) mit offener Ecke (7 cm), wie eine gedrehte Attika
 const ar=P=>{let s=0;for(let i=0;i<P.length;i++){const j=(i+1)%P.length;s+=P[i][0]*P[j][1]-P[j][0]*P[i][1]}return Math.abs(s/2)};
 const ws=M.walls.filter(w=>w.lv===top&&/Aussen/.test((C.WT[w.type]||{}).name||''));window.__t219=ws.length;const ty=ws[0].type;
 M.store.walls=M.store.walls.filter(w=>w.lv!==top);const Q=[[0,0],[7,-1.5],[9.1,8.5],[2.1,10.03]];
 for(let k=0;k<4;k++){const a=Q[k],b=Q[(k+1)%4];M.store.walls.push({id:'W219'+k,lv:top,type:ty,a:[...a],b:k===3?[b[0]+.072,b[1]-.016]:[...b],h:2.8})}
 C.commit();await new Promise(r=>setTimeout(r,300));
 const b=3*Math.PI/180,rb=q=>[q[0]*Math.cos(b)-q[1]*Math.sin(b),q[0]*Math.sin(b)+q[1]*Math.cos(b)];let schlecht=[],g;
 for(let k=0;k<30;k++){for(const w of M.walls){w.a=rb(w.a);w.b=rb(w.b)}C.commit();g=C.roofGeo();if(g.edges.length!==nv)schlecht.push((12+3*k)+'°:'+g.edges.length)}
 return{aw:window.__t219,n0,n1,n2:g.edges.length,schlecht,A1:ar(g.edges.map(e=>e.a))}});
console.log(JSON.stringify(r));
ok(r.n1===r.n0,'gedrehtes Haus: Dachumriss gleich viele Kanten ('+r.n1+'/'+r.n0+')');
ok(!r.schlecht.length,'Ecke 7 cm offen, 30 Drehwinkel: Dachumriss immer vollständig ('+(r.schlecht.join(' ')||'alle '+r.n0+' Kanten')+')');
await p.evaluate(()=>window.__cad.setView('d3'));await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/t219.png'});
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
