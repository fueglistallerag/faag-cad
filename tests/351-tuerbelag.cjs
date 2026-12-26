// Bodenbelag in Türöffnungen (Christian 26.12.2026: «in der Türe eigentlich keine weisse Fläche, da dort auch Platten sind»,
// mod/tuerbelag.js): gleicher Belag läuft ohne Linie durch, sonst Wechsel unter dem Türblatt am Ort der UB-Fuge (geht beim Schwenken mit);
// nach aussen endet der Belag in der Wand; Raumfläche bleibt, die Belagsmenge rechnet die Öffnung mit; Einteilung und 3D gleich.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
const id=await ev(()=>{const C=CAD;C.M.cur='EG';C.setScale?C.setScale(50):C.scale=50;C.commit();const x=C.tuerBelag.liste('EG').find(x=>x.zwei&&x.op.kind==='tuer'&&x.R[0]!==x.R[1]);return x&&x.op.id});ok(!!id,'Türe zwischen zwei Räumen '+id);
const setz=(a,b)=>ev(([id,a,b])=>{const C=CAD,x=C.tuerBelag.liste('EG').find(x=>x.op.id===id);x.R[0].fb=a;x.R[1].fb=b;delete x.R[0].bod;delete x.R[1].bod;C.commit();C.renderPlan();
 const F=[...document.querySelectorAll(`#svg [data-tb="${id}"]`)],y=C.tuerBelag.liste('EG').find(x=>x.op.id===id);return{f:F.map(e=>e.getAttribute('fill')),l:document.querySelectorAll(`#svg [data-tbw="${id}"]`).length,m:y.S.reduce((s,q)=>s+q.m2,0),df:y.df,ju:C.FU.tuerOf('EG').find(t=>t.op.id===id).df,w:y.op.w}},[id,a,b]);
const A0=await ev(()=>CAD.M.rooms.map(r=>CAD.polyArea(r.poly)));
let r=await setz('Platten','Platten');ok(r.f.length===2&&r.f.every(c=>c==='#eef0f1')&&r.l===0,'Platten beidseitig: Öffnung im Plattenton, keine Linie '+JSON.stringify(r.f));
const T=await ev(id=>{const o=CAD.M.open.find(o=>o.id===id),t=CAD.FU.tuerOf('EG').find(t=>t.op===o);return Math.abs(t.d0-t.dn)},id);ok(Math.abs(r.m-r.w*T)<1e-6,'die ganze Öffnung ist belegt '+r.m.toFixed(3)+' m²');
r=await setz('Platten','Parkett');ok(r.l===1&&new Set(r.f).size===2,'Platten und Parkett: Wechsel mit Linie');ok(Math.abs(r.df-r.ju)<1e-9,'Wechsel am Ort der Fuge im Unterlagsboden');
const df0=r.df;r=await ev(id=>{const C=CAD,o=C.M.open.find(o=>o.id===id);o.swing=o.swing==='in'?'out':'in';C.commit();return C.tuerBelag.liste('EG').find(x=>x.op.id===id).df},id);ok(Math.abs(r-df0)>.05,'Türe geschwenkt: der Wechsel geht mit');
const A1=await ev(()=>CAD.M.rooms.map(r=>CAD.polyArea(r.poly)));ok(A0.length===A1.length&&A0.every((a,i)=>Math.abs(a-A1[i])<1e-6),'Raumflächen unverändert');
// nach aussen: Belag endet in der Wand
r=await ev(()=>CAD.tuerBelag.liste('EG').filter(x=>!x.zwei).map(x=>{const t=CAD.FU.tuerOf('EG').find(q=>q.op===x.op),I=CAD.infC.get(x.op.wall),T=Math.abs(I.d[0]-I.d[I.d.length-1]);return{id:x.op.id,n:x.S.length,m:x.S.reduce((s,q)=>s+q.m2,0)/x.op.w/T}}));
ok(r.length>=1&&r.every(x=>x.n===1&&x.m>.05&&x.m<.95),'Aussentüren: innen bis zur Schwelle, aussen nichts '+JSON.stringify(r));
// Einteilung läuft in die Öffnung
r=await ev(id=>{const C=CAD,x=C.tuerBelag.liste('EG').find(x=>x.op.id===id);for(const q of x.R){q.fb='Platten';q.bod={b:.1,h:.1,fu:null,vb:'kreuz',vbo:1,w:0,dr:0,ax:'l',ox:0,ay:'l',oy:0}}C.commit();const y=C.tuerBelag.liste('EG').find(x=>x.op.id===id);
 return y.S.map(s=>{const B=C.auswahl.boden(s.r);return{n:B.T.length,in:B.T.every(([a,b])=>C.tuerBelag.von(s.r).some(t=>C.inPoly([(a[0]+b[0])/2,(a[1]+b[1])/2],t.P)))}})},id);ok(r.some(x=>x.n>3)&&r.every(x=>x.in),'Platteneinteilung läuft in der Türöffnung weiter '+JSON.stringify(r));
// 3D: Boden in der Öffnung (waagrechte Fläche 1 cm über Rohboden, die den Punkt überdeckt)
await ev(()=>(CAD.setView||__cad.setView)('d3'));await p.waitForTimeout(1500);
r=await ev(id=>{const C=CAD,x=C.tuerBelag.liste('EG').find(x=>x.op.id===id),P=x.S.reduce((a,b)=>b.m2>a.m2?b:a).P,m=P.reduce((a,q)=>[a[0]+q[0]/P.length,a[1]+q[1]/P.length],[0,0]),z=C.lvOf('EG').z,o=C.T3(m[0],m[1],z);let n=0;
 C.scene.updateMatrixWorld(true);C.scene.traverse(h=>{const g=h.isMesh&&h.geometry,a=g&&g.attributes&&g.attributes.position;if(!a)return;const ix=g.index,N=ix?ix.count:a.count,V=k=>o.clone().fromBufferAttribute(a,ix?ix.getX(k):k).applyMatrix4(h.matrixWorld);if(N>60000)return;
  for(let k=0;k<N;k+=3){const A=V(k);if(Math.abs(A.y-o.y-.01)>.002)continue;const B=V(k+1),D=V(k+2);if(Math.abs(B.y-A.y)>1e-3||Math.abs(D.y-A.y)>1e-3)continue;const s=(p,q)=>(q.x-p.x)*(o.z-p.z)-(q.z-p.z)*(o.x-p.x),u=[s(A,B),s(B,D),s(D,A)];if(u.every(v=>v>=-1e-9)||u.every(v=>v<=1e-9))n++}});return n},id).catch(e=>String(e).slice(0,160));ok(r>0,'3D: Belag in der Türöffnung, 1 cm über Rohboden: '+r);
console.log(fehler.length?'FEHLER: '+fehler.join(' / '):'errs '+JSON.stringify(errs));await zu()})();
