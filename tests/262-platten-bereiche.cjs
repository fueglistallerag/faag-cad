// Plattenhöhe und mehrere Platten im Nasszellenplan (Christian 25.12.2026): Bürostandard raumhoch 30/60 quer, Höhe je Bad, je Wand und am Rand
// gezogen, Mosaik und Platte mit Sujet als eigene Fläche, Bereiche folgen dem Raum, Basis fürs ganze Projekt, speichern und laden.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,tx,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false},b=C.SYMB.geoS(e).box;e.p=[tx-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 setz('ZS1','wc',x1,y0+1.1);setz('ZS2','lavabo',x1,y0+1.8);setz('ZS3','dusche',x1,y1-.45);for(const e of C.M.symb)e.ausst=[];/* ohne Ausstattung, damit der Klick die Platten trifft */C.commit();C.nasszelle.plan(r)});
await p.waitForFunction(()=>CAD.viewMode==='layout');
const R=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.M.rooms.find(q=>q.name==='Dusche/WC'))));
const haupt=r=>r.pl.filter(q=>!q.f);
let r=await R();const n0=r.pl.length;ok(haupt(r).every(q=>q.rh&&Math.abs(q.z1-2.4)<.01)&&r.plf.fb===.6&&r.plf.fh===.3,'neues Blatt: raumhoch, 30/60 quer');
const tab=k=>p.evaluate(k=>{const o={};for(const q of CAD.nasszelle.angaben(CAD.M.nz[0]).PL)o[q.k]=q.v;return k?o[k]:o},k);
ok(/30 \/ 60 cm quer, Produkt offen/.test(await tab('wandf')),'Tabelle: Format, Produkt offen');
await p.evaluate(()=>CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.B'));await p.waitForFunction(()=>CAD.viewMode==='nz');
const S=(x,z)=>p.evaluate(([x,z])=>{const s=CAD.W2S([x,z]),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},[x,z]);
const ziehen=async(a,b,alt)=>{a=await S(...a);b=await S(...b);if(alt)await p.keyboard.down('Alt');await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2);await p.mouse.move(...b);await p.mouse.up();if(alt)await p.keyboard.up('Alt')};
// Höhe je Bad
await p.selectOption('[data-awh="m"]','bis');await p.fill('[data-awh="z"]','1.2');await p.keyboard.press('Tab');r=await R();ok(haupt(r).every(q=>q.z1===1.2&&!q.rh)&&r.plA.m==='bis','ganzes Bad bis 1.20 m');
// eine Wand am oberen Rand ziehen: rastet auf OK Decke
await p.mouse.click(...await S(1.2,.2));let f=await p.evaluate(()=>{const e=document.querySelector('#plan [data-awgr="z1"]');return e?1:0});ok(f===1,'Fläche angeklickt: Griffe da');
await ziehen([1.2,1.2],[1.2,2.38]);r=await R();ok(haupt(r).filter(q=>q.rh).length===1&&haupt(r).filter(q=>q.z1===1.2).length===n0-1&&!r.plA,'nur diese Wand raumhoch gezogen '+JSON.stringify(haupt(r).map(q=>[q.w,q.z1,q.rh])));
await p.keyboard.press('Control+z');r=await R();ok(haupt(r).every(q=>q.z1===1.2)&&r.plA,'Rückgängig');
await p.mouse.click(...await S(1.2,.2));await ziehen([1.2,1.2],[1.2,1.537],true);r=await R();ok(haupt(r).some(q=>Math.abs(q.z1-1.537)<.006),'mit Alt frei '+JSON.stringify(haupt(r).map(q=>q.z1)));
// wieder raumhoch, dann Mosaik als eigene Fläche
await p.selectOption('[data-awh="m"]','hoch');await p.keyboard.press('Escape');r=await R();ok(haupt(r).every(q=>q.rh),'wieder raumhoch');
await p.evaluate(()=>{CAD.M.bel=[{id:'B1',art:'platten',name:'Mosaik Muster grün',nr:'M-1',b:.3,h:.3,d:.008,akz:1,fu:.002,vb:'kreuz',wo:'w',rek:false,rg:'R11',fuf:'silbergrau'},{id:'B2',art:'platten',name:'Muster weiss',nr:'W-1',b:.6,h:.3,d:.009,fu:.002,vb:'halb',wo:'w',rek:true}];CAD.commit();CAD.renderProps()});
await p.click('[data-awp2="pz"]');await ziehen([1.5,1.0],[2.1,1.6]);r=await R();const m=r.pl.find(q=>q.f);ok(m&&m.f.p==='B1'&&m.x1-m.x0>.5&&m.x1-m.x0<.7&&Math.abs(m.z1-m.z0-.6)<.08&&r.pl.length===n0+1,'Mosaik aufgezogen: '+JSON.stringify(m));
ok(/Mosaik Muster grün/.test(await tab('wandf2')||JSON.stringify(await tab())),'Tabelle nennt das Mosaik');
// Mengen: Mosaik geht bei der Hauptplatte ab
let T=await p.evaluate(()=>CAD.mengen.plTeile(CAD.M.rooms.find(q=>q.name==='Dusche/WC')).map(t=>[t.f.p||'',t.A,!!t.extra]));const mo=T.find(t=>t[0]==='B1'),ha=T.find(t=>!t[2]);ok(mo&&Math.abs(mo[1]-(m.x1-m.x0)*(m.z1-m.z0))<.02,'Menge Mosaik '+JSON.stringify(T));
{const ohne=await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC'),k=r.pl;r.pl=k.filter(q=>!q.f);const t=CAD.mengen.plTeile(r).find(t=>!t.extra).A;r.pl=k;return t});ok(Math.abs(ohne-ha[1]-mo[1])<.02,'Hauptplatte ohne die Mosaikfläche '+ohne+' '+ha[1])}
// Platte des Bads wählen
await p.selectOption('[data-awpw]','B2');r=await R();ok(r.plf.p==='B2'&&r.plf.vb==='halb'&&r.pl.find(q=>q.f).f.p==='B1','Hauptplatte gewählt, Mosaik bleibt');
// Sujet-Bild
{const i=r.pl.findIndex(q=>q.f),png=Buffer.from((await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1400;c.height=1400;const x=c.getContext('2d');x.fillStyle='#2a7';x.fillRect(0,0,1400,1400);x.fillStyle='#fff';x.beginPath();x.arc(700,700,400,0,7);x.fill();return c.toDataURL('image/png').split(',')[1]})),'base64');
 const w=p.waitForEvent('filechooser');await p.click(`[data-awp2="bild:${i}"]`);await (await w).setFiles({name:'sujet.png',mimeType:'image/png',buffer:png});await p.waitForFunction(()=>CAD.M.rooms.some(r=>(r.pl||[]).some(q=>q.img)));r=await R();ok(r.pl[i].img.w<=900&&/^data:image\/jpeg/.test(r.pl[i].img.u)&&await p.evaluate(()=>!!document.querySelector('#plan image')),'Sujet-Bild auf der Fläche, verkleinert')}
await p.screenshot({path:'/tmp/t262-ansicht.png'});
await p.evaluate(()=>CAD.nasszelle.plan(CAD.M.rooms.find(q=>q.name==='Dusche/WC')));await p.waitForFunction(()=>CAD.viewMode==='layout');await p.screenshot({path:'/tmp/t262-blatt.png'});ok(await p.evaluate(()=>!!document.querySelector('#plan image')),'Sujet auch auf dem Blatt');
// Fläche löschen mit Entf
await p.evaluate(()=>CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.B'));await p.waitForFunction(()=>CAD.viewMode==='nz');await p.mouse.click(...await S(1.6,1.5));await p.keyboard.press('Delete');r=await R();ok(!r.pl.some(q=>q.f)&&r.pl.length===n0,'Entf entfernt nur das Mosaik');await p.keyboard.press('Control+z');
// Raum wird breiter: Flächen folgen (Raum und Wände zusammen verschoben)
{const v=await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');r.pl.push({w:0,x0:0,x1:.3,z0:0,z1:.5,f:{fb:.1,fh:.1,fu:0}});r.pl.find(q=>!q.f).x1=.5;C.commit();const h=r.pl.find(q=>!q.f);return[h.x1,h.gb]});ok(v[0]>1&&v[1]===1,'Hauptflächen laufen wieder über die ganze Wand '+v)}
// Basis für alle Bäder
await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');CAD.nasszelle.oeffnen(CAD.M.nz[0].id+'.B')});await p.selectOption('[data-awh="m"]','bad');await p.click('[data-awp2="alle"]');ok(await p.evaluate(()=>CAD.M.belH&&CAD.M.belH.m==='bad'),'Höhe als Basis gespeichert');
{const e=await p.evaluate(()=>{const C=CAD,m=JSON.parse(JSON.stringify(C.M));C.setModel(m);C.commit();const r=C.M.rooms.find(q=>q.name==='Dusche/WC');return[C.M.belH.m,r.pl.some(q=>q.img),r.plA.m]});ok(e.join()==='bad,true,bad','nach dem Laden da')}
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
