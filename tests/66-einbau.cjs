// Einbauteile: Katalog, Garagentor in der Wand (Grundriss, Fassade, 3D), Briefkasten (eingelassen und freistehend),
// Kernbohrung, Glasbausteine, Kellerfenster mit Lichtschacht, Stütze rund Ø 30 Holz/Stahl, Befehle
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 // Südwand im EG (unterste Aussenwand in x-Richtung)
 const W=await p.evaluate(()=>{const C=CAD;C.joints();const ws=C.M.walls.filter(w=>w.lv===C.M.cur&&w.type.startsWith('AW')).map(w=>({w,I:C.infC.get(w.id)})).filter(x=>Math.abs(x.I.u[1])<.01).sort((a,b)=>Math.min(a.w.a[1],a.w.b[1])-Math.min(b.w.a[1],b.w.b[1]));
  const x=ws[0];/* mod:masse2 Öffnungen bleiben zwischen anstossenden Wänden: grosses Fenster entfernen, damit das Tor vor der Innenwand Platz hat */{const o=C.opsOf(x.w).find(o=>o.w>=2.9);if(o){C.M.open.splice(C.M.open.indexOf(o),1);C.commit()}}C.pv.cx=(x.w.a[0]+x.w.b[0])/2;C.pv.cy=x.w.a[1]+2;C.pv.s=55;C.renderPlan();return{id:x.w.id,L:x.I.L,a:x.w.a,b:x.w.b,ops:C.opsOf(x.w).map(o=>[o.t,o.w])}});
 console.log('Wand',JSON.stringify(W));
 const box=await p.locator('#svg').boundingBox();
 const onWall=async t=>{const q=await p.evaluate(([id,t])=>{const C=CAD,I=C.infC.get(id);return C.W2S(C.pt(I,t,0))},[W.id,t]);return[box.x+q[0],box.y+q[1]]};
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 // freie Stelle auf der Wand für eine Breite suchen
 const free=wd=>p.evaluate(([id,wd])=>{const C=CAD,w=C.M.walls.find(x=>x.id===id),I=C.infC.get(id);for(let t=wd/2+.3;t<I.L-wd/2-.3;t+=.1){const f=C.fitOpening(w,t,wd);if(!f.err&&Math.abs(f.t-t)<.01)return t}return null},[W.id,wd]);
 const spot=wd=>p.evaluate(wd=>{const C=CAD;C.joints();const r=C.extents(C.M.cur);for(const w of C.M.walls.filter(w=>w.lv===C.M.cur&&w.type.startsWith('AW'))){const I=C.infC.get(w.id);for(let t=wd/2+.3;t<I.L-wd/2-.3;t+=.1){const f=C.fitOpening(w,t,wd);if(!f.err&&Math.abs(f.t-t)<.01){const q=C.W2S(C.pt(I,t,0));if(q[0]>260&&q[0]<C.svg.clientWidth-60&&q[1]>60&&q[1]<C.svg.clientHeight-60)return{id:w.id,t}}}}return null},wd);
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 // Werkzeug Einbauteile (Taste E) öffnet den Katalog
 await p.keyboard.press('e');await p.waitForTimeout(250);
 ok(await p.evaluate(()=>CAD.tool==='einbau'&&document.querySelector('#eakat.on')!=null),'Werkzeug E öffnet Katalog');
 ok(await p.evaluate(()=>document.querySelectorAll('#eakat .eaki svg').length>=12&&document.querySelectorAll('#eakat h5').length>=5),'Katalog gruppiert mit Vorschaubildern');
 await p.screenshot({path:'/tmp/cadtest-ea0.png'});
 await p.click('[data-eac="gt_sek"]');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>!document.querySelector('#eakat.on')),'Katalog zu nach Wahl');
 let t=await free(2.5);ok(t!=null,'Platz für Garagentor');
 let q=await onWall(t);await p.mouse.move(q[0]-20,q[1]);await p.mouse.move(...q,{steps:3});await p.mouse.click(...q);await p.waitForTimeout(250);
 const gt=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.ea==='garage');return o&&{...o,fh:CAD.tuerMass(o,'h')}});
 ok(gt&&gt.kind==='tuer'&&Math.abs(gt.w-2.5)<1e-6&&Math.abs(gt.fh-2.125)<1e-6&&gt.h>=gt.fh&&gt.typ==='sek','Garagentor 2.50×2.125 (fertig) gesetzt');
 ok(await p.evaluate(([id,oid])=>CAD.opsOf(CAD.M.walls.find(w=>w.id===id)).some(o=>o.id===oid),[W.id,gt.id]),'Wand ausgespart (Öffnung der Wand)');
 const lab=await p.evaluate(id=>[...document.querySelectorAll(`#svg [data-id="${id}"] text`)].map(e=>e.textContent).join('|'),gt.id);
 ok(/GT 2\.50\/2\.125/.test(lab),'Beschriftung «GT 2.50/2.125»: '+lab);
 ok(await p.evaluate(id=>!!document.querySelector(`#svg [data-id="${id}"] polygon[stroke-dasharray],[data-id="${id}"] line[stroke-dasharray]`),gt.id),'Torblatt gestrichelt nach innen');
 // Grösse am Text anklicken (Element ist gewählt): Breite 3.00
 await p.keyboard.press('v');await p.waitForTimeout(100);
 await p.evaluate(id=>CAD.select(id),gt.id);await p.waitForTimeout(150);
 const tsp=await p.locator(`#svg tspan[data-tx="o:${gt.id}:w"]`).boundingBox();ok(tsp,'Breite im Text anklickbar');
 await p.mouse.dblclick(tsp.x+tsp.width/2,tsp.y+tsp.height/2);await p.waitForTimeout(150);
 ok(await p.evaluate(()=>{const i=document.querySelector('#inlEd');return i&&i.style.display==='block'}),'Eingabefeld am Text');
 await p.keyboard.press('Control+a');await p.keyboard.type('2.60');await p.keyboard.press('Enter');await p.waitForTimeout(200);
 ok(await p.evaluate(id=>Math.abs(CAD.M.open.find(o=>o.id===id).w-2.6)<1e-6,gt.id),'Garagentor auf 2.60 geändert');
 await p.screenshot({path:'/tmp/cadtest-ea1.png'});
 // Briefkasten eingelassen per Befehl mit gewählter Wand
 await p.evaluate(id=>CAD.select(id),W.id);
 await p.fill('#cmd','briefkasten 4');await p.press('#cmd','Enter');await p.waitForTimeout(300);
 let bk=await p.evaluate(()=>CAD.M.open.find(o=>o.ea==='briefkasten'));
 if(!bk){// Wandmitte belegt: mit dem Werkzeug an freier Stelle setzen
  const tb=await free(.8);q=await onWall(tb);await p.mouse.move(...q,{steps:2});await p.mouse.click(...q);await p.waitForTimeout(200);bk=await p.evaluate(()=>CAD.M.open.find(o=>o.ea==='briefkasten'))}
 ok(bk&&bk.n===4&&bk.kind==='einbau'&&Math.abs(bk.w-.8)<1e-6,'Briefkastenanlage 4 Fächer eingelassen');
 // Fächer rechts auf 6
 await p.keyboard.press('v');await p.evaluate(id=>CAD.select(id),bk.id);await p.waitForTimeout(150);
 await p.fill('[data-eak="n"]','6');await p.locator('[data-eak="n"]').dispatchEvent('change');await p.waitForTimeout(150);
 const bk2=await p.evaluate(id=>CAD.M.open.find(o=>o.id===id),bk.id);ok(bk2.n===6&&bk2.w>1.1,'Fächer 6: Anlage breiter ('+bk2.w+')');
 // Kernbohrung Ø 15 und Glasbausteinfeld mit dem Katalog
 for(const [id,wd] of [['kb',.15],['gb',.95],['kf_ls',1.0]]){if(await p.evaluate(()=>CAD.tool!=='einbau'))await p.keyboard.press('e');else await p.click('[data-eakat]');await p.waitForTimeout(150);await p.click(`[data-eac="${id}"]`);const sp=await spot(wd+.2);if(!sp){console.log('kein Platz',id);continue}q=await p.evaluate(([id,t])=>{const C=CAD,I=C.infC.get(id);return C.W2S(C.pt(I,t,0))},[sp.id,sp.t]);q=[box.x+q[0],box.y+q[1]];await p.mouse.move(...q,{steps:2});await p.mouse.click(...q);await p.waitForTimeout(150)}
 const eas=await p.evaluate(()=>CAD.M.open.filter(o=>o.ea).map(o=>o.ea));console.log('Einbauteile',eas.join());
 ok(eas.includes('kernbohrung')&&eas.includes('glasbaustein'),'Kernbohrung und Glasbausteine gesetzt');
 await p.keyboard.press('v');await p.evaluate(()=>{CAD.sel=null;CAD.renderPlan()});
 await p.screenshot({path:'/tmp/cadtest-ea2.png'});
 await p.evaluate(()=>{const C=CAD;C.pv.cx=3;C.pv.cy=1.2;C.pv.s=130;C.renderPlan()});await p.screenshot({path:'/tmp/cadtest-ea2z.png'});
 await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.ea==='kellerfenster'),w=C.M.walls.find(x=>x.id===o.wall),q=C.pt(C.infC.get(w.id),o.t,0);C.pv.cx=q[0];C.pv.cy=q[1];C.pv.s=130;C.renderPlan()});await p.screenshot({path:'/tmp/cadtest-ea2k.png'});
 await p.evaluate(()=>{const C=CAD;C.pv.cx=5;C.pv.cy=2;C.pv.s=55;C.scale=100;C.renderPlan()});await p.screenshot({path:'/tmp/cadtest-ea2b.png'});await p.evaluate(()=>{CAD.scale=50;CAD.renderPlan()});
 // Fassade Süd zeigt das Tor (Paneelteilung) und die Briefkastenfächer
 await p.click('[data-pb="a:sued"]');await p.waitForTimeout(400);
 const fa=await p.evaluate(()=>{const D=CAD.elevData();return{gt:D.items.filter(i=>i.eao&&i.eao.ea==='garage').length,bk:D.items.filter(i=>i.eao&&i.eao.ea==='briefkasten').length,kb:D.items.filter(i=>i.eao&&i.eao.ea==='kernbohrung').length,svgLines:document.querySelectorAll('#svg path[pointer-events="none"]').length}});
 console.log('Fassade',JSON.stringify(fa));ok(fa.gt===1&&fa.bk===1,'Fassade zeigt Garagentor und Briefkasten');
 await p.screenshot({path:'/tmp/cadtest-ea3.png'});
 // 3D baut ohne Fehler
 await p.evaluate(()=>__cad.setView('d3'));await p.waitForTimeout(800);console.log(await p.evaluate(()=>{const a=[];CAD.scene.traverse(o=>{if(o.name)a.push(o.name)});return a.join(',')+' vm='+CAD.viewMode}));ok(await p.evaluate(()=>{let n=0;CAD.scene.traverse(o=>{if(/^einbau_/.test(o.name)||(o.userData.ids||[]).some(i=>/^EB/.test(i)))n++});return n>0}),'3D: Lichtschacht und Briefkasten');await p.screenshot({path:'/tmp/cadtest-ea4.png'});
 await p.evaluate(()=>__cad.setView('plan'));await p.waitForTimeout(300);
 // Stütze rund Ø 30 per Befehl, dann setzen
 await p.fill('#cmd','stütze rund 30');await p.press('#cmd','Enter');await p.waitForTimeout(250);
 ok(await p.evaluate(()=>CAD.tool==='bauteil'&&!!document.querySelector('[data-bm="stuetze_r"].on')),'Befehl «stütze rund 30» wählt Stütze rund');
 const c0=await p.evaluate(()=>{const e=CAD.extents(CAD.M.cur);return[(e[0]+e[2])/2,(e[1]+e[3])/2]});
 await p.mouse.click(...await S(c0[0],c0[1]));await p.waitForTimeout(250);await p.keyboard.press('Enter');await p.waitForTimeout(150);
 const st=await p.evaluate(()=>CAD.M.stuetzen[CAD.M.stuetzen.length-1]);
 ok(st&&st.form==='rund'&&Math.abs(st.b-.3)<1e-6,'Stütze rund Ø 30 gesetzt');
 await p.evaluate(id=>CAD.select(id),st.id);await p.waitForTimeout(150);
 await p.selectOption('[data-bk="mat"]','holz');await p.waitForTimeout(150);
 ok(await p.evaluate(id=>CAD.M.stuetzen.find(s=>s.id===id).mat==='holz',st.id),'Material Holz');
 ok(await p.evaluate(id=>document.querySelectorAll(`#svg [data-id="${id}"] path`).length>=1,st.id),'Holz: Kreuz im Grundriss');
 const lbl=await p.evaluate(()=>{CAD.scale=100;CAD.renderPlan();return [...document.querySelectorAll('#svg text[data-tx^="bt:BS"]')].map(e=>e.textContent)});
 ok(lbl.some(s=>s==='ST Ø 30'),'Beschriftung «ST Ø 30»: '+lbl.join('|'));await p.evaluate(()=>{CAD.scale=50;CAD.renderPlan()});
 // Stütze eckig über die Leiste (Register Zeichnen › Bauteile)
 ok(await p.evaluate(()=>[...document.querySelectorAll('[data-rbx]')].some(b=>/Stütze rund/.test(b.textContent))&&[...document.querySelectorAll('[data-rbx]')].some(b=>/Garagentor/.test(b.textContent))),'Leiste: Garagentor, Stütze rund');
 await p.fill('#cmd','stütze 25/25 stahl');await p.press('#cmd','Enter');await p.waitForTimeout(200);
 await p.mouse.click(...await S(c0[0]+1.2,c0[1]));await p.waitForTimeout(200);await p.keyboard.press('Enter');await p.waitForTimeout(150);
 const st2=await p.evaluate(()=>CAD.M.stuetzen[CAD.M.stuetzen.length-1]);ok(st2.form==='eckig'&&st2.mat==='stahl'&&Math.abs(st2.b-.25)<1e-6,'Stütze eckig 25/25 Stahl');
 await p.evaluate(()=>{CAD.sel=null;CAD.renderPlan()});await p.screenshot({path:'/tmp/cadtest-ea5.png'});
 // Befehl garagentor 2.50, Briefkasten freistehend
 await p.fill('#cmd','briefkasten 2 frei');await p.press('#cmd','Enter');await p.waitForTimeout(200);
 await p.mouse.click(...await S(c0[0],W.a[1]-1.5));await p.waitForTimeout(200);
 const eb=await p.evaluate(()=>(CAD.M.ebk||[])[0]);ok(eb&&eb.n===2,'Briefkasten freistehend 2 Fächer');
 await p.fill('#cmd','garagentor kipp 2.50');await p.press('#cmd','Enter');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.tool==='einbau'),'Befehl «garagentor kipp 2.50» wählt das Werkzeug');
 await p.keyboard.press('Escape');await p.keyboard.press('v');
 // Speichern/Laden: Einbauteile bleiben
 const n0=await p.evaluate(()=>CAD.M.open.filter(o=>o.ea).length);await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(600);
 ok(await p.evaluate(n=>CAD.M.open.filter(o=>o.ea).length===n&&(CAD.M.ebk||[]).length===1,n0),'nach Neuladen noch da');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
