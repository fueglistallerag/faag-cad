// Mass antippen treibt die Wand (mod/aussenmass.js, Christian 21.12.2026): Gesamtmass der Masskette eintippen,
// Aussenmass der Wand, feste Seite mit Pin (näheres Ende bewegt sich, Pin/F wechselt), Ctrl+Z.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
const nah=(a,b,e=0.0006)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const ev=(f,a)=>p.evaluate(f,a);
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const W=()=>ev(()=>{const o={};for(const w of CAD.M.walls)if(w.lv==='EG')o[w.id]={a:w.a,b:w.b};return o});
 const aussen=id=>ev(id=>{CAD.joints();return CAD.aussenmass.wlVal(CAD.findAny(id),'aussen')},id);
 const box=s=>ev(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},s);
 const tippen=async v=>{await p.waitForFunction(()=>{const i=document.getElementById('txtin');return i.style.display==='block'&&document.activeElement===i});
  await p.keyboard.press('Control+a');await p.keyboard.type(v);await p.waitForTimeout(80);};
 const area=n=>ev(n=>{const r=CAD.M.rooms.find(r=>r.lv==='EG'&&r.name===n);let a=0;const P=r.poly;for(let i=0;i<P.length;i++){const q=P[i],s=P[(i+1)%P.length];a+=q[0]*s[1]-s[0]*q[1]}return Math.abs(a/2)},n);
 await view(5,3.4,50);await p.waitForTimeout(200);
 const W0=await W();const k0=await area('Küche');
 const f4x0=await ev(()=>{const o=CAD.findAny('F4'),w=CAD.findAny(o.wall);return w.a[0]+(w.b[0]-w.a[0])/Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])*o.t});
 /* ---------- 1. Gesamtmass Süd antippen ---------- */
 const gs=await ev(()=>{const T=[...document.querySelectorAll('#svg text')].filter(t=>!t.closest('[data-id]')&&t.textContent.replace(/\s/g,'')==='10.335');
  T.sort((a,b)=>b.getBoundingClientRect().y-a.getBoundingClientRect().y);const r=T[0].getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
 ok(gs,'Gesamtmass Süd 10.33⁵ im Plan');
 await p.mouse.click(gs[0],gs[1]);await p.waitForTimeout(150);
 ok(await ev(()=>!!CAD.aussenmass.ED&&CAD.aussenmass.ED.mi===1),'Klick auf die Masszahl öffnet die Eingabe, rechts bewegt sich (Mitte → rechts)');
 ok(await ev(()=>!!document.querySelector('#svg [data-ampin="0"]')),'Pin am festen Ende (links)');
 await tippen('10.50');
 ok(await ev(()=>!!document.querySelector('#svg [data-amvor]')),'Vorschau der neuen Lage beim Tippen');
 await p.screenshot({path:'/tmp/aussenmass-vorschau.png'});
 await p.keyboard.press('Enter');await p.waitForTimeout(250);
 let W1=await W();
 ok(nah(await aussen('W1'),10.5),'Aussenmass Süd jetzt 10.50 ('+(await aussen('W1'))+')');
 ok(nah(W1.W1.a[0],W0.W1.a[0])&&nah(W1.W4.a[0],0),'Westseite bleibt fest');
 ok(nah(W1.W2.a[0],10.165)&&nah(W1.W1.b[0],W1.W2.a[0])&&nah(W1.W2.b[0],W1.W3.a[0])&&nah(W1.W2.b[1],W1.W3.a[1]),'Ostwand verschoben, Ecken geschlossen');
 const f4x1=await ev(()=>{const o=CAD.findAny('F4'),w=CAD.findAny(o.wall);return w.a[0]+(w.b[0]-w.a[0])/Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])*o.t});
 ok(nah(f4x1,f4x0),'Fenster in der Nordwand behält den Abstand zur festen Seite');
 const k1=await area('Küche');ok(k1>k0+0.5,'Raumfläche Küche nachgeführt '+k0.toFixed(2)+' → '+k1.toFixed(2));
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 W1=await W();ok(nah(W1.W2.a[0],10)&&nah(await aussen('W1'),10.335),'Ctrl+Z holt zurück');
 /* ---------- 2. Pin wechselt die feste Seite ---------- */
 await p.mouse.click(gs[0],gs[1]);await p.waitForTimeout(150);
 const pin=await box('#svg [data-ampin]');await p.mouse.click(pin[0],pin[1]);await p.waitForTimeout(150);
 ok(await ev(()=>CAD.aussenmass.ED&&CAD.aussenmass.ED.mi===0&&!!document.querySelector('#svg [data-ampin="1"]')),'Pin angetippt: jetzt bleibt rechts fest');
 await tippen('10.50');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 W1=await W();ok(nah(W1.W2.a[0],10)&&nah(W1.W4.a[0],-0.165)&&nah(await aussen('W1'),10.5),'Westwand verschoben, Ostwand bleibt');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 /* ---------- 3. Blaues Wandmass: obere Wand wandert, untere bleibt (Bild fixseite) ---------- */
 const clickW=async(id,f)=>{const q=await ev(([id,f])=>{const w=CAD.findAny(id);const P=[w.a[0]+(w.b[0]-w.a[0])*f,w.a[1]+(w.b[1]-w.a[1])*f];const s=CAD.W2S(P),r=CAD.svg.getBoundingClientRect();return[r.x+s[0],r.y+s[1]]},[id,f]);await p.mouse.click(q[0],q[1]);await p.waitForTimeout(200)};
 await clickW('W4',.5);ok(await ev(()=>CAD.sel==='W4'),'Westwand angewählt');
 let wl=await box('#svg [data-ed="wl"]');await p.mouse.click(wl[0],wl[1]);await p.waitForTimeout(150);
 ok(await ev(()=>CAD.aussenmass.ED&&CAD.aussenmass.ED.art==='wl'),'blaues Wandmass öffnet die Eingabe mit Pin');
 const pinY=await ev(()=>{const g=document.querySelector('#svg [data-ampin]');return CAD.S2W(...(g.getAttribute('transform').match(/[-\d.]+/g).map(Number)))[1]});
 ok(Math.abs(pinY)<0.2,'Pin unten (untere Wand bleibt fest) '+pinY+' '+JSON.stringify(await ev(()=>CAD.aussenmass.ED)));
 await tippen('7.655')/* innen ab Wandkante = Achse 7.99 */;await p.keyboard.press('Enter');await p.waitForTimeout(250);
 W1=await W();ok(nah(W1.W1.a[1],0)&&nah(W1.W1.b[1],0),'untere Wand bleibt exakt');
 ok(nah(W1.W3.a[1],7.99)&&nah(W1.W3.b[1],7.99)&&nah(W1.W4.a[1],7.99)&&nah(W1.W2.b[1],7.99),'obere Wand wandert nach unten, Ecken geschlossen');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 await clickW('W4',.5);wl=await box('#svg [data-ed="wl"]');await p.mouse.click(wl[0],wl[1]);await p.waitForTimeout(150);
 await p.keyboard.press('f');await p.waitForTimeout(100);
 ok(await ev(()=>CAD.aussenmass.ED.mi===1),'Taste F wechselt die feste Seite');
 await tippen('7.655')/* innen ab Wandkante = Achse 7.99 */;await p.keyboard.press('Enter');await p.waitForTimeout(250);
 W1=await W();ok(nah(W1.W3.a[1],8)&&nah(W1.W1.a[1],0.01)&&nah(W1.W4.b[1],0.01),'jetzt bleibt oben, untere Wand wandert');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 /* ---------- 4. Hilfsmass zwischen zwei parallelen Wänden, nahe der oberen Wand angetippt ---------- */
 await clickW('W5',.15);ok(await ev(()=>CAD.sel==='W5'),'Innenwand W5 angewählt');
 const hl=await ev(()=>{const L=[...document.querySelectorAll('#svg [data-amhit^="m2:"],#svg [data-amhit^="ed:wg"]')].map(h=>{const a=CAD.S2W(+h.getAttribute('x1'),+h.getAttribute('y1')),b=CAD.S2W(+h.getAttribute('x2'),+h.getAttribute('y2'));return{h,a,b}}).filter(o=>Math.max(o.a[1],o.b[1])>6);
  if(!L.length)return null;const o=L[0],top=o.a[1]>o.b[1]?o.a:o.b,bot=o.a[1]>o.b[1]?o.b:o.a,q=[top[0],top[1]-(top[1]-bot[1])*.15],s=CAD.W2S(q),r=CAD.svg.getBoundingClientRect();return{x:r.x+s[0],y:r.y+s[1],len:top[1]-bot[1]}});
 ok(hl,'Hilfsmass nach oben mit Trefferlinie');
 await p.mouse.click(hl.x,hl.y);await p.waitForTimeout(150);
 const v0=await ev(()=>CAD.aussenmass.ED&&Math.abs(CAD.aussenmass.ED.B[1]-CAD.aussenmass.ED.A[1]));
 ok(v0!=null,'Hilfsmass angetippt: Eingabe offen ('+v0+')');
 const nv=(Math.round(v0*1000)-10)/1000;
 await tippen(nv.toFixed(3));await p.screenshot({path:'/tmp/aussenmass-ergebnis.png'});await p.keyboard.press('Enter');await p.waitForTimeout(250);
 W1=await W();ok(nah(W1.W5.a[1],4.6)&&nah(W1.W5.b[1],4.6),'untere Wand (W5) bleibt exakt');
 ok(nah(W1.W3.a[1],7.99),'obere Wand (W3) wandert um 1 cm');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 await clickW('W5',.15);await p.mouse.click(hl.x,hl.y);await p.waitForTimeout(150);
 const pin2=await box('#svg [data-ampin]');await p.mouse.click(pin2[0],pin2[1]);await p.waitForTimeout(150);
 await tippen(nv.toFixed(3));await p.keyboard.press('Enter');await p.waitForTimeout(250);
 W1=await W();ok(nah(W1.W3.a[1],8)&&nah(W1.W5.a[1],4.61),'Pin angetippt: obere bleibt, untere (W5) wandert');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 /* ---------- 5. Aussenwand: Zusatzmass aussen, Tab wechselt innen/aussen (nie Achse, Christian 26.12.2026) ---------- */
 await clickW('W1',.55);ok(await ev(()=>CAD.sel==='W1'),'Südwand angewählt');
 const am=await ev(()=>{const g=document.querySelector('#svg [data-amed="aussen"]');return g&&g.querySelector('text').textContent});
 ok(am==='aussen 10.33⁵','Zusatzmass aussen mit halbem cm: '+am);
 wl=await box('#svg [data-ed="wl"]');await p.mouse.click(wl[0],wl[1]);await p.waitForTimeout(150);
 const vals=[];for(let i=0;i<3;i++){vals.push(await ev(()=>[CAD.aussenmass.ED.mode,document.getElementById('txtin').value,document.getElementById('amTag').textContent]));await p.keyboard.press('Tab');await p.waitForTimeout(80)}
 ok(vals[0][0]==='innen'&&vals[1][0]==='aussen'&&vals[2][0]==='innen'&&vals[1][1]==='10.33⁵'&&/aussen · Tab/.test(vals[1][2]),'Tab: innen ↔ aussen, nie Achse '+JSON.stringify(vals.map(v=>v.slice(0,2))));
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 const ab=await box('#svg [data-amed="aussen"]');await p.mouse.click(ab[0],ab[1]);await p.waitForTimeout(150);
 ok(await ev(()=>CAD.aussenmass.ED.mode==='aussen'),'Zusatzmass antippen: Eingabe aussen');
 await tippen('1040cm');await p.keyboard.press('Enter');await p.waitForTimeout(250);
 ok(nah(await aussen('W1'),10.4),'Aussenmass 1040cm eingetippt → aussen genau 10.40');
 await p.keyboard.press('Control+z');await p.waitForTimeout(250);
 ok(nah(await aussen('W1'),10.335),'Ctrl+Z');
}catch(e){console.log(String(e.stack||e))}finally{console.log('errs',JSON.stringify(errs));await zu()}})();
