// mod:fassade4 – Fassade zeigt nur die sichtbare Aussenhülle; «Alles zeigen» nur das Gebäude.
// 1. Haus wie Christians MFH (3 Geschosse, Flachdach, Attika zurückversetzt), Wände ohne Aussendämmung, schräg (20°),
//    Innenwände bis durch die Aussenwand, Treppen hinter den Fenstern: in allen 4 Fassaden keine Innenwand, keine Treppe,
//    keine Lücke an der Deckenstirn, je Wand nur eine Tiefe (keine senkrechten Linien an den Fensterkanten).
// 2. Beispielhaus: Fassaden unverändert vollständig (Fenster, Dach).
// 3. «Alles» mit unsichtbaren Geometer-Nachbarparzellen weit weg: Gebäude gross im Bild.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);await p.waitForTimeout(500);
// ---------- 2. Beispielhaus zuerst
for(const s of ['nord','ost','sued','west']){await p.click(`[data-pb="a:${s}"]`);await p.waitForTimeout(350);
 const r=await ev(()=>{const D=CAD.elevData();return{w:D.items.filter(i=>i.t==='w').length,dach:D.items.filter(i=>i.dach).length,st:D.items.filter(i=>i.stair).length,vm:CAD.viewMode}});
 ok(r.vm==='ansicht'&&r.w>=1&&r.dach>=1&&r.st===0,'Beispielhaus Fassade '+s+': Fenster und Dach da, keine Treppe '+JSON.stringify(r))}
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/150-bsp-sued.png'});
// ---------- 1. MFH schräg
const MFH="// Modell wie Christians MFH: 3 Geschosse, Flachdach, Attika zur\u00fcckversetzt, Fenster \u00fcbereinander, Innenw\u00e4nde neben Fenstern, Treppe hinter Fenster\nwindow.__mfh=function(schraeg,var_){var_=var_||{};const C=CAD,M=C.M;\n M.store.walls.length=0;M.store.open&&(M.store.open.length=0);M.open.length=0;M.rooms.length=0;M.stairs.length=0;if(M.store.stairs)M.store.stairs.length=0;M.dims.length=0;M.texts.length=0;M.kamine=[];\n M.levels.length=0;M.levels.push({id:'EG',name:'Erdgeschoss',z:0,h:2.8},{id:'OG',name:'Obergeschoss',z:2.8,h:2.8},{id:'AT',name:'Attika',z:5.6,h:2.8});\n const a=schraeg?Math.PI/9:0,R=q=>[q[0]*Math.cos(a)-q[1]*Math.sin(a),q[0]*Math.sin(a)+q[1]*Math.cos(a)];\n const W=(lv,p,q,t)=>{const w={id:C.nid('W'),lv,a:R(p),b:R(q),type:t||var_.aw||'AW36'};M.walls.push(w);return w};\n const F=(w,t,b,h,s)=>M.open.push({id:C.nid('F'),kind:'fenster',wall:w.id,tpl:'F120',t,w:b||1.0,h:h||1.4,sill:s??0.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in',fl:1,ft:'DKS'});\n for(const lv of ['EG','OG']){const n=W(lv,[16,10],[0,10]);const s_=W(lv,[0,0],[16,0]);F(s_,5.5,2,1.4);F(s_,13,1.2);W(lv,[16,0],[16,10]);W(lv,[0,10],[0,0]);\n  for(const t of [3,8,11])F(n,t);const sw=M.walls[M.walls.length-1];// Nordfenster \u00fcbereinander\n  W(lv,[3.75,var_.durch?10.4:10],[3.75,5],'IW15');W(lv,[8.6,var_.durch?10.4:10],[8.6,5],'IW15');W(lv,[0,5],[16,5],'IW15');W(lv,[12,0],[12,5],'IW15');}\n // Attika zur\u00fcckversetzt (Ost-Terrasse)\n {const n=W('AT',[11,10],[0,10]);W('AT',[0,0],[11,0]);W('AT',[11,0],[11,10]);W('AT',[0,10],[0,0]);for(const t of [3,8])F(n,t);W('AT',[3.75,10],[3.75,5],'IW15');W('AT',[0,5],[11,5],'IW15');}\n // Treppe im EG direkt hinter dem Nordfenster bei t=8 (Wand von 16 nach 0: t=8 \u2192 x=8)\n const st=C.mkStair('EG',R([10.5,9.2]),R([6.5,9.2]),1.0);M.stairs.push(st);const s2=C.mkStair('OG',R([4.5,9.2]),R([4.5,6.2]),1.0);s2.fx={form:'u',dr:'l'};M.stairs.push(s2);\n M.roof={...M.roof,typ:'flach'};if(var_.ph)M.walls.forEach(w=>w.ph='b');C.commit()};\n"
;
await ev(MFH);await ev(()=>__mfh(true,{aw:'IW20',durch:1}));await p.waitForTimeout(400);
for(const s of ['nord','ost','sued','west']){await p.click(`[data-pb="a:${s}"]`);await p.waitForTimeout(400);
 const r=await ev(()=>{const C=CAD,D=C.elevData(),M=C.M;const inn=new Set(M.walls.filter(w=>w.type==='IW15').map(w=>w.id));
  const dd=new Map();let streu=0;for(const i of D.items){if(!i.wid||i.t!=='f')continue;if(!dd.has(i.wid))dd.set(i.wid,i.d);else if(Math.abs(dd.get(i.wid)-i.d)>1e-6)streu++}
  // Deckenstirn: Aussenwandflächen im OG reichen bis zur Rohdecke des Geschosses darüber
  const og=D.items.filter(i=>i.t==='f'&&i.wid&&M.walls.find(w=>w.id===i.wid&&w.lv==='EG'&&w.type!=='IW15')).map(i=>i.z1);
  return{inn:D.items.filter(i=>inn.has(i.wid)).length,st:D.items.filter(i=>i.stair).length,streu,w:D.items.filter(i=>i.t==='w').length,ztop:og.length?Math.max(...og):0,soll:M.levels[1].z-C.FA}});
 ok(r.inn===0,s+': keine Innenwand in der Fassade ('+r.inn+')');ok(r.st===0,s+': keine Treppe ('+r.st+')');ok(r.streu===0,s+': je Wand eine Fläche ('+r.streu+' Abweichungen)');
 ok(Math.abs(r.ztop-r.soll)<.005,s+': Wand bis Rohdecke darüber, keine Lücke ('+r.ztop.toFixed(3)+' / '+r.soll.toFixed(3)+')');
 if(s==='nord')ok(r.w===8,'Nord: 8 Fenster sichtbar ('+r.w+')');
 await p.screenshot({path:`/tmp/150-mfh-${s}.png`})}
// Nord-Fenster liegen vor ihrer Wand und hinter keiner anderen Fläche
// Fenster der Südfassade erscheinen in der Nordansicht nicht (auch nicht über die Fenstertypen gezeichnet)
await p.click('[data-pb="a:nord"]');await p.waitForTimeout(300);
const nf=await ev(()=>{const M=CAD.M,a=Math.PI/9,sud=w=>{const m=[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];return -m[0]*Math.sin(a)+m[1]*Math.cos(a)<5};const D=CAD.elevData();return D.items.filter(i=>i.t==='w'&&i.o&&M.walls.some(w=>w.id===i.o.wall&&sud(w))).length});
ok(nf===0,'Nordansicht ohne Fenster der Südwand ('+nf+')');
// ---------- 3. Alles zeigen ohne unsichtbare Umgebung
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);
await ev(()=>{const g=CAD.GEL.G();g.nb=[{poly:[[-300,-300],[-250,-300],[-250,-250]],nr:''},{poly:[[300,300],[350,300],[350,350]],nr:''}];g.geb=[{poly:[[200,-200],[210,-200],[210,-190]]}];CAD.commit()});
await ev(()=>{CAD.pv.s=3;CAD.renderPlan()});
await p.click('#zhAlles');await p.waitForTimeout(400);
const z=await ev(()=>{const C=CAD,e=C.extents(C.M.cur),a=C.W2S([e[0],e[1]]),c=C.W2S([e[2],e[3]]);return{fw:Math.abs(c[0]-a[0])/C.svg.clientWidth,fh:Math.abs(c[1]-a[1])/C.svg.clientHeight}});
ok(Math.max(z.fw,z.fh)>.5&&Math.max(z.fw,z.fh)<1,'«Alles»: Gebäude füllt das Bild ('+z.fw.toFixed(2)+' × '+z.fh.toFixed(2)+')');
await p.keyboard.press('Escape');await p.mouse.click(5,5);await ev(()=>{CAD.pv.s=3;CAD.renderPlan()});
const b=await p.locator('#svg').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.keyboard.press('Home');await p.waitForTimeout(400);
const z2=await ev(()=>CAD.pv.s);ok(z2>20,'Pos1 ebenso ('+z2.toFixed(1)+' px/m)');
await p.screenshot({path:'/tmp/150-alles.png'});
console.log('errs',errs.concat(fehler));await zu()})();
