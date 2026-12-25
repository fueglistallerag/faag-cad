// Test 150 (mod:handauto): automatische Brüstung der Terrasse von Hand ändern: Griff im Schnitt ziehen, Zahl eintippen,
// Handänderung bleibt (Fassade, 3D-Daten), Rechtsklick › «Brüstung zurück auf automatisch».
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(600);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,10],[0,10]]);Wl('OG',[[0,4.5],[7,4.5],[7,0],[12,0],[12,10],[0,10]]);
 C.commit();const e=M.terrasse[0];e.rand='bruestung';C.commit();C.secGet();M.secs[0].a=[3,-2];M.secs[0].b=[3,12];C.commit();C.select(null)});
await p.click('[data-pb="s:A"]');await W(600);
const info=()=>ev(()=>{const t=CAD.huelle.terr('EG')[0]||CAD.huelle.ana().terr[0];return{h:+(t.zp-t.ok).toFixed(3),hp:CAD.M.terrasse[0].hp,g:!!document.querySelector('#svg [data-hpg]')}});
let I=await info();ok(I.g&&Math.abs(I.h-1)<1e-6&&I.hp==null,'Schnitt: Griff auf der Brüstung, automatisch 1.00 über Belag '+JSON.stringify(I));
// Griff ziehen: 20 cm nach unten
const b=await p.locator('#svg [data-hpg]').boundingBox();const c=[b.x+b.width/2,b.y+b.height/2];
const px=await ev(()=>{const a=CAD.W2S([0,0]),b=CAD.W2S([0,.2]);return Math.abs(a[1]-b[1])});
await p.mouse.move(c[0],c[1]);await p.mouse.down();await p.mouse.move(c[0],c[1]+px/2,{steps:3});await p.mouse.move(c[0],c[1]+px,{steps:3});await p.mouse.up();await W(300);
I=await info();ok(Math.abs(I.h-.8)<.011&&Math.abs(I.hp-.8)<.011,'Griff gezogen: Brüstung von Hand 0.80 '+JSON.stringify(I));
ok(await ev(()=>{const t=document.querySelector('#svg [data-tx^="hp:"]').textContent;return /Brüstung 0\.80/.test(t)&&!/von Hand/.test(t)}),'Beschriftung «Brüstung 0.80», ohne «(von Hand)» (Christian 25.12.2026)');
// Zahl eintippen
const t=await p.locator('#svg [data-tx^="hp:"]').boundingBox();await p.mouse.dblclick(t.x+t.width/2,t.y+t.height/2);await W(150);
await p.keyboard.press('Control+A');await p.keyboard.type('1.10');await p.keyboard.press('Enter');await W(300);
I=await info();ok(Math.abs(I.h-1.1)<1e-6,'Höhe eingetippt: 1.10 '+JSON.stringify(I));
// bleibt in der Fassade und im Grundriss/3D
await p.click('[data-pb="a:sued"]');await W(400);
ok(await ev(()=>!!document.querySelector('#svg [data-hpg]')),'Fassade: Griff auch hier');
ok(await ev(()=>{const t=CAD.huelle.ana().terr[0];return Math.abs(t.zp-t.ok-1.1)<1e-6}),'Handänderung bleibt (Modell)');
// Rechtsklick › zurück auf automatisch
await p.click('[data-pb="s:A"]');await W(400);
const g=await p.locator('#svg [data-hpg]').boundingBox();await p.mouse.click(g.x+g.width/2,g.y+g.height/2,{button:'right'});await W(200);
const it=p.locator('#kxMenu .it',{hasText:'Brüstung zurück auf automatisch'});ok(await it.count()===1,'Rechtsklick: «Brüstung zurück auf automatisch»');
if(await it.count())await it.click();await W(300);
I=await info();ok(I.hp==null&&Math.abs(I.h-1)<1e-6,'zurück auf automatisch: 1.00 '+JSON.stringify(I));
await p.screenshot({path:'/tmp/cadtest-handauto.png'});
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
