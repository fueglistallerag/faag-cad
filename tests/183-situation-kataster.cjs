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
 const nbu=S.querySelector('[data-neubau]');return{um:um&&nbu&&{fill:nbu.getAttribute('fill')+'/'+nbu.getAttribute('fill-opacity'),stroke:nbu.getAttribute('stroke'),holes:(um.getAttribute('d').match(/Z/g)||[]).length,ringe:CAD.GEL.umriss().length},
  bp:bp&&+bp.getAttribute('stroke-width'),nb:nb&&+nb.getAttribute('stroke-width'),gruen:!!S.querySelector('[data-parzgruen]'),
  nr:q('[data-pnr]').map(t=>[t.textContent,t.getAttribute('font-size'),t.getAttribute('font-weight')]),str:str&&str.getAttribute('fill'),
  rotFl:q('[fill="#e10600"]').filter(x=>!x.getAttribute('fill-opacity')).length}});
console.log(JSON.stringify(r));
ok(r.um&&r.um.fill==='#e10600/.38'&&r.um.stroke==='#e10600','Neubau rot leicht transparent mit roter Aussenkante (24.12.2026)');
ok(r.um&&r.um.holes===r.um.ringe,'Neubau nur Aussenkanten, keine Innenräume/Löcher');
ok(r.rotFl===0,'keine deckend rote Fläche');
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
const bk=await ev(()=>{const M=CAD.M,lv=M.levels.filter(l=>l.z>=1).sort((a,b)=>a.z-b.z)[0];const H=CAD.GEL.footHull(),xs=H.map(q=>q[0]),ys=H.map(q=>q[1]),x1=Math.max(...xs),y0=Math.min(...ys);
 M.rooms.push({id:'Rbk',lv:lv.id,name:'Loggia',poly:[[x1-0.2,y0+1],[x1+2.6,y0+1],[x1+2.6,y0+4],[x1-0.2,y0+4]]});CAD.commit();CAD.viewMode='sit';CAD.renderPlan();
 const S=document.querySelector('#svg'),v=CAD.GEL.grenz().find(r=>r.vor);return{b:!!S.querySelector('[data-balkon]'),vor:v&&v.vor,txt:[...S.querySelectorAll('text')].map(t=>t.textContent).find(t=>/§ 21/.test(t))||''}});
console.log(JSON.stringify(bk));
ok(bk.b,'vorstehender Balkon (Loggia herausgezogen) eigene hellere Fläche');ok(bk.vor&&bk.vor.n==='Balkon'&&bk.vor.tief>1.5,'Grenzabstand misst am Balkon, über 1.50 m: zählt (§ 21 BauV)');
const zw=await ev(()=>{const M=CAD.M;M.rooms=M.rooms.filter(r=>r.id!=='Rbk');const lv=M.levels.filter(l=>l.z>=1).sort((a,b)=>a.z-b.z)[0];const H=CAD.GEL.footHull(),xs=H.map(q=>q[0]),ys=H.map(q=>q[1]),x1=Math.max(...xs),y0=Math.min(...ys),Ly=Math.max(...ys)-y0,b=.3*Ly;
 M.rooms.push({id:'Rb1',lv:lv.id,name:'Balkon',poly:[[x1-0.1,y0+.05*Ly],[x1+1,y0+.05*Ly],[x1+1,y0+.05*Ly+b],[x1-0.1,y0+.05*Ly+b]]},{id:'Rb2',lv:lv.id,name:'Balkon',poly:[[x1-0.1,y0+.6*Ly],[x1+1,y0+.6*Ly],[x1+1,y0+.6*Ly+b],[x1-0.1,y0+.6*Ly+b]]});CAD.commit();
 const vs=CAD.GEL.gaHull().vs;return vs.map(v=>({ok:v.ok,g:v.grund||''}))});
console.log(JSON.stringify(zw));
ok(zw.length===2&&zw.every(v=>!v.ok&&/zusammen/.test(v.g)),'zwei Balkone je 30 % derselben Fassade: zusammen mehr als 1/3, zählen mit');
const st=await ev(()=>{const M=CAD.M;M.rooms=M.rooms.filter(r=>r.id!=='Rb2');CAD.commit();const g=CAD.GEL.G(),H=CAD.GEL.footHull(),x1=Math.max(...H.map(q=>q[0]));let bi=0,bd=1e9;g.parz.forEach((a,i)=>{const b=g.parz[(i+1)%g.parz.length],mx=(a[0]+b[0])/2;if(Math.abs(mx-x1-15)<bd){bd=Math.abs(mx-x1-15);bi=i}});g.edges[bi]={t:'s'};CAD.commit();
 const v=CAD.GEL.gaHull().vs[0],r=CAD.GEL.grenz().find(x=>x.i===bi);return{ok:v&&v.ok,vor:r&&r.vor}});
console.log(JSON.stringify(st));
ok(st.ok&&st.vor&&/Strassenabstand/.test(st.vor.grund),'Balkon 1.00 m: beim Grenzabstand frei, beim Strassenabstand zählt er (§ 21 Abs. 3)');
await p.screenshot({path:'/tmp/scr/sit183.png'});
ok(!errs.length,'keine Fehler '+errs.join('|'));if(fehler.length)console.log('FEHLER gesamt',fehler);console.log('errs',errs);await zu()})();
