// Test 172 (mod:huelle, Christian 22.12.2026: «jede Linie exakt so, wie ich sie zeichne … auch breite Wände sauber gerade, nicht abgezackt»):
// Terrasse über einem schrägen, unregelmässigen Erdgeschoss: Belag, Brüstung, Decke und Bodenplatte sind echte Flächen (keine Zelltreppen).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
await ev(()=>{const C=window.CAD;const M=C.blank();M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:2.8},{id:'OG',name:'Obergeschoss',z:2.8,h:2.8}];M.roof={typ:'flach'};C.setModel(M);
 const a=25*Math.PI/180,R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a)+40,x*Math.sin(a)+y*Math.cos(a)+25],Q=[[0,0],[17.6,0],[17.4,9.6],[0.3,8.9]].map(R),Q2=[[0,0],[12,0],[11.9,9.6],[0.3,8.9]].map(R);
 for(let i=0;i<4;i++)C.addWall('EG',Q[i],Q[(i+1)%4],'AW36');for(let i=0;i<4;i++)C.addWall('OG',Q2[i],Q2[(i+1)%4],'AW36');C.commit()});
await W(1500);
const r=await ev(()=>{const C=window.CAD,A=C.huelle.ana(),t=A.terr[0],ex=C.huelle.terrEx(t),g=C.gelP(t);
 return{n:A.terr.length,deck:ex&&ex.deck.map(R=>R.length),par:ex&&ex.par.length,gp:g.deck.map(R=>R.length),ar:ex&&Math.abs(C.polyArea(ex.deck[0]))}});
ok(r.n===1,'eine Terrasse über dem vorspringenden EG');
ok(r.deck&&r.deck.length===1&&r.deck[0]<=6,`Belag: eine Fläche mit wenigen Ecken, keine Zelltreppe (${r.deck})`);
ok(r.gp.length===1&&r.gp[0]<=6,`Grundriss/3D verwenden die genaue Fläche (${r.gp})`);ok(r.par>=1,'Brüstung aus den Aussenwänden');
ok(r.ar>35&&r.ar<55,`Belagsfläche plausibel (${r.ar&&r.ar.toFixed(2)} m²)`);
// 3D: Fläche der Decken/Bodenplatte ohne Zelltreppen: Eckpunkte der Platte liegen auf wenigen Geraden (Anzahl verschiedener Ecken klein)
await ev(()=>window.__cad.setView('d3'));await W(2500);
const v=await ev(()=>{const e0=CAD.huelle.slabEx(0),e1=CAD.huelle.slabEx(1);return e0&&e1?{bp:e0.bp.map(P=>P[0].length),dk0:e0.dk.map(P=>P[0].length),dk1:e1.dk.map(P=>P[0].length)}:null});
ok(v&&v.bp.length===1&&v.bp[0]<=6&&v.dk0.every(n=>n<=8)&&v.dk1.length===1&&v.dk1[0]<=6,`Bodenplatte und Decken: echte Flächen, keine Zelltreppe (${JSON.stringify(v)})`);
await ev(()=>{const C=CAD;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(51,36,3));C.cam.position.copy(C.T3(60,20,16));C.ctl.update()});await W(600);await p.screenshot({path:'/tmp/t172.png'});
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
