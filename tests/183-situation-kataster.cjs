// Situationsplan wie Katasterplan AG (Christian 22.12.2026): Strassen weiss, Parzellennummern gleich und fett, Grenze der
// Bauparzelle nicht dicker, Parzelle am Bildschirm hellgrün (nicht im Druck), Neubau grau mit roter Aussenkante ohne Löcher,
// Attika gestrichelt.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{CAD.geo.set({E:2660995,N:1243564});const g=CAD.GEL.G(),H=CAD.GEL.footHull(),cx=H.reduce((s,q)=>s+q[0],0)/H.length,cy=H.reduce((s,q)=>s+q[1],0)/H.length;
 g.parz=[[cx-15,cy-12],[cx+16,cy-14],[cx+18,cy+14],[cx-14,cy+15]];g.edges=g.parz.map(()=>({t:'n'}));g.nr='5514';
 g.nb=[{poly:[[cx-15,cy-12],[cx-40,cy-12],[cx-40,cy+15],[cx-14,cy+15]],nr:'4793'}];
 g.str=[{poly:[[cx+18,cy+14],[cx+24,cy+14],[cx+22,cy-14],[cx+16,cy-14]],name:'Musterstrasse'}];CAD.commit()});
await p.click('[data-pb="sit"],[data-pb="sit:A"]').catch(()=>{});await ev(()=>{CAD.viewMode='sit';CAD.renderPlan()});await p.waitForTimeout(600);
const r=await ev(()=>{const S=document.querySelector('#svg'),q=x=>[...S.querySelectorAll(x)];const um=S.querySelector('[data-umriss]'),bp=S.querySelector('[data-bauparz]'),nb=S.querySelector('[data-snb]');
 const str=q('polygon').find(x=>x.nextSibling&&/Musterstrasse/.test(x.nextSibling.textContent||''))||q('polygon').find(x=>x.getAttribute('fill')==='#fff'&&x.getAttribute('stroke')==='#111');
 return{um:um&&{fill:um.getAttribute('fill'),stroke:um.getAttribute('stroke'),holes:(um.getAttribute('d').match(/Z/g)||[]).length,ringe:CAD.GEL.umriss().length},
  bp:bp&&+bp.getAttribute('stroke-width'),nb:nb&&+nb.getAttribute('stroke-width'),gruen:!!S.querySelector('[data-parzgruen]'),
  nr:q('[data-pnr]').map(t=>[t.textContent,t.getAttribute('font-size'),t.getAttribute('font-weight')]),str:str&&str.getAttribute('fill'),
  rotFl:q('[fill="#e10600"]').length}});
console.log(JSON.stringify(r));
ok(r.um&&r.um.fill==='#bdbdbd'&&r.um.stroke==='#e10600','Neubau grau mit roter Aussenkante');
ok(r.um&&r.um.holes===r.um.ringe,'Neubau nur Aussenkanten, keine Innenräume/Löcher');
ok(r.rotFl===0,'keine rote Fläche mehr');
ok(r.bp&&r.nb&&Math.abs(r.bp-r.nb)<0.01,'Grenze Bauparzelle gleich dünn wie Nachbargrenzen');
ok(r.gruen,'Bauparzelle am Bildschirm hellgrün');
ok(r.nr.length>=2&&r.nr.every(n=>n[1]===r.nr[0][1]&&n[2]==='700'),'Parzellennummern gleich gross und fett');
ok(r.str==='#fff','Strassen weiss');
// Druck: kein Grün
const vor=await ev(()=>!!document.querySelector('#svg [data-galinie]'));
const dr=await ev(()=>{CAD.PRINTING=true;CAD.renderPlan();const S=document.querySelector('#svg'),r={g:!!S.querySelector('[data-parzgruen]'),ga:!!S.querySelector('[data-galinie]'),hl:[...S.querySelectorAll('path')].some(e=>['#7a6a55','#9a7a4a','#3d7a3d'].includes(e.getAttribute('stroke')))};CAD.PRINTING=false;CAD.renderPlan();return r});
ok(!dr.g,'im Druck ohne Grün');ok(vor&&!dr.ga,'Grenzabstandslinie am Bildschirm, im Druck nicht');ok(!dr.hl,'Höhenlinien im Druck nicht');
// Attika: oberstes Geschoss kleiner → gestrichelt
const at=await ev(()=>{const M=CAD.M,L=M.levels.filter(l=>l.z+l.h>=0.05).sort((a,b)=>a.z-b.z),top=L[L.length-1];
 const H=CAD.GEL.footHull(),xs=H.map(q=>q[0]),ys=H.map(q=>q[1]),x0=Math.min(...xs),y0=Math.min(...ys);const wt=M.walls[0].type;
 M.walls=M.walls.filter(w=>w.lv!==top.id);M.rooms=M.rooms.filter(r=>r.lv!==top.id);
 const P=[[x0+1,y0+1],[x0+5,y0+1],[x0+5,y0+5],[x0+1,y0+5]];for(let i=0;i<4;i++)CAD.addWall(top.id,P[i],P[(i+1)%4],wt);
 CAD.commit();CAD.renderPlan();const a=document.querySelector('#svg [data-attika]');return{n:L.length,a:!!a,da:a&&a.getAttribute('stroke-dasharray')}});
console.log(JSON.stringify(at));
ok(at.n<2||(at.a&&at.da),'Attika gestrichelt');
await p.screenshot({path:'/tmp/scr/sit183.png'});
ok(!errs.length,'keine Fehler '+errs.join('|'));if(fehler.length)console.log('FEHLER gesamt',fehler);console.log('errs',errs);await zu()})();
