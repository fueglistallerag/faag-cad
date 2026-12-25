// Christian 25.12.2026 22:23: «Dämmung UG … auch im kalten Keller rundum … Also immer Dämmung im UG, auch unter Bodenplatte.»
// UG mit kaltem Keller: keine Meldung «ausserhalb der Dämmhülle» und keine Dämm-Meldung an Innenwänden im UG.
// Grundlagen › Dämmung UG «nur um beheizte Räume» bringt die alte Prüfung zurück (Auswahl echt geklickt).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;M.levels.length=1;
 const L0=M.levels[0];L0.z=0;L0.h=2.8;M.levels.unshift({id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});
 const Wd=(lv,p,q,t)=>{const w={id:C.nid('W'),lv,a:p,b:q,type:t||'AW36'};M.walls.push(w);return w};
 for(const lv of ['UG',L0.id])for(const [p,q] of [[[0,0],[10,0]],[[10,0],[10,10]],[[10,10],[0,10]],[[0,10],[0,0]]])Wd(lv,p,q);
 const iw=Wd('UG',[5,0],[5,10],'IW15');iw.id='WIU';
 M.rooms.push({id:'R1',lv:'UG',name:'Keller',poly:[[.2,.2],[4.9,.2],[4.9,9.8],[.2,9.8]]},{id:'R2',lv:'UG',name:'Hobby',kalt:false,poly:[[5.1,.2],[9.8,.2],[9.8,9.8],[5.1,9.8]]},
  {id:'R3',lv:L0.id,name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,9.8],[.2,9.8]]});
 M.cur='UG';C.commit()});await W(800);
const chk=()=>ev(()=>{const C=CAD,ug=new Set(C.M.walls.filter(w=>w.lv==='UG').map(w=>w.id));return C.HOOKS.checks.flatMap(f=>{try{return f()||[]}catch(e){return[]}}).filter(c=>ug.has(c[2])&&/Dämmhülle|Dämmung|gedämmt/.test(c[1])).map(c=>c[1].slice(0,90))});
const c1=await chk();
ok(c1.length===0,'UG rundum gedämmt: keine Dämm-Meldung im UG '+JSON.stringify(c1));
// Grundlagen öffnen und umstellen
await ev(()=>{const b=[...document.querySelectorAll('button,[data-rb]')].find(b=>/^Grundlagen$/.test((b.textContent||'').trim()));if(b)b.click()});await W(600);
const sel=await p.$('select[data-gr="ugD"]');
ok(!!sel,'Grundlagen: Auswahl «Dämmung UG» da');
if(sel){ok(/rundum/.test(await ev(()=>{const s=document.querySelector('select[data-gr="ugD"]');return s.options[s.selectedIndex].text})),'Vorgabe: rundum');
 await sel.scrollIntoViewIfNeeded();await sel.click();await W(150);await p.keyboard.press('Escape');await sel.selectOption('beheizt');await W(500)}
ok(await ev(()=>(CAD.M.grund||{}).ugD)==='beheizt','umgestellt auf «nur um beheizte Räume»');
const c2=await chk();
ok(c2.some(t=>/ausserhalb der Dämmhülle/.test(t)),'danach Meldung für die kalten Kellerwände '+JSON.stringify(c2));
await ev(()=>CAD.undo());await W(400);
ok(await ev(()=>(CAD.M.grund||{}).ugD)===undefined,'Ctrl+Z: wieder Bürostandard');
const c3=await chk();ok(c3.length===0,'wieder keine Meldung im UG');
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
