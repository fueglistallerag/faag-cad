// mod:treppe2 – Treppe nachträglich ändern (drehen, spiegeln, umdrehen, Form, Fang an der Wand mit Fuge, Podest-Griff,
// Stufen je Lauf), Innenecke eckig, Treppenloch automatisch (Meldung nur bei Handkürzung, Beheben), Unterzug von Auflager zu Auflager.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const W=(ms=250)=>p.waitForTimeout(ms);
 const S=w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
 const ev=(f,a)=>p.evaluate(f,a);
 const box=sel=>ev(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
 const auf=id=>ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),G=C.STX.shape(st),b=C.svg.getBoundingClientRect();
  for(const f of [.5,.4,.6,.3,.7,.2,.8])for(const t of [.5,.3,.7]){const q=G.at(G.tot*f),w=[q.l[0]+(q.r[0]-q.l[0])*t,q.l[1]+(q.r[1]-q.l[1])*t],s=C.W2S(w),e=document.elementFromPoint(b.left+s[0],b.top+s[1]),h=e&&e.closest('[data-id]');if(h&&h.dataset.id===id)return[b.left+s[0],b.top+s[1]]}return null},id);
 const menu=async(id,txt)=>{const q=await auf(id);await p.mouse.click(q[0],q[1],{button:'right'});await W(200);const m=await ev(()=>((document.querySelector('#kxMenu')||{}).innerText||''));if(txt)await p.locator('#kxMenu .it',{hasText:txt}).first().click();await W(300);return m};
 const typeIn=async v=>{await p.keyboard.press('Control+a');await p.keyboard.type(String(v));await p.keyboard.press('Enter');await W(300)};
 try{
 await W(900);
 // Raum 6 × 4 m mit Innenwänden, gerade Treppe frei im Raum
 const sid=await ev(()=>{const C=CAD,M=C.M,Wl=(a,b)=>M.walls.push({id:C.nid('W'),lv:'EG',a,b,type:'IW15'});
  Wl([20,0],[26,0]);Wl([26,0],[26,4]);Wl([26,4],[20,4]);Wl([20,4],[20,0]);
  M.rooms.push({id:C.nid('R'),lv:'EG',name:'Treppe',nutz:'Verkehr',poly:[[20.075,.075],[25.925,.075],[25.925,3.925],[20.075,3.925]]});
  const st=C.mkStair('EG',[22,1.7],[24,1.7],1.0);M.stairs.push(st);C.commit();C.pv.cx=23;C.pv.cy=2;C.pv.s=110;C.renderPlan();return st.id});
 await W(500);
 // 1. Anwählen: Drehgriff da
 let q=await auf(sid);await p.mouse.click(q[0],q[1]);await W(300);
 ok(await ev(id=>CAD.sel===id,sid)&&!!await box('#svg [data-tr2="rot"]'),'Treppe gewählt, Drehgriff sichtbar');
 // 2. Ziehen an die untere Wand: rastet mit 2 cm Fuge ein
 const gap0=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st);return Math.min(...G.outline.map(p=>p[1]))-CAD.tw(CAD.M.walls.find(w=>w.a[0]===20&&w.a[1]===0))/2},sid);
 q=await auf(sid);const dy=(gap0-.06)*110;await p.mouse.move(q[0],q[1]);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(q[0],q[1]+dy*i/8);await W(30)}
 ok(!!await box('#svg [data-tr2ed^="fg:"]'),'beim Ziehen: Mass «Fuge» zur Wand sichtbar');
 await p.mouse.up();await W(300);
 const g1=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st);return Math.min(...G.outline.map(p=>p[1]))-CAD.tw(CAD.M.walls.find(w=>w.a[0]===20&&w.a[1]===0))/2},sid);
 ok(Math.abs(g1-.02)<1e-4,'an der Wandoberfläche eingerastet, Fuge 2 cm ('+(g1*100).toFixed(2)+' cm)');
 await p.screenshot({path:'/tmp/114-fuge.png'});
 // 3. Fuge antippen, 5 eintippen
 const fg=await ev(()=>{const e=[...document.querySelectorAll('#svg [data-tr2ed^="fg:"]')].find(g=>/2 cm/.test(g.textContent));if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});
 ok(!!fg,'Mass «2 cm» zur Wand');await p.mouse.click(fg[0],fg[1]);await W(150);await typeIn(5);
 const g2=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st);return[Math.min(...G.outline.map(p=>p[1]))-CAD.tw(CAD.M.walls.find(w=>w.a[0]===20&&w.a[1]===0))/2,st.fuge]},sid);
 ok(Math.abs(g2[0]-.05)<1e-4&&Math.abs(g2[1]-.05)<1e-6,'Fuge 5 cm eingetippt: Treppe rückt ab ('+(g2[0]*100).toFixed(2)+' cm)');
 // 4. Drehgriff: Klick = 90°
 const d0=await ev(id=>CAD.M.stairs.find(s=>s.id===id).dir.map(v=>Math.round(v)),sid);
 let rg=await box('#svg [data-tr2="rot"]');await p.mouse.click(rg[0],rg[1]);await W(300);
 const d1=await ev(id=>CAD.M.stairs.find(s=>s.id===id).dir.map(v=>Math.round(v)),sid);
 ok(d0.join()==='1,0'&&d1.join()==='0,1','Klick auf Drehgriff: 90° gedreht ('+d0+' → '+d1+')');
 // ziehen mit Shift: 15°-Schritte
 rg=await box('#svg [data-tr2="rot"]');const cc=await S(await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),P=CAD.STX.shape(st).outline,xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);return[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]},sid));
 {const r=150,a0=-Math.PI/2;/* Griff sitzt in der Mitte (Christian 26.12.2026): herausziehen, dann schwenken */await p.keyboard.down('Shift');await p.mouse.move(rg[0],rg[1]);await p.mouse.down();await p.mouse.move(cc[0],cc[1]-r,{steps:3});
  for(let i=1;i<=6;i++){const a=a0-i*(31/6)*Math.PI/180;await p.mouse.move(cc[0]+r*Math.cos(a),cc[1]+r*Math.sin(a));await W(30)}await p.mouse.up();await p.keyboard.up('Shift');await W(300)}
 const an=await ev(id=>{const d=CAD.M.stairs.find(s=>s.id===id).dir;return Math.round(Math.atan2(d[1],d[0])*180/Math.PI)},sid);
 ok(an===120,'Drehgriff mit Shift ziehen: 15°-Schritte (jetzt '+an+'°)');
 await p.click('#undo');await W(400);
 // 5. Rechtsklick: Form › L-Treppe
 let m=await menu(sid);
 ok(/Spiegeln links\/rechts/.test(m)&&/Form/.test(m)&&/Wandabstand/.test(m)&&/Drehen 90/.test(m),'Rechtsklick: Drehen, Spiegeln, Form, Wandabstand: '+m.replace(/\n/g,' | ').slice(0,200));
 await p.locator('#kxMenu .it',{hasText:'Form'}).first().click();await W(200);
 await p.locator('#kxMenu .it',{hasText:'L-Treppe mit Podest'}).first().click();await W(400);
 ok(await ev(id=>CAD.M.stairs.find(s=>s.id===id).fx.form==='L',sid),'Form gewechselt: L-Treppe');
 // Treppe an einen freien Platz in der Mitte legen, wählen
 await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id);st.a=[21,.8];st.dir=[1,0];CAD.commit();CAD.select(id)},sid);await W(400);
 // 6. Stufen je Lauf und Podest-Griff
 const r0=await ev(id=>{const R=CAD.treppe2.runInfo(CAD.M.stairs.find(s=>s.id===id));return[R.a,R.b]},sid);
 const la=await box('#svg [data-tr2ed="ra"]'),lb=await box('#svg [data-tr2ed="rb"]');
 ok(!!la&&!!lb&&await ev(()=>/\d+ Stufen/.test(document.querySelector('#svg [data-tr2ed="ra"]').textContent)),'Stufenzahl je Lauf im Plan ('+r0.join(' + ')+')');
 await p.screenshot({path:'/tmp/114-L.png'});await p.screenshot({path:'/tmp/treppe2-ergebnis.png'});
 await p.mouse.click(la[0],la[1]);await W(150);await typeIn(6);
 const r1=await ev(id=>{const R=CAD.treppe2.runInfo(CAD.M.stairs.find(s=>s.id===id));return[R.a,R.b]},sid);
 ok(r1[0]===6&&r1[0]+r1[1]===r0[0]+r0[1],'1. Lauf «6» eingetippt: '+r1.join(' + '));
 const pg=await box('#svg [data-tr2="pod"]');ok(!!pg,'Podest-Griff sichtbar');
 await p.mouse.move(pg[0],pg[1]);await p.mouse.down();for(let i=1;i<=6;i++){await p.mouse.move(pg[0]+i*9,pg[1]);await W(30)}await p.mouse.up();await W(300);
 const r2=await ev(id=>{const R=CAD.treppe2.runInfo(CAD.M.stairs.find(s=>s.id===id));return[R.a,R.b]},sid);
 ok(r2[0]>r1[0]&&r2[0]+r2[1]===r0[0]+r0[1],'Podest gezogen: Stufen springen um ('+r1.join('+')+' → '+r2.join('+')+')');
 // 7. Gewendelte Ecke: Innenecke eckig, «Auge rund» als Option
 await menu(sid,'Gewendelte Ecke statt Podest');
 ok(await ev(id=>CAD.M.stairs.find(s=>s.id===id).fx.form==='v4',sid),'Podest → gewendelte Ecke (viertelgewendelt)');
 const ecke=()=>ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st),o=G.P[0].len,T=G.P[1],m=G.at(o+T.len/2).l;
  // Innenecke = Schnitt der Innenkanten von Lauf 1 und Lauf 2
  const A=G.at(o).l,B=G.at(o+T.len).l,u=st.dir,cx=A[0]+u[0]*(B[0]-A[0])*Math.abs(u[0])+0,Q=Math.abs(u[0])>.5?[B[0],A[1]]:[A[0],B[1]];return Math.hypot(m[0]-Q[0],m[1]-Q[1])},sid);
 const e0=await ecke();ok(e0<.002,'Innenecke eckig (Wangenlinie mit Ecke, Abstand '+(e0*100).toFixed(1)+' cm)');
 await p.screenshot({path:'/tmp/114-v4.png'});
 m=await menu(sid,'Auge rund');const e1=await ecke();ok(/Auge rund/.test(m)&&e1>.02,'Rechtsklick «Auge rund»: Innenecke gerundet ('+(e1*100).toFixed(1)+' cm)');
 await menu(sid,'Auge eckig');ok((await ecke())<.002,'«Auge eckig» zurück');
 // halbgewendelt ebenfalls eckig
 await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id);st.fx={form:'v2',dr:'l'};st.a=[21,.8];CAD.commit();CAD.select(id)},sid);await W(300);
 {const r=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st),o=G.P[0].len,T=G.P[1];const q1=G.at(o+T.len*.25).l,q2=G.at(o+T.len*.75).l,A=G.at(o).l,B=G.at(o+T.len).l;
  // eckiges Auge: Ecken liegen auf der Höhe der Innenkanten (± ri), nicht auf dem Kreis
  return[Math.abs(q1[1]-A[1]),Math.abs(q2[1]-B[1])]},sid);ok(r[0]<.002&&r[1]<.002,'halbgewendelt: Treppenauge eckig ('+r.map(v=>(v*100).toFixed(1)).join('/')+' cm)')}
 await p.screenshot({path:'/tmp/114-v2.png'});
 // 8. Treppe umdrehen (gewendelt): Antritt ans andere Ende, Grundfläche bleibt
 const vor=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st);return{A:G.at(0).c,E:G.at(G.tot).c,n:G.outline.length}},sid);
 await menu(sid,'Treppe umdrehen');
 const nach=await ev(id=>{const st=CAD.M.stairs.find(s=>s.id===id),G=CAD.STX.shape(st);return{A:G.at(0).c,E:G.at(G.tot).c,dr:st.fx.dr}},sid);
 const dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 ok(dd(nach.A,vor.E)<.002&&dd(nach.E,vor.A)<.002&&nach.dr==='r','Treppe umgedreht: Antritt am alten Austritt, Austritt am alten Antritt');
 // 9. Spiegeln links/rechts
 await menu(sid,'Spiegeln links/rechts');ok(await ev(id=>CAD.M.stairs.find(s=>s.id===id).fx.dr==='l',sid),'Spiegeln links/rechts: dreht jetzt nach links');
 await ev(id=>{CAD.select(null);CAD.M.stairs=CAD.M.stairs.filter(s=>s.id!==id);CAD.commit()},sid);await W(300);

 // B. Treppenloch automatisch (Beispielhaus S1, EG → OG)
 const L0=await ev(()=>{const st=CAD.M.stairs.find(s=>s.id==='S1');return[st.loch,!!st.lochHand,CAD.STX.info(st).dh]});
 ok(L0[0]>1&&!L0[1]&&L0[2]>=2.099,'Treppenloch automatisch ab Stufe '+L0[0]+', Kopfhöhe '+L0[2].toFixed(2)+' m');
 ok(await ev(()=>!CAD.CHK.some(c=>/Kopf/.test(c[1]))),'keine Meldung zur Kopfhöhe');
 await ev(()=>{CAD.fitPlan();CAD.renderPlan()});await W(300);
 q=await auf('S1');await p.mouse.click(q[0],q[1]);await W(300);
 ok(await ev(()=>/Treppenloch automatisch ab Stufe \d+/.test(document.querySelector('#props').textContent)),'rechts: «Treppenloch automatisch ab Stufe …»');
 // Treppe länger machen (Auftritt 30): Loch wächst mit
 const gl=await ev(()=>{const st=CAD.M.stairs.find(s=>s.id==='S1');const b=CAD.STX.holes(st)[0];return b[2]-b[0]});
 await p.fill('[data-k="sg"]','30');await p.press('[data-k="sg"]','Enter');await W(400);
 const gl2=await ev(()=>{const st=CAD.M.stairs.find(s=>s.id==='S1');const b=CAD.STX.holes(st)[0];return[b[2]-b[0],CAD.STX.info(st).dh]});
 ok(gl2[0]>gl+.05&&gl2[1]>=2.099,'Treppe länger: Treppenloch wächst mit ('+gl.toFixed(2)+' → '+gl2[0].toFixed(2)+' m), Kopfhöhe bleibt');
 // von Hand verkleinern → Meldung in Alltagssprache, Markierung, Beheben
 await p.fill('[data-tx="stloch"]','12');await p.press('[data-tx="stloch"]','Enter');await W(500);
 const msg=await ev(()=>(CAD.CHK.find(c=>c[2]==='S1'&&/Kopf/.test(c[1]))||[])[1]||'');
 ok(/^Treppe S1: Über Stufe \d+ stösst man den Kopf an der Decke an .*Treppenloch zu kurz\.$/.test(msg),'Meldung: '+msg);
 ok(await ev(()=>/Kopf stösst an/.test(document.querySelector('#svg').innerHTML)),'Markierung im Plan: Stufe rot «Kopf stösst an»');
 await ev(()=>CAD.select(null));await W(400);
 await p.screenshot({path:'/tmp/114-loch.png'});
 const mk=await box('#svg [data-hgm="S1"] circle');await p.mouse.click(mk[0],mk[1]);await W(250);
 ok(await ev(()=>/Beheben: Treppenloch anpassen/.test((document.querySelector('#hgpop')||{}).textContent||'')),'Marke: «Beheben: Treppenloch anpassen»');
 await p.locator('#hgpop button.hgfix',{hasText:'Treppenloch'}).first().click();await W(500);
 ok(await ev(()=>{const st=CAD.M.stairs.find(s=>s.id==='S1');return !st.lochHand&&!CAD.CHK.some(c=>/Kopf/.test(c[1]))&&CAD.STX.info(st).dh>=2.099}),'Beheben: Treppenloch passt sich an, Meldung weg');
 // Obergeschoss zeigt das Loch
 await p.click('[data-pb="l:OG"]');await W(400);await p.screenshot({path:'/tmp/114-og.png'});await p.click('[data-pb="l:EG"]');await W(300);

 // C. Unterzug: Wand → Gegenwand, Wand → Stütze, frei, Shift
 await ev(()=>{const C=CAD,M=C.M,Wl=(a,b)=>M.walls.push({id:C.nid('W'),lv:'EG',a,b,type:'IW15'});
  Wl([30,0],[36,0]);Wl([36,0],[36,5]);Wl([36,5],[30,5]);Wl([30,5],[30,0]);M.stuetzen.push({id:C.nid('BS'),lv:'EG',p:[33,3.5],form:'rund',b:.3,rot:0,mat:'beton'});
  C.commit();C.select(null);C.pv.cx=33;C.pv.cy=2.5;C.pv.s=95;C.renderPlan()});await W(300);
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');await W(200);
 const nU=()=>ev(()=>CAD.M.unterzuege.length);const lastU=()=>ev(()=>JSON.parse(JSON.stringify(CAD.M.unterzuege[CAD.M.unterzuege.length-1])));
 await p.mouse.click(...await S([30.02,1.2]));await W(150);await p.mouse.move(...await S([34,1.9]),{steps:4});await W(150);
 {const pv=await ev(()=>((document.querySelector('#svg').innerHTML.match(/>(Spannweite[^<]*|Ende frei[^<]*)</)||[])[1]||'-'));ok(/Spannweite 5\.8\d m/.test(pv),'Vorschau rechtwinklig zur Startwand: '+pv)}
 await p.mouse.click(...await S([35.98,2.1]));await W(300);await p.keyboard.press('Escape');await W(150);
 let u=await lastU();
 ok(Math.abs(u.a[0]-30)<.002&&Math.abs(u.b[0]-36)<.002&&Math.abs(u.a[1]-1.2)<.002&&Math.abs(u.b[1]-1.2)<.002&&u.aufA&&u.aufB,'Wand → Gegenwand: rechtwinklig, Enden in Wandmitte eingebunden ('+u.a.map(v=>v.toFixed(2))+' → '+u.b.map(v=>v.toFixed(2))+')');
 ok(await ev(id=>!CAD.CHK.some(c=>c[2]===id),u.id),'keine Prüfmeldung (beidseitig aufgelegt)');
 // Einbindung übersteuern: 5 cm
 await ev(id=>CAD.select(id),u.id);await W(200);
 await p.fill('[data-tr2p="ein"]','5');await p.locator('[data-tr2p="ein"]').dispatchEvent('change');await W(300);
 u=await lastU();ok(Math.abs(u.a[0]-(30.0625-.05))<.002&&Math.abs(u.b[0]-(35.9375+.05))<.002,'Einbindung 5 cm: Enden 5 cm in der Wand ('+u.a[0].toFixed(3)+' / '+u.b[0].toFixed(3)+')');
 // Wand → Stütze
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');await W(150);
 await p.mouse.click(...await S([33.3,.03]));await W(150);await p.mouse.click(...await S([33.05,3.45]));await W(300);await p.keyboard.press('Escape');await W(150);
 u=await lastU();ok(u.aufB&&u.aufB.k==='s'&&Math.hypot(u.b[0]-33,u.b[1]-3.5)<.002&&Math.abs(u.a[1])<.002,'Wand → Stütze: Ende auf der Stützenmitte ('+u.b.map(v=>v.toFixed(2))+')');
 // frei endend → Meldung, Markierung, Beheben
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');await W(150);
 await p.mouse.click(...await S([31.5,4.4]));await W(150);await p.mouse.click(...await S([32.5,4.4]));await W(300);await p.keyboard.press('Escape');await W(150);
 u=await lastU();const fm=await ev(id=>(CAD.CHK.find(c=>c[2]===id)||[])[1]||'',u.id);
 ok(/^Unterzug \S+: Beide Enden liegen frei/.test(fm),'freie Enden: '+fm);
 ok(await ev(()=>/liegt frei/.test(document.querySelector('#svg').innerHTML)),'Markierung «liegt frei» im Plan');
 await p.keyboard.press('v');await ev(id=>CAD.select(id),u.id);await W(400);await p.screenshot({path:'/tmp/114-uz.png'});// Warnmarken stehen nur am gewählten Bauteil (mod:plausi)
 const mk2=await box(`#svg [data-hgm="${u.id}"] circle`);await p.mouse.click(mk2[0],mk2[1]);await W(250);
 await p.locator('#hgpop button.hgfix',{hasText:'Auflager'}).first().click();await W(400);
 u=await lastU();ok(Math.abs(u.b[0]-36)<.002&&Math.abs(u.a[0]-30)<.002&&!(await ev(id=>CAD.CHK.some(c=>c[2]===id),u.id)),'Beheben: bis zu den Wänden verlängert ('+u.a[0].toFixed(2)+' / '+u.b[0].toFixed(2)+'), Meldung weg');
 // Shift: freier Winkel
 await p.keyboard.press('b');await p.click('[data-bm="unterzug"]');await W(150);
 await p.mouse.click(...await S([31,.03]));await W(150);await p.keyboard.down('Shift');await p.mouse.move(...await S([34,2.2]),{steps:3});await p.mouse.click(...await S([35.97,3.3]));await p.keyboard.up('Shift');await W(300);await p.keyboard.press('Escape');
 u=await lastU();const ang=Math.atan2(u.b[1]-u.a[1],u.b[0]-u.a[0])*180/Math.PI;
 ok(ang>20&&ang<70&&u.aufB&&u.aufB.k==='w'&&Math.abs(u.b[0]-36)<.03,'Shift: freier Winkel ('+ang.toFixed(0)+'°), Ende an der Gegenwand');
 // Werkplan-Bild zur Kontrolle
 await p.keyboard.press('v');await ev(()=>{CAD.select(null);CAD.pv.cx=33;CAD.pv.cy=2.5;CAD.renderPlan()});await W(300);
 await p.screenshot({path:'/tmp/114-uz2.png'});
 // Schnellgriffe: Podest = andere Seite, vor dem Antritt = Antritt/Austritt tauschen (Christian 26.12.2026)
 const t9=await ev(()=>{const C=CAD,M=C.M,aw=Object.keys(C.WT).find(k=>C.WT[k].aw),P=[[50,0],[60,0],[60,9],[50,9]];P.forEach((a,i)=>M.walls.push({id:C.nid('W'),lv:'EG',a,b:P[(i+1)%4],type:aw}));
  const st=C.mkStair('EG',[51,2],[51,4],1.16);delete st.fx;M.stairs.push(st);C.commit();C.pv.cx=52.5;C.pv.cy=4;C.pv.s=70;C.select(st.id);C.renderPlan();return st.id});
 const st9=()=>ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),G=C.STX.shape(st),r=v=>v.map(x=>+x.toFixed(3)),E=G.at(G.tot);return{a:r(st.a),dir:r(st.dir),dr:st.fx&&st.fx.dr,w:st.w,E:r(E.c),n:G.n,wand:C.treppe2.inWaenden(st)}},t9);
 const griff=async k=>{const q=await box('#svg [data-tr2="'+k+'"] circle');await p.mouse.click(q[0],q[1]);await W(250)};
 for(const [f,rot] of [['L',0],['U',0],['v4',0],['v2',0],['wendel',0],['L',35]]){
  await ev(([id,f,rot])=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id);delete st.fx;st.a=[51,2];st.dir=[0,1];C.treppe2.setForm(st,f);C.M.planRot=rot||undefined;C.VROT=rot;C.commit();C.select(id);C.renderPlan()},[t9,f,rot]);await W(200);
  const a=await st9(),nm=f+(rot?' im gedrehten Plan':'');if(f!=='wendel')ok(a.dr==='r'&&a.wand.w===0,nm+': Form gewählt, Lauf geht nach innen statt durch die Aussenwand');
  const g0=await box('#svg [data-tr2="seite"] circle');await griff('seite');const g1=await box('#svg [data-tr2="seite"] circle');ok(Math.hypot(g0[0]-g1[0],g0[1]-g1[1])<2,nm+': Griff bleibt nach dem Klick am Ort');
  const b=await st9();ok(b.dr!==a.dr&&String(b.a)===String(a.a)&&String(b.dir)===String(a.dir)&&b.w===a.w&&b.n===a.n,nm+': ein Klick wechselt die Seite, erster Lauf bleibt');
  await griff('seite');await griff('um');const c=await st9();ok(Math.hypot(c.a[0]-a.E[0],c.a[1]-a.E[1])<.002&&Math.hypot(c.E[0]-a.a[0],c.E[1]-a.a[1])<.002,nm+': Antritt und Austritt getauscht')}
 await ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id);delete C.M.planRot;C.VROT=0;C.M.stairs.splice(C.M.stairs.indexOf(st),1);C.sel=null;C.commit();C.pv.cx=52.5;C.pv.cy=4;C.pv.s=70;C.setTool('treppe');document.querySelector('[data-stfx="L"]').click()},t9);
 // Setzen: die Vorschau an der Aussenwand geht in keiner Drehung durch die Wand, wenn die andere Seite frei ist; gesetzt wird, was man sieht
 for(const dr of ['l','r']){await ev(d=>document.querySelector('[data-stdr="'+d+'"]').click(),dr);await p.mouse.move(...await S([51.3,4.6]));await p.mouse.move(...await S([51.2,4.5]));await W(150);
  for(let k=0;k<4;k++){const v=await ev(()=>{const P=CAD.treppe3.PV;if(!P)return null;const T=CAD.treppe2,a=T.inWaenden(P.st),b=T.inWaenden({...P.st,fx:{...P.st.fx,dr:P.st.fx.dr==='r'?'l':'r'}});return{a,b}});ok(v&&(v.a.w===0||v.b.w>0),'Vorschau Drehung '+dr+', Lage '+(k+1)+': frei oder beide Seiten verbaut');await p.keyboard.press('Space');await W(80)}}
 const vf=await ev(()=>JSON.stringify(CAD.treppe3.PV.st.fx));await p.mouse.click(...await S([51.2,4.5]));await W(250);ok(await ev(()=>JSON.stringify(CAD.M.stairs.at(-1).fx))===vf,'gesetzt wie in der Vorschau');
 // Spiegeln: gleiche Fläche, zweimal = Ausgangslage, auf allen Wegen, auch schräg stehend und im gedrehten Plan (Christian 26.12.2026: «nicht springen»)
 const s8=await ev(()=>{const C=CAD;C.setTool('sel');C.sel=null;C.M.stairs.pop();const st=C.mkStair('EG',[53,3],[53.6,5],1.0);C.M.stairs.push(st);C.commit();return st.id});
 const lg=()=>ev(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),O=C.STX.shape(st).outline,u=[Math.sin(.2914567945),Math.cos(.2914567945)],v=[-u[1],u[0]],R=[u,v].flatMap(e=>{const k=O.map(q=>q[0]*e[0]+q[1]*e[1]);return[Math.min(...k),Math.max(...k)]});return{R,L:JSON.stringify([st.a.map(x=>+x.toFixed(4)+0),st.dir.map(x=>+x.toFixed(4)+0),st.fx||null])}},s8);
 const nah=(a,b)=>a.R.every((x,i)=>Math.abs(x-b.R[i])<.003);
 for(const [f,rot] of [['gerade',0],['L',0],['U',0],['v4',0],['v2',0],['wendel',0],['L',25]]){
  await ev(([id,f,rot])=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id);delete st.fx;st.a=[53,3];const l=Math.hypot(.6,2);st.dir=[.6/l,2/l];C.treppe2.setForm(st,f);C.M.planRot=rot||undefined;C.VROT=rot;C.commit();C.select(id);const c=C.treppe2.mitte(st);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=60;C.renderPlan()},[s8,f,rot]);await W(150);
  const a=await lg();
  for(const [nm,f2] of [['Griff',()=>griff('mir')],['Leiste ↔',()=>ev(()=>document.querySelector('[data-fx="spiegeln"]').click())],['Leiste ↕',()=>ev(()=>document.querySelector('[data-f2fx="spw"]').click())]]){
   await f2();await W(80);const b=await lg();await f2();await W(80);const c=await lg();ok(nah(a,b)&&(a.L!==b.L||f==='gerade')&&c.L===a.L,nm+' '+f+(rot?' im gedrehten Plan':'')+': gespiegelt an der gleichen Stelle, zweimal = wie vorher')}}
 // Treppe aus dem Geschoss darunter im oberen Geschoss wählen, ziehen, Breite ändern, löschen
 await ev(id=>{const C=CAD,L=C.M.levels,st=C.M.stairs.find(s=>s.id===id);delete C.M.planRot;C.VROT=0;delete st.fx;st.a=[53,3];st.dir=[0,1];C.commit();C.setLevel(L[L.findIndex(l=>l.id==='EG')+1].id);C.pv.cx=53;C.pv.cy=5;C.pv.s=70;C.renderPlan()},s8);await W(300);
 const mitte=()=>ev(id=>{const C=CAD,G=C.STX.shape(C.M.stairs.find(s=>s.id===id));return G.at(G.sCut+.75*(G.tot-G.sCut)).c},s8),im=()=>ev(id=>{const s=CAD.M.stairs.find(s=>s.id===id);return s&&{sel:CAD.sel===id,lv:s.lv,a:s.a,w:s.w}},s8);
 const m8=await S(await mitte());await p.mouse.click(...m8);await W(500);const u0=await im();
 ok(u0.sel&&!!await box('#svg [data-tr2="rot"]')&&/Untergeschoss|Erdgeschoss|EG/.test(await ev(()=>(document.querySelector('[data-tr2von]')||{}).textContent||'')),'Treppe von unten im oberen Geschoss gewählt, Griffe und Herkunft sichtbar');
 await p.mouse.move(...m8);await p.mouse.down();for(let i=1;i<=6;i++)await p.mouse.move(m8[0]+20*i,m8[1]);await p.mouse.up();await W(300);const u1=await im();
 ok(u1.lv==='EG'&&u1.a[0]-u0.a[0]>1&&Math.abs(u1.a[1]-u0.a[1])<.3,'im oberen Geschoss verschoben, bleibt im EG');
 await griff('mir');ok((await im()).lv==='EG','im oberen Geschoss gespiegelt');
 await p.keyboard.press('Delete');await W(300);ok(!await im(),'im oberen Geschoss gelöscht');
 // Fang an der Treppe (Christian 26.12.2026: «Die Treppe hat aber keinen Fangpunkt. Die Wand davor konnte ich nur ungefähr setzen»)
 const s7=await ev(()=>{const C=CAD,l=Math.hypot(.6,2);C.setLevel('EG');const st=C.mkStair('EG',[73,3],[73.6,5],1.0);st.dir=[.6/l,2/l];st.fx={form:'L',dr:'r',n1:8};C.M.stairs.push(st);C.commit();C.pv.cx=74;C.pv.cy=5;C.pv.s=80;C.renderPlan();return st.id});
 const ecken=()=>ev(id=>{const C=CAD,G=C.STX.shape(C.M.stairs.find(s=>s.id===id)),t=G.treads.find(t=>t.podest),A=G.at(0),E=G.at(G.tot);return{al:A.l,ar:A.r,el:E.l,er:E.r,pl:G.at(t.s0).l,pr:G.at(t.s0).r,d:E.d,F:.02}},s7);
 const E7=await ecken(),fg7=(q,o)=>ev(([q,o])=>{const s=CAD.snapPoint(q,o);return{p:s.p,lab:s.lab||''}},[q,o]),d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 for(const [nm,q] of [['Antritt links',E7.al],['Antritt rechts',E7.ar],['Austritt links',E7.el],['Austritt rechts',E7.er],['Podest links',E7.pl],['Podest rechts',E7.pr]])for(const o of [{ends:true,faces:false},{faces:true}]){const r=await fg7([q[0]+.05,q[1]-.04],o);ok(d2(r.p,q)<1e-6&&/Treppe|Schnitt/.test(r.lab),'Fang '+nm+' ('+r.lab+')')}
 {const m=[E7.pl[0]*.3+E7.al[0]*.7,E7.pl[1]*.3+E7.al[1]*.7],r=await fg7([m[0]+.04,m[1]+.03],{faces:true});ok(/Wange/.test(r.lab)&&Math.abs((r.p[0]-E7.al[0])*(E7.pl[1]-E7.al[1])-(r.p[1]-E7.al[1])*(E7.pl[0]-E7.al[0]))<1e-6,'Fang auf der Wange ('+r.lab+')')}
 // Wand zeichnen: beide Punkte ungefähr angeklickt, die Wand sitzt genau
 await ev(()=>{CAD.select(null);CAD.setTool('wall');if(CAD.bedienung2)CAD.bedienung2.REF='achse'});const n7=await ev(()=>CAD.M.walls.length);
 for(const q of [E7.el,E7.er]){const c=await S([q[0]+.04,q[1]+.03]);await p.mouse.move(...c);await p.mouse.click(...c);await W(150)}
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(150);const w7=await ev(n=>CAD.M.walls.slice(n).map(w=>[w.id,w.a,w.b]),n7);
 ok(w7.length===1&&d2(w7[0][1],E7.el)<1e-4&&d2(w7[0][2],E7.er)<1e-4,'Wand vor den Austritt gezeichnet: genau auf den Ecken');
 // Wand verschieben: rastet mit der Fuge vor dem Austritt ein
 const mv7=async(lv)=>{const st=await ev(([id,E,lv])=>{const C=CAD,w=C.M.walls.find(w=>w.id===id);w.lv=lv;const q=[E.d[0]*.6,E.d[1]*.6];w.a=[E.el[0]+q[0],E.el[1]+q[1]];w.b=[E.er[0]+q[0],E.er[1]+q[1]];C.setLevel(lv);C.setTool('sel');C.commit();C.pv.cx=E.el[0];C.pv.cy=E.el[1];C.pv.s=80;C.select(id);C.renderPlan();return C.tw(w)},[w7[0][0],E7,lv]);
  const m=[(E7.el[0]+E7.er[0])/2+E7.d[0]*.6,(E7.el[1]+E7.er[1])/2+E7.d[1]*.6],z=[m[0]-E7.d[0]*(.6-st/2-.07),m[1]-E7.d[1]*(.6-st/2-.07)],A=await S([m[0]*.7+(E7.el[0]+E7.d[0]*.6)*.3,m[1]*.7+(E7.el[1]+E7.d[1]*.6)*.3]),M=await S(m),Z=await S(z);
  await p.mouse.move(...A);await p.mouse.down();for(let i=1;i<=6;i++)await p.mouse.move(A[0]+(Z[0]-M[0])*i/6,A[1]+(Z[1]-M[1])*i/6);const lab=await ev(()=>(CAD.bedienung2.WSNAP||{}).lab||'');await p.mouse.up();await W(250);
  const g=await ev(([id,E])=>{const w=CAD.M.walls.find(w=>w.id===id);return(w.a[0]-E.el[0])*E.d[0]+(w.a[1]-E.el[1])*E.d[1]},[w7[0][0],E7]);ok(Math.abs(g-st/2-.02)<2e-3&&/Austritt/.test(lab),'Wand im '+lv+' an den Austritt geschoben: 2 cm Fuge ('+lab+', '+g.toFixed(3)+')')};
 await mv7('EG');const ob=await ev(()=>CAD.M.levels[CAD.M.levels.findIndex(l=>l.id==='EG')+1].id);await mv7(ob);await ev(id=>{CAD.M.walls=CAD.M.walls.filter(w=>w.id!==id);CAD.sel=null;CAD.commit()},w7[0][0]);
 // im Geschoss darüber: Fang an der Treppe von unten und am Treppenloch, Befehl «Verschieben»
 for(const q of [E7.el,E7.er]){const r=await fg7([q[0]-E7.d[0]*.03,q[1]-E7.d[1]*.03],{ends:true,faces:false});ok(d2(r.p,q)<1e-6&&/Austritt/.test(r.lab),'im oberen Geschoss: Fang am Austritt der Treppe von unten ('+r.lab+')')}
 ok(await ev(l=>CAD.treppe2.kanten(l).some(k=>k.art==='Treppenloch'),ob),'im oberen Geschoss: Kanten des Treppenlochs fangen');
 ok(await ev(id=>{CAD.schieben6.start([id]);const r=!!(CAD.schieben6.MV&&CAD.schieben6.MV.ids.includes(id));return r},s7),'Verschieben mit Basispunkt geht auch für die Treppe von unten');
 await p.keyboard.press('Escape');
 // Treppenloch im oberen Geschoss anwählen (Christian 26.12.2026: «Griff an Treppe hat es nicht, ist nur das Treppenloch»)
 const s6=await ev(()=>{const C=CAD,L=C.M.levels,o=L[L.findIndex(l=>l.id==='EG')+1].id;C.setTool('sel');C.M.stairs=C.M.stairs.filter(s=>s.a[0]<69);const aw=Object.keys(C.WT).find(k=>C.WT[k].aw),P=[[90,0],[98,0],[98,9],[90,9]];
  for(const lv of ['EG',o])P.forEach((a,i)=>C.M.walls.push({id:C.nid('W'),lv,a,b:P[(i+1)%4],type:aw}));C.setLevel(o);C.commit();C.addRoomAt&&C.addRoomAt([92,2]);
  const st=C.mkStair('EG',[94,2],[94,4],1.0);delete st.fx;C.M.stairs.push(st);C.M.rooms.push({id:C.nid('R'),lv:o,name:'Test 114',poly:[[90.3,.3],[97.7,.3],[97.7,8.7],[90.3,8.7]]});C.commit();C.select(null);C.pv.cx=94;C.pv.cy=4;C.pv.s=70;C.renderPlan();return st.id});
 const pt6=(wo,q=.6)=>ev(([id,wo,q])=>{const C=CAD,G=C.STX.shape(C.M.stairs.find(s=>s.id===id)),l=C.STX.lochS(C.M.stairs.find(s=>s.id===id)),a=G.at(wo==='stufe'?(G.sCut+G.tot)/2:(l+G.sCut)/2);return[a.c[0]*q+a.r[0]*(1-q),a.c[1]*q+a.r[1]*(1-q)]},[s6,wo,q]);
 const z6=()=>ev(id=>{const C=CAD,s=C.M.stairs.find(s=>s.id===id);return{sel:C.sel,loch:!!C.treppenloch.an(),l:+(C.treppenloch.ende(s)-C.STX.lochS(s)).toFixed(3),hand:!!s.lochHand,a:String(s.a),grund:!!document.querySelector('#svg [data-tr2]'),griff:!!document.querySelector('#svg [data-trlg]'),t:(document.querySelector('.kzct')||{}).textContent}},s6);
 const klick6=async wo=>{const q=await S(await pt6(wo));await p.mouse.click(...q);await W(350);return z6()};
 const a6=await klick6('leer');ok(a6.sel===s6&&a6.loch&&a6.griff&&!a6.grund&&a6.t==='Treppenloch','Klick in den leeren Teil: Treppenloch gewählt, eigener Griff, Titel «'+a6.t+'»');
 const b6=await klick6('stufe');ok(b6.sel===s6&&!b6.loch&&b6.grund&&!b6.griff&&b6.t==='Treppe','Klick auf die Stufen: Treppe mit Griffen, Titel «'+b6.t+'»');
 await klick6('leer');const g6=await box('#svg [data-trlg] circle'),r6=await ev(()=>CAD.pv.s);await p.mouse.move(...g6);await p.mouse.down();for(let i=1;i<=5;i++)await p.mouse.move(g6[0],g6[1]+(-.4*r6)*i/5);await p.mouse.up();await W(300);const c6=await z6();
 ok(c6.hand&&Math.abs(Math.abs(c6.l-a6.l)-.4)<.02&&c6.a===a6.a&&c6.loch,'Griff ziehen: Loch '+a6.l+' → '+c6.l+' m, Treppe bleibt am Ort');
 await p.fill('[data-trl="l"]','3.00');await p.keyboard.press('Enter');await W(300);const d6=await z6();ok(Math.abs(d6.l-3)<.006,'Länge eingetippt: '+d6.l+' m');
 await p.click('button[data-trl="auto"]');await W(300);const e6=await z6();ok(!e6.hand&&e6.l===a6.l,'wieder automatisch: '+e6.l+' m');
 await ev(()=>document.activeElement&&document.activeElement.blur());await p.keyboard.press('Delete');await W(200);ok(await ev(id=>CAD.M.stairs.some(s=>s.id===id),s6),'Entf am Treppenloch löscht die Treppe nicht');
 // Absturzsicherung am Lochrand: gemeldet, nie von selbst gesetzt; «Geländer setzen» und Wände räumen die Meldung weg
 const m6=()=>ev(id=>{const c=CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Treppenloch der Treppe/.test(c[1])&&c[2]===id);return{n:c.length,t:c[0]&&c[0][1],q:c[0]&&c[0][3],gl:(CAD.M.gelaender||[]).length}},s6);
 const f6=await m6();ok(f6.n===1&&/nicht gesichert/.test(f6.t)&&/SIA 358/.test(f6.q),'Lochrand ohne Geländer gemeldet: '+f6.t);
 const h6=await ev(id=>CAD.treppenloch.offen(CAD.M.stairs.find(s=>s.id===id)).map(x=>[x.hA,x.n]),s6),dir6=await ev(id=>CAD.M.stairs.find(s=>s.id===id).dir,s6);
 ok(h6.length===3&&h6.every(x=>x[0]>1&&x[1][0]*dir6[0]+x[1][1]*dir6[1]<.9),'drei Seiten offen, der Austritt zählt nicht');
 const fx6=await ev(id=>{const C=CAD,c=C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Treppenloch der Treppe/.test(c[1])&&c[2]===id),f=C.hgFix.find(f=>f[0].test(c[1]));const r=f[2](c);C.commit();return[f[1],r]},s6),i6=await m6();
 ok(fx6[0]==='Geländer setzen'&&i6.n===0&&i6.gl===f6.gl+3,'Beheben: '+fx6[1]);await p.screenshot({path:'/tmp/114-loch.png'});
 }catch(e){console.log('FEHLER '+e.stack)}
 console.log('errs',JSON.stringify(errs));await zu()})();
