// Brüstung einer Loggia nach aussen ziehen = Balkon (Christian 23.12.2026: «die Brüstung kann schon nach aussen geschoben werden, dann wird es
// irgendwann zu einem Balkon … seitlich muss der Anschluss auch zu sein … an der Hausecke gefangen werden»). Schräge Fassade (12°).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 if(!M.levels.find(l=>l.id==='DG'))M.levels.push({id:'DG',name:'Attika',z:5.6,h:2.8});if(M.roof)M.roof.typ='flach';
 const a=12*Math.PI/180,R=p=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];window.__R=R;
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:R(p),b:R(q),type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[(i+1)%P.length],P[i])};
 ring('EG',[[0,0],[10,0],[10,12],[0,12]]);
 Wd('OG',[6,0],[0,0]);Wd('OG',[0,0],[0,12]);Wd('OG',[0,12],[10,12]);Wd('OG',[10,12],[10,5]);Wd('OG',[10,5],[6,5]);Wd('OG',[6,5],[6,0]);Wd('OG',[10,0],[6,0]);
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]].map(R)});
 M.rooms.push({id:C.nid('R'),lv:'OG',name:'Zimmer',poly:[[.2,.2],[5.8,.2],[5.8,5.2],[9.8,5.2],[9.8,11.8],[.2,11.8]].map(R)});
 M.rooms.push({id:'RLOG',lv:'OG',name:'Loggia',poly:[[6.2,.2],[10,.2],[10,4.8],[6.2,4.8]].map(R)});
 ring('DG',[[0,6],[8,6],[8,12],[0,12]]);
 M.rooms.push({id:C.nid('R'),lv:'DG',name:'Attika',poly:[[.2,6.2],[7.8,6.2],[7.8,11.8],[.2,11.8]].map(R)});
 M.cur='OG';C.tool='sel';C.commit();C.fitPlan&&C.fitPlan()});await W(600);

await ev(()=>{const M=CAD.M;CAD.commit();for(const e of M.terrasse||[])e.rand='bruestung';CAD.commit()});await p.click('#pbtree >> text=Obergeschoss');await W(600);
const ln=await ev(()=>{const l=document.querySelector('[data-balk]');if(!l)return null;const r=l.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
ok(!!ln,'offene Kante der Loggia ist zum Ziehen da');
const nS=await ev(()=>{const C=CAD,a=C.W2S([0,0]),b=C.W2S(window.__R([1,0]));return[b[0]-a[0],b[1]-a[1]]});
const zieh=async(x0,y0,m)=>{await p.mouse.move(x0,y0);await p.mouse.down();for(let i=1;i<=10;i++){await p.mouse.move(x0+nS[0]*m*i/10,y0+nS[1]*m*i/10);await W(30)}await p.mouse.up();await W(500)};
await zieh(ln.x,ln.y,1.5);
const r1=await ev(()=>{const C=CAD,M=C.M,R=window.__R,r=M.rooms.find(q=>q.id==='RLOG'),A=C.huelle.ana();
 const inv=q=>{const a=-12*Math.PI/180;return[q[0]*Math.cos(a)-q[1]*Math.sin(a),q[0]*Math.sin(a)+q[1]*Math.cos(a)]};
 const xs=r.poly.map(q=>inv(q)[0]);const t=A.terr.find(t=>t.hi.id==='OG'),g=C.tuer5.bruGeo(t),ex=C.huelle.terrEx(t);
 const inP=(q,P)=>C.inPoly(q,P[0].slice(0,-1))&&!P.slice(1).some(h=>C.inPoly(q,h.slice(0,-1))),hit=q=>!!g&&g.pieces.some(x=>inP(q,x.P));
 const deck=q=>{let n=0;for(const Rg of ex.deck)if(C.inPoly(q,Rg))n++;return n%2===1},par=q=>{let n=0;for(const Rg of ex.par)if(C.inPoly(q,Rg))n++;return n%2===1};
 const t2=A.terr.find(t=>t.hi.id==='DG'),ex2=C.huelle.terrEx(t2),deck2=q=>{let n=0;for(const Rg of ex2.deck)if(C.inPoly(q,Rg))n++;return n%2===1};
 const chk=C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}});
 return{xmax:Math.max(...xs),ausk:r.ausk,boden:deck(R([11,2.5])),vorne:hit(R([11.4,2.5]))&&par(R([11.4,2.5])),alt:hit(R([10-.06,2.5])),seite:hit(R([10.8,0]))&&hit(R([10.8,5])),
  decke:deck2(R([11,2.5])),deckeOG:(()=>{const P=C.decken&&C.decken.autoPoly?C.decken.autoPoly('OG'):null;return !P||(!C.inPoly(R([11,2.5]),P)&&C.inPoly(R([8,2.5]),P))})(),tile:deck(R([11.2,2.5])),stat:chk.filter(c=>/Bauingenieur/.test(c[1])).map(c=>c[0]+' '+c[1].slice(0,60)),offen:chk.filter(c=>/ohne Absturzsicherung/.test(c[1])).length}});
ok(Math.abs(r1.xmax-11.5)<.03,'Kante 1.50 m nach aussen gezogen ('+r1.xmax.toFixed(3)+')');ok(r1.boden,'Boden geht mit (Balkonplatte)');ok(r1.vorne,'Brüstung am neuen Rand, auch für Fassade, Schnitt und 3D');
ok(!r1.alt,'alte Brüstung in der Fassadenflucht ist weg');ok(r1.seite,'seitlich geschlossen');ok(!r1.decke,'Geschoss darüber bleibt: keine Terrasse über dem Balkon (Christian 24.12.2026: «auch … den Boden vom Attika-Geschoss rausgezogen»)');ok(r1.deckeOG,'Decke über dem OG nur über dem gedeckten Teil, nicht über dem Balkon');ok(r1.tile,'Belag bis zur Brüstung');
ok(r1.ausk>1.2&&r1.stat.length===1&&r1.stat[0][0]==='w','Hinweis Statik: Nachweis Bauingenieur ('+r1.stat.join('|')+')');ok(!r1.offen,'keine offene Kante');
// Masse des Balkons: Länge vor der Brüstung und Auskragung ab Fassade, Fassadenketten bleiben an der Fassade (Christian 22.12.2026)
{const m=await p.evaluate(()=>{const s=(CAD.HOOKS.autoDimsX||[]).map(f=>f('OG')||'').join(''),t=[...s.matchAll(/<text [^>]*>([^<]*)</g)].map(x=>x[1]);return{t,keys:(s.match(/balk:RLOG/g)||[]).length}});
 ok(m.keys>=2&&m.t.includes('1.33'),'Balkon vermasst: Auskragung 1.33 und Länge ('+m.t.join(' ')+')')}
// zurückziehen bis nahe an die Fassade: fängt an der Hausecke (Aussenseite der Fassade)
const ln2=await ev(()=>{const l=document.querySelector('[data-balk]');const r=l.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
await zieh(ln2.x,ln2.y,-1.27);
const r2=await ev(()=>{const r=CAD.M.rooms.find(q=>q.id==='RLOG'),inv=q=>{const a=-12*Math.PI/180;return[q[0]*Math.cos(a)-q[1]*Math.sin(a),q[0]*Math.sin(a)+q[1]*Math.cos(a)]};
 const I=CAD.infC.get(CAD.M.walls.find(w=>w.lv==='EG'&&Math.abs(inv(w.a)[0]-10)<.01&&Math.abs(inv(w.b)[0]-10)<.01).id);return{x:Math.max(...r.poly.map(q=>inv(q)[0])),aussen:10+I.T/2,ausk:r.ausk||0}});
ok(Math.abs(r2.x-r2.aussen)<.002,'gefangen an der Hausecke: bündig mit der Fassade ('+r2.x.toFixed(4)+' / '+r2.aussen.toFixed(4)+')');ok(r2.ausk<.005,'bündig kragt nicht aus');
await p.keyboard.press('Control+z');await W(400);ok(await ev(()=>Math.abs(Math.max(...CAD.M.rooms.find(q=>q.id==='RLOG').poly.map(q=>{const a=-12*Math.PI/180;return q[0]*Math.cos(a)-q[1]*Math.sin(a)}))-11.5)<.03),'Rückgängig holt den Balkon zurück');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));/* letzte Zeile «errs …» wie alle Tests (tests/alle.sh) */await zu();if(fehler.length)process.exit(1)})();
