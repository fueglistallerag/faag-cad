// mod:plausi – Plausibilität nach «Geschoss duplizieren» (Tür/Tor/bodentiefes Fenster über Terrain, Treppe ins Leere),
// Absturzsicherung mit einem Klick (Grundriss, Fassade, 3D), ruhigere Marken (nur Fehler, Warnungen am angewählten Bauteil,
// nicht bei Überladung, «?» der Plan-Erkennung gleich behandelt).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t);
 const W=ms=>p.waitForTimeout(ms);
 const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
 const marks=()=>p.evaluate(()=>[...document.querySelectorAll('#svg [data-hgm]')].map(m=>({id:m.dataset.hgm,s:m.dataset.s,q:!!m.dataset.pruef,n:m.querySelectorAll('text').length>1?+m.querySelectorAll('text')[1].textContent:1})));
 const chk=re=>p.evaluate(r=>CAD.CHK.filter(c=>new RegExp(r).test(c[1])).map(c=>({s:c[0],t:c[1],id:c[2]})),re.source);
 const mkPos=id=>p.evaluate(id=>{const m=document.querySelector(`#svg [data-hgm="${id}"] circle`);if(!m)return null;const r=m.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},id);
 const opMid=id=>p.evaluate(id=>{const C=CAD,o=C.M.open.find(x=>x.id===id),w=C.M.walls.find(x=>x.id===o.wall),I=C.infC.get(w.id);return C.pt(I,o.t,(I.d[0]+I.d[I.d.length-1])/2)},id);
 try{
 await W(1200);
 // 1. Ruhige Marken im Beispielhaus EG: nur Fehler (rot), keine orangen/blauen
 const m0=await marks();console.log('  EG Marken: '+JSON.stringify(m0));
 ok(m0.length>0&&m0.every(m=>m.s==='f'),'EG: im Plan nur rote Fehlermarken');
 ok(m0.find(m=>m.id==='S1'&&m.n>=2),'mehrere Meldungen an der Treppe = eine Marke mit Zahl');
 const nW=await p.evaluate(()=>CAD.CHK.filter(c=>c[0]==='w').length);ok(nW>0,'Warnungen stehen weiter in der Prüfliste ('+nW+')');
 // Warnung anklicken (Prüfliste) → Marke am Bauteil erscheint
 const wc=await p.evaluate(()=>{const C=CAD;const i=C.CHK.findIndex(c=>c[0]!=='f'&&c[2]&&!String(c[2]).startsWith('lv:')&&C.findAny(c[2])&&(C.findAny(c[2]).lv===C.M.cur||(C.M.walls.find(w=>w.id===C.findAny(c[2]).wall)||{}).lv===C.M.cur)&&!C.CHK.some(d=>d[2]===c[2]&&d[0]==='f'));return i<0?null:{i,id:C.CHK[i][2]}});
 ok(!!wc,'Warnung/Hinweis an einem Bauteil im EG gefunden: '+(wc&&wc.id));
 ok(!(await marks()).some(m=>m.id===wc.id),'vorher keine Marke an diesem Bauteil');
 await p.click(`#checks .chk[data-i="${wc.i}"]`);await W(500);
 ok(await p.evaluate(id=>CAD.sel===id,wc.id),'Klick in der Prüfliste wählt das Bauteil an');
 ok((await marks()).some(m=>m.id===wc.id&&m.s!=='f'),'jetzt Marke (orange/blau) am angewählten Bauteil');
 await p.keyboard.press('Escape');await p.evaluate(()=>CAD.select(null));await W(300);
 ok(!(await marks()).some(m=>m.id===wc.id),'abgewählt: Marke wieder weg');

 // 2. OG: bodentiefes Fenster ohne Balkon → Fehler, Marke, Schnellkorrektur
 await p.evaluate(()=>{CAD.setLevel('OG');CAD.fitPlan();CAD.renderPlan()});await W(700);
 const a0=await chk(/Absturzsicherung fehlt/);console.log('  '+a0.map(c=>c.s+': '+c.t).join('\n  '));
 ok(a0.length===1&&a0[0].s==='f'&&/bodentiefes Fenster/.test(a0[0].t),'OG: bodentiefes Fenster ohne Balkon = Fehler «Absturzsicherung fehlt»');
 const ft=a0[0].id;
 ok(!(await chk(/Absturzsicherung fehlt/)).some(c=>/Fenster 120\/140|Fenster 100\/140/.test(c.t)),'Fenster mit Brüstung 90 cm in 36er Wand: keine Meldung');
 let mp=await mkPos(ft);ok(!!mp,'rote Marke am Fenster');
 await p.mouse.click(mp[0],mp[1]);await W(250);
 const pop=await p.evaluate(()=>{const d=document.querySelector('#hgpop');return d?[...d.querySelectorAll('button.hgfix')].map(b=>b.textContent.trim()):[]});
 ok(['Französischer Balkon (Glas)','Staketengeländer','Brüstung innen (Glas)','Brüstung auf 1.00 m erhöhen'].every(t=>pop.includes(t)),'Marke: vier Schnellkorrekturen '+JSON.stringify(pop));
 ok(await p.evaluate(()=>/SIA 358/.test(document.querySelector('#hgpop').textContent)),'Regel SIA 358 steht da');
 await p.screenshot({path:'/tmp/115-pop.png'});
 await p.locator('#hgpop button.hgfix',{hasText:'Französischer Balkon'}).click();await W(900);
 ok(await p.evaluate(id=>CAD.M.open.find(o=>o.id===id).asi==='glas',ft),'Klick setzt den französischen Balkon (Glas)');
 ok((await chk(/Absturzsicherung fehlt/)).length===0,'Meldung weg');
 ok(await p.evaluate(id=>!!document.querySelector(`#svg [data-plasi="${id}"] polygon`),ft),'Grundriss: Glasgeländer vor der Öffnung');
 // anwählen → rechts Art wechseln
 const q=await S(await opMid(ft));await p.mouse.click(q[0],q[1]);await W(300);
 ok(await p.evaluate(id=>CAD.sel===id,ft),'Fenster angeklickt');
 ok(await p.evaluate(()=>/Absturzsicherung 1.00 m/.test(document.querySelector('#props').textContent)),'rechts: Absturzsicherung mit Art');
 await p.click('#props [data-pla="asi"][data-v="stak"]');await W(400);
 ok(await p.evaluate(id=>CAD.M.open.find(o=>o.id===id).asi==='stak',ft),'rechts «Staketengeländer» gewählt');
 ok(await p.evaluate(id=>document.querySelectorAll(`#svg [data-plasi="${id}"] line`).length>=1,ft),'Grundriss: Staketengeländer als Linie');
 await p.screenshot({path:'/tmp/115-grundriss.png'});
 // Fassade Süd: Handlauf und Stäbe
 const fa=await p.evaluate(()=>{CAD.M.ans='sued';__cad.setView('ansicht');const D=CAD.elevData();return D.items.filter(i=>i.plasi).length});
 ok(fa>=1,'Fassade: Geländer vor der Öffnung ('+fa+')');await W(500);
 await p.screenshot({path:'/tmp/115-fassade.png'});
 // 3D
 await p.evaluate(()=>__cad.setView('d3'));await W(1200);
 ok(await p.evaluate(()=>{let n=0;CAD.scene.traverse(o=>{if(/^plausi_/.test(o.name))n++});return n>0}),'3D: Geländer als Bauteil');
 await p.evaluate(id=>{CAD.M.open.find(o=>o.id===id).asi='glas';CAD.commit();},ft);await W(900);
 await p.screenshot({path:'/tmp/115-3d.png'});
 await p.evaluate(()=>__cad.setView('plan'));await W(300);
 await p.evaluate(()=>{CAD.select(null);CAD.scale=50;CAD.pv.cx=6.2;CAD.pv.cy=1.2;CAD.pv.s=260;CAD.renderPlan()});await W(400);await p.screenshot({path:'/tmp/115-plan.png'});

 // 3. Geschoss duplizieren (echte Klicks): EG 1:1 nach oben → Tür/HS-Fenster/Treppe
 await p.evaluate(()=>{CAD.setLevel('EG');CAD.select(null);CAD.fitPlan();CAD.renderPlan()});await W(300);
 await p.click('#addlv');await W(200);
 await p.check('#bdlv input[value="ganz"]');await p.selectOption('#bdlvsrc','EG');await p.click('#bdlvok');await W(1200);
 const nl=await p.evaluate(()=>CAD.M.cur);ok(nl!=='EG'&&nl!=='OG','neues Geschoss oben: '+nl);
 const d1=await chk(/ins Freie|Absturzsicherung fehlt|ins Leere|keine Zufahrt/);console.log('  '+d1.map(c=>c.s+': '+c.t).join('\n  '));
 ok(d1.some(c=>/Aussentür führt .* ins Freie/.test(c.t)&&c.s==='f'),'Haustür im neuen OG: Fehler «Aussentür führt ins Freie»');
 ok(d1.some(c=>/Absturzsicherung fehlt – bodentiefes/.test(c.t)),'Hebeschiebetür im neuen OG: Absturzsicherung fehlt');
 ok(d1.some(c=>/führt oben ins Leere – über/.test(c.t)&&c.s==='w'),'kopierte Treppe: Warnung «führt oben ins Leere»');
 const tu=d1.find(c=>/ins Freie/.test(c.t)).id;
 // Rechtsklick auf die Tür › «In Fenster umwandeln»
 const tq=await S(await opMid(tu));await p.mouse.click(tq[0],tq[1],{button:'right'});await W(250);
 const menu=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||''));
 ok(/In Fenster umwandeln/.test(menu)&&/Löschen/.test(menu),'Rechtsklick: «In Fenster umwandeln» und «Löschen»');
 await p.locator('#kxMenu .it',{hasText:'In Fenster umwandeln'}).first().click();await W(900);
 ok(await p.evaluate(id=>{const o=CAD.M.open.find(o=>o.id===id);return o.kind==='fenster'&&Math.abs(o.sill-1)<.01},tu),'Tür ist jetzt ein Fenster mit Brüstung 1.00 m');
 {const r=await chk(/Aussentür führt .* ins Freie/);ok(!r.length,'Meldung zur Tür weg '+JSON.stringify(r))}
 // Treppe: Warnung erst beim Anwählen sichtbar, Marke › «Treppe löschen»
 const st=d1.find(c=>/ins Leere/.test(c.t)).id;
 {const nf=(await p.evaluate(id=>CAD.CHK.filter(c=>c[2]===id&&c[0]==='f').length,st)),mk=(await marks()).find(m=>m.id===st);ok(!mk||mk.n===nf,'Treppen-Warnung ohne Anwählen nicht in der Marke ('+(mk?mk.n:0)+' = '+nf+' Fehler)')}
 await p.evaluate(id=>CAD.select(id),st);await W(500);
 mp=await mkPos(st);ok(!!mp,'angewählte Treppe zeigt ihre Marke');
 ok(await p.evaluate(()=>/Treppe führt ins Leere/.test(document.querySelector('#props').textContent)),'rechts: «Treppe führt ins Leere» mit Knopf');
 await p.mouse.click(mp[0],mp[1]);await W(250);
 await p.locator('#hgpop button.hgfix',{hasText:'Treppe löschen'}).click();await W(900);
 ok(await p.evaluate(id=>!CAD.M.stairs.some(s=>s.id===id),st),'Treppe gelöscht über die Schnellkorrektur');

 // 4. Garagentor im OG: keine Zufahrt
 const gt=await p.evaluate(()=>{const C=CAD,M=C.M,w=M.walls.find(w=>w.lv===M.cur&&w.type==='AW36'&&Math.abs(w.a[1]-8)<.01&&Math.abs(w.b[1]-8)<.01);M.open=M.open.filter(o=>o.wall!==w.id);
  const o={id:C.nid('T'),kind:'tuer',ea:'garage',typ:'sek',wall:w.id,t:5,w:2.5,h:2.125,sill:0,mat:'Metall',lage:'mw',hinge:'l',swing:'in'};M.open.push(o);C.commit();return o.id});
 await W(900);
 const g1=await chk(/keine Zufahrt/);ok(g1.length===1&&g1[0].id===gt&&g1[0].s==='f','Garagentor im OG: Fehler «keine Zufahrt»');
 mp=await mkPos(gt);ok(!!mp,'rote Marke am Garagentor');
 await p.mouse.click(mp[0],mp[1]);await W(250);
 const pop2=await p.evaluate(()=>[...document.querySelectorAll('#hgpop button.hgfix')].map(b=>b.textContent.trim()));
 ok(pop2.includes('In Fenster umwandeln')&&pop2.includes('Löschen'),'Garagentor: «In Fenster umwandeln» / «Löschen» '+JSON.stringify(pop2));
 await p.locator('#hgpop button.hgfix',{hasText:'In Fenster umwandeln'}).click();await W(900);
 ok(await p.evaluate(id=>{const o=CAD.M.open.find(o=>o.id===id);return o&&o.kind==='fenster'&&!o.ea},gt),'Garagentor in ein Fenster umgewandelt');
 // Garagentor im EG (Terrain): keine Meldung
 const g2=await p.evaluate(()=>{const C=CAD,M=C.M,w=M.walls.find(w=>w.lv==='EG'&&w.type==='AW36'&&Math.abs(w.a[0]-10)<.01&&Math.abs(w.b[0]-10)<.01);const o={id:C.nid('T'),kind:'tuer',ea:'garage',typ:'sek',wall:w.id,t:2.5,w:2.5,h:2.125,sill:0,mat:'Metall',lage:'mw',hinge:'l',swing:'in'};M.open.push(o);C.commit();return o.id});
 await W(900);ok(!(await chk(/keine Zufahrt/)).length,'Garagentor im EG: keine Meldung');
 await p.evaluate(id=>{CAD.M.open=CAD.M.open.filter(o=>o.id!==id);CAD.commit()},g2);
 // Terrasse vor der Tür (Geschoss darunter ragt vor): keine Meldung; Tür auf der anderen Seite: Meldung
 const tt=await p.evaluate(()=>{const C=CAD,M=C.M,W=(lv,a,b)=>{const w={id:C.nid('W'),lv,a,b,type:'AW36'};M.walls.push(w);return w};
  W('EG',[20,0],[26,0]);W('EG',[26,0],[26,6]);W('EG',[26,6],[20,6]);W('EG',[20,6],[20,0]);
  const s=W('OG',[20,3],[26,3]);W('OG',[26,3],[26,6]);const n=W('OG',[26,6],[20,6]);W('OG',[20,6],[20,3]);
  const T=(w)=>{const o={id:C.nid('T'),kind:'tuer',tpl:'T100',wall:w.id,t:3,w:1,h:2.1,sill:0,mat:'Holz',lage:'mw',hinge:'l',swing:'in'};M.open.push(o);return o.id};
  const a=T(s),b=T(n);C.commit();return{a,b}});
 await W(900);
 {const r=await chk(/Aussentür führt .* ins Freie/);ok(!r.some(c=>c.id===tt.a),'Tür auf die Terrasse (Geschoss darunter ragt vor): keine Meldung');ok(r.some(c=>c.id===tt.b),'Tür auf der Gegenseite ohne Terrasse: Meldung')}
 await p.evaluate(()=>{const C=CAD;C.M.walls=C.M.walls.filter(w=>!(w.a[0]>=19.9));C.commit()});await W(600);

 // 5. Überladen: viele Fehler im Geschoss → im Plan keine Marken, angewähltes Bauteil schon
 const many=await p.evaluate(()=>{const C=CAD,M=C.M,lv=M.cur,ids=[];for(let i=0;i<8;i++){const w={id:C.nid('W'),lv,a:[20+i*3,0],b:[22+i*3,0],type:'IW15'};M.walls.push(w);const o={id:C.nid('T'),kind:'tuer',tpl:'T80',wall:w.id,t:1,w:2.6,h:2,sill:0,mat:'Holz',lage:'mw',hinge:'l',swing:'in'};M.open.push(o);ids.push(o.id)}C.commit();C.fitPlan();C.renderPlan();return ids});
 await W(1000);
 const fl=await p.evaluate(()=>{const C=CAD,ids=new Set(C.CHK.filter(c=>c[0]==='f'&&c[2]).map(c=>c[2]));return [...ids].filter(id=>{const e=C.findAny(id);if(!e)return false;const lv=e.lv||(C.M.walls.find(w=>w.id===e.wall)||{}).lv;return lv===C.M.cur}).length});
 ok(fl>6,'viele Bauteile mit Fehlern im Geschoss: '+fl);
 ok((await marks()).length===0,'überladen: keine Marken im Plan');
 ok(await p.evaluate(()=>/zu viele Fehler/.test(document.querySelector('#hgz').title)),'Zähler erklärt es (Tooltip)');
 await p.evaluate(id=>CAD.select(id),many[0]);await W(400);
 ok((await marks()).some(m=>m.id===many[0]&&m.s==='f'),'angewähltes Bauteil zeigt trotzdem seine Marke');
 await p.evaluate(ids=>{const C=CAD;C.select(null);C.M.open=C.M.open.filter(o=>!ids.includes(o.id));C.M.walls=C.M.walls.filter(w=>!(w.a[0]>=20));C.commit();C.fitPlan();C.renderPlan()},many);await W(900);

 // 6. «?» aus der Plan-Erkennung: nur am angewählten Bauteil, eine Marke
 await p.evaluate(()=>{CAD.setLevel('EG');CAD.fitPlan()});await W(300);
 const wid=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.lv==='EG'&&w.type==='IW15');w.pruef='Wand unsicher erkannt (Stärke, Lage)';CAD.commit();return w.id});
 await W(900);
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-pruef]').length===0),'«?» nicht im Plan, solange nichts gewählt ist');
 await p.evaluate(id=>CAD.select(id),wid);await W(400);
 const qm=(await marks()).filter(m=>m.id===wid);
 ok(qm.length===1&&qm[0].q,'angewählte Wand: eine «?»-Marke');
 ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-pruef]').length===1),'nur eine Markierung (keine doppelte «?» und «!»)');
 await p.click('[data-pruefok]');await W(900);
 ok(!(await marks()).some(m=>m.id===wid),'«Stimmt so»: Marke weg');

 // 7. Ergebnisbild: OG mit französischem Balkon im 3D
 await p.evaluate(()=>{CAD.select(null);CAD.setLevel('OG');__cad.setView('d3')});await W(1500);
 await p.evaluate(()=>{const C=CAD,T=C.THREE;let g=null;C.scene.traverse(o=>{if(o.name==='plausi_glas')g=o});if(!g)return;const b=new T.Box3().setFromObject(g),c=b.getCenter(new T.Vector3());
  const all=new T.Box3();C.scene.traverse(o=>{if(o.isMesh&&o.geometry&&/^(wall|wand|w_)/i.test(o.name||'w'))all.expandByObject(o)});const m=all.isEmpty()?c.clone():all.getCenter(new T.Vector3());
  const d=new T.Vector3(c.x-m.x,0,c.z-m.z).normalize();C.cam.position.set(c.x+d.x*10+3,c.y+1.5,c.z+d.z*10+2);C.ctl.target.set(c.x,c.y+.2,c.z);C.ctl.update&&C.ctl.update()});await W(1200);
 await p.screenshot({path:'/tmp/plausi-ergebnis.png'});
 await p.evaluate(()=>__cad.setView('plan'));await W(300);
 }catch(e){console.log('FEHLER Ausnahme '+(e&&e.stack||e))}
 console.log('errs',errs);await zu()})();
