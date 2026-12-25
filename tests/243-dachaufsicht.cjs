// Test 243 (mod:dachaufsicht, Christian 25.12.2026): Die Dachaufsicht erscheint von selbst zuoberst bei den Grundrissen, lässt sich
// bearbeiten (Dachrand ziehen, Dachfenster, Kamin, Mass, Text), behält das Gezeichnete für sich und kommt mit «Planblatt» 1:50 aufs Blatt.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
const ev=(f,a)=>p.evaluate(f,a),da='#pbtree [data-pb="da:dach"]';
const zu0=()=>ev(()=>{document.querySelectorAll('.sf-dlg,#sfdlg,#opDlg').forEach(x=>x.remove())});
const px=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const auf=async()=>{await p.click(da);await p.waitForFunction(()=>CAD.M.cur==='~DA'&&!!document.querySelector('#plan [data-da]'));await ev(()=>{CAD.fitPlan();CAD.renderPlan()})};

// 1) gedrehtes Testhaus mit Terrassen
await baueTesthaus(p);await ev(()=>CAD.detailplan.bereit);await zu0();
ok(await ev(()=>{const L=[...document.querySelectorAll('#pbtree>[data-g="gr"] li')].map(l=>l.dataset.pb);return L.indexOf('da:dach')>=0&&L.indexOf('da:dach')<L.indexOf('l:'+CAD.M.levels[CAD.M.levels.length-1].id)}),'steht von selbst über dem obersten Geschoss');
ok(await ev(()=>!document.querySelector('#pbtree>[data-g="pl"] [data-pb^="dpda"]')),'nicht unter «Pläne»');
await auf();
let q=await ev(()=>({T:[...document.querySelectorAll('#plan text')].map(t=>t.textContent),terr:document.querySelectorAll('#plan [data-daterr]').length,dach:document.querySelectorAll('#plan [data-dadach]').length,lv:CAD.M.levels.length,w:document.querySelectorAll('#plan [data-id^="W"]').length,F:CAD.dachaufsicht.geo()}));
ok(q.dach===1&&q.terr>=2&&q.w===0,'Dach, '+q.terr+' Terrassen/Balkone, keine Wände des Geschosses');
ok(q.T.includes('Flachdach')&&q.T.includes('Terrasse')&&q.T.some(t=>/^OK \+/.test(t)),'angeschrieben mit OK');

// 2) Mass und Text gehören zur Dachaufsicht und stehen nicht im obersten Geschoss
await ev(()=>{const C=CAD,g=C.dachaufsicht.geo().dachR[0][0];C.M.dims.push({id:'DDA1',lv:C.M.cur,a:g[0],b:g[1],off:1});C.M.texts.push({id:'TXDA1',lv:C.M.cur,p:g[0],txt:'Schneefang hier'});C.commit()});
ok(await ev(()=>/Schneefang hier/.test(document.querySelector('#plan').textContent)),'Text in der Dachaufsicht');
await ev(()=>CAD.setLevel(CAD.M.levels[CAD.M.levels.length-1].id));
ok(await ev(()=>!/Schneefang hier/.test(document.querySelector('#plan').textContent)&&!document.querySelector('#plan [data-da]')),'nicht im obersten Geschoss');

// 3) Dachrand mit der Maus ziehen
await auf();const M=await ev(()=>{const g=CAD.roofGeo(),i=g.edges.findIndex((e,i)=>Math.hypot(g.roofEdges[i].b[0]-g.roofEdges[i].a[0],g.roofEdges[i].b[1]-g.roofEdges[i].a[1])>3),e=g.roofEdges[i];return{i,n:e.n,m:[e.a[0]*.75+e.b[0]*.25,e.a[1]*.75+e.b[1]*.25]/* neben dem Zahlenfeld der Kante */,v:g.vors[i],c:CAD.labelPt(CAD.dachaufsicht.geo().dachR[0][0])}});
{const c=await px([M.c[0]+.8,M.c[1]+.8]);await p.mouse.click(c[0],c[1]);await p.waitForFunction(()=>CAD.sel==='DACH');ok(true,'Klick auf die Dachfläche wählt das Dach');
 await p.waitForFunction(()=>!!document.querySelector('#plan [data-d4e]'));let a0;do{a0=JSON.stringify(await px(M.m));await p.waitForTimeout(250)}while(a0!==JSON.stringify(await px(M.m)));const a=await px(M.m),b=await px([M.m[0]+M.n[0]*.5,M.m[1]+M.n[1]*.5]);await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(b[0],b[1],{steps:4});await p.mouse.up();if(process.env.BILD)await p.screenshot({path:'/tmp/w/t243.png'});
 const v=await ev(i=>CAD.roofGeo().vors[i],M.i);ok(v-M.v>.3&&v-M.v<.7,'Dachrand gezogen: '+M.v.toFixed(2)+' → '+v.toFixed(2)+' m')}

// was auf das Dach gezeichnet wird, liegt über der Dachfläche und lässt sich anklicken
{const id=await ev(()=>{const c=CAD.labelPt(CAD.dachaufsicht.geo().dachR[0][0]);CAD.select(null);const K=CAD.addKamin([c[0]-1.4,c[1]+1.2]);CAD.select(null);return K.id});let k,v;do{v=JSON.stringify(k);await p.waitForTimeout(250);k=await px(await ev(i=>{const K=CAD.findAny(i);return[K.x+.05,K.y+.02]},id))}while(v!==JSON.stringify(k));
 await p.mouse.click(k[0],k[1]);ok(await ev(i=>CAD.sel===i,id),'Kamin auf dem Dach angeklickt und gewählt');await ev(()=>CAD.select(null))}

// 4) Werkzeug Wand gehört ins Geschoss
await ev(()=>{CAD.select(null);CAD.setTool('wall')});ok(await ev(()=>CAD.M.cur===CAD.M.levels[CAD.M.levels.length-1].id),'Wand zeichnen wechselt ins oberste Geschoss');await ev(()=>CAD.setTool('sel'));

// 5) Planblatt 1:50
await auf();await ev(()=>CAD.planblatt());await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().dp==='a');
q=await ev(()=>{const C=CAD,S=C.shCur(),d=document.createElement('div');d.innerHTML='<svg>'+C.paperSvg(S,true)+'</svg>';return{sc:S.vps.map(v=>v.sc),n:S.name,cur:C.M.cur,T:[...d.querySelectorAll('text')].map(x=>x.textContent)}});
ok(q.n==='Dachaufsicht'&&q.sc.length===1&&q.sc[0]===50,'Blatt «Dachaufsicht» 1:50');
ok(q.T.includes('Schneefang hier')&&q.T.includes('Flachdach')&&q.T.filter(t=>t==='offen').length>=5,'mit Text von Hand, Unbekanntes «offen»');
await ev(()=>window.__cad.setView('plan'));await auf();await ev(()=>CAD.planblatt());await p.waitForFunction(()=>CAD.viewMode==='layout');
ok(await ev(()=>CAD.sheets().filter(s=>s.dp==='a').length===1),'zweites Mal: dasselbe Blatt');

// 6) Satteldach mit Dachfenster und Kamin
await ev(()=>{CAD.setModel(JSON.parse(JSON.stringify(CAD.sample())));const r=CAD.M.roof;r.typ='sattel';r.neig=35;r.vor=.6;r.df=[{side:-1,s:.3,c:.5,w:.78,h:1.18}];CAD.commit()});await zu0();await auf();
q=await ev(()=>{const G=CAD.dachaufsicht.geo();return{T:[...document.querySelectorAll('#plan text')].map(t=>t.textContent),D:G.D.map(x=>Math.round(Math.atan(Math.hypot(...x.g))*180/Math.PI)),df:G.T.filter(t=>t.n==='DF').length}});
ok(q.D.length===2&&q.D.every(w=>w===35)&&q.df===1,'zwei Flächen 35°, ein Dachfenster');
ok(q.T.some(t=>/^First \+/.test(t))&&q.T.some(t=>/^Traufe \+/.test(t))&&q.T.includes('78 / 118'),'First, Traufe und Dachfenster angeschrieben');
// 7) 3D und zurück, kein Dach
await ev(()=>window.__cad.setView('d3'));await p.waitForFunction(()=>CAD.viewMode==='d3'&&CAD.M.cur!=='~DA');ok(true,'3D zeigt das ganze Haus');
await ev(()=>window.__cad.setView('plan'));await auf();await ev(()=>{CAD.M.roof.typ='kein';CAD.commit()});
ok(await ev(()=>CAD.M.cur!=='~DA'&&!document.querySelector('#pbtree [data-pb="da:dach"]')),'ohne Dach keine Dachaufsicht');
ok(!(await ev(()=>window.__cadAufbauFehler||[])).length,'kein Teil beim Neuzeichnen ausgefallen');
if(fehler.length)console.log('FEHLER: '+fehler.join(' · '));console.log('errs',errs);await zu();process.exit(fehler.length||errs.length?1:0)})().catch(e=>{console.log('FEHLER',e);process.exit(1)});
