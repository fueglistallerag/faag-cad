// Test 386 (mod:rahmenverb, Christian 26.12.2026): «Im Schnitt wenn ich auf das Fenster klicke, will ich die Rahmenverbreiterung einstellen
// oder auch im Grundriss eingeben können», «bis Decke kann auch sein, wenn nur Isolation ist», «Die Isolation muss beim Sturz nicht am
// Schluss noch quer sein»
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>console.log((c?'  ok ':'  FEHLER ')+t);const W=ms=>p.waitForTimeout(ms);const near=(a,b,e=1e-3)=>Math.abs(a-b)<e;
await p.evaluate(()=>{const C=CAD,M=C.M,lv=M.levels[0];for(const k of ['walls','open','rooms','stairs'])M.store[k].length=0;M.levels.length=1;M.roof=null;C.buildView();M.cur=lv.id;lv.h=2.8;
 C.addWall(lv.id,[0,0],[10,0],'AW36');C.addWall(lv.id,[10,0],[10,8],'AW36');C.addWall(lv.id,[10,8],[0,8],'AW36');C.addWall(lv.id,[0,8],[0,0],'AW36');C.commit();
 const O=(id,t,x)=>M.store.open.push(Object.assign({id,wall:M.walls[0].id,t,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',tpl:'frei',kind:'fenster',w:1.2,h:1.2},x));O('F1',2.5);O('F2',6,{ft:'DKS',fl:2});O('F3',8.5,{sk:'raff',h:1.3});C.buildView();C.commit()});await W(500);
const UKD=2.8-.12-.28;
const schnitt=t=>p.evaluate(t=>{const C=CAD;C.M.sec={a:[t,-2],b:[t,3]};__cad.setView('schnitt');C.scale=50;C.fitElev();C.renderPlan();return C.elevData().cuts.filter(c=>c.u0!==undefined&&!c.thin).map(c=>({m:c.mat,z0:c.z0,z1:c.z1,u0:c.u0,u1:c.u1}))},t);
const F=id=>p.evaluate(id=>{const o=CAD.M.open.find(o=>o.id===id);return{h:o.h,rvo:o.rvo,rvd:o.rvd,lap:CAD.lapO(o),lu:CAD.lapU(o)}},id);
const daemm=(C,z)=>C.filter(c=>c.m==='daemm'&&c.u1<3&&c.z1>z-.2&&c.z0<UKD);
// 1. Dämmung am Sturz: ein Stück bis vor den Rahmen
for(const [id,t] of [['F1',2.5],['F2',6]]){const c=daemm(await schnitt(t),2.1),f=await F(id);ok(c.length===1&&near(c[0].z0,2.1-f.lap)&&c[0].z1>UKD,`${id}: Dämmung läuft in einem Stück bis ${(2.1-f.lap).toFixed(2)} vor den Rahmen (${c.length} Teil)`)}
// 2. Klick im Schnitt auf das Fenster, Breite eintippen
await schnitt(2.5);const klick=async id=>{const b=await p.evaluate(id=>{const r=document.querySelector(`[data-bhit] rect[data-id="${id}"]`);if(!r)return null;const q=r.getBoundingClientRect();return[q.x+q.width/2,q.y+q.height*.4]},id);if(b)await p.mouse.click(b[0],b[1]);await W(300);return p.evaluate(()=>CAD.sel)};
ok(await klick('F1')==='F1','Klick auf das geschnittene Fenster wählt das Fenster, nicht die Wand');
await p.fill('#props [data-rv="cm"]','10');await p.keyboard.press('Tab');await W(400);let f=await F('F1'),c=await schnitt(2.5);
ok(near(f.h,1.3)&&near(f.rvo,.1)&&c.some(x=>x.m==='frame'&&near(x.z0,2.1)&&near(x.z1,2.2))&&c.some(x=>x.m==='beton'&&near(x.z0,2.2)&&near(x.z1,UKD)),'10 cm eingetippt: Fenster bleibt 1.20 hoch, Verbreiterung darüber, Sturz darüber');
let d=daemm(c,2.1);ok(d.length===1&&near(d[0].z0,2.1-f.lap),'die Dämmung deckt die Verbreiterung, 2 cm Rahmen bleiben sichtbar');
// 3. bis Decke, nur Isolation davor
await p.evaluate(()=>CAD.select('F1'));await W(300);await p.selectOption('#props [data-rv="art"]','d');await W(400);f=await F('F1');c=await schnitt(2.5);d=daemm(c,2.1);
ok(near(f.rvo,.3)&&f.rvd===1&&c.some(x=>x.m==='frame'&&near(x.z0,2.1)&&near(x.z1,UKD))&&!c.some(x=>x.m==='beton'&&x.z0<UKD-.01&&x.z1>2.15&&x.z0>1),'bis Decke: Rahmen bis unter die Decke, kein Sturz');
ok(d.length===1&&near(d[0].z0,2.1-f.lap)&&d[0].z1>2.7,'bis Decke: Dämmung läuft auch vor der Deckenstirn durch');
await p.evaluate(()=>{CAD.M.levels[0].h=2.9;CAD.commit()});f=await F('F1');ok(near(f.rvo,.4)&&near(f.h,1.6),'höheres Geschoss: Verbreiterung wächst mit, Fenster bleibt');await p.evaluate(()=>{CAD.M.levels[0].h=2.8;CAD.commit()});
// 4. Grundriss: gleiche Eingabe; zu gross wird bei der Decke begrenzt; 0 = ohne
await p.evaluate(()=>{__cad.setView('plan');CAD.select('F2')});await W(400);await p.fill('#props [data-rv="cm"]','55');await p.keyboard.press('Tab');await W(400);f=await F('F2');ok(near(f.rvo,.3)&&near(f.h,1.5),'Grundriss: 55 cm eingetippt, an der Decke bei 30 cm begrenzt');
c=await schnitt(6);ok(c.some(x=>x.m==='frame'&&near(x.z0,2.1)&&near(x.z1,UKD))&&daemm(c,2.1).length===1,'Fenster mit Typ: gleich gezeichnet');
const an=await p.evaluate(()=>{CAD.M.ans='sued';__cad.setView('ansicht');return CAD.elevData().items.filter(i=>i.t==='w'&&i.o.id!=='F3').map(i=>[i.o.id,i.z1])});ok(an.length===2&&an.every(x=>near(x[1],2.1-.06,.03)),'Fassade: Licht bleibt gleich hoch '+JSON.stringify(an));
const fp=await p.evaluate(()=>{const s=document.createElement('div');s.innerHTML=CAD.renderVP({id:'x',v:'fen:380',sc:50}).inner;return s.textContent});ok(/Rahmenverbreiterung oben 30 cm/.test(fp),'Fensterplan nennt die Verbreiterung');
await p.evaluate(()=>{__cad.setView('plan');CAD.select('F2')});await W(300);await p.fill('#props [data-rv="cm"]','0');await p.keyboard.press('Tab');await W(300);f=await F('F2');ok(f.rvo===undefined&&near(f.h,1.2),'0 = ohne, Rohmass wieder wie vorher');
// 5. Storenkasten: von selbst bis Decke wie bisher, von Hand änderbar
const s0=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F3');return[CAD.rahmenverb.auto(o),!!CAD.sturzO(o)]});c=await schnitt(8.5);ok(near(s0[0],.2)&&!s0[1]&&c.some(x=>x.m==='frame'&&near(x.z0,2.2)&&near(x.z1,UKD)),'Storenkasten: Rahmen von selbst bis Decke');
await p.evaluate(()=>CAD.select('F3'));await W(300);await p.selectOption('#props [data-rv="art"]','s');await W(300);ok(await p.evaluate(()=>!!CAD.sturzO(CAD.M.open.find(o=>o.id==='F3'))),'Storenkasten: «bis Sturz» ergibt wieder den Betonsturz');
await p.keyboard.press('Escape');await p.evaluate(()=>{CAD.undo&&CAD.undo()});
const g=await p.evaluate(()=>{__cad.setView('3d');return CAD.pick.length});ok(g>0,'3D baut');
console.log('errs',JSON.stringify(errs));await zu()})();
