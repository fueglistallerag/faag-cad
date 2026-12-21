// Projektnorden aus Wand oder Grenze (mod:projektnord): Modell, Parzelle und Unterlage drehen gemeinsam, LV95 bleibt;
// Situation echt nach Norden.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
// Lage, Parzelle; dann das ganze Haus um 8° schräg stellen (wie ein Projekt, das schräg auf der Parzelle gezeichnet wurde)
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),cx=Hh.reduce((s,q)=>s+q[0],0)/Hh.length,cy=Hh.reduce((s,q)=>s+q[1],0)/Hh.length;
 g.parz=[[cx-15,cy-12],[cx+16,cy-14],[cx+18,cy+14],[cx-14,cy+15]];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit();
 const ids=[...CAD.M.walls,...CAD.M.rooms,...CAD.M.stairs,...CAD.M.dims,...CAD.M.texts].map(e=>e.id);CAD.kontext.doRot(ids,8)});
const lv=()=>ev(()=>{const g=CAD.GEL.G(),a=(g.rot||0)*Math.PI/180,T=q=>[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)];
 const W=CAD.M.walls.filter(w=>!w.arc),w=W[0];return{w:[T(w.a),T(w.b)],id:w.id,parz:g.parz.map(T),rot:g.rot||0,ang:W.map(x=>{let t=Math.atan2(x.b[1]-x.a[1],x.b[0]-x.a[0])*180/Math.PI;t=((t%90)+90)%90;return Math.min(t,90-t)})}});
const A=await lv();ok(Math.max(...A.ang)>7,'Ausgang: Wände 8° schräg');
// Rechtsklick auf die Wand → «Als Projektnorden»
await p.click('[data-pb="l:EG"]').catch(()=>{});await p.waitForTimeout(300);
const pos=await ev(id=>{const w=CAD.M.walls.find(x=>x.id===id),m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},A.id);
await p.mouse.click(pos[0],pos[1],{button:'right'});await p.waitForTimeout(300);
const it=p.locator('text=Als Projektnorden');ok(await it.count()>0,'Rechtsklick auf die schräge Wand: «Als Projektnorden»');
if(await it.count())await it.first().click();else await ev(id=>CAD.projektnord.drehen(CAD.projektnord.winkelZu(CAD.M.walls.find(x=>x.id===id).a,CAD.M.walls.find(x=>x.id===id).b),'Wand'),A.id);
await p.waitForTimeout(400);
const B=await lv();
ok(Math.max(...B.ang)<0.01,'Alle Wände jetzt waagrecht/senkrecht (Modell orthogonal)');
const d=(P,Q)=>Math.max(...P.map((q,i)=>Math.hypot(q[0]-Q[i][0],q[1]-Q[i][1])));
ok(d(A.w,B.w)<0.005,'Wand in LV95 am gleichen Ort ('+d(A.w,B.w).toFixed(4)+' m)');
ok(d(A.parz,B.parz)<0.005,'Parzelle in LV95 am gleichen Ort');
ok(Math.abs(Math.abs(B.rot-A.rot)-8)<0.01,'Georeferenz dreht mit (8°)');
// Situation: echt nach Norden
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
const s=await ev(()=>{const g=CAD.GEL.G(),n=document.querySelector('[data-nord]'),P=g.parz.map(q=>CAD.W2S(q));return{srot:CAD.SROT,rot:g.rot,nord:n&&n.getAttribute('transform'),P}});
const north=await ev(()=>{const g=CAD.GEL.G(),a=-(g.rot||0)*Math.PI/180,o=CAD.W2S([0,0]),n=CAD.W2S([-Math.sin(a)*10,Math.cos(a)*10]);return[n[0]-o[0],n[1]-o[1]]});
ok(Math.abs(s.srot-s.rot)<1e-9&&Math.abs(north[0])<0.05&&north[1]<0,'Situation: Norden zeigt nach oben');
ok(/rotate\((-?0(\.0+)?|-?\d\.\d*e-\d+)\)/.test(s.nord||''),'Nordpfeil in der Situation senkrecht: '+s.nord);
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/projektnord-sit.png'});
// Ctrl+Z
await p.click('[data-pb="l:EG"]').catch(()=>{});await ev(()=>document.activeElement&&document.activeElement.blur());await p.keyboard.press('Control+z');await p.waitForTimeout(400);
const Z=await lv();ok(Math.max(...Z.ang)>7&&Math.abs(Z.rot-A.rot)<1e-6,'Ctrl+Z: wieder schräg, Georeferenz zurück');
// Grenze als Projektnorden (Rechtsklick an die Grenze in der Situation)
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(400);
const gp=await ev(()=>{const g=CAD.GEL.G(),a=g.parz[0],b=g.parz[1],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]});
const t=await ev(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.S2W?CAD.S2W(x-r.left,y-r.top):null;const e=q&&CAD.projektnord.grenzeBei(q);return e?CAD.projektnord.winkelZu(e.a,e.b):null},gp);
ok(t!=null&&Math.abs(t)>0.01,'Grenze an der Klickstelle gefunden (Winkel '+t+'°)');
// Projekt einsetzen: Gebäude ziehen, Ecke fängt am Grenzpunkt
const G0=await ev(()=>{const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),c=[Hh.reduce((s,q)=>s+q[0],0)/Hh.length,Hh.reduce((s,q)=>s+q[1],0)/Hh.length];let best=null;
 for(const h of Hh)for(const q of g.parz){const d=Math.hypot(h[0]-q[0],h[1]-q[1]);if(!best||d<best.d)best={d,h,q}}
 const r=CAD.svg.getBoundingClientRect(),S=x=>{const s=CAD.W2S(x);return[r.left+s[0],r.top+s[1]]},v=[best.q[0]-best.h[0]+.12,best.q[1]-best.h[1]-.09];
 const c2=[c[0]+(best.h[0]-c[0])*.6,c[1]+(best.h[1]-c[1])*.6];return{a:S(c2),b:S([c2[0]+v[0],c2[1]+v[1]]),s:CAD.pv.s}});// nicht auf den Höhenpunkt in der Mitte
await p.mouse.move(G0.a[0],G0.a[1]);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(G0.a[0]+(G0.b[0]-G0.a[0])*i/8,G0.a[1]+(G0.b[1]-G0.a[1])*i/8);await p.waitForTimeout(30)}await p.mouse.up();await p.waitForTimeout(300);
const F=await ev(()=>{const g=CAD.GEL.G(),Hh=CAD.GEL.footHull();let m=1e9;for(const h of Hh)for(const q of g.parz)m=Math.min(m,Math.hypot(h[0]-q[0],h[1]-q[1]));return{m,ans:document.querySelector('#ans').textContent,vm:CAD.viewMode}});console.log('F',JSON.stringify(F),JSON.stringify(G0));
ok(F.m<1e-6&&/Grenzpunkt gefangen/.test(F.ans)&&/Grenzabstand|Grenzen/.test(F.ans),'Gebäude ziehen: Ecke fängt am Grenzpunkt, Grenzabstand gemeldet ('+F.m.toExponential(1)+')');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource|ERR_FAILED/.test(errs[i]))errs.splice(i,1);
if(fehler.length){console.log('FEHLER gesamt',fehler);errs.push(...fehler.map(f=>'FEHLER: '+f))}
console.log('errs',errs);await zu()})();
