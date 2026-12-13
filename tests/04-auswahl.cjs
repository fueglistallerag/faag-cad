const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {b,p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
await p.screenshot({path:'/tmp/cadtest-h1.png'});
await p.click('[data-pb="a:ost"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-h2.png'});
await p.click('[data-pb="l:OG"]');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/cadtest-h3.png'});
console.log('errs',errs);await zu()})();
