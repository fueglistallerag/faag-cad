// Tempo messen (kein Test, wird von alle.sh nicht gestartet): node tests/tempo-messen.cjs [Drosselung=4] [profil]
// Zeit je Handgriff vom Klick, bis das Bild steht und der nächste Klick angenommen wird, am grossen Testprojekt (tests/tempo-modell.cjs).
const fs=require('fs');const {oeffnen}=require('./hilfe.cjs');const T=require('./tempo-modell.cjs');
const DR=+(process.argv[2]||4),PROF=process.argv.includes('profil'),NUR=(process.argv.find(x=>x.startsWith('nur='))||'').slice(4);// nur=Wand|Tür: nur diese Handgriffe
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);
console.log('Modell',JSON.stringify(await ev(T.bauen)));await p.waitForTimeout(3000);
await ev(()=>{const C=CAD;C.setLevel('AT');window.__cad.fitPlan();C.renderPlan();
 // Rückmeldung = ab Ereignis bis zum ersten Bild danach; Blockiert = längste Pause bis der Browser wieder Eingaben annimmt
 window.TM={};window.TM.start=()=>{TM.t0=0;TM.on=true;TM.lt=[]};
 for(const t of ['pointerdown','keydown'])addEventListener(t,e=>{if(TM.on&&!TM.t0){TM.t0=e.timeStamp;TM.p=new Promise(r=>requestAnimationFrame(()=>{const c=new MessageChannel();c.port1.onmessage=()=>r(performance.now()-TM.t0);c.port2.postMessage(0)}))}},true);
 new PerformanceObserver(l=>{for(const e of l.getEntries())(TM.lt=TM.lt||[]).push([e.startTime,e.duration])}).observe({entryTypes:['longtask']})});
await p.waitForTimeout(2500);
const cdp=await p.context().newCDPSession(p);if(DR>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:DR});
if(PROF){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500})}
const R=[];const mess=async(name,f,n=1)=>{const a=[];if(NUR&&!new RegExp(NUR).test(name)){for(let i=0;i<n;i++){await f(i);await p.waitForTimeout(60)}return}for(let i=0;i<n;i++){await ev(()=>TM.start());if(PROF)await cdp.send('Profiler.start');await f(i);const bild=await ev(()=>TM.p);await p.waitForTimeout(DR>1?3000:1500);
  const lt=await ev(()=>{TM.on=false;return TM.lt.filter(x=>x[0]+x[1]>TM.t0).map(x=>[Math.round(x[0]-TM.t0),Math.round(x[1])])});
  if(PROF){const {profile}=await cdp.send('Profiler.stop');fs.writeFileSync('/tmp/prof-'+name.replace(/\W+/g,'_')+'-'+i+'.json',JSON.stringify(profile))}
  a.push({bild:Math.round(bild),frei:Math.max(0,...lt.map(x=>x[0]+x[1])),max:Math.max(0,...lt.map(x=>x[1])),sum:lt.reduce((s,x)=>s+x[1],0)})}
 const m=k=>a.map(x=>x[k]).sort((x,y)=>x-y)[a.length>>1];R.push([name,m('bild'),m('max'),m('sum'),m('frei')]);console.log(name.padEnd(22),'Bild',m('bild'),'ms  längste Sperre',m('max'),'ms  Rechenzeit total',m('sum'),'ms  fertig nach',m('frei'),'ms')};
const klick=async([x,y])=>{await p.mouse.move(x-4,y-3);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.up()};
const wand=(k,f)=>ev(([k,f])=>{const C=CAD,L=C.M.walls.filter(w=>w.lv===C.M.cur&&w.type==='IW15'),w=L[k%L.length],s=C.W2S([w.a[0]+(w.b[0]-w.a[0])*f,w.a[1]+(w.b[1]-w.a[1])*f]),r=C.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},[k,f]);
const setz=async t=>{await ev(t=>{CAD.sel=null;CAD.setTool(t)},t);await p.waitForTimeout(300)};
const n0=await ev(()=>CAD.M.open.length);
await setz('tuer');const TP=[];for(const [k,f] of [[1,.2],[1,.8],[2,.5],[3,.5],[4,.4]])TP.push([k,f]);
await mess('Tür',async i=>klick(await wand(...TP[i])),5);
await setz('fenster');await mess('Fenster',async i=>klick(await wand([5,5,8][i],[.2,.8,.5][i])),3);
console.log('Öffnungen gesetzt',await ev(()=>CAD.M.open.length)-n0,'von 8');
const nw=await ev(()=>CAD.M.walls.length);await setz('wall');
{const q=await ev(()=>{const C=CAD,r=C.svg.getBoundingClientRect(),A=17*Math.PI/180,R=([x,y])=>{const s=C.W2S([x*Math.cos(A)-y*Math.sin(A),x*Math.sin(A)+y*Math.cos(A)]);return[r.left+s[0],r.top+s[1]]};return[[4.2,3.5],[5.6,3.5],[5.6,5]].map(R)});await klick(q[0]);await p.waitForTimeout(500);await mess('Wand',async i=>klick(q[i+1]),2);await p.keyboard.press('Escape');await p.keyboard.press('Escape')}
console.log('Wände gesetzt',await ev(()=>CAD.M.walls.length)-nw,'von 2');
await p.waitForTimeout(1500);
const wc=await ev(()=>{const C=CAD;C.setTool('sel');const s=C.M.symb.filter(x=>x.lv==='AT'&&x.s==='lavabo')[0];C.select(s.id);return s.id});await p.mouse.move(700,300);await p.waitForTimeout(800);
await mess('Pfeiltaste',async()=>p.keyboard.press('ArrowRight'),3);
await ev(()=>{CAD.sel=null;CAD.setTool('sel')});
for(const l of ['EG','OG','AT'])await mess('Geschoss '+l,async()=>p.click(`#pbtree [data-pb="l:${l}"]`));
await mess('Anwählen',async()=>{const q=await wand(1,.5);await p.mouse.move(...q);await p.mouse.down();await p.mouse.up()});
await mess('Rückgängig',async()=>p.keyboard.press('Control+z'));
await mess('Situation öffnen',async()=>p.click('#pbtree [data-pb="sit:A"]'));
await mess('Situation Pfeil',async()=>{await ev(()=>{CAD.sel=null});await p.keyboard.press('ArrowRight')},2);
if(errs.length)console.log('errs',errs);fs.writeFileSync('/tmp/tempo.json',JSON.stringify(R));await zu()})();
