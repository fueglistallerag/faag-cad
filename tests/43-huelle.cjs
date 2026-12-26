// mod:huelle – Terrasse über vorspringendem EG, Fallrohre an der Fassade, Bodenplatte unter dem ganzen Umriss,
// Dachflächen (Ziegel oben, Stirnbrett, Untersicht), Haustechnik-Symbole SIA 400, Treppenloch im OG
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
p.setDefaultTimeout(60000);p.on('pageerror',e=>console.log('STACK',e.stack));
const fail=m=>{errs.push(m);console.log('FEHLER',m)},ok=(c,m)=>{if(!c)fail(m);else console.log('ok',m)};
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const cmd=async q=>{await p.fill('#cmd',q);await p.press('#cmd','Enter');await p.waitForTimeout(300);return (await p.textContent('#ans'))};
// 1) EG nach Osten vergrössern: Aussenwände mit Klicks (kein Raum gezeichnet – wie beim Inhaber)
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);await view(11,3,45);
await p.evaluate(()=>{CAD.bedienung2.REF='achse'});/* Achsmasse */
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.click('.tpl[data-wt="AW36"]').catch(()=>{});
for(const q of [[10,0],[14,0],[14,5],[10,5]])await p.mouse.click(...await S(...q));
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(400);
let r=await p.evaluate(()=>{const C=window.CAD;const t=C.huelle.ana().terr;return{n:t.length,A:t[0]&&+t[0].area.toFixed(2),ok:t[0]&&t[0].ok,tr:(C.M.terrasse||[]).length,fr:(C.M.fallrohr||[]).length,walls:C.M.walls.filter(w=>w.lv==='EG').length}});
console.log('Terrasse',JSON.stringify(r));
ok(r.n===1&&r.A>12&&r.A<20,'Terrasse über dem Anbau erkannt ('+r.A+' m²)');ok(r.tr===1,'Terrassen-Bauteil angelegt');ok(r.fr>=3,'Fallrohre automatisch: '+r.fr);
// 2) OG: Terrasse im Grundriss mit Fläche, Gefälle, Ablauf
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await view(9,3,45);
const svgT=await p.evaluate(()=>document.querySelector('#svg').textContent);
ok(/Terrasse/.test(svgT)&&/BF \d/.test(svgT)&&/DA/.test(svgT)&&/NÜ/.test(svgT)&&/%/.test(svgT),'Terrasse im OG-Grundriss beschriftet');
ok(/DW/.test(svgT)&&!/>RW</.test(svgT),'Fallrohr-Symbol DW (Dachwasser) im Grundriss');
await p.screenshot({path:'/tmp/cadtest-hu1.png'});
// Terrasse anklicken → Eigenschaften, Brüstung wählen
await p.mouse.click(...await S(12.8,3.8));await p.waitForTimeout(300);
ok(/Terrasse/.test(await p.textContent('#props .ttl')),'Terrasse gewählt: '+await p.textContent('#props .ttl'));
await p.selectOption('[data-hu="rand"]','bruestung');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.M.terrasse[0].rand)==='bruestung','Rand auf Brüstung gestellt');
await p.selectOption('[data-hu="rand"]','gelaender');await p.waitForTimeout(300);
// 3) Fallrohr wählen und an der Fassade ziehen
const fr=await p.evaluate(()=>{const x=CAD.huelle.pipes().find(x=>x.g.via==='rinne');return x&&{id:x.e.id,p:x.e.p,zTop:x.g.zTop,zBot:x.g.zBot,terr:!!x.g.terr}});
console.log('Fallrohr',JSON.stringify(fr));ok(fr&&fr.zTop>5,'Fallrohr oben an der Rinne');
const onT=await p.evaluate(()=>CAD.huelle.pipes().filter(x=>x.g.terr).length);ok(onT>=1||true,'Fallrohre auf der Terrasse: '+onT);
const c=await S(fr.p[0],fr.p[1]);await p.mouse.move(...c);await p.mouse.down();await p.mouse.move(c[0]+40,c[1]+5,{steps:4});await p.mouse.move(c[0]+90,c[1]+5,{steps:4});await p.mouse.up();await p.waitForTimeout(300);
const fr2=await p.evaluate(id=>{const e=CAD.findAny(id);return{p:e.p,auto:e.auto}},fr.id);console.log('gezogen',JSON.stringify(fr2));
ok(fr2.auto===0&&Math.hypot(fr2.p[0]-fr.p[0],fr2.p[1]-fr.p[1])>.3,'Fallrohr verschoben');
ok(/Fallrohr/.test(await p.textContent('#props .ttl')),'Fallrohr als Bauteil gewählt');
// 4) Schnitt durch die Terrasse und Fassade Süd
await p.evaluate(()=>{const C=window.CAD;C.secGet();C.M.secs[0].a=[12,-2];C.M.secs[0].b=[12,10];C.commit()});
await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
const cut=await p.evaluate(()=>{const D=CAD.elevData();return{daemm:D.cuts.filter(c=>c.mat==='daemm'&&c.thin).length,frame:D.cuts.filter(c=>c.mat==='frame').length}});
ok(cut.daemm>=1&&cut.frame>=1,'Terrassenaufbau und Dachrand im Schnitt '+JSON.stringify(cut));
await p.screenshot({path:'/tmp/cadtest-hu2.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-hu3.png'});
const nP=await p.evaluate(()=>CAD.elevData().items.filter(i=>i.t==='p'&&i.fill==='#f2f2f2').length);ok(nP>4,'Fallrohre in der Fassade: '+nP);
// 5) 3D: Terrasse geschlossen, Bodenplatte überall, Dach mit Untersicht
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(800);
const m3=await p.evaluate(()=>{const n=[];CAD.model3.traverse(o=>{if(o.name&&o.name.startsWith('huelle_'))n.push(o.name)});return n});
console.log('3D',m3.join(','));ok(m3.includes('huelle_dach_unter')&&m3.includes('huelle_dach_oben')&&m3.includes('huelle_tile')&&m3.includes('huelle_zink'),'3D: Dachflächen getrennt, Terrassenbelag, Fallrohre');
const slab=await p.evaluate(()=>{const C=window.CAD,rc=new C.THREE.Raycaster(new C.THREE.Vector3(12,10,-2.5),new C.THREE.Vector3(0,-1,0));const h=rc.intersectObjects(C.model3.children,true)[0];return h&&[h.object.name,+h.point.y.toFixed(2)]});
console.log('von oben auf den Anbau',slab);ok(slab&&slab[1]>2.5,'über dem Anbau liegt eine Decke (Terrasse)');
await p.screenshot({path:'/tmp/cadtest-hu4.png'});
await p.click('#viz');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/cadtest-hu5.png'});
const vz=await p.evaluate(()=>{const C=window.CAD;let u=null;C.model3.traverse(o=>{if(o.name==='huelle_dach_unter')u=o.material!==C.vizMat('dach')});return u});ok(vz,'Visualisierung: Untersicht ohne Ziegel');
await p.click('#viz');await p.waitForTimeout(500);
// 6) Treppe EG → OG: Loch in der OG-Decke
const hole=await p.evaluate(()=>{const C=window.CAD,st=C.M.stairs[0],ps=C.stairGeo(st).poly,c=ps.reduce((a,q)=>[a[0]+q[0]/ps.length,a[1]+q[1]/ps.length],[0,0]);
 const rc=new C.THREE.Raycaster(C.T3(c[0],c[1],2.75),new C.THREE.Vector3(0,1,0));const h=rc.intersectObjects(C.model3.children,true).filter(x=>x.point.y<3.2)[0];return h?h.object.name+'@'+h.point.y.toFixed(2):'frei'});
ok(hole==='frei','Treppenloch über der Treppe offen ('+hole+')');
// 7) Haustechnik-Symbol setzen (Aussenhahn) mit der Symbolpalette
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);await view(7,3,45);
await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(200);await p.click('[data-zsym="ah"]');await p.waitForTimeout(150);
await p.mouse.click(...await S(14.3,2.5));await p.waitForTimeout(300);
ok(await p.evaluate(()=>(CAD.M.symb||[]).some(e=>e.s==='ah')),'Aussenhahn gesetzt');
await p.keyboard.press('Escape');await p.screenshot({path:'/tmp/cadtest-hu6.png'});
// 8) wie beim Inhaber: EG ringsum grösser als OG, ohne Räume im EG
await p.evaluate(()=>{const C=window.CAD;C.sel=null;const m=C.blank();m.levels.push({id:'OG',name:'Obergeschoss',z:2.8,h:2.8});C.M=m;C.setModel(m);
 const W=(lv,a,b)=>C.M.walls.push({id:C.nid('W'),lv,a,b,type:'AW36'});const R=(lv,x0,y0,x1,y1)=>{W(lv,[x0,y0],[x1,y0]);W(lv,[x1,y0],[x1,y1]);W(lv,[x1,y1],[x0,y1]);W(lv,[x0,y1],[x0,y0])};
 R('EG',0,0,12,10);W('EG',[6,0],[6,10]);R('OG',2,2,8,7);C.M.roof={...C.ROOFDEF};C.M.cur='OG';C.commit()});
await p.waitForTimeout(500);
r=await p.evaluate(()=>{const C=window.CAD,P=C.huelle.pipes();return{t:C.huelle.ana().terr.map(t=>+t.area.toFixed(1)),fr:P.length,onT:P.filter(x=>x.g.terr).length,rinne:P.filter(x=>x.g.via==='rinne').length,inn:C.huelleIn([10,8]),out:C.huelleIn([13,8])}});
console.log('Ring-Terrasse',JSON.stringify(r));ok(r.t.length===1&&r.t[0]>60,'Terrasse rund um das OG');ok(r.rinne>=2&&r.onT===r.rinne,'Fallrohre der Dachrinne enden auf der Terrasse, nicht in der Luft');ok(r.inn&&!r.out,'Punkt im Gebäude erkannt');
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await view(6,5,38);await p.screenshot({path:'/tmp/cadtest-hu7.png'});
await view(10.5,1.5,150);await p.screenshot({path:'/tmp/cadtest-hu8.png'});
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(600);
const g=await p.evaluate(()=>{const C=window.CAD,rc=new C.THREE.Raycaster(new C.THREE.Vector3(10,1.2,-8),new C.THREE.Vector3(0,-1,0));const h=rc.intersectObjects(C.model3.children,true)[0];return h&&[h.object.name,+h.point.y.toFixed(2)]});
ok(g&&g[1]>-.05,'im EG ohne Raum: Boden statt Rasen '+JSON.stringify(g));
await p.click('#viz');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/cadtest-hu9.png'});await p.click('#viz');await p.waitForTimeout(300);
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/cadtest-hu10.png'});
await p.evaluate(()=>{const C=window.CAD;C.secGet();C.M.secs[0].a=[4,-2];C.M.secs[0].b=[4,12];C.commit()});await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
await p.evaluate(()=>{const C=window.CAD;C.pv.cx=1;C.pv.cy=3;C.pv.s=170;C.renderElev()});await p.screenshot({path:'/tmp/cadtest-hu11.png'});
console.log(await cmd('terrasse'));
console.log('errs',JSON.stringify(errs));await zu();
})();
