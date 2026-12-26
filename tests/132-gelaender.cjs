// Test 132 (mod:gelaender): nie automatisch ein Geländer, Prüfung SIA 358 mit Schnellkorrektur, Werkzeug Geländer (Kante, ganze Kante,
// je Kante nur eines), Art/Montage, Brüstung → nur Rest, Dachrand nicht entlang der Fassade darüber, Terrasse schräg ohne Abtreppung,
// alte Auto-Geländer weg, Stütze bis UK Terrassenplatte, Kragplatte unter auskragendem Geschoss, Sektionaltor (Einbautiefe, Kollision).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
p.setDefaultTimeout(60000);
const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t),W=ms=>p.waitForTimeout(ms);
const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const cmd=async q=>{await p.fill('#cmd',q);await p.press('#cmd','Enter');await W(400);return p.textContent('#ans')};
const chk=re=>p.evaluate(r=>CAD.CHK.filter(c=>new RegExp(r).test(c[1])).map(c=>({s:c[0],t:c[1],id:c[2]})),re.source);
const GL=()=>p.evaluate(()=>(CAD.M.gelaender||[]).map(g=>({id:g.id,a:g.a,b:g.b,art:g.art,mont:g.mont})));
try{
// 1) EG-Anbau mit schräger Ostkante zeichnen (Wand-Werkzeug, echte Klicks) → Terrasse im OG
await p.click('[data-pb="l:EG"]');await W(200);await view(12,2.5,45);
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.click('.tpl[data-wt="AW36"]').catch(()=>{});
for(const q of [[10,0],[14,0],[15,5],[10,5]])await p.mouse.click(...await S(q));
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(500);
let r=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0];return t&&{n:C.huelle.ana().terr.length,rand:t.s.rand,gl:(C.M.gelaender||[]).length,area:t.area}});
console.log('  Terrasse',JSON.stringify(r));
ok(r&&r.n===1,'Terrasse über dem Anbau');ok(r&&r.rand==='dachrand','Rand-Standard: Dachrand (Blende), kein Geländer');ok(r&&r.gl===0,'kein automatisches Geländer');
let c=await chk(/Rand ohne Absturzsicherung/);ok(c.length===1&&c[0].s==='f','Prüfung SIA 358: Fehler «Rand ohne Absturzsicherung» ('+(c[0]&&c[0].t)+')');
// 2) Terrasse: genaue Ränder, schräge Kante ohne Abtreppung
const gp=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],g=C.gelP(t);const ang=L=>L.map((q,i)=>{const b=L[(i+1)%L.length];return Math.atan2(b[1]-q[1],b[0]-q[0])*180/Math.PI});
 return{deck:g.deck.map(L=>L.length),par:g.par.map(L=>L.length),schraeg:g.set.some(L=>ang(L).some(a=>Math.abs(Math.abs(a)%90)>5&&Math.abs(Math.abs(a)%90)<85)),free:g.free.map(e=>+e.L.toFixed(2)),hA:g.free.map(e=>+e.hA.toFixed(2))}});
console.log('  Polygone',JSON.stringify(gp));
ok(gp.deck.length===1&&gp.deck[0]<=8,'Terrassenfläche ein Polygon mit wenigen Ecken (keine Treppenstufen): '+gp.deck);
ok(gp.schraeg,'schräge Kante bleibt schräg');ok(gp.free.length===3,'drei freie Kanten (Süd, Ost schräg, Nord): '+gp.free);
ok(gp.hA.every(h=>h>2.5),'Absturzhöhe aus Terrain: '+gp.hA);
await p.click('[data-pb="l:OG"]');await W(300);await view(12.5,2.5,60);
const clipOk=await p.evaluate(()=>{const cp=[...document.querySelectorAll('#svg clipPath[id^="hucl_"] path')];return cp.length&&cp[0].getAttribute('d').split('L').length<=10});
ok(clipOk,'Plattenteilung am schrägen Rand geschnitten (genaues Polygon als Clip)');
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-glof]')),'ungeschützte Kanten rot gestrichelt im Plan');
await p.screenshot({path:'/tmp/cadtest-132a.png'});
// 3) Schnellkorrektur über die Marke im Plan
const mk=await p.evaluate(()=>{const m=document.querySelector('#svg [data-hgm^="GT"] circle');if(!m)return null;const r=m.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});
ok(!!mk,'Prüfmarke an der Terrasse');
if(mk){await p.mouse.click(mk[0],mk[1]);await W(400);const b=p.locator('#hgpop button',{hasText:'Geländer setzen'});ok(await b.count()>0,'Schnellkorrektur «Geländer setzen» angeboten');if(await b.count())await b.first().click();await W(500)}
let g=await GL();ok(g.length===3,'Geländer an drei Kanten gesetzt: '+g.length);ok(new Set(g.map(x=>x.id)).size===g.length,'eindeutige Nummern');
c=await chk(/Rand ohne Absturzsicherung/);ok(c.length===0,'Prüfung danach ohne Fehler');
await p.keyboard.press('Control+z');await W(500);g=await GL();ok(g.length===0,'Rückgängig entfernt die Geländer');
await p.click('[data-pb="l:OG"]');await W(300);await view(12.5,2.5,60);
// 4) Werkzeug Geländer: Doppelklick = ganze Kante (Ost, schräg)
await p.click('[data-lsgal="bauteil"]');await W(300);await p.locator('#lsGal.on .lsgi',{hasText:'Geländer'}).first().click();await W(300);
ok(await p.evaluate(()=>CAD.tool)==='gelaender','Werkzeug Geländer über Bauteil ▾ gewählt');
ok(/Staketen/.test(await p.textContent('#topt')),'Optionen: Art und Montage');
let m=await S([14.6,2.5]);await p.mouse.move(m[0],m[1]);await W(100);await p.mouse.dblclick(m[0],m[1]);await W(500);
g=await GL();console.log('  nach Doppelklick',JSON.stringify(g));ok(g.length===1&&Math.hypot(g[0].b[0]-g[0].a[0],g[0].b[1]-g[0].a[1])>5,'ganze schräge Kante mit einem Doppelklick');
// zwei Punkte entlang der Südkante
ok(await p.evaluate(()=>CAD.tool)==='gelaender','Werkzeug bleibt aktiv');
for(const q of [[11,-.1],[13.5,-.1]]){const s=await S(q);await p.mouse.move(s[0],s[1]);await W(80);await p.mouse.click(s[0],s[1]);await W(250)}
g=await GL();ok(g.length===2,'zweites Geländer aus zwei Klicks: '+g.length);
const s2=g.find(x=>Math.abs(x.a[1]-x.b[1])<.01);ok(s2&&Math.abs(s2.a[1]+.1675)<.02,'an der Kante gefangen (y='+(s2&&s2.a[1])+')');
// nochmals über dieselbe Kante (ganz) → ersetzt, je Kante nur eines
ok(await p.evaluate(()=>CAD.tool)==='gelaender','Werkzeug bleibt aktiv');m=await S([12.5,-.1]);await p.mouse.move(m[0],m[1]);await W(80);await p.mouse.dblclick(m[0],m[1]);await W(500);
g=await GL();const sued=g.filter(x=>Math.abs(x.a[1]-x.b[1])<.01&&x.a[1]<0);ok(sued.length===1,'Südkante: nur ein Geländer (vorher ersetzt): '+sued.length);
// Nordkante mit «geländer setzen»
console.log('  '+await cmd('geländer setzen'));g=await GL();ok(g.length===3,'Befehl ergänzt die fehlende Kante: '+g.length);
// 5) Geländer anwählen, Art Glas, Montage Konsole
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(200);
const eid=g.find(x=>x.a[0]>14&&x.b[0]>14||Math.abs(x.a[0]-x.b[0])>.5&&Math.abs(x.a[1]-x.b[1])>4).id;
const mid=await p.evaluate(id=>{const e=CAD.M.gelaender.find(x=>x.id===id);return[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2]},eid);
m=await S(mid);await p.mouse.click(m[0],m[1]);await W(400);
ok(await p.evaluate(()=>CAD.sel)===eid,'Klick wählt das Geländer');
ok(/Geländer/.test(await p.textContent('#props .ttl')),'Eigenschaften Geländer');
await p.selectOption('[data-glk="art"]','glas');await W(300);await p.selectOption('[data-glk="mont"]','kons');await W(300);
const e1=await p.evaluate(id=>{const e=CAD.M.gelaender.find(x=>x.id===id),g=CAD.gelGeo(e);return{art:e.art,mont:e.mont,need:g.need,top:g.top,ok:g.base,kind:g.kind}},eid);
console.log('  Glas',JSON.stringify(e1));ok(e1.art==='glas'&&e1.mont==='kons','Art Glas, Montage Konsole');ok(Math.abs(e1.need-1)<1e-6&&e1.kind==='voll','Schutzhöhe 1.00 m ab Belag (Dachrand ist keine Brüstung)');
// SIA 358 Ziffer 3 12: auf dem Dachrand davor kann man stehen, darum gemeldet statt still erhöht; «Beheben» setzt die Höhe ab dem Rand
const rd=await p.evaluate(id=>{const C=CAD,e=C.M.gelaender.find(x=>x.id===id),F=()=>C.CHK.find(c=>c[2]===id&&/^Rand vor Geländer .*begehbar/.test(c[1])),h0=e.h,c=F(),g=C.gelGeo(e);if(!c)return null;C.hgFix.find(q=>q[0].test(c[1]))[2](c);C.commit();const r=[g.hP,C.gelGeo(e).need,!F()];if(h0==null)delete e.h;else e.h=h0;C.commit();return r},eid);
ok(rd&&rd[1]>=1+rd[0]-1e-6&&rd[1]<1.006+rd[0]&&rd[2],'begehbarer Rand wird gemeldet, «Beheben» setzt '+JSON.stringify(rd));
// Innen an einer 40 cm hohen Brüstung: 1.00 m, nicht 0.90 m (SIA 358 Ziffer 3 14 gilt nur für die Brüstung selbst). Geländerplan zeigt die Montageplatte
const nb=await p.evaluate(async id=>{const C=CAD,t=C.M.terrasse[0],e=C.M.gelaender.find(x=>x.id===id),alt=[t.rand,t.hp,e.art,e.mont];await C.detailplan.bereit;t.rand='bruestung';t.hp=.4;e.art='stak';e.mont='seit';C.commit();const g=C.gelGeo(e),r=[g.hP,g.need,g.soll];C.detailplan.plan('g');const S=C.sheets().filter(S=>S.dp&&S.dp[0]==='g'),h=S.map(s=>C.paperSvg(s,true)).join('');r.push(/Detail 6 Montageplatte/.test(h)&&/Lochbild: offen \(Metallbauer\)/.test(h));[t.rand,t.hp,e.art,e.mont]=alt;if(alt[1]==null)delete t.hp;const lv=e.lv;C.M.sheets=C.M.sheets.filter(s=>!(s.dp&&s.dp[0]==='g'));__cad.setView('plan');C.M.cur=lv;C.commit();C.renderPlan();return r},eid);
ok(Math.abs(nb[0]-.4)<1e-6&&nb[1]===1&&nb[2]===1,'Geländer innen an 40 cm Brüstung: 1.00 m '+JSON.stringify(nb));ok(nb[3],'Geländerplan: Ansicht der Montageplatte, Lochbild offen');
// 6) massive Brüstung: nur noch der Rest (hier keiner nötig)
await p.keyboard.press('Escape');await p.evaluate(()=>CAD.select(CAD.M.terrasse[0].id));await W(300);
await p.selectOption('[data-hu="rand"]','bruestung');await W(500);
const br=await p.evaluate(()=>CAD.M.gelaender.map(e=>{const g=CAD.gelGeo(e);return{kind:g.kind,need:g.need,hP:+g.hP.toFixed(2)}}));console.log('  Brüstung',JSON.stringify(br));
ok(br.every(x=>x.kind==='keins'&&Math.abs(x.need-.9)<1e-6),'massive Brüstung ≥ 20 cm: Schutzhöhe 0.90 m, kein Geländer mehr nötig');
// Brüstung tiefer (Dachrand 15 cm + eigene Schutzhöhe 1.10) → Aufsatz
await p.selectOption('[data-hu="rand"]','dachrand');await W(500);g=await GL();ok(g.length===0,'Rand «Dachrand (Blende)»: Geländer dieser Terrasse entfernt');
await p.selectOption('[data-hu="rand"]','gelaender');await W(600);g=await GL();ok(g.length===3,'Rand «Dachrand + Geländer» setzt je Kante eines: '+g.length);
await p.selectOption('[data-hu="rand"]','gelaender').catch(()=>{});await W(300);g=await GL();ok(g.length===3,'nochmals gewählt: nicht doppelt');
// 7) 3D: Geländer als Bauteil, kein altes Auto-Geländer
await p.click('#pbtree >> text=3D-Ansicht');await W(2000);
const n3=await p.evaluate(()=>{const o={};CAD.scene.traverse(m=>{if(/^gelaender_|^huelle_frame/.test(m.name||''))o[m.name]=(o[m.name]||0)+1});return o});console.log('  3D',JSON.stringify(n3));
ok(n3.gelaender_frame>=1,'3D: Geländer (Pfosten, Handlauf, Staketen)');
await p.evaluate(()=>{const C=window.CAD;C.ctl.enableDamping=false;C.ctl.target.copy(C.T3(12.5,2,2.6));C.cam.position.copy(C.T3(21,-9,8));C.ctl.update()});await W(900);
await p.screenshot({path:'/tmp/gelaender-ergebnis.png'});await p.screenshot({path:'/tmp/cadtest-132b.png'});
await p.click('#pbtree >> text=Obergeschoss');await W(400);
// 8) Dachrand nie entlang der Fassade darüber: OG-Ostwand 6 cm zurück → schmaler Streifen der EG-Wand bleibt frei
await p.evaluate(()=>{const C=CAD;const w=C.M.walls.find(w=>w.lv==='OG'&&w.a[0]===10&&w.b[0]===10);w.a[0]=w.b[0]=9.94;C.commit()});await W(500);
const st=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],g=C.gelP(t);
 const along=g.par.filter(L=>{const xs=L.map(q=>q[0]),ys=L.map(q=>q[1]);return Math.max(...xs)<10.45&&Math.max(...ys)-Math.min(...ys)>.8});
 return{n:along.length,fr:g.free.filter(e=>Math.abs(e.u[0])<.05&&e.a[0]<10.5).length,deck:g.deck.length}});
console.log('  Streifen',JSON.stringify(st));ok(st.n===0,'kein Dachrand/Blende entlang der Fassade darüber');ok(st.fr===0,'keine «freie Kante» (also kein Geländer) entlang der Wand darüber');
// 9) Stütze unter der Terrasse: nur bis UK Terrassenplatte; Fallrohr endet auf der Terrasse
const sz=await p.evaluate(()=>{const C=CAD,lv=C.lvOf('EG'),t=C.huelle.ana().terr[0];const s={id:'BS9',lv:'EG',p:[12,2.5],form:'eckig',b:.25,t:.25};const top=lv.z+lv.h-(+lv.db||.2)-.02;return{top:C.stTop(s,lv,top),zu:t.zu,frei:C.stTop({p:[30,30]},lv,top),lvtop:top}});
ok(Math.abs(sz.top-sz.zu)<1e-6&&Math.abs(sz.frei-sz.lvtop)<1e-6,'Stütze unter der Terrasse bis UK Terrassenplatte ('+sz.top.toFixed(2)+'), sonst bis UK Decke');
// 10) Kragplatte: OG kragt 2 m nach Süden aus
await p.evaluate(()=>{const C=CAD;C.addWall('OG',[0,0],[0,-2],'AW36');C.addWall('OG',[0,-2],[4,-2],'AW36');C.addWall('OG',[4,-2],[4,0],'AW36');C.commit()});await W(600);
const kr=await p.evaluate(()=>CAD.gelKrag());console.log('  Kragplatte',JSON.stringify(kr));ok(kr.some(k=>k.lv==='OG'&&k.area>6),'auskragendes OG erkannt: Platte darunter');
c=await chk(/kragen aus/);ok(c.length===1&&c[0].s==='i','Hinweis in der Prüfung: kragt aus ('+(c[0]&&c[0].t)+')');
await p.click('#pbtree >> text=3D-Ansicht');await W(1500);
ok(await p.evaluate(()=>{let n=0;CAD.scene.traverse(m=>{if(m.name==='gelaender_slab')n++});return n>0}),'3D: Kragplatte mit Untersicht');
await p.evaluate(()=>{const C=window.CAD;C.ctl.target.copy(C.T3(2,-1,2));C.cam.position.copy(C.T3(-6,-12,0.6));C.ctl.update()});await W(700);await p.screenshot({path:'/tmp/cadtest-132c.png'});
await p.click('#pbtree >> text=Erdgeschoss');await W(400);
// 11) Sektionaltor: Einbautiefe = Torhöhe + 75 cm, Laufschienen gestrichelt, Kollision
await view(2,5,45);console.log('  '+await cmd('sektionaltor 2.5x2.125'));
m=await S([0,5.5]);await p.mouse.move(m[0],m[1]);await W(150);await p.mouse.click(m[0],m[1]);await W(500);
const tor=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.ea==='garage');return o&&{id:o.id,h:CAD.tuerMass(o,'h'),roh:o.h,et:CAD.torET(o),bh:CAD.torBH(o)}});console.log('  Tor',JSON.stringify(tor));
ok(tor&&Math.abs(tor.h-2.125)<1e-6&&Math.abs(tor.et-(tor.h+.75))<1e-6,'Einbautiefe = fertige Torhöhe 2.125 + 75 cm');
if(tor){await p.keyboard.press('Escape');await p.evaluate(id=>CAD.select(id),tor.id);await W(300);
 ok(await p.locator('#props [data-glt2="bh"]').count()===1&&await p.locator('#props [data-glt2="et"]').count()===1,'Eigenschaften: Sturzhöhe und Einbautiefe');
 await p.fill('#props [data-glt2="bh"]','25');await p.press('#props [data-glt2="bh"]','Enter');await W(300);
 ok(await p.evaluate(id=>CAD.torBH(CAD.findAny(id)),tor.id)===.25,'Sturzhöhe eingetippt (25 cm; UK Decke 28 cm unter 12 cm Bodenaufbau = 2.40 m)');
 const dash=await p.evaluate(()=>[...document.querySelectorAll('#svg [stroke-dasharray]')].length);ok(dash>0,'Laufschienen gestrichelt im Grundriss');
 c=await chk(/Sektionaltor/);ok(!c.some(x=>x.s==='f'),'ohne Hindernis keine Kollision');
 await p.evaluate(()=>{const C=CAD;C.M.unterzuege.push({id:'BU9',lv:'EG',a:[1.5,3.5],b:[1.5,8.5],bw:.25,h:.45,mat:'beton'});C.M.symb.push({id:'ZS99',lv:'EG',s:'lampe',p:[2.2,5.5],rot:0});C.commit()});await W(500);
 c=await chk(/Sektionaltor/);console.log('  '+JSON.stringify(c.map(x=>x.t)));
 ok(c.some(x=>x.s==='f'&&/Unterzug/.test(x.t)),'Kollision mit Unterzug gemeldet');ok(c.some(x=>/Leuchte/.test(x.t)),'Leuchte im Bereich der Laufschienen gemeldet');
 await p.evaluate(id=>{const o=CAD.findAny(id);o.h=2.5;CAD.commit()},tor.id);await W(300);c=await chk(/Decke zu tief/);ok(c.length===1,'Decke zu tief für Tor 2.50 + Sturz 25 cm')}
// 12) alte Modelle: Auto-Geländer am Terrassen-Rand werden entfernt
await p.evaluate(()=>{const C=CAD;C.M.gelaender.splice(0);C.M.terrasse[0].rand='gelaender';delete C.M.terrasse[0].gl;delete C.M.terrasse[0].fix;C.commit()});await W(400);
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.terrasse,null,{timeout:20000});await W(1500);
r=await p.evaluate(()=>({rand:CAD.M.terrasse[0]&&CAD.M.terrasse[0].rand,gl:(CAD.M.gelaender||[]).length}));console.log('  nach Laden',JSON.stringify(r));
ok(r.rand==='dachrand'&&r.gl===0,'altes Auto-Geländer beim Laden entfernt (Dachrand)');
}catch(e){console.log('FEHLER Ausnahme',e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
