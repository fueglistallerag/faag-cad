// Schnitt an Terrasse und Geschosswechsel (Christian 24.12.2026, 911):
// 1. «Im Schnitt müsste auf der gleichen Ebene rauslaufen, wie sonst die Strecke ist und nicht bei der Wand versetzt nach oben»:
//    abgesenkte Terrasse, die Decke läuft auf ihrer Höhe über die Wand, die Brüstung steht darauf, die Wand endet darunter.
// 2. Wand unten ohne Aussendämmung: die Decke läuft nicht bis unter die Dämmung der Wand darüber (keine Kragplatte), Meldung Wärmebrücke.
// 3. «die Linie greifen und nachher so dann auf den Eckpunkt schieben, dass das exakt stimmt»: Wand im Schnitt ziehen rastet auf die
//    Schichtgrenze der Wand darunter ein.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m);process.exitCode=1}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 M.levels=M.levels.filter(l=>l.id==='EG'||l.id==='OG');if(M.roof)M.roof.typ='flach';
 const Wd=(lv,a,b,type,id)=>M.walls.push({id:id||C.nid('W'),lv,a,b,type:type||'AW36'});
 // EG: Westwand ohne Aussendämmung (IB15), sonst AW36; OG kleiner: Terrasse auf dem EG (x 6 … 10)
 // im Gegenuhrzeigersinn: Dämmung aussen
 Wd('EG',[0,0],[10,0]);Wd('EG',[10,0],[10,8]);Wd('EG',[10,8],[0,8]);Wd('EG',[0,8],[0,0],'IB15','WEGW');
 Wd('OG',[0,0],[6,0]);Wd('OG',[6,0],[6,8]);Wd('OG',[6,8],[0,8]);Wd('OG',[0,8],[0,0],'AW36','WOGW');
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,7.8],[.2,7.8]]});
 M.rooms.push({id:C.nid('R'),lv:'OG',name:'Zimmer',poly:[[.2,.2],[5.8,.2],[5.8,7.8],[.2,7.8]]});
 M.secs=[{id:'A',a:[-2,4],b:[12,4]}];M.cur='OG';C.tool='sel';C.commit();
 const e=(M.terrasse||[]).find(e=>e.lv==='OG');if(e){e.tief=1;e.rand='dachrand'}else(M.terrasse=M.terrasse||[]).push({lv:'OG',tief:1,rand:'dachrand'});C.commit()});await W(500);
await p.click('[data-pb="s:A"]');await W(800);
// 1. abgesenkte Terrasse: Decke auf gleicher Höhe über der Ostwand des EG
const r=await ev(()=>{const C=CAD,D=C.elevData(),A=C.huelle.ana(),t=A.terr.find(t=>t.hi.id==='OG'),w=C.M.walls.find(w=>w.lv==='EG'&&w.a[0]===10&&w.b[0]===10),I=C.infC.get(w.id);
 const U=q=>(q[0]-D.E.O[0])*D.E.u[0]+(q[1]-D.E.O[1])*D.E.u[1];const core=[U(C.pt(I,4,I.d[0])),U(C.pt(I,4,I.d[1]))].sort((a,b)=>a-b),m=(core[0]+core[1])/2;
 const at=c=>c.u0<m&&c.u1>m,z0=t.zOG-C.FA;
 return{tief:t.zd<z0-.01,zu:t.zu,zd:t.zd,z0,platte:D.cuts.some(c=>at(c)&&c.mat==='beton'&&Math.abs(c.z0-t.zu)<.005&&Math.abs(c.z1-t.zd)<.005),
  oben:D.cuts.filter(c=>at(c)&&c.mat==='beton'&&c.z0>t.zd+.005&&c.z0<z0).length,wand:Math.max(...D.cuts.filter(c=>at(c)&&c.mat==='mauer'&&c.z0<t.zu).map(c=>c.z1)),
  bru:D.cuts.some(c=>at(c)&&Math.abs(c.z0-t.zd)<.005&&Math.abs(c.z1-t.zp)<.005)}});
console.log(JSON.stringify(r));
ok(r.tief,'Terrasse abgesenkt');ok(r.platte,'Decke der Terrasse läuft auf ihrer Höhe über die Wand');ok(!r.oben,'kein Betonstück über der Wand höher als die Decke');
ok(r.wand<=r.zu+.002,'Wand darunter endet unter der Decke ('+r.wand.toFixed(3)+')');ok(r.bru,'Dachrand steht auf der Decke');
// 2. Westwand: keine Kragplatte unter der Dämmung der Wand darüber, Meldung Wärmebrücke
const k=await ev(()=>{const C=CAD,D=C.elevData(),w=C.M.walls.find(w=>w.id==='WOGW'),I=C.infC.get(w.id);const U=q=>(q[0]-D.E.O[0])*D.E.u[0]+(q[1]-D.E.O[1])*D.E.u[1];
 const fs=I.d.map(d=>U(C.pt(I,4,d))),kern=[U(C.pt(I,4,I.d[0])),U(C.pt(I,4,I.d[1]))].sort((a,b)=>a-b),links=Math.min(...fs)<kern[0]-.01,J=C.infC.get('WEGW'),fe=J.d.map(d=>U(C.pt(J,4,d))),aussen=links?Math.min(kern[0],...fe):Math.max(kern[1],...fe);
 const lv=C.lvOf('OG'),dk=+C.lvOf('EG').db||.28;
 const vor=D.cuts.filter(c=>c.mat==='beton'&&c.z1>lv.z-dk-.03&&c.z0<lv.z-.05&&(links?c.u0<aussen-.005:c.u1>aussen+.005));
 const chk=C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Wärmebrücke/.test(c[1]));
 return{vor:vor.map(c=>[c.u0,c.u1,c.z0,c.z1].map(v=>+v.toFixed(3))),chk:chk.map(c=>c[0]+' '+c[2]+' '+c[1].slice(0,70)),krag:(C.gelKrag?C.gelKrag():[]).length}});
console.log(JSON.stringify(k));
ok(!k.vor.length,'Decke endet an der tragenden Schicht, nicht unter der Dämmung darüber');
ok(k.chk.length===1&&/^w WOGW/.test(k.chk[0]),'Meldung Wärmebrücke an der Wand OG');
// 3. Wand im Schnitt ziehen: rastet auf die Schichtgrenze der Wand darunter ein
await ev(()=>{const C=CAD,w=C.M.walls.find(w=>w.id==='WOGW');w.a=[-.0545,8];w.b=[-.0545,0];C.commit();C.renderPlan()});await W(500);
const fx=()=>ev(()=>{const C=CAD;C.joints();const F=id=>{const w=C.M.walls.find(x=>x.id===id),I=C.infC.get(w.id);return I.d.map(d=>C.pt(I,4,d)[0])};return{o:F('WOGW'),u:F('WEGW')}});
const md=a=>{let b=1e9;for(const x of a.o)for(const y of a.u)b=Math.min(b,Math.abs(x-y));return b};
const f0=await fx();ok(md(f0)>.005,'vorher versetzt ('+md(f0).toFixed(4)+' m)');
await ev(()=>{});{const h0=await ev(()=>{const e=[...document.querySelectorAll('#svg [data-bhit] [data-id="WOGW"]')].pop();const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.mouse.move(...h0);for(let i=0;i<8;i++){await p.mouse.wheel(0,-240);await W(120)}await W(500)}
const hit=await ev(()=>{const e=[...document.querySelectorAll('#svg [data-bhit] [data-id="WOGW"]')].pop();if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
ok(!!hit,'Wand OG im Schnitt anklickbar');
if(hit){await p.mouse.click(...hit);await W(200);
 const px=await ev(()=>{const a=CAD.W2S([0,0]),b=CAD.W2S([1,0]);return b[0]-a[0]});
 // Richtung: vom Schnitt aus gesehen ist u = x (Schnitt von West nach Ost)
 await p.mouse.move(...hit);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(hit[0]-px*.0125*i/6,hit[1]);await W(40)}
 const fang=await ev(()=>!!document.querySelector('#svg [data-wandfang]'));await p.mouse.up();await W(400);
 const f1=await fx();console.log(JSON.stringify({vorher:md(f0),nachher:md(f1),o:f1.o.map(v=>+v.toFixed(4)),u:f1.u.map(v=>+v.toFixed(4))}));
 ok(md(f1)<1e-4,'nach dem Ziehen exakt bündig ('+md(f1).toExponential(1)+' m)');ok(fang,'Fanglinie beim Ziehen sichtbar');
 await p.keyboard.press('Control+z');await W(300);ok(Math.abs(md(await fx())-md(f0))<1e-6,'Ctrl+Z: zurück')}
await p.screenshot({path:'/tmp/215.png'});
if(fehler.length)console.log('FEHLER gesamt',fehler);console.log('errs',errs);await zu()})();
