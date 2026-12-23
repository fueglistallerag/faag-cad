// Brüstung an Loggia und Terrasse (Christian 23.12.2026: «Brüstung muss beim Abschluss stehen und kann nicht verschoben werden, muss ja
// irgendwo halten. über der Loggia hat es keine Brüstung, Boden ist aber hinausgezogen»). Schräge Fassade (12°).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 if(!M.levels.find(l=>l.id==='DG'))M.levels.push({id:'DG',name:'Attika',z:5.6,h:2.8});if(M.roof)M.roof.typ='flach';
 const a=12*Math.PI/180,R=p=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];window.__R=R;
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:R(p),b:R(q),type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[(i+1)%P.length],P[i])};
 ring('EG',[[0,0],[10,0],[10,12],[0,12]]);
 Wd('OG',[6,0],[0,0]);Wd('OG',[0,0],[0,12]);Wd('OG',[0,12],[10,12]);Wd('OG',[10,12],[10,5]);Wd('OG',[10,5],[6,5]);Wd('OG',[6,5],[6,0]);Wd('OG',[10,0],[6,0]);
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]].map(R)});
 M.rooms.push({id:C.nid('R'),lv:'OG',name:'Zimmer',poly:[[.2,.2],[5.8,.2],[5.8,5.2],[9.8,5.2],[9.8,11.8],[.2,11.8]].map(R)});
 M.rooms.push({id:'RLOG',lv:'OG',name:'Loggia',poly:[[6.2,.2],[10,.2],[10,4.8],[6.2,4.8]].map(R)});
 ring('DG',[[0,6],[8,6],[8,12],[0,12]]);
 M.rooms.push({id:C.nid('R'),lv:'DG',name:'Attika',poly:[[.2,6.2],[7.8,6.2],[7.8,11.8],[.2,11.8]].map(R)});
 M.cur='OG';C.tool='sel';C.commit();C.fitPlan&&C.fitPlan()});await W(600);

// 1. Brüstung von Hand neben die Loggia geschoben (wie auf Christians Bild): sie kommt an den Abschluss, das freie Stück verschwindet
const r1=await ev(()=>{const C=CAD,M=C.M,R=window.__R;if(!M.bruestung)M.bruestung=[];M.bruestung.push({id:'BR9',lv:'OG',a:R([10.6,.2]),b:R([10.6,4.8]),n:R([1,0]),d:.2,h:1});C.commit();
 const el=(M.terrasse||[]).find(e=>e.lv==='OG');return{br:M.bruestung.length,rand:el&&el.rand}});
ok(r1.br===0,'verschobene Brüstung neben der Loggia ist weg ('+r1.br+')');ok(r1.rand==='bruestung','Loggia hat jetzt die Brüstung als Rand am Abschluss ('+r1.rand+')');
const r1b=await ev(()=>{const C=CAD,R=window.__R,A=C.huelle.ana(),t=A.terr.find(t=>t.hi.id==='OG');const g=t&&C.tuer5.bruGeo(t);if(!g)return null;
 const inP=(q,P)=>C.inPoly(q,P[0].slice(0,-1))&&!P.slice(1).some(h=>C.inPoly(q,h.slice(0,-1)));const hit=q=>g.pieces.some(x=>inP(q,x.P));
 return{vorne:hit(R([10-.06,2.5])),frei:hit(R([10.6,2.5]))}});
ok(r1b&&r1b.vorne,'Brüstung steht auf der Fassadenflucht vor der Loggia');ok(r1b&&!r1b.frei,'nichts mehr frei vor der Fassade');

// 2. Geschoss über der Loggia: Terrasse reicht über die Loggia, die Brüstung läuft dort weiter (keine Lücke)
const r2=await ev(()=>{const C=CAD,M=C.M,R=window.__R;let el=(M.terrasse||[]).find(e=>e.lv==='DG');if(!el){C.commit();el=(M.terrasse||[]).find(e=>e.lv==='DG')}if(!el)return{fehlt:1};el.rand='bruestung';C.commit();
 const A=C.huelle.ana(),t=A.terr.find(t=>t.hi.id==='DG'),ex=C.huelle.terrEx(t);const fl=ex.set.reduce((s,Rg)=>s+C.polyArea(Rg),0)*(ex.set.length&&C.polyArea(ex.set[0])<0?-1:1);
 const g=C.tuer5.bruGeo(t),inP=(q,P)=>C.inPoly(q,P[0].slice(0,-1))&&!P.slice(1).some(h=>C.inPoly(q,h.slice(0,-1))),hit=q=>!!g&&g.pieces.some(x=>inP(q,x.P));
 const deck=q=>{let n=0;for(const Rg of ex.deck)if(C.inPoly(q,Rg))n++;return n%2===1};
 const parH=q=>{let n=0;for(const Rg of ex.par)if(C.inPoly(q,Rg))n++;return n%2===1};const GP=C.gelP&&C.gelP(t);
 return{fl,par3d:[1,2.5,4].every(y=>parH(R([10-.06,y]))),gp:!!GP&&GP.par.some(Rg=>C.inPoly(R([10-.06,2.5]),Rg)),ueber:[1,2.5,4].every(y=>hit(R([10-.06,y]))),boden:deck(R([8,2.5])),wand:deck(R([6,2.5]))}});
ok(!r2.fehlt,'Terrasse über dem OG vorhanden');ok(r2.fl>60,'Terrasse reicht über die Loggia ('+(r2.fl||0).toFixed(1)+' m²)');
ok(r2.ueber,'Brüstung läuft über der Loggia weiter');ok(r2.par3d&&r2.gp,'Fassade, Schnitt und 3D haben dieselbe Brüstung über der Loggia');ok(r2.boden,'Terrassenboden über der Loggia');ok(r2.wand,'kein Streifen über der Seitenwand der Loggia');
const chk=await ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Absturz|ohne Absturzsicherung/.test(c[1])).map(c=>c[1]));
ok(!chk.length,'keine offene Kante mehr gemeldet ('+chk.join(' | ').slice(0,160)+')');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));/* letzte Zeile «errs …» wie alle Tests (tests/alle.sh) */await zu();if(fehler.length)process.exit(1)})();
