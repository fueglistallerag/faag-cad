// mod:tab5 – Tab wie Revit (Christian 21.12.2026): Wandkette, Durchschalten übereinanderliegender Bauteile (Grundriss und
// Schnitt, Geschossdecke anwählen), Tab beim Zeichnen beim Werkzeug, Tab nie mehr ins 3D (Taste 3).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a);
 const S=async(x,y)=>ev(([x,y])=>{const s=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},[x,y]);
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const ans=()=>ev(()=>(document.querySelector('#ans')||{}).textContent||'');
 const tag=()=>ev(()=>{const d=document.getElementById('t5tag');return d&&d.style.display!=='none'?d.textContent:''});
 try{
 await W(800);
 // freistehende Wand (nicht verbunden) zum Prüfen der Kette
 await ev(()=>{const C=CAD;C.M.walls.push({id:'W90',lv:'EG',a:[13,1],b:[13,4],type:'IW15'});C.commit();C.select(null)});
 await view(6.5,4,55);await W(300);

 /* ---------- 1. Wand + Tab: Kette ---------- */
 await p.mouse.click(...await S(5,0));await W(300);
 ok(await ev(()=>CAD.sel==='W1'),'Wand W1 angeklickt');
 await p.keyboard.press('Tab');await W(300);
 let r=await ev(()=>({sel:CAD.sel,hl:[...CAD.hl].sort(),vm:CAD.viewMode}));
 ok(r.vm==='plan','Tab bleibt im Grundriss (kein 3D)');
 ok(!r.sel&&r.hl.length===8&&!r.hl.includes('W90')&&['W1','W2','W3','W4','W5','W6','W7','W8'].every(i=>r.hl.includes(i)),'Tab: alle 8 verbundenen Wände gewählt, freistehende W90 nicht '+JSON.stringify(r));
 ok(/Kette/.test(await ans()),'Meldung «Kette»');
 await p.screenshot({path:'/tmp/155-kette.png'});
 await p.keyboard.press('Tab');await W(300);
 r=await ev(()=>({sel:CAD.sel,n:CAD.hl.size}));ok(r.sel==='W1'&&r.n===0,'nochmals Tab: wieder nur W1 '+JSON.stringify(r));
 // freistehende Wand: keine Kette, Meldung
 await p.mouse.click(...await S(13,2.5));await W(300);
 ok(await ev(()=>CAD.sel==='W90'),'W90 angeklickt');
 await p.keyboard.press('Tab');await W(200);
 ok(await ev(()=>CAD.sel==='W90'&&CAD.hl.size===0)&&/keine verbundenen/.test(await ans()),'W90 + Tab: keine verbundenen Wände (Meldung)');
 await p.keyboard.press('Escape');await W(150);await ev(()=>CAD.select(null));await W(150);

 /* ---------- 2. Zeichnen: Tab = Länge → Winkel ---------- */
 await p.keyboard.press('w');await W(1200);
 const nW=await ev(()=>CAD.M.walls.length);await view(6.5,9,55);await W(200);await p.mouse.click(...await S(5,9.5));await W(150);await p.mouse.move(...await S(7,9.5));await W(100);
 await p.keyboard.type('2');await W(100);await p.keyboard.press('Tab');await W(150);
 r=await ev(()=>({a:document.activeElement&&document.activeElement.id,vm:CAD.viewMode,tool:CAD.tool}));
 ok(r.a==='b2A'&&r.vm==='plan'&&r.tool==='wall','beim Zeichnen: Tab springt ins Winkelfeld '+JSON.stringify(r));
 await p.keyboard.press('Escape');await W(100);await p.keyboard.press('Escape');await W(100);await p.keyboard.press('Escape');await W(150);
 r=await ev(()=>({t:CAD.tool,n:CAD.M.walls.length}));ok(r.t==='sel'&&r.n===nW,'Zeichnen abgebrochen, nichts gesetzt '+JSON.stringify(r));

 /* ---------- 3. Maus über der Wand + Tab: durchschalten bis zur Decke ---------- */
 await ev(()=>{CAD.M.cur='OG';CAD.select(null)});await view(6.5,4,55);await W(300);
 const q=await S(2,4.6);await p.mouse.move(q[0],q[1]);await W(100);
 const L=await ev(q=>CAD.unterMaus(q[0],q[1]).map(c=>c.id),q);console.log('  unter der Maus: '+L.join(', '));
 ok(/^W\d+$/.test(L[0])&&L[1]==='SDK:EG','Kandidaten auf der Wand: Wand, Geschossdecke '+L.join());
 {const qr=await S(2,3);const Lr=await ev(q=>CAD.unterMaus(q[0],q[1]).map(c=>c.id),qr);ok(Lr[0]==='SDK:EG'&&/^R/.test(Lr[1]||''),'im Raum: Geschossdecke, Raum '+Lr.join())}
 await p.keyboard.press('Tab');await W(250);
 let t=await tag();ok(/^Wand /.test(t)&&/1\/\d/.test(t),'Tab: Wand vorgemerkt, Schild an der Maus: '+t);
 ok(await ev(()=>!!document.querySelector('#svg #t5ov [stroke-dasharray]')),'vorgemerkt blau gestrichelt');
 ok(await ev(()=>!CAD.sel),'noch nichts gewählt');
 await p.keyboard.press('Tab');await W(250);
 t=await tag();ok(/Geschossdecke über Erdgeschoss/.test(t),'Tab: Geschossdecke vorgemerkt: '+t);
 await p.screenshot({path:'/tmp/155-decke-vorgemerkt.png'});
 await p.mouse.click(q[0],q[1]);await W(400);
 r=await ev(()=>({sel:CAD.sel,cur:CAD.M.cur,props:document.querySelector('#props').textContent,dk:!!document.querySelector('#svg [data-t5dk]'),tag:document.getElementById('t5tag').style.display}));
 ok(r.sel==='SDK:EG'&&r.cur==='OG','Klick wählt die Decke, Geschoss bleibt OG '+JSON.stringify([r.sel,r.cur]));
 ok(/Decke über Erdgeschoss/.test(r.props),'Eigenschaften rechts: Decke über Erdgeschoss');
 ok(r.dk&&r.tag==='none','Decke im Grundriss hervorgehoben, Schild weg');
 await p.screenshot({path:'/tmp/155-decke-gewaehlt.png'});
 await p.keyboard.press('Delete');await W(200);ok(await ev(()=>CAD.sel==='SDK:EG')&&/automatisch/.test(await ans()),'Entf auf der Decke: Hinweis, nichts gelöscht');
 // Esc beendet das Vormerken, Auswahl bleibt
 await p.keyboard.press('Tab');await W(200);ok(!!(await tag()),'Tab: wieder vorgemerkt');
 await p.keyboard.press('Escape');await W(200);
 ok(!(await tag())&&await ev(()=>!document.querySelector('#svg #t5ov')&&CAD.sel==='SDK:EG'),'Esc beendet, Auswahl bleibt');
 // Maus wegbewegen beendet ebenfalls
 await p.keyboard.press('Tab');await W(150);await p.mouse.move(q[0]+60,q[1]+40);await W(200);ok(!(await tag()),'Maus wegbewegen beendet');
 // Durchschalten bis zum Raum und zurück zum Anfang
 await ev(()=>CAD.select(null));await p.mouse.move(q[0],q[1]);await W(100);
 for(let i=0;i<L.length;i++){await p.keyboard.press('Tab');await W(120)}
 t=await tag();ok(new RegExp(L.length+'/'+L.length).test(t),'letztes Element: '+t);
 await p.keyboard.press('Tab');await W(120);ok(/^Wand /.test(await tag()),'danach wieder von vorn');
 await p.keyboard.press('Escape');await W(100);
 await ev(()=>{CAD.M.cur='EG';CAD.select(null);CAD.renderPlan()});await W(200);

 /* ---------- 4. Tab ohne Plan-Bezug: nie 3D; Taste 3 = 3D ---------- */
 await p.mouse.click(...await S(5,0));await W(250);
 await p.mouse.move(...await S(5,2.2));await W(100);// Wand gewählt, Masse sichtbar, Maus im Raum
 await p.keyboard.press('Tab');await W(250);
 ok(await ev(()=>CAD.viewMode==='plan'),'Wand gewählt, Maus im Raum, Tab: bleibt im Grundriss');
 await p.keyboard.press('Escape');await W(150);
 await p.keyboard.press('3');await W(500);ok(await ev(()=>CAD.viewMode==='d3'),'Taste 3: 3D');
 await p.keyboard.press('Tab');await W(300);ok(await ev(()=>CAD.viewMode==='d3'),'im 3D: Tab wechselt nicht zum Plan');
 await p.keyboard.press('3');await W(500);ok(await ev(()=>CAD.viewMode==='plan'),'Taste 3: zurück zum Plan');

 /* ---------- 5. Schnitt: Decke / Wand ---------- */
 await p.click('[data-pb="s:A"]');await W(500);
 ok(await ev(()=>CAD.viewMode==='schnitt'),'Schnitt A offen');
 await view(5,2,60);await W(300);
 const u=await ev(()=>{const c=CAD.elevData().cuts.find(c=>c.mat==='beton'&&!c.poly&&c.z0>2&&c.z1<2.8&&c.u1-c.u0>1);return c?[(c.u0+c.u1)/2,(c.z0+c.z1)/2]:null});// Deckenstärke nach Bürostandard, nicht fest
 const qs=await S(u[0],u[1]);await p.mouse.move(qs[0],qs[1]);await W(100);
 const Ls=await ev(q=>CAD.unterMaus(q[0],q[1]).map(c=>c.id),qs);console.log('  Schnitt unter der Maus: '+Ls.join(', '));
 ok(Ls.includes('SDK:EG'),'Schnitt: Decke unter der Maus');
 let n=0;for(;n<Ls.length;n++){if(/Geschossdecke/.test(await tag()))break;await p.keyboard.press('Tab');await W(150)}
 ok(/Geschossdecke über Erdgeschoss/.test(await tag()),'Schnitt: Tab bis zur Decke: '+await tag());
 await p.screenshot({path:'/tmp/155-schnitt.png'});
 await p.mouse.click(qs[0],qs[1]);await W(300);
 ok(await ev(()=>CAD.sel==='SDK:EG'),'Schnitt: Klick wählt die Decke');
 // Wand im Schnitt (unter der Decke)
 const uw=await ev(()=>{const D=CAD.elevData(),c=D.cuts.find(c=>c.mat!=='beton'&&c.z1-c.z0>2&&!c.poly);return c?[(c.u0+c.u1)/2,(c.z0+c.z1)/2]:null});
 if(uw){const qw=await S(uw[0],uw[1]);await ev(()=>CAD.select(null));await p.mouse.move(qw[0],qw[1]);await W(100);
  const Lw=await ev(q=>CAD.unterMaus(q[0],q[1]).map(c=>c.id),qw);console.log('  Schnitt Wand: '+Lw.join(', '));
  ok(Lw.some(i=>/^W\d/.test(i)),'Schnitt: Wand unter der Maus');}
 await p.keyboard.press('Escape');
 }catch(e){console.log('FEHLER '+e.message)}
 console.log('errs',errs);await zu()})();
