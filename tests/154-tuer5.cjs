// Test 154 (mod:tuer5, Christian 21.12.2026): Türaufschlag 5 cm vor der Wand, Blatt und Bogen gleicher Winkel, Griff sichtbar und ziehbar;
// Attikabrüstung der Loggia geschlossen, schliesst an die Fassade an, mit Aufbau (Beton/Dämmung/Blech), keine Zacke.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.x+s[0],r.y+s[1]]},q);
 await W(500);
 /* ---------- A. Tür neben schräger Wand ---------- */
 const D=await ev(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='T3'),w=C.M.walls.find(x=>x.id===o.wall);C.joints();const I=C.info(w),sg=o.swing==='out'?-1:1;
  const hs=o.hinge==='r'?o.t+o.w/2:o.t-o.w/2,os=o.hinge==='r'?o.t-o.w/2:o.t+o.w/2,k=os>hs?1:-1;
  const nw=C.addWall(C.M.cur,C.pt(I,hs-k*.4,sg*(I.T/2+.6)),C.pt(I,hs+k*1.4,sg*(I.T/2+1.0)),'IW15');C.commit();return{id:o.id,nw:nw.id,q:C.pt(I,o.t,0)}});
 // Messung: Blattende ↔ Wandfläche der neuen Wand
 const mess=()=>ev(([id,nw])=>{const C=CAD,o=C.findAny(id),G=C.tuer5.geo(o),a=C.tuer5.effAng(o),r=a*Math.PI/180,dir=[G.cd[0]*Math.cos(r)+G.ld[0]*Math.sin(r),G.cd[1]*Math.cos(r)+G.ld[1]*Math.sin(r)],tip=[G.h0[0]+dir[0]*G.R,G.h0[1]+dir[1]*G.R];
  const w=C.M.walls.find(x=>x.id===nw),I=C.infC.get(w.id)||C.info(w);const dl=Math.abs((tip[0]-I.a[0])*I.n[0]+(tip[1]-I.a[1])*I.n[1]);return{a,gap:dl-I.T/2}},[D.id,D.nw]);
 let m=await mess();console.log('  Winkel/Luft',JSON.stringify(m));
 ok(m.a<89&&m.a>20,'Tür schlägt an die schräge Wand: Öffnungswinkel automatisch '+m.a+'°');
 ok(Math.abs(m.gap-.05)<=.005,'Blattende 5 cm vor der Wandfläche: '+(m.gap*100).toFixed(1)+' cm');
 // Darstellung: Blatt und Bogen enden am selben Punkt (alle Massstäbe, alle Zeichner)
 const gleich=()=>ev(id=>{const C=CAD,o=C.findAny(id),G=C.tuer5.geo(o),H=C.W2S(G.h0),g=document.querySelector(`#svg g[data-id="${id}"]`);if(!g)return{err:'keine Tür'};
  const sv=C.svg,inv=sv.getScreenCTM().inverse(),toS=(el,x,y)=>{const m=el.getScreenCTM();const pt=sv.createSVGPoint();pt.x=x;pt.y=y;return pt.matrixTransform(m).matrixTransform(inv)};
  const bl=[...g.querySelectorAll('[data-t5blatt]')];if(!bl.length)return{err:'kein gedrehtes Blatt'};let far=null,fd=-1;const V=[];
  for(const e of bl){const P=e.tagName==='line'?[[+e.getAttribute('x1'),+e.getAttribute('y1')],[+e.getAttribute('x2'),+e.getAttribute('y2')]]:(e.getAttribute('points')||'').trim().split(/\s+/).map(s=>s.split(',').map(Number));
   for(const q of P){const s=toS(e,q[0],q[1]),d=Math.hypot(s.x-H[0],s.y-H[1]);V.push([s.x,s.y]);if(d>fd){fd=d;far=[s.x,s.y]}}}
  const arc=[...g.querySelectorAll('path')].map(e=>e.getAttribute('d')||'').find(d=>/A/.test(d));if(!arc)return{err:'kein Bogen'};
  const n=arc.match(/-?[\d.]+/g).map(Number),A=[n[0],n[1]],B=[n[n.length-2],n[n.length-1]];const pv=C.pv.s;
  // Ende beim offenen Blatt = das weiter vom geschlossenen Ende (Gegenleibung)
  const O=C.W2S(G.o0),E=Math.hypot(A[0]-O[0],A[1]-O[1])>Math.hypot(B[0]-O[0],B[1]-O[1])?A:B;
  const ang=q=>Math.atan2(q[1]-H[1],q[0]-H[0])*180/Math.PI;let da=Math.abs(ang(far)-ang(E));if(da>180)da=360-da;const ev=Math.min(...V.map(v=>Math.hypot(v[0]-E[0],v[1]-E[1])))/pv;return{da,ev,blatt:fd/pv,mk:(document.querySelector(`#svg [data-t5ang]`)||{}).dataset?.t5ang}},D.id);
 for(const sc of [100,50,20]){await ev(([s,q])=>{CAD.select(null);CAD.setScale(s);CAD.pv.cx=q[0];CAD.pv.cy=q[1]+.5;CAD.pv.s=s==20?400:s==50?160:70;CAD.renderPlan()},[sc,D.q]);await W(250);
  const r=await gleich();console.log('  1:'+sc,JSON.stringify(r));ok(!r.err&&(r.da<1||r.ev<.01),'1:'+sc+': Türblatt und Bogen gleicher Winkel (Bogen endet am Blatt, '+((r.ev||0)*1000).toFixed(1)+' mm)')}
 // Griff: Tür anklicken wie ein Mensch
 await ev(([q])=>{CAD.setScale(50);CAD.pv.cx=q[0];CAD.pv.cy=q[1]+.5;CAD.pv.s=160;CAD.renderPlan()},[D.q]);await W(200);
 let c=await S(D.q);await p.mouse.click(c[0],c[1]);await W(300);
 ok(await ev(id=>CAD.sel===id,D.id),'Tür angeklickt');
 const gr=await ev(()=>{const g=document.querySelector('#svg [data-k3ang]');if(!g)return null;const r=g.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2,e=document.elementFromPoint(cx,cy);return{w:r.width,h:r.height,cx,cy,top:!!(e&&e.closest('[data-k3ang]')),tt:(g.querySelector('title')||{}).textContent}});
 console.log('  Griff',JSON.stringify(gr));
 ok(gr&&gr.w>8&&gr.h>8,'Griff am Blattende sichtbar ('+(gr&&gr.w)+'×'+(gr&&gr.h)+' px)');
 ok(gr.top,'Griff liegt zuoberst (nicht verdeckt)');ok(/Öffnungswinkel ziehen/.test(gr.tt),'Tooltip «Öffnungswinkel ziehen»');
 // Griff liegt am Ende des gezeichneten Blatts (1:50)
 const tipS=await ev(id=>{const C=CAD,o=C.findAny(id),G=C.tuer5.geo(o),a=C.tuer5.effAng(o)*Math.PI/180,t=[G.h0[0]+G.R*(G.cd[0]*Math.cos(a)+G.ld[0]*Math.sin(a)),G.h0[1]+G.R*(G.cd[1]*Math.cos(a)+G.ld[1]*Math.sin(a))],r=C.svg.getBoundingClientRect(),s=C.W2S(t);return[r.x+s[0],r.y+s[1]]},D.id);
 ok(Math.hypot(tipS[0]-gr.cx,tipS[1]-gr.cy)<3,'Griff sitzt am Blattende');
 // ziehen auf ca. 40°
 const z40=await ev(id=>{const C=CAD,o=C.findAny(id),G=C.tuer5.geo(o),a=40*Math.PI/180,t=[G.h0[0]+G.R*(G.cd[0]*Math.cos(a)+G.ld[0]*Math.sin(a)),G.h0[1]+G.R*(G.cd[1]*Math.cos(a)+G.ld[1]*Math.sin(a))],r=C.svg.getBoundingClientRect(),s=C.W2S(t);return[r.x+s[0],r.y+s[1]]},D.id);
 await p.mouse.move(gr.cx,gr.cy);await p.mouse.down();await p.mouse.move((gr.cx+z40[0])/2,(gr.cy+z40[1])/2,{steps:4});await p.mouse.move(z40[0],z40[1],{steps:4});await p.mouse.up();await W(250);
 let ang=await ev(id=>CAD.findAny(id).ang,D.id);ok(Math.abs(ang-40)<=2,'Griff gezogen: Öffnungswinkel '+ang+'°');
 let r=await gleich();ok(!r.err&&(r.da<1||r.ev<.01),'nach dem Ziehen: Blatt und Bogen bei '+ang+'°');
 // zurück über den Anschlag hinaus ziehen: bleibt 5 cm vor der Wand
 const g2=await ev(()=>{const r=document.querySelector('#svg [data-k3ang]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 const z90=await ev(id=>{const C=CAD,o=C.findAny(id),G=C.tuer5.geo(o),t=[G.h0[0]+G.R*G.ld[0]*1.2,G.h0[1]+G.R*G.ld[1]*1.2],r=C.svg.getBoundingClientRect(),s=C.W2S(t);return[r.x+s[0],r.y+s[1]]},D.id);
 await p.mouse.move(g2[0],g2[1]);await p.mouse.down();await p.mouse.move(z90[0],z90[1],{steps:6});await p.mouse.up();await W(250);
 m=await mess();ok(Math.abs(m.gap-.05)<=.005,'über den Anschlag gezogen: hält bei '+m.a+'°, 5 cm Luft ('+(m.gap*100).toFixed(1)+' cm)');
 await p.screenshot({path:'/tmp/tuer5-tuer.png'});
 // Tür ohne Hindernis bleibt 90°
 ok(await ev(()=>CAD.tuer5.effAng(CAD.findAny('T2'))===90),'freie Tür bleibt 90° offen');
 await ev(id=>{CAD.select(null);CAD.del(id,true);CAD.commit()},D.nw);

 /* ---------- B. Attikabrüstung auf schrägem Haus ---------- */
 await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
  const R=q=>{const a=17*Math.PI/180;return[q[0]*Math.cos(a)-q[1]*Math.sin(a),q[0]*Math.sin(a)+q[1]*Math.cos(a)]};
  const Wl=(lv,P)=>{P=P.map(R);for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
  Wl('EG',[[0,0],[20,0],[20,13],[0,10]]);Wl('OG',[[6,1.2],[20,1.2],[20,13],[6,10.9]]);
  C.commit();const e=M.terrasse[0];if(e){e.rand='bruestung';e.bruAns='schnitt'/* geschnitten dargestellt (Vorgabe ist Aufsicht, 25.12.2026) */;C.commit()}C.select(null);C.setLevel('OG');C.setScale(50);C.pv.cx=5;C.pv.cy=7;C.pv.s=40;C.renderPlan()});
 await p.waitForFunction(()=>CAD.tuer5.PC,null,{timeout:15000});await ev(()=>CAD.renderPlan());await W(400);
 const B=await ev(()=>{const C=CAD,A=C.huelle.ana(),t=A.terr.find(t=>t.hi.id==='OG');if(!t)return{err:'keine Terrasse'};const g=C.tuer5.bruGeo(t);if(!g)return{err:'keine Brüstung'};
  const R=g.outline[0][0],ds=(p,a,b)=>{const u=[b[0]-a[0],b[1]-a[1]],L2=u[0]*u[0]+u[1]*u[1],k=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/L2));return Math.hypot(p[0]-a[0]-u[0]*k,p[1]-a[1]-u[1]*k)};
  const dU=p=>{let d=1e9;for(const P of g.U)for(const Q of P)for(let i=0;i<Q.length-1;i++)d=Math.min(d,ds(p,Q[i],Q[i+1]));return d};
  const an=[];for(let i=0;i<R.length-1;i++){const a=R[(i-1+R.length-1)%(R.length-1)],b=R[i],c=R[i+1],u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]];an.push(Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/Math.hypot(...u)/Math.hypot(...v))))*180/Math.PI)}
  // Kontakt: Kanten des Rings, die auf der Fassade darüber liegen (Mitte und ein Ende < 1 mm)
  const kont=[];for(let i=0;i<R.length-1;i++){if(dU([(R[i][0]+R[i+1][0])/2,(R[i][1]+R[i+1][1])/2])<.001&&Math.min(dU(R[i]),dU(R[i+1]))<.001&&Math.hypot(R[i+1][0]-R[i][0],R[i+1][1]-R[i][1])>.1)kont.push([R[i],R[i+1]])}
  const pc=[...new Set(g.pieces.map(x=>x.m))];const dom=document.querySelectorAll('#svg [data-t5bru] path').length,fl=[...document.querySelectorAll('#svg [data-t5bru] path')].map(e=>e.getAttribute('fill'));
  return{polys:g.outline.length,holes:g.outline[0].length-1,closed:R.length>3&&R[0][0]===R[R.length-1][0]&&R[0][1]===R[R.length-1][1],n:R.length,kont:kont.length,kd:kont.length>=2?Math.hypot(kont[0][0][0]-kont[kont.length-1][0][0],kont[0][0][1]-kont[kont.length-1][0][1]):0,
   minAng:Math.min(...an),pc,dom,beton:fl.includes('url(#h_beton)'),daemm:fl.includes('url(#h_daemm)')}});
 console.log('  Brüstung',JSON.stringify(B));
 ok(!B.err,'Terrasse mit Brüstung erkannt');
 ok(B.polys===1&&B.holes===0&&B.closed,'Brüstung ein geschlossener Ring ('+B.n+' Ecken)');
 ok(B.kont>=2&&B.kd>3,'Brüstung schliesst an beiden Enden an die Fassade an (Abstand < 1 mm, '+B.kont+' Anschlüsse)');
 ok(B.minAng>25,'keine Zacke (kleinster Winkel '+B.minAng.toFixed(0)+'°)');
 ok(B.pc.includes('beton')&&B.pc.includes('daemm')&&B.pc.includes('blech'),'Aufbau Beton + Dämmung + Blech: '+B.pc);
 ok(B.beton&&B.daemm,'schraffiert wie die Bürolegende (Ortbeton grün Kreuz, Dämmung)');
 await ev(()=>{CAD.pv.cx=1.2;CAD.pv.cy=11.4;CAD.pv.s=150;CAD.renderPlan()});await W(250);
 await p.screenshot({path:'/tmp/tuer5-attika.png'});
 await ev(()=>{CAD.pv.cx=6;CAD.pv.cy=7;CAD.pv.s=38;CAD.renderPlan()});await W(250);
 await p.screenshot({path:'/tmp/tuer5-ergebnis.png'});
 await ev(()=>{CAD.setScale(100);CAD.renderPlan()});await W(250);
 ok(await ev(()=>!!document.querySelector('#svg [data-t5bru="umriss"]')),'1:100: Brüstung gezeichnet');
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
