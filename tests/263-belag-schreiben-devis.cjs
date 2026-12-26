// Beläge ohne Format (fugenlos, Linoleum, Teppich), Belag im Plan schreiben übernimmt das Produkt, Frage bei mehreren, Beläge fürs Devis
// (Christian 25.12.2026). Alle Produkte erfunden.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
let L=await p.evaluate(()=>{const C=CAD;C.auswahl.pruefen(C.auswahl.lesen(['Boden','Parkett Eiche Muster natur 14/200/2000 mm','Laminat Muster grau 8/193/1380 mm','Linoleum Muster 2.5 mm blau','Naturofloor fugenloser Belag beige R10','Teppich Schlinge Muster beige','Feinsteinzeug Muster grau 60/60 cm rektifiziert R10 A+B Fuge 2 mm silbergrau']),'');return C.auswahl.D.I.map(q=>[q.art,q.b,q.rek,q.rg,q.abc,q.fu,q.fuf])});
ok(L.map(q=>q[0]).join()==='parkett,laminat,linoleum,fugenlos,teppich,platten','alle Arten erkannt '+JSON.stringify(L));{const f=L[5];ok(f[2]===true&&f[3]==='R10'&&f[4]==='A+B'&&f[5]===.002&&f[6]==='silbergrau','rektifiziert, R10, A+B, Fuge 2 mm silbergrau')}
// alles ins Projekt, ohne Räume
await p.evaluate(()=>{for(const q of CAD.auswahl.D.I){q.on=true;q.rb.clear();q.rw.clear()}CAD.auswahl.malen()});await p.screenshot({path:'/tmp/t263-dialog.png'});await p.click('[data-aw="ok"]');await p.waitForFunction(()=>CAD.M.bel&&CAD.M.bel.length===6);
const R=n=>p.evaluate(n=>{const r=CAD.M.rooms.find(q=>q.name===n),q=r.bod&&CAD.auswahl.gilt(r)&&CAD.auswahl.prod(r.bod.p);return{fb:r.fb||'',p:q?q.name:'',art:q?q.art:'',t:CAD.auswahl.text(r,'b')}},n);
ok(!(await R('Zimmer 1')).p,'ohne Raum: Belag wartet im Projekt');
const schreib=(n,t)=>p.evaluate(([n,t])=>{const r=CAD.M.rooms.find(q=>q.name===n);r.fb=t;CAD.commit()},[n,t]);
await schreib('Küche','Linoleum');let q=await R('Küche');ok(q.art==='linoleum','«Linoleum» geschrieben: '+JSON.stringify(q));
await schreib('Küche','Parkett');q=await R('Küche');ok(q.art==='parkett'&&/20 \/ 200 cm/.test(q.t),'«Parkett» geschrieben: '+q.t);
await schreib('Zimmer 1','Naturofloor');q=await R('Zimmer 1');ok(q.art==='fugenlos'&&!await p.evaluate(()=>!!CAD.auswahl.boden(CAD.M.rooms.find(q=>q.name==='Zimmer 1'))),'fugenlos: Produkt da, keine Einteilung');
await schreib('Zimmer 1','Abrieb');ok(!(await R('Zimmer 1')).p,'anderer Belag: Produkt gilt nicht mehr');
// Oberflächen im Panel
await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Zimmer 1');CAD.sel=r.id;CAD.renderPlan();CAD.renderProps()});{const o=await p.evaluate(()=>[...document.querySelector('#props [data-mgr="b"]').options].map(o=>o.value).find(v=>/linol/i.test(v)));await p.selectOption('#props [data-mgr="b"]',o);q=await R('Zimmer 1');ok(q.art==='linoleum','im Panel gewählt: '+JSON.stringify(q))}
// im Raumstempel getippt: der Raum hatte die Vorgabe «Parkett», das Tippen übernimmt trotzdem
await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Zimmer 1');delete r.fb;delete r.bod;delete r.belag;const B=CAD.M.bel;CAD.M.bel=[];CAD.commit();CAD.M.bel=B;const S=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='1:50');S.click();CAD.renderPlan()});
{const l=p.locator('#plan [data-tx^="r:"][data-tx$=":b"]').filter({hasText:/Parkett/}),n=await l.count();let id='';for(let i=0;i<n;i++){const t=await l.nth(i).getAttribute('data-tx');if(await p.evaluate(t=>CAD.M.rooms.find(r=>r.id===t.split(':')[1]).name==='Zimmer 1',t)){id=t;const b=await l.nth(i).boundingBox();await p.mouse.dblclick(b.x+b.width/2,b.y+b.height/2);break}}
 await p.waitForFunction(()=>{const i=document.querySelector('#inlEd');return i&&i.style.display==='block'},null,{timeout:8000});await p.keyboard.press('Control+A');await p.keyboard.type('Parkett');await p.keyboard.press('Enter');await p.waitForTimeout(200);q=await R('Zimmer 1');ok(q.art==='parkett','im Raumstempel «Parkett» getippt: '+JSON.stringify(q))}
await schreib('Zimmer 1','Abrieb');
// zwei Parkette: Frage, Name im Text wählt direkt
await p.evaluate(()=>{CAD.M.bel.push({id:'BX',art:'parkett',name:'Parkett Nussbaum Muster',nr:'N-2',b:.18,h:1.8,d:.013});CAD.commit()});
await schreib('Wohnen/Essen','Parkett Nussbaum');q=await R('Wohnen/Essen');ok(/Nussbaum/.test(q.p),'Name im Text wählt direkt: '+q.p);
await p.evaluate(()=>{delete CAD.M.rooms.find(q=>q.name==='Zimmer 1').bod});await schreib('Zimmer 1','Parkett');await p.waitForSelector('[data-aw="w:BX"]');await p.screenshot({path:'/tmp/t263-frage.png'});ok(!(await R('Zimmer 1')).p,'zwei Parkette: es wird gefragt');await p.click('[data-aw="w:BX"]');q=await R('Zimmer 1');ok(/Nussbaum/.test(q.p),'Antwort übernommen');
// Devis
let d=await p.evaluate(()=>{const C=CAD,w=C.M.rooms.find(q=>q.name==='Dusche/WC'),x=C.M.bel.find(q=>q.art==='platten');C.auswahl.bodenSetzen(w,x);C.auswahl.wandSetzen(w,x);C.commit();return C.belag.devisDaten()});
const w=d.D.belaege.find(x=>x.flaeche==='Wand'),b=d.D.belaege.find(x=>x.flaeche==='Boden'&&/Feinstein/.test(x.bezeichnung)||x.flaeche==='Boden'&&x.bkp==='281.6');
ok(d.D.format==='bauzentro-belaege'&&b&&b.rektifiziert===true&&b.rutschfestigkeit==='R10'&&b.fugenbreite===.002&&b.fugenfarbe==='silbergrau'&&!b.offen.includes('Fugenfarbe'),'Devis Boden '+JSON.stringify(b));
ok(w&&w.bkp==='282.4'&&w.menge>5&&w.raeume.length===1&&w.raeume[0].raum==='Dusche/WC','Devis Wand '+JSON.stringify(w));
{const A=await p.evaluate(()=>{const r=CAD.M.rooms.find(q=>q.name==='Dusche/WC');return[Math.abs(CAD.polyArea(r.poly)),CAD.tuerBelag.m2(r)]});ok(A[1]>0&&A[1]<.2&&Math.abs(A[0]+A[1]-b.menge)<.011,'Bodenmenge = Raumfläche und Türöffnung bis unters Blatt '+b.menge)}
ok(d.D.belaege.filter(x=>/Nussbaum/.test(x.bezeichnung))[0].raeume.length===2,'ein Belag, zwei Räume');
const dl=p.waitForEvent('download').catch(()=>null);await p.evaluate(()=>CAD.belag.devis());const F=await Promise.race([dl,new Promise(r=>setTimeout(()=>r(null),8000))]);if(F){const j=JSON.parse(require('fs').readFileSync(await F.path(),'utf8'));require('fs').writeFileSync('/tmp/belaege.json',JSON.stringify(j,null,1));ok(j.version===1&&/belaege-devis\.json$/.test(F.suggestedFilename()),'Datei '+F.suggestedFilename())}else ok(false,'keine Datei');
console.log('errs',JSON.stringify(errs));await zu()})().catch(e=>{console.log('errs',JSON.stringify([String(e)]));process.exit(1)});
