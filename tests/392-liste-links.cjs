// Test 392: Liste links: jeder Eintrag öffnet aus jeder Ansicht genau seine Ansicht (Christian 26.12.2026: «auf Kamera klicke … springt der Plan auf die Kanalisation»)
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ok=(b,t)=>{console.log(b?'ok ':'FEHLER ',t);if(!b)errs.push('FEHLER '+t)};const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
// Kamera wie von Hand setzen
await p.click('#pbtree [data-pb="ka+:"]');await W(300);const S=q=>ev(q=>{const a=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return[a[0]+r.left,a[1]+r.top]},q);
{const m=await ev(()=>{const C=CAD,r=C.M.rooms.filter(r=>r.lv===C.M.cur).sort((a,b)=>Math.abs(C.polyArea(b.poly))-Math.abs(C.polyArea(a.poly)))[0];return[0,1].map(i=>r.poly.reduce((s,q)=>s+q[i],0)/r.poly.length)});await p.mouse.click(...await S(m));await p.mouse.click(...await S([m[0]+1,m[1]]));await W(800)}
await p.click('#pbtree [data-pb="p+:"]');await W(500);
const stand=()=>ev(()=>{const C=CAD,v=C.viewMode,M=C.M;return[v,v==='plan'?M.cur:'',v==='schnitt'?M.secA:'',v==='ansicht'?M.ans:'',v==='layout'?M.curSheet:'',C.kanal.offen?'kanal':'',C.kamera.an?C.kamera.an.id:''].join('|')});
const klick=async k=>{await ev(k=>document.querySelector(`#pbtree [data-pb="${k}"]`).click(),k);await W(k.startsWith('ka:KA')?300:90)};
const E=await ev(()=>[...document.querySelectorAll('#pbtree [data-pb]')].map(e=>e.dataset.pb).filter(k=>/^(sit|da|l|s|a|3|ka|p):/.test(k)));console.log(E.join(' '));
ok(['sit:A','ka:plan','ka:KA1','3:'].every(k=>E.includes(k)),'Einträge gefunden: '+E.length);
const soll={};for(const k of E){await klick('a:nord');await klick(k);soll[k]=await stand()}console.log(JSON.stringify(soll));
ok(new Set(Object.values(soll)).size===E.length,'jeder Eintrag hat seine eigene Ansicht');ok(/KA1$/.test(soll['ka:KA1'])&&!/kanal/.test(soll['ka:KA1']),'Kamera öffnet die Kamera');
const falsch=[];for(const von of E.filter(k=>!/^a:(nord|ost|west)/.test(k)))for(const nach of E){if(von===nach)continue;await klick(von);await klick(nach);const s=await stand();if(s!==soll[nach])falsch.push(von+' → '+nach+': '+s)}
ok(!falsch.length,E.filter(k=>!/^a:(nord|ost|west)/.test(k)).length*(E.length-1)+' Wechsel: '+(falsch.slice(0,8).join(' · ')||'alle richtig'));
// «+ Kamera»: aus dem Grundriss bleibt das Geschoss
for(const l of ['l:EG','l:OG','ka:plan','da:','a:sued'].filter(k=>E.includes(k))){await klick(l);const cur=await ev(()=>CAD.M.cur);await klick('ka+:');const s=await ev(()=>[CAD.viewMode,CAD.M.cur,CAD.tool,CAD.kanal.offen].join());console.log(l,s);ok(s===['plan',cur,'kamera',false].join()||l==='da:'&&/^plan,.*,kamera,false$/.test(s),'«+ Kamera» aus '+l+': '+s);await ev(()=>CAD.setTool('sel'))}
await zu();console.log('errs',JSON.stringify(errs))})();
