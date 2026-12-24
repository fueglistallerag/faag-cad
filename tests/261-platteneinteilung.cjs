// Einteilung aus dem Auswahlschein (mod/auswahl.js): Boden im Grundriss, Verbände, schräge und verwinkelte Räume, Verschieben mit Fang,
// Wände im Nasszellenplan (Dusche raumhoch, hinter WC/Waschtisch 1.17), Blatt 1:50 ohne Raster, speichern und laden.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
// Dusche/WC einrichten wie Test 227
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,tx,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false},b=C.SYMB.geoS(e).box;e.p=[tx-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',x1,y0+1.1);setz('ZS2','lavabo',x1,y0+1.8);setz('ZS3','dusche',x1,y1-.45);C.commit();
 const w=C.M.walls.find(w=>{const I=C.infC.get(w.id);return w.lv===r.lv&&Math.abs(I.u[0])<.01&&Math.abs(I.a[0]-x1)<.2}),I=C.infC.get(w.id);C.bad3.vorwandAn(w,null,.15,I.n[0]<0?1:-1);
 C.auswahl.pruefen(C.auswahl.lesen(['Boden Wohnen','306.00005 1.00','3-Schicht Parkett Eiche 14/200/2000 mm','Dusche / WC','Boden','188/6060.025-00 1.00','Feinsteinzeug grau 60/60 cm, Fuge 2 mm','Wand','188/3060.025-00 1.00','Feinsteinzeug weiss 30/60 cm']),'')});
await p.click('[data-aw="ok"]');await p.waitForFunction(()=>CAD.M.bel&&CAD.M.bel.length===3);
const R=n=>p.evaluate(n=>{const r=CAD.M.rooms.find(q=>q.name===n);return{r:JSON.parse(JSON.stringify(r)),B:CAD.auswahl.boden(r)}},n);
const len=s=>Math.hypot(s[1][0]-s[0][0],s[1][1]-s[0][1]);
let w=await R('Wohnen/Essen');const X=w.r.poly.map(q=>q[0]),Y=w.r.poly.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
const waag=w.B.S.filter(s=>Math.abs(s[0][1]-s[1][1])<1e-6),senk=w.B.S.filter(s=>Math.abs(s[0][0]-s[1][0])<1e-6);
ok(waag.length===Math.ceil((y1-y0)/.2-1e-6)-1&&waag.every(s=>Math.abs(len(s)-(x1-x0))<.003),'Parkett: '+waag.length+' Reihenfugen längs über die ganze Raumlänge');
// Schiffsboden: Versatz in Nachbarreihen, keine kurzen Stücke am Rand
{const G=new Map();for(const s of senk){const k=Math.round((Math.min(s[0][1],s[1][1])-y0)/.2);(G.get(k)||G.set(k,[]).get(k)).push(s[0][0]-x0)}let mi=9,re=9;for(const [k,L] of G){for(const a of L){re=Math.min(re,a,x1-x0-a);for(const b of G.get(k+1)||[])mi=Math.min(mi,Math.abs(a-b))}L.sort((a,b)=>a-b).forEach((a,i)=>{if(i&&Math.abs(a-L[i-1]-2)>.002)errs.push('FEHLER Dielenlänge '+(a-L[i-1]))})}ok(mi>=.399&&re>=.299,'Schiffsboden: Versatz mind. '+mi.toFixed(2)+' m, Randstück mind. '+re.toFixed(2)+' m')}
ok(await p.evaluate(()=>document.querySelectorAll('#plan [data-awb]').length===2&&document.querySelectorAll('#plan [data-awl]').length===1),'Grundriss: zwei Böden eingeteilt, Laufrichtung nur beim Parkett');
let d=await R('Dusche/WC');ok(Math.abs(d.B.PU-.602)<1e-9&&d.r.bod.vb==='kreuz','Platten 60/60 mit Fuge 2 mm');

// Verschieben mit der Maus: frei und mit Fang «ganze Platte rechts»
await p.click('[data-awp2="zieh"]');
const S=q=>p.evaluate(q=>{const s=CAD.W2S(q),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},q);
const m=[x0+1.2,y0+1.2],zieh=async(dx,dy,alt)=>{const a=await S(m),b=await S([m[0]+dx,m[1]+dy]);if(alt)await p.keyboard.down('Alt');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2);await p.mouse.move(...b);await p.mouse.up();if(alt)await p.keyboard.up('Alt')};
await zieh(.37,.07,true);w=await R('Wohnen/Essen');ok(Math.abs(w.r.bod.ox-.37)<.02&&Math.abs(w.r.bod.oy-.07)<.02&&Math.abs(w.B.rv[0]-.07)<.02,'mit Alt frei verschoben: '+w.r.bod.ox+' / '+w.r.bod.oy);
{const rest=(y1-y0)%.2,z=(((rest-w.r.bod.oy)%.2)+.2)%.2;await zieh(0,z+.004);w=await R('Wohnen/Essen');ok(w.r.bod.ay==='r'&&w.r.bod.oy===0&&Math.abs(w.B.rv[1]-.2)<.002,'rastet ein: ganze Diele an der oberen Wand '+JSON.stringify([w.r.bod.ay,w.r.bod.oy,w.B.rv]))}
ok(await p.evaluate(()=>document.querySelectorAll('#plan [data-awrm] text').length>=2),'Randstreifen stehen beim Verschieben im Plan');
await p.keyboard.press('Escape');ok(await p.evaluate(()=>!CAD.auswahl.EV&&!document.querySelector('#plan [data-awrm]')),'Esc beendet');
await p.click('[data-awp2="d90"]');w=await R('Wohnen/Essen');ok(w.r.bod.w===90&&w.B.S.filter(s=>Math.abs(s[0][0]-s[1][0])<1e-6&&Math.abs(len(s)-(y1-y0))<.003).length>10,'90° gedreht');
await p.keyboard.press('Control+z');w=await R('Wohnen/Essen');ok(w.r.bod.w===0,'Rückgängig');

// Geometrie: L-Raum, gedreht, Halb- und Drittelverband
const g=await p.evaluate(()=>{const C=CAD,a=.4,c=Math.cos(a),s=Math.sin(a),L=[[0,0],[4,0],[4,2],[2,2],[2,5],[0,5]].map(([x,y])=>[x*c-y*s,x*s+y*c]),o={};for(const vb of ['kreuz','halb','drittel','schiff']){const r={id:'T',lv:'EG',name:'T',nutz:'Bad/WC',fb:'Platten',poly:L,bod:{b:.3,h:.6,fu:0,vb,w:22}};const B=C.auswahl.boden(r);
 o[vb]={n:B.S.length,raus:B.S.filter(q=>[.02,.5,.98].some(t=>{const p=[q[0][0]+(q[1][0]-q[0][0])*t,q[0][1]+(q[1][1]-q[0][1])*t],x=p[0]*c+p[1]*s,y=-p[0]*s+p[1]*c;return x<-.003||y<-.003||x>4.003||y>5.003||x>2.003&&y>2.003})).length,l:B.S.reduce((s,q)=>s+Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),0)}}return o});
ok(Object.values(g).every(q=>q.n>10&&q.raus===0),'schräger L-Raum: nichts ausserhalb '+JSON.stringify(g));ok(['halb','drittel'].every(k=>Math.abs(g[k].l-g.kreuz.l)<2),'Fugenlänge je Verband ähnlich');

// Wände: Flächen nach Muster, Ansicht B
d=await R('Dusche/WC');ok(d.r.pl.some(q=>q.z1===1.17)&&d.r.pl.some(q=>q.z1>2.3)&&d.r.plf.fuo===1,'Wandflächen: Dusche raumhoch, hinter WC/Waschtisch 1.17, Fuge offen');
await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');CAD.nasszelle.plan(r)});await p.waitForFunction(()=>CAD.viewMode==='layout');
let t=await p.evaluate(()=>{const E=CAD.M.nz[0],o={};for(const q of CAD.nasszelle.angaben(E).PL)o[q.k]=q.v;return o});ok(/60 \/ 60 cm.*188\/6060\.025-00/.test(t.bodenf)&&/30 \/ 60 cm/.test(t.wandf)&&t.fuge==='Boden 2 mm','Tabelle im Nasszellenplan: '+t.bodenf+' | '+t.wandf+' | '+t.fuge);
ok(await p.evaluate(()=>!!document.querySelector('#plan [data-awb]')&&!!document.querySelector('#plan [data-nzpl]')),'Blatt 1:20 mit Boden und Wänden');
await p.evaluate(()=>CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.B'));await p.waitForFunction(()=>CAD.viewMode==='nz');
await p.click('[data-awp2="ziehw"]');const bb=await p.evaluate(()=>{const e=document.querySelector('#plan [data-nzpl] path').getBoundingClientRect();return[e.left+e.width*.4,e.top+e.height*.3,CAD.pv.s,+document.querySelector('#plan [data-nzpl]').dataset.nzpl]});
await p.keyboard.down('Alt');await p.mouse.move(bb[0],bb[1]);await p.mouse.down();await p.mouse.move(bb[0]+.05*bb[2],bb[1]);await p.mouse.move(bb[0]+.1*bb[2],bb[1]-.2*bb[2]);await p.mouse.up();await p.keyboard.up('Alt');
d=await R('Dusche/WC');ok(Math.abs(d.r.pl[bb[3]].ox-.1)<.01&&Math.abs(d.r.pl[bb[3]].oz-.2)<.01&&d.r.pl.filter(q=>q.ox).length===1,'Wandeinteilung verschoben, nur diese Fläche '+JSON.stringify(d.r.pl[bb[3]]));
await p.keyboard.press('Escape');const n0=d.r.pl.length;await p.click('[data-awp2="pn"]');d=await R('Dusche/WC');ok(d.r.pl.length===n0+1,'Fläche ergänzt');
{const i=d.r.pl.length-1;await p.fill(`[data-aww="${i}:x1"]`,'60');await p.keyboard.press('Tab');d=await R('Dusche/WC');ok(d.r.pl[i].x1===.6,'Breite der Fläche eingetippt');await p.click(`[data-awp2="pw:${i}"]`);d=await R('Dusche/WC');ok(d.r.pl.length===n0,'Fläche entfernt')}
// Boden im Nasszellen-Grundriss verschieben
await p.evaluate(()=>CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.G'));await p.click('[data-awp2="zieh"]');const alt=(await R('Dusche/WC')).r.bod;await p.keyboard.press('ArrowRight');const neu=(await R('Dusche/WC')).r.bod;ok(JSON.stringify(alt)!==JSON.stringify(neu),'Pfeiltaste schiebt im Grundriss 1:20');await p.keyboard.press('Escape');

// Blatt 1:50: Raster nur auf Wunsch
const druck=()=>p.evaluate(()=>{const s=CAD.renderVP({id:'_t',v:'l:EG',sc:50}).inner;CAD.renderPlan();return[/data-awb/.test(s),/data-awl/.test(s)].join()});
ok(await druck()==='false,true','Werkplan 1:50 ohne Raster, mit Laufrichtung');await p.evaluate(()=>{CAD.M.belDruck=1;CAD.commit()});ok(await druck()==='true,true','auf Wunsch mit Raster');
// anderer Belag gewählt: Einteilung gilt nicht mehr; Mengen mit Format; speichern und laden
const e=await p.evaluate(()=>{const C=CAD,m=JSON.parse(JSON.stringify(C.M));C.setModel(m);C.commit();const r=C.M.rooms.find(q=>q.name==='Wohnen/Essen'),a=!!C.auswahl.boden(r);r.fb='Platten';const b=!!C.auswahl.boden(r);delete r.fb;return[a,b,C.M.bel.length]});ok(e.join()==='true,false,3','nach dem Laden da, bei anderem Belag weg '+e);
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
