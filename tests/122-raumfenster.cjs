// Test 122 (mod:raumfenster, Christian 20.12.2026): Raumname löschen → Raum bleibt «Raum ?», gelöschte Räume kommen beim Laden zurück;
// Fenster: Flügel aus Breite (max. 1.20 m), von Hand fix, Festteil; Tablet 1024×768: 3D-Hilfetext nicht unter der Knopfleiste,
// AR-Hinweis mit «Im Browser öffnen»; Leiste oben: jeder Knopf mit sichtbarem Text (1280×800 und 1024×768), kein Symbol doppelt.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{let A=await oeffnen({viewport:{width:1440,height:900}});let {p,errs,zu}=A;const ev=(f,a)=>p.evaluate(f,a);const W=(t=150)=>p.waitForTimeout(t);
try{
 /* ---------- 1. Raumname löschen: Raum bleibt ---------- */
 await p.click('[data-pb="l:OG"]');await W(300);
 await p.click('#ssel [data-s="50"]');await W(200);
 const rid=await ev(()=>CAD.M.rooms.find(r=>r.lv==='OG'&&r.name==='Zimmer 2').id);
 const c=await ev(id=>{const r=CAD.M.rooms.find(r=>r.id===id),q=CAD.labelPt(r.poly);CAD.pv.cx=q[0];CAD.pv.cy=q[1]-.8;CAD.pv.s=60;CAD.renderPlan();return id},rid);
 const box=await p.locator('#svg').boundingBox();
 const S=async(x,y)=>{const q=await ev(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
 const ctr=async sel=>{const b=await p.locator('#svg '+sel).first().boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
 const A0=await ev(id=>Math.abs(CAD.polyArea(CAD.M.rooms.find(r=>r.id===id).poly)),rid);
 // Raum anklicken (Fläche unter dem Stempel), Entf
 const rp=await ev(id=>{const r=CAD.M.rooms.find(r=>r.id===id),q=CAD.labelPt(r.poly);return [q[0]+.6,q[1]-1.2]},rid);
 await p.keyboard.press('Escape');await p.keyboard.press('v');await p.mouse.click(...await S(...rp));await W();
 ok(await ev(id=>CAD.sel===id,rid),'Raum Zimmer 2 gewählt');
 await p.keyboard.press('Delete');await W(250);
 const r1=await ev(id=>{const r=CAD.M.rooms.find(r=>r.id===id);return r&&{name:r.name,A:Math.abs(CAD.polyArea(r.poly))}},rid);
 ok(r1&&r1.name==='Raum ?'&&Math.abs(r1.A-A0)<1e-6,'Entf: Raum bleibt mit Fläche, Name «Raum ?» ('+JSON.stringify(r1)+')');
 ok(/Name gelöscht – Raum bleibt \(Fläche aus den Wänden\)/.test(await p.textContent('#ans')),'Statusleiste: «Name gelöscht – Raum bleibt (Fläche aus den Wänden)»');
 ok(await ev(id=>{const t=document.querySelector(`#svg [data-tx="r:${id}:name"]`);return !!t&&t.textContent==='Raum ?'},rid),'Stempel zeigt «Raum ?»');
 await p.screenshot({path:'/tmp/rf/raum-frage.png'});
 // Name antippen und eintippen
 await p.mouse.dblclick(...await ctr(`[data-tx="r:${rid}:name"]`));await W();
 await p.keyboard.press('Control+a');await p.keyboard.type('Büro');await p.keyboard.press('Enter');await W();
 ok(await ev(id=>CAD.M.rooms.find(r=>r.id===id).name==='Büro',rid),'Name eingetippt: «Büro»');
 // Ctrl+Z / Kopie abbrechen löscht nicht falsch: Raum ohne Wände rundum geht ganz weg
 const loose=await ev(()=>{const r={id:CAD.nid('R'),lv:'OG',name:'Frei',nutz:'Wohnen',poly:[[30,30],[34,30],[34,33],[30,33]]};CAD.M.rooms.push(r);CAD.commit();return r.id});
 await ev(id=>{CAD.sel=id;CAD.refresh(false)},loose);await p.mouse.click(box.x+4,box.y+box.height-4);
 await ev(id=>{CAD.select(id)},loose);await p.keyboard.press('Delete');await W(200);
 ok(await ev(id=>!CAD.M.rooms.some(r=>r.id===id),loose),'Raum ohne umschliessende Wände: Entf löscht ihn ganz');

 /* ---------- 1b. Alter Stand mit gelöschtem Raum: beim Laden wieder «Raum ?» ---------- */
 const nR=await ev(()=>CAD.M.rooms.length);
 await ev(id=>{CAD.del(id,true);delete CAD.M.rfOk;/* Stand von vor dieser Funktion */CAD.commit()},rid);
 ok(await ev(n=>CAD.M.rooms.length===n-1,nR),'Raum hart gelöscht (alter Stand: weisse Fläche)');
 await ev(()=>{window.showSaveFilePicker=undefined});await p.click('#dmenu');await p.click('#dmenuL [data-dm="saveas"]');/* mod:menue7 Dateiname im eigenen Dialog */const [d]=await Promise.all([p.waitForEvent('download'),p.click('#cfFrage [data-f="ok"]')]);fs.copyFileSync(await d.path(),'/tmp/rf/alt.bzcad');
 await p.click('#dmenu');await p.click('#dmenuL [data-dm="neu-leer"]');await W(300);
 await p.click('#dmenu');const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#dmenuL [data-dm="open"]')]);await fc.setFiles('/tmp/rf/alt.bzcad');await W(800);
 const back=await ev(()=>CAD.M.rooms.filter(r=>r.lv==='OG'&&r.name==='Raum ?').map(r=>Math.abs(CAD.polyArea(r.poly))));
 ok(await ev(n=>CAD.M.rooms.length===n,nR)&&back.length===1&&Math.abs(back[0]-A0)<.05,'Laden: Fläche zwischen Wänden wieder Raum «Raum ?» ('+back.map(a=>a.toFixed(2))+' m²)');
 ok(/wieder als «Raum \?»/.test(await p.textContent('#ans')),'Hinweis nach dem Laden');

 /* ---------- 2. Fenster: Flügel aus der Breite ---------- */
 await p.click('[data-pb="l:EG"]');await W(300);
 // längste Wand mit einem Fenster: Fenster F… mit Platz für 3.30 m
 const fid=await ev(()=>{CAD.joints();let best=null;for(const o of CAD.M.open){if(o.kind!=='fenster'||o.oa==='s'||o.tpl==='HS300'||o.oa==='fest')continue;const w=CAD.M.walls.find(w=>w.id===o.wall);if(!w||w.lv!=='EG')continue;const L=CAD.info(w).L;if(!best||L>best.L)best={id:o.id,L}}return best.id});
 const Fo=()=>ev(id=>JSON.parse(JSON.stringify(CAD.M.open.find(o=>o.id===id))),fid);
 const fpos=async()=>{const q=await ev(id=>{const o=CAD.M.open.find(o=>o.id===id),w=CAD.M.walls.find(w=>w.id===o.wall);CAD.joints();const I=CAD.infC.get(w.id),c=CAD.pt(I,o.t,0);CAD.pv.cx=c[0];CAD.pv.cy=c[1];CAD.pv.s=55;CAD.renderPlan();const pp=CAD.pt(I,o.t,(I.d[0]+I.d[I.ly.length])/2);return pp},fid);return S(...q)};
 await p.mouse.click(box.x+4,box.y+box.height-4);await p.keyboard.press('Escape');
 const setW=async cm=>{await p.mouse.dblclick(...await fpos());await W(200);await p.fill('#fmQuick input[data-f="w"]',String(cm));await p.keyboard.press('Enter');await W(200)};
 await setW(240);let f=await Fo();ok(Math.abs(f.w-2.4)<1e-6&&f.fl===2&&!f.flFix,'Breite 2.40 m → 2 Flügel (auto)');
 await setW(330);f=await Fo();ok(Math.abs(f.w-3.3)<1e-6&&f.fl===3,'Breite 3.30 m → 3 Flügel (Fenster bleibt zwischen den Wänden, mod:masse2)');
 await setW(110);f=await Fo();ok(f.fl===1,'Breite 1.10 m → 1 Flügel');
 await setW(330);
 // von Hand 4 im Schnellfeld → fix
 await p.mouse.dblclick(...await fpos());await W(200);
 ok(await p.locator('#fmQuick [data-g="rff"] button',{hasText:/^4$/}).isVisible(),'Schnellfeld: Flügel auto/1/2/3/4');
 await p.locator('#fmQuick [data-g="rff"] button',{hasText:/^4$/}).click();await W(100);await p.keyboard.press('Enter');await W(200);
 f=await Fo();ok(f.fl===4&&f.flFix===1,'von Hand 4 Flügel (fix)');
 await setW(240);f=await Fo();ok(f.fl===4,'fix: Breite 2.40 m lässt 4 Flügel');
 await setW(330);
 // Rechtsklick › Flügel › Festteil links
 await p.mouse.click(...await fpos(),{button:'right'});await W(200);
 ok(/Flügel: 4/.test(await ev(()=>document.querySelector('#kxMenu').innerText)),'Rechtsklick zeigt «Flügel: 4»');
 await p.locator('#kxMenu .it',{hasText:'Flügel'}).first().click();await W(150);
 await p.locator('#kxMenu .it',{hasText:'Festteil links'}).click();await W(200);
 f=await Fo();ok(f.fest==='l'&&f.fl===4,'Festteil links');
 // Rechtsklick › automatisch
 await p.mouse.click(...await fpos(),{button:'right'});await W(200);await p.locator('#kxMenu .it',{hasText:'Flügel'}).first().click();await W(150);
 await p.locator('#kxMenu .it',{hasText:'automatisch'}).click();await W(200);f=await Fo();ok(f.fl===3&&!f.flFix,'Rechtsklick «automatisch»: wieder 3 Flügel aus 3.30 m');
 // Darstellung: Grundriss 1:50 (Aufschlag je Flügel ohne Festteil), Fassade, 3D-Pfosten, Fensterliste
 await ev(id=>{const o=CAD.M.open.find(o=>o.id===id);o.fl=4;o.flFix=1;o.fest='r';o.oa='dk';CAD.commit()},fid);
 const sym=await ev(id=>{CAD.setScale(50);CAD.renderPlan();return CAD.fenstermenu.flOf(CAD.M.open.find(o=>o.id===id))},fid);ok(sym===4,'Grundriss: 4 Flügel');
 await p.screenshot({path:'/tmp/rf/fenster-grundriss.png'});
 const liste=await ev(id=>{const o=CAD.M.open.find(o=>o.id===id);const rows=CAD.listen.LISTS.fenster.rows();return JSON.stringify(rows.find(r=>JSON.stringify(r).includes(o.nr||id))||rows)},fid);
 ok(/4-flg\., Festteil rechts/.test(liste),'Fensterliste: «4-flg., Festteil rechts»');
 await p.click('[data-pb="a:sued"]');await W(500);await p.screenshot({path:'/tmp/rf/fenster-fassade.png'});await p.click('[data-pb="l:EG"]');await W(300);

 /* ---------- 4. Leiste oben: Texte unter jedem Symbol ---------- */
 const leiste=async(t)=>{const n=await ev(()=>[...document.querySelectorAll('#rb [data-rbtab]')].map(b=>b.dataset.rbtab));const bad=[];
  for(const i of n){await p.click(`#rb [data-rbtab="${i}"]`);await W(120);
   bad.push(...await ev(i=>{const out=[],pn=document.querySelector(`#rb .rbp[data-rbp="${i}"]`);for(const b of pn.querySelectorAll('.rbb')){if(!b.offsetParent)continue;/* in einem Aufklapp-Menü ▾ (mod/leiste.js) */if((b.matches('.klar')&&b.getAttribute('aria-label')||b.id==='lsGear')&&b.title&&b.getBoundingClientRect().right<=innerWidth)continue;/* ganz klare Symbole ohne Text, Name im Hinweis (Christian 26.12.2026) */const s=b.querySelector(':scope>span'),r=s&&s.getBoundingClientRect(),br=b.getBoundingClientRect();
    if(!s||!r.width||!r.height||getComputedStyle(s).display==='none'||br.right>innerWidth+1||r.right>br.right+2)out.push(i+':'+(b.title||b.textContent).slice(0,30))}return out},i))}
  ok(!bad.length,t+': jeder Knopf mit sichtbarem Text unter dem Symbol'+(bad.length?' – fehlt: '+bad.join(', '):''))};
 await p.setViewportSize({width:1280,height:800});await W(300);await leiste('1280×800');
 const dup=await ev(()=>{const m={};for(const b of document.querySelectorAll('#rb .rbb')){const k=(b.querySelector('svg')||{}).innerHTML;if(!k)continue;(m[k]=m[k]||[]).push(b.textContent.replace(/\u00ad/g,''))}return Object.values(m).filter(v=>v.length>1).map(v=>v.join('/'))});
 ok(!dup.length,'kein Symbol doppelt (gleiches Bild = gleiche Wirkung)'+(dup.length?': '+dup.join('; '):''));
 await p.click('#rb [data-rbtab="3"]');await W(150);await p.screenshot({path:'/tmp/rf/leiste1280.png',clip:{x:0,y:0,width:1280,height:140}});
 await p.setViewportSize({width:1024,height:768});await W(300);await leiste('1024×768');
 await p.click('#rb [data-rbtab="3"]');await W(150);await p.screenshot({path:'/tmp/rf/leiste1024.png',clip:{x:0,y:0,width:1024,height:140}});
 ok(!errs.length,'keine Fehler im Plan-Teil: '+errs.join('; '));
}catch(e){fehler.push(e.message);console.log('FEHLER',e.stack)}
await zu();

/* ---------- 3. Tablet 1024×768: 3D-Hilfetext, AR-Link ---------- */
A=await oeffnen({viewport:{width:1024,height:768},modus:null});p=A.p;
try{const ev2=(f,a)=>p.evaluate(f,a);await p.waitForTimeout(800);
 ok(await ev2(()=>CAD.viewMode==='d3'),'Start im 3D');
 const lage=await ev2(()=>{const v=document.querySelector('#three>.vlabel'),r=v.getBoundingClientRect(),vis=getComputedStyle(v).display!=='none'&&r.width>0;
  const hit=[...document.querySelectorAll('#d3bar button,#d3bar input')].filter(b=>b.offsetParent).some(b=>{const q=b.getBoundingClientRect();return vis&&r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top});
  const bar=document.querySelector('#d3bar').getBoundingClientRect();return {vis,hit,unten:r.top>bar.bottom,txt:v.textContent.slice(0,40)}});
 ok(!lage.hit,'Hilfetext nicht unter der 3D-Knopfleiste ('+JSON.stringify(lage)+')');
 const frei=await ev2(()=>[...document.querySelectorAll('#d3bar button')].filter(b=>b.offsetParent).every(b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&b.contains(e)}));
 ok(frei,'alle Knöpfe der 3D-Leiste frei (nicht verdeckt)');
 await p.screenshot({path:'/tmp/rf/tablet3d.png'});
 await p.click('#ar_btn');await p.waitForTimeout(400);
 const a=await ev2(()=>{const l=document.querySelector('#arDlg a[data-ar="web"]');return l&&{h:l.href,t:l.textContent,vis:!!l.offsetParent,tx:document.querySelector('#arDlg .hw').textContent}});
 ok(a&&a.vis&&a.h==='https://fueglistallerag.github.io/faag-cad/'&&a.t==='Im Browser öffnen'&&/Datei › Speichern/.test(a.tx),'AR-Hinweis: Knopf «Im Browser öffnen» mit Link, Hinweis Datei › Speichern');
 await p.screenshot({path:'/tmp/raumfenster-ergebnis.png'});
 ok(!A.errs.length,'keine Fehler im Tablet-Teil: '+A.errs.join('; '));
}catch(e){fehler.push(e.message);console.log('FEHLER',e.stack)}
await A.zu();
console.log('errs',fehler);process.exitCode=fehler.length?1:0})();
