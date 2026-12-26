// Test 244 (Christian 25.12.2026: «In der Ansicht wie im 3D habe ich einen Dachvorsprung, im Schnitt … fehlt der ganze komplette Dachaufbau»):
// Schnitt, Ansicht, 3D und Dachaufsicht zeigen dasselbe Flachdach; ohne Dachtyp rot «offen», «Beheben» setzt Bürotyp, Dachrand und Vordach.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:950}});const ev=(f,a)=>p.evaluate(f,a);await baueTesthaus(p);
await ev(()=>{const r=CAD.M.roof;r.typ='flach';r.dt=undefined;r.rand=undefined;r.dicke=.41;r.vor=.6;r.vk=[];r.vorEig=1;CAD.commit();window.__cad.setView('schnitt');const e=CAD.extents(CAD.M.levels.at(-1).id),S=CAD.secGet();S.a=[e[0]-3,(e[1]+e[3])/2];S.b=[e[2]+3,(e[1]+e[3])/2];CAD.commit()});await p.waitForTimeout(300);
const lage=()=>ev(()=>{const D=CAD.elevData(),g=D.RG,S=CAD.secGet(),y=S.a[1],k=P=>{const x=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if((a[1]<=y)!==(b[1]<=y))x.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}return Math.max(...x)-Math.min(...x)};
 const L=D.cuts.filter(c=>c.ty==='dach'&&c.mat!=='holz'&&!c.vdp),V=D.cuts.filter(c=>c.rg);return{zE:g.zE,zF:g.zF,zR:g.zR,poly:k(g.poly),base:k(g.base),L:L.map(c=>[c.mat,c.u1-c.u0,c.z0,c.z1,c.poly]),V:V.map(c=>[c.u0,c.u1]),hoch:D.cuts.filter(c=>!c.poly&&c.ty!=='dach'&&c.mat!=='andere'&&c.z0<g.zE-.3&&c.z1>g.zE+.005).length,txt:CAD.svg.querySelector('[data-flachd]')?.textContent||''}});
const nah=(a,b)=>Math.abs(a-b)<.005;
// 1. ohne Dachtyp: Block mit Vorsprung wie in Ansicht und 3D
let l=await lage();ok(l.L.length===1&&nah(l.L[0][1],l.poly)&&nah(l.L[0][2],l.zE)&&nah(l.L[0][3],l.zF),'ohne Dachtyp: Schnitt zeigt den Dachblock mit Vorsprung ('+JSON.stringify(l.L)+')');
ok(/offen, kein Dachtyp/.test(l.txt),'ohne Dachtyp rot angeschrieben');ok(l.hoch===0,'Wände enden unter dem Dachaufbau');
const ch=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).map(c=>c[1]).filter(t=>/^Dach(:|vorsprung)/.test(t)));
let c=await ch();ok(c.some(t=>/Bürostandard Flachdach/.test(t))&&c.some(t=>/nach Angabe Bauingenieur/.test(t)),'Hinweise: Bürostandard und Bauingenieur');
// 2. «Beheben»
const t=await ev(()=>{const f=CAD.hgFix.find(f=>f[1]==='Bürostandard Flachdach');return f?f[2](['w','','DACH']):null});ok(/Bürodetail 11\/27/.test(t||''),'«Beheben»: '+t);await p.waitForTimeout(200);
l=await lage();// Schichten im Gefälle: an jeder Stelle lückenlos von OK Decke bis OK Dachaufbau (tiefster Punkt 1.5 % unter dem höchsten)
const saeule=await ev(()=>{const D=CAD.elevData(),g=D.RG,L=D.cuts.filter(c=>c.ty==='dach'&&c.mat!=='holz'&&!c.vdp),X=L.flatMap(c=>c.poly?c.poly.map(q=>q[0]):[c.u0,c.u1]),a=Math.min(...X),b=Math.max(...X),z=(c,u)=>{if(!c.poly)return u>c.u0&&u<c.u1?[c.z0,c.z1]:null;const Z=[];for(let i=0;i<c.poly.length;i++){const p=c.poly[i],q=c.poly[(i+1)%c.poly.length];if((p[0]<=u)!==(q[0]<=u))Z.push(p[1]+(q[1]-p[1])*(u-p[0])/(q[0]-p[0]))}return Z.length?[Math.min(...Z),Math.max(...Z)]:null};
 return[.15,.3,.5,.7,.85].map(t=>{const u=a+(b-a)*t+.0007,S=L.map(c=>z(c,u)).filter(Boolean).sort((p,q)=>p[0]-q[0]);let gap=0;for(let i=1;i<S.length;i++)gap=Math.max(gap,Math.abs(S[i][0]-S[i-1][1]));return{n:S.length,gap,u:S[0][0]-g.zE,o:g.zF-S[S.length-1][1]}})});
ok(saeule.every(q=>q.n>=4&&q.gap<.004&&Math.abs(q.u)<.004&&q.o>-.004&&q.o<.25),'Schichten lückenlos bis zum Dachrand ('+JSON.stringify(saeule)+')');
const br=Math.max(...l.V.map(v=>v[1]))-Math.min(...l.V.map(v=>v[0]));ok(nah(br,l.poly),'Vordach im Schnitt gleich weit wie im Umriss');ok(nah(l.zR,l.zF+.04),'Dachrand 4 cm über OK Dachaufbau');
ok(/Wärmedämmung im Gefälle 1\.5 %, \d+–300/.test(l.txt)&&/Vordach, Befestigung nach Angabe Bauingenieur/.test(l.txt),'Schichten und Vordach angeschrieben');ok(!(await ch()).some(t=>/Bürostandard Flachdach/.test(t)),'Hinweis weg');
// 3. Fassade: Umriss gleich hoch und gleich weit
const f=await ev(()=>{CAD.M.ans='sued';window.__cad.setView('ansicht');const D=CAD.elevData(),I=D.items.filter(i=>i.dach);return{o:Math.max(...I.flatMap(i=>i.pts.map(q=>q[1]))),b:Math.max(...I.map(i=>i.u1))-Math.min(...I.map(i=>i.u0)),P:(()=>{const U=q=>(q[0]-D.E.O[0])*D.E.u[0]+(q[1]-D.E.O[1])*D.E.u[1],u=D.RG.poly.map(U);return Math.max(...u)-Math.min(...u)})()}});ok(nah(f.o,l.zR)&&nah(f.b,f.P),'Fassade: gleicher Dachrand und Vorsprung');
// 4. Dachaufsicht: Dachrand und Vordach gezeichnet, Höhe des Dachrands eintippen
await ev(()=>{CAD.dachaufsicht.oeffnen();CAD.select('DACH')});await p.waitForTimeout(500);ok(await ev(()=>CAD.svg.querySelectorAll('[data-dachrand]').length>=4&&!!CAD.svg.querySelector('[data-davordach]')),'Dachaufsicht: Dachrand und Vordach');
const h=p.locator('#topt [data-fdr="h"]');ok(await h.count()===1,'Eingabe Dachrand am Dach');await h.fill('12');await h.press('Tab');await p.waitForTimeout(200);ok(await ev(()=>Math.abs(CAD.roofGeo().zR-CAD.roofGeo().zF-.12)<1e-6),'Dachrand 12 cm eingetippt');
// 5. Neues Projekt: Bürotyp von selbst
ok(await ev(()=>{const r=CAD.blank().roof;return r.dt==='DAK'&&!!r.rand}),'neues Projekt mit Bürotyp Flachdach');
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
