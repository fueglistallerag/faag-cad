// KI-Leiste ohne Schäden (mod/kimass.js, mod/ki.js; Christian 26.12.2026: «komplett zerstört mit der Eingabe in der KI Leiste»,
// Eingabe «Wand rechts 7.05, Wand links 10.56, schräge Wand angepasst»). Erfundenes Trapez, Claude als Attrappe.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:900}});const ok=(c,t)=>{if(!c){errs.push('FEHLT: '+t);console.log('FEHLER',t)}else console.log('ok',t)};
const W=ms=>p.waitForTimeout(ms),ev=(f,a)=>p.evaluate(f,a);
// Trapez aussen 17.575 unten, links 10.8, rechts 7.187; Fenster rechts, Tür in der schrägen Wand, Innenwand bis an die schräge Wand
const bau=(o={})=>ev(o=>{const C=CAD;C.setModel(C.blank());const M=C.M,lv=M.cur;const T=C.tw({type:'AW38'});
 const P=[[0,0],[17.2,0],[17.2,6.7],[0,10.3]];P.forEach((q,i)=>M.walls.push({id:'W'+(i+1),lv,a:[...q],b:[...P[(i+1)%4]],type:'AW38'}));C.joints();
 const h=T/2,u=[-17.2,3.6],L=Math.hypot(...u),n=[-u[1]/L,u[0]/L],y=x=>6.7+(17.2-x)*3.6/17.2-h/Math.abs(n[1]);
 M.rooms.push({id:'R1',lv,name:'Keller',nutz:'Abstellen',poly:[[h,h],[17.2-h,h],[17.2-h,y(17.2-h)],[h,y(h)]]});
 C.commit();if(o.iw){M.walls.push({id:'W9',lv,a:[8,0],b:[8,6.7+9.2*3.6/17.2],type:'IW15'});C.commit()}
 if(o.fe){C.placeOpening(C.M.walls.find(w=>w.id==='W2'),'fenster','F120',3);C.placeOpening(C.M.walls.find(w=>w.id==='W3'),'tuer','T90',5);C.commit()}
 C.undoS=[];C.redoS=[];C.sel=null;C.fitPlan();C.renderPlan();C.refresh(true)},o);
const M=()=>ev(()=>{const C=CAD,A=C.aussenmass;C.joints();const L=id=>{const w=C.M.walls.find(w=>w.id===id);return w&&+A.wlVal(w,'aussen').toFixed(4)};const u=id=>{const w=C.M.walls.find(w=>w.id===id);return Math.abs((w.b[0]-w.a[0])*(w.b[1]-w.a[1]))};
 return{un:L('W1'),re:L('W2'),sr:L('W3'),li:L('W4'),n:C.M.walls.length,r:C.M.rooms.map(r=>r.id+r.name),fl:C.M.rooms.map(r=>Math.abs(C.polyArea(r.poly))),win:u('W1')<1e-6&&u('W2')<1e-6&&u('W4')<1e-6,op:C.M.open.length}});
const say=()=>p.textContent('#ans');const cmd=async q=>{await p.click('#cmd');await p.fill('#cmd',q);await p.press('#cmd','Enter');await W(350);return say()};
// Bauteile (ohne Vorgaben, die das CAD beim Zeichnen selbst ergänzt)
const snap=()=>ev(()=>JSON.stringify([CAD.M.store,CAD.M.levels,CAD.M.roof])),da=s=>p.isVisible(s),nah=(a,b)=>Math.abs(a-b)<6e-4;
const SATZ='Wand rechts 7.05, Wand links 10.56, schräge Wand angepasst';
// 1) sein Satz, ohne Claude
await bau();const v0=await M(),s0=await snap();console.log('vorher',JSON.stringify(v0));
await cmd(SATZ);ok(await da('#kiGo'),'Vorschau');console.log(await p.textContent('#kiPrev'));ok(await snap()===s0,'Zeichnung bis «Ausführen» unverändert');
ok(/7\.05 m aussen/.test(await p.textContent('#kiPrev'))&&/10\.56 m aussen/.test(await p.textContent('#kiPrev')),'Vorschau nennt die Masse');await p.screenshot({path:'/tmp/t373-1.png'});
await p.click('#kiGo');await W(500);let m=await M();console.log('nachher',JSON.stringify(m));
ok(nah(m.re,7.05)&&nah(m.li,10.56),'7.05 und 10.56 aussen genau');ok(nah(m.un,v0.un),'unten unverändert');ok(m.win,'rechte Winkel bleiben');ok(m.n===4&&m.r.join()==='R1Keller','vier Wände, Raum Keller bleibt');
ok(m.fl[0]>100&&m.fl[0]<v0.fl[0],'Raumfläche nachgeführt '+m.fl[0]);
await p.screenshot({path:'/tmp/t373-2.png'});ok(await da('#kiZur'),'Rückgängig sichtbar');await p.click('#kiZur');await W(400);ok(await snap()===s0,'Rückgängig holt alles in einem Schritt zurück');ok(!(await da('#kiPrev')),'Feld weg');
await cmd(SATZ);await p.click('#kiGo');await W(300);await ev(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await W(300);ok(await snap()===s0,'Ctrl+Z ebenso');
// 2) typische Sätze
let a0;const F=[['Wand links 10.56, Wand rechts 7.05',{li:10.56,re:7.05}],['rechts 7.05 und links 10.56 aussen',{li:10.56,re:7.05}],['Links soll es 10,56 sein und rechts 7,05',{li:10.56,re:7.05}],
 ['Wand unten 17.90, Wand rechts 7.05, Wand links 10.56, schräge Wand anpassen',{un:17.9,li:10.56,re:7.05}],['die rechte Wand soll 705 cm lang sein',{re:7.05}],['Wand unten 17.57⁵',{un:17.575}],['Wand unten 18.20',{un:18.2}],['Wand rechts 7.05, Rest bleibt gleich',{re:7.05}],['Aussenwand links 11.00 m',{li:11}]];
for(const [q,z] of F){await bau({iw:1,fe:1});const a=await M();await cmd(q);const g=await da('#kiGo');if(g){await p.click('#kiGo');await W(300)}const b=await M();
 let gut=g&&b.win&&b.n===a.n&&b.op===a.op&&b.r.join()===a.r.join();for(const k of ['un','re','li'])gut=gut&&nah(b[k],z[k]!=null?z[k]:a[k]);ok(gut,q+' '+JSON.stringify([b,a.r,a.op])+(gut?'':' '+await say()))}
await p.screenshot({path:'/tmp/t373-3.png'});
{await bau();await cmd('Wand rechts innen 6.50');await p.click('#kiGo');await W(300);ok(nah(await ev(()=>CAD.aussenmass.wlVal(CAD.M.walls.find(w=>w.id==='W2'),'innen')),6.5),'innen heisst innen')}
{await bau({iw:1});await cmd('schräge Wand 18.00');const g=await da('#kiGo');console.log('schräg',g,await say());if(g){await p.click('#kiGo');await W(300);ok(nah((await M()).sr,18),'schräge Wand 18.00')}else ok(/Nichts geändert/.test(await say()),'schräge Wand: ehrlich abgelehnt')}
// Rechteck: gleiche Seiten laufen parallel mit, zwei verschiedene nur mit Ansage schräg
const eck=()=>ev(()=>{const C=CAD;C.setModel(C.blank());C.addRoom(C.M.cur,[[0,0],[10,0],[10,8],[0,8]],'Halle','Wohnen','AW38');C.commit();C.sel=null;C.fitPlan();C.renderPlan()});
const E=()=>ev(()=>{const C=CAD;C.joints();const g=s=>+C.aussenmass.wlVal(C.kimass.finde(s).w,'aussen').toFixed(3);return{r:g('rechts'),l:g('links'),n:C.M.walls.length,s:C.M.walls.filter(w=>Math.min(Math.abs(w.a[0]-w.b[0]),Math.abs(w.a[1]-w.b[1]))>1e-4).length}});
await eck();await cmd('Wand rechts 9.00');await p.click('#kiGo');await W(300);{const e=await E();ok(e.r===9&&e.l===9&&e.s===0&&e.n===4,'Rechteck: bleibt rechtwinklig '+JSON.stringify(e))}
await eck();a0=await cmd('Wand rechts 7.05, Wand links 10.56');ok(/schräg/.test(a0)&&!(await da('#kiGo')),'Rechteck, zwei Masse ohne Ansage: fragt nach. '+a0);
await cmd('Wand rechts 7.05, Wand links 10.56, schräge Wand angepasst');await p.click('#kiGo');await W(300);{const e=await E();ok(e.r===7.05&&e.l===10.56&&e.s===1&&e.n===4,'Rechteck mit Ansage: eine Wand wird schräg '+JSON.stringify(e))}
// 3) mehrdeutig oder unmöglich → fragen, nichts ändern
for(const [q,re,o] of [['Wand 7.05',/Welche Wand/],['Wand rechts 7.05, Wand rechts 7.20',/zwei verschiedene/],['Wand rechts 2.00',/keinen Platz/,{fe:1}]]){await bau(o);const s=await snap(),a=await cmd(q);ok(re.test(a)&&/Nichts geändert/.test(a)&&await snap()===s&&!(await da('#kiGo')),q+' → '+a)}
// kein Masswunsch: fremde Sätze bleiben, wie sie waren
ok(await ev(()=>['Wand von 0/0 bis 6/0','Raum 4 x 3.5 Büro','Fenster 120/140 in die Südwand von Zimmer 1','neue Wand rechts 3.00','Wand rechts 20 cm dick','verschieb um 1.20 nach rechts','OG','1:100','Wand rechts löschen'].every(q=>!CAD.kimass.satz(q))),'andere Befehle unberührt');
// 4) Claude: böse Attrappe löscht und zeichnet neu (so ging es am 26.12.)
await ev(()=>{window.claude={use:async k=>k!=='sample'?null:(q,o)=>window.KI(q,o)}});
const ki=async(f,q)=>{await ev(f=>{window.LOG=[];window.KI=async(q,o)=>{const T=async(n,a)=>{const t=o.tools.find(t=>t.name===n);if(!t){LOG.push(n+': fehlt');return}try{LOG.push(n+': '+JSON.stringify(await t.execute(a)))}catch(e){LOG.push(n+': FEHLER '+e.message)}};window.PROMPT=q;return{text:await eval('('+f+')')(T,o)||'Erledigt.'}}},f);
 await p.fill('#cmd',q);await p.press('#cmd','Enter');await W(900);console.log(await ev(()=>LOG.join('\n')));return say()};
const BOES=`async T=>{await T('loeschen',{ids:CAD.M.walls.map(w=>w.id).concat('R1')});window.MITTE=[CAD.M.walls.length,localStorage.getItem('bzcad-proto-v4').includes('"W3"'),document.querySelector('#ans').textContent];await new Promise(r=>setTimeout(r,300));await T('raum_vieleck',{ecken:[[0,0],[7,0],[17,10],[0,10]],name:'Keller'});return 'Ich habe den Keller neu angelegt.'}`;
await bau();let s=await snap();
let a=await ki(BOES,'Die Wand rechts hätte ich gerne auf 7.05 und die andere gegenüber auf 10.56');ok(await snap()===s&&!(await da('#kiGo')),'Masswunsch: Neuzeichnen gibt es nicht');ok(await ev(()=>LOG.every(l=>/fehlt/.test(l))),'Werkzeuge zum Löschen/Neuzeichnen nicht angeboten');
a=await ki(BOES,'Mach den Keller etwas kleiner');ok(await snap()===s&&!(await da('#kiGo')),'nichts Ungenanntes gelöscht: '+a);ok(/Nichts geändert/.test(a)&&!/neu angelegt/.test(a),'keine falsche Erfolgsmeldung');ok(await ev(()=>MITTE[0]===4&&MITTE[1]&&!/Name gelöscht/.test(MITTE[2])),'während der Arbeit bleibt alles stehen');ok(await ev(()=>LOG[0].includes('nicht verlangt')),'Claude erfährt den Grund');
// quer durch: neuer Raum über dem alten
ok(await ev(()=>/FEHLER/.test(LOG[1])),'Raum quer über den bestehenden abgelehnt');
// ausdrücklich löschen: rot genannt, ausführbar, ein Schritt zurück
await bau({iw:1});s=await snap();a=await ki(`async T=>{await T('loeschen',{ids:['W9']});return 'Die Innenwand ist zum Löschen vorgemerkt.'}`,'Die Trennwand in der Mitte bitte löschen');
ok(await da('#kiPrev .kiweg')&&/Wird gelöscht/.test(await p.textContent('#kiPrev')),'Löschen steht ausdrücklich in der Vorschau');await p.screenshot({path:'/tmp/t373-4.png'});
if(await da('#kiGo')){await p.click('#kiGo');await W(300);ok(await ev(()=>!CAD.M.walls.some(w=>w.id==='W9')),'gelöscht');await p.click('#kiZur');await W(300);ok(await snap()===s,'zurück')}
// Claude mit dem richtigen Werkzeug
await bau();a=await ki(`async T=>{await T('wandmass_setzen',{masse:[{wand_id:'W2',mass_m:7.05},{wand_id:'W4',mass_m:10.56}],schraege_anpassen:true})}`,'Mach die Wand rechts bitte so, dass sie auf 7.05 kommt, die gegenüber auf 10.56');
ok(await da('#kiGo'),'Vorschau über Claude');await p.click('#kiGo');await W(300);m=await M();ok(nah(m.re,7.05)&&nah(m.li,10.56)&&m.win&&m.n===4,'Claude nutzt dieselbe Funktion');
ok(await ev(()=>/"aussen_m":7\.05/.test(CAD.kimass.fuerKI())&&/Aussenmass/.test(PROMPT)),'Claude bekommt Aussenmasse und Regeln');
// während Claude arbeitet weitergezeichnet → Auftrag verfällt, Zeichnung bleibt
await bau();await ev(()=>{window.KI=async(q,o)=>{await o.tools.find(t=>t.name==='wandmass_setzen').execute({masse:[{wand_id:'W2',mass_m:7.05}]});await new Promise(r=>setTimeout(r,900));return{text:'ok'}}});
await p.fill('#cmd','Wand rechts bitte irgendwie auf 7.05 bringen');await p.press('#cmd','Enter');await W(200);await ev(()=>{CAD.addWall(CAD.M.cur,[20,0],[24,0],'IW15');CAD.commit()});await W(1200);ok(/weitergezeichnet/.test(await say())&&(await M()).n===5&&!(await da('#kiGo')),'eigene Arbeit geht vor');
// Raum anlegen über Claude geht weiterhin
await bau();a=await ki(`async T=>{await T('raum_anlegen',{x0:25,y0:0,breite:4,tiefe:3,name:'Velo'})}`,'Leg rechts daneben einen Veloraum an, 4 auf 3 Meter');ok(await da('#kiGo'),'neuer Raum: Vorschau');await p.click('#kiGo');await W(300);ok(await ev(()=>CAD.M.rooms.some(r=>r.name==='Velo')&&CAD.M.rooms.some(r=>r.name==='Keller')),'neuer Raum angelegt, Keller bleibt');
// im 3D sind Vorschau und «Rückgängig» auch da (vorher lag die Karte im ausgeblendeten Plan, Enter führte trotzdem aus)
await bau();const d0=await M();await p.click('#pbtree >> text=3D-Ansicht');await W(800);await cmd(SATZ);ok(await da('#kiGo'),'3D: Vorschau sichtbar');await p.screenshot({path:'/tmp/t373-5.png'});await p.click('#kiGo');await W(500);const d1=await M();ok(nah(d1.re,7.05)&&nah(d1.li,10.56),'3D: ausgeführt');
await p.click('#kiZur');await W(500);const d2=await M();ok(d2.re===d0.re&&d2.li===d0.li,'3D: Rückgängig');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.error(e);process.exit(1)});
