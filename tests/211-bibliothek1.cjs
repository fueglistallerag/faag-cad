// mod:bibliothek1 – ein Knopf «Bibliothek» (Christian 23.12.2026): Symbole und Herstellerobjekte in einer Liste, ein Suchfeld
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c){console.log('FEHLER: '+t);process.exitCode=1}else console.log('ok: '+t)};
(async()=>{const {p,errs,zu}=await oeffnen();
try{
const zahl=()=>p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.textContent.replace(/\u00ad/g,'').trim()==='Bibliothek').length);
ok(await zahl()===1,'genau ein Knopf «Bibliothek» in der Leiste');
ok(await p.evaluate(()=>![...document.querySelectorAll('#rb button')].some(b=>b.offsetParent&&/Büro-?\u00ad?Biblio/.test(b.textContent.replace(/\u00ad/g,'')))),'kein eigener Knopf «Büro-Bibliothek» mehr');
await p.evaluate(()=>CAD.biblio.READY.then(()=>{CAD.biblio.LIB.push({id:'XT1',kat:'Sanitär',hs:'Musterhersteller',prod:'Muster-Waschtisch 60',w:.6,d:.45,h:.85})}));
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.replace(/\u00ad/g,'').trim()==='Bibliothek');b.click()});
await p.waitForSelector('#topt .s3box');
ok(await p.evaluate(()=>CAD.tool==='symbol'),'ein Klick öffnet die Liste');
ok(await p.evaluate(()=>!!document.querySelector('#topt [data-bibo="XT1"]')),'Herstellerobjekt steht in derselben Liste');
await p.fill('#topt [data-s3q]','Muster-Wasch');await p.waitForTimeout(300);
const v=await p.evaluate(()=>({bib:document.querySelector('#topt [data-bibo="XT1"]').offsetParent!==null,sym:[...document.querySelectorAll('#topt .s3i:not(.s3bib)')].filter(b=>b.offsetParent).length}));
ok(v.bib&&v.sym===0,'Suchfeld findet das Herstellerobjekt '+JSON.stringify(v));
await p.fill('#topt [data-s3q]','WC');await p.waitForTimeout(300);
const w=await p.evaluate(()=>({bib:document.querySelector('#topt [data-bibo="XT1"]').offsetParent!==null,sym:[...document.querySelectorAll('#topt .s3i:not(.s3bib)')].filter(b=>b.offsetParent).length}));
ok(!w.bib&&w.sym>0,'Suchfeld findet Symbole wie bisher '+JSON.stringify(w));
await p.screenshot({path:'/tmp/cadtest-211.png'});
await p.fill('#topt [data-s3q]','');await p.waitForTimeout(200);
await p.click('#topt [data-bibmgr]');await p.waitForSelector('#bibp.on',{timeout:5000});
ok(true,'«Herstellerobjekt laden …» öffnet die Büro-Bibliothek');
}catch(e){console.log('FEHLER Ausnahme '+e.message);process.exitCode=1}
console.log('errs',JSON.stringify(errs));await zu()})();
