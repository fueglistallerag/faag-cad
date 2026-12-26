// Test 328 (mod:einstein, Christian 26.12.2026, Kommentare zu Muster-Planarten-2): Einsteinmauerwerk mit Dämmung und Backstein vor der Deckenstirn, Sturz
// aussen bis an den Rahmen; Schwelle ohne Beton ausserhalb der Dämmung; Garagentor meldet fehlende Sturzhöhe mit Zahlen.
const {oeffnen}=require('./hilfe.cjs'),{haus}=require('./mfhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.evaluate(()=>CAD.detailplan.bereit);await haus(p);
await p.evaluate(()=>{window.T=id=>CAD.M.open.find(o=>o.id===id);window.mld=rx=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(m=>rx.test(m[1]));window.heil=rx=>mld(rx).map(m=>CAD.hgFix.find(f=>f[0].test(m[1]))[2](m));
 // Schnitt quer durch die Wand, u ab Innenkante nach aussen
 window.quer=(id,t)=>{const w=CAD.M.walls.find(w=>w.id===id),I=CAD.info(w),s=Math.sign(I.d[I.d.length-1]-I.d[0]);return CAD.z20.schnittdaten(CAD.pt(I,t,I.d[0]-s*.6),CAD.pt(I,t,I.d[0]+s*1.4)).cuts.map(c=>({m:c.mat,a:c.art,tb:c.tb,p:c.poly,u0:+(c.u0-.6).toFixed(3),u1:+(c.u1-.6).toFixed(3),z0:c.z0,z1:c.z1}))};
 window.stirn=()=>{const B=quer('W6',3.5).filter(c=>c.z0>2.4&&c.z1<2.9&&c.z1-c.z0>.2),r=m=>B.filter(c=>c.m===m&&c.u1>.05).map(c=>[Math.max(0,c.u0),c.u1]);return{b:r('beton'),d:r('daemm'),s:r('mauer')}}});
// 1) bestehende Zeichnung: Meldung, nichts still geändert; Beheben dämmt die Stirn
const A=await p.evaluate(()=>{CAD.M.estn=0;CAD.commit();const v=stirn(),n=mld(/^Einsteinmauerwerk: Die Betondecke geht bis/).length;heil(/^Einsteinmauerwerk: Die Betondecke geht bis/);CAD.commit();return{v,n,z:stirn(),rest:mld(/^Einsteinmauerwerk: Die Betondecke geht bis/).length}});
ok(A.n>=1&&A.v.b.some(q=>q[1]>.4)&&!A.v.d.length,'vorher Beton bis aussen, gemeldet '+JSON.stringify(A.v));
ok(!A.rest&&JSON.stringify(A.z)==='{"b":[[0,0.175]],"d":[[0.175,0.275]],"s":[[0.275,0.425]]}','Auflager 17.5, Dämmung 10, Backstein 15 '+JSON.stringify(A.z));
// 2) Öffnung: Sturz aussen, neues Fenster hinter dem Anschlagstein
const F=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.id==='W6'),r=CAD.placeOpening(w,'fenster','frei',6,{w:1.2,h:1.3,sill:.9}).o||CAD.M.open.filter(o=>o.kind==='fenster').pop();CAD.commit();const o=T(r.id),top=(o.sill||0)+o.h,C=quer('W6',o.t+.15).filter(c=>c.z0>=top-.2&&c.z0<2.5);return{ans:o.ans,sturz:C.some(c=>c.u1>.4&&c.u0>.2)}});
ok(F.ans===1&&F.sturz,'neues Fenster mit Anschlagstein, Sturz aussen '+JSON.stringify(F));
// 3) Schwelle: Vorgabe Blech auf Dämmung, kein Beton ausserhalb
const S=await p.evaluate(()=>{const t=heil(/Schwelle aussen nicht/),o=T('T3');CAD.commit();return{t,s:o.schw,b:quer(o.wall,o.t+.1).filter(c=>c.m==='beton'&&!c.p&&c.z0<.1&&c.z1>-.5&&c.u1>.3).map(c=>[c.u0,c.u1,c.z0,c.z1])}});
ok(S.s==='blech'&&!S.b.length,'Schwelle Blech, kein Beton ausserhalb der Dämmung '+JSON.stringify(S.b));
// 4) Garagentor: Zahlen in der Meldung, Beheben nur mit echter Lösung
const G=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.id==='W6'),r=CAD.placeOpening(CAD.M.walls.find(w=>w.id==='W5'),'tuer','frei',5,{ea:'garage',typ:'sek',w:2.6,h:2.4});const o=r.o||CAD.M.open.find(o=>o.ea==='garage');if(!o)return r;const id=o.id,m=()=>mld(/Decke zu tief/).map(x=>x[1]),L=[];for(const h of [2.185,2.38,2.5]){T(id).h=h;delete T(id).bes;CAD.commit();L.push(m())}T(id).h=2.38;CAD.commit();const f=heil(/Niedrigsturz-Beschlag \(11\.5 cm\) hat Platz/);CAD.commit();return{L,f:f.length,bes:T(id).bes,rest:m().length}});
ok(G.L&&!G.L[0].length&&/vorhanden .* nötig 21 cm, es fehlen/.test(G.L[1][0])&&/hat Platz/.test(G.L[1][0])&&/Auch mit Niedrigsturz-Beschlag \(11.5 cm\) fehlen/.test(G.L[2][0]),'Meldung mit Zahlen '+JSON.stringify(G.L));
ok(G.f===1&&G.bes==='l'&&!G.rest,'Niedrigsturz-Beschlag behebt es, wo er Platz hat');
// Christian 26.12.2026 «keine Linien zwischen Beton und Beton»: zwei Betonstücke und gleiche Dämmung werden je eine Fläche mit einem Umriss
const B=await p.evaluate(()=>{const Z=CAD.z20,re=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]],HB=[{n:[1,0],c:9},{n:[-1,0],c:9},{n:[0,1],c:9},{n:[0,-1],c:9}],b=q=>({q,mt:'beton',wd:.5,eins:Z.einsMat({mat:'beton'})}),s=Z.geschnitten([b(re(0,3,2,2.3)),{q:re(0,.2,0,2),mt:'mauer',wd:.5,eins:Z.einsMat({mat:'mauer'})},b(re(2.8,3,1,2))],HB),d=document.createElement('div');d.innerHTML='<svg>'+s+'</svg>';const e=[...d.querySelectorAll('[data-eins="beton"]')];return{n:e.length,ringe:e.map(x=>(x.getAttribute('d').match(/M/g)||[]).length),ecken:e.map(x=>x.getAttribute('d').split('L').length)}});
ok(B.n===1&&B.ringe[0]===1&&B.ecken[0]===6,'Beton an Beton ohne Linie dazwischen '+JSON.stringify(B));
if(fehler.length)errs.push(...fehler);await zu();console.log('errs',JSON.stringify(errs));process.exit(errs.length?1:0)})().catch(e=>{console.log(e);process.exit(1)});
