// Test 391: Messen in Schnitt und Fassade am Ort (Christian 26.12.2026: «Wollte im Schnitt etwas messen, wenn ich auf messen gehe, springt es auf den UG Plan»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(b,t)=>{console.log(b?'ok ':'FEHLER ',t);if(!b)errs.push('FEHLER '+t)};
const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms),vm=()=>ev(()=>CAD.viewMode),tool=()=>ev(()=>CAD.tool);
const S=q=>ev(q=>{const a=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[a[0]+r.left,a[1]+r.top]},q);
const mt=()=>ev(()=>{const t=document.querySelector('#svg [data-messtext]');return t&&t.textContent}),werk=async t=>{await p.click(`#rb [data-t="${t}"]`);await W(150)};
const auf=async k=>{await p.click(`#pbtree [data-pb^="${k}"]`);await W(500)};
// Fenster der Fassade mit bekannter Grösse
for(const [k,name] of [['a:','Fassade'],['s:','Schnitt']]){await auf(k);const v0=await vm(),cur=await ev(()=>CAD.M.cur);await werk('messen');
 ok(await vm()===v0&&await tool()==='messen'&&await ev(()=>CAD.M.cur)===cur,name+': «Messen» bleibt in der Ansicht');
 const g=await ev(k=>{const D=CAD.elevData(),r=k==='s:'?D.cuts.filter(c=>c.u0!==undefined&&c.z1-c.z0>1&&c.z0>=-.01&&!c.poly)[0]:D.items.filter(i=>i.o&&i.t==='w').sort((a,b)=>a.d-b.d)[0];return[r.u0,r.z0,r.u1,r.z1]},k);
 const n0=await ev(()=>CAD.tempo.ruh.n+'|'+CAD.tempo.ruh.z),a=await S([g[0],g[1]]),b=await S([g[0],g[3]]);
 await p.mouse.move(a[0]+3,a[1]+2);await p.mouse.click(a[0]+3,a[1]+2);await p.mouse.move(b[0]+2,b[1]-3,{steps:4});ok(!!await mt(),name+': Länge läuft mit der Maus mit: '+await mt());
 ok(await ev(()=>CAD.tempo.ruh.n+'|'+CAD.tempo.ruh.z)===n0,name+': Mausbewegung zeichnet die Ansicht nicht neu');
 await p.mouse.click(b[0]+2,b[1]-3);const L=await ev(()=>{const m=CAD.bedienung2.MS;return[m.fix,Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1])]});
 ok(L[0]&&Math.abs(L[1]-(g[3]-g[1]))<1e-6,name+': genau von Ecke zu Ecke: '+L[1].toFixed(4)+' = '+(g[3]-g[1]).toFixed(4));ok(!await ev(()=>CAD.sel),name+': Klick wählt nichts an');
 await p.screenshot({path:'/tmp/t391-'+name+'.png'});
 // Länge tippen, Verschieben mit der mittleren Taste, Esc
 await p.mouse.click(a[0],a[1]);await p.mouse.move(a[0]+90,a[1],{steps:3});await p.keyboard.type('2.5');await p.keyboard.press('Enter');await W(100);ok(/^2\.50 m/.test(await mt()||''),name+': getippte Länge: '+await mt());
 await p.mouse.move(700,450);await p.mouse.down({button:'middle'});await p.mouse.move(740,470,{steps:3});await p.mouse.up({button:'middle'});await W(200);ok(/^2\.50 m/.test(await mt()||''),name+': Verschieben lässt das Gemessene stehen');
 await p.keyboard.press('Escape');ok(!await mt()&&await tool()==='messen',name+': Esc löscht das Gemessene');await p.keyboard.press('Escape');ok(await tool()==='sel'&&await vm()===v0,name+': zweites Esc beendet, Ansicht bleibt')}
// andere Ansicht: altes Mass weg
await werk('messen');const q=await S([1,1]);await p.mouse.click(...q);await auf('a:');ok(!await mt(),'Wechsel der Ansicht nimmt das Gemessene mit weg');await ev(()=>CAD.setTool('sel'));
// übrige Werkzeuge
await auf('s:');for(const [t,f,w] of [['kote',()=>/Kote setzen/.test(document.querySelector('#svg').textContent),'Kote'],['detail',()=>true,'Detail'],['wolke',()=>CAD.tool==='wolke','Wolke'],['mass',()=>CAD.tool==='messen','Vermassen misst hier']]){await ev(t=>CAD.setTool(t),t);await W(150);ok(await vm()==='schnitt'&&await ev(f),w+' bleibt im Schnitt');await p.keyboard.press('Escape');await W(80);await ev(()=>CAD.setTool('sel'))}
await ev(()=>CAD.setTool('wall'));await W(200);ok(await vm()==='plan'&&await ev(()=>/Wand.*nur im Grundriss/.test(document.querySelector('#ans').textContent)),'Wand: wechselt in den Grundriss und sagt es');
await ev(()=>CAD.setTool('messen'));await W(100);const u=await S([0,0]),w2=await S([3,0]);await p.mouse.click(...u);await p.mouse.move(w2[0],w2[1],{steps:3});await p.mouse.click(...w2);ok(await ev(()=>!!document.querySelector('#svg [data-b2mess="fix"]')&&!document.querySelector('#svg [data-messen]')),'Grundriss misst wie bisher');
await zu();console.log('errs',JSON.stringify(errs))})();
