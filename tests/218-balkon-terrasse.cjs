// Klick auf den Balkon wählt die Terrasse: Ziehen darf dort keine Terrassenfläche anhängen (Christian 24.12.2026, 911: graue Flächen ohne
// Plattenraster in Loggia und Wohnraum, Löcher in der Balkonbrüstung, Platte unter dem Balkon). Die Kanten zieht mod/balkon.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 const Wd=(lv,p,q,t)=>M.walls.push({id:C.nid('W'),lv,a:p,b:q,type:t||'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[(i+1)%P.length],P[i])};
 ring('EG',[[0,0],[10,0],[10,12],[0,12]]);
 Wd('OG',[6,0],[0,0]);Wd('OG',[0,0],[0,12]);Wd('OG',[0,12],[10,12]);Wd('OG',[10,12],[10,5]);Wd('OG',[10,5],[6,5]);Wd('OG',[6,5],[6,0]);
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RZ',lv:'OG',name:'Zimmer',poly:[[.2,.2],[5.8,.2],[5.8,5.2],[9.8,5.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RLOG',lv:'OG',name:'Loggia',poly:[[6.2,-.18],[11.5,-.18],[11.5,4.8],[6.2,4.8]],ausk:1.32});
 M.cur='OG';C.tool='sel';C.commit();for(const e of M.terrasse||[])e.rand='bruestung';C.commit();C.fitPlan&&C.fitPlan()});await W(800);
await p.click('#pbtree >> text=Obergeschoss');await W(600);
// alte, beim Ziehen angehängte Terrassenfläche über dem Balkon
const r=await ev(()=>{const C=CAD,el=(C.M.terrasse||[]).find(e=>e.lv==='OG');if(!el)return null;el.ext=[[10.2,-.18,11,4.8]];C.commit();
 const t=C.huelle.ana().terr.find(t=>t.hi.id==='OG'),g=t&&C.gelP(t);return{id:el.id,ext:C.zkExt('EG').length,par:g?g.par.length:-1}});
ok(r&&r.ext===0,'angehängte Fläche über dem Balkon gilt nicht '+JSON.stringify(r));
ok(r&&r.par===1,'Brüstung ohne Loch: ein Stück rundum '+JSON.stringify(r));
await ev(id=>{CAD.sel=id;CAD.renderProps&&CAD.renderProps();CAD.renderPlan()},r.id);await W(400);
const h=await ev(()=>({zkk:document.querySelectorAll('#svg [data-zkk]').length,balk:document.querySelectorAll('#svg g[data-balk]').length}));
ok(h.zkk===0&&h.balk>=1,'Terrasse angewählt: Balkongriffe statt Terrassengriffe '+JSON.stringify(h));
// Auskragung eintippen: Zahl am Griff anklicken
const tx=await ev(()=>{const e=[...document.querySelectorAll('#svg text[data-tx^="balk:"]')].find(e=>/kragt 1/.test(e.textContent));if(!e)return null;const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2,t:e.textContent}});
ok(!!tx,'Zahl der Auskragung am Griff '+JSON.stringify(tx));
if(tx){await p.mouse.dblclick(tx.x,tx.y);await W(400);
 const inp=await ev(()=>{const i=document.activeElement;return i&&(i.tagName==='INPUT'||i.isContentEditable)});
 if(inp){await p.keyboard.press('Control+A');await p.keyboard.type('2.00');await p.keyboard.press('Enter');await W(600)}
 const a=await ev(()=>CAD.M.rooms.find(r=>r.id==='RLOG').ausk);ok(inp&&Math.abs(a-2)<.01,'Auskragung 2.00 eingetippt: '+a)}
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
