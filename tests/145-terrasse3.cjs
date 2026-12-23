// Test 145 (mod:terrasse3): Brüstung bis an die Fassade (keine Spalten), kein Nocken, Wandlücke in der Flucht verbunden,
// NÜ gestrichelt unter der Brüstung und per Griff verschiebbar, Rechtsklick › Speier, Gefällepfeil mit Griffen, Loggia/Terrasse, «AK Dach» frei.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
p.setDefaultTimeout(60000);
const ok=(c,t)=>console.log((c?'ok   ':'FEHLER ')+t),W=ms=>p.waitForTimeout(ms);
const S=async w=>p.evaluate(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w);
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const ctr=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel);
try{
await W(800);
// EG Rechteck, OG L-förmig → Terrasse SW; Wandstummel im EG unter der Terrasse; OG-Wand mit 16.75 cm Lücke in der Flucht
await p.evaluate(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[0,0],[12,0],[12,10],[0,10]]);Wl('OG',[[0,4.5],[7,4.5],[7,0],[12,0],[12,10],[0,10]]);
 M.walls.push({id:'W901',lv:'EG',a:[3,0],b:[3,3],type:'AW36'},{id:'W902',lv:'OG',a:[0,4.3325],b:[0,2.5],type:'AW36'});
 C.commit();const e=M.terrasse[0];if(e){e.rand='bruestung';C.commit()}C.select(null);C.setLevel('OG');C.renderPlan()});
await W(600);
const w902=await p.evaluate(()=>CAD.M.walls.find(w=>w.id==='W902').a);
ok(Math.abs(w902[1]-4.3325)<1e-6,'Wandende an der Aussenkante der Hauswand bleibt dort (wie Test 112): '+w902);
const lk=await p.evaluate(()=>{const C=CAD,M=C.M,n=M.walls.length;M.walls.push({id:'W903',lv:'OG',a:[20,0],b:[23,0],type:'AW36'},{id:'W904',lv:'OG',a:[23.1675,0],b:[26,0],type:'AW36'});C.commit();const a=[...M.walls.find(w=>w.id==='W904').a];M.walls.splice(n,2);C.commit();C.renderPlan();return a});
ok(Math.abs(lk[0]-23)<1e-6,'Wand mit freier Lücke in der Flucht verbunden (Schichten laufen durch): '+lk);
const par=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],g=C.gelP(t);const P=g.par.flat();const eck=L=>L.filter((q,i)=>Math.hypot(q[0]-L[(i+1)%L.length][0],q[1]-L[(i+1)%L.length][1])>1e-4).filter((q,i,Q)=>{const a=Q[(i-1+Q.length)%Q.length],b=Q[(i+1)%Q.length];return Math.abs((q[0]-a[0])*(b[1]-q[1])-(q[1]-a[1])*(b[0]-q[0]))>1e-6}).length;// echte Ecken: ohne doppelte Punkte und Punkte auf einer Geraden
 return{n:g.par.length,v:g.par.map(eck),ymax:Math.max(...P.filter(q=>q[0]<.2).map(q=>q[1])),xmax:Math.max(...P.filter(q=>q[1]<.2).map(q=>q[0])),nocken:P.some(q=>q[1]>.2&&q[1]<1&&q[0]>2.5&&q[0]<3.5)}});
console.log('  Brüstung',JSON.stringify(par));
ok(par.n===1&&par.v[0]<=6,'Brüstung ein geschlossenes Band, saubere Ecken ('+par.v+' Ecken)');
ok(par.ymax>2.49,'Brüstung West läuft bis an die Wand darüber (keine Spalte): bis y='+par.ymax.toFixed(3));
ok(par.xmax>6.83,'Brüstung Süd läuft bis an die Dämmung der Fassade (keine Spalte): bis x='+par.xmax.toFixed(3));
ok(!par.nocken,'kein Nocken beim Wandstummel darunter');
await view(3.5,2.3,110);await W(400);
// NÜ: gestrichelt, nicht über der Brüstung
const nue=await p.evaluate(()=>{const e=document.querySelector('#svg [data-t3h="nue"]');return e&&{d:e.getAttribute('stroke-dasharray'),f:e.getAttribute('fill')}});
ok(nue&&nue.d&&nue.f==='none','NÜ unter der Brüstung: nur gestrichelt, keine Füllung über der Brüstung '+JSON.stringify(nue));
// NÜ-Griff ziehen
const n0=await p.evaluate(()=>CAD.t3.items(CAD.huelle.ana().terr[0]).find(x=>x.k==='nue').p);
{const q=await ctr('#svg [data-t3$="|nue"] circle');ok(!!q,'NÜ-Griff im Plan');await p.mouse.move(q[0],q[1]);await p.mouse.down();
 const z=await S([0,1.6]);await p.mouse.move((q[0]+z[0])/2,(q[1]+z[1])/2,{steps:4});await p.mouse.move(z[0],z[1],{steps:4});await p.mouse.up();await W(400)}
const n1=await p.evaluate(()=>CAD.t3.items(CAD.huelle.ana().terr[0]).find(x=>x.k==='nue'));
ok(Math.abs(n1.p[0]+.1675)<.01&&Math.abs(n1.p[1]-1.6)<.15,'NÜ frei auf die Westkante gezogen: '+n0.map(v=>v.toFixed(2))+' → '+n1.p.map(v=>v.toFixed(2)));
// Rechtsklick auf den Ablauf › Speier
const da=await p.evaluate(()=>CAD.t3.items(CAD.huelle.ana().terr[0]).find(x=>x.k==='da').p);
{const q=await S(da);await p.mouse.click(q[0],q[1],{button:'right'});await W(300)}
let mt=await p.evaluate(()=>((document.querySelector('#kxMenu')||{}).innerText||'').replace(/\n/g,' | '));
ok(/Entwässerung: Einlauf/.test(mt),'Rechtsklick auf den Ablauf: «Entwässerung: Einlauf ›» – '+mt.slice(0,160));
await p.locator('#kxMenu .it',{hasText:'Entwässerung'}).first().click();await W(200);
await p.locator('#kxMenu .it',{hasText:'Speier'}).first().click();await W(400);
const sp=await p.evaluate(()=>CAD.t3.items(CAD.huelle.ana().terr[0]).find(x=>x.k==='da'));
ok(sp.art==='speier'&&!!sp.n,'Art Speier: sitzt auf dem Rand, geht durch die Brüstung ('+sp.p.map(v=>v.toFixed(2))+')');
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-t3h="sp"]')&&[...document.querySelectorAll('#svg text[data-t3l]')].some(t=>t.textContent==='Speier')),'Speier im Plan gezeichnet und beschriftet');
// Gefällepfeil: Spitze ziehen (Winkel), Text bleibt am Pfeil
const P0=await p.evaluate(()=>CAD.t3.pfeil(CAD.huelle.ana().terr[0]));
ok(Math.hypot(P0[1][0]-P0[0][0],P0[1][1]-P0[0][1])<=1.05,'Gefällepfeil kurz (≤ 1 m)');
{const q=await ctr('#svg [data-t3$="|pfb"] circle');await p.mouse.move(q[0],q[1]);await p.mouse.down();const z=await S([P0[0][0]+1.2,P0[0][1]+1.2]);await p.mouse.move(z[0],z[1],{steps:6});await p.mouse.up();await W(400)}
const P1=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0],e=CAD.t3.ent(t);return e&&e.pf});
const ang=P1?Math.atan2(P1.b[1]-P1.a[1],P1.b[0]-P1.a[0])*180/Math.PI:0;
ok(P1&&Math.abs(ang-45)<12,'Spitze gezogen: Pfeil diagonal ('+ang.toFixed(0)+'°)');
const tx=await p.evaluate(()=>{const e=document.querySelector('#svg text[data-t3pf]');return e&&{tr:e.getAttribute('transform'),t:e.textContent}});
ok(tx&&/rotate\(-4\d/.test(tx.tr)&&/1\.5 %/.test(tx.t),'Text «1.5 %» dreht mit dem Pfeil: '+(tx&&tx.tr));
{const q=await ctr('#svg [data-t3$="|pfm"] line');await p.mouse.move(q[0],q[1]);await p.mouse.down();await p.mouse.move(q[0]+60,q[1],{steps:5});await p.mouse.up();await W(300)}
const P2=await p.evaluate(()=>{const t=CAD.huelle.ana().terr[0];return CAD.t3.ent(t).pf});
ok(P2&&P2.a[0]>P1.a[0]+.3&&Math.abs((P2.b[0]-P2.a[0])-(P1.b[0]-P1.a[0]))<.01,'Pfeil an der Mitte verschoben, Winkel bleibt');
await p.evaluate(()=>CAD.select(null));await W(200);
await p.screenshot({path:'/tmp/145-terrasse-50.png'});
await p.click('#ssel [data-s="100"]').catch(()=>p.evaluate(()=>{CAD.scale=100;CAD.renderPlan()}));await W(300);await view(3.5,2.3,60);await W(300);
await p.screenshot({path:'/tmp/145-terrasse-100.png'});
await p.click('#ssel [data-s="50"]').catch(()=>{});await W(200);
// «AK Dach» liegt nicht auf dem Gebäude
const ak=await p.evaluate(()=>{const C=CAD,e=document.querySelector('#svg text[data-akdach]');if(!e)return null;const b=e.getBBox(),A=C.huelle.ana(),busy=[[b.x,b.y+b.height],[b.x+b.width,b.y+b.height],[b.x+b.width/2,b.y+b.height/2]].some(q=>{const w=C.S2W(q[0],q[1]),k=A.at(w);return k>=0&&A.IN.some(I=>I[k])});return{busy,t:e.textContent}});
ok(ak&&!ak.busy,'«'+(ak&&ak.t)+'» steht frei, überdeckt keine Wand/Dämmung');
// L-förmige Terrasse um ein schräges Haus: «Terrasse», nicht Loggia; Fläche endet an der Fassade
await p.evaluate(()=>{const C=CAD,M=C.M;M.walls.length=0;M.terrasse.length=0;M.store.terrasse.length=0;
 const Wl=(lv,P)=>{for(let i=0;i<P.length;i++)M.walls.push({id:C.nid('W'),lv,a:P[i],b:P[(i+1)%P.length],type:'AW36'})};
 Wl('EG',[[-4,-2],[10.2,-2],[10.2,7.6],[0,9.3],[-4,9.3]]);Wl('OG',[[0,0],[10,0],[10,7.6],[0,9.3]]);C.commit();C.select(null);C.renderPlan()});
await W(500);
const L=await p.evaluate(()=>{const C=CAD,t=C.huelle.ana().terr[0],g=C.gelP(t);return{nm:C.zkName(t),x:Math.max(...g.deck.flat().filter(q=>q[1]>8).map(q=>q[0])),y:Math.max(...g.deck.flat().filter(q=>q[0]>1).map(q=>q[1]))}});
ok(L.nm!=='Loggia','offene L-Terrasse heisst nicht Loggia ('+L.nm+')');
ok(Math.abs(L.x+.1675)<.005&&Math.abs(L.y+.1675)<.005,'Terrassenfläche endet an der Fassade (Aussenkante Dämmung): x='+L.x.toFixed(3)+', y='+L.y.toFixed(3));
await view(3,3.5,45);await W(400);await p.screenshot({path:'/tmp/145-terrasse-L.png'});
}catch(e){console.log('FEHLER Ausnahme',e)}
console.log('errs',errs);await zu()})();
