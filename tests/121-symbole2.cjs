// Plansymbole nach Christian (20.12.2026): WC zwei Varianten (Spülkasten gestrichelt in der Vorwand / aufgesetzt), Waschtisch ohne
// gestrichelte Linie, EINE Dusche mit eintippbarer Grösse (Mass antippen, Rechtsklick, Befehl), alte Dusche 120/90 wird umgewandelt,
// Badewanne ohne Rechteck, Küche ohne zweite Linie, Bett mit Duvet-Dreieck, Aussenwasserhahn, Elektro nach Koordinationsplan, Legende.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
const ok=(c,m)=>{if(!c){errs.push('FEHLER: '+m);console.log('FEHLER',m)}else console.log('ok',m)};
const S=async q=>p.evaluate(q=>{const r=document.querySelector('#svg').getBoundingClientRect(),s=window.CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const klick=async (q,alt)=>{const [x,y]=await S(q);await p.mouse.move(x-3,y-3);await p.mouse.move(x,y);if(alt)await p.keyboard.down('Alt');await p.mouse.click(x,y);if(alt)await p.keyboard.up('Alt');await p.waitForTimeout(60)};
const sym=k=>p.evaluate(k=>CAD.M.symb.filter(s=>s.s===k).map(s=>({p:s.p,rot:s.rot||0,w:s.w,d:s.d,id:s.id})),k);
const near=(a,b,t=.01)=>Math.abs(a-b)<t;
const zoom=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
const pal=k=>p.locator(`#topt [data-zsym="${k}"]`);
await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(200);
await zoom(4.95,6.25,140);
// Palette: zweite WC-Variante, nur noch eine Dusche, Elektro nach Koordinationsplan, Legende
ok(await pal('wcsk').count()===1&&await pal('wc').count()===1,'Palette: zwei WC-Varianten');
ok(await pal('dusche').count()===1&&await pal('dusche120').count()===0,'Palette: eine Dusche');
const EL=['steckdose','steckdose2','steckdose3','steckdoseg','steckdose15','schalter','schalter3','schalter6','dimmer','taster','storentaster','storenschalter','sonnerie','lampe','einbau','auslass','wandauslass','wandleuchte','tt','rj45','tv','bodendose','thermostat','verteiler'];
for(const k of EL)ok(await pal(k).count()===1,'Palette Elektro '+k);
ok(await pal('leg_el').count()===1,'Palette Legende Elektro');
// WC (Spülkasten in der Vorwand) an die Ostwand, gestrichelter Spülkasten
await pal('wc').click();await klick([5.7,6.1]);
let w=(await sym('wc'))[0];ok(w&&w.rot===270&&near(w.p[0],5.9275-.345),'WC an Ostwand '+JSON.stringify(w));
ok(await p.evaluate(()=>[...document.querySelectorAll('#svg g[data-sym="wc"] path')].some(x=>x.getAttribute('stroke-dasharray'))),'WC: Spülkasten gestrichelt');
// WC mit Spülkasten daneben
await pal('wcsk').click();await klick([5.7,7.2]);
w=(await sym('wcsk'))[0];ok(w&&w.rot===270&&near(w.p[0],5.9275-.36),'WC mit Spülkasten an Ostwand '+JSON.stringify(w));
ok(await p.evaluate(()=>![...document.querySelectorAll('#svg g[data-sym="wcsk"] path')].some(x=>x.getAttribute('stroke-dasharray'))),'WC mit Spülkasten: nichts gestrichelt');
// Waschtisch an die Nordwand, ohne gestrichelte Linie (auch mit Möbel)
await pal('lavabom').click();await klick([4.6,7.6]);
ok(await p.evaluate(()=>{const g=document.querySelector('#svg g[data-sym="lavabom"]');return g&&![...g.querySelectorAll('path')].some(x=>x.getAttribute('stroke-dasharray'))}),'Waschtisch ohne gestrichelte Linie');
// Dusche an die Westwand in die Ecke
await pal('dusche').click();await klick([4.2,5.1]);
w=(await sym('dusche'))[0];ok(w&&w.rot===90&&near(w.p[0],3.9625+.45)&&near(w.p[1],4.6625+.45),'Dusche in der Ecke '+JSON.stringify(w));
// Glaswand: eine Linie bis ganz nach vorn, kein schmales Rechteck
ok(await p.evaluate(()=>{const e=CAD.M.symb.find(s=>s.s==='dusche'),G=CAD.SYMB.geoS(e);return G.L.some(l=>!l.zu&&!l.thin&&l.pts.length===2)&&!G.L.some(l=>l.zu&&l.pts.length>=4&&Math.min(...[0,1].map(i=>Math.hypot(l.pts[i+1][0]-l.pts[i][0],l.pts[i+1][1]-l.pts[i][1])))<.02)}),'Dusche: Glas als dünne Linie bis vorn');
// Wählen, Mass antippen und eintippen
await p.keyboard.press('Escape');await p.keyboard.press('v');await p.waitForTimeout(100);
await klick([4.4,5.3]);await p.waitForTimeout(150);ok(await p.evaluate(id=>CAD.sel===id,w.id),'Dusche gewählt');
ok(await p.locator('#svg [data-symmass="w"]').count()===1&&await p.locator('#svg [data-symmass="d"]').count()===1,'Masse am Symbol');
{const b=await p.locator('#svg [data-tx^="zs:"][data-tx$=":w"]').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(150)}
ok(await p.locator('#inlEd').isVisible(),'Eingabe für die Breite offen');
await p.keyboard.press('Control+a');await p.keyboard.type('120');await p.keyboard.press('Enter');await p.waitForTimeout(200);
w=(await sym('dusche'))[0];ok(near(w.w,1.2)&&near(w.p[0],3.9625+.45)&&near(w.p[1]-.6,4.6625),'Breite 120 eingetippt, Ecke bleibt '+JSON.stringify(w));
// Tiefe über das Eigenschaftenfeld
ok(await p.locator('#props [data-zk="d"]').count()===1,'Eigenschaften: Tiefe');
// Rechtsklick › Grösse ändern
{const [x,y]=await S([w.p[0]+.2,w.p[1]+.25]);await p.mouse.move(x,y);await p.mouse.click(x,y,{button:'right'});await p.waitForTimeout(200)}
await p.locator('#kxMenu .it',{hasText:'Grösse ändern'}).click();await p.waitForTimeout(150);
await p.fill('#cfFrage input','100×80');await p.click('#cfFrage [data-f="ok"]');await p.waitForTimeout(200);
w=(await sym('dusche'))[0];ok(near(w.w,1)&&near(w.d,.8)&&near(w.p[0],3.9625+.4)&&near(w.p[1],4.6625+.5),'Rechtsklick: 100×80, an der Wand '+JSON.stringify(w));
ok(await p.evaluate(()=>{const e=CAD.M.symb.find(s=>s.s==='dusche'),b=CAD.SYMB.geoS(e).box;const xs=b.map(q=>q[0]),ys=b.map(q=>q[1]);return Math.abs(Math.max(...xs)-Math.min(...xs)-.8)<.005&&Math.abs(Math.max(...ys)-Math.min(...ys)-1)<.005}),'Zeichnung folgt der Grösse');
await p.screenshot({path:'/tmp/cadtest-sym2-bad.png'});
// Befehl
await p.fill('#cmd','grösse 90x90').catch(()=>{});await p.press('#cmd','Enter').catch(()=>{});await p.waitForTimeout(250);
w=(await sym('dusche'))[0];ok(near(w.w,.9)&&near(w.d,.9),'Befehl «grösse 90x90» '+JSON.stringify(w));
// alte Dusche 120/90 wird zur einen Dusche
await p.evaluate(()=>{CAD.M.symb.push({id:CAD.nid('ZS'),lv:CAD.M.cur,s:'dusche120',p:[30,30],rot:0,mir:false});CAD.commit()});await p.waitForTimeout(200);
ok(await p.evaluate(()=>{const e=CAD.M.symb.find(s=>s.p[0]===30);return e&&e.s==='dusche'&&e.w===1.2&&e.d===.9}),'alte Dusche 120/90 umgewandelt');
await p.evaluate(()=>{CAD.M.symb=CAD.M.symb.filter(s=>s.p[0]!==30);CAD.commit()});
// Badewanne ohne Rechteck an der Wand, Küche ohne zweite Linie, Bett mit Duvet-Dreieck, Aussenhahn als Kreis mit Pfeil
const geo=k=>p.evaluate(k=>{const D=CAD.SYMB.SYM[k];return D.draw(D.w,D.d).map(q=>q[0]+(q[0]==='l'?q[1].length+(q[2]?'z':''):''))},k);
ok((await geo('wanne')).filter(x=>x==='r').length===1,'Badewanne: nur Wannenrand als Rechteck '+await geo('wanne'));
ok(!(await p.evaluate(()=>CAD.SYMB.SYM.kueche.draw(2.4,.6).some(q=>q[0]==='l'&&Math.abs(q[1][0][1]-q[1][1][1])<1e-6&&Math.abs(q[1][1][0]-q[1][0][0])>2))),'Küche: keine zweite Linie vorne');
ok((await geo('bett160')).includes('l3z'),'Bett: Duvet-Dreieck');
ok((await geo('ah')).includes('c')&&(await geo('ah')).includes('f'),'Aussenhahn: Kreis und Pfeil');
// Elektro: Steckdose, Schalter, Wandleuchte an der Wand (richten sich aus)
await p.evaluate(()=>{document.activeElement&&document.activeElement.blur();CAD.select(null)});await p.click('header .brand').catch(()=>{});await p.keyboard.press('Escape');await p.keyboard.press('y');await p.waitForTimeout(150);
await pal('steckdose3').click();await klick([4.3,7.0]);
w=(await sym('steckdose3'))[0];ok(w&&near(w.rot,90),'Steckdose 3-fach an der Westwand '+JSON.stringify(w));
await pal('schalter').click();await klick([5.75,5.0]);ok((await sym('schalter')).length===1,'Schalter gesetzt');
await pal('lampe').click();await klick([4.95,6.3]);ok((await sym('lampe')).length===1,'Deckenleuchte gesetzt');
// Legende Elektro: listet genau die verwendeten
await pal('leg_el').click();await klick([7.5,7.5],true);
ok(await p.evaluate(()=>{const t=[...document.querySelectorAll('#svg g[data-sym="leg_el"] text')].map(x=>x.textContent);return t.includes('Legende Elektro')&&t.includes('Steckdose T13, 3-fach')&&t.includes('Schalter (Schema 0)')&&t.includes('Deckenleuchte')&&!t.includes('TV-Steckdose')}),'Legende listet verwendete Elektrosymbole');
await p.evaluate(()=>CAD.select(null));await zoom(5.5,6.25,120);await p.screenshot({path:'/tmp/cadtest-sym2-el.png'});
/* ---------- Übersicht: jedes Symbol setzen (echt klicken, Alt = frei) 1:50 ---------- */
await p.click('[data-s="50"]').catch(()=>{});await p.waitForTimeout(150);
const all=await p.evaluate(()=>Object.entries(CAD.SYMB.SYM).filter(([k,s])=>!k.startsWith('ap_')&&!['pp','velo','leg_el','pv'/* nur auf einem Dach, Test 270 */].includes(k)).map(([k,s])=>[k,s.el?.3:s.w,s.el?.3:s.d]));
const X0=30,Y0=-20;let x=X0,y=Y0,rowH=0;const pos={};
for(const [k,ww,dd] of all){if(x+ww>X0+11){x=X0;y-=rowH+.6;rowH=0}pos[k]=[x+ww/2,y-dd/2];x+=ww+.45;rowH=Math.max(rowH,dd)}
await zoom(X0+3.8,(Y0+y-rowH)/2,Math.min(62,540/(Y0-(y-rowH))));// mod:moebel mehr Symbole (Möbel): Massstab so, dass alle Reihen Platz haben
for(const [k] of all){await pal(k).first().click();const n0=(await sym(k)).length;await klick(pos[k],true);if((await sym(k)).length===n0){await p.waitForTimeout(200);await klick(pos[k],true)}}
const placed=await p.evaluate(ks=>ks.filter(k=>CAD.M.symb.some(s=>s.s===k&&s.p[0]>=29&&s.p[1]<-19)),all.map(a=>a[0]));
ok(placed.length===all.length,'alle Symbole gesetzt '+placed.length+'/'+all.length+' fehlt: '+all.map(a=>a[0]).filter(k=>!placed.includes(k)));
const LD=await p.evaluate(()=>{const G=CAD.symbole2.legGeo({lv:CAD.M.cur,id:'_'});return[G.w,G.d]});const yb=y-rowH;
const fit=async()=>{const bot=Math.min(yb,Y0-LD[1]),wd=11.6+LD[0],sc=Math.min(1000/wd,420/(Y0-bot));await zoom(X0+wd/2+.6,(Y0+bot)/2-30/sc,sc)};await fit();
await pal('leg_el').click();await klick([X0+11.4+LD[0]/2,Y0-LD[1]/2],true);ok((await sym('leg_el')).length===2,'Legende gesetzt');
await p.keyboard.press('Escape');await p.evaluate(()=>CAD.select(null));
// Nahansichten zur Kontrolle
await zoom(X0+3.5,Y0-1.3,190);await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-sym2-nah1.png'});
await zoom(X0+5,pos.steckdose[1]-.2,260);await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-sym2-nah2.png'});
await zoom(X0+8.5,pos.steckdose[1]-.2,260);await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-sym2-nah3.png'});
await zoom(X0+12.6,Y0-2.2,200);await p.waitForTimeout(150);await p.screenshot({path:'/tmp/cadtest-sym2-leg.png'});
await fit();await p.mouse.move(1430,845);await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/symbole2-ergebnis.png'});
// Speichern/Laden
await p.reload();await p.waitForFunction(()=>window.CAD&&CAD.M&&CAD.M.levels);await p.waitForTimeout(600);
ok((await sym('dusche')).some(d=>near(d.w,.9))&&(await sym('wcsk')).length>=1,'nach Neuladen');
console.log('errs',errs);await zu()})();
