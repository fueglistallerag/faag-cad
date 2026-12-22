// mod:ausrichten – Haus an einer Linie ausrichten (Christian 22.12.2026: «Grundriss … passt genau auf Grenzabstand … wie kann ich
// jetzt den Plan drehen?»): Rechtsklick auf die Hausseite › «An Linie ausrichten …», Linie anklicken → Seite parallel und genau darauf.
// Ausserdem: Situation zeigt den Hausumriss exakt (nur echte Ecken, keine Zacken). Alles erfunden.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
// Parzelle 8° schräg zum Haus (Haus orthogonal), Grenzabstand 4 m
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G(),H=CAD.GEL.footHull(),cx=H.reduce((s,q)=>s+q[0],0)/H.length,cy=H.reduce((s,q)=>s+q[1],0)/H.length;
 const R=(x,y)=>{const a=8*Math.PI/180;return[cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a)]};g.parz=[R(-16,-13),R(17,-13),R(17,14),R(-16,14)];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit()});
await p.waitForFunction(()=>CAD.GEL.umriss()&&CAD.GEL.umriss().length>0);
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(600);
// Situation: Umriss nur echte Ecken
{const r=await ev(()=>{const U=CAD.GEL.umriss(),d=(document.querySelector('#svg [data-umriss]')||{getAttribute:()=>''}).getAttribute('d');return{V:U.reduce((s,pg)=>s+pg[0].length,0),n:(d.match(/[ML]/g)||[]).length}});ok(r.V>=4&&r.n===r.V,'Situation: Hausumriss als eine Linie mit '+r.V+' Ecken')}
// Rechtsklick an die Südseite des Hauses
const S=await ev(()=>{const R=CAD.GEL.umriss()[0][0];let b=0;for(let i=1;i<R.length;i++)if(R[i][1]<R[b][1])b=i;const a=R[b],c=R[(b+1)%R.length],e=R[(b+R.length-1)%R.length],q=Math.abs(c[1]-a[1])<Math.abs(e[1]-a[1])?c:e;
 const m=[(a[0]+q[0])/2,(a[1]+q[1])/2],s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return{x:r.left+s[0],y:r.top+s[1],a,b:q}});
await p.mouse.click(S.x,S.y,{button:'right'});await p.waitForTimeout(300);
{const it=p.locator('text=Hausseite an Linie ausrichten');ok(await it.count()>0,'Rechtsklick in der Situation: «Hausseite an Linie ausrichten …»');await it.first().click();await p.waitForTimeout(300)}
// Südgrenze der Parzelle anklicken
const Z=await ev(()=>{const P=CAD.GEL.G().parz,m=[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2],s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return{x:r.left+s[0],y:r.top+s[1]}});
await p.mouse.click(Z.x,Z.y);await p.waitForTimeout(500);
const r=await ev(()=>{const P=CAD.GEL.G().parz,a=P[0],b=P[1],R=CAD.GEL.umriss()[0][0];let bi=0;for(let i=1;i<R.length;i++)if(R[i][1]<R[bi][1])bi=i;
 const A=R[bi],B=R[(bi+1)%R.length],E=R[(bi+R.length-1)%R.length],Q=Math.abs(B[1]-A[1])<Math.abs(E[1]-A[1])?B:E;
 const w=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,u=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...u),n=[-u[1]/L,u[0]/L],d=q=>(q[0]-a[0])*n[0]+(q[1]-a[1])*n[1];return{w,dA:d(A),dQ:d(Q),ans:document.querySelector('#ans')?document.querySelector('#ans').textContent:''}});
console.log(JSON.stringify(r));
ok(Math.abs(((r.w%90)+90)%90)<0.01||Math.abs(((r.w%90)+90)%90-90)<0.01,'Parzellengrenze jetzt parallel zum Haus ('+r.w.toFixed(3)+'°)');
ok(Math.abs(r.dA)<0.005&&Math.abs(r.dQ)<0.005,'Hausseite liegt genau auf der Grenze ('+r.dA.toFixed(4)+' / '+r.dQ.toFixed(4)+' m)');
// Ctrl+Z
await p.keyboard.press('Control+z');await p.waitForTimeout(400);
ok(await ev(()=>{const P=CAD.GEL.G().parz;const w=Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])*180/Math.PI;return Math.abs(w-8)<0.01}),'Ctrl+Z: wieder wie vorher');
// Projektnorden über Gelände › Lage: Wand waagrecht legen (Parzelle 8°: Grenze anklicken), dann zurück auf Norden
await p.click('#rb [data-rbtab]:has-text("Gelände")').catch(()=>{});await p.waitForTimeout(200);
ok(await p.locator('#rb [data-rbk="x:Gelände/Projekt-norden"]').count()>0,'Gelände › Lage: Knopf «Projektnorden»');
await p.click('#rb [data-rbk="x:Gelände/Projekt-norden"]');await p.waitForSelector('#pnMenu');await p.click('#pnMenu [data-pn="linie"]');await p.waitForTimeout(400);
await ev(()=>{const P=CAD.GEL.G().parz;CAD.pv.cx=P.reduce((s,q)=>s+q[0],0)/4;CAD.pv.cy=P.reduce((s,q)=>s+q[1],0)/4;CAD.pv.s=12;CAD.renderPlan()});await p.waitForTimeout(200);
{const Z2=await ev(()=>{const P=CAD.GEL.G().parz,m=[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2],s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return{x:r.left+s[0],y:r.top+s[1]}});await p.mouse.click(Z2.x,Z2.y);await p.waitForTimeout(300);ok(await p.locator('#pnWahl').isVisible()&&/unten.*Vorgabe/i.test(await p.locator('#pnWahl').textContent()),'Grenze angeklickt: Wahl unten (Vorgabe)/oben/links/rechts');await p.click('#pnWahl [data-pnseite="unten"]');await p.waitForTimeout(500)}
{const r=await ev(()=>{const P=CAD.GEL.G().parz;return{w:Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])*180/Math.PI,rot:CAD.GEL.G().rot||0}});console.log('PN',JSON.stringify(r),await ev(()=>CAD.viewMode+' | '+(document.querySelector('#ans')||{}).textContent));ok(Math.abs(r.w)<0.01&&Math.abs(r.rot)>7.9,'Projektnorden: Grenze waagrecht, Georeferenz '+r.rot.toFixed(2)+'°')}
// dieselbe Grenze oben: um 180° gedreht, Grenze liegt über der Parzellenmitte (Christian 22.12.2026: Seite wählen)
await ev(()=>{const P=CAD.GEL.G().parz;CAD.projektnord.nachSeite(P[0],P[1],'Grenze','oben')});await p.waitForTimeout(300);
{const r=await ev(()=>{const P=CAD.GEL.G().parz,c=[P.reduce((s,q)=>s+q[0],0)/P.length,P.reduce((s,q)=>s+q[1],0)/P.length];return{w:Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0])*180/Math.PI,y:(P[0][1]+P[1][1])/2-c[1]}});ok(Math.abs(Math.abs(r.w)-180)<0.01&&r.y>0,'Grenze «oben im Plan»: waagrecht über der Mitte '+JSON.stringify(r))}
await ev(()=>{const P=CAD.GEL.G().parz;CAD.projektnord.nachSeite(P[0],P[1],'Grenze','links')});await p.waitForTimeout(300);
{const r=await ev(()=>{const P=CAD.GEL.G().parz,c=[P.reduce((s,q)=>s+q[0],0)/P.length,P.reduce((s,q)=>s+q[1],0)/P.length];return{dx:Math.abs(P[1][0]-P[0][0]),x:(P[0][0]+P[1][0])/2-c[0]}});ok(r.dx<0.001&&r.x<0,'Grenze «links im Plan»: senkrecht links der Mitte '+JSON.stringify(r))}
await p.click('#rb [data-rbk="x:Gelände/Projekt-norden"]');await p.waitForSelector('#pnMenu');await p.click('#pnMenu [data-pn="nord"]');await p.waitForTimeout(400);
ok(await ev(()=>Math.abs(CAD.GEL.G().rot||0)<1e-6),'«Zurück auf Norden»: Georeferenz wieder 0°');
console.log('errs',errs);if(fehler.length)console.log('FEHLER gesamt',fehler);await zu()})();
