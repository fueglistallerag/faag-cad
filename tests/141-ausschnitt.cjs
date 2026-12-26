// Geometerplan und Projekt zusammensetzen (mod:ausschnitt) und Zone/Grenzabstand/Gewässerraum (mod:bauzone).
// Erfundener Geometerplan in LV95: 20 × 20 Parzellen à 30 × 30 m (600 m), Nummern 3000…3399, Parzelle 3210 aus den Projektdaten.
// Nutzungsplanung (geodienste.ch) als Attrappe: Wohnzone II über allem, Gewässerraum am Ostrand der Parzelle 3210, Hochwasserzone.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs'),path=require('path'),os=require('os');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
const E0=2655000,N0=1245000,S=30,NX=20;
const nrAt=(i,j)=>String(3000+j*NX+i);
const ringAt=(i,j)=>[[E0+i*S,N0+j*S],[E0+(i+1)*S,N0+j*S],[E0+(i+1)*S,N0+(j+1)*S],[E0+i*S,N0+(j+1)*S]];
// Parzelle 3210: j=10, i=10 → E0+300…330, N0+300…330
const ZI=10,ZJ=10,ZR=ringAt(ZI,ZJ),ZM=[E0+315,N0+315];
function dxf(){const o=['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES'];
 const pl=(l,P,c)=>{o.push('0','LWPOLYLINE','8',l,'90',String(P.length),'70',c?'1':'0');for(const p of P)o.push('10',p[0].toFixed(3),'20',p[1].toFixed(3))};
 const tx=(l,p,s,h)=>o.push('0','TEXT','8',l,'10',p[0].toFixed(3),'20',p[1].toFixed(3),'40',String(h||1),'1',s);
 for(let j=0;j<NX;j++)for(let i=0;i<NX;i++){pl('01611',ringAt(i,j),1);tx('01619',[E0+i*S+13,N0+j*S+14],nrAt(i,j),2)}
 for(let j=0;j<NX;j+=3)for(let i=0;i<NX;i+=3)pl('01211',[[E0+i*S+8,N0+j*S+8],[E0+i*S+20,N0+j*S+8],[E0+i*S+20,N0+j*S+18],[E0+i*S+8,N0+j*S+18]],1);
 o.push('0','ENDSEC','0','EOF');return o.join('\n')}
const F=path.join(os.tmpdir(),'ausschnitt-geometer.dxf');fs.writeFileSync(F,dxf());
const GEW=[[E0+324,N0+280],[E0+360,N0+280],[E0+360,N0+350],[E0+324,N0+350]];// 6 m in die Parzelle 3210
const HWZ=[[E0+280,N0+280],[E0+300,N0+280],[E0+300,N0+350],[E0+280,N0+350]];
const feat=(p,R)=>({type:'Feature',properties:p,geometry:{type:'Polygon',coordinates:[[...R,R[0]]]}});
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
let wfs=0;
await p.route('https://geodienste.ch/**',r=>{const u=new URL(r.request().url()),t=u.searchParams.get('TYPENAMES')||'';wfs++;let f=[];
 if(/grundnutzung/.test(t))f=[feat({typ_kommunal_bezeichnung:'Wohnzone II',typ_kantonal_bezeichnung:'Wohnzone 3',hauptnutzung_code:11},[[E0+200,N0+200],[E0+500,N0+200],[E0+500,N0+500],[E0+200,N0+500]])];
 else if(/flaechenbezogene/.test(t))f=[feat({typ_kommunal_bezeichnung:'Gewässerraumzone BZ',typ_kantonal_bezeichnung:'Gewässerraumzone innerhalb der Bauzone'},GEW),feat({typ_kommunal_bezeichnung:'Hochwassergefahrenzone Stufe 1',typ_kantonal_bezeichnung:'Hochwassergefahrenzone Stufe 1'},HWZ)];
 r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({type:'FeatureCollection',features:f})})});
const lade=async()=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),ev(()=>CAD.ul3.waehlen())]);await fc.setFiles(F);
 await p.waitForFunction(()=>{const u=Object.values(UNTERLAGE.UL).flat().find(x=>x.g3);return u&&CAD.ul3.DATA[u.id]&&!document.querySelector('#ul3prog')},null,{timeout:30000});await p.waitForTimeout(500)};
const lage=()=>ev(()=>{const g=CAD.GEL.G(),Hh=CAD.GEL.footHull(),c=(()=>{let A=0,x=0,y=0;for(let i=0;i<Hh.length;i++){const P=Hh[i],Q=Hh[(i+1)%Hh.length],k=P[0]*Q[1]-Q[0]*P[1];A+=k;x+=(P[0]+Q[0])*k;y+=(P[1]+Q[1])*k}return[x/3/A,y/3/A]})(),a=(g.rot||0)*Math.PI/180,toLV=q=>[g.o[0]+q[0]*Math.cos(a)-q[1]*Math.sin(a),g.o[1]+q[0]*Math.sin(a)+q[1]*Math.cos(a)];
 const u=Object.values(UNTERLAGE.UL).flat().find(x=>x.g3);return{o:g.o,haus:toLV(c),parz:g.parz.map(toLV),nr:g.nr,clip:u&&u.g3.clip,o3:u&&u.g3.o,ans:document.querySelector('#ans').textContent}});
// A) keine Georeferenz, Parzellennummer aus den Projektdaten: Plan laden → Projekt ohne Rückfrage auf Parzelle 3210, Ausschnitt
await ev(()=>{const k=CAD.pkGet();k.parzelle='3210';k.bfs='4080';k.gemeinde='Villmergen';CAD.commit()});await p.waitForTimeout(900);
await lade();let L=await lage();console.log(JSON.stringify({o:L.o,haus:L.haus,clip:L.clip,ans:L.ans.slice(0,300)}));
ok(L.o&&Math.hypot(L.haus[0]-ZM[0],L.haus[1]-ZM[1])<0.05,'ohne Georeferenz: Gebäudemitte = Mitte der Parzelle 3210 aus dem Geometerplan');
ok(/Parzelle 3210 im Geometerplan gefunden/.test(L.ans),'Meldung: Parzelle 3210 im Geometerplan gefunden');
ok(!await ev(()=>!!document.querySelector('.dlg,.frage,#frage')&&getComputedStyle(document.querySelector('.dlg,.frage,#frage')).display!=='none'),'keine Rückfrage «Projektnullpunkt»');
const c0=L.clip,o3=L.o3;ok(c0&&Math.abs(c0[0]+o3[0]-(E0+250))<0.01&&Math.abs(c0[2]+o3[0]-(E0+380))<0.01&&Math.abs(c0[1]+o3[1]-(N0+250))<0.01&&Math.abs(c0[3]+o3[1]-(N0+380))<0.01,'Ausschnitt = Parzelle + 50 m (130 × 130 m statt 600 m)');
ok(L.parz.length===4&&L.parz.every(q=>ZR.some(r=>Math.hypot(r[0]-q[0],r[1]-q[1])<0.01))&&L.nr==='3210','Parzelle 3210 aus dem Plan übernommen (Grenzen deckungsgleich)');
// «Alles zeigen» zählt nur den Ausschnitt
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await ev(()=>CAD.allesZeigen());await p.waitForTimeout(400);
const gb=await ev(()=>{const b=CAD.ul3.gesamtBox(true);return[b[2]-b[0],b[3]-b[1],CAD.pv.s]});console.log('box',gb);
ok(gb[0]<135&&gb[1]<135&&gb[2]>3,'«Alles zeigen»: nur der Ausschnitt (130 m), nicht der ganze Plan');
await ev(()=>{CAD.allesZeigen();CAD.ul3.mitUnterlagen(true)});/* mod:fassade4: Pos1 zeigt nur das Gebäude, der Rahmen erst «mit Unterlagen» */await p.mouse.move(5,5);await p.waitForTimeout(800);await p.screenshot({path:'/tmp/ausschnitt-plan.png'});
// Rahmen anklicken → Griffe, Ecke ziehen
const sc=await ev(()=>{const u=Object.values(UNTERLAGE.UL).flat().find(x=>x.g3),c=u.g3.clip,r=CAD.svg.getBoundingClientRect(),m=f=>{const s=CAD.W2S(UNTERLAGE.F2M(u,f));return[s[0]+r.left,s[1]+r.top]};return{mid:m([(c[0]+c[2])/2,c[3]]),ne:m([c[2],c[3]]),c}});
await p.mouse.click(sc.mid[0],sc.mid[1]);await p.waitForTimeout(250);
ok(await ev(()=>document.querySelectorAll('#svg [data-ausgriff]').length===8),'Rahmen angeklickt: 8 Griffe');
await p.mouse.move(sc.ne[0],sc.ne[1]);await p.mouse.down();await p.mouse.move(sc.ne[0]+40,sc.ne[1]-30,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
const c1=await ev(()=>Object.values(UNTERLAGE.UL).flat().find(x=>x.g3).g3.clip);console.log('clip',sc.c,c1);
ok(c1[2]>sc.c[2]+3&&c1[3]>sc.c[3]+3&&Math.abs(c1[0]-sc.c[0])<1e-6&&Math.abs(c1[1]-sc.c[1])<1e-6,'Ecke gezogen: Ausschnitt nach rechts oben grösser, gegenüber fest');
await p.keyboard.press('Escape');
// Rechtsklick › «Geometerplan ganz zeigen», Befehl «ausschnitt» wieder
await ev(()=>CAD.ausschnitt.ganz());ok(await ev(()=>!Object.values(UNTERLAGE.UL).flat().find(x=>x.g3).g3.clip),'«Geometerplan ganz zeigen»: Ausschnitt weg (Daten bleiben)');
const ctx=await ev(()=>CAD.HOOKS.ctxLeer.flatMap(f=>{try{return f([0,0])||[]}catch(e){return[]}}).map(x=>x.t));ok(ctx.includes('Ausschnitt Parzelle + 50 m')&&ctx.includes('Projekt hierher setzen'),'Rechtsklick: '+ctx.join(' | '));
await p.fill('#cmd','ausschnitt');await p.click('#go');await p.waitForTimeout(300);
ok(await ev(()=>{const c=Object.values(UNTERLAGE.UL).flat().find(x=>x.g3).g3.clip;return!!c&&c[2]-c[0]<131}),'Befehl «ausschnitt»: wieder Parzelle + 50 m');
// B) Zone, Grenzabstand, Gewässerraum (Nutzungsplanung-Attrappe)
await p.waitForFunction(()=>CAD.GEL.G().npl&&!CAD.bauzone.busy,null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(300);
const z=await ev(()=>{const g=CAD.GEL.G();return{z:g.npl&&g.npl.zone,gem:g.npl&&g.npl.gem,zk:g.npl&&g.npl.zk,pr:CAD.M.pruef,bno:g.bno,gw:CAD.bauzone.gewaesser().length,hw:CAD.bauzone.hochwasser().length,ga:CAD.bauzone.gaLinie()}});
console.log(JSON.stringify({z:z.z,gem:z.gem,zk:z.zk,pr:z.pr,bno:z.bno,gw:z.gw,ga:z.ga.map(l=>[l.p.length,l.zu])}));
ok(z.z&&z.z.n==='Wohnzone II'&&z.gem==='villmergen'&&z.zk==='WII','Zone der Parzelle aus der Nutzungsplanung: Wohnzone II → BNO Villmergen WII');
ok(z.pr.gem==='villmergen'&&z.pr.zone==='WII'&&z.bno.gem==='4080_villmergen'&&z.bno.gak===5&&z.bno.gag===5,'Prüfung und Situation: Villmergen WII, Grenzabstand 5.00 m (klein = gross)');
ok(z.gw===1&&z.hw===1,'Gewässerraum und Hochwasserzone erkannt');
// Grenzabstandslinie: 5 m innen = Quadrat 20 × 20 m (Ecken gerundet, liegt innen)
const gaok=await ev(()=>{const g=CAD.GEL.G(),L=CAD.bauzone.gaLinie();if(L.length!==1)return'Linien '+L.length;const P=g.parz;let mx=0;
 for(const q of L[0].p){let d=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],v=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((q[0]-a[0])*v[0]+(q[1]-a[1])*v[1])/(v[0]*v[0]+v[1]*v[1]))),x=[a[0]+v[0]*t-q[0],a[1]+v[1]*t-q[1]];d=Math.min(d,Math.hypot(x[0],x[1]))}mx=Math.max(mx,Math.abs(d-5))}return mx});
ok(typeof gaok==='number'&&gaok<0.06,'Grenzabstandslinie überall 5.00 m von der Grenze (Abweichung '+gaok+')');
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(600);
const s=await ev(()=>({ga:document.querySelectorAll('#svg [data-galinie]').length,gat:[...document.querySelectorAll('#svg [data-gatxt]')].map(t=>t.textContent),gw:document.querySelectorAll('#svg [data-gewraum]').length,hw:document.querySelectorAll('#svg [data-hwzone]').length,
 box:(document.querySelector('[data-bzbox]')||{}).textContent||''}));console.log(JSON.stringify(s));
ok(s.ga===1&&s.gat.length===4&&s.gat.every(t=>t==='GA 5.00')&&s.gw===1&&s.hw===1,'Situation: Grenzabstandslinie mit «GA 5.00» je Grenze, Gewässerraum schraffiert, Hochwasserzone');
const nah=await ev(()=>{const S=document.querySelector('#svg'),L=[...S.querySelectorAll('[data-galinie]')].map(e=>e.getAttribute('points').trim().split(/\s+/).map(q=>q.split(',').map(Number)));const d=(q,a,b)=>{const v=[b[0]-a[0],b[1]-a[1]],l2=v[0]*v[0]+v[1]*v[1]||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*v[0]+(q[1]-a[1])*v[1])/l2));return Math.hypot(q[0]-a[0]-v[0]*t,q[1]-a[1]-v[1]*t)};
 return [...S.querySelectorAll('[data-gatxt]')].map(t=>{const q=[+t.getAttribute('x'),+t.getAttribute('y')],fs=+t.getAttribute('font-size');let m=1e9;for(const P of L)for(let k=1;k<P.length;k++)m=Math.min(m,d(q,P[k-1],P[k]));return m/fs})});
console.log('nah',JSON.stringify(nah));ok(nah.length&&nah.every(v=>v>.6&&v<1.6),'«GA» steht direkt neben seiner Linie (Christian 26.12.2026)');
ok(/Wohnzone II/.test(s.box)&&/BNO Villmergen § 7/.test(s.box)&&/Grenzabstand 5\.00 m/.test(s.box)&&/Gewässerraum/.test(s.box),'Box rechts: Zone, BNO-Werte, Gewässerraum');
await p.mouse.move(5,5);await p.screenshot({path:'/tmp/ausschnitt-sit.png'});
// Gebäude in den Gewässerraum schieben → Fehler in der Prüfung
const chk=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).map(x=>x[0]+':'+x[1]));
ok(!(await chk()).some(t=>/Gewässerraum/.test(t)),'Gebäude in der Mitte: kein Fehler Gewässerraum');
await ev(()=>{const g=CAD.GEL.G(),a=-(g.rot||0)*Math.PI/180;CAD.GEL.siteMove?null:null;for(const w of CAD.M.walls){w.a=[w.a[0]+9,w.a[1]];w.b=[w.b[0]+9,w.b[1]]}CAD.commit()});await p.waitForTimeout(200);
const k2=await chk();ok(k2.some(t=>/^f:Gebäude im Gewässerraum/.test(t)),'Gebäude 9 m nach Osten: Fehler «Gebäude im Gewässerraum»');
// Nachweise: EFH → keine MFH-Hinweise, Villmergen ohne Grünflächenziffer
await ev(()=>{CAD.M.pruef.typ='efh';CAD.commit()});const k3=await chk();
ok(!k3.some(t=>/Grünfläche|Spiel- und Aufenthaltsfläche|Veloplätze|Nebenräume/.test(t)),'EFH in Villmergen: keine Hinweise Grünfläche/Spielfläche/Velo/Nebenräume');
await ev(()=>{CAD.M.pruef.typ='mfh';CAD.commit()});const k4=await chk();
ok(k4.some(t=>/Spiel- und Aufenthaltsfläche mind\. 15 %/.test(t))&&!k4.some(t=>/Grünfläche/.test(t)),'MFH in Villmergen: Spielfläche 15 % (BNO § 49), keine Grünfläche');
// C) Georeferenz anderswo (2 km daneben): Plan nochmals laden → Projekt wandert auf Parzelle 3210
await ev(()=>{for(const u of Object.values(UNTERLAGE.UL).flat().filter(x=>x.g3))UNTERLAGE.UL[u.lv]=UNTERLAGE.UL[u.lv].filter(x=>x!==u);const g=CAD.GEL.G();g.parz=[];g.edges=[];g.nr='';CAD.geo.set({E:2657000,N:1247000});});
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(300);await lade();L=await lage();console.log(JSON.stringify({haus:L.haus,ans:L.ans.slice(150,400)}));
ok(Math.hypot(L.haus[0]-ZM[0],L.haus[1]-ZM[1])<0.05&&/Projekt .* verschoben: auf Parzelle 3210/.test(L.ans),'Projekt lag 2.6 km daneben: von selbst auf Parzelle 3210 gesetzt');
for(let i=errs.length-1;i>=0;i--)if(/Failed to load resource|ERR_FAILED/.test(errs[i]))errs.splice(i,1);
if(fehler.length){console.log('FEHLER gesamt',fehler);errs.push(...fehler.map(f=>'FEHLER: '+f))}
console.log('errs',errs);await zu()})();
