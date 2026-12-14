// Nordpfeil folgt der Drehung der Lage richtig herum; Entf löscht Symbole; Rechtsklick ohne doppeltes «Drehen 90°»
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,m)=>{if(!c){console.log('FEHLER',m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=f=>p.evaluate(f);await p.waitForFunction(()=>window.CAD&&CAD.SYMB&&CAD.M&&CAD.M.symb,null,{timeout:20000});await p.waitForTimeout(300);
// Symbol setzen, wählen, Entf (echte Taste)
const id=await ev(()=>{const e={id:CAD.nid('ZS'),lv:CAD.M.cur,s:Object.keys(CAD.SYMB.SYM)[0],p:[3,3],rot:0,mir:false};CAD.M.symb.push(e);CAD.commit();return e.id});
await ev(id=>{CAD.sel=id;CAD.renderPlan()},id);await p.locator('#svg').hover();await p.keyboard.press('Delete');await p.waitForTimeout(200);
ok(await ev(id=>!CAD.M.symb.some(s=>s.id===id),id),'Entf löscht das gewählte Symbol');
// Rechtsklick auf ein Symbol: «Drehen 90°» nur einmal
const id2=await ev(()=>{const e={id:CAD.nid('ZS'),lv:CAD.M.cur,s:Object.keys(CAD.SYMB.SYM)[0],p:[3,3],rot:0,mir:false};CAD.M.symb.push(e);CAD.commit();return e.id});
const b=await p.evaluate(id=>{const e=document.querySelector(`#svg [data-id="${id}"]`);const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},id2);
await p.mouse.click(b[0],b[1],{button:'right'});await p.waitForTimeout(250);
const n=await ev(()=>((document.querySelector('#kxMenu')||{}).innerText||'').split('Drehen 90°').length-1);
ok(n===1,'Rechtsklick: «Drehen 90°» genau einmal ('+n+')');await p.keyboard.press('Escape');
// Nordpfeil: Lage um 30° im Gegenuhrzeigersinn → Pfeil rotate(30)
await ev(()=>{CAD.M.gel=CAD.M.gel||{};CAD.M.gel.rot=30;CAD.commit()});
const t=await ev(()=>CAD.projektDaten().nord_grad);
ok(t===30,'Nordpfeil im Plankopf: Lage +30° → Pfeil +30° '+t);
console.log('errs',errs);await zu()})();
