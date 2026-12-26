// Fugenplan Unterlagsboden, Ausbau (mod/fugen.js, Christian 19.12.2026 «meistens Anhydrit, schräge Wände wäre auch gut»):
// Anbau Süd mit schrägen Wänden (schräge Kante, 45°-Ecke, einspringende Ecke an einer schrägen Kante) → automatisch geteilt,
// alle Felder in den Anhydrit-Grenzen, keine Zwickel (< 0.50 m oder < 45°); Fuge hinzufügen und ziehen im schrägen Raum;
// Randdämmstreifen um Stütze und Schacht; Badewanne per Rechtsklick Aussparung ↔ UB durchlaufend (Wannenträger).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);const warte=(f,a)=>p.waitForFunction(f,a,{timeout:15000});
const ids=await ev(()=>{const C=CAD;
 const S=[[0,0],[0,-5],[3,-6],[3,-9],[7,-9],[10,-6],[10,0]];for(let i=0;i<S.length-1;i++)C.addWall('EG',S[i],S[i+1],'AW36');
 C.addWall('EG',[0,8],[0,12.5],'AW36');C.addWall('EG',[0,12.5],[10,12.5],'AW36');C.addWall('EG',[10,12.5],[10,8],'AW36');
 C.commit();C.joints();const a=C.WT.AW36.layers.reduce((s,l)=>s+l[1],0)/2;
 const ar=P=>{let s=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];s+=p[0]*q[1]-q[0]*p[1]}return s/2};
 let P=S.slice();if(ar(P)<0)P.reverse();
 const off=(P,d)=>P.map((b,i)=>{const A=P[(i+P.length-1)%P.length],Cc=P[(i+1)%P.length],u1=[b[0]-A[0],b[1]-A[1]],u2=[Cc[0]-b[0],Cc[1]-b[1]],l1=Math.hypot(...u1),l2=Math.hypot(...u2),n1=[-u1[1]/l1,u1[0]/l1],n2=[-u2[1]/l2,u2[0]/l2],
  k=1+n1[0]*n2[0]+n1[1]*n2[1],m=[(n1[0]+n2[0])/k*d,(n1[1]+n2[1])/k*d];return[b[0]+m[0],b[1]+m[1]]});
 C.M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen Süd',nutz:'Wohnen',poly:off(P,a)});
 C.M.rooms.push({id:C.nid('R'),lv:'EG',name:'Halle',nutz:'Wohnen',poly:[[a,8+a],[10-a,8+a],[10-a,12.5-a],[a,12.5-a]]});
 const st={id:C.nid('BS'),lv:'EG',p:[5,-3],form:'eckig',b:.25,t:.25,rot:0,mat:'beton'};(C.M.stuetzen||(C.M.stuetzen=[])).push(st);
 if(!C.M.forms)C.M.forms=[];const sc={id:C.nid('FF'),lv:'EG',poly:[[2,10],[2.6,10],[2.6,10.6],[2,10.6]],z0:0,h:1,top:1,mat:'beton',name:'Schacht',art:'schacht'};C.M.forms.push(sc);
 const wa={id:C.nid('ZS'),lv:'EG',s:'wanne',p:[7.5,11.5],rot:0,mir:false};C.M.symb.push(wa);
 C.commit();return{st:st.id,sc:sc.id,wa:wa.id,box:C.SYMB.geoS(wa).box}});
console.log(JSON.stringify(ids));
await p.click('[data-pb="fuv:EG"]');
await warte(()=>CAD.viewMode==='fu'&&!!document.querySelector('#svg [data-fu="EG"]'));
const feld=()=>ev(()=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.name==='Wohnen Süd');return{sl:x.sl,cuts:x.cuts,man:x.man,F:x.FF.F.map(f=>({A:+f.A.toFixed(2),w:+f.w.toFixed(2),h:+f.h.toFixed(2),minW:+f.minW.toFixed(2),ang:Math.round(f.minAng),konvex:f.konvex,bad:f.bad}))}});
let r=await feld();console.log(JSON.stringify(r));
const gut=f=>f.A<=40.005&&Math.max(f.w,f.h)<=8.005&&f.minW>=.495&&f.ang>=44.5&&f.konvex&&!f.bad.length;
ok(r.sl&&r.F.length>=2&&r.F.every(gut),'schräger Raum automatisch geteilt: '+r.F.length+' Felder, alle ≤ 40 m², ≤ 8 m, kein Zwickel '+JSON.stringify(r.F.filter(f=>!gut(f))));
ok(r.F.reduce((s,f)=>s+f.A,0)>60,'Felder decken den Raum ('+r.F.reduce((s,f)=>s+f.A,0).toFixed(1)+' m²)');
ok(await ev(()=>!document.querySelector('[data-fuprops]').textContent.includes('von Hand prüfen')),'kein Hinweis «Fugen von Hand prüfen» mehr');
// Randstreifen um Stütze und Schacht
r=await ev(i=>({st:document.querySelectorAll(`#svg [data-furandloch="${i.st}"]`).length,sc:document.querySelectorAll(`#svg [data-furandloch="${i.sc}"]`).length,
 l:document.querySelectorAll('#svg [data-fuloch]').length,leg:(document.querySelector('#svg [data-fulegende]')||{}).textContent,pr:document.querySelector('[data-fuprops]').textContent,rL:CAD.FU.levelPlan('EG').abL}),ids);
ok(r.st>=4&&r.sc>=4&&r.l>=2&&/Stütze, Schacht, Kamin/.test(r.leg)&&/Stützen, Schächte, Kamine/.test(r.pr),'Randdämmstreifen ringsum Stütze ('+r.st+') und Schacht ('+r.sc+'), Legende und Übersicht');
const rL0=r.rL;
{const pv0=await ev(()=>{const v={...CAD.pv};CAD.pv.cx=5.5;CAD.pv.cy=0;CAD.pv.s=29;CAD.renderPlan();return v});await p.screenshot({path:'/tmp/fugen2-ergebnis.png'});await ev(v=>{Object.assign(CAD.pv,v);CAD.renderPlan()},pv0)}
const bx=await p.locator('#svg').boundingBox();const scr=async w=>{const q=await ev(w=>CAD.W2S(w),w);return[bx.x+q[0],bx.y+q[1]]};
// Badewanne: Standard Aussparung, Rechtsklick › durchlaufend
ok(await ev(()=>document.querySelectorAll('#svg [data-fuauss="wanne"]').length===1),'Badewanne: Standard Aussparung');
const wc=ids.box.reduce((s,q)=>[s[0]+q[0]/ids.box.length,s[1]+q[1]/ids.box.length],[0,0]);
let q=await scr(wc);await p.mouse.click(q[0],q[1],{button:'right'});await warte(()=>!!document.querySelector('#fuMenu'));
await p.click('#fuMenu .it:has-text("UB unter Wanne durchlaufend")');
await warte(i=>CAD.M.fugen.wt[i]&&!!document.querySelector('#svg [data-fuwt]'),ids.wa);
r=await ev(()=>({a:document.querySelectorAll('#svg [data-fuauss="wanne"]').length,t:[...document.querySelectorAll('#svg [data-fuwtt]')].map(e=>e.textContent).join(' '),leg:document.querySelector('#svg [data-fulegende]').textContent,rL:CAD.FU.levelPlan('EG').abL}));
ok(r.a===0&&/Wanne auf Wannenträger/.test(r.t)&&/UB durchlaufend/.test(r.t)&&/Wanne auf Wannenträger, UB durchlaufend/.test(r.leg)&&r.rL<rL0,'Wanne durchlaufend: keine Aussparung, Beschriftung «'+r.t+'», keine Abschalung mehr');
q=await scr(wc);await p.mouse.click(q[0],q[1],{button:'right'});await warte(()=>!!document.querySelector('#fuMenu'));
await p.click('#fuMenu .it:has-text("Wanne: Aussparung")');
await warte(i=>!CAD.M.fugen.wt[i]&&document.querySelectorAll('#svg [data-fuauss="wanne"]').length===1,ids.wa);ok(true,'Wanne zurück auf Aussparung');
// Fuge hinzufügen im schrägen Raum (Rechtsklick › Fuge hinzufügen ↔)
const n0=(await feld()).cuts.length;
q=await scr([8.5,-7]);await p.mouse.click(q[0],q[1],{button:'right'});await warte(()=>!!document.querySelector('#fuMenu'));
await p.click('#fuMenu .it:has-text("Fuge hinzufügen ↔")');
await warte(n=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.name==='Wohnen Süd');return x.man&&x.cuts.length===n+1},n0);
r=await feld();ok(r.F.length>=3,'Fuge im schrägen Raum hinzugefügt ('+r.cuts.length+' Fugen, '+r.F.length+' Felder)');
// die neue Fuge ziehen (endet an der schrägen 45°-Wand): das Ende folgt der Wand
const D0=await ev(()=>{const C=CAD,x=C.FU.levelPlan('EG').R.find(x=>x.r.name==='Wohnen Süd'),i=x.cuts.findIndex(c=>c.a==='y'&&Math.abs(c.c+7)<.03);if(i<0)return null;return{id:x.r.id,i,c:x.cuts[i],s:C.pv.s,ang:x.F.ang}});
console.log(JSON.stringify(D0));
if(D0&&Math.abs(D0.ang)<1e-6){const c=D0.c,g=await scr([c.s0+(c.s1-c.s0)*.6,c.c]);
 await p.mouse.move(g[0],g[1]);await p.mouse.down();await p.mouse.move(g[0],g[1]-D0.s*.3,{steps:4});await p.mouse.move(g[0],g[1]-D0.s*.6,{steps:4});await p.mouse.up();
 r=await ev(d=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.id===d.id),c=x.cuts.find(c=>c.a==='y'&&Math.abs(c.c-(d.c.c+.6))<.06);if(!c)return{c:null,cuts:x.cuts};
  const L=x.L,inn=pt=>CAD.inPoly(pt,L),T=e=>x.cuts.some(q=>q!==c&&(()=>{const d=[q.q[0]-q.p[0],q.q[1]-q.p[1]],l=Math.hypot(...d);return Math.abs(d[0]*(c.c-q.p[1])-d[1]*(e-q.p[0]))/l<.03})());
  return{c,man:x.man,w0:T(c.s0)||!inn([c.s0-.02,c.c]),w1:!inn([c.s1+.02,c.c]),i1:inn([c.s1-.02,c.c]),länger:c.s1>d.c.s1+.3}},D0);
 console.log(JSON.stringify(r));ok(r.c&&r.man&&r.w0&&r.w1&&r.i1&&r.länger,'Fuge im schrägen Raum gezogen: Ende folgt der 45°-Wand ('+(D0.c.s1).toFixed(2)+' → '+(r.c?r.c.s1.toFixed(2):'–')+')');}
else ok(false,'Fuge an der schrägen Wand nicht gefunden');
// Trapez allein (Seitenverhältnis), Erker: weitere Formen direkt prüfen
r=await ev(()=>{const C=CAD,R=[];const g=C.FU.GR.a[1];
 const forms={trapez:[[0,0],[9,0],[7,6],[0,6]],erker:[[0,0],[6,0],[6,4],[4,4],[3.5,5],[2.5,5],[2,4],[0,4]],schief:[[0,0],[12,0],[12,3],[9,7],[0,7]],spitz:[[0,0],[10,0],[10,5],[0,2]]};
 for(const [n,P] of Object.entries(forms)){const r={id:'T'+n,lv:'EG',poly:P,name:n};const x=C.FU.testRoom(r);R.push({n,F:x.FF.F.map(f=>({A:+f.A.toFixed(2),w:+f.w.toFixed(2),h:+f.h.toFixed(2),minW:+f.minW.toFixed(2),ang:Math.round(f.minAng),konvex:f.konvex,bad:f.bad}))})}return R});
for(const t of r)ok(t.F.every(gut)&&t.F.length>=1,'Form «'+t.n+'»: '+t.F.length+' Felder in den Grenzen, ohne Zwickel '+JSON.stringify(t.F.filter(f=>!gut(f))));
await p.screenshot({path:'/tmp/fugen2-ende.png'});
console.log(fehler.length?'FEHLER: '+fehler.join(' / '):'errs '+JSON.stringify(errs));await zu()})();
