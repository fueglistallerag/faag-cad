// Test 192 (mod:abrunden, Christian 22.12.2026): Stutzen/Verlängern mehrfach an derselben Wand (links, dann rechts, ohne neu zu wählen),
// Abrunden AB zweier Wände: Radius 0 = Ecke, Radius getippt = tangentialer Bogen, Klick bestimmt das Stück, schräge Winkel, Dämmung aussen.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen();let ok=1;const chk=(c,t)=>{console.log((c?'  ok ':'FEHLER ')+t);if(!c)ok=0};
const A=23*Math.PI/180,P=(x,y)=>[20+x*Math.cos(A)-y*Math.sin(A),10+x*Math.sin(A)+y*Math.cos(A)];
const S=q=>p.evaluate(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const hin=async q=>{const [x,y]=await S(q);await p.mouse.move(x-3,y-3);await p.mouse.move(x,y);await p.waitForTimeout(60);return[x,y]};
const klick=async q=>{const [x,y]=await hin(q);await p.mouse.click(x,y);await p.waitForTimeout(90)};
const neu=(L,c,s=55)=>p.evaluate(([L,c,s])=>{const C=CAD;C.setTool('sel');C.setModel(C.blank());const ids=L.map(([a,b,t])=>C.addWall(C.M.cur,a,b,t).id);C.commit();C.select(null);C.pv.cx=c[0];C.pv.cy=c[1];C.pv.s=s;C.renderPlan();return ids},[L,c,s]);
const W=id=>p.evaluate(id=>{const w=CAD.findAny(id);return w&&{a:w.a,b:w.b}},id);
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const nahP=(a,b,e=1e-6)=>d(a,b)<e;
const st=()=>p.evaluate(()=>({t:CAD.tool,sel:CAD.sel,q:CAD.abrunden.Q&&CAD.abrunden.Q.ids,ans:document.querySelector('#ans').innerText,tag:(document.querySelector('[data-ab="tag"]')||{}).textContent,err:(document.querySelector('[data-ab="err"]')||{}).textContent}));
const taste=async(...k)=>{for(const x of k)await p.keyboard.press(x);await p.waitForTimeout(120)};
const bild=n=>p.screenshot({path:'/tmp/ab-'+n+'.png',clip:{x:200,y:140,width:980,height:680}});

// 1. TR: Innenwand ragt links und rechts über zwei schräge Wände (nicht parallel) hinaus, dritte Wand zum Verlängern
let [w,l,r,z]=await neu([[P(-1,2),P(7,2),'IW15'],[P(0,0),P(0.6,4),'IW15'],[P(6,0),P(5.5,4),'IW15'],[P(8,0),P(8.5,4),'IW15']],P(4,2));
await taste('t','r');chk((await st()).t==='stutzen','TR startet das Werkzeug ohne Auswahl');
await klick(P(3,2));chk((await st()).q[0]===w,'erster Klick wählt die Wand');
await hin(P(0.15,1));chk(await p.evaluate(()=>!!document.querySelector('[data-ab="weg"]')),'Vorschau: rotes Stück fällt weg');await bild('tr-vorschau');
const w0=await W(w);await klick(P(0.15,1));let w1=await W(w);chk(!nahP(w1.a,w0.a)&&nahP(w1.b,w0.b),'links gestutzt');
await klick(P(5.9,1));let w2=await W(w);chk(nahP(w2.a,w1.a)&&!nahP(w2.b,w1.b),'rechts gestutzt, gleiche Wand, ohne neu zu wählen');
const inz=async(q,id)=>{const o=await W(id),n=d(o.a,o.b);return Math.abs((o.b[0]-o.a[0])*(q[1]-o.a[1])-(o.b[1]-o.a[1])*(q[0]-o.a[0]))/n};
chk(await inz(w2.a,l)<1e-7&&await inz(w2.b,r)<1e-7,'beide Enden genau auf den Achsen');
await bild('tr-fertig');
await klick(P(8.1,1));let w3=await W(w);chk(await inz(w3.b,z)<1e-7,'drittes Mal: bis zur weiteren Wand verlängert');
await taste('Enter');let s=await st();chk(s.t==='stutzen'&&!s.q,'Enter: Wand losgelassen, Werkzeug bleibt');
await klick(P(3,2));await taste('Escape');s=await st();chk(s.t==='stutzen'&&!s.q,'Esc einmal: Wand los, Werkzeug bleibt');
await taste('Escape');chk((await st()).t==='sel','Esc zweimal: Werkzeug verlassen');
await taste('Enter');chk((await st()).t==='stutzen','Enter holt es zurück');await taste('Escape');
// gewählte Wand + Symbol in der Minileiste
await taste('Control+z','Control+z','Control+z');await klick(P(3,2));await p.click('#fxbar [data-fx="stutzen"]');await klick(P(5.9,1));await klick(P(0.15,1));w1=await W(w);
chk(await inz(w1.a,l)<1e-7&&await inz(w1.b,r)<1e-7,'Wand zuerst gewählt, dann TR: rechts und links');await taste('Escape','Escape');

// 1b. Zwei Wände mit Shift gewählt, dann TR: direkt zur Ecke (eine ragt über, eine hat eine Lücke), das Werkzeug bleibt, ein Rückgängig-Schritt
{const [a,b]=await neu([[P(0,0),P(6.2,0),'AW36'],[P(5,1),P(6,5),'AW36']],P(4,2));await klick(P(2,0));await p.keyboard.down('Shift');await klick(P(5.5,3));await p.keyboard.up('Shift');
 chk(await p.evaluate(()=>CAD.hl.size)===2,'zwei Wände gewählt');await p.evaluate(()=>CAD.abrunden.setRad(.8));await bild('tr2-vorher');const a0=await W(a),b0=await W(b);await taste('t','r');await bild('tr2');const a1=await W(a),b1=await W(b);let s=await st();
 chk(nahP(a1.b,b1.a)&&nahP(a1.b,P(4.75,0),1e-3)&&nahP(a1.a,a0.a)&&nahP(b1.b,b0.b),'TR mit zwei gewählten Wänden: Ecke');chk(await p.evaluate(()=>!CAD.M.walls.some(w=>w.bg)),'kein Bogen trotz gemerktem Radius');
 chk(s.t==='stutzen'&&!s.q&&/Ecke verbunden/.test(s.ans),'Werkzeug bleibt, Meldung: '+s.ans.slice(0,80));await taste('Escape','Escape');await taste('Control+z');chk(nahP((await W(a)).b,a0.b)&&nahP((await W(b)).a,b0.a),'ein Rückgängig-Schritt');
 const [c,e,z2]=await neu([[P(0,0),P(4,0),'IW15'],[P(0,2),P(4,2),'IW15'],[P(6,-1),P(6,3),'IW15']],P(3,1));await klick(P(2,0));await p.keyboard.down('Shift');await klick(P(2,2));await p.keyboard.up('Shift');await taste('t','r');s=await st();
 chk(s.q&&s.q.length===2,'zwei parallele Wände: warten auf die Zielwand');await klick(P(6,1));chk(nahP((await W(c)).b,P(6,0))&&nahP((await W(e)).b,P(6,2)),'beide bis zur Zielwand verlängert');await taste('Escape','Escape');await p.evaluate(()=>CAD.abrunden.setRad(0))}

// 2. AB Radius 0, Aussenwände 23° mit Winkel 70°: eine ragt über, die andere hat eine Lücke
const v=[Math.cos(70*Math.PI/180),Math.sin(70*Math.PI/180)],R=(t)=>P(5+v[0]*t,v[1]*t);// Schnittpunkt P(5,0)
[w,l]=await neu([[P(0,0),P(6.2,0),'AW36'],[R(1),R(5),'AW36']],P(4,2));
await p.evaluate(()=>CAD.abrunden.setRad(0));await taste('a','b');s=await st();chk(s.t==='runden','AB startet Abrunden');
await hin(P(2,0));s=await st();chk(/^R 0\.00 m/.test(s.tag),'Radius steht am Fadenkreuz: '+s.tag);
await klick(P(2,0));await hin(R(3));await bild('ab0-vorschau');await klick(R(3));
w1=await W(w);w2=await W(l);chk(nahP(w1.b,P(5,0))&&nahP(w2.a,P(5,0)),'Radius 0: gemeinsame Ecke genau am Schnittpunkt');await bild('ab0');
chk((await st()).t==='runden'&&!(await st()).q,'Werkzeug bleibt für die nächsten zwei Wände');
// 3. gleiche Ecke, Radius tippen
await p.keyboard.type('1.5');await hin(P(2,0));s=await st();chk(/^R 1\.5/.test(s.tag),'getippter Radius am Fadenkreuz: '+s.tag);
await klick(P(2,0));await hin(R(3));await bild('ab1-vorschau');await klick(R(3));
const bogen=()=>p.evaluate(([w,l])=>{const C=CAD,B=C.M.walls.filter(x=>x.bg);if(!B.length)return null;const A=B[0].arc,G=C.waende.arcGeo(A),a=C.findAny(w),b=C.findAny(l),u=(x)=>{const L=Math.hypot(x.b[0]-x.a[0],x.b[1]-x.a[1]);return[(x.b[0]-x.a[0])/L,(x.b[1]-x.a[1])/L]};
 const tg=(P,x)=>Math.abs((P[0]-G.Z[0])*u(x)[0]+(P[1]-G.Z[1])*u(x)[1]);C.joints();
 return{n:new Set(B.map(x=>x.bg)).size,R:G.R,g:Math.hypot(A.a[0]-a.b[0],A.a[1]-a.b[1])+Math.hypot(A.b[0]-b.a[0],A.b[1]-b.a[1]),t:tg(a.b,a)+tg(b.a,b),sw:G.sw*180/Math.PI,k:C.J.get(w)[1].kind+C.J.get(l)[0].kind,typ:B[0].type}},[w,l]);
let b=await bogen();chk(b&&Math.abs(b.R-1.5)<1e-6&&b.g<1e-6&&b.t<1e-6,'Bogen R 1.50, schliesst an, tangential: '+JSON.stringify(b));
chk(b&&b.k==='contcont','Schichten laufen Wand–Bogen ohne Querlinie durch');await taste('Escape');await p.mouse.move(300,400);await bild('ab1');
// 4. Radius gemerkt; gleiche Ecke mit anderem Radius ersetzt den Bogen, 0 macht die Ecke wieder scharf
await taste('a','b');await hin(P(1,0));chk(/^R 1\.50/.test((await st()).tag),'Radius bleibt gemerkt');
await p.keyboard.type('80');await taste('Enter');await klick(P(2,0));await klick(R(3));b=await bogen();chk(b&&b.n===1&&Math.abs(b.R-.8)<1e-6,'«80» = 80 cm, Bogen ersetzt');
await p.keyboard.type('0');await klick(P(2,0));await klick(R(3));w1=await W(w);w2=await W(l);chk(!(await bogen())&&nahP(w1.b,P(5,0),1e-5)&&nahP(w2.a,P(5,0),1e-5),'Radius 0: wieder scharfe Ecke');
// 5. Grenzen: zu kleiner und zu grosser Radius melden, nichts geändert
await p.keyboard.type('0.05');await klick(P(2,0));await hin(R(3));chk(/zu klein/.test((await st()).err||''),'zu klein: '+(await st()).err);await klick(R(3));
await p.keyboard.type('30');await p.keyboard.type('m');await hin(R(3.1));chk(/zu gross/.test((await st()).err||''),'zu gross: '+(await st()).err);await taste('Escape','Escape','Escape');chk((await st()).t==='sel'&&!(await bogen()),'nichts geändert, Werkzeug verlassen');
// 6. Klick bestimmt das Stück: Kreuz, oben und links angeklickt
[w,l]=await neu([[P(0,0),P(6,0),'IW15'],[P(3,-2),P(3.8,3),'IW15']],P(3,0));await p.evaluate(()=>CAD.abrunden.setRad(0));
await taste('a','b');await klick(P(1,0));await klick(P(3.64,2));w1=await W(w);w2=await W(l);
chk(nahP(w1.a,P(0,0))&&nahP(w2.b,P(3.8,3))&&nahP(w1.b,w2.a),'Kreuz: die angeklickten Stücke bleiben');await bild('ab-kreuz');
// 7. Dämmung: erste Wand läuft von der Ecke weg (a an der Ecke) – der Bogen trägt die Dämmung auf derselben Seite
[w,l]=await neu([[P(5,0),P(0,0),'AW36'],[R(5),R(0),'AW36']],P(4,2));await p.keyboard.type('');await p.evaluate(()=>CAD.abrunden.setRad(1.2));
await klick(P(2,0));await taste('a','b');await klick(R(3));
const seite=await p.evaluate(([w])=>{const C=CAD,s=C.M.walls.filter(x=>x.bg),a=C.findAny(w),G=C.waende.arcGeo(s[0].arc);C.joints();const I=C.infC.get(w),k=I.ly.findIndex(l=>l[0]==='daemm'),m=(I.d[k]+I.d[k+1])/2;
 const q=C.pt(I,I.L/2,m),in1=(q[0]-I.a[0])*(G.Z[0]-I.a[0])+(q[1]-I.a[1])*(G.Z[1]-I.a[1])-((C.pt(I,I.L/2,0)[0]-I.a[0])*(G.Z[0]-I.a[0])+(C.pt(I,I.L/2,0)[1]-I.a[1])*(G.Z[1]-I.a[1]));
 const S=C.infC.get(s[2].id),r=C.pt(S,S.L/2,m);return{wand:in1<0?'aussen':'innen',bogen:Math.hypot(r[0]-G.Z[0],r[1]-G.Z[1])>G.R?'aussen':'innen'}},[w]);
chk(seite.wand===seite.bogen,'Dämmung im Bogen auf der gleichen Seite wie in der Wand: '+JSON.stringify(seite));await taste('Escape','Escape');await bild('ab-daemm');
// 8. Finden: Knopf im Register Ändern mit Kürzel, Suchfeld
const tt=await p.evaluate(()=>[...document.querySelectorAll('#rb [data-t="runden"],#rb [data-t="stutzen"]')].map(b=>b.title));chk(tt.length===2&&tt.some(t=>/AB/.test(t))&&tt.some(t=>/TR/.test(t)),'Knöpfe mit Kürzel im Tooltip: '+tt.join(' | '));
await p.click('#cmd');await p.keyboard.type('abrunden');await p.waitForTimeout(300);await bild('suche');
await p.keyboard.press('Enter');await p.waitForTimeout(300);chk((await st()).t==='runden','Suchfeld «abrunden» + Enter startet das Werkzeug');
const dop=await p.evaluate(()=>{const z={};for(const c of CAD.kuerzelListe.CMDS)for(const k of c.codes)z[k]=(z[k]||0)+1;return Object.keys(z).filter(k=>z[k]>1)});chk(!dop.length,'kein Kürzel doppelt');
// 9. Der Bogen ist auf dem Plan rund (keine Sehnen): Umrisspunkte liegen auf dem Kreis, bei 1:100/1:50/1:20
for(const sc of [100,50,20]){await p.keyboard.press('Escape');await p.keyboard.press('Escape');const q=await p.evaluate(sc=>{const C=CAD;C.setScale(sc);const w=C.M.walls.find(x=>x.bg),R=C.waende.rund(w),G=R.G;let n=0,mx=0;
  for(const e of document.querySelectorAll('polygon[data-id="'+w.id+'"]')){const P=[...e.points].map(t=>C.S2W(t.x,t.y)),r=P.map(t=>Math.hypot(t[0]-G.Z[0],t[1]-G.Z[1])),h=P.length/2;n=Math.max(n,P.length);
   for(let i=1;i<h;i++){const m=Math.hypot((P[i][0]+P[i-1][0])/2-G.Z[0],(P[i][1]+P[i-1][1])/2-G.Z[1]);mx=Math.max(mx,Math.abs(m-r[0]))}}return{n,mx}},sc);chk(q.n>4&&q.mx<.0005,'1:'+sc+' Bogen rund (Abweichung '+(q.mx*1000).toFixed(2)+' mm)')}
console.log('errs',errs);if(!ok||errs.length)process.exitCode=1;await zu()})();
