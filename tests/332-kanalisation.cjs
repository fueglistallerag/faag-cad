// Test 332 (mod:kanalisation, Christian 26.12.2026): Kanalisationsplan aus dem Modell. Apparate übereinander werden ein Fallstrang,
// die Grundleitung führt unter der Bodenplatte zum Einstiegschacht aussen, Dachwasser im Ring zum eigenen Schacht (Trennsystem).
// Leitungen mit Gefälle, Material und DN, Schacht mit D/E/A/S/H und Ø; Linie von Hand ersetzt das Netz; Mischsystem; Anschluss setzen;
// Planblatt 1:100. Erfundenes Haus, keine Projektdaten.
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});const fehler=[];const ok=(c,t)=>{console.log((c?'    ok ':'FEHLER ')+t);if(!c)fehler.push(t)};
const ev=(f,a)=>p.evaluate(f,a),px=q=>ev(q=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S(q);return[r.left+s[0],r.top+s[1]]},q);
const zu0=()=>ev(()=>{document.querySelectorAll('.sf-dlg,#sfdlg,#opDlg').forEach(x=>x.remove());for(const n of document.querySelectorAll('div'))if(/^Offene Punkte/.test(n.innerText||'')&&n.offsetWidth<700)n.remove()});

// 1) Bad im EG und OG übereinander, Küche im EG für sich
await ev(()=>{const C=CAD,st=C.M.store;st.symb=(st.symb||[]).concat([
 {id:'KS1',s:'wc',lv:'EG',p:[2.0,6.5],r:0},{id:'KS2',s:'lavabo',lv:'EG',p:[2.8,6.6],r:0},
 {id:'KS3',s:'wc',lv:'OG',p:[2.1,6.4],r:0},{id:'KS4',s:'dusche',lv:'OG',p:[3.0,6.9],r:0},{id:'KS5',s:'lavabo',lv:'OG',p:[2.6,7.2],r:0},
 {id:'KS6',s:'kueche',lv:'EG',p:[8.0,2.0],r:0}]);C.commit()});
await zu0();
await p.click('#pbtree [data-pb="ka:plan"]');await p.waitForFunction(()=>!!document.querySelector('#plan [data-kanal]'));await zu0();
await ev(()=>{const C=CAD;C.pv.s*=.6;C.pv.cy-=2;C.renderPlan()});// Platz für den Anschluss vor dem Haus
let q=await ev(()=>{const v=CAD.kanal.rechnen();return{FS:v.Q.FS.map(s=>({n:s.n,du:s.du,dn:s.dn,wc:s.wc})),DW:v.Q.DW.length,sch:v.N.filter(n=>n.sch).map(n=>({art:n.art,H:n.H,dm:n.dm,D:n.D,z:n.z})),GL:v.GL.map(g=>({art:g.art,DN:g.DN})),
 lose:v.E.filter(e=>e.dn===undefined).length,T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent),cur:CAD.M.cur,an:CAD.kanal.offen,on:!!document.querySelector('#pbtree [data-pb="ka:plan"].on')}});
ok(q.an&&q.cur==='EG'&&q.on,'Grundrisse › Kanalisation öffnet das unterste Geschoss mit dem Netz');
ok(q.FS.length===2,'zwei Fallstränge (Bad EG/OG übereinander, Küche): '+q.FS.length);
const bad=q.FS.find(s=>s.wc);ok(bad&&Math.abs(bad.du-(2+0.5+2+0.6+0.5))<1e-6&&bad.dn===100,'Bad: ΣDU 5.6, Fallleitung mit WC DN 100');
ok(q.DW===2,'zwei Fallrohre Dachwasser angeschlossen');
ok(q.lose===0,'alle Leitungen hängen am Netz');
ok(q.sch.length===2&&q.sch.some(s=>s.art==='s')&&q.sch.some(s=>s.art==='r'),'je ein Einstiegschacht Schmutz- und Regenwasser (Trennsystem)');
ok(q.sch.every(s=>Math.abs(s.D-s.z-s.H)<1e-6&&s.H>.8&&(s.dm===.8||s.dm===1)),'Schacht: H = D − S, Ø 80/100 cm');
ok(q.GL.length===2&&q.GL.every(g=>g.DN>=125),'Grundstücksleitungen mind. DN 125 (AG)');
ok(q.T.some(t=>/^2 % PP 1\d\d →$|^← 2 % PP 1\d\d$/.test(t)),'Leitung beschriftet «2 % PP 100 →»');
ok(q.T.some(t=>/^ES \d Konus Ø 60\/(80|100)$/.test(t))&&q.T.some(t=>/^D = /.test(t))&&q.T.some(t=>/^A = S = /.test(t))&&q.T.some(t=>/^H = /.test(t))&&q.T.some(t=>/^E\d? = /.test(t)),'Schachtkasten mit Konus, D, E, A/S, H');
ok(q.T.some(t=>/^FS 1 /.test(t))&&q.T.some(t=>/WC/.test(t)),'Fallstrang mit Apparaten angeschrieben');
ok(q.T.some(t=>t==='WAS')&&q.T.some(t=>t==='WAR-R'),'Leitungsart an der Linie (WAS, WAR-R, SIA 400)');
// 1b) Richtungswechsel 2 × 45°, Abzweig mit 45° in Fliessrichtung (Christian 26.12.2026)
const winkel=()=>ev(()=>{const v=CAD.kanal.rechnen(),N=v.N,d=(e)=>{const a=N[e.up].p,b=N[e.dn].p,L=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/L,(b[1]-a[1])/L]},w=(u,x)=>Math.acos(Math.max(-1,Math.min(1,u[0]*x[0]+u[1]*x[1])))*180/Math.PI;let mx=0,bo=0;
 for(const n of N){if(!n.out||n.sch||n.src.length)continue;const o=d(n.out);for(const e of n.in){if(e.stich)continue;const t=w(d(e),o);mx=Math.max(mx,t)}}for(const e of v.E)if(e.bogen)bo++;return{mx,bo}});
{const w=await winkel();ok(w.mx<=46&&w.bo>0,'Richtungswechsel höchstens 45° je Bogen, Abzweige mit 45°: max '+w.mx.toFixed(1)+'°, Bogen '+w.bo)}
// 1d) kurze Leitungen, wenig Bögen (Christian 26.12.2026): Schmutzwasser gerade in die Hauptleitung, keine Ecken; Rohr in wahrer Breite; Form fürs Messen
{const q=await ev(()=>{const v=CAD.kanal.rechnen(),s=v.E.filter(e=>e.art==='s'),r=[...document.querySelectorAll('#plan [data-karohr="100"]')].map(l=>+l.getAttribute('stroke-width')),f=CAD.kanal.formen();
 let lg=0;for(const e of s)lg+=Math.hypot(v.N[e.a].p[0]-v.N[e.b].p[0],v.N[e.a].p[1]-v.N[e.b].p[1]);return{bo:s.filter(e=>e.bogen).length,lose:s.filter(e=>e.dn===undefined).length,r,soll:.1*CAD.pv.s,lw:+CAD.lw(.5),f:f&&{k:f.kanten.length,kr:f.kreise.length,e:v.E.filter(e=>!e.red&&Math.hypot(v.N[e.a].p[0]-v.N[e.b].p[0],v.N[e.a].p[1]-v.N[e.b].p[1])>1e-6).length},lg}});
 ok(q.bo===0&&q.lose===0,'Schmutzwasser ohne Ecken, alles hängt: Bogen '+q.bo+', Länge '+q.lg.toFixed(1)+' m');
 ok(q.r.length&&q.r.every(w=>Math.abs(w-Math.max(q.soll,q.lw))<.05),'DN 100 gezeichnet 10 cm breit: '+q.r[0]+' px, soll '+Math.max(q.soll,q.lw).toFixed(2));
 ok(q.f&&q.f.k===2*q.f.e&&q.f.kr>=2,'C.kanal.formen(): Rohrkanten und Kreise '+JSON.stringify(q.f))}
// 1e) Textkästen nicht über Leitungen
{const n=await ev(()=>{const R=[...document.querySelectorAll('#plan [data-kafs] rect')].map(r=>({x:+r.getAttribute('x'),y:+r.getAttribute('y'),w:+r.getAttribute('width'),h:+r.getAttribute('height')}));let n=0;
 for(const l of document.querySelectorAll('#plan [data-karohr]')){const a=[+l.getAttribute('x1'),+l.getAttribute('y1')],b=[+l.getAttribute('x2'),+l.getAttribute('y2')];for(let t=0;t<=1;t+=.05){const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;if(R.some(r=>x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h)){n++;break}}}return{n,k:R.length}});
 ok(n.k>0&&n.n===0,'Kästen der Fallstränge liegen frei, über keiner Leitung: '+JSON.stringify(n))}
// 1f) Regel: Regenwasser nie durch den Schmutzwasserschacht (Trennsystem), Kreuzungen mit Höhenunterschied
{const q=await ev(()=>{const v=CAD.kanal.rechnen(),es=v.N.filter(n=>n.sch==='ES'&&n.art==='s');let mn=99;for(const e of v.E){if(e.art!=='r'||e.red)continue;const a=v.N[e.a].p,b=v.N[e.b].p,d=[b[0]-a[0],b[1]-a[1]],L2=d[0]*d[0]+d[1]*d[1]||1e-12;
 for(const n of es){const t=Math.max(0,Math.min(1,((n.p[0]-a[0])*d[0]+(n.p[1]-a[1])*d[1])/L2));mn=Math.min(mn,Math.hypot(n.p[0]-a[0]-d[0]*t,n.p[1]-a[1]-d[1]*t)-(n.dm||.8)/2)}}
 return{mn,es:es.length,kr:[...document.querySelectorAll('#plan [data-kakreuz] text')].map(t=>t.textContent)}});
 ok(q.es>0&&q.mn>=.25,'Regenwasser mit Abstand am Schmutzwasserschacht vorbei: '+q.mn.toFixed(2)+' m ab Schachtwand'+(q.kr.length?', '+q.kr.join(', '):''))}
// 1c) Fallstrang in der Vorwand der Nasszelle
{const q=await ev(()=>{const C=CAD,wc=C.M.symb.find(e=>e.id==='KS1');let b=null;for(const w of C.M.walls){if(w.lv!=='EG'||!w.a||!w.b)continue;const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]],L=Math.hypot(...d),t=Math.max(0,Math.min(1,((wc.p[0]-w.a[0])*d[0]+(wc.p[1]-w.a[1])*d[1])/(L*L))),e=Math.hypot(wc.p[0]-w.a[0]-d[0]*t,wc.p[1]-w.a[1]-d[1]*t);if(!b||e<b.e)b={e,w}}
 wc.p=[2.0,7.45];const vw=C.bad3.vorwandAn(b.w,wc.p);C.select(null);C.commit();const v=C.kanal.rechnen(),s=v.Q.FS.find(s=>s.wc),w=C.M.walls.find(x=>x.vw&&x.id===(vw&&vw.id))||C.M.walls.find(x=>x.vw),d=[w.b[0]-w.a[0],w.b[1]-w.a[1]],L=Math.hypot(...d),e=Math.abs(((s.p[0]-w.a[0])*d[1]-(s.p[1]-w.a[1])*d[0])/L);return{vw:s.vw,e,lose:v.E.filter(e=>e.dn===undefined).length}});
ok(q.vw&&q.e<.01&&q.lose===0,'Fallstrang in der Vorwand (Achse '+(q.e*100).toFixed(1)+' cm), Netz hängt')}
ok(q.T.some(t=>/Lage und Tiefe offen/.test(t)),'Anschluss ohne Angabe rot «offen»');
ok(await ev(()=>document.querySelectorAll('#plan [data-kamass]').length>0),'Fallstränge zur Wand vermasst');

// 2) Anschluss setzen mit der Maus
await p.click('[data-kabtn="anschl"]');const A=await px([5,-2.5]);await p.mouse.click(A[0],A[1]);
q=await ev(()=>({a:CAD.M.kanal&&CAD.M.kanal.anschl,T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent)}));
ok(q.a&&Math.hypot(q.a[0]-5,q.a[1]+2.5)<.3&&!q.T.some(t=>/Lage und Tiefe offen/.test(t)),'Anschluss gesetzt, nicht mehr «offen»');
// Anschluss Gemeindekanalisation lässt sich nicht ziehen (fix)
{const a0=await ev(()=>CAD.M.kanal.anschl.slice()),a=await px(a0),b=await px([a0[0]+2,a0[1]-1]);await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move(b[0],b[1]);await p.mouse.up();
 const a1=await ev(()=>CAD.M.kanal.anschl);ok(Math.hypot(a1[0]-a0[0],a1[1]-a0[1])<1e-6,'Anschluss Gemeindekanalisation fix (nicht verschiebbar)')}

// 3) Mischsystem: Regen erst im Schacht aussen zum Schmutzwasser
await p.selectOption('[data-kaset="sys"]','misch');
q=await ev(()=>{const v=CAD.kanal.rechnen();return{GL:v.GL.map(g=>g.art),sch:v.N.filter(n=>n.sch||n.Ezu).length,ezu:v.N.some(n=>n.Ezu)}});
ok(q.GL.length===1&&q.GL[0]==='m'&&q.ezu,'Mischsystem: eine Grundstücksleitung, Regenwasser im Schacht Schmutzwasser '+JSON.stringify(q));
await p.selectOption('[data-kaset="sys"]','trenn');

// 4) Linie von Hand (Werkzeug Kanalleitung): ersetzt das automatische Netz Schmutzwasser
ok(await ev(()=>{const b=document.querySelector('#rb [data-t="kanal"]');return!!b}),'Werkzeug «Kanalleitung» in der Leiste (Register Beschriften)');
await p.click('[data-kabtn="zs"]');await p.waitForFunction(()=>CAD.tool==='kanal'&&CAD.kanal.KA.art==='s');
const fs=await ev(()=>CAD.kanal.rechnen().Q.FS.map(s=>s.p));
const P=[fs[0],[fs[0][0],1.0],[5,1.0],[5,-1.2]];for(let i=0;i<P.length;i++){const c=await px(P[i]);if(i<P.length-1)await p.mouse.click(c[0],c[1]);else await p.mouse.dblclick(c[0],c[1])}
q=await ev(()=>{const v=CAD.kanal.rechnen();return{lt:(CAD.M.kanal.lt||[]).length,hand:v.E.filter(e=>e.art==='s'&&e.hand).length,lose:v.E.filter(e=>e.dn===undefined).length,sch:v.N.filter(n=>n.sch&&n.art==='s').length}});
ok(q.lt===1&&q.hand>=3,'Linie von Hand gespeichert und gerechnet '+JSON.stringify(q));
ok(q.lose===0&&q.sch===1,'Küche hängt sich an die Linie, Schacht am Ende aussen');
await p.keyboard.press('Escape');await p.waitForTimeout(100);
await p.click('[data-kabtn="handweg"]');ok(await ev(()=>!(CAD.M.kanal.lt||[]).length),'Linien von Hand gelöscht: wieder automatisch');

// 4b) Je Projekt anpassbar (Christian 26.12.2026 «nicht einen Standard»): Abstand Schacht, Schacht ziehen, Sohle bestehende Leitung
const es=()=>ev(()=>{const v=CAD.kanal.rechnen(),n=v.N.find(n=>n.sch&&n.art==='s'),F=v.F;let e=1e9;for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length],d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d),t=Math.max(0,Math.min(1,((n.p[0]-a[0])*d[0]+(n.p[1]-a[1])*d[1])/(L*L)));e=Math.min(e,Math.hypot(n.p[0]-a[0]-d[0]*t,n.p[1]-a[1]-d[1]*t))}return{p:n.p,f:e,z:n.z,H:n.H}});
let s0=await es();ok(Math.abs(s0.f-1)<.05,'Schacht 1.00 m vor der Fassade (Startwert): '+s0.f.toFixed(2));
await p.fill('[data-kaset="abst"]','1.8');await p.press('[data-kaset="abst"]','Tab');let s1=await es();ok(Math.abs(s1.f-1.8)<.05,'Feld «Schacht vor Fassade» 1.80 m: '+s1.f.toFixed(2));
{const a=await px(s1.p),b=await px([s1.p[0]+1.5,s1.p[1]-.8]);await p.mouse.move(a[0]+40,a[1]+40);await p.mouse.move(a[0],a[1]);
 {const h=await ev(()=>({hl:!!document.querySelector('#plan [data-kahl="es"]'),cur:CAD.svg.style.cursor,T:[...document.querySelectorAll('#plan text')].some(t=>/Schacht ziehen/.test(t.textContent))}));ok(h.hl&&h.cur==='move'&&h.T,'Schacht beim Überfahren blau hervorgehoben, Zeiger «verschieben»')}
await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2);await p.mouse.move(b[0],b[1]);await p.mouse.up()}
s1=await es();q=await ev(()=>CAD.M.kanal.es);ok(q&&Math.hypot(s1.p[0]-q[0],s1.p[1]-q[1])<.01&&Math.hypot(s1.p[0]-(s0.p[0]),s1.p[1]-s0.p[1])>.5,'Schacht mit der Maus gezogen, Netz folgt');
ok(await ev(()=>CAD.kanal.rechnen().E.every(e=>e.dn!==undefined)),'nach dem Ziehen hängt alles am Netz');
{const b=await px([s1.p[0]+4,s1.p[1]+4]);await p.mouse.move(b[0],b[1]);ok(await ev(()=>!!document.querySelector('#plan [data-kahl="es"]')),'angeklickter Schacht bleibt hervorgehoben')}
const ref=await ev(()=>CAD.GEL.G().ref);
// bestehende Leitung tiefer: steilere Grundstücksleitung bis zur Sohle
await p.fill('[data-kaset="zA"]',String((ref+s1.z-1.0).toFixed(2)));await p.press('[data-kaset="zA"]','Tab');
q=await ev(()=>{const v=CAD.kanal.rechnen(),g=v.GL.find(g=>g.art==='s');return{gef:g.gef,z1:g.z1,zA:g.zA,z0:g.z0,L:g.L,T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent)}});
ok(Math.abs(q.z1-q.zA)<1e-6&&Math.abs(q.gef-Math.round((q.z0-q.zA)/q.L*1000)/10)<1e-6&&q.gef>2,'Sohle bestehend tiefer: Gefälle Grundstücksleitung '+q.gef+' % bis zur Sohle');
ok(q.T.some(t=>/^Sohle bestehend = /.test(t)),'Anschluss: «Sohle bestehend» angeschrieben');
// bestehende Leitung höher: Netz wird angehoben, Schacht weniger tief
await p.fill('[data-kaset="zA"]',String((ref+s1.z+.3).toFixed(2)));await p.press('[data-kaset="zA"]','Tab');let s2=await es();
q=await ev(()=>{const g=CAD.kanal.rechnen().GL.find(g=>g.art==='s');return{gef:g.gef,hoch:g.hoch}});
ok(q.gef===2&&q.hoch>.3&&s2.z>s1.z+.3&&s2.H<s1.H,'Sohle bestehend höher: Netz '+(q.hoch||0).toFixed(2)+' m angehoben, Grundstücksleitung 2 %');
// zu hoch: Hebeanlage
await p.fill('[data-kaset="zA"]',String((ref+.2).toFixed(2)));await p.press('[data-kaset="zA"]','Tab');
ok(await ev(()=>CAD.kanal.rechnen().W.some(w=>w[0]==='f'&&/Hebeanlage/.test(w[1]))),'Leitung höher als der Boden: Fehler «Hebeanlage»');
await p.fill('[data-kaset="zA"]','');await p.press('[data-kaset="zA"]','Tab');await p.click('[data-kabtn="esweg"]');
ok(await ev(()=>!CAD.M.kanal.es&&CAD.M.kanal.zA==null),'Sohle leer und «Schacht wieder automatisch»');

// 5) Planblatt 1:100
// 4c) Bestehende Gemeindeleitung als Linie (nur aus Eingabe), Anschluss daran
await zu0();if(await p.$('[data-kabtn="anschlweg"]'))await p.click('[data-kabtn="anschlweg"]');
await p.click('[data-kabtn="gem"]');{const a=await px([-1,-4]),b=await px([11,-4]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(450);await p.mouse.click(b[0],b[1]);await p.mouse.click(b[0],b[1])}// Doppelklick beendet
q=await ev(()=>{const v=CAD.kanal.rechnen();return{g:CAD.M.kanal.gem,aq:v.X.Aq,off:v.X.offen,T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent),L:document.querySelectorAll('#plan [data-kagem] line').length,tool:CAD.tool+'/'+CAD.kanal.KA.art+'/'+JSON.stringify(CAD.kanal.KA.draw)}});
ok(q.g&&q.g.P.length===2&&Math.abs(q.aq[1]+4)<.02&&!q.off&&q.L===2,'Gemeindeleitung gezeichnet (Doppellinie), Anschluss liegt darauf '+JSON.stringify({g:q.g,aq:q.aq,L:q.L,tool:q.tool}));
ok(q.T.some(t=>t==='bestehende Kanalisation Ø offen'),'Ø der Gemeindeleitung ohne Eingabe «offen»');
await p.fill('[data-kaset="gemdn"]','400');await p.press('[data-kaset="gemdn"]','Tab');
ok(await ev(()=>[...document.querySelectorAll('#plan [data-kanal] text')].some(t=>t.textContent==='bestehende Kanalisation Ø 400')),'Ø 400 angeschrieben');
// 4d) Fallstrang genau auf einer Ecke einer Linie von Hand: trotzdem 2 × 45°
q=await ev(()=>{const C=CAD,v=C.kanal.rechnen(),f=v.Q.FS.find(s=>!s.wc),es=v.X.ES;C.M.kanal.lt=[{id:'KLe',art:'s',P:[[f.p[0],f.p[1]+3],f.p,[es[0],f.p[1]],es]}];C.commit();const w=C.kanal.rechnen();const r={st:w.E.filter(e=>e.stich).length,lose:w.E.filter(e=>e.dn===undefined).length};C.M.kanal.lt=[];C.commit();return r});
ok(q.st>=1&&q.lose===0,'Fallstrang auf der Ecke: Bogen, Strang in der Bogenmitte '+JSON.stringify(q));
// 4e) Werkleitungen aus der Planauskunft nachzeichnen (Christian 26.12.2026), Farben SIA GEO405, ohne Eingabe «offen»
await zu0();q=await ev(()=>[...document.querySelectorAll('#plan [data-kalegende] text')].map(t=>t.textContent));
ok(['Wasser','Elektra','Swisscom','UPC'].every(m=>q.includes(m+': Lage offen (Planauskunft fehlt)')),'Werkleitungen ohne Planauskunft rot «offen»');
await p.click('[data-kawl="wasser"]');{const a=await px([12,-3]),b=await px([12,6]);await p.mouse.click(a[0],a[1]);await p.waitForTimeout(450);await p.mouse.click(b[0],b[1]);await p.mouse.click(b[0],b[1])}
q=await ev(()=>({wl:CAD.M.kanal.wl,g:[...document.querySelectorAll('#plan [data-kawlg="wasser"] line')].map(l=>l.getAttribute('stroke')),T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent)}));
ok(q.wl&&q.wl.length===1&&q.wl[0].med==='wasser'&&q.g.length&&q.g.every(c=>c==='#0000ff')&&q.T.includes('Wasser bestehend')&&q.T.includes('Wasser: bestehend')&&q.T.includes('Elektra: Lage offen (Planauskunft fehlt)'),'Wasserleitung nachgezeichnet: blau, angeschrieben, Legende');
await p.fill('[data-kawldn]','50');await p.press('[data-kawldn]','Tab');ok(await ev(()=>[...document.querySelectorAll('#plan [data-kanal] text')].some(t=>t.textContent==='Wasser bestehend Ø 50')),'Ø der Werkleitung angeschrieben');
await p.click('[data-kawlweg]');ok(await ev(()=>!(CAD.M.kanal.wl||[]).length),'Werkleitung gelöscht');
// 4f) «Planauskunft laden»: Bild mit World-Datei (.pgw) lagerichtig in LV95 (geoag.ch liefert PNG + PGW)
{const fs=require('fs'),os=require('os'),path=require('path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'t332-'));
 fs.writeFileSync(path.join(dir,'plan.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mNk+M9Qz0AEYBxVSF+FAP5FDvcfRYWgAAAAAElFTkSuQmCC','base64'));
 fs.writeFileSync(path.join(dir,'plan.pgw'),'0.5\n0\n0\n-0.5\n2600010.25\n1199995.25\n');
 await ev(()=>{const g=CAD.GEL.G();g.o=[2600000,1200000];g.rot=0});await p.click('[data-kabtn="wlpdf"]');await p.waitForSelector('#ul_file',{state:'attached'});
 await p.setInputFiles('#ul_file',[path.join(dir,'plan.png'),path.join(dir,'plan.pgw')]);await p.waitForFunction(()=>Object.values(UNTERLAGE.UL).flat().some(u=>u.name==='plan.png'),null,{timeout:15000});
 q=await ev(()=>{const u=Object.values(UNTERLAGE.UL).flat().find(u=>u.name==='plan.png');return{s:u.s,t:u.t,r:u.r,geo:u.geo}});
 ok(Math.abs(q.s-.5)<1e-9&&Math.abs(q.t[0]-10)<1e-6&&Math.abs(q.t[1]+4.5)<1e-6&&q.r===0&&q.geo&&q.geo.welt,'Planauskunft mit World-Datei lagerichtig gesetzt '+JSON.stringify(q));
// 4g) Werkleitungen aus DXF in LV95 direkt übernehmen (Swisscom-Netzauskunft): nur was im DXF steht
 await p.click('#pbtree [data-pb="ka:plan"]');await p.waitForFunction(()=>!!document.querySelector('[data-kapanel]'));await zu0();
 fs.writeFileSync(path.join(dir,'netz_2026-12-26.dxf'),['0','SECTION','2','ENTITIES','0','LWPOLYLINE','8','SCZ161U-MLU1','90','2','10','2600002','20','1199996','10','2600012','20','1199996','0','CIRCLE','8','SCZ162N-MSU0','10','2600005','20','1199997','40','0.3','0','TEXT','8','SCZ161U-T---','10','2600006','20','1199996.5','40','0.36','1','2 x K100','50','0','0','ENDSEC','0','EOF'].join('\n'));
 await p.selectOption('[data-kawlmed]','swisscom');await p.click('[data-kabtn="wldxf"]');await p.setInputFiles('#ka_wldxf',path.join(dir,'netz_2026-12-26.dxf'));await p.waitForFunction(()=>(CAD.M.kanal.wl||[]).some(w=>w.imp));
 q=await ev(()=>{const W=CAD.M.kanal.wl.filter(w=>w.imp);return{n:W.length,l:W.find(w=>!w.k),c:W.find(w=>w.k==='k'),t:W.find(w=>w.k==='t'),T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent)}});
 ok(q.n===3&&q.l.med==='swisscom'&&q.l.st==='best'&&Math.abs(q.l.P[0][0]-2)<1e-6&&Math.abs(q.l.P[0][1]+4)<1e-6&&q.c.p[0]===5&&q.t.t==='2 x K100'&&q.T.includes('2 x K100')&&q.T.includes('Swisscom: bestehend')&&q.l.datum==='2026-12-26','Swisscom-DXF übernommen: Linie, Schacht, Text lagerichtig '+JSON.stringify({n:q.n}));
 await p.click('[data-kawlimpweg]');ok(await ev(()=>!(CAD.M.kanal.wl||[]).some(w=>w.imp)),'DXF-Übernahme gelöscht');
 await ev(()=>{const g=CAD.GEL.G();g.o=null});await p.click('#pbtree [data-pb="ka:plan"]');await p.waitForFunction(()=>!!document.querySelector('[data-kapanel]'));await zu0()}
ok(await ev(()=>(CAD.HOOKS.vpx||[]).some(x=>x.k==='ka'&&x.list().length)),'Ansicht «Kanalisationsplan» fürs Planblatt');
await p.click('[data-kabtn="blatt"]');await p.waitForFunction(()=>CAD.viewMode==='layout');await p.waitForTimeout(600);
q=await ev(()=>{const S=CAD.shCur();return{n:S&&S.name,vp:S&&S.vps.map(v=>v.v+'@'+v.sc),k:!!document.querySelector('#plan [data-kanal], svg [data-kanal]')}});
ok(q.n==='Kanalisationsplan'&&q.vp.includes('ka:plan@100'),'Planblatt Kanalisationsplan 1:100: '+JSON.stringify(q.vp));
ok(q.k,'Netz auf dem Blatt gezeichnet');

// 9) Küchenzeile/Insel: Ablauf nur bei Spüle/Geschirrspüler (C.insel.ablauf), Insel im Boden an der Spüle (Ersatz, falls mod:insel fehlt)
{const q=await ev(()=>{const C=CAD,alt=C.insel,altK=C.moebel&&C.moebel.isK,k=C.M.symb.find(e=>e.id==='KS6');C.M.kanal={};
  C.insel=Object.assign({},alt||{},{ablauf:e=>e.id==='KS6'?[{art:'spuele',p:[8.4,2.3]},{art:'geschirrspueler',p:[9.0,2.3]}]:[]});k.s='herdinsel';
  const v1=C.kanal.rechnen(),f1=v1.Q.FS.find(s=>s.cnt.ku||s.cnt.gs);
  C.insel=Object.assign({},alt||{},{ablauf:()=>[]});C.moebel=C.moebel||{};C.moebel.isK=e=>e.id==='KS6';C.M.symb.push({id:'TMP',s:'wc',lv:'EG',p:[99,99],ab:1});C.M.symb.pop();C.commit();
  const v2=C.kanal.rechnen(),f2=v2&&v2.Q.FS.find(s=>s.cnt.ku||s.cnt.gs);k.s='kueche';C.insel=alt;if(altK)C.moebel.isK=altK;else delete C.moebel.isK;C.commit();
  return{f1:f1&&{p:f1.p,ku:f1.cnt.ku,gs:f1.cnt.gs,du:f1.du},f2:!!f2}});
 ok(q.f1&&q.f1.ku===1&&q.f1.gs===1&&Math.abs(q.f1.du-1.6)<1e-6&&Math.abs(q.f1.p[0]-8.4)<.01&&Math.abs(q.f1.p[1]-2.3)<.01,'Insel mit Spüle und Geschirrspüler: Ablauf im Boden an der Spüle, ΣDU 1.6: '+JSON.stringify(q.f1));
 ok(!q.f2,'Küche ohne Wasseranschluss: kein Ablauf')}

// 10) Leitungen im Plan bearbeiten: Punkt am automatischen Netz ziehen übernimmt es, Leitung anklicken wählt, Entf löscht
{await ev(()=>{CAD.M.kanal={};CAD.commit();CAD.setTool&&CAD.setTool('sel')});await p.click('#pbtree [data-pb="ka:plan"]');await p.waitForFunction(()=>!!document.querySelector('#plan [data-kanal]'));await zu0();
 const n0=await ev(()=>{const v=CAD.kanal.rechnen(),n=v.N.find((n,i)=>!n.src.length&&!n.sch&&!n.leer&&v.E.some(e=>!e.red&&e.dn!==undefined&&(e.a===i||e.b===i)));return n.p});
 const a=await px(n0),b=await px([n0[0]+.6,n0[1]+.4]);await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2);await p.mouse.move(b[0],b[1]);await p.mouse.up();
 let q=await ev(n0=>{const lt=CAD.M.kanal.lt||[];return{n:lt.length,hit:lt.some(l=>l.P.some(x=>Math.hypot(x[0]-n0[0]-.6,x[1]-n0[1]-.4)<.05)),alt:lt.some(l=>l.P.some(x=>Math.hypot(x[0]-n0[0],x[1]-n0[1])<.01)),lose:CAD.kanal.rechnen().E.filter(e=>e.dn===undefined).length}},n0);
 ok(q.n>0&&q.hit&&!q.alt&&q.lose===0,'Punkt am automatischen Netz gezogen: Netz übernommen, Punkt samt Anschlüssen verschoben '+JSON.stringify(q));
 const l=await ev(()=>{const L=CAD.M.kanal.lt.find(l=>Math.hypot(l.P[1][0]-l.P[0][0],l.P[1][1]-l.P[0][1])>1.5);return{id:L.id,m:[(L.P[0][0]+L.P[1][0])/2,(L.P[0][1]+L.P[1][1])/2]}});
 const m=await px(l.m);await p.mouse.click(m[0],m[1]);q=await ev(()=>({sel:CAD.kanal.KA.lsel,hl:!!document.querySelector('#plan [data-kalsel]')}));ok(q.sel===l.id&&q.hl,'Leitung angeklickt: gewählt und blau');
 await p.keyboard.press('Delete');q=await ev(id=>({weg:!CAD.M.kanal.lt.some(x=>x.id===id)}),l.id);ok(q.weg,'Entf löscht die gewählte Leitung');
 q=await ev(()=>{const b=[...document.querySelectorAll('[data-kapanel] .btns')][0];return b&&[...b.querySelectorAll('button')].map(x=>x.textContent)});ok(q&&q[0]==='Leitung Schmutzwasser','«Leitung Schmutzwasser/Regenwasser» zuoberst im Kanalisationsfeld: '+JSON.stringify(q))}

// 8) Regel: Fallleitung aus dem Teil ohne Keller an der Kellerwand, nie frei im Raum
{await ev(()=>{const C=CAD,st=C.M.store;(st.levels||C.M.levels).push({id:'UG',name:'Untergeschoss',z:-2.8,h:2.8});(st.rooms||C.M.rooms).push({id:'RKT',lv:'UG',name:'Keller',nutz:'Keller',poly:[[4,-1],[13,-1],[13,4.5],[4,4.5]]});C.M.kanal={};C.commit();if(CAD.kanal.offen)CAD.renderPlan()});
 const q=await ev(()=>{const v=CAD.kanal.rechnen(),R=[[4,-1],[13,-1],[13,4.5],[4,4.5]],rand=p=>{let m=9;for(let i=0;i<4;i++){const a=R[i],b=R[(i+1)%4],d=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(d[0]*d[0]+d[1]*d[1])));m=Math.min(m,Math.hypot(p[0]-a[0]-d[0]*t,p[1]-a[1]-d[1]*t))}return m};
  const F=v.N.filter(n=>(n.ab||[]).length);return{n:F.length,r:F.map(n=>rand(n.p)),T:[...document.querySelectorAll('#plan [data-kafall] text')].map(t=>t.textContent),lose:v.E.filter(e=>e.dn===undefined).length}});
 ok(q.n>0&&q.r.every(r=>r<.03)&&q.T.some(t=>/^Fallleitung PP \d+$/.test(t))&&q.lose===0,'Fallleitung an der Kellerwand, angeschrieben: '+JSON.stringify(q));
 await ev(()=>{const C=CAD,st=C.M.store;const L=st.levels||C.M.levels,Rm=st.rooms||C.M.rooms;L.splice(L.findIndex(l=>l.id==='UG'),1);Rm.splice(Rm.findIndex(r=>r.id==='RKT'),1);C.commit();if(C.M.cur==='UG')C.setLevel('EG');C.renderPlan()})}

await zu();if(fehler.length)console.log('FEHLER',fehler.length);console.log('errs',JSON.stringify(errs))})();
