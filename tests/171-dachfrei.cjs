// Test 171 (mod:dach4, Christian 22.12.2026, Bild 911): Steildach am schrägen, unregelmässigen Grundriss (gedreht und verschoben).
// Das Dach muss geschlossen sein und den Wänden folgen: Dachflächen decken den Dachumriss lückenlos, nichts steht über den Umriss
// hinaus, Giebel nur bis unters Dach, First im Grundriss. Geht die Form nicht (einspringende Ecke), sagt es das CAD und schlägt
// Flachdach vor, statt etwas Kaputtes zu zeigen. Rechteck achsparallel bleibt wie bisher.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({modus:null});const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
const bau=(typ,P,rot)=>ev(([typ,P,rot])=>{const C=window.CAD;const M=C.blank();M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:2.8},{id:'OG',name:'Obergeschoss',z:2.8,h:2.8}];M.roof={typ,neig:35};C.setModel(M);
 const a=rot*Math.PI/180,R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a)+40,x*Math.sin(a)+y*Math.cos(a)+25],Q=P.map(R);
 for(const lv of ['EG','OG'])for(let i=0;i<Q.length;i++)C.addWall(lv,Q[i],Q[(i+1)%Q.length],'AW36');C.commit()},[typ,P,rot]);
const pruef=()=>ev(()=>{const C=window.CAD,g=C.roofGeo();if(!g)return null;const A=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s/2)};
 const inP=(q,P)=>{// Punkt im (konvexen) Umriss, 2 cm Toleranz
  let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],c=(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);if(Math.abs(c)/Math.hypot(b[0]-a[0],b[1]-a[1])<.02)continue;if(!s)s=Math.sign(c);else if(Math.sign(c)!==s)return false}return true};
 const faces=(g.d4ol||[]).map(o=>o.ring),fa=faces.reduce((s,r)=>s+A(r.map(p=>[p[0],p[1]])),0),pa=g.poly?A(g.poly):0;
 const aus=g.solids.filter(s=>(s.dach||s.giebel)&&!s.rinne).some(s=>s.bot.concat(s.top).some(q=>!inP(q,g.poly)));
 const gzu=g.solids.filter(s=>s.giebel).every(s=>s.top.every(q=>q[2]<=(g.under?g.under(q[0],q[1]):g.zAt(q[0],q[1])-(g.dv||0))+.01||q[2]<=C.M.levels[1].z+C.M.levels[1].h+.01));
 return{d4f:g.d4f,fa,pa,aus,gzu,zF:g.zF,zE:g.zE,ridge:(g.ridge||[]).length,warn:g.warn||[],n:g.solids.filter(s=>s.dach).length,rinne:g.solids.filter(s=>s.rinne).length,fail:g.fail}});
const Q4=[[0,0],[17.6,0],[17.4,9.6],[0.3,8.9]];
for(const [typ,nr] of [['sattel',1],['walm',5],['pult',0]]){await bau(typ,Q4,25);const r=await pruef();
 ok(r&&r.d4f===1,`${typ}: eigenes Dach am schrägen Grundriss`);
 ok(r&&Math.abs(r.fa-r.pa)<.05,`${typ}: Dachflächen decken den Umriss lückenlos (${r&&r.fa.toFixed(2)} / ${r&&r.pa.toFixed(2)} m²)`);
 ok(r&&!r.aus,`${typ}: nichts steht über den Dachumriss hinaus`);ok(r&&r.gzu,`${typ}: Giebel und Kniestock nur bis unters Dach`);
 ok(r&&r.ridge===nr,`${typ}: ${nr} First-/Gratlinie(n) (${r&&r.ridge})`);ok(r&&r.zF<r.zE+9.6*(typ==='pult'?1:.5)*Math.tan(35*Math.PI/180)+1.8,`${typ}: Firsthöhe plausibel (${r&&r.zF.toFixed(2)})`);
 ok(r&&r.rinne>=1&&!r.warn.length,`${typ}: Rinne an der Traufe, kein Hinweis`)}
// Grundriss OG: First gestrichelt
await bau('sattel',Q4,25);await ev(()=>{const C=window.CAD;window.__cad.setView('plan');C.setLevel?C.setLevel('OG'):0});await W(600);
ok(await ev(()=>{window.CAD.M.cur='OG';window.CAD.renderPlan();return document.querySelectorAll('#svg [data-d4first]').length===1}),'Grundriss: First am schrägen Haus eingezeichnet');
// Einspringende Ecke, gedreht: Hinweis und Vorschlag statt kaputtem Dach
await bau('sattel',[[0,0],[14,0],[14,6],[7,6],[7,11],[0,11]],25);{const r=await pruef();ok(r&&r.fail&&r.n===0&&/nicht möglich/.test(r.warn[0]||'')&&/Flachdach/.test(r.warn[0]||''),'L-Form schräg: kein kaputtes Dach, Hinweis mit Vorschlag Flachdach')}
// Achsparalleles Rechteck: wie bisher (Kerndach)
await bau('sattel',[[0,0],[12,0],[12,8],[0,8]],0);{const r=await pruef();ok(r&&!r.d4f&&r.n>0,'Rechteck achsparallel: Dach wie bisher')}
// Bild prüfen: 3D am schrägen Haus
await bau('sattel',Q4,25);await ev(()=>window.__cad.setView('d3'));await W(1200);
await ev(()=>{const C=window.CAD;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(48,32,5));C.cam.position.copy(C.T3(20,0,22));C.ctl.update()});await W(600);await p.screenshot({path:'/tmp/t171-3d.png'});
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
