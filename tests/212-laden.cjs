// Test 212 (Christian 23.12.2026: «die alte Version wird IMMER angezeigt, bevor die neue kommt»):
// beim Öffnen ist vom ersten Moment an nie das Grundgerüst (Werkzeugbalken links, «Beispielhaus») zu sehen,
// sondern die Ladeansicht; danach die fertige Oberfläche mit der Register-Leiste. Langsame Leitung: mod/ kommt verzögert.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
await p.route(u=>/\/mod\/[^?]*\.js/.test(u.pathname||u.href),async r=>{await new Promise(z=>setTimeout(z,150));await r.fallback()});
await p.route(u=>/\/mod\/index\.js/.test(u.href),async r=>{await new Promise(z=>setTimeout(z,2500));await r.fallback()});
await p.reload({waitUntil:'commit'});
const probe=()=>p.evaluate(()=>{const sicht=e=>!!e&&e.checkVisibility&&e.checkVisibility({visibilityProperty:true,opacityProperty:true});
 const app=document.getElementById('app'),l=document.getElementById('laden'),tools=document.getElementById('tools'),rb=document.getElementById('rb');
 return {bereit:document.documentElement.classList.contains('bereit'),app:sicht(app),tools:sicht(tools)&&!!tools&&tools.getBoundingClientRect().width>20,laden:sicht(l),rb:sicht(rb),start:!!window.__cadStart}}).catch(()=>null);
const S=[];let erstes=false;const t0=Date.now();
while(Date.now()-t0<45000){const s=await probe();if(s){S.push(s);if(!erstes&&s.laden){await p.screenshot({path:'/tmp/laden-erster-moment.png'});erstes=true}if(s.bereit&&s.rb)break}await new Promise(z=>setTimeout(z,60))}
const vor=S.filter(s=>!s.bereit);
ok(vor.length>=5,'Ladephase beobachtet ('+vor.length+' Proben)');
ok(vor.every(s=>!s.app&&!s.tools),'Grundgerüst (Werkzeugbalken links) war nie sichtbar, solange nicht fertig');
ok(vor.filter(s=>s.laden).length>=vor.length-1,'Ladeansicht «BAUZENTRO | CAD wird geladen …» war die ganze Zeit da');
const end=S[S.length-1]||{};ok(end.bereit&&end.rb&&end.app&&!end.laden,'danach: fertige Oberfläche mit Register-Leiste, Ladeansicht weg');
ok(end.start,'Start lief');
await p.waitForTimeout(300);await p.screenshot({path:'/tmp/laden-fertig.png'});
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
