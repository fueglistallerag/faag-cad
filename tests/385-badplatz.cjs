// Platz im Bad (Christian 26.12.2026): Meldung mit fehlendem Mass, je Sachverhalt eine, keine Sperre. Erfundenes Bad im Beispielhaus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
// L: [id,Symbol,Mitte entlang der rechten Wand ab Ecke, Zusatz]; Raum wird auf die Länge ly gestellt
const bad=(L,tief)=>p.evaluate(([L,tief])=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');C.joints();const X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y);
 C.M.symb=C.M.symb.filter(e=>!/^ZS\d$/.test(e.id)&&!C.inPoly(e.p,r.poly));
 for(const [id,s,ty,z] of L){const e=Object.assign({id,s,lv:r.lv,p:[0,0],rot:270,mir:false},z);const b=C.SYMB.geoS(e).box;e.p=[x1-Math.max(...b.map(q=>q[0])),y0+ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];if(z&&z.vor)e.p[0]-=z.vor;C.M.symb.push(e)}
 C.M.cur=r.lv;C.viewMode='plan';C.scale=50;C.commit();C.checks();return{l:Math.max(...Y)-y0,t:x1-Math.min(...X),m:C.CHK.filter(c=>/Zu wenig Platz/.test(c[1])).map(c=>c[0]+' '+c[2]+' '+c[1])}},[L,tief]);
let b=await bad([]);console.log('Raum',b.l.toFixed(2),'x',b.t.toFixed(2));
// 617: WC-Achse 40.5 ab Lavabo, Lavabo 16 vom Glas: gut
const du={w:.8,d:.9};
b=await bad([['ZS3','dusche',.4,du],['ZS2','lavabo',.8+.16+.3],['ZS1','wc',.8+.16+.6+.405]]);ok(!b.m.some(t=>/bis «|steht/.test(t)),'Abstände wie im Büroplan: keine Meldung zwischen den Apparaten '+b.m);
// Achse 32 statt 40, Glas 6 statt 15
b=await bad([['ZS3','dusche',.4,{...du,mir:true}],['ZS2','lavabo',.8+.06+.3],['ZS1','wc',.8+.06+.6+.32]]);
const g=b.m.find(t=>/Glaswand/.test(t)),g2=b.m.filter(t=>/«Lavabo»|«WC»/.test(t));console.log(b.m);
ok(g2.length===1&&/ZS1 .*neben dem WC bis «Lavabo»: 32 cm ab Achse, mindestens 40 cm \(üblich 45\), es fehlen 8 cm/.test(g2[0]),'WC und Lavabo: eine Meldung mit Mass');
if(!g)b=await bad([['ZS3','dusche',.4,du],['ZS2','lavabo',.8+.06+.3],['ZS1','wc',.8+.06+.6+.32]]);
ok(b.m.some(t=>/ZS2 .*neben dem Lavabo bis «Glaswand»: 6 cm, üblich 15 cm, es fehlen 9 cm/.test(t)),'Lavabo und Glaswand: '+b.m.find(t=>/Glaswand/.test(t)));
// WC steht in der Dusche (Christians Bild): Fehler, und nicht noch als Abstand
b=await bad([['ZS3','dusche',.4,du],['ZS1','wc',.8+.05]]);const s=b.m.filter(t=>/^f ZS1 .*WC steht 20 cm in der Dusche/.test(t));ok(s.length===1&&!b.m.some(t=>/Glaswand/.test(t)),'WC in der Dusche: '+b.m);
// davor: Schrank 45 cm vor dem WC
b=await bad([['ZS1','wc',1.2]]);const frei=b.m.length;ok(!b.m.some(t=>/vor dem WC/.test(t)),'vor dem WC frei');
b=await bad([['ZS1','wc',1.2],['ZS4','wm',1.2,{vor:.69+.45}]]);ok(b.m.some(t=>/ZS1 .*vor dem WC bis «.*»: 45 cm, nötig 60 cm, es fehlen 15 cm/.test(t)),'vor dem WC: '+b.m);
// mit eingeschalteten Rollstuhl-Flächen meldet diese die Fläche davor, nicht beide
const dop=await p.evaluate(()=>{const C=CAD;C.rollstuhl.umschalten(true);C.checks();const v=C.CHK.filter(c=>c[2]==='ZS1').map(c=>c[1]);C.rollstuhl.umschalten(false);return v});ok(dop.some(t=>/Freifläche/.test(t))&&!dop.some(t=>/Zu wenig Platz vor/.test(t)),'mit «Rollstuhl» nur einmal gemeldet');
// Vorschlag und keine Sperre: Modell bleibt, wie gesetzt
ok(await p.evaluate(()=>{const C=CAD,c=C.CHK.find(c=>/Zu wenig Platz/.test(c[1]))||['w','x: Zu wenig Platz vor'];return/verschieben/.test(C.pruefInfo.vorschlag(c))&&!!C.findAny('ZS4')}),'Vorschlag steht dabei, nichts gesperrt');
// Tür: Aufschlag mit Mass
const tu=await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');for(const o of C.M.open.filter(o=>o.kind==='tuer')){const w=C.M.walls.find(w=>w.id===o.wall);if(w.lv!==r.lv)continue;const I=C.info(w),n=I.ly.length,s=o.swing==='in'?1:-1,q=C.pt(I,o.t+(o.hinge==='l'?1:-1)*(o.w/2-.1),(s>0?I.d[0]:I.d[n])+s*.2);if(!C.M.rooms.some(r=>C.inPoly(q,r.poly)))continue;C.M.stuetzen=(C.M.stuetzen||[]).concat({id:'STX',lv:w.lv,p:q,b:.2,t:.2});C.commit();C.checks();const c=C.CHK.find(c=>/steht im Aufschlag/.test(c[1])&&c[2]===o.id);return c&&c[1]}});ok(/Es fehlen [\d.]+ cm\.$/.test(tu||''),'Tür: '+tu);
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
