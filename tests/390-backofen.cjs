// Backofen (Christian 26.12.2026: «Der Backofen ist noch nicht ganz korrekt»): Blende, Glastüre mit Sichtfenster, Griff, im 3D und in der Küchenansicht 1:20.
// Kameraansicht: ruht die Maus, kommt das verfolgte Licht auch auf den Bildschirm, eine Bewegung bricht ab; ein langsamer Start heisst nicht «keine Grafikkarte».
const {oeffnen}=require('./hilfe.cjs'),{haus}=require('./mfhaus.cjs'),fs=require('fs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1100,height:760}}),ok=(c,t)=>{console.log(c?'ok  ':'FEHLT',t);if(!c)errs.push('FEHLER '+t)};
await p.evaluate(()=>CAD.detailplan.bereit);await haus(p);
await p.evaluate(()=>{CAD.M.symb.push({id:'ZS9K',lv:'EG',s:'kueche',p:[3,6.5],rot:0,mir:false,w:3,d:.6,mods:['u','s','k','u','bh'],kl:3},{id:'ZS9H',lv:'EG',s:'hs_steamer',p:[6.2,6.5],rot:0,mir:false});CAD.commit()});
const K=await p.evaluate(()=>{const e=CAD.M.symb.find(q=>q.id==='ZS9K'),B=CAD.moebel.k3(e,3).filter(b=>b[9]==='ofen'),r=v=>+v.toFixed(3);return[[1.2,1.8],[2.4,3]].map(([a,b])=>{const O=B.filter(q=>q[1]>=a-1e-6&&q[3]<=b+1e-6);return{n:O.length,vor:r(Math.max(...O.map(q=>q[4]))),u:r(Math.min(...O.map(q=>q[5]))),o:r(Math.max(...O.map(q=>q[6])))}})});
ok(K.every(k=>k.n>=20&&k.vor===.628),'beide Backöfen mit Griff 4.8 cm vor der Front '+JSON.stringify(K));ok(K[0].u>=.265&&K[0].o<=.86&&K[1].u>=.892&&K[1].o<=1.487,'Gerät 59.5 cm hoch, unter der Abdeckung bzw. im Hochschrank');
ok(await p.evaluate(()=>{const e=CAD.M.symb.find(q=>q.id==='ZS9H'),L=CAD.aussen.koerper(e),g=L.filter(k=>Math.max(...k.p.map(q=>q[1]))>e_d(e)+.04);function e_d(e){return CAD.moebel?.6:0}return g.length===2}),'Hochschrank mit Backofen und Steamer: zwei Griffe');
const plan=await p.evaluate(()=>{CAD.detailplan.plan('k');const s=CAD.sheets().find(s=>s.dp&&s.dp[0]==='k'),h=CAD.paperSvg(s,true),d=document.createElement('div');d.innerHTML='<svg>'+h+'</svg>';const z=t=>d.querySelectorAll('[data-ofen="'+t+'"]').length;return{b:z('blende'),t:z('tuer'),f:z('fenster'),g:z('griff'),r:z('regler'),h}});
fs.writeFileSync('/tmp/cadtest-390.html','<svg xmlns="http://www.w3.org/2000/svg" width="4200" height="2970" viewBox="0 0 420 297">'+plan.h+'</svg>');delete plan.h;ok(plan.b===2&&plan.t===2&&plan.f===2&&plan.g===2&&plan.r===4,'Küchenansicht zeigt Blende, Türe, Fenster, Griff, Regler '+JSON.stringify(plan));
// Bild
const bild=async(n,a,b)=>{const u=await p.evaluate(async([a,b])=>{const C=CAD,T=C.THREE,c=new T.PerspectiveCamera(50,1.5,.05,300);C.setLevel('EG');__cad.setView('d3');await C.setViz(true);const z=C.lvOf('EG').z;c.position.copy(C.T3(a[0],a[1],z+a[2]));c.lookAt(C.T3(b[0],b[1],z+b[2]));c.updateMatrixWorld();c.updateProjectionMatrix();return C.vis.durchgang(c,1200,800,'ansicht').toDataURL('image/png')},[a,b]);fs.writeFileSync('/tmp/cadtest-390-'+n+'.png',Buffer.from(u.split(',')[1],'base64'))};
// Küche in die Raummitte schieben und von vorn ansehen
await p.evaluate(()=>{for(const e of CAD.M.symb){if(e.id==='ZS9K')e.p=[3,2];if(e.id==='ZS9H')e.p=[5.1,2]}CAD.commit()});
const L=await p.evaluate(()=>{const f=(i,q)=>CAD.SYMB.symXf(CAD.M.symb.find(q=>q.id===i))(q);return{c:f('ZS9K',[1.7,1.6]),d:f('ZS9K',[1.5,.6]),e:f('ZS9K',[2.2,1.7]),g:f('ZS9K',[2.8,.6])}});
await bild('ofen',[...L.c,1.35],[...L.d,.55]);await bild('hoch',[...L.e,1.6],[...L.g,1.2]);
// Kameraansicht: als hätte der Rechner eine Grafikkarte, kleines Bild
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.kamera&&CAD.fein&&CAD.svg,null,{timeout:60000});await p.waitForTimeout(1500);
const X=q=>p.evaluate(q=>{const s=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},q),S=()=>p.evaluate(()=>{const S=CAD.fein.S;return[!!S.vb,!!S.neben,S.langsam,S.n]});
await p.evaluate(()=>{Object.assign(CAD.fein.S,{probe:1,ohne:false,langsam:false,grenze:1e9,nebenMs:4000})});
await p.click('.tool[data-t="kamera"]');await p.mouse.click(...await X([5.7,.6]));await p.mouse.move(...await X([3,2.5]));await p.mouse.click(...await X([1.5,3.4]));await p.waitForFunction(()=>CAD.kamera.an&&CAD.viz,null,{timeout:30000});
await p.evaluate(()=>{CAD.renderer.setPixelRatio(.2);CAD.size3()});
ok(await p.waitForFunction(()=>CAD.fein.S.vb,null,{timeout:150000}).then(()=>1,()=>0),'Maus ruht: verfolgtes Licht steht am Bildschirm '+JSON.stringify(await S()));
const r=await p.evaluate(()=>{const r=CAD.renderer.domElement.getBoundingClientRect();return[r.x+r.width*.75,r.y+r.height*.6]});await p.screenshot({path:'/tmp/cadtest-390-schirm.png'});
await p.mouse.move(...r);await p.mouse.down();await p.mouse.move(r[0]+40,r[1]+6,{steps:4});await p.mouse.up();ok(!(await S())[0],'Umschauen: sofort wieder das bewegliche Bild');
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log(String(e).slice(0,900));console.log('errs ["ABBRUCH"]');process.exit(1)});
