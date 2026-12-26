// Test 201 (mod:aussen, Christian 23.12.2026: «Die Bibliothek sollte noch etwas wachsen»): Umgebung und Lift aus der Bibliothek.
// Mit der Maus: Hecke ziehen und verlängern, Containerreihe, Pool übers Eck, Baum setzen, Masse eintippen, Lift über alle Geschosse mit
// Deckenloch; alles auf dem Terrain, in Schnitt, Fassade, Situation und 3D. BILD=ordner legt Bilder ab.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('  ok',m)},nah=(a,b,t=.011)=>Math.abs(a-b)<=t;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const S=w=>ev(w=>{const s=CAD.W2S(w),b=CAD.svg.getBoundingClientRect();return[b.left+s[0],b.top+s[1]]},w),bild=n=>process.env.BILD?p.screenshot({path:process.env.BILD+'/'+n+'.png'}):0;
const letzt=()=>ev(()=>{const e=CAD.M.symb[CAD.M.symb.length-1];return e&&{...e,g:CAD.SYMB.symSize(e)}}),el=id=>ev(id=>{const e=CAD.findAny(id);return{...e,g:CAD.SYMB.symSize(e)}},id);
const zug=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:3});await p.mouse.move(...b,{steps:3});await p.mouse.up();await W(150)};
const wahl=async k=>{if(await ev(()=>CAD.tool!=='symbol')){await p.click('[data-t="symbol"]');await W(150)}await p.click(`#topt [data-zsym="${k}"]`);await W(100)};
const griff=async(k,q)=>{const g=await p.locator(`#svg [data-au="${k}"]`).boundingBox();await zug([g.x+g.width/2,g.y+g.height/2],await S(q))};
const waehle=async(id,q)=>{await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.mouse.click(...await S(q));await W(150);if(await ev(()=>CAD.sel)!==id)ok(false,'Klick wählt '+id)};
try{
// Haus 10 × 7 über zwei Geschosse, Terrain fällt ab y −1 nach Süden mit 10 %
await ev(()=>{const C=CAD,M=C.M;for(const k of ['walls','rooms','open','stairs','kamine'])(M[k]||[]).length=0;M.symb.length=0;C.setLevel('EG');
 for(const l of M.levels){const P=[[0,0],[10,0],[10,7],[0,7]];for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:l.id,a:P[i],b:P[(i+1)%4],type:'AW36'})}
 const g=C.GEL.G(),r=g.ref;g.tp={urs:[],neu:[],gew:[[-20,-1,r-.1],[40,-1,r-.1],[-20,-21,r-2.1],[40,-21,r-2.1],[-20,20,r-.1],[40,20,r-.1]]};C.commit();C.select(null);C.pv.cx=8;C.pv.cy=-3;C.pv.s=42;C.renderPlan()});await W(300);
await p.click('[data-t="symbol"]');await W(200);
const kn=await ev(()=>Object.keys(CAD.aussen.AU).filter(k=>!document.querySelector(`#topt [data-zsym="${k}"]`)));ok(!kn.length,'alle neuen Objekte stehen in der Liste '+kn);
for(const [q,k] of [['hecke','hecke'],['kehricht','container'],['aufzug','lift'],['thuja','hecke']]){await p.fill('#topt [data-s3q]',q);await W(80);ok(await ev(k=>{const b=document.querySelector(`#topt [data-zsym="${k}"]`);return b&&b.style.display!=='none'},k),`Suche «${q}» findet ${k}`)}await p.fill('#topt [data-s3q]','');
// Hecke von links nach rechts, dann am Ende verlängern
await wahl('hecke');await zug(await S([12,-3]),await S([17,-3]));const h=await letzt();ok(h.s==='hecke'&&nah(h.w,5,.06)&&nah(h.p[0],14.5,.06)&&nah(h.p[1],-3,.06),'Hecke gezogen: 5 m '+h.w);
await waehle(h.id,[14.5,-3]);await griff('b',[18.5,-3]);let k=await el(h.id);ok(nah(k.w,6.5,.06)&&nah(k.p[0]-k.w/2,h.p[0]-h.w/2,.001),'Griff rechts: 6.5 m, linkes Ende bleibt '+k.w);
await griff('a',[12,-5]);k=await el(h.id);{const a=k.rot*Math.PI/180,e=[k.p[0]+Math.cos(a)*k.w/2,k.p[1]+Math.sin(a)*k.w/2];ok(nah(e[0],18.5,.06)&&nah(e[1],-3,.06)&&k.rot>10&&k.rot<25,'Griff links schräg gezogen: rechtes Ende bleibt, dreht mit '+k.rot)}
await p.keyboard.press('Control+z');await W(150);await waehle(h.id,[14.5,-3]);await p.fill('#props [data-auk="h"]','220');await p.keyboard.press('Enter');await W(150);ok(nah((await el(h.id)).h,2.2),'Höhe 220 cm eingetippt');
ok(await ev(()=>/Länge cm/.test(document.querySelector('#props').textContent)),'rechts steht «Länge», nicht «Breite»');
await p.fill('#props [data-zk="w"]','1500');await p.keyboard.press('Enter');await W(150);ok(nah((await el(h.id)).w,15),'Länge 15 m eingetippt');await p.keyboard.press('Control+z');await W(150);
// Escape bricht das Ziehen ab
await wahl('zaun');const n0=await ev(()=>CAD.M.symb.length);{const a=await S([12,-6]),b=await S([15,-6]);await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:3});await p.keyboard.press('Escape');await p.mouse.up();await W(100)}ok(await ev(()=>CAD.M.symb.length)===n0,'Esc beim Ziehen: nichts gesetzt');
// Containerreihe: 3 × 1.70 m
await wahl('container');await zug(await S([-6,3]),await S([-1,3]));const c=await letzt();ok(c.s==='container'&&c.n===3&&nah(c.g[0],5.1)&&c.g[1]===1,'Containerreihe 5 m: 3 Stück, Standplatz 5.10 × 1.00');
await waehle(c.id,[-4.5,2.5]);await p.fill('#props [data-auk="n"]','2');await p.keyboard.press('Enter');await W(150);k=await el(c.id);ok(k.n===2&&nah(k.p[0]-1.7,c.p[0]-2.55,.001),'Anzahl 2 eingetippt, Anfang bleibt');
// Pool übers Eck, Baum mit Klick, Mauer
await wahl('pool');await zug(await S([1,-4]),await S([7,-7]));const po=await letzt();ok(po.s==='pool'&&nah(po.g[0],6,.06)&&nah(po.g[1],3,.06),'Pool 6 × 3 m übers Eck gezogen');
await waehle(po.id,[4,-5.5]);await griff('e',[8,-8]);k=await el(po.id);ok(nah(k.w,7,.06)&&nah(k.d,4,.06)&&nah(k.p[0]-k.w/2,1,.06)&&nah(k.p[1]+k.d/2,-4,.06),'Pool an der Ecke auf 7 × 4 m gezogen, Gegenecke bleibt');
await wahl('baum_laub');await p.mouse.click(...await S([-4,-4]));await W(150);const b=await letzt();ok(b.s==='baum_laub'&&b.g[0]===5&&b.g[1]===5,'Laubbaum mit Klick gesetzt');
await wahl('stuetzmauer');await zug(await S([11,-9]),await S([15,-9]));const m=await letzt();await waehle(m.id,[13,-9]);await p.fill('#props [data-auk="h"]','150');await p.keyboard.press('Enter');await W(200);
ok(await ev(id=>CAD.CHK.some(x=>x[2]===id&&/Absturzsicherung/.test(x[1])),m.id),'Stützmauer 1.50 m: Hinweis SIA 358');
const kr=await ev(id=>{const e=CAD.findAny(id),K=CAD.aussen.koerper(e)[0];return[K.z0,K.z1]},m.id);ok(nah(kr[0],-.9-.0325,.03)&&nah(kr[1]-kr[0],1.5),'Mauer steht auf dem Terrain (−0.93), Krone 1.50 m darüber '+kr.map(v=>v.toFixed(2)));
// Lift
await p.keyboard.press('Escape');await ev(()=>{const C=CAD;C.pv.cx=5;C.pv.cy=2;C.renderPlan()});await ev(()=>{CAD.M.pruef=Object.assign({},CAD.M.pruef,{typ:'mfh'})});/* mod:lift Bürostandard MFH, SIA 500 */await wahl('lift');await p.mouse.click(...await S([5,3.5]));await W(200);const l=await letzt();ok(l.s==='lift'&&l.g[0]===1.7&&l.g[1]===1.8,'Lift gesetzt');await bild('grundriss');
const lo=await ev(id=>{const C=CAD,o={};for(const L of C.M.levels){C.setLevel(L.id);C.renderPlan();o[L.id]=[document.querySelectorAll(`#svg [data-sym="lift"] [data-id="${id}"]`).length,C.HOOKS.holes.flatMap(f=>f(L.id)||[]).length]}C.setLevel('EG');C.renderPlan();return o},l.id);
const ge=Object.values(lo);ok(ge.every(v=>v[0]===1)&&ge.slice(0,-1).every(v=>v[1]===1)&&ge[ge.length-1][1]===0,'Lift in jedem Geschoss einmal, Decken dazwischen ausgespart, oberste zu '+JSON.stringify(lo));
await waehle(l.id,[5.6,3.2]);/* neben der Masszahl im Schacht (mod:liftschacht: der Lift rückt an die Wände) */await p.fill('#props [data-auk="kb"]','100');await p.keyboard.press('Enter');await W(200);ok(await ev(id=>CAD.CHK.some(x=>x[2]===id&&/1\.10 × 1\.40/.test(x[1])),l.id),'Kabine 1.00 m: Hinweis SIA 500');
await p.fill('#props [data-auk="kb"]','160');await p.keyboard.press('Enter');await W(200);ok(await ev(id=>CAD.CHK.some(x=>x[2]===id&&x[0]==='f'),l.id),'Kabine breiter als der Schacht: Fehler');await p.fill('#props [data-auk="kb"]','110');await p.keyboard.press('Enter');await W(200);
await p.selectOption('#props [data-auk="lv1"]','EG');await W(200);ok(await ev(()=>!CAD.HOOKS.holes.flatMap(f=>f('EG')||[]).length),'Lift nur EG: keine Aussparung');await p.selectOption('#props [data-auk="lv1"]',Object.keys(lo).pop());await W(150);
// Schnitt durch Pool und Haus, Fassade, Situation, 3D
await ev(()=>{const C=CAD;C.select(null);const S=C.secGet();S.a=[4,-12];S.b=[4,9];__cad.setView('schnitt')});await W(600);
const cut=await ev(([po,x])=>{const C=CAD,D=C.elevData();return{c:D.cuts.filter(q=>q.fz===po).length,w:D.items.filter(q=>q.fz===po&&q.fill==='#d6e8f5').length,E:JSON.stringify(D.E.O)}},[po.id,4]);console.log('  Schnitt',JSON.stringify(cut));await bild('schnitt');
ok(cut.c===3&&cut.w===1,'Schnitt durch den Pool: Beckenwände und Boden geschnitten, Wasser');
await ev(()=>{__cad.setView('ansicht')});await W(500);ok(await ev(ids=>ids.every(id=>document.querySelector(`#svg [data-fz="${id}"]`)),[h.id,b.id,m.id]),'Fassade zeigt Hecke, Baum und Mauer');
ok(await ev(id=>CAD.elevData().items.filter(i=>i.fz===id).every(i=>i.z1===undefined&&Math.min(...i.pts.map(q=>q[1]))>-1.3),po.id),'Becken unter Terrain in der Fassade nicht sichtbar');await bild('fassade');
await ev(()=>CAD.GEL.openSit());await W(500);const si=await ev(()=>[...document.querySelectorAll('#svg [data-saussen]')].map(g=>g.dataset.saussen));ok(si.length===5&&!si.includes(l.id),'Situation zeigt die fünf Objekte im Freien, nicht den Lift '+si.length);await bild('situation');
await ev(()=>{__cad.setView('d3')});await p.waitForFunction(()=>{let n=0;CAD.scene?CAD.scene.traverse(o=>{if(o.name==='aussen')n++}):n=1;return n>0});await W(800);await bild('3d');
// speichern und neu laden
await ev(()=>{__cad.setView('plan')});await W(800);const vor=await ev(()=>JSON.stringify(CAD.M.symb));await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.symb&&CAD.M.symb.length>3);ok(await ev(()=>JSON.stringify(CAD.M.symb))===vor,'nach dem Neuladen gleich');
}catch(x){console.log('FEHLER',x.message.split('\n').slice(0,4).join(' '));process.exitCode=1}
await zu();console.log('errs',JSON.stringify(errs))})();
