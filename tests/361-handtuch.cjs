// Handtuchhalter nach Raum (Christian 26.12.2026): WC ohne Dusche = kurze Stange oder Haken, Bad mit Dusche = eine Stange; umstellbar, Bestehendes nur melden,
// Gelöschtes kommt nicht wieder. Erfundenes Bad im Beispielhaus.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)},W=t=>p.waitForTimeout(t);
const teil=(id,k)=>p.evaluate(([id,k])=>{const t=(CAD.findAny(id).ausst||[]).find(t=>t.k===k);return t?{...t}:null},[id,k]);
// Apparate an die rechte Wand: mit = Dusche dabei
const bad=mit=>p.evaluate(([mit])=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),X=r.poly.map(q=>q[0]),Y=r.poly.map(q=>q[1]),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
 const setz=(id,s,ty)=>{const e={id,s,lv:r.lv,p:[0,0],rot:270,mir:false};const b=C.SYMB.geoS(e).box;e.p=[x1-Math.max(...b.map(q=>q[0])),ty-(Math.min(...b.map(q=>q[1]))+Math.max(...b.map(q=>q[1])))/2];C.M.symb.push(e)};
 C.M.symb=C.M.symb.filter(e=>!/^ZS[123]$/.test(e.id));setz('ZS1','wc',y0+1.1);setz('ZS2','lavabo',y0+1.8);if(mit)setz('ZS3','dusche',y1-.45);C.commit();C.ausst.ergaenzen([r]);C.viewMode='plan';C.scale=50;C.M.cur=r.lv;C.select(null);C.refresh()},[mit]);
await bad(false);let h=await teil('ZS2','hand');ok(h&&h.w===.4&&h.seite===1,'WC ohne Dusche: 40 cm seitlich am Unterbau '+JSON.stringify(h));
await bad(true);ok(!await teil('ZS2','hand')&&(await teil('ZS3','stange')).w>=.6,'Bad mit Dusche: nur der Duschtuchhalter');
// Dusche nachträglich gesetzt: der kurze Halter fällt weg
await bad(false);const m=await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),b={id:'ZS3',s:'dusche',lv:r.lv,p:[0,0],rot:270,mir:false},B=C.SYMB.geoS(b).box,x1=Math.max(...r.poly.map(q=>q[0])),y1=Math.max(...r.poly.map(q=>q[1]));b.p=[x1-Math.max(...B.map(q=>q[0])),y1-Math.max(...B.map(q=>q[1]))];C.M.symb.push(b);const t=C.HOOKS.symGesetzt.map(f=>f(b)||'').join('');C.commit();return t});
ok(/eine Stange genügt/.test(m)&&!await teil('ZS2','hand'),'Dusche dazu: '+m.trim());
// bestehende Zeichnung: lange Stange bleibt, wird gemeldet, «Beheben»
const alt=t=>p.evaluate(t=>{const e=CAD.findAny('ZS2');e.ausst=e.ausst.filter(q=>q.k!=='hand').concat(t);CAD.commit();CAD.checks();return CAD.CHK.filter(c=>/Tuchstangen|Handtuchhalter/.test(c[1])).map(c=>c[1])},t);
const beheben=n=>p.evaluate(n=>{const C=CAD;C.checks();const c=C.CHK.find(c=>/Tuchstangen|Handtuchhalter/.test(c[1])),F=c&&C.hgFix.find(F=>F[0].test(c[1])&&F[1]===n),t=F&&F[2](c);C.commit();C.checks();return[t,C.CHK.filter(c=>/Tuchstangen|Handtuchhalter/.test(c[1])).length]},n);
const lang=await p.evaluate(()=>{const e=CAD.findAny('ZS2');return CAD.ausst.haltOrte(e,'hand')[0].t});ok(lang.w>=.6,'lange Stange als Bestand');
let c=await alt(lang);ok(c.length===1&&/zwei Tuchstangen/.test(c[0])&&(await teil('ZS2','hand')).w===lang.w,'zwei Stangen: gemeldet, nicht geändert');
let b=await beheben('Nur eine Stange');ok(b[0]&&b[1]===0&&!await teil('ZS2','hand'),'Beheben: '+b[0]);
await alt(lang);b=await beheben('Beide lassen');ok(b[1]===0&&(await teil('ZS2','hand')).w===lang.w,'Beide lassen: keine Meldung mehr');
await bad(false);c=await alt(lang);ok(c.length===1&&/ohne Dusche und Wanne/.test(c[0]),'kleines WC mit langer Stange: gemeldet');
b=await beheben('Kurz oder Haken');ok(b[1]===0&&(await teil('ZS2','hand')).w<=.4,'Beheben: '+b[0]);
// am Element umstellen: im Grundriss anklicken, rechts wählen
const klick=async()=>{const q=await p.evaluate(()=>{const C=CAD,e=C.findAny('ZS2');C.pv.cx=e.p[0];C.pv.cy=e.p[1];C.pv.s=200;C.renderPlan();const P=C.ausst.griffe(e,1).filter(g=>g.k==='hand').pop().P,m=C.W2S([0,1].map(i=>P.reduce((s,q)=>s+q[i],0)/P.length)),r=C.svg.getBoundingClientRect();return[r.left+m[0],r.top+m[1]]});await p.mouse.click(...q);await W(150)};
await klick();for(const [v,f] of [['haken',t=>t.hk===1&&t.w===.04],['lang',t=>!t.hk&&t.w>=.6],['kurz',t=>!t.hk&&t.w<=.4],['haken',t=>t.hk===1]]){await p.selectOption('#props [data-auart="ZS2:hand"]',v);await W(120);const t=await teil('ZS2','hand');ok(t&&f(t)&&t.va===v,'umgestellt auf '+v+': '+t.w)}
ok(/Handtuchhaken/.test(await p.locator('#props').innerText()),'heisst Handtuchhaken');
const L=await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');C.nasszelle.plan(r);C.renderPlan();return[...document.querySelectorAll('#plan [data-nztab] text')].map(t=>t.textContent)});ok(L.includes('Handtuchhaken')&&!L.some(t=>/^Handtuchhalter/.test(t)),'Apparateliste: Handtuchhaken');
ok(await p.evaluate(()=>CAD.ausst.halterFormen(CAD.findAny('ZS2')).some(F=>F.k==='hand'&&F.x1-F.x0<.05)),'Haken in der Ansicht');
// Entf löscht; auch nach Nachführen des Blatts und Neuladen bleibt es weg
await p.evaluate(()=>{CAD.viewMode='plan';CAD.blatt=null;CAD.scale=50;CAD.refresh()});await klick();await p.keyboard.press('Delete');await W(120);
ok(!await teil('ZS2','hand'),'Entf lässt den Haken weg');
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');C.ausst.ergaenzen([r]);C.nasszelle.plan(r);C.setModel(JSON.parse(JSON.stringify(C.M)));C.commit()});await W(300);ok(!await teil('ZS2','hand'),'kommt beim Nachführen und Neuladen nicht wieder');
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
