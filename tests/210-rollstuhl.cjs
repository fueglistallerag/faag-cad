// mod:rollstuhl – Rollstuhl-Freiflächen: Knopf ein/aus, Flächen je Element nach SIA 500, Rückmeldung, wenn etwas nicht passt
const {oeffnen}=require('./hilfe.cjs');
const fail=[],ok=(c,m,x)=>{if(!c){console.log('FEHLT: '+m,x===undefined?'':JSON.stringify(x));process.exitCode=1;fail.push(m)}};
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const setz=L=>p.evaluate(L=>{CAD.M.symb=L.map(([id,s,x,y,rot,z])=>Object.assign({id,lv:'EG',s,p:[x,y],rot,mir:false},z||{}));CAD.commit()},L);
const F=(lv='EG')=>p.evaluate(lv=>Object.fromEntries(CAD.rollstuhl.flaechen(lv).map(x=>[x.id+':'+x.name,{ok:x.ok,w:x.w,t:x.t,frei:x.frei,q:x.q,txt:x.ok?'':CAD.rollstuhl.text(x),poly:x.poly}])),lv);
const M=()=>p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(c=>/SIA 500:2009|Richtlinie Wohnungsbau/.test(c[3]||'')));
const knopf='#stbar [data-strs]',rot=()=>p.evaluate(()=>[...document.querySelectorAll('#svg [data-rsf][data-ok="0"]')].map(x=>x.dataset.rsf));
// Bad 1.975 × 3.17 m (x 3.96–5.94, y 4.66–7.83), Küche x 6.26–9.83, y 0.17–4.54
const BAD=[['ZS901','wc',4.41,7.485,0],['ZS902','lavabo',5.35,7.6,0],['ZS903','dusche',4.41,5.6,90]],KUE=[['ZS905','kueche',8,.47,180,{w:1.8}]],WM=['ZS904','wm',5.64,5.6,270];
await setz([...BAD,...KUE,WM]);
// aus: nichts im Plan, beim Einfamilienhaus keine Meldung
ok(await p.evaluate(()=>!document.querySelector('#svg [data-rs]')),'Start ohne Flächen');ok(!(await M()).length,'EFH ohne Knopf: keine Meldung',await M());
const vorher=await p.evaluate(()=>JSON.stringify(CAD.M));
await p.click(knopf);await p.waitForFunction(()=>document.querySelector('#svg [data-rs]'));
ok(await p.evaluate(()=>JSON.stringify(CAD.M))===vorher,'Knopf ändert das Modell nicht');
let f=await F();console.log(Object.entries(f).map(([k,v])=>`${k} ${v.ok} ${v.w}×${v.t} ${v.txt}`));
ok(f['ZS901:WC'].ok&&f['ZS901:WC'].w===1.2&&f['ZS901:WC'].t===1.1,'WC im Bad 1.20 × 1.10',f['ZS901:WC']);
ok(f['ZS902:Lavabo'].ok&&f['ZS902:Lavabo'].w===.8,'Lavabo 0.80 breit');ok(/Annahme/.test(f['ZS902:Lavabo'].q),'Lavabo: Tiefe als Annahme gekennzeichnet');
ok(f['ZS903:Dusche'].ok&&f['ZS903:Dusche'].w===1,'Dusche 1.00 × 1.00 (90er Dusche, 10 cm davor frei)');
ok(f['ZS905:Spüle und Kochfeld'].ok&&f['ZS905:Spüle und Kochfeld'].w===1.7&&f['ZS905:Spüle und Kochfeld'].t===1.4,'Küche: eine Fläche 1.70 × 1.40',f['ZS905:Spüle und Kochfeld']);
// Waschmaschine: 5.34 − 3.96 = 1.38 m bis zur Wand gegenüber
const w=f['ZS904:Waschmaschine'];ok(!w.ok&&Math.abs(w.frei-1.38)<.02&&/Wand/.test(w.txt)&&/1\.3[789]|1\.40/.test(w.txt),'Waschmaschine: 2 cm zu wenig, mit Grund',w);
ok((await rot()).includes('ZS904')&&!(await rot()).includes('ZS901'),'rot im Plan nur, was nicht passt',await rot());
const zahl=Object.values(f).filter(x=>!x.ok).length;ok(await p.textContent(knopf+' [data-rsn]')===String(zahl),'Zahl am Knopf = '+zahl);
let m=await M();ok(m.some(c=>c[2]==='ZS904'&&/10\.5\.3/.test(c[3])&&/freiwillig/.test(c[3])),'Meldung mit Ziffer, beim EFH freiwillig',m);
await p.screenshot({path:'/tmp/cadtest-210a.png'});
// Schrank (Einbau) vor dem Lavabo stört, loser Stuhl nicht
await setz([...BAD,['ZS906','stuhl',5.35,6.7,0]]);f=await F();ok(f['ZS902:Lavabo'].ok,'loser Stuhl ist kein Hindernis');
await setz([...BAD,['ZS906','hs',5.64,6.7,270]]);f=await F();ok(!f['ZS902:Lavabo'].ok&&/Hochschrank/.test(f['ZS902:Lavabo'].txt),'Hochschrank vor dem Lavabo',f['ZS902:Lavabo']);
await p.evaluate(()=>CAD.setLevel('EG'));await p.screenshot({path:'/tmp/cadtest-210b.png'});
// Zweifrontenküche: 1.20 m zwischen den Fronten genügt, 1.10 m nicht (Ziff. 10.3.1)
for(const [ab,soll] of [[1.25,true],[1.1,false]]){await setz([['ZS905','kueche',8,.47,180,{w:2.4}],['ZS907','kueche',8,.77+ab+.3,0,{w:2.4}]]);f=await F();const k=Object.entries(f).filter(([n])=>/ZS90[57]/.test(n));
 ok(k.length===4&&k.every(([,v])=>v.ok===soll&&/Zweifront/.test(v.q)),'Zweifrontenküche '+ab,k)}
// Kleines WC (< 3.80 m²): Mindestmass der Norm 0.80 × 1.20 m; hinter der WC-Achse bleibt mit einer Wand davor zu wenig
await p.evaluate(()=>{const w=CAD.addWall('EG',[3.9,6.2],[6,6.2],'IW15');window.__w=w.id;CAD.commit()});await setz([BAD[0]]);f=await F();
ok(f['ZS901:WC'].w===.8&&f['ZS901:WC'].t===1.2&&!f['ZS901:WC'].ok&&/10\.2\.2/.test(f['ZS901:WC'].q),'kleines WC: Norm 0.80 × 1.20, Wand im Weg',f['ZS901:WC']);
await p.evaluate(()=>{CAD.del?CAD.del(window.__w):CAD.M.walls=CAD.M.walls.filter(x=>x.id!==window.__w);CAD.M.walls=CAD.M.walls.filter(x=>x.id!==window.__w);CAD.commit()});
// Eingangstür: neben dem Griff steht die Treppe; andersherum angeschlagen ist Platz
f=await F();const t=Object.keys(f).find(k=>/Haustür/.test(k));ok(t&&!f[t].ok&&/neben dem Griff/.test(f[t].txt)&&/Treppe/.test(f[t].txt),'Haustür: Treppe neben dem Griff',f[t]);
await p.evaluate(id=>{const o=CAD.M.open.find(x=>x.id===id);o.hinge=o.hinge==='l'?'r':'l';CAD.commit()},t.split(':')[0]);f=await F();ok(f[t].ok,'Haustür mit dem Band auf der anderen Seite passt',f[t]);
// Korridor
ok(f['R5:Wendefläche']&&f['R5:Wendefläche'].ok&&/9\.3\.3/.test(f['R5:Wendefläche'].q),'Entrée: Wendefläche 1.40 × 1.70');
// Lift (Schacht 1.60 × 1.75): Fläche vor der Schachttüre, mit zweitem Zugang auch gegenüber; auf jedem Geschoss, das er bedient
await setz([['ZS910','lift',3,2.2,0,{w:1.6,d:1.75}]]);f=await F();const li=f['ZS910:Lift'],my=P=>P.reduce((s,q)=>s+q[1],0)/P.length;
ok(li&&Math.abs(my(li.poly)-(2.2-1.75/2-.7))<.01,'Lift: 1.40 m direkt vor der Türe',li);ok(li&&my(li.poly)<2.2&&!f['ZS910:Lift, zweiter Zugang'],'Lift einseitig: eine Fläche vor der Türe',li);
await setz([['ZS910','lift',3,2.2,0,{w:1.6,d:1.75,zw:1}]]);f=await F();const l2=f['ZS910:Lift, zweiter Zugang'];await p.screenshot({path:'/tmp/cadtest-210c.png',clip:{x:540,y:230,width:530,height:440}});
ok(l2&&Math.abs(my(l2.poly)-(2.2+1.75/2+.7))<.01,'zweiter Zugang: Fläche hinter dem Schacht',l2);ok(l2&&l2.ok,'zweiter Zugang frei',l2);
ok(Object.keys(await F('OG')).some(k=>/ZS910:Lift/.test(k))===await p.evaluate(()=>{const r=CAD.aussen.spanne(CAD.M.symb[0]);return r[1]>=1}),'Lift auch im OG, wenn er dorthin fährt');
// Mehrfamilienhaus: Pflicht, auch ohne Knopf; je Wohnung ein Bad und ein Schlafzimmer
await setz([...BAD,WM]);await p.click(knopf);await p.waitForFunction(()=>!document.querySelector('#svg [data-rs]'));ok(!(await M()).length,'Knopf aus: EFH wieder still');
await p.evaluate(()=>{CAD.M.pruef=Object.assign(CAD.M.pruef||{},{typ:'mfh'});CAD.commit()});m=await M();ok(m.some(c=>c[2]==='ZS904')&&!m.some(c=>/freiwillig/.test(c[3])),'MFH: geprüft ohne Knopf',m);
await p.evaluate(()=>{CAD.M.nw=CAD.M.nw||{};CAD.M.nw.be=Object.assign(CAD.M.nw.be||{},{whg:'4'})});m=await M();ok(m.some(c=>/Bad mit WC.*je Wohnung \(4\): erst 2 von 4/.test(c[1])),'je Wohnung ein Bad',m.map(c=>c[1]));
// Einstellung bleibt nach dem Neuladen, Befehl schaltet ebenfalls
await p.fill('#cmd','rollstuhl');await p.click('#go');await p.waitForFunction(()=>CAD.rollstuhl.an);ok(/Rollstuhl/.test(await p.textContent('#ans')),'Befehl «rollstuhl»');
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.rollstuhl&&document.querySelector('#stbar [data-strs]'));ok(await p.evaluate(()=>CAD.rollstuhl.an&&document.querySelector('#stbar [data-strs]').classList.contains('on')),'Knopf bleibt ein');
console.log('errs',fail.length?fail:errs);await zu()})();
