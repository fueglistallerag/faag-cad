// Test 399: Wer ein Werkzeug wählt, hebt die Auswahl auf (Christian 26.12.2026: «Ich wollte eine Wand zeichnen. Die Kücheninsel war aber noch angewählt …
// Wenn ich auf die Wand klicke, dann sollte das wie rausgehen, diese Eigenschaften, und nur noch die Wand anzeigen»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1680,height:950}});const ok=(b,t)=>{console.log(b?'ok ':'FEHLER ',t);if(!b)errs.push('FEHLER '+t)};
const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);const S=q=>ev(q=>{const a=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[a[0]+r.left,a[1]+r.top]},q);
const ids=await ev(()=>{const M=CAD.M,r=M.rooms.filter(r=>r.lv===M.cur).sort((a,b)=>CAD.polyArea(b.poly)-CAD.polyArea(a.poly))[0],xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]);const s={id:CAD.nid('ZS'),lv:M.cur,s:Object.keys(CAD.SYMB.SYM).find(k=>/insel/i.test(k+CAD.SYMB.SYM[k].n)),p:[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2],rot:0,mir:false};M.symb.push(s);CAD.commit();return{insel:s.id,wand:M.walls.find(w=>w.lv===M.cur).id,fenster:M.open.find(o=>o.kind==='fenster').id,raum:r.id,alle:CAD.TOOLS.map(t=>t[0]).filter(t=>t!=='sel')}});
const sicht=()=>ev(()=>{const v=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden',m=document.getElementById('fxbar');return{sel:CAD.sel,hl:CAD.hl.size,tool:CAD.tool,oben:(document.querySelector('#bfl .bfn')||{}).textContent,offen:document.querySelectorAll('#bfl .bfa:not(:disabled)').length,mini:!!(m&&v(m)&&m.classList.contains('k3bar')),props:[...document.querySelectorAll('#props input,#props select')].filter(v).length,titel:(document.querySelector('#props .ttl')||{}).textContent||''}});
const leer=s=>!s.sel&&!s.hl&&s.offen===0&&!s.mini&&!/Symbol|Insel|Wand W|Fenster F/.test(s.oben+s.titel);
await ev(i=>CAD.select(i),ids.insel);await W(400);const v0=await sicht();console.log(JSON.stringify(v0));ok(v0.offen>0&&v0.mini&&v0.props>0,'Kücheninsel gewählt: Befehle oben, am Bauteil und links');await p.screenshot({path:'/tmp/t399-vorher.png'});
await p.click('#rb [data-t="wall"]');await W(400);const v1=await sicht();ok(v1.tool==='wall'&&leer(v1),'Klick auf «Wand»: nur noch die Wand '+JSON.stringify(v1));await p.screenshot({path:'/tmp/t399-nachher.png'});
// Wand zeichnen: links bleibt das Werkzeug, die alte Auswahl kommt nicht zurück
{const b=await ev(()=>CAD.extents(CAD.M.cur)),n=await ev(()=>CAD.M.walls.length);for(const q of [[b[0]-2,b[1]],[b[0]-2,b[1]+1.5]]){const s=await S(q);await p.mouse.move(...s,{steps:3});await p.mouse.click(...s);await W(100)}await W(300);const v=await sicht();ok(await ev(()=>CAD.M.walls.length)===n+1&&v.tool==='wall'&&v.sel!==ids.insel,'Wand gezeichnet '+JSON.stringify(v));await p.screenshot({path:'/tmp/t399-gezeichnet.png'})}
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(200);
// jedes Werkzeug, aus verschiedener Auswahl
const braucht=new Set(['stutzen','runden']);const schlecht=[];
for(const t of ids.alle){for(const w of [ids.insel,ids.wand]){await ev(()=>{if(CAD.viewMode!=='plan')__cad.setView('plan');CAD.setTool('sel')});await ev(i=>CAD.select(i),w);await W(60);await ev(t=>CAD.setTool(t),t);await W(120);const s=await sicht();await ev(()=>CAD.EA.katClose());if(braucht.has(t)?(w===ids.wand)!==(s.sel===w)||w!==ids.wand&&!leer(s):!leer(s))schlecht.push(t+' '+w+' '+JSON.stringify(s))}}
ok(!schlecht.length,ids.alle.length+' Werkzeuge: keines lässt die alte Auswahl stehen '+schlecht.join('\n'));
// mehrere gewählt, Taste statt Klick
await ev(()=>{if(CAD.viewMode!=='plan')__cad.setView('plan');CAD.setTool('sel')});await ev(L=>{CAD.sel=null;CAD.hl=new Set(L);CAD.refresh(false)},[ids.wand,ids.raum]);await p.keyboard.press('Control+a');await W(200);ok(await ev(()=>CAD.hl.size)>3,'mehrere gewählt');
await p.keyboard.type('wa');await W(300);let s=await sicht();ok(s.tool==='wall'&&leer(s),'Kürzel WA hebt die Mehrfachauswahl auf');
// Schnitt
await ev(()=>CAD.setTool('sel'));await p.click('#pbtree [data-pb^="s:"]');await W(500);await ev(i=>CAD.select(i),ids.fenster);await W(200);await p.click('#rb [data-t="mass"]');await W(300);s=await sicht();ok(s.tool==='mass'&&leer(s)&&await ev(()=>CAD.viewMode)==='schnitt','Schnitt: «Vermassen» hebt die Auswahl auf');
// Zurück zur Auswahl lässt Gewähltes stehen
await ev(()=>{__cad.setView('plan');CAD.setTool('sel')});await ev(i=>CAD.select(i),ids.insel);await ev(()=>CAD.setTool('sel'));await W(150);ok((await sicht()).sel===ids.insel,'«Wählen» hebt nichts auf');
await zu();console.log('errs',JSON.stringify(errs))})();
