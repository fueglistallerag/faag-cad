// mod:sennhof – Offerte/Apparateliste im Format Sanitas Troesch (anonymisiert, tests/fixtures/sennhof-*.pdf) mit Masszeichnungen:
// Positionen, Raum/Geschoss, Sets, Zubehör am Hauptapparat, Profishop-Link ohne utm; Zuordnung zu Platzhaltern nach Raum und Typ,
// Waschtrog per Klick setzen, Masszeichnung im Plan (Rechtsklick), moderne parametrische Symbole mit echten Massen.
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
try{
await p.route(u=>/profishop\.sanitastroesch\.ch/.test(u.href),r=>r.abort());
const knopf=async re=>p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('button')].find(x=>re.test(x.textContent.replace(/­/g,'').trim()));if(!b)return null;b.id=b.id||('k'+Math.random().toString(36).slice(2));return '#'+b.id},re.source);
const S=async q=>p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const klick=async(q,o)=>{const [x,y]=await S(q);await p.mouse.move(x-4,y-3);await p.mouse.move(x,y,{steps:2});await p.mouse.click(x,y,o);await p.waitForTimeout(120)};
const zoom=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
const near=(a,b,t=.005)=>Math.abs(a-b)<t;
/* ---------- Platzhalter: EG Dusche/WC (Dusche, Waschtisch, WC), OG Bad (Badewanne) ---------- */
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await zoom(4.95,6.25,140);
await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(200);
ok(await p.locator('#topt [data-zsym="lavabom"]').count()===1&&await p.locator('#topt [data-zsym="trog"]').count()===1,'Palette: neu Waschtisch mit Möbel und Waschtrog');
for(const [k,w] of [['dusche',[4.2,5.1]],['lavabo',[4.6,7.6]],['wc',[5.7,6.1]]]){await p.click(`#topt [data-zsym="${k}"]`);await klick(w)}
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await zoom(4.95,6.25,140);await p.keyboard.press('y');await p.waitForTimeout(150);
await p.click('#topt [data-zsym="wanne"]');await klick([4.95,7.55]);
await p.keyboard.press('Escape');await p.keyboard.press('v');
const S0=await p.evaluate(()=>CAD.M.symb.map(e=>({id:e.id,s:e.s,lv:e.lv,rot:e.rot,p:e.p})));console.log(JSON.stringify(S0));
ok(S0.map(e=>e.s+'@'+e.lv).join()==='dusche@EG,lavabo@EG,wc@EG,wanne@OG','vier Platzhalter gesetzt');
const id=k=>S0.find(e=>e.s===k).id;
/* ---------- Offerte und Masszeichnungen zusammen laden ---------- */
const lk=await knopf(/^Apparateliste laden$/);await p.click(lk);await p.waitForSelector('#apd [data-apd="datei"]');
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#apd [data-apd="datei"]')]);
await fc.setFiles([path.join(__dirname,'fixtures','sennhof-offerte.pdf'),path.join(__dirname,'fixtures','sennhof-masszeichnungen.pdf')]);
await p.waitForSelector('#apd [data-apr]',{timeout:30000});
const D=await p.evaluate(()=>{const D=CAD.sanitas.DLG;return{fmt:D.fmt,summe:D.summe,it:D.items.map(P=>({pos:P.pos,gs:P.gs,raum:P.raum,art:P.artnr,typ:P.typ,bez:P.bez,link:P.link,w:P.w,d:P.d,preis:P.preis,total:P.total,menge:P.menge,set:P.set,kopf:!!P.setKopf,zu:P.zuI!=null?D.items[P.zuI].pos:null})),
 rows:D.rows.map(r=>({pos:D.items[r.i].pos,zu:r.zu,on:r.on})),msz:CAD.M.apparate&&CAD.M.apparate.msz&&CAD.M.apparate.msz.list.length,txt:document.querySelector('#apd').innerText}});
const it=n=>D.it.find(x=>x.pos===n),row=n=>D.rows.find(x=>x.pos===n);
console.log(D.it.map(x=>[x.pos,x.gs,x.raum,x.typ,x.bez,x.w,x.d,x.zu].join('|')).join('\n'));
ok(D.fmt==='Offerte Sanitas Troesch'&&D.it.length===16&&D.summe===3642,'Offerte erkannt: 16 Positionen, Total CHF 3642.00');
ok(D.it.filter(x=>x.link).length===15&&D.it.every(x=>!/utm_/.test(x.link))&&it(131).link==='https://profishop.sanitastroesch.ch/business/search?q=2233112105000','Profishop-Link je Artikel aus der Annotation, ohne utm');
ok(it(100).gs==='EG'&&it(100).raum==='Dusche - WC'&&it(200).gs==='OG'&&it(200).raum==='Bad - WC'&&it(300).gs==='UG'&&it(300).raum==='Keller / Waschen','Raum- und Geschoss-Überschriften');
ok(it(130).kopf&&it(130).typ==='set'&&it(131).set===130&&it(133).set===130&&it(230).menge===2&&it(230).total===52,'Set (zugehörige Pos.Nr 131 bis 133), Menge 2');
ok(it(100).typ==='dusche'&&it(131).typ==='lavabo'&&it(150).typ==='wc'&&it(200).typ==='wanne'&&it(300).typ==='trog'&&it(120).typ==='showerpipe'&&it(133).typ==='armatur'&&it(160).typ==='wczub'&&it(170).typ==='accessoire','Typen: Duschrinne, Waschtisch, WC, Wanne, Waschtrog, Showerpipe, Armatur, WC-Element, Accessoire');
ok(['110','132','140','210','230','310'].every(n=>it(+n).typ==='zubehoer')&&it(110).zu===100&&it(132).zu===131&&it(140).zu===131&&it(210).zu===200&&it(310).zu===300,'Zubehör (Ablaufgehäuse, Ventile, Sifon) am Hauptapparat');
ok(near(it(131).w,.6)&&near(it(131).d,.47)&&near(it(200).w,1.8)&&near(it(200).d,.8)&&near(it(300).w,.55)&&near(it(300).d,.455)&&!it(310).w,'Masse aus der Beschreibung (Wanne 180×80 trotz «Tiefe 41 cm», Sifon Ø ohne Grundmass)');
ok(row(100).zu==='sym:'+id('dusche')&&row(131).zu==='sym:'+id('lavabo')&&row(150).zu==='sym:'+id('wc')&&row(200).zu==='sym:'+id('wanne'),'Vorschlag nach Raum und Geschoss: Duschrinne, Waschtisch, WC (EG), Wanne (OG)');
ok(row(120).zu==='an:'+id('dusche')&&row(133).zu==='an:'+id('lavabo')&&row(160).zu==='an:'+id('wc')&&row(300).zu===''&&row(110).zu===''&&row(170).zu==='','Showerpipe an Dusche, Mischer am Waschtisch, Waschtrog ohne Raum, Zubehör nur Liste');
ok(D.msz===2&&/Masszeichnungen: 2 Artikel/.test(D.txt)&&/\+ Zubehör/.test(D.txt)&&/bauseits: Duschbereich gefliest/.test(D.txt),'Dialog: Masszeichnungen zugeordnet, Zubehör unter dem Apparat, Bauseits-Hinweis');
await p.screenshot({path:'/tmp/sennhof-dialog.png'});
// Waschtrog: per Klick setzen
const jT=await p.evaluate(()=>{const D=CAD.sanitas.DLG;return D.rows.findIndex(r=>D.items[r.i].pos===300)});
await p.selectOption(`#apd [data-apz="${jT}"]`,'klick:');await p.waitForTimeout(150);
await p.click('#apd [data-apd="ok"]');await p.waitForTimeout(400);
ok(/In den Plan klicken/.test(await p.evaluate(()=>document.querySelector('#ans').textContent)),'nach Übernehmen: Meldung «In den Plan klicken»');
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await zoom(2.2,6.4,120);
{const [x,y]=await S([2.0,7.6]);await p.mouse.move(x-20,y);await p.mouse.move(x,y,{steps:4});await p.waitForTimeout(150)}
ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-apsetz] path').length)>0,'Vorschau beim Setzen');
await klick([2.0,7.6]);
const tr=await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(e=>e.ap&&C.sanitas.prod(e.ap).typ==='trog');return e&&{lv:e.lv,p:e.p,rot:e.rot,size:C.SYMB.symSize(e)}});console.log(JSON.stringify(tr));
ok(tr&&tr.lv==='EG'&&tr.rot===0&&near(tr.size[0],.55)&&near(tr.size[1],.455)&&near(tr.p[1],7.8325-.2275,.003),'Waschtrog per Klick an der Nordwand von Zimmer 1, 55×45.5');
/* ---------- Ersetzte Platzhalter: echte Masse, Wandseite bleibt ---------- */
const S1=await p.evaluate(()=>{const C=CAD;return C.M.symb.map(e=>{const P=e.ap&&C.sanitas.prod(e.ap);return{id:e.id,s:e.s,s0:e.s0,typ:P&&P.typ,pos:P&&P.pos,size:C.SYMB.symSize(e).map(v=>+v.toFixed(3)),app:(e.app||[]).map(i=>C.sanitas.prod(i).pos),p:e.p,rot:e.rot}})});console.log(JSON.stringify(S1));
const s1=k=>S1.find(e=>e.id===id(k));
ok(s1('dusche').pos===100&&s1('dusche').size.join()==='0.9,0.9'&&s1('dusche').app.join()==='120','Duschrinne ersetzt Dusche (Mass des Platzhalters), Showerpipe daran');
ok(s1('lavabo').pos===131&&s1('lavabo').size.join()==='0.6,0.47'&&s1('lavabo').app.join()==='133','Waschtisch 60×47 ersetzt Platzhalter, Einlochmischer daran');
ok(s1('wanne').pos===200&&s1('wanne').size.join()==='1.8,0.8','Badewanne 180×80 im OG');
{const a=S0.find(e=>e.s==='lavabo'),b=s1('lavabo');ok(near(a.p[1]+.23,b.p[1]+.235,.002),'Waschtisch: Wandseite bleibt')}
await p.keyboard.press('Escape');await p.evaluate(()=>{CAD.select(null);CAD.renderPlan()});await p.waitForTimeout(150);
ok(await p.evaluate(id=>{const g=[...document.querySelectorAll('#svg g[data-sym^="ap_"]')];return g.length>=3&&g.every(x=>[...x.querySelectorAll('path')].some(q=>q.getAttribute('stroke')==='#e10600'))},id('lavabo')),'Apparate rot (Neu) im Plan');
await zoom(4.95,6.25,150);await p.waitForTimeout(200);await p.screenshot({path:'/tmp/sennhof-plan-eg.png'});
/* ---------- Rechtsklick: Masszeichnung, Profishop ---------- */
await klick([4.6,7.65],{button:'right'});await p.waitForTimeout(250);
const ctx=await p.evaluate(()=>[...document.querySelectorAll('[data-kx]')].map(x=>x.textContent));console.log(ctx.join(' | '));
ok(ctx.some(t=>/Masszeichnung ansehen/.test(t))&&ctx.some(t=>/Im Profishop öffnen/.test(t)),'Rechtsklick: «Masszeichnung ansehen» und «Im Profishop öffnen»');
await p.locator('[data-kx]',{hasText:'Masszeichnung ansehen'}).click();
await p.waitForSelector('#apmz img[data-mzok]',{timeout:20000});
const mz=await p.evaluate(()=>{const i=document.querySelector('#apmz img');return{w:i.naturalWidth,h:i.naturalHeight,t:document.querySelector('#apmz h3').textContent,a:(document.querySelector('#apmz a[data-approfi]')||{}).target}});console.log(JSON.stringify(mz));
ok(mz.w>600&&mz.h>300&&/2233 112\.105\.000/.test(mz.t)&&mz.a==='_blank','Masszeichnung (Ausschnitt der PDF-Seite) mit Link zum Profishop');
await p.screenshot({path:'/tmp/sennhof-masszeichnung.png'});
await p.click('#apmz [data-mzx]');
// Eigenschaften: Profishop-Link (neues Fenster), Zubehör, Masszeichnung
await klick([4.6,7.65]);await p.waitForTimeout(200);
ok(await p.evaluate(()=>CAD.sel)==='ZS2'||await p.evaluate(()=>/^ZS/.test(CAD.sel)),'Linksklick nach Rechtsklick wählt weiter den Waschtisch, nicht den Raum darunter');await p.waitForFunction(()=>document.querySelector('#props [data-approps]'),null,{timeout:5000}).catch(()=>{});
const pr=await p.evaluate(()=>{const a=document.querySelector('#props a[data-approfi]');return{href:a&&a.href,t:a&&a.target,txt:(document.querySelector('[data-approps]')||{}).textContent||'',mz:!!document.querySelector('#props [data-apa="msz"]')}});console.log(JSON.stringify(pr));
ok(pr.href==='https://profishop.sanitastroesch.ch/business/search?q=2233112105000'&&pr.t==='_blank'&&pr.mz,'Eigenschaften: «Im Profishop öffnen» (neues Fenster) und «Masszeichnung ansehen»');
ok(/Zubehör/.test(pr.txt)&&/Ablaufventil ClickClack/.test(pr.txt)&&/Möbelsifon/.test(pr.txt),'Eigenschaften: Zubehör des Waschtischs');
// Drehen/Spiegeln gehen weiter (Dusche asymmetrisch)
await p.keyboard.press('Escape');await klick([4.3,5.0]);await p.waitForTimeout(150);
ok(await p.evaluate(id=>CAD.sel===id,id('dusche')),'Dusche (Produkt) wählen');
await p.click('#fxbar [data-fx="spiegeln"]');await p.waitForTimeout(150);
ok(await p.evaluate(id=>CAD.findAny(id).mir===true,id('dusche')),'Spiegeln am Produkt');
await p.keyboard.press('Control+z');await p.waitForTimeout(150);
/* ---------- Liste «Apparate»: Zubehör in der Summe, Accessoire setzen ---------- */
await p.keyboard.press('Escape');
await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs');await p.click('#lstTabs [data-lst="apparate"]');/* mod:register Listen-Dialog */await p.waitForSelector('#apl [data-apsum]');
const sum=await p.evaluate(()=>document.querySelector('#apl [data-apsum]').textContent);console.log('Summe',sum);
ok(sum==='3602.00','Summe im Plan mit Zubehör CHF 3602.00 (Papierhalter noch nicht im Plan)');
const pid=await p.evaluate(()=>CAD.sanitas.items().find(P=>P.pos===170).id);
ok(await p.locator(`#apl [data-apl="setz:${pid}"]`).count()===1,'Papierhalter: Knopf «Setzen» unter «Noch nicht im Plan»');
await p.click(`#apl [data-apl="setz:${pid}"]`);await p.click('#lstTabs .x');/* mod:aufr */await zoom(4.95,6.25,150);await klick([5.85,7.3]);
ok(await p.evaluate(pid=>CAD.M.symb.some(e=>e.ap===pid),pid),'Papierhalter per Klick gesetzt');
await p.evaluate(()=>CAD.select(null));await p.waitForTimeout(150);await p.screenshot({path:'/tmp/sennhof-plan-eg2.png'});
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await zoom(4.95,6.25,150);await p.screenshot({path:'/tmp/sennhof-plan-og.png'});
/* ---------- Neu laden: Zuordnung und Masszeichnung bleiben ---------- */
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
const r=await p.evaluate(()=>({n:CAD.sanitas.items().length,ap:CAD.M.symb.filter(e=>e.ap).length,mz:CAD.M.apparate.msz.list.length}));console.log(JSON.stringify(r));
ok(r.n===16&&r.ap===6&&r.mz===2,'nach Neuladen: 16 Positionen, 6 Apparate im Plan, Masszeichnungen zugeordnet');
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await zoom(4.95,6.25,140);
await klick([4.6,7.65]);await p.waitForTimeout(200);await p.click('#props [data-apa="msz"]');
await p.waitForSelector('#apmz img[data-mzok]',{timeout:20000});ok(true,'Masszeichnung nach Neuladen (PDF im Browser gespeichert)');
}catch(e){errs.push(String(e&&e.stack||e))}
console.log('errs',JSON.stringify(errs));await zu()})();
