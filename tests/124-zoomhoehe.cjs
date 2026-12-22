// mod:zoomhoehe – «Alles zeigen» (Pos1, Doppelklick aufs Mausrad, ZE, Knopf «Alles») in Grundriss, Fassade, Situation, 3D;
// Höhenlinien ohne Gebäude: erfundenes Raster mit «Gebäudebuckel» +6 m unter einem Nachbargebäude → keine Höhenlinie im
// Grundriss, kein Ring; DTM-Import lässt Punkte auf Gebäuden weg (Hinweis), Gelände unter dem Gebäude interpoliert.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);await p.waitForTimeout(600);
const box=await p.locator('#svg').boundingBox();const mx=box.x+box.width/2,my=box.y+box.height/2;
// alles mit data-id im Bild?
const sicht=()=>ev(()=>{const R=CAD.svg.getBoundingClientRect();let n=0,aus=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const el of CAD.svg.querySelectorAll('[data-id]')){const r=el.getBoundingClientRect();if(!r.width&&!r.height)continue;n++;
  x0=Math.min(x0,r.left);y0=Math.min(y0,r.top);x1=Math.max(x1,r.right);y1=Math.max(y1,r.bottom);if(r.left<R.left-1||r.right>R.right+1||r.top<R.top-1||r.bottom>R.bottom+1)aus++}
 return{n,aus,fw:(x1-x0)/R.width,fh:(y1-y0)/R.height}});
const reinzoomen=async(n=6)=>{await p.mouse.move(mx+40,my+30);for(let i=0;i<n;i++){await p.mouse.wheel(0,-240);await p.waitForTimeout(60)}await p.waitForTimeout(150)};
const gut=s=>s.n>0&&s.aus===0&&Math.max(s.fw,s.fh)>0.6;
// ---- 1) Grundriss
await reinzoomen();let s=await sicht();ok(s.aus>0,'Grundriss hineingezoomt: Teile ausserhalb ('+s.aus+')');
await p.mouse.click(box.x+box.width-30,box.y+40);await p.keyboard.press('Home');await p.waitForTimeout(250);s=await sicht();ok(gut(s),'Pos1: ganzes Modell im Bild ('+JSON.stringify(s)+')');
await reinzoomen();ok((await sicht()).aus>0,'wieder hineingezoomt');
await p.mouse.move(mx,my);await p.mouse.down({button:'middle'});await p.mouse.up({button:'middle'});await p.waitForTimeout(80);await p.mouse.down({button:'middle'});await p.mouse.up({button:'middle'});await p.waitForTimeout(250);
s=await sicht();ok(gut(s),'Doppelklick Mausrad: ganzes Modell im Bild ('+JSON.stringify(s)+')');
await reinzoomen();ok(await p.isVisible('#zhAlles'),'Knopf «Alles» in der Statusleiste');
const kb=await p.locator('#zhAlles').boundingBox(),sc=await p.locator('#ssel').boundingBox();ok(kb&&sc&&Math.abs(kb.y-sc.y)<12&&kb.x>sc.x,'Knopf «Alles» neben dem Massstab');
await p.click('#zhAlles');await p.waitForTimeout(250);s=await sicht();ok(gut(s),'Knopf «Alles»: ganzes Modell im Bild');
await reinzoomen();await p.mouse.click(box.x+box.width-30,box.y+40);await p.keyboard.press('z');await p.keyboard.press('e');await p.waitForTimeout(250);s=await sicht();ok(gut(s),'Kürzel ZE: ganzes Modell im Bild');
ok(await ev(()=>CAD.tool!=='sperr'),'Z allein bleibt Sperrzone, ZE nimmt das Werkzeug zurück');
// Pos1 im Textfeld zoomt nicht
await reinzoomen();const s0=await ev(()=>CAD.pv.s);await ev(()=>{const i=document.createElement('input');i.id='zhtest';document.body.appendChild(i)});await p.click('#zhtest');await p.keyboard.type('abc');await p.keyboard.press('Home');
ok(Math.abs(await ev(()=>CAD.pv.s)-s0)<1e-9,'Pos1 im Textfeld: kein Zoom');await ev(()=>document.querySelector('#zhtest').remove());
// ---- 2) Fassade
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(600);ok(await ev(()=>CAD.viewMode)==='ansicht','Fassade Ost offen');
await reinzoomen(7);s=await sicht();ok(s.aus>0||s.n===0,'Fassade hineingezoomt');
const f0=await ev(()=>CAD.pv.s);await p.click('#zhAlles');await p.waitForTimeout(250);s=await sicht();const f1=await ev(()=>CAD.pv.s);
ok(f1<f0/2&&(s.n===0||s.aus===0),'Fassade: Knopf «Alles» zoomt auf die ganze Fassade ('+(f0/f1).toFixed(1)+'×, '+JSON.stringify(s)+')');
await reinzoomen(7);await p.keyboard.press('Home');await p.waitForTimeout(250);ok(Math.abs(await ev(()=>CAD.pv.s)-f1)/f1<0.05,'Fassade: Pos1 gleich wie der Knopf');
// ---- 3) 3D
await p.click('[data-pb="3:"]');await p.waitForTimeout(1200);ok(await ev(()=>CAD.viewMode)==='d3','3D offen');
const im3=()=>ev(()=>{const T=CAD.THREE,b=new T.Box3().setFromObject(CAD.model3),cam=CAD.cam;cam.updateMatrixWorld();let aus=0;
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new T.Vector3(x,y,z).project(cam);if(Math.abs(v.x)>1.02||Math.abs(v.y)>1.02||v.z>1)aus++}return aus});
const cv=await p.locator('#three canvas').first().boundingBox();
for(let i=0;i<8;i++){await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height/2);await p.mouse.wheel(0,-300);await p.waitForTimeout(60)}await p.waitForTimeout(300);
ok(await im3()>0,'3D hineingezoomt: Modell nicht ganz im Bild');
await p.click('#zhAlles');await p.waitForTimeout(400);ok(await im3()===0,'3D Knopf «Alles»: ganzes Modell im Bild');
for(let i=0;i<8;i++){await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height/2);await p.mouse.wheel(0,-300);await p.waitForTimeout(60)}
await p.keyboard.press('Home');await p.waitForTimeout(400);ok(await im3()===0,'3D Pos1: ganzes Modell im Bild');
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(500);

// ---- 4) Höhenlinien ohne Gebäude
// Nachbargebäude 10 × 8 m östlich des Hauses, Raster 2 m, Gelände 10 % nach Norden, Buckel +6 m im Grundriss des Nachbargebäudes
const L=await ev(()=>{const e=CAD.extents(CAD.M.cur);const R=[e[2]+8,e[1]+2,e[2]+18,e[1]+10];const g=CAD.GEL.G();g.geb.push({poly:[[R[0],R[1]],[R[2],R[1]],[R[2],R[3]],[R[0],R[3]]],h:6});CAD.commit();return{e,R}});
const zf=(x,y)=>450+0.1*y+((x>=L.R[0]-0.01&&x<=L.R[2]+0.01&&y>=L.R[1]-0.01&&y<=L.R[3]+0.01)?6:0);
const xyz=[];for(let x=Math.floor(L.e[0])-24;x<=L.e[2]+34;x+=2)for(let y=Math.floor(L.e[1])-24;y<=L.e[3]+24;y+=2)xyz.push(x.toFixed(2)+' '+y.toFixed(2)+' '+zf(x,y).toFixed(3));
// Import zusätzlich mit einer Mauer (eine Rasterreihe +2 m, ausserhalb der Gebäude): Ausreisser
const mx0=Math.floor(L.e[0])-10,xyzM=xyz.map(l=>{const v=l.split(' ').map(Number);return v[0]===mx0&&v[1]>=L.e[1]&&v[1]<=L.e[1]+10?v[0].toFixed(2)+' '+v[1].toFixed(2)+' '+(v[2]+2).toFixed(3):l});
const FX='/tmp/zoomhoehe-dtm.xyz';fs.writeFileSync(FX,'x y z\n'+xyzM.join('\n'));
const btn=await ev(()=>{const b=[...document.querySelectorAll('button')].find(x=>/DTM laden$/.test(x.textContent.replace(/­/g,'').trim()));if(!b)return null;b.id=b.id||'dtmknopf';return '#'+b.id});
await p.click(btn);await p.setInputFiles('#geofile',FX);/* mod:menue7 ein Knopf «Geometer / DTM laden» */
await p.waitForSelector('#dtmx [data-dtm="ok"]',{timeout:20000});const dt=await ev(()=>document.querySelector('#dtmx').textContent);
const m=dt.match(/([\d’']+) Punkte auf Gebäuden\/Mauern weggelassen/);ok(!!m&&/Sprünge > 1\.5 m\)/.test(dt),'Vorschau: «… Punkte auf Gebäuden/Mauern weggelassen», Mauer als Sprung erkannt ('+(dt.match(/[\d’']+ Punkte auf Geb[^.]*\./)||[''])[0]+')');
await p.click('#dtmx [data-dtm="ok"]');await p.waitForTimeout(500);
ok(await ev(()=>/weggelassen/.test(document.querySelector('#ans').textContent)),'Meldung nach dem Übernehmen nennt die weggelassenen Punkte');
const imp=await ev(L=>{const P=CAD.GEL.G().tp.gew,R=L.R;return{n:P.length,drin:P.filter(q=>q[0]>R[0]-.2&&q[0]<R[2]+.2&&q[1]>R[1]-.2&&q[1]<R[3]+.2).length,hoch:P.filter(q=>q[2]>450+0.1*q[1]+3).length,mauer:P.filter(q=>q[2]>450+0.1*q[1]+1).length,haus:P.filter(q=>CAD.zoomhoehe.imGebaeude(q,0)).length}},L);
ok(imp.n>300&&imp.drin===0&&imp.hoch===0&&imp.mauer===0&&imp.haus===0,'Import: keine Punkte im Nachbargebäude und im Haus, kein Buckel ('+JSON.stringify(imp)+')');
// Rohdaten mit Buckel direkt (wie swissALTI3D aus der Adresse): TIN lässt die Gebäudepunkte aus
await ev(xyz=>{const g=CAD.GEL.G();g.tp.gew=xyz.map(l=>l.split(' ').map(Number));if(g.dtm)g.dtm.n=g.tp.gew.length;CAD.commit()},xyz);
const hz=await ev(L=>{const R=L.R,c=[(R[0]+R[2])/2,(R[1]+R[3])/2];return{h:CAD.GEL.hAt('gew',c),soll:450+0.1*c[1]}},L);
ok(Math.abs(hz.h-hz.soll)<0.3,'Gelände unter dem Gebäude interpoliert ('+hz.h.toFixed(2)+' statt '+(hz.soll+6).toFixed(2)+')');
// Situation öffnen (echt: Projektbrowser)
await p.click('[data-pb="sit:A"]');await p.waitForTimeout(800);ok(await ev(()=>CAD.viewMode)==='sit','Situation offen');
await p.click('#zhAlles');await p.waitForTimeout(300);
const sit=await ev(L=>{const R=L.R,pa=[...CAD.svg.querySelectorAll('path')].filter(x=>x.getAttribute('stroke')==='#7a6a55');let n=0,drin=0;
  for(const pt of pa){const d=pt.getAttribute('d')||'';const re=/M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)/g;let mm;while((mm=re.exec(d))){n++;const a=CAD.S2W(+mm[1],+mm[2]),b=CAD.S2W(+mm[3],+mm[4]);
    for(const t of [.25,.5,.75]){const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(q[0]>R[0]+.1&&q[0]<R[2]-.1&&q[1]>R[1]+.1&&q[1]<R[3]-.1){drin++;break}}}}
  const labs=[...CAD.svg.querySelectorAll('text')].filter(t=>t.getAttribute('fill')==='#7a6a55').map(t=>+t.textContent);
  return{n,drin,max:Math.max(...labs),labs:labs.length}},L);
const zmax=450+0.1*(L.e[3]+24);
ok(sit.n>20&&sit.drin===0,'Situation: Höhenlinien, keine im Nachbargebäude ('+JSON.stringify(sit)+')');
ok(sit.max<=Math.ceil(zmax),'Situation: Buckel nicht als Ringe (höchste Linie '+sit.max+' m, Gelände bis '+zmax.toFixed(1)+')');
await p.screenshot({path:'/tmp/zoomhoehe-ergebnis.png'});
// hineinzoomen und Alles in der Situation
const ss0=await ev(()=>CAD.pv.s);await reinzoomen(5);await p.mouse.move(mx,my);await p.mouse.down({button:'middle'});await p.mouse.up({button:'middle'});await p.waitForTimeout(80);await p.mouse.down({button:'middle'});await p.mouse.up({button:'middle'});await p.waitForTimeout(300);
ok(Math.abs(await ev(()=>CAD.pv.s)-ss0)/ss0<0.02,'Situation: Doppelklick Mausrad zeigt wieder alles');
// Grundriss: Höhenlinien enden an der Fassade
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(600);await p.click('#zhAlles');await p.waitForTimeout(300);
const gr=await ev(L=>{const g=document.querySelector('#svg [data-dtmhl]');if(!g)return null;let n=0,drin=0,nb=0;const R=L.R;
 for(const pt of g.querySelectorAll('path')){const re=/M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)/g;let mm;while((mm=re.exec(pt.getAttribute('d')||''))){n++;const a=CAD.S2W(+mm[1],+mm[2]),b=CAD.S2W(+mm[3],+mm[4]),q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   if(CAD.zoomhoehe.imGebaeude(q,-0)&&!CAD.zoomhoehe.fuesse().some(f=>f.P.some((v,i)=>{const w=f.P[(i+1)%f.P.length];const vx=w[0]-v[0],vy=w[1]-v[1],L2=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((q[0]-v[0])*vx+(q[1]-v[1])*vy)/L2));return Math.hypot(v[0]+vx*t-q[0],v[1]+vy*t-q[1])<0.05})))drin++;
   if(q[0]>R[0]+.1&&q[0]<R[2]-.1&&q[1]>R[1]+.1&&q[1]<R[3]-.1)nb++}}return{n,drin,nb}},L);
ok(gr&&gr.n>10&&gr.drin===0&&gr.nb===0,'Grundriss: Höhenlinien enden an den Fassaden ('+JSON.stringify(gr)+')');
await p.screenshot({path:'/tmp/zoomhoehe-grundriss.png'});
console.log('errs',errs);await zu()})();
