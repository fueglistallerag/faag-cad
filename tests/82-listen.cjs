// Listen (mod/listen.js): Tür-, Fenster-, Raum-, Plan-, AZ-, GF-Liste, Materiallisten; Spalten, Sortieren, Filter,
// eigene Liste, Zeile → Bauteil im Plan, Export CSV/Excel, Tabelle aufs Planblatt (ziehen).
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:900}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const heads=()=>p.evaluate(()=>[...document.querySelectorAll('#lsP thead th')].map(t=>t.textContent.replace(/ [▲▼]$/,'')));
const col=k=>p.evaluate(k=>{const h=[...document.querySelectorAll('#lsP thead th')].map(t=>t.dataset.lsort),i=h.indexOf(k);return[...document.querySelectorAll('#lsP tbody tr')].map(r=>r.children[i]?r.children[i].textContent:'')},k);
p.on('dialog',d=>d.accept('Fenster EG kurz'));

// 1) Öffnen über Ausgabe › Listen, Türliste
await p.click('#rb .rbb[title^="Listen –"]');await p.waitForSelector('#lstTabs');await p.click('#lstTabs [data-lst="tuer"]');/* mod:register Listen-Dialog */await p.waitForTimeout(400);
ok(await p.isVisible('#lsP'),'Listenfenster offen');
let h=await heads();ok(h.includes('Bandseite')&&h.includes('Brandschutz')&&h.includes('MLM B cm'),'Türliste Spalten '+h.join(','));
let n=await p.locator('#lsP tbody tr').count();ok(n>=2,'Türliste '+n+' Zeilen');

await p.click('#lsP [data-ls="nr"]');await p.waitForTimeout(200);
ok((await col('nr')).every(x=>/^T \d\.\d\d$/.test(x)),'Türen nummeriert '+(await col('nr')).slice(0,3).join(','));
// 2) Fensterliste, sortieren nach Breite
await p.selectOption('#lsP [data-lssel]','fenster');await p.waitForTimeout(200);
h=await heads();ok(h.includes('Brüstung cm')&&h.includes('Glas')&&h.includes('Öffnungsart'),'Fensterliste Spalten');
await p.click('#lsP th[data-lsort="b"]');await p.waitForTimeout(150);
let v=(await col('b')).map(Number);ok(v.every((x,i)=>!i||v[i-1]<=x),'aufsteigend '+v.join(','));
await p.click('#lsP th[data-lsort="b"]');await p.waitForTimeout(150);
v=(await col('b')).map(Number);ok(v.every((x,i)=>!i||v[i-1]>=x)&&v[0]>v[v.length-1],'absteigend '+v.join(','));

// 3) Filter (getippt) und Spalte ausblenden
await p.click('#lsP [data-lsf]');await p.keyboard.type('EG');await p.waitForTimeout(500);
const gs=await col('gs');ok(gs.length>2&&gs.every(x=>x==='Erdgeschoss'),'Filter EG: '+gs.length+' Zeilen');
await p.click('#lsP [data-ls="spalten"]');await p.waitForTimeout(150);
await p.click('#lsP [data-lscol="glas"]');await p.waitForTimeout(150);
h=await heads();ok(!h.includes('Glas'),'Glas ausgeblendet');
await p.click('#lsP [data-lsmv="raum:-1"]');await p.waitForTimeout(150);h=await heads();ok(h.indexOf('Raum')<h.indexOf('Geschoss'),'Raum vor Geschoss verschoben '+h.slice(0,4).join(','));

// 4) Eigene Liste speichern
await p.click('#lsP [data-ls="eigen"]');await p.waitForSelector('#cfFrage input');await p.fill('#cfFrage input','Fenster EG kurz');await p.click('#cfFrage [data-f="ok"]');await p.waitForTimeout(300);// mod:artif – eigener Dialog
let st=await p.evaluate(()=>({e:__cad.M.listen.eigene.map(x=>x.name),cur:CAD.listen.cur,sel:document.querySelector('#lsP [data-lssel]').selectedOptions[0].textContent}));
ok(st.e.includes('Fenster EG kurz')&&st.sel==='Fenster EG kurz','eigene Liste '+JSON.stringify(st));
h=await heads();ok(!h.includes('Glas'),'eigene Liste übernimmt Spalten');

// 5) Zeile anklicken → Fenster im Plan gewählt
const r0=p.locator('#lsP tbody tr').first();await r0.click();await p.waitForTimeout(300);
st=await p.evaluate(()=>({sel:CAD.sel,vm:CAD.viewMode,id:document.querySelector('#lsP tbody tr').dataset.lsrow,cur:__cad.M.cur}));
ok(st.sel&&st.sel===st.id&&st.vm==='plan'&&st.cur==='EG','Zeile → Fenster gewählt '+JSON.stringify(st));
// ist es auch sichtbar (links vom Listenfenster)?
st=await p.evaluate(()=>{const o=__cad.M.open.find(x=>x.id===CAD.sel),w=__cad.M.walls.find(x=>x.id===o.wall),q=CAD.W2S(CAD.pt(CAD.info(w),o.t,0)),r=CAD.svg.getBoundingClientRect(),L=document.querySelector('#lsP').getBoundingClientRect();return[q[0]+r.left,q[1]+r.top,L.left]});
ok(st[0]>0&&st[0]<st[2]&&st[1]>0&&st[1]<900,'Fenster liegt sichtbar neben der Liste '+st.map(Math.round));
await p.screenshot({path:'/tmp/ls-fenster.png'});

// 6) Raumliste mit Summen SIA 416
await p.selectOption('#lsP [data-lssel]','raum');await p.waitForTimeout(200);
st=await p.evaluate(()=>{const t=[...document.querySelectorAll('#lsP tfoot td')].map(x=>x.textContent),h=[...document.querySelectorAll('#lsP thead th')].map(x=>x.dataset.lsort),soll=__cad.M.rooms.reduce((s,r)=>s+Math.abs(CAD.polyArea(r.poly)),0);return{A:+t[h.indexOf('A')],soll,h}});
ok(Math.abs(st.A-st.soll)<.05&&st.h.includes('hnf')&&st.h.includes('boden')&&st.h.includes('hoehe'),'Raumliste Total '+st.A+' soll '+st.soll.toFixed(2));
await p.screenshot({path:'/tmp/ls-raum.png'});
// Raum anklicken
await p.locator('#lsP tbody tr').nth(1).click();await p.waitForTimeout(200);ok(await p.evaluate(()=>CAD.kindOf(CAD.sel||'x')==='room'),'Zeile → Raum gewählt');

// 7) übrige Listen haben Zeilen
for(const k of ['az','gf','mat']){/* mod:listen8 eine Materialliste (Wände, Decken, Teile) */await p.selectOption('#lsP [data-lssel]',k);await p.waitForTimeout(250);n=await p.locator('#lsP tbody tr:not(:has(.leer))').count();ok(n>0,k+': '+n+' Zeilen')}
st=await p.evaluate(()=>{const T=CAD.listen.tabelle('mw'),h=T[0],iA=h.indexOf('Fläche m²'),iV=h.indexOf('Volumen m³'),iS=h.indexOf('Stärke cm'),R=T.slice(1,-1);return R.every(r=>Math.abs(r[iA]*r[iS]/100-r[iV])<.01*Math.max(1,r[iV]))&&R.length>3});
ok(st,'Material Wände: Volumen = Fläche × Stärke');
st=await p.evaluate(()=>{const T=CAD.listen.tabelle('gf');return T.slice(1,-1).every(r=>Math.abs(r[5]+r[6]-r[7])<.02)});ok(st,'GF = NGF + KF');
await p.selectOption('#lsP [data-lssel]','mat');await p.waitForTimeout(200);
await p.locator('#lsP tbody tr').first().click();await p.waitForTimeout(200);ok(await p.evaluate(()=>CAD.hl.size>0),'Materialzeile markiert Wände');
await p.screenshot({path:'/tmp/ls-mw.png'});

// 8) Export
await p.selectOption('#lsP [data-lssel]','tuer');await p.waitForTimeout(200);
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#lsP [data-ls="csv"]')]);const csv=fs.readFileSync(await d1.path(),'utf8');
ok(/^﻿?Nr\.;Geschoss;Raum;Typ;MLM B cm/.test(csv)&&csv.split('\n').length>2,'CSV '+d1.suggestedFilename()+' '+csv.split('\n')[0]);
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#lsP [data-ls="xlsx"]')]);const xb=fs.readFileSync(await d2.path());
ok(xb.slice(0,2).toString()==='PK'&&d2.suggestedFilename().endsWith('.xlsx'),'Excel '+d2.suggestedFilename());

// 9) Auf Planblatt (neues Blatt), ziehen
await p.selectOption('#lsP [data-lssel]','raum');await p.waitForTimeout(150);
await p.selectOption('#lsP [data-lsblatt]','+');await p.click('#lsP [data-ls="blatt"]');await p.waitForTimeout(500);
st=await p.evaluate(()=>({vm:CAD.viewMode,t:[...document.querySelectorAll('#svg [data-lstab]')].length,x:CAD.shCur().ltabs[0].x}));
ok(st.vm==='layout'&&st.t===1,'Tabelle auf dem Blatt '+JSON.stringify(st));
await p.click('#lstTabs .x');/* mod:aufr */await p.waitForTimeout(200);
const bb=await p.locator('#svg [data-lstab] rect').first().boundingBox();
await p.mouse.move(bb.x+20,bb.y+8);await p.mouse.down();await p.mouse.move(bb.x+120,bb.y+90,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
const st2=await p.evaluate(()=>CAD.shCur().ltabs[0]);ok(st2.x>st.x+5,'Tabelle verschoben '+st.x+' → '+st2.x+'/'+st2.y);
st=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-lstab] text')].map(t=>t.textContent).join('|'));ok(/Raumliste/.test(st)&&/Total/.test(st),'Tabelle mit Titel und Total');
await p.screenshot({path:'/tmp/ls-blatt.png'});
// Export des Blatts enthält die Tabelle
st=await p.evaluate(()=>{const S=CAD.shCur(),W=CAD.shDim(S);return CAD.HOOKS.paper.map(f=>f(S,true,W[0],W[1],0,0)||'').join('').includes('data-lstab')});ok(st,'Tabelle im Export');
ok(await p.isVisible('#props [data-lsp="del:0"]'),'Blatt-Eigenschaften zeigen die Liste');

// 10) Planliste kennt das neue Blatt, Befehl
await p.fill('#cmd','liste plan');await p.press('#cmd','Enter');await p.waitForTimeout(300);
n=await p.locator('#lsP tbody tr').count();ok(await p.isVisible('#lsP')&&n>=1,'Planliste per Befehl, '+n+' Blätter');
await p.locator('#lsP tbody tr').first().click();await p.waitForTimeout(300);ok(await p.evaluate(()=>CAD.viewMode==='layout'),'Zeile Planliste öffnet Blatt');
await p.fill('#cmd','materialliste decken');await p.press('#cmd','Enter');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.listen.cur==='md'),'Befehl materialliste decken');
// Entfernen vom Blatt
await p.click('#lstTabs .x');/* mod:aufr */await p.click('#props [data-lsp="del:0"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>!document.querySelector('#svg [data-lstab]')),'vom Blatt genommen');
// eigene Liste bleibt nach Neuladen (localStorage)
await p.reload();await p.waitForFunction(()=>window.CAD&&window.CAD.M&&window.CAD.M.levels);await p.waitForTimeout(600);
ok(await p.evaluate(()=>(__cad.M.listen&&__cad.M.listen.eigene||[]).some(e=>e.name==='Fenster EG kurz')),'eigene Liste nach Neuladen');
console.log('errs',errs);await zu()})();
