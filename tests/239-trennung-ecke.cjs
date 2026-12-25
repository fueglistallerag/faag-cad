// Trennung in der Dämmebene an der Hausecke (Christian 25.12.2026): Wand Wohnen|Loggia mit Dämmung stösst an die Aussenwand, die bis in die
// Loggia weiterläuft → die Dämmung läuft durch die Backsteinschicht der Aussenwand bis an deren Aussendämmung (Grundriss, Schnitt, 3D gleich).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;M.levels.length=1;
 const lv=M.levels[0].id,Wd=(p,q,t)=>{const w={id:C.nid('W'),lv,a:p,b:q,type:t||'AW36'};M.walls.push(w);return w};
 // Aussenwände im Uhrzeigersinn gegen den Uhrzeigersinn: Dämmung aussen wie im Beispielhaus
 Wd([0,0],[10,0]);Wd([10,0],[10,10]);Wd([10,10],[0,10]);Wd([0,10],[0,0]);
 const v=Wd([6,4],[6,0],'IWD');v.id='WV';const q=Wd([6,4],[10,4],'IWD');q.id='WQ';
 M.rooms.push({id:'R1',lv,name:'Wohnen',poly:[[.2,.2],[5.9,.2],[5.9,4.1],[9.8,4.1],[9.8,9.8],[.2,9.8]]});
 M.rooms.push({id:'R2',lv,name:'Loggia',poly:[[6.1,.2],[9.8,.2],[9.8,3.9],[6.1,3.9]]});
 M.cur=lv;C.commit()});await W(800);
const r=await ev(()=>{const C=CAD,M=C.M,S=M.walls.find(w=>w.a[0]===0&&w.a[1]===0&&w.b[0]===10),K=C.trennung.karte();
 const ds=C.masse2.seite(M.walls.find(w=>w.id==='WV'));const tr=K.get(S.id)||[];const pc=[];C.wallPieces(S,(i,p,m)=>{if(m.tr)pc.push([i,m.l[0]])});
 const I=C.infC.get(S.id);return{tr:tr.map(t=>[+t[0].toFixed(3),+t[1].toFixed(3)]),pc,core:I.core,ly:I.ly.map(l=>l[0]),seite:ds&&[ds.A.k,ds.B.k]}});
ok(r.tr.length===1,'Hausecke erkannt: ein Stück in der Aussenwand '+JSON.stringify(r));
ok(r.pc.length===r.ly.length&&r.pc.every(([i,m])=>m==='daemm'),'dort alle Schichten Dämmung (Backstein unterbrochen) '+JSON.stringify(r.pc));
// Lage: in der Flucht der Dämmung der Loggiawand (6.00 + Wandstärke)
const L=await ev(()=>{const I=CAD.infC.get('WV'),k=I.ly.findIndex(l=>l[0]==='daemm');return[CAD.pt(I,0,I.d[k])[0],CAD.pt(I,0,I.d[k+1])[0]].sort((a,b)=>a-b)});
ok(Math.abs(r.tr[0][0]-L[0])<.005&&Math.abs(r.tr[0][1]-L[1])<.005,'in der Flucht der Dämmung der Loggiawand '+JSON.stringify([r.tr,L]));
// Schnitt durch das Stück: Dämmung statt Backstein
const sc=await ev(m=>{const C=CAD,M=C.M;M.secs[0].a=[m,-2];M.secs[0].b=[m,6];C.commit();const v=C.viewMode;C.viewMode='schnitt';try{const D=C.elevData();return[...new Set(D.cuts.filter(c=>c.z1-c.z0>1.5&&c.u0<2.4&&c.u0>1.4).map(c=>c.mat))]}finally{C.viewMode=v}},(L[0]+L[1])/2);
ok(sc.includes('daemm')&&!sc.includes('mauer'),'Schnitt durch die Trennung: nur Dämmung '+JSON.stringify(sc));
// ausschalten
await ev(()=>{const C=CAD;C.M.walls.find(w=>w.id==='WV').trAus=1;C.commit()});
const n=await ev(()=>{const C=CAD,S=C.M.walls.find(w=>w.a[0]===0&&w.a[1]===0&&w.b[0]===10);let n=0;C.wallPieces(S,(i,p,m)=>{if(m.tr)n++});return n});
ok(n===0,'«Trennung weglassen»: Wand läuft durch');
// warm|warm: keine Trennung
await ev(()=>{const C=CAD;delete C.M.walls.find(w=>w.id==='WV').trAus;C.M.rooms.find(r=>r.id==='R2').name='Zimmer';C.commit()});
const n2=await ev(()=>{const C=CAD;return C.trennung.karte().size});
ok(n2===0,'zwischen zwei warmen Räumen keine Trennung');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
