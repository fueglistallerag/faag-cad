// Schnitt 1:50 wie Werkplan (mod/schnitt50.js): Frostriegel, Decke ohne Fuge, Randdämmstreifen, Treppe auf Rohdecke,
// Fenster mit Falz und Bänken, Giebel auf Decke, Sparren mit Kreuz, Traufe mit Rinne, Bogen und Fallrohr
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});
const ok=(c,m)=>{if(!c){errs.push('FEHLT: '+m);console.log('FEHLT',m)}else console.log('ok',m)};
const D=()=>p.evaluate(()=>{const D=CAD.elevData();return{cuts:D.cuts.map(c=>({m:c.mat,s:c.s50,t:c.thin,r:c.rds,u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1,p:!!c.poly})),items:D.items.filter(i=>i.s50).map(i=>i.s50)}});
await p.click('[data-pb="s:A"]');await p.waitForTimeout(600);
await p.click('#etb [data-e="rot"]');await p.waitForTimeout(500);// Querschnitt
await p.evaluate(()=>{CAD.secGet().t=30;CAD.commit()});await p.waitForTimeout(300);// mod:schnitt2 Sichttiefe (Standard 1 m) gross, damit das Fallrohr an der Fassade sichtbar ist
let d=await D();
ok(d.cuts.some(c=>c.s==='frost'&&c.z0<=-.79),'Frostriegel 80 cm unter Terrain');
ok(d.cuts.filter(c=>c.m==='beton'&&!c.p&&Math.abs(c.z0-2.41)<.01&&Math.abs(c.z1-2.69)<.01).length<=2,'Decke über EG ohne Fuge zur Wand');
ok(d.cuts.some(c=>c.r&&c.z1-c.z0>.105),'Randdämmstreifen im Bodenaufbau');
ok(d.cuts.filter(c=>c.s==='fen').length>=4&&d.cuts.some(c=>c.s==='fen'&&c.m==='glas'),'Fenster mit Blendrahmen und Flügel');
ok(d.cuts.some(c=>c.s==='rinne')&&d.items.includes('rohr')&&d.items.includes('schelle'),'Rinne, Bogen, Fallrohr mit Schellen');
ok(d.cuts.some(c=>c.s==='stirn')&&d.cuts.some(c=>c.s==='keil'),'Stirnbrett und Keil über der Pfette');
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-s50="kreuz"]')&&!!document.querySelector('#svg [data-s50="terrain"]')),'Holz mit Kreuz, Terrain = Boden innen');
await p.screenshot({path:'/tmp/cadtest-s50-1.png'});
// Frostriegel im Eigenschaftenfeld auf 120 cm stellen
await p.click('#rb [data-rbtab="6"]');await p.waitForSelector('#grP');await p.selectOption('#grP select[data-gr="fr"]','1.2');await p.waitForTimeout(400);// mod:grundlagen Fundation im Register Grundlagen
d=await D();ok(d.cuts.some(c=>c.s==='frost'&&c.z0<=-1.19),'Frostriegel 120 cm wirkt');
await p.selectOption('#grP select[data-gr="ter"]','ann');await p.waitForTimeout(400);
d=await D();ok(d.cuts.some(c=>c.s==='frost'&&Math.abs(c.z0+1.42)<.01),'Terrain −0.22: Riegel tiefer');
await p.selectOption('#grP select[data-gr="ter"]','fb');await p.selectOption('#grP select[data-gr="fr"]','0.8');await p.click('#grP [data-grb="x"]');await p.waitForTimeout(300);
// Zoom auf die Traufe
await p.evaluate(()=>{CAD.pv.cx=.95;CAD.pv.cy=5.4;CAD.pv.s=350;CAD.renderPlan()});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cadtest-s50-2.png'});
// Längsschnitt: Sparren geschnitten, Giebel steht auf der Decke
await p.click('#etb [data-e="rot"]');await p.waitForTimeout(500);d=await D();
ok(d.cuts.filter(c=>c.s==='sparren'&&c.m==='holz').length>=8,'Sparren im Längsschnitt geschnitten');
ok(d.cuts.some(c=>c.s==='giebel'&&c.m==='mauer'&&Math.abs(c.z0-5.48)<.01),'Giebelmauerwerk steht auf der Decke');
ok(d.cuts.some(c=>c.s==='ort'),'Ortbrett');
// Schnitt durch die Treppe: Lauf bis Rohdecke
await p.evaluate(()=>{const S=CAD.secGet();S.a=[-1.5,7.27];S.b=[11.5,7.27];CAD.renderPlan()});await p.waitForTimeout(300);
ok(await p.evaluate(()=>{const D=CAD.elevData();return D.items.some(i=>i.t==='s'&&i.cut&&Math.min(...i.pts.map(q=>q[1]))<-CAD.FA+.005)||D.cuts.some(c=>c.poly&&c.mat==='beton'&&!c.s50&&c.z0<-CAD.FA+.005)}),'Treppe läuft bis auf die Rohdecke');
await p.evaluate(()=>{CAD.pv.cx=10.5;CAD.pv.cy=0;CAD.pv.s=250;CAD.renderPlan()});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cadtest-s50-3.png'});
// Befehl
await p.fill('#cmd','frostriegel 100');await p.press('#cmd','Enter');await p.waitForTimeout(400);
ok(await p.evaluate(()=>CAD.M.s50&&CAD.M.s50.fr===1),'Befehl «frostriegel 100»');
console.log('errs',errs);await zu()})();
