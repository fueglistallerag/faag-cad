// mod:pruef7 – Prüfmeldungen ohne Flut, Fugenplan genau, Türanschlag an schrägen Wänden, Revisionswolke um die ganze Änderung
// (Christian 21.12.2026: «mit solch vielen Fehler und so einer schlechten Darstellung sind die Fehler ein Witz», Fugenplan im Zickzack,
// «Habe die Türe angepasst. Fehler kommt immer noch.», «es zeigt vieles nicht in der Wolke an»).
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);const warte=(f,a)=>p.waitForFunction(f,a,{timeout:15000});
await warte(()=>window.CAD&&CAD.raum5&&CAD.M&&CAD.KINDS.every(k=>Array.isArray(CAD.M[k])));await ev(()=>CAD.raum5.bereit());await p.waitForTimeout(800);
const fuChk=()=>ev(()=>CAD.CHK.filter(c=>/^Fugenplan /.test(c[1])).map(c=>({t:c[1],id:c[2]})));

// ---------- 1. Schräger Raum, Raum noch als Treppchen-Umriss (altes Zellraster) ----------
const R0=await ev(async()=>{const C=CAD;C.M.walls=[];C.M.rooms=[];C.M.open=[];C.commit();
 const pts=[[0,0],[5,0],[5,1.2],[12,1.2],[12,4.2],[0,1.8]];for(let i=0;i<pts.length;i++)C.addWall('EG',pts[i],pts[(i+1)%pts.length],'AW36');
 C.commit();const R=C.M.rooms[0];R.name='Gang';const ex=R.poly.map(q=>[...q]);
 const t=await (await fetch('https://cdn.jsdelivr.net/npm/polygon-clipping@0.15.7/dist/polygon-clipping.umd.min.js')).text();const m={exports:{}};new Function('module','exports',t)(m,m.exports);const PC=m.exports;
 const a=Math.atan2(2.4,12),c=Math.cos(a),s=Math.sin(a),k=.3,cells=[];
 for(let i=-10;i<60;i++)for(let j=-30;j<30;j++){const P=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>[u*k*c,u*k*s+v*k]);// Zellen schräg wie die Wand, Stufen senkrecht (wie im Bild)
 if(C.inPoly([(P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2],ex))cells.push([P.concat([P[0]])])}
 const zz=PC.union(...cells).sort((x,y)=>y[0].length-x[0].length)[0][0].slice(0,-1);
 C.raum5.aktiv=false;R.poly=zz;C.commit();C.raum5.aktiv=true;
 const alt=C.FU.testRoom({...R,poly:zz}).FF.F.filter(f=>f.bad.length).length;// so rechnete der Fugenplan vorher
 return{id:R.id,ex,nz:zz.length,alt}});
console.log('Zickzack-Raum',R0.nz,'Ecken, vorher',R0.alt,'Felder mit Fehlern');
ok(R0.nz>20&&R0.alt>=3,'Ausgangslage wie im Bild: Treppchen-Raum, alter Fugenplan mit '+R0.alt+' Feldern voller Zwickel');
ok((await fuChk()).length===0,'ohne offenen Fugenplan keine Fugenplan-Meldung');
await p.click('[data-pb="fuv:EG"]');
await warte(()=>CAD.viewMode==='fu'&&!!document.querySelector('#svg [data-fufl]'));
await warte(()=>CAD.CHK.some(c=>/^Fugenplan /.test(c[1])));
// Feldflächen genau = Fläche zwischen den Wänden (keine Ecke > 1 mm daneben, keine Ecke der Raumfläche fehlt)
let r=await ev(ex=>{const C=CAD,P=C.FU.levelPlan('EG'),x=P.R[0],segD=(q,a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],L2=d[0]*d[0]+d[1]*d[1]||1,t=Math.max(0,Math.min(1,((q[0]-a[0])*d[0]+(q[1]-a[1])*d[1])/L2));return Math.hypot(q[0]-a[0]-d[0]*t,q[1]-a[1]-d[1]*t)};
 const bd=(q,P)=>Math.min(...P.map((a,i)=>segD(q,a,P[(i+1)%P.length])));const ar=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
 let aus=0,innen=0,A=0,mx=0;const R=[];for(const f of x.FF.F){if(!f.geo)return{geo:false};for(const pg of f.geo)pg.forEach((Rg,k)=>{const Q=Rg.slice(0,-1);A+=(k?-1:1)*Math.abs(ar(Q));R.push(Q);for(const q of Q){const d=bd(q,ex);if(!C.inPoly(q,ex)&&d>.001)aus++;mx=Math.max(mx,C.inPoly(q,ex)?0:d)}})}
 for(const q of ex){if(Math.min(...R.map(Q=>bd(q,Q)))>.001)innen++}
 return{geo:true,aus,innen,A,Aex:Math.abs(ar(ex)),mx,nF:x.FF.F.length,np:x.r.poly.length,dom:document.querySelectorAll('#svg path[data-fufl]').length,polys:document.querySelectorAll('#svg [data-fubad]:not(path)').length}},R0.ex);
console.log(JSON.stringify(r));
ok(r.geo&&r.aus===0&&r.innen===0&&Math.abs(r.A-r.Aex)<.002&&r.np===6,'Felder genau auf der Raumfläche: keine Ecke ausserhalb, keine Raumecke fehlt, Fläche '+(r.A||0).toFixed(3)+' = '+(r.Aex||0).toFixed(3)+' m²');
ok(r.dom===r.nF&&r.polys===0,'je Feld eine Fläche im Plan ('+r.dom+' Flächen, keine Rasterzellen)');
let fc=await fuChk();console.log(JSON.stringify(fc));
ok(fc.length===1&&fc[0].id===R0.id&&/Gang/.test(fc[0].t)&&/Beheben/.test(fc[0].t),'höchstens eine Fugenplan-Meldung je Raum, in Klartext mit «Beheben»');
await p.screenshot({path:'/tmp/pruef7-fugen-vorher.png'});
// «Beheben» in der Prüfliste anklicken: Raum an die Wände angepasst, Meldung weg
{const i=await ev(()=>CAD.CHK.findIndex(c=>/^Fugenplan /.test(c[1])));
 await p.click(`#checks .chk[data-i="${i}"] [data-pqfix]`);
 await warte(id=>{const r=CAD.M.rooms.find(q=>q.id===id);return r&&r.poly.length<=8&&!CAD.CHK.some(c=>/^Fugenplan /.test(c[1]))},R0.id);
 ok(true,'«Beheben» in der Prüfliste: Raumfläche an die Wände angepasst, Meldung weg')}
// Bilder 1:50 und 1:100
for(const sc of [50,100]){await p.click(`button[data-s="${sc}"]`);await p.waitForTimeout(300);
 await ev(()=>{CAD.pv.cx=6;CAD.pv.cy=2.1;CAD.pv.s=Math.min(CAD.svg.clientWidth/14,CAD.svg.clientHeight/7);CAD.renderPlan()});await p.screenshot({path:`/tmp/pruef7-fugen-1-${sc}.png`})}
await ev(()=>{CAD.scale=50;CAD.renderPlan()});
await p.screenshot({path:'/tmp/pruef7-ergebnis.png'});
// Fugenplan zu: keine Fugenplan-Meldung mehr
await p.click('[data-pb="l:EG"]');await warte(()=>CAD.viewMode==='plan');await p.waitForTimeout(400);
ok((await fuChk()).length===0,'Fugenplan geschlossen: keine Fugenplan-Meldung');

// ---------- 2. Tür an schräger Wand: kein Fehlalarm Türanschlag ----------
r=await ev(()=>{const C=CAD,out={};C.M.rooms=[];
 for(const ang of [150,30]){C.M.walls=[];C.M.open=[];const a=ang*Math.PI/180;
  C.addWall('EG',[0,0],[6,0],'AW36');const s=C.addWall('EG',[0,0],[4*Math.cos(a),4*Math.sin(a)],'AW36');C.commit();C.joints();const W=C.M.walls[1];
  // Tür in der schrägen Wand, Band an der Ecke, Blatt schlägt auf die Seite des stumpfen (150°) bzw. spitzen (30°) Winkels auf
  C.M.open.push({id:'T'+ang,kind:'tuer',wall:W.id,tpl:'T1',t:.8,w:.8,h:2,sill:0,hinge:'l',swing:'out',mat:'Holz'});C.commit();C.checks();
  const D=C.oDist(C.M.open[0]);out[ang]={alt:Math.round((D.lo-D.left)*100),neu:Math.round(C.anschlag(C.M.open[0])*100),msg:C.CHK.filter(c=>/Anschlag/.test(c[1])).map(c=>c[1])}}
 return out});
console.log(JSON.stringify(r));
ok(r[150].alt<10&&r[150].neu>=10&&!r[150].msg.length,'Tür an schräger Wand (stumpfer Winkel): früher «Anschlag nur '+r[150].alt+' cm», jetzt '+r[150].neu+' cm auf der Aufschlagseite, keine Meldung');
ok(r[30].neu<10&&r[30].msg.length===1,'spitzer Winkel auf der Aufschlagseite: echte Meldung bleibt ('+r[30].neu+' cm)');
// Beheben in der Liste: Tür verschoben, Meldung weg
{await p.waitForTimeout(500);const i=await ev(()=>CAD.CHK.findIndex(c=>/Anschlag/.test(c[1])));
 if(i>=0&&await ev(i=>!!document.querySelector(`#checks .chk[data-i="${i}"] [data-pqfix]`),i)){await p.click(`#checks .chk[data-i="${i}"] [data-pqfix]`);await p.waitForTimeout(500);
  r=await ev(()=>({g:Math.round(CAD.anschlag(CAD.M.open[0])*100),m:CAD.CHK.some(c=>/Anschlag/.test(c[1]))}));ok(r.g>=10&&!r.m,'«Beheben» Tür verschieben: Anschlag '+r.g+' cm, Meldung weg')}
 else ok(false,'kein «Beheben» bei der Anschlag-Meldung')}

// ---------- 3. Gleiche Ursache = eine Meldung ----------
r=await ev(()=>{const g=CAD.pruef7.gruppieren;const L=g([['w','Fehlt für die Baueingabe: Situationsplan.',null],['w','Fehlt für die Baueingabe: Schnitt.',null],['w','Fehlt für die Baueingabe: Fassaden.',null],
 ['w','Mauerabsatz bei W1/W2: 1.5 cm Unterschied der Wandstärke.','W1'],['w','Mauerabsatz bei W1/W3: 2.5 cm Unterschied der Wandstärke.','W1'],['f','Raum: kein Fenster.','R1'],['f','Raum: kein Fenster.','R1']]);return L.map(c=>c[1])});
console.log(JSON.stringify(r));
ok(r.length===3&&/Situationsplan, Schnitt, Fassaden \(3\)/.test(r[0])&&/weitere Stelle/.test(r[1])&&r[2]==='Raum: kein Fenster.','gruppiert: fehlende Pläne in einer Zeile, gleiche Regel am Bauteil mit Anzahl, Doppelte weg');

// ---------- 4. Revisionswolke umschliesst die ganze Änderung ----------
await ev(()=>{const C=CAD;C.M.walls=[];C.M.open=[];C.M.rooms=[];C.M.texts=[];C.M.dims=[];
 const P=[[0,0],[8,0],[8,6],[0,6]];for(let i=0;i<4;i++)C.addWall('EG',P[i],P[(i+1)%4],'AW36');C.addWall('EG',[4,0],[4,6],'IW15');C.commit();
 const w=C.M.walls[0];C.M.open.push({id:'F1',kind:'fenster',wall:w.id,tpl:'F1',t:2,w:1,h:1.2,sill:.9,mat:'Holz-Metall',lage:'mw',hinge:'l',swing:'in'});C.commit();
 C.freeze.freeze('Test Wolke')});
const inWolke=(id,tx)=>ev(([id,tx])=>{const C=CAD;C.renderPlan();const w=document.querySelector(`#svg [data-freeze-wolke="${id}"] path`);if(!w)return{w:false};const W=w.getBoundingClientRect();
 const els=[...(tx?[]:document.querySelectorAll(`#svg [data-id="${id}"]`)),...[...document.querySelectorAll(`#svg [data-tx*=":${id}:"]`)].map(e=>e.parentNode.tagName==='g'&&!e.parentNode.dataset.id?e.parentNode:e)];
 const out=els.filter(e=>{const b=e.getBoundingClientRect();return b.width+b.height>0&&(b.left<W.left-1||b.right>W.right+1||b.top<W.top-1||b.bottom>W.bottom+1)}).length;return{w:true,n:els.length,out,st:w.parentNode.dataset.frzSt==='1'}},[id,tx]);
const fall=async(name,f,tx)=>{const i=await ev(f);await ev(()=>{CAD.pv.s=70;CAD.renderPlan()});const q=await inWolke(i,tx);ok(q.w&&q.n>0&&q.out===0&&(!tx||q.st),'Wolke um '+name+' ('+q.n+' Elemente, '+q.out+' ausserhalb)')};
await ev(()=>{CAD.scale=50;CAD.pv.cx=4;CAD.pv.cy=3;CAD.renderPlan()});
await fall('neuen Text',()=>{const C=CAD;const t={id:C.nid('X'),lv:'EG',p:[1,4],txt:'adsfasdf231 neuer langer Text'};C.M.texts.push(t);C.commit();return t.id});
await fall('Raumstempel (Raum umbenannt)',()=>{const C=CAD,r=C.M.rooms[0];r.name='Zimmer mit langem Namen';C.commit();return r.id},true);
await p.screenshot({path:'/tmp/pruef7-wolke-text-stempel.png'});
await fall('neues Mass',()=>{const C=CAD,d={id:C.nid('D'),lv:'EG',pts:[[.5,1],[2,1],[3.5,1]],dir:[1,0],base:[0,1.6]};C.M.dims.push(d);C.commit();return d.id});
await fall('Wand (verschoben)',()=>{const C=CAD,w=C.M.walls.find(w=>w.type==='IW15');w.a=[4.5,0];w.b=[4.5,6];C.commit();return w.id});
await fall('Fenster (breiter)',()=>{const C=CAD,o=C.M.open[0];o.w=1.6;C.commit();return o.id});
await fall('Symbol (neu)',()=>{const C=CAD,s={id:C.nid('ZS'),lv:'EG',s:'wanne',p:[6,4],rot:0,mir:false};C.M.symb.push(s);C.commit();return s.id});
await ev(()=>{CAD.pv.cx=4;CAD.pv.cy=3;CAD.pv.s=Math.min(CAD.svg.clientWidth/11,CAD.svg.clientHeight/9);CAD.renderPlan()});
await p.screenshot({path:'/tmp/pruef7-wolke.png'});
console.log(fehler.length?'FEHLER: '+fehler.join(' / '):'errs '+JSON.stringify(errs));await zu()})();
