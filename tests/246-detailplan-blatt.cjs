// Test 246 (mod:detailplan mit mod:blattedit und mod:blatt3d, Christian 25.12.2026): Treppen- und Küchenplan 1:20 direkt auf dem Blatt ändern. Treppe, Treppenloch
// und Zeilenende ziehen, das Modell und damit Grundriss 1:50, Schnitt und Listen ziehen mit; Text bleibt nur im Detailplan; Esc und Ctrl+Z; 3D-Ausschnitt.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)},M=(f,a)=>p.evaluate(f,a);
await M(()=>{const C=CAD;C.M.stairs=[{id:'S9',lv:'EG',a:[2,3],dir:[1,0],w:1.1,g:.28,fx:{form:'gerade'},hl:{l:1,r:0}}];C.M.symb=(C.M.symb||[]).filter(e=>e.s!=='kueche');C.M.symb.push({id:'ZSK',lv:'EG',s:'kueche',p:[4,6.5],rot:0,mir:false,w:3.6,mods:['h','k','s','h','g','u']});C.commit()});
await M(()=>CAD.detailplan.bereit);
const blatt=async k=>{await p.click(`#pbtree [data-pb="${k}"]`);await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().dp&&document.querySelector('#svg [data-vp]'))};
const zieh=async(a,d)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+d[0]/2,a[1]+d[1]/2,{steps:3});await p.mouse.move(a[0]+d[0],a[1]+d[1],{steps:3});await p.mouse.up()};
// Zeichnung v auf dem Blatt: Punkt (m, y nach oben) → Bildschirm
const punkt=(v,q)=>M(([v,q])=>{const C=CAD,S=C.shCur(),vp=S.vps.find(x=>x.v.startsWith('dp:')&&x.v.endsWith('.'+v)),r=C.renderVP(vp);C.renderPlan();const x=vp.x-(r.x0+r.w/2)+q[0]*50,y=vp.y-(r.y0+r.h/2)-q[1]*50,s=C.svg.getBoundingClientRect();return[s.left+C.LPV.ox+x*C.LPV.s,s.top+C.LPV.oy+y*C.LPV.s]},[v,q]);
const mitte=s=>M(s=>{const b=document.querySelector(s).getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]},s),jm=()=>M(()=>CAD.LPV.s*50);
const st=()=>M(()=>{const s=CAD.M.stairs[0];return{a:s.a.slice(),loch:CAD.STX.lochS(s),hand:!!s.lochHand}});

// 1) Treppe im Grundriss des Blatts wählen und ziehen
await blatt('dptr:');const q0=await st(),lp=()=>M(()=>[CAD.LPV.ox,CAD.LPV.oy,CAD.LPV.s]);let l0=await lp();
const L=await M(()=>{const G=CAD.STX.shape(CAD.M.stairs[0]);return G.at(G.tot*.3).c});let a=await punkt('G',L);await p.mouse.click(...a);
ok(await M(()=>CAD.sel==='S9'&&!!document.querySelector('#beakt')),'Klick auf dem Blatt wählt die Treppe');
ok((await lp()).every((v,i)=>Math.abs(v-l0[i])<.3),'Blatt bleibt stehen');
let s=await jm();await zieh(a,[.4*s,0]);let q=await st();ok(Math.abs(q.a[0]-q0.a[0]-.4)<.03&&Math.abs(q.a[1]-q0.a[1])<.03,'Treppe im Grundriss 40 cm verschoben: '+q0.a+' → '+q.a);
ok(await M(()=>CAD.viewMode!=='plan'&&!!document.querySelector('#beblatt [data-vp]')),'immer noch auf dem Blatt');
await p.keyboard.press('Control+z');q=await st();ok(Math.abs(q.a[0]-q0.a[0])<1e-6,'Ctrl+Z holt die Treppe zurück');
await p.keyboard.press('Escape');await p.keyboard.press('Escape');ok(await M(()=>CAD.viewMode==='layout'),'Esc führt zum ganzen Blatt zurück');

// 2) Schnitt: Treppe ziehen, dann Lochkante
const mitteS=()=>M(()=>{const g=document.querySelector('#beakt [data-be="S9"]');if(!g)return null;const b=g.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]});
a=await punkt('1',await M(()=>{const G=CAD.STX.shape(CAD.M.stairs[0]);return[.9+G.tot/2,G.n*G.r/2-.1]}));await p.mouse.click(...a);ok(await M(()=>CAD.sel)==='S9'&&!!await mitteS(),'Treppe im Schnitt gewählt');
await zieh(a,[-.2*s,0]);q=await st();ok(Math.abs(q.a[0]-q0.a[0]+.2)<.012,'im Schnitt 20 cm zurück: '+q.a[0].toFixed(3));
a=await mitte('#beakt [data-dpg="loch"]');const h0=await st();await zieh(a,[-.3*s,0]);q=await st();ok(q.hand&&Math.abs(q.loch-h0.loch+.3)<.03,'Treppenloch 30 cm länger: '+h0.loch.toFixed(2)+' → '+q.loch.toFixed(2));
ok(await M(()=>{const C=CAD,s=C.M.stairs[0],h=C.STX.holes(s)[0],X=(h.poly?h.poly.map(p=>p[0]):[h[0],h[2]]),G=C.STX.shape(s);return Math.abs(Math.min(...X)-(s.a[0]+C.STX.lochS(s)))<.03}),'das Loch der Decke (Grundriss 1:50, 3D, Schnitt) hat die gleiche Kante');
// 3) Text gehört nur zum Detailplan
await p.keyboard.press('Escape');await p.click('#props [data-nzt="txt"]');a=await punkt('1',[1.2,2.2]);await p.mouse.click(...a);await p.waitForFunction(()=>document.activeElement&&document.activeElement.tagName==='INPUT'&&!document.activeElement.closest('#props'));await p.keyboard.type('Handlauf Eiche');await p.keyboard.press('Enter');
await p.waitForFunction(()=>CAD.M.dp.some(e=>(e.add||[]).length===1));ok(await M(()=>!CAD.M.texts.some(t=>/Eiche/.test(t.txt))&&/Handlauf Eiche/.test(document.querySelector('#beakt').textContent)),'Text steht im Detailplan, nicht im Grundriss');
await p.keyboard.press('Escape');await p.keyboard.press('Escape');

// 4) Küche: rechtes Ende ziehen, Gesamtlänge im Modell und auf dem Blatt gleich
await blatt('dpku:');const k0=await M(()=>CAD.SYMB.symSize(CAD.M.symb.find(e=>e.id==='ZSK'))[0]);
a=await M(()=>{const g=document.querySelector('#svg [data-vp]');return!!g});a=await punkt('A',await M(()=>{const g=CAD.detailplan.gruppen('kueche')[0];return[0,0]}));
s=await jm();await p.mouse.click(a[0]+s*1.6,a[1]-s*.5);ok(await M(()=>CAD.sel)==='ZSK','Küche in der Ansicht gewählt');
a=await mitte('#beakt [data-dpg="ZSK:b"]');const re=await M(()=>{const a=document.querySelector('#beakt [data-dpg="ZSK:a"]').getBoundingClientRect(),b=document.querySelector('#beakt [data-dpg="ZSK:b"]').getBoundingClientRect();return b.left>a.left?1:-1});
await zieh(a,[-re*.6*s,0]);const k1=await M(()=>CAD.SYMB.symSize(CAD.M.symb.find(e=>e.id==='ZSK'))[0]);ok(Math.abs(k0-k1-.6)<.02,'Zeile 60 cm kürzer: '+k0.toFixed(2)+' → '+k1.toFixed(2));
await p.keyboard.press('Escape');await p.keyboard.press('Escape');
ok(await M(k=>{const C=CAD,S=C.shCur(),d=document.createElement('div');d.innerHTML='<svg>'+C.paperSvg(S,true)+'</svg>';C.renderPlan();return[...d.querySelectorAll('text')].some(t=>t.textContent===k)},k1.toFixed(2)),'Blatt zeigt die neue Länge '+k1.toFixed(2));

// 5) 3D-Ausschnitt: ein Bild je Blatt, im Druck gezeichnet
ok(await M(()=>CAD.sheets().filter(S=>S.dp).every(S=>{const v=S.vps.filter(v=>v.v.startsWith('b3:dp.'));return v.length===1&&CAD.blatt3d.machen(v[0],'bild').u.length>5000})),'je Blatt ein gezeichneter 3D-Ausschnitt');
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
