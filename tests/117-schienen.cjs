// mod:schienen – Vorhangschienen am Fenster: Rechtsklick › Vorhangschiene, Schnellfeld, Wand zu Wand, 2-läufig, Masse antippen, 3D, Mengen, Liste
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
fs.mkdirSync('/tmp/vs',{recursive:true});
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const clickEl=async sel=>{const b=await p.locator(sel).first().boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2)};
 const menu=()=>p.evaluate(()=>{const m=document.querySelector('#kxMenu');return m?m.innerText:''});
 const pick=async t=>{await p.locator('#kxMenu .it',{hasText:t}).first().click();await p.waitForTimeout(150)};
 const F=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.M.open.find(o=>o.id==='F2'))));
 const G=()=>p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F2'),g=CAD.schienen.geo(o);return g?{lo:g.lo,hi:g.hi,offs:g.offs,sg:g.sg,L:g.L,uL:g.uL,uR:g.uR}:null});
 await view(8,2,80);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 const f0=await F();ok(f0&&f0.kind==='fenster'&&!f0.vs,'Fenster F2 (Küche) ohne Vorhangschiene');

 // 1) Rechtsklick › Vorhangschiene › 1-läufig
 await p.mouse.click(...await S(8,-.15),{button:'right'});await p.waitForTimeout(150);
 ok(/Vorhangschiene: keine/.test(await menu()),'Menü zeigt «Vorhangschiene: keine»');
 await pick('Vorhangschiene');ok(/1-läufig/.test(await menu())&&/2-läufig/.test(await menu())&&/Wand zu Wand/.test(await menu()),'Untermenü 1-/2-läufig, Wand zu Wand');
 await p.locator('#kxMenu .it',{hasText:/^1-läufig$/}).click();await p.waitForTimeout(200);
 let f=await F();ok(f.vs&&f.vs.n===1&&Math.abs(f.vs.a-.08)<1e-9&&Math.abs(f.vs.ue-.25)<1e-9,'Bürostandard: 8 cm ab Wand, seitlich 25 cm');
 let g=await G();ok(g.sg===1&&Math.abs(g.offs[0]-(0.335/2+.08))<1e-6,'Raumseite = innen, 8 cm ab Innenfläche');
 ok(Math.abs(g.lo-(8-.6-.25))<1e-6&&Math.abs(g.hi-(8+.6+.25))<1e-6,'Länge = Fenster + 2 × 25 cm ('+(g.hi-g.lo).toFixed(2)+')');
 let pl=await p.evaluate(()=>({n:document.querySelectorAll('#svg line[data-vs="F2"]').length,da:(document.querySelector('#svg line[data-vs="F2"]')||{getAttribute:()=>''}).getAttribute('stroke-dasharray'),t:(document.querySelector('#svg [data-vslab="F2"]')||{}).textContent}));
 ok(pl.n===1&&pl.da&&/^VS L=\d/.test(pl.t),'Grundriss: gestrichelte Linie mit «VS»');

 // 2) Doppelklick › Schnellfeld › 2-läufig, seitlich 30 cm › Enter
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 const q=await S(8,-.15);await p.mouse.click(...q);await p.waitForTimeout(60);await p.mouse.click(...q);await p.waitForTimeout(250);
 ok(await p.evaluate(()=>!!document.querySelector('#fmQuick .vsq')),'Schnellfeld mit Zeile «Vorhang»');
 await p.click('#fmQuick [data-vsb="2"]');await p.waitForTimeout(100);
 ok(await p.evaluate(()=>document.querySelector('#fmQuick [data-vsb="2"]').classList.contains('on')&&!!document.querySelector('#fmQuick input[data-vsf="a2"]')),'Knopf 2-läufig aktiv, Feld Schiene–Schiene');
 const ue=p.locator('#fmQuick input[data-vsf="ue"]');await ue.click();await ue.fill('');await p.keyboard.type('30');
 await p.screenshot({path:'/tmp/vs/schnellfeld.png'});
 await p.keyboard.press('Enter');await p.waitForTimeout(200);
 f=await F();ok(f.vs.n===2&&Math.abs(f.vs.ue-.3)<1e-9&&!(await p.evaluate(()=>!!document.querySelector('#fmQuick'))),'2-läufig und 30 cm übernommen');
 g=await G();ok(g.offs.length===2&&Math.abs(g.offs[1]-g.offs[0]-.08)<1e-6,'zweite Schiene 8 cm weiter');
 // Esc stellt zurück
 await p.mouse.click(...q);await p.waitForTimeout(60);await p.mouse.click(...q);await p.waitForTimeout(250);
 await p.click('#fmQuick [data-vsb="0"]');ok(!(await F()).vs,'Knopf «keine» wirkt als Vorschau');await p.keyboard.press('Escape');await p.waitForTimeout(150);
 ok((await F()).vs&&(await F()).vs.n===2,'Esc im Schnellfeld: Schiene bleibt');

 // 3) 1:50 zeigt beide Schienen, 1:100 eine
 await p.evaluate(()=>{CAD.setScale(50)});await view(8,1.5,110);
 pl=await p.evaluate(()=>({n:document.querySelectorAll('#svg line[data-vs="F2"]').length,t:(document.querySelector('#svg [data-vslab="F2"]')||{}).textContent}));
 ok(pl.n===2&&/^VS 2-läufig L=/.test(pl.t),'1:50: zwei gestrichelte Linien, «VS 2-läufig»');
 await p.mouse.click(...await S(8,-.15));await p.waitForTimeout(200);
 await p.screenshot({path:'/tmp/vs/plan50.png'});
 // 4) Masse antippen: Abstand Wand → 10
 const eds=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-vsed]')].map(e=>e.dataset.vsed));
 ok(eds.includes('a')&&eds.includes('a2')&&eds.includes('ul')&&eds.includes('ur')&&eds.includes('L'),'gewählt: Masse ab Wand, Schiene, seitlich antippbar ('+eds.join()+')');
 await clickEl('#svg [data-vsed="a"]');await p.waitForTimeout(120);
 ok(await p.evaluate(()=>!!document.querySelector('#vsIn')),'Eingabefeld beim Mass');
 await p.keyboard.press('Control+a');await p.keyboard.type('10');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 ok(Math.abs((await F()).vs.a-.10)<1e-9,'Abstand zur Wand 10 cm eingetippt');
 await clickEl('#svg [data-vsed="ul"]');await p.waitForTimeout(120);await p.keyboard.press('Control+a');await p.keyboard.type('22');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 {const f=await F(),g=await G();ok(Math.abs(f.vs.ul-.22)<1e-9&&Math.abs(g.uL-.22)<1e-9&&Math.abs(g.uR-.3)<1e-9,'Überstand links 22 cm, rechts bleibt 30 cm')}
 await clickEl('#svg [data-vsed="ur"]');await p.waitForTimeout(120);await p.keyboard.press('Control+a');await p.keyboard.type('28');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 {const g=await G();ok(Math.abs(g.uL-.22)<1e-9&&Math.abs(g.uR-.28)<1e-9,'Überstand rechts 28 cm einzeln')}
 {const t=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-vslab]')].map(e=>e.textContent).join('|'));const g=await G();ok(t.includes('L='+(Math.round(g.L*100)/100).toFixed(2)),'Länge im Plan beschriftet ('+t+')')}
 await clickEl('#svg [data-vsed="L"]');await p.waitForTimeout(120);await p.keyboard.press('Control+a');await p.keyboard.type('2.00');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 {const g=await G();ok(Math.abs(g.L-2)<1e-6&&Math.abs(g.uL-g.uR)<1e-9,'Länge 2.00 eingetippt, seitlich gleich verteilt ('+g.uL.toFixed(3)+')')}
 await p.screenshot({path:'/tmp/vs/masse.png'});

 // 5) Rechtsklick › Wand zu Wand: von der Innenwand (6.2) bis zur Ostwand (10)
 await p.mouse.click(...await S(8,-.15),{button:'right'});await p.waitForTimeout(150);
 ok(/Vorhangschiene: 2-läufig/.test(await menu()),'Menü zeigt aktuellen Stand');
 await pick('Vorhangschiene');await p.locator('#kxMenu .it',{hasText:/^Wand zu Wand$/}).click();await p.waitForTimeout(200);
 g=await G();ok((await F()).vs.ww===1&&Math.abs(g.lo-(6.2+.0625))<1e-3&&Math.abs(g.hi-(10-.335/2))<1e-3,'Wand zu Wand: '+g.lo.toFixed(3)+' bis '+g.hi.toFixed(3));
 await p.mouse.click(...await S(8,-.15));await p.waitForTimeout(200);
 await p.screenshot({path:'/tmp/vs/wandzuwand.png'});

 // 6) Mengen: Laufmeter je Raum (BKP 271 Gipser)
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs');await p.click('#lstTabs [data-lst="mengen"]');await p.waitForTimeout(400);
 const mg=await p.evaluate(()=>[...document.querySelectorAll('#mgp tr')].map(r=>r.textContent));
 const L=(10-.335/2)-(6.2+.0625),lm=(2*L).toFixed(2);
 ok(mg.some(x=>/^271\.0Vorhangschiene 2-läufig/.test(x)&&x.includes(lm))&&mg.some(x=>/Küche/.test(x)&&x.includes(lm)),'Mengen: 271.0 Vorhangschiene 2-läufig '+lm+' m, Küche');
 // Liste «Vorhänge»
 await p.click('#lstTabs [data-lst="vs"]');await p.waitForTimeout(400);
 const ls=await p.evaluate(()=>document.querySelector('#lsP')?document.querySelector('#lsP').innerText:'');
 ok(/Küche/.test(ls)&&/2-läufig/.test(ls)&&/Wand zu Wand/.test(ls),'Liste Vorhangschienen: Küche, 2-läufig, Wand zu Wand');
 await p.click('#lstTabs .x');await p.waitForTimeout(200);

 // 7) 3D: Profil unter der Decke
 await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);
 const d3=await p.evaluate(()=>{let m=null;CAD.scene.traverse(o=>{if(o.name==='vorhangschienen')m=o});if(!m)return null;m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;return{ymax:b.max.y,ymin:b.min.y,n:m.userData.ids.length}});
 ok(d3&&d3.n>0&&d3.ymax<2.8-.2+1e-3&&d3.ymax>2.5,'3D: Profil unter der Decke ('+(d3&&d3.ymax.toFixed(3))+')');
 await p.locator('#pbtree').getByText('Erdgeschoss',{exact:true}).first().click();await p.waitForTimeout(500);

 // 8) Ctrl+Z bis ohne Schiene, Befehl «vs»
 for(let i=0;i<9;i++){await p.keyboard.press('Control+z');await p.waitForTimeout(120)}
 ok(!(await F()).vs,'Ctrl+Z: Schiene wieder weg');
 await p.evaluate(()=>{CAD.setScale(100)});await view(5,3,70);
 await p.mouse.click(...await S(8,-.15));await p.waitForTimeout(150);
 await p.fill('#cmd','vs 2-läufig');await p.press('#cmd','Enter');await p.waitForTimeout(300);
 ok((await F()).vs&&(await F()).vs.n===2,'Befehl «vs 2-läufig»');
 await view(8,2.2,95);await p.mouse.click(...await S(8,-.15));await p.waitForTimeout(200);
 await p.screenshot({path:'/tmp/schienen-ergebnis.png'});
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
