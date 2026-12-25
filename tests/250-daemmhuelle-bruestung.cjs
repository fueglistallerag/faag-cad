// Christian 25.12.2026: «wenn sie vorläuft und nicht wärmetechnisch relevant ist, dann muss sie nicht isoliert sein» und
// «statt Beton gleich Staketen haben, muss ich ja das können wieder ändern».
// 1. Aussenwand, die an der Hausecke in die Loggia vorläuft: Meldung «ausserhalb der Dämmhülle», Beheben = Stück ohne Dämmung,
//    Seite an der Loggia bleibt, an der Hausecke läuft die Dämmung weiter durch (Trennung am Wandende).
// 2. Brüstung der Terrasse ↔ Staketen/Glas, jederzeit hin und zurück.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;M.levels.length=1;
 const lv=M.levels[0].id,Wd=(p,q,t)=>{const w={id:C.nid('W'),lv,a:p,b:q,type:t||'AW36'};M.walls.push(w);return w};
 const s=Wd([0,0],[10,0]);s.id='WS';Wd([10,0],[10,10]);Wd([10,10],[0,10]);Wd([0,10],[0,0]);
 const v=Wd([6,4],[6,0],'IWD');v.id='WV';const q=Wd([6,4],[10,4],'IWD');q.id='WQ';
 M.rooms.push({id:'R1',lv,name:'Wohnen',poly:[[.2,.2],[5.9,.2],[5.9,4.1],[9.8,4.1],[9.8,9.8],[.2,9.8]]});
 M.rooms.push({id:'R2',lv,name:'Loggia',poly:[[6.1,.2],[9.8,.2],[9.8,3.9],[6.1,3.9]]});
 M.cur=lv;C.commit()});await W(800);
const chk=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Dämmhülle/.test(c[1])).map(c=>[c[1],c[2]]));
const c1=await chk();
ok(c1.length>=1&&c1.some(c=>c[0]==='WS'||c[1]==='WS'),'Meldung für das vorlaufende Stück '+JSON.stringify(c1));
const vorher=await ev(()=>{const I=CAD.infC.get('WS');return Math.max(...I.d)});
const r=await ev(()=>{const C=CAD,c=C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Dämmhülle/.test(c[1])&&c[2]==='WS');const F=C.hgFix.find(f=>f[1]==='Dämmung weglassen'&&f[0].test(c[1]));const m=F[2](c);C.commit();return m});
ok(/ohne Dämmung/.test(r||''),'Beheben: '+r);
const n=await ev(()=>{const C=CAD,M=C.M;const ws=M.walls.filter(w=>Math.abs(w.a[1])<.3&&Math.abs(w.b[1])<.3);return ws.map(w=>{const I=C.infC.get(w.id),t=C.WT[w.type];const tr=[];C.wallPieces(w,(i,p,m)=>{if(m.tr)tr.push(m.l[0])});
 return{id:w.id,a:w.a[0],b:w.b[0],d:t.layers.map(l=>l[0]).join('/'),innen:Math.max(...I.d),y:w.a[1],tr}})});
const haus=n.find(w=>Math.min(w.a,w.b)<1),vor=n.find(w=>Math.min(w.a,w.b)>5.5);
ok(n.length===2&&haus&&vor,'Wand an der Hausecke geteilt '+JSON.stringify(n));
ok(vor&&!/daemm/.test(vor.d)&&haus&&/daemm/.test(haus.d),'Stück in der Loggia ohne Dämmung, Hausteil mit');
ok(vor&&Math.abs((vor.y+vor.innen)-(0+vorher))<.005,'Seite an der Loggia bleibt stehen '+JSON.stringify([vor&&vor.y+vor.innen,vorher]));
ok(haus&&haus.tr.length>0&&haus.tr.every(m=>m==='daemm'),'Hausecke: Dämmung läuft weiter durch (Trennung am Wandende) '+JSON.stringify(haus&&haus.tr));
{const c2=await chk(),ids=n.map(w=>w.id);ok(!c2.some(c=>ids.includes(c[1])),'danach keine Meldung mehr für diese Wand '+JSON.stringify(c2))}
await ev(()=>CAD.undo());await W(300);
ok(await ev(()=>CAD.M.walls.filter(w=>Math.abs(w.a[1])<.3&&Math.abs(w.b[1])<.3).length)===1,'Ctrl+Z holt die ganze Wand zurück');
// 2. Brüstung ↔ Geländer: Terrasse auf dem OG eines zweigeschossigen Hauses
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.terrasse||[]).length=0;(M.gelaender||[]).length=0;M.levels.length=1;
 const L0=M.levels[0];L0.z=0;L0.h=2.8;M.levels.push({id:'OG',name:'Obergeschoss',z:2.8,h:2.8});
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'});
 for(const [p,q] of [[[0,0],[10,0]],[[10,0],[10,10]],[[10,10],[0,10]],[[0,10],[0,0]]])Wd(L0.id,p,q);
 for(const [p,q] of [[[0,0],[10,0]],[[10,0],[10,6]],[[10,6],[0,6]],[[0,6],[0,0]]])Wd('OG',p,q);
 M.rooms.push({id:'R1',lv:L0.id,name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]},{id:'R3',lv:'OG',name:'Zimmer',poly:[[.2,.2],[9.8,.2],[9.8,5.8],[.2,5.8]]});
 M.cur='OG';C.commit()});await W(800);
const el=await ev(()=>{const C=CAD,e=(C.M.terrasse||[]).find(e=>e.lv==='OG');if(!e)return null;e.rand='bruestung';C.commit();C.selTeil='bru';C.select(e.id);return e.id});
ok(!!el,'Terrasse über dem EG');
await W(300);
ok(await p.locator('#props select[data-hu="bruM"] option[value="stak"]').count()===1,'Brüstung angewählt: Art mit Staketen und Glas');
await p.selectOption('#props select[data-hu="bruM"]','stak');await W(600);
const g=await ev(()=>{const C=CAD,e=C.M.terrasse.find(e=>e.lv==='OG');return{rand:e.rand,gel:(C.M.gelaender||[]).filter(g=>g.lv==='OG').map(g=>[g.id,g.art])}});
ok(g.rand!=='bruestung'&&g.gel.length>0&&g.gel.every(x=>x[1]==='stak'),'Brüstung → Staketen '+JSON.stringify(g));
const b=await ev(id=>{const C=CAD,x=C.ug6.terrBruestung(id);C.commit();const e=C.M.terrasse.find(e=>e.lv==='OG');return{x,rand:e.rand,gel:(C.M.gelaender||[]).filter(g=>g.lv==='OG').length}},g.gel[0]&&g.gel[0][0]);
ok(b.rand==='bruestung'&&b.gel===0,'Staketen → Brüstung (Rechtsklick am Geländer) '+JSON.stringify(b));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
