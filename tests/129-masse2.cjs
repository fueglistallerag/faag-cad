// Masse und Wände (mod/masse2.js, Christian 20.12.2026): Hilfsmasse zu den Nachbarwänden (Rohbau/Achse/aussen, Tab),
// Öffnungen bleiben in der Wand (Fenster, Tür, Tor), gesperrte Masse, Rechtsklick auf die Masskette (Mass treibt Wand),
// Tür an schräger Wand, Fang aufs Geschoss darunter, warm/kalt mit Schnellkorrektur, Aufbau umkehren, Hebeschiebefenster, Koten.
const {oeffnen}=require('./hilfe.cjs');
const ok=(c,t)=>{if(!c)throw new Error('FEHLER: '+t);console.log('ok',t)};
const near=(a,b,e=2e-3)=>Math.abs(a-b)<e;
(async()=>{const {p,errs,zu}=await oeffnen({viewport:{width:1440,height:860}});
try{
 const box=await p.locator('#svg').boundingBox();
 const ev=(f,a)=>p.evaluate(f,a);
 const S=async(x,y)=>{const q=await ev(([x,y])=>{const r=CAD.svg.getBoundingClientRect(),s=CAD.W2S([x,y]);return[r.left+s[0],r.top+s[1]]},[x,y]);return q};// mod:ug6 Lage der Zeichnung frisch (linke Spalte wird beim Werkzeug Wand breiter)
 const view=(cx,cy,s)=>ev(([cx,cy,s])=>{CAD.pv.cx=cx;CAD.pv.cy=cy;CAD.pv.s=s;CAD.renderPlan()},[cx,cy,s]);
 const klick=async sel=>{const b=await p.locator(sel).first().boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(150)};
 const tippe=async v=>{await p.keyboard.press('Control+A');await p.keyboard.type(String(v));await p.keyboard.press('Enter');await p.waitForTimeout(250)};
 const m2=()=>ev(()=>Object.fromEntries([...document.querySelectorAll('#svg [data-m2ed]')].map(g=>[g.dataset.m2ed,g.querySelector('text').textContent])));
 const ans=()=>ev(()=>document.querySelector('#ans').textContent);
 await view(5,4,60);
 /* ---------- 1. Hilfsmasse Wand ---------- */
 await p.mouse.click(...await S(6.2,4.0));await p.waitForTimeout(250);
 ok(await ev(()=>CAD.sel==='W6'),'Wand W6 gewählt');
 let r=await m2();ok(r['w:1']==='5.97'&&r['w:-1']==='3.57','Hilfsmasse beidseitig bis Rohbau innen der Nachbarwände '+JSON.stringify(r));
 ok(await ev(()=>!document.querySelector('#svg [data-ed="wgp"],#svg [data-ed="wgm"]')),'keine doppelten Masse des Kerns');
 await p.screenshot({path:'/tmp/cadtest-m2-hilfs.png'});
 // Christian 26.12.2026: «Es soll immer die Wandkante sein» – den Punkt antippen schaltet nicht mehr auf die Achse um
 await p.mouse.click(...await ev(()=>{const g=document.querySelector('#svg [data-m2pt="w:1"]').getBoundingClientRect();return[g.x+g.width/2,g.y+g.height/2]}));await p.waitForTimeout(200);
 await p.keyboard.press('Escape');await p.waitForTimeout(100);
 if(!await ev(()=>CAD.sel==='W6')){await p.mouse.click(...await S(6.2,4.0));await p.waitForTimeout(250)}
 r=await m2();
 ok(r['w:1']==='5.97'&&r['w:-1']==='3.57'&&await ev(()=>CAD.viewMode==='plan'&&!document.querySelector('[data-m2mode]')),'Masspunkt antippen: Mass bleibt ab Wandkante '+JSON.stringify(r));
 await klick('#svg [data-m2ed="w:-1"]');await tippe('3.00');
 r=await ev(()=>CAD.findAny('W6').a[0]);ok(near(r,10-0.1675-3-0.0625),'Wert getippt: Wand verschiebt sich auf 3.00 m '+r);
 // schräge Nachbarwand
 await ev(()=>{CAD.M.walls.find(w=>w.id==='W2').b=[10.6,8];CAD.commit()});await p.keyboard.press('Escape');
 await p.mouse.click(...await S(6.77,4.0));await p.waitForTimeout(250);r=await m2();
 ok(r['w:-1']&&parseFloat(r['w:-1'])>3.0&&parseFloat(r['w:-1'])<3.4,'Hilfsmass zur schrägen Nachbarwand '+JSON.stringify(r));
 await p.keyboard.press('Control+z');await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 r=await ev(()=>[CAD.findAny('W6').a[0],CAD.findAny('W2').b[0]]);ok(near(r[0],6.2)&&r[1]===10,'Ctrl+Z holt zurück '+r);
 await p.keyboard.press('Escape');
 /* ---------- 2. Öffnungen bleiben in der Wand ---------- */
 // Fenster F2 (W1, t 8) nach links über die Innenwand W6 ziehen: stoppt 10 cm vor W6
 await view(6,1,70);
 await p.mouse.click(...await S(8,0));await p.waitForTimeout(200);ok(await ev(()=>CAD.sel==='F2'),'Fenster F2 gewählt');
 let a0=await S(8,0),a1=await S(3.5,0);await p.mouse.move(...a0);await p.mouse.down();await p.mouse.move(a1[0],a1[1],{steps:14});await p.mouse.up();await p.waitForTimeout(250);
 r=await ev(()=>CAD.findAny('F2').t);ok(near(r,6.2+0.0625+0.10+0.6,0.011),'Fenster stoppt vor der Innenwand (10 cm) '+r);
 ok(/stoppt/.test(await ans())&&await ev(()=>document.querySelector('#ans .txt').style.color!==''),'rote Meldung «stoppt»');
 // Abstand rechts eintippen = gesperrt; Verschieben wird abgelehnt
 await klick('#svg [data-ed="or"] rect');await tippe('0.50');
 r=await ev(()=>{const o=CAD.findAny('F2'),D=CAD.oMass(o);return{r:D.right-D.hi,fr:o.b2fr,t:o.t}});ok(near(r.r,0.5)&&r.fr,'Abstand rechts 0.50 eingetippt, sofort verschoben, gesperrt '+JSON.stringify(r));
 a0=await S(r.t,0);a1=await S(r.t-1,0);await p.mouse.move(...a0);await p.mouse.down();await p.mouse.move(a1[0],a1[1],{steps:8});await p.mouse.up();await p.waitForTimeout(250);
 const r2=await ev(()=>CAD.findAny('F2').t);ok(near(r2,r.t)&&/Mass gesperrt/.test(await ans()),'Verschieben abgelehnt: «Mass gesperrt» '+r2);
 // Schloss links antippen, Wand W2 verschieben → beide gesperrt: Breite passt sich an
 ok(await ev(()=>!!document.querySelector('#svg [data-m2lock="l"][data-on="0"]')),'offenes Schloss links');
 await klick('#svg [data-m2lock="l"]');r=await ev(()=>{const o=CAD.findAny('F2');return{fl:o.b2fl,w:o.w}});ok(r.fl,'Schloss links antippen sperrt');
 const w0=r.w;
 await p.keyboard.press('Escape');await view(8,3,60);
 await p.mouse.click(...await S(10,3));await p.waitForTimeout(250);ok(await ev(()=>CAD.sel==='W2'),'Wand W2 gewählt');
 r=await m2();const g0=+r['w:1'];await klick('#svg [data-m2ed="w:1"]');await tippe((g0+0.3).toFixed(2));
 r=await ev(()=>{const o=CAD.findAny('F2'),D=CAD.oMass(o);return{w:o.w,l:D.lo-D.left,r:D.right-D.hi,x:CAD.findAny('W2').a[0]}});
 ok(near(r.x,10.3)&&near(r.w,w0+0.3)&&near(r.r,0.5),'beide Seiten gesperrt: Wand +30 cm → Fenster 30 cm breiter '+JSON.stringify(r));
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);await p.keyboard.press('Escape');
 // Tür T4 (W5): Abstand eintippen ändert sofort die Lage
 await view(8,4.6,70);await p.mouse.click(...await S(8,4.6));await p.waitForTimeout(200);ok(await ev(()=>CAD.sel==='T4'),'Tür T4 gewählt');
 await klick('#svg [data-ed="ol"] rect');await tippe('0.40');
 r=await ev(()=>{const o=CAD.findAny('T4'),D=CAD.oMass(o);return D.lo-D.left});ok(near(r,0.4),'Tür: Abstand links 0.40 eingetippt → sofort verschoben '+r);
 await p.keyboard.press('Escape');
 // Garagentor in der Westwand: lässt sich nicht über die Innenwand W5 schieben
 await ev(()=>{const C=CAD;C.M.open=C.M.open.filter(o=>o.id!=='F3');C.M.open.push({id:'T9',kind:'tuer',ea:'garage',wall:'W4',tpl:'frei',t:1.7,w:2.4,h:2.13,sill:0,mat:'Metall',lage:'mw',hinge:'l',swing:'in'});C.commit()});
 await view(0.5,4,60);await p.mouse.click(...await S(0,6.3));await p.waitForTimeout(200);ok(await ev(()=>CAD.sel==='T9'),'Garagentor gewählt');
 a0=await S(0,6.3);a1=await S(0,1.5);await p.mouse.move(...a0);await p.mouse.down();await p.mouse.move(a1[0],a1[1],{steps:14});await p.mouse.up();await p.waitForTimeout(250);
 r=await ev(()=>CAD.findAny('T9').t);ok(r<=3.4-0.0625-0.1-1.2+0.011&&r>1.7,'Tor stoppt vor der Innenwand, schiebt nicht durch '+r);
 await p.screenshot({path:'/tmp/cadtest-m2-tor.png'});
 await p.keyboard.press('Escape');
 /* ---------- 3. Rechtsklick auf die Masskette ---------- */
 await view(5,4,45);
 // automatische Aussenkette Ost (senkrecht, rechts): Gesamtmass 8.33⁵
 const tx=await ev(()=>{const t=[...document.querySelectorAll('#svg text')].filter(t=>/^8[.,]33/.test(t.textContent)&&!t.closest('[data-id]'));const b=t.map(x=>x.getBoundingClientRect()).sort((a,b)=>b.left-a.left)[0];return b&&{x:b.left+b.width/2,y:b.top+b.height*0.2}});
 ok(!!tx,'Aussenkette mit 8.33⁵');
 await p.mouse.click(tx.x,tx.y,{button:'right'});await p.waitForTimeout(250);
 const it=async t=>{const L=await p.locator('#kxMenu [data-i], #kxMenu button, #kxMenu div').all();for(const e of L){const s=(await e.textContent())||'';if(s.trim().startsWith(t)){await e.click();await p.waitForTimeout(200);return true}}return false};
 ok(await it('Mass 8.33'),'Rechtsklick auf die Masszahl: Menü «Mass 8.33…»');
 ok(await it('Mass eintippen bis'),'Untermenü «Mass eintippen bis»');
 const menuTxt=await ev(()=>document.querySelector('#kxMenu').textContent);ok(/Aussenkante/.test(menuTxt)&&/Achse/.test(menuTxt)&&/Rohbau innen/.test(menuTxt),'Kante wählbar: aussen, Achse, Rohbau innen');
 ok(await it('Aussenkante'),'Aussenkante gewählt');
 await p.waitForTimeout(200);await p.keyboard.press('Control+A');await p.keyboard.type('8.50');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 r=await ev(()=>({n:CAD.findAny('W3').a[1],s:CAD.findAny('W1').a[1]}));
 ok((near(r.n,8+0.165,0.004)&&near(r.s,0))||(near(r.s,-0.165,0.004)&&near(r.n,8)),'Mass 8.50 eingetippt: Aussenwand verschiebt sich '+JSON.stringify(r));
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 /* ---------- 4. Tür an schräger Wand ---------- */
 // Zimmer 1: Wand schräg vor die Tür T2 (W5, t 3.2 → x 3.2, schlägt nach Norden auf)
 await ev(()=>{const C=CAD;C.M.walls.push({id:'W90',lv:'EG',a:[2.2,5.2],b:[3.0,5.39],type:'IW15'});C.commit()});
 await view(3.2,5,140);await p.waitForTimeout(150);
 r=await ev(()=>({a:CAD.masse2.doorLim(CAD.findAny('T2')),svg:!!document.querySelector('#svg [data-m2door]')}));
 ok(r.a<80&&r.a>5&&r.svg,'Türblatt endet an der schrägen Wand: '+r.a+'°');
 await p.screenshot({path:'/tmp/cadtest-m2-tuer.png'});
 await p.mouse.click(...await S(3.2,4.6));await p.waitForTimeout(250);ok(await ev(()=>CAD.sel==='T2'),'Tür T2 gewählt');
 ok(await ev(()=>!!document.querySelector('[data-m2box] [data-m2fix="hinge"]')),'Schnellkorrektur «Anschlag wechseln»');
 await ev(()=>CAD.refresh());await p.waitForTimeout(700);r=await ev(()=>[...document.querySelectorAll('#checks .chk')].map(c=>c.textContent));ok(r.some(t=>/schlägt an die Wand/.test(t)),'Prüfung meldet die Tür');
 await p.click('[data-m2fix="hinge"]');await p.waitForTimeout(250);
 r=await ev(()=>({h:CAD.findAny('T2').hinge,a:CAD.masse2.doorLim(CAD.findAny('T2'))}));ok(r.h==='r'&&r.a>=90,'Anschlag gewechselt: Tür geht ganz auf '+JSON.stringify(r));
 await ev(()=>{CAD.M.walls=CAD.M.walls.filter(w=>w.id!=='W90');CAD.M.open.find(o=>o.id==='T2').hinge='l';CAD.commit()});await p.keyboard.press('Escape');
 /* ---------- 5. Fang aufs Geschoss darunter ---------- */
 await ev(()=>{CAD.M.cur='OG';CAD.M.walls=CAD.M.walls.filter(w=>w.lv!=='OG');CAD.M.open=CAD.M.open.filter(o=>CAD.M.walls.some(w=>w.id===o.wall));CAD.M.rooms=CAD.M.rooms.filter(r=>r.lv!=='OG');CAD.commit();CAD.levelsUI&&CAD.levelsUI()});
 await view(0,4,80);await p.keyboard.press('w');await p.waitForTimeout(150);
 await p.mouse.move(...await S(-0.15,3.0),{steps:4});await p.waitForTimeout(150);
 r=await ev(()=>({lab:CAD.snapInfo&&CAD.snapInfo.lab,p:CAD.snapInfo&&CAD.snapInfo.p}));
 ok(r.lab&&/über Wand darunter/.test(r.lab),'Fanghinweis «über Wand darunter»: '+JSON.stringify(r));
 await p.mouse.move(...await S(-0.152,2.0),{steps:3});await p.waitForTimeout(120);
 r=await ev(()=>({lab:CAD.snapInfo&&CAD.snapInfo.lab,p:CAD.snapInfo&&CAD.snapInfo.p}));
 ok(/Aussenkante|Aussen bündig/.test(r.lab||'')&&r.p&&(near(r.p[0],-0.1675,0.003)||near(r.p[0],0,0.003)),'Aussenkante / aussen bündig der Wand darunter gefangen '+JSON.stringify(r));
 await p.screenshot({path:'/tmp/cadtest-m2-fang.png'});
 await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 await ev(()=>{CAD.M.cur='EG';CAD.levelsUI&&CAD.levelsUI();CAD.renderPlan()});
 /* ---------- 6. Warm / kalt ---------- */
 await view(3,6,60);
 // Zimmer 1 wird Garage (Rechtsklick ginge auch): Innenwände zu den warmen Räumen brauchen Dämmung
 await ev(()=>{const r=CAD.M.rooms.find(x=>x.name==='Zimmer 1');r.name='Garage';CAD.commit()});
 await ev(()=>CAD.refresh());await p.waitForTimeout(700);ok(await ev(()=>{return [...document.querySelectorAll('#checks .chk')].some(c=>/W7 zwischen .*Garage \(kalt\) ohne Dämmung|zwischen Dusche\/WC \(warm\) und Garage \(kalt\) ohne Dämmung/.test(c.textContent))}),'Prüfung: Wand Garage/Dusche ohne Dämmung');
 await p.mouse.click(...await S(3.9,6.5));await p.waitForTimeout(250);ok(await ev(()=>CAD.sel==='W7'),'Wand W7 gewählt');
 ok(await ev(()=>!!document.querySelector('[data-m2box] [data-m2fix="therm"]')),'Eigenschaften: Schnellkorrektur «Gedämmte Wand einsetzen»');await p.screenshot({path:'/tmp/masse2-ergebnis.png'});
 await p.click('[data-m2fix="therm"]');await p.waitForTimeout(250);
 r=await ev(()=>{const w=CAD.findAny('W7');return{type:w.type,th:CAD.masse2.thermo(w)}});ok(r.type==='IWD'&&!r.th,'Schnellkorrektur: gedämmte Wand, Dämmung auf der kalten Seite '+JSON.stringify(r));
 // Leertaste: Aufbau umkehren → Prüfung meldet Dämmung auf der warmen Seite
 await p.mouse.move(...await S(5,6.5));await p.keyboard.press(' ');await p.waitForTimeout(200);
 r=await ev(()=>CAD.masse2.thermo(CAD.findAny('W7')));ok(r&&r.art==='falsch','Leertaste kehrt den Aufbau um → Dämmung warme Seite gemeldet');
 // Rechtsklick an der Wand: «Aufbau umkehren»
 await p.mouse.click(...await S(3.9,6.5),{button:'right'});await p.waitForTimeout(250);ok(await it('Innen/Aussen tauschen'),'Rechtsklick «Innen/Aussen tauschen»');
 ok(await ev(()=>!CAD.masse2.thermo(CAD.findAny('W7'))),'Dämmung wieder auf der kalten Seite');
 // Raum: Rechtsklick warm/kalt
 await p.keyboard.press('Escape');await p.mouse.click(...await S(2,7),{button:'right'});await p.waitForTimeout(250);ok(await it('Raum warm (beheizt)'),'Rechtsklick Raum: warm (beheizt)');
 ok(await ev(()=>{const r=CAD.M.rooms.find(x=>x.name==='Garage');return r.kalt===false&&!!CAD.masse2.thermo(CAD.findAny('W7'))&&CAD.masse2.thermo(CAD.findAny('W7')).art==='unnoetig'}),'Garage warm: Dämmung als unnötig gemeldet');
 /* ---------- 7. Hebeschiebefenster, Koten ---------- */
 await p.keyboard.press('Escape');
 await ev(()=>{CAD.scale=50;CAD.renderPlan()});await view(3,0,150);await p.waitForTimeout(200);
 let tx2=await ev(()=>[...document.querySelectorAll('#svg text')].map(t=>t.textContent));
 ok(tx2.some(t=>/Hebeschiebefenster/.test(t))&&!tx2.some(t=>/Hebeschiebetür|Hebe-Schiebe/.test(t)),'Beschriftung «Hebeschiebefenster»');
 ok(await ev(()=>[...document.querySelectorAll('#help td')].some(t=>/Masse und Wände/.test(t.textContent))),'Hilfe-Zeile');
 // Koten: im OG UK.F.ST. über OK.F.SW. (2.80 + 2.30); mit EG nicht auf z 0 bleibt der Bezug ±0.00 = OK FB EG
 r=await ev(()=>{const C=CAD,L=C.M.levels;const a=C.kote(2.8+2.3),b=C.kote(2.8);L.forEach(l=>l.z+=2.6);const c=C.kote(L.find(l=>l.id==='EG').z),d=C.kote(L.find(l=>l.id==='OG').z+2.3);L.forEach(l=>l.z-=2.6);return[a,b,c,d]});
 ok(r[0]==='+5.10'&&r[1]==='+2.80'&&r[2]==='+0.00'&&r[3]==='+5.10','Koten bezogen auf OK FB EG '+r.join(' '));
 // alter Typname im Modell wird übernommen
 r=await ev(()=>{CAD.M.ftypen=[{id:'HSX',art:'hs',name:'FE TÜR 2tlg Hebe-Schiebe'}];CAD.HOOKS.start.forEach(f=>{try{f()}catch(_){}});return CAD.M.ftypen[0].name});
 ok(r==='FE 2tlg Hebeschiebefenster','altes Modell: Typname umbenannt '+r);
}catch(e){console.log(String(e&&e.stack||e));errs.push(String(e&&e.message||e))}
finally{console.log('errs',JSON.stringify(errs));await zu()}})();
