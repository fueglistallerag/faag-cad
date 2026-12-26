// Eingetippte Wandmasse gelten genau (Christian 26.12.2026: «unten 17.575, links soll es 10.56 sein und rechts 7.05»,
// «Es tut einfach die schräge Wand parallel verschieben … auf der anderen Seite … hätte sich eigentlich nicht ändern müssen»):
// Haus mit schräger Wand, Masszahlen mit echten Klicks antippen, tippen, Enter – in jeder Reihenfolge.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
const nah=(a,b,e=1e-5)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:950}});
try{const W=t=>p.waitForTimeout(t),ev=(f,a)=>p.evaluate(f,a);
 const haus=(tief=6.88)=>ev(tief=>{for(const k of ['walls','rooms','open','stairs','dims','texts','symb'])if(CAD.M.store[k])CAD.M.store[k]=[];for(const k of CAD.XK)if(Array.isArray(CAD.M.store[k.k]))CAD.M.store[k.k]=[];CAD.M.cur='EG';
  const P=[[0,0],[17.31,0],[17.31,tief],[0,10.15]],S=CAD.M.store;[[0,1],[1,2],[2,3],[3,0]].forEach(([i,j],n)=>S.walls.push({id:'W'+(n+1),lv:'EG',a:P[i],b:P[j],type:'AW36'}));
  // Innenwand rechtwinklig von unten bis an die schräge Wand, Fenster in der schrägen und in der rechten Wand
  const yT=10.15+(tief-10.15)*8/17.31;S.walls.push({id:'W5',lv:'EG',a:[8,0],b:[8,yT],type:'IW15'});
  S.open.push({id:'F1',wall:'W3',kind:'fenster',t:4,w:1.4,h:1.3,sill:.9},{id:'F2',wall:'W2',kind:'fenster',t:3,w:1.2,h:1.3,sill:.9});
  CAD.aussenmass.vergessen();CAD.sel=null;CAD.commit();CAD.pv.cx=9;CAD.pv.cy=5;CAD.pv.s=50;CAD.renderPlan()},tief);
 const G=()=>ev(()=>{CAD.joints();const o={};for(const w of CAD.M.walls)o[w.id]={a:w.a,b:w.b,aus:CAD.aussenmass.wlVal(w,'aussen'),g:Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0])*180/Math.PI};return o});
 // Gesamtmass einer Wand in der Masskette anklicken (Mitte: oben bzw. rechts bewegt sich)
 const tippe=async(id,v)=>{const q=await ev(id=>{const w=CAD.findAny(id),s=CAD.aussenmass.wlSeg(w,'aussen'),A=CAD.W2S(s.a),B=CAD.W2S(s.b),L=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/L,(B[1]-A[1])/L];
   for(const t of document.querySelectorAll('#svg text')){if(t.closest('[data-id]'))continue;let e=t.previousElementSibling;for(let k=0;k<8&&e;k++,e=e.previousElementSibling)if(e.tagName==='line'){const X=[+e.getAttribute('x1'),+e.getAttribute('y1')],Y=[+e.getAttribute('x2'),+e.getAttribute('y2')],l=Math.hypot(X[0]-Y[0],X[1]-Y[1]);
    const m=/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t.getAttribute('transform')||'');if(!m||Math.abs(l-L)>.6||Math.hypot((X[0]+Y[0])/2-m[1],(X[1]+Y[1])/2-m[2])>1.5)continue;
    const c=Math.abs((X[0]-A[0])*u[0]+(X[1]-A[1])*u[1]),d=Math.abs((Y[0]-A[0])*u[0]+(Y[1]-A[1])*u[1]);if(Math.min(c,d)<1&&Math.abs(Math.max(c,d)-L)<1){const r=t.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2,t.textContent]}}}return null},id);
  ok(q,'Masszahl von '+id+' im Plan: '+(q&&q[2]));await p.mouse.move(q[0],q[1],{steps:3});await p.mouse.click(q[0],q[1]);
  await p.waitForFunction(()=>{const i=document.getElementById('txtin');return i.style.display==='block'&&document.activeElement===i});
  const feld=await ev(()=>document.getElementById('txtin').value);await p.keyboard.type(v);await W(80);await p.keyboard.press('Enter');await W(250);return feld};
 const ZIEL={W1:['17.575',17.575],W2:['7.05',7.05],W4:['10.56',10.56]};
 for(const folge of [['W1','W2','W4'],['W2','W4','W1'],['W4','W1','W2'],['W2','W1','W4'],['W1','W4','W2'],['W4','W2','W1']]){await haus();await W(200);
  const fertig=[];for(const id of folge){await tippe(id,ZIEL[id][0]);fertig.push(id);const g=await G();
   for(const f of fertig)ok(nah(g[f].aus,ZIEL[f][1]),folge.join('–')+' nach '+id+': '+f+' = '+g[f].aus.toFixed(6))}
  const g=await G();ok(nah(g.W1.g,0,1e-6)&&nah(Math.abs(g.W2.g),90,1e-6)&&nah(Math.abs(g.W4.g),90,1e-6),'rechte Winkel bleiben');
  ok(nah(Math.abs(g.W5.g),90,1e-6),'Innenwand bleibt senkrecht');
  const z=await ev(()=>{const M=CAD.M,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),w=id=>CAD.findAny(id),W3=w('W3'),t=w('W5').b,L=d(W3.a,W3.b);
   return{ecken:Math.max(d(w('W1').b,w('W2').a),d(w('W2').b,W3.a),d(W3.b,w('W4').a),d(w('W4').b,w('W1').a)),T:Math.abs((t[0]-W3.a[0])*(W3.b[1]-W3.a[1])-(t[1]-W3.a[1])*(W3.b[0]-W3.a[0]))/L,F2:w('F2').t,
    raum:M.rooms.reduce((s,r)=>{let a=0;r.poly.forEach((q,i)=>{const n=r.poly[(i+1)%r.poly.length];a+=q[0]*n[1]-n[0]*q[1]});return s+Math.abs(a/2)},0),
    zahlen:[...document.querySelectorAll('#svg text')].map(t=>t.textContent)}});
  ok(z.ecken<1e-6&&z.T<1e-6,'Ecken und Anschluss der Innenwand geschlossen');ok(nah(z.F2,3),'Fenster rechts bleibt am Ort ('+z.F2+')');
  ok(z.raum>135&&z.raum<143,'Räume laufen mit ('+z.raum.toFixed(2)+' m²)');
  ok(['17.575','7.05','10.56'].every(t=>z.zahlen.includes(t)),'Vermassung zeigt 17.57⁵ / 7.05 / 10.56')}
 await p.screenshot({path:'/tmp/t333-haus.png'});
 // angewählte Wand: blaues Aussenmass gleich wie die Vermassung, Zahlen überdecken sich nicht
 for(const id of ['W1','W2','W3','W4']){await ev(id=>CAD.select(id),id);await W(150);
  const r=await ev(()=>{const B=[...document.querySelectorAll('#svg [data-ed],#svg [data-amed],#svg [data-m2ed]')].map(g=>[g.textContent.trim(),g.querySelector('rect').getBoundingClientRect()]);let n=0;for(let i=0;i<B.length;i++)for(let j=0;j<i;j++){const a=B[i][1],b=B[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)n++}return{t:B.map(b=>b[0]).join(' | '),n}});
  ok(r.n===0,id+': Zahlen überdecken sich nicht ('+r.t.replace(/\s+/g,' ')+')');if(id==='W1')ok(/aussen 17\.57⁵/.test(r.t),'aussen 17.57⁵');if(id==='W2')await p.screenshot({path:'/tmp/t333-w2.png'})}
 // blaues Aussenmass antippen
 await ev(()=>CAD.select('W2'));await W(150);{const q=await ev(()=>{const r=document.querySelector('#svg [data-amed]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});await p.mouse.click(...q);await W(150);
  ok(await ev(()=>document.getElementById('txtin').value)==='7.05','Feld zeigt 7.05');await p.keyboard.type('7,185');await p.keyboard.press('Enter');await W(250);const g=await G();ok(nah(g.W2.aus,7.185)&&nah(g.W4.aus,10.56)&&nah(g.W1.aus,17.575),'blaues Mass 7.18⁵, die andern bleiben')}
 // Länge der schrägen Wand geht nur auf Kosten eines eingetippten Masses: nichts ändern, sagen
 await ev(()=>{CAD.select(null)});await W(150);{const g0=await G();await tippe('W3','18.50');const g=await G();ok(['W1','W2','W3','W4'].every(k=>nah(g[k].aus,g0[k].aus,1e-9)),'schräge Wand: nichts still verändert');
  ok(/folgt aus den anderen Massen/.test(await ev(()=>document.querySelector('#ans').innerText)),'Meldung sagt, warum')}
 // steilere Schräge (vorher «es passiert nichts»)
 await haus(4.2);await W(200);await tippe('W2','4.50');{const g=await G();ok(nah(g.W2.aus,4.5),'steile Schräge: 4.50 übernommen')}
 await p.keyboard.press('Control+z');await W(250);{const g=await G();ok(!nah(g.W2.aus,4.5,.01),'Ctrl+Z holt zurück')}
 // Ziehen/Verschieben der schrägen Wand parallel dreht die rechtwinklige Nachbarwand nicht
 await haus();await W(150);await ev(()=>{const w=CAD.findAny('W3');CAD.joints();const d=CAD.wallDragStart(w,w.a);CAD.wallDragMove(d,.4);CAD.commit()});{const g=await G();ok(nah(Math.abs(g.W2.g),90,1e-6)&&nah(Math.abs(g.W4.g),90,1e-6)&&nah(Math.abs(g.W5.g),90,1e-6),'schräge Wand ziehen: Nachbarn bleiben senkrecht');
  ok(nah(g.W2.b[1],g.W3.a[1],1e-6)&&nah(g.W2.b[0],g.W3.a[0],1e-6),'Ecke zu')}
 ok(await ev(()=>[CAD.lenEin('17.57⁵'),CAD.lenEin('33⁵'),CAD.fmPlan(17.5749),CAD.fmMm(17.57492)].join('|'))==='17.575|0.335|17.57⁵|17.57⁵','Schreibweise ⁵ wird gelesen und gleich gerundet');
}catch(e){errs.push(String(e&&e.stack||e));await p.screenshot({path:'/tmp/t333-fehler.png'})}
await zu();console.log('errs',JSON.stringify(errs));if(errs.length)process.exit(1)})();
