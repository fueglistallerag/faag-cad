// Test 280 (mod:sonnenschutz, Christian 25.12.2026): Storenkasten mit Rafflamellen/Rollladen, Läden, Markise, Segel, Lamellendach.
// Im Plan immer versorgt; die Stellung (alle, einzeln, gemischt) wirkt nur im 3D.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});let rot=0;const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c)rot++};
const LAP=await p.evaluate(()=>CAD.rbStd()-.02);const nah=(a,b,t=.006)=>Math.abs(a-b)<t;
// 1 Rechtsklick auf ein Fenster: Rafflamellen für das ganze Haus
await p.evaluate(()=>{CAD.scale=50;CAD.pv.cx=8;CAD.pv.cy=.5;CAD.pv.s=90;CAD.renderPlan()});
const pt=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F2'),G=CAD.sonne.geo(o),q=CAD.W2S(CAD.pt(G.I,o.t,G.f0)),r=CAD.svg.getBoundingClientRect();return[r.left+q[0],r.top+q[1]]});
const wahl=async(...T)=>{await p.mouse.click(...pt,{button:'right'});for(const t of T){const e=p.locator('#kxMenu').getByText(t,{exact:false}).last();await e.click();await p.waitForTimeout(120)}};
await wahl('Sonnenschutz:','Rafflamellenstoren');ok(await p.evaluate(()=>CAD.M.open.filter(o=>o.sk==='raff').length===1&&CAD.M.open.find(o=>o.id==='F2').sk==='raff'),'Rechtsklick: Rafflamellen an einem Fenster');
await wahl('Sonnenschutz:','ganzes Haus');ok(await p.evaluate(()=>CAD.M.open.filter(o=>o.kind==='fenster').every(o=>o.sk==='raff')),'«Gleich wie hier: ganzes Haus»');
ok(await p.evaluate(()=>/RAF/.test(document.querySelector('#svg').textContent)&&!!document.querySelector('#svg [data-d50="raf"][stroke-dasharray],#svg [data-ft="sk"][stroke-dasharray]')),'Grundriss 1:50: Kasten gestrichelt mit «RAF»');
// 2 Kasten: in der Dämmung, Höhe nach Fensterhöhe, übersteuerbar
const K=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F1'),h0=CAD.sonne.hoehe(o);o.h=2.9;const h1=CAD.sonne.hoehe(o);o.h=2.3;o.sk='roll';const h2=CAD.sonne.hoehe(o);o.sk='raff';o.skh=.3;const h3=CAD.sonne.hoehe(o);delete o.skh;const k=CAD.sonne.kasten(o),G=CAD.sonne.geo(o);return{h0,h1,h2,h3,s:k.sicht,z:k.z0-G.zt,vorn:k.kF-G.a}});
ok(K.h0===.27&&K.h1===.3&&K.h2===.38&&K.h3===.3,'Kastenhöhe automatisch (27, 30, Rollladen 38) und von Hand '+JSON.stringify(K));ok(!K.s&&nah(K.z,-LAP)&&nah(K.vorn,.002,.0005),'Kasten hinter der Blende, Unterkante = UK fertig Sturz');
// 3 Schnitt durch das Fenster: Nische frei, keine Dämmung darin, Rahmenverbreiterung bis Decke
const S=await p.evaluate(()=>{CAD.M.sec={a:[3,-3],b:[3,11]};__cad.setView('schnitt');const D=CAD.elevData(),k=CAD.sonne.kasten(CAD.M.open.find(o=>o.id==='F1')),N=D.cuts.filter(c=>c.nische&&c.z0<3),n=N[0],m=n&&[(n.u0+n.u1)/2,(n.z0+n.z1)/2];
 const drin=(P,[x,y])=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,d]=P[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r};
 return{n:N.length,h:n&&n.z1-n.z0,b:n&&n.u1-n.u0,voll:n?D.cuts.filter(c=>c!==n&&c.mat==='daemm'&&(c.poly?drin(c.poly,m):m[0]>c.u0&&m[0]<c.u1&&m[1]>c.z0&&m[1]<c.z1)).length:-1,rv:D.cuts.filter(c=>c.mat==='frame'&&nah(c.z0,2.3)&&nah(c.z1,2.4)).length};function nah(a,b){return Math.abs(a-b)<.005}});
ok(S.n===1&&nah(S.h,.27)&&nah(S.b,.13)&&S.voll===0,'Schnitt: Nische 13 × 27 cm, Dämmung ausgespart '+JSON.stringify(S));ok(S.rv===1,'Schnitt: Rahmenverbreiterung bis UK Decke');
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-ss="paket"]')),'Schnitt 1:50: Storenpaket im Kasten');
// Christian 25.12.2026 13:18/13:23: Welle rund mit Kreuz, Führungsschiene in der Kastenmitte, 2 cm Rahmen sichtbar, Dämmung hinter dem Kasten
{const W=await p.evaluate(()=>{const q=s=>document.querySelectorAll('#svg '+s).length,o=CAD.M.open.find(o=>o.id==='F1'),S=CAD.sonne,K=S.kasten(o),G=S.geo(o),r=S.schienen(o),D=r.map(P=>{const d=P.map(v=>v[1]);return(Math.min(...d)+Math.max(...d))/2});
 const a=CAD.lapO(o);o.frei=.015;const b=CAD.lapO(o);delete o.frei;const c=CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(x=>/Hinter dem Storenkasten/.test(x[1]));
 return{w:q('[data-ss="welle"]'),k:q('[data-ss="kreuz"]'),s:q('[data-ss="schiene"]'),n:r.length,m:D.every(d=>Math.abs(d-(K.kF+K.kB)/2)<.001),a,b,rest:K.rest,bis:Math.abs(K.kB+K.rest-G.f0),c:c.map(x=>x[1])}});
ok(W.w>=1&&W.k>=1&&W.s>=1,'Welle als Kreis mit Kreuz, Führungsschiene im Schnitt');ok(W.n===2&&W.m,'Grundriss: zwei Führungsschienen in der Kastenmitte');
ok(nah(W.a,LAP,.001)&&nah(W.b,LAP+.005,.001),'2 cm Rahmen sichtbar, je Fenster einstellbar');ok(W.rest>.02&&W.bis<.001,'Dämmung hinter dem Kasten bis zum Rahmen '+W.rest);
ok(W.c.length>=1&&/Beton mit nur 2\.8 cm/.test(W.c[0])&&/A: Fenster/.test(W.c[0])&&/B: Aussendämmung mind\. 20 cm/.test(W.c[0]),'Meldung Beton hinter dem Kasten: '+W.c[0])}await p.screenshot({path:'/tmp/t280-schnitt.png'});
// 4 3D: alle runter, einzelnes Fenster, gemischt; Pläne unverändert
const plan=()=>p.evaluate(()=>{__cad.setView('ansicht');const s=JSON.stringify(CAD.elevData().items.filter(i=>i.ss).map(i=>[i.fz,i.pts]));return s});const vor=await plan();
await p.evaluate(()=>__cad.setView('d3'));await p.waitForTimeout(400);
const N3=()=>p.evaluate(()=>{const n={};for(const m of CAD.model3.children)if(m.name==='sonnenschutz')for(const i of m.userData.ids)n[i]=(n[i]||0)+1;return n});
const n0=await N3();await p.click('#ss_btn');await p.click('[data-ssb="ab"]');const n1=await N3();ok(n1.F1>n0.F1+100&&n1.F9>n0.F9+100,'«Alle runter»: Lamellen im 3D');
await p.click('[data-ssb="auf"]');const n2=await N3();ok(n2.F1===n0.F1&&n2.F9===n0.F9,'«Alle rauf»: nur die Führungsschienen');
await p.evaluate(()=>CAD.select('F1'));await p.waitForTimeout(200);await p.locator('#ssp [data-ssp="sel"]').fill('100');await p.waitForTimeout(200);const n3=await N3();ok(n3.F1===n1.F1&&n3.F9===n0.F9,'nur das gewählte Fenster unten');
await p.click('[data-ssb="spiel"]');ok(await p.evaluate(()=>new Set(CAD.M.open.filter(CAD.sonne.hat).map(CAD.sonne.stellung)).size>=3),'«Gemischt»: verschiedene Stellungen');
await p.screenshot({path:'/tmp/t280-3d.png'});ok(await plan()===vor,'Fassade unverändert: im Plan versorgt');
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.sonne&&CAD.M&&CAD.M.open);ok(await p.evaluate(()=>new Set(CAD.M.open.filter(CAD.sonne.hat).map(CAD.sonne.stellung)).size>=3),'Stellung nach dem Neuladen noch da');
// 5 Läden: offen neben dem Fenster in Grundriss und Fassade, ohne Kasten
const L=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F2');o.sk='schieb';CAD.M.open.find(o=>o.id==='F9').sk='falt';CAD.commit();const G=CAD.sonne.geo(o),b=CAD.sonne.koerper(o,0,0,false).filter(k=>k.blatt),z=CAD.sonne.koerper(o,1,0,false).filter(k=>k.blatt);__cad.setView('plan');return{k:CAD.sonne.kasten(o),n:b.length,neben:b.every(k=>Math.max(...k.p.map(q=>q[0]))<=G.v0||Math.min(...k.p.map(q=>q[0]))>=G.v1),zu:Math.min(...z.flatMap(k=>k.p.map(q=>q[0])))<=G.v0&&Math.max(...z.flatMap(k=>k.p.map(q=>q[0])))>=G.v1,svg:!!document.querySelector('#svg [data-ssart="schieb"] polygon')}});
// der Plan zeichnet sich nach dem Wechsel der Ansicht erst im nächsten Bild (nach dem Neuladen steht die Fassade wieder da)
L.svg=await p.waitForSelector('#svg [data-ssart="schieb"] polygon',{state:'attached',timeout:3000}).then(()=>true,()=>false);
ok(L.k===null&&L.n===1&&L.neben&&L.zu&&L.svg,'Schiebeladen: offen daneben, zu deckt das Fenster '+JSON.stringify(L));
// 6 Bibliothek: Markise an der Wand, Segel, Lamellendach
const B=await p.evaluate(()=>{const Z=CAD.SYMB,pl=Z.symPlace([3,-1.5],{s:'markise',rot:0,mir:false,w:4,d:3});CAD.M.symb.push({id:'ZS901',lv:'EG',s:'markise',p:pl.p,rot:pl.rot,w:4,d:3,mir:false},{id:'ZS902',lv:'EG',s:'sonnensegel',p:[9,-4],rot:0,w:5,d:4,mir:false},{id:'ZS903',lv:'EG',s:'lamellendach',p:[-4,-3],rot:0,w:6,d:3.5,mir:false});CAD.commit();
 __cad.setView('d3');const y=()=>{const T=CAD.model3.children.filter(m=>m.name==='sonnenschutz');let v=0;for(const m of T)m.userData.ids.forEach((id,i)=>{if(id==='ZS901'){const a=m.geometry.attributes.position;for(let j=0;j<3;j++)v=Math.max(v,a.getZ(i*3+j))}});return v};CAD.sonne.setzen(['ZS901'],0);CAD.sonne.neu3();const a=y();CAD.sonne.setzen(['ZS901'],1);CAD.sonne.neu3();const b=y();return{wand:!!pl.wall,a,b,g:new Set(['markise','sonnensegel','lamellendach','lamellendach_w'].map(k=>Z.SYM[k]&&Z.SYM[k].g)).size}});
ok(B.wand&&B.a===0&&nah(B.b,3.17,.03)&&B.g===1,'Markise an der Wand, ausgefahren 3.00 m ab Fassade '+JSON.stringify(B));
ok(await p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).some(c=>c[2]==='ZS903'&&/Lamellendach/.test(c[1]))),'Prüfung: Lamellendach breiter als 5 m');
ok(await p.evaluate(()=>{const o={sk:'raff'},a=CAD.sonne.ausf(o);CAD.M.sonnk='B';const b=CAD.sonne.ausf(o);delete CAD.M.sonnk;return a==='A'&&b==='B'&&CAD.sonne.ausf({skv:'B'})==='B'}),'Bürovorgabe A, je Projekt und Fenster B wählbar');
// Beheben A: alle betroffenen Fenster tiefer, danach steht kein Beton mehr hinter dem Kasten
{const A=await p.evaluate(()=>{const L=()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(x=>/Hinter dem Storenkasten .*A: Fenster/.test(x[1])),F=CAD.hgFix.find(f=>f[1]==='A: Fenster tiefer setzen');let n=0,t='';for(let c;(c=L()[0])&&n<5;n++){t=F[2](c);CAD.commit()}
 return{n,t,rest:L().length,bet:CAD.M.open.filter(o=>CAD.sonne.kastenArt(o)&&!o.ab).filter(o=>{const G=CAD.sonne.geo(o),B=CAD.sonne.beton(o,G,CAD.sonne.kasten(o,G));return B&&!B.st}).length}});
ok(A.n>=1&&A.rest===0&&A.bet===0,'«Beheben» A: Rahmen bis zur Decke hinter dem Kasten '+JSON.stringify(A))}
console.log('errs '+JSON.stringify(errs));await zu();if(rot)process.exit(1)})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
