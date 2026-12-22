// Projektstart über die Parzelle (mod:parzelle): Parzellennummer aus BAUZENTRO (Brücke CAD.bauzentro) bzw. Projektdaten-Dialog
// im Prototyp → Parzelle bei geo.admin.ch (Attrappe tests/fixtures/parzelle.json, erfundene Werte) → Georeferenz
// (Parzellenmitte), Grenzpunkte, Umgebung; Adresse nur Suchhilfe. Geometerplan (tests/fixtures/parzelle-geometer.dxf, LV95):
// Höhenkoten, Fixpunkt, Höhenlinien ins Gelände, abschaltbar; Deckung Parzelle ↔ Geometerplan ↔ swissALTI3D.
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
const GEN=require('./fixtures/parzelle.gen.cjs');const FX=GEN.json();
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
const calls={};const cnt=k=>{calls[k]=(calls[k]||0)+1};
const route=async r=>{const u=new URL(r.request().url()),pa=u.pathname,L=(u.searchParams.get('layers')||'').replace('all:','');let b={results:[]};
 if(/SearchServer/.test(pa)){const o=u.searchParams.get('origins'),t=(u.searchParams.get('searchText')||'').toLowerCase();cnt('search:'+o);
  if(o==='parcel'){const P=FX.parzellen.filter(x=>{const a=x.attributes;return t.includes(a.egris_egrid.toLowerCase())||(new RegExp('(^|\\s)'+a.number+'($|\\s)').test(t)&&(/musterhausen/.test(t)||!/[a-z]{4}/.test(t)))});
   b={results:P.map(x=>{const R=x.geometry.coordinates[0].slice(0,-1),c=R.reduce((s,q)=>[s[0]+q[0]/R.length,s[1]+q[1]/R.length],[0,0]);return{attrs:{origin:'parcel',label:'<b>Musterhausen</b> '+x.attributes.number,detail:'musterhausen '+x.attributes.number+' 4999 '+x.attributes.egris_egrid.toLowerCase(),x:c[1],y:c[0]}}})}}}
 else if(/identify/.test(pa)){const pt=u.searchParams.get('geometryType')==='esriGeometryPoint';cnt('id:'+L+(pt?':pt':''));
  if(/gemeinde/.test(L))b={results:[FX.gemeinde]};
  else if(/cadastralwebmap/.test(L)){if(pt){const g=u.searchParams.get('geometry').split(',').map(Number);b={results:FX.parzellen.filter(x=>inPoly(g,x.geometry.coordinates[0]))}}else b={results:FX.parzellen}}
  else if(/swissbuildings3d_3_0/.test(L))b={results:FX.gebaeude};
  else if(/swisstlm3d-strassen/.test(L))b={results:FX.strassen}}
 else if(/profile/.test(pa)){const g=JSON.parse(u.searchParams.get('geom')),n=+u.searchParams.get('nb_points')||20,[A,B]=g.coordinates;b=[];
  for(let i=0;i<n;i++){const t=i/(n-1),E=A[0]+(B[0]-A[0])*t,N=A[1]+(B[1]-A[1])*t;b.push({dist:t,alts:{DTM2:+GEN.Z(E,N).toFixed(2)},easting:E,northing:N})}}
 else if(/height/.test(pa))b={height:String(GEN.Z(+u.searchParams.get('easting'),+u.searchParams.get('northing')).toFixed(2))};
 r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(b)})};
await p.route('https://api3.geo.admin.ch/**',route);
const cmd=async t=>{await p.fill('#cmd',t);await p.click('#go');await p.waitForTimeout(200)};
const fertig=async(was)=>{await p.waitForFunction(()=>!CAD.parzelle.busy&&CAD.GEL.G().parzQ&&CAD.GEL.G().umg&&!CAD.umgebung.busy,null,{timeout:15000}).catch(async()=>console.log('DBG '+was,await ev(()=>JSON.stringify({msg:CAD.parzelle.msg,u:CAD.umgebung.msg,pk:CAD.pkGet()}))));await p.waitForTimeout(300)};
const lage=()=>ev(()=>{const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),toLV=q=>{const a=(g.rot||0)*Math.PI/180;return[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)]};
 return{o:g.o,nr:g.nr,q:g.parzQ,parzLV:g.parz.map(toLV),haus:Hh.map(toLV),nb:g.nb.map(n=>n.nr).sort(),geb:g.geb.length,dtm:g.tp.gew.length,pk:CAD.pkGet()}});

// 1) BAUZENTRO liefert Parzelle 2045 (Gemeinde, BFS) – Parzellennummer muss im CAD niemand eingeben
await ev(()=>{window.BZ_SERVER={benutzer:{name:'Test Person',kuerzel:'TP'}};window.BZ_BRUECKE={projekt:async()=>({name:'Neubau Muster',nummer:'999',adresse:'Musterstrasse 5',plz:'1234',ort:'Musterhausen',parzelle:'2045',bfs:'4999'})}});
await cmd('projekt aus bauzentro');await fertig('A');
let L=await lage();console.log(JSON.stringify({o:L.o,nr:L.nr,nb:L.nb,geb:L.geb,dtm:L.dtm,egrid:L.pk.egrid,bfs:L.pk.bfs}));
const R45=FX.parzellen[0].geometry.coordinates[0].slice(0,-1);
ok(L.nr==='2045'&&L.q&&L.q.nr==='2045'&&L.q.fl>800,'Parzelle 2045 aus geo.admin.ch übernommen ('+(L.q&&L.q.fl)+' m²)');
ok(L.parzLV.length===R45.length&&L.parzLV.every(q=>R45.some(r=>Math.hypot(r[0]-q[0],r[1]-q[1])<0.002)),'Parzellengrenze lagerichtig in LV95 (alle Grenzpunkte < 2 mm)');
ok(L.pk.egrid==='CH000000002045'&&L.pk.bfs==='4999','EGRID aus der Fundstelle, BFS-Nr. bleibt');
ok(!calls['search:address'],'Adresse nur Suchhilfe: keine Adresssuche, wenn die Parzelle bekannt ist ('+JSON.stringify(calls)+')');
ok(L.haus.length>2&&L.haus.every(q=>inPoly(q,R45)),'Gebäude liegt auf der Parzelle (Mitte = Parzellenmitte, dann ins Baufeld)');
ok(JSON.stringify(L.nb)==='["2044","2046","2050"]'&&L.geb===2&&L.dtm>200,'Umgebung von selbst: Nachbarparzellen mit Nummern, 2 Nachbargebäude (Haus auf der Parzelle = Projekt), Gelände');
// 2) Situation: Grenzpunkte, Box rechts sagt, was fehlt
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
const s1=await ev(()=>({gp:document.querySelectorAll('#svg [data-grenzpkt] circle').length,kopf:(document.querySelector('[data-pzkopf]')||{}).textContent||'',fehlt:(document.querySelector('[data-pzfehlt]')||{}).textContent||'',nbnr:[...document.querySelectorAll('#svg text')].filter(t=>/^20(44|46|50)$/.test(t.textContent)).length}));
console.log(JSON.stringify(s1));
ok(s1.gp===5,'Situation: 5 Grenzpunkte der Parzelle');ok(s1.nbnr===3,'Situation: Nummern der Nachbarparzellen');
ok(/Parzelle 2045/.test(s1.kopf)&&/BFS 4999/.test(s1.kopf)&&/EGRID/.test(s1.kopf),'Box «Parzelle (amtliche Vermessung)»: '+s1.kopf.slice(0,80));
ok(/Bodenbedeckung/.test(s1.fehlt)&&/Geometerplan/.test(s1.fehlt),'sagt, was geo.admin.ch nicht liefert, mit Geometerplan als Ergänzung');
// 3) Geometerplan laden (Knopf in der Box): Höhen ins Gelände, Deckung
const dtm0=await ev(()=>CAD.GEL.G().tp.gew.length);
{const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-pz="geometer"]')]);await f.setFiles(path.join(__dirname,'fixtures','parzelle-geometer.dxf'))}
await p.waitForFunction(()=>{const X=CAD.GEL.G().geoPkt;return X&&X.drin},null,{timeout:20000}).catch(async()=>console.log('DBG geo',await ev(()=>document.querySelector('#ans').textContent)));
const K=FX.koten.concat([FX.fix]);
const h1=await ev(K=>{const g=CAD.GEL.G(),X=g.geoPkt,toLoc=E=>{const a=-(g.rot||0)*Math.PI/180,d=[E[0]-g.o[0],E[1]-g.o[1]];return[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a)]};
 return{n:X.pts.length,nk:X.nk,dz:X.dz,txt:X.pts.map(q=>q[3]),h:K.map(k=>[k.z,CAD.GEL.hAt('gew',toLoc(k.p))]),inTp:K.filter(k=>{const l=toLoc(k.p);return g.tp.gew.some(q=>Math.hypot(q[0]-l[0],q[1]-l[1])<0.01&&Math.abs(q[2]-k.z)<0.005)}).length,ans:document.querySelector('#ans').textContent}},K);
console.log(JSON.stringify(h1));
ok(h1.n===7&&h1.txt.includes('LFP3 '+FX.fix.z.toFixed(2))&&h1.txt.some(t=>/^T \d{3}\.\d\d$/.test(t)),'7 Höhenpunkte gelesen (6 Koten «T …» am Punktsymbol, 1 Fixpunkt mit Höhe)');
ok(h1.nk===5,'5 Höhenlinien (4 mit Elevation, 1 über die Beschriftung «473»)');
ok(h1.inTp===7&&h1.h.every(([z,t])=>t!=null&&Math.abs(z-t)<0.005),'Koten liegen als Geländepunkte im gewachsenen Terrain, Gelände geht durch die Koten');
ok(h1.dz!=null&&h1.dz<0.02,'Höhen deckungsgleich mit swissALTI3D (im Mittel '+h1.dz+' m)');
ok(/Geometer-Höhen ins Gelände übernommen/.test(h1.ans)&&/Parzelle geo\.admin\.ch ↔ Geometerplan: deckungsgleich/.test(h1.ans),'Meldung: übernommen und deckungsgleich');
// Geometerplan lagerichtig: Grenzpunkte des Plans liegen auf der Parzelle im Modell
const dk=await ev(()=>{const u=Object.values(UNTERLAGE.UL).flat().find(x=>x.g3),D=CAD.ul3.DATA[u.id],g=CAD.GEL.G();let mx=0;const pp=[];for(let j=0;j<D.Q.length;j+=3)pp.push([D.Q[j],D.Q[j+1]]);
 for(const q of g.parz){let m=1e9;for(const f of pp){const s=UNTERLAGE.F2M(u,f);m=Math.min(m,Math.hypot(s[0]-q[0],s[1]-q[1]))}mx=Math.max(mx,m)}return{mx,d:CAD.parzelle.deckung()}});
ok(dk.mx<0.01&&dk.d&&dk.d.mx<0.01,'Parzelle geo.admin.ch, Geometerplan (Grenzpunkte) und Modell decken sich ('+dk.mx.toFixed(4)+' m)');
// «Geometerplan laden» wechselt in den Grundriss (Werkzeug Unterlage): zurück in die Situation
await p.keyboard.press('Escape');await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
const s2=await ev(()=>({side:(document.querySelector('#props')||{}).textContent.slice(0,200),deck:(document.querySelector('[data-pzdeck]')||{}).textContent||'',kr:document.querySelectorAll('#svg [data-geohp="sit"] text').length,chk:!!document.querySelector('[data-pz="hoehen"]:checked')}));
console.log(JSON.stringify(s2));ok(/deckungsgleich/.test(s2.deck)&&s2.kr===7&&s2.chk,'Situation: Deckung grün, 7 Koten sichtbar, Häkchen «Geometer-Höhen»');
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/parzelle-ergebnis.png'});
// 4) abschalten über Register Gelände › «Geometer-Höhen», wieder ein über das Häkchen
await p.click('#rb [data-rbtab]:has-text("Gelände")');await p.waitForTimeout(150);await p.click('#rb .rbp.on .rbb:has-text("Geometer-Höhen")');await p.waitForTimeout(300);
const off=await ev(()=>({on:CAD.GEL.G().geoPkt.on,n:CAD.GEL.G().tp.gew.length,kr:document.querySelectorAll('#svg [data-geohp]').length}));
ok(!off.on&&off.n===dtm0&&off.kr===0,'ausgeschaltet: Gelände wieder nur swissALTI3D ('+off.n+' Punkte), Koten weg');
await p.click('[data-pz="hoehen"]');await p.waitForTimeout(300);
ok(await ev(()=>CAD.GEL.G().geoPkt.on&&CAD.GEL.G().geoPkt.drin),'Häkchen: wieder ein');
// 5) Umgebung neu laden ersetzt das swissALTI3D-Raster – Geometer-Höhen bleiben drin
await p.click('[data-umgbtn]');await p.waitForFunction(()=>!CAD.umgebung.busy,null,{timeout:15000});await p.waitForTimeout(600);
const h2=await ev(K=>{const g=CAD.GEL.G(),toLoc=E=>{const a=-(g.rot||0)*Math.PI/180,d=[E[0]-g.o[0],E[1]-g.o[1]];return[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a)]};return K.filter(k=>Math.abs(CAD.GEL.hAt('gew',toLoc(k.p))-k.z)<0.005).length},K);
ok(h2===7,'nach «Umgebung neu laden» sind die Geometer-Höhen wieder im Gelände');
// 6) Grundriss: Geometerplan, Koten (Höhenpunkte) und Höhenlinien deckungsgleich
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(800);
ok(await ev(()=>document.querySelectorAll('#svg [data-geohp="plan"] path').length>=1&&!!document.querySelector('#svg image[data-ul3]')),'Grundriss EG: Geometerplan und Geometer-Höhen');
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/parzelle-plan.png'});
// 7) Prototyp ohne BAUZENTRO: Projektdaten › «im Prototyp bearbeiten» → andere Parzelle (2046): neue Basis
await p.click('#pjname');await p.waitForSelector('#pkDlg [data-pkedit]',{state:'visible'});await p.click('#pkDlg [data-pkedit]');
await p.fill('#pkDlg [data-pkf="parzelle"]','2046');await p.click('#pkOk');
await p.waitForFunction(()=>CAD.GEL.G().parzQ&&CAD.GEL.G().parzQ.nr==='2046',null,{timeout:15000}).catch(()=>{});await fertig('B');
L=await lage();const R46=FX.parzellen[2].geometry.coordinates[0].slice(0,-1);console.log(JSON.stringify({nr:L.nr,nb:L.nb,eg:L.pk.egrid,o:L.o}));
ok(L.nr==='2046'&&L.parzLV.length===R46.length&&L.parzLV.every(q=>R46.some(r=>Math.hypot(r[0]-q[0],r[1]-q[1])<0.002)),'andere Parzellennummer: Parzelle 2046 wird die Basis');
ok(L.pk.egrid==='CH000000002046','EGRID der neuen Parzelle (die alte galt nicht mehr)');
ok(L.haus.every(q=>inPoly(q,R46))&&JSON.stringify(L.nb)==='["2044","2045","2050"]','Gebäude auf 2046, Nachbarn neu (2045 jetzt Nachbar)');
ok(!calls['search:address'],'weiterhin keine Adresssuche');
// 8) Start-Hinweis: Schritt 1 nennt die Parzelle, «Neu laden» sucht nochmals
await cmd('start');await p.click('[data-pb="l:EG"]').catch(()=>{});await p.waitForTimeout(300);
const st=await ev(()=>(document.querySelector('#ul3start')||{}).textContent||'');ok(/Parzelle 2046 Musterhausen → amtliche Vermessung/.test(st),'Start-Hinweis: «Parzelle 2046 Musterhausen → amtliche Vermessung»');
const n0=calls['search:parcel']||0;await p.click('#ul3start [data-pzs="laden"]');await p.waitForFunction(()=>!CAD.parzelle.busy,null,{timeout:10000});
ok((calls['search:parcel']||0)>n0&&await ev(()=>CAD.GEL.G().parzQ.nr==='2046'),'«Neu laden» im Start-Hinweis fragt geo.admin.ch nochmals');
// 8b) Adresse liegt auf einer anderen Parzelle (Christian 22.12.2026, Nietlispach): EINE Frage, nie ein Gemisch
{const R44=FX.parzellen[1].geometry.coordinates[0].slice(0,-1),c44=R44.reduce((s,q)=>[s[0]+q[0]/R44.length,s[1]+q[1]/R44.length],[0,0]);
 await p.route(u=>/SearchServer/.test(u.href)&&/origins=address/.test(u.href),r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({results:[{attrs:{origin:'address',label:'Musterweg 9 <b>1234 Musterhausen</b>',y:c44[0],x:c44[1]}}]})}));
 const frage=async()=>{await ev(()=>{CAD.pkGet().adresse='Musterweg 9';CAD.georef.suchen(false)});await p.waitForFunction(()=>document.querySelectorAll('.gq').length>0,null,{timeout:10000}).catch(()=>{});
  return ev(()=>[...document.querySelectorAll('.gq')].map(e=>e.textContent))};
 let q=await frage();ok(q.length===1&&/liegt auf Parzelle 2044/.test(q[0])&&/steht Parzelle 2046/.test(q[0]),'andere Parzelle an der Adresse: genau eine verständliche Frage '+JSON.stringify(q));
 await p.click('[data-geo="qno:0"]');await p.waitForTimeout(800);L=await lage();
 ok(L.nr==='2046'&&L.pk.parzelle==='2046'&&L.haus.every(q=>inPoly(q,R46)),'«Behalten»: alles bleibt bei Parzelle 2046');
 await ev(()=>{const g=CAD.GEL.G();g.ref=902.8;g.refOk=true;CAD.commit()});/* ±0.00 eines anderen Orts */
 q=await frage();await p.click('[data-geo="qok:0"]');
 await p.waitForFunction(()=>CAD.GEL.G().parzQ&&CAD.GEL.G().parzQ.nr==='2044',null,{timeout:15000}).catch(()=>{});await fertig('C');L=await lage();
 ok(L.nr==='2044'&&L.pk.parzelle==='2044'&&L.pk.egrid==='CH000000002044'&&L.parzLV.every(q=>R44.some(r=>Math.hypot(r[0]-q[0],r[1]-q[1])<0.002)),'«Übernehmen»: Parzelle 2044 mit Nummer und EGRID');
 ok(L.haus.every(q=>inPoly(q,R44))&&!L.nb.includes('2044')&&L.nb.includes('2046'),'«Übernehmen»: Gebäude auf 2044, Nachbarn neu – kein Gemisch '+JSON.stringify(L.nb));
 {const r=await ev(()=>{const g=CAD.GEL.G();return{ref:g.ref,zr:g.dtm&&g.dtm.zr,msg:CAD.umgebung.msg}});ok(r.ref<600&&/passt nicht zum Gelände/.test(r.msg),'±0.00 vom alten Ort (902.80) neu aus dem Terrain, mit Hinweis '+JSON.stringify(r))}
 await p.click('#geoDlg [data-geo="zu"]').catch(()=>{});
 await p.unroute(u=>/SearchServer/.test(u.href)&&/origins=address/.test(u.href)).catch(()=>{})}
// 9) ohne Netz: klare Meldung
await p.unroute('https://api3.geo.admin.ch/**');await p.route('https://api3.geo.admin.ch/**',r=>r.abort());
await cmd('parzelle laden');await p.waitForFunction(()=>!CAD.parzelle.busy,null,{timeout:15000});
ok(await ev(()=>/nicht erreichbar/.test(CAD.parzelle.msg)&&CAD.GEL.G().parzQ.nr==='2044'),'ohne Netz: Meldung, Parzelle bleibt');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource|ERR_FAILED/.test(errs[i]))errs.splice(i,1);
console.log('Abfragen',JSON.stringify(calls));
if(fehler.length){console.log('FEHLER gesamt',fehler);errs.push(...fehler.map(f=>'FEHLER: '+f))}
console.log('errs',errs);await zu()})();
