// Detailplan direkt auf dem Blatt bearbeiten (Christian 25.12.2026): Klick wählt das Teil an Ort, Ziehen, Eigenschaften und Entf ändern das Modell, der Grundriss
// 1:50, der Schnitt und die anderen Zeichnungen stimmen danach überein; Text und Masse gehören nur zum Detailplan. Das Blatt springt dabei nicht.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false},b=C.SYMB.geoS(e).box;e.p=[x1-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',y0+1.1);setz('ZS2','lavabo',y0+1.8);setz('ZS3','dusche',y1-.45);C.commit()});
await p.click('#pbtree [data-g="pl"] [data-pb="nz:"]');await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().nz);
// Lage eines Teils auf dem Blatt, ohne die Zeichnung zu öffnen: Zeichnung k, Punkt in m
const punkt=(k,q)=>p.evaluate(([k,q])=>{const C=CAD,S=C.shCur(),i=S.vps.findIndex(v=>v.v.endsWith('.'+k)),vp=S.vps[i],r=C.renderVP(vp),E=C.M.nz[0],X=C.nasszelle.geo(E),g=X.G.find(g=>g.k===k),b=k==='G'?X.bb:[0,-C.FA,C.nasszelle.blick(X,g).B,X.H];C.renderPlan();
 const x=vp.x-(r.x0+r.w/2)+(q[0]-(b[0]+b[2])/2)*50,y=vp.y-(r.y0+r.h/2)-(q[1]-(b[1]+b[3])/2)*50,s=C.svg.getBoundingClientRect();return[s.left+C.LPV.ox+x*C.LPV.s,s.top+C.LPV.oy+y*C.LPV.s]},[k,q]);
const M=f=>p.evaluate(f),lpv=()=>M(()=>[CAD.LPV.ox,CAD.LPV.oy,CAD.LPV.s]);
const zieh=async(a,d)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(a[0]+d[0]/2,a[1]+d[1]/2,{steps:3});await p.mouse.move(a[0]+d[0],a[1]+d[1],{steps:3});await p.mouse.up()};
const s1=async()=>(await lpv())[2]*50;// Bildpunkte je m

// 1) Waschtisch im Grundriss des Blatts anklicken: gewählt, Eigenschaften rechts, Blatt bleibt genau stehen
const wt=await M(()=>{const X=CAD.nasszelle.geo(CAD.M.nz[0]),b=CAD.SYMB.geoS(CAD.M.symb.find(e=>e.id==='ZS2')).box.map(X.L);return[0,1].map(i=>(Math.min(...b.map(q=>q[i]))+Math.max(...b.map(q=>q[i])))/2)});
let a=await punkt('G',wt),l0=await lpv();await p.mouse.click(...a);
ok(await M(()=>CAD.sel==='ZS2'&&!!document.querySelector('#beakt')&&!!document.querySelector('#props [data-au^="ZS2"]')),'Klick auf dem Blatt wählt den Waschtisch, Eigenschaften rechts');
let l1=await lpv();ok(l0.every((v,i)=>Math.abs(v-l1[i])<.3),'Blatt bleibt stehen '+l1.map(v=>v.toFixed(1)));
{const d=await p.evaluate(a=>document.elementsFromPoint(...a).some(t=>t.closest('#beakt [data-nzapp="ZS2"]')),a),w=await M(()=>{return document.querySelectorAll('#beakt line').length});ok(d&&w>5,'die lebende Zeichnung liegt genau auf der gedruckten');await p.screenshot({path:'/tmp/out/be1.png'})}

// 2) ziehen: Modell, Grundriss und Ansicht ziehen mit
let v0=await M(()=>CAD.M.symb.find(e=>e.id==='ZS2').p.slice());const s=await s1();await zieh(a,[0,-.2*s]);let v1=await M(()=>CAD.M.symb.find(e=>e.id==='ZS2').p.slice());
ok(Math.abs(v1[1]-v0[1]-.2)<.011&&Math.abs(v1[0]-v0[0])<1e-6,'Waschtisch 20 cm der Wand entlang: '+(v1[1]-v0[1]).toFixed(3));
ok(await M(()=>CAD.viewMode==='nz'&&!!document.querySelector('#beblatt [data-vp]')),'immer noch auf dem Blatt');

// 3) Fenster in der Ansicht: nach oben ziehen ändert die Brüstung, zur Seite die Lage
await p.keyboard.press('Escape');await p.keyboard.press('Escape');ok(await M(()=>CAD.viewMode==='layout'),'Esc führt zum ganzen Blatt zurück');
const F=await M(()=>{const C=CAD,X=C.nasszelle.geo(C.M.nz[0]),g=X.G.find(g=>g.k==='A'),V=C.nasszelle.blick(X,g),o=C.M.open.find(o=>{if(o.kind!=='fenster')return false;const w=C.M.walls.find(w=>w.id===o.wall);if(w.lv!==X.r.lv)return false;const q=C.pt(C.infC.get(w.id),o.t,0),u=V.u(q);return u>0&&u<V.B&&Math.abs(V.D(q)-V.far)<.6});return{id:o.id,u:V.u(C.pt(C.infC.get(o.wall),o.t,0)),z:o.sill+o.h/2,sill:o.sill,t:o.t}});
a=await punkt('A',[F.u,F.z]);await p.mouse.click(...a);ok(await M(()=>CAD.sel)===F.id&&await M(()=>!!document.querySelector('#props [data-k="w"],#props [data-ft],#props select')),'Fenster in der Ansicht gewählt');
await zieh(a,[0,.1*s]);let o=await p.evaluate(id=>{const o=CAD.M.open.find(x=>x.id===id);return[o.sill,o.t]},F.id);ok(Math.abs(o[0]-(F.sill-.1))<.011&&o[1]===F.t,'Brüstung '+F.sill+' → '+o[0]);
a=await punkt('A',[F.u,F.z-.1]);await zieh(a,[.1*s,0]);o=await p.evaluate(id=>{const o=CAD.M.open.find(x=>x.id===id);return[o.sill,o.t]},F.id);ok(Math.abs(Math.abs(o[1]-F.t)-.1)<.011,'Lage '+F.t+' → '+o[1]);
// Grundriss 1:50 und Schnittdaten rechnen mit dem gleichen Fenster
ok(await p.evaluate(([id,t])=>{const C=CAD;C.blattEdit.verlassen();C.scale=50;window.__cad.setView('plan');C.renderPlan();const g=document.querySelector(`#svg [data-id="${id}"]`),q=C.W2S(C.pt(C.infC.get(C.M.open.find(o=>o.id===id).wall),t,0)),b=g.getBoundingClientRect(),s=C.svg.getBoundingClientRect();return Math.abs(b.left+b.width/2-s.left-q[0])<b.width/2+2&&Math.abs(b.top+b.height/2-s.top-q[1])<b.height},[F.id,o[1]]),'Grundriss 1:50 zeigt das Fenster am neuen Ort');
await p.evaluate(()=>{CAD.M.curSheet=CAD.sheets().find(s=>s.nz).id;window.__cad.setView('layout')});await p.waitForFunction(()=>CAD.viewMode==='layout'&&document.querySelector('#svg [data-vp]'));

// 4) Wand: erster Klick wählt nur, dann verschieben; Raum wird schmaler, Zeichnung bleibt am Ort
const W=await M(()=>{const C=CAD,X=C.nasszelle.geo(C.M.nz[0]),k=X.G.find(g=>g.k==='D').K[0],m=[0,1].map(i=>(k.a[i]+k.b[i])/2),S=C.z20.stapel(X.r.lv,m,k.d)[0],q=X.L([m[0]+k.d[0]*(S[0]+S[1])/2,m[1]+k.d[1]*(S[0]+S[1])/2]);return{id:S[2].id,q,B:X.bb[2]}});
a=await punkt('G',W.q);const fl=()=>M(()=>CAD.nasszelle.geo(CAD.M.nz[0]).bb[2]);await zieh(a,[.1*s,0]);ok(Math.abs(await fl()-W.B)<1e-6&&await M(()=>CAD.sel)===W.id,'erster Zug wählt die Wand nur');
l0=await lpv();const r0=await M(()=>document.querySelector('#beakt [data-nzapp="ZS1"]').getBoundingClientRect().left);await zieh(a,[.1*s,0]);ok(Math.abs(W.B-await fl()-.1)<.012,'Wand 10 cm verschoben, Raum '+W.B.toFixed(2)+' → '+(await fl()).toFixed(2));
ok(Math.abs(await M(()=>document.querySelector('#beakt [data-nzapp="ZS1"]').getBoundingClientRect().left)-r0)<2,'WC bleibt am Bildschirm stehen');
await p.keyboard.press('Control+z');ok(Math.abs(await fl()-W.B)<1e-6,'Ctrl+Z holt die Wand zurück');

// 5) Decke anklicken: Geschoss und Aufbau rechts; Text nur auf dem Detailplan; Entf löscht im Modell
const hh=await M(()=>CAD.nasszelle.geo(CAD.M.nz[0]).H);a=await punkt('B',[.8,hh+.1]);await p.mouse.click(...a);ok(/^SDK:/.test(await M(()=>CAD.sel))&&await M(()=>/Decke|Geschoss/.test(document.querySelector('#props').textContent)),'Decke in der Ansicht gewählt');
await p.keyboard.press('Escape');await p.click('#props [data-nzt="txt"]');a=await punkt('B',[.6,1.9]);await p.mouse.click(...a);await p.waitForTimeout(150);await p.keyboard.type('Nische 30/30');await p.keyboard.press('Enter');await p.waitForFunction(()=>(CAD.M.nz[0].add||[]).length===1);
ok(await M(()=>!CAD.M.texts.length&&/Nische/.test(document.querySelector('#beakt').textContent)),'Text steht auf dem Blatt, nicht im Modell');
await p.keyboard.press('Escape');a=await punkt('G',await M(()=>{const X=CAD.nasszelle.geo(CAD.M.nz[0]),b=CAD.SYMB.geoS(CAD.M.symb.find(e=>e.id==='ZS1')).box.map(X.L);return[0,1].map(i=>(Math.min(...b.map(q=>q[i]))+Math.max(...b.map(q=>q[i])))/2)}));
await p.mouse.click(...a);ok(await M(()=>CAD.sel)==='ZS1','andere Zeichnung: ein Klick genügt');await p.keyboard.press('Delete');ok(await M(()=>!CAD.M.symb.some(e=>e.id==='ZS1')&&!document.querySelector('#svg [data-nzapp="ZS1"]')),'WC gelöscht, in keiner Zeichnung mehr');await p.keyboard.press('Control+z');
// 6) leere Stelle ziehen verschiebt die Zeichnung auf dem Blatt
{const v=await M(()=>{const v=CAD.shCur().vps[0];return[v.x,v.y]});a=await punkt('G',[1.1,.35]);const t=await p.evaluate(a=>!document.elementsFromPoint(...a).some(t=>t.closest('[data-be],[data-nzapp],[data-tx]')),a);ok(t,'Stelle ist frei');const k=(await lpv())[2];await zieh(a,[20*k,0]);const w=await M(()=>{const v=CAD.shCur().vps[0];return[v.x,v.y]});ok(Math.abs(w[0]-v[0]-20)<.6&&Math.abs(w[1]-v[1])<.6,'Zeichnung 20 mm nach rechts: '+v+' → '+w)}
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
