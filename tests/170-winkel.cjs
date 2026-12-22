// Winkel vermassen (mod/winkel.js, Christian 22.12.2026: «Den Winkel kann ich nicht messen oder vermassen»):
// Werkzeug Mass, zwei Linien anklicken: schräg → Winkelmass (Bogen, Gradzahl), parallel → Abstand; assoziativ (Wand drehen),
// Wand + Parzellengrenze, Rückgängig, Entf, Shift-Auswahl, fehlender Bezug bleibt stehen. Echte Klicks.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const S=async q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
 const R=(q,d)=>{const a=d*Math.PI/180;return[q[0]*Math.cos(a)-q[1]*Math.sin(a),q[0]*Math.sin(a)+q[1]*Math.cos(a)]};
 // Haus 20° gedreht, rechte Wand schräg (nicht parallel), oben/unten parallel
 const IA=R([2,3],20),IB=R([8,3],20),A=R([0,0],20),B=R([12,0],20),Cc=R([11,7.5],20),D=R([0,7.5],20);
 await ev(([A,B,Cc,D,IA,IB])=>{CAD.setModel(CAD.blank());const L='EG';CAD.addWall(L,A,B,'AW36');CAD.addWall(L,B,Cc,'AW36');CAD.addWall(L,Cc,D,'AW36');CAD.addWall(L,D,A,'AW36');CAD.addWall(L,IA,IB,'IW15');CAD.commit();
  CAD.pv.cx=6;CAD.pv.cy=6;CAD.pv.s=45;CAD.renderPlan()},[A,B,Cc,D,IA,IB]);
 await p.waitForTimeout(300);
 const W=await ev(()=>CAD.M.walls.map(w=>({id:w.id,a:w.a,b:w.b})));ok(W.length===5,'5 Wände '+W.map(w=>w.id));
 // Punkt auf einer Wandkante/-linie (Anteil t, Seite f) aus dem Modell
 const kante=(id,f,t)=>ev(([id,f,t])=>{const l=CAD.winkel.linien(CAD.M.cur).find(l=>l.ref.k==='w'&&l.ref.id===id&&l.ref.f===f);return[l.a[0]+(l.b[0]-l.a[0])*t,l.a[1]+(l.b[1]-l.a[1])*t]},[id,f,t]);
 const winkelSoll=(u,v)=>Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/Math.hypot(...u)/Math.hypot(...v))))*180/Math.PI;
 const klick=async q=>{const s=await S(q);await p.mouse.move(s[0],s[1]);await p.waitForTimeout(60);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(200)};
 // Innenseite: f=1 (rechte Seite von a→b, Haus im Gegenuhrzeigersinn gezeichnet → innen links?) – über die Mitte bestimmen
 const innen=async id=>ev(id=>{const M=[6,6];const r=CAD.winkel.linien(CAD.M.cur).filter(l=>l.ref.k==='w'&&l.ref.id===id&&l.ref.f!=='a');const d=l=>{const m=[(l.a[0]+l.b[0])/2,(l.a[1]+l.b[1])/2];return Math.hypot(m[0]-M[0],m[1]-M[1])};r.sort((x,y)=>d(x)-d(y));return r[0].ref.f},id);
 const [w1,w2,w3,w4,w5]=W;const f1=await innen(w1.id),f2=await innen(w2.id);
 const f5=await ev(id=>{const r=CAD.winkel.linien(CAD.M.cur).filter(l=>l.ref.k==='w'&&l.ref.id===id&&l.ref.f!=='a');const y=l=>(l.a[1]+l.b[1])/2;r.sort((a,b)=>y(a)-y(b));return r[0].ref.f},w5.id);

 /* 1. zwei schräge Wände → Winkelmass */
 await p.werkzeug('mass','.tool[data-t="mass"]');await p.waitForTimeout(150);
 const tip=await ev(()=>[...document.querySelectorAll('.tool[data-t="mass"]')].map(b=>b.title).join('|'));ok(/schräge Linien/.test(tip),'Tooltip Mass nennt den Winkel: '+tip);
 await klick(await kante(w1.id,f1,.7));
 ok(await ev(()=>!!CAD.winkel.AW),'erste Linie gewählt (Wand)');
 await klick(await kante(w2.id,f2,.35));
 ok(await ev(()=>!!(CAD.winkel.AW&&CAD.winkel.AW.l2)&&!CAD.dimPlace),'zweite Linie schräg → Winkel-Vorschau statt Wandkette');
 // Maus in die Hausecke B (innen)
 const inB=[B[0]+(A[0]-B[0])*.06+(Cc[0]-B[0])*.08,B[1]+(A[1]-B[1])*.06+(Cc[1]-B[1])*.08];
 const sB=await S(inB);await p.mouse.move(sB[0],sB[1]);await p.waitForTimeout(150);
 const soll1=winkelSoll([A[0]-B[0],A[1]-B[1]],[Cc[0]-B[0],Cc[1]-B[1]]);
 let live=await ev(()=>{const g=document.querySelector('#svg [data-winkellive]');return g&&g.dataset.winkellive});
 ok(live===soll1.toFixed(1),'Vorschau Innenwinkel '+live+' = Soll '+soll1.toFixed(2));
 await p.screenshot({path:'/tmp/cadtest-winkel-vorschau.png'});
 await p.mouse.click(sB[0],sB[1]);await p.waitForTimeout(250);
 let r=await ev(()=>({n:CAD.M.angs.length,el:CAD.M.angs[0],t:[...document.querySelectorAll('#svg [data-winkel]')].map(g=>g.dataset.winkel),txt:[...document.querySelectorAll('#svg [data-winkel] text')].map(t=>t.textContent)}));
 ok(r.n===1&&r.t[0]===soll1.toFixed(1)&&r.txt[0]===soll1.toFixed(1)+'°','Winkelmass gesetzt '+JSON.stringify(r.txt)+' Bezüge '+JSON.stringify(r.el.r));
 ok(r.el.r[0].k==='w'&&r.el.r[0].id===w1.id&&r.el.r[1].id===w2.id,'Bezüge Wand-Id + Kante gemerkt');
 ok(await ev(()=>CAD.M.dims.length===0),'keine Wandkette nebenbei');
 // Gegensektor: Aussenseite (Nebenwinkel)
 await klick(await kante(w1.id,f1,.55));await klick(await kante(w2.id,f2,.6));
 const aus=[B[0]+(B[0]-A[0])*.12+(Cc[0]-B[0])*.25,B[1]+(B[1]-A[1])*.12+(Cc[1]-B[1])*.25];
 await klick(aus);r=await ev(()=>CAD.M.angs.map(a=>CAD.winkel.wertOf(a).toFixed(1)));
 ok(r.length===2&&r[1]===(180-soll1).toFixed(1),'anderer Sektor → Nebenwinkel '+r);

 /* 2. Wand drehen (Endpunkt ziehen) → Wert läuft mit */
 await p.waehlen();await p.waitForTimeout(100);
 await klick(await kante(w2.id,'a',.5));ok(await ev(id=>CAD.sel===id,w2.id),'Wand gewählt');await p.waitForTimeout(500);
 const g0=await ev(id=>{const g=document.querySelector('#svg [data-grip="b"]');const r=g.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},w2.id);
 const ziel=R([8.5,7.4],20);const sz=await S(ziel);
 await p.mouse.move(g0[0],g0[1]);await p.mouse.down();await p.mouse.move((g0[0]+sz[0])/2,(g0[1]+sz[1])/2,{steps:4});await p.mouse.move(sz[0],sz[1],{steps:4});await p.mouse.up();await p.waitForTimeout(300);
 const W2=await ev(id=>{const w=CAD.M.walls.find(w=>w.id===id);return{a:w.a,b:w.b}},w2.id);
 const soll2=winkelSoll([A[0]-B[0],A[1]-B[1]],[W2.b[0]-W2.a[0],W2.b[1]-W2.a[1]]);
 r=await ev(()=>[...document.querySelectorAll('#svg [data-winkel]')].map(g=>g.dataset.winkel));
 ok(Math.abs(soll2-soll1)>1&&r[0]===soll2.toFixed(1)&&r[1]===(180-soll2).toFixed(1),'nach Drehen: '+r+' Soll '+soll2.toFixed(2)+' (vorher '+soll1.toFixed(1)+')');
 await p.keyboard.press('Escape');

 /* 3. Wand und Parzellengrenze */
 const P0=[[-6,-6],[18,-3],[16,16],[-5,14]];
 await ev(P=>{const g=CAD.GEL.G();g.o=[2650000,1250000];g.parz=P;g.nr='1234';CAD.commit()},P0);await p.waitForTimeout(200);
 await ev(()=>{CAD.pv.cx=6;CAD.pv.cy=4;CAD.pv.s=30;CAD.renderPlan()});
 await p.werkzeug('mass','.tool[data-t="mass"]');await p.waitForTimeout(150);
 const fA=await ev(id=>{const M=[6,6];const r=CAD.winkel.linien(CAD.M.cur).filter(l=>l.ref.k==='w'&&l.ref.id===id&&l.ref.f!=='a');const d=l=>{const m=[(l.a[0]+l.b[0])/2,(l.a[1]+l.b[1])/2];return Math.hypot(m[0]-M[0],m[1]-M[1])};r.sort((x,y)=>d(y)-d(x));return r[0].ref.f},w1.id);
 const qw=await kante(w1.id,fA,.6);await klick(qw);
 const pq=[P0[0][0]+(P0[1][0]-P0[0][0])*.62,P0[0][1]+(P0[1][1]-P0[0][1])*.62];await klick(pq);
 ok(await ev(()=>CAD.winkel.AW&&CAD.winkel.AW.l2&&CAD.winkel.AW.l2.ref.k==='p'),'Parzellengrenze als zweite Linie');
 const X=await ev(()=>{const a=CAD.winkel.AW;return CAD.winkel.sektor([a.l1.a,a.l1.b],[a.l2.a,a.l2.b],[0,0]).X});
 // Maus zwischen den beiden angeklickten Stellen → Sektor zwischen Wand und Grenze auf dieser Seite
 const mq=[(qw[0]+pq[0])/2,(qw[1]+pq[1])/2];
 const soll3=winkelSoll([qw[0]-X[0],qw[1]-X[1]],[pq[0]-X[0],pq[1]-X[1]]);
 await klick(mq);r=await ev(()=>{const a=CAD.M.angs[CAD.M.angs.length-1];return{v:CAD.winkel.wertOf(a).toFixed(1),r:a.r}});
 ok(r.v===soll3.toFixed(1)&&r.r[1].k==='p','Wand / Parzellengrenze: '+r.v+' Soll '+soll3.toFixed(2));
 await p.screenshot({path:'/tmp/cadtest-winkel-parzelle.png'});

 /* 4. zwei parallele Wände → Abstand wie bisher */
 await ev(()=>{CAD.pv.cx=6;CAD.pv.cy=6;CAD.pv.s=45;CAD.renderPlan()});
 await klick(await kante(w1.id,f1,.4));await klick(await kante(w5.id,f5,.3));
 r=await ev(()=>({d:CAD.M.dims.map(d=>({pts:d.pts})),a:CAD.M.angs.length,txt:[...document.querySelectorAll('#svg g[data-id^="D"] text')].map(t=>t.textContent)}));
 const dSoll=await ev(([a,b])=>{const L=CAD.winkel.linien(CAD.M.cur);const l1=L.find(l=>l.key===a),l2=L.find(l=>l.key===b);const u=[l1.b[0]-l1.a[0],l1.b[1]-l1.a[1]],n=Math.hypot(...u);return Math.abs(u[0]*(l2.a[1]-l1.a[1])-u[1]*(l2.a[0]-l1.a[0]))/n},['w:'+w1.id+':'+f1,'w:'+w5.id+':'+f5]);ok(r.d.length===1&&r.a===3&&r.txt.length&&Math.abs(parseFloat(r.txt[0])-dSoll)<0.006,'parallele Wände → Abstandsmass '+JSON.stringify(r.txt)+' Soll '+dSoll.toFixed(2));
 // Punkte bleiben Punkte: Ecke → Ecke = Kettenmass wie bisher
 const c1=await kante(w1.id,f1,0),c2=await kante(w1.id,f1,1);
 await klick(c1);ok(await ev(()=>!CAD.winkel.AW&&CAD.drawPts.length===1),'Ecke angeklickt → Punkt (kein Linienmodus)');
 await klick(c2);await klick(c2);ok(await ev(()=>!!CAD.dimPlace),'Punkt-zu-Punkt-Kette wie bisher');await p.keyboard.press('Escape');

 /* 5. Rückgängig, Auswahl, Shift, Entf */
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 ok(await ev(()=>CAD.M.dims.length===0&&CAD.M.angs.length===3),'Ctrl+Z nimmt das Abstandsmass zurück');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 ok(await ev(()=>CAD.M.angs.length===2),'Ctrl+Z nimmt das Winkelmass zur Parzelle zurück');
 await p.keyboard.press('Control+y');await p.waitForTimeout(200);ok(await ev(()=>CAD.M.angs.length===3),'Ctrl+Y wieder da');
 await p.waehlen();await p.waitForTimeout(100);
 const arc=async id=>ev(id=>{const g=document.querySelector(`#svg [data-id="${id}"] polyline`);const t=g.getTotalLength(),q=g.getPointAtLength(t*.3),m=g.getScreenCTM();return[m.a*q.x+m.c*q.y+m.e,m.b*q.x+m.d*q.y+m.f]},id);
 const id0=await ev(()=>CAD.M.angs[0].id),id1=await ev(()=>CAD.M.angs[1].id);
 let a0=await arc(id0);await p.mouse.click(a0[0],a0[1]);await p.waitForTimeout(200);
 ok(await ev(id=>CAD.sel===id&&/Winkelmass/.test(document.querySelector('#props').textContent),id0),'Bogen anklicken wählt das Winkelmass (Eigenschaften)');
 // Bogen ziehen: grösserer Radius
 const rad0=await ev(id=>CAD.findAny(id).rad,id0);await p.waitForTimeout(400);a0=await arc(id0);
 await p.mouse.move(a0[0],a0[1]);await p.mouse.down();const zq=await S(inB.map((v,i)=>v+(inB[i]-B[i])*1.5));await p.mouse.move(zq[0],zq[1],{steps:5});await p.mouse.up();await p.waitForTimeout(200);
 r=await ev(id=>({rad:CAD.findAny(id).rad,v:CAD.winkel.wertOf(CAD.findAny(id)).toFixed(1)}),id0);
 ok(r.rad>rad0+0.1&&r.v===soll2.toFixed(1),'Bogen ziehen: Radius '+rad0.toFixed(2)+' → '+r.rad.toFixed(2)+', Wert bleibt '+r.v);
 a0=await arc(id0);const a1=await arc(id1);
 await p.mouse.click(a0[0],a0[1]);await p.waitForTimeout(150);await p.keyboard.down('Shift');await p.mouse.click(a1[0],a1[1]);await p.keyboard.up('Shift');await p.waitForTimeout(200);
 r=await ev(([x,y])=>({hl:[...CAD.hl],sel:CAD.sel}),[id0,id1]);
 ok(r.hl.includes(id1)&&(r.hl.includes(id0)||r.sel===id0),'Shift-Klick nimmt das zweite Winkelmass dazu '+JSON.stringify(r));
 await p.keyboard.press('Delete');await p.waitForTimeout(200);
 r=await ev(()=>CAD.M.angs.length);ok(r===1,'Entf löscht die gewählten Winkelmasse (übrig '+r+')');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);ok(await ev(()=>CAD.M.angs.length===3),'Ctrl+Z holt sie zurück');

 /* 6. Bezug fehlt: Wand löschen → Mass bleibt an der letzten Lage */
 await p.keyboard.press('Escape');
 await klick(await kante(w2.id,'a',.5));ok(await ev(id=>CAD.sel===id,w2.id),'Wand gewählt zum Löschen');
 await p.keyboard.press('Shift+Delete');await p.waitForTimeout(250);
 if(await ev(()=>!!document.querySelector('#kxDel'))){await p.click('#kxDel [data-d="weg"]');await p.waitForTimeout(200)}
 r=await ev(id=>({w:CAD.M.walls.some(w=>w.id===id),t:[...document.querySelectorAll('#svg [data-winkel]')].map(g=>g.dataset.winkel)}),w2.id);
 ok(!r.w&&r.t.length===3&&r.t[0]===soll2.toFixed(1),'Wand weg, Winkelmass bleibt stehen '+r.t);
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);

 /* 7. Messen: Hinweis */
 await p.werkzeug('messen','.tool[data-t="messen"]');await p.waitForTimeout(150);
 ok(/Zwei Linien anklicken = Winkel/.test(await ev(()=>document.querySelector('#topt').textContent)),'Messen: Hinweis «Zwei Linien anklicken = Winkel»');
 await p.waehlen();

 /* 8. Massstab 1:100 und 1:50 */
 await ev(()=>{CAD.sel=null;CAD.hl.clear();CAD.setScale(100);CAD.pv.cx=10;CAD.pv.cy=4;CAD.pv.s=40;CAD.renderPlan()});await p.waitForTimeout(300);
 await p.screenshot({path:'/tmp/winkel-100.png'});
 await ev(()=>{CAD.setScale(50);CAD.pv.cx=10.5;CAD.pv.cy=3.5;CAD.pv.s=90;CAD.renderPlan()});await p.waitForTimeout(300);
 await p.screenshot({path:'/tmp/winkel-50.png'});
 /* 9. Planblatt: Winkelmasse erscheinen in der Ansicht (gleich wie die Masse) */
 await p.click('[data-pb="p+:"]');await p.waitForTimeout(500);await p.selectOption('#lvadd','l:EG');await p.click('[data-la="vadd"]');await p.waitForTimeout(600);
 r=await ev(()=>({vm:CAD.viewMode,n:document.querySelectorAll('#svg [data-vp] [data-winkel]').length||document.querySelectorAll('#svg [data-winkel]').length,t:[...document.querySelectorAll('#svg [data-winkel] text')].map(t=>t.textContent)}));
 ok(r.vm==='layout'&&r.n===3,'Planblatt zeigt die Winkelmasse '+JSON.stringify(r));
 await p.screenshot({path:'/tmp/winkel-blatt.png'});
 // gespeichert (localStorage)
 r=await ev(()=>{const m=JSON.parse(localStorage.getItem('bzcad-proto-v4'));return(m.store&&m.store.angs||[]).length});ok(r===3,'im Speicher: '+r+' Winkelmasse');
 console.log('errs',JSON.stringify(errs));
}catch(e){console.log(e.message);console.log('errs',JSON.stringify(errs));process.exitCode=1}
await zu()})();
