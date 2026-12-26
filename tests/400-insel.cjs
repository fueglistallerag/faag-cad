// Test 400 (mod:insel, Christian 26.12.2026): Kücheninsel an gedrehtem, erfundenem Grundriss. Abstand 1.20 m beim Setzen, Masslinie eintippen,
// Kochfeld 5 cm vom Rand an der Seite der Küchenzeile, Tausch mit dem Kochfeld der Zeile und zurück, Module, Überstand, Seite wechseln, 3D, Küchenplan
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)process.exitCode=1};const ev=(f,a)=>p.evaluate(f,a);
const nahe=(a,b,t=.0006)=>Math.abs(a-b)<t;
await ev(()=>{const C=CAD,a=-.21;C.setModel(C.blank());C.commit();const lv=C.M.levels[0].id,R=window.R=([x,y])=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 const P=[[0,0],[7,0],[7,5.5],[0,5.5]].map(R);for(let i=0;i<4;i++)C.addWall(lv,P[i],P[(i+1)%4],'AW36');C.commit();
 const c=R([3.5,2.4]);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=130;C.renderPlan()});
const S=async q=>{const box=await p.locator('#svg').boundingBox(),s=await ev(q=>CAD.W2S(R(q)),q);return[box.x+s[0],box.y+s[1]]};
const ruhe=()=>ev(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const setz=async(k,q)=>{await ev(k=>CAD.SYMB.pick(k),k);const s=await S(q);await p.mouse.move(s[0]+3,s[1]+3);await p.mouse.move(...s);await p.mouse.click(...s);await ruhe();await ev(()=>CAD.setTool('sel'));return ev(()=>CAD.M.symb[CAD.M.symb.length-1].id)};
const mods=id=>ev(id=>CAD.moebel.modsOf(CAD.findAny(id)).join(),id),ab=id=>ev(id=>{const q=CAD.insel.davor(CAD.findAny(id));return q&&q.ab},id);
const wahl=id=>ev(id=>{CAD.select(id);CAD.renderPlan()},id);
const undo=async()=>{await ev(()=>document.activeElement&&document.activeElement.blur());await p.keyboard.press('Control+z');await ruhe()};

const z=await setz('kueche',[3.5,.5]);await ev(id=>CAD.say(CAD.reihe.tippen(CAD.findAny(id),3.6).t),z);const m0=await mods(z);chk(m0.split(',').includes('k'),'Zeile mit Kochfeld: '+m0);
const n0=await ev(()=>CAD.M.symb.length);
const i=await setz('herdinsel',[3.4,2.6]);
chk(nahe(await ab(i),1.2),'Insel 1.20 m vor der Zeile: '+await ab(i));
chk(!(await mods(z)).includes('k')&&(await mods(i)).split(',').includes('k'),'Kochfeld auf der Insel statt in der Zeile: '+await mods(z)+' | '+await mods(i));
chk(await ev(i=>{const C=CAD,e=C.findAny(i),q=C.insel.davor(e),X=C.SYMB.symXf(e),o=X([0,0]),y=X([0,1]);return (y[0]-o[0])*q.v[0]+(y[1]-o[1])*q.v[1]<-.9999},i),'Front der Insel zeigt zur Zeile');
chk(await ev(i=>{const e=CAD.findAny(i),K=CAD.moebel.k3(e,2.4).find(b=>b[0]==='b'&&b[7]===0x1d1d1f&&b[5]>=.9);return Math.abs(e.d||1-K[4]-.05)>=0&&Math.abs(1-K[4]-.05)<1e-9},i),'Kochfeld 5 cm vom Rand (3D)');
chk(await ev(i=>{const e=CAD.findAny(i);return CAD.SYMB.SYM.herdinsel.draw(2.4,1,e).some(q=>q[0]==='r'&&Math.abs(q[2]+q[4]-.95)<1e-9&&Math.abs(q[4]-.5)<1e-9)},i),'Kochfeld 5 cm vom Rand (Plan)');
await undo();chk(await ev(()=>CAD.M.symb.length)===n0&&await mods(z)===m0,'ein Schritt zurück: Insel weg, Kochfeld wieder in der Zeile');
const j=await setz('herdinsel',[3.4,2.6]);

// Masslinie anklicken und eintippen
await ev(()=>{CAD.select(null);CAD.renderPlan()});await ruhe();
const t=p.locator(`#svg [data-tx="ins:${j}:ab"]`);chk(await t.count()===1,'Masslinie steht im Plan, auch ohne Wahl');
{const b=await t.boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(150);const ip=p.locator('input:focus');chk(await ip.count()===1,'Eingabefeld offen');await p.keyboard.press('Control+a');await p.keyboard.type('110');await p.keyboard.press('Enter');await ruhe()}
chk(nahe(await ab(j),1.1),'Abstand 110 eingetippt: '+await ab(j));
await ev(j=>CAD.say(CAD.insel.abstand(CAD.findAny(j),4.5)),j);chk(nahe(await ab(j),1.1),'4.50 m hat keinen Platz, bleibt bei 1.10');
await ev(j=>CAD.insel.abstand(CAD.findAny(j),1.2),j);

// ziehen verschiebt, rastet bei 1.20 ein
{const a=await ev(j=>{const e=CAD.findAny(j),X=CAD.SYMB.symXf(e),q=CAD.W2S(X([.3,.2])),k=CAD.W2S(X([.3,-.1]));return[q,k]},j),bx=await p.locator('#svg').boundingBox();
 await p.mouse.move(bx.x+a[0][0],bx.y+a[0][1]);await p.mouse.down();await p.mouse.move(bx.x+a[1][0],bx.y+a[1][1],{steps:6});await p.mouse.up();await ruhe();const v=await ab(j);chk(v>1.4&&v<1.6,'Insel ziehen ändert den Abstand: '+v)}
await ev(j=>CAD.insel.abstand(CAD.findAny(j),1.2),j);

chk(!(await ev(j=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(c=>c[2]===j).map(c=>c[1]),j)).length,'keine Meldung zur Insel: '+await ev(j=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(c=>c[2]===j).map(c=>c[1]).join(' | '),j));
// Module: Spüle und Geschirrspüler über die Eigenschaften
await wahl(j);await p.locator('[data-mbmod="3"]:visible').selectOption('s');await ruhe();await p.locator('[data-mbmod="2"]:visible').selectOption('g');await ruhe();
chk(await mods(j)==='u,k,g,s','Spüle und Geschirrspüler auf der Insel: '+await mods(j));
chk(!(await p.locator('[data-mbmod="0"]:visible option').allTextContents()).some(t=>/hoch/i.test(t)),'keine Hochschränke auf der Insel');
chk(await ev(j=>CAD.insel.ablauf(CAD.findAny(j)).length,j)===2,'Ablauf für Spüle und Geschirrspüler gemeldet');
const vor=await ev(j=>{const e=CAD.findAny(j),X=CAD.SYMB.symXf(e);return X([.9,.5])},j);
await ev(j=>{const C=CAD,e=C.findAny(j);C.insel.seite(e);C.commit()},j);
chk(await mods(j)==='s,g,k,u'&&await ev(([j,v])=>{const e=CAD.findAny(j),q=CAD.SYMB.symXf(e)([1.5,.5]);return Math.hypot(q[0]-v[0],q[1]-v[1])<1e-6},[j,vor]),'Seite gewechselt, Kochfeld bleibt an seinem Ort entlang der Insel');
await ev(j=>{const C=CAD,e=C.findAny(j);C.insel.seite(e);C.commit()},j);
await ev(j=>CAD.insel.ueberstand(CAD.findAny(j),.3),j);chk(await ev(j=>CAD.findAny(j).us,j)===.3&&nahe(await ab(j),1.2),'Überstand 30 cm, Abstand bleibt');
await p.screenshot({path:'/tmp/in1.png'});

// Endgriff: ein Modul dazu
await wahl(j);{const g=await p.locator('#svg [data-rh="b"]').boundingBox(),q=await ev(j=>{const X=CAD.SYMB.symXf(CAD.findAny(j)),a=CAD.W2S(X([0,0])),b=CAD.W2S(X([.62,0]));return[b[0]-a[0],b[1]-a[1]]},j),x=g.x+g.width/2,y=g.y+g.height/2;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+q[0],y+q[1],{steps:6});await p.mouse.up();await ruhe()}
chk(await mods(j)==='u,k,g,s,u','am Ende gezogen: '+await mods(j));await undo();

// Kochfeld von der Insel weg: kommt in der Zeile zurück; Insel gelöscht ebenso
await wahl(j);await p.locator('[data-mbmod="1"]:visible').selectOption('bo');await ruhe();chk(await mods(z)===m0,'Kochfeld weg von der Insel: Zeile wie vorher '+await mods(z));
await undo();chk(!(await mods(z)).split(',').includes('k')&&(await mods(j)).split(',').includes('k'),'zurück: Kochfeld wieder auf der Insel');
await wahl(j);await p.keyboard.press('Delete');await ruhe();chk(await mods(z)===m0,'Insel gelöscht: Kochfeld wieder in der Zeile');await undo();

// alte Insel ohne Module
await ev(()=>{const C=CAD,e=C.M.symb.find(e=>e.s==='herdinsel');delete e.mods;delete e.kl;delete e.us;e.rot=(e.rot+180)%360;C.commit()});
chk(await ev(j=>{const C=CAD,e=C.findAny(j),q=C.insel.davor(e),X=C.SYMB.symXf(e),o=X([0,0]),y=X([0,1]);return e.mods.join()==='u,k,u,u'&&(y[0]-o[0])*q.v[0]+(y[1]-o[1])*q.v[1]<-.99},j),'bestehende Insel übernommen, Kochfeld zur Zeile');
// Küchenplan 1:20 mit eigener Ansicht der Insel
const pl=await ev(j=>{const C=CAD,g=C.detailplan.gruppen('kueche')[0];return g.Z.map(e=>e.s).join()},j);chk(pl==='kueche,herdinsel','Küchenplan enthält Zeile und Insel: '+pl);
console.log('errs',JSON.stringify(errs));if(errs.length)process.exitCode=1;await zu()})().catch(e=>{console.log('FEHLER',e.message);process.exit(1)});
