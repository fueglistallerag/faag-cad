// mod:spitz – spitze Wandecken: keine Zacken, kein Überstand der Linien, Schraffur endet auf der Gehrung.
// Wände werden echt mit dem Wandwerkzeug gezeichnet (30°, 45°, 60°, auch Holzbau mit dünnen Platten wie im Bild von Christian),
// dann im SVG (Bildschirm und exportiertes Blatt) gemessen.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
const box=await p.locator('#svg').boundingBox();
const S=async q=>{const s=await p.evaluate(q=>CAD.W2S(q),q);return[box.x+s[0],box.y+s[1]]};
// leeres Projekt, Werkplan 1:50
await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);C.commit();C.setScale(50);C.pv.cx=12;C.pv.cy=1;C.pv.s=45;C.renderPlan()});
await p.keyboard.press('Escape');await p.evaluate(()=>{CAD.bedienung2.REF='achse'});// auch Dämmung im spitzen Winkel innen prüfen
const typ=async cmd=>{await p.fill('#cmd',cmd);await p.press('#cmd','Enter');await p.waitForTimeout(300);
 if(await p.locator('#kiPrev').isVisible().catch(()=>false)){await p.locator('#kiPrev button',{hasText:'Ausführen'}).first().click();await p.waitForTimeout(300)}
 return p.evaluate(()=>CAD.wtype)};
// Fälle: Winkel, Wandtyp (Befehl), Drehsinn (Dämmung innen/aussen im spitzen Winkel)
const FAELLE=[{g:30,cmd:'wand BA 17.5 + WD 16',x:0,sg:1},{g:45,cmd:'wand HR 12 + WD 16',x:6,sg:1},{g:60,cmd:'wand HR 12 + WD 16',x:12,sg:1},{g:60,cmd:'wand HR 12 + WD 16',x:18,sg:-1},{g:30,cmd:'wand HR 12 + WD 16',x:24,sg:-1}];
for(const f of FAELLE){f.typ=await typ(f.cmd);
 if(await p.evaluate(()=>CAD.tool)!=='wall'){await p.click('[data-t="wall"]');await p.waitForTimeout(200)}
 const r=f.g*Math.PI/180,c=[f.x,0],L=3.2,A=[f.x+L,0],B=[f.x+L*Math.cos(r),f.sg*L*Math.sin(r)];
 await p.evaluate(f=>{const C=window.CAD;C.pv.cx=f.x+1.2;C.pv.cy=f.sg*1.2;C.pv.s=110;C.renderPlan()},f);await p.waitForTimeout(100);
 const n0=await p.evaluate(()=>CAD.M.walls.length);
 for(const q of [A,c,B]){const s=await S(q);const tb=await p.locator("#topt").boundingBox().catch(()=>null);if(tb&&s[0]>=tb.x&&s[0]<=tb.x+tb.width&&s[1]>=tb.y&&s[1]<=tb.y+tb.height)console.log("FEHLER: Klickpunkt unter dem Werkzeugfeld");await p.mouse.move(s[0],s[1],{steps:4});await p.waitForTimeout(60);await p.mouse.click(s[0],s[1]);await p.waitForTimeout(120)}
 await p.keyboard.press('Escape');await p.waitForTimeout(150);
 f.ids=await p.evaluate(n0=>CAD.M.walls.slice(n0).map(w=>w.id),n0);
 const ang=await p.evaluate(ids=>{const ws=ids.map(id=>CAD.M.walls.find(w=>w.id===id));if(ws.length!==2)return null;const u=w=>{const v=[w.b[0]-w.a[0],w.b[1]-w.a[1]],l=Math.hypot(...v);return[v[0]/l,v[1]/l]};const g=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02,[v,w]=ws,c=g(v.a,w.a)||g(v.a,w.b)?v.a:v.b,r=x=>{const e=u(x);return g(x.a,c)?e:[-e[0],-e[1]]},a=r(v),b=r(w);return Math.acos(a[0]*b[0]+a[1]*b[1])*180/Math.PI},f.ids);
 f.ang=ang;f.c=await p.evaluate(ids=>{const [w,v]=ids.map(id=>CAD.M.walls.find(w=>w.id===id)),nah=q=>Math.min(Math.hypot(q[0]-v.a[0],q[1]-v.a[1]),Math.hypot(q[0]-v.b[0],q[1]-v.b[1]));return[...(nah(w.a)<nah(w.b)?w.a:w.b)]},f.ids);
 ok(ang!==null&&Math.abs(ang-f.g)<1.5,`${f.g}° (${await p.evaluate(t=>CAD.WT[t].kurz,f.typ)}): zwei Wände gezeichnet, Winkel ${ang&&ang.toFixed(1)}°`)}
await p.keyboard.press('Escape');

// Messung an jeder Ecke
const messen=async(sc,zoom)=>{const R=[];for(const f of FAELLE){R.push(await p.evaluate(([f,sc,zoom])=>{const C=window.CAD;C.sel=null;C.setScale(sc);C.pv.cx=f.c[0];C.pv.cy=f.c[1];C.pv.s=zoom;C.renderPlan();
  const m=C.spitz.ueberstand(f.c,1.0);
  // Schraffur (Dämmung): Grenzen der Clipflächen an der Ecke liegen auf der Gehrung (Linie Aussenecke–Innenecke)
  const I=f.ids.map(id=>C.infC.get(id)),ws=f.ids.map(id=>C.M.walls.find(w=>w.id===id));
  const ib=ws.map((w,k)=>Math.hypot(w.a[0]-f.c[0],w.a[1]-f.c[1])<.05?I[k].u:[-I[k].u[0],-I[k].u[1]]);
  const xl=(q1,v1,q2,v2)=>{const den=v1[0]*v2[1]-v1[1]*v2[0],d=[q2[0]-q1[0],q2[1]-q1[1]],t=(d[0]*v2[1]-d[1]*v2[0])/den;return[q1[0]+v1[0]*t,q1[1]+v1[1]*t]};
  const face=(k,s)=>[f.c[0]+I[k].n[0]*s*I[k].T/2,f.c[1]+I[k].n[1]*s*I[k].T/2];
  const so=ws.map((w,k)=>{const o=ib[1-k],n=I[k].n;return(o[0]*n[0]+o[1]*n[1])>0?-1:1});
  const Xo=xl(face(0,so[0]),I[0].u,face(1,so[1]),I[1].u),Xi=xl(face(0,-so[0]),I[0].u,face(1,-so[1]),I[1].u);
  const mv=[Xi[0]-Xo[0],Xi[1]-Xo[1]],ml=Math.hypot(...mv),dM=q=>Math.abs(((q[0]-Xo[0])*mv[1]-(q[1]-Xo[1])*mv[0])/ml);
  let nClip=0,schief=0,dmax=0;
  if(sc<=50)for(const cp of document.querySelectorAll('#svg clipPath:not([id^="wli"]) polygon')/* wli = mod:linieninnen, keine Schraffur */){const P=cp.getAttribute('points').trim().split(/\s+/).map(s=>C.S2W(...s.split(",").map(Number)));
   const near=P.filter(q=>Math.hypot(q[0]-f.c[0],q[1]-f.c[1])<ml*1.2+.05);if(!near.length)continue;nClip++;
   for(const q of near){const d=dM(q);dmax=Math.max(dmax,d);if(d>.0005)schief++}}
  // Wandflächen der Dämmung: Ende auf der Gehrung
  let flD=0;for(const z of C.waendezu.flaechen(C.M.cur)){if(!f.ids.includes(z.w)||z.mat!=='daemm')continue;for(const q of z.p)if(Math.hypot(q[0]-f.c[0],q[1]-f.c[1])<ml*1.2+.05)flD=Math.max(flD,dM(q))}
  return{name:f.g+'°/'+(f.sg>0?'links':'rechts'),...m,nClip,schief,dmax:+(dmax*1000).toFixed(2),flD:+(flD*1000).toFixed(2)}},[f,sc,zoom]))}return R};
for(const [sc,zoom] of [[50,320],[100,160],[20,700]]){const R=await messen(sc,zoom);
 for(const r of R){
  ok(r.aus<=1.0,`1:${sc} ${r.name}: keine Linie mehr als 1 mm ausserhalb der Wände (max ${r.aus} mm)`);
  ok(r.ueber<=r.h*0.6+0.02,`1:${sc} ${r.name}: keine Zacke/kein Überstand an der Spitze (max ${r.ueber} mm über die halbe Strichbreite ${r.h} mm)`+(r.ueber>r.h*0.6+0.02?' bei '+JSON.stringify(r.wo):''));
  ok(r.flD<=0.5,`1:${sc} ${r.name}: Dämmung endet auf der Gehrung (Abweichung ${r.flD} mm)`);
  if(sc<=50)ok(r.nClip>0&&r.schief===0,`1:${sc} ${r.name}: Schraffur geschnitten auf der Gehrung (${r.nClip} Flächen, max ${r.dmax} mm daneben)`)}}

// Bildschirmfoto wie im Bild von Christian (60°, Holzbau, Dämmung innen)
const f60=FAELLE[2];
await p.evaluate(f=>{const C=window.CAD;C.setScale(50);C.pv.cx=f.c[0]+.45;C.pv.cy=f.c[1]+.25;C.pv.s=650;C.renderPlan()},f60);await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/spitz-ergebnis.png',clip:{x:box.x,y:box.y,width:Math.min(1000,box.width),height:Math.min(620,box.height)}});
await p.evaluate(f=>{const C=window.CAD;C.setScale(50);C.pv.cx=f.c[0]+.3;C.pv.cy=f.c[1];C.pv.s=650;C.renderPlan()},FAELLE[0]);await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/spitz-30.png',clip:{x:box.x,y:box.y,width:Math.min(1000,box.width),height:Math.min(620,box.height)}});

// Export (SVG-Blatt): gleiche Linien, gleiche Messung
const ex=await p.evaluate(F=>{const C=window.CAD;C.setScale(50);const db=C.direktBlatt;C.direktBlatt=null;/* Blattansicht messen: im Planblatt liegt die Ansicht verschoben */const m=C.sheetMarkup();C.direktBlatt=db;if(!m)return null;C.pv.s=4*1000/50;/* Blatt zeichnet mit 4 Punkten je mm, unabhängig vom Zoom */const doc=new DOMParser().parseFromString(m,'image/svg+xml');
 const out=F.map(f=>{const r=C.spitz.ueberstand(f.c,1.0,doc.documentElement);return r&&{n:f.g,aus:r.aus,ueber:r.ueber,h:r.h,np:r.n}});C.setBlatt(false);return out},FAELLE);
ok(ex&&ex.length===FAELLE.length&&ex.every(r=>r&&r.np>0),'Export: SVG-Blatt erzeugt, Ecken gefunden');
if(ex)for(const r of ex)ok(r&&r.aus<=1.0&&r.ueber<=r.h*0.6+0.02,`Export ${r&&r.n}°: kein Überstand (aus ${r&&r.aus} mm, über ${r&&r.ueber} mm)`);
console.log('errs',errs);await zu()})();
