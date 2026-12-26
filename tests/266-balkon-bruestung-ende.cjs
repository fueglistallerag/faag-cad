// Brüstung des Balkons an der Hausecke (911, Christian 25.12.2026 23:13 «Brüstung wieder nicht gut»): Die Seitenwand der Loggia endet vor der
// Hausecke. Der Rest der Hausecke im Geschoss darunter stand mit seiner Gehrung schräg vor, daneben blieb ein schmaler Streifen. Jetzt läuft der
// Balkonrand gerade und mit allen Schichten bis an das Ende der Loggiawand, bündig aussen. Auch mit angewähltem und verschobenem Balkon.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 if(M.roof)M.roof.typ='flach';
 const a=9*Math.PI/180,R=p=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];window.__R=R;window.__Ri=q=>{const b=-a;return[q[0]*Math.cos(b)-q[1]*Math.sin(b),q[0]*Math.sin(b)+q[1]*Math.cos(b)]};
 const Wd=(lv,p,q)=>M.walls.push({id:C.nid('W'),lv,a:R(p),b:R(q),type:'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[i],P[(i+1)%P.length])}/* Dämmung aussen */;
 ring('EG',[[0,0],[10,0],[10,12],[0,12]]);
 // Loggia im OG, Südwand der Loggia endet 10 cm vor der Hausecke, in der Stärke der Wand darunter (wie 911)
 Wd('OG',[0,0],[9.9,0]);Wd('OG',[0,12],[0,0]);Wd('OG',[10,12],[0,12]);Wd('OG',[10,5],[10,12]);Wd('OG',[6,5],[10,5]);Wd('OG',[6,0],[6,5]);
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]].map(R)});
 M.rooms.push({id:C.nid('R'),lv:'OG',name:'Zimmer',poly:[[.2,.2],[5.8,.2],[5.8,5.2],[9.8,5.2],[9.8,11.8],[.2,11.8]].map(R)});
 M.rooms.push({id:'RLOG',lv:'OG',name:'Loggia',poly:[[6.2,.2],[10,.2],[10,4.8],[6.2,4.8]].map(R)});
 M.cur='OG';C.tool='sel';C.commit();C.fitPlan&&C.fitPlan()});await W(600);
await ev(()=>{const M=CAD.M;CAD.commit();for(const e of M.terrasse||[])e.rand='bruestung';CAD.commit()});await p.click('#pbtree >> text=Obergeschoss');await W(600);
const ln=await ev(()=>{const l=document.querySelector('[data-balk]');if(!l)return null;const r=l.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
ok(!!ln,'offene Kante der Loggia ist zum Ziehen da');
const nS=await ev(()=>{const C=CAD,a=C.W2S([0,0]),b=C.W2S(window.__R([1,0]));return[b[0]-a[0],b[1]-a[1]]});
const zieh=async(x0,y0,m)=>{await p.mouse.move(x0,y0);await p.mouse.down();for(let i=1;i<=10;i++){await p.mouse.move(x0+nS[0]*m*i/10,y0+nS[1]*m*i/10);await W(30)}await p.mouse.up();await W(500)};
if(ln)await zieh(ln.x,ln.y,1.5);
const pr=async(was)=>{const r=await ev(()=>{const C=CAD,A=C.huelle.ana(),R=window.__R,Ri=window.__Ri;const t=A.terr.find(t=>t.hi.id==='OG'&&t.s&&t.s.rand==='bruestung');if(!t)return null;delete t._t5bru;const g=C.tuer5.bruGeo(t);if(!g)return null;
  const inP=(q,P)=>C.inPoly(q,P[0].slice(0,-1))&&!P.slice(1).some(h=>C.inPoly(q,h.slice(0,-1))),hit=q=>g.pieces.some(x=>x.m!=='blech'&&inP(q,x.P));
  const I=C.infC.get(C.M.walls.find(w=>w.lv==='OG'&&Math.abs(Ri(w.b)[0]-9.9)<.01).id);
  // Punkte im Band der Loggia-Südwand zwischen ihrem Ende (9.9) und der Hausecke, über die ganze Wandstärke
  const band=[];for(const x of [9.92,9.99,10.05,10.12,10.16])for(const f of [-.45,-.3,0,.3,.45])band.push(hit(C.pt(I,I.L+(x-9.9),f*I.T)));
  // Umriss: der Rand im Süden ist ein Rechteck ohne Schräge
  const ringe=g.outline.flatMap(P=>P),sued=ringe.filter(Rg=>Rg.some(q=>Ri(q)[1]<-.05)),schraeg=sued.flatMap(Rg=>Rg.slice(1).map((q,i)=>{const a=Ri(Rg[i]),b=Ri(q),dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);return dx>.02&&dy>.02}));
  const duenn=g.pieces.filter(x=>{const Rg=x.P[0];let ar=0,pe=0;for(let i=0;i<Rg.length-1;i++){ar+=Rg[i][0]*Rg[i+1][1]-Rg[i+1][0]*Rg[i][1];pe+=Math.hypot(Rg[i+1][0]-Rg[i][0],Rg[i+1][1]-Rg[i][1])}return x.m!=='blech'&&Math.abs(ar)<pe*.012}).length;
  return{band:band.filter(Boolean).length,n:band.length,sued:sued.length,schraeg:schraeg.some(Boolean),duenn}});
 if(!r){ok(false,was+': Brüstung fehlt');return}
 ok(r.band===r.n,was+': Brüstung läuft bis an das Ende der Loggiawand, ganze Stärke ('+r.band+'/'+r.n+')');ok(r.sued===1&&!r.schraeg,was+': Rand an der Hausecke gerade, ein Stück, ohne Schräge');ok(!r.duenn,was+': keine schmalen Streifen ('+r.duenn+')')};
await pr('Balkon gezogen');
// Balkon anwählen (Brüstung) und Bild prüfen: Umriss in der Zeichnung ohne Schräge
await ev(()=>{const g=document.querySelector('#svg [data-terrbru]');if(g){CAD.selTeil='bru';CAD.select&&CAD.select(g.getAttribute('data-id'));CAD.renderPlan()}});await W(400);
await pr('Brüstung angewählt');
// nochmals verschieben (weiter hinaus)
{const l2=await ev(()=>{const l=document.querySelector('[data-balk]');if(!l)return null;const r=l.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});if(l2){await zieh(l2.x,l2.y,.5);await pr('Balkon verschoben')}else ok(false,'Griff zum Verschieben fehlt')}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
