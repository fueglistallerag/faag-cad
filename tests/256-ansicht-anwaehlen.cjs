// Fassade und Schnitt: alles Gezeichnete anwählen (Christian 25.12.2026: «dass ich hier alles anwählen kann, also z.B. auch die Brüstung und
// das Dachwasser»): Brüstung, Terrasse, Fallrohr, Stütze, Terrain; Umriss beim Überfahren ohne neu zu zeichnen; ziehen, wo sinnvoll. Erfunden.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;if(M.roof)M.roof.typ='flach';M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])};
 ring(M.levels[0].id,[[0,0],[10,0],[10,10],[0,10]]);ring(M.levels[1].id,[[0,0],[6,0],[6,10],[0,10]]);
 M.rooms.push({id:'R1',lv:M.levels[0].id,name:'Zimmer',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});
 M.store.stuetzen=[{id:'BS901',lv:M.levels[0].id,p:[13,1],form:'eckig',b:.25,t:.25,rot:0,mat:'beton'}];M.cur=M.levels[1].id;C.tool='sel';C.commit();
 C.M.terrasse[0].rand='bruestung';C.commit();M.ans='sued';__cad.setView('ansicht')});await W(900);
// Punkt, an dem das Teil zuoberst liegt
const pt=(id,bru)=>ev(([id,bru])=>{for(const e of document.querySelectorAll('[data-bhit] [data-id="'+id+'"]')){if(!!e.dataset.terrbru!==!!bru)continue;const b=e.getBoundingClientRect();for(let i=1;i<24;i++)for(let m=1;m<24;m++){const x=b.x+b.width*i/24,y=b.y+b.height*m/24;if(document.elementFromPoint(x,y)===e)return[x,y]}}return null},[id,bru]);
const gt=await ev(()=>CAD.M.terrasse[0].id),ids=await ev(()=>[...new Set([...document.querySelectorAll('[data-bhit] [data-id]')].map(e=>e.dataset.id))]);
const gr=ids.find(i=>/^GR/.test(i));
// Überfahren: Umriss und Name, Zeichnung bleibt stehen
let q=await pt(gt,true);ok(!!q,'Brüstung hat eine Trefferfläche');await ev(()=>{window.N=0;const f=CAD.elevData;const o=new MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes)if(n.id!=='bbov')window.N++});o.observe(document.getElementById('svg')||CAD.svg,{childList:true})});
await p.mouse.move(q[0]-2,q[1]);await p.mouse.move(q[0],q[1]);let s=await ev(()=>({ov:(document.getElementById('bbov')||{}).childElementCount,t:(document.getElementById('bbovt')||{}).textContent,N:window.N}));
ok(s.ov>0&&s.t==='Brüstung'&&s.N===0,'Überfahren zeigt die Brüstung, ohne neu zu zeichnen '+JSON.stringify(s));
// Anwählen
const wahl=()=>ev(()=>({sel:CAD.sel,teil:CAD.selTeil||null,ttl:(document.querySelector('#props .ttl')||{}).textContent||''}));
const klick=async(id,bru)=>{const q=await pt(id,bru);if(!q)return{};await p.mouse.click(q[0],q[1]);await W(250);const r=await wahl();return{...r,q}};
s=await klick(gt,true);ok(s.sel===gt&&s.teil==='bru'&&/Brüstung/.test(s.ttl),'Klick wählt die Brüstung '+JSON.stringify(s));
// Brüstung hochziehen
const hp0=await ev(()=>CAD.huelle.terr(CAD.M.terrasse[0].lv).map(t=>t.zp-t.ok)[0]);q=await pt(gt,true);const px=await ev(()=>Math.abs(CAD.W2S([0,1])[1]-CAD.W2S([0,0])[1]));
await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move(q[0],q[1]-px*.1);await p.mouse.move(q[0],q[1]-px*.2);await p.mouse.up();await W(300);
let hp=await ev(()=>CAD.M.terrasse[0].hp);ok(Math.abs(hp-hp0-.2)<.03,'Brüstung nach oben gezogen: '+hp0+' → '+hp);
await p.keyboard.press('Control+z');await W(300);hp=await ev(()=>CAD.huelle.terr(CAD.M.terrasse[0].lv).map(t=>t.zp-t.ok)[0]);ok(Math.abs(hp-hp0)<1e-6,'Ctrl+Z holt die Höhe zurück');
if(gr){s=await klick(gr);ok(s.sel===gr&&/Fallrohr/.test(s.ttl),'Klick wählt das Fallrohr '+JSON.stringify(s))}else ok(false,'Fallrohr hat eine Trefferfläche '+ids);
if(gr){// seitlich ziehen: folgt der Maus an der Fassade, bleibt vor der Wand, Ctrl+Z holt es zurück
 const ort=()=>ev(id=>{const r=CAD.findAny(id);return{p:[...r.p],auto:r.auto}},gr),r0=await ort();q=await pt(gr);const ri=r0.p[0]>5?-1:1,dx=ri*1.5;
 await p.mouse.move(q[0],q[1]);await p.mouse.down();for(const t of [.3,.7,1]){await p.mouse.move(q[0]+dx*px*t,q[1]);await W(60)}await p.mouse.up();await W(300);
 const r1=await ort();ok(Math.abs(r1.p[0]-r0.p[0]-dx)<.08&&Math.abs(r1.p[1]-r0.p[1])<.03&&!r1.auto,'Fallrohr seitlich gezogen '+JSON.stringify([r0,r1]));
 await p.keyboard.press('Control+z');await W(300);const r2=await ort();ok(Math.abs(r2.p[0]-r0.p[0])<1e-6,'Ctrl+Z stellt das Fallrohr zurück '+JSON.stringify(r2))
 // von hinten nicht zu sehen, also dort nicht anwählbar (Fassade gegenüber)
 await ev(()=>{CAD.select(null);CAD.M.ans='nord';__cad.setView('ansicht')});await W(500);ok(!await ev(id=>!!document.querySelector('[data-bhit] [data-id="'+id+'"]'),gr),'hinter dem Haus nicht anwählbar');
 await ev(()=>{CAD.M.ans='sued';__cad.setView('ansicht')});await W(500)}
s=await klick('BS901');ok(s.sel==='BS901','Klick wählt die Stütze '+JSON.stringify(s));
q=await pt('BS901');await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move(q[0]+px*.2,q[1]);await p.mouse.move(q[0]+px*.5,q[1]);await p.mouse.up();await W(300);
s=await ev(()=>CAD.M.stuetzen[0].p);ok(Math.abs(s[0]-13.5)<.06&&s[1]===1,'Stütze seitlich gezogen '+JSON.stringify(s));
s=await klick('TERR:');ok(s.sel==='TERR:'&&/Terrain/.test(s.ttl),'Klick wählt das Terrain '+JSON.stringify(s));
const n0=await ev(()=>JSON.stringify(CAD.M).length);await p.keyboard.press('Delete');await W(150);ok(await ev(()=>JSON.stringify(CAD.M).length)===n0,'Entf löscht das Terrain nicht');
// Schnitt durch die Terrasse
await ev(()=>{const C=CAD;C.select(null);C.secGet();C.M.secs=[{id:'A',a:[-2,5],b:[14,5]}];C.M.secA='A';__cad.setView('schnitt')});await W(700);
s=await klick(gt,true);ok(s.sel===gt&&s.teil==='bru','Schnitt: Klick wählt die Brüstung '+JSON.stringify(s));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
