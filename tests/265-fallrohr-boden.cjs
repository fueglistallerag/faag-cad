// Test 265 (mod:huelle, mod:gelaende, mod:terrasse3, mod:gefaelle6): Dachwasser (Christian 25.12.2026 22:00 und 22:42)
// «Die Dachwasserleitungen gehen immer bis an den Boden. Eine Dachwasserleitung einfach freistehend / hängend geht nicht. Entweder einen Pfosten oder an die Fassade nach hinten.»
// «DW kann ich nicht schieben» · «MDG = Meldung also melden, dass DW vor Fenster ist» · Abdichtung %, DA, Pfeil und Kote nicht übereinander.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const chk=re=>ev(r=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>new RegExp(r).test(c[1])).map(c=>[c[1],c[2]]),re);
const geo=()=>ev(()=>CAD.huelle.pipes().filter(x=>/^T\|/.test(x.e.key||'')).map(({e,g})=>({id:e.id,p:e.p,zBot:g.zBot,zTop:g.zTop,weg:g.weg&&{p2:g.weg.p2,zK:g.weg.zK,art:g.weg.art,pf:g.weg.pf},frei:g.frei})));
try{
await W(800);
// EG 12×12, OG kragt 2 m nach Süden aus (Loggia/Balkon), 2. OG zurückversetzt: Terrasse auf dem OG über der Auskragung
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;(M.stuetzen||[]).length=0;
 if(!M.levels.some(l=>l.id==='O2'))M.levels.push({id:'O2',name:'2. Obergeschoss',z:5.6,h:2.8});
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,12],[0,12]]);Wl('OG',[[0,-2],[12,-2],[12,12],[0,12]]);Wl('O2',[[0,6],[12,6],[12,12],[0,12]]);C.commit();C.select(null);C.setLevel('O2');C.renderPlan()});await W(800);
await ev(()=>{const C=CAD,t=C.huelle.ana().terr.find(t=>t.hi.id==='O2'),en=C.t3.ent(t,true);en.da={art:'einlauf',p:[6,-1.4]};C.commit()});await W(600);
let G=await geo();console.log(JSON.stringify(G));
const g0=G.find(x=>x.p[1]<-2);
ok(!!g0,'Fallrohr aussen vor der Auskragung');
ok(g0&&g0.weg&&g0.weg.art==='fassade'&&g0.weg.p2[1]<0&&g0.weg.p2[1]>-.5&&Math.abs(g0.weg.p2[0]-6)<.6,'hängt nicht frei: unter der Platte nach hinten an die Fassade EG '+JSON.stringify(g0&&g0.weg));
ok(g0&&g0.weg&&g0.weg.zK<2.8-.12-.28&&g0.weg.zK>2,'Verzug unter der Platte (UK Decke) '+(g0&&g0.weg&&g0.weg.zK));
ok(g0&&Math.abs(g0.zBot-(-.22))<.01,'ohne Terrain: bis −0.22 wie die Grundlinie '+(g0&&g0.zBot));
ok((await chk('hängt frei')).length===0,'keine Meldung «hängt frei»');
// Plan EG: Rohr an der Fassade, Verzug gestrichelt im OG
await ev(()=>{CAD.setLevel('EG');CAD.renderPlan()});await W(500);
const pe=await ev(id=>{const c=document.querySelector(`#svg [data-id="${id}"] circle:nth-of-type(2)`);if(!c)return null;const C=CAD,q=C.W2S(C.huelle.pipes().find(x=>x.e.id===id).g.weg.p2);return[+c.getAttribute('cx')-q[0],+c.getAttribute('cy')-q[1]]},g0&&g0.id);
ok(pe&&Math.hypot(pe[0],pe[1])<2,'Grundriss EG: Fallrohr an der Fassade gezeichnet '+JSON.stringify(pe));
ok(await ev(()=>!!document.querySelector('#svg [data-rwweg="fassade"]')),'Grundriss EG: Verzug unter der Decke gestrichelt');
// Terrain: Fallrohr bis an den Boden
await ev(()=>{const C=CAD;C.__tz=C.terrZ;C.terrZ=p=>-.65;C.commit()});await W(300);
G=await geo();ok(Math.abs(G.find(x=>x.id===g0.id).zBot+.65)<.01,'Terrain −0.65: Fallrohr geht bis dorthin');
await ev(()=>{const C=CAD;C.terrZ=C.__tz;C.commit()});
// Fenster in der EG-Fassade, wo das Rohr hinkäme: Rohr daneben
await ev(()=>{const C=CAD,w=C.M.walls.find(w=>w.lv==='EG'&&Math.abs(w.a[1])<.01&&Math.abs(w.b[1])<.01);C.M.open.push({id:'FX',wall:w.id,kind:'fenster',t:Math.abs(6-w.a[0]),w:1.2,h:1.4,sill:.9});C.commit()});await W(400);
G=await geo();{const x=G.find(x=>x.id===g0.id);ok(x.weg&&Math.abs(x.weg.p2[0]-6)>.6+.25-.01,'nicht vor das Fenster: Verzug zur Fassade neben das Fenster '+JSON.stringify(x.weg))}
// Pfosten in der Nähe: Vorgabe am Pfosten, umschaltbar (nie ein Pfosten dazugezeichnet)
const nSt=await ev(()=>{const C=CAD,M=C.M;M.store.stuetzen=M.store.stuetzen||[];M.stuetzen=M.store.stuetzen;M.store.stuetzen.push({id:'BSX',lv:'EG',p:[6.5,-1.6],form:'rund',b:.25,rot:0,mat:'beton'});C.commit();return M.stuetzen.length});await W(400);
G=await geo();{const x=G.find(x=>x.id===g0.id);ok(x.weg&&x.weg.art==='pfosten'&&x.weg.pf==='BSX'&&Math.hypot(x.weg.p2[0]-6.5,x.weg.p2[1]+1.6)<.3,'Pfosten in der Nähe: Fallrohr am Pfosten '+JSON.stringify(x.weg))}
await ev(()=>{CAD.setLevel('O2');CAD.renderPlan()});await W(400);
await ev(id=>{CAD.select(id)},g0.id);await W(500);
const sel=p.locator('#props select[data-hu="weg"]');ok(await sel.count()===1,'Eigenschaften: Auswahl «Unten» am Pfosten / an die Fassade');
if(await sel.count()){await sel.click();await W(100);await p.keyboard.press('Escape');await sel.selectOption('fassade');await W(500)}
G=await geo();ok(G.find(x=>x.id===g0.id).weg.art==='fassade','umgestellt: an die Fassade');
ok(await ev(()=>CAD.M.stuetzen.length)===nSt,'kein Pfosten dazugezeichnet');
// Ziehen im Plan entlang der Fassade, Fang an der Gebäudeecke
await ev(()=>{CAD.select(null);const C=CAD;C.setLevel('O2');C.setScale(50);C.pv.cx=10;C.pv.cy=-2;C.pv.s=60;C.renderPlan()});await W(600);
const b=await ev(id=>{const c=document.querySelector(`#svg [data-id="${id}"] circle:nth-of-type(2)`);const r=c.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},g0.id);
const ziel=await ev(()=>{const C=CAD,q=C.W2S([11.98,-2.25]),r=C.svg.getBoundingClientRect();return[q[0]+r.left,q[1]+r.top]});
await p.mouse.move(b[0],b[1]);await p.mouse.down();for(let k=1;k<=12;k++){await p.mouse.move(b[0]+(ziel[0]-b[0])*k/12,b[1]+(ziel[1]-b[1])*k/12);await W(25)}await p.mouse.up();await W(600);
const pz=await ev(id=>CAD.M.fallrohr.find(e=>e.id===id),g0.id);
ok(pz&&!pz.auto&&pz.p[0]>12-.01&&pz.p[0]<12.1,'gezogen: Fang an der Gebäudeecke '+JSON.stringify(pz&&pz.p));
// Meldung: Fallrohr vor einem Fenster, Beheben → in die Gebäudeecke
await ev(id=>{const C=CAD,w=C.M.walls.find(w=>w.lv==='OG'&&Math.abs(w.a[1]+2)<.01&&Math.abs(w.b[1]+2)<.01);C.M.open.push({id:'FY',wall:w.id,kind:'fenster',t:Math.abs(3-w.a[0]),w:1.2,h:1.4,sill:.9});const e=C.M.fallrohr.find(e=>e.id===id);e.p=[3,e.p[1]];e.auto=0;C.commit()},g0.id);await W(400);
let m=await chk('Fallrohr \\(DW\\) steht vor');ok(m.length===1,'Meldung: Fallrohr (DW) steht vor einem Fenster '+JSON.stringify(m));
const r=await ev(()=>{const C=CAD,c=C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).find(c=>/Fallrohr \(DW\) steht vor/.test(c[1]));const F=C.hgFix.find(f=>f[1]==='In die Gebäudeecke'&&f[0].test(c[1]));return F?F[2](c):null});
ok(/Gebäudeecke/.test(r||''),'Beheben: '+r);
m=await chk('Fallrohr \\(DW\\) steht vor');ok(m.length===0,'danach keine Meldung');
{const e=await ev(id=>CAD.M.fallrohr.find(e=>e.id===id).p,g0.id);ok(e[0]<.05||e[0]>11.95,'Fallrohr in der Ecke '+JSON.stringify(e))}
// Plan: «DA», Gefälletext, Pfeil und Kote liegen nicht übereinander
await ev(()=>{const C=CAD;C.setLevel('O2');C.setScale(50);C.pv.cx=6;C.pv.cy=0;C.pv.s=80;C.renderPlan()});await W(600);
const ue=await ev(()=>{const T=[...document.querySelectorAll('#svg text')].filter(e=>/^DA$|%$|^[+-]?\d+\.\d\d$/.test(e.textContent.trim())&&e.getBoundingClientRect().width>0).map(e=>{const r=e.getBoundingClientRect();return{t:e.textContent.trim(),r:[r.left,r.top,r.right,r.bottom]}});const o=[];
 for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i].r,b=T[j].r;if(a[0]<b[2]-1&&b[0]<a[2]-1&&a[1]<b[3]-1&&b[1]<a[3]-1)o.push(T[i].t+'|'+T[j].t)}return{n:T.length,o}});
ok(ue.n>=2&&ue.o.length===0,'Texte beim Ablauf überdecken sich nicht '+JSON.stringify(ue));
// Entwässerte Fläche je Fallrohr für den Kanalisationsplan (g.flaeche m²): Terrasse aus den Gefällsfeldern, Summe = Terrassenfläche
{const f=await ev(()=>{const C=CAD,A=C.huelle.ana(),L=C.huelle.pipes(),T=L.filter(x=>x.g.via==='terrasse');let deck=0;for(const t of A.terr){const F=C.gef6.felder(t);if(!F.length||!F.every(f=>L.some(x=>x.g.da&&Math.hypot(x.g.da[0]-f.D[0],x.g.da[1]-f.D[1])<.05)))continue;const ex=C.huelle.terrEx(t);for(const R of ex.deck)deck+=Math.abs(C.polyArea(R))*(C.inPoly(R[0],R)?1:1)}
  return{n:T.length,f:T.map(x=>[x.g.flaeche,x.g.flaecheArt]),sum:T.filter(x=>x.g.flaecheArt==='gefaelle').reduce((s,x)=>s+x.g.flaeche,0),deck}});
 ok(f.n>0&&f.f.every(x=>x[0]>0&&x[1]),'jedes Fallrohr der Terrasse hat seine entwässerte Fläche '+JSON.stringify(f.f));
 ok(!f.deck||Math.abs(f.sum-f.deck)<f.deck*.03+.2,'Flächen der Abläufe ergeben zusammen die Terrasse ('+f.sum.toFixed(2)+' / '+f.deck.toFixed(2)+' m²)')}
}catch(e){console.log('FEHLER Ausnahme',e.message);fehler.push(e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
