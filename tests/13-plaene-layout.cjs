const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
await p.click('[data-pb="p+:"]');await p.waitForTimeout(500);console.log(await p.evaluate(()=>[!!document.querySelector('#lvadd'),document.querySelector('#props').innerHTML.length,document.querySelector('#view').className,(__cad.M.sheets||[]).length,document.querySelector('#props').innerHTML.slice(0,200)]));console.log(errs);console.log('mut',await p.evaluate(()=>new Promise(r=>{let n=0;const o=new MutationObserver(()=>n++);o.observe(document.querySelector('#props'),{childList:true});setTimeout(()=>r(n),1000)})),await p.evaluate(()=>{const e=document.querySelector('#lvadd').getBoundingClientRect();return [e.x,e.y,e.width,e.height]}));
for(const v of ['l:EG','l:OG']){console.log('opts',await p.evaluate(()=>[...document.querySelectorAll('#lvadd option')].map(o=>o.value).join()));await p.selectOption('#lvadd',v,{timeout:5000});await p.click('[data-la="vadd"]');await p.waitForTimeout(400);{const r=await p.locator('#svg').boundingBox();await p.mouse.click(r.x+60,r.y+25)};await p.waitForTimeout(200);}
await p.click('[data-pb^="p:"]');await p.waitForTimeout(300);
await p.selectOption('#lvadd','a:sued');await p.click('[data-la="vadd"]');await p.waitForTimeout(400);
// Drag & Drop aus Liste
await p.dragAndDrop('[data-pb="s:A"]','#plan svg',{targetPosition:{x:500,y:480}}).catch(e=>console.log('dnd',e.message.slice(0,80)));await p.waitForTimeout(400);
console.log(await p.evaluate(()=>JSON.stringify(__cad.M.sheets.map(s=>({fmt:s.fmt,vps:s.vps.map(v=>[v.v,v.sc,v.x,v.y])})))));
await p.screenshot({path:'/tmp/cadtest-l1.png'});
// Ansicht anklicken und verschieben
const g=p.locator('[data-vp="0"] rect[fill="transparent"]');const bb=await g.boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+60,bb.y+bb.height/2+20,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
await p.selectOption('[data-lk="sc"]','100');await p.waitForTimeout(400);
await p.screenshot({path:'/tmp/cadtest-l2.png'});
await p.mouse.click(300,700);await p.waitForTimeout(200);
await p.selectOption('[data-lk="fmt"]','A0');await p.uncheck('[data-pkk="legende"]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/cadtest-l3.png'});
// Doppelklick auf eine Ansicht öffnet sie (echte Mausklicks; Hinweis Fensterplan-Thread 21.12.2026)
{const g2=p.locator('[data-vp="0"] rect[fill="transparent"]');const b2=await g2.boundingBox();await p.mouse.dblclick(b2.x+b2.width/2,b2.y+b2.height/2);await p.waitForTimeout(500);
 const vm=await p.evaluate(()=>window.CAD.viewMode);if(vm==='layout'){errs.push('FEHLER: Doppelklick auf die Ansicht öffnet sie nicht');console.log('FEHLER Doppelklick')}else console.log('Doppelklick öffnet',vm);
 await p.click('[data-pb^="p:"]');await p.waitForTimeout(300)}
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#rb [data-rbk="ex:svg"]')/* mod:aufr */]);const fs=require('fs');const pth=await d.path();const s=fs.readFileSync(pth,'utf8');fs.writeFileSync('/tmp/cadtest-l.svg',s);console.log('svg',s.length,s.slice(0,160));
console.log('errs',errs);await zu()})();
