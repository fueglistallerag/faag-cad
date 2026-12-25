// Test 245 (Christian 25.12.2026, Treppenplan 911): Treppe wie gebaut (Beton, Überzug, Belag, Antritt auf der Rohdecke mit 30 cm Fläche, Austritt deckt
// den Bodenaufbau ab), Durchgangshöhe lotrecht an der Deckenkante, Loch auf den cm genau mit «Beheben», Tabelle steuert die Zeichnung, Schräge an der Decke.
const {oeffnen}=require('./hilfe.cjs');const {baueTesthaus}=require('./testhaus.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)},nah=(a,b,t=.0015)=>Math.abs(a-b)<t;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});const ev=(f,a)=>p.evaluate(f,a);await baueTesthaus(p);
await ev(()=>{const C=CAD;C.M.stairs.push({id:'S4',lv:'EG',a:[8,5],dir:[0,1],w:1.1,g:.28,fx:{form:'gerade'}},{id:'S1',lv:'EG',a:[2,2],dir:[1,0],w:1.1,g:.28,fx:{form:'U',dr:'l',au:.2}});C.commit()});
// 1. Durchgangshöhe: unabhängig nachgerechnet über der Linie der Stufenvorderkanten an der Lochkante
const dh=()=>ev(()=>{const C=CAD,s=C.M.stairs.find(s=>s.id==='S4'),I=C.STX.info(s),lv=C.lvOf(s.lv),k=C.STX.lochS(s);return{dh:I.dh,s:I.s,k,soll:lv.h-C.FA-(+lv.db||.28)-I.G.r-k*I.G.r/I.G.g,loch:s.loch,a:s.lochA||0,g:I.G.g}});
let d=await dh();ok(d.dh>=2.099&&d.dh<2.108&&nah(d.dh,d.soll,.003)&&nah(d.s,d.k,.002),'Loch automatisch: genau 2.10 an der Deckenkante ('+d.dh.toFixed(3)+')');
await ev(()=>{const s=CAD.M.stairs.find(s=>s.id==='S4');CAD.lvOf('EG').db=.33;CAD.commit()});const d2=await dh();ok(d2.k<d.k-.05&&d2.dh>=2.099,'dickere Decke: Loch wird länger ('+(d.k-d2.k).toFixed(2)+' m)');
// 2. gespeicherte Zeichnung: Loch bleibt, Meldung, «Beheben»
await ev(()=>{const s=CAD.M.stairs.find(s=>s.id==='S4');s.loch=4;delete s.lochA;delete s.lochV;for(const f of CAD.HOOKS.modelSet)f(CAD.M);CAD.commit()});
d=await dh();ok(d.loch===4&&d.dh<2.09&&nah(d.dh,d.soll,.003),'altes Loch bleibt, zu tief: '+d.dh.toFixed(3));
const meld=()=>ev(()=>CAD.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>/^Treppe S4: Über Stufe/.test(c[1])));
let c=await meld();ok(c.length===1,'Meldung: '+(c[0]||[])[1]);
await ev(c=>{const f=CAD.hgFix.find(f=>f[0].test(c[1]));f[2](c);CAD.commit()},c[0]);d=await dh();ok(d.dh>=2.099&&d.dh<2.108&&!(await meld()).length,'«Beheben»: Loch genau so lang, dass 2.10 bleiben');
// 3. Schnitt: Schichten, Antritt, Austritt
const form=()=>ev(()=>{const C=CAD,s=C.M.stairs.find(s=>s.id==='S4'),P=C.STX.profil(s),lv=C.lvOf(s.lv),A=q=>Math.abs(C.polyArea(q)),z=P.beton.map(q=>q[1]),D=C.z20.schnittdaten([8,3],[8,12]);
 return{be:P.B.be,ue:P.B.ue,mat:P.B.mat,putz:!!P.putz,fz:P.fz,zmin:Math.min(...z),b1:P.beton[1],top:Math.max(...P.belag.flat().map(q=>q[1])),h:lv.h,FA:C.FA,V:C.STX.menge(s).V,it:D.items.filter(i=>i.t==='s'&&i.cut).length,mats:[...new Set(D.cuts.filter(c=>c.tb==='S4').map(c=>c.mat))].sort(),
  // Bodenaufbau unten stösst nicht in den Beton
  frei:!D.cuts.some(c=>!c.poly&&c.mat==='ub'&&!c.tb&&c.z1<=lv.z+.001&&c.z0>=lv.z-C.FA-.001&&P.fz&&c.u0<P.fz.b+2-.02&&c.u1>P.fz.a+2+.02),fl:P.beton.length,flA:A(P.beton)}});
let f=await form();ok(nah(f.zmin,-f.FA)&&nah(f.fz.zh-f.fz.zR,.3),'Antritt steht auf der Rohdecke, hinten 30 cm hoch');ok(nah(f.top,f.h),'oberste Stirn bis OK fertig Boden');ok(nah(f.be+f.ue,.02),'ohne Angabe Belag total 2 cm');ok(f.it===1&&f.frei,'ein Beton im Schnitt, Bodenaufbau unterbrochen');
// 4. Tabelle steuert die Zeichnung
await ev(()=>CAD.detailplan.bereit);await p.click('#pbtree [data-pb="dptr:"]');await p.waitForFunction(()=>CAD.viewMode==='layout'&&CAD.shCur()&&CAD.shCur().dp);
await ev(()=>{const S=CAD.sheets().find(s=>s.dp==='tS4');for(const [k,v] of [['bel','Parkett'],['belh','1.5'],['ueb','1'],['unt','Verputzt'],['hf','40'],['lp','20'],['tri','Fuge 2'],['hl','ja Chromstahl']])CAD.TXX.dp.set('tS4',k,v)});
f=await form();ok(nah(f.be,.015)&&nah(f.ue,.01)&&f.mat==='holz'&&f.putz&&nah(f.fz.zh-f.fz.zR,.4),'Parkett 1.5, Überzug 1, Putz und Antritt 40 übernommen');ok(f.mats.includes('holz')&&f.mats.includes('ub')&&f.mats.includes('putz'),'Schichten im Schnitt: '+f.mats.join(', '));
const blatt=()=>ev(()=>{const S=CAD.sheets().find(s=>s.dp==='tS4'),e=document.createElement('div');e.innerHTML='<svg>'+CAD.paperSvg(S,true)+'</svg>';return{T:[...e.querySelectorAll('text')].map(t=>t.textContent),lp:[...e.querySelectorAll('[data-dplp] text')].map(t=>t.textContent),dh:[...e.querySelectorAll('[data-dpdh]')].map(t=>[t.dataset.dpdh,t.textContent])}});
let b=await blatt();ok(b.lp.join()==='20','Laufplatte nur als Zahl 20');ok(b.dh.length===1&&/^2\.10/.test(b.dh[0][1]),'Durchgangshöhe im Schnitt angeschrieben: '+b.dh);ok(b.T.includes('Handlauf')&&b.T.includes('40'),'Handlauf und Antritt 40 gezeichnet');
// 5. Schräge an der Deckenunterkante, eingetippt in den Eigenschaften
await ev(()=>{window.__cad.setView('plan');const s=CAD.M.stairs.find(s=>s.id==='S4');s.lochHand=true;s.loch=3;delete s.lochA;CAD.M.cur='EG';CAD.commit();CAD.select('S4')});const v0=await dh();
const V=()=>ev(()=>CAD.treppebau.keil(CAD.M.stairs.find(s=>s.id==='S4')));ok(await V()===0,'ohne Angabe keine Schräge');
const i=p.locator('[data-tx="stschr"]').first();await i.fill('18');await i.press('Tab');await p.waitForTimeout(200);const v1=await dh();ok(v1.dh>v0.dh+.1,'Schräge gibt Durchgangshöhe: '+v0.dh.toFixed(2)+' → '+v1.dh.toFixed(2));
const s=await ev(()=>{const C=CAD,st=C.M.stairs.find(s=>s.id==='S4'),S=C.STX.schr(st),D=C.z20.schnittdaten([8,3],[8,12]),q=D.cuts.find(c=>c.schr);window.__cad.setView('d3');return{run:S.run,D:S.D,m:S.m,poly:q&&q.poly,V:C.treppebau.keil(st)}});
ok(s.poly&&nah(s.run,.15/s.m)&&nah(Math.max(...s.poly.map(q=>q[1]))-Math.min(...s.poly.map(q=>q[1])),s.D),'Schnitt: Deckenkante schräg, '+(s.run*100).toFixed(0)+' cm lang');ok(s.V>.01,'Betonmenge abgezogen');
await p.waitForFunction(()=>CAD.model3&&CAD.model3.children.length>3);await p.waitForTimeout(500);
const m3=await ev(()=>{const C=CAD,st=C.M.stairs.find(s=>s.id==='S4');let keil=0,tief=0,n=0;C.model3.traverse(o=>{if(!o.geometry||!o.userData.ids)return;const P=o.geometry.attributes.position,I=o.userData.ids;for(let t=0;t<I.length;t++)if(I[t]===st.id){n++;for(let k=0;k<3;k++)tief=Math.min(tief,P.getY(t*3+k))}});return{n,tief,FA:C.FA}});
ok(m3.n>100&&nah(m3.tief,-m3.FA,.01),'3D: Treppe steht auf der Rohdecke ('+m3.n+' Flächen)');
ok(!errs.length,'keine Fehler '+JSON.stringify(errs));console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('FEHLER',e);process.exit(1)});
