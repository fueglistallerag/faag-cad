// Test 396: Bleibende Masse in Schnitt und Fassade, Messen immer zuoberst, Rohrdurchmesser
// Christian 26.12.2026: «Vermessen meinte ich, also zusätzliche Masse setzen. z.B. das Mass vom Sturz über dem Fenster.» · «Wollte den Durchmesser messen. Mass hinter Rohr.»
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(b,t)=>{console.log(b?'ok ':'FEHLER ',t);if(!b)errs.push('FEHLER '+t)};
const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
const S=q=>ev(q=>{const a=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[a[0]+r.left,a[1]+r.top]},q);
const klick=async(q,dx=0,dy=0)=>{const s=await S(q);await p.mouse.move(s[0]+dx,s[1]+dy,{steps:3});await p.mouse.click(s[0]+dx,s[1]+dy)};
const auf=async k=>{await p.click(`#pbtree [data-pb^="${k}"]`);await W(600)},werk=async t=>{await p.click(`#rb [data-t="${t}"]`);await W(200)};
const nah=(x,y,s)=>ev(([x,y,s])=>{CAD.pv.cx=x;CAD.pv.cy=y;CAD.pv.s=s;CAD.sichtNeu()},[x,y,s]).then(()=>W(600));
const masse=()=>ev(()=>CAD.M.smass.length),wert=i=>ev(i=>{const D=CAD.elevData(),d=CAD.M.smass.at(i),c=CAD.schnittmass.kette(d,D,CAD.schnittmass.bezuege(D)),t=CAD.chainGeo(c).ts;return t[t.length-1]-t[0]},i);
const gleich=(a,b)=>Math.abs(a-b)<.0011;
// Schnitt durch ein Fenster legen
await ev(()=>{const M=CAD.M,o=M.open.find(o=>o.tpl==='F120'&&M.walls.find(w=>w.id===o.wall).lv===M.cur),w=M.walls.find(w=>w.id===o.wall),I=CAD.info(w),q=CAD.pt(I,o.t,0),s=M.secs[0];window.__f=o.id;s.a=[q[0]-I.n[0]*3,q[1]-I.n[1]*3];s.b=[q[0]+I.n[0]*3,q[1]+I.n[1]*3];delete s.k;CAD.commit()});
await auf('s:');
const f=await ev(()=>{const D=CAD.elevData(),B=CAD.schnittmass.bezuege(D),o=D.E.O[0]*D.E.u[0]+D.E.O[1]*D.E.u[1],t=B.T.get(window.__f),l=CAD.M.levels.find(l=>l.id===CAD.M.walls.find(w=>w.id===CAD.M.open.find(x=>x.id===window.__f).wall).lv);return t&&{s0:t.s0-o,s1:t.s1-o,z0:t.z0,z1:t.z1,uk:B.Z.get(l.id+':uk'),cut:t.cut}});
ok(f&&f.cut&&f.uk>f.z1,'Fenster ist geschnitten: '+JSON.stringify(f));await nah((f.s0+f.s1)/2,f.z1,170);
await werk('mass');ok(await ev(()=>CAD.viewMode+CAD.tool)==='schnittmass','«Vermassen» bleibt im Schnitt');
const xs=(f.s0+f.s1)/2;await klick([f.s1,f.z1],-3,-2);await klick([f.s1,f.uk],-3,2);await p.keyboard.press('Enter');await klick([f.s1+.4,(f.z1+f.uk)/2]);await W(300);
ok(await masse()===1&&gleich(await wert(0),f.uk-f.z1),'Sturz über dem Fenster vermasst: '+(await wert(0)).toFixed(3)+' = '+(f.uk-f.z1).toFixed(3));
await p.keyboard.press('Escape');await W(200);await p.screenshot({path:'/tmp/t396-sturz.png'});
ok(!await ev(()=>CAD.snapInfo),'kein Fangzeichen bleibt stehen');
await ev(()=>{const o=CAD.M.open.find(x=>x.id===window.__f);o.h-=.1;CAD.commit()});await W(400);ok(gleich(await wert(0),f.uk-f.z1+.1),'Fenster 10 cm niedriger: Mass läuft mit');ok(!await ev(()=>CAD.schnittmass.lose().length||document.querySelectorAll('[data-smlos]').length),'Mass hängt am Bauteil');
// anwählen, verschieben, löschen, zurückholen
const mz=(f.z1-.1+f.uk)/2-.05,lin=await S([f.s1+.4,mz]),b0=await ev(()=>CAD.M.smass[0].base[0]);
await p.mouse.click(lin[0],lin[1]);await W(200);ok(await ev(()=>CAD.kindOf(CAD.sel||'x'))==='smass','Klick wählt das Mass');ok(!await ev(()=>!!document.getElementById('fxbar')),'keine unpassenden Knöpfe in den Eigenschaften');
await p.mouse.move(...lin);await p.mouse.down();await p.mouse.move(lin[0]+50,lin[1],{steps:4});await p.mouse.up();await W(200);ok(await ev(()=>CAD.M.smass[0].base[0])>b0+.1,'Masslinie lässt sich ziehen');
ok(await ev(()=>/data-schnittmass/.test(CAD.renderVP({id:'x',v:'s:'+CAD.M.secs[0].id,sc:50}).inner)),'Mass steht auf dem Planblatt');
await p.keyboard.press('Delete');await W(200);ok(await masse()===0,'Entf löscht');await p.keyboard.press('Control+z');await W(300);ok(await masse()===1,'Rückgängig holt es zurück');
// gespeichert und wieder geladen
ok(await ev(()=>{const j=JSON.parse(JSON.stringify(CAD.M.store||CAD.M));return(j.smass||[]).length===1}),'Mass gehört zur Zeichnung');
// Fassade, waagrecht
await auf('a:');const w=await ev(()=>{const i=CAD.elevData().items.filter(i=>i.o&&i.t==='w').sort((a,b)=>a.d-b.d)[0];return[i.u0,i.z0,i.u1,i.z1]});await nah((w[0]+w[2])/2,w[1],150);
await werk('mass');await klick([w[0],w[1]],2,-2);await klick([w[2],w[1]],-2,-2);await p.keyboard.press('Enter');await klick([(w[0]+w[2])/2,w[1]-.5]);await W(300);ok(await masse()===2&&gleich(await wert(-1),w[2]-w[0]),'Fassade: Fensterbreite waagrecht '+(await wert(-1)).toFixed(3));
await werk('mass').catch(()=>{});await ev(()=>CAD.setTool('mass'));await klick([w[0],w[1]],2,-2);await p.keyboard.press('Escape');ok(await masse()===2&&await ev(()=>CAD.viewMode)==='ansicht','Esc bricht ab, Ansicht bleibt');await ev(()=>CAD.setTool('sel'));
// Grundriss: Rohr und Fallstrang (Formen von mod/kanalisation.js), etwas danach Gezeichnetes liegt trotzdem darunter
await p.click('#pbtree [data-pb="p:EG"]').catch(()=>{});await ev(()=>CAD.setTool('wall'));await ev(()=>CAD.setTool('sel'));await ev(()=>{CAD.kanal=CAD.kanal||{};CAD.kanal.formen=()=>({kanten:[[[0,-5.05],[3,-5.05]],[[0,-4.95],[3,-4.95]]],kreise:[{c:[5,-5],r:.05}]});CAD.HOOKS.planDraw.push(()=>'<g data-rohrtest="1"></g>');CAD.renderPlan()});await nah(3,-5,250);
await ev(()=>CAD.setTool('messen'));const oben=()=>ev(()=>{const t=document.querySelector('[data-b2mess] text'),g=t&&t.closest('[data-oben]');return[t&&t.textContent,!!g&&g===CAD.svg.lastElementChild]});
await klick([1.5,-5.05],1,2);await klick([1.5,-4.95],1,-2);await W(100);let r=await oben();ok(/^Ø 0\.10 m/.test(r[0]||''),'Rohrdurchmesser: '+r[0]);ok(r[1],'Messung liegt zuoberst');
await klick([4.96,-4.97],0,0);await klick([5.04,-5.03],0,0);await W(100);r=await oben();ok(/^Ø 0\.10 m/.test(r[0]||''),'Fallstrang: '+r[0]);await p.screenshot({path:'/tmp/t396-rohr.png'});
await zu();console.log('errs',JSON.stringify(errs))})();
