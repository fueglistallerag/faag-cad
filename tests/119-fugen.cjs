// Fugenplan Unterlagsboden (mod/fugen.js): Beispielhaus EG + Anbau Ost (L-Raum) + Anbau Nord (Halle 9.7 m lang), Dusche bodeneben.
// Prüft: Fuge in jeder Türöffnung, L-Raum geteilt, langer Raum geteilt, alle Felder in den Grenzen (Standard Anhydrit mit Bodenheizung
// 40 m², 8 m, 1:1.5), Aussparung Dusche, Rechtsklick «Zement» ändert die Teilung (30 m², 6 m), Fuge ziehen bleibt erhalten, Ctrl+Z.
// Ausbau (Christian 19.12.2026): Raum mit schrägen Wänden (Trapez, 45°-Ecke, einspringende Ecke an schräger Kante) geteilt ohne Zwickel,
// Fuge hinzufügen/ziehen dort; Randstreifen um Stütze und Schacht; Badewanne Aussparung ↔ UB durchlaufend (Wannenträger).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);const warte=(f,a)=>p.waitForFunction(f,a,{timeout:15000});
await ev(()=>{const C=CAD;
 // Anbau Ost: L-Raum «Atelier» und Raum «Lager»
 C.addWall('EG',[10,0],[17,0],'AW36');C.addWall('EG',[17,0],[17,8],'AW36');C.addWall('EG',[17,8],[10,8],'AW36');C.addWall('EG',[10,5],[14,5],'IW15');C.addWall('EG',[14,5],[14,8],'IW15');
 // Anbau Nord: Halle
 C.addWall('EG',[0,8],[0,12.5],'AW36');C.addWall('EG',[0,12.5],[10,12.5],'AW36');C.addWall('EG',[10,12.5],[10,8],'AW36');
 C.commit();C.joints();
 const t=C.WT.IW15.layers.reduce((s,l)=>s+l[1],0)/2,a=C.WT.AW36.layers.reduce((s,l)=>s+l[1],0)/2;
 C.M.rooms.push({id:C.nid('R'),lv:'EG',name:'Atelier',nutz:'Arbeiten',poly:[[10+a,a],[17-a,a],[17-a,8-a],[14+t,8-a],[14+t,5-t],[10+a,5-t]]});
 C.M.rooms.push({id:C.nid('R'),lv:'EG',name:'Halle',nutz:'Wohnen',poly:[[a,8+a],[10-a,8+a],[10-a,12.5-a],[a,12.5-a]]});
 const r4=C.M.rooms.find(r=>r.name==='Dusche/WC'),b=r4.poly;const x1=Math.max(...b.map(q=>q[0])),y1=Math.max(...b.map(q=>q[1]));
 C.M.symb.push({id:C.nid('ZS'),lv:'EG',s:'dusche',p:[x1-.45,y1-.45],rot:0,mir:false});
 C.commit()});
// Fugenplan EG links im Baum öffnen (echter Klick)
await p.click('[data-pb="fuv:EG"]');
await warte(()=>CAD.viewMode==='fu'&&!!document.querySelector('#svg [data-fu="EG"]'));
await p.screenshot({path:'/tmp/fugen-ergebnis.png'});
{const pv0=await ev(()=>{const v={...CAD.pv};CAD.pv.s*=2.2;CAD.pv.cx=5;CAD.pv.cy=6;CAD.renderPlan();return v});await p.screenshot({path:'/tmp/fugen-zoom.png'});await ev(v=>{Object.assign(CAD.pv,v);CAD.renderPlan()},pv0)}
let r=await ev(()=>{const C=CAD,P=C.FU.levelPlan('EG'),R=n=>P.R.find(x=>x.r.name===n);
 const doors=C.M.open.filter(o=>o.kind==='tuer'&&(C.M.walls.find(w=>w.id===o.wall)||{}).lv==='EG').map(o=>o.id);
 const all=P.R.filter(x=>!x.ohne).flatMap(x=>x.FF.F.map(f=>({n:x.r.name,A:f.A,w:f.w,h:f.h,rect:f.rect,bad:f.bad})));
 return{doors,dj:[...document.querySelectorAll('#svg [data-fudoor]')].map(e=>e.dataset.fudoor),L:R('Atelier').FF.F.length,Lc:R('Atelier').cuts,H:R('Halle').FF.F.length,
  all,du:document.querySelectorAll('#svg [data-fuauss="dusche"]').length,duR:R('Dusche/WC').ax.length,nF:P.nF,leg:!!document.querySelector('#svg [data-fulegende]'),
  legT:(document.querySelector('#svg [data-fulegende]')||{}).textContent,rand:document.querySelectorAll('#svg [data-furand]').length,fL:P.fugL,rL:P.randL}});
console.log(JSON.stringify({doors:r.doors,dj:r.dj,L:r.L,H:r.H,nF:r.nF,fL:r.fL,rL:r.rL}));const r0nF=r.nF;
ok(r.doors.length>=5&&r.doors.every(d=>r.dj.includes(d)),'Fuge in jeder Türöffnung ('+r.dj.length+' von '+r.doors.length+')');
ok(r.L>=2&&r.Lc.length>=1,'L-Raum an der einspringenden Ecke geteilt ('+r.L+' Felder)');
ok(r.H>=2,'Halle 9.7 m lang geteilt ('+r.H+' Felder)');
// Räume bis 12 m² bleiben ganz (Christian 26.12.2026), das Seitenverhältnis ist dort nur ein Hinweis
const zuviel=r.all.filter(f=>f.A>40.005||Math.max(f.w,f.h)>8.005||(f.A>12&&(Math.max(f.w,f.h)/Math.min(f.w,f.h)>1.555||!f.rect))||f.bad.length);
ok(r.all.length>=8&&!zuviel.length,'Anhydrit: alle '+r.all.length+' Felder ≤ 40 m², ≤ 8 m, über 12 m² ≤ 1:1.5 und rechteckig '+JSON.stringify(zuviel));
ok(r.du===1&&r.duR===1,'Dusche bodeneben: Aussparung schraffiert');
ok(r.leg&&/SIA 251:2008/.test(r.legT)&&/Anhydrit-UB \(Calciumsulfat\) mit Bodenheizung/.test(r.legT)&&/Feld max. 40 m², Seite max. 8 m, Seitenverhältnis max. 1:1.5/.test(r.legT)&&/Randdämmstreifen min. 8 mm/.test(r.legT)&&r.rand>20,'Legende (Fugen, Randstreifen, Aussparung, Grundlage) und Randstreifen');
ok(await ev(()=>!!document.querySelector('[data-fuprops]')&&/Bewegungsfugen/.test(document.querySelector('[data-fuprops]').textContent)),'rechts Übersicht mit Laufmetern');
ok(await ev(()=>CAD.M.fugen.ub==='a'&&/Anhydrit/.test(document.querySelector('[data-fuprops]').textContent)),'Standard Anhydrit (auch rechts in der Übersicht)');
// Rechtsklick in den Plan › «Unterlagsboden: Zement»
const bx=await p.locator('#svg').boundingBox();
const scr=async w=>{const q=await ev(w=>CAD.W2S(w),w);return[bx.x+q[0],bx.y+q[1]]};
let q=await scr([12,2]);await p.mouse.click(q[0],q[1],{button:'right'});
await warte(()=>!!document.querySelector('#fuMenu'));
await p.click('#fuMenu .it:has-text("Unterlagsboden: Zement")');
await warte(()=>CAD.M.fugen&&CAD.M.fugen.ub==='z'&&/Zement-UB mit Bodenheizung/.test((document.querySelector('#svg [data-fulegende]')||{}).textContent||''));
r=await ev(()=>{const P=CAD.FU.levelPlan('EG'),all=P.R.filter(x=>!x.ohne&&!x.sl).flatMap(x=>x.FF.F);return{nF:P.nF,L:P.R.find(x=>x.r.name==='Atelier').FF.F.length,
 bad:all.filter(f=>f.A>12&&(f.A>30.005||Math.max(f.w,f.h)>6.005)).length}});
ok(r.L>=3&&r.nF>r0nF&&r.bad===0,'Zement: Teilung feiner (Atelier '+r.L+' Felder, total '+r.nF+' statt '+r0nF+'), alle ≤ 30 m², ≤ 6 m');
// Fuge in der Halle ziehen (0.5 m nach Osten)
const H0=await ev(()=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.name==='Halle');const i=x.cuts.findIndex(c=>c.a==='x');return{id:x.r.id,i,c:x.cuts[i].c,s:CAD.pv.s}});
const el=p.locator(`#svg [data-fucut="${H0.id}:${H0.i}"]`);const bb=await el.boundingBox();
await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+H0.s*.25,bb.y+bb.height/2,{steps:4});await p.mouse.move(bb.x+bb.width/2+H0.s*.5,bb.y+bb.height/2,{steps:4});await p.mouse.up();
await warte(id=>CAD.M.fugen.rooms[id]&&CAD.M.fugen.rooms[id].cuts.length>0,H0.id);
r=await ev(id=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.id===id);return x.cuts.filter(c=>c.a==='x').map(c=>c.c)},H0.id);
ok(r.some(c=>Math.abs(c-(H0.c+.5))<.06),'Fuge um 0.50 m gezogen ('+H0.c.toFixed(2)+' → '+r.map(c=>c.toFixed(2))+')');
// bleibt erhalten: Bodenheizung umstellen (Rechtsklick), Grundriss und zurück
q=await scr([12,2]);await p.mouse.click(q[0],q[1],{button:'right'});await warte(()=>!!document.querySelector('#fuMenu'));
await p.click('#fuMenu .it:has-text("Bodenheizung: nein")');await warte(()=>CAD.M.fugen.bh===false);
await p.click('[data-pb="l:EG"]');await warte(()=>CAD.viewMode==='plan');
await p.click('[data-pb="fuv:EG"]');await warte(()=>CAD.viewMode==='fu'&&!!document.querySelector('#svg [data-fu="EG"]'));
r=await ev(id=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.id===id);return{man:x.man,c:x.cuts.filter(c=>c.a==='x').map(c=>c.c)}},H0.id);
ok(r.man&&r.c.some(c=>Math.abs(c-(H0.c+.5))<.06),'verschobene Fuge bleibt nach Umstellen und Ansichtswechsel');
// Ctrl+Z: Bodenheizung zurück, dann Fuge zurück
await p.mouse.move(bx.x+300,bx.y+300);
await p.keyboard.press('Control+z');await warte(()=>CAD.M.fugen.bh===true);
await p.keyboard.press('Control+z');await warte(id=>!CAD.M.fugen.rooms[id],H0.id);
r=await ev(id=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.id===id);return x.cuts.filter(c=>c.a==='x').map(c=>c.c)},H0.id);
ok(r.some(c=>Math.abs(c-H0.c)<.01),'Ctrl+Z holt die Fuge zurück ('+r.map(c=>c.toFixed(2))+')');
// Fuge löschen per Rechtsklick → Prüfmeldung, Schnellkorrektur rechts
{const H1=await ev(()=>{const x=CAD.FU.levelPlan('EG').R.find(x=>x.r.name==='Halle');return{id:x.r.id,i:x.cuts.findIndex(c=>c.a==='x')}});
 const b2=await p.locator(`#svg [data-fucut="${H1.id}:${H1.i}"]`).boundingBox();await p.mouse.click(b2.x+b2.width/2,b2.y+b2.height/2,{button:'right'});await warte(()=>!!document.querySelector('#fuMenu'));
 await p.click('#fuMenu .it:has-text("Fuge löschen")');await warte(id=>!!CAD.M.fugen.rooms[id],H1.id);
 r=await ev(()=>({bad:document.querySelectorAll('#svg [data-fubad]').length,chk:CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(x=>/Fugenplan/.test(x[1])).map(x=>x[1])}));
 ok(r.bad>=1&&r.chk.length>=1,'Fuge gelöscht: Feld rot markiert, Prüfmeldung «'+(r.chk[0]||'')+'»');
 await p.click('[data-fua="auto"]');await warte(id=>!CAD.M.fugen.rooms[id]&&!document.querySelector('#svg [data-fubad]'),H1.id);ok(true,'Schnellkorrektur «Automatisch neu einteilen»')}
// Mengen BKP 281.0
r=await ev(()=>{const rows=[];for(const f of CAD.HOOKS.mengenRows||[])f((bkp,t,ort,m,u)=>rows.push([bkp,t,m,u]));return rows.filter(x=>x[0]==='281.0')});
ok(r.length>=2&&r.every(x=>x[2]>0&&x[3]==='m'),'Mengen BKP 281.0: Laufmeter Fugen und Randstreifen');
// aufs Planblatt
r=await ev(()=>Object.keys(CAD.HOOKS.views).includes('fu')&&CAD.HOOKS.views.fu.list().map(x=>x[0]));
ok(Array.isArray(r)&&r.includes('fu:EG')&&r.includes('fu:OG'),'Fugenpläne in der Liste «Ansicht platzieren»');
// aufs Planblatt setzen (neues Blatt, «Ansicht platzieren»)
await p.click('[data-pb="p+:"]');await warte(()=>CAD.viewMode==='layout'&&!!document.querySelector('#lvadd'));
await p.selectOption('#lvadd','fu:EG');await p.click('[data-la="vadd"]');
await warte(()=>!!document.querySelector('#svg [data-fu="EG"] [data-fulegende]'));
r=await ev(()=>{const S=CAD.M.sheets.find(s=>s.id===CAD.M.curSheet)||CAD.M.sheets[CAD.M.sheets.length-1];return{v:S.vps.map(v=>[v.v,v.sc]),cuts:document.querySelectorAll('#svg [data-fucutv]').length}});
console.log(JSON.stringify(r));ok(r.v.some(v=>v[0]==='fu:EG'&&v[1]===50)&&r.cuts>=3,'Fugenplan EG 1:50 auf dem Planblatt mit Fugen und Legende');
await p.screenshot({path:'/tmp/fugen-ende.png'});
console.log(fehler.length?'FEHLER: '+fehler.join(' / '):'errs '+JSON.stringify(errs));await zu()})();
