// mod:kontext3 (Christian 21.12.2026): Minileiste am Element (MV CO RO MM OF AR TR SL AL Löschen) neben dem Element, nicht über
// Element und Massen; kurzes Rechtsklick-Menü mit «Mehr …»; Verschieben mit getipptem Abstand; Versatz mit Abstand; Reihe für Fenster;
// Türwinkel-Griff/Eintippen und «Winkel übernehmen»; Blockrahmen in der Aussenwand; Auswahlmass Hebeschiebefenster nicht über Kote.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const S=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.x+s[0],r.y+s[1]]},q);
 const frei=w=>ev(w=>{for(const f of [.15,.25,.35,.45,.55,.65,.75,.85]){const q=[w.a[0]*(1-f)+w.b[0]*f,w.a[1]*(1-f)+w.b[1]*f];if(!CAD.kontext.openAt(q))return q}},w);
 // Überlappung Leiste ↔ Auswahlmasse / Texte / gewählte Wand
 const ueber=()=>ev(()=>{const b=document.getElementById('fxbar').getBoundingClientRect(),o=[];
  for(const e of document.querySelectorAll('#svg [data-ed], #svg text:not([data-awl] text)')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.right>b.left&&r.left<b.right&&r.bottom>b.top&&r.top<b.bottom)o.push(e.textContent.trim().slice(0,20))}return o});

 /* ---------- 1. Minileiste an der Wand ---------- */
 const w=await ev(()=>{const w=CAD.M.walls.find(w=>w.lv===CAD.M.cur&&w.id==='W5')||CAD.M.walls.filter(w=>w.lv===CAD.M.cur&&!/^AW/.test(w.type))[0];return{id:w.id,a:w.a,b:w.b}});
 const P=await frei(w);let c=await S(P);await p.mouse.click(c[0],c[1]);await p.waitForTimeout(300);
 ok(await ev(id=>CAD.sel===id,w.id),'Wand angeklickt');
 const bar=await ev(()=>{const d=document.getElementById('fxbar');if(!d)return null;const cs=getComputedStyle(d);return{fix:cs.position==='fixed',vis:cs.visibility,pen:+d.dataset.pen,titles:[...d.querySelectorAll('button')].map(b=>b.title),h:d.getBoundingClientRect().height}});
 ok(bar&&bar.fix&&bar.vis==='visible','Minileiste schwebt am Element');
 ok(bar.h<80,'zwei Zeilen, kompakt ('+bar.h+' px)');
 for(const k of ['(MV)','(CO)','(RO)','(MM)','(OF)','(AR)','(TR)','(SL)','(AL)','Löschen'])ok(bar.titles.some(t=>t.includes(k)),'Knopf mit Tooltip '+k);
 ok(bar.pen===0,'Leiste liegt nicht über der Wand');
 let ov=await ueber();ok(!ov.length,'Leiste nicht über Massen/Beschriftungen '+JSON.stringify(ov));
 ok(await ev(()=>![...document.querySelectorAll('#props p.ttl')].some(x=>x.textContent.trim()==='Bearbeiten')),'Feld «Bearbeiten» im Seitenpanel nicht mehr doppelt');
 await p.screenshot({path:'/tmp/kontext3-leiste.png'});

 /* ---------- 2. Rechtsklick kurz, Rest unter «Mehr …» ---------- */
 const P2=await ev(w=>{for(const f of [.7,.8,.6,.9]){const q=[w.a[0]*(1-f)+w.b[0]*f,w.a[1]*(1-f)+w.b[1]*f];if(!CAD.kontext.openAt(q))return q}},w);
 c=await S(P2);await p.mouse.click(c[0],c[1],{button:'right'});await p.waitForTimeout(250);
 const mi=await ev(()=>[...document.querySelectorAll('#kxMenu .it')].map(x=>x.textContent.trim()));
 console.log(mi);ok(mi.some(t=>t.startsWith('Mehr'))&&!mi.some(t=>/Spiegeln ↕|Abbruch \(Stück\)|^Eigenschaften$/.test(t)),'Rechtsklick-Menü gekürzt ('+mi.length+' Einträge) mit «Mehr …»');
 await p.screenshot({path:'/tmp/kontext3-menu.png'});
 await p.click('#kxMenu .it:has-text("Mehr")');await p.waitForTimeout(150);
 const mi2=await ev(()=>[...document.querySelectorAll('#kxMenu .it')].map(x=>x.textContent.trim()));
 ok(mi2.some(t=>/Spiegeln ↕/.test(t))&&mi2.some(t=>/Abbruch \(Stück\)/.test(t)),'«Mehr …» enthält den Rest (Spiegeln ↕, Abbruch Stück, Eigenschaften)');
 await p.keyboard.press('Escape');

 /* ---------- 3. Verschieben mit getipptem Abstand (MV) ---------- */
 c=await S(P);await p.mouse.click(c[0],c[1]);await p.waitForTimeout(250);
 const a0=await ev(id=>CAD.findAny(id).a.slice(),w.id);
 await p.click('#fxbar [data-k3="mv"]');await p.waitForTimeout(100);
 await p.mouse.move(c[0]+15,c[1]-40,{steps:3});await p.mouse.move(c[0]+3,c[1]-90,{steps:3});
 await p.keyboard.type('1.5');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 const a1=await ev(id=>CAD.findAny(id).a.slice(),w.id);
 ok(Math.abs(a1[0]-a0[0])<1e-6&&Math.abs(a1[1]-a0[1]-1.5)<1e-6,'MV: 1.50 m nach Norden (Richtung Maus) '+JSON.stringify([a0,a1]));
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);

 /* ---------- 4. Versetzen mit Abstand (OF) ---------- */
 c=await S(P);await p.mouse.click(c[0],c[1]);await p.waitForTimeout(250);
 const n0=await ev(()=>CAD.M.walls.length);
 await p.click('#fxbar [data-fx="versatz"]');await p.fill('#fx_d','80');await p.waitForTimeout(100);console.log('FX',await ev(()=>JSON.stringify([CAD.fang.FX,CAD.sel,document.getElementById('ans').textContent])));
 let s2=null;for(const dy of [-1.2,-2,1.2,2,-3]){const q=await S([P[0],P[1]+dy]);if(await ev(([x,y])=>{const e=document.elementFromPoint(x,y);return !!e&&!e.closest('#fxbar')&&!!e.closest('#svg')},q)){s2=q;break}}await p.mouse.click(s2[0],s2[1]);await p.waitForTimeout(300);
 console.log('n0',n0,await ev(()=>document.getElementById('ans').textContent));const nw=await ev(()=>{const w=CAD.M.walls[CAD.M.walls.length-1];return{n:CAD.M.walls.length,a:w.a,b:w.b}});
 ok(nw.n===n0+1&&Math.abs(Math.abs(nw.a[1]-w.a[1])-.8)<1e-6,'OF: Kopie im Abstand 0.80 m '+JSON.stringify(nw));
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);

 /* ---------- 5. Reihe für ein Fenster (AR) ---------- */
 await ev(()=>{CAD.select(null)});
 const fw=await ev(()=>{const o=CAD.M.open.find(o=>o.id==='F6');const w=CAD.M.walls.find(x=>x.id===o.wall);CAD.joints();const I=CAD.info(w);return{q:CAD.pt(I,o.t,0),n:CAD.M.open.length}});
 c=await S(fw.q);await p.mouse.click(c[0],c[1]);await p.waitForTimeout(250);
 ok(await ev(()=>CAD.sel==='F6'),'Fenster angeklickt');
 ok(await ev(()=>!!document.querySelector('#fxbar [data-k3="arop"]')),'Leiste beim Fenster: Reihe der Wand entlang');
 await p.click('#fxbar [data-k3="arop"]');await p.fill('#fx_n','1');await p.fill('#fx_a','100');await p.press('#fx_a','Enter');await p.waitForTimeout(250);
 const fn=await ev(()=>CAD.M.open.length);console.log('AR',fw.n,await ev(()=>document.getElementById('ans').textContent));ok(fn===fw.n+1,'AR: Fenster-Kopie im Abstand 1.00 m ('+fn+')');
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);

 /* ---------- 6. Türwinkel: Griff ziehen und «Winkel übernehmen» ---------- */
 await ev(()=>{CAD.select(null);CAD.setScale&&CAD.setScale(50)});
 // Tür T3 (Innenwand): Wand schräg davor, damit das Blatt anschlägt
 const D=await ev(()=>{const o=CAD.M.open.find(o=>o.id==='T3');const w=CAD.M.walls.find(x=>x.id===o.wall);CAD.joints();const I=CAD.info(w);const sg=o.swing==='out'?-1:1;
  const hs=o.hinge==='r'?o.t+o.w/2:o.t-o.w/2,os=o.hinge==='r'?o.t-o.w/2:o.t+o.w/2;
  const h=CAD.pt(I,hs,sg*I.T/2),far=CAD.pt(I,os+(os>hs?.25:-.25),sg*(I.T/2+.55)),far2=CAD.pt(I,hs+(os>hs?1.6:-1.6),sg*(I.T/2+.55));
  const dd=sg*(I.T/2+o.w*Math.sin(70*Math.PI/180)+.07);const nw=CAD.addWall(CAD.M.cur,CAD.pt(I,Math.min(hs,os)-.3,dd),CAD.pt(I,Math.max(hs,os)+.3,dd),'IW15');CAD.commit();
  return{id:o.id,lim:CAD.masse2.doorLimit(o),nw:nw.id}});
 console.log('Türanschlag',D);ok(D.lim<89.5,'Tür schlägt an die schräge Wand: '+D.lim+'°');
 ok(await ev(id=>CAD.checks?true:true,D.id),'');
 const warn=()=>ev(id=>{const L=[];for(const f of CAD.HOOKS.checks){try{L.push(...(f()||[]))}catch(e){}}return L.filter(x=>x[2]===id&&/schlägt an/.test(x[1])).length},D.id);
 ok(await warn()===1,'Warnung «Türblatt schlägt an» (Büroregel 90°)');
 const tq=await ev(id=>{const o=CAD.findAny(id),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.info(w);return CAD.pt(I,o.t,0)},D.id);
 const ts=await S(tq);await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=Math.max(CAD.pv.s,140);CAD.renderPlan()},tq);
 const ts2=await S(tq);await p.mouse.click(ts2[0],ts2[1]);await p.waitForTimeout(250);
 ok(await ev(id=>CAD.sel===id,D.id),'Tür angeklickt');
 ok(await ev(()=>!!document.querySelector('#svg [data-k3ang]')&&!!document.querySelector('#svg [data-k3angt]')),'Griff am Türblatt und Winkel zum Antippen');
 await p.screenshot({path:'/tmp/kontext3-tuer.png'});
 ok(await ev(()=>!!document.querySelector('#props [data-k3fix="ang"]')),'Schnellkorrektur «Winkel übernehmen» in der Warnung');
 await p.click('#props [data-k3fix="ang"]');await p.waitForTimeout(200);
 ok(await warn()===0,'Winkel übernommen: keine Warnung mehr');
 // Griff ziehen auf ca. 45°
 const g=await ev(()=>{const r=document.querySelector('#svg [data-k3ang] circle').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 const hg=await ev(id=>{const o=CAD.findAny(id),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.info(w),sg=o.swing==='out'?-1:1,hs=o.hinge==='r'?o.t+o.w/2:o.t-o.w/2,os=o.hinge==='r'?o.t-o.w/2:o.t+o.w/2;
  const h=CAD.pt(I,hs,sg>0?I.d[0]:I.d[I.ly.length]),cd=os>hs?I.u:[-I.u[0],-I.u[1]],ld=[I.n[0]*sg,I.n[1]*sg],a=45*Math.PI/180,q=[h[0]+o.w*(cd[0]*Math.cos(a)+ld[0]*Math.sin(a)),h[1]+o.w*(cd[1]*Math.cos(a)+ld[1]*Math.sin(a))];
  const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.x+s[0],r.y+s[1]]},D.id);
 await p.mouse.move(g[0],g[1]);await p.mouse.down();await p.mouse.move((g[0]+hg[0])/2,(g[1]+hg[1])/2,{steps:3});await p.mouse.move(hg[0],hg[1],{steps:3});await p.mouse.up();await p.waitForTimeout(200);
 const ang=await ev(id=>CAD.findAny(id).ang,D.id);ok(Math.abs(ang-45)<=2,'Griff gezogen: Öffnungswinkel '+ang+'°');
 await ev(id=>{CAD.del(id,true);CAD.commit()},D.nw);

 /* ---------- 7. Blockrahmen Aussentür ---------- */
 await ev(()=>{CAD.select(null);CAD.setScale(50);CAD.renderPlan()});
 ok(await ev(()=>!!document.querySelector('#svg [data-k3block] [data-k3="blockrahmen"]')),'1:50: Eingangstür mit Blockrahmen');
 ok(await ev(()=>{const g=document.querySelector('#svg [data-id="T1"][data-k3block]');return !!g&&!g.querySelector('[data-d50="zarge"]')}),'kein Zargenprofil an der Aussentür');
 // Christian 26.12.2026: «Blockrahmen so dick wie Türe nich dicker»
 const dk=await ev(()=>{const g=document.querySelector('#svg [data-id="T1"][data-k3block]'),o=CAD.findAny('T1'),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.info(w),L=CAD.leibO(o),pt=e=>e.getAttribute('points').trim().split(/\s+/).map(q=>q.split(',').map(Number)),A=CAD.W2S([0,0]),B=CAD.W2S(I.n),n=[B[0]-A[0],B[1]-A[1]],l2=n[0]**2+n[1]**2,d=pt(g.querySelector('[data-k3="blockrahmen"]')).map(q=>(q[0]*n[0]+q[1]*n[1])/l2),b=pt(g.querySelector('[data-ft="blatt"]'));return{rahmen:Math.max(...d)-Math.min(...d),blatt:Math.hypot(b[1][0]-b[2][0],b[1][1]-b[2][1])/Math.sqrt(l2),leib:L?Math.abs(L.d0-L.f0):null}});
 ok(Math.abs(dk.rahmen-dk.blatt)<.003&&(dk.leib==null||Math.abs(dk.leib-dk.blatt)<.003),'Blockrahmen so dick wie das Türblatt '+JSON.stringify(dk));
 ok(await ev(()=>{const o=CAD.M.open.find(o=>o.id==='T2');const g=document.querySelector('#svg g[data-id="T2"]');return !!g&&!g.hasAttribute('data-k3block')}),'Innentür behält die Zarge');
 const tq1=await ev(()=>{const o=CAD.M.open.find(o=>o.id==='T1'),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.info(w);return CAD.pt(I,o.t,0)});
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y+.4;CAD.pv.s=150;CAD.renderPlan()},tq1);await p.waitForTimeout(150);
 await p.screenshot({path:'/tmp/kontext3-block50.png'});
 await ev(()=>{CAD.setScale(20);CAD.renderPlan()});
 ok(await ev(()=>!!document.querySelector('#svg [data-k3block]')),'1:20: Blockrahmen');
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y+.3;CAD.pv.s=420;CAD.renderPlan()},tq1);await p.waitForTimeout(150);
 await p.screenshot({path:'/tmp/kontext3-block20.png'});

 /* ---------- 7b. schräge Wand 1:100: Leiste daneben, nicht darüber ---------- */
 await ev(()=>{CAD.setScale(100);CAD.select(null)});
 const sw=await ev(()=>{const a=[12,1],A=23*Math.PI/180,b=[12+6*Math.cos(A),1+6*Math.sin(A)];const w=CAD.addWall(CAD.M.cur,a,b,CAD.wtype);CAD.commit();CAD.pv.cx=14.5;CAD.pv.cy=2.5;CAD.pv.s=45;CAD.renderPlan();return{id:w.id,a,b}});
 const sq=await S([sw.a[0]*.6+sw.b[0]*.4,sw.a[1]*.6+sw.b[1]*.4]);await p.mouse.click(sq[0],sq[1]);await p.waitForTimeout(300);
 ok(await ev(id=>CAD.sel===id,sw.id),'schräge Wand angeklickt');
 ok(await ev(()=>+document.getElementById('fxbar').dataset.pen===0),'1:100 schräg: Leiste nicht über der Wand');
 ov=await ueber();ok(!ov.length,'1:100 schräg: Leiste nicht über Massen '+JSON.stringify(ov));
 await p.screenshot({path:'/tmp/kontext3-schraeg100.png'});
 await p.mouse.click(sq[0],sq[1],{button:'right'});await p.waitForTimeout(200);
 ok(await ev(()=>getComputedStyle(document.getElementById('fxbar')).visibility==='hidden'),'Rechtsklick-Menü offen: Leiste weg');
 await p.keyboard.press('Escape');await ev(id=>{CAD.select(null);CAD.del(id,true);CAD.commit()},sw.id);

 /* ---------- 8. Hebeschiebefenster: Auswahlmass nicht über der Kote ---------- */
 await ev(()=>{CAD.setScale(50);CAD.renderPlan()});
 const hq=await ev(()=>{const o=CAD.M.open.find(o=>o.id==='F1'),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.info(w);return CAD.pt(I,o.t,0)});
 await ev(([x,y])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=110;CAD.renderPlan()},hq);await p.waitForTimeout(150);
 const hs=await S(hq);await p.mouse.click(hs[0],hs[1]);await p.waitForTimeout(600);
 ok(await ev(()=>CAD.sel==='F1'),'Hebeschiebefenster angeklickt');
 const lap=await ev(()=>{const out=[];const T=[...document.querySelectorAll('#svg text')].filter(t=>!t.closest('[data-ed]')&&t.textContent.trim());
  for(const g of document.querySelectorAll('#svg [data-ed]')){const r=g.getBoundingClientRect();for(const t of T){const q=t.getBoundingClientRect();if(q.width&&q.right>r.left&&q.left<r.right&&q.bottom>r.top&&q.top<r.bottom)out.push(g.dataset.ed+'/'+t.textContent.trim())}}return out});
 ok(!lap.length,'1:50: kein Auswahlmass über einer Beschriftung '+JSON.stringify(lap));
 ov=await ueber();ok(!ov.length,'Leiste nicht über Beschriftungen '+JSON.stringify(ov));
 await p.screenshot({path:'/tmp/kontext3-hs50.png'});
 await ev(()=>{CAD.setScale(100);CAD.renderPlan();CAD.refresh()});await p.waitForTimeout(500);
 const lap2=await ev(()=>{const out=[];const T=[...document.querySelectorAll('#svg text')].filter(t=>!t.closest('[data-ed]')&&t.textContent.trim());
  for(const g of document.querySelectorAll('#svg [data-ed]')){const r=g.getBoundingClientRect();for(const t of T){const q=t.getBoundingClientRect();if(q.width&&q.right>r.left&&q.left<r.right&&q.bottom>r.top&&q.top<r.bottom)out.push(g.dataset.ed+'/'+t.textContent.trim())}}return out});
 ok(!lap2.length,'1:100: kein Auswahlmass über einer Beschriftung '+JSON.stringify(lap2));
 await p.screenshot({path:'/tmp/kontext3-hs100.png'});
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
