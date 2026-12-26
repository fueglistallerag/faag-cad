// Test 336 (Christian 26.12.2026: «Schnitt hängt wieder» – leeres Blatt; «Das Fadenkreuz sollte immer zusammensein»). Erfundenes Haus.
//  1) Doppelklick auf einen Schnitt links übernimmt nicht den Ausschnitt des Grundrisses  2) liegt der gemerkte Ausschnitt daneben, wird eingepasst
//  3) ein Fehler in einem Zusatz oder beim Zeichnen lässt das Bild stehen und meldet sich  4) Quadrat und Linien bleiben beim Fahren genau zusammen, auch bei Browserzoom 90 % und 125 %
const {oeffnen}=require('./hilfe.cjs');let fehler=0;const ok=(b,t)=>{console.log(b?'ok':'FEHLER',t);if(!b)fehler++};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:860}});const ev=(f,a)=>p.evaluate(f,a);
const n=()=>ev(()=>{const R=CAD.svg.getBoundingClientRect();let k=0;for(const e of CAD.svg.querySelectorAll('path,line,rect,text')){const r=e.getBoundingClientRect();if(r.width<R.width*.9&&r.right>R.left&&r.left<R.right&&r.bottom>R.top&&r.top<R.bottom)k++}return k});
await ev(()=>{CAD.secGet();CAD.refresh();__cad.setView('plan');Object.assign(CAD.pv,{cx:-60,cy:-40,s:200});CAD.renderPlan()});await p.waitForTimeout(300);
const sek=await ev(()=>CAD.M.secs[0].id),K=`#pbtree [data-pb="s:${sek}"]`;
await p.dblclick(K);await p.waitForTimeout(700);let z=await n();ok(await ev(()=>CAD.viewMode)==='schnitt'&&z>40,'Doppelklick auf Schnitt '+sek+': Zeichnung im Bild ('+z+' Teile)');
const voll=z;await ev(()=>{Object.assign(CAD.pv,{cx:300,cy:0,s:90});CAD.renderPlan();__cad.setView('plan')});await p.waitForTimeout(300);await p.click(K);await p.waitForTimeout(700);z=await n();ok(z>40,'gemerkter Ausschnitt daneben: eingepasst ('+z+')');
await ev(()=>CAD.HOOKS.elevDraw.push(function probe(){throw new Error('Probe Zusatz')}));await ev(()=>CAD.renderPlan());await p.waitForTimeout(100);z=await n();
ok(z>=voll*.8&&/Ein Teil dieser Ansicht/.test(await p.textContent('#ans')),'Zusatz bricht ab: Schnitt bleibt gezeichnet, Meldung unten ('+z+')');
await ev(()=>{CAD.HOOKS.elevDraw.pop();CAD.HOOKS.elevKote=[()=>{throw new Error('Probe Schnitt')}].concat(CAD.HOOKS.elevKote||[]);CAD.renderPlan()});await p.waitForTimeout(100);z=await n();
ok(z>=voll*.8&&/letzte Bild/.test(await p.textContent('#ans')),'Zeichnen bricht ab: letztes Bild bleibt, Meldung unten ('+z+')');await ev(()=>{CAD.HOOKS.elevKote.shift();CAD.renderPlan()});
// Fadenkreuz: in jedem Bild zusammen
const cdp=await p.context().newCDPSession(p);
for(const v of ['schnitt','plan'])for(const d of [1,.9,1.25]){await cdp.send('Emulation.setDeviceMetricsOverride',{width:1500,height:860,deviceScaleFactor:d,mobile:false});await ev(v=>__cad.setView(v),v);await p.waitForTimeout(400);
 await ev(()=>{window.AB=0;window.NB=0;window.LAUF=true;const R=s=>document.querySelector('#bdxh>.'+s).getBoundingClientRect();(function f(){if(document.body.classList.contains('bdxh')){const b=R('b'),h=R('h'),v=R('v');NB++;AB=Math.max(AB,Math.abs(b.left+b.width/2-v.left-v.width/2),Math.abs(b.top+b.height/2-h.top-h.height/2))}if(LAUF)requestAnimationFrame(f)})()});
 const r=await ev(()=>{const q=CAD.svg.getBoundingClientRect();return[q.left,q.top,q.width,q.height]});for(let i=0;i<40;i++)await p.mouse.move(r[0]+r[2]*(.3+i*.008)+.3,r[1]+r[3]*(.4+(i%7)*.03));
 const q=await ev(()=>{LAUF=false;return[AB,NB,getComputedStyle(CAD.svg).cursor]});ok(q[0]<.05&&q[1]>3&&q[2]==='none',`${v}, Bildschirm ${d*100} %: Quadrat genau auf dem Kreuz (${q[0].toFixed(3)} px in ${q[1]} Bildern)`);
 if(v==='schnitt')await p.screenshot({path:`/tmp/t336-${d}.png`})}
const E=errs.filter(x=>!/Probe /.test(x));if(fehler)E.push(fehler+' Fehler');await zu();console.log('errs',JSON.stringify(E))})().catch(e=>{console.log('FEHLER',e.stack);console.log('errs',JSON.stringify([e.message]));process.exit(1)});
