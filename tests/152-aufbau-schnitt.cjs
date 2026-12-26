// Test 152 (mod:typen, mod:schnitt2): Boden- und Dachaufbau im Schnitt anwählen und anpassen (Christian 21.12.2026: «Boden und Dachaufbau
// sollte ich im Schnitt anwählen können und den Aufbau allenfalls anpassen können»). Klick auf den Bodenaufbau → Decke darunter mit
// Schichtliste; Unterlagsboden 7.5 cm → Wärmedämmung gleicht aus, Bodenaufbau bleibt 12 cm, Schnitt zeigt es; Flachdachaufbau → Dachtyp.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;M.roof=Object.assign(M.roof||{},{typ:'flach',dt:'FFD597'});
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 const top=M.levels[M.levels.length-1].id;for(const lv of M.levels.filter(l=>l.z>=0).map(l=>l.id)){Wl(lv,[[0,0],[12,0],[12,10],[0,10]]);M.rooms.push({id:C.nid('R'),lv,name:'A',poly:[[.18,.18],[11.82,.18],[11.82,9.82],[.18,9.82]]})}
 C.typen.sync();C.commit();C.secGet();M.secs[0].a=[3,-2];M.secs[0].b=[3,12];C.commit()});
await p.click('[data-pb="s:A"]');await W(700);
const L=await ev(()=>CAD.M.levels.filter(l=>l.z>=0).map(l=>[l.id,l.z]));const og=L[1];
// Klick auf den Unterlagsboden im OG (gehört zur Decke über EG)
const pt=await ev(z=>{const c=CAD.elevData().cuts.find(c=>c.mat==='ub'&&Math.abs(c.z1-(z-.015))<.003);const s=CAD.W2S([(c.u0+c.u1)/2,(c.z0+c.z1)/2]),r=document.querySelector('#svg').getBoundingClientRect(),m=document.querySelector('#svg').getScreenCTM();const q=document.querySelector('#svg').createSVGPoint();q.x=s[0];q.y=s[1];const o=q.matrixTransform(m);return[o.x,o.y]},og[1]);
await p.mouse.click(pt[0],pt[1]);await W(400);
ok(await ev(()=>CAD.sel)==='SDK:'+L[0][0],'Klick auf Bodenaufbau OG wählt Decke über '+L[0][0]+': '+await ev(()=>CAD.sel));
ok(await p.locator('#props table.lyed').count()===1,'Schichtliste im Eigenschaftenfeld');
ok(await ev(()=>/DE 40/.test(document.querySelector('#props').textContent)),'Bürotyp DE 40 genannt');
const ub=p.locator('#props table.lyed input[data-lyf="t"]').nth(1);ok(await ub.inputValue()==='6.5','Unterlagsboden 6.5 cm');
await ub.fill('7.5');await ub.press('Tab');await W(500);
const z=await ev(z=>CAD.elevData().cuts.filter(c=>c.thin&&c.z1<=z+.001&&c.z0>=z-.121&&c.u0<3&&c.u1-c.u0>1).map(c=>[c.mat,+(c.z1-c.z0).toFixed(4)]),og[1]);
ok(z.some(c=>c[0]==='ub'&&c[1]===.075),'Schnitt: Unterlagsboden 7.5 cm '+JSON.stringify(z));
ok(Math.abs(z.reduce((a,c)=>a+c[1],0)-.12)<.001,'Bodenaufbau bleibt 12 cm');
ok(await ev(()=>CAD.lvOf(CAD.M.levels.find(l=>l.z>=0).id).dt==='D28'),'Decke hat jetzt Typ DE 40 (Projekt)');
// Flachdach
const top=L[L.length-1];
const pr=await ev(z=>{const c=CAD.elevData().cuts.find(c=>c.mat==='daemm'&&c.z0>=z-.01&&c.u1-c.u0>3);const s=CAD.W2S([(c.u0+c.u1)/2,c.poly?CAD.dachw.mitteZ(c,(c.u0+c.u1)/2):(c.z0+c.z1)/2]);/* Dämmung im Gefälle: Polygon (26.12.2026) */const q=document.querySelector('#svg').createSVGPoint();q.x=s[0];q.y=s[1];const o=q.matrixTransform(document.querySelector('#svg').getScreenCTM());return[o.x,o.y]},top[1]+2.8-.12);
await p.mouse.click(pr[0],pr[1]);await W(400);
ok(await ev(()=>CAD.sel)==='DACH','Klick auf Flachdachaufbau wählt das Dach: '+await ev(()=>CAD.sel));
ok(await ev(()=>/Dachaufbau/.test(document.querySelector('#props').textContent)&&!!document.querySelector('#props table.lyed')),'Dachaufbau mit Schichtliste');

console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
