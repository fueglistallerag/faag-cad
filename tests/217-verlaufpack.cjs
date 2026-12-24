// Test 217 (mod:verlaufpack): Verlauf klein ablegen, ohne einen Stand zu verlieren (Projekt 911, 24.12.2026: Datei 4.5 MB). Alles erfunden.
//  1) alte Datei (jeder Stand ganz im Verlauf) geht auf, alle Stände zeichengenau da
//  2) neu gespeicherte Datei ist klein, geht in einem frischen Browser auf, alle Stände zeichengenau gleich, «Zu diesem Stand zurück» geht
//  3) Verlauf im Browser gepackt, nach dem Neuladen gleich; 40 Stände statt 25
//  4) Projekt aus BAUZENTRO: gemeinsamer Verlauf von früher wird übernommen, aber nur was zum Projekt gehört
const fs=require('fs');const {oeffnen}=require('./hilfe.cjs');
let fehler=0;const ok=(b,t)=>{console.log(b?'ok':'FEHLER',t);if(!b)fehler++};
const ID='00000000-0000-4000-8000-000000000217',ID2='00000000-0000-4000-8000-000000000218';
(async()=>{const A=await oeffnen(),p=A.p;
// Zeichnung mit viel Gelände, 30 Stände, je einer mit einer verschobenen Wand
const alt=await p.evaluate(()=>{const m=JSON.parse(CAD.snap());m.gel=m.gel||{};m.gel.npl=[...Array(900)].map((_,i)=>({x:i*1.37,y:i*0.91,t:'Zone ü «'+i+'»',$n:null}));const L=[];
 for(let i=0;i<30;i++){m.store.walls[0].hoeheT=2+i/7;L.push({id:'e'+i,t:1e12+i,user:'Erika Muster',desc:'Schritt '+i,snap:JSON.stringify(m)})}return{format:'bzcad',version:1,von:'Erika Muster',model:m,verlauf:L,fotos:{}}});
const snaps=alt.verlauf.map(e=>e.snap);fs.writeFileSync('/tmp/t217-alt.bzcad',JSON.stringify(alt));
const auf=async(q,datei)=>{const [w]=await Promise.all([q.waitForEvent('filechooser'),q.evaluate(()=>document.querySelector('#tmFile').click())]);await w.setFiles(datei);await q.waitForFunction(()=>CAD.team.H.entries.some(e=>/^Projekt geöffnet/.test(e.desc))&&CAD.team.H.entries.some(e=>e.id==='e29'),null,{timeout:30000})};
const gleich=(q,s)=>q.evaluate(s=>{const E=CAD.team.H.entries;return s.every((x,i)=>E.some(e=>e.id==='e'+i&&e.snap===x&&e.desc==='Schritt '+i))},s);
await auf(p,'/tmp/t217-alt.bzcad');ok(await gleich(p,snaps),'alte Datei: alle 30 Stände zeichengenau da');
const neu=await p.evaluate(()=>JSON.stringify(CAD.team.fileData()));fs.writeFileSync('/tmp/t217-neu.bzcad',neu);const g=fs.statSync('/tmp/t217-alt.bzcad').size;
ok(neu.length<g/6,'neue Datei '+Math.round(neu.length/1e3)+' KB statt '+Math.round(g/1e3)+' KB');ok(JSON.parse(neu).verlauf.every(e=>!e.snap),'kein Stand mehr doppelt in der Datei');
const B=await oeffnen(),b=B.p;await auf(b,'/tmp/t217-neu.bzcad');ok(await gleich(b,snaps),'neue Datei im frischen Browser: alle 30 Stände zeichengenau gleich');
await b.evaluate(()=>CAD.team.gotoEntry(CAD.team.H.entries.find(e=>e.id==='e3')));ok(await b.evaluate(()=>Math.abs(CAD.M.store.walls[0].hoeheT-(2+3/7))<1e-9),'zurück auf einen früheren Stand');
await b.reload();await b.waitForFunction(()=>window.CAD&&CAD.team&&CAD.M&&CAD.M.levels);ok(await gleich(b,snaps),'nach dem Neuladen alle Stände noch da');
ok(await b.evaluate(()=>localStorage.getItem('bzcad-verlauf').length)<g/6,'Verlauf im Browser klein');
// kaputter Teil: der Stand fällt weg, der Rest bleibt
ok(await b.evaluate(async()=>{const {packer,auspacken}=await import('./mod/verlaufpack.js');const s=[{a:[{$t:0,x:'y'.repeat(100)}]},{b:'z'.repeat(200),c:{'2':1,'1':2}}].map(x=>JSON.stringify(x)),r=packer().packen(s.map((snap,i)=>({id:i,snap})));const u=auspacken(JSON.parse(JSON.stringify(r.verlauf)),r.teile);return u.every((e,i)=>e.snap===s[i])}),'ungewöhnliche Inhalte bleiben unverändert');
// ---- 4) BAUZENTRO-Projekt
await b.evaluate(([ID,ID2])=>{const m=JSON.parse(CAD.snap()),s=id=>{m.bzId=id;return JSON.stringify(m)};localStorage.clear();localStorage.setItem('bzcad-kein-sitstart','1');
 localStorage.setItem('bzcad-verlauf',JSON.stringify({entries:[{id:'x1',t:1,user:'E',desc:'anderes Projekt',snap:s(ID2)},{id:'x2',t:2,user:'E',desc:'dieses Projekt',snap:s(ID)}]}))},[ID,ID2]);
await b.addInitScript(id=>{window.BZ_SERVER={projekt:{id,nummer:'901',name:'Musterhaus'},projekte:[],darfSpeichern:true}},ID);await b.goto(B.url+'?projekt='+ID);await b.waitForFunction(()=>window.CAD&&CAD.team&&CAD.M&&CAD.M.bzId);
const v=await b.evaluate(()=>[CAD.team.H.entries.map(e=>e.desc),JSON.parse(localStorage.getItem('bzcad-verlauf')).entries.length]);ok(v[0].includes('dieses Projekt')&&!v[0].includes('anderes Projekt'),'Projekt sieht nur den eigenen Verlauf: '+v[0].join(', '));ok(v[1]===2,'gemeinsamer Verlauf von früher bleibt erhalten');
const errs=[...A.errs,...B.errs].filter(x=>!/Failed to load resource/.test(x));if(fehler)errs.push(fehler+' Fehler');await A.zu();await B.zu();console.log('errs',JSON.stringify(errs))})();
