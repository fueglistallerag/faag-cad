// Brüstung im Grundriss (Christian 25.12.2026): Klick auf die Brüstung wählt die Brüstung (Höhe, Material, Darstellung), Klick in die Fläche nur
// die Terrasse; Vorgabe Aufsicht (Oberkante, Aufbau gestrichelt), umstellbar auf geschnitten.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 ring(M.levels[0].id,[[0,0],[10,0],[10,10],[0,10]]);ring(M.levels[1].id,[[0,0],[6,0],[6,10],[0,10]]);
 M.rooms.push({id:'R1',lv:M.levels[0].id,name:'Zimmer',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});M.cur=M.levels[1].id;C.tool='sel';C.commit();
 C.M.terrasse[0].rand='bruestung';C.commit();C.zoomFit&&C.zoomFit()});await W(900);
const pt=q=>ev(q=>{const s=CAD.W2S(q),r=CAD.svg.getBoundingClientRect(),vb=CAD.svg.viewBox.baseVal;const k=vb&&vb.width?r.width/vb.width:1;return[r.left+(s[0]-(vb?vb.x:0))*k,r.top+(s[1]-(vb?vb.y:0))*k]},q);
// Aufsicht: gestrichelte Schichten, keine Schraffur
let d=await ev(()=>{const g=document.querySelector('#svg g[data-terrbru]');return g?{dash:g.querySelectorAll('[stroke-dasharray]').length,fill:[...g.querySelectorAll('path')].filter(x=>{const f=x.getAttribute('fill');return f&&f!=='none'&&f!=='#fff'}).length}:null});
ok(d&&d.dash>0&&d.fill===0,'Vorgabe Aufsicht: Aufbau gestrichelt, nicht geschnitten '+JSON.stringify(d));
// Klick auf die Brüstung (Mitte der Wand x=8, y=0 → Aussenwand bei y=0, innen ~0.18)
let q=await pt([8,.18]);await p.mouse.click(q[0],q[1]);await W(400);
let s=await ev(()=>({sel:CAD.sel,teil:CAD.selTeil,ttl:(document.querySelector('#props .ttl')||{}).textContent||''}));
ok(/^GT/.test(s.sel||'')&&s.teil==='bru'&&/Brüstung/.test(s.ttl),'Klick auf die Brüstung wählt die Brüstung '+JSON.stringify(s));
await p.fill('#props input[data-hu="hp"]','1.15');await p.press('#props input[data-hu="hp"]','Enter');await W(300);
ok(await ev(()=>Math.abs(CAD.M.terrasse[0].hp-1.15)<1e-6),'Höhe im Feld eingetippt: 1.15');
await p.selectOption('#props select[data-hu="bruAns"]','schnitt');await W(400);
d=await ev(()=>{const g=document.querySelector('#svg g[data-terrbru]');return g?[...g.querySelectorAll('path')].filter(x=>{const f=x.getAttribute('fill');return f&&f!=='none'&&f!=='#fff'}).length:-1});
ok(d>0,'umgestellt: geschnitten wie eine Wand (Schraffur) '+d);
// Klick in die Fläche wählt nur die Terrasse
q=await pt([8,5]);await p.mouse.click(q[0],q[1]);await W(400);
s=await ev(()=>({sel:CAD.sel,teil:CAD.selTeil,ttl:(document.querySelector('#props .ttl')||{}).textContent||'',bcol:[...document.querySelectorAll('#svg g[data-terrbru] [data-t5bru="umriss"]')].map(x=>x.getAttribute('stroke'))}));
ok(/^GT/.test(s.sel||'')&&s.teil!=='bru'&&/Terrasse/.test(s.ttl)&&s.bcol.every(c=>c!=='#0a84ff'),'Klick in die Fläche: Terrasse, Brüstung nicht markiert '+JSON.stringify(s));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
