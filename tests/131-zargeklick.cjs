// mod:zargeklick – Normzarge bis 1:50 (Falz auf der Aufschlagseite), Zarge im 1:20 mit Typ, Durchklicken (Klick/Tab),
// Terrassenname eintippen, Loggia aus der Geometrie, NÜ-Griff, Terrasse an der Kante ziehen (Fang, Mass eintippen), Treppe gedreht.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
 const ctr=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
 const ansage=()=>p.evaluate(()=>(document.querySelector('#ans')||{}).textContent||'');
 try{
 await p.waitForTimeout(800);
 /* ---------- 1. Zarge 1:50: Normzarge, Falz auf der Aufschlagseite, keine Auswahl ---------- */
 const mid=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(x=>x.id==='T2'),w=C.M.walls.find(v=>v.id===o.wall),I=C.infC.get(w.id),q=C.pt(I,o.t,(I.d[0]+I.d[I.d.length-1])/2);C.pv.cx=q[0];C.pv.cy=q[1]+.4;C.pv.s=380;C.renderPlan();return q});
 await p.waitForTimeout(300);
 {const q=await S(mid);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(300)}
 ok(await p.evaluate(()=>CAD.sel==='T2'),'Tür T2 angeklickt');
 ok(await p.evaluate(()=>{const z=document.querySelector('#props [data-zk="zinfo"]');return !!z&&/Normzarge UD/.test(z.textContent)&&!document.querySelector('#props select[data-zk="zt"]')}),'1:50: «Normzarge UD (automatisch)», keine Typauswahl');
 // Geometrie der Zarge: nahe der Aufschlagseite schmal (Falz), tiefer in der Wand breit (Anschlag)
 const geo=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(x=>x.id==='T2'),w=C.M.walls.find(v=>v.id===o.wall),I=C.infC.get(w.id),n=I.ly.length,f=o.swing==='in'?I.d[0]:I.d[n],fo=o.swing==='in'?I.d[n]:I.d[0],s=Math.sign(f-fo);
  const b=C.svg.getBoundingClientRect(),res=[];for(const pg of document.querySelectorAll('#svg [data-id="T2"] [data-d50="zarge"]')){const P=pg.getAttribute('points').trim().split(/\s+/).map(t=>t.split(',').map(Number)).map(q=>C.S2W(q[0],q[1]));
   const lo=o.t-o.w/2,hi=o.t+o.w/2,t0=P.reduce((a,q)=>a+((q[0]-I.a[0])*I.u[0]+(q[1]-I.a[1])*I.u[1]),0)/P.length<o.t?lo:hi,k=t0===lo?1:-1;
   const uv=P.map(q=>{const t=(q[0]-I.a[0])*I.u[0]+(q[1]-I.a[1])*I.u[1],d=(q[0]-I.a[0])*I.n[0]+(q[1]-I.a[1])*I.n[1];return[(t-t0)*k,(f-d)*s]});
   const pip=(x,y)=>{let c=false;for(let i=0,j=uv.length-1;i<uv.length;j=i++){const a=uv[i],b=uv[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
   res.push([pip(.032,.02),pip(.032,.08)])}return res});
 console.log('  Zarge (Falz, Anschlag) je Seite: '+JSON.stringify(geo));
 ok(geo.length===2&&geo.every(g=>!g[0]&&g[1]),'Zarge steht richtig: schmale Seite (Falz) auf der Aufschlagseite');
 await p.screenshot({path:'/tmp/131-zarge50.png'});
 /* ---------- 2. Zarge 1:20: ausgearbeitet, Typ wählbar, Licht bleibt ---------- */
 await p.click('#props [data-zka="m20"]');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>CAD.scale===20&&!!document.querySelector('#svg [data-id="T2"][data-zarge="UD"] [data-zk="profil"]')),'Klick «Massstab 1:20»: Zarge als Blechprofil ausgearbeitet');
 ok(await p.evaluate(()=>/Zarge UD · roh 80\/200/.test(document.querySelector('#svg [data-id="T2"] [data-zk="zlbl"]').textContent)),'Beschriftung «Zarge UD · roh 80/200»');
 ok(await p.evaluate(()=>{const s=document.querySelector('#props select[data-zk="zt"]');return !!s&&s.querySelectorAll('optgroup').length===2&&/Normstandard/.test(s.innerHTML)}),'1:20: Typauswahl Normstandard / Weitere');
 ok(await p.evaluate(()=>/Rohmass 80\/200 = Licht 72\/196 \+ B 80 \/ A 40 mm · Bodeneinstand 40 mm/.test(document.querySelector('#props [data-zk="zinfo"]').textContent)),'Rohmass = Licht + B 80 / A 40, Bodeneinstand 40');
 await p.selectOption('#props select[data-zk="zt"]','D-UD');await p.waitForTimeout(400);
 const t2=await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.id==='T2');return{zt:o.zt,w:o.w,h:o.h}});
 ok(t2.zt==='D-UD'&&Math.abs(t2.w-.84)<1e-6&&Math.abs(t2.h-2.02)<1e-6,'Typ D-UD: Rohmass wächst (84/202), Licht bleibt: '+JSON.stringify(t2));
 ok(await p.evaluate(()=>!!document.querySelector('#svg [data-id="T2"][data-zarge="D-UD"]')&&/Zarge D-UD · roh 84\/202/.test(document.querySelector('#svg [data-id="T2"] [data-zk="zlbl"]').textContent)),'Plan zeigt D-UD, Rohmass wächst mit');
 {const q=await S(mid);await p.mouse.click(q[0]+30,q[1],{button:'right'});await p.waitForTimeout(250)}
 {const mt=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '));ok(/Zarge/.test(mt),'Rechtsklick auf die Tür: «Zarge ›» – '+mt.slice(0,200))}
 await p.keyboard.press('Escape');
 await p.evaluate(()=>{const C=CAD,o=C.M.open.find(x=>x.id==='T2'),w=C.M.walls.find(v=>v.id===o.wall),I=C.infC.get(w.id),q=C.pt(I,o.t-.25,I.d[0]);C.pv.cx=q[0];C.pv.cy=q[1]+.12;C.pv.s=950;C.renderPlan()});
 await p.evaluate(()=>CAD.select(null));await p.waitForTimeout(300);await p.screenshot({path:'/tmp/131-zarge20.png'});await p.evaluate(()=>CAD.select('T2'));await p.waitForTimeout(200);
 await p.click('#undo');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.id==='T2');return !o.zt&&Math.abs(o.w-.8)<1e-6}),'Rückgängig: wieder UD 80/200');
 await p.click('#ssel [data-s="50"]');await p.waitForTimeout(200);

 /* ---------- 3. Durchklicken: Stütze in der Wand ---------- */
 await p.evaluate(()=>{const C=CAD,M=C.M;M.store.stuetzen=M.store.stuetzen||[];M.store.stuetzen.push({id:'BS901',lv:'EG',p:[1.5,4.6],form:'eckig',b:.25,t:.25,rot:0,mat:'beton'});C.commit();C.select(null);C.pv.cx=1.5;C.pv.cy=4.6;C.pv.s=200;C.renderPlan()});
 await p.waitForTimeout(400);
 {const q=await S([1.5,4.6]);
  const st=await p.evaluate(q=>CAD.durchklicken.stack(q[0],q[1]),q);console.log('  Stapel: '+st.join(', '));
  await p.mouse.click(q[0],q[1]);await p.waitForTimeout(450);
  ok(await p.evaluate(()=>CAD.sel==='BS901'),'1. Klick: Stütze (kleines Element zuerst), nicht die Wand');
  await p.mouse.click(q[0],q[1]);await p.waitForTimeout(450);
  const s2=await p.evaluate(()=>CAD.sel);ok(s2&&s2!=='BS901'&&await p.evaluate(()=>CAD.kindOf(CAD.sel)==='wall'),'2. Klick an derselben Stelle: Wand ('+s2+')');
  ok(/Durchklicken 2\/\d/.test(await ansage()),'Meldung «Durchklicken 2/…»: '+(await ansage()).slice(0,80));
  await p.keyboard.press('Shift+Tab');await p.waitForTimeout(300);// mod:tab5: Tab bei gewählter Wand = Kette
  ok(await p.evaluate(()=>CAD.sel==='BS901'),'Shift+Tab: wieder die Stütze');
  // Doppelklick schaltet nicht weiter
  await p.mouse.dblclick(q[0],q[1]);await p.waitForTimeout(400);
  ok(await p.evaluate(()=>CAD.sel==='BS901'),'Doppelklick schaltet nicht weiter');
  // Ziehen an der gewählten Stütze verschiebt die Stütze (kein Durchklicken)
  await p.evaluate(()=>CAD.select('BS901'));await p.waitForTimeout(450);
  await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move(q[0]+30,q[1]+2,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
  const sp=await p.evaluate(()=>{const s=CAD.M.stuetzen.find(x=>x.id==='BS901');return{sel:CAD.sel,p:s.p}});ok(sp.sel==='BS901'&&sp.p[0]>1.55,'gewählte Stütze ziehen: bleibt gewählt und wandert '+JSON.stringify(sp));
  await p.click('#undo');await p.waitForTimeout(300)}

 /* ---------- 4. Terrasse: Anbau EG, OG mit Loggia-Wänden, DG darüber ---------- */
 await p.evaluate(()=>{const C=CAD,M=C.M,W=(lv,a,b,t)=>{M.walls.push({id:C.nid('W'),lv,a,b,type:t||'AW36'})};
  W('EG',[10,0],[14,0]);W('EG',[14,0],[14,4]);W('EG',[14,4],[10,4]);
  M.rooms.push({id:C.nid('R'),lv:'EG',name:'Anbau',nutz:'HNF',poly:[[10.18,.18],[13.82,.18],[13.82,3.82],[10.18,3.82]]});
  C.commit();C.select(null);C.setLevel('OG');C.pv.cx=12;C.pv.cy=2;C.pv.s=90;C.renderPlan()});
 await p.waitForTimeout(700);
 const tr=await p.evaluate(()=>{const A=CAD.huelle.ana();return A?A.terr.map(t=>({lv:t.hi.id,ci:t.ci,bx:t.bx.map(v=>+v.toFixed(2)),ar:+t.area.toFixed(2)})):[]});
 console.log('  Terrassen: '+JSON.stringify(tr));
 ok(tr.length===1&&tr[0].lv==='OG','Anbau EG ergibt Terrasse im OG');
 const gt=await p.evaluate(()=>(CAD.M.terrasse.find(e=>e.lv==='OG')||{}).id);
 ok(await p.evaluate(()=>/>Terrasse<\/text>/.test(document.querySelector('#svg').innerHTML)),'Name «Terrasse» (Vorschlag aus der Geometrie)');
 // Name anklicken: zuerst Terrasse wählen (Klick in die Fläche), dann Klick auf den Namen = eintippen
 {const q=await S([12.6,1.2]);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(400)}
 ok(await p.evaluate(id=>CAD.sel===id,gt),'Klick in die Fläche wählt die Terrasse');
 {const q=await ctr(`#svg [data-tx="tn:${gt}:0"]`);ok(!!q,'Name trägt ein Eingabefeld (data-tx)');await p.mouse.click(q[0],q[1]);await p.waitForTimeout(300)}
 const inp=await p.evaluate(()=>{const a=document.activeElement;return a&&a.tagName==='INPUT'?a.value:null});
 ok(inp==='Terrasse','Klick auf den Namen öffnet das Feld: '+inp);
 await p.keyboard.press('Control+A');await p.keyboard.type('Dachterrasse West');await p.keyboard.press('Enter');await p.waitForTimeout(400);
 ok(await p.evaluate(()=>/>Dachterrasse West<\/text>/.test(document.querySelector('#svg').innerHTML)),'Name «Dachterrasse West» im Plan');
 ok(await p.evaluate(id=>{const e=CAD.M.terrasse.find(x=>x.id===id);return !!(e&&e.zk&&e.zk[0].nm==='Dachterrasse West')},gt),'gespeichert an der Terrasse (C.M.terrasse … zk)');

 /* ---------- 5. Notüberlauf: «NÜ», Griff verschiebt ihn auf dem Rand ---------- */
 ok(await p.evaluate(()=>/>NÜ<\/text>/.test(document.querySelector('#svg').innerHTML)),'Notüberlauf mit «NÜ» beschriftet');
 const nu0=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0];return t.nue.p});
 {const q=await ctr('#svg [data-zknue] circle,#svg [data-t3$="|nue"] circle');ok(!!q,'NÜ-Griff im Plan');/* mod:terrasse3 Griff dort */
  const t=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0];return{v:t.nue.v}});
  await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move(q[0]+t.v[0]*60+20,q[1]-t.v[1]*60+15,{steps:6});await p.mouse.up();await p.waitForTimeout(400)}
 const nu1=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0];return{p:t.nue.p,on:t.outer.some(e=>{const u=[e.b[0]-e.a[0],e.b[1]-e.a[1]],L=Math.hypot(...u),d=Math.abs(((t.nue.p[0]-e.a[0])*u[1]-(t.nue.p[1]-e.a[1])*u[0])/L),s=((t.nue.p[0]-e.a[0])*u[0]+(t.nue.p[1]-e.a[1])*u[1])/L;return d<.005&&s>-.01&&s<L+.01})}});
 ok(Math.hypot(nu1.p[0]-nu0[0],nu1.p[1]-nu0[1])>.3&&nu1.on,'NÜ gezogen: verschoben ('+nu0.map(v=>v.toFixed(2))+' → '+nu1.p.map(v=>v.toFixed(2))+') und bleibt auf dem Rand');
 await p.screenshot({path:'/tmp/131-terrasse.png'});

 /* ---------- 6. Terrasse an der Kante ziehen: Fang an Wand, Mass eintippen ---------- */
 await p.evaluate(()=>{const C=CAD,M=C.M;M.walls.push({id:C.nid('W'),lv:'EG',a:[14,0],b:[16,0],type:'AW36'},{id:C.nid('W'),lv:'EG',a:[16,0],b:[16,3],type:'AW36'});C.commit()});
 await p.evaluate(id=>CAD.select(id),gt);await p.waitForTimeout(500);
 const grips=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-zkk]')].map(g=>{const r=g.getBoundingClientRect();return{k:g.dataset.zkk,x:r.left+r.width/2,y:r.top+r.height/2}}));
 ok(grips.length>=4,'gewählte Terrasse: Griff an jeder Kante ('+grips.length+')');
 const DB=`(t=>{const R=t.deckR;return[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))].map(v=>+v.toFixed(3))})`;
 const bx0=await p.evaluate(DB=>CAD.huelle.ana().terr.map(eval(DB))[0],DB);
 // Ostkante: Griff mit dem grössten x
 const ge=grips.slice().sort((a,b)=>b.x-a.x)[0];
 const tgt=await S([15.82,2]);
 await p.mouse.move(ge.x,ge.y);await p.mouse.down();await p.mouse.move((ge.x+tgt[0])/2,ge.y,{steps:4});await p.mouse.move(tgt[0]+4,ge.y,{steps:4});await p.waitForTimeout(200);
 ok(/Wand|Aussenkante/.test(await p.evaluate(()=>document.querySelector('#svg').innerHTML.match(/· (Wand|Aussenkante[^<]*)/)?.[0]||'')),'beim Ziehen: Fang an der Wand angezeigt');
 await p.screenshot({path:'/tmp/131-ziehen.png'});
 await p.mouse.up();await p.waitForTimeout(600);
 const bx1=await p.evaluate(DB=>CAD.huelle.ana().terr.map(eval(DB)),DB);
 console.log('  vorher '+JSON.stringify(bx0)+' nachher '+JSON.stringify(bx1)+' · '+(await ansage()).slice(0,90));
 ok(bx1.length===1&&Math.abs(bx1[0][2]-15.82)<.02,'Ostkante bis an die Wand gezogen (Fang an der Wandoberfläche, x = 15.82)');
 // Zahl am Griff anklicken und eintippen
 await p.waitForTimeout(300);
 const lab=await p.evaluate(()=>{const L=[...document.querySelectorAll('#svg [data-tx^="tk:"]')].map(t=>{const r=t.getBoundingClientRect();return{k:t.dataset.tx,x:r.left+r.width/2,y:r.top+r.height/2,v:t.textContent}});return L.sort((a,b)=>b.x-a.x)[0]});
 ok(!!lab,'Mass am Griff: '+(lab&&lab.v));
 await p.mouse.click(lab.x,lab.y);await p.waitForTimeout(300);
 ok(await p.evaluate(()=>document.activeElement&&document.activeElement.tagName==='INPUT'),'Klick auf das Mass öffnet das Feld');
 await p.keyboard.press('Control+A');await p.keyboard.type('5.5');await p.keyboard.press('Enter');await p.waitForTimeout(600);
 const bx2=await p.evaluate(DB=>CAD.huelle.ana().terr.map(eval(DB)),DB);
 ok(bx2.length===1&&Math.abs((bx2[0][2]-bx2[0][0])-5.5)<.02,'Breite eingetippt: 5.50 m '+JSON.stringify(bx2));
 await p.screenshot({path:'/tmp/131-gezogen.png'});

 /* ---------- 7. Durchklicken: Stütze auf der Terrasse ---------- */
 await p.evaluate(()=>{const C=CAD,M=C.M;M.store.stuetzen.push({id:'BS902',lv:'OG',p:[12.5,2.6],form:'eckig',b:.25,t:.25,rot:0,mat:'beton'});C.commit();C.select(null)});await p.waitForTimeout(500);
 {const q=await S([12.5,2.6]);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(450);
  ok(await p.evaluate(()=>CAD.sel==='BS902'),'Stütze auf der Terrasse: 1. Klick wählt die Stütze');
  await p.mouse.click(q[0],q[1]);await p.waitForTimeout(450);
  ok(await p.evaluate(id=>CAD.sel===id,gt),'2. Klick: die Terrasse')}

 /* ---------- 8. Loggia: DG darüber, OG-Wände an zwei Seiten ---------- */
 await p.evaluate(()=>{const C=CAD,M=C.M;M.store.stuetzen=M.store.stuetzen.filter(s=>!/^BS90/.test(s.id));const t=M.terrasse.find(e=>e.lv==='OG');if(t){delete t.ext;t.zk=[]}
  M.walls=M.walls.filter(w=>!(w.lv==='EG'&&(w.a[0]>=14||w.b[0]>15)));
  M.levels.push({id:'DG',name:'Dachgeschoss',z:5.6,h:2.8});const W=(lv,a,b)=>M.walls.push({id:C.nid('W'),lv,a,b,type:'AW36'});
  W('OG',[10,0],[14,0]);W('OG',[10,4],[14,4]);
  W('DG',[0,0],[14,0]);W('DG',[14,0],[14,8]);W('DG',[14,8],[0,8]);W('DG',[0,8],[0,0]);C.commit();C.setLevel('OG');C.renderPlan()});
 await p.waitForTimeout(800);
 const kl=await p.evaluate(()=>{const A=CAD.huelle.ana();return A.terr.filter(t=>t.hi.id==='OG').map(t=>CAD.zkKlass(t))});
 ok(kl.includes('Loggia'),'überdeckt und dreiseitig umschlossen: '+JSON.stringify(kl));
 ok(await p.evaluate(()=>/>Loggia<\/text>/.test(document.querySelector('#svg').innerHTML)),'Plan zeigt «Loggia» als Name');
 await p.screenshot({path:'/tmp/131-loggia.png'});

 /* ---------- 9. Treppe gedreht: Auswahl und Treppenloch drehen mit ---------- */
 await p.evaluate(()=>{const C=CAD,M=C.M;M.levels=M.levels.filter(l=>l.id!=='DG');M.walls=M.walls.filter(w=>w.lv!=='DG');M.rooms=M.rooms.filter(r=>r.lv!=='DG');const st=M.stairs[0],a=20*Math.PI/180;st.dir=[-Math.cos(a),-Math.sin(a)];C.commit();C.setLevel('EG');C.select(null);C.pv.cx=st.a[0]-1.5;C.pv.cy=st.a[1];C.pv.s=110;C.renderPlan()});
 await p.waitForTimeout(500);
 {const q=await p.evaluate(()=>{const C=CAD,st=C.M.stairs[0],G=C.STX.shape(st),x=G.at(G.tot*.3),w=[(x.l[0]+x.r[0])/2,(x.l[1]+x.r[1])/2],s=C.W2S(w),b=C.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]});
  await p.mouse.click(q[0],q[1]);await p.waitForTimeout(400)}
 const rot=await p.evaluate(()=>{const C=CAD,g=document.querySelector('#svg [data-id="S1"]');if(!g||C.sel!=='S1')return null;const P=[...g.querySelectorAll('polygon')].filter(e=>/dbeafe|0a84ff/.test(e.getAttribute('fill')||'')).map(e=>e.getAttribute('points').trim().split(/\s+/).map(t=>t.split(',').map(Number)));
  // gedreht: kein Vieleck der Auswahl ist ein achsparalleles Rechteck
  const ax=P.filter(q=>q.length===4&&q.every((a,i)=>{const b=q[(i+1)%4];return Math.abs(a[0]-b[0])<.5||Math.abs(a[1]-b[1])<.5}));return{n:P.length,ax:ax.length}});
 ok(rot&&rot.n>0&&rot.ax===0,'gedrehte Treppe gewählt: Auswahl folgt dem Lauf (nicht achsparallel) '+JSON.stringify(rot));
 const loch=await p.evaluate(()=>{const C=CAD,st=C.M.stairs[0];const H=C.STX.holes?C.STX.holes(st):[];const h=H.find(h=>h.poly);if(!h)return null;const P=h.poly;let bl=0,ang=0;
  for(let i=0;i<P.length;i++){const q=P[(i+1)%P.length],e=[q[0]-P[i][0],q[1]-P[i][1]],L=Math.hypot(...e);if(L>bl){bl=L;ang=Math.atan2(e[1],e[0])*180/Math.PI}}return{n:P.length,ang:+ang.toFixed(1)}});
 ok(loch&&Math.abs(Math.abs(loch.ang)%90)>5,'Treppenloch folgt dem gedrehten Lauf (mod/treppe3.js) '+JSON.stringify(loch));
 await p.screenshot({path:'/tmp/131-treppe.png'});
 }catch(e){console.log('FEHLER Ausnahme '+e.stack)}
 console.log('errs',errs);await zu()})();
