// mod:waendezu – Wände immer geschlossen: Ecken 15°…165°, L/T/Kreuz, drei Wände an einem Punkt, zwei Wandtypen mit Dämmung,
// Wandende knapp neben/in der Wand, Garage flächig am Haus (doppelte Dämmung). Geometrisch geprüft: keine Lücke in der Ecke,
// keine Überlappung von Schichtflächen verschiedener Wände, kein Überstand, keine offenen Umrisslinien (1:100).
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});
p.on('pageerror',e=>console.log('STACK',e.stack));
const box=await p.locator('#svg').boundingBox();

// ---------- Szene: alle Fälle nebeneinander ----------
const FAELLE=await p.evaluate(()=>{const C=window.CAD;C.sel=null;C.M=C.blank();C.setModel(C.M);
 const W=(a,b,t)=>{const w={id:C.nid('W'),lv:'EG',a:[...a],b:[...b],type:t||'AW36'};C.M.walls.push(w);return w};
 const F=[];const rot=(v,g)=>{const r=g*Math.PI/180;return[v[0]*Math.cos(r)-v[1]*Math.sin(r),v[0]*Math.sin(r)+v[1]*Math.cos(r)]};
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k];
 // Reihe 1: Ecken 15°…165° (Innenwinkel), Aussenwand mit Dämmung aussen
 let x=0;for(let g=15;g<=165;g+=15){const c=[x+3,0],d2=[-Math.cos(g*Math.PI/180),Math.sin(g*Math.PI/180)];
  const w1=W([x+.2,0],c),w2=W(c,add(c,mul(d2,2.6)));F.push({n:'Ecke '+g+'°',ids:[w1.id,w2.id],c,art:'L',g});x+=g<90?4.2:3.6}
 // Reihe 2: zwei Wandtypen, T, Kreuz, drei Wände, Toleranz
 let y=-6;x=0;
 {const c=[x+3,y];const w1=W([x+.2,y],c,'AW38'),w2=W(c,[x+3,y+2.6],'AW36');F.push({n:'Ecke Beton/Backstein 90°',ids:[w1.id,w2.id],c,art:'L',g:90})}x+=4.5;
 {const c=[x+3,y];const w1=W([x+.2,y],c,'AW36'),w2=W(c,add(c,mul([-Math.cos(Math.PI/3),Math.sin(Math.PI/3)],2.6)),'AW38');F.push({n:'Ecke Backstein/Beton 60°',ids:[w1.id,w2.id],c,art:'L',g:60})}x+=4.5;
 {const c=[x+1.6,y];const w1=W([x,y],[x+3.4,y],'AW36'),w2=W([x+1.6,y+2.4],[x+1.6,y],'IW15');F.push({n:'T innen',ids:[w1.id,w2.id],c,art:'T'})}x+=4.2;
 {const c=[x+1.6,y];const w1=W([x,y],[x+3.4,y],'AW36'),w2=W([x+1.6,y-2.4],[x+1.6,y],'AW38');F.push({n:'T aussen (Beton an Dämmung)',ids:[w1.id,w2.id],c,art:'T'})}x+=4.2;
 {const c=[x+1.6,y];const w1=W([x,y],[x+3.4,y],'AW36'),w2=W(add([x+1.6,y],mul([-.5,.866],2.6)),[x+1.6,y+.04],'IW15');F.push({n:'T schräg, 4 cm zu kurz',ids:[w1.id,w2.id],c,art:'T'})}x+=4.2;
 {const c=[x+1.6,y];const w1=W([x,y],[x+3.4,y],'AW36'),w2=W([x+1.6,y+2.4],[x+1.6,y+.11],'IW15');F.push({n:'T, 5 cm vor der Fläche',ids:[w1.id,w2.id],c,art:'T'})}x+=4.2;
 {const c=[x+1.6,y];const w1=W([x,y],[x+1.6,y],'AW36'),w2=W([x+1.6,y],[x+3.4,y],'AW36'),w3=W([x+1.6,y],[x+1.6,y+2.4],'IW15'),w4=W([x+1.6,y],[x+1.6,y-2.4],'IW15');F.push({n:'Kreuz (4 Enden)',ids:[w1.id,w2.id,w3.id,w4.id],c,art:'K'})}x+=4.2;
 // Reihe 3: drei Wände an einem Punkt, Garage
 y=-12;x=0;
 {const c=[x+1.6,y];const w1=W([x,y],c,'AW36'),w2=W(c,[x+3.4,y],'AW36'),w3=W([x+1.6,y+2.4],c,'IW15');F.push({n:'T aus 3 Enden',ids:[w1.id,w2.id,w3.id],c,art:'K'})}x+=4.5;
 {const c=[x+1.8,y];const w1=W(c,add(c,[0,2.4]),'IW15'),w2=W(c,add(c,mul([.866,-.5],2.4)),'IW15'),w3=W(c,add(c,mul([-.866,-.5],2.4)),'IW15');F.push({n:'Y (3 × 120°)',ids:[w1.id,w2.id,w3.id],c,art:'Y'})}x+=4.5;
 {const c=[x+.3,y+2.6];const w1=W([x+3,y+2.6],c,'AW36'),w2=W(c,[x+.3,y],'AW36'),w3=W(add(c,mul([.7071,-.7071],2.8)),c,'IW15');F.push({n:'Ecke mit Schrägwand hinein',ids:[w1.id,w2.id,w3.id],c,art:'Y'})}x+=4.5;
 {const c=[x+1.8,y];const w1=W([x,y],c,'AW36'),w2=W(c,[x+3.6,y],'AW36'),w3=W(add(c,mul([.5,.866],2.4)),c,'IW15');F.push({n:'Flucht + Schrägwand 60°',ids:[w1.id,w2.id,w3.id],c,art:'K'})}x+=4.5;
 {const c=[x+1.8,y];const w1=W([x,y],[x+3.6,y],'AW36'),w2=W(add(c,mul([.866,.5],2.6)),c,'IW15');F.push({n:'T schräg 30°',ids:[w1.id,w2.id],c,art:'T'})}x+=4.5;
 {const c=[x+2.6,y];const w1=W([x,y],c,'AW36'),w2=W(c,[x+2.6,y+2.4],'AW36'),w3=W(add(c,mul([.7071,-.7071],2.4)),c,'IW15');F.push({n:'Schrägwand von aussen an die Ecke',ids:[w1.id,w2.id,w3.id],c,art:'Y'})}x+=4.5;
 // Reihe 4: Garage flächig am Hauptbau (Beton+Dämmung an Backstein+Dämmung)
 y=-18;x=0;
 {const h=W([x,y],[x+4,y],'AW36'),g=W([x+3.5,y-.1875],[x+.5,y-.1875],'AW38');
  C.M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',nutz:'Wohnen',poly:[[x,y],[x+4,y],[x+4,y+2],[x,y+2]]},{id:C.nid('R'),lv:'EG',name:'Garage',nutz:'Abstellen',poly:[[x+.5,y-.38],[x+3.5,y-.38],[x+3.5,y-2.5],[x+.5,y-2.5]]});
  C.M.walls.splice(C.M.walls.indexOf(g),1);F.G1=g;C.M.seq=(C.M.seq||0)+1;// wird nach dem Aufbau wie gezeichnet hinzugefügt
  F.push({n:'Garage: Dämmungen übereinander',ids:[h.id,g.id],c:[x+2,y-.2],art:'G',g:g.id})}x+=5;
 {const h=W([x,y],[x+4,y],'AW36'),g=W([x+3.5,y-.3475],[x+.5,y-.3475],'AW38');
  C.M.rooms.push({id:C.nid('R'),lv:'EG',name:'Garage 2',nutz:'Abstellen',poly:[[x+.5,y-.54],[x+3.5,y-.54],[x+3.5,y-2.5],[x+.5,y-2.5]]});
  F.push({n:'Garage: Dämmungen nebeneinander',ids:[h.id,g.id],c:[x+2,y-.3],art:'G2',g:g.id})}x+=5;
 C.joints();C.commit();C.setScale(50);
 // Garagenwand als eigene Änderung (wie gezeichnet) → doppelte Dämmung wird zusammengelegt
 F.G1.id=C.nid('W');F.find(f=>f.art==='G').ids[1]=F.G1.id;F.find(f=>f.art==='G').g=F.G1.id;C.M.walls.push(F.G1);delete F.G1;C.commit();
 return F});
await p.waitForTimeout(400);
await p.keyboard.press('Escape');

// ---------- Prüfgeometrie im Browser ----------
const pruefe=()=>p.evaluate(F=>{const C=window.CAD;const Z=C.waendezu.flaechen('EG');
 const inP=(q,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
 const res=[];
 for(const f of F){const mine=Z.filter(z=>f.ids.includes(z.w));const R=1.6,st=.01;let lap=0,lapMat=0,hole=0,cov=0;
  // Raster um den Knoten: belegt? überlappt (verschiedene Wände)? Lücke = unbelegte Zelle ohne Weg nach aussen
  const N=Math.round(2*R/st),grid=new Uint8Array(N*N);const pts=[];
  const bb=mine.map(z=>{const xs=z.p.map(q=>q[0]),ys=z.p.map(q=>q[1]);return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});
  for(let iy=0;iy<N;iy++)for(let ix=0;ix<N;ix++){const q=[f.c[0]-R+(ix+.5)*st+.000137,f.c[1]-R+(iy+.5)*st+.000291];const hit=[];
   mine.forEach((z,k)=>{const b=bb[k];if(q[0]<b[0]||q[0]>b[2]||q[1]<b[1]||q[1]>b[3])return;if(inP(q,z.p))hit.push(z)});
   if(hit.length){grid[iy*N+ix]=1;cov++;const ws=new Set(hit.map(h=>h.w));if(ws.size>1){lap++;if(new Set(hit.map(h=>h.mat)).size>1)lapMat++}}}
  // Flutfüllung von aussen
  const seen=new Uint8Array(N*N),stack=[];for(let i=0;i<N;i++){for(const k of [i,(N-1)*N+i,i*N,i*N+N-1])if(!grid[k]&&!seen[k]){seen[k]=1;stack.push(k)}}
  while(stack.length){const k=stack.pop(),ix=k%N,iy=(k-ix)/N;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=ix+dx,y=iy+dy;if(x<0||y<0||x>=N||y>=N)continue;const j=y*N+x;if(!grid[j]&&!seen[j]){seen[j]=1;stack.push(j)}}}
  for(let k=0;k<N*N;k++)if(!grid[k]&&!seen[k])hole++;
  // ideale Ecke: Punkte knapp innerhalb der Aussenecke müssen belegt sein, knapp ausserhalb leer
  let ecke=null;
  if(f.art==='L'){const ws=f.ids.map(id=>C.M.walls.find(w=>w.id===id)),I=ws.map(w=>C.infC.get(w.id));
   const ib=ws.map((w,k)=>{const at0=Math.hypot(w.a[0]-f.c[0],w.a[1]-f.c[1])<.05;return at0?I[k].u:[-I[k].u[0],-I[k].u[1]]});
   const so=ws.map((w,k)=>{const o=ib[1-k],n=I[k].n;return(o[0]*n[0]+o[1]*n[1])>0?-1:1});
   const face=(k,sg)=>({q:[f.c[0]+I[k].n[0]*sg*I[k].T/2,f.c[1]+I[k].n[1]*sg*I[k].T/2],v:I[k].u});
   const xl=(l1,l2)=>{const den=l1.v[0]*l2.v[1]-l1.v[1]*l2.v[0],d=[l2.q[0]-l1.q[0],l2.q[1]-l1.q[1]],t=(d[0]*l2.v[1]-d[1]*l2.v[0])/den;return[l1.q[0]+l1.v[0]*t,l1.q[1]+l1.v[1]*t]};
   const Xo=xl(face(0,so[0]),face(1,so[1])),Xi=xl(face(0,-so[0]),face(1,-so[1]));
   const bis=[(ib[0][0]+ib[1][0]),(ib[0][1]+ib[1][1])],bl=Math.hypot(...bis),bi=[bis[0]/bl,bis[1]/bl];
   const occ=q=>mine.some(z=>inP(q,z.p));
   const occ2=q=>occ([q[0]+bi[1]*.0005,q[1]-bi[0]*.0005])||occ([q[0]-bi[1]*.0005,q[1]+bi[0]*.0005]);// neben der Gehrungslinie
   const inA=occ2([Xo[0]+bi[0]*.012,Xo[1]+bi[1]*.012]),inB=occ2([Xi[0]-bi[0]*.012,Xi[1]-bi[1]*.012]);
   const outA=occ([Xo[0]-bi[0]*.012,Xo[1]-bi[1]*.012]);
   // über die Aussenfläche der anderen Wand hinaus darf nichts vorstehen
   let ueber=0;for(const k of [0,1]){const o=1-k;for(let s=.02;s<.6;s+=.03)for(const d of [-.45,-.25,0,.25,.45]){const q=[Xo[0]-ib[k][0]*s+I[k].n[0]*d*I[k].T,Xo[1]-ib[k][1]*s+I[k].n[1]*d*I[k].T];
     const of=face(o,so[o]),sd=((q[0]-of.q[0])*I[o].n[0]+(q[1]-of.q[1])*I[o].n[1])*so[o];if(sd>.005&&occ(q))ueber++}}
   ecke={aussenBelegt:inA,innenBelegt:inB,aussenLeer:!outA,ueber}}
  res.push({n:f.n,cov,lap,lapMat,hole,ecke})}
 return res},FAELLE);
const zeigen=async(sc,name)=>{await p.evaluate(sc=>{const C=window.CAD;C.setScale(sc);C.pv.cx=27;C.pv.cy=-5;C.pv.s=sc>=100?24:26;C.renderPlan()},sc);await p.waitForTimeout(200);await p.screenshot({path:name})};

let R=await pruefe();
for(const r of R){const e=r.ecke;const txt=`${r.n}: Lücken ${r.hole}, Überlappung ${r.lap}${e?`, Aussenecke ${e.aussenBelegt?'belegt':'LEER'}, Innenecke ${e.innenBelegt?'belegt':'LEER'}, Überstand ${e.ueber}`:''}`;
 ok(r.hole===0&&r.lap===0&&(!e||(e.aussenBelegt&&e.innenBelegt&&e.aussenLeer&&e.ueber===0))&&r.cov>0,txt)}
const st=await p.evaluate(()=>window.CAD.waendezu.stat);console.log('Knoten',JSON.stringify(st));

// ---------- Umrisslinien: kein offenes Ende in der Nähe der Knoten (1:50 und 1:100) ----------
const offen=sc=>p.evaluate(([F,sc])=>{const C=window.CAD;C.setScale(sc);const res=[];
 for(const f of F){C.pv.cx=f.c[0];C.pv.cy=f.c[1];C.pv.s=sc>=100?160:200;C.renderPlan();
  const g=[...document.querySelectorAll('#svg g[stroke-linecap][pointer-events="none"]')].pop();const L=[...g.querySelectorAll('line')].map(l=>({a:[+l.getAttribute('x1'),+l.getAttribute('y1')],b:[+l.getAttribute('x2'),+l.getAttribute('y2')],w:+l.getAttribute('stroke-width')}));
  const dSeg=(p,l)=>{const v=[l.b[0]-l.a[0],l.b[1]-l.a[1]],q=[p[0]-l.a[0],p[1]-l.a[1]],L2=v[0]*v[0]+v[1]*v[1]||1e-9,t=Math.max(0,Math.min(1,(q[0]*v[0]+q[1]*v[1])/L2));return Math.hypot(q[0]-v[0]*t,q[1]-v[1]*t)};
  const c=C.W2S(f.c),R=C.pv.s*1.0;let n=0,ue=0;
  // Überstand: wirksames Linienende (mit Linienkappe) muss an einer Wandfläche liegen
  const PS=C.waendezu.flaechen('EG').map(z=>z.p.map(C.W2S));
  const inP=(q,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
  const capOf=l=>l.getAttribute('stroke-linecap')||g.getAttribute('stroke-linecap')||'butt';
  [...g.querySelectorAll('line')].forEach(el=>{const a=[+el.getAttribute('x1'),+el.getAttribute('y1')],b=[+el.getAttribute('x2'),+el.getAttribute('y2')],w=+el.getAttribute('stroke-width'),Lv=Math.hypot(b[0]-a[0],b[1]-a[1]);if(Lv<1e-6)return;
   const u=[(b[0]-a[0])/Lv,(b[1]-a[1])/Lv],k=capOf(el)==='square'?w/2:0;
   for(const [e,sg] of [[a,-1],[b,1]]){if(Math.hypot(e[0]-c[0],e[1]-c[1])>R)continue;const q=[e[0]+sg*u[0]*k,e[1]+sg*u[1]*k];
    // Ecke der Linie (quer ± halbe Breite) darf nicht aus der Wand herausragen
    let worst=0;for(const s2 of [-1,1]){const r=[q[0]-u[1]*s2*w/2,q[1]+u[0]*s2*w/2];if(PS.some(P=>inP(r,P)))continue;
     let d=1e9;for(const P of PS)for(let i=0,j=P.length-1;i<P.length;j=i++)d=Math.min(d,dSeg(r,{a:P[j],b:P[i]}));worst=Math.max(worst,d)}
    if(worst>w/2+1.5)ue++}});
  L.forEach((l,i)=>{for(const e of [l.a,l.b]){if(Math.hypot(e[0]-c[0],e[1]-c[1])>R)continue;if(!L.some((m,j)=>j!==i&&dSeg(e,m)<=Math.max(1.2,m.w/2+.6)))n++}});
  res.push([f.n,n,L.length,ue])}
 return res},[FAELLE,sc]);
for(const sc of [50,100]){const r=await offen(sc);const bad=r.filter(x=>x[1]>0);ok(!bad.length,`1:${sc} keine offenen Linienenden an den Knoten`+(bad.length?' – '+bad.map(x=>x[0]+' ('+x[1]+')').join(', '):''));
 const ub=r.filter(x=>x[3]>0);ok(!ub.length,`1:${sc} keine überstehenden Linien an den Knoten`+(ub.length?' – '+ub.map(x=>x[0]+' ('+x[3]+')').join(', '):''))}

// ---------- Garage: doppelte Dämmung ----------
const gar=await p.evaluate(F=>{const C=window.CAD;const f=F.find(x=>x.art==='G'),g=C.M.walls.find(w=>w.id===f.g);const ans=document.querySelector('#ans').textContent;
 return{typ:g.type,ly:C.WT[g.type].layers.map(l=>l[0]).join('+'),ans,btn:!!document.querySelector('#ans .wzundo'),y:g.a[1]}},FAELLE);
ok(/2 Dämmungen zusammengelegt/.test(gar.ans)&&gar.btn,'Meldung «2 Dämmungen zusammengelegt – rückgängig?»: '+gar.ans.slice(0,90));
ok(gar.ly==='beton','Garagenwand ohne Dämmung, nur Beton ('+gar.typ+')');
ok(Math.abs(gar.y-(-18-.1875-.08))<1e-6,'Kern der Garagenwand bleibt an seinem Platz (Achse '+gar.y.toFixed(4)+')');
R=await pruefe();{const r=R.find(x=>/übereinander/.test(x.n));ok(r.lap===0&&r.hole===0,'Garage nach dem Zusammenlegen: keine Überlappung, keine Lücke ('+r.lap+'/'+r.hole+')')}
let chk=await p.evaluate(()=>{const C=window.CAD;C.checks();return(C.CHK||[]).map(c=>c[1])});
ok(chk.some(t=>/Zwei Dämmungen nebeneinander \(je 16 cm\)/.test(t)),'Prüfung meldet zwei Dämmungen nebeneinander');
ok(!chk.some(t=>/übereinander/.test(t)),'übereinander ist erledigt (keine Meldung)');
// rückgängig? (Knopf in der Meldung)
await p.click('#ans .wzundo');await p.waitForTimeout(300);
chk=await p.evaluate(F=>{const C=window.CAD;C.checks();const g=C.M.walls.find(w=>w.id===F.find(x=>x.art==='G').g);return{t:(C.CHK||[]).map(c=>c[1]),typ:g.type}},FAELLE);
ok(chk.typ==='AW38'&&chk.t.some(t=>/Zwei Dämmungen übereinander/.test(t)),'rückgängig: wieder zwei Dämmungen, Eintrag in der Prüfung ('+chk.typ+')');
// Schnellkorrektur in der Prüfung: Marke im Plan anklicken, «Eine weglassen»
await p.evaluate(F=>{const C=window.CAD;C.setScale(50);const f=F.find(x=>x.art==='G2');C.pv.cx=f.c[0];C.pv.cy=f.c[1];C.pv.s=120;C.renderPlan()},FAELLE);
if(await p.evaluate(()=>!!window.CAD.chkLater))await p.waitForTimeout(1500);
const gid=FAELLE.find(x=>x.art==='G2').g;
await p.evaluate(id=>window.CAD.select(id),gid);await p.waitForTimeout(200);// Hinweise zeigen ihre Marke erst am gewählten Bauteil (mod:plausi 19.12.2026)
const mk=await p.$(`[data-hgm="${gid}"]`);ok(!!mk,'Marke im Plan an der Garagenwand');
if(mk){const bb=await mk.boundingBox();await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(200);
 const fx=await p.$('#hgpop button[data-fix]');ok(!!fx&&/weglassen/i.test(await fx.textContent()),'Prüfung bietet «Eine weglassen» an');
 if(fx){await fx.click();await p.waitForTimeout(300)}}
const g2=await p.evaluate(gid=>{const C=window.CAD;const g=C.M.walls.find(w=>w.id===gid)||C.M.walls.find(w=>/~oD/.test(w.type)&&Math.abs(w.a[1]+18.3)<.3);return g?{typ:g.type,y:g.a[1],ans:document.querySelector('#ans').textContent}:null},gid);
ok(g2&&/~oD/.test(g2.typ)&&Math.abs(g2.y-(-18-.3475+.08))<1e-6,'Garagenwand ohne Dämmung angerückt ('+(g2&&g2.y.toFixed(4))+')');
R=await pruefe();{const r=R.find(x=>/nebeneinander/.test(x.n));ok(r.lap===0&&r.hole===0,'Garage nebeneinander danach: keine Überlappung, keine Lücke')}
await zeigen(50,'/tmp/waendezu-50.png');await zeigen(100,'/tmp/waendezu-100.png');
await p.evaluate(()=>{const C=window.CAD;C.setScale(50);C.pv.cx=21.5;C.pv.cy=-8.8;C.pv.s=28.5;C.renderPlan()});await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/waendezu-ergebnis.png',clip:{x:box.x,y:box.y,width:box.width,height:box.height}});
console.log('errs',JSON.stringify(errs));await zu()})();
