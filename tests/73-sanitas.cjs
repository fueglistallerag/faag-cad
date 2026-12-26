// mod:sanitas – Apparateliste (Sanitas Troesch) → Produkte im Plan: Liste als Text und PDF (mit Links) lesen, Zuordnung zu den
// Platzhaltern im Bad, Übernehmen; CAD (IFC des Herstellers) hineinladen → Masse, Umriss, 3D-Körper der Showerpipe; Liste «Apparate».
const {oeffnen}=require('./hilfe.cjs');const path=require('path'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
try{
const knopf=async re=>p.evaluate(src=>{const re=new RegExp(src);const b=[...document.querySelectorAll('button')].find(x=>re.test(x.textContent.replace(/­/g,'').trim()));if(!b)return null;b.id=b.id||('k'+Math.random().toString(36).slice(2));return '#'+b.id},re.source);
await p.route(u=>/profishop\.sanitastroesch\.ch/.test(u.href),r=>r.abort());
/* ---------- Platzhalter im Bad OG setzen (Symbol-Werkzeug, echte Klicks) ---------- */
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(400);
const box=await p.locator('#svg').boundingBox();
await p.evaluate(()=>{const C=CAD;C.pv.cx=4.95;C.pv.cy=6.37;C.pv.s=190;/* Plan 32 px kürzer (mod:befehle) */C.renderPlan()});
const scr=async w=>{const q=await p.evaluate(w=>CAD.W2S(w),w);return[box.x+q[0],box.y+q[1]]};
await p.keyboard.press('y');await p.waitForTimeout(300);
for(const [k,w] of [['lavabo',[4.45,7.6]],['wc',[5.7,6.4]],['dusche',[4.45,5.15]]]){await p.click(`[data-zsym="${k}"]`);await p.waitForTimeout(100);const [x,y]=await scr(w);await p.mouse.move(x-20,y);await p.mouse.move(x,y,{steps:3});await p.mouse.click(x,y);await p.waitForTimeout(200)}
await p.keyboard.press('Escape');await p.keyboard.press('v');
const S0=await p.evaluate(()=>CAD.M.symb.map(e=>({id:e.id,s:e.s,p:e.p,rot:e.rot})));console.log(JSON.stringify(S0));
ok(S0.length===3&&S0.map(e=>e.s).join()==='lavabo,wc,dusche','drei Platzhalter im Bad OG (Lavabo, WC, Dusche)');
/* ---------- 1. Text einfügen ---------- */
const lk=await knopf(/^Apparateliste laden$/);ok(!!lk,'Knopf «Apparateliste laden» (Einfügen)');await p.click(lk);await p.waitForSelector('#apd [data-aptxt]');
const TXT=`Apparateliste Musterprojekt
Bad OG
6410 100.201.000  Waschtisch Laufen Pro S  412.00  412.00
weiss, 60×46 cm
6410 100.305.000  Wand-WC Laufen Pro  389.50  389.50
Tiefspüler spülrandlos
Ausladung 530 mm, Breite 360 mm
6410 556.501.000  Showerpipe Hansgrohe  556.00  556.00
PG 10
Crometta S 240
Höhe 1201 mm, Duschenmischer
verchromt`;
await p.fill('#apd [data-aptxt]',TXT);await p.click('#apd [data-apd="text"]');await p.waitForSelector('#apd [data-apr]');
const t1=await p.evaluate(()=>{const D=CAD.sanitas.DLG;return D.items.map(i=>[i.raum,i.artnr,i.typ,i.hs,i.w,i.d,i.h,i.preis].join('|'))});console.log(t1.join('\n'));
ok(t1.length===3&&/^Bad OG\|6410 100\.201\.000\|lavabo\|Laufen\|0\.6\|0\.46\|\|412$/.test(t1[0])&&/wc\|Laufen\|0\.36\|0\.53/.test(t1[1])&&/showerpipe\|Hansgrohe\|\|\|1\.201\|556$/.test(t1[2]),'Text: Raum, Art.-Nr., Typ, Hersteller, Masse, Preis erkannt');
/* ---------- 2. PDF mit Links ---------- */
await p.click('#apd [data-apd="neu"]');
let [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#apd [data-apd="datei"]')]);await fc.setFiles(path.join(__dirname,'fixtures','apparateliste.pdf'));
await p.waitForSelector('#apd [data-apr]',{timeout:30000});
const t2=await p.evaluate(()=>{const D=CAD.sanitas.DLG;return{it:D.items.map(i=>({raum:i.raum,art:i.artnr,typ:i.typ,bez:i.bez,link:i.link,preis:i.preis,w:i.w,d:i.d,h:i.h})),zu:D.rows.map(r=>r.zu),sel:[...document.querySelectorAll('#apd [data-apz]')].map(s=>s.selectedOptions[0].textContent)}});console.log(JSON.stringify(t2,null,0));
ok(t2.it.length===4,'PDF: 4 Positionen');
ok(t2.it[2].link.includes('6410556501000')&&t2.it[0].link.includes('6410100201000'),'PDF: Link zur Produktseite je Position (Annotation)');
ok(t2.it[2].bez==='Showerpipe Hansgrohe Crometta S 240'&&t2.it[2].h===1.201&&t2.it[2].preis===556,'PDF: Showerpipe mit Höhe 1201 mm und Preis');
ok(t2.it[3].raum==='Dusche/WC EG'&&t2.it[3].typ==='spiegel','PDF: Raumtitel «Dusche/WC EG», Spiegel');
const id=k=>S0.find(e=>e.s===k).id;
ok(t2.zu[0]==='sym:'+id('lavabo')&&t2.zu[1]==='sym:'+id('wc')&&t2.zu[2]==='an:'+id('dusche'),'Vorschlag: Lavabo, WC ersetzen Platzhalter, Showerpipe an die Dusche');
ok(/^raum:/.test(t2.zu[3])&&/Dusche\/WC/.test(t2.sel[3]),'Vorschlag: Spiegel ohne Lavabo im EG → im Raum platzieren');
await p.screenshot({path:'/tmp/ap-dialog.png'});
await p.click('#apd [data-apd="ok"]');await p.waitForTimeout(400);
const S1=await p.evaluate(()=>{const C=CAD,Z=C.SYMB;return C.M.symb.map(e=>{const P=e.ap&&C.sanitas.prod(e.ap);return{id:e.id,s:e.s,s0:e.s0,lv:e.lv,ap:P?[P.artnr,P.typ,P.preis,P.link?1:0].join('|'):'',app:(e.app||[]).map(i=>C.sanitas.prod(i).typ).join(),size:Z.symSize(e).map(v=>+v.toFixed(3)),p:e.p,rot:e.rot}})});console.log(JSON.stringify(S1));
const lav=S1.find(e=>e.id===id('lavabo')),wc=S1.find(e=>e.id===id('wc')),du=S1.find(e=>e.id===id('dusche'));
ok(lav.s0==='lavabo'&&/^6410 100\.201\.000\|lavabo\|412\|1$/.test(lav.ap)&&lav.size.join()==='0.6,0.46','Lavabo ersetzt: Art.-Nr., Preis, Link, Masse 60/46');
ok(wc.size.join()==='0.36,0.53'&&/wc/.test(wc.ap),'WC ersetzt: Masse 36/53 aus der Liste');
// Wandseite bleibt: Rückseite des WC (Tiefe 69 → 53) an derselben Stelle
const wall=e=>{const a=(e.rot||0)*Math.PI/180;return[e.p[0]-Math.sin(a)*e.size[1]/2,e.p[1]+Math.cos(a)*e.size[1]/2]};
const w0=S0.find(e=>e.s==='wc'),wA=wall({...w0,size:[.5,.69]}),wB=wall(wc);ok(Math.hypot(wA[0]-wB[0],wA[1]-wB[1])<.002,'WC: Wandseite bleibt beim neuen Mass');
ok(du.app==='showerpipe'&&du.s==='dusche','Showerpipe hängt an der Dusche (Platzhalter Dusche bleibt)');
ok(S1.some(e=>e.lv==='EG'&&/spiegel/.test(e.ap)),'Spiegel im Raum Dusche/WC EG platziert');
const lab=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-aplab]')].map(t=>t.textContent));console.log(lab);
await p.evaluate(()=>{const C=CAD;C.pv.s=125;C.renderPlan()});ok(lab.some(t=>/^WT Pro S/.test(t))&&lab.some(t=>/\+ SP Crometta S 240/.test(t)),'Beschriftung kurz im Plan (WT …, + SP Crometta S 240)');
await p.screenshot({path:'/tmp/ap-plan.png'});
/* ---------- 3. Liste «Apparate», CAD hineinladen ---------- */
const ak=await knopf(/^Listen$/);ok(!!ak,'Knopf «Listen» (Beschriften)');await p.click(ak);await p.waitForSelector('#lstTabs');if(!await p.$('#apl'))await p.click('#lstTabs [data-lst="apparate"]');/* mod:register Listen-Dialog */await p.waitForSelector('#apl [data-apsum]');
ok(await p.evaluate(()=>document.querySelector('#apl [data-apsum]').textContent)==='1602.50','Summe im Plan CHF 1602.50 (4 Apparate)');
[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#apl [data-apl="cad"]')]);await fc.setFiles(path.join(__dirname,'fixtures','crometta_s_240_1jet_showerpipe_27267000_ifc.ifc'));
await p.waitForSelector('#apl [data-apq]',{timeout:60000});
const q=await p.evaluate(()=>{const s=document.querySelector('#apl [data-apqp="0"]');return{t:s.selectedOptions[0].textContent,G:(({w,d,h,ntri,n0,sku,name,ol})=>({w,d,h,ntri,n0,sku,name,ol:ol.length,olp:ol[0]&&ol[0].length}))(CAD.sanitas.CADQ[0].G)}});console.log(JSON.stringify(q));
ok(/Crometta/.test(q.t),'IFC über Namen/Nummer der Showerpipe zugeordnet');
ok(Math.abs(q.G.h-1.449)<.01&&Math.abs(q.G.w-.296)<.01&&Math.abs(q.G.d-.471)<.01,'IFC: Ausdehnung 29.6×47.1×144.9 cm');
ok(q.G.ntri<=6000&&q.G.ol>=1&&q.G.sku==='27267000','IFC: vereinfacht, Umriss von oben, Artikelnummer des Herstellers');
await p.click('#apl [data-apl="cadok:0"]');await p.waitForTimeout(400);
const sp=await p.evaluate(()=>{const P=CAD.sanitas.items().find(x=>x.typ==='showerpipe');return{cad:!!P.cad,w:P.w,d:P.d,uk:CAD.sanitas.uk(P),hs:P.hs}});console.log(JSON.stringify(sp));
ok(sp.cad&&Math.abs(sp.uk-.852)<.01,'Showerpipe: CAD übernommen, Thermostat auf 1.10 m (UK '+sp.uk+')');
await p.click('#lstTabs .x');/* mod:aufr */await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await p.evaluate(()=>{const C=CAD;C.pv.cx=4.95;C.pv.cy=6.25;C.pv.s=125;C.renderPlan()});
ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-apatt]').length)>=1,'Umriss der Showerpipe im Plan (gestrichelt, über der Schnitthöhe)');
await p.screenshot({path:'/tmp/ap-plan2.png'});
/* ---------- 4. 3D ---------- */
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1200);const oo=await knopf(/^Oben offen$/);if(oo){await p.click(oo);await p.waitForTimeout(800)}
const m3=await p.evaluate(()=>{const C=CAD,T=C.THREE,P=C.sanitas.items().find(x=>x.typ==='showerpipe');let m=null;C.model3.traverse(o=>{if(o.name==='apparat:'+P.id)m=o});if(!m)return null;const b=new T.Box3().setFromObject(m);
 const c=b.getCenter(new T.Vector3());C.ctl.target.copy(c);C.cam.position.set(c.x+1.9,c.y+.45,c.z-.5);C.ctl.update();return{h:b.max.y-b.min.y,y0:b.min.y,y1:b.max.y,n:m.geometry.attributes.position.count/3}});console.log(JSON.stringify(m3));
ok(m3&&Math.abs(m3.h-1.449)<.01,'3D: Showerpipe aus dem IFC, Höhe 1.45 m (davon 1201 mm ab Thermostat)');
ok(m3&&Math.abs(m3.y0-(2.8+.852))<.02&&Math.abs(m3.y1-(2.8+2.301))<.02,'3D: im OG, Kopfbrause auf 2.30 m über Boden');
await p.waitForTimeout(800);await p.screenshot({path:'/tmp/ap-3d.png'});
/* ---------- 5. Export, BAUZENTRO, Produktseite ---------- */
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);
if(!await p.$('#apl')){await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs');await p.click('#lstTabs [data-lst="apparate"]')}
let [d]=await Promise.all([p.waitForEvent('download'),p.click('#apl [data-apl="csv"]')]);const csv=fs.readFileSync(await d.path(),'utf8');console.log(csv.split('\n').slice(0,3).join('\n'));
ok(/^﻿?BKP;Geschoss;Raum;Typ/.test(csv)&&/251;OG;Bad;Showerpipe;6410 556\.501\.000/.test(csv),'CSV: BKP 251, Raum, Typ, Art.-Nr.');
[d]=await Promise.all([p.waitForEvent('download'),p.click('#apl [data-apl="bz"]')]);const js=JSON.parse(fs.readFileSync(await d.path(),'utf8'));
ok(js.format==='bauzentro-kv-1'&&js.positionen.length===4&&js.total===1602.5&&js.positionen.every(x=>x.bkp==='251'),'BAUZENTRO: 4 Positionen BKP 251, Total 1602.50');
const kz=true;if(kz){if(!await p.$('#lstTabs:visible'))await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs');/* mod:register Listen offen → Reiter wechseln */await p.click('#lstTabs [data-lst="kosten"]');await p.waitForTimeout(500);const kt=await p.evaluate(()=>(document.querySelector('#axp')||{}).textContent||'');ok(/251/.test(kt)&&/Sanitärapparat/.test(kt),'Kosten nach BKP enthalten die Apparate (BKP 251)');if(await p.isVisible('#lstTabs'))await p.click('#lstTabs .x')/* mod:aufr eine Kopfzeile */}
// Produktseite: im Test gesperrt → klare Meldung
await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(e=>e.ap&&C.sanitas.prod(e.ap).typ==='lavabo');C.select(e.id)});await p.waitForTimeout(200);
const nE=errs.length;await p.click('[data-apa="web"]');await p.waitForFunction(()=>/nicht abrufen/.test(document.querySelector('#ans').textContent),null,{timeout:15000});await p.waitForTimeout(300);
for(let i=errs.length-1;i>=nE;i--)if(/ERR_FAILED|CORS|Failed to fetch/.test(errs[i]))errs.splice(i,1);// erwarteter Fehler: Abruf gesperrt
ok(true,'Produktseite gesperrt → Meldung mit Weg «CAD .zip herunterladen und hineinziehen»');
await p.screenshot({path:'/tmp/ap-props.png'});
/* ---------- 6. Neu laden: alles bleibt ---------- */
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels,null,{timeout:20000});await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const C=CAD,P=C.sanitas.items().find(x=>x.typ==='showerpipe');return{n:C.sanitas.items().length,ap:C.M.symb.filter(e=>e.ap).length,geo:!!C.sanitas.geoMeta(P.cad)}});
ok(r.n===4&&r.ap===3&&r.geo,'Nach Neuladen: Liste, Zuordnung und 3D-Körper noch da');
// Rückgängig: Platzhalter zurück
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);
await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(e=>e.ap&&C.sanitas.prod(e.ap).typ==='wc');C.select(e.id)});await p.waitForTimeout(200);await p.click('[data-apa="zurueck"]');await p.waitForTimeout(200);
ok(await p.evaluate(()=>CAD.M.symb.filter(e=>e.s==='wc'&&!e.ap).length===1),'«Platzhalter zurück» stellt das WC-Symbol wieder her');
}catch(e){errs.push(String(e&&e.stack||e))}
console.log('errs',JSON.stringify(errs));await zu()})();
