// Test 125 (mod:bzserver): das CAD im BAUZENTRO unter /cad – mit einer Attrappe von BZ_SERVER und CAD.bauzentro
// (page.addInitScript, wie die Brücke von BAUZENTRO: hängt sich an, sobald das CAD window.CAD setzt).
// 1) Projektdaten und Benutzer aus BAUZENTRO (Plankopf, Adresse → geo.admin-Suche startet von selbst, Kürzel)
// 2) KI-Bild: Visualisierung › «Stimmungsbild (KI)» › «Stimmungsbild erstellen», Fenster mit Vorher/Nachher-Schieber, «Nochmals» mit neuem Satz, Speichern
// 3) Plan-Erkennung: Bild laden, «Wände erkennen» → CAD.bauzentro.erkennen, Ergebnis als Vorschau, «Übernehmen» = Bestand
// 4) ohne BAUZENTRO: Hinweis statt Knopf. Alles erfunden (Musterhaus, Musterstrasse 5, 1234 Musterhausen).
const {oeffnen}=require('./hilfe.cjs');
const ATTRAPPE=()=>{
 window.BZ_SERVER={projekt:{id:new URLSearchParams(location.search).get('projekt')||'00000000-0000-4000-8000-000000000125',nummer:'901',name:'Musterhaus'},projekte:[{id:'00000000-0000-4000-8000-000000000125',nummer:'901',name:'Musterhaus',ort:'Musterhausen'},{id:'00000000-0000-4000-8000-000000000126',nummer:'902',name:'Musterscheune',ort:null}],benutzer:{kuerzel:'EM',name:'Erika Muster'},bueroName:'Musterbüro AG',ki:true};
 const log=window.__bz={bild:[],erk:[],projekt:0,fort:[]};
 const png=async(farbe,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=farbe;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w*.3,h*.3,w*.4,h*.4);return new Promise(q=>c.toBlob(q,'image/png'))};
 const api={version:1,server:window.BZ_SERVER,
  async projekt(){log.projekt++;return{id:window.BZ_SERVER.projekt.id,nummer:'901',name:'Musterhaus',adresse:'Musterstrasse 5',plz:'1234',ort:'Musterhausen',bauherr:'Erika Muster',parzelle:'1234',egrid:'CH000000000125'}},
  async bild(b,o){log.bild.push({size:b.size,type:b.type,prompt:o.prompt,art:o.art});await new Promise(r=>setTimeout(r,300));const blob=await png('#b5651d',640,400);
   const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});return{bild:url,blob,kosten:0.2,anbieter:'OPENAI',modell:'attrappe'}},
  async erkennen(b,o){const bm=await createImageBitmap(b);log.erk.push({w:bm.width,h:bm.height,mpp:o.mpp,dpi:o.dpi,name:o.name,vw:(o.vorschlag&&o.vorschlag.walls||[]).length});
   for(const s of ['WARTET','LAEUFT','FERTIG']){if(o.fortschritt)o.fortschritt({status:s,schritt:s==='LAEUFT'?'Kachel 1 von 1':null});await new Promise(r=>setTimeout(r,80))}
   // Rechteck 8 × 6 m in der Bildmitte (Meter, Ursprung unten links, y oben), Innenwand, Tür, Fenster, zwei Räume
   const m=o.mpp,W=bm.width*m,H=bm.height*m,x0=W/2-4,y0=H/2-3,x1=x0+8,y1=y0+6,xm=x0+4.5;
   return{version:1,koordinaten:{einheit:'m',ursprung:'unten-links',mpp:m,bildBreite:bm.width,bildHoehe:bm.height},massstab:{wert:100,quelle:'eingabe',sicherheit:.9},geschoss:'Erdgeschoss',
    waende:[{id:'w1',a:[x0,y0],b:[x1,y0],staerke:.36,art:'aussen',quelle:'beide',sicherheit:.95},{id:'w2',a:[x1,y0],b:[x1,y1],staerke:.36,art:'aussen',quelle:'beide',sicherheit:.95},
     {id:'w3',a:[x1,y1],b:[x0,y1],staerke:.36,art:'aussen',quelle:'beide',sicherheit:.95},{id:'w4',a:[x0,y1],b:[x0,y0],staerke:.36,art:'aussen',quelle:'beide',sicherheit:.95},
     {id:'w5',a:[xm,y0],b:[xm,y1],staerke:.12,art:'innen',quelle:'ki',sicherheit:.5}],
    oeffnungen:[{id:'o1',wand:4,lage:3,breite:.9,art:'tuer',drehpunkt:'a',aufschlag:'links',anschlag:'rechts',quelle:'beide',sicherheit:.9},{id:'o2',wand:0,lage:2,breite:1.6,art:'fenster',drehpunkt:null,aufschlag:null,anschlag:null,quelle:'beide',sicherheit:.9}],
    raeume:[{id:'r1',name:'Wohnen',punkt:[x0+2,y0+3],flaeche:24,nutzung:'HNF',sicherheit:.9},{id:'r2',name:'Zimmer',punkt:[x0+6.2,y0+3],flaeche:18,nutzung:'HNF',sicherheit:.9}],
    treppen:[],verworfen:[{art:'wand',vorschlag:'w9',grund:'Laut KI keine Wand'}],unsicherheiten:[{art:'wand',text:'Innenwand nur von der KI gesehen',punkt:[xm,y0+3]}],statistik:{kiAufrufe:1,kacheln:0,kosten:.05,dauerMs:300}}}};
 window.BZ_BRUECKE=api;let wert;
 Object.defineProperty(window,'CAD',{configurable:true,get(){return wert},set(c){if(c)c.bauzentro=api;Object.defineProperty(window,'CAD',{value:c,writable:true,configurable:true})}});
};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
let fehler=0;const F=m=>{fehler++;console.log('FEHLER',m)};const W=t=>p.waitForTimeout(t);const ev=(f,a)=>p.evaluate(f,a);
const vizAn=async()=>{if(!await ev(()=>CAD.viewMode==='d3'&&!!CAD.viz)){await p.click('#stbar [data-st="viz"]');await W(900)}
 if(!await ev(()=>CAD.render&&CAD.render.pnl==='viz')){await p.click('#viz');await W(400);if(!await ev(()=>!!CAD.viz)){await p.click('#viz');await W(900)}}};
const vizAus=async()=>{if(await ev(()=>!!CAD.viz)){await p.click('#viz');await W(300)}if(await ev(()=>CAD.viewMode!=='plan')){await p.click('#vcmode [data-m="plan"]');await W(400)}};
try{
// ---- 4) ohne BAUZENTRO: Hinweis statt Knopf
await vizAn();await p.click('#rdp [data-rd="art:ki"]');await W(200);
const ohne=await ev(()=>({hinweis:(document.querySelector('#rdp [data-bzki="aus"]')||{}).textContent||'',knopf:!!document.querySelector('#rdp [data-bzki="go"]'),alt:/kommt mit dem BAUZENTRO-Server/.test(document.querySelector('#rdp').textContent)}));
console.log('ohne BAUZENTRO',JSON.stringify(ohne));
if(!/Stimmungsbilder gibt es im BAUZENTRO unter CAD/.test(ohne.hinweis)||ohne.knopf)F('ohne BAUZENTRO: Hinweis fehlt oder Knopf da');if(ohne.alt)F('alter Satz «kommt mit dem BAUZENTRO-Server» steht noch');
await vizAus();
// ---- mit BAUZENTRO-Attrappe neu laden
const geo=[];p.on('request',r=>{const u=r.url();if(/api3\.geo\.admin\.ch\/rest\/services\/api\/SearchServer/.test(u))geo.push(decodeURIComponent(u))});
// Im BAUZENTRO kommen die Erweiterungen über den Server und brauchen beim ersten Mal länger als das Sicherheitsnetz (1.5 s):
// mod/index.js hier 2.5 s verzögert – das CAD darf trotzdem erst mit allen Erweiterungen starten (sonst fehlen ihre Bauteilarten)
const langsam=u=>u.pathname.endsWith('/mod/index.js');await p.route(langsam,async r=>{await new Promise(t=>setTimeout(t,2500));r.continue()});
await p.addInitScript(ATTRAPPE);await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await W(1500);
await p.unroute(langsam);
const arten=await ev(()=>CAD.KINDS.filter(k=>!Array.isArray(CAD.M[k])||!(CAD.M.store&&Array.isArray(CAD.M.store[k]))));
console.log('Start mit langsamem Server, fehlende Bauteilarten',JSON.stringify(arten));if(arten.length)F('CAD startete vor den Erweiterungen: '+arten.join(', '));
// ---- 1) Projektdaten und Benutzer
await p.waitForFunction(()=>window.CAD.pkGet().projekt==='Musterhaus',null,{timeout:8000}).catch(()=>F('Projektname nicht aus BAUZENTRO'));
const pk=await ev(()=>{const P=CAD.pkGet();return{projekt:P.projekt,projnr:P.projnr,bauherr:P.bauherr,adresse:P.adresse,gemeinde:P.gemeinde,parzelle:P.parzelle,quelle:P.quelle,b:CAD.benutzer,brucke:!!CAD.bauzentro,bz:CAD.bzserver.aktiv()}});
console.log('Projektdaten',JSON.stringify(pk));
if(pk.projnr!=='901'||pk.bauherr!=='Erika Muster'||pk.adresse!=='Musterstrasse 5'||pk.gemeinde!=='1234 Musterhausen'||pk.parzelle!=='1234')F('Projektdaten unvollständig');
if(!pk.brucke||!pk.bz)F('Brücke nicht erkannt');if(!pk.b||pk.b.kuerzel!=='EM'||pk.b.name!=='Erika Muster')F('Benutzer nicht aus BAUZENTRO: '+JSON.stringify(pk.b));
await W(1500);console.log('geo.admin-Suche',JSON.stringify(geo.slice(0,1)));
if(!geo.some(u=>/Musterstrasse 5 1234 Musterhausen/.test(u)))F('Georeferenz hat die Adresse nicht von selbst gesucht');
// ---- 1b) ein Stand je Projekt, Projektliste oben (Christian 22.12.2026)
{const r=await ev(()=>({w:CAD.M.walls.length,bz:CAD.M.bzId,view:CAD.viewMode,opt:[...document.querySelectorAll('#bzProj option')].map(o=>o.textContent),sel:document.querySelector('#bzProj')&&document.querySelector('#bzProj').value,proj:getComputedStyle(document.querySelector('#proj')).display,ls:!!localStorage.getItem('bzcad-bz-00000000-0000-4000-8000-000000000125')}));
 console.log('Projekt aus BAUZENTRO',JSON.stringify(r));
 if(r.w!==0)F('Projekt aus BAUZENTRO startet mit dem Beispielhaus statt leer');if(r.view!=='sit')F('leeres Projekt nicht in der Situation');
 if(r.opt.length!==2||!/901 Musterhaus · Musterhausen/.test(r.opt[0])||!/902 Musterscheune$/.test(r.opt[1]))F('Projektliste oben fehlt oder falsch');
 if(!r.ls)F('Stand des Projekts nicht im Browser gesichert');if(r.proj!=='none')F('Beispielhaus/Leeres Blatt steht noch neben der Projektliste');
 await ev(()=>{CAD.M.levels[0].name='EG 901';CAD.commit()});await W(800);
 await p.selectOption('#bzProj','00000000-0000-4000-8000-000000000126');await p.waitForURL(/projekt=00000000-0000-4000-8000-000000000126/);await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await W(1500);
 const r2=await ev(()=>({w:CAD.M.walls.length,n:CAD.M.levels[0].name,bz:CAD.M.bzId,sel:document.querySelector('#bzProj').value}));
 if(r2.w!==0||r2.n==='EG 901'||r2.bz!=='00000000-0000-4000-8000-000000000126'||r2.sel!==r2.bz)F('Projektwechsel: anderes Projekt nicht leer/gewählt '+JSON.stringify(r2));
 await p.selectOption('#bzProj','00000000-0000-4000-8000-000000000125');await p.waitForURL(/projekt=00000000-0000-4000-8000-000000000125/);await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels,null,{timeout:20000});await W(1500);
 const r3=await ev(()=>({n:CAD.M.levels[0].name,bz:CAD.M.bzId}));if(r3.n!=='EG 901')F('Projektwechsel zurück: Stand von 901 verloren '+JSON.stringify(r3));
 else console.log('Projektwechsel: 902 leer, zurück zu 901 mit eigenem Stand');
 await ev(()=>{CAD.M.levels[0].name='Erdgeschoss';CAD.commit()});}
// ---- 2) KI-Bild
await vizAn();if(await p.isVisible('#rdp [data-bzki="go"]'))F('Knopf auch bei «Exakt»');await p.click('#rdp [data-rd="art:ki"]');await W(200);
if(!await p.isVisible('#rdp [data-bzki="go"]'))F('Knopf «Stimmungsbild erstellen» fehlt');
await p.fill('#st_vp','Holzfassade, Abendlicht');
await p.selectOption('#bz_kiart','innen');
await p.click('#rdp [data-bzki="go"]');
await p.waitForSelector('#bzKiDlg #bzKiN',{timeout:10000}).catch(()=>F('kein KI-Bild im Fenster'));await W(200);
let L=await ev(()=>window.__bz.bild);console.log('Bild-Aufrufe',JSON.stringify(L));
if(L.length!==1||L[0].art!=='innen'||!/^INTERIOR.*«Holzfassade, Abendlicht»/.test(L[0].prompt)||L[0].type!=='image/png'||L[0].size<1000)F('Aufruf KI-Bild falsch');
await p.screenshot({path:'/tmp/t125-kibild.png'});
// Schieber ziehen wie ein Mensch
const sl=await p.locator('#bzKiSl').boundingBox();await p.mouse.move(sl.x+sl.width*.5,sl.y+sl.height/2);await p.mouse.down();await p.mouse.move(sl.x+sl.width*.2,sl.y+sl.height/2,{steps:6});await p.mouse.up();await W(100);
const clip=await ev(()=>({c:document.querySelector('#bzKiN').style.clipPath,v:+document.querySelector('#bzKiSl').value}));console.log('Schieber',JSON.stringify(clip));
if(!(clip.v<35)||!/inset\(0(px)? 0(px)? 0(px)? (\d+)%\)/.test(clip.c)||+clip.c.match(/(\d+)%/)[1]!==clip.v)F('Schieber wirkt nicht');
// Nochmals mit geändertem Satz
await p.fill('#bzKiSatz','Klinker, Winter');await p.click('#bzKiDlg [data-bzk="nochmals"]');
await p.waitForFunction(()=>window.__bz.bild.length===2&&!window.CAD.bzserver.KI.laeuft,null,{timeout:8000}).catch(()=>F('Nochmals ruft nicht'));
L=await ev(()=>window.__bz.bild);if(!L[1]||!/^INTERIOR.*«Klinker, Winter»/.test(L[1].prompt)||L[1].art!=='innen')F('Nochmals mit falschem Satz: '+JSON.stringify(L[1]));
// Speichern als PNG
await ev(()=>{window.__dl=[];window.CAD.dl=async(n,b,t)=>{window.__dl.push({n,t,size:b&&b.size||0});return true}});
await p.click('#bzKiDlg [data-bzk="png"]');await W(300);const d=await ev(()=>window.__dl);console.log('Download',JSON.stringify(d));
if(!d.length||!/^901_ki-bild_innen\.png$/.test(d[0].n)||d[0].t!=='image/png'||d[0].size<500)F('KI-Bild nicht als PNG gespeichert');
await p.click('#bzKiDlg [data-bzk="zu"]');await W(150);if(await p.isVisible('#bzKiDlg'))F('Fenster schliesst nicht');
await vizAus();
// ---- 3) Plan-Erkennung über BAUZENTRO
await ev(()=>{const s=document.querySelector('#proj');s.value='leer';s.dispatchEvent(new Event('change'))});/* im BAUZENTRO ist die Auswahl ausgeblendet (Projektliste) */await W(300);await p.click('[data-t="unterlage"]');await W(200);
await ev(async()=>{const b=await (await fetch('/tests/fixtures/probe-eg-100.png')).blob();const dt=new DataTransfer();dt.items.add(new File([b],'probe-eg-100.png',{type:'image/png'}));
 const pl=document.querySelector('#plan'),r=pl.getBoundingClientRect();for(const t of ['dragenter','dragover','drop'])pl.dispatchEvent(new DragEvent(t,{dataTransfer:dt,bubbles:true,cancelable:true,clientX:r.left+400,clientY:r.top+300}))});
await p.waitForSelector('image[data-ul]');await p.waitForFunction(()=>!document.querySelector('#ul_busy'),null,{timeout:30000});await W(500);
await p.waitForFunction(()=>!window.CAD.bzserver||true,null);
const n0=await ev(()=>window.__bz.erk.length);
await p.click('[data-u="erk"]');
await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.ki,null,{timeout:20000}).catch(()=>F('Ergebnis von BAUZENTRO nicht als Vorschau'));
const E=await ev(()=>window.__bz.erk);console.log('Erkennen-Aufrufe',JSON.stringify(E));
if(E.length<1||!(E[E.length-1].mpp>0)||E[E.length-1].w<100||!(E[E.length-1].vw>0))F('erkennen ohne Bild, Massstab oder Vorschlag');
if(E.length-n0>1)F('doppelt gesendet');
const dt=await ev(()=>{const d=UNTERLAGE.det;const L=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return{w:d.walls.length,aw:d.walls.filter(w=>w.ext).length,len:d.walls.map(w=>+L(w).toFixed(2)),t:d.walls.map(w=>w.t),o:d.open.map(o=>[o.wi,o.kind,o.t,o.wd,!!o.hp]),tx:d.texts.map(t=>t.x),pruef:d.walls.filter(w=>w.pruef).length,ans:document.querySelector('#ans').textContent}});
console.log('Vorschau',JSON.stringify(dt));
if(dt.w!==5||dt.aw!==4)F('nicht 5 Wände / 4 aussen');
const sk=await ev(()=>{const u=UNTERLAGE.cur();return u.s});// Massstab der Unterlage: Längen im Modell sollen 8 und 6 m sein, wenn mpp stimmt
if(Math.abs(dt.len[0]-8)>.05||Math.abs(dt.len[1]-6)>.05)F('Längen nicht 8/6 m: '+dt.len);
if(Math.abs(dt.t[0]-.36)>.01||Math.abs(dt.t[4]-.12)>.01)F('Wandstärken falsch');
if(!dt.o.some(o=>o[1]==='tuer'&&o[0]===4&&Math.abs(o[2]-3)<.02&&o[4])||!dt.o.some(o=>o[1]==='fenster'&&o[0]===0))F('Öffnungen falsch');
if(dt.tx.join()!=='Wohnen,Zimmer')F('Räume fehlen');if(dt.pruef!==1)F('unsichere Innenwand nicht markiert');
if(!/KI \(BAUZENTRO\): 5 Wände/.test(dt.ans))F('Meldung fehlt: '+dt.ans);
await p.screenshot({path:'/tmp/t125-erkennung.png'});
const w0=await ev(()=>CAD.M.walls.length);
await p.click('[data-u="ok"]');await W(500);
const ue=await ev(()=>({w:CAD.M.walls.length,b:CAD.M.walls.filter(w=>w.ph==='b').length,o:CAD.M.open.length,r:CAD.M.rooms.filter(r=>r.name).map(r=>r.name)}));console.log('übernommen',JSON.stringify(ue),'vorher',w0,sk);
if(ue.w-w0<5||ue.b<5)F('nicht als Bestand übernommen');if(ue.o<2)F('Öffnungen nicht übernommen');if(!ue.r.includes('Wohnen'))F('Raum «Wohnen» fehlt');
await p.screenshot({path:'/tmp/t125-uebernommen.png'});
// Befehl
await p.fill('#cmd','ki-bild');await p.press('#cmd','Enter');await p.waitForFunction(()=>window.__bz.bild.length===3,null,{timeout:8000}).catch(()=>F('Befehl «ki-bild» geht nicht'));
}catch(e){F(e.message)}
if(fehler)console.log('Fehler',fehler);
console.log('errs',errs);await zu()})();
