// mod:schnitt2 – Schnitt wie Werkplan: Schnittlinie mit Griffen (Enden, Knick, Blickrichtung), Sichttiefe als Rahmen,
// Verdeckung (Tür hinter einer Wand fehlt), Decke durchgehend und anwählbar, keine doppelte Decke unter der Terrasse,
// Wand über Wand mit Prüfmeldung und Griff «bündig»
const {oeffnen}=require('./hilfe.cjs');
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1500,height:950}});
p.setDefaultTimeout(30000);
const fail=m=>{errs.push(m);console.log('FEHLER',m)},ok=(c,m)=>{if(!c)fail(m);else console.log('ok',m)};
const W=t=>p.waitForTimeout(t);
const box=await p.locator('#svg').boundingBox();
const S=async(x,y)=>{const q=await p.evaluate(([x,y])=>CAD.W2S([x,y]),[x,y]);return [box.x+q[0],box.y+q[1]]};
const view=(cx,cy,s)=>p.evaluate(([cx,cy,s])=>{const C=window.CAD;C.pv.cx=cx;C.pv.cy=cy;C.pv.s=s;C.renderPlan()},[cx,cy,s]);
const sec=()=>p.evaluate(()=>JSON.parse(JSON.stringify(CAD.secGet())));
const gripAt=async k=>{const b=await p.locator(`#svg [data-s2g="${k}"]`).first().boundingBox();return b?[b.x+b.width/2,b.y+b.height/2]:null};
const drag=async(a,b)=>{await p.mouse.move(...a);await p.mouse.down();await p.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await p.mouse.move(...b,{steps:4});await p.mouse.up();await W(250)};

// 1) Grundriss EG: Schnittlinie anklicken → Griffe und Tiefenrahmen
await p.click('[data-pb="l:EG"]');await W(300);await view(5,4,48);
const s0=await sec();console.log('Schnitt',JSON.stringify(s0));
await p.mouse.click(...await S(s0.a[0]+1.0,s0.a[1]));await W(300);
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-s2g="a"]')&&!!document.querySelector('#svg [data-s2g="b"]')&&!!document.querySelector('#svg [data-s2g="m"]')),'Schnittlinie angeklickt: Griffe an den Enden und in der Mitte');
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-s2rahmen]')&&/Sichttiefe 1\.00 m/.test(document.querySelector('#svg [data-s2g="tz"]').textContent)),'Tiefenrahmen mit «Sichttiefe 1.00 m»');
await p.screenshot({path:'/tmp/cadtest-s2-1.png'});

// 2) Ende weit über das Gebäude hinaus ziehen
let g=await gripAt('b');await drag(g,await S(s0.b[0]+5,s0.b[1]));
let s1=await sec();ok(s1.b[0]>s0.b[0]+4.5&&Math.abs(s1.b[1]-s0.b[1])<.01,'Ende 5 m weiter gezogen (waagrecht gefangen): '+s1.b.map(v=>v.toFixed(2)));
g=await gripAt('a');await drag(g,await S(s0.a[0]-2,s0.a[1]+.04));
s1=await sec();ok(s1.a[0]<s0.a[0]-1.5&&Math.abs(s1.a[1]-s0.a[1])<.01,'Anfang 2 m weiter, bleibt gerade');

// 3) Sichttiefe: Griff ziehen, dann Zahl antippen und eintippen
g=await gripAt('tf');const tf0=await p.evaluate(()=>{const S=CAD.secGet();return S.t||1});
await drag(g,[g[0],g[1]-2*48]);// 2 m weiter in Blickrichtung (Nord = oben)
let t1=await p.evaluate(()=>CAD.secGet().t);ok(t1>2.7&&t1<3.3,'Sichttiefe gezogen: '+t1+' (vorher '+tf0+')');
{const b=await p.locator("#svg [data-s2g=\"tz\"] rect").boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2)}await W(300);
ok(await p.evaluate(()=>!!document.querySelector('#cfFrage input')),'Sichttiefe antippen öffnet das Eingabefeld');
await p.fill('#cfFrage input','1.5');await p.keyboard.press('Enter');await W(300);
ok(Math.abs(await p.evaluate(()=>CAD.secGet().t)-1.5)<1e-6,'Sichttiefe 1.50 eingetippt');

// 4) Knick: Rautengriff in der Mitte quer ziehen
await p.mouse.click(...await S(s1.a[0]+1.2,s1.a[1]));await W(200);
g=await gripAt('m');await drag(g,[g[0],g[1]-1.0*48]);
let s2=await sec();ok(s2.k&&s2.k.length===1&&Math.abs(s2.k[0].d-1)<.06,'Knick gesetzt, Abschnitt 1.00 m versetzt: '+JSON.stringify(s2.k));
ok(await p.evaluate(()=>{const v=CAD.viewMode;CAD.viewMode='schnitt';try{const E=CAD.elevSetup();return !!E.Dp&&E.knicke.length===1}finally{CAD.viewMode=v}}),'Schnitt rechnet mit der abgesetzten Ebene');
await p.screenshot({path:'/tmp/cadtest-s2-2.png'});
// Knick entlang ziehen und mit Rechtsklick wegnehmen
g=await gripAt('kt:1');const kt0=s2.k[0].t;await drag(g,[g[0]+1.0*48,g[1]]);
let s3=await sec();ok(Math.abs(s3.k[0].t-kt0-1)<.06,'Knick entlang verschoben: '+s3.k[0].t.toFixed(2));
g=await gripAt('kt:1');await p.mouse.click(...g,{button:'right'});await W(250);
ok(!(await sec()).k,'Rechtsklick auf den Knickgriff nimmt den Knick weg');
// Rechtsklick auf die Linie setzt einen Knick
await p.mouse.click(...await S(s1.a[0]+5,s1.a[1]),{button:'right'});await W(250);
ok(((await sec()).k||[]).length===1,'Rechtsklick auf die Linie: Knick gesetzt');
await p.evaluate(()=>{delete CAD.secGet().k;CAD.commit()});

// 5) Dreieck anklicken dreht die Blickrichtung
const sA=await sec();const tri=await p.locator('#svg [data-s2flip] polygon').first().boundingBox();
await p.mouse.click(tri.x+tri.width/2,tri.y+tri.height/2);await W(250);
const sB=await sec();ok(Math.abs(sB.a[0]-sA.b[0])<.01&&Math.abs(sB.b[0]-sA.a[0])<.01,'Klick aufs Dreieck: Blickrichtung gedreht');
await p.mouse.click(tri.x+tri.width/2,tri.y+tri.height/2);await W(250);// zurück (Blick nach Norden)

// 6) Verdeckung: Tür in der Nordfassade hinter der Mittelwand (x = 6.6)
await p.evaluate(()=>{const S=CAD.secGet();S.a=[-1.7,4.3];S.b=[11.7,4.3];S.t=12;CAD.commit()});
await p.keyboard.press('Escape');await p.keyboard.press('t');await W(200);await p.click('[data-tt="FT_STZ88"]');
const n0=await p.evaluate(()=>CAD.M.open.length);
await p.mouse.move(...await S(6.6,8.0));await W(100);await p.mouse.click(...await S(6.6,8.0));await W(300);await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(200);
const tid=await p.evaluate(n=>CAD.M.open.length>n?CAD.M.open[CAD.M.open.length-1].id:null,n0);ok(!!tid,'Tür in die Nordwand gesetzt: '+tid);
await p.click('[data-pb="s:A"]');await W(500);
const vd=await p.evaluate(id=>{const D=CAD.elevData();return{tuer:D.items.some(i=>i.o&&i.o.id===id),vorn:D.items.filter(i=>i.t==='d').length,s2:D.s2}},tid);
ok(!vd.tuer,'Schnitt (Sichttiefe 12 m): Tür hinter der Mittelwand wird nicht gezeichnet '+JSON.stringify(vd));
ok(vd.vorn>=3,'Türen in der vorderen Wand bleiben ('+vd.vorn+')');
await p.click('[data-pb="a:nord"]');await W(400);
ok(await p.evaluate(id=>CAD.elevData().items.some(i=>i.o&&i.o.id===id),tid),'Fassade Nord: dieselbe Tür ist sichtbar');
// Sichttiefe Standard: hinten nichts mehr
await p.evaluate(()=>{delete CAD.secGet().t;CAD.commit()});await p.click('[data-pb="s:A"]');await W(400);
ok(await p.evaluate(()=>CAD.elevData().items.every(i=>!(i.d>1.001)||(i.t==='s'&&i.cut))),'Sichttiefe 1.00 m: nichts dahinter gezeichnet');

// 7) Decke durchgehend: ein Umriss je Material, keine Querlinien
const dk=await p.evaluate(()=>{const D=CAD.elevData();const sl=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&Math.abs(c.z0-2.40)<.01&&Math.abs(c.z1-2.68)<.01);
 const r=[...document.querySelectorAll('#svg rect')].filter(e=>e.getAttribute('stroke')==='none'&&/url\(#|#/.test(e.getAttribute('fill')||'')).length;return{n:sl.length,us:sl.every(c=>c.us),um:!!document.querySelector('#svg path[data-s2um="beton"]'),r}});
ok(dk.n>=1&&dk.us&&dk.um,'Decke: Stücke ohne eigenen Strich, ein gemeinsamer Umriss '+JSON.stringify(dk));

// 8) Decke und Bodenplatte im Schnitt anklicken
await view(5,2,60);await W(200);
const uDecke=await p.evaluate(()=>{const c=CAD.elevData().cuts.find(c=>c.mat==='beton'&&!c.poly&&Math.abs(c.z0-2.40)<.01&&c.u1-c.u0>1);return c?(c.u0+c.u1)/2:null});
await p.mouse.click(...await S(uDecke,2.54));await W(300);
ok(await p.evaluate(()=>CAD.sel)==='SDK:EG','Decke im Schnitt angeklickt: '+await p.evaluate(()=>CAD.sel));
ok(/Decke über Erdgeschoss/.test(await p.textContent('#props'))&&!!(await p.$('#props select[data-bk="db"]')),'Eigenschaften rechts: Decke über Erdgeschoss mit Deckentyp');
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-s2sel]')),'Decke blau hervorgehoben');
await p.screenshot({path:'/tmp/cadtest-s2-3.png'});
await p.mouse.click(...await S(uDecke,-.25));await W(300);
ok(await p.evaluate(()=>CAD.sel)==='SDK:BP'&&/Bodenplatte/.test(await p.textContent('#props')),'Bodenplatte angeklickt');
await p.keyboard.press('Escape');

// 9) Wand über Wand: OG-Westwand im Schnitt 5 cm nach aussen ziehen → Meldung, Griff «bündig»
const wOG=await p.evaluate(()=>{const w=CAD.M.walls.find(w=>w.lv==='OG'&&CAD.infC.get(w.id)&&Math.abs(CAD.infC.get(w.id).u[1])>.99&&Math.max(w.a[0],w.b[0])<1);return w&&w.id});
const uW=await p.evaluate(id=>{const D=CAD.elevData(),I=CAD.infC.get(id);const E=D.E,u=q=>(q[0]-E.O[0])*E.u[0]+(q[1]-E.O[1])*E.u[1];return u(CAD.pt(I,I.L/2,I.d[I.core]/2+I.d[I.core+1]/2))},wOG);
await view(.5,3.6,140);await W(200);
let a=await S(uW+(await p.evaluate(id=>{const E=CAD.elevData().E,I=CAD.infC.get(id);return 0},wOG)),4.2);
await p.mouse.click(...a);await W(200);ok(await p.evaluate(()=>CAD.sel)===wOG,'OG-Wand im Schnitt angewählt: '+wOG);
await drag(a,[a[0]-.05*140,a[1]]);
const vs=await p.evaluate(()=>CAD.schnitt2.versaetze().map(x=>[x.w.id,+x.r.off.toFixed(3)]));
const msg=await p.evaluate(()=>CAD.HOOKS.checks.flatMap(f=>f()||[]).filter(c=>/Wand steht nicht auf Wand darunter/.test(c[1])).map(c=>c[1]));
ok(vs.some(v=>v[0]===wOG&&Math.abs(Math.abs(v[1])-.05)<.011)&&msg.length>=1,'Prüfmeldung: '+msg[0]);
ok(await p.evaluate(()=>!!document.querySelector('#svg [data-s2bu]')),'Griff «bündig» im Schnitt');
await p.screenshot({path:'/tmp/cadtest-s2-4.png'});
const bu=await p.locator('#svg [data-s2bu] rect').boundingBox();await p.mouse.click(bu.x+bu.width/2,bu.y+bu.height/2);await W(300);
ok(!(await p.evaluate(id=>CAD.schnitt2.versaetze().some(x=>x.w.id===id),wOG)),'Griff «bündig»: Wand steht wieder auf der Wand darunter');
// Schnellkorrektur über die Prüfung
await p.evaluate(id=>{const w=CAD.M.walls.find(x=>x.id===id),I=CAD.infC.get(id);const dr=CAD.wallDragStart(w,w.a);CAD.wallDragMove(dr,.04);CAD.commit()},wOG);
const fx=await p.evaluate(()=>{const c=CAD.HOOKS.checks.flatMap(f=>f()||[]).find(c=>/Wand steht nicht auf Wand darunter/.test(c[1]));const F=(CAD.hgFix||[]).find(f=>f[0].test(c[1]));return F?F[1]:null});
ok(fx==='Bündig setzen','Schnellkorrektur «Bündig setzen» in der Prüfung');

// 10) Doppelte Decke: abgesenkte Terrasse über einem Raum, der kein Rechteck ist
await p.click('[data-pb="l:EG"]');await W(200);await view(11,3,45);
await p.keyboard.press('Escape');await p.keyboard.press('w');await p.click('.tpl[data-wt="AW36"]').catch(()=>{});
for(const q of [[10,0],[14,0],[14,5],[10,5]])await p.mouse.click(...await S(...q));
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await W(300);
await p.keyboard.press('r');for(const q of [[10.3,.3],[13.8,4.8]])await p.mouse.click(...await S(...q));await p.keyboard.press('Escape');await W(300);
// Raum als Vieleck mit 5 Ecken (wie ein L-förmiger Raum beim Inhaber): die Decke darüber wurde nicht ausgespart
await p.evaluate(()=>{const r=CAD.M.rooms.filter(r=>r.lv==='EG').find(r=>r.poly.some(q=>q[0]>12));const P=r.poly;r.poly=[P[0],[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2],...P.slice(1)];const S=CAD.secGet();S.a=[12,-2];S.b=[12,10];CAD.commit()});
await p.click('[data-pb="s:A"]');await W(500);
const dd=await p.evaluate(()=>{const D=CAD.elevData(),t=CAD.huelle.ana().terr[0];const ts=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&Math.abs(c.z1-t.zd)<.005);const ds=D.cuts.filter(c=>c.mat==='beton'&&!c.poly&&Math.abs(c.z0-2.48)<.005);
 const ov=ts.some(a=>ds.some(b=>Math.min(a.u1,b.u1)-Math.max(a.u0,b.u0)>.02));return{t:ts.length,d:ds.map(c=>[+c.u0.toFixed(2),+c.u1.toFixed(2)]),ov,zd:t.zd}});
ok(dd.t>=1&&!dd.ov,'Unter der Terrasse nur eine Decke '+JSON.stringify(dd));
await view(2.5,2.6,170);await W(200);await p.screenshot({path:'/tmp/cadtest-s2-5.png'});

console.log('errs',errs);await zu()})();
