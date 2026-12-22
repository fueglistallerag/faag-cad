// Situation wie der Katasterplan (Christian 21.12.2026): Parzellen und Gebäude aus der amtlichen Vermessung (geodienste.ch av_0),
// übrige Gebäudeteile gestrichelt, Grundstücksfläche = Grundbuchfläche; Fassadenhöhe mit Attika je Fassade (IVHB 5.2, BauV § 25);
// AZ: Garage und Loggia nicht angerechnet (BauV § 32), Minergie-P aus der BAUZENTRO-Vorkalkulation.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
const E=2600000,N=1200000,R=(x0,y0,x1,y1)=>[[[E+x0,N+y0],[E+x1,N+y0],[E+x1,N+y1],[E+x0,N+y1],[E+x0,N+y0]]];
const F={RESF:[{properties:{Nummer:'1234',EGRIS_EGRID:'CH000000000001',Flaeche:600},geometry:{type:'Polygon',coordinates:R(-15,-12,15.003,8)}},{properties:{Nummer:'1235',EGRIS_EGRID:'CH000000000002',Flaeche:500},geometry:{type:'Polygon',coordinates:R(15.003,-12,40,8)}}],
 LCSF:[{properties:{Art:'Gebaeude',Qualitaet:'AV93',GWR_EGID:'1'},geometry:{type:'Polygon',coordinates:[[[E+20,N-5],[E+30,N-5],[E+30,N+2],[E+26,N+2],[E+26,N+4],[E+20,N+4],[E+20,N-5]]]}},{properties:{Art:'Gartenanlage'},geometry:{type:'Polygon',coordinates:R(16,-10,19,-8)}},{properties:{Art:'Wasserbecken'},geometry:{type:'Polygon',coordinates:R(5,-10,9,-7)}}],
 SOLI:[{properties:{Art:'uebriger_Gebaeudeteil'},geometry:{type:'LineString',coordinates:[[E+30,N-5],[E+32,N-5],[E+32,N-1]]}}],SOSF:[{properties:{Art:'Mauer'},geometry:{type:'Polygon',coordinates:R(-14,-11,-6,-10.7)}}],
 OSNR:[{properties:{Nummer:'1234'},geometry:{type:'Point',coordinates:[E-10,N+5]}}],
 LCOBJ:[{properties:{Typ:'Nummer',Text:'777',Ori:0},geometry:{type:'Point',coordinates:[E+25,N-1]}}],
 HADR:[{properties:{Hausnummer:'5',Strassenname:'Musterstrasse',Ori:90},geometry:{type:'Point',coordinates:[E+22,N+3]}}],
 LOCPOS:[{properties:{Strassenname:'Musterstrasse',Ori:0},geometry:{type:'Point',coordinates:[E,N-14]}}],
 OSBP:[{properties:{Punktzeichen:'Stein'},geometry:{type:'Point',coordinates:[E-15,N-12]}},{properties:{Punktzeichen:'Stein'},geometry:{type:'Point',coordinates:[E+15.003,N+8]}}]};
await p.unroute('https://geodienste.ch/**');
await p.route('https://geodienste.ch/**',r=>{const u=r.request().url(),m=u.match(/TYPENAMES=ms:(\w+)/),t=m&&m[1];const body=/av_0/.test(u)&&F[t]?{type:'FeatureCollection',features:F[t].map(f=>({type:'Feature',...f}))}:{type:'FeatureCollection',features:[]};r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)})});
await ev(([E,N])=>{CAD.geo.set({E,N});const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),cx=Hh.reduce((s,q)=>s+q[0],0)/Hh.length,cy=Hh.reduce((s,q)=>s+q[1],0)/Hh.length;
 g.nr='1234';const a=-(g.rot||0)*Math.PI/180,L=q=>{const d=[q[0]-g.o[0],q[1]-g.o[1]];return[d[0]*Math.cos(a)-d[1]*Math.sin(a),d[0]*Math.sin(a)+d[1]*Math.cos(a)]};g.parz=[[E-15,N-12],[E+15,N-12],[E+15,N+8],[E-15,N+8]].map(L);g.edges=g.parz.map(()=>({t:'n'}));g.edges[1].t='s';CAD.commit()},[E,N]);
await ev(()=>CAD.umgebung.laden({still:true}));await p.waitForTimeout(300);
const s=await ev(()=>{const g=CAD.GEL.G(),a=(g.rot||0)*Math.PI/180,T=q=>[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)];
 const b=g.geb.find(x=>x.src==='AV Bodenbedeckung');return{nGeb:g.geb.length,b:b&&b.poly.map(T),teil:(g.gebT||[]).filter(t=>t.art==='teil').length,arts:(g.gebT||[]).map(t=>t.art).sort().join(','),parz:g.parz.map(T),edges:g.edges.map(e=>e.t),fl:CAD.GEL.parzFl(),src:g.umg&&g.umg.gsrc,av:g.umg&&g.umg.av}});
ok(s.b&&s.b.length===6&&Math.abs(s.b[3][0]-2600026)<1e-6,'Nachbargebäude aus der AV mit echtem Grundriss (6 Ecken, Versatz), nicht als Quadrat');
ok(s.src==='AV (geodienste.ch)'&&s.av&&s.av.q==='AV93','Quelle AV mit Qualität');
ok(s.teil===1,'Übriger Gebäudeteil (Vordach) übernommen');
ok(s.arts==='bb,m,teil,wb','Bodenbedeckung, Pool (Wasserbecken) und Mauer aus der AV übernommen ('+s.arts+')');
ok(await ev(()=>{CAD.renderPlan();const q=s=>!!document.querySelector(s);return q('[data-gebt="wb"],[data-plgebt="wb"]')&&q('[data-gebt="m"],[data-plgebt="m"]')}),'Plan zeigt Pool und Mauer');
ok(Math.max(...s.parz.map(q=>Math.min(Math.abs(q[0]-2599985),Math.abs(q[0]-2600015.003))))<1e-6,'Eigene Parzelle auf die AV-Grenze gesetzt (3 mm korrigiert)');
ok(s.edges.includes('s'),'Grenzart Strasse bleibt erhalten');
ok(s.fl&&s.fl.A===600&&/Grundbuch/.test(s.fl.q),'Grundstücksfläche = Grundbuchfläche 600 m² (nicht gerechnet '+(s.fl&&s.fl.calc&&s.fl.calc.toFixed(2))+')');
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500);
ok(await p.locator('[data-gebt="teil"]').count()===1,'Situation: Vordach gestrichelt gezeichnet');
{const t=await p.evaluate(()=>[...document.querySelectorAll('[data-avtxt]')].map(e=>e.dataset.avtxt+':'+e.textContent));
 ok(t.includes('str:Musterstrasse'),'Situation: Strassenname aus der AV '+t.join(','));ok(t.includes('hnr:5'),'Situation: Hausnummer');ok(t.includes('gnr:777'),'Situation: Gebäudenummer');
 ok(await p.locator('[data-grpt]').count()===2,'Situation: Grenzpunkte');
 const nrp=await p.evaluate(()=>{const g=CAD.GEL.G();return g.nrP?[+g.nrP[0].toFixed(2),+g.nrP[1].toFixed(2)]:null});ok(!!nrp,'Parzellennummer an der amtlichen Stelle '+JSON.stringify(nrp))}
{await p.click('[data-pb="l:EG"]');await p.waitForTimeout(500);
  const r=await ev(()=>{const C=CAD,g=C.GEL.G();const q=s=>document.querySelectorAll(s).length;const a={parz:q('[data-plparz]'),nr:q('[data-plparznr]'),geb:q('[data-plgeb]'),ga:q('[data-galinie]')};
  const P=g.parz,m=[(P[0][0]+P[1][0])/2+0.05,(P[0][1]+P[1][1])/2+0.05];const sp=C.snapPoint(m,{ends:true,faces:true});
  C.inVP=true;const sc=C.scale;C.scale=50;C.renderPlan();const b={parz:q('[data-plparz]'),geb:q('[data-plgeb]'),ga:q('[data-galinie]')};C.inVP=false;C.scale=sc;C.renderPlan();
  const d=sp&&sp.p?Math.abs((P[1][0]-P[0][0])*(sp.p[1]-P[0][1])-(P[1][1]-P[0][1])*(sp.p[0]-P[0][0]))/Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]):null;return{a,b,d}});
 ok(r.a.parz===1&&r.a.nr===1&&r.a.geb>0&&r.a.ga>0,'Grundriss EG: Parzelle mit Nummer, Gebäude und Grenzabstand wie in der Situation '+JSON.stringify(r.a));
 ok(r.b.parz===1&&r.b.geb===0&&r.b.ga===0,'Planblatt Werkplan EG: nur die Parzellengrenze '+JSON.stringify(r.b));
 ok(r.d!=null&&r.d<0.005,'Fang auf der Parzellengrenze im Grundriss ('+r.d+')');
 // Mass Haus–Grenze eintippen: Grenze bleibt fest, das ganze Haus verschiebt sich (auch wenn der Pin an der Grenze das bewegliche Ende zeigt)
 const mg=await ev(()=>{const C=CAD,g=C.GEL.G(),P=g.parz;C.joints();const H=C.GEL.footHull();let best=null;
  for(const v of H)for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],u=[b[0]-a[0],b[1]-a[1]],L2=u[0]*u[0]+u[1]*u[1],t=Math.max(0,Math.min(1,((v[0]-a[0])*u[0]+(v[1]-a[1])*u[1])/L2)),f=[a[0]+u[0]*t,a[1]+u[1]*t],d=Math.hypot(v[0]-f[0],v[1]-f[1]);if(!best||d<best.d)best={v,f,d,i}}
  // Wandpunkt: Mitte der Aussenwand an dieser Ecke gibt es nicht immer – Hilfsmass von der Wandfläche: Punkt auf der Hülle
  const w=C.M.walls.find(w=>w.lv===C.M.cur&&C.aussenmass.wallAtPt?C.aussenmass.wallAtPt(best.v,[best.f[0]-best.v[0],best.f[1]-best.v[1]].map(x=>x/(best.d||1)),C.M.cur):false);
  const o0=[...g.o],d0=best.d,E={art:'seg',A:best.v,B:best.f,mi:1,noOpen:true};C.aussenmass.apply(E,d0+1);
  const P2=g.parz,a=P2[best.i],b=P2[(best.i+1)%P2.length],u=[b[0]-a[0],b[1]-a[1]],v=best.v,d1=Math.abs(u[0]*(v[1]-a[1])-u[1]*(v[0]-a[0]))/Math.hypot(u[0],u[1]);
  const ans=document.querySelector('#ans').textContent;C.undo();return{w:!!w,d0,d1,ans,lv:Math.hypot(g.o[0]-o0[0],g.o[1]-o0[1])}});console.log('MassGrenze',JSON.stringify(mg));
 ok(Math.abs(mg.d1-(mg.d0+1))<0.01&&/Haus ist verschoben/.test(mg.ans),'Mass Haus–Grenze eingetippt: Haus verschoben, Grenze fest ('+mg.d0.toFixed(2)+' → '+mg.d1.toFixed(2)+')');
 await p.click('[data-pb="sit:A"]');await p.waitForTimeout(500)}

const pr=await p.locator('#props').innerText();ok(/amtliche Vermessung/.test(pr)&&/600\.00 m²/.test(pr),'Panel: Quelle amtliche Vermessung, Fläche 600.00 m²');
ok(await p.locator('#props [data-ga="m:parz"]').isVisible()===false,'Panel: «Parzelle zeichnen» eingeklappt');
// Fassadenhöhe mit Attika
const fh=await ev(()=>{const C=CAD;const mk=at=>{const M=C.blank();M.levels=[{id:'EG',name:'Erdgeschoss',z:0,h:3},{id:'OG',name:'1. Obergeschoss',z:3,h:3},{id:'AT',name:'Attikageschoss',z:6,h:3}];M.cur='EG';
 C.setModel(M);C.M.roof={...C.ROOFDEF,typ:'flach'};const rect=(lv,x0,y0,x1,y1)=>{C.addWall(lv,[x0,y0],[x1,y0],'AW36');C.addWall(lv,[x1,y0],[x1,y1],'AW36');C.addWall(lv,[x1,y1],[x0,y1],'AW36');C.addWall(lv,[x0,y1],[x0,y0],'AW36')};
 rect('EG',0,0,20,12);rect('OG',0,0,20,12);rect('AT',...at);const g=C.GEL.G();g.ref=450;g.mass='gew';g.parz=[[-5,-8],[25,-8],[25,18],[-5,18]];g.tp.gew=[];for(let x=-10;x<=30;x+=5)for(let y=-12;y<=22;y+=4)g.tp.gew.push([x,y,450]);C.commit();
 const h=C.GEL.hoehen();return{fh:h.fh.h,gh:h.gh.h}};const r=mk([4,4,14,8.5]);C.M.gelaender=C.M.gelaender||[];C.M.gelaender.push({id:'GL1',lv:'AT',a:[0.2,11.82],b:[19.8,11.82],art:'stak'});C.commit();const gl=C.GEL.hoehen().fh.h;const bb=mk([3,0,13.5,8]);const g=C.GEL.G();g.bno.gem='4080_villmergen';g.bno.zone='WI';g.bno.fh='';g.bno.gh='';C.commit();const mx=C.GEL.bnoMax(C.GEL.hoehen()).fh;return{b:bb,r,gl,mx}});
ok(fh.r.fh<6.2&&fh.r.gh>9,'Attika ringsum zurückversetzt: Fassadenhöhe bis OG ('+fh.r.fh.toFixed(2)+'), Gesamthöhe mit Attika ('+fh.r.gh.toFixed(2)+')');
ok(fh.gl>fh.r.fh+0.5,'Geländer auf der Terrasse am Fassadenrand: Fassadenhöhe bis OK Geländer ('+fh.gl.toFixed(2)+', BNR Rz 208)');
ok(fh.mx===11.5,'Villmergen: Attika an der Fassadenlinie, Terrain flach → Fassadenhöhe max. 8.50 + 3 m = '+fh.mx+' (BNO § 7 Fussnote)');
ok(Math.abs(fh.b.fh-fh.b.gh)<0.01,'Attika auf einer Seite bündig: dort zählt die Attika zur Fassadenhöhe ('+fh.b.fh.toFixed(2)+')');
// AZ: Garage, Loggia nicht angerechnet; Minergie aus BAUZENTRO
const az=await ev(()=>{const C=CAD;C.addRoom('EG',[[.2,.2],[6,.2],[6,6],[.2,6]],'Garage','Abstellen','IW15');C.addRoom('OG',[[.2,.2],[4,.2],[4,3],[.2,3]],'Loggia','Wohnen','IW15');C.commit();
 const r=C.NW.azCalc(),nm=r.rows.flatMap(x=>x.g.abz.map(a=>a.name));return{nm,sum:r.sum}});
ok(az.nm.includes('Garage')&&az.nm.includes('Loggia'),'AZ: Garage und Loggia als nicht angerechnet abgezogen');
await ev(()=>{window.BZ_SERVER={benutzer:{name:'Test',kuerzel:'TP'}};window.BZ_BRUECKE={projekt:async()=>({name:'Muster',nummer:'999',ort:'Musterhausen',plz:'1234',parzelle:'',vorkalkulation:{minergieP:'ja',grundstueckflaeche:600,az:.45}})}});
await p.fill('#cmd','projekt aus bauzentro');await p.click('#go');await p.waitForTimeout(800);
const mi=await ev(()=>({m:CAD.NW.S().boni.minergie,q:CAD.NW.S().boniQ}));ok(mi.m===true&&/Vorkalkulation/.test(mi.q),'Minergie-P aus der BAUZENTRO-Vorkalkulation übernommen');
await ev(()=>{const g=CAD.GEL.G();g.parzAV={fl:525};CAD.commit();CAD.M.pruef={gem:'villmergen',zone:'WI',typ:'efh'};CAD.NW.S().vkFl=524;CAD.NW.openNW('az.EG')});await p.waitForTimeout(500);
const az2=await ev(()=>{const r=CAD.NW.azCalc();return{zul:r.zul,pa:r.pa&&r.pa.A,bon:r.bon,vk:!!document.querySelector('[data-vkfl]'),mi:!!document.querySelector('[data-minergie="bz"]')}});
ok(az2.pa===525&&Math.abs(az2.bon-0.10)<1e-9&&az2.vk&&az2.mi,'AZ: Grundbuchfläche 525 m², Bonus 10 % ('+JSON.stringify(az2)+')');
{const bz=await ev(()=>{const C=CAD;const r1=C.bzZonen({gemeinde:'Villmergen',stand:'BNO 2022',zonen:[{code:'W1',az:0.5,fh:9,gh:12,gk:4.5,gg:null,ga:null,es:'II'},{code:'W3',az:0.9,fh:14,gh:17,gk:6,gg:8,es:'II'}]},'4080');
 C.M.pruef={gem:'villmergen',zone:'WI',typ:'efh'};const a=C.NW.azCalc();const L=C.GEL.BNO['4080_villmergen'];
 const r2=C.bzZonen({gemeinde:'Musterhausen',zonen:[{code:'W2',az:0.6,fh:10,gh:13,gk:5,gg:7}]},'9999');const T=C.GEL.BNO['bz_9999'];
 return{r1,az:a.az,wi:L.z.WI,at:L.z.WI.fhAt,neu:!!L.z.W3,n3:L.z.W3&&L.z.W3.n,r2,t:T&&T.z.W2,src:C.bauzone.bz&&C.bauzone.bz.q}});
 ok(bz.r1&&bz.az===0.5,'Zonenwerte aus BAUZENTRO: AZ WI 0.50 statt 0.45 ('+bz.az+')');
 ok(bz.wi.fh===9&&bz.wi.gh===12&&bz.wi.gak===4.5&&bz.wi.gag===4.5,'Zonenwerte aus BAUZENTRO: FH/GH/Grenzabstand übernommen '+JSON.stringify(bz.wi));
 ok(bz.at===3,'Zusatz der CAD-Tabelle bleibt (Villmergen § 7 Fussnote)');
 ok(bz.neu&&bz.n3==='Wohnzone 3','neue Zone aus BAUZENTRO ergänzt ('+bz.n3+')');
 ok(bz.r2&&bz.t&&bz.t.gak===5&&bz.t.gag===7,'Gemeinde ohne CAD-Tabelle kommt aus BAUZENTRO');ok(/Akquise/.test(bz.src||''),'Quelle angegeben: '+bz.src)}
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})();
