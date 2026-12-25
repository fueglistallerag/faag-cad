// Test 197: Zeichnen bleibt schnell (Christian 22.12.2026: «geht es extrem lang, bis ich zur nächsten Tür kann», «genau gleich bei den Fenstern»).
// Gezählt wird die Arbeit je Handgriff, nie die Zeit (die hängt vom Rechner ab): kein 3D im Hintergrund, Umriss und Gelände werden nicht neu
// gerechnet. Danach: Verlauf vollständig, 3D aktuell, nichts verloren.
// Zeiten von Hand messen: node tests/tempo-messen.cjs
const {oeffnen}=require('./hilfe.cjs');const T=require('./tempo-modell.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let bad=0;const ok=(b,t)=>{console.log(b?'  ok':'  FEHLER',t);if(!b)bad++};
const ev=(f,a)=>p.evaluate(f,a);
await ev(T.bauen);await ev(()=>{const C=CAD;C.setLevel('AT');__cad.fitPlan();C.renderPlan();C.huelle.ana()});await p.waitForTimeout(1500);
const klick=async([x,y])=>{await p.mouse.move(x-4,y-3);await p.mouse.move(x,y);await p.mouse.down();await p.mouse.up()};
const wand=(k,f)=>ev(([k,f])=>{const C=CAD,L=C.M.walls.filter(w=>w.lv==='AT'&&w.type==='IW15'),w=L[k%L.length],s=C.W2S([w.a[0]+(w.b[0]-w.a[0])*f,w.a[1]+(w.b[1]-w.a[1])*f]),r=C.svg.getBoundingClientRect();return[r.left+s[0],r.top+s[1]]},[k,f]);
const stand=()=>ev(()=>{const C=CAD;window.__A=window.__A||C.huelle.ana();return{n3:C.tempo.n3,ana:C.huelle.ana()===window.__A,undo:C.undoS.length,open:C.M.open.length,verl:C.team.H.entries.length}});
console.log('1. Türen und Fenster hintereinander');
await ev(()=>{CAD.sel=null;CAD.setTool('tuer')});const s0=await stand();
for(const [k,f] of [[1,.2],[2,.5],[3,.5]])await klick(await wand(k,f));
const s1=await stand();ok(s1.open===s0.open+3,'drei Türen direkt hintereinander gesetzt ('+(s1.open-s0.open)+')');
await ev(()=>{CAD.sel=null;CAD.setTool('fenster')});for(const [k,f] of [[5,.2],[5,.8]])await klick(await wand(k,f));
const s2=await stand();ok(s2.open===s0.open+5,'zwei Fenster direkt hintereinander gesetzt ('+(s2.open-s1.open)+')');
ok(s2.n3===s0.n3,'3D im Hintergrund nicht neu aufgebaut (Aufbauten: '+(s2.n3-s0.n3)+')');
ok(s2.ana,'Umriss, Terrasse und Dachrand nicht neu gerechnet');
ok(s2.undo===s0.undo+5,'je Tür/Fenster genau ein Schritt zum Rückgängigmachen ('+(s2.undo-s0.undo)+')');
ok(s2.verl===s0.verl+5,'Änderungsverlauf vollständig ('+(s2.verl-s0.verl)+' Einträge)');
console.log('2. Nach dem Zeichnen');
ok(await ev(()=>CAD.lastSnap===CAD.snap()&&CAD.M.open.every(o=>CAD.lastSnap.includes('"id":"'+o.id+'"'))),'alles gespeichert');
const d3=await ev(()=>{const C=CAD,n=C.tempo.n3,alt=C.tempo.alt3,m=C.model3;return{alt,neu:C.tempo.n3-n,noch:C.tempo.alt3,m:!!m.children.length}});
ok(d3.alt&&d3.neu===1&&!d3.noch&&d3.m,'3D wird beim Hinschauen einmal aufgebaut und ist aktuell '+JSON.stringify(d3));
console.log('3. Rückgängig und Geschosswechsel');
const s3=await stand();await ev(()=>{CAD.sel=null;CAD.setTool('sel')});await p.keyboard.press('Control+z');for(const l of ['EG','OG','AT'])await p.click(`#pbtree [data-pb="l:${l}"]`);const s4=await stand();
ok(s4.open===s3.open-1&&s4.n3===s3.n3&&s4.ana,'ohne 3D und ohne neuen Umriss');
console.log('4. Geändert wird weiterhin gerechnet');
const w=await ev(()=>{const C=CAD,A=C.huelle.ana(),x=C.M.walls.find(w=>w.lv==='AT'&&w.type==='AW36');const a0=A.terr[0].area,n=x.a.slice(),dx=x.b[1]-x.a[1],dy=x.a[0]-x.b[0],L=Math.hypot(dx,dy);for(const w of C.M.walls)if(w.lv==='AT')for(const k of ['a','b'])if(Math.hypot(w[k][0]-n[0],w[k][1]-n[1])<1e-3||Math.hypot(w[k][0]-x.b[0],w[k][1]-x.b[1])<1e-3){if(w===x)continue;w[k]=[w[k][0]+dx/L*.5,w[k][1]+dy/L*.5]}x.a=[x.a[0]+dx/L*.5,x.a[1]+dy/L*.5];x.b=[x.b[0]+dx/L*.5,x.b[1]+dy/L*.5];C.commit();const B=C.huelle.ana();return{neu:A!==B,a0,a1:B.terr[0].area}});
ok(w.neu&&Math.abs(w.a0-w.a1)>1,'Aussenwand 50 cm verschoben: Terrasse neu '+w.a0.toFixed(2)+' → '+w.a1.toFixed(2)+' m²');
await ev(()=>CAD.undo());
console.log('5. Das spätere 3D und die Prüfungen ändern das Modell nicht mehr');
const still=await ev(async()=>{const C=CAD,O=[];const nach=async was=>{const a=C.snap();C.model3;C.huelle.ana();C.checks&&C.checks();await new Promise(r=>setTimeout(r,60));const b=C.snap();if(a!==b){let i=0;while(a[i]===b[i])i++;O.push(was+': '+a.slice(Math.max(0,i-60),i+40)+' ⇒ '+b.slice(Math.max(0,i-60),i+40))}};
 C.setLevel('EG');await nach('Geschoss');C.addWall('EG',[2,2],[2,4],'IW15');C.commit();await nach('Wand');C.undo();await nach('Rückgängig');C.redo();await nach('Wiederholen');C.undo();
 const s={id:C.nid('S'),lv:'EG',a:[6,3],dir:[1,0],w:1,g:.27,hl:{r:true},ph:'n'};C.M.stairs.push(s);C.commit();await nach('Treppe');C.undo();await nach('Treppe zurück');C.redo();await nach('Treppe wieder');C.undo();return O});
ok(!still.length,'nichts wird nachträglich ins Modell geschrieben '+still.join(' | '));
console.log('6. Attika mit Terrasse rundum');
const t=await ev(()=>{const C=CAD;C.setLevel('AT');C.renderPlan();const t=C.huelle.ana().terr.find(t=>t.hi.id==='AT'),g=C.gelP(t),x=C.huelle.terrEx(t);
 const drin=(q,Rs)=>Rs.filter(R=>C.inPoly(q,R)).length%2===1,Q=C.M.walls.filter(w=>w.lv==='AT').map(w=>[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2]);
 const d=C.svg.querySelector('[data-terrpar]');return{ex:!!x,ecken:g.par.map(R=>R.length),frei:Q.every(q=>!drin(q,g.deck)&&!drin(q,g.par)),fl:Math.abs(g.deck.reduce((s,R)=>s+C.polyArea(R),0)-t.area),rule:d&&d.getAttribute('fill-rule'),loch:d&&(d.getAttribute('d').match(/M/g)||[]).length}});
ok(t.ex&&t.ecken.join()==='4,4','Dachrand am schrägen Haus exakt, vier Ecken aussen und innen ('+t.ecken+')');
ok(t.frei,'Belag und Dachrand decken keine Attikawand zu');
ok(t.fl<1,'Belagsfläche wie angeschrieben (Abweichung '+t.fl.toFixed(2)+' m²)');
ok(t.rule==='evenodd'&&t.loch===2,'im Plan mit Loch gezeichnet');
console.log('7. Terrassenrand in Fassade und Schnitt (Christian: «jede Linie exakt, nie gezackt»)');
for(const v of ['ansicht','schnitt']){await ev(v=>__cad.setView(v),v);await p.waitForTimeout(300);
 const r=await ev(()=>{const C=CAD,D=C.elevData(),t=C.huelle.ana().terr.find(t=>t.hi.id==='AT'),n=x=>Math.abs(x-t.zp)<1e-6,f=D.items.filter(i=>i.t==='f'&&n(i.z1)),b=D.items.filter(i=>i.t==='p'&&i.pts&&n(i.pts[0][1])&&Math.abs(i.pts[2][1]-t.zp-(C.krone?C.krone.KRONE.hO+C.krone.KRONE.bl:.025))<1e-6/* Abdeckblech Detail 26 */);return{f:f.length,b:b.length,cut:D.cuts.filter(c=>c.mat==='frame'&&!c.thin&&n(c.z0)).length}});
 ok(r.f>=2&&r.f<=4&&r.b>=2&&r.b<=4,v+': Rand aus ganzen Kanten, keine kurzen Striche ('+r.f+' Flächen, '+r.b+' Bleche)');if(v==='schnitt')ok(r.cut===2,'Schnitt: Blech auf jeder Seite einmal geschnitten ('+r.cut+')')}
if(bad)errs.push(bad+' Prüfungen falsch');console.log('errs',JSON.stringify(errs));await zu()})();
