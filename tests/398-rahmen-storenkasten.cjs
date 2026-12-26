// Test 398 (mod:rahmenverb): Der Rahmen, der hinter dem Storenkasten von selbst bis zur Decke geht, zählt überall mit.
// Gezeichnet und bestellt ist dasselbe: Fensterplan, Listen, Devis, Mengen, Koten, 3D wie bei «bis Decke» von Hand; das Modell bleibt unverändert
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>console.log((c?'  ok ':'  FEHLER ')+t);const near=(a,b,e=1e-3)=>Math.abs(a-b)<e;
await p.evaluate(()=>{const C=CAD,M=C.M,lv=M.levels[0];for(const k of ['walls','open','rooms','stairs'])M.store[k].length=0;M.levels.length=1;M.roof=null;C.buildView();M.cur=lv.id;lv.h=2.8;
 C.addWall(lv.id,[0,0],[10,0],'AW36');C.addWall(lv.id,[10,0],[10,8],'AW36');C.addWall(lv.id,[10,8],[0,8],'AW36');C.addWall(lv.id,[0,8],[0,0],'AW36');C.commit();
 const D=C.rahmenverb.platz({wall:M.walls[0].id,sill:.9}),O=(id,t,x)=>M.store.open.push(Object.assign({id,wall:M.walls[0].id,t,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',tpl:'frei',kind:'fenster',w:1.2,h:Math.round((D-.14)*1e4)/1e4},x));O('F1',2.5,{sk:'raff'});O('F2',6);C.buildView();C.commit()});await p.waitForTimeout(500);
const lies=()=>p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='F1'),r={h:o.h,rvo:o.rvo??null,roh:C.rohF(o).h,platz:C.rahmenverb.platz(o)};C.scale=50;
 const s=document.createElement('div');s.innerHTML=C.renderVP({id:'x',v:'fen:380',sc:50}).inner;r.plan=[...s.querySelectorAll('[data-fenpos]')].map(g=>g.textContent).find(t=>/Raffstoren/.test(t));
 r.pos=C.listen.LISTS.fensterpos.rows().map(q=>[q.v.typ,q.v.h]).find(q=>/oben/.test(q[0]))||null;const L=C.listen.LISTS.fenster.rows().find(q=>q.id==='F1').v;r.li=[L.h,L.bem];
 r.men=C.mengen.mengen().filter(q=>/^Fenster|^Rahmenverb|sturz/i.test(q.text)).map(q=>q.text+' '+(+q.menge).toFixed(3));r.wand=C.mengen.mengen().filter(q=>/^Wand AW/.test(q.text)).map(q=>(+q.menge).toFixed(3));
 r.kote=C.d50.fkoten(o,0);C.M.ans='sued';__cad.setView('ansicht');C.scale=50;C.renderPlan();r.fas=[...document.querySelectorAll('#svg [data-w50="ftext"]')].map(g=>g.textContent).join('|');
 C.M.sec={a:[2.5,-2],b:[2.5,3]};__cad.setView('schnitt');C.scale=50;C.renderPlan();r.sch=C.elevData().cuts.filter(c=>c.mat==='frame'&&!c.ss&&!c.poly&&(c.z0+c.z1)/2>o.sill+o.h).map(c=>[c.z0,c.z1].map(v=>+v.toFixed(3)));r.kos=[...document.querySelectorAll('#svg [data-w50fk]')].map(g=>g.textContent).join('|');
 __cad.setView('3d');const v=new C.THREE.Vector3();let n=0;C.model3.traverse(m=>{if(!m.geometry||!m.userData.ids||m.name==='sonnenschutz')return;m.updateWorldMatrix(true,false);const P=m.geometry.attributes.position;m.userData.ids.forEach((id,t)=>{if(id!=='F1')return;for(let i=0;i<3;i++){v.fromBufferAttribute(P,t*3+i).applyMatrix4(m.matrixWorld);n=Math.max(n,v.y)}})});r.d3=+n.toFixed(3);return r});
const a=await lies();
ok(near(a.roh-a.h,.14)&&a.rvo===null&&near(a.roh,a.platz),`Rohmass ${a.h} + 14 cm bis Decke, Modell unverändert`);
ok(/oben 14 cm/.test(a.plan)&&a.plan.includes(a.roh.toFixed(2).replace(/^0/,'')),'Fensterplan: Mass und Verbreiterung '+a.plan);
ok(a.pos&&near(a.pos[1],a.roh),'Fensterliste nach Typ '+a.pos);ok(near(a.li[0],Math.round(a.roh*1000)/10,.06)&&/oben 14 cm/.test(a.li[1]),'Fensterliste einzeln '+a.li);
ok(a.men.some(t=>/Rahmenverbreiterung 14 cm 1\.200/.test(t))&&a.men.some(t=>t.includes('120/'+Math.round(a.roh*100))),'Mengen '+a.men);
ok(a.sch.some(c=>near(c[1],.9+a.roh,.002)),'Schnitt: Rahmen bis Decke '+JSON.stringify(a.sch));ok(near(a.d3,.9+a.roh,.002),'3D: Rahmen bis Decke '+a.d3);
ok(a.fas.includes('/ '+a.roh.toFixed(2)),'Fassade: Rohmass '+a.fas);
await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F1');CAD.rahmenverb.setze(o,0,true);CAD.commit()});const b=await lies();
for(const k of ['plan','pos','li','men','wand','kote','fas','kos','d3'])ok(JSON.stringify(a[k])===JSON.stringify(b[k]),`${k}: von selbst gleich wie von Hand «bis Decke»`+(JSON.stringify(a[k])===JSON.stringify(b[k])?'':' '+JSON.stringify([a[k],b[k]])));
await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F1');CAD.rahmenverb.setze(o,0,false);CAD.commit()});const c=await lies();ok(near(c.roh,a.h)&&!/oben/.test(c.plan)&&!c.men.some(t=>/^Rahmenverb/.test(t)),'«bis Sturz» gewählt: nichts zugeschlagen');
console.log('errs',JSON.stringify(errs));await zu()})();
