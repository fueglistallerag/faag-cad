// mod:fenstermenu – Rechtsklick auf Fenster/Tür (Öffnungsart, Flügel, Lage, Türart), Doppelklick-Schnellfeld, Fassadensymbol SIA 400, Ctrl+Z
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const menu=()=>p.evaluate(()=>{const m=document.querySelector('#kxMenu');return m?m.innerText:''});
 const pick=async t=>{await p.locator('#kxMenu .it',{hasText:t}).first().click();await p.waitForTimeout(150)};
 const F=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.M.open.find(o=>o.id==='F2'))));
 await view(7,3,60);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 const f0=await F();ok(f0&&f0.kind==='fenster','Fenster F2 vorhanden ('+f0.w+')');

 // 1) Rechtsklick › Öffnungsart › Kipp
 await p.mouse.click(...await S(8,-.15),{button:'right'});await p.waitForTimeout(150);
 const m1=await menu();ok(/Öffnungsart: Dreh-Kipp/.test(m1)&&/Flügel: 1/.test(m1)&&/Lage: aussen/.test(m1)&&/Anschlag links\/rechts/.test(m1),'Menü Fenster: Öffnungsart, Flügel, Lage, Anschlag');
 await pick('Öffnungsart');ok(/Zurück/.test(await menu())&&/Kipp/.test(await menu())&&/Schiebe/.test(await menu()),'Untermenü Öffnungsart');
 await p.locator('#kxMenu .it',{hasText:/^Kipp$/}).click();await p.waitForTimeout(150);
 ok((await F()).oa==='k','Datenfeld oa = k (Kipp)');
 // Flügel 2 über Menü
 await p.mouse.click(...await S(8,-.15),{button:'right'});await p.waitForTimeout(150);await pick('Flügel');await p.locator('#kxMenu .it',{hasText:'2 Flügel'}).click();await p.waitForTimeout(150);
 ok((await F()).fl===2,'Flügelzahl 2');
 // Fassade Süd: Kipp-Dreieck mit Spitze oben (Büro-Konvention 17.12.2026)
 await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);
 const el=await p.evaluate(()=>{CAD.setScale(100);CAD.renderPlan();const k=[...document.querySelectorAll('#svg path[data-fm="k"]')],d=document.querySelectorAll('#svg path[data-fm="d"]').length;
  // Spitze (mittlerer Punkt) liegt höher (kleineres y) als die Enden
  const pts=k.map(e=>e.getAttribute('d').match(/-?[\d.]+/g).map(Number));return{k:k.length,d,unten:pts.length>0&&pts.every(q=>q[3]<q[1]&&q[3]<q[5])}});
 ok(el.k>=2&&el.unten,'Fassade 1:100: Kipp-Dreieck je Flügel, Spitze oben ('+el.k+')');
 await p.screenshot({path:'/tmp/fm/fassade-kipp.png'});
 // Rechtsklick in der Fassade auf ein Fenster › Dreh: Spitze zur Scharnierseite
 await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F2');o.oa='d';o.fl=1;o.hinge='l';CAD.commit()});
 const dr=await p.evaluate(()=>{CAD.setScale(50);CAD.renderPlan();const e=[...document.querySelectorAll('#svg path[data-fm="d"]')].map(e=>e.getAttribute('d').match(/-?[\d.]+/g).map(Number));return e.map(q=>q[2]<q[0]?'apexLow':'apexHigh')});
 ok(dr.length>=1,'Fassade 1:50: Dreh-Dreieck ('+dr.join()+')');
 await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F2');o.hinge='r';CAD.commit()});
 const dr2=await p.evaluate(()=>[...document.querySelectorAll('#svg path[data-fm="d"]')].map(e=>{const q=e.getAttribute('d').match(/-?[\d.]+/g).map(Number);return q[2]<q[0]?'apexLow':'apexHigh'}));
 ok(dr2.length===dr.length&&dr2.join()!==dr.join(),'Anschlag wechseln dreht das Fassadendreieck');
 await p.screenshot({path:'/tmp/fm/fassade-dreh.png'});
 await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);await p.evaluate(()=>{CAD.setScale(100)});await view(7,3,60);

 // 2) Doppelklick › Schnellfeld › Breite 1.40 › Enter
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 const q=await S(8,-.15);await p.mouse.click(...q);await p.waitForTimeout(60);await p.mouse.click(...q);await p.waitForTimeout(250);
 ok(await p.evaluate(()=>!!document.querySelector('#fmQuick')),'Doppelklick öffnet das Schnellfeld');
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-fm="w100"]').length>=1),'Grundriss 1:100: Flügel des gewählten Fensters sichtbar');
 await p.screenshot({path:'/tmp/fm/schnellfeld.png'});
 await p.click('#fmQuick button[data-v="dk"]');await p.waitForTimeout(100);
 ok((await F()).oa==='dk','Knopf DK wirkt als Vorschau');
 const inp=p.locator('#fmQuick input[data-f="w"]');await inp.click();await inp.fill('');await p.keyboard.type('1.40');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 const f1=await F();ok(Math.abs(f1.w-1.4)<1e-6&&f1.oa==='dk','Breite 1.40 und DK übernommen');
 ok(await p.evaluate(()=>!document.querySelector('#fmQuick')),'Schnellfeld geschlossen');
 // Esc bricht ab
 await p.mouse.click(...q);await p.waitForTimeout(60);await p.mouse.click(...q);await p.waitForTimeout(250);
 await p.click('#fmQuick button[data-v="fest"]');await p.keyboard.press('Escape');await p.waitForTimeout(150);
 ok((await F()).oa==='dk'&&!(await p.evaluate(()=>!!document.querySelector('#fmQuick'))),'Esc stellt zurück');
 // 3) Ctrl+Z
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 ok(Math.abs((await F()).w-f0.w)<1e-6,'Ctrl+Z: Breite zurück');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 // 4) Tür: Türart
 await view(4,4,60);
 const T=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='T2');return o?o.id:null});
 await p.mouse.click(...await S(3.2,4.6),{button:'right'});await p.waitForTimeout(150);
 const m2=await menu();ok(/Türart/.test(m2)&&/Aufgehrichtung/.test(m2),'Menü Tür: Türart, Aufgehrichtung');
 await pick('Türart');await p.locator('#kxMenu .it',{hasText:'Schiebetür'}).click();await p.waitForTimeout(150);
 ok(await p.evaluate(()=>CAD.M.open.find(o=>o.id==='T2').art==='schiebe'),'Türart Schiebetür');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>!CAD.M.open.find(o=>o.id==='T2').art),'Ctrl+Z: Tür wieder Drehflügel');
 await view(7,3,90);await p.evaluate(()=>{CAD.setScale(50)});await p.mouse.click(...await S(8,-.15));await p.waitForTimeout(150);await p.screenshot({path:'/tmp/fm/plan50.png'});
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
