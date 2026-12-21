// Luftbild (swisstopo) aus der Statusleiste, Bäume der Umgebung (BAFU Lebensraumkarte) in Situation und 3D,
// fremde DWG/DXF der Fachplaner: Georeferenz prüfen und lagerichtig setzen (mod:luftbild, mod:dwgimport).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
const E=2662500,N=1246500;
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
let wms=[],baum=0;
p.on('request',r=>{if(r.url().startsWith('https://wms.geo.admin.ch/'))wms.push(r.url())});
await p.route('https://api3.geo.admin.ch/**',r=>{const u=r.request().url();let res=[];
 if(/lebensraumkarte-schweiz_gehoelze/.test(u)){baum++;const sq=(e,n,s)=>[[e-s,n-s],[e+s,n-s],[e+s,n+s],[e-s,n+s],[e-s,n-s]];
  res=[{type:'Feature',properties:{typoch_de:'6000 Einzelbaum',crown_area:50,max_hght:12,evergreen_de:'Nein'},geometry:{type:'Polygon',coordinates:[sq(E+18,N+5,3.5)]}},
   {type:'Feature',properties:{typoch_de:'6000 Einzelbaum',crown_area:20,max_hght:15,evergreen_de:'Ja'},geometry:{type:'Polygon',coordinates:[sq(E-20,N-12,2.2)]}},
   {type:'Feature',properties:{typoch_de:'6100 Gebüsch',crown_area:4,max_hght:1,evergreen_de:'Nein'},geometry:{type:'Polygon',coordinates:[sq(E,N+30,1)]}}]}
 r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({results:res})})});
// Projekt an LV95 setzen, Parzelle 30 × 30 m um das Haus
await ev(([E,N])=>{CAD.geo.set({E,N});const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),xs=Hh.map(q=>q[0]),ys=Hh.map(q=>q[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 g.parz=[[cx-15,cy-15],[cx+15,cy-15],[cx+15,cy+15],[cx-15,cy+15]];g.edges=g.parz.map(()=>({t:'n'}));CAD.commit()},[E,N]);
await p.click('[data-pb="sit:A"]');await p.waitForFunction(()=>CAD.GEL.G().baeume&&CAD.GEL.G().baeume.L.length,null,{timeout:8000}).catch(()=>{});
const b0=await ev(()=>{const g=CAD.GEL.G();return g.baeume&&{n:g.baeume.L.length,ev:g.baeume.L.map(t=>t.ev),h:g.baeume.L.map(t=>t.h)}});
ok(baum>=1&&b0&&b0.n===2&&b0.ev.join()==='false,true','Bäume von selbst geladen (2 Bäume, Gebüsch unter 1.5 m weggelassen, immergrün erkannt)');
// Statusleiste: Knopf «Luftbild», aus
ok(await p.locator('#stbar [data-luft]').count()===1,'Knopf «Luftbild» in der Statusleiste');
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
let s=await ev(()=>({lb:document.querySelectorAll('[data-luftbild]').length,bm:(document.querySelector('[data-baeume]')||{}).dataset}));
ok(s.lb===0&&!s.bm,'Situation ohne Luftbild: keine Bäume (nur AV-Inhalt wie der Katasterplan)');
await p.click('#stbar [data-luft]');await p.waitForTimeout(600);
s=await ev(()=>{const i=document.querySelector('[data-luftbild="sit"]');return i&&{href:i.getAttribute('href'),tr:i.getAttribute('transform'),cl:i.getAttribute('class'),on:document.querySelector('#stbar [data-luft]').classList.contains('on'),ls:localStorage.getItem('bzcad-luftbild')}});
const bb=s&&(new URL(s.href)).searchParams.get('BBOX').split(',').map(Number);
ok(s&&s.on&&s.ls==='1'&&/LAYERS=ch\.swisstopo\.swissimage/.test(s.href)&&/CRS=EPSG:2056/.test(s.href),'Klick: Luftbild SWISSIMAGE in LV95 eingeblendet, Knopf an, gemerkt');
ok(bb&&bb[0]<E-100&&bb[2]>E+100&&bb[1]<N-100&&bb[3]>N+100&&bb.every(v=>v%10===0)&&bb[2]-bb[0]<260,'Ausschnitt Parzelle + 100 m, auf 10 m gerundet: '+bb);
ok(s&&s.cl==='hint'&&wms.length>=1,'Luftbild nur am Bildschirm (Klasse hint), Bild angefragt');
ok(await ev(()=>{const b=document.querySelector('[data-baeume]');return b&&b.dataset.baeume==='2'}),'Mit Luftbild: Bäume als Kronenkreise in der Situation');
// Lage: Ecke links oben des Bildes = LV95 (BBOX E0/N1) am Bildschirm
const lg=await ev(bb=>{const i=document.querySelector('[data-luftbild="sit"]'),m=i.getAttribute('transform').match(/-?[\d.]+/g).map(Number),g=CAD.GEL.G(),a=(g.rot||0)*Math.PI/180,
  loc=[(bb[0]-g.o[0])*Math.cos(-a)-(bb[3]-g.o[1])*Math.sin(-a),(bb[0]-g.o[0])*Math.sin(-a)+(bb[3]-g.o[1])*Math.cos(-a)],w=CAD.W2S(loc);return[m[4]-w[0],m[5]-w[1]]},bb);
ok(Math.hypot(lg[0],lg[1])<0.5,'Luftbild lagerichtig unter der Situation');
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/luftbild-sit.png'});
// Grundriss EG: Luftbild schwächer darunter
await p.click('[data-pb="l:EG"]').catch(()=>{});await p.waitForTimeout(500);
ok(await ev(()=>!!document.querySelector('[data-luftbild="pl"]')),'Grundriss EG: Luftbild darunter');
await ev(()=>CAD.setLevel(CAD.M.levels.find(l=>l.z>1).id));await p.waitForTimeout(300);
ok(await ev(()=>!document.querySelector('[data-luftbild]')),'Obergeschoss: kein Luftbild');
await ev(()=>CAD.setLevel(CAD.M.levels.find(l=>Math.abs(l.z)<.01).id));
// 3D: Bäume mit Stamm und Krone
await ev(()=>(CAD.setView||window.__cad.setView)('d3'));await p.waitForTimeout(800);
const d3=await ev(()=>{const g=CAD.scene.getObjectByName('baeume');return g?{n:g.children.length,kegel:g.children.filter(c=>c.geometry.type==='ConeGeometry').length,kugel:g.children.filter(c=>c.geometry.type==='SphereGeometry').length}:null});
ok(d3&&d3.n===4&&d3.kegel===1&&d3.kugel===1,'3D: 2 Bäume (Laubbaum Kugel, Nadelbaum Kegel) mit Stamm');
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/luftbild-3d.png'});
await ev(()=>(CAD.setView||window.__cad.setView)('plan'));await p.waitForTimeout(300);
// aus
await p.click('#stbar [data-luft]');await p.waitForTimeout(300);
ok(await ev(()=>!document.querySelector('[data-luftbild]')&&localStorage.getItem('bzcad-luftbild')==='0'),'Klick nochmals: Luftbild weg');
// Fremde Pläne: Georeferenz prüfen
const gr=await ev(([E,N])=>{const g=CAD.GEL.G(),f=o=>{const u={dxf:{bb:[0,0,20,10]},s:1,r:0,t:[0,0]};const m=CAD.DWGIMP.georef(u,o);return{m,u}};
 const a=f([E-10,N-5]),b=f([E-10-2e6,N-5-1e6]),c=f([0,0]),d=f([E+20000,N]);return{a:{m:a.m,t:a.u.t,s:a.u.s,lage:a.u.geo.lage},b:{m:b.m,t:b.u.t},c:c.m,d:{m:d.m,lage:d.u.geo.lage},rot:g.rot||0}},[E,N]);
ok(/Georeferenziert \(LV95\)/.test(gr.a.m)&&gr.a.lage===1&&Math.abs(gr.a.t[0]+10)<1e-6&&Math.abs(gr.a.t[1]+5)<1e-6,'Fachplaner-Plan in LV95: lagerichtig unter das Projekt gesetzt');
ok(/LV03/.test(gr.b.m)&&Math.abs(gr.b.t[0]+10)<1e-6,'Plan in LV03: auf LV95 umgerechnet, mit Hinweis Genauigkeit');
ok(/Nicht georeferenziert/.test(gr.c),'Plan mit lokalen Koordinaten: Hinweis «nicht georeferenziert»');
ok(/Achtung.*20\.0 km/.test(gr.d.m)&&!gr.d.lage,'LV95-Koordinaten 20 km daneben: Warnung, nicht gesetzt');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource|ERR_FAILED/.test(errs[i]))errs.splice(i,1);
if(fehler.length){console.log('FEHLER gesamt',fehler);errs.push(...fehler.map(f=>'FEHLER: '+f))}
console.log('errs',errs);await zu()})();
