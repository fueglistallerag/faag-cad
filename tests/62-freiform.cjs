// mod:freiform – Freiform als Rechteck mit getippter Grösse, Schacht über alle Geschosse, Bezeichnung, Decken ausgespart
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 await view(5,4,60);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 // 1) Werkzeug J, Rechteck, Aussparung/Schacht
 await p.keyboard.press('j');ok(await p.evaluate(()=>CAD.tool==='ff'),'Taste J = Freiform');
 await p.click('button[data-ffo="form:rect"]');await p.click('button[data-ffo="art:schacht"]');
 ok(await p.evaluate(()=>CAD.ffx.OPT.form==='rect'&&CAD.ffx.OPT.art==='schacht'&&CAD.ffx.OPT.name==='Schacht'),'Rechteck, Schacht, Bezeichnung Schacht vorgeschlagen');
 // 2) Ecke klicken, Grösse tippen
 await p.mouse.click(...await S(7,5.2));await p.waitForTimeout(100);
 ok(await p.evaluate(()=>document.activeElement&&document.activeElement.id==='ffIn'),'Eingabefeld am Cursor');
 await p.mouse.move(...await S(9,7),{steps:2});
 await p.keyboard.type('1.20 x 0.80');await p.waitForTimeout(100);
 ok(await p.evaluate(()=>[...document.querySelectorAll('#svg text')].some(t=>t.textContent==='120×80')),'Vorschau zeigt 120×80');
 await p.keyboard.press('Enter');await p.waitForTimeout(200);
 let f=await p.evaluate(()=>CAD.M.forms.at(-1));
 const bb=P=>{const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
 let b=bb(f.poly);console.log(f.id,b);
 ok(f.art==='schacht'&&f.name==='Schacht'&&Math.abs(b[2]-b[0]-1.2)<1e-6&&Math.abs(b[3]-b[1]-.8)<1e-6&&Math.abs(b[0]-7)<.06,'Schacht 1.20 × 0.80 gesetzt');
 ok(f.lv==='EG'&&f.lv1==='EG','Standard: aktuelles Geschoss');
 // 3) Rechtsklick › Über alle Geschosse ziehen
 await p.mouse.click(...await S(7.3,5.4),{button:'right'});await p.waitForTimeout(150);
 await p.locator('#kxMenu .it',{hasText:'Über alle Geschosse ziehen'}).first().click();await p.waitForTimeout(200);
 f=await p.evaluate(id=>CAD.findAny(id),f.id);ok(f.lv==='EG'&&f.lv1==='OG'&&Math.abs(f.h-5.6)<1e-6,'über EG und OG (Höhe 5.60)');
 // Decke ausgespart: Haken liefert das Loch im EG (Decke über EG)
 const holes=await p.evaluate(()=>CAD.HOOKS.holes.flatMap(h=>h('EG')||[]));
 ok(holes.some(h=>Math.abs(h[0]-b[0])<1e-6&&Math.abs(h[2]-b[2])<1e-6),'Decke über EG ausgespart');
 ok(!(await p.evaluate(()=>CAD.HOOKS.holes.flatMap(h=>h('OG')||[]))).some(h=>Math.abs(h[0]-b[0])<1e-6),'Dach-Decke bleibt (nicht oben offen)');
 // Grundriss EG: Kreuz + Bezeichnung
 const plan=()=>p.evaluate(id=>{const g=[...document.querySelectorAll(`#svg g[data-id="${id}"]`)].find(x=>x.dataset.ff);return g?{kreuz:!!g.querySelector('[data-ffkreuz]'),txt:(g.querySelector('[data-ffn]')||{}).textContent}:null},f.id);
 let pe=await plan();ok(pe&&pe.kreuz&&pe.txt==='Schacht','EG: Diagonalkreuz und Bezeichnung');
 await p.screenshot({path:'/tmp/cadtest-freiform-eg.png'});
 await p.click('[data-pb="l:OG"]');await p.waitForTimeout(200);ok(await p.evaluate(()=>CAD.M.cur==='OG'),'OG offen');
 let po=await plan();ok(po&&po.kreuz&&po.txt==='Schacht','OG: Diagonalkreuz und Bezeichnung');
 await p.screenshot({path:'/tmp/cadtest-freiform-og.png'});
 // 4) Bezeichnung anklicken (gewählt) und ändern
 await p.mouse.click(...await S(7.6,5.6));await p.waitForTimeout(150);ok(await p.evaluate(id=>CAD.sel===id,f.id),'Klick wählt den Schacht');
 const tb=await p.locator(`#svg [data-ffn="${f.id}"]`).first().boundingBox();
 await p.mouse.click(tb.x+tb.width/2,tb.y+tb.height/2);await p.waitForTimeout(150);
 ok(await p.evaluate(()=>document.activeElement&&document.activeElement.id==='ffIn'),'Klick auf die Bezeichnung öffnet das Feld');
 await p.keyboard.press('Control+a');await p.keyboard.type('Steigzone');await p.keyboard.press('Enter');await p.waitForTimeout(150);
 ok(await p.evaluate(id=>CAD.findAny(id).name==='Steigzone',f.id),'Bezeichnung geändert');
 // 5) Grösse rechts ändern
 await p.fill('[data-ffx="groesse"]','100x60');await p.press('[data-ffx="groesse"]','Enter');await p.press('[data-ffx="groesse"]','Tab');await p.waitForTimeout(150);
 f=await p.evaluate(id=>CAD.findAny(id),f.id);b=bb(f.poly);ok(Math.abs(b[2]-b[0]-1)<1e-6&&Math.abs(b[3]-b[1]-.6)<1e-6,'Grösse 100×60');
 // 6) ziehen
 const a0=await S(7.5,5.5);await p.mouse.move(...a0);await p.mouse.down();await p.mouse.move(a0[0]+30,a0[1],{steps:4});await p.mouse.move(a0[0]+60,a0[1],{steps:4});await p.mouse.up();await p.waitForTimeout(150);
 f=await p.evaluate(id=>CAD.findAny(id),f.id);ok(bb(f.poly)[0]>b[0]+.5,'Schacht verschoben');b=bb(f.poly);
 // 7) Schnitt durch den Schacht: Decke unterbrochen, Bezeichnung
 await p.evaluate(([y])=>{const s=CAD.secGet();s.a=[-2,y];s.b=[12,y];CAD.commit()},[(b[1]+b[3])/2]);
 await p.click('[data-pb="s:'+(await p.evaluate(()=>CAD.secGet().id))+'"]');await p.waitForTimeout(300);
 const sec=await p.evaluate(id=>{const D=CAD.elevData();window.__thin=D.cuts.filter(c=>c.thin&&c.z0>2.5&&c.z1<3).map(c=>[c.u0,c.u1]);const t=document.querySelector(`#svg [data-ffs="${id}"]`);return{txt:t&&t.textContent,cuts:D.cuts.filter(c=>c.mat==='beton'&&!c.thin&&c.z0>2&&c.z1<3.2&&c.z1-c.z0>.1).map(c=>[+c.u0.toFixed(2),+c.u1.toFixed(2),+c.z0.toFixed(2),+c.z1.toFixed(2)])}},f.id);
 const u=[b[0]+2,b[2]+2];// Schnitt beginnt bei x=-2
 ok(sec.txt==='Steigzone','Schnitt: Bezeichnung');
 ok(!(await p.evaluate(()=>window.__thin)).some(c=>c[0]<u[0]+.05&&c[1]>u[1]-.05),'Schnitt: Bodenaufbau OG über dem Schacht unterbrochen');
 ok(sec.cuts.length&&!sec.cuts.some(c=>c[0]<u[0]+.05&&c[1]>u[1]-.05),'Schnitt: Decke über EG unterbrochen');
 await p.screenshot({path:'/tmp/cadtest-freiform-schnitt.png'});{await p.evaluate(([u])=>{__cad.pv.cx=u;__cad.pv.cy=2.6;__cad.pv.s*=4;__cad.renderPlan()},[(u[0]+u[1])/2]);await p.waitForTimeout(200);const q=await p.evaluate(([u])=>__cad.W2S([u,2.6]),[(u[0]+u[1])/2]);await p.screenshot({path:'/tmp/cadtest-freiform-schnitt-z.png',clip:{x:box.x+q[0]-250,y:box.y+q[1]-150,width:500,height:300}})}await p.evaluate(()=>{__cad.pv.s/=4;__cad.renderPlan()});
 await p.click('[data-pb="3:"]');await p.waitForTimeout(800);await p.screenshot({path:'/tmp/cadtest-freiform-3d.png'});
 await p.click('[data-pb="l:EG"]');await p.waitForTimeout(200);
 // 8) Kreis mit Radius, Vieleck mit Shift und getippter Länge
 await p.keyboard.press('Escape');await p.keyboard.press('j');await p.click('button[data-ffo="art:koerper"]');await p.click('button[data-ffo="form:rund"]');
 await p.mouse.click(...await S(2,2));await p.keyboard.type('0.4');await p.keyboard.press('Enter');await p.waitForTimeout(150);
 let k=await p.evaluate(()=>CAD.M.forms.at(-1));ok(k.form==='rund'&&Math.abs(k.d-.8)<1e-6&&k.art==='koerper','Kreis r 0.40 = Ø 80');
 await p.keyboard.press('Escape');await p.keyboard.press('j');await p.click('button[data-ffo="form:poly"]');
 await p.mouse.click(...await S(1,6));await p.keyboard.down('Shift');await p.mouse.move(...await S(2.5,6.3),{steps:2});await p.keyboard.up('Shift');
 await p.keyboard.type('1.5');await p.keyboard.press('Enter');
 await p.mouse.click(...await S(2.5,7));await p.mouse.click(...await S(1,7));await p.keyboard.press('Enter');await p.waitForTimeout(150);
 k=await p.evaluate(()=>CAD.M.forms.at(-1));console.log(JSON.stringify(k.poly));
 ok(k.poly.length===4&&k.poly.some(q=>Math.abs(q[0]-2.5)<1e-6&&Math.abs(q[1]-6)<1e-6),'Vieleck: Länge 1.50 getippt, waagrecht');
 ok(errs.length===0,'keine Fehler');
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',JSON.stringify(errs));await zu()})();
