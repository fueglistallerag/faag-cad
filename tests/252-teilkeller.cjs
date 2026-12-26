// mod:unterbau – Teilunterkellerung und Unterbau der Bodenplatte (Christian 25.12.2026: «dort, wo wir nicht Keller haben, braucht es einen
// Frostriegel wieder … Isolation unter der Bodenplatte … Kiesschicht … Magerbeton von 5 cm … unterste Kante ist nachher auch Aushubsohle»).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};
// Keller nur unter der linken Hälfte des Beispielhauses (10 × 8 m)
await ev(()=>{const M=CAD.M;M.levels.unshift({id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});const P=[[0,0],[5,0],[5,8],[0,8]];
 for(let i=0;i<4;i++)M.walls.push({id:'WU'+i,lv:'UG',a:P[i],b:P[(i+1)%4],type:'AW38',ph:'n'});M.rooms.push({id:'RU1',lv:'UG',name:'Keller',poly:[[.125,.125],[4.875,.125],[4.875,7.875],[.125,7.875]]});CAD.commit()});await W(800);
await p.click('#pbtree >> text=Schnitt A');await W(2000);
const D=await ev(()=>{const D=CAD.elevData();return{cuts:D.cuts.map(c=>({mat:c.mat,art:c.art||'',s50:c.s50||'',grund:!!c.grund,poly:c.poly||null,u0:c.u0,u1:c.u1,z0:c.z0,z1:c.z1})),sohle:(D.unterbau&&D.unterbau.zSohle)||[]}});
const near=(a,b,e=.006)=>Math.abs(a-b)<e;
const pl=D.cuts.find(c=>c.poly&&c.grund&&c.mat==='beton');ok(!!pl,'Teil ohne Keller: Bodenplatte gezeichnet');
if(pl){const zs=pl.poly.map(q=>q[1]),us=pl.poly.map(q=>q[0]);ok(near(Math.max(...zs),-.12),'OK Bodenplatte −0.12 (unter dem Bodenaufbau 12 cm) '+Math.max(...zs));ok(pl.poly.some(q=>near(q[1],-.37)),'UK Bodenplatte −0.37');
 ok(near(Math.min(...zs),-.8),'Frostriegel bis 80 cm unter Terrain '+Math.min(...zs));
 const ri=pl.poly.filter(q=>near(q[1],-.8)).map(q=>q[0]);ok(ri.length===2&&Math.min(...ri)>9,'Frostriegel nur aussen, nicht an der Kellerwand '+JSON.stringify(ri))}
ok(!D.cuts.some(c=>!c.poly&&c.mat==='beton'&&c.u0>7&&c.u1>8&&near(c.z1,-.12)&&near(c.z0,-.4)),'keine Geschossdecke mehr unter dem EG ohne Keller');
const x=D.cuts.find(c=>c.grund&&c.mat==='daemm'),k=D.cuts.find(c=>c.grund&&c.mat==='kies'),m=D.cuts.find(c=>c.grund&&c.art==='mager'&&near(c.z1,-.54));
ok(x&&near(x.z1,-.37)&&near(x.z0,-.49),'XPS 12 cm unter der Platte');ok(k&&near(k.z0,-.54),'Kies 5 cm');ok(m&&near(m.z0,-.59),'Magerbeton 5 cm, Aushubsohle −0.59');
ok(D.sohle.some(s=>s.li===1&&near(s.z,-.59))&&D.sohle.some(s=>s.li===0&&near(s.z,-3.39)),'Aushubsohle unter beiden Platten '+JSON.stringify(D.sohle.map(s=>s.z)));
ok(D.cuts.some(c=>!c.poly&&c.mat==='daemm'&&c.z1-c.z0>2&&near(c.z1,-.49)),'Dämmung der Kellerwand läuft bis unter das XPS (lückenlos)');
ok(!D.cuts.some(c=>c.poly&&c.s50==='frost'&&!c.grund),'kein Frostriegel unter dem Keller (Fundation tiefer als 80 cm)');
ok(D.cuts.some(c=>!c.grund&&c.mat==='kies'&&near(c.z1,-3.29))&&D.cuts.some(c=>!c.grund&&c.art==='mager'&&near(c.z0,-3.39)),'Kies und Magerbeton auch unter der Kellerplatte');
const tx=await ev(()=>[...document.querySelectorAll('#svg text')].map(t=>t.textContent));
ok(tx.includes('Boden EG ohne Keller:')&&tx.includes('Magerbeton 50')&&tx.includes('Kies 50'),'Beschriftung «Boden EG ohne Keller» mit allen Schichten');
ok(tx.some(s=>/^Aushubsohle −0\.59/.test(s)),'Kote Aushubsohle');
ok(!tx.some(s=>/Weissputz/.test(s))||tx.filter(s=>/^Boden EG/.test(s)).length===2,'Weissputz nur über dem Keller');
// Materialliste
const ml=await ev(()=>{const L=CAD.listen.LISTS.md;return L.rows().map(r=>r.v.bt+'|'+r.v.schicht+'|'+r.v.A)});ok(ml.some(s=>/^Bodenplatte ohne Keller\|Beton\|/.test(s))&&ml.some(s=>/^Bodenplatte ohne Keller\|Magerbeton/.test(s)),'Materialliste: Bodenplatte ohne Keller '+JSON.stringify(ml.filter(s=>/Bodenplatte/.test(s))));
// Kies im Text eintippen: 3 cm
await ev(()=>{CAD.pv.cy-=3;CAD.renderPlan()});await W(300);const b=await p.locator('[data-aufed="B:0"] text').nth(1).boundingBox();await p.mouse.click(b.x+5,b.y+b.height/2);await W(300);
const v=await p.inputValue('#aufEd textarea');await p.fill('#aufEd textarea',v.replace(/Kies 50/,'Kies 30'));await p.click('#aufEd [data-auf="ja"]');await W(800);
ok(await ev(()=>CAD.M.bp&&CAD.M.bp.kies)===.03,'Kies im Text auf 30 mm geändert = gilt unter allen Platten');
ok(await ev(()=>!CAD.M.typen||!Object.values(CAD.M.typen).some(t=>(t.ly||[]).some(l=>/kies|mager/i.test(l[2]||'')))),'Kies/Magerbeton werden nicht Teil des Plattentyps');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
