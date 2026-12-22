// mod:baukasten – Wand-Baukasten für Wand- und Raum-Werkzeug (Kern, Stärke, Zusätze, Eingabe «BA 17.5 + WD 16»,
// Zuletzt benutzt, Büroliste mit Suche), Raum ohne «Automatisch», Festverglasung ohne Teilung ohne Pfosten.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLT: '+t);console.log('ok',t)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const view=async(x,y,s)=>{await p.evaluate(([x,y,s])=>{__cad.pv.cx=x;__cad.pv.cy=y;__cad.pv.s=s;__cad.renderPlan()},[x,y,s]);await p.waitForTimeout(100)};
 const S=async(x,y)=>{const bx=await p.locator('#svg').boundingBox();const q=await p.evaluate(([x,y])=>__cad.W2S([x,y]),[x,y]);return [bx.x+q[0],bx.y+q[1]]};
 const wt=()=>p.evaluate(()=>CAD.wtype),rt=()=>p.evaluate(()=>CAD.rtype);
 const knopf=async(sel,txt)=>{await p.locator(sel,{hasText:txt}).first().click();await p.waitForTimeout(120)};

 // 1) Werkzeug Wand: Baukasten statt Scrollliste
 await p.click('[data-t="wall"]');await p.waitForTimeout(250);
 ok(await p.locator('#topt .bk').isVisible(),'Wand: Baukasten sichtbar');
 ok(await p.evaluate(()=>![...document.querySelectorAll('#topt button[data-wt]')].some(b=>!b.closest('.bk .bkli'))),'keine alte Wandtyp-Liste mehr (nur noch Büroliste im Baukasten)');
 // Beton, 20, Putz → gleich wie Bürotyp «AW 36 Beton»
 await knopf('#topt [data-bkk]','Beton');await knopf('#topt [data-bkd]','20');
 ok(await wt()==='AW38','Beton 20 + Dämmung 16 + Putz = Bürotyp AW 36 Beton ('+await wt()+')');
 ok(/AW 36 Beton/.test(await p.locator('#topt .bkres').innerText()),'Ergebnis zeigt den Typ');
 // Kalksandstein 15, ohne Dämmung → neuer Typ IW 15 KS
 await knopf('#topt [data-bkk="ks"]','KS');await knopf('#topt [data-bkd]','15');await knopf('#topt [data-bkz="wd"]','Dämmung');
 let k=await wt();ok(/^BK_ks150/.test(k),'neuer Typ aus dem Baukasten: '+k);
 ok(await p.evaluate(k=>CAD.WT[k].kurz==='IW 15 KS'&&/Innenwand Kalksandstein 15/.test(CAD.WT[k].name),k),'Typ benennt sich selbst: IW 15 KS');
 // Installation dazu: Gesamtstärke wächst, Name nennt es
 await knopf('#topt [data-bkz="inst"]','Installation');k=await wt();
 ok(await p.evaluate(k=>CAD.WT[k].kurz==='IW 21 KS'&&/Installation/.test(CAD.WT[k].name),k),'Installation: IW 21 KS');
 await knopf('#topt [data-bkz="inst"]','Installation');k=await wt();
 ok(await p.evaluate(()=>!document.querySelector('#topt .bkz')),'noch nichts unter «Zuletzt benutzt» (nichts gezeichnet)');
 // Wand zeichnen: Typ kommt ins Projekt und unter «Zuletzt benutzt»
 await view(10,4,60);
 await p.mouse.click(...await S(13,1));await p.waitForTimeout(120);await p.mouse.click(...await S(16,1));await p.waitForTimeout(120);await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(250);/* mod:enteresc 2× Esc */
 const w=await p.evaluate(()=>CAD.M.walls[CAD.M.walls.length-1]);
 ok(w.type===k,'gezeichnete Wand hat den Baukasten-Typ ');
 ok(await p.evaluate(k=>!!(CAD.M.typen&&CAD.M.typen[k])&&CAD.M.typen[k].cat==='wand',k),'Typ im Projekt gespeichert (M.typen)');
 ok(await p.evaluate(()=>CAD.tool)==='sel','Esc beendet das Zeichnen');await p.click('[data-t="wall"]');await p.waitForTimeout(200);ok(await p.evaluate(()=>/IW 15 KS/.test(document.querySelector('#topt .bkz').textContent)),'«Zuletzt benutzt» zeigt IW 15 KS');
 ok(await p.evaluate(()=>/IW 15 KS/.test(localStorage.getItem('bzcad-bk-zuletzt'))),'Zuletzt benutzt bleibt gespeichert (Browser)');
 // Hinweis Mindeststärke
 await knopf('#topt [data-bkk]','Beton');await knopf('#topt [data-bkd]','15');
 ok(/unter 18 cm/.test(await p.locator('#topt .bk').innerText()),'Hinweis: Beton tragend ≥ 18 cm');
 ok(/EI 90/.test(await p.locator('#topt .bk').innerText()),'Brandschutz-Annahme EI 90');
 // Stärke eintippen
 await p.fill('#topt [data-bkf="d"]','22');await p.press('#topt [data-bkf="d"]','Enter');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>CAD.WT[CAD.wtype].layers.some(l=>l[0]==='beton'&&Math.abs(l[1]-.22)<1e-4)),'Stärke 22 eingetippt');

 // 2) Tippen: «BA 17.5 + WD 16» → sofort erkannt, Enter = Bürotyp AW 33.5
 await p.click('#topt [data-bkf="tx"]');await p.keyboard.type('BA 17.5 + WD 16');await p.waitForTimeout(150);
 ok(/Erkannt: AW 33.5 BA/.test(await p.locator('#topt .bkmsg').innerText()),'beim Tippen erkannt');
 await p.keyboard.press('Enter');await p.waitForTimeout(150);
 ok(await wt()==='AW36','Enter: Bürotyp AW 33.5 (Backstein 17.5 + WD 16)');
 await p.click('#topt [data-bkf="tx"]');await p.keyboard.type('xy 12');await p.keyboard.press('Enter');await p.waitForTimeout(150);
 ok(/nicht erkannt|Kern fehlt/.test(await p.locator('#topt .bkmsg').innerText())&&await wt()==='AW36','Unsinn: Meldung, Typ bleibt');
 await p.fill('#topt [data-bkf="tx"]','GK 10 + INST');await p.press('#topt [data-bkf="tx"]','Enter');await p.waitForTimeout(150);
 ok(await p.evaluate(()=>/^IW 16 GK$/.test(CAD.WT[CAD.wtype].kurz)),'GK 10 + INST → IW 16 GK');

 // Befehlszeile: «wand BE 25 + WD 20»
 await p.fill('#cmd','wand BE 25 + WD 20');await p.press('#cmd','Enter');await p.waitForTimeout(300);
 if(await p.locator('#kiPrev').isVisible().catch(()=>false)){await p.locator('#kiPrev button',{hasText:'Ausführen'}).first().click();await p.waitForTimeout(300)}
 ok(await p.evaluate(()=>CAD.WT[CAD.wtype].kurz)==='AW 45 BE','Befehl «wand BE 25 + WD 20» → AW 45 BE ('+await p.evaluate(()=>CAD.WT[CAD.wtype].kurz)+')');
 if(await p.evaluate(()=>CAD.tool)!=='wall'){await p.click('[data-t="wall"]');await p.waitForTimeout(200)}
 // 3) Büroliste: Suche, Klick
 ok(!(await p.locator('#topt .bkli').isVisible()),'Büroliste zugeklappt (Panel bleibt kurz)');
 await p.locator('#topt [data-bkf="find"]').click();await p.waitForTimeout(100);
 ok(await p.locator('#topt .bkli').isVisible()&&await p.evaluate(()=>[...document.querySelectorAll('#topt .bkli button')].filter(b=>b.offsetParent).length)>10,'Klick ins Suchfeld klappt die Büroliste auf');
 await p.fill('#topt [data-bkf="find"]','GSW 24');await p.waitForTimeout(150);
 const vis=await p.evaluate(()=>[...document.querySelectorAll('#topt .bkli button')].filter(b=>b.style.display!=='none').map(b=>b.dataset.bkt));
 ok(vis.length===1&&vis[0]==='GS24','Suche findet GSW 24 ('+vis+')');
 await p.locator('#topt .bkli button[data-bkt="GS24"]').click();await p.waitForTimeout(150);
 ok(await wt()==='GS24'&&await rt()==='GS24','Büroliste: GSW 24 gewählt (Wand und Raum)');

 // 4) Raum: kein «Automatisch», letzter Typ vorausgewählt, Raum zeichnen
 await p.click('[data-t="room"]');await p.waitForTimeout(250);
 ok(await p.locator('#topt .bk').isVisible(),'Raum: derselbe Baukasten');
 ok(await p.evaluate(()=>!/Automatisch/.test(document.querySelector('#topt').textContent)&&!document.querySelector('[data-rt="auto"]')),'kein Eintrag «Automatisch»');
 ok(/GSW 24/.test(await p.locator('#topt .bkres').innerText()),'zuletzt gewählter Typ vorausgewählt');
 ok(await p.evaluate(()=>[...document.querySelectorAll('#topt .bkli button')].filter(b=>b.style.display!=='none').length)===1,'Suche bleibt beim Werkzeugwechsel');
 const n0=await p.evaluate(()=>CAD.M.walls.length);
 await p.mouse.click(...await S(14,4));await p.waitForTimeout(120);await p.mouse.click(...await S(17,6.5));await p.waitForTimeout(300);
 const nw=await p.evaluate(n0=>CAD.M.walls.slice(n0).map(w=>w.type),n0);
 ok(nw.length===4&&nw.every(t=>t==='GS24'),'Raum: vier Wände GSW 24 ('+nw+')');
 if(await p.evaluate(()=>CAD.tool)!=='room'){await p.click('[data-t="room"]');await p.waitForTimeout(200)}
 // Baukasten im Raum-Werkzeug
 await knopf('#topt [data-bkk]','Backstein');await knopf('#topt [data-bkd]','12.5');
 ok(await rt()==='IW15','Raum: Backstein 12.5 → IW 12.5 ('+await rt()+')');
 await p.screenshot({path:'/tmp/baukasten-ergebnis.png'});
 await p.waehlen().catch(()=>p.keyboard.press('v'));await p.waitForTimeout(150);

 // 5) Festverglasung: Rechtsklick › Öffnungsart › Fest → keine Teilung, kein Pfosten; Teilung 2 wählen → Pfosten
 // wie Christians Bild: Typ «FE 2tlg DrehKipp mit Stulp» 2000×1400, danach Öffnungsart Fest
 await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.id==='F2');CAD.ftypen.applyType(o,CAD.ftypen.typ('DKS'));CAD.commit()});
 await p.keyboard.press('Escape');await p.waitForTimeout(150);
 await view(8.4,0,110);
 const pfosten=()=>p.evaluate(()=>document.querySelectorAll('#svg [data-ft="pfosten"]').length);
 const q=await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.id==='F2'),w=CAD.M.walls.find(x=>x.id===o.wall);CAD.joints();const I=CAD.infC.get(w.id)||CAD.info(w);return CAD.pt(I,o.t+.4,0)});
 const sp=await S(q[0],q[1]);
 await p.mouse.click(...sp,{button:'right'});await p.waitForTimeout(200);
 await p.locator('#kxMenu .it',{hasText:'Öffnungsart'}).first().click();await p.waitForTimeout(150);
 await p.locator('#kxMenu .it',{hasText:/^Fest/}).first().click();await p.waitForTimeout(250);
 const f1=await p.evaluate(()=>{const o=CAD.M.open.find(x=>x.id==='F2');return{oa:o.oa,fl:o.fl,teil:o.teil,w:o.w,nf:CAD.fenstermenu.flOf(o)}});
 ok(f1.oa==='fest'&&f1.nf===1&&!f1.teil&&f1.w===2,'Fest: ohne Teilung ('+JSON.stringify(f1)+')');
 ok(await pfosten()===0,'Grundriss: kein Mittelpfosten');
 await p.screenshot({path:'/tmp/baukasten-fest.png'});
 await p.mouse.click(...sp,{button:'right'});await p.waitForTimeout(200);
 ok(/Teilung: keine/.test(await p.locator('#kxMenu').innerText()),'Rechtsklick zeigt «Teilung: keine»');
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 await p.mouse.dblclick(...sp);await p.waitForTimeout(250);
 ok(await p.locator('#fmQuick').count()===1,'Doppelklick: Schnellfeld');
 ok(/Teilung/.test(await p.locator('#fmQuick').innerText()),'Schnellfeld: «Teilung» statt «Flügel»');
 await p.locator('#fmQuick [data-g="fl"] button[data-v="2"]').click();await p.waitForTimeout(150);await p.locator('#fmQuick [data-ok]').click();await p.waitForTimeout(250);
 ok(await p.evaluate(()=>CAD.fenstermenu.flOf(CAD.M.open.find(x=>x.id==='F2')))===2&&await pfosten()===1,'Teilung 2 gewählt → Pfosten erscheint');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 ok(await pfosten()===0,'Ctrl+Z: wieder ohne Pfosten');
}catch(e){console.log('FEHLER',e.message);errs.push(e.message)}
console.log('errs',errs);await zu()})();
