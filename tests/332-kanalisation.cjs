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
ok(q.T.some(t=>/Lage und Tiefe offen/.test(t)),'Anschluss ohne Angabe rot «offen»');
ok(await ev(()=>document.querySelectorAll('#plan [data-kamass]').length>0),'Fallstränge zur Wand vermasst');

// 2) Anschluss setzen mit der Maus
await p.click('[data-kabtn="anschl"]');const A=await px([5,-2.5]);await p.mouse.click(A[0],A[1]);
q=await ev(()=>({a:CAD.M.kanal&&CAD.M.kanal.anschl,T:[...document.querySelectorAll('#plan [data-kanal] text')].map(t=>t.textContent)}));
ok(q.a&&Math.hypot(q.a[0]-5,q.a[1]+2.5)<.3&&!q.T.some(t=>/Lage und Tiefe offen/.test(t)),'Anschluss gesetzt, nicht mehr «offen»');

// 3) Mischsystem: Regen erst im Schacht aussen zum Schmutzwasser
await p.selectOption('[data-kaset="sys"]','misch');
q=await ev(()=>{const v=CAD.kanal.rechnen();return{GL:v.GL.map(g=>g.art),sch:v.N.filter(n=>n.sch||n.Ezu).length,ezu:v.N.some(n=>n.Ezu)}});
ok(q.GL.length===1&&q.GL[0]==='m'&&q.ezu,'Mischsystem: eine Grundstücksleitung, Regenwasser im Schacht Schmutzwasser');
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

// 5) Planblatt 1:100
ok(await ev(()=>(CAD.HOOKS.vpx||[]).some(x=>x.k==='ka'&&x.list().length)),'Ansicht «Kanalisationsplan» fürs Planblatt');
await p.click('[data-kabtn="blatt"]');await p.waitForFunction(()=>CAD.viewMode==='layout');await p.waitForTimeout(600);
q=await ev(()=>{const S=CAD.shCur();return{n:S&&S.name,vp:S&&S.vps.map(v=>v.v+'@'+v.sc),k:!!document.querySelector('#plan [data-kanal], svg [data-kanal]')}});
ok(q.n==='Kanalisationsplan'&&q.vp.includes('ka:plan@100'),'Planblatt Kanalisationsplan 1:100: '+JSON.stringify(q.vp));
ok(q.k,'Netz auf dem Blatt gezeichnet');

await zu();if(fehler.length)console.log('FEHLER',fehler.length);console.log('errs',JSON.stringify(errs))})();
