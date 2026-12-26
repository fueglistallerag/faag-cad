// Fugenplan nach den Regeln vom 26.12.2026 (Christian, mod/fugen.js): Fuge an der Türe unter dem geschlossenen Türblatt (geht beim
// Schwenken mit), Räume bis 15 m² ohne Unterteilung (Grundlagen, einstellbar), grössere an den Raumecken geteilt, auch senkrecht in
// einem Raum mit schräger Wand; Treppenloch ohne Unterlagsboden mit Abschalung am Austritt; Texte liegen nicht übereinander.
const {oeffnen}=require('./hilfe.cjs');
const fehler=[];const ok=(c,m)=>{if(!c){console.log('FEHLER',m);fehler.push(m);process.exitCode=1}else console.log('ok',m)};
(async()=>{const {p,errs,zu}=await oeffnen();const ev=(f,a)=>p.evaluate(f,a);const warte=(f,a)=>p.waitForFunction(f,a,{timeout:15000});
// Treppe frei in den Raum stellen: im Beispielhaus endet sie direkt an einer Wand
await ev(()=>{const C=CAD,st=C.M.stairs.find(s=>s.lv==='EG'),G=C.STX.shape(st),a=G.at(0).c,z=[9.4,2.4];st.a=[st.a[0]+z[0]-a[0],st.a[1]+z[1]-a[1]];C.commit()});
await p.click('[data-pb="fuv:OG"]');await warte(()=>CAD.viewMode==='fu'&&!!document.querySelector('#svg [data-fufl]')&&CAD.FU.levelPlan('OG').ab.length>0);
// 1. Treppenloch im OG
let r=await ev(()=>{const C=CAD,P=C.FU.levelPlan('OG'),st=C.M.stairs.find(s=>s.lv==='EG'),G=C.STX.shape(st),a=G.at(G.tot),L=C.lvOf('OG');
 const segD=(q,s)=>{const d=[s[1][0]-s[0][0],s[1][1]-s[0][1]],l=Math.hypot(...d)||1,t=Math.max(0,Math.min(1,((q[0]-s[0][0])*d[0]+(q[1]-s[0][1])*d[1])/l/l));return Math.hypot(q[0]-s[0][0]-d[0]*t,q[1]-s[0][1]-d[1]*t)};
 const M=G.at(G.tot/2+.5).c,auf=P.R.filter(x=>!x.ohne).some(x=>x.FF.F.some(f=>f.geo.some(pg=>C.inPoly(M,pg[0].slice(0,-1))&&!pg.slice(1).some(h=>C.inPoly(M,h.slice(0,-1))))));
 const mz=[];for(const f of C.HOOKS.mengenRows||[])f((b,t,o,m,u,x,lv)=>{if(/Abschalung/.test(t)&&/OG|Obergeschoss/.test(o))mz.push(m)});
 return{auf,ex:Math.min(...P.ab.filter(s=>s[3]==='treppe').map(s=>segD(a.c,s))),abT:P.abT,w:st.w,t:[...document.querySelectorAll('#svg [data-fuabt="treppe"]')].length,leg:document.querySelector('#svg [data-fulegende]').textContent,mz}});
console.log(JSON.stringify(r));
ok(!r.auf,'im Treppenloch liegt kein Unterlagsboden');
ok(r.ex<.04&&r.abT>=r.w-.05,'Abschalung liegt am Treppenaustritt über die Laufbreite ('+r.abT.toFixed(2)+' m, Abstand '+r.ex.toFixed(3)+')');
ok(r.t>=1&&/Abschalung am freien Rand/.test(r.leg)&&r.mz.length===1&&r.mz[0]>0,'«Abschalung» angeschrieben, in der Legende und mit Länge in den Mengen');
// 2. Türfuge unter dem Blatt, beide Schwenkrichtungen
const tuer=()=>ev(()=>{const C=CAD,P=C.FU.levelPlan('EG');return P.D.filter(d=>d.art==='fuge').map(d=>{const f=d.op.swing==='in'?d.I.d[0]:d.I.d[d.I.d.length-1];return{id:d.op.id,sw:d.op.swing,ab:Math.abs(d.df-f),in:d.df<Math.max(d.I.d[0],d.I.d[d.I.d.length-1])&&d.df>Math.min(d.I.d[0],d.I.d[d.I.d.length-1]),df:d.df}})});
let T=await tuer();ok(T.length>=3&&T.every(t=>Math.abs(t.ab-.02)<1e-6&&t.in),'Türfugen Mitte Türblatt, 2 cm hinter der Wandfläche der Aufschlagseite ('+T.length+')');
const id=T[0].id;await ev(id=>{const o=CAD.M.store.open?CAD.M.store.open.find(q=>q.id===id):CAD.M.open.find(q=>q.id===id);o.swing=o.swing==='in'?'out':'in';CAD.commit()},id);
const T2=(await tuer()).find(t=>t.id===id);ok(Math.abs(T2.ab-.02)<1e-6&&Math.abs(T2.df-T[0].df)>.05,'Türe geschwenkt: die Fuge geht auf die andere Wandseite mit');
// 3. Räume: bis 15 m² ganz, sonst an der Ecke
const form=(P,kl)=>ev(([P,kl])=>{const F=CAD.FU.S();if(kl!=null)F.klein=kl;const x=CAD.FU.testRoom({id:'TT'+Math.random(),lv:'EG',name:'T',poly:P});delete F.klein;return{n:x.FF.F.length,bad:x.FF.F.filter(f=>f.bad.length).length,hin:x.FF.F.filter(f=>f.hin).length,cuts:x.cuts.map(c=>[c.p,c.q])}},[P,kl]);
r=await form([[0,0],[1.2,0],[1.2,7],[0,7]]);ok(r.n===1&&!r.bad&&r.hin===1,'Gang 1.20 × 7.00 m bleibt ganz, das Seitenverhältnis ist nur ein Hinweis');
r=await form([[0,0],[4,0],[4,2],[2,2],[2,4],[0,4]]);ok(r.n===1&&!r.bad,'L-Raum 12 m² bleibt ganz');
r=await form([[0,0],[2.75,0],[2.75,4.95],[0,4.95]]);ok(r.n===1&&!r.bad,'langes Zimmer 13.6 m² bleibt ganz');
r=await form([[0,0],[4,0],[4,2],[2,2],[2,4],[0,4]],8);ok(r.n===2,'mit Vorgabe 8 m² wird derselbe Raum an der Ecke geteilt');
r=await form([[0,0],[5,0],[5,3],[2.5,3],[2.5,6],[0,6]]);ok(r.n===2&&r.cuts.length===1&&r.cuts[0].some(q=>Math.hypot(q[0]-2.5,q[1]-3)<.01),'L-Raum 22.5 m²: eine Fuge ab der einspringenden Ecke');
// schräge Westwand: die Fugen gehen von der Ecke aus, eine davon senkrecht nach oben
r=await form([[0,0],[5.4,0],[5.4,7],[10,7],[10,13],[2.6,13]]);console.log(JSON.stringify(r));
ok(r.n===3&&!r.bad&&r.cuts.every(c=>Math.hypot(c[0][0]-5.4,c[0][1]-7)<.01)&&r.cuts.some(c=>Math.abs(c[1][0]-5.4)<.01&&Math.abs(c[1][1]-13)<.01),'Wohnraum mit schräger Wand: zwei Fugen ab der Raumecke, eine senkrecht zur Gegenwand');
// 4. Grundlagen: Vorgabe ändern, für alle übernehmen
await ev(()=>CAD.grundlagen?CAD.grundlagen.oeffnen():null);const da=await ev(()=>!!document.querySelector('[data-gr="fugk"]'));
if(!da){await p.click('.rbtab:has-text("Grundlagen"),[data-rt="GL"],button:has-text("Grundlagen")').catch(()=>{});await ev(()=>{const b=document.querySelector('[data-grund="open"]');b&&b.click()})}
await warte(()=>!!document.querySelector('[data-gr="fugk"]'));ok(await ev(()=>document.querySelector('[data-gr="fugk"]').value==='15'),'Grundlagen: Vorgabe 15 m²');
await p.fill('[data-gr="fugk"]','10');await p.keyboard.press('Tab');await warte(()=>CAD.M.fugen.klein===10);
await p.click('[data-grb="fugb"]');await warte(()=>CAD.fugKlein()===10&&CAD.M.fugen.klein===undefined);ok(await ev(()=>CAD.FU.klein()===10),'als Bürostandard für alle übernommen');
await ev(()=>{CAD.fugKlein(15);const b=document.querySelector('[data-grb="x"]');b&&b.click()});
// 5. Texte nicht übereinander
await p.click('[data-pb="fuv:EG"]');await warte(()=>CAD.viewMode==='fu'&&!!document.querySelector('#svg [data-fufeld]'));
r=await ev(()=>{const B=[...document.querySelectorAll('#svg [data-fufeld],#svg [data-fuabt],#svg [data-futrt],#svg [data-fuausst],#svg text[data-tx$=":name"]')].map(e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom,e.textContent]});const o=[];B.forEach((a,i)=>B.forEach((b,j)=>{if(j>i&&a[0]+1<b[2]&&b[0]+1<a[2]&&a[1]+2<b[3]&&b[1]+2<a[3])o.push(a[4]+' / '+b[4])}));return{n:B.length,o}});
ok(r.n>=5&&!r.o.length,'keine Texte übereinander ('+r.n+') '+r.o.join('; '));
await p.screenshot({path:'/tmp/335.png'});
console.log(fehler.length?'FEHLER: '+fehler.join(' / '):'errs '+JSON.stringify(errs));await zu()})();
