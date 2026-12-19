// mod:unterlage2 – Unterlage einfacher (Christian 19.12.2026): Datei wählen → gesperrt, Massstab aus dem PDF, Wände gleich
// erkannt; Raumnamen und Flächen aus dem PDF-Text, Abweichung > 5 % in der Prüfung; Stempel an freier Stelle; schlankes Feld;
// Korrekturen über Rechtsklick (Massstab, Verschieben, Ausrichten, Entsperren); am Bestand ausgerichtet, keine doppelten Wände.
const {oeffnen}=require('./hilfe.cjs');const {ulMenu,ulMenuTexte,ulPunkt}=require('./ul-hilfe.cjs');const path=require('path');
const FX=f=>path.join(__dirname,'fixtures',f);
(async()=>{const {p,errs,zu}=await oeffnen();
 const ok=(c,m)=>{if(!c)errs.push('FEHLER: '+m);console.log((c?'ok  ':'NEIN')+' '+m)};
 const ev=(f,a)=>p.evaluate(f,a);
 const scr=m=>ev(m=>{const s=CAD.W2S(m),r=CAD.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},m);
 try{
 await p.selectOption('#proj','leer');await p.waitForTimeout(300);
 await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);
 {const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles(FX('ul-vektor.pdf'))}
 await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.walls.length,null,{timeout:60000});await p.waitForTimeout(300);
 const u=await ev(()=>{const u=UNTERLAGE.cur(),D=UNTERLAGE.det;return{lock:u.lock,msst:u.msst,src:u.calSrc,w:D.walls.length,o:D.open.length,st:(D.stamps||[]).filter(s=>s.fl).map(s=>s.name+' '+s.fl)}});
 console.log(JSON.stringify(u));
 ok(u.lock,'gleich gesperrt');ok(u.msst===50&&u.src==='text','Massstab 1:50 aus dem PDF-Text');ok(u.w>=7&&u.o>=6,'Wände und Öffnungen gleich erkannt ('+u.w+'/'+u.o+')');
 ok(['Hobbyraum 18.06','Büro 18.06','Entree 10.43','Wohnen 21'].every(x=>u.st.includes(x)),'Raumstempel aus dem PDF gelesen');
 // schlankes Feld
 for(const k of ['vis','lock','move','mass','rot','msst'])ok(!await p.$(`#ulp [data-u="${k}"]`),'kein Knopf «'+k+'» im Feld');
 ok(await p.isVisible('#ul_op')&&!await p.$('#ul_pg')&&await p.isVisible('#ulp [data-u="del"]')&&await p.isVisible('#ulp [data-u="ok"]'),'Feld: Deckkraft, Papierkorb, Übernehmen (keine Seitenwahl bei einer Seite)');
 ok(/Raumnamen aus dem Plan/.test(await p.textContent('#ulp')),'Feld nennt die Raumnamen aus dem Plan');
 // Rechtsklick auf die Unterlage
 const T=await ulMenuTexte(p);console.log(T.join(' | '));
 ok(['Massstab korrigieren (2 Punkte)','Verschieben','Ausrichten (drehen)','Entsperren'].every(t=>T.some(x=>x.startsWith(t))),'Rechtsklick: Massstab korrigieren, Verschieben, Ausrichten, Entsperren');
 // Übernehmen
 const stp=await ev(()=>UNTERLAGE.det.stamps.map(s=>s.p));
 await p.click('#ulp [data-u="ok"]');await p.waitForTimeout(500);
 const R=await ev(()=>CAD.M.rooms.map(r=>({id:r.id,n:r.name,fl:r.ulFl,lp:r.lp,poly:r.poly})));console.log(JSON.stringify(R.map(r=>[r.n,r.fl,r.lp])));
 ok(['Hobbyraum','Büro','Entree','Wohnen'].every(n=>R.some(r=>r.n===n))&&!R.some(r=>/^Zimmer/.test(r.n)),'Räume heissen wie im Plan (nicht «Zimmer n»)');
 const chk=await ev(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(c=>/alten Plan/.test(c[1])).map(c=>c[1]));console.log(chk);
 ok(chk.length===1&&/^Wohnen: im alten Plan 21\.00 m²/.test(chk[0]),'Fläche weicht ab (> 5 %): Hinweis in der Prüfung, nur bei Wohnen');
 // Stempel an freier Stelle: nicht über den Raumtexten der Unterlage
 const frei=await ev(a=>{const k=CAD.scale/1000,f=2.2*k,F=3.2*k,w2=4.5*f,top=2.4*F,bot=8.1*f-1.4*F;let n=0,bad=[];for(const r of CAD.M.rooms){const c=r.lp||CAD.labelPt(r.poly);n+=r.lp?1:0;
   for(const q of a)if(q[0]>c[0]-w2&&q[0]<c[0]+w2&&q[1]>c[1]-bot&&q[1]<c[1]+top)bad.push(r.name)}return{n,bad}},stp);
 ok(frei.n===4&&!frei.bad.length,'Raumstempel liegen nicht über den Plantexten ('+JSON.stringify(frei)+')');
 ok(await ev(()=>[...document.querySelectorAll('#svg text[data-tx$=":name"]')].map(t=>t.textContent).includes('Büro')),'Stempel «Büro» im Plan');
 await p.screenshot({path:'/tmp/unterlage2-ergebnis.png'});
 // Schnellkorrektur «Stimmt so» an Wohnen
 const wo=R.find(r=>r.n==='Wohnen');await p.click('[data-t="sel"]');await p.waitForTimeout(150);
 {const s=await ev(id=>{const r=CAD.M.rooms.find(x=>x.id===id),b=CAD.bbox(r.poly),q=CAD.svg.getBoundingClientRect();for(let i=1;i<10;i++)for(let j=1;j<10;j++){const c=CAD.W2S([b[0]+(b[2]-b[0])*i/10,b[1]+(b[3]-b[1])*j/10]),x=q.left+c[0],y=q.top+c[1],e=document.elementFromPoint(x,y),h=e&&e.closest('[data-id]');if(h&&h.dataset.id===id)return[x,y]}return null},wo.id);
  if(s){await p.mouse.click(s[0],s[1]);await p.waitForTimeout(250)}}
 ok(await ev(()=>CAD.sel)===wo.id,'Raum Wohnen angeklickt');
 await p.click('[data-ulflok]');await p.waitForTimeout(200);
 ok(!(await ev(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(c=>/alten Plan/.test(c[1])).length)),'«Stimmt so» nimmt den Hinweis weg');
 await p.keyboard.press('Escape');
 // Am Bestand ausrichten: denselben Plan nochmals laden → liegt auf den Wänden, Übernehmen setzt nichts doppelt
 const nw=await ev(()=>CAD.M.walls.length);
 await p.click('[data-t="unterlage"]');await p.waitForTimeout(200);
 await ev(()=>UNTERLAGE.setDet(null));
 {const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-u="laden"]')]);await f.setFiles(FX('ul-vektor.pdf'))}
 await p.waitForFunction(()=>UNTERLAGE.det&&UNTERLAGE.det.walls.length&&UNTERLAGE.UL.EG.length===2,null,{timeout:60000});await p.waitForTimeout(300);
 const al=await ev(()=>{const W=CAD.M.walls;let mx=0;for(const d of UNTERLAGE.det.walls){const m=[(d.a[0]+d.b[0])/2,(d.a[1]+d.b[1])/2];let best=1e9;for(const w of W){const v=[w.b[0]-w.a[0],w.b[1]-w.a[1]],L=Math.hypot(...v),t=Math.max(0,Math.min(1,((m[0]-w.a[0])*v[0]+(m[1]-w.a[1])*v[1])/L/L));best=Math.min(best,Math.hypot(m[0]-w.a[0]-v[0]*t,m[1]-w.a[1]-v[1]*t))}mx=Math.max(mx,best)}return mx});
 ok(al<.03&&/Am Bestand/.test(await p.textContent('#ans')),'zweiter Plan am Bestand ausgerichtet (grösste Abweichung '+al.toFixed(3)+' m)');
 await p.click('#ulp [data-u="ok"]');await p.waitForTimeout(500);
 ok(await ev(()=>CAD.M.walls.length)===nw&&/schon im Modell/.test(await p.textContent('#ans')),'keine doppelten Wände beim Übernehmen');
 // Rechtsklick: Entsperren, Verschieben, Massstab 1:100
 await ulMenu(p,'Entsperren');ok(!await ev(()=>UNTERLAGE.cur().lock),'Entsperren');
 await ulMenu(p,'Sperren');ok(await ev(()=>UNTERLAGE.cur().lock),'wieder sperren');
 const t0=await ev(()=>UNTERLAGE.cur().t.slice());
 await ulMenu(p,'Verschieben');ok(await ev(()=>UNTERLAGE.mode)==='move','Verschieben über Rechtsklick (auch gesperrt)');
 {const a=await ulPunkt(p);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(80);await p.mouse.click(a[0]+60,a[1]);await p.waitForTimeout(150)}
 const t1=await ev(()=>UNTERLAGE.cur().t.slice());ok(t1[0]-t0[0]>.3&&Math.abs(t1[1]-t0[1])<.3,'Unterlage verschoben ('+(t1[0]-t0[0]).toFixed(2)+' m)');
 const s0=await ev(()=>UNTERLAGE.cur().s);
 await ulMenu(p,'Massstab 1:','1:100');await p.waitForTimeout(300);
 ok(Math.abs(await ev(()=>UNTERLAGE.cur().s)/s0-2)<.01&&await ev(()=>UNTERLAGE.cur().msst)===100,'Massstab 1:100 über Rechtsklick');
 await ulMenu(p,'Massstab korrigieren');ok(await ev(()=>UNTERLAGE.mode)==='mass'&&/Massstab korrigieren/.test(await p.textContent('#ulp')),'Massstab korrigieren (2 Punkte) startet');
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 // Deckkraft 0 = ausgeblendet, Papierkorb
 await p.locator('#ul_op').fill('0');await p.waitForTimeout(150);
 ok(!await ev(()=>UNTERLAGE.cur().vis)&&!await ev(()=>document.querySelector('#svg image[data-ul="'+UNTERLAGE.act+'"]')),'Deckkraft 0 blendet aus');
 await p.locator('#ul_op').fill('60');await p.waitForTimeout(150);ok(await ev(()=>UNTERLAGE.cur().vis),'Deckkraft > 0 blendet ein');
 await p.click('#ulp .u.on [data-u="del"]');await p.waitForTimeout(150);
 ok(await ev(()=>UNTERLAGE.UL.EG.length)===1&&await ev(()=>CAD.M.walls.length)===nw,'Papierkorb löscht die Unterlage, Wände bleiben');
 }catch(e){errs.push(e.message)}
 console.log('errs',errs);await zu()})();
