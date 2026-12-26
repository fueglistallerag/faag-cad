// Plankontrolle 911 (24.12.2026) A8/A11: in der Fassade verdeckt die Balkonbrüstung das Fenster dahinter, die Balkonplatte ist als
// eigene Kante sichtbar; die Loggia gilt für die Dämmprüfung als unbeheizt. Alles erfunden (Beispielhaus).
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a),W=t=>p.waitForTimeout(t);const fehler=[];
const ok=(b,m)=>{if(b)console.log('    ok',m);else{console.log('    FEHLER',m);fehler.push(m)}};await W(500);
await ev(()=>{const C=CAD,M=C.M;M.walls.length=0;M.rooms.length=0;M.open.length=0;M.stairs.length=0;(M.terrasse||[]).length=0;(M.bruestung||[]).length=0;(M.gelaender||[]).length=0;
 const Wd=(lv,p,q,t,id)=>M.walls.push({id:id||C.nid('W'),lv,a:p,b:q,type:t||'AW36'}),ring=(lv,P)=>{for(let i=0;i<P.length;i++)Wd(lv,P[(i+1)%P.length],P[i])};
 ring('EG',[[0,0],[10,0],[10,12],[0,12]]);
 Wd('OG',[6,0],[0,0]);Wd('OG',[0,0],[0,12]);Wd('OG',[0,12],[10,12]);Wd('OG',[10,12],[10,5]);Wd('OG',[10,5],[6,5],null,'WLN');Wd('OG',[6,5],[6,0],null,'WLW');
 M.open.push({id:'O219',kind:'fenster',wall:'WLN',t:1,w:2.4,h:2.2,sill:0,ft:'HS2'});
 M.rooms.push({id:C.nid('R'),lv:'EG',name:'Wohnen',poly:[[.2,.2],[9.8,.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RZ',lv:'OG',name:'Wohnen',poly:[[.2,.2],[5.8,.2],[5.8,5.2],[9.8,5.2],[9.8,11.8],[.2,11.8]]});
 M.rooms.push({id:'RLOG',lv:'OG',name:'Loggia',poly:[[6.2,-1.5],[9.8,-1.5],[9.8,4.8],[6.2,4.8]],ausk:1.5});
 M.cur='OG';C.tool='sel';C.commit();for(const e of M.terrasse||[])e.rand='bruestung';C.commit()});await W(800);
// Dämmprüfung: Wand zwischen Wohnen und Loggia ist eine Wand gegen kalt
const th=await ev(()=>{const C=CAD,r=C.M.rooms.find(r=>r.id==='RLOG');const msg=C.M.walls.filter(w=>w.lv==='OG').map(w=>{try{return C.masse2.thermo(w)}catch(e){return null}}).filter(Boolean).map(t=>t.art);return{kalt:C.masse2.roomKalt(r),msg}});
ok(th.kalt&&!th.msg.includes('unnoetig'),'Loggia unbeheizt, keine Meldung «Dämmung braucht es nicht» '+JSON.stringify(th));
// Fassade Süd: Fenster in der Loggia hinter der Balkonbrüstung
await p.click('#pbtree >> text=Fassade Süd');await W(1500);
const f=await ev(()=>{const g=document.querySelector('#svg g[data-ft="ansicht"][data-ftyp="HS2"]');const m=g&&g.getAttribute('mask');const mk=m&&document.querySelector(m.replace(/^url\(|\)$/g,''));
 const pl=[...document.querySelectorAll('#svg polyline')].length;return{da:!!g,mask:!!mk,teile:mk?mk.querySelectorAll('polygon').length:0,pl}});
ok(f.da&&f.mask&&f.teile>=1,'Fenster hinter der Brüstung ist verdeckt (Maske) '+JSON.stringify(f));
// Fenster ohne Brüstung davor (Zimmer im Norden, Fassade Nord) bleibt ganz
await ev(()=>{CAD.M.open.push({id:'O219N',kind:'fenster',wall:CAD.M.walls.find(w=>w.lv==='OG'&&w.a[1]===12&&w.b[1]===12).id,t:2,w:1.2,h:1.4,sill:.9,ft:'HS2'});CAD.commit()});
await p.click('#pbtree >> text=Fassade Nord');await W(1500);
const f2=await ev(()=>{const g=document.querySelector('#svg g[data-ft="ansicht"][data-ftyp="HS2"]');return{da:!!g,mask:!!(g&&g.getAttribute('mask'))}});
ok(f2.da&&!f2.mask,'ohne Brüstung davor bleibt das Fenster ganz '+JSON.stringify(f2));
if(fehler.length)console.log('FEHLER gesamt: '+fehler.length);console.log('errs',JSON.stringify(errs));await zu();if(fehler.length)process.exit(1)})();
