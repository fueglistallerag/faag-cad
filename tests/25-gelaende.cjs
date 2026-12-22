// Gelände und Situation: Parzelle zeichnen, Grenzabstände gegen BNO, Höhenpunkte, Terrain in Schnitt/3D, Koten, Situation auf dem Planblatt, AV-DXF, swissALTI3D
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
const scr=async w=>{const r=await p.evaluate(w=>{const q=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+q[0],b.top+q[1]]},w);return r};
const clickW=async w=>{const [x,y]=await scr(w);await p.mouse.click(x,y);await p.waitForTimeout(120)};
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>CAD.viewMode==='sit'),'Situation geöffnet');
const H=await p.evaluate(()=>CAD.GEL.footHull());const xs=H.map(q=>q[0]),ys=H.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);console.log('Gebäude',x0.toFixed(2),y0.toFixed(2),x1.toFixed(2),y1.toFixed(2));
// Parzelle zeichnen: Süden 3 m (zu nah), sonst 6-9 m
await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));await p.click('[data-ga="m:parz"]');
const P=[[x0-6,y0-3],[x1+7,y0-3],[x1+7,y1+9],[x0-6,y1+8]];for(const q of P)await clickW(q);await p.keyboard.press('Enter');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.GEL.G().parz.length===4),'Parzelle mit 4 Ecken');
// BNO Berikon W2: GA klein 4 m
await p.selectOption('[data-gk="gem"]','4062_berikon');await p.waitForTimeout(200);await p.selectOption('[data-gk="zone"]','W2');await p.waitForTimeout(200);
const gr=await p.evaluate(()=>CAD.GEL.grenz().map(r=>[r.i,+r.d.toFixed(2),r.req,r.ok]));console.log('GA',JSON.stringify(gr));
ok(gr.length===4&&gr[0][2]===4&&gr[0][3]===false&&gr[1][3]===true,'Grenzabstand Süd 3 m < 4 m erkannt, Ost ok');
ok(await p.waitForFunction(()=>[...document.querySelectorAll('#checks *')].some(e=>/Grenzabstand Grenze 1/.test(e.textContent)),null,{timeout:8000}).then(()=>true,()=>false),'Prüfung meldet Grenzabstand');// Prüfung läuft im Leerlauf, auf langsamen Rechnern später
// vorspringende Gebäudeteile (BauV § 21): Balkon bis 1.50 m und 1/3 Fassade zählt nicht, tieferer zählt
const balk=await p.evaluate(([x0,x1,y0])=>{const C=CAD,lv=C.M.levels.find(l=>l.z+l.h>0.05).id,b=Math.min(2,(x1-x0)/3-0.1),sd=()=>+C.GEL.grenz().find(r=>r.i===0).d.toFixed(2);
 const r={id:'Rbalk',lv,name:'Balkon',nutz:'Aussen',poly:[[x0+0.5,y0-1.2],[x0+0.5+b,y0-1.2],[x0+0.5+b,y0],[x0+0.5,y0]]};C.M.rooms.push(r);const a=sd(),va=C.GEL.gaHull().vs;
 r.poly=[[x0+0.5,y0-2],[x0+0.5+b,y0-2],[x0+0.5+b,y0],[x0+0.5,y0]];const t=sd(),vt=C.GEL.gaHull().vs;C.M.rooms=C.M.rooms.filter(q=>q!==r);return{a,va,t,vt,o:sd()}},[x0,x1,y0]);console.log('Balkon',JSON.stringify(balk));
ok(balk.a===balk.o&&balk.va.length===1&&balk.va[0].ok,'Balkon 1.20 m tief zählt nicht zum Grenzabstand (BauV § 21)');
ok(Math.abs(balk.t-(balk.o-2))<0.02&&balk.vt[0].ok===false,'Balkon 2.00 m tief zählt mit');
ok(await p.evaluate(()=>!document.querySelector('[data-gabezug]')),'am Bildschirm ohne Bezugstext');
// Nordgrenze anklicken -> Strasse
await clickW([(x0+x1)/2,y1+8.5]);await p.waitForTimeout(200);ok(await p.evaluate(()=>!!document.querySelector('[data-gk="et"]')),'Grenze gewählt');
await p.selectOption('[data-gk="et"]','s');await p.waitForTimeout(200);ok(await p.evaluate(()=>CAD.GEL.G().edges[2].t==='s'),'Grenze 3 ist Strasse');
// Höhen als Tabelle (gewachsen: Gefälle nach Süden), ursprünglich etwas tiefer
const tab=[[x0-6,y0-3,451.2],[x1+7,y0-3,451.0],[x1+7,y1+9,454.1],[x0-6,y1+8,454.4],[(x0+x1)/2,(y0+y1)/2,452.6]].map(r=>r.map(v=>v.toFixed(2)).join('\t')).join('\n');
await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));await p.fill('[data-gk="lvtxt"]',tab);await p.click('[data-ga="lvh:gew"]');await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));await p.fill('[data-gk="lvtxt"]',tab.replace(/45(\d)\.(\d\d)/g,(m,a,b)=>'45'+a+'.'+b).split('\n').map(l=>{const v=l.split('\t');v[2]=(+v[2]-0.4).toFixed(2);return v.join('\t')}).join('\n'));await p.click('[data-ga="lvh:urs"]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.GEL.G().tp.gew.length===5&&CAD.GEL.G().tp.urs.length===5),'Höhenpunkte aus Tabelle');
// neuer Höhenpunkt im Plan anklicken und eintippen
await p.click('[data-ga="m:neu"]');await clickW([x0-3,y0-1.5]);await p.waitForSelector('#gelinp');await p.fill('#gelinp','452.05');await p.keyboard.press('Enter');await p.waitForTimeout(200);
await clickW([x1+3,y1+3]);await p.fill('#gelinp','452.10');await p.keyboard.press('Enter');await clickW([x0-3,y1+3]);await p.fill('#gelinp','452.10');await p.keyboard.press('Enter');await p.waitForTimeout(300);
ok(await p.evaluate(()=>CAD.GEL.G().tp.neu.length===3),'drei Punkte neues Terrain');
const hz=await p.evaluate(()=>CAD.GEL.hAt('gew',[0,0]));ok(hz>450&&hz<455,'Terrain interpoliert '+hz.toFixed(2));
await p.click('[data-ga="m:sel"]');await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/gel-sit.png'});
// Höhen nach IVHB, massgebend ursprünglich
await p.selectOption('[data-gk="mass"]','urs');await p.waitForTimeout(200);
const h=await p.evaluate(()=>{const h=CAD.GEL.hoehen();return[h.fh&&+h.fh.h.toFixed(2),h.gh&&+h.gh.h.toFixed(2),h.src]});console.log('IVHB',h);ok(h[0]>3&&h[1]>h[0]&&h[2]==='urs','Fassaden- und Gesamthöhe gegen ursprüngliches Terrain');
// Schnitt: Terrainlinie und Höhen
await p.click('[data-pb="s:A"]');await p.waitForTimeout(700);
ok(await p.evaluate(()=>document.querySelectorAll('#plan svg [data-ivhb]').length>=1),'Schnitt zeigt Höhe nach IVHB');
ok(await p.evaluate(()=>[...document.querySelectorAll('#plan svg text')].some(t=>/gewachsenes Terrain/.test(t.textContent))),'Schnitt: gewachsenes Terrain beschriftet');
await p.keyboard.press('k');const b=await p.evaluate(()=>{const r=CAD.svg.getBoundingClientRect(),q=CAD.W2S([5,2.8]);return[r.left+q[0],r.top+q[1]]});await p.mouse.click(b[0],b[1]);await p.waitForTimeout(300);await p.keyboard.press('Escape');
ok(await p.evaluate(()=>CAD.GEL.G().koten.some(k=>k.v==='s')),'Kote im Schnitt gesetzt');
await p.mouse.click(b[0]-300,b[1]+20);await p.waitForTimeout(300);ok(await p.evaluate(()=>!!document.querySelector('#props [data-gel]')&&/Gesamthöhe/.test(document.querySelector('#props').textContent)),'Schnitt: rechts Gelände und Höhen');
await p.screenshot({path:'/tmp/gel-schnitt.png'});
await p.click('[data-pb="a:sued"]');await p.waitForTimeout(600);ok(await p.evaluate(()=>document.querySelectorAll('#plan svg [data-ivhb]').length===2),'Fassade zeigt FH und GH');await p.screenshot({path:'/tmp/gel-fassade.png'});
// Grundriss: Werkzeug Kote im Raum und im Garten
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);await p.keyboard.press('k');await p.waitForTimeout(200);
ok(await p.evaluate(()=>CAD.tool==='kote'),'Werkzeug Kote');
const rm=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.lv==='EG');return CAD.labelPt(r.poly)});await clickW([rm[0]+.4,rm[1]+.4]);await clickW([x0-2,y0-1.5]);
const kv=await p.evaluate(()=>[...document.querySelectorAll('[data-hk]')].map(g=>g.textContent));console.log('Koten',kv);ok(kv.length===2&&/±0.00/.test(kv[0])&&/Terrain/.test(kv[1]),'Koten im Grundriss: OK FB und Terrain');
await p.keyboard.press('v');await p.screenshot({path:'/tmp/gel-plan.png'});
// 3D: Geländefläche
{const t0=Date.now();await p.click('[data-pb="3:"]',{timeout:120000});console.log('3D ms',Date.now()-t0)}await p.waitForTimeout(900);
ok(await p.evaluate(()=>!!CAD.scene.getObjectByName('gelaende')&&CAD.ground.visible===false),'3D: Gelände statt Bodenscheibe');
await p.screenshot({path:'/tmp/gel-3d.png'});
// Planblatt mit Situation 1:500
await p.click('[data-pb="p+:"]');await p.waitForTimeout(400);await p.selectOption('#lvadd','sit:A');await p.click('[data-la="vadd"]');await p.waitForTimeout(500);
const vps=await p.evaluate(()=>CAD.M.sheets[0].vps.map(v=>[v.v,v.sc]));console.log(vps);ok(vps.some(v=>v[0]==='sit:A'&&v[1]===500),'Situation 1:500 auf dem Blatt');
ok(await p.evaluate(()=>[...document.querySelectorAll('#plan svg text')].some(t=>t.textContent==='Situation')),'Titel Situation auf dem Blatt');
ok(await p.evaluate(()=>[...document.querySelectorAll('[data-gabezug]')].some(t=>/fertige Fassade/.test(t.textContent))),'Blatt nennt den Bezug: Grenzabstände ab Fassadenlinie (fertige Fassade)');
await p.screenshot({path:'/tmp/gel-blatt.png'});
// Neu: AV-DXF in LV95, swissALTI3D
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('bzcad-modus','plan')});await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(600);
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(400);
await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));await p.click('[data-ga="alti"]');await p.waitForTimeout(200);ok(await p.evaluate(()=>/LV95/.test(document.querySelector('#ans').textContent)),'swissALTI3D ohne Lage: klare Meldung');
const E=2668150,N=1251120;const poly=(ly,pts,closed=1)=>`0\nLWPOLYLINE\n8\n${ly}\n90\n${pts.length}\n70\n${closed}\n`+pts.map(q=>`10\n${q[0].toFixed(3)}\n20\n${q[1].toFixed(3)}\n`).join('');
const dxf=`0\nSECTION\n2\nENTITIES\n`+poly('LIEGENSCHAFTEN',[[E,N],[E+30,N],[E+30,N+28],[E,N+28]])+poly('LIEGENSCHAFTEN',[[E+30,N],[E+55,N],[E+55,N+28],[E+30,N+28]])+poly('BB_GEBAEUDE',[[E+36,N+8],[E+48,N+8],[E+48,N+18],[E+36,N+18]])+poly('STRASSE',[[E-5,N-8],[E+60,N-8],[E+60,N],[E-5,N]])+`0\nTEXT\n8\nLIEGENSCHAFTEN\n10\n${E+10}\n20\n${N+20}\n1\n1234\n0\nTEXT\n8\nLIEGENSCHAFTEN\n10\n${E+40}\n20\n${N+25}\n1\n1235\n0\nENDSEC\n0\nEOF\n`;
await p.setInputFiles('#geldxf',{name:'av.dxf',mimeType:'text/plain',buffer:Buffer.from(dxf)});await p.waitForTimeout(600);
const g=await p.evaluate(()=>{const g=CAD.GEL.G();return{parz:g.parz.length,nr:g.nr,nb:g.nb.length,geb:g.geb.length,str:g.str.length,o:g.o}});console.log(g);ok(g.parz===4&&g.nr==='1234'&&g.nb===1&&g.geb===1&&g.str===1&&g.o,'AV-DXF: Bauparzelle 1234, Nachbar, Gebäude, Strasse');
await p.route('https://api3.geo.admin.ch/**',r=>r.abort());await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));await p.click('[data-ga="alti"]');await p.waitForTimeout(800);
ok(await p.evaluate(()=>/nicht erreichbar/.test(document.querySelector('#ans').textContent)),'swissALTI3D nicht erreichbar: Rückfall-Meldung');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource: net::ERR_FAILED/.test(errs[i]))errs.splice(i,1);// absichtlich gesperrt
await p.unroute('https://api3.geo.admin.ch/**');await p.route('https://api3.geo.admin.ch/**',r=>{const u=new URL(r.request().url());r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({height:String((450+(+u.searchParams.get('northing')-N)*0.1).toFixed(1))})})});
await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));await p.click('[data-ga="alti"]');await p.waitForTimeout(1500);
ok(await p.evaluate(()=>CAD.GEL.G().tp.gew.length>=4),'swissALTI3D: Höhen übernommen');
await p.evaluate(()=>document.querySelectorAll('#props details').forEach(d=>d.open=true));
{const q=await p.evaluate(()=>(document.querySelector('#props [data-hquelle]')||{}).textContent||'');console.log('Quelle',q.slice(0,120));ok(/Quelle der Höhen: swissALTI3D/.test(q),'Gelände: Quelle der Höhen angezeigt')}
await p.screenshot({path:'/tmp/gel-dxf.png'});
console.log('errs',errs);await zu()})();
