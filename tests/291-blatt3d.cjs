// 3D-Ausschnitt auf den Detailplänen 1:20 (mod/blatt3d.js): kommt von selbst aufs Blatt, drehen und Grösse ziehen auf dem Blatt, folgt dem Modell, scharf im Druck
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ok=(b,t)=>{if(!b)errs.push('FEHLER '+t);console.log((b?'ok  ':'FEHLER ')+t)};
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false},b=C.SYMB.geoS(e).box;e.p=[x1-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',y0+1.1);setz('ZS2','lavabo',y0+1.8);setz('ZS3','dusche',y1-.45);C.commit()});
await p.click('#pbtree [data-g="pl"] [data-pb="nz:"]');
const bild=()=>p.evaluate(()=>{const i=document.querySelector('#svg image[data-b3]');return i?i.getAttribute('href'):''}),vp=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.shCur().vps.find(CAD.blatt3d.istB3)||null)));
const neuB=async alt=>{await p.waitForFunction(a=>{const v=CAD.shCur().vps.find(CAD.blatt3d.istB3),f=v&&CAD.blatt3d.foto(v.id),i=document.querySelector('#svg image[data-b3]');return i&&f&&f.g==='bild'&&i.getAttribute('href').length>2000&&i.getAttribute('href')===f.u&&f.sig.startsWith(CAD.VER+'|')&&f.u!==a},alt,{timeout:60000});return bild()};
let b=await neuB('');let v=await vp();ok(v&&b.startsWith('data:image/jpeg'),'3D-Ausschnitt steht von selbst auf dem Blatt');
ok(await p.evaluate(()=>/ohne Massstab/.test(document.querySelector('#svg').textContent)),'angeschrieben ohne Massstab');
const R=await p.evaluate(()=>{const v=CAD.shCur().vps.find(CAD.blatt3d.istB3),R=CAD.blatt3d.bauen(v.v.slice(3)),n=[Math.cos(R.az0*Math.PI/180),Math.sin(R.az0*Math.PI/180)],wc=CAD.M.symb.find(e=>e.id==='ZS1'),m=CAD.SYMB.symXf(wc),a=m([0,0]),c=m([0,1]);return{wand:(a[0]-c[0])*n[0]+(a[1]-c[1])*n[1],pl:R.teil.filter(t=>t.userData.k>=0&&t.material.map).length,k:R.K.length}});
ok(R.wand<0,'Vorgabe: Blick auf die Wand mit den Apparaten');ok(R.pl===R.k,'Wandplatten an allen Wänden ('+R.pl+')');
// anwählen, drehen
const mm=async(x,y)=>p.evaluate(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),L=CAD.LPV;return[r.left+L.ox+x*L.s,r.top+L.oy+y*L.s]},[x,y]),zieh=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:3});await p.mouse.move(...b,{steps:3});await p.mouse.up()};
await p.mouse.click(...await mm(v.x,v.y));await p.locator('#svg [data-b3g="dreh"]').waitFor({state:'visible'});
let g=await p.locator('#svg [data-b3g="dreh"]').boundingBox(),m0=[g.x+g.width/2,g.y+g.height/2];await zieh(m0,[m0[0]+80,m0[1]+30]);let w=await vp();ok(w.b3&&w.b3.az!==undefined&&w.b3.el>36&&w.x===v.x&&w.y===v.y,'Ziehen am Griff dreht den Blick, die Ansicht bleibt stehen');
let b2=await neuB(b);ok(b2!==b,'Bild gedreht');
// Grösse an der Ecke, Verschieben an der Fläche
g=await p.locator('#svg [data-b3g="e"]').last().boundingBox();const e0=[g.x+g.width/2,g.y+g.height/2],s=await p.evaluate(()=>CAD.LPV.s);await zieh(e0,[e0[0]+20*s,e0[1]+15*s]);w=await vp();ok(w.b3.w===190&&w.b3.h===146,'Ecke ziehen ändert die Grösse ('+w.b3.w+' × '+w.b3.h+')');
const a0=await mm(w.x-30,w.y-20);await zieh(a0,[a0[0]+20*s,a0[1]+10*s]);const y=await vp();ok(Math.abs(y.x-w.x-20)<=8&&Math.abs(y.y-w.y-10)<=8&&(y.x!==w.x),'Fläche ziehen verschiebt die Ansicht');
await p.fill('#props [data-b3f="el"]','60');await p.press('#props [data-b3f="el"]','Tab');ok((await vp()).b3.el===60,'Blickhöhe rechts eintippen');b=await neuB(b2);
// folgt dem Modell
await p.evaluate(()=>{CAD.M.symb=CAD.M.symb.filter(e=>e.id!=='ZS1');CAD.commit()});b2=await neuB(b);ok(b2!==b,'WC im Modell gelöscht: Bild zieht nach');
await p.evaluate(()=>CAD.undo());await neuB(b2);
// Druck: 300 dpi; im 3D bleibt nichts zurück
const D=await p.evaluate(async()=>{const S=CAD.shCur(),v=S.vps.find(CAD.blatt3d.istB3),t=CAD.paperSvg(S,true),h=t.match(/<image data-b3="[^"]*" href="(data:image\/jpeg[^"]*)"/)[1],i=new Image();i.src=h;await i.decode();return[i.naturalWidth/v.b3.w,CAD.renderer.clippingPlanes.length,/data-b3g/.test(t)]});ok(D[0]>=11.8,'im Druck 300 dpi');ok(D[1]===0&&!D[2],'Griffe und Schnitt bleiben aus dem Druck und dem 3D draussen');
// Vom Blatt genommen bleibt er weg
await p.evaluate(()=>{const S=CAD.shCur();CAD.LSEL=S.vps.findIndex(CAD.blatt3d.istB3);CAD.renderPlan();CAD.renderProps()});await p.click('#props [data-la="vdel"]');await p.click('#pbtree [data-g="pl"] [data-pb="nz:"]');ok(await vp()===null,'vom Blatt genommen: Nachführen bringt ihn nicht zurück');
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
