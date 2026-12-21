// Geschossdecken wie Ingenieurplan (mod:decken): Statusleiste «Decken», automatisches Feld, Stärke im Plan eintippen,
// Ecke ziehen = eigenes Feld, Feld teilen mit eigener Stärke, Schnitt je Feld, zurück auf automatisch.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
const S=async q=>ev(q=>{const s=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},q);
await p.click('#stbar [data-stdk]');await W(600);
ok(await ev(()=>CAD.decken.on&&!!document.querySelector('#svg [data-dk] polygon[data-id="DFA_EG"]')),'Statusleiste «Decken»: Decke über EG als Feld');
const F=await ev(()=>CAD.decken.felder('EG')[0].poly);
ok(F.length===4&&Math.abs(F[0][0])<.05&&Math.abs(F[1][0]-10)<.05,'Automatisches Feld = Umriss Räume und Mauerwerk ohne Dämmung '+JSON.stringify(F));
ok(await ev(()=>/h=28cm/.test(document.querySelector('#svg [data-dk]').textContent)),'Kästchen «Decke ü. EG h=28cm»');
// Stärke im Plan eintippen
let b=await p.locator('#svg [data-tx="dk:DFA_EG:h"]').boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);await W(150);
await p.keyboard.press('Control+a');await p.keyboard.type('32');await p.keyboard.press('Enter');await W(200);
ok(await ev(()=>Math.abs(CAD.lvOf('EG').db-.32)<1e-9),'Stärke im Plan eingetippt: Decke über EG 32 cm');
// Feld anklicken, Ecke ziehen → eigenes Feld
await p.mouse.click(...await S([F[0][0]+.03,4]));await W(150);
ok(await ev(()=>CAD.sel==='DFA_EG'&&!!document.querySelector('#svg [data-dfg]')),'Feld gewählt, Ecken als Griffe');
b=await p.locator('#svg [data-dfg="DFA_EG:2"]').boundingBox();const a0=[b.x+b.width/2,b.y+b.height/2];
await p.mouse.move(...a0);await p.mouse.down();await p.mouse.move(a0[0]-20,a0[1]+20,{steps:5});await p.mouse.up();await W(200);
let D=await ev(()=>CAD.M.dfeld.map(f=>({id:f.id,n:f.poly.length,db:f.db})));
ok(D.length===1&&Math.abs(D[0].db-.32)<1e-9,'Ecke gezogen: eigenes Feld (Handänderung) '+JSON.stringify(D));
// Feld teilen bei x=5
await ev(()=>{const id=CAD.M.dfeld[0].id;CAD.select(id)});await W(100);await p.click('#props [data-dfa="teilen"]');
await p.mouse.click(...await S([5,1]));await p.mouse.click(...await S([5.02,7]));await W(200);
D=await ev(()=>CAD.M.dfeld.map(f=>({id:f.id,x:Math.min(...f.poly.map(q=>q[0]))})));
ok(D.length===2,'Feld geteilt: zwei Felder '+JSON.stringify(D));
const rechts=D.sort((a,b)=>b.x-a.x)[0].id;
await ev(id=>CAD.select(id),rechts);await W(100);await p.fill('#props [data-dfk="db"]','25');await p.locator('#props [data-dfk="db"]').dispatchEvent('change');await W(200);
ok(await ev(id=>Math.abs(CAD.M.dfeld.find(f=>f.id===id).db-.25)<1e-9,rechts),'rechtes Feld 25 cm');
// Schnitt A (Ost-West): Decke links 32, rechts 25
await p.click('[data-pb="s:A"]');await W(400);
const sc=await ev(()=>{const lv=CAD.lvOf('EG'),zO=lv.z+lv.h-CAD.FA;return CAD.elevData().cuts.filter(c=>c.mat==='beton'&&!c.poly&&Math.abs(c.z1-zO)<1e-3).map(c=>Math.round((c.z1-c.z0)*100))});
ok(sc.includes(25)&&sc.includes(32),'Schnitt: Decke je Feld 32 und 25 cm '+JSON.stringify([...new Set(sc)]));
ok(await ev(()=>{const lv=CAD.lvOf('EG'),zO=lv.z+lv.h-CAD.FA;const w=CAD.elevData().cuts.filter(c=>c.mat!=='beton'||c.z1-c.z0>.5).filter(c=>c.z1-c.z0>.5&&c.z0<lv.z+.5&&c.z1>lv.z+2);return w.some(c=>Math.abs(c.z1-(zO-.25))<1e-3)&&w.some(c=>Math.abs(c.z1-(zO-.32))<1e-3)}),'Schnitt: Wände enden unter der Rohdecke ihres Feldes');
await p.click('[data-pb="g:EG"]').catch(()=>ev(()=>window.__cad.setView('plan')));await W(300);
// zurück auf automatisch
await ev(id=>CAD.select(id),rechts);await W(100);await p.click('#props [data-dfa="auto"]');await W(200);
ok(await ev(()=>CAD.M.dfeld.length===0&&CAD.decken.felder('EG')[0].auto),'Zurück auf automatisch');
await p.screenshot({path:'/tmp/cadtest-decken.png'});
console.log('errs',JSON.stringify(errs.concat(fehler)));await zu()})();
