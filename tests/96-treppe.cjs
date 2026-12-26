// mod:treppe – Treppenprüfung Antritt/Austritt: freie Fläche vor der ersten und nach der letzten Stufe,
// Marke mit «Beheben», Rechtsklick «Treppe umdrehen», freistehende Treppe ohne Meldung.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
 const tm=id=>p.evaluate(id=>CAD.CHK.filter(c=>c[2]===id&&/Antritt|Austritt/.test(c[1])).map(c=>c[0]+': '+c[1]),id);
 // Punkt auf dem Lauf, der die Treppe trifft
 const auf=id=>p.evaluate(id=>{const C=CAD,st=C.M.stairs.find(s=>s.id===id),G=C.STX.shape(st),b=C.svg.getBoundingClientRect();
  for(const f of [.55,.45,.65,.35,.75])for(const t of [.2,.8,.5]){const q=G.at(G.tot*f),w=[q.l[0]+(q.r[0]-q.l[0])*t,q.l[1]+(q.r[1]-q.l[1])*t],s=C.W2S(w),e=document.elementFromPoint(b.left+s[0],b.top+s[1]),h=e&&e.closest('[data-id]');if(h&&h.dataset.id===id)return[b.left+s[0],b.top+s[1]]}return null},id);
 try{
 // 1. Beispielhaus: Antritt an der Aussenwand
 await p.waitForTimeout(900);
 const m0=await tm('S1');console.log('  '+m0.join('\n  '));
 ok(m0.some(c=>/^f: .*nicht begehbar – vor dem Antritt steht die Aussenwand/.test(c)),'Beispielhaus EG: Fehler «Antritt» an der Aussenwand');
 ok(await p.evaluate(()=>(CAD.CHK.find(c=>/vor dem Antritt/.test(c[1]))||[])[3]||'').then(q=>/Bürostandard \(Annahme\)/.test(q)&&/SIA 500/.test(q)&&/16-15/.test(q)),'Quelle mit SIA 500, VKF 16-15 und «Bürostandard (Annahme)»');
 ok(await p.evaluate(()=>/vor dem Antritt/.test(document.querySelector('#checks').textContent)),'Meldung steht in der Prüfliste');
 const mk=await p.evaluate(()=>{const m=document.querySelector('#svg [data-hgm="S1"]');if(!m)return null;const r=m.querySelector('circle').getBoundingClientRect();return{s:m.dataset.s,x:r.left+r.width/2,y:r.top+r.height/2}});
 ok(mk&&mk.s==='f','rote Marke an der Treppe');
 await p.mouse.click(mk.x,mk.y);await p.waitForTimeout(250);
 const pt=await p.evaluate(()=>{const d=document.querySelector('#hgpop');return d?d.textContent:''});
 ok(/Antritt/.test(pt)&&/Vorschlag/.test(pt)&&/Beheben: Treppe umdrehen/.test(pt),'Marke: Begründung, Vorschlag, Beheben: '+pt.slice(0,160));
 await p.screenshot({path:'/tmp/96-marke.png'});
 const a0=await p.evaluate(()=>JSON.stringify(CAD.M.stairs[0].a));
 await p.locator('#hgpop button.hgfix',{hasText:'Treppe'}).first().click();await p.waitForTimeout(300);
 const say=await p.evaluate(()=>document.querySelector('#ans')?document.querySelector('#ans').textContent:'');
 ok(/Kein freier Platz/.test(say)&&await p.evaluate(a=>JSON.stringify(CAD.M.stairs[0].a)===a,a0),'Beheben im Beispielhaus: kein Platz, Treppe bleibt, klare Meldung: '+say.slice(0,120));
 // 2. Rechtsklick › Treppe umdrehen: Meldung ändert sich plausibel (jetzt Innenwand)
 await p.keyboard.press('Escape');
 const q=await auf('S1');ok(!!q,'Treppe im Plan getroffen');
 await p.mouse.click(q[0],q[1],{button:'right'});await p.waitForTimeout(200);
 ok(await p.evaluate(()=>/Treppe umdrehen/.test((document.querySelector('#kxMenu')||{}).innerText||'')),'Rechtsklick: «Treppe umdrehen» im Menü');
 await p.locator('#kxMenu .it',{hasText:'Treppe umdrehen'}).first().click();await p.waitForTimeout(900);
 const m1=await tm('S1');console.log('  '+m1.join('\n  '));
 ok(await p.evaluate(()=>Math.abs(CAD.M.stairs[0].a[0]-6.07)<.02&&CAD.M.stairs[0].dir[0]>0.99),'Treppe umgedreht (Antritt jetzt bei der Innenwand)');
 ok(m1.some(c=>/vor dem Antritt steht eine Wand/.test(c))&&!m1.some(c=>/Antritt steht die Aussenwand/.test(c)),'Meldung ändert sich plausibel: vor dem Antritt jetzt die Innenwand');
 await p.click('#undo');await p.waitForTimeout(600);

 // 3. eigener Raum: Antritt an der Wand → umdrehen → frei
 await p.evaluate(()=>{const C=CAD,M=C.M,W=(a,b)=>{const w={id:C.nid('W'),lv:'EG',a,b,type:'IW15'};M.walls.push(w);return w};
  W([20,0],[26,0]);W([26,0],[26,4]);W([26,4],[20,4]);W([20,4],[20,0]);
  M.rooms.push({id:C.nid('R'),lv:'EG',name:'Test',nutz:'Verkehr',poly:[[20.075,.075],[25.925,.075],[25.925,3.925],[20.075,3.925]]});
  const st=C.mkStair?C.mkStair('EG',[25.925,1.2],[24,1.2],1.0):null;M.stairs.push(st);C.commit();C.fitPlan();C.renderPlan()});
 await p.waitForTimeout(900);
 const sid=await p.evaluate(()=>CAD.M.stairs[CAD.M.stairs.length-1].id);
 const m2=await tm(sid);console.log('  '+m2.join('\n  '));
 ok(m2.some(c=>/^f: .*vor dem Antritt steht eine Wand/.test(c)),'Treppe mit Antritt an der Wand: Fehler');
 await p.screenshot({path:'/tmp/96-vor.png'});
 const q2=await auf(sid);await p.mouse.click(q2[0],q2[1]);await p.waitForTimeout(250);
 ok(await p.evaluate(id=>CAD.sel===id,sid),'Treppe angeklickt');
 ok(await p.evaluate(()=>/fill-opacity=".12"[^>]*>/.test(document.querySelector("#svg").innerHTML)&&/>Antritt</.test(document.querySelector("#svg").innerHTML)),'gewählte Treppe zeigt die fehlende Fläche «Antritt 1.00 m»');
 await p.screenshot({path:'/tmp/96-flaeche.png'});
 await p.evaluate(()=>CAD.select(null));await p.waitForTimeout(300);
 {const q3=await auf(sid);await p.mouse.click(q3[0],q3[1],{button:'right'})}await p.waitForTimeout(200);
 console.log('  Menü: '+await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'-').replace(/\n/g,' | ')));
 await p.locator('#kxMenu .it',{hasText:'Treppe umdrehen'}).first().click();await p.waitForTimeout(900);
 const m3=await tm(sid);ok(m3.length===0,'nach «Treppe umdrehen» keine Meldung mehr ('+m3.join(' | ')+')');
 await p.screenshot({path:'/tmp/96-nach.png'});
 // Beheben über die Marke: zurückdrehen, dann Marke › Beheben
 await p.click('#undo');await p.waitForTimeout(900);await p.evaluate(()=>CAD.select(null));await p.waitForTimeout(600);
 const mk2=await p.evaluate(id=>{const m=document.querySelector(`#svg [data-hgm="${id}"]`);if(!m)return null;const r=m.querySelector('circle').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sid);
 ok(!!mk2,'Rückgängig: Marke wieder da');
 await p.mouse.click(mk2[0],mk2[1]);await p.waitForTimeout(250);
 await p.locator('#hgpop button.hgfix',{hasText:'Treppe'}).first().click();await p.waitForTimeout(900);
 ok((await tm(sid)).length===0&&await p.evaluate(()=>/Treppe umgedreht/.test(document.querySelector('#ans').textContent)),'Beheben dreht die Treppe um, Meldung weg');

 // 4. freistehende Treppe mitten im leeren Raum: keine Meldung
 await p.evaluate(()=>{const C=CAD,M=C.M,W=(a,b)=>M.walls.push({id:C.nid('W'),lv:'EG',a,b,type:'IW15'});
  W([30,0],[38,0]);W([38,0],[38,5]);W([38,5],[30,5]);W([30,5],[30,0]);M.rooms.push({id:C.nid('R'),lv:'EG',name:'Leer',nutz:'Verkehr',poly:[[30.075,.075],[37.925,.075],[37.925,4.925],[30.075,4.925]]});
  M.stairs.push(C.mkStair('EG',[36,2.5],[33,2.5],1.0));C.commit()});
 await p.waitForTimeout(900);
 const fid=await p.evaluate(()=>CAD.M.stairs[CAD.M.stairs.length-1].id);
 ok((await tm(fid)).length===0,'freistehende Treppe im leeren Raum: keine Meldung');
 // Türflügel vor dem Antritt
 await p.evaluate(()=>{const C=CAD,M=C.M,w=M.walls.find(w=>w.lv==='EG'&&w.a[0]===38&&w.b[0]===38);M.open.push({id:C.nid('T'),kind:'tuer',wall:w.id,tpl:'T90',t:2.5,w:.9,h:2.1,sill:0,hinge:'l',swing:'in',lage:'mw'});
  const st=M.stairs[M.stairs.length-1];st.a=[37.3,2.5];C.commit()});
 // Christian 26.12.2026: «Türe ist nicht unbedingt ein Problem beim Podest. ist ja nur kurz, dass das Feld belegt ist.»
 const tu=()=>p.evaluate(id=>CAD.CHK.filter(c=>c[2]===id&&/Türe|Türflügel|Antritt|Austritt/.test(c[1])).map(c=>c[0]+': '+c[1]),fid),
  stell=(t,x,o)=>p.evaluate(([id,t,x,o])=>{const C=CAD,d=C.M.open[C.M.open.length-1],st=C.M.stairs.find(s=>s.id===id);for(const k of ['ea','typ','art'])delete d[k];Object.assign(d,{t,hinge:'l'},o||{});st.a=[x,2.5];C.commit();C.select(id);C.renderPlan();return[C.trEnds(st).an.free,C.trEnds(st).need,document.querySelectorAll('#svg polygon.hint[stroke="#f08c00"]').length]},[fid,t,x,o]);
 let z=await stell(2.5,36.88);await p.waitForTimeout(900);let m4=await tu();
 ok(m4.length===0&&z[0]>=z[1]-1e-6,'Türschwenk über das Antrittsfeld: keine Meldung, Feld gilt als frei: '+m4.join(' | '));
 ok(z[2]===0,'kein oranges Feld im Plan');
 // offene Türe mitten im Lauf: verengt den Durchgang dauernd
 for(const h of ['l','r']){await stell(h==='l'?2.95:2.05,36.9,{hinge:h});await p.waitForTimeout(900);m4=await tu();
  ok(m4.length===1&&/^w: .*offene Türe .* beim Antritt nur 0\.\d+ m Durchgang, nötig 0\.80 m/.test(m4[0]),'offene Türe mitten vor der Treppe, Band '+h+': '+m4.join(' | '))}
 // Flügel über der Stufe
 await stell(2.5,37.5);await p.waitForTimeout(900);m4=await tu();ok(m4.some(c=>/^w: .*schwenkt beim Antritt über eine Stufe/.test(c)),'Flügel über einer Stufe: '+m4.join(' | '));
 // ohne Drehflügel keine Meldung: Garagentor, Schiebetür, Durchbruch
 for(const [x,n] of [[{ea:'garage',typ:'sek'},'Garagentor'],[{art:'schiebe'},'Schiebetür'],[{art:'durchbruch'},'Durchbruch']]){
  await stell(2.5,37.5,x);await p.waitForTimeout(900);ok(!(await tu()).some(c=>/Türe|Türflügel/.test(c)),n+' vor dem Antritt: keine Türe gemeldet')}
 // Eingetipptes gilt (Christian 26.12.2026 «116 springt auf 120 zurück»): alle Formen, Enter/Tab/Pfeile, Neuzeichnen während der Eingabe
 const feld=k=>p.locator(`#props input[data-k=${k}],#props input[data-tx=${k}]`).first(),neu=f=>p.evaluate(([id,f])=>{const s=CAD.findAny(id);s.w=1.2;s.g=.28;if(f==='gerade')delete s.fx;else s.fx={form:f,dr:'r'};CAD.commit();CAD.select(id);CAD.renderProps()},[fid,f]),
  br=()=>p.evaluate(id=>[CAD.findAny(id).w,(document.querySelector('#props input[data-k=sw]')||{}).value],fid),ist=(b,t)=>ok(Math.abs(b[0]-1.16)<1e-9&&b[1]==='116',t+': '+b.join(' / '));
 for(const f of ['gerade','L','U','v4','v2','wendel'])for(const a of ['Enter','Tab','ArrowDown']){await neu(f);await feld('sw').click({clickCount:3});
  if(a==='ArrowDown')for(let i=0;i<4;i++)await p.keyboard.press(a);else{await p.keyboard.type('116');await p.keyboard.press(a)}await p.waitForTimeout(80);ist(await br(),`Breite 116, ${f}, ${a}`)}
 await neu('L');await feld('sw').click({clickCount:3});await p.keyboard.type('11');await p.evaluate(()=>CAD.refresh());await p.keyboard.type('6');await p.evaluate(()=>CAD.refresh());
 ok((await br())[1]==='116','Neuzeichnen während der Eingabe: Feld behält, was getippt ist');await p.keyboard.press('Enter');await p.waitForTimeout(80);ist(await br(),'danach Enter');
 await neu('L');await feld('sw').click({clickCount:3});await p.keyboard.type('116');await p.evaluate(()=>{CAD.select(null);CAD.renderProps()});await p.waitForTimeout(80);
 ok(await p.evaluate(id=>CAD.findAny(id).w===1.16,fid),'Auswahl wechselt während der Eingabe: Breite gilt für die Treppe');
 const lb=w=>p.evaluate(([id,w])=>{const M=CAD.M;M.nw=M.nw||{};M.nw.be=Object.assign({},M.nw.be,{whg:w});CAD.findAny(id).w=.85;CAD.commit();const c=CAD.CHK.find(c=>c[2]===id&&/Laufbreite/.test(c[1]));return c?[CAD.findAny(id).w,...c].join(' | '):''},[fid,w]);
 const z2=await lb('2');console.log('  '+z2);ok(/^0.85 \| w .*85 cm.*beide Wohnungen.*(120|90) cm.*16-15/.test(z2),'Zweifamilienhaus: Hinweis mit Quelle, Wert bleibt');ok(!await lb('1'),'Einfamilienhaus: keine Vorgabe');
 await neu('L');await feld('sg').click({clickCount:3});await p.keyboard.type('38');await p.keyboard.press('Enter');await p.waitForTimeout(80);
 ok(await p.evaluate(id=>CAD.findAny(id).g===.38&&CAD.CHK.some(c=>c[2]===id&&/Schrittmass/.test(c[1])),fid),'Auftritt 38 bleibt, Prüfung meldet das Schrittmass');
 await neu('L');await feld('stn1').click({clickCount:3});await p.keyboard.type('5');await p.keyboard.press('Enter');await p.waitForTimeout(80);ok(await feld('stn1').inputValue()==='5','Podest nach Stufe 5 bleibt');
 await feld('stloch').click({clickCount:3});await p.keyboard.type('3');await p.keyboard.press('Enter');await p.waitForTimeout(80);ok(await feld('stloch').inputValue()==='3','Deckenloch ab Stufe 3 bleibt');
 }catch(e){console.log('FEHLER '+e.stack)}
 console.log('errs',errs);await zu()})();
