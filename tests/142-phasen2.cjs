// mod:phasen2 – Phasen richtig (Christian 21.12.2026): Abbruch macht nicht alle anderen Wände neu (rot), Symbole und Bauteile
// nur im Umbau rot, im Neubau ohne Feld «Status», Tür/Fenster angeklickt: Vorlagen mit Symbol (Typ tauschen, Lage und Anschlag
// bleiben), Geschossliste mit «+ Geschoss darüber» und «+ Geschoss darunter».
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m);console.log('FEHLER',m)}else console.log('ok: '+m)};
const W=t=>p.waitForTimeout(t);
const S=async q=>p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const klick=async q=>{const [x,y]=await S(q);await p.mouse.move(x-3,y-3);await p.mouse.move(x,y);await p.mouse.click(x,y);await W(120)};
const zoom=(cx,cy,s,sc)=>p.evaluate(([cx,cy,s,sc])=>{if(sc)CAD.scale=sc;CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s,sc]);
// Farben aller gezeichneten Flächen/Linien einer Wand (data-id)
const farben=id=>p.evaluate(id=>[...document.querySelectorAll(`#svg [data-id="${id}"]`)].flatMap(e=>[e.getAttribute('fill'),e.getAttribute('stroke')]).filter(Boolean),id);
const ROT='#e10600';

// ---------- 1. Neu gezeichnetes Projekt, dann Abbruch: Rest wird Bestand, nicht rot ----------
const ids=await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 const w=(a,b,t)=>{const x={id:C.nid('W'),lv:'EG',a,b,type:t};C.M.walls.push(x);return x.id};
 const r=[w([0,0],[9,0],'AW36'),w([9,0],[9,5],'AW36'),w([9,5],[3,7],'AW36')/* schräg */,w([3,7],[0,7],'AW36'),w([0,7],[0,0],'AW36')];
 const i1=w([4,0],[4,5.67],'IW15'),i2=w([0,3.5],[4,3.5],'IW15');C.commit();
 C.M.open.push({id:C.nid('T'),kind:'tuer',wall:i2,tpl:'T80',t:2,w:.8,h:2,sill:0,mat:'Holz',lage:'mw',hinge:'l',swing:'in'});C.commit();
 window.__cad.fitPlan&&window.__cad.fitPlan();C.renderPlan();return{r,i1,i2,pv:C.M.pv,ph:C.M.walls.map(x=>x.ph)}});
ok(ids.pv==='neu'&&ids.ph.every(x=>x==='n'),'Neues Projekt: gezeichnet in Phase Neu');
// WC setzen (Werkzeug Symbol, Palette)
await p.keyboard.press('Escape');await p.keyboard.press('y');await W(200);
await zoom(2,1.8,60,50);
await p.click('#topt [data-zsym="wc"]');await klick([1,.6]);
await p.keyboard.press('Escape');await W(100);
let wc=await p.evaluate(()=>CAD.M.symb.find(s=>s.s==='wc'));
ok(!!wc,'WC gesetzt');
ok(await p.evaluate(()=>CAD.SYMB.symCol(CAD.M.symb.find(s=>s.s==='wc'),false))==='#111','Neubau: WC schwarz');
// Neubau: Status bei der Wand ausgeblendet
await zoom(4.5,3.5,60,100);
await p.waehlen();await klick([6,.02]);
ok(await p.evaluate(()=>!!CAD.sel),'Wand gewählt');
ok(await p.locator('#props select[data-k="ph"],#props [data-k="ph"]').count()===0,'Neubau: kein Feld Status');
await p.screenshot({path:'/tmp/phasen2-neubau.png'});
// Phase Umbau gewählt, aber noch kein Abbruch: alles bisherige wird Bestand (schwarz), nichts rot
// Abbruch-Werkzeug (X) und die Innenwand anklicken
await p.keyboard.press('Escape');await p.click('.tool[data-t="abbr"]');await W(150);
await klick([4,4.6]);await W(200);
const st=await p.evaluate(i=>{const C=window.CAD;return{pv:C.M.pv,walls:C.M.store.walls.map(w=>({id:w.id,ph:w.ph,ab:!!w.ab,col:C.phCol(w)})),wc:C.SYMB.symCol(C.M.symb.find(s=>s.s==='wc'),false),tuer:C.M.open.map(o=>({ph:o.ph,ab:!!o.ab,col:C.phCol(o)}))}},ids);
console.log(JSON.stringify(st));
ok(st.pv==='umbau','Ansicht Umbau');
ok(st.walls.filter(w=>w.ab).length>=1&&st.walls.filter(w=>w.ab).every(w=>w.col==='#f2c200'),'abgebrochenes Wandstück gelb');
ok(st.walls.filter(w=>!w.ab).every(w=>w.ph==='b'&&w.col===null),'alle anderen Wände Bestand (schwarz), keine rot');
ok(st.wc==='#111','WC bleibt schwarz (Bestand)');
ok(st.tuer.every(o=>o.col!==ROT),'Tür nicht rot');
for(const id of ids.r)ok(!(await farben(id)).includes(ROT),'Aussenwand '+id+' im Plan nicht rot');
await zoom(4.5,3.5,60,100);await p.screenshot({path:'/tmp/phasen2-abbruch-100.png'});
await zoom(4.5,3.5,90,50);await p.screenshot({path:'/tmp/phasen2-abbruch-50.png'});
await p.keyboard.press('i');await W(200);await zoom(4.5,3.5,90,50);await p.screenshot({path:'/tmp/phasen2-abbruch-50-haar.png'});
for(const id of ids.r)ok(!(await farben(id)).includes(ROT),'Haarlinien: Aussenwand '+id+' nicht rot');
await p.keyboard.press('i');await W(150);
// danach neu gezeichnete Wand: rot
await p.evaluate(()=>{CAD.bedienung2.REF='achse'});/* Achsmasse */await p.keyboard.press('Escape');await p.click('.tool[data-t="wall"]');await W(150);
await zoom(4.5,3.5,60,100);
await klick([5,2.5]);await klick([8.5,2.5]);await p.keyboard.press('Escape');await W(200);
const nw=await p.evaluate(()=>{const C=window.CAD,w=C.M.store.walls.find(w=>Math.abs(w.a[1]-2.5)<.05&&Math.abs(w.b[1]-2.5)<.05);return w&&{ph:w.ph,col:C.phCol(w),id:w.id}});
ok(nw&&nw.ph==='n'&&nw.col===ROT,'neu gezeichnete Wand rot '+JSON.stringify(nw));
ok(await p.evaluate(()=>CAD.M.store.walls.filter(w=>w.ph==='n').length)===1,'nur die neue Wand ist Neu');
await p.screenshot({path:'/tmp/phasen2-umbau-neu-100.png'});
// Neuzustand: alles schwarz, Abbruch weg
await p.selectOption('#phsel','neu');await W(200);
ok(await p.evaluate(()=>CAD.M.walls.every(w=>CAD.phCol(w)===null)&&!CAD.M.walls.some(w=>w.ab)),'Neuzustand: alles schwarz, Abbruch ausgeblendet');
await p.selectOption('#phsel','umbau');await W(200);
// Rückgängig bis vor den Abbruch: wieder alles Neu, nichts Bestand
// ---------- gespeichertes Projekt im alten Fehlerzustand wird beim Öffnen korrigiert ----------
const alt=await p.evaluate(()=>{const C=window.CAD,m=C.blank();m.walls=[{id:'W1',lv:'EG',a:[0,0],b:[5,0],type:'AW36',ph:'n'},{id:'W2',lv:'EG',a:[5,0],b:[5,4],type:'AW36',ph:'b',ab:true},{id:'W3',lv:'EG',a:[5,4],b:[0,4],type:'AW36',ph:'n'}];m.pv='umbau';
 C.setModel(m);C.commit();return C.M.store.walls.map(w=>[w.id,w.ph,!!w.ab,C.phCol(w)])});
ok(alt.every(([id,ph,ab,c])=>ab?c==='#f2c200':ph==='b'&&c===null),'altes Projekt (Abbruch, Rest Neu): Rest wird Bestand '+JSON.stringify(alt));

// ---------- 2. Neubau im Umbau-Modus ohne Bestand: Symbole schwarz ----------
await p.evaluate(()=>{const C=window.CAD,m=C.blank();m.walls=[{id:'W1',lv:'EG',a:[0,0],b:[5,0],type:'AW36'},{id:'W2',lv:'EG',a:[5,0],b:[5,4],type:'AW36'},{id:'W3',lv:'EG',a:[5,4],b:[0,4],type:'AW36'},{id:'W4',lv:'EG',a:[0,4],b:[0,0],type:'AW36'}];
 m.symb=[{id:'Y1',lv:'EG',s:'lavabo',p:[2,3.6],rot:0}];C.setModel(m);C.commit();C.renderPlan()});
ok(await p.evaluate(()=>CAD.M.symb.every(s=>CAD.SYMB.symCol(s,false)==='#111')),'Neubau: Lavabo schwarz');
ok(await p.evaluate(()=>![...document.querySelectorAll('#svg g[data-sym] path')].some(x=>x.getAttribute('stroke')==='#e10600')),'Neubau: kein rotes Symbol im Plan');

// ---------- 3. Tür angeklickt: Vorlagen mit Symbol, Typ tauschen ----------
await p.evaluate(()=>{const C=window.CAD;C.setModel(C.sample());C.commit();window.__cad.fitPlan&&window.__cad.fitPlan();C.renderPlan()});
await W(200);
ok(await p.evaluate(()=>CAD.M.symb?CAD.M.symb.every(s=>CAD.SYMB.symCol(s,false)!=='#c9a000'):true),'Beispielhaus geladen');
const T0=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.kind==='tuer'&&o.tpl==='T80'&&o.lv!=='x');const w=CAD.findAny(o.wall);const I=CAD.info(w);const P=CAD.pt?CAD.pt(I,o.t,0):null;return{id:o.id,t:o.t,hinge:o.hinge,swing:o.swing,wall:o.wall,lv:w.lv,P:[w.a[0]+(w.b[0]-w.a[0])*o.t/I.L,w.a[1]+(w.b[1]-w.a[1])*o.t/I.L]}});
await p.evaluate(lv=>{if(CAD.M.cur!==lv)CAD.setLevel(lv)},T0.lv);
await p.keyboard.press('Escape');await p.waehlen();
await zoom(T0.P[0],T0.P[1],90,50);await klick(T0.P);await W(200);
ok(await p.evaluate(()=>CAD.sel),'Tür gewählt');
await p.click('#topt [data-kzvl]');const ic=await p.evaluate(()=>[...document.querySelectorAll('#topt button.tpl[data-kzft]')].map(b=>({id:b.dataset.kzft,svg:!!b.querySelector('svg')})));
ok(ic.filter(x=>x.id[0]!=='!').length>=3&&ic.filter(x=>x.id[0]!=='!').every(x=>x.svg),'Vorlagen der gewählten Tür mit Symbol '+ic.length);
await p.screenshot({path:'/tmp/phasen2-tuer.png'});
// Anschlag wechseln, dann Typ tauschen: Lage und Anschlag bleiben
{const h=await p.evaluate(id=>CAD.findAny(id).hinge,T0.id);const w=await p.$$eval('#props [data-k="hinge"] option',o=>o.map(x=>x.value));await p.selectOption('#props [data-k="hinge"]',w.find(v=>v!==h));}await W(150);/* mod:spalte Anschlag steht einmal, in den Eigenschaften */
const h1=await p.evaluate(id=>CAD.findAny(id).hinge,T0.id);
await p.click('#topt button.tpl[data-kzft="T90"]');await W(200);
const T1=await p.evaluate(id=>{const o=CAD.findAny(id);return{tpl:o.tpl,w:o.w,t:o.t,hinge:o.hinge,swing:o.swing,wall:o.wall}},T0.id);
ok(T1.tpl==='T90'&&Math.abs(T1.w-.98)<1e-6,'Typ getauscht auf T90: 90 Durchgang, 98 roh');
ok(T1.wall===T0.wall&&Math.abs(T1.t-T0.t)<.15&&T1.hinge===h1&&T1.swing===T0.swing,'Lage und Anschlag bleiben '+JSON.stringify([T0,T1,h1]));
ok(await p.evaluate(()=>document.querySelector('#topt button.tpl.on[data-kzft="T90"] svg')!==null),'gewählte Vorlage markiert, mit Symbol');
// Fenster
const F0=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.kind==='fenster'&&o.lv!=='x'&&CAD.findAny(o.wall).lv===CAD.M.cur);const w=CAD.findAny(o.wall),I=CAD.info(w);return{id:o.id,t:o.t,P:[w.a[0]+(w.b[0]-w.a[0])*o.t/I.L,w.a[1]+(w.b[1]-w.a[1])*o.t/I.L]}});
await p.keyboard.press('Escape');await zoom(F0.P[0],F0.P[1],90,50);await klick(F0.P);await W(200);
await p.click('#topt [data-kzvl]').catch(()=>{});const fi=await p.evaluate(()=>[...document.querySelectorAll('#topt button.tpl[data-kzft]')].map(b=>({id:b.dataset.kzft,svg:!!b.querySelector('svg')})));
ok(fi.length>=3&&fi.every(x=>x.svg),'Fenster: Vorlagen mit Symbol '+fi.length);
await p.screenshot({path:'/tmp/phasen2-fenster.png'});
await p.keyboard.press('Escape');await W(100);

// ---------- 4. Geschoss darunter / darüber in der Geschossliste ----------
await p.evaluate(()=>{CAD.sel=null;CAD.renderProps&&CAD.renderProps()});await p.keyboard.press('Escape');await W(150);
ok(await p.evaluate(()=>{const b=document.querySelector('#pbtree [data-g="gr"] #addlv'),r=b&&b.getBoundingClientRect();return !!b&&r.width>40&&b.textContent.includes('darüber')}),'«+ Geschoss darüber» in der Geschossliste');
ok(await p.evaluate(()=>{const b=document.querySelector('#pbtree li[data-pb="l+:u"]');return !!b&&b.getBoundingClientRect().width>40}),'«+ Geschoss darunter» in der Geschossliste');
ok(await p.evaluate(()=>!document.querySelector('#stbar #addlv')),'nicht doppelt (Statusleiste ohne +)');
await p.screenshot({path:'/tmp/phasen2-geschosse.png'});
const n0=await p.evaluate(()=>CAD.M.levels.length);
await p.locator('#pbtree li[data-pb="l+:u"]').click();await W(300);
const lv=await p.evaluate(()=>({n:CAD.M.levels.length,cur:CAD.M.cur,ug:CAD.M.levels.find(l=>l.id==='UG'),eg:CAD.M.levels.find(l=>l.id==='EG'),aw:CAD.M.walls.filter(w=>w.lv==='UG').length,list:[...document.querySelectorAll('#pbtree [data-g="gr"] li[data-pb^="l:"]')].map(l=>l.textContent)}));
ok(lv.n===n0+1&&lv.cur==='UG'&&lv.ug&&Math.abs(lv.ug.z+lv.ug.h-lv.eg.z)<1e-6&&lv.aw===0/* mod:ug6 UG leer, EG grau, «Wände übernehmen» (Test 157) */,'Untergeschoss leer angelegt unter dem EG '+JSON.stringify(lv));
ok(lv.list[lv.list.length-1]==='Untergeschoss','UG zuunterst in der Liste');
await p.screenshot({path:'/tmp/phasen2-ug.png'});
await p.locator('#pbtree #addlv').click();await W(200);
ok(await p.locator('#bdlv').isVisible(),'«+ Geschoss darüber» öffnet den Dialog');
await p.click('#bdlvok');await W(300);
ok(await p.evaluate(n=>CAD.M.levels.length===n+2,n0),'Geschoss darüber angelegt');
ok(await p.evaluate(()=>!!document.querySelector('#pbtree [data-g="gr"] #addlv')),'Knopf bleibt in der Liste nach dem Neuzeichnen');
await p.screenshot({path:'/tmp/phasen2-ergebnis.png'});
console.log('errs',errs);await zu()})();
