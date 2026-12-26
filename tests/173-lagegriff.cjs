// mod:lagegriff – Haus in der Situation anklicken: Drehgriff ⟳ und Kästchen mit Winkel und Hinweis (Christian 22.12.2026: «Im Panel
// steht per Winkel drin, das sehe ich auch nicht. Pfeiltasten schieben sehe ich auch nicht.»). Ausserdem: ohne Terrain oben «Höhe fehlt».
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
// LV95 ohne Terrain: Vorgabe 452.30 wird nicht als Höhe angezeigt
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});CAD.commit()});await W(300);
ok(await ev(()=>{const t=document.body.textContent;return /Höhe fehlt/.test(t)&&!/±0\.00 = 452\.30/.test(t)}),'ohne Terrain oben «Höhe fehlt» statt 452.30');
// Parzelle 8° schräg, Grenzabstandslinie aus 4 m
await ev(()=>{const g=CAD.GEL.G(),H=CAD.GEL.footHull(),cx=H.reduce((s,q)=>s+q[0],0)/H.length,cy=H.reduce((s,q)=>s+q[1],0)/H.length;
 const R=(x,y)=>{const a=8*Math.PI/180;return[cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a)]};g.parz=[R(-16,-13),R(17,-13),R(17,14),R(-16,14)];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit()});
await p.click('[data-pb="sit:A"]');await W(600);
ok(!(await p.locator('#lgKnopf').count()),'vor dem Anklicken kein Drehgriff');
const M=await ev(()=>{const U=CAD.GEL.umriss()[0][0],c=[U.reduce((s,q)=>s+q[0],0)/U.length,U.reduce((s,q)=>s+q[1],0)/U.length],s=CAD.W2S(c),r=CAD.svg.getBoundingClientRect();return{x:r.left+s[0],y:r.top+s[1]}});
await p.mouse.click(M.x,M.y);await W(300);
ok(await p.locator('#lgKnopf').isVisible()&&await p.locator('#lgBox').isVisible(),'Haus angeklickt: Drehgriff und Kästchen «Lage des Hauses»');
ok(await ev(()=>/Pfeiltasten 1 cm/.test(document.querySelector('#lgBox').textContent)),'Kästchen nennt Verschieben und Pfeiltasten');
// Winkel eintippen
await p.click('#lgWinkel',{clickCount:3});await p.keyboard.type('12.35');await p.keyboard.press('Enter');await W(300);
ok(await ev(()=>Math.abs(CAD.GEL.lageW()-12.35)<1e-6),'Winkel 12.35 eingetippt');
await p.click('#lgWinkel',{clickCount:3});await p.keyboard.type('0');await p.keyboard.press('Enter');await W(300);
// Drehgriff ziehen, nahe an die Parzelle (8° bzw. −8°): rastet parallel ein
const K=await p.locator('#lgKnopf').boundingBox(),cx=K.x+14,cy=K.y+14;
const cc=await ev(()=>{const U=CAD.GEL.umriss()[0][0],c=[U.reduce((s,q)=>s+q[0],0)/U.length,U.reduce((s,q)=>s+q[1],0)/U.length],s=CAD.W2S(c),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]});
ok(Math.hypot(cx-cc[0],cy-cc[1])<25,'Drehgriff in der Mitte des Hauses (Christian 26.12.2026)');const rad=150,a0=-Math.PI/2;
await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cc[0],cc[1]-rad,{steps:3});// herausziehen, dann schwenken
for(let i=1;i<=10;i++){const a=a0-(i/10)*7.5*Math.PI/180;await p.mouse.move(cc[0]+rad*Math.cos(a),cc[1]+rad*Math.sin(a));await W(30)}
await p.mouse.up();await W(300);
const w=await ev(()=>CAD.GEL.lageW());console.log('w',w);
ok(Math.abs(Math.abs(w)-8)<1e-6,'Drehgriff gezogen: rastet parallel zur Grenze ein ('+w.toFixed(3)+'°)');
// Haus und Grenze danach parallel (am Bildschirm gemessen)
const rel=await ev(()=>{const U=CAD.GEL.umriss()[0][0],P=CAD.GEL.G().parz,an=(a,b)=>{const A=CAD.W2S(a),B=CAD.W2S(b);return Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI};const x=an(U[0],U[1])-an(P[0],P[1]);let m=((x%90)+90)%90;return m>45?m-90:m});
ok(Math.abs(rel)<0.01,'Hausseite am Bildschirm parallel zur Grenze ('+rel.toFixed(3)+'°)');
await p.keyboard.press('Control+z');await W(300);ok(await ev(()=>Math.abs(CAD.GEL.lageW())<1e-6),'Ctrl+Z: Drehung zurück');
// Klick daneben: Griff weg
const r=await ev(()=>{const b=CAD.svg.getBoundingClientRect();return{x:b.left+30,y:b.bottom-30}});await p.mouse.click(r.x,r.y);await W(300);
ok(!(await p.locator('#lgKnopf').count()),'Klick daneben: Drehgriff weg');
console.log('errs',errs);if(fehler.length)console.log('FEHLER gesamt',fehler);await zu()})();
