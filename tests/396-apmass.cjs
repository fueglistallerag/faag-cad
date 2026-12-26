// Abstandsmasse am Apparat (Christian 26.12.2026): Masslinie beim gewählten WC, Zahl anklicken und eintippen, 45 cm beim Setzen. Erfundenes Bad.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1700,height:1000}});
const ok=(c,t)=>{if(!c)errs.push('FEHLER '+t);console.log(c?'ok ':'FEHLER ',t)};
const bild=()=>p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),P=r.vwBase||r.poly,X=P.map(q=>q[0]),Y=P.map(q=>q[1]);C.M.cur=r.lv;C.viewMode='plan';C.scale=50;C.setTool('sel');C.pv.s=200;C.pv.cx=(Math.min(...X)+Math.max(...X))/2;C.pv.cy=(Math.min(...Y)+Math.max(...Y))/2;C.refresh();return{x1:Math.max(...X),y0:Math.min(...Y),y1:Math.max(...Y)}});
const R=await bild();
const wc=()=>p.evaluate(()=>{const C=CAD,e=C.M.symb.find(s=>s.s==='wc'&&s.neu396);const r=C.badplatz.raum(e);return{id:e.id,vw:!!e.vw,l:C.badplatz.seite(e,-1,r).g,r:C.badplatz.seite(e,1,r).g}});
// WC mit dem Werkzeug nahe der Ecke (an der anderen steht die Vorwand im Weg der Öffnung) setzen: rastet 45 cm ab Wand, Vorwand steht dahinter
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC');C.joints();C.M.symb=C.M.symb.filter(e=>!C.inPoly(e.p,r.vwBase||r.poly));C.commit();C.SYMB.st.sym='wc';C.SYMB.st.rot=0;C.setTool('symbol')});
const s0=await p.evaluate(([x,y])=>{const q=CAD.W2S([x,y]),b=CAD.svg.getBoundingClientRect();return[q[0]+b.left,q[1]+b.top]},[R.x1-.25,R.y1-.3]);
await p.mouse.move(s0[0]-3,s0[1]);await p.mouse.move(...s0);await p.waitForTimeout(150);
ok(await p.evaluate(()=>[...document.querySelectorAll('[data-apmass] text')].some(t=>/^45/.test(t.textContent)&&!t.dataset.tx)),'Mass 45 schon beim Setzen sichtbar');
await p.mouse.click(...s0);await p.waitForTimeout(200);
await p.evaluate(()=>{const C=CAD,r=C.M.rooms.find(q=>q.name==='Dusche/WC'),e=C.M.symb.find(s=>s.s==='wc'&&C.inPoly(s.p,r.vwBase||r.poly));e.neu396=1;C.setTool('sel');C.select(e.id);C.refresh()});
let m=await wc();const nah=m.l<m.r?'l':'r',fern=nah==='l'?'r':'l';ok(Math.abs(m[nah]-.45)<.001&&m.vw,'gesetzt: 45 cm ab Achse, an der Vorwand '+JSON.stringify(m));
// Zahl anklicken und eintippen
const tipp=async(key,v)=>{const b=await p.locator(`[data-tx="${key}"]`).boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(80);await p.keyboard.press('Control+A');await p.keyboard.type(v);await p.keyboard.press('Enter');await p.waitForTimeout(150)};
await tipp(`ab:${m.id}:${nah}`,'52.5');let n=await wc();ok(Math.abs(n[nah]-.525)<.001&&Math.abs(m[nah]+m[fern]-n[nah]-n[fern])<.001&&n.vw,'52.5 getippt, WC rückt der Wand entlang');
await tipp(`ab:${m.id}:${nah}`,'0.38');n=await wc();ok(Math.abs(n[nah]-.38)<.001,'0.38 = 38 cm, erlaubt');
const c=await p.evaluate(()=>{CAD.checks();return CAD.CHK.filter(c=>/neben dem WC/.test(c[1])).map(c=>c[1])});ok(c.length===1&&/38 cm ab Achse, mindestens 40 cm \(üblich 45\), es fehlen 2 cm/.test(c[0]),'unter 40 gemeldet, gleiche Zahl: '+c);
await tipp(`ab:${m.id}:${nah}`,'10');const n2=await wc();ok(Math.abs(n2[nah]-.38)<.001,'10 cm geht nicht, WC bleibt');
await p.keyboard.press('Control+z');await p.waitForTimeout(150);n=await wc();ok(Math.abs(n[nah]-.525)<.001,'ein Rückgängig-Schritt');
// Vorwand: angeschrieben, neben dem WC, ein Klick öffnet das Feld
const v=await p.evaluate(()=>{const C=CAD;C.select(C.M.symb.find(s=>s.neu396).id);C.refresh();const g=document.querySelector('[data-bad3vwm]'),t=g&&g.querySelector('text'),e=C.findAny(C.sel),q=C.SYMB.geoS(e).box.map(C.W2S),x=+t.getAttribute('x'),y=+t.getAttribute('y');return{key:t.dataset.tx,t:t.firstChild.textContent,frei:!C.inPoly([x,y],q)}});
ok(v.t==='Vorwand 15'&&v.frei,'Vorwandtiefe angeschrieben und nicht auf dem WC: '+JSON.stringify(v));
await tipp(v.key,'20');ok(await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(s=>s.neu396);return C.M.walls.find(w=>w.id===e.vw).vw.d===.2}),'Vorwand 20 eingetippt');
// eigene Vorwand endet neben dem WC: das ist keine Wand (falsche Meldung bis 26.12.2026)
ok(await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(s=>s.neu396),r=C.badplatz.raum(e),I=C.info(C.M.walls.find(w=>w.id===e.vw)),b=C.SYMB.geoS(e).box,q=[-1,1].map(s=>C.badplatz.seite(e,s,r).g);return Math.max(...q)>I.L/2+.3}),'Ende der eigenen Vorwand zählt nicht als Wand');
// schräge Seitenwand: Raum gestellt, gemessen an der engsten Stelle, Eintippen trifft genau
const sch=await p.evaluate(()=>{const C=CAD,e=C.M.symb.find(s=>s.neu396),r=C.badplatz.raum(e),alt=r.poly,Y=alt.map(q=>q[1]),X=alt.map(q=>q[0]),y0=Math.min(...Y),x0=Math.min(...X),x1=Math.max(...X);r.poly=alt.map(q=>q[1]<y0+.01?[q[0],q[1]+(x1-q[0])*.2]:q);const s=e2=>C.badplatz.seite(e,e2,r),k=s(-1).g<s(1).g?-1:1,vor=s(k),i=(vor.g+.05);const X0=C.SYMB.symXf(e),ax=[X0([1,0])[0]-X0([0,0])[0],X0([1,0])[1]-X0([0,0])[1]];e.p=[e.p[0]-k*.05*ax[0],e.p[1]-k*.05*ax[1]];const nach=s(k).g;r.poly=alt;return{d:nach-i,y:vor.y}});
ok(Math.abs(sch.d)<1e-6&&sch.y>.4,'schräge Wand: engste Stelle vorne, Verschiebung 1:1 '+JSON.stringify(sch));
console.log('errs',JSON.stringify(errs));await zu();process.exit(errs.length?1:0)})().catch(e=>{console.log('errs ["'+String(e&&e.stack||e).slice(0,500)+'"]');process.exit(1)});
