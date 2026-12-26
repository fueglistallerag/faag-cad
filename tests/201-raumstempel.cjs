// Raumstempel immer lesbar (23.12.2026, wie die Masszahlen): Name, Tabelle und Flächen weichen Dachfenstern, Linien und Massen aus,
// bleiben im Raum und als Block beisammen; PDF aus dem Grundriss hat bei jedem Zoom die gleichen Raumangaben
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:1000}});
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
// am gezeichneten Bild, unabhängig vom Modul: Kasten jedes Stempels gegen die Umrisse der Linien
const lage=()=>p.evaluate(()=>{const S=CAD.svg,sr=S.getBoundingClientRect(),I=S.getScreenCTM().inverse();
 const st=CAD.M.rooms.filter(r=>r.lv===CAD.M.cur).map(r=>{const n=S.querySelector(`[data-tx="r:${r.id}:name"]`),g=n&&(n.closest('g[pointer-events="none"]')||n);return g&&{r,g}}).filter(Boolean);
 const L=[...S.querySelectorAll('line,polyline,polygon,path')].filter(e=>{if(e.closest('defs,.hint,.grip,[data-hit]')||e.getAttribute('clip-path')||st.some(s=>s.g.contains(e)))return false;const c=getComputedStyle(e).stroke;return c!=='none'&&!/, 0\)$/.test(c)});
 const P=L.map(e=>{const M=I.multiply(e.getScreenCTM()),n=e.getTotalLength(),o=[];for(let s=0;s<=n;s+=1){const q=e.getPointAtLength(s);o.push([M.a*q.x+M.c*q.y+M.e,M.b*q.x+M.d*q.y+M.f])}return o});
 return st.map(({r,g})=>{const b=g.getBoundingClientRect(),x0=b.left-sr.left,x1=b.right-sr.left,y0=b.top-sr.top,y1=b.bottom-sr.top,R=r.poly.map(q=>CAD.W2S(q));
  return{name:r.name,auf:P.filter(o=>o.some(q=>q[0]>x0+1&&q[0]<x1-1&&q[1]>y0+1&&q[1]<y1-1)).length,drin:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].every(q=>CAD.inPoly(q,R)),dx:g.getAttribute('data-ug6frei')||''}})});
try{
let weg=0;
for(const g of ['Erdgeschoss','Obergeschoss']){await p.locator('#pbtree').getByText(g,{exact:true}).first().click();await p.waitForTimeout(200);
 for(const s of [50,100]){await p.evaluate(s=>{CAD.scale=s;CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=70;CAD.renderPlan()},s);const r=await lage();if(g==='Obergeschoss')weg+=r.filter(x=>x.dx).length;
  ok(r.length>3&&r.every(x=>!x.auf&&x.drin),`${g} 1:${s}: ${r.length} Raumstempel frei und im Raum `+r.filter(x=>x.auf||!x.drin).map(x=>x.name+' '+x.auf+' '+x.drin).join(', '))}}
ok(weg>=2,'Stempel weichen den Dachfenstern aus ('+weg+')');
// zu kleiner Raum: Block bleibt beisammen, Schrift mit weissem Hof
const kl=await p.evaluate(()=>{const r=CAD.M.rooms.find(r=>r.lv===CAD.M.cur&&r.name==='Bad'),alt=r.poly;CAD.scale=50;const x=Math.max(...alt.map(q=>q[0]))-.15,y=Math.min(...alt.map(q=>q[1]));r.poly=[[x,y],[x+.3,y],[x+.3,y+3],[x,y+3]];CAD.renderPlan();
 const g=CAD.svg.querySelector(`[data-tx="r:${r.id}:name"]`).closest('g'),x0=[...g.querySelectorAll('text')].map(t=>+t.getAttribute('x')),einzeln=g.querySelectorAll('[data-pzlab]').length;const hof=CAD.svg.querySelectorAll(`[data-fahner="${r.id}"]`).length;r.poly=alt;CAD.renderPlan();return{einzeln,hof,n:x0.length}});
ok(!kl.einzeln&&kl.n>8,'Zeilen des Stempels bleiben beisammen');ok(kl.hof===1,'zu kleiner Raum: Stempel daneben mit Verbindungslinie');
// Gesamtmass links und rechts wie oben und unten
const ges=await p.evaluate(()=>{CAD.scale=50;CAD.renderPlan();const T=[...CAD.svg.querySelectorAll('[data-autodim] text')].map(t=>t.textContent);return[T.filter(t=>/^10\.33/.test(t)).length,T.filter(t=>/^8\.33/.test(t)).length]});ok(ges[0]===2&&ges[1]===2,'Gesamtmass auf allen vier Seiten '+ges);
// PDF/SVG: gleiche Angaben bei jedem Zoom
const blatt=await p.evaluate(()=>{const o=[];for(const s of [20,75,200]){CAD.pv.s=s;const m=CAD.sheetMarkup();o.push([(m.match(/>BF</g)||[]).length,(m.match(/<text/g)||[]).length,Math.abs(CAD.pv.s-s)<1e-9||s===20])}return o});
console.log(JSON.stringify(blatt));ok(blatt.every(b=>b[0]===6/* 5 Räume + Legende */&&b[1]===blatt[0][1]),'Blatt mit allen Raumangaben, unabhängig vom Zoom');
}catch(e){console.log(e.message);process.exitCode=1;errs.push(e.message)}
console.log('errs',errs);await zu()})();
