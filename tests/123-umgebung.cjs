// Umgebung aus der Adresse (mod:umgebung): Georeferenz zeigt echte Werte statt Beispielwerte, BFS-Nr. aus den Gemeindegrenzen,
// Drehung aus der Parzelle, Gebäude mittig ins Baufeld (Rückgängig), Nachbarparzellen/-gebäude/Strassen/Gelände aus
// geo.admin.ch (Attrappe tests/fixtures/umgebung.json, erfundene Werte), Grenzabstände je Grenze ein Mass (anwählbar,
// Rechtsklick), «Koten am Gebäude»/«Massgebend» ohne Gelände fragen und laden, 3D mit Nachbargebäuden, ohne Netz.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),path=require('path');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
const FX=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','umgebung.json'),'utf8'));
// Gelände: 5 % Steigung nach Norden, kleine Kuppe im Osten (erfunden)
const Z=(E,N)=>446+0.05*(N-FX.N0+40)+1.5*Math.exp(-((E-FX.E0-30)**2+(N-FX.N0)**2)/300);
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
let calls={};
const route=async r=>{const u=new URL(r.request().url()),pa=u.pathname;let b={results:[]};const L=(u.searchParams.get('layers')||'').replace('all:','');
 const k=/SearchServer/.test(pa)?'search':/identify/.test(pa)?'id:'+L+':'+u.searchParams.get('geometryType'):/profile/.test(pa)?'profile':/height/.test(pa)?'height':pa;calls[k]=(calls[k]||0)+1;
 if(/SearchServer/.test(pa))b=/musterstrasse 5/i.test(u.searchParams.get('searchText'))?{results:[{attrs:{label:FX.label,x:FX.N0,y:FX.E0,origin:'address'}}]}:{results:[]};
 else if(/identify/.test(pa)){const pt=u.searchParams.get('geometryType')==='esriGeometryPoint';
  if(/gemeinde/.test(L))b={results:[{...FX.gemeinde,featureId:4999}]};
  else if(/cadastralwebmap/.test(L))b={results:pt?[FX.parzelle]:FX.parzellen};
  else if(/swissbuildings3d_3_0/.test(L))b={results:FX.gebaeude};
  else if(/gebaeude_wohnungs_register/.test(L))b={results:FX.gwr};
  else if(/swisstlm3d-strassen/.test(L))b={results:FX.strassen};}
 else if(/profile/.test(pa)&&!u.searchParams.get('geom'))b=[];// POST von mod:umwelt3d (Gelände der Umgebung), Test 167
 else if(/profile/.test(pa)){const g=JSON.parse(u.searchParams.get('geom')),n=+u.searchParams.get('nb_points')||20,[A,B]=g.coordinates;b=[];
  for(let i=0;i<n;i++){const t=i/(n-1),E=A[0]+(B[0]-A[0])*t,N=A[1]+(B[1]-A[1])*t;b.push({dist:t,alts:{DTM2:+Z(E,N).toFixed(2),COMB:+Z(E,N).toFixed(2)},easting:E,northing:N})}}
 else if(/height/.test(pa))b={height:String(FX.hoehe)};
 r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(b)})};
await p.route('https://api3.geo.admin.ch/**',route);
const geltab=async()=>{await p.click('#rb [data-rbtab]:has-text("Gelände")');await p.waitForTimeout(150)};
const rbb=async t=>{await geltab();await p.click(`#rb .rbp.on .rbb:has-text("${t}")`);await p.waitForTimeout(250)};

// 1) ohne Lage: «Koten am Gebäude» erklärt sich und führt zur Adresse
await rbb('Koten am Gebäude');
ok(await ev(()=>!!document.querySelector('#cfFrage')&&/Noch kein Gelände/.test(document.querySelector('#cfFrage').textContent)),'Koten am Gebäude ohne Gelände: Rückfrage «Noch kein Gelände»');
ok(await ev(()=>/Noch kein Gelände/.test(document.querySelector('#ans').textContent)),'Statuszeile sagt, was fehlt');
const ttl=await ev(()=>[...document.querySelectorAll('#rb .rbb')].find(b=>/Massgebend/.test(b.textContent)).title);ok(/Fassaden- und Gesamthöhe/.test(ttl)&&/Noch kein Gelände/.test(ttl),'Tooltip «Massgebend» erklärt: '+ttl.slice(0,70));
await p.click('#cfFrage [data-f="ok"]');await p.waitForSelector('#geoDlg',{state:'visible'});
// 2) Georeferenz: leere Felder zeigen graue Platzhalter, keine Beispielwerte
const f0=await ev(()=>{const v=k=>document.querySelector(`#geoDlg [data-gi="${k}"]`);return{E:v('E').value,Ep:v('E').placeholder,H:v('H').value,Hp:v('H').placeholder}});
ok(f0.E===''&&!/\d/.test(f0.Ep)&&f0.H===''&&!/\d/.test(f0.Hp),'Georeferenz leer: Platzhalter ohne Beispielzahlen ('+f0.Ep+' / '+f0.Hp+')');
await p.fill('#geoDlg [data-gi="adresse"]','Musterstrasse 5');await p.fill('#geoDlg [data-gi="gemeinde"]','1234 Musterhausen');
await p.click('#geoDlg [data-geo="suchen"]');
await p.waitForFunction(()=>CAD.geo.ok&&!CAD.geo.busy&&CAD.GEL.G().umg&&!CAD.umgebung.busy,null,{timeout:15000});await p.waitForTimeout(300);
const g1=await ev(()=>{const g=CAD.GEL.G(),v=k=>document.querySelector(`#geoDlg [data-gi="${k}"]`).value;return{E:CAD.geo.E,N:CAD.geo.N,H:CAD.geo.H,vE:v('E'),vN:v('N'),vH:v('H'),bfs:CAD.pkGet().bfs,parz:g.parz.length,umg:g.umg,nb:g.nb.length,geb:g.geb.map(b=>[b.h,b.src]),strL:(g.strL||[]).length,tp:g.tp.gew.length,dtm:g.dtm&&g.dtm.auto}});
console.log(JSON.stringify(g1));await p.screenshot({path:'/tmp/umgebung-georef.png'});
ok(Math.abs(+g1.vE-g1.E)<0.001&&Math.abs(+g1.vN-g1.N)<0.001&&g1.E>2.6e6,'Felder E/N zeigen die Werte aus der Adresse: '+g1.vE+' / '+g1.vN);
ok(Math.abs(+g1.vH-g1.H)<0.005&&g1.H>446&&g1.H<452,'±0.00 = Terrain am Gebäude: '+g1.vH);
ok(g1.bfs==='4999','BFS-Nr. aus den Gemeindegrenzen');
ok(g1.nb===3,'3 Nachbarparzellen (eigene ausgelassen): '+g1.nb);
ok(g1.geb.length===3&&g1.geb.some(b=>b[0]===8.5)&&g1.geb.some(b=>b[0]===9)&&g1.geb.some(b=>b[0]===6&&/GWR/.test(b[1])),'Nachbargebäude: Höhe aus swissBUILDINGS3D, GWR 3 Geschosse = 9 m, GWR-Quadrat; Haus an der Adresse ausgelassen');
ok(g1.strL===2,'Strassen übernommen');
ok(g1.tp>200&&g1.dtm,'Gelände swissALTI3D als Raster: '+g1.tp+' Punkte');
// 3) Gebäude liegt jetzt in der Parzelle mit allen Grenzabständen
const lage=()=>ev(()=>{const g=CAD.GEL.G(),H=CAD.GEL.footHull(),inP=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};return{drin:H.every(v=>inP(v,g.parz)),ok:CAD.GEL.grenz().every(r=>r.ok),o:g.o.slice()}});
let L1=await lage();ok(L1.drin&&L1.ok,'Gebäude mittig ins Baufeld gesetzt (vorher über der Grenze)');
// Rückgängig: zuerst die Umgebung, dann die Lage im Baufeld
await p.click('[data-geo="zu"]').catch(()=>{});
await ev(()=>document.activeElement&&document.activeElement.blur());
await p.keyboard.press('Control+z');await p.waitForTimeout(1600);ok(await ev(()=>CAD.GEL.G().geb.length===0&&!CAD.umgebung.busy),'Ctrl+Z nimmt die Umgebung zurück (und sie kommt nicht von selbst wieder)');
await p.keyboard.press('Control+z');await p.waitForTimeout(200);let L2=await lage();ok(!L2.drin,'Ctrl+Z nochmals: Gebäude wieder an der Adresse (über der Grenze)');
// 4) Drehung aus der Parzelle vorschlagen und übernehmen (Parzelle liegt 8° gedreht)
await p.click('#geohd');await p.waitForSelector('#geoDlg',{state:'visible'});
ok(await ev(()=>/8\.0°/.test((document.querySelector('[data-georot]')||{}).textContent||'')),'Vorschlag Drehung aus der Parzelle: 8.0°');
await p.click('[data-geo="rotvor"]');await p.waitForTimeout(250);
const L3=await lage();ok(await ev(()=>Math.abs(CAD.geo.rot-8)<0.01)&&L3.drin&&L3.ok,'Drehung 8° übernommen, Gebäude parallel zur Grenze im Baufeld');
await p.click('[data-geo="zu"]');
// 5) Situation: Umgebung zeichnen, «Umgebung neu laden», je Grenze ein Mass
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
await p.click("[data-umgbtn]");await p.waitForFunction(()=>!CAD.umgebung.busy&&CAD.GEL.G().geb.length===3,null,{timeout:15000}).catch(async()=>console.log("DBG",await ev(()=>JSON.stringify({msg:CAD.umgebung.msg,busy:CAD.umgebung.busy,geb:CAD.GEL.G().geb.length,ans:document.querySelector("#ans").textContent,btn:!!document.querySelector("[data-umgbtn]")}))));await p.waitForTimeout(300);
const s1=await ev(()=>{const g=CAD.GEL.G(),gr=CAD.GEL.grenz(),dims=document.querySelectorAll('#svg [data-gaix]').length;return{kanten:g.parz.length,gruppen:CAD.GEL.gaGroups(g.parz).length,gr:gr.length,dims,geb:[...document.querySelectorAll('#svg polygon')].filter(e=>e.getAttribute('fill')==='#aaa').length,str:!!document.querySelector('#svg [data-umgstr] path'),hl:[...document.querySelectorAll('#svg path')].some(e=>e.getAttribute('stroke')==='#7a6a55'&&e.getAttribute('d').length>200),nbnr:[...document.querySelectorAll('#svg text')].filter(t=>/^100[23]$|^1100$/.test(t.textContent)).length}});
console.log(JSON.stringify(s1));
ok(s1.kanten>=13&&s1.gruppen<=5&&s1.dims<=s1.gruppen,'Grenzabstände: '+s1.kanten+' Kanten, '+s1.gruppen+' Grenzen, '+s1.dims+' Masse (kein Fächer)');
ok(s1.geb===3&&s1.str&&s1.hl&&s1.nbnr===3,'Situation: Nachbargebäude grau, Strassen, Höhenlinien, Nachbarparzellen-Nummern');
// Mass anklicken → Eigenschaften; Rechtsklick → Menü
const dimPt=async gi=>ev(gi=>{const e=document.querySelector(`#svg [data-gaix="${gi}"] line`),r=CAD.svg.getBoundingClientRect();const x1=+e.getAttribute('x1'),y1=+e.getAttribute('y1'),x2=+e.getAttribute('x2'),y2=+e.getAttribute('y2');return[r.left+(x1*.6+x2*.4),r.top+(y1*.6+y2*.4)]},gi);
const gi0=await ev(()=>+document.querySelector('#svg [data-gaix]').dataset.gaix);
let [x,y]=await dimPt(gi0);await p.mouse.click(x,y);await p.waitForTimeout(250);
ok(await ev(()=>/Grenzabstand Grenze/.test(document.querySelector('#props').textContent)&&CAD.GEL.SSEL&&CAD.GEL.SSEL.k==='ga'),'Mass anklicken: gewählt, rechts Messart');
[x,y]=await dimPt(gi0);await p.mouse.click(x,y,{button:'right'});await p.waitForTimeout(250);
ok(await ev(()=>!!document.querySelector('#gaMenu')),'Rechtsklick auf das Mass: Menü');
await p.click('#gaMenu [data-gam="ecke"]');await p.waitForTimeout(200);
ok(await ev(gi=>CAD.GEL.grenz().find(x=>x.gi===gi).m==='ecke',gi0),'«An Ecke messen» gespeichert');
[x,y]=await dimPt(gi0);await p.mouse.click(x,y,{button:'right'});await p.waitForTimeout(200);await p.click('#gaMenu [data-gam="aus"]');await p.waitForTimeout(200);
await p.mouse.click((await p.locator('#svg').boundingBox()).x+20,(await p.locator('#svg').boundingBox()).y+20);await p.waitForTimeout(200);
ok(await ev(gi=>!document.querySelector(`#svg [data-gaix="${gi}"]`)&&CAD.GEL.grenz().find(x=>x.gi===gi).aus,gi0),'Ausblenden: Mass weg (geprüft wird weiter)');
await p.mouse.move(10,10);await p.screenshot({path:'/tmp/umgebung-ergebnis.png'});
// 6) Grundriss EG: Koten an den Gebäudeecken kommen von selbst aus dem Gelände
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
ok(await ev(()=>document.querySelectorAll('[data-geokote="plan"] text').length>=4),'Koten am Gebäude automatisch (Terrain an den Ecken)');
// 7) «Massgebend» ohne Gelände: «Gelände laden» holt das DTM
await ev(()=>{const g=CAD.GEL.G();g.tp.gew=[];g.dtm=null;CAD.commit()});
await rbb('Massgebend');await p.waitForSelector('#cfFrage');ok(await ev(()=>/Gelände laden/.test(document.querySelector('#cfFrage').textContent)),'Massgebend ohne Gelände: Knopf «Gelände laden»');
await p.click('#cfFrage [data-f="ok"]');await p.waitForFunction(()=>!CAD.umgebung.busy&&CAD.GEL.G().tp.gew.length>200,null,{timeout:15000});ok(true,'Gelände aus der Adresse geladen');
// 8) 3D: Nachbargebäude und Strassen
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1500);
const d3=await ev(()=>{const u=CAD.scene.getObjectByName('umgebung');return u?{n:u.children.length,geb:!!u.getObjectByName('nachbargebaeude'),str:!!u.getObjectByName('strassen'),tri:u.getObjectByName('nachbargebaeude').geometry.attributes.position.count/3}:null});
const doppelt=await ev(()=>{let n=0;CAD.scene.getObjectByName('studie')?.traverse(o=>{if(o.isMesh&&o.visible&&o.userData.nb!=null)n++});return n});ok(doppelt===0,'Nachbarhäuser im 3D nur einmal gezeichnet: '+doppelt);
{const f=await ev(()=>({fog:!!CAD.scene.fog,far:CAD.cam?CAD.cam.far:null}));ok(!f.fog,'Arbeits-3D ohne Nebel ('+JSON.stringify(f)+')')}
ok(d3&&d3.geb&&d3.str&&d3.tri>=3*10,'3D: Nachbargebäude als Körper und Strassen ('+JSON.stringify(d3)+')');
{const bb=await p.locator('#view canvas').first().boundingBox().catch(()=>null);if(bb){await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);for(let i=0;i<6;i++){await p.mouse.wheel(0,400);await p.waitForTimeout(80)}}await p.waitForTimeout(600)}await p.screenshot({path:'/tmp/umgebung-3d.png'});
// 9) ohne Netz: klare Meldung
await p.unroute('https://api3.geo.admin.ch/**');await p.route('https://api3.geo.admin.ch/**',r=>r.abort());
await p.fill('#cmd','umgebung');await p.click('#go');await p.waitForFunction(()=>!CAD.umgebung.busy&&/nicht erreichbar|gesperrt/.test(CAD.umgebung.msg),null,{timeout:15000}).catch(()=>{});
ok(await ev(()=>/nicht erreichbar|gesperrt/.test(CAD.umgebung.msg)&&CAD.GEL.G().geb.length===3),'ohne Netz: Meldung, Umgebung bleibt');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource|ERR_FAILED/.test(errs[i]))errs.splice(i,1);
console.log('Abfragen',JSON.stringify(calls));
if(fehler.length){console.log('FEHLER gesamt',fehler);errs.push(...fehler.map(f=>'FEHLER: '+f))}
console.log('errs',errs);await zu()})();
