// Test 278 (mod:oberflaeche, grundlagen, raumname, phasen2, dachaufsicht; Christian 26.12.2026): «ich habe statt Untergeschoss Erdgeschoss
// geschrieben, es schreibt aber immer noch Keller im Plan. wenn ich Geschoss darunter wähle, kommt 2. UG. Wo kann ich denn einstellen, auf
// welcher Höhe das Erdgeschoss ist oder wo ich jetzt meine Wände einzeichne?»
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m)}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});p.setDefaultTimeout(60000);const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);
try{
await W(800);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;(M.stairs||[]).length=0;M.levels.splice(0,M.levels.length,{id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});M.cur='UG';
 const P=[[0,0],[10,0],[10,8],[0,8]];for(let i=0;i<4;i++)M.walls.push({id:C.nid('W'),lv:'UG',a:P[i],b:P[(i+1)%4],type:'AW36'});C.commit();C.renderPlan()});await W(500);await ev(()=>{CAD.commit();CAD.renderPlan()});await W(800);
const rn=()=>ev(()=>CAD.M.rooms.filter(r=>r.lv==='UG').map(r=>r.name));
ok((await rn()).includes('Keller'),'Ausgang: Untergeschoss, Raum «Keller» ('+(await rn())+')');
// Rechtsklick › Umbenennen wie ein Mensch
const umb=async(id,n)=>{await p.click(`#pbtree li[data-pb="l:${id}"]`,{button:'right'});await W(300);await p.locator('text=Umbenennen …').last().click();await W(200);await p.keyboard.press('Control+A');await p.keyboard.type(n);await p.keyboard.press('Enter');await W(800)};
await umb('UG','Erdgeschoss');
let L=await ev(()=>CAD.lvOf('UG'));ok(L.name==='Erdgeschoss'&&Math.abs(L.z)<.005,'umbenannt in «Erdgeschoss»: liegt auf ±0.00 ('+L.z+')');
ok(await ev(()=>{const w=CAD.M.walls.filter(w=>w.lv==='UG');return w.length===4}),'Wände bleiben im Geschoss');
ok(!(await rn()).includes('Keller'),'Raum heisst nicht mehr «Keller» ('+(await rn())+')');
// Kote links in der Liste
let k=await p.locator('#pbtree li[data-pb="l:UG"] .lvk').getAttribute('data-k');ok(k==='±0.00','Kote links neben dem Geschoss: '+k);
// Geschoss darunter: heisst Untergeschoss
await p.click('#pbtree li[data-pb="l+:u"]');await W(800);
const lv=await ev(()=>CAD.M.levels.map(l=>[l.id,l.name,l.z]));ok(lv.length===2&&lv[0][1]==='Untergeschoss'&&Math.abs(lv[0][2]+2.8)<.01,'«+ Geschoss darunter» = «Untergeschoss» auf −2.80 '+JSON.stringify(lv));
const uid=lv[0][0];
// Kote links anklicken und eintippen
await p.click(`#pbtree li[data-pb="l:${uid}"] .lvk`);await W(200);await p.keyboard.press('Control+A');await p.keyboard.type('-3.00');await p.keyboard.press('Enter');await W(600);
L=await ev(id=>CAD.lvOf(id),uid);ok(Math.abs(L.z+3)<.005&&Math.abs(L.h-3)<.005,'Kote −3.00 eingetippt: UG 3.00 m hoch, EG bleibt ('+L.z+', '+L.h+')');
ok(await ev(()=>Math.abs(CAD.lvOf('UG').z)<.005),'EG bleibt auf ±0.00');
// zweites Erdgeschoss geht nicht
await umb(uid,'Erdgeschoss');L=await ev(id=>CAD.lvOf(id),uid);ok(L.name==='Untergeschoss','zweites «Erdgeschoss» abgelehnt');
// Reihenfolge links: «+ Geschoss darüber» zuoberst, dann Dachaufsicht
const ord=await ev(()=>[...document.querySelectorAll('#pbtree [data-g="gr"] ul>li')].map(li=>li.classList.contains('p2add')?'+oben':li.dataset.pb));
ok(ord[0]==='+oben'&&(ord[1]==='da:dach'||ord[1]==='l:UG'),'Reihenfolge: + Geschoss darüber, Dachaufsicht, Geschosse '+JSON.stringify(ord));
}catch(e){fehler.push(String(e));console.log('FEHLER',e.message)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
