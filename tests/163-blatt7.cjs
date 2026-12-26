// Nachweisblätter Baugesuch sauber (mod/blatt7.js, Christian 21.12.2026):
// 1. AZ- und Kubisch-Blatt ohne Parzellen, Höhenlinien, Geometer-/Umgebungsdaten, Gewässer, Schnittmarken (nur Gebäude und Flächen).
// 2. Festes Raster: Geschosse in einer Reihe (unten → oben), Schnitte darunter, gleicher Massstab, Titel direkt unter der Zeichnung,
//    alles im Blattrand, links der Tabellen, nichts überlappt.
// 3. Baugespann: Untergrund je Profilstange Standard «Wiese», «Belag» auf einem Sitzplatz, von Hand umstellbar (Klick auf den Punkt).
// Szenario wie Test 139: Parzelle (Attrappe), Umgebung, Geometerplan mit Höhenlinien, dazu ein Gewässerraum über die Parzelle.
const {oeffnen}=require('./hilfe.cjs');const path=require('path');
const GEN=require('./fixtures/parzelle.gen.cjs');const FX=GEN.json();
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
const inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
async function szenario(p){const ev=(f,a)=>p.evaluate(f,a);
const route=async r=>{const u=new URL(r.request().url()),pa=u.pathname,L=(u.searchParams.get('layers')||'').replace('all:','');let b={results:[]};
 if(/SearchServer/.test(pa)){const o=u.searchParams.get('origins'),t=(u.searchParams.get('searchText')||'').toLowerCase();
  if(o==='parcel'){const P=FX.parzellen.filter(x=>{const a=x.attributes;return t.includes(a.egris_egrid.toLowerCase())||(new RegExp('(^|\\s)'+a.number+'($|\\s)').test(t)&&(/musterhausen/.test(t)||!/[a-z]{4}/.test(t)))});
   b={results:P.map(x=>{const R=x.geometry.coordinates[0].slice(0,-1),c=R.reduce((s,q)=>[s[0]+q[0]/R.length,s[1]+q[1]/R.length],[0,0]);return{attrs:{origin:'parcel',label:'<b>Musterhausen</b> '+x.attributes.number,detail:'musterhausen '+x.attributes.number+' 4999 '+x.attributes.egris_egrid.toLowerCase(),x:c[1],y:c[0]}}})}}}
 else if(/identify/.test(pa)){const pt=u.searchParams.get('geometryType')==='esriGeometryPoint';
  if(/gemeinde/.test(L))b={results:[FX.gemeinde]};
  else if(/cadastralwebmap/.test(L)){if(pt){const g=u.searchParams.get('geometry').split(',').map(Number);b={results:FX.parzellen.filter(x=>inPoly(g,x.geometry.coordinates[0]))}}else b={results:FX.parzellen}}
  else if(/swissbuildings3d_3_0/.test(L))b={results:FX.gebaeude};
  else if(/swisstlm3d-strassen/.test(L))b={results:FX.strassen}}
 else if(/profile/.test(pa)){const g=JSON.parse(u.searchParams.get('geom')),n=+u.searchParams.get('nb_points')||20,[A,B]=g.coordinates;b=[];
  for(let i=0;i<n;i++){const t=i/(n-1),E=A[0]+(B[0]-A[0])*t,N=A[1]+(B[1]-A[1])*t;b.push({dist:t,alts:{DTM2:+GEN.Z(E,N).toFixed(2)},easting:E,northing:N})}}
 else if(/height/.test(pa))b={height:String(GEN.Z(+u.searchParams.get('easting'),+u.searchParams.get('northing')).toFixed(2))};
 r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(b)})};
await p.route('https://api3.geo.admin.ch/**',route);
await ev(()=>{window.BZ_SERVER={benutzer:{name:'Test Person',kuerzel:'TP'}};window.BZ_BRUECKE={projekt:async()=>({name:'Neubau Muster',nummer:'999',adresse:'Musterstrasse 5',plz:'1234',ort:'Musterhausen',parzelle:'2045',bfs:'4999'})}});
await p.fill('#cmd','projekt aus bauzentro');await p.click('#go');
await p.waitForFunction(()=>!CAD.parzelle.busy&&CAD.GEL.G().parzQ&&CAD.GEL.G().umg&&!CAD.umgebung.busy,null,{timeout:15000});
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
{const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-pz="geometer"]')]);await f.setFiles(path.join(__dirname,'fixtures','parzelle-geometer.dxf'))}
await p.waitForFunction(()=>{const X=CAD.GEL.G().geoPkt;return X&&X.drin},null,{timeout:20000});
// Gewässerraum über die ganze Parzelle (wie im Bild: blau schraffiert)
await ev(()=>{const g=CAD.GEL.G(),P=g.parzLV||[];if(!P.length)return;const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]),x0=Math.min(...xs)-30,x1=Math.max(...xs)+30,y0=Math.min(...ys)-30,y1=Math.max(...ys)+30;
 g.npl={key:'x',am:'1.1.2026',gn:[],ue:[{n:'Gewässerraum',kt:'Gewässerraum',R:[[x0,y0],[x0+20,y0],[x1,y1],[x1-20,y1]]}],ul:[],zone:null};CAD.commit()});
}

const WEG='[data-dtmhl],[data-ul3],[data-ul],[data-geokote],[data-geohp],[data-grenzpkt],[data-bauzone],[data-gewraum],[data-galinie],[data-sec],[data-luftbild],[data-kataster]';
// Nachweis-Ansicht öffnen wie im Büro: links den Nachweis (ein Blatt) wählen, dann die Ansicht auf dem Blatt doppelklicken
const nwAns=async(p,v)=>{const art=v.split('.')[0],k={az:'az',azsit:'az',ga:'ga',kub:'kub',kubs:'kub',hang:'hang',hangsit:'hang',bg:'bg',bga:'bg'}[art];
 if(!(await p.evaluate(k=>CAD.sheets().some(s=>s.nw===k),k))){await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1200)}
 await p.click(`[data-pb="nwp:${k}"]`);await p.waitForTimeout(700);
 const i=await p.evaluate(v=>CAD.shCur().vps.findIndex(q=>q.v==='nw:'+v),v);if(i<0)throw new Error('Ansicht nicht auf dem Blatt: '+v);
 const b=await p.locator(`#svg [data-vp="${i}"]`).first().boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(700)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
await szenario(p);
{const x=await p.$('[data-grb="x"]');if(x)await x.click();await p.waitForTimeout(200)}
// Hintergrund ist im normalen Grundriss da (sonst prüft der Test nichts)
await p.click('[data-pb="l:EG"]').catch(()=>ev(()=>CAD.setView('plan')));await p.waitForTimeout(500);
let r=await ev(W=>({n:document.querySelectorAll('#svg '+W.split(',').join(',#svg ')).length,hl:document.querySelectorAll('#svg [data-dtmhl],#svg [data-ul3]').length,vm:CAD.viewMode}),WEG);
console.log(JSON.stringify(r));ok(r.hl>0,'Grundriss EG zeigt Geometerplan/Höhenlinien ('+r.n+' Hintergrund-Elemente)');
// Nachweispläne per Klick
await p.click('[data-pb="nwall:"]');await p.waitForTimeout(2500);
for(const k of ['az','kub']){
 await ev(k=>{const S=CAD.sheets().find(s=>s.nw===k);CAD.M.curSheet=S.id;CAD.LPV.fit=true;CAD.renderPlan()},k);await p.waitForTimeout(600);
 r=await ev(([k,W])=>{const S=CAD.sheets().find(s=>s.nw===k),[Wd,Hd]=CAD.shDim(S),sv=document.querySelector('#svg');
  const bg=sv.querySelectorAll(W.split(',').map(s=>'[data-vp] '+s).join(',')).length;
  const B=S.vps.map((vp,i)=>{const R=CAD.renderVP(vp);const tt=sv.querySelector(`[data-tx="vp:${i}:tt"]`);return{v:vp.v,sc:vp.sc,x0:vp.x-R.w/2,x1:vp.x+R.w/2,y0:vp.y-R.h/2,y1:vp.y+R.h/2,w:R.w,h:R.h,ty:tt?+tt.getAttribute('y'):null,tx:tt?+tt.getAttribute('x'):null}});
  // Ausdehnung des Grundrisses gegen das Gebäude (Rahmen eng um die Zeichnung)
  const lv=CAD.M.levels.map(l=>{const e=CAD.extents(l.id);return e?[l.id,e[2]-e[0],e[3]-e[1]]:null}).filter(Boolean);
  return{fmt:S.fmt,W:Wd,H:Hd,bg,B,lv,z:CAD.M.levels.map(l=>[l.id,l.z])}},[k,WEG]);
 console.log(k,JSON.stringify({fmt:r.fmt,bg:r.bg,B:r.B.map(b=>[b.v,b.sc,+b.x0.toFixed(1),+b.y0.toFixed(1),+b.w.toFixed(1),+b.h.toFixed(1)])}));
 ok(r.bg===0,k+': keine Parzellen-/Höhenlinien-/Geometer-/Gewässer-Elemente und keine Schnittmarken in den Ansichten');
 const gr=r.B.filter(b=>/^nw:(az|kub)\./.test(b.v));
 ok(gr.every(b=>{const L=r.lv.find(q=>'nw:'+k+'.'+q[0]===b.v);return L&&b.w<=L[1]*1000/200+40&&b.h<=L[2]*1000/200+45}),k+': Rahmen der Geschoss-Ansichten eng um das Gebäude (mit Massketten)');
 ok(r.B.every(b=>b.x0>=21&&b.y0>=11&&b.x1<=r.W-205&&b.ty!=null&&b.ty+7<=r.H-11),k+': alle Ansichten und Titel innerhalb des Blattrands, links der Tabellenspalte ('+r.fmt+')');
 let ov=0;for(let i=0;i<r.B.length;i++)for(let j=i+1;j<r.B.length;j++){const a=r.B[i],b=r.B[j],ay1=a.ty+7,by1=b.ty+7;if(a.x0<b.x1&&b.x0<a.x1&&a.y0<by1&&b.y0<ay1)ov++}
 ok(ov===0,k+': keine Ansicht überlappt eine andere (mit Titel)');
 ok(r.B.every(b=>b.ty>b.y1&&b.ty-b.y1<=9&&Math.abs(b.tx-b.x0)<.5),k+': Titel direkt unter der jeweiligen Zeichnung, links bündig');
 const zs=gr.map(b=>r.z.find(q=>b.v.endsWith('.'+q[0]))[1]);
 ok(gr.length>=2&&zs.every((z,i)=>i===0||z>zs[i-1])&&gr.every((b,i)=>i===0||b.x0>gr[i-1].x0)&&new Set(gr.map(b=>Math.round(b.y1))).size===1,k+': Geschosse in einer Reihe von unten nach oben, unten bündig');
 ok(new Set(gr.map(b=>b.sc)).size===1,k+': Geschosse im gleichen Massstab 1:'+gr[0].sc);
 if(k==='kub'){const s=r.B.filter(b=>/kubs/.test(b.v));ok(s.length&&s.every(b=>b.y0>Math.max(...gr.map(g=>g.ty))),'kub: Schnitte unter den Geschossen')}
 await require('fs').promises.writeFile('/tmp/blatt7-'+k+'.svg',await ev(()=>CAD.sheetMarkup()));
 await p.screenshot({path:'/tmp/blatt7-'+k+'.png'});
}
// Nachweis-Ansicht am Bildschirm: auch hier kein Hintergrund (1:100 und 1:50)
await nwAns(p,'az.EG');await p.waitForTimeout(600);
for(const s of ['100','50']){await p.click(`#ssel [data-s="${s}"]`);await p.waitForTimeout(400);
 r=await ev(W=>({bg:document.querySelectorAll('#svg '+W.split(',').join(',#svg ')).length,cap:(document.querySelector('#svg [data-nwcap]')||{}).textContent||'',nw:!!document.querySelector('#svg [data-nw="az"]')}),WEG);
 ok(r.nw&&r.bg===0&&/aGF/.test(r.cap),'AZ Erdgeschoss am Bildschirm 1:'+s+': Fläche, Angabe «'+r.cap+'», kein Hintergrund');await p.screenshot({path:'/tmp/blatt7-az-1-'+s+'.png'})}
// 3) Baugespann: Standard Wiese
r=await ev(()=>CAD.NW.bgCalc().pts.map(x=>[x.nr,x.unter,x.zeigt]));console.log(JSON.stringify(r));
ok(r.length>=4&&r.every(x=>x[1]==='Wiese'),'Baugespann: alle Profilstangen stehen auf «Wiese» (Standard)');
ok(r.every(x=>x[2]&&!/^(Belag|Dach)$/.test(x[2])),'«zeigt» nennt die Höhe (Traufe/First/OK Dach), nicht den Untergrund');
// Sitzplatz an der Ecke 01 im EG → Belag (aus dem Modell)
await ev(()=>{const x=CAD.NW.bgCalc().pts[0],q=x.p;CAD.addRoom('EG',[[q[0]-.05,q[1]-.05],[q[0]+3,q[1]-.05],[q[0]+3,q[1]-3],[q[0]-.05,q[1]-3]],'Sitzplatz','Aussen','IW15');CAD.commit()});
r=await ev(()=>CAD.NW.bgCalc().pts.map(x=>x.unter));ok(r[0]==='Belag'&&r.slice(1).every(u=>u==='Wiese'),'Sitzplatz an der Stange 01 → «Belag», übrige «Wiese» ('+r.join(',')+')');
// Baugespann-Grundriss: Punkt 02 anklicken → Belag (von Hand), Beschriftung folgt
await nwAns(p,'bg.A');await p.waitForTimeout(600);
const pt=async nr=>{const b=await p.locator(`#svg [data-nwpkt="${nr}"] circle`).boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
let q=await pt('02');await p.mouse.click(q[0],q[1]);await p.waitForTimeout(400);
r=await ev(()=>({u:CAD.NW.bgCalc().pts[1].unter,h:CAD.NW.bgCalc().pts[1].unterHand,lab:document.querySelector('#svg [data-nwpkt="02"] [data-nwunter]').textContent}));
ok(r.u==='Belag'&&r.h&&/02 Belag/.test(r.lab),'Klick auf Punkt 02: steht auf «Belag» (von Hand), Beschriftung «'+r.lab+'»');
q=await pt('02');await p.mouse.click(q[0],q[1]);await p.waitForTimeout(400);
r=await ev(()=>CAD.NW.bgCalc().pts[1].unter);ok(r==='Dach','nochmals klicken: «Dach»');
// Liste rechts: zurück auf automatisch
await p.selectOption('#props [data-bgu="02"]','');await p.waitForTimeout(400);
r=await ev(()=>({u:CAD.NW.bgCalc().pts[1].unter,h:CAD.NW.bgCalc().pts[1].unterHand}));ok(r.u==='Wiese'&&!r.h,'Liste rechts: Punkt 02 wieder automatisch «Wiese»');
// Blatt Baugespann: Tabelle «steht auf»
await p.click('[data-pb="nwall:"]');await p.waitForTimeout(1500);
r=await ev(()=>{const S=CAD.sheets().find(s=>s.nw==='bg');CAD.M.curSheet=S.id;CAD.renderPlan();return document.querySelector('#svg [data-nwblatt]').textContent});
ok(/steht auf/.test(r)&&/Wiese/.test(r)&&/Belag/.test(r),'Blatt Baugespann: Tabelle mit «steht auf» Wiese/Belag');
// Ergebnisbild: AZ-Blatt
await ev(()=>{const S=CAD.sheets().find(s=>s.nw==='az');CAD.M.curSheet=S.id;CAD.LPV.fit=true;CAD.renderPlan()});await p.waitForTimeout(500);
await p.screenshot({path:'/tmp/blatt7-ergebnis.png'});
console.log('errs',errs.concat(fehler));await zu();if(errs.length)process.exitCode=1})();
