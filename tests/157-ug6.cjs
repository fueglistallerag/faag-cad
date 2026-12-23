// mod:ug6 – Christian 21.12.2026: leeres UG mit EG als Unterlage und «Wände übernehmen», Grenzabstand nur in der Situation,
// ein Raum pro Feld und Stempel frei von Möbeln/Apparaten, Loggia ohne Brüstung (SIA 358, Schnellkorrektur), keine Doppelketten,
// konsistente Teil-/Gesamtmasse, linke Spalte breiter, Türbogen dreht um seinen Mittelpunkt.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const W=(ms=250)=>p.waitForTimeout(ms);
 const ev=(f,a)=>p.evaluate(f,a);
 const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
 const box=sel=>ev(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
 try{
 await W(800);
 // ---------- 6. linke Spalte breiter: «Wand zusammenstellen» ohne Umbruch ----------
 await p.click('[data-t="wall"]');await W(400);
 const lw=await ev(()=>{const t=document.querySelector('#topt');const r=t.getBoundingClientRect();const b=[...t.querySelectorAll('button')].filter(x=>/Dämmung aussen|Installation/.test(x.textContent));
  const rows=b.map(x=>{const r0=x.getBoundingClientRect(),n=x.nextElementSibling;return !n||Math.abs(n.getBoundingClientRect().top-r0.top)<8||n.getBoundingClientRect().left>r0.left});return{w:r.width,rows,h:b.map(x=>x.textContent)}});
 ok(lw.w>=210&&lw.rows.length&&lw.rows.every(Boolean),'linke Spalte breiter ('+Math.round(lw.w)+' px), «Dämmung aussen 16» und «Installation / Vormauerung» je auf einer Zeile');
 await p.screenshot({path:'/tmp/ug6-wandfeld.png'});
 await p.keyboard.press('Escape');await p.waehlen();await W(200);

 // ---------- 1. UG: leer, EG grau, «Wände übernehmen» ----------
 await p.click('[data-pb="l+:u"]');await W(600);
 const u1=await ev(()=>({cur:CAD.M.cur,w:CAD.M.walls.filter(w=>w.lv==='UG').length,ul:document.querySelectorAll('#svg [data-ug6ul] polygon').length,bar:(document.querySelector('#ug6bar')||{}).textContent||''}));
 ok(u1.cur==='UG'&&u1.w===0,'«+ Geschoss darunter»: Untergeschoss leer angelegt '+JSON.stringify(u1));
 ok(u1.ul>10,'Erdgeschoss grau als Unterlage im leeren UG ('+u1.ul+' Flächen)');
 ok(/ist leer/.test(u1.bar)&&/Wände übernehmen/.test(u1.bar),'Knopf «Wände übernehmen» oben im Plan');
 await p.screenshot({path:'/tmp/ug6-ug-leer.png'});
 await p.click('#ug6bar [data-ug6]');await W(600);
 const u2=await ev(()=>{const C=CAD,ws=C.M.walls.filter(w=>w.lv==='UG');C.joints();
  // Aussenfläche jeder UG-Wand liegt auf der Aussenfläche der EG-Wand darüber
  const face=(w,sg)=>{const I=C.info(w);return{p:C.pt(I,I.L/2,sg*I.T/2),u:I.u}};
  const eg=C.M.walls.filter(w=>w.lv==='EG'&&/^AW/.test(w.type));let mx=0;
  for(const w of ws){const I=C.info(w),q=C.pt(I,I.L/2,-I.T/2);let best=1e9;for(const e of eg){const J=C.info(e);for(const sg of [1,-1]){const f=C.pt(J,0,sg*J.T/2);const d=Math.abs((q[0]-f[0])*J.n[0]+(q[1]-f[1])*J.n[1]);if(Math.abs(I.u[0]*J.u[1]-I.u[1]*J.u[0])<.01)best=Math.min(best,d)}}mx=Math.max(mx,best)}
  return{n:ws.length,typ:[...new Set(ws.map(w=>w.type))],beton:ws.every(w=>C.WT[w.type].layers[0][0]==='beton'),mx,bar:!!document.querySelector('#ug6bar')}});
 ok(u2.n===4&&u2.beton&&u2.typ[0]==='AWU','4 Aussenwände als UG-Wände in Beton übernommen '+JSON.stringify(u2.typ));
 ok(u2.mx<.002,'UG-Wände aussen bündig mit der Fassade darüber (Abweichung '+u2.mx.toFixed(4)+' m)');
 ok(!u2.bar,'Knopf verschwindet, sobald das UG Wände hat');
 await p.screenshot({path:'/tmp/ug6-ug-waende.png'});
 await p.keyboard.press('Control+z');await W(400);
 ok(await ev(()=>CAD.M.walls.filter(w=>w.lv==='UG').length===0&&!!document.querySelector('#ug6bar')),'Ctrl+Z: UG wieder leer, Knopf wieder da');

 // ---------- 2. Grenzabstand: am Bildschirm im EG wie in der Situation (Christian 22.12.2026), im Druck des Werkplans 1:50 nicht ----------
 await p.click('[data-pb="l:EG"]');await W(300);
 await ev(()=>{const g=CAD.GEL.G();g.parz=[[-8,-8],[18,-8],[18,16],[-8,16]];g.edges=g.parz.map(()=>({t:'n'}));g.bno=Object.assign({},g.bno||{},{gak:4,gag:4});CAD.commit()});await W(400);
 const ga=await ev(()=>({L:CAD.bauzone.gaLinie().length,plan:document.querySelectorAll('#svg [data-galinie],#svg [data-gatxt]').length}));
 ok(ga.L>0&&ga.plan>0,'Grundriss EG am Bildschirm mit Grenzabstandslinie «GA 4.00» '+JSON.stringify(ga));
 await p.click('.sc[data-sc="100"], [data-sc="100"]').catch(()=>{});await W(300);
 ok(await ev(()=>document.querySelectorAll('#svg [data-galinie]').length>0),'Grundriss EG 1:100 am Bildschirm mit Grenzabstandslinie');
 ok(await ev(()=>{const C=CAD,s=C.scale;C.inVP=true;C.scale=50;C.renderPlan();const n=document.querySelectorAll('#svg [data-galinie]').length;C.inVP=false;C.scale=s;C.renderPlan();return n===0}),'Planblatt Werkplan 1:50 ohne Grenzabstandslinie');
 await p.click('[data-pb="sit:A"]');await W(700);
 ok(await ev(()=>document.querySelectorAll('#svg [data-galinie]').length>0&&[...document.querySelectorAll('#svg [data-gatxt]')].some(t=>/GA 4\.00/.test(t.textContent))),'Situation: Grenzabstandslinie «GA 4.00» bleibt');
 await p.click('[data-pb="l:EG"]');await W(400);await ev(()=>{CAD.scale=50;CAD.renderPlan()});await W(200);

 // ---------- 3. Raumstempel: frei von Apparaten/Möbeln, ein Raum pro Feld ----------
 const st=await ev(()=>{const C=CAD,r=C.M.rooms.find(x=>x.name==='Zimmer 1'),c=C.labelPt(r.poly);C.M.symb.push({id:C.nid('ZS'),lv:'EG',s:'dusche120',p:[c[0]-.3,c[1]-.5],rot:0,mir:false});C.commit();return r.id});await W(400);
 const fr=await ev(id=>{const C=CAD,svg=C.svg,sr=svg.getBoundingClientRect(),nm=svg.querySelector(`[data-tx="r:${id}:name"]`),g=nm.closest('g')||nm,B=g.getBoundingClientRect();
  const zs=C.M.symb[C.M.symb.length-1],Z=[...svg.querySelectorAll(`[data-id="${zs.id}"]`)].map(e=>e.getBoundingClientRect());const ov=Z.some(z=>z.left<B.right&&z.right>B.left&&z.top<B.bottom&&z.bottom>B.top);
  const r=C.M.rooms.find(x=>x.id===id),P=r.poly.map(q=>{const s=C.W2S(q);return[s[0]+sr.left,s[1]+sr.top]});const inn=[[B.left,B.top],[B.right,B.top],[B.right,B.bottom],[B.left,B.bottom]].every(q=>C.inPoly(q,P));
  return{ov,inn,frei:g.getAttribute('data-ug6frei'),z:Z.length}},st);
 ok(fr.z>0&&!fr.ov&&fr.inn&&!!fr.frei,'Raumstempel «Zimmer 1» weicht der Dusche aus und bleibt im Raum '+JSON.stringify(fr));
 await p.screenshot({path:'/tmp/ug6-stempel.png'});
 // Raum mit dem Werkzeug in ein bestehendes Feld zeichnen: danach genau ein Raum (ein Stempel) im Feld
 const z1=await ev(()=>{const r=CAD.M.rooms.find(x=>x.name==='Zimmer 1');const xs=r.poly.map(q=>q[0]),ys=r.poly.map(q=>q[1]);return{a:[Math.min(...xs)+.6,Math.min(...ys)+.6],b:[Math.min(...xs)+2,Math.min(...ys)+1.8],poly:r.poly}});
 await p.click('[data-t="room"]');await W(250);const a=await S(z1.a),b=await S(z1.b);await p.mouse.click(a[0],a[1]);await W(150);await p.mouse.click(b[0],b[1]);await W(700);await p.keyboard.press('Escape');await W(200);
 const one=await ev(P=>{const C=CAD,c=C.labelPt(P);return C.M.rooms.filter(r=>r.lv==='EG'&&C.inPoly(c,r.poly)).map(r=>r.name)},z1.poly);
 ok(one.length===1,'Raum in ein Feld gezeichnet: nur ein Raum im Feld ('+one.join(', ')+')');
 await p.waehlen();await W(200);

 // ---------- 5. Massketten: Summe = Gesamtmass, keine Doppelketten ----------
 const sum=await ev(()=>{const v=t=>{const s=t.replace(/\s/g,'');const m=s.match(/^(\d+)(?:\.(\d+))?(5)?$/);return null};
  const rows={};for(const t of document.querySelectorAll('#svg [data-autodim] text')){if(parseFloat(t.getAttribute('y')||'-1')>0)continue;const m=t.getAttribute('transform').match(/translate\(([-\d.]+),([-\d.]+)\) rotate\(([-\d.]+)\)/);const hz=Math.abs(+m[3])<1;
   const k=(hz?'h':'v')+Math.round(hz?+m[2]:+m[1]);const raw=t.textContent;const half=t.querySelector('tspan')?0.005:0;const main=(t.firstChild&&t.firstChild.nodeType===3?t.firstChild.textContent:raw).trim();
   const val=main.includes('.')?+main+half:+main/100+half;(rows[k]=rows[k]||[]).push(val)}
  const ks=Object.keys(rows);const res=[];for(const k of ks){const s=rows[k].reduce((a,b)=>a+b,0);res.push([k,+s.toFixed(3),rows[k].length])}return res});
 const tot=Math.max(...sum.filter(r=>r[2]===1).map(r=>r[1]));
 const bad=sum.filter(r=>r[2]>1&&Math.abs(r[1]-tot)>.0005&&Math.abs(r[1]-tot)<.05);
 ok(tot>10&&!bad.length,'Teilmasse jeder Kette ergeben das Gesamtmass '+tot+(bad.length?' – abweichend: '+JSON.stringify(bad):''));
 // eigene Kette = automatische Kette (gleiche Punkte) → automatische fällt weg
 const before=await ev(()=>CAD.ug6.autoSegs().length);
 await ev(()=>{const C=CAD;const row=C.ug6.autoSegs().filter(s=>Math.abs(s.u[1])<.01);const cnt={};for(const s of row){const k=Math.round(s.p[1]);cnt[k]=(cnt[k]||0)+1}const y=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];const R=row.filter(s=>Math.round(s.p[1])===y);
  const xs=[...new Set(R.flatMap(s=>[s.p[0],s.q[0]]).map(v=>+v.toFixed(2)))].sort((a,b)=>a-b);
  const o=C.W2S([0,0]),e=C.W2S([1,0]),k=e[0]-o[0],wy=(o[1]-y-40)/k;const pts=xs.map(x=>[(x-o[0])/k,wy]);C.M.dims.push({id:C.nid('D'),lv:'EG',pts:pts.map(q=>[+q[0].toFixed(4),+pts[0][1].toFixed(4)]),dir:[1,0],base:[0,pts[0][1]+.8]});C.commit()});await W(400);
 const after=await ev(()=>CAD.ug6.autoSegs().length);
 ok(after<before,'eigene Kette mit denselben Punkten: automatische Doppelkette weggelassen ('+before+' → '+after+' Teilmasse)');
 await ev(()=>{CAD.M.dims.pop();CAD.commit()});await W(300);

 // ---------- 4. Loggia im OG ohne Brüstung ----------
 // Loggia über dem EG = Terrasse mit eigener Prüfung (Test 154). Hier die ausgekragte, ohne Geschoss darunter: drei offene Kanten
 await ev(()=>{const C=CAD,M=C.M;M.rooms.push({id:C.nid('R'),lv:'OG',name:'Loggia',nutz:'Wohnen',poly:[[6.1675,-2.1675],[10.1675,-2.1675],[10.1675,-.1675],[6.1675,-.1675]]});C.commit()});
 await p.click('[data-pb="l:OG"]');await W(600);
 const chk=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/Absturzsicherung/.test(c[1])).map(c=>c[0]+':'+c[1]+'|'+c[2]));
 const k1=await chk();ok(k1.some(t=>/^f:.*Loggia.*ohne Absturzsicherung \(Loggia\)/.test(t)),'Prüfung SIA 358: Loggia ohne Brüstung = Fehler '+JSON.stringify(k1));
 const lg=await ev(()=>{const r=CAD.M.rooms.find(x=>x.name==='Loggia');return{id:r.id,stirn:document.querySelectorAll(`#svg [data-ug6stirn="${r.id}"]`).length,da:[...document.querySelectorAll(`#svg [data-ug6stirn]`)].every(l=>!l.getAttribute('stroke-dasharray')),offen:document.querySelectorAll('#svg [data-ug6offen]').length,gl:(CAD.M.gelaender||[]).length}});
 ok(lg.stirn===3&&lg.da&&lg.offen===3,'Vorderkante der Loggia als durchgezogene Linie, offene Kanten rot markiert '+JSON.stringify(lg));
 ok(lg.gl===0,'nichts automatisch gesetzt');
 await p.mouse.move(5,5);await p.screenshot({path:'/tmp/ug6-loggia.png'});
 const mk=await box(`#svg [data-hgm="${lg.id}"] circle`);ok(!!mk,'rote Marke an der Loggia');
 if(mk){await p.mouse.click(mk[0],mk[1]);await W(300);
  const fx=await ev(()=>[...document.querySelectorAll('#hgpop button.hgfix')].map(b=>b.textContent.trim()));
  ok(['Brüstung massiv','Glasgeländer','Staketen'].every(t=>fx.includes(t)),'Schnellkorrektur: '+fx.join(' / '));
  await p.locator('#hgpop button.hgfix',{hasText:'Glasgeländer'}).first().click();await W(500)}
 const g2=await ev(()=>(CAD.M.gelaender||[]).filter(g=>g.lv==='OG').map(g=>g.art));
 ok(g2.length===3&&g2.every(a=>a==='glas'),'«Glasgeländer»: an allen offenen Kanten '+JSON.stringify(g2));
 const k2=await chk();ok(!k2.some(t=>/Loggia/.test(t)),'Loggia gesichert: kein Fehler mehr');
 await p.mouse.move(5,5);await W(200);await p.screenshot({path:'/tmp/ug6-ergebnis.png'});
 await ev(()=>{CAD.M.gelaender=CAD.M.gelaender.filter(g=>g.lv!=='OG');CAD.sel=null;CAD.commit()});await W(400);await p.mouse.move(5,5);await p.waitForSelector(`#svg [data-hgm="${lg.id}"] circle`,{timeout:8000}).catch(()=>{});
 const mk2=await box(`#svg [data-hgm="${lg.id}"] circle`);if(mk2){await p.mouse.click(mk2[0],mk2[1]);await W(300);await p.locator('#hgpop button.hgfix',{hasText:'Brüstung massiv'}).first().click();await W(500)}
 const br=await ev(()=>({b:(CAD.M.bruestung||[]).length,poly:document.querySelectorAll('#svg polygon[data-id^="BR"]').length}));
 ok(br.b===3&&br.poly===3,'«Brüstung massiv»: Brüstung 20 cm an allen Kanten, im Grundriss gezeichnet '+JSON.stringify(br));
 ok(!(await chk()).some(t=>/Loggia/.test(t)),'mit Brüstung kein Fehler');

 // ---------- 7. Tür mit Zarge (Typ FT_…) im Anschlag: Bogen und Blatt um denselben Punkt ----------
 await p.click('[data-pb="l:EG"]');await W(300);
 for(const sc of [100,50]){
  const d=await ev(sc=>{const C=CAD,o=C.M.open.find(o=>o.id==='T2'),T=C.TTPL.find(t=>/^FT_/.test(t.id))||C.TTPL[0];Object.assign(o,{tpl:T.id,w:T.w,h:T.h},T.x||{});o.ang=60;C.scale=sc;C.commit();
   const g=document.querySelector('#svg g[data-id="T2"]');const arc=[...g.querySelectorAll('path')].find(e=>/A/.test(e.getAttribute('d')||'')),bl=g.querySelector('[data-t5blatt]');if(!arc||!bl)return{arc:!!arc,bl:!!bl};
   const m=arc.getAttribute('d').match(/M\s*([-\d.]+)[ ,]+([-\d.]+)A/);const A=[+m[1],+m[2]];
   // Blattende (weitester Punkt vom Drehpunkt) nach der Drehung
   const tr=bl.getAttribute('transform').match(/rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)/),th=+tr[1]*Math.PI/180,c=[+tr[2],+tr[3]];
   const pts=bl.tagName==='line'?[[+bl.getAttribute('x1'),+bl.getAttribute('y1')],[+bl.getAttribute('x2'),+bl.getAttribute('y2')]]:bl.getAttribute('points').trim().split(/\s+/).map(s=>s.split(',').map(Number));
   const R=pts.map(q=>{const v=[q[0]-c[0],q[1]-c[1]];return[c[0]+v[0]*Math.cos(th)-v[1]*Math.sin(th),c[1]+v[0]*Math.sin(th)+v[1]*Math.cos(th)]});
   const tip=R.reduce((a,q)=>Math.hypot(q[0]-c[0],q[1]-c[1])>Math.hypot(a[0]-c[0],a[1]-c[1])?q:a);return{tpl:T.id,gap:Math.hypot(tip[0]-A[0],tip[1]-A[1]),px:C.pv.s}},sc);
  ok(d.gap!=null&&d.gap<3.5,`Tür ${d.tpl} 1:${sc} im Anschlag 60°: Bogen beginnt am Blattende (Abstand ${d.gap!=null?d.gap.toFixed(1):'?'} px)`)}
 }catch(e){console.log('FEHLER Ausnahme',e.message)}
 console.log('errs',errs);await zu()})();
