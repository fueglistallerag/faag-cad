// mod:fotobib – Büro-Bibliothek «Aus Foto …»: künstliches Foto (Canvas) mit Fliesen → Material (nahtlose Textur, mittlere Farbe),
// Farbe per Pipette, Objekt mit Referenzmass und Tiefe → in den Plan gesetzt (Rechteck mit Kreuz), Belag beim Raum, 3D: Kiste in richtiger Grösse, Boden mit Textur.
const {oeffnen}=require('./hilfe.cjs');const fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(c,t)=>{if(!c)errs.push('FEHLT: '+t);console.log((c?'ok  ':'XX  ')+t)};
try{
// Testbilder im Browser zeichnen
const bild=async(art)=>p.evaluate(art=>{const c=document.createElement('canvas');c.width=600;c.height=400;const g=c.getContext('2d');
 if(art==='fliesen'){g.fillStyle='#55595c';g.fillRect(0,0,600,400);for(let y=0;y<400;y+=50)for(let x=0;x<600;x+=50){g.fillStyle=((x+y)/50)%2?'#c8ccd0':'#b8bcc0';g.fillRect(x+2,y+2,46,46)}}
 else{g.fillStyle='#f4f4f2';g.fillRect(0,0,600,400);g.fillStyle='#8a5a2b';g.fillRect(100,150,400,180);g.fillStyle='#6d4420';g.fillRect(100,120,400,40)}
 return c.toDataURL('image/png').split(',')[1]},art);
const datei=async(n,art)=>{const f='/tmp/'+n;fs.writeFileSync(f,Buffer.from(await bild(art),'base64'));return f};
const F1=await datei('fotobib-fliesen.png','fliesen'),F2=await datei('fotobib-sofa.png','sofa');
const fotoLaden=async f=>{await p.evaluate(()=>{if(CAD.tool!=='symbol')CAD.setTool('symbol');CAD.toolOpt&&CAD.toolOpt()});await p.click('#topt [data-bibmgr]');await p.waitForSelector('#bibp.on',{timeout:5000});
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#bibp [data-bib="foto"]')]);ok(fc.isMultiple()===false,'Dateiwahl für ein Foto');
 const acc=await p.evaluate(()=>{const i=document.querySelector('input[data-fbfile]');return i&&i.accept+'|'+i.getAttribute('capture')});ok(acc==='image/*|environment','accept image/*, capture=environment (Handy-Kamera)');
 await fc.setFiles(f);await p.waitForSelector('#bibd.on [data-fb="art:material"]',{timeout:8000})};
const cvPt=async(x,y)=>{const b=await p.locator('#bibd [data-fbcv]').boundingBox();const s=b.width/600;return[b.x+x*s,b.y+y*s]};// Bild 600 px breit
const ziehen=async(a,b)=>{const A=await cvPt(...a),B=await cvPt(...b);await p.mouse.move(A[0],A[1]);await p.mouse.down();await p.mouse.move((A[0]+B[0])/2,(A[1]+B[1])/2,{steps:3});await p.mouse.move(B[0],B[1],{steps:3});await p.mouse.up()};
await p.click('[data-pb="l:EG"]');await p.waitForTimeout(400);
/* ---------- 1. Material ---------- */
await fotoLaden(F1);
ok(await p.evaluate(()=>/was zeigt es/i.test(document.querySelector('#bibd').textContent)),'Dialog: Art wählen (Material / Farbe / Objekt)');
await p.click('#bibd [data-fb="art:material"]');await p.waitForSelector('#bibd [data-fbcv]');
await ziehen([100,100],[300,300]);await p.waitForTimeout(200);
await p.fill('#bibd [data-fbf="name"]','Feinsteinzeug grau');await p.fill('#bibd [data-fbf="gr"]','100');await p.fill('#bibd [data-fbf="format"]','50×50');
const pv=await p.evaluate(()=>({tile:!!document.querySelector('#bibd [data-fbtile]'),hex:(document.querySelector('#bibd [data-fbhex]')||{}).textContent,r:CAD.fotobib.FB.rect.map(Math.round)}));console.log(JSON.stringify(pv));
ok(pv.tile&&/^#[0-9a-f]{6}$/.test(pv.hex),'Vorschau: Kachel und mittlere Farbe '+pv.hex);
ok(Math.abs(pv.r[0]-100)<4&&Math.abs(pv.r[2]-300)<4,'Rechteck im Foto gezogen');
await p.screenshot({path:'/tmp/fotobib-material.png'});
await p.click('#bibd [data-fb="ok"]');await p.waitForSelector('#bibp.on [data-bibo]',{timeout:5000});
const m=await p.evaluate(async()=>{const o=CAD.biblio.LIB.find(x=>x.typ==='material');if(!o)return null;const img=new Image();await new Promise(r=>{img.onload=r;img.src=o.tex});
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);const D=g.getImageData(0,0,c.width,c.height).data,N=c.width,px=(x,y)=>{const i=(y*N+x)*4;return D[i]+D[i+1]+D[i+2]};
 let e=0,ein=0;for(let y=0;y<N;y++){e+=Math.abs(px(0,y)-px(N-1,y));ein+=Math.abs(px(N/2,y)-px(N/2+1,y))}let e2=0;for(let x=0;x<N;x++)e2+=Math.abs(px(x,0)-px(x,N-1));
 return{N,kat:o.kat,prod:o.prod,hex:o.hex,rgb:o.rgb,gr:o.gr,format:o.format,rand:e/N,rand2:e2/N,innen:ein/N}});console.log(JSON.stringify(m));
ok(m&&m.N===512&&m.kat==='Material'&&m.prod==='Feinsteinzeug grau'&&m.gr===1&&m.format==='50×50','Bibliothekselement Typ Material, Textur 512 px, Kachel 100 cm, Format 50×50');
ok(m&&m.rgb[0]>120&&m.rgb[0]<200&&Math.abs(m.rgb[0]-m.rgb[2])<20,'mittlere Farbe grau '+(m&&m.hex));
ok(m&&m.rand<40&&m.rand2<40,'nahtlos: Ränder links/rechts und oben/unten passen ('+(m&&m.rand.toFixed(1))+'/'+(m&&m.rand2.toFixed(1))+')');
ok(await p.evaluate(()=>/Wählbar beim Raum/.test(document.querySelector('#bibp').textContent)),'Bibliothek: Material wählbar beim Raum');
await p.screenshot({path:'/tmp/fotobib-liste.png'});
await p.click('#bibp [data-bib="zu"]');
/* ---------- 2. Farbe per Pipette ---------- */
await fotoLaden(F1);await p.click('#bibd [data-fb="art:farbe"]');await p.waitForSelector('#bibd [data-fbcv]');
const q=await cvPt(25,25);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(150);
await p.fill('#bibd [data-fbf="name"]','Grau Fliese');await p.click('#bibd [data-fb="ok"]');await p.waitForSelector('#bibp.on',{timeout:5000});
const fa=await p.evaluate(()=>{const o=CAD.biblio.LIB.find(x=>x.typ==='farbe');return o&&{hex:o.hex,rgb:o.rgb,ral:o.ral,prod:o.prod}});console.log(JSON.stringify(fa));
ok(fa&&fa.prod==='Grau Fliese'&&Math.abs(fa.rgb[0]-0xb8)<6&&Math.abs(fa.rgb[2]-0xc0)<6,'Pipette: Farbe der Fliese '+(fa&&fa.hex)+(fa&&fa.ral?' '+fa.ral:''));
await p.click('#bibp [data-bib="zu"]');
/* ---------- 3. Objekt mit Referenzmass ---------- */
await fotoLaden(F2);await p.click('#bibd [data-fb="art:objekt"]');await p.waitForSelector('#bibd [data-fbcv]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>/BAUZENTRO-Server/.test(document.querySelector('#bibd').textContent)&&/Ohne Claude/.test(document.querySelector('#bibd [data-fbki]').textContent)),'Hinweis Bild-zu-3D-Dienst; ohne Claude klare Meldung');
await ziehen([100,120],[500,330]);
await p.click('#bibd [data-fb="mode:ref"]');await p.fill('#bibd [data-fbf="refCm"]','200');
for(const x of [100,500]){const r=await cvPt(x,340);await p.mouse.click(r[0],r[1]);await p.waitForTimeout(80)}
await p.waitForTimeout(150);
const wh=await p.evaluate(()=>({w:+document.querySelector('#bibd [data-fbf="w"]').value,h:+document.querySelector('#bibd [data-fbf="h"]').value}));console.log(JSON.stringify(wh));
ok(Math.abs(wh.w-200)<=3&&Math.abs(wh.h-105)<=4,'Referenzmass 200 cm: Breite '+wh.w+', Höhe '+wh.h+' cm');
await p.fill('#bibd [data-fbf="d"]','90');await p.fill('#bibd [data-fbf="name"]','Sofa Test');await p.selectOption('#bibd [data-fbf="kat"]','Möbel');
await p.screenshot({path:'/tmp/fotobib-objekt.png'});
await p.click('#bibd [data-fb="okset"]');await p.waitForTimeout(200);
const lo=await p.evaluate(()=>{const o=CAD.biblio.LIB.find(x=>x.typ==='objekt');return o&&{w:o.w,d:o.d,h:o.h,geo:o.geo&&o.geo.format,foto:/^data:image\/png/.test(o.foto||''),place:!!CAD.biblio.PLACE}});console.log(JSON.stringify(lo));
ok(lo&&lo.geo==='billboard'&&lo.foto&&lo.d===.9&&lo.place,'Objekt gespeichert (Foto freigestellt, geo billboard), Setzen läuft');
// freie Stelle in einem grossen Raum
const sp=await p.evaluate(()=>{const C=CAD,rs=C.M.rooms.filter(r=>r.lv===C.M.cur).map(r=>{let A=0,cx=0,cy=0;const P=r.poly;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],f=a[0]*b[1]-b[0]*a[1];A+=f;cx+=(a[0]+b[0])*f;cy+=(a[1]+b[1])*f}return{r,A:Math.abs(A/2),c:[cx/(3*A),cy/(3*A)]}}).sort((a,b)=>b.A-a.A);
 const x=rs[0],q=[x.c[0],x.c[1]-1.4];C.pv.cx=q[0];C.pv.cy=q[1];C.pv.s=45;C.renderPlan();return{id:x.r.id,c:q,s:C.W2S(q)}});
const box=await p.locator('#svg').boundingBox();await p.mouse.move(box.x+sp.s[0]-20,box.y+sp.s[1]);await p.mouse.move(box.x+sp.s[0],box.y+sp.s[1],{steps:4});await p.mouse.click(box.x+sp.s[0],box.y+sp.s[1]);await p.waitForTimeout(300);
await p.evaluate(c=>{CAD.pv.s=110;CAD.pv.cx=c[0];CAD.pv.cy=c[1]+.8;CAD.renderPlan()},sp.c);await p.waitForTimeout(200);
const e=await p.evaluate(()=>{const e=(CAD.M.bib||[]).find(x=>x.bib&&x.bib.prod==='Sofa Test');if(!e)return null;const g=document.querySelector(`#svg g[data-id="${e.id}"]`);return{id:e.id,w:e.w,d:e.d,h:e.h,kreuz:e.kreuz,paths:g?g.querySelectorAll('path').length:0,lab:(document.querySelector(`#svg [data-biblab="${e.id}"]`)||{}).textContent}});console.log(JSON.stringify(e));
ok(e&&e.w===2&&e.d===.9&&Math.abs(e.h-1.05)<.04&&e.kreuz===1&&e.paths>=1&&e.lab==='Sofa Test','im Plan gesetzt: 200×90 cm, Rechteck mit Kreuz und Name');
await p.screenshot({path:'/tmp/fotobib-plan.png'});
/* ---------- 4. Belag beim Raum ---------- */
await p.evaluate(id=>CAD.select(id),sp.id);await p.waitForTimeout(200);
await p.selectOption('#props select[data-fbr="b"]',{label:'Feinsteinzeug grau'});await p.waitForTimeout(200);
await p.evaluate(id=>CAD.select(id),sp.id);await p.waitForTimeout(150);
await p.selectOption('#props select[data-fbr="w"]',{label:'Grau Fliese'});await p.waitForTimeout(200);
const rr=await p.evaluate(id=>{const r=CAD.M.rooms.find(x=>x.id===id);return{fb:r.fb,fw:r.fw,b:!!r.bibB,w:!!r.bibW,stamp:document.querySelector('#svg').textContent.includes('Feinsteinzeug grau')}},sp.id);console.log(JSON.stringify(rr));
ok(rr.fb==='Feinsteinzeug grau'&&rr.fw==='Grau Fliese'&&rr.b&&rr.w,'Raum: Boden Material, Wand Farbe aus der Bibliothek');
ok(rr.stamp,'Raumstempel nennt den Bodenbelag');
/* ---------- 5. 3D ---------- */
await p.click('#pbtree >> text=3D-Ansicht');await p.waitForTimeout(1800);
const d3=await p.evaluate(({eid,rid})=>{let k=null,bel=null,wand=null;CAD.scene.traverse(m=>{if(m.name==='fotobib_'+eid)k=m;if(m.name==='belag_'+rid&&m.material.map)bel=m;if(m.name==='belag_'+rid&&!m.material.map)wand=m});
 if(!k)return null;k.updateMatrixWorld(true);const b=new CAD.THREE.Box3().setFromObject(k),s=b.getSize(new CAD.THREE.Vector3());
 return{sx:+s.x.toFixed(3),sy:+s.y.toFixed(3),sz:+s.z.toFixed(3),front:!!k.material[4].map,bel:!!bel,img:!!(bel&&bel.material.map.image),uv:!!(bel&&bel.geometry.attributes.uv),wand:!!wand,wcol:wand&&'#'+wand.material.color.getHexString()}},{eid:e&&e.id,rid:sp.id});console.log(JSON.stringify(d3));
ok(d3&&Math.abs(Math.max(d3.sx,d3.sz)-2)<.01&&Math.abs(Math.min(d3.sx,d3.sz)-.9)<.01&&Math.abs(d3.sy-1.05)<.04&&d3.front,'3D: Kiste 2.00 × 0.90 × 1.05 m mit Foto vorne');
ok(d3&&d3.bel&&d3.img&&d3.uv,'3D: Boden mit Textur aus dem Foto');
ok(d3&&d3.wand,'3D: Wandbelag in der Farbe '+(d3&&d3.wcol));
await p.click('#cut');await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/fotobib-3d.png'});
ok(await p.evaluate(id=>{let n=0;CAD.scene.traverse(m=>{if(m.name==='fotobib_'+id)n++});return n===1},e&&e.id),'«Oben offen»: Kiste weiterhin da');
}catch(x){errs.push('FEHLER '+(x&&x.stack||x))}
console.log('errs',JSON.stringify(errs));await zu()})();
