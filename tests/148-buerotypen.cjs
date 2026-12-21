// Bürotypen aus 617/597 (mod:buerotypen): 22 Aufbauten im Katalog, Schraffur nach Bürolegende (Steinwolle gelb, XPS magenta).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
const T=await ev(()=>Object.values(CAD.typen.all()).filter(d=>d.buero).map(d=>({k:d.kurz,c:d.cat,g:d.gr,t:d.ly.reduce((s,l)=>s+(+l[1]),0)})));
ok(T.length===22,'22 Bürotypen im Katalog');
const f=k=>T.find(x=>x.k===k);
ok(f('DA 08')&&f('DA 08').c==='dach'&&f('DA 08').g==='steil'&&Math.abs(f('DA 08').t-.505)<.001,'DA 08 Steildach mit PV, 50.5 cm ohne Weissputz');
ok(f('FD 597')&&f('FD 597').g==='flach','Flachdach Hauptdach');ok(f('TE 597')&&f('BA 597'),'Attika-Terrasse und Balkon');
ok(f('AW 597')&&f('AW 597').c==='wand'&&Math.abs(f('AW 597').t-.37)<.001,'Aussenwand verputzt: Steinwolle 22 + Backstein 15 (Putz separat)');
// Wände mit Bürotypen, 1:50: XPS magenta, Steinwolle gelb
await ev(()=>{for(const w of CAD.M.walls.filter(w=>CAD.WT[w.type]&&CAD.WT[w.type].layers.some(l=>l[0]==='daemm')))w.type=(w.a[1]<.5&&w.b[1]<.5)?'FAE597':'FAW597';CAD.commit();CAD.scale=50;CAD.renderPlan()});await p.waitForTimeout(300);
const s=await ev(()=>[...document.querySelectorAll('#svg path[clip-path]')].map(e=>e.getAttribute('stroke')));
ok(s.includes('#d6249f'),'XPS magenta (Bürolegende)');ok(s.includes('#c8b400'),'Steinwolle gelb');
ok(await ev(()=>CAD.WT.FAW597.layers.some(l=>l[0]==='daemm')&&CAD.WT.FAW597.putz[1]>0),'Wandtyp hat Dämmung und Aussenputz');
// Sockel: im Schnitt bis 60 cm über Terrain XPS, darüber Steinwolle
await p.click('[data-pb="s:A"]');await p.waitForTimeout(400);
const sk=await ev(()=>{const D=CAD.elevData(),zs=CAD.buerotypen.terrainZ()+.6,c=D.cuts.filter(c=>c.mat==='daemm'&&c.z1-c.z0>.5);return{x:c.filter(c=>c.art==='d_xps').every(c=>c.z1<=zs+1e-6)&&c.some(c=>c.art==='d_xps'),s:c.some(c=>c.art==='d_sw'&&Math.abs(c.z0-zs)<1e-6)}});
ok(sk.x&&sk.s,'Schnitt: Sockel bis 60 cm über Terrain XPS, darüber Steinwolle '+JSON.stringify(sk));
await ev(()=>CAD.s50ter.set(-.3));await p.waitForTimeout(200);
ok(await ev(()=>CAD.elevData().cuts.some(c=>c.art==='d_xps'&&Math.abs(c.z1-.3)<1e-6)),'Terrain −0.30: Sockel-XPS bis +0.30');
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
