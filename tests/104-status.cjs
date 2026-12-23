// Ansicht direkt im Plan wechseln (Christian 17.12.2026): Ansichtswürfel oben rechts, Statusleiste unten, keine Doppelungen oben
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);const W=(t=300)=>p.waitForTimeout(t);
// Klick mitten auf eine Würfelfläche (echte Maus)
const klick=async k=>{const b=await p.locator(`#vcube [data-vc="${k}"]`).boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await W(500)};

// 1. Würfel im Grundriss sichtbar, Oberseite aktiv
let r=await ev(()=>({vm:CAD.viewMode,on:(document.querySelector('#vcube')||{}).dataset?.on,host:document.querySelector('#vcube')?.parentNode?.id}));
ok(r.vm==='plan'&&r.on==='top'&&r.host==='view','Würfel im Grundriss, Oberseite aktiv '+JSON.stringify(r));
const bb=await p.locator('#vcube').boundingBox(),vb=await p.locator('#view').boundingBox();
ok(bb&&bb.x+bb.width>vb.x+vb.width-40&&bb.y<vb.y+60,'Würfel oben rechts im Plan');

// 2. Süd → Fassade Süd
await klick('sued');r=await ev(()=>({vm:CAD.viewMode,ans:CAD.M.ans,on:document.querySelector('#vcube').dataset.on}));
ok(r.vm==='ansicht'&&r.ans==='sued'&&r.on==='sued','Würfel Süd → Fassade Süd '+JSON.stringify(r));
await p.screenshot({path:'/tmp/st104-fassade.png'});
await klick('nord');ok(await ev(()=>CAD.viewMode==='ansicht'&&CAD.M.ans==='nord'),'Würfel Nord → Fassade Nord');

// 3. Ecke → 3D, Kamera von Südwest; Würfel bleibt sichtbar und zeigt die Ecke
await klick('csw');await W(800);
r=await ev(()=>{const c=CAD.cam.position,t=CAD.ctl.target;return{vm:CAD.viewMode,dx:c.x-t.x,dz:c.z-t.z,on:document.querySelector('#vcube').dataset.on,host:document.querySelector('#vcube').parentNode.id}});
ok(r.vm==='d3'&&r.dx<0&&r.dz>0&&r.on==='csw'&&await p.isVisible('#vcube'),'Würfel Ecke Südwest → 3D von Südwest '+JSON.stringify(r));
// Ziehen am Würfel dreht das 3D
{const b=await p.locator('#vcube').boundingBox();const a0=await ev(()=>Math.atan2(CAD.cam.position.z-CAD.ctl.target.z,CAD.cam.position.x-CAD.ctl.target.x));
 await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(b.x+b.width/2+i*8,b.y+b.height/2);await p.mouse.up();await W(300);
 const a1=await ev(()=>Math.atan2(CAD.cam.position.z-CAD.ctl.target.z,CAD.cam.position.x-CAD.ctl.target.x));ok(Math.abs(a1-a0)>.3&&await ev(()=>CAD.viewMode==='d3'),'Ziehen am Würfel dreht die 3D-Ansicht')}
await p.screenshot({path:'/tmp/st104-3d.png'});

// 4. Oberseite → Grundriss
// mod:sketch: im 3D ist der Würfel ein 3D-Würfel, Oben = Draufsicht im 3D; Grundriss über den Knopf «Plan» darunter
{const pt=await ev(()=>{for(const el of document.querySelectorAll('#vcube [data-vc="top"]')){const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(r.width>2&&document.elementFromPoint(x,y)===el)return[x,y]}return null});
 if(pt){await p.mouse.click(pt[0],pt[1]);await W(900)}ok(pt&&await ev(()=>CAD.viewMode==='d3'&&CAD.sketch.top),'3D-Würfel Oben → Draufsicht im 3D')}
await p.click('#vcmode [data-m="plan"]');await W(500);ok(await ev(()=>CAD.viewMode==='plan'&&document.querySelector('#vcube').dataset.on==='top'),'Knopf «Plan» → Grundriss');

// 5. Schnitt: Doppelklick auf die Schnittlinie öffnet den Schnitt
{// Stelle auf der Schnittlinie, an der wirklich sie obenauf liegt (am Ende sitzt das Dreieck «Blickrichtung drehen»)
 const g=await ev(()=>{const l=document.querySelector('#svg [data-sec] polyline').getBoundingClientRect(),y=l.top+l.height/2;for(let f=.1;f<.9;f+=.02){const x=l.left+l.width*f,e=document.elementFromPoint(x,y);if(e&&e.closest('#svg [data-sec]'))return[x,y]}return null});
 ok(!!g,'Schnittlinie im Plan anklickbar');await p.mouse.dblclick(g[0],g[1]);await W(500);
 ok(await ev(()=>CAD.viewMode==='schnitt'),'Doppelklick auf Schnittlinie → Schnitt');ok(await p.isVisible('#vcube'),'Würfel auch im Schnitt');await klick('top')}

// 6. Statusleiste: Geschoss
ok(await p.isVisible('#stbar'),'Statusleiste unten sichtbar');
const sb=await p.locator('#stbar').boundingBox();ok(sb&&Math.abs(sb.y+sb.height-(vb.y+vb.height))<3&&sb.height<=30,'Statusleiste schmal am unteren Rand des Plans '+JSON.stringify(sb));
await p.selectOption('#stlv','OG');await W();ok(await ev(()=>CAD.M.cur==='OG'&&CAD.viewMode==='plan'),'Geschoss OG über Statusleiste');
await p.mouse.click(vb.x+vb.width/2,vb.y+40);await p.keyboard.press('PageDown');await W();ok(await ev(()=>CAD.M.cur==='EG'&&document.querySelector('#stlv').value==='EG'),'Bild ab → EG, Feld nachgeführt');
await p.keyboard.press('PageUp');await W();ok(await ev(()=>CAD.M.cur==='OG'),'Bild auf → OG');
await p.selectOption('#stlv','EG');await W();

// 7. Massstab 1:50 / 1:100
await p.click('#stbar #ssel [data-s="100"]');await W();ok(await ev(()=>CAD.scale===100),'Massstab 1:100 unten');
await p.click('#stbar #ssel [data-s="50"]');await W();ok(await ev(()=>CAD.scale===50),'Massstab 1:50 unten');

// 8. Phase
ok(await ev(()=>!!document.querySelector('#stbar #phsel')&&!!document.querySelector('#stbar #vsel2')),'Phase und Variante in der Statusleiste');
await p.selectOption('#stbar #phsel','neu');await W();ok(await ev(()=>CAD.M.pv==='neu'),'Phase Neuzustand');
await p.selectOption('#stbar #phsel','umbau');await W();ok(await ev(()=>CAD.M.pv==='umbau'),'Phase Umbau');

// 9. Layout nebeneinander / übereinander / einzeln
await p.click('#stbar [data-st="neben"]');await W(600);
r=await ev(()=>({on:CAD.vergleich.on,dir:CAD.vergleich.dir,st:CAD.status.layout,a:document.querySelector('#plan').getBoundingClientRect().toJSON(),b:document.querySelector('#vglpane').getBoundingClientRect().toJSON()}));
ok(r.on&&r.dir==='h'&&r.st==='neben'&&r.b.left>=r.a.right-1,'Layout nebeneinander '+JSON.stringify({on:r.on,dir:r.dir}));
ok(await ev(()=>document.querySelector('#stbar [data-st="neben"]').classList.contains('on')),'Knopf nebeneinander aktiv');
await p.screenshot({path:'/tmp/st104-neben.png'});
await p.click('#stbar [data-st="ueber"]');await W(600);
r=await ev(()=>({dir:CAD.vergleich.dir,a:document.querySelector('#plan').getBoundingClientRect().toJSON(),b:document.querySelector('#vglpane').getBoundingClientRect().toJSON(),s:document.querySelector('#stbar').getBoundingClientRect().toJSON()}));
ok(r.dir==='v'&&r.b.top>=r.a.bottom-1&&Math.abs(r.a.left-r.b.left)<2&&r.b.height>100&&r.b.bottom<=r.s.top+1,'Layout übereinander '+JSON.stringify({a:[r.a.top,r.a.bottom],b:[r.b.top,r.b.bottom]}));
await p.screenshot({path:'/tmp/st104-ueber.png'});
await p.click('#stbar [data-st="einz"]');await W(400);ok(await ev(()=>!CAD.vergleich.on&&CAD.status.layout==='einz'),'Layout einzeln');
await p.click('#stbar [data-st="varv"]');await W(800);ok(await ev(()=>CAD.status.layout==='varv'),'Layout Varianten vergleichen');
await p.click('#stbar [data-st="einz"]');await W(400);ok(await ev(()=>CAD.status.layout==='einz'),'zurück zu einzeln');

// 10. Haarlinien, Werkplan, Tabelle
await p.click('#stbar [data-st="haar"]');await W();ok(await ev(()=>document.querySelector('#stbar [data-st="haar"]').classList.contains('on')),'Haarlinien ein (Knopf aktiv)');
await p.click('#stbar [data-st="haar"]');await W();ok(await ev(()=>!document.querySelector('#stbar [data-st="haar"]').classList.contains('on')),'Haarlinien aus');
await p.click('#stbar [data-st="tab"]');await W(400);ok(await p.isVisible('#mgTab'),'Aufbauten als Tabelle über die Statusleiste');
const cb=await p.locator('#vcube').boundingBox(),tb=await p.locator('#mgTab').boundingBox();ok(tb.y>cb.y+cb.height,'Tabelle liegt unter dem Würfel');
await p.click('#stbar [data-st="tab"]');await W(300);

// 11. Mengen/Kosten-Klappfeld bleibt über der Statusleiste
await p.click('#hgmb');await W(500);
{const m=await p.locator('#hgmk').boundingBox(),s=await p.locator('#stbar').boundingBox();ok(m&&m.y+m.height<=s.y+1,'Mengen/Kosten-Feld über der Statusleiste, nicht verdeckt')}
await p.screenshot({path:'/tmp/st104-mk.png'});await p.click('#hgmb');await W(200);

// 12. Visualisierung → 3D hell
await p.click('#stbar [data-st="viz"]');await W(900);ok(await ev(()=>CAD.viewMode==='d3'&&!!CAD.viz),'Visualisierung über die Statusleiste');
await p.click('#stbar [data-st="viz"]');await W(300);await p.click('#vcmode [data-m="plan"]');await W(400);// mod:sketch: Plan-Knopf unter dem 3D-Würfel

// 13. Oben rechts keine Dropdowns mehr, Register Ansicht ohne die Doppelungen
r=await ev(()=>{const t=document.querySelector('#rb .rbt');return{sel:[...t.querySelectorAll('select')].filter(e=>e.offsetParent).length,ssel:!!t.querySelector('#ssel')}});
ok(r.sel===0&&!r.ssel,'oben rechts keine Dropdowns/Massstab '+JSON.stringify(r));
ok(await ev(()=>![...document.querySelectorAll('#rb [data-rbtab]')].some(b=>b.textContent==='Ansicht')),'kein Register Ansicht mehr (mod:aufr)');
r=await ev(()=>[...document.querySelectorAll('#rb .rbb')].map(b=>b.textContent.replace(/\u00ad/g,'').trim()));
const weg=['Grundriss','Fassade','3D','OG','EG','Nebeneinander','Varianten vergleichen','Haarlinien','Aufbauten als Tabelle','Werkplan 1:50','Visualisierung'];
ok(!r.some(t=>weg.includes(t)),'Leiste ohne Grundriss/Fassade/3D/Geschoss/Nebeneinander/Haarlinien/Werkplan/Tabelle: '+r.join(', '));
ok(r.includes('Detail')&&r.includes('Schnittlinie'),'Detail und Schnittlinie bleiben (Beschriften › Erzeugen)');
await p.screenshot({path:'/tmp/st104-register.png',clip:{x:0,y:30,width:1440,height:130}});

// 14. Suchfeld findet die Funktionen der Statusleiste
await p.click('#cmd');await p.keyboard.type('haarlin');await W(300);
ok(await ev(()=>[...document.querySelectorAll('#sfDrop .sfi')].some(e=>/Haarlinien/.test(e.textContent))),'Suchfeld findet «Haarlinien»');
await p.keyboard.press('Escape');

// 15. Würfel gedreht mit geografischem Norden
await ev(()=>{CAD.planDrehen(30)});await W(300);/* mod:aufr «Plan drehen» statt geografischem Norden */
ok(await ev(()=>/rotate\(-30\)/.test(document.querySelector('#vcube svg g').getAttribute('transform'))),'Würfel dreht mit dem Grundriss (Plan drehen)');
await ev(()=>{CAD.planDrehen(0)});await W(300);
await p.screenshot({path:'/tmp/st104-plan.png'});

console.log(fehler.length?'FEHLER '+fehler.length:'alles ok');
console.log('errs',errs);await zu()})();
