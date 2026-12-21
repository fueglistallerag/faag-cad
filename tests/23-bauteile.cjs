// Bauteile: Stütze, Unterzug, Aussparung, Deckentyp/Bodenplatte, Durchbruch, Nische, Schiebetür, Storenkasten, Dachfenster
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 await p.evaluate(()=>{__cad.pv.cx=5;__cad.pv.cy=4;__cad.pv.s=60;__cad.renderPlan()});
 const box=await p.locator('#svg').boundingBox();
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 // Werkzeug Bauteil mit Taste B, Stütze setzen
 await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 await p.keyboard.press('b');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.tool==='bauteil'),'Werkzeug Bauteil (B)');
 await p.click('[data-bm="stuetze"]');await p.mouse.click(...await S(3,2.3));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.M.stuetzen.length===1&&CAD.sel.startsWith('BS')),'Stütze gesetzt');
 await p.selectOption('[data-bk="form"]','rund');await p.waitForTimeout(150);
 await p.fill('[data-bk="b"]','30');await p.press('[data-bk="b"]','Enter');await p.locator('[data-bk="b"]').dispatchEvent('change');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>CAD.M.stuetzen[0].form==='rund'&&Math.abs(CAD.M.stuetzen[0].b-.3)<1e-6),'Stütze rund Ø 30');
 // Unterzug
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');
 await p.mouse.click(...await S(1,2.3));await p.mouse.click(...await S(6,2.3));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.M.unterzuege.length===1),'Unterzug gesetzt');
 ok(await p.evaluate(()=>!!document.querySelector('#svg [data-id="BU1"] polygon[stroke-dasharray]')),'Unterzug gestrichelt im Grundriss');
 // Aussparung
 await p.keyboard.press('b');await p.click('[data-bm="aussp"]');
 await p.mouse.click(...await S(7,1));await p.mouse.click(...await S(7.6,1.5));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.M.aussp.length===1&&CAD.M.aussp[0].lv==='EG'),'Aussparung gesetzt');
 await p.screenshot({path:'/tmp/cadtest-bt1.png'});
 // Stütze ziehen
 await p.keyboard.press('v');const a0=await p.evaluate(()=>CAD.M.stuetzen[0].p.slice());
 const s0=await S(3,2.3);await p.mouse.move(...s0);await p.mouse.down();await p.mouse.move(s0[0]+30,s0[1],{steps:4});await p.mouse.up();await p.waitForTimeout(200);
 ok(await p.evaluate(a=>CAD.M.stuetzen[0].p[0]>a[0]+.3,a0),'Stütze verschoben');
 // Deckentyp und Bodenplatte (nichts gewählt)
 await p.keyboard.press('Escape');await p.evaluate(()=>CAD.select(null));await p.waitForTimeout(150);
 await p.click('#rb [data-rbtab="6"]');await p.waitForSelector('#grP');await p.fill('#grP [data-gr="db:EG"]','25');await p.press('#grP [data-gr="db:EG"]','Enter');await p.waitForTimeout(150);// mod:grundlagen Register Grundlagen
 ok(await p.evaluate(()=>CAD.M.levels[0].db===.25),'Decke über EG Beton 25');
 await p.fill('#grP [data-gr="xps"]','16');await p.press('#grP [data-gr="xps"]','Enter');await p.waitForTimeout(150);await p.click('#grP [data-grb="x"]');
 ok(await p.evaluate(()=>CAD.M.bp.xps===.16),'Bodenplatte XPS 16');
 // Schnitt: Decke 25, XPS, Stütze/Unterzug geschnitten
 const D=await p.evaluate(()=>{__cad.setView('schnitt');const D=CAD.elevData();return{xps:D.cuts.filter(c=>c.mat==='daemm'&&c.z1<-0.3).length,slab:D.cuts.filter(c=>c.mat==='beton'&&Math.abs(c.z1-c.z0-.25)<1e-6).length,stuetzen:D.cuts.filter(c=>c.mat==='beton'&&c.z1-c.z0>2).length,sturz:D.cuts.filter(c=>c.mat==='beton'&&Math.abs(c.z1-c.z0-.2)<1e-6).length}});
 console.log('schnitt',JSON.stringify(D));ok(D.xps>0,'XPS unter Bodenplatte im Schnitt');ok(D.slab>0,'Decke 25 cm im Schnitt');
 await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-bt2.png'});
 await p.evaluate(()=>__cad.setView('plan'));await p.waitForTimeout(200);
 // Öffnungen: Durchbruch über Tür-Vorlage in Innenwand y=4.6
 await p.keyboard.press('t');await p.waitForTimeout(150);await p.click('[data-tt="DB90"]');
 await p.mouse.move(...await S(1.4,4.6));await p.waitForTimeout(100);await p.mouse.click(...await S(1.4,4.6));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.M.open.some(o=>o.art==='durchbruch')),'Durchbruch gesetzt');
 await p.keyboard.press('t');await p.click('[data-tt="NI60"]');
 await p.mouse.move(...await S(7.0,4.6));await p.waitForTimeout(100);await p.mouse.click(...await S(7.0,4.6));await p.waitForTimeout(200);
 const ni=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.art==='nische');return o&&{id:o.id,cut:CAD.opsOf(CAD.M.walls.find(w=>w.id===o.wall)).includes(o)}});
 ok(ni&&!ni.cut,'Nische gesetzt, Wand läuft durch');
 await p.keyboard.press('t');await p.click('[data-tt="SV90"]');
 await p.mouse.move(...await S(6.2,1.0));await p.waitForTimeout(100);await p.mouse.click(...await S(6.2,1.0));await p.waitForTimeout(200);
 ok(await p.evaluate(()=>CAD.M.open.some(o=>o.art==='schiebe'&&o.lauf==='vor')),'Schiebetür vor der Wand gesetzt');
 // Art in den Eigenschaften umstellen
 await p.selectOption('[data-bk="lauf"]','wand');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>CAD.M.open.find(o=>o.id===CAD.sel).lauf==='wand'),'Schiebetür in der Wand');
 await p.screenshot({path:'/tmp/cadtest-bt3.png'});
 await p.keyboard.press('v');for(const [i,x,y] of [[1,1.4,4.6],[2,7,4.6],[3,6.2,1.0]]){await p.evaluate(([x,y])=>{CAD.select(null);__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=300;__cad.renderPlan()},[x,y]);await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-bt3z'+i+'.png',clip:{x:500,y:200,width:500,height:400}})}
 await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.art==='schiebe');CAD.select(o.id)});
 // Fenster: Storenkasten und Öffnungsart
 const fid=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.kind==='fenster'&&o.tpl==='F120'&&CAD.M.walls.find(w=>w.id===o.wall).lv==='EG');CAD.select(o.id);return o.id});await p.waitForTimeout(150);
 await p.selectOption('[data-bk="sk"]','raff');await p.waitForTimeout(150);await p.selectOption('[data-bk="oa"]','fest');await p.waitForTimeout(150);
 ok(await p.evaluate(id=>{const o=CAD.M.open.find(o=>o.id===id);return o.sk==='raff'&&o.oa==='fest'},fid),'Fenster mit Raffstorenkasten, fest');
 // Dachfenster: oberstes Geschoss, Werkzeug, auf Dach klicken
 await p.evaluate(()=>{CAD.select(null);CAD.M.cur='OG';__cad.pv.cx=5;__cad.pv.cy=4;__cad.pv.s=60;__cad.refresh()});await p.waitForTimeout(200);
 const n0=await p.evaluate(()=>(CAD.M.roof.df||[]).length);
 await p.keyboard.press('b');await p.click('[data-bm="dachfenster"]');await p.mouse.click(...await S(5,6.5));await p.waitForTimeout(250);
 ok(await p.evaluate(n=>CAD.M.roof.df.length===n+1&&CAD.sel==='DACH',n0),'Dachfenster gesetzt');
 const i=n0;await p.selectOption(`[data-bdf2="${i}:wh"]`,'0.94/1.18');await p.waitForTimeout(150);
 await p.check(`[data-bdf2="${i}:roll"]`);await p.waitForTimeout(150);
 ok(await p.evaluate(i=>{const f=CAD.M.roof.df[i];return f.w===.94&&f.roll===true},i),'Dachfenster Grösse/Rollladen');
 await p.screenshot({path:'/tmp/cadtest-bt4.png'});
 // Schnitt durch EG-Fenster mit Storenkasten: Schnittlinie senkrecht durch das Fenster
 await p.evaluate(()=>{CAD.M.cur='EG';__cad.refresh()});
 const sk=await p.evaluate(()=>{CAD.M.sec={a:[8,-2],b:[8,9]};__cad.setView('schnitt');const D=CAD.elevData();return{luft:D.cuts.filter(c=>c.mat==='luft'&&c.z0>2).length,frame:D.cuts.filter(c=>c.mat==='frame'&&c.z0>=2.29&&c.z1>2.4).length}});
 console.log('storenkasten',JSON.stringify(sk));ok(sk.luft>0&&sk.frame>0,'Storenkasten und Rahmenverbreiterung im Schnitt');
 await p.evaluate(()=>{const D=CAD.elevData(),c=D.cuts.find(c=>c.mat==='luft'&&c.z0>2);__cad.pv.cx=c.u0;__cad.pv.cy=2.3;__cad.pv.s=420;__cad.renderPlan()});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cadtest-bt6.png'});
 const st=await p.evaluate(()=>{CAD.M.sec={a:[-2,2.3],b:[12,2.3]};__cad.renderPlan();const D=CAD.elevData();return D.cuts.filter(c=>c.mat==='beton'&&c.z1-c.z0>1.5&&c.z1-c.z0<2.6).length+'/'+D.cuts.filter(c=>c.mat==='beton'&&Math.abs(c.z1-c.z0-.4)<1e-6).length});
 console.log('stuetze/uz',st);ok(st!=='0/0'&&!st.startsWith('0/')&&!st.endsWith('/0'),'Stütze und Unterzug im Schnitt');
 await p.evaluate(()=>{CAD.fitElev();__cad.renderPlan()});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/cadtest-bt7.png'});
 await p.evaluate(()=>__cad.setView('plan'));
 // 3D
 await p.evaluate(()=>__cad.setView('d3'));await p.waitForTimeout(800);
 ok(await p.evaluate(()=>CAD.model3.children.some(m=>m.name&&m.name.startsWith('bauteile_'))),'Stütze/Unterzug im 3D');
 await p.screenshot({path:'/tmp/cadtest-bt5.png'});
 await p.evaluate(()=>__cad.setView('plan'));
 // Prüfung und Rückgängig
 const chk=await p.textContent('#checks');console.log('checks',chk.slice(0,300));
 await p.keyboard.press('Control+z');await p.waitForTimeout(150);
 // Speichern und Neuladen: Bauteile bleiben
 await p.waitForTimeout(600);await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
 ok(await p.evaluate(()=>CAD.M.stuetzen.length===1&&CAD.M.unterzuege.length===1&&CAD.M.aussp.length===1),'nach Neuladen vorhanden');
}catch(e){errs.push(e.message)}
console.log('errs',errs);await zu()})();
