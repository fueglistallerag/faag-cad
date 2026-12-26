// Werkplan 1:50 wie die Büropläne (mod/detail50.js): Tür mit Zarge, Blatt und Bruchmass in der Öffnung, Fenster mit Rahmen/Glas,
// Beschriftung braun mit Nummer, UK.F.ST./OK.F.FB. zweizeilig, Raffstorenkasten «RAF», Treppe 2s + a, Treppenverhältnis im Schnitt,
// Fensterkoten und Nummern in der Fassade, Koten «+2.80 = 455.10» (m ü. M.), Hauskürzel, Ein/Aus über die Leiste, 1:100 unverändert
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1600,height:1000}});
const ok=(c,m)=>{if(!c){errs.push('FEHLT: '+m);console.log('FEHLT',m)}else console.log('ok',m)};
const W=(t=350)=>p.waitForTimeout(t);
const befehl=async t=>{await p.fill('#cmd',t);await p.press('#cmd','Enter');await W(500);if(await p.locator('#kiPrev').isVisible()){await p.click('#kiPrev button:has-text("Ausführen")');await W(400)}};
const svgTxt=()=>p.evaluate(()=>CAD.svg.textContent);
await p.click('#ssel [data-s="50"]');await W();
await p.evaluate(()=>{CAD.pv.cx=5;CAD.pv.cy=4;CAD.pv.s=160;CAD.renderPlan()});await W(200);

// 1 Tür: Zarge an beiden Leibungen, Türblatt als Fläche
const tu=await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="T2"]');return g?{z:g.querySelectorAll('[data-d50="zarge"]').length,b:g.querySelectorAll('[data-d50="blatt"]').length}:null});
ok(tu&&tu.z===2&&tu.b===1,'Tür mit Zarge (2 Leibungen) und Türblatt');
// 2 Bruchmass «80/2.00» in der Öffnung, auf der Aufschlagseite (gleiche Seite wie das Blatt)
// (seit 22.12.2026 steht Breite/Höhe im Werkplan in der Innenkette, nur einmal; ist die Kette gelöscht, wieder an der Öffnung)
const kt=await p.evaluate(()=>['w','h','rw','rh'].map(k=>[...document.querySelectorAll('#svg [data-tx="o:T2:'+k+'"]')].map(t=>[t.textContent,!!t.closest('[data-innen]')])));
ok(JSON.stringify(kt)===JSON.stringify([[['LD 72',false]],[['1.96',false]],[['80',true]],[['2.00',true]]]),'Durchgang am Türblatt, Rohmass 80/2.00 in der Innenkette, je genau einmal '+JSON.stringify(kt));
await p.evaluate(()=>{CAD.M.innenAus=CAD.innenmass.layout('EG').find(k=>(k.seg||[]).some(s=>s.o&&s.o.id==='T2')).keys;CAD.renderPlan()});
const br=await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="T2"]'),b=g&&g.querySelector('[data-d50="bruch"]'),bl=g&&g.querySelector('[data-d50="blatt"]');if(!b||!bl)return null;
 const o=CAD.M.open.find(x=>x.id==='T2'),w=CAD.M.walls.find(x=>x.id===o.wall),I=CAD.infC.get(w.id),r=b.getBoundingClientRect(),q=bl.getBoundingClientRect(),sr=CAD.svg.getBoundingClientRect();
 const side=R=>{const P=CAD.S2W(R.left+R.width/2-sr.left,R.top+R.height/2-sr.top),c=CAD.pt(I,o.t,(I.d[0]+I.d[I.ly.length])/2);return Math.sign((P[0]-c[0])*I.n[0]+(P[1]-c[1])*I.n[1])};
 return{t:[...b.querySelectorAll('text')].map(t=>t.textContent),line:!!b.querySelector('line'),same:side(r)===side(q)}});
ok(br&&br.t.includes('LD 72')&&br.t.includes('1.96')&&br.t.includes('roh 80/2.00')&&br.line,'ohne Kette: Durchgang und Rohmass in der Türöffnung '+(br&&br.t));
ok(br&&br.same,'Bruchmass auf der Aufschlagseite');
// 3 Fenster: Rahmen mit Anschlag und Glas
const fe=await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="F2"]');if(!g)return null;const lb=document.querySelector('#svg [data-d50="fbs"][data-fbo="F2"]');// kreuzt sie Hilfslinien, hängt masszahl.js sie über die Ketten

 return{r:g.querySelectorAll('[data-d50="rahmen"]').length,gl:g.querySelectorAll('[data-d50="glas"]').length,kreis:lb?lb.querySelectorAll('circle').length:0,t:lb?[...lb.querySelectorAll('text')].map(t=>({t:t.textContent,f:t.getAttribute('fill')})):[]}});
ok(fe&&fe.r===2&&fe.gl>=1,'Fenster mit Blendrahmen (2) und Glas');
// 4 Beschriftung: Nummer im Kreis, Typ («soll wieder rein», Christian 26.12.2026) und Koten
ok(fe&&/^\d+$/.test(fe.t[0].t)&&fe.t[0].f==='#9a5b13'&&fe.kreis===1&&/^Fenster 1 tlg( - DrehKipp)?$/.test(fe.t[1].t)&&fe.t[1].f==='#9a5b13','Fensternummer im Kreis und Typ, braun: '+(fe&&fe.t.map(x=>x.t).join(' | ')));
ok(fe&&fe.t.some(x=>x.t==='UK.F.ST. +2.24')&&fe.t.some(x=>x.t==='UK.R.ST. +2.30')&&fe.t.some(x=>x.t==='OK.R.BR. +0.90'),'Sturz fertig und roh, Brüstung roh je auf eigener Zeile');
const ft=await p.evaluate(()=>[...document.querySelectorAll('#svg [data-d50="fbs"][data-fbo="F1"] text')].map(t=>t.textContent));
ok(ft.some(t=>/^OK\.F\.SW\. /.test(t))&&ft.some(t=>/Hebeschiebefenster/.test(t)),'Hebeschiebefenster: OK.F.SW. statt OK.F.FB.: '+ft.join(' | '));
// gleiche Fenster gleiche Nummer
const nr=await p.evaluate(()=>[CAD.d50.posNr(CAD.M.open.find(o=>o.id==='F2')),CAD.d50.posNr(CAD.M.open.find(o=>o.id==='F3')),CAD.d50.posNr(CAD.M.open.find(o=>o.id==='F5'))]);
ok(nr[0]&&nr[0]===nr[1]&&nr[2]!==nr[0],'Fensternummern je Typ: '+nr.join(','));
// 5 Raffstorenkasten
await befehl('raffstoren alle');
await p.keyboard.press('Escape');await W(200);
const raf=await p.evaluate(()=>{const g=document.querySelector('#svg g[data-id="F2"]');return g&&!!g.querySelector('[data-d50="raf"]')&&/RAF/.test(g.textContent)});
ok(raf,'Raffstorenkasten «RAF» in der Dämmung');
await p.evaluate(()=>{CAD.pv.cx=2.2;CAD.pv.cy=8;CAD.pv.s=420;CAD.renderPlan()});await W(200);await p.screenshot({path:'/tmp/cadtest-d50-fenster.png'});
await p.evaluate(()=>{CAD.pv.cx=8.5;CAD.pv.cy=5.6;CAD.pv.s=260;CAD.renderPlan()});await W(200);await p.screenshot({path:'/tmp/cadtest-d50-tuer.png'});
// 6 Treppe im Grundriss: 2s + a
ok(await p.evaluate(()=>{const t=document.querySelector('#svg [data-d50="2sa"]');return t&&t.textContent==='2s + a = 60.0'}),'Treppe im Grundriss mit 2s + a = 60.0');
// 7 Schnitt durch die Treppe: Treppenverhältnis und Handlauf
await p.evaluate(()=>{const st=CAD.M.stairs[0];st.hl={l:true};CAD.commit()});
await p.click('[data-pb="s:A"]');await W(600);
await p.evaluate(()=>{const S=CAD.secGet();S.a=[-1.5,7.27];S.b=[11.5,7.27];CAD.renderPlan()});await W(300);
const tv=await p.evaluate(()=>{const g=document.querySelector('#svg [data-d50="tv"]');return g?[...g.querySelectorAll('text')].map(t=>t.textContent):null});
ok(tv&&tv[0]==='Treppenverhältnis'&&tv.includes('2 × 17.5 + 25.0 = 60.0'),'Schnitt: Treppenverhältnis '+(tv||[]).join(' | '));
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-d50="handlauf"] polygon')),'Schnitt: Handlauf als Rohr');
// 8 Koten mit m ü. M.
let t=await svgTxt();ok(/\+2\.80 = 455\.10/.test(t)&&/±0\.00 = 452\.30/.test(t),'Koten «+2.80 = 455.10» und «±0.00 = 452.30»');
await befehl('hauskürzel HB');t=await svgTxt();ok(/HB \+2\.80 = 455\.10/.test(t),'Hauskürzel: «HB +2.80 = 455.10»');
await p.evaluate(()=>{CAD.pv.cx=8;CAD.pv.cy=1.5;CAD.pv.s=150;CAD.renderPlan()});await W(200);await p.screenshot({path:'/tmp/cadtest-d50-schnitt.png'});
// 9 Fassade: Fensterkoten und Nummern braun
await befehl('fassade süd');await W(400);
const fa=await p.evaluate(()=>({k:[...document.querySelectorAll('#svg [data-d50="fkote"]')].map(g=>g.textContent),n:[...document.querySelectorAll('#svg [data-d50="fnr"]')].map(t=>t.getAttribute('fill'))}));
ok(fa.k.length>=4&&fa.k.some(x=>/UK\.F\.ST \+2\.24/.test(x)&&/OK\.R\.BR \+0\.90/.test(x)),'Fassade: Sturz fertig und Brüstung je Fenster ('+fa.k.length+')');
ok(fa.n.length>=4&&fa.n.every(f=>f==='#111'),'Fassade: Fensternummern schwarz (Christian 25.12.2026)');
await p.screenshot({path:'/tmp/cadtest-d50-fassade.png'});
// 10 Kein Schalter mehr in der Statusleiste: Werkplan gilt bei 1:50 immer (Christian 18.12.2026)
ok(await p.evaluate(()=>!document.querySelector('#stbar [data-st="wp"]')),'Statusleiste ohne Werkplan-Schalter');
// 11 1:100 unverändert
await p.click('#ssel [data-s="100"]');await W(400);
ok(await p.evaluate(()=>document.querySelectorAll('#svg [data-d50]').length===0),'1:100 ohne Werkplan-Details');
console.log('errs',errs);await zu()})();
