// mod:fenstertueren – parametrische Fenster- und Türtypen (Marc 14.12.2026): Setzen mit Typ, Rechtsklick › Typ, Eigenschaften
// (ML/LD, DIN), Typ duplizieren/anpassen im Dialog, Darstellung 1:50/1:100, Fassade, Schnitt, Speichern
const {oeffnen}=require('./hilfe.cjs');
const fs=require('fs');fs.mkdirSync('/tmp/ft',{recursive:true});
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const O=id=>p.evaluate(id=>JSON.parse(JSON.stringify(CAD.M.open.find(o=>o.id===id)||null)),id);
 const menu=()=>p.evaluate(()=>{const m=document.querySelector('#kxMenu');return m?m.innerText:''});
 await view(5,3,60);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');

 // 1) Tür setzen mit Typ «Stahlzarge … ML 1080×2140» aus der Tür-Vorlage
 await p.keyboard.press('t');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>!!document.querySelector('[data-tt="FT_STZ108"]')&&!!document.querySelector('[data-tt="FT_STZ88"]')),'Tür-Vorlage zeigt die Stahlzargen-Typen');
 await p.click('[data-tt="FT_STZ108"]');
 await p.mouse.move(...await S(1.4,4.6));await p.waitForTimeout(100);await p.mouse.click(...await S(1.4,4.6));await p.waitForTimeout(250);
 const tid=await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.ft==='STZ108');return o&&o.id});
 ok(tid,'Tür mit Typ STZ108 gesetzt');let t=await O(tid);ok(Math.abs(t.w-1.08)<1e-6&&Math.abs(t.h-2.14)<1e-6,'Grösse ML 108/214');
 // 2) Eigenschaften: Grösse über lichten Durchgang, LD-Breite 90 → ML 98 (Zargenfalz 2 × 4 cm)
 await p.keyboard.press('v');await p.evaluate(id=>CAD.select(id),tid);await p.waitForTimeout(200);
 await p.selectOption('[data-ftk="mb"]','ld');await p.waitForTimeout(200);
 ok((await O(tid)).mb==='ld','Grösse über lichten Durchgang');
 await p.fill('[data-ftk="ldw"]','90');await p.locator('[data-ftk="ldw"]').dispatchEvent('change');await p.waitForTimeout(200);
 t=await O(tid);ok(Math.abs(t.w-.98)<1e-6,'LD 90 → ML 98 ('+t.w+')');
 ok(/ML 98×214 · LD 90×210\.5/.test(await p.evaluate(()=>document.querySelector('[data-ft="mass"]').textContent)),'Anzeige ML und LD');
 // DIN-Richtung umstellen tauscht die Bandseite
 const din0=await p.evaluate(id=>CAD.ftypen.dinOf(CAD.M.open.find(o=>o.id===id)),tid),h0=t.hinge;
 await p.selectOption('[data-ftk="din"]',din0==='l'?'r':'l');await p.waitForTimeout(200);
 t=await O(tid);ok(t.hinge!==h0&&await p.evaluate(id=>CAD.ftypen.dinOf(CAD.M.open.find(o=>o.id===id)),tid)!==din0,'DIN-Richtung gewechselt ('+din0+' → andere)');
 // 1:50: Zarge, Türblatt, Bruch mit LD und EI 30
 await p.evaluate(()=>{CAD.setScale(50)});await view(1.4,4.6,180);
 const d50=await p.evaluate(id=>{const g=document.querySelector(`#svg g[data-id="${id}"][data-ftyp]`);return g&&{z:g.querySelectorAll('[data-ft="zarge"]').length,b:g.querySelectorAll('[data-ft="blatt"]').length,txt:(g.querySelector('[data-ft="bruch"]')||{}).textContent||''}},tid);
 ok(d50&&d50.z===2&&d50.b===1,'1:50 Stahlzarge beidseitig und Türblatt');ok(/LD 90/.test(d50.txt)&&/EI 30/.test(d50.txt),'Bruch «LD 90 / 2.10…» und EI 30 ('+d50.txt+')');
 await p.screenshot({path:'/tmp/ft/tuer50.png'});

 // 3) Rechtsklick auf Fenster F2 › Typ › «FE 2tlg DrehKipp mit Stulp»
 await p.evaluate(()=>{CAD.setScale(100)});await view(7,3,60);await p.mouse.click(box.x+5,box.y+5);await p.keyboard.press('Escape');
 await p.mouse.click(...await S(8,-.15),{button:'right'});await p.waitForTimeout(200);
 ok(/Typ: ohne/.test(await menu()),'Rechtsklick zeigt «Typ: ohne»');
 await p.locator('#kxMenu .it',{hasText:'Typ: ohne'}).click();await p.waitForTimeout(150);
 ok(/FE 2tlg DrehKipp mit Stulp/.test(await menu())&&/Hebeschiebefenster/.test(await menu())&&!/Stahlzarge/.test(await menu()),'Untermenü: Fenstertypen');
 await p.locator('#kxMenu .it',{hasText:'FE 2tlg DrehKipp mit Stulp'}).click();await p.waitForTimeout(200);
 let f=await O('F2');ok(f.ft==='DKS'&&Math.abs(f.w-2)<1e-6&&Math.abs(f.h-1.4)<1e-6&&f.fl===2,'F2 ist jetzt Typ DKS 200/140, 2 Flügel');
 // 1:100 zwei Linien, kein Profil; 1:50 Rahmen, Flügel, Stulp, Glas, Fensterbänke, gestrichelte Öffnung
 const r100=await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="F2"][data-ftyp="DKS"]');return g&&{lines:g.querySelectorAll('line').length,prof:g.querySelectorAll('[data-ft="rahmen"]').length}});
 ok(r100&&r100.lines>=4&&r100.prof===0,'1:100: zwei Linien, kein Rahmenprofil');
 await p.evaluate(()=>{CAD.setScale(50)});await view(8,0,170);
 const r50=await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="F2"][data-ftyp="DKS"]'),n=k=>g.querySelectorAll(`[data-ft="${k}"]`).length;return{r:n('rahmen'),fl:n('fluegel'),st:n('stulp'),gl:n('glas'),fbi:n('fbi'),fba:n('fba'),auf:g.querySelectorAll('[data-ft="aufschlag"][stroke-dasharray]').length,lbl:[...document.querySelectorAll('#svg [data-ft="fbs"]')].filter(e=>e.dataset.fbo==='F2').map(e=>e.textContent).join(' ')}});
 console.log(JSON.stringify(r50));
 ok(r50.r===2&&r50.fl===4&&r50.st===1&&r50.gl===2,'1:50: Blendrahmen, 2 Flügel mit Stulp, Glas');
 ok(r50.fbi===1&&r50.fba===1&&r50.auf===2,'1:50: Fensterbank innen/aussen, Flügel gestrichelt');
 ok(/UK\.F\.ST\./.test(r50.lbl)&&!/tlg/.test(r50.lbl),'Beschriftung nur mit Koten, Typ steht im Fensterplan');
 await p.screenshot({path:'/tmp/ft/fenster50.png'});

 // 4) HS300 (F1): Eigenschaften › Typ «FE 2tlg Hebeschiebefenster»
 await p.evaluate(()=>CAD.select('F1'));await p.waitForTimeout(200);
 await p.selectOption('[data-ftk="typ"]','HS2');await p.waitForTimeout(250);
 f=await O('F1');ok(f.ft==='HS2'&&f.sill===0&&f.oa==='s','F1 ist Hebe-Schiebe, Höhe ab FBOK 0');
 await view(3,0,120);
 ok(await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="F1"][data-ftyp="HS2"]');return g&&g.querySelectorAll('[data-ft="hspfeil"]').length===1&&g.querySelectorAll('[data-ft="hs"]').length===1&&g.querySelectorAll('[data-ft="fest"]').length===1}),'1:50 HS: fester Flügel, HS-Flügel, Pfeil');
 ok(/Schienen/.test(await p.evaluate(()=>document.querySelector('[data-ft="info"]').textContent)),'Eigenschaften nennen Schienen und Schwelle');

 // 5) Dialog: F2 wählen, «Typ bearbeiten …», duplizieren, umbenennen, Fensterbank Stein, Brüstung 100, zuweisen
 await p.evaluate(()=>CAD.select('F2'));await p.waitForTimeout(200);
 await p.click('[data-ftb="edit"]');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>!!document.querySelector('#ftDlg')&&document.querySelector('#ftDlg .li button.on').textContent.includes('DrehKipp mit Stulp')),'Dialog offen mit Typ DKS');
 await p.click('#ftDlg [data-ftd="dup"]');await p.waitForTimeout(200);
 ok(await p.evaluate(()=>(CAD.M.ftypen||[]).some(t=>t.id==='U1'&&/Kopie/.test(t.name))),'Typ dupliziert (U1)');
 await p.fill('#ftDlg [data-fp="name"]','FE 2tlg DK Stulp Stein');await p.locator('#ftDlg [data-fp="name"]').dispatchEvent('change');await p.waitForTimeout(150);
 await p.selectOption('#ftDlg [data-fp="fbaMat"]','Stein');await p.waitForTimeout(150);
 await p.fill('#ftDlg [data-fp="rb"]','9');await p.locator('#ftDlg [data-fp="rb"]').dispatchEvent('change');await p.waitForTimeout(150);
 await p.click('#ftDlg [data-ftd="assign"]');await p.waitForTimeout(200);
 f=await O('F2');ok(f.ft==='U1','F2 hat den neuen Typ');
 await p.fill('#ftDlg [data-fp="sill"]','100');await p.locator('#ftDlg [data-fp="sill"]').dispatchEvent('change');await p.waitForTimeout(200);
 f=await O('F2');ok(Math.abs(f.sill-1)<1e-6,'Typänderung Brüstung 100 gilt für die Öffnung');
 const U1=await p.evaluate(()=>CAD.ftypen.typ('U1'));ok(U1.name==='FE 2tlg DK Stulp Stein'&&U1.fbaMat==='Stein'&&Math.abs(U1.rb-.09)<1e-6&&U1.stulp===true,'Typ U1 angepasst (Name, Stein, Rahmen 9)');
 ok(await p.evaluate(()=>CAD.FTPL.some(t=>t.id==='FT_U1'&&t.name==='FE 2tlg DK Stulp Stein')),'neuer Typ steht in der Fenster-Vorlage');
 await p.screenshot({path:'/tmp/ft/dialog.png'});
 await p.click('#ftDlg .ft [data-ftd="x"]');await p.waitForTimeout(150);ok(await p.evaluate(()=>!document.querySelector('#ftDlg')),'Dialog geschlossen');

 // 6) Fassade Süd: Fenster nach Typ, Fensterbank aussen
 await p.click('[data-pb="a:sued"]');await p.waitForTimeout(500);await p.evaluate(()=>{CAD.setScale(50);CAD.renderPlan()});await p.waitForTimeout(200);
 const fa=await p.evaluate(()=>({n:document.querySelectorAll('#svg [data-ft="ansicht"]').length,fba:document.querySelectorAll('#svg [data-ftyp="U1"] [data-ft="fba"]').length,fl:document.querySelectorAll('#svg [data-ftyp="U1"] [data-ft="fluegel"]').length}));
 ok(fa.n>=2&&fa.fba===1&&fa.fl===2,'Fassade: Fenster aus Typ, 2 Flügel, Fensterbank ('+JSON.stringify(fa)+')');
 await p.screenshot({path:'/tmp/ft/fassade.png'});
 // 7) Schnitt durch F2: Rahmen, Glas, Fensterbank Stein mit Neigung, Anschlag Dämmung
 await p.evaluate(()=>{const o=CAD.M.open.find(o=>o.id==='F2'),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.infC.get(w.id),q=CAD.pt(I,o.t+.3,0),s=CAD.M.secs[0];s.a=[q[0]-I.n[0]*3,q[1]-I.n[1]*3];s.b=[q[0]+I.n[0]*3,q[1]+I.n[1]*3];CAD.commit()});
 await p.click('[data-pb="s:A"]');await p.waitForTimeout(500);
 const cu=await p.evaluate(()=>CAD.elevData().cuts.filter(c=>c.ft==='F2').map(c=>c.mat+(c.poly?'*':'')));
 ok(cu.includes('frame')&&cu.includes('glas')&&cu.includes('fbstein*'),'Schnitt: Rahmen, Glas, Fensterbank Stein geneigt ('+cu.join()+')');
 // Anschlag: die Dämmung über dem Fenster läuft in einem Stück bis über den Blendrahmen, kein eigenes Stück davor
 const an=await p.evaluate(()=>{const C=CAD,o=C.M.open.find(o=>o.id==='F2'),w=C.M.walls.find(x=>x.id===o.wall),zt=C.lvOf(w.lv).z+(o.sill||0)+o.h,cs=C.elevData().cuts,fr=cs.filter(c=>c.ft==='F2'&&c.mat==='frame'),u=(Math.min(...fr.map(c=>c.u0))+Math.max(...fr.map(c=>c.u1)))/2;
  return{lap:C.lapU(o),d:cs.filter(c=>c.mat==='daemm'&&!c.poly&&Math.abs((c.u0+c.u1)/2-u)<.4&&c.z0<zt+.001&&c.z1>zt-.001).map(c=>[c.z0-zt,c.z1-zt])}});
 ok(an.lap>.02&&an.d.length===1&&Math.abs(an.d[0][0]+an.lap)<2e-3&&an.d[0][1]>.1,'Schnitt: Dämmung in einem Stück bis über den Blendrahmen ('+JSON.stringify(an)+')');
 await p.evaluate(()=>{const c=CAD.elevData().cuts.filter(c=>c.ft==='F2'),u=c.map(q=>q.u0??q.poly[0][0]);__cad.pv.cx=u.reduce((a,b)=>a+b)/u.length;__cad.pv.cy=1.8;__cad.pv.s=160;__cad.renderPlan()});await p.waitForTimeout(200);
 await p.screenshot({path:'/tmp/ft/schnitt.png'});
 await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);

 // 8) alte Öffnungen ohne Typ unverändert, Speichern und neu laden
 ok(await p.evaluate(()=>{CAD.setScale(100);CAD.renderPlan();const g=document.querySelector('#svg g[data-id="F3"]');return g&&!g.hasAttribute('data-ftyp')}),'Fenster ohne Typ zeichnet sich wie bisher');
 await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.open);await p.waitForTimeout(600);
 const re=await p.evaluate(id=>({f2:CAD.M.open.find(o=>o.id==='F2').ft,t:CAD.M.open.find(o=>o.id===id).ft,u1:CAD.ftypen.typ('U1')&&CAD.ftypen.typ('U1').name,tpl:CAD.FTPL.some(t=>t.id==='FT_U1')}),tid);
 ok(re.f2==='U1'&&re.t==='STZ108'&&re.u1==='FE 2tlg DK Stulp Stein'&&re.tpl,'nach Neuladen: Typen und Zuweisungen da');
 // 9) Befehl «fenstertypen» öffnet den Dialog
 await p.fill('#cmd','fenstertypen');await p.press('#cmd','Enter');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!!document.querySelector('#ftDlg')),'Befehl «fenstertypen» öffnet den Dialog');
}catch(e){console.log(e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
