// Test 166 (mod:fotoab, umwelt3d, viz8): eigenes Foto vom Bauplatz. Erfundene Umgebung (fünf Satteldachhäuser auf der Ebene, keine echten
// Daten), daraus ein «Foto» von einem bekannten Standort ohne das eigene Haus, mit GPS-Angaben im EXIF (8 m daneben).
// 1) Fenster «Visualisierung»: Blick «Eigenes Foto …», Foto wählen → Standort aus dem EXIF, Sonne aus der Uhrzeit
// 2) vier bis sieben Hausecken mit der Maus auf ihre Stelle im Foto ziehen → Standort auf 0.5 m genau, Meldung «passt»
// 3) Montage: ausserhalb des Hauses und seines Schattens bleibt das Foto; Vordergrund anmalen verdeckt das Haus
// 4) Stimmungsbild: die Attrappe verfärbt das ganze Bild; ausserhalb des Hauses kommt das Originalfoto zurück; anderer Ausschnitt = Fehler
// 5) schliessen, wieder öffnen: Foto und Ecken sind noch da
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
// kleines EXIF: DateTimeOriginal, FocalLengthIn35mm, GPS mit Blickrichtung
function mitExif(jpg,lat,lon,richtung,f35){const b=Buffer.alloc(400);let p=0;const w2=v=>{b.writeUInt16BE(v,p);p+=2},w4=v=>{b.writeUInt32BE(v,p);p+=4};b.write('MM',0);p=2;w2(42);w4(8);
 w2(2);w2(0x8769);w2(4);w4(1);w4(38);w2(0x8825);w2(4);w4(1);w4(100);w4(0);// IFD0 bei 8, 30 Byte → 38
 p=38;w2(2);w2(0x9003);w2(2);w4(20);w4(300);w2(0xa405);w2(3);w4(1);w2(f35);w2(0);w4(0);b.write('2026:06:21 10:30:00\0',300,'latin1');
 const dms=v=>{const g=Math.floor(v),m=Math.floor((v-g)*60),s=Math.round(((v-g)*60-m)*60*10000);return[[g,1],[m,1],[s,10000]]};
 p=100;w2(5);w2(1);w2(2);w4(2);b.write('N\0\0\0',p,'latin1');p+=4;w2(2);w2(5);w4(3);w4(200);w2(3);w2(2);w4(2);b.write('E\0\0\0',p,'latin1');p+=4;w2(4);w2(5);w4(3);w4(230);w2(17);w2(5);w4(1);w4(260);w4(0);
 p=200;for(const [a,c] of dms(lat)){w4(a);w4(c)}p=230;for(const [a,c] of dms(lon)){w4(a);w4(c)}p=260;w4(Math.round(richtung*100));w4(100);
 const k=Buffer.from([0xff,0xe1,0,0,0x45,0x78,0x69,0x66,0,0]);k.writeUInt16BE(b.length+8,2);return Buffer.concat([jpg.subarray(0,2),k,b,jpg.subarray(2)])}
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1300,height:800}});const ev=(f,a)=>p.evaluate(f,a);let f=0;const ok=(c,t)=>{console.log((c?'ok ':'FEHLER ')+t);if(!c){f++;errs.push(t)}};
try{
await ev(()=>{window.CAD.bauzentro={bild:async(b,o)=>{const q=await createImageBitmap(b),c=document.createElement('canvas');const eng=window.__eng;c.width=eng?q.width*.7:q.width;c.height=q.height;const x=c.getContext('2d');x.filter='sepia(.6) brightness(.9)';x.drawImage(q,0,0);window.__bz={art:o.art,ansicht:o.ansicht,vorgabe:!!o.vorgabe,prompt:o.prompt};return{blob:await new Promise(r=>c.toBlob(r,'image/png')),anbieter:'GEMINI',modell:'attrappe',kosten:.1}}}});
await p.click('#pbtree >> text=3D-Ansicht');
const foto=await ev(async()=>{const C=CAD,g=C.GEL.G();g.o=[2664000,1245000];g.rot=0;g.ref=400;g.parz=[[-8,-8],[22,-8],[22,18],[-8,18]];C.commit();
 const U=C.umwelt,S=U.ST,m=[2664000+20*Math.round((7+0)/20),1245000+20*Math.round(5/20)];const c=[7,5].map((v,i)=>Math.round((g.o[i]+v)/20)*20);S.m=c;S.key=c.join('|');S.busy=false;S.terr={n:41,Z:new Float32Array(41*41).fill(400),m:c};
 const haus=(x,y,b,t,h,f)=>{const X=2664000+x,Y=1245000+y,q=(a,d,z)=>[X+a,Y+d,400+z],tri=(...P)=>P.flat(),v=(A,B,D,E)=>[...tri(A,B,D),...tri(A,D,E)];const w=[...v(q(0,0,-1),q(b,0,-1),q(b,0,h),q(0,0,h)),...v(q(b,0,-1),q(b,t,-1),q(b,t,h),q(b,0,h)),...v(q(b,t,-1),q(0,t,-1),q(0,t,h),q(b,t,h)),...v(q(0,t,-1),q(0,0,-1),q(0,0,h),q(0,t,h)),...tri(q(b,0,h),q(b,t,h),q(b,t/2,h+f)),...tri(q(0,0,h),q(0,t/2,h+f),q(0,t,h))];
  return{hull:[[X,Y],[X+b,Y],[X+b,Y+t],[X,Y+t]],wand:w,dach:[...v(q(0,0,h),q(b,0,h),q(b,t/2,h+f),q(0,t/2,h+f)),...v(q(0,t,h),q(0,t/2,h+f),q(b,t/2,h+f),q(b,t,h))],uuid:'h'+x+y,c:[X+b/2,Y+t/2]}};
 S.geb=[haus(-22,24,10,8,5,3),haus(2,30,12,9,6,4),haus(28,22,9,9,5.5,3),haus(-26,2,9,8,4,3),haus(34,2,8,10,5,3)];S.bild=null;
 await C.setViz(true);U.bau();const T=C.THREE,cam=new T.PerspectiveCamera(),fh=26/43.27*Math.hypot(4,3)/3,P=[5,-24,1.7,.04,.05,.01,Math.log(fh)];C.fotoab.setz(cam,P,4/3);C.vis.V.still=true;C.model3.visible=false;const cv=C.vis.durchgang(cam,1600,1200,'ansicht');C.model3.visible=true;
 // Standort in WGS84, 8 m daneben
 const w=(C.georef&&C.georef.wgs||C.geo.wgs)(2664000+5+6,1245000-24-5);window.__P=P;return{u:cv.toDataURL('image/jpeg',.92),w}});
fs.writeFileSync('/tmp/t166.jpg',mitExif(Buffer.from(foto.u.split(',')[1],'base64'),foto.w[0],foto.w[1],8,26));
await ev(()=>{CAD.vis.V.still=false});if(!await p.isVisible('#rdp [data-rd="blick:foto"]'))await p.click('#viz');if(!await p.isVisible('#rdp [data-rd="blick:foto"]'))await p.click('#viz');
await p.click('#rdp [data-rd="blick:foto"]');await p.waitForSelector('#fab .lee [data-fa="wahl"]');
const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#fab .lee [data-fa="wahl"]')]);await fc.setFiles('/tmp/t166.jpg');await p.waitForSelector('#fab .kar');
const e=await ev(()=>{const F=CAD.fotoab.F;return{gps:F.gps,p:F.p0.slice(0,4),f35:F.ex.f35,r:CAD.render.cfg().datum,s:CAD.render.cfg().std,t:document.querySelector('#fab .sp').textContent}});console.log(JSON.stringify(e).slice(0,300));
ok(e.gps&&Math.abs(e.p[0]-11)<1.5&&Math.abs(e.p[1]+29)<1.5&&e.f35===26,'Standort und Brennweite aus dem Foto');ok(e.r==='06-21'&&e.s===10.5&&/21\.6\.2026, 10:30/.test(e.t),'Sonne nach Datum und Uhrzeit des Fotos');
const ab=()=>ev(()=>CAD.fotoab.F.p.map((v,i)=>+(v-window.__P[i]).toFixed(3)));
for(let n=0;n<7&&!(n>3&&/passt\./.test(await p.textContent('#fabG')));n++){const z=await ev(()=>{const A=CAD.fotoab,F=A.F,T=CAD.THREE,c=new T.PerspectiveCamera();A.setz(c,window.__P,F.W/F.H);const v=new T.Vector3(),pr=(k,q)=>{v.set(q[0],q[2],-q[1]).project(k);return[(v.x+1)/2*F.W,(1-v.y)/2*F.H,v.z]},s=A.sicht();
  const RC=new T.Raycaster(),M=CAD.umwelt.GRP.children,vis=(k,q)=>{const a=k.position,d=new T.Vector3(q[0],q[2],-q[1]).sub(a),l=d.length();RC.set(a,d.normalize());RC.far=l-.25;return!RC.intersectObjects(M).length};
  const L=F.ecken.map(q=>({q,a:pr(F.cam,q),b:pr(c,q)})).filter(e=>[e.a,e.b].every(k=>k[2]<1&&k[0]>30&&k[0]<F.W-30&&k[1]>30&&k[1]<F.H-30)&&vis(F.cam,e.q)&&vis(c,e.q)&&!F.pins.some(k=>Math.hypot(k.b[0]-e.b[0],k.b[1]-e.b[1])<60)).map(e=>({...e,d:Math.min(1e4,...F.pins.map(k=>Math.hypot(k.b[0]-e.b[0],k.b[1]-e.b[1])))})).sort((x,y)=>y.d-x.d);
  const e=L[0];return e&&{von:[s.x+e.a[0]*s.k,s.y+e.a[1]*s.k],nach:[s.x+e.b[0]*s.k,s.y+e.b[1]*s.k]}});if(!z)break;
 await p.mouse.move(...z.von);await p.mouse.down();await p.mouse.move((z.von[0]+z.nach[0])/2,(z.von[1]+z.nach[1])/2);await p.mouse.move(...z.nach);await p.mouse.up();console.log(JSON.stringify(await ab()),await p.textContent('#fabG'))}
const d=await ab(),g=await p.textContent('#fabG'),np=await ev(()=>CAD.fotoab.F.pins.length);console.log(np,JSON.stringify(d),g);ok(np>3&&Math.hypot(d[0],d[1])<.8&&Math.abs(d[3])<.03,'Ecken gesetzt: Standort stimmt');ok(/\d Ecken, passt\./.test(g),'Meldung «passt»');
await p.screenshot({path:'/tmp/t166-ecken.png'});
// 3) Montage gegen das Foto
const mo=await ev(()=>{const A=CAD.fotoab,F=A.F,V=CAD.vis,m=V.daten(A.montage()),o=V.daten(F.bild),k=V.daten(V.durchgang(F.cam,F.W,F.H,'maske',{foto:1})),s=V.daten(V.durchgang(F.cam,F.W,F.H,'schatten',{foto:1}));let haus=0,neu=0,fremd=0;for(let i=0;i<F.W*F.H;i++){const x=Math.abs(m[4*i]-o[4*i])+Math.abs(m[4*i+1]-o[4*i+1])+Math.abs(m[4*i+2]-o[4*i+2]);if(k[4*i]>250){haus++;if(x>12)neu++}else if(k[4*i]<2&&s[4*i]>252&&x>3)fremd++}
 let X=0,Y=0,n=0;for(let i=0;i<F.W*F.H;i++)if(k[4*i]>250){X+=i%F.W;Y+=(i/F.W)|0;n++}const q=A.sicht();return{haus,neu,fremd,x:q.x+X/n*q.k,y:q.y+Y/n*q.k,b:[X/n,Y/n].map(Math.round)}});console.log(JSON.stringify(mo));
ok(mo.haus>5000&&mo.neu/mo.haus>.7,'Haus steht im Foto');ok(mo.fremd<mo.haus*.02,'alles andere bleibt das Foto');
await p.click('#fab [data-fa="mal"]');await p.mouse.move(mo.x-20,mo.y);await p.mouse.down();await p.mouse.move(mo.x+20,mo.y,{steps:3});await p.mouse.up();
const vg=await ev(([x,y])=>{const A=CAD.fotoab,F=A.F,V=CAD.vis,m=V.daten(A.montage()),o=V.daten(F.bild),i=4*(y*F.W+x);return Math.abs(m[i]-o[i])+Math.abs(m[i+1]-o[i+1])},mo.b);ok(vg<=2,'angemalter Vordergrund liegt vor dem Haus');
await p.click('#fab [data-fa="rad"]');await p.mouse.move(mo.x-40,mo.y);await p.mouse.down();await p.mouse.move(mo.x+40,mo.y,{steps:4});await p.mouse.up();await p.click('#fab [data-fa="rad"]');
// 4) Stimmungsbild
await p.click('#fab [data-fa="art:ki"]');await p.fill('#fab [data-fi="satz"]','Holzfassade');await p.click('#fab [data-fa="ki"]');await p.waitForSelector('#bzKiN',{timeout:30000});
const ki=await ev(async()=>{const F=CAD.fotoab.F,K=CAD.bzserver.KI,b=await createImageBitmap(K.blob),c=document.createElement('canvas');c.width=F.W;c.height=F.H;c.getContext('2d').drawImage(b,0,0);const m=CAD.vis.daten(c),o=CAD.vis.daten(F.bild),df=(x,y)=>{const i=4*(y*F.W+x);return Math.abs(m[i]-o[i])+Math.abs(m[i+1]-o[i+1])+Math.abs(m[i+2]-o[i+2])};return{w:b.width,W:F.W,rand:[[20,20],[F.W-20,20],[20,F.H-20],[F.W-20,F.H-20]].map(q=>df(...q)),bz:window.__bz,st:document.querySelector('#bzKiSt').textContent}});console.log(JSON.stringify(ki));
ok(ki.w===ki.W&&ki.rand.every(v=>v===0),'Umgebung ist genau das Originalfoto');ok(ki.bz.ansicht==='foto'&&ki.bz.vorgabe&&ki.bz.prompt==='Holzfassade','Auftrag mit Foto und Karte');ok(/Originalfoto/.test(ki.st),'Meldung nennt das Originalfoto');
await p.screenshot({path:'/tmp/t166-ki.png'});
await ev(()=>{window.__eng=1});await p.click('[data-bzk="nochmals"]');await p.waitForFunction(()=>/Bildausschnitt verändert/.test(document.querySelector('#bzKiSt').textContent),null,{timeout:20000});ok(true,'anderer Ausschnitt wird abgelehnt');
await p.click('[data-bzk="zu"]');
// 5) schliessen und wieder öffnen
await p.click('#fab [data-fa="zu"]');ok(!await p.isVisible('#fab'),'geschlossen');await ev(()=>{CAD.fotoab.F.bild=null;CAD.fotoab.F.pins=[]});await p.click('#rdp [data-rd="blick:foto"]');await p.waitForSelector('#fab .kar');
const w=await ev(()=>[CAD.fotoab.F.pins.length,CAD.fotoab.F.name]);ok(w[0]===np&&w[1]==='t166.jpg','Foto und Ecken sind noch da');await p.keyboard.press('Escape');ok(!await p.isVisible('#fab'),'Esc schliesst');
}catch(e){errs.push(String(e).slice(0,600))}
console.log('errs',errs);await zu()})();
